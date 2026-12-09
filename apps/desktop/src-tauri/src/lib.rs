#[cfg(feature = "spike")]
#[path = "../../../../spikes/tauri/spike.rs"]
mod spike;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();
    #[cfg(feature = "spike")]
    let builder = spike::register(builder);
    builder
        .run(tauri::generate_context!())
        .expect("error while running Markup2Frame");
}
