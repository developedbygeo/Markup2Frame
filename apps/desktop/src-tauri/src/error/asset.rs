use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum AssetCode {
    CacheUnavailable,
    InvalidImageList,
}

pub fn asset_message(code: AssetCode, path: &str) -> String {
    match code {
        AssetCode::CacheUnavailable => format!(
            "Images could not be saved to \"{path}\". Check that the folder can be written to and the disk is not full."
        ),
        AssetCode::InvalidImageList => {
            "The page returned a list of images that cannot be read. A script on the page may be interfering; try with scripts removed.".to_string()
        }
    }
}
