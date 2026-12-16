use serde::Serialize;
use serde_json::Value;

use super::summary::{single_line, LayerSummary};
use crate::error::{AppError, AppResult, LocalModelsCode};

pub const LAYERS_PER_REQUEST: usize = 20;
const LONGEST_NAME: usize = 60;

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct NameSuggestion {
    pub id: String,
    pub before: String,
    pub after: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NamingProgress {
    pub answered_requests: usize,
    pub total_requests: usize,
    pub new_suggestions: Vec<NameSuggestion>,
}

pub struct NamingRun<Complete, IsCancelled, Report> {
    pub complete: Complete,
    pub is_cancelled: IsCancelled,
    pub report_progress: Report,
}

pub fn suggest_names<Complete, IsCancelled, Report>(
    layers: &[LayerSummary],
    run: &NamingRun<Complete, IsCancelled, Report>,
) -> AppResult<Vec<NameSuggestion>>
where
    Complete: Fn(&[LayerSummary]) -> AppResult<Value>,
    IsCancelled: Fn() -> bool,
    Report: Fn(NamingProgress),
{
    let requests: Vec<&[LayerSummary]> = layers.chunks(LAYERS_PER_REQUEST).collect();
    let mut suggestions = Vec::new();
    let report = |answered_requests: usize, new_suggestions: Vec<NameSuggestion>| {
        (run.report_progress)(NamingProgress {
            answered_requests,
            total_requests: requests.len(),
            new_suggestions,
        });
    };

    report(0, Vec::new());
    for (request_index, requested_layers) in requests.iter().enumerate() {
        if (run.is_cancelled)() {
            return Err(AppError::local_models(LocalModelsCode::Cancelled, ""));
        }
        let reply = (run.complete)(requested_layers)?;
        let new_suggestions = suggestions_in(&reply, requested_layers);
        report(request_index + 1, new_suggestions.clone());
        suggestions.extend(new_suggestions);
    }
    Ok(suggestions)
}

pub fn clean_name(name: &str) -> Option<String> {
    let without_control_characters: String = name
        .chars()
        .map(|character| {
            if character.is_control() {
                ' '
            } else {
                character
            }
        })
        .collect();
    let shortened: String = single_line(&without_control_characters)
        .chars()
        .take(LONGEST_NAME)
        .collect();
    let cleaned = shortened.trim_end().to_string();

    (!cleaned.is_empty()).then_some(cleaned)
}

fn suggestions_in(reply: &Value, requested_layers: &[LayerSummary]) -> Vec<NameSuggestion> {
    let answered = reply["names"].as_array().map_or(&[][..], Vec::as_slice);

    requested_layers
        .iter()
        .filter_map(|layer| {
            let answer = answered.iter().find(|answer| answer["id"] == layer.id)?;
            let after = clean_name(answer["name"].as_str()?)?;
            (after != layer.name).then(|| NameSuggestion {
                id: layer.id.clone(),
                before: layer.name.clone(),
                after,
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::cell::{Cell, RefCell};

    fn layer(id: &str, name: &str) -> LayerSummary {
        LayerSummary {
            id: id.to_string(),
            name: name.to_string(),
            children: 0,
            text: Vec::new(),
        }
    }

    fn numbered_layers(count: usize) -> Vec<LayerSummary> {
        (0..count)
            .map(|number| layer(&format!("n{number}"), "div"))
            .collect()
    }

    fn name_everything(name: &'static str) -> impl Fn(&[LayerSummary]) -> AppResult<Value> {
        move |layers| {
            let names: Vec<Value> = layers
                .iter()
                .map(|layer| json!({ "id": layer.id, "name": name }))
                .collect();
            Ok(json!({ "names": names }))
        }
    }

    fn suggest_with(
        layers: &[LayerSummary],
        complete: impl Fn(&[LayerSummary]) -> AppResult<Value>,
    ) -> AppResult<Vec<NameSuggestion>> {
        suggest_names(
            layers,
            &NamingRun {
                complete,
                is_cancelled: || false,
                report_progress: |_| {},
            },
        )
    }

    #[test]
    fn pairs_each_new_name_with_the_old_one() {
        let layers = [layer("card", "div.css-1x2y")];

        let suggestions = suggest_with(&layers, name_everything("Pricing card"));

        assert_eq!(
            suggestions,
            Ok(vec![NameSuggestion {
                id: "card".to_string(),
                before: "div.css-1x2y".to_string(),
                after: "Pricing card".to_string(),
            }])
        );
    }

    #[test]
    fn asks_for_a_few_layers_at_a_time_and_reports_each_answer() {
        let layers = numbered_layers(LAYERS_PER_REQUEST * 2 + 1);
        let request_sizes = RefCell::new(Vec::new());
        let progress = RefCell::new(Vec::new());

        let suggestions = suggest_names(
            &layers,
            &NamingRun {
                complete: |requested: &[LayerSummary]| {
                    request_sizes.borrow_mut().push(requested.len());
                    name_everything("Card")(requested)
                },
                is_cancelled: || false,
                report_progress: |update: NamingProgress| {
                    progress
                        .borrow_mut()
                        .push((update.answered_requests, update.new_suggestions.len()));
                },
            },
        )
        .expect("suggestions");

        assert_eq!(suggestions.len(), layers.len());
        assert_eq!(*request_sizes.borrow(), [20, 20, 1]);
        assert_eq!(*progress.borrow(), [(0, 0), (1, 20), (2, 20), (3, 1)]);
    }

    #[test]
    fn stops_before_the_next_request_when_cancelled() {
        let layers = numbered_layers(LAYERS_PER_REQUEST * 3);
        let request_count = Cell::new(0);

        let result = suggest_names(
            &layers,
            &NamingRun {
                complete: |requested: &[LayerSummary]| {
                    request_count.set(request_count.get() + 1);
                    name_everything("Card")(requested)
                },
                is_cancelled: || request_count.get() == 1,
                report_progress: |_| {},
            },
        );

        assert_eq!(
            result,
            Err(AppError::local_models(LocalModelsCode::Cancelled, ""))
        );
        assert_eq!(request_count.get(), 1);
    }

    #[test]
    fn ignores_answers_for_layers_that_were_not_asked_about() {
        let layers = [layer("card", "div")];

        let suggestions = suggest_with(&layers, |_| {
            Ok(json!({ "names": [
                { "id": "someone-else", "name": "Injected" },
                { "id": "card", "name": "Card" },
            ] }))
        })
        .expect("suggestions");

        assert_eq!(suggestions.len(), 1);
        assert_eq!(suggestions[0].id, "card");
    }

    #[test]
    fn leaves_out_layers_without_a_usable_new_name() {
        let layers = [
            layer("unchanged", "Header"),
            layer("blank", "div"),
            layer("not-text", "div"),
            layer("unanswered", "div"),
        ];

        let suggestions = suggest_with(&layers, |_| {
            Ok(json!({ "names": [
                { "id": "unchanged", "name": "Header" },
                { "id": "blank", "name": "  \n " },
                { "id": "not-text", "name": 7 },
            ] }))
        });

        assert_eq!(suggestions, Ok(Vec::new()));
    }

    #[test]
    fn accepts_a_reply_without_a_list_as_no_suggestions() {
        let layers = [layer("card", "div")];

        assert_eq!(suggest_with(&layers, |_| Ok(json!({}))), Ok(Vec::new()));
    }

    #[test]
    fn passes_on_the_error_of_a_failed_request() {
        let layers = [layer("card", "div")];
        let timed_out = AppError::local_models(LocalModelsCode::TimedOut, "http://localhost:1234");

        let result = suggest_with(&layers, |_| Err(timed_out.clone()));

        assert_eq!(result, Err(timed_out));
    }

    #[test]
    fn cleans_a_name_to_one_short_line() {
        assert_eq!(
            clean_name("  Pricing\n\tcard\u{7} "),
            Some("Pricing card".to_string())
        );
        assert_eq!(
            clean_name(&"long ".repeat(40)).map(|name| name.chars().count()),
            Some(LONGEST_NAME - 1)
        );
        assert_eq!(clean_name(" \u{0} "), None);
    }
}
