const EXTRACTOR_BUNDLE: &str =
    include_str!("../../../../../packages/extractor/dist/extractor.iife.js");

const REPORT_RESULT: &str = r"
(() => {
  const report = (outcome) => {
    window.__M2F_RESULT__ = JSON.stringify(outcome);
  };
  window.__M2F_EXTRACT__().then(
    (result) => report({ ok: result }),
    (error) => report({ error: String(error) }),
  );
})();
";

pub const READ_RESULT: &str = "window.__M2F_RESULT__ === undefined ? null : window.__M2F_RESULT__";

pub fn extraction_script() -> String {
    format!("{EXTRACTOR_BUNDLE}\n{REPORT_RESULT}")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn runs_the_bundle_before_asking_it_for_a_result() {
        let script = extraction_script();

        let bundle_start = script
            .find("__M2F_EXTRACT__ =")
            .expect("bundle defines extract");
        let report_start = script
            .find("__M2F_EXTRACT__().then")
            .expect("runner calls extract");

        assert!(bundle_start < report_start);
    }
}
