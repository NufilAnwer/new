use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};

/// 150 MB safety guardrail to prevent accidental OOM when opening huge binary PDFs.
pub const MAX_PDF_FILE_BYTES: u64 = 150 * 1024 * 1024;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BinaryFileReadResult {
    pub path: String,
    pub file_name: String,
    pub bytes_base64: String,
    pub byte_size: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BinaryFileWriteResult {
    pub path: String,
    pub file_name: String,
    pub bytes_written: usize,
}

pub fn validate_path(raw: &str) -> Result<PathBuf, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() {
        return Err("File path cannot be empty.".to_string());
    }
    if trimmed.contains('\0') {
        return Err("File path contains an invalid NUL byte.".to_string());
    }
    let path = PathBuf::from(trimmed);
    if path.as_os_str().is_empty() {
        return Err("File path is invalid.".to_string());
    }
    Ok(path)
}

pub fn extract_file_name(path: &Path) -> String {
    path.file_name()
        .and_then(|n| n.to_str())
        .unwrap_or("document.pdf")
        .to_string()
}

pub fn read_local_binary_file(raw_path: &str) -> Result<BinaryFileReadResult, String> {
    let path = validate_path(raw_path)?;
    if !path.exists() {
        return Err(format!("File not found: {}", path.display()));
    }
    let meta = fs::metadata(&path)
        .map_err(|e| format!("Permission or I/O error inspecting file: {}", e))?;
    if !meta.is_file() {
        return Err("Selected path is a directory, not a file.".to_string());
    }
    if meta.len() == 0 {
        return Err("Selected file is empty (0 bytes).".to_string());
    }
    if meta.len() > MAX_PDF_FILE_BYTES {
        return Err(format!(
            "File exceeds PDFKit's maximum supported size of {} MB.",
            MAX_PDF_FILE_BYTES / (1024 * 1024)
        ));
    }

    let raw_bytes = fs::read(&path)
        .map_err(|e| format!("Unable to read file (permission or I/O error): {}", e))?;
    let byte_size = raw_bytes.len();
    let bytes_base64 = BASE64.encode(&raw_bytes);

    Ok(BinaryFileReadResult {
        path: path.to_string_lossy().to_string(),
        file_name: extract_file_name(&path),
        bytes_base64,
        byte_size,
    })
}

pub fn write_local_binary_file(
    raw_path: &str,
    bytes_base64: &str,
) -> Result<BinaryFileWriteResult, String> {
    let path = validate_path(raw_path)?;
    if path.exists() && path.is_dir() {
        return Err("Cannot overwrite a directory.".to_string());
    }
    if let Some(parent) = path.parent() {
        if !parent.as_os_str().is_empty() && !parent.exists() {
            return Err(format!(
                "Export directory does not exist: {}",
                parent.display()
            ));
        }
    }

    let decoded = BASE64
        .decode(bytes_base64)
        .map_err(|e| format!("Invalid binary payload encoding: {}", e))?;

    fs::write(&path, &decoded)
        .map_err(|e| format!("Failed to export file (permission or disk error): {}", e))?;

    Ok(BinaryFileWriteResult {
        path: path.to_string_lossy().to_string(),
        file_name: extract_file_name(&path),
        bytes_written: decoded.len(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::{SystemTime, UNIX_EPOCH};

    fn unique_dir(tag: &str) -> PathBuf {
        let nanos = SystemTime::now()
            .duration_since(UNIX_EPOCH)
            .unwrap()
            .as_nanos();
        let dir = std::env::temp_dir().join(format!("pdfkit_file_ops_{}_{}", tag, nanos));
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn rejects_invalid_paths_and_missing_files() {
        assert!(validate_path("").is_err());
        assert!(validate_path("bad\0file.pdf").is_err());
        let dir = unique_dir("missing");
        assert!(read_local_binary_file(dir.join("nope.pdf").to_str().unwrap()).is_err());
        assert!(read_local_binary_file(dir.to_str().unwrap()).is_err());
        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn roundtrips_binary_pdf_bytes_safely() {
        let dir = unique_dir("rw");
        let file = dir.join("test.pdf");
        let sample = b"%PDF-1.7\n%%EOF";
        let encoded = BASE64.encode(sample);

        let written = write_local_binary_file(file.to_str().unwrap(), &encoded).expect("write ok");
        assert_eq!(written.bytes_written, sample.len());

        let read = read_local_binary_file(file.to_str().unwrap()).expect("read ok");
        assert_eq!(read.byte_size, sample.len());
        assert_eq!(read.bytes_base64, encoded);

        let _ = fs::remove_dir_all(&dir);
    }
}
