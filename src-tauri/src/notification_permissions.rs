use tauri::AppHandle;

#[tauri::command]
pub fn windows_notification_status(app: AppHandle) -> &'static str {
    #[cfg(windows)]
    {
        use windows::core::HSTRING;
        use windows::UI::Notifications::{NotificationSetting, ToastNotificationManager};

        if tauri::utils::platform::bundle_type().is_none() {
            return "unavailable";
        }
        let id = HSTRING::from(&app.config().identifier);
        match ToastNotificationManager::CreateToastNotifierWithId(&id).and_then(|notifier| notifier.Setting()) {
            Ok(NotificationSetting::Enabled) => "allowed",
            Ok(_) => "blocked",
            Err(_) => "unknown",
        }
    }
    #[cfg(not(windows))]
    {
        let _ = app;
        "unavailable"
    }
}

#[tauri::command]
pub fn open_windows_notification_settings() -> Result<(), &'static str> {
    #[cfg(windows)]
    {
        std::process::Command::new("explorer.exe")
            .arg("ms-settings:notifications")
            .spawn()
            .map(|_| ())
            .map_err(|_| "settings_unavailable")
    }
    #[cfg(not(windows))]
    {
        Err("settings_unavailable")
    }
}
