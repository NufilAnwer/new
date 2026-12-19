pub mod file_ops;
pub mod library_ops;
pub mod pdf_ops;

use file_ops::{
    read_local_binary_file, write_local_binary_file, BinaryFileReadResult, BinaryFileWriteResult,
};
use library_ops::{
    delete_workflow, load_recent_docs, load_workflows, record_recent_doc, remove_recent_doc,
    save_workflow, RecentDocInput, RecentDocRecord, SavedWorkflowRecord,
};
use pdf_ops::{
    compress_pdf_bytes, decode_base64_pdf, inspect_pdf_bytes, NativeCompressResult, NativePdfInfo,
};
use serde::Serialize;
use std::path::PathBuf;
use tauri::{AppHandle, Manager};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PdfKitAppInfo {
    pub name: String,
    pub version: String,
    pub vendor: String,
    pub platform: String,
    pub arch: String,
}

fn data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    app.path()
        .app_data_dir()
        .map(|d| d.join("pdfkit-data"))
        .map_err(|e| format!("Unable to resolve application data directory: {}", e))
}

#[tauri::command]
fn get_pdfkit_app_info() -> PdfKitAppInfo {
    PdfKitAppInfo {
        name: "PDFKit".to_string(),
        version: env!("CARGO_PKG_VERSION").to_string(),
        vendor: "Nufil Labs".to_string(),
        platform: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
    }
}

#[tauri::command]
fn read_binary_file(path: String) -> Result<BinaryFileReadResult, String> {
    read_local_binary_file(&path)
}

#[tauri::command]
fn write_binary_file(path: String, bytes_base64: String) -> Result<BinaryFileWriteResult, String> {
    write_local_binary_file(&path, &bytes_base64)
}

#[tauri::command]
fn inspect_pdf_native(bytes_base64: String) -> Result<NativePdfInfo, String> {
    let raw = decode_base64_pdf(&bytes_base64)?;
    inspect_pdf_bytes(&raw)
}

#[tauri::command]
fn compress_pdf_native(bytes_base64: String) -> Result<NativeCompressResult, String> {
    let raw = decode_base64_pdf(&bytes_base64)?;
    compress_pdf_bytes(&raw)
}

#[tauri::command]
fn list_recent_docs_cmd(app: AppHandle) -> Result<Vec<RecentDocRecord>, String> {
    let dir = data_dir(&app)?;
    load_recent_docs(&dir)
}

#[tauri::command]
fn record_recent_doc_cmd(app: AppHandle, input: RecentDocInput) -> Result<RecentDocRecord, String> {
    let dir = data_dir(&app)?;
    record_recent_doc(&dir, input)
}

#[tauri::command]
fn remove_recent_doc_cmd(app: AppHandle, id: String) -> Result<bool, String> {
    let dir = data_dir(&app)?;
    remove_recent_doc(&dir, &id)
}

#[tauri::command]
fn list_workflows_cmd(app: AppHandle) -> Result<Vec<SavedWorkflowRecord>, String> {
    let dir = data_dir(&app)?;
    load_workflows(&dir)
}

#[tauri::command]
fn save_workflow_cmd(
    app: AppHandle,
    workflow: SavedWorkflowRecord,
) -> Result<SavedWorkflowRecord, String> {
    let dir = data_dir(&app)?;
    save_workflow(&dir, workflow)
}

#[tauri::command]
fn delete_workflow_cmd(app: AppHandle, id: String) -> Result<bool, String> {
    let dir = data_dir(&app)?;
    delete_workflow(&dir, &id)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            get_pdfkit_app_info,
            read_binary_file,
            write_binary_file,
            inspect_pdf_native,
            compress_pdf_native,
            list_recent_docs_cmd,
            record_recent_doc_cmd,
            remove_recent_doc_cmd,
            list_workflows_cmd,
            save_workflow_cmd,
            delete_workflow_cmd,
        ])
        .run(tauri::generate_context!())
        .expect("error while running PDFKit Tauri application");
}
