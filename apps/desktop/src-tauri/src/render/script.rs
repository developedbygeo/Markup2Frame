use serde_json::json;

use super::options::ExtractionOptions;

const EXTRACTOR_BUNDLE: &str =
    include_str!("../../../../../packages/extractor/dist/extractor.iife.js");

const REPORT_RESULT: &str = r"
((options) => {
  const report = (outcome) => {
    window.__M2F_RESULT__ = JSON.stringify(outcome);
  };
  window.__M2F_EXTRACT__(options).then(
    (result) => report({ ok: result }),
    (error) => report({ error: String(error) }),
  );
})";

pub const READ_RESULT: &str = "window.__M2F_RESULT__ === undefined ? null : window.__M2F_RESULT__";

pub fn extraction_script(options: ExtractionOptions) -> String {
    let options = json!({ "smartLayout": options.smart_layout });
    format!("{EXTRACTOR_BUNDLE}\n{REPORT_RESULT}({options});")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn runs_the_bundle_before_asking_it_for_a_result() {
        let script = extraction_script(ExtractionOptions::default());

        let bundle_start = script
            .find("__M2F_EXTRACT__ =")
            .expect("bundle defines extract");
        let report_start = script
            .find("__M2F_EXTRACT__(options).then")
            .expect("runner calls extract");

        assert!(bundle_start < report_start);
    }

    #[test]
    fn leaves_smart_layout_off_unless_asked() {
        let script = extraction_script(ExtractionOptions::default());

        assert!(script.ends_with(r#"({"smartLayout":false});"#));
    }

    #[test]
    fn passes_smart_layout_on_to_the_extractor() {
        let script = extraction_script(ExtractionOptions { smart_layout: true });

        assert!(script.ends_with(r#"({"smartLayout":true});"#));
    }
}
