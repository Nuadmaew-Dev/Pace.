use serde::{Deserialize, Serialize};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError, Sender};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_notification::NotificationExt;

#[derive(Clone, Deserialize, Serialize)]
pub struct Deadline {
    id: String,
    at: u64,
    title: String,
    body: String,
}

pub struct Scheduler(Sender<Vec<Deadline>>);

#[tauri::command]
pub fn sync_alarms(alarms: Vec<Deadline>, state: State<'_, Scheduler>) -> Result<(), &'static str> {
    if alarms.len() > 100
        || alarms.iter().any(|alarm| {
            alarm.id.len() > 64 || alarm.title.len() > 320 || alarm.body.len() > 600
        })
    {
        return Err("invalid_alarms");
    }
    state.0.send(alarms).map_err(|_| "scheduler_closed")
}

pub fn setup(app: &mut tauri::App) -> Result<(), Box<dyn std::error::Error>> {
    let (send, receive) = mpsc::channel();
    let handle = app.handle().clone();
    let notification_app = handle.clone();
    app.notification().on_action(move |action| {
        if action.action_id() != "tap" {
            return;
        }
        let alarm_id = action
            .notification()
            .and_then(|notification| notification.extra().get("paceAlarm"))
            .and_then(|id| id.as_str());
        if let Some(id) = alarm_id {
            if let Some(window) = notification_app.get_webview_window("main") {
                let _ = window.show();
                let _ = window.unminimize();
                let _ = window.set_focus();
                let _ = notification_app.emit_to("main", "alarm-open", id);
            }
        }
    })?;
    std::thread::Builder::new()
        .name("pace-alarms".into())
        .spawn(move || run(handle, receive))?;
    app.manage(Scheduler(send));
    Ok(())
}

fn run(app: AppHandle, receive: Receiver<Vec<Deadline>>) {
    let mut scheduled: Vec<Deadline> = Vec::new();
    let mut delivered = std::collections::HashMap::new();
    loop {
        let now = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_millis() as u64;
        scheduled.retain(|alarm| {
            if alarm.at > now {
                return true;
            }
            if delivered.insert(alarm.id.clone(), alarm.at) != Some(alarm.at) {
                let _ = app.emit_to("main", "alarm-due", alarm);
                let _ = app
                    .notification()
                    .builder()
                    .title(&alarm.title)
                    .body(&alarm.body)
                    .extra("paceAlarm", &alarm.id)
                    .show();
            }
            false
        });
        let message = match scheduled.iter().map(|alarm| alarm.at).min() {
            Some(next) => match receive.recv_timeout(Duration::from_millis(next.saturating_sub(now).min(1000))) {
                Ok(message) => Some(message),
                Err(RecvTimeoutError::Timeout) => continue,
                Err(RecvTimeoutError::Disconnected) => None,
            },
            None => receive.recv().ok(),
        };
        let Some(next) = message else { break };
        delivered.retain(|id, _| next.iter().any(|alarm| &alarm.id == id));
        scheduled = next;
    }
}
