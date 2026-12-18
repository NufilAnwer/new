use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

/// 50 MB safety cap to prevent accidental memory exhaustion when opening huge files.
pub const MAX_JSON_FILE_BYTES: u64 = 50 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileReadResult {
    pub path: String,
    pub file_name: String,
    pub content: String,
    pub bytes: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FileWriteResult {
    pub path: String,
    pub file_name: String,
    pub bytes_written: usize,
}

pub fn validate_file_path(raw: &str) -> Result<PathBuf, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("File path cannot be empty.".to_string());
    }
    if trimmed.contains('\0') {
        return Err("File path contains invalid NUL byte.".to_string());
    }
    let path = PathBuf::from(trimmed);
    if path.as_os_str().is_empty() {
        return Err("File path is invalid.".to_string());
    }
    Ok(path)
}

pub fn file_name_from_path(path: &Path) -> String {
    path.file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("untitled.json")
        .to_string()
}

pub fn read_local_json_file(raw_path: &str) -> Result<FileReadResult, String> {
    let path = validate_file_path(raw_path)?;
    if !path.exists() {
        return Err(format!("File not found: {}", path.display()));
    }
    let meta = fs::metadata(&path).map_err(|e| format!("Unable to inspect file: {}", e))?;
    if !meta.is_file() {
        return Err("Selected path is a directory, not a file.".to_string());
    }
    if meta.len() > MAX_JSON_FILE_BYTES {
        return Err(format!(
            "File exceeds the maximum supported size of {} MB.",
            MAX_JSON_FILE_BYTES / (1024 * 1024)
        ));
    }

    let content = fs::read_to_string(&path)
        .map_err(|e| format!("Unable to read file as UTF-8 text: {}", e))?;
    let bytes = content.len();

    Ok(FileReadResult {
        path: path.to_string_lossy().to_string(),
        file_name: file_name_from_path(&path),
        content,
        bytes,
    })
}

pub fn write_local_json_file(raw_path: &str, content: &str) -> Result<FileWriteResult, String> {
    let path = validate_file_path(raw_path)?;
    if path.exists() && path.is_dir() {
        return Err("Cannot overwrite a directory.".to_string());
    }
    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() && !parent.exists() {
            return Err(format!(
                "Destination directory does not exist: {}",
                parent.display()
            ));
        }
    }

    fs::write(&path, content.as_bytes()).map_err(|e| format!("Unable to write file: {}", e))?;

    Ok(FileWriteResult {
        path: path.to_string_lossy().to_string(),
        file_name: file_name_from_path(&path),
        bytes_written: content.len(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn unique_temp_dir(label: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("jsondesk_file_ops_{}_{}", label, nanos));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn rejects_empty_and_nul_paths() {
        assert!(validate_file_path("").is_err());
        assert!(validate_file_path("   ").is_err());
        assert!(validate_file_path("bad\0path.json").is_err());
    }

    #[test]
    fn writes_and_reads_json_file_safely() {
        let dir = unique_temp_dir("rw");
        let file = dir.join("sample.json");
        let payload = "{\"product\":\"JSONDesk\",\"offline\":true}";

        let written = write_local_json_file(file.to_str().unwrap(), payload).expect("write ok");
        assert_eq!(written.file_name, "sample.json");
        assert_eq!(written.bytes_written, payload.len());

        let read = read_local_json_file(file.to_str().unwrap()).expect("read ok");
        assert_eq!(read.content, payload);
        assert_eq!(read.bytes, payload.len());

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn returns_clear_error_for_missing_file_or_directory() {
        let dir = unique_temp_dir("missing");
        let missing = dir.join("does-not-exist.json");
        assert!(read_local_json_file(missing.to_str().unwrap()).is_err());
        assert!(read_local_json_file(dir.to_str().unwrap()).is_err());
        let _ = fs::remove_dir_all(&dir);
    }
}
