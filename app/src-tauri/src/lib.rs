pub mod file_ops;
pub mod json_ops;
pub mod workspace_ops;

use file_ops::{read_local_json_file, write_local_json_file, FileReadResult, FileWriteResult};
use json_ops::{
    format_json_native, minify_json_native, validate_json_native, NativeJsonError,
    NativeValidationResult,
};
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};
use workspace_ops::{
    delete_workspace, load_workspace_list, reopen_workspace, save_workspace, WorkspaceRecord,
    WorkspaceReopenResult, WorkspaceSaveInput,
};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AppInfo {
    pub name: String,
    pub version: String,
    pub vendor: String,
    pub platform: String,
    pub arch: String,
}

fn resolve_workspaces_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|d| d.join("workspaces"))
        .map_err(|e| format!("Unable to resolve application data directory: {}", e))
}

#[tauri::command]
fn get_app_info() -> AppInfo {
    AppInfo {
        name: "JSONDesk".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        vendor: "Nufil Labs".to_string(),
        platform: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
    }
}

#[tauri::command]
fn read_json_file(path: String) -> Result<FileReadResult, String> {
    read_local_json_file(&path)
}

#[tauri::command]
fn write_json_file(path: String, content: String) -> Result<FileWriteResult, String> {
    write_local_json_file(&path, &content)
}

#[tauri::command]
fn validate_json_cmd(input: String) -> NativeValidationResult {
    validate_json_native(&input)
}

#[tauri::command]
fn format_json_cmd(input: String, indent: String) -> Result<String, NativeJsonError> {
    format_json_native(&input, &indent)
}

#[tauri::command]
fn minify_json_cmd(input: String) -> Result<String, NativeJsonError> {
    minify_json_native(&input)
}

#[tauri::command]
fn list_workspaces_cmd(app: AppHandle) -> Result<Vec<WorkspaceRecord>, String> {
    let dir = resolve_workspaces_dir(&app)?;
    load_workspace_list(&dir)
}

#[tauri::command]
fn save_workspace_cmd(
    app: AppHandle,
    input: WorkspaceSaveInput,
) -> Result<WorkspaceRecord, String> {
    let dir = resolve_workspaces_dir(&app)?;
    save_workspace(&dir, input)
}

#[tauri::command]
fn reopen_workspace_cmd(app: AppHandle, id: String) -> Result<WorkspaceReopenResult, String> {
    let dir = resolve_workspaces_dir(&app)?;
    reopen_workspace(&dir, &id)
}

#[tauri::command]
fn delete_workspace_cmd(app: AppHandle, id: String) -> Result<bool, String> {
    let dir = resolve_workspaces_dir(&app)?;
    delete_workspace(&dir, &id)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_app_info,
            read_json_file,
            write_json_file,
            validate_json_cmd,
            format_json_cmd,
            minify_json_cmd,
            list_workspaces_cmd,
            save_workspace_cmd,
            reopen_workspace_cmd,
            delete_workspace_cmd,
        ])
        .run(tauri::generate_context!())
        .expect("error while running JSONDesk Tauri application");
}
