use base64::engine::general_purpose::STANDARD as BASE64;
use base64::Engine;
use lopdf::Document;
use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NativePdfInfo {
    pub page_count: usize,
    pub byte_size: usize,
    pub is_encrypted: bool,
    pub pdf_version: String,
    pub title: Option<String>,
    pub author: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct NativeCompressResult {
    pub bytes_base64: String,
    pub original_bytes: usize,
    pub compressed_bytes: usize,
    pub saved_bytes: usize,
}

fn read_info_string(doc: &Document, key: &[u8]) -> Option<String> {
    let info_ref = doc.trailer.get(b"Info").ok()?.as_reference().ok()?;
    let info_dict = doc.get_dictionary(info_ref).ok()?;
    let obj = info_dict.get(key).ok()?;
    match obj {
        lopdf::Object::String(bytes, _) => {
            let text = String::from_utf8_lossy(bytes).trim().to_string();
            if text.is_empty() {
                None
            } else {
                Some(text)
            }
        }
        _ => None,
    }
}

pub fn inspect_pdf_bytes(raw: &[u8]) -> Result<NativePdfInfo, String> {
    if raw.is_empty() {
        return Err("PDF file is empty (0 bytes).".to_string());
    }
    let header_len = raw.len().min(1024);
    let header_str = String::from_utf8_lossy(&raw[..header_len]);
    if !header_str.contains("%PDF-") {
        return Err("File does not have a valid %PDF- header and may be corrupted.".to_string());
    }

    let doc = Document::load_mem(raw).map_err(|e| {
        format!(
            "Unable to parse PDF structure (corrupt or unsupported PDF): {}",
            e
        )
    })?;

    let is_encrypted = doc.is_encrypted();
    if is_encrypted {
        return Err(
            "This PDF is encrypted or password-protected. PDFKit does not bypass PDF security restrictions without authorization."
                .to_string(),
        );
    }

    let page_count = doc.get_pages().len();
    Ok(NativePdfInfo {
        page_count,
        byte_size: raw.len(),
        is_encrypted,
        pdf_version: doc.version.clone(),
        title: read_info_string(&doc, b"Title"),
        author: read_info_string(&doc, b"Author"),
    })
}

pub fn compress_pdf_bytes(raw: &[u8]) -> Result<NativeCompressResult, String> {
    if raw.is_empty() {
        return Err("PDF file is empty.".to_string());
    }
    let mut doc = Document::load_mem(raw)
        .map_err(|e| format!("Unable to parse PDF for compression: {}", e))?;
    if doc.is_encrypted() {
        return Err("Encrypted PDFs cannot be modified without authorization.".to_string());
    }

    doc.prune_objects();
    doc.delete_zero_length_streams();
    doc.compress();

    let mut out = Vec::with_capacity(raw.len());
    doc.save_to(&mut out)
        .map_err(|e| format!("Failed to serialize compressed PDF: {}", e))?;

    let original_bytes = raw.len();
    let compressed_bytes = out.len();
    let saved_bytes = original_bytes.saturating_sub(compressed_bytes);

    Ok(NativeCompressResult {
        bytes_base64: BASE64.encode(&out),
        original_bytes,
        compressed_bytes,
        saved_bytes,
    })
}

pub fn decode_base64_pdf(encoded: &str) -> Result<Vec<u8>, String> {
    BASE64
        .decode(encoded)
        .map_err(|e| format!("Invalid base64 PDF payload: {}", e))
}

#[cfg(test)]
mod tests {
    use super::*;
    use lopdf::content::{Content, Operation};
    use lopdf::{dictionary, Object, Stream};

    fn build_valid_pdf_bytes(page_count: usize) -> Vec<u8> {
        let mut doc = Document::with_version("1.5");
        let pages_id = doc.new_object_id();
        let font_id = doc.add_object(dictionary! {
            "Type" => "Font",
            "Subtype" => "Type1",
            "BaseFont" => "Helvetica",
        });
        let resources_id = doc.add_object(dictionary! {
            "Font" => dictionary! { "F1" => font_id },
        });

        let mut kids = Vec::new();
        for i in 1..=page_count {
            let content = Content {
                operations: vec![
                    Operation::new("BT", vec![]),
                    Operation::new("Tf", vec!["F1".into(), 14.into()]),
                    Operation::new("Td", vec![72.into(), 720.into()]),
                    Operation::new(
                        "Tj",
                        vec![Object::string_literal(format!(
                            "PDFKit Rust Test Page {}",
                            i
                        ))],
                    ),
                    Operation::new("ET", vec![]),
                ],
            };
            let content_id = doc.add_object(Stream::new(dictionary! {}, content.encode().unwrap()));
            let page_id = doc.add_object(dictionary! {
                "Type" => "Page",
                "Parent" => pages_id,
                "Contents" => content_id,
                "Resources" => resources_id,
                "MediaBox" => vec![0.into(), 0.into(), 612.into(), 792.into()],
            });
            kids.push(page_id.into());
        }

        let pages = dictionary! {
            "Type" => "Pages",
            "Kids" => kids,
            "Count" => page_count as i64,
        };
        doc.objects.insert(pages_id, Object::Dictionary(pages));

        let catalog_id = doc.add_object(dictionary! {
            "Type" => "Catalog",
            "Pages" => pages_id,
        });
        doc.trailer.set("Root", catalog_id);

        let mut out = Vec::new();
        doc.save_to(&mut out).unwrap();
        out
    }

    #[test]
    fn inspects_and_compresses_valid_pdf() {
        let raw = build_valid_pdf_bytes(3);
        let info = inspect_pdf_bytes(&raw).expect("inspect ok");
        assert_eq!(info.page_count, 3);
        assert!(!info.is_encrypted);

        let compressed = compress_pdf_bytes(&raw).expect("compress ok");
        assert!(compressed.compressed_bytes > 0);
        let decoded = decode_base64_pdf(&compressed.bytes_base64).expect("decode ok");
        let after = inspect_pdf_bytes(&decoded).expect("re-inspect ok");
        assert_eq!(after.page_count, 3);
    }

    #[test]
    fn rejects_empty_and_corrupt_pdfs() {
        assert!(inspect_pdf_bytes(&[]).is_err());
        assert!(inspect_pdf_bytes(b"random garbage bytes").is_err());
        assert!(inspect_pdf_bytes(b"%PDF-1.7\nbroken stream").is_err());
    }
}
