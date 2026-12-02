#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod alarms;
mod migration;
mod notification_permissions;

use std::io::Write;
use std::path::Path;
use tauri::Manager;
use tauri_plugin_dialog::DialogExt;

#[tauri::command]
fn updates_configured(app: tauri::AppHandle) -> bool {
    app.config()
        .plugins
        .0
        .get("updater")
        .is_some_and(|updater| {
            updater["pubkey"]
                .as_str()
                .is_some_and(|key| !key.is_empty())
                && updater["endpoints"]
                    .as_array()
                    .is_some_and(|endpoints| !endpoints.is_empty())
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

#[tauri::command]
async fn save_workout_export(
    window: tauri::WebviewWindow,
    json: String,
    all: bool,
) -> Result<bool, &'static str> {
    if json.len() > 2 * 1024 * 1024
        || !serde_json::from_str::<serde_json::Value>(&json).is_ok_and(|data| {
            data["format"] == "nuadmaew-pace-workouts"
                && data["version"] == 1
                && data["workouts"]
                    .as_array()
                    .is_some_and(|items| !items.is_empty())
        })
    {
        return Err("invalid_export");
    }
    let filename = if all {
        "nuadmaew-pace-workouts.json"
    } else {
        "nuadmaew-pace-workout.json"
    };
    tauri::async_runtime::spawn_blocking(move || {
        let Some(file) = window
            .app_handle()
            .dialog()
            .file()
            .set_parent(&window)
            .add_filter("JSON", &["json"])
            .set_file_name(filename)
            .blocking_save_file()
        else {
            return Ok(false);
        };
        let path = file.into_path().map_err(|_| "save_failed")?;
        persist_workout_export(&path, &json).map_err(|_| "save_failed")?;
        Ok(true)
    })
    .await
    .map_err(|_| "save_failed")?
}

fn persist_workout_export(path: &Path, json: &str) -> std::io::Result<()> {
    let parent = path.parent().ok_or(std::io::ErrorKind::InvalidInput)?;
    let mut temp = tempfile::NamedTempFile::new_in(parent)?;
    temp.write_all(json.as_bytes())?;
    temp.as_file().sync_all()?;
    temp.persist(path)?;
    Ok(())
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
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_notification::init())
        .setup(|app| {
            alarms::setup(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            read_legacy_preferences,
            updates_configured,
            save_workout_export,
            alarms::sync_alarms,
            alarms::set_alarm_notifications,
            notification_permissions::windows_notification_status,
            notification_permissions::open_windows_notification_settings
        ])
        .run(tauri::generate_context!())
        .expect("failed to run Nuadmaew Pace");
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    #[test]
    fn workout_export_preserves_utf8_and_replaces_the_selected_file() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("workout.json");
        persist_workout_export(&path, r#"{"name":"First"}"#).unwrap();
        let replacement = r#"{"name":"ฝึกพรุ่งนี้"}"#;
        persist_workout_export(&path, replacement).unwrap();
        assert_eq!(fs::read_to_string(path).unwrap(), replacement);
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 1);
    }

    #[test]
    fn failed_workout_export_cleans_up_the_temporary_file() {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join("target");
        fs::create_dir(&path).unwrap();
        assert!(persist_workout_export(&path, "{}").is_err());
        assert!(path.is_dir());
        assert_eq!(fs::read_dir(directory.path()).unwrap().count(), 1);
    }
}
