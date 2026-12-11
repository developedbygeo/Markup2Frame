use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum BridgeCode {
    PortsInUse,
    NothingToSend,
}

pub fn bridge_message(code: BridgeCode) -> String {
    match code {
        BridgeCode::PortsInUse => {
            "The Figma plugin cannot reach the app because ports 48123 to 48126 are all in use. Close the program using them, or another copy of this app, and restart.".to_string()
        }
        BridgeCode::NothingToSend => {
            "There is no converted design to send yet. Convert the page first.".to_string()
        }
    }
}
