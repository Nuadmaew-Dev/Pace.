#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod migration;

use tauri::Manager;

#[tauri::command]
async fn read_legacy_preferences() -> Result<Option<String>, &'static str> {
    tauri::async_runtime::spawn_blocking(|| {
        migration::read_electron_preferences().map_err(|_| "migration_failed")
    })
    .await
    .map_err(|_| "migration_failed")?
}

fn main() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(window) = app.get_webview_window("main") {
                let _ = window.unminimize();
                let _ = window.set_focus();
            }
        }))
        .invoke_handler(tauri::generate_handler![read_legacy_preferences])
        .run(tauri::generate_context!())
        .expect("failed to run Nuadmaew Pace");
}
