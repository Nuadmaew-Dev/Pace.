#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod migration;

use tauri::Manager;

#[tauri::command]
fn updates_configured(app: tauri::AppHandle) -> bool {
    app.config().plugins.0.get("updater").is_some_and(|updater| {
        updater["pubkey"].as_str().is_some_and(|key| !key.is_empty())
            && updater["endpoints"].as_array().is_some_and(|endpoints| !endpoints.is_empty())
    })
}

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
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![read_legacy_preferences, updates_configured])
        .run(tauri::generate_context!())
        .expect("failed to run Nuadmaew Pace");
}
