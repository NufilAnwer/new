use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentDocRecord {
    pub id: String,
    pub name: String,
    pub file_path: Option<String>,
    pub page_count: usize,
    pub byte_size: usize,
    pub opened_at_ms: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RecentDocInput {
    pub name: String,
    pub file_path: Option<String>,
    pub page_count: usize,
    pub byte_size: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SavedWorkflowRecord {
    pub id: String,
    pub name: String,
    pub description: String,
    pub steps: Vec<Value>,
    pub created_at_ms: u64,
    pub updated_at_ms: u64,
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

fn recent_file(base_dir: &Path) -> PathBuf {
    base_dir.join("recent_docs.json")
}

fn workflows_file(base_dir: &Path) -> PathBuf {
    base_dir.join("workflows.json")
}

pub fn load_recent_docs(base_dir: &Path) -> Result<Vec<RecentDocRecord>, String> {
    let path = recent_file(base_dir);
    if !path.exists() {
        return Ok(Vec::new());
    }
    let raw =
        fs::read_to_string(&path).map_err(|e| format!("Failed to read recent docs: {}", e))?;
    if raw.trim().is_empty() {
        return Ok(Vec::new());
    }
    match serde_json::from_str::<Vec<RecentDocRecord>>(&raw) {
        Ok(mut list) => {
            list.sort_by(|a, b| b.opened_at_ms.cmp(&a.opened_at_ms));
            Ok(list)
        }
        Err(_) => Ok(Vec::new()),
    }
}

pub fn record_recent_doc(
    base_dir: &Path,
    input: RecentDocInput,
) -> Result<RecentDocRecord, String> {
    fs::create_dir_all(base_dir).map_err(|e| format!("Unable to create data directory: {}", e))?;
    let mut list = load_recent_docs(base_dir).unwrap_or_default();
    let ts = now_ms();

    list.retain(|d| match (&d.file_path, &input.file_path) {
        (Some(a), Some(b)) => a != b,
        _ => d.name != input.name,
    });

    let rec = RecentDocRecord {
        id: format!("doc-{}", ts),
        name: input.name,
        file_path: input.file_path,
        page_count: input.page_count,
        byte_size: input.byte_size,
        opened_at_ms: ts,
    };
    list.insert(0, rec.clone());
    list.truncate(20);

    let json = serde_json::to_string_pretty(&list).map_err(|e| e.to_string())?;
    fs::write(recent_file(base_dir), json.as_bytes()).map_err(|e| e.to_string())?;
    Ok(rec)
}

pub fn remove_recent_doc(base_dir: &Path, id: &str) -> Result<bool, String> {
    let mut list = load_recent_docs(base_dir)?;
    let before = list.len();
    list.retain(|d| d.id != id);
    let changed = list.len() < before;
    if changed {
        let json = serde_json::to_string_pretty(&list).map_err(|e| e.to_string())?;
        fs::write(recent_file(base_dir), json.as_bytes()).map_err(|e| e.to_string())?;
    }
    Ok(changed)
}

pub fn load_workflows(base_dir: &Path) -> Result<Vec<SavedWorkflowRecord>, String> {
    let path = workflows_file(base_dir);
    if !path.exists() {
        return Ok(Vec::new());
    }
    let raw = fs::read_to_string(&path).map_err(|e| format!("Failed to read workflows: {}", e))?;
    if raw.trim().is_empty() {
        return Ok(Vec::new());
    }
    match serde_json::from_str::<Vec<SavedWorkflowRecord>>(&raw) {
        Ok(mut list) => {
            list.sort_by(|a, b| b.updated_at_ms.cmp(&a.updated_at_ms));
            Ok(list)
        }
        Err(_) => Err("Saved workflows file was corrupted and could not be parsed.".to_string()),
    }
}

pub fn save_workflow(
    base_dir: &Path,
    mut workflow: SavedWorkflowRecord,
) -> Result<SavedWorkflowRecord, String> {
    if workflow.name.trim().is_empty() {
        return Err("Workflow name cannot be empty.".to_string());
    }
    fs::create_dir_all(base_dir).map_err(|e| format!("Unable to create data directory: {}", e))?;
    let mut list = load_workflows(base_dir).unwrap_or_default();
    let ts = now_ms();
    workflow.name = workflow.name.trim().to_string();
    workflow.updated_at_ms = ts;
    if workflow.id.trim().is_empty() {
        workflow.id = format!("wf-{}", ts);
        workflow.created_at_ms = ts;
    }

    if let Some(existing) = list.iter_mut().find(|w| w.id == workflow.id) {
        *existing = workflow.clone();
    } else {
        list.insert(0, workflow.clone());
    }

    let json = serde_json::to_string_pretty(&list).map_err(|e| e.to_string())?;
    fs::write(workflows_file(base_dir), json.as_bytes()).map_err(|e| e.to_string())?;
    Ok(workflow)
}

pub fn delete_workflow(base_dir: &Path, id: &str) -> Result<bool, String> {
    let mut list = load_workflows(base_dir)?;
    let before = list.len();
    list.retain(|w| w.id != id);
    let changed = list.len() < before;
    if changed {
        let json = serde_json::to_string_pretty(&list).map_err(|e| e.to_string())?;
        fs::write(workflows_file(base_dir), json.as_bytes()).map_err(|e| e.to_string())?;
    }
    Ok(changed)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(tag: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("pdfkit_lib_{}_{}", tag, now_ms()));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn stores_recent_docs_and_saved_workflows() {
        let dir = temp_dir("store");
        let rec = record_recent_doc(
            &dir,
            RecentDocInput {
                name: "Contract.pdf".to_string(),
                file_path: Some("/tmp/Contract.pdf".to_string()),
                page_count: 12,
                byte_size: 42000,
            },
        )
        .expect("record ok");

        assert_eq!(load_recent_docs(&dir).unwrap().len(), 1);
        assert!(remove_recent_doc(&dir, &rec.id).unwrap());
        assert!(load_recent_docs(&dir).unwrap().is_empty());

        let wf = save_workflow(
            &dir,
            SavedWorkflowRecord {
                id: String::new(),
                name: "Client Packet".to_string(),
                description: "Watermark and compress".to_string(),
                steps: vec![serde_json::json!({"type": "compress", "stripMetadata": true})],
                created_at_ms: 0,
                updated_at_ms: 0,
            },
        )
        .expect("save wf ok");

        assert_eq!(load_workflows(&dir).unwrap().len(), 1);
        assert!(delete_workflow(&dir, &wf.id).unwrap());
        assert!(load_workflows(&dir).unwrap().is_empty());

        let _ = fs::remove_dir_all(&dir);
    }
}
