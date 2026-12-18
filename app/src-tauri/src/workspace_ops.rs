use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use crate::file_ops::read_local_json_file;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceRecord {
    pub id: String,
    pub name: String,
    pub file_path: Option<String>,
    pub content_snapshot: String,
    pub compare_right_snapshot: Option<String>,
    pub created_at_ms: u64,
    pub updated_at_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceSaveInput {
    pub id: Option<String>,
    pub name: String,
    pub file_path: Option<String>,
    pub content_snapshot: String,
    pub compare_right_snapshot: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct WorkspaceReopenResult {
    pub workspace: WorkspaceRecord,
    pub resolved_content: String,
    pub linked_file_found: bool,
    pub recovered_from_snapshot: bool,
    pub warning: Option<String>,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn registry_path(base_dir: &Path) -> PathBuf {
    base_dir.join("workspaces.json")
}

pub fn load_workspace_list(base_dir: &Path) -> Result<Vec<WorkspaceRecord>, String> {
    let path = registry_path(base_dir);
    if !path.exists() {
        return Ok(Vec::new());
    }
    let raw = fs::read_to_string(&path)
        .map_err(|e| format!("Failed to read workspace registry: {}", e))?;
    if raw.trim().is_empty() {
        return Ok(Vec::new());
    }
    match serde_json::from_str::<Vec<WorkspaceRecord>>(&raw) {
        Ok(mut list) => {
            list.sort_by(|a, b| b.updated_at_ms.cmp(&a.updated_at_ms));
            Ok(list)
        }
        Err(_) => {
            // Preserve corrupted file as backup instead of deleting user data
            let backup = base_dir.join(format!("workspaces.corrupted.{}.json", now_ms()));
            let _ = fs::copy(&path, &backup);
            Err("Workspace registry was corrupted. A backup was saved and an empty list was loaded.".to_string())
        }
    }
}

fn persist_workspace_list(base_dir: &Path, list: &[WorkspaceRecord]) -> Result<(), String> {
    fs::create_dir_all(base_dir)
        .map_err(|e| format!("Failed to prepare workspace directory: {}", e))?;
    let path = registry_path(base_dir);
    let json = serde_json::to_string_pretty(list)
        .map_err(|e| format!("Failed to serialize workspaces: {}", e))?;
    fs::write(&path, json.as_bytes())
        .map_err(|e| format!("Failed to persist workspace registry: {}", e))?;
    Ok(())
}

pub fn save_workspace(
    base_dir: &Path,
    input: WorkspaceSaveInput,
) -> Result<WorkspaceRecord, String> {
    let clean_name = input.name.trim();
    if clean_name.is_empty() {
        return Err("Workspace name cannot be empty.".to_string());
    }

    let mut list = load_workspace_list(base_dir).unwrap_or_default();
    let timestamp = now_ms();
    let id = input
        .id
        .filter(|v| !v.trim().is_empty())
        .unwrap_or_else(|| format!("ws-{}", timestamp));

    let record = if let Some(existing) = list.iter_mut().find(|w| w.id == id) {
        existing.name = clean_name.to_string();
        existing.file_path = input.file_path.filter(|p| !p.trim().is_empty());
        existing.content_snapshot = input.content_snapshot;
        existing.compare_right_snapshot = input.compare_right_snapshot;
        existing.updated_at_ms = timestamp;
        existing.clone()
    } else {
        let created = WorkspaceRecord {
            id,
            name: clean_name.to_string(),
            file_path: input.file_path.filter(|p| !p.trim().is_empty()),
            content_snapshot: input.content_snapshot,
            compare_right_snapshot: input.compare_right_snapshot,
            created_at_ms: timestamp,
            updated_at_ms: timestamp,
        };
        list.push(created.clone());
        created
    };

    list.sort_by(|a, b| b.updated_at_ms.cmp(&a.updated_at_ms));
    persist_workspace_list(base_dir, &list)?;
    Ok(record)
}

pub fn reopen_workspace(base_dir: &Path, id: &str) -> Result<WorkspaceReopenResult, String> {
    let mut list = load_workspace_list(base_dir)?;
    let idx = list
        .iter()
        .position(|w| w.id == id)
        .ok_or_else(|| format!("Workspace '{}' was not found.", id))?;

    list[idx].updated_at_ms = now_ms();
    let ws = list[idx].clone();
    persist_workspace_list(base_dir, &list)?;

    if let Some(ref linked_path) = ws.file_path {
        match read_local_json_file(linked_path) {
            Ok(file_res) => Ok(WorkspaceReopenResult {
                workspace: ws,
                resolved_content: file_res.content,
                linked_file_found: true,
                recovered_from_snapshot: false,
                warning: None,
            }),
            Err(err) => Ok(WorkspaceReopenResult {
                resolved_content: ws.content_snapshot.clone(),
                workspace: ws,
                linked_file_found: false,
                recovered_from_snapshot: true,
                warning: Some(format!(
                    "Linked file could not be loaded ({}). Recovered your last saved workspace snapshot.",
                    err
                )),
            }),
        }
    } else {
        Ok(WorkspaceReopenResult {
            resolved_content: ws.content_snapshot.clone(),
            workspace: ws,
            linked_file_found: false,
            recovered_from_snapshot: false,
            warning: None,
        })
    }
}

pub fn delete_workspace(base_dir: &Path, id: &str) -> Result<bool, String> {
    let mut list = load_workspace_list(base_dir)?;
    let before = list.len();
    list.retain(|w| w.id != id);
    let removed = list.len() < before;
    if removed {
        persist_workspace_list(base_dir, &list)?;
    }
    Ok(removed)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn unique_ws_dir(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("jsondesk_ws_{}_{}", label, now_ms()));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn saves_lists_and_reopens_workspace() {
        let dir = unique_ws_dir("basic");
        let saved = save_workspace(
            &dir,
            WorkspaceSaveInput {
                id: Some("ws-1".to_string()),
                name: "API Config".to_string(),
                file_path: None,
                content_snapshot: "{\"env\":\"prod\"}".to_string(),
                compare_right_snapshot: None,
            },
        )
        .expect("save ok");

        assert_eq!(saved.name, "API Config");
        let list = load_workspace_list(&dir).expect("list ok");
        assert_eq!(list.len(), 1);

        let reopened = reopen_workspace(&dir, "ws-1").expect("reopen ok");
        assert_eq!(reopened.resolved_content, "{\"env\":\"prod\"}");
        assert!(!reopened.recovered_from_snapshot);
        assert!(reopened.warning.is_none());

        assert!(delete_workspace(&dir, "ws-1").expect("delete ok"));
        assert!(load_workspace_list(&dir).expect("empty ok").is_empty());

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn recovers_gracefully_when_linked_file_is_missing() {
        let dir = unique_ws_dir("missing_file");
        let missing_file = dir.join("deleted_later.json");

        save_workspace(
            &dir,
            WorkspaceSaveInput {
                id: Some("ws-recover".to_string()),
                name: "Recoverable".to_string(),
                file_path: Some(missing_file.to_string_lossy().to_string()),
                content_snapshot: "{\"safe\":true}".to_string(),
                compare_right_snapshot: None,
            },
        )
        .expect("save ok");

        let reopened = reopen_workspace(&dir, "ws-recover").expect("reopen recovers");
        assert!(!reopened.linked_file_found);
        assert!(reopened.recovered_from_snapshot);
        assert_eq!(reopened.resolved_content, "{\"safe\":true}");
        assert!(reopened.warning.is_some());

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn handles_corrupted_registry_without_panicking() {
        let dir = unique_ws_dir("corrupt");
        fs::write(registry_path(&dir), "{ not valid json").unwrap();
        let res = load_workspace_list(&dir);
        assert!(res.is_err());
        let _ = fs::remove_dir_all(&dir);
    }
}
