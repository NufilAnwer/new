use serde::{Deserialize, Serialize};
use serde_json::ser::{PrettyFormatter, Serializer};
use serde_json::Value;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct NativeJsonError {
    pub message: String,
    pub line: Option<usize>,
    pub column: Option<usize>,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct NativeValidationResult {
    pub status: String, // "empty" | "valid" | "invalid"
    pub valid: bool,
    pub bytes: usize,
    pub lines: usize,
    pub root_type: Option<String>,
    pub error: Option<NativeJsonError>,
}

fn count_lines(input: &str) -> usize {
    if input.is_empty() {
        return 0;
    }
    input.bytes().filter(|b| *b == b'\n').count() + 1
}

fn value_type_label(val: &Value) -> &'static str {
    match val {
        Value::Null => "null",
        Value::Bool(_) => "boolean",
        Value::Number(_) => "number",
        Value::String(_) => "string",
        Value::Array(_) => "array",
        Value::Object(_) => "object",
    }
}

pub fn validate_json_native(input: &str) -> NativeValidationResult {
    let bytes = input.len();
    let lines = count_lines(input);

    if input.trim().is_empty() {
        return NativeValidationResult {
            status: "empty".to_string(),
            valid: false,
            bytes,
            lines,
            root_type: None,
            error: None,
        };
    }

    match serde_json::from_str::<Value>(input) {
        Ok(value) => NativeValidationResult {
            status: "valid".to_string(),
            valid: true,
            bytes,
            lines,
            root_type: Some(value_type_label(&value).to_string()),
            error: None,
        },
        Err(err) => NativeValidationResult {
            status: "invalid".to_string(),
            valid: false,
            bytes,
            lines,
            root_type: None,
            error: Some(NativeJsonError {
                message: err.to_string(),
                line: Some(err.line()),
                column: Some(err.column()),
            }),
        },
    }
}

pub fn format_json_native(input: &str, indent: &str) -> Result<String, NativeJsonError> {
    if input.trim().is_empty() {
        return Err(NativeJsonError {
            message: "Document is empty. Enter JSON to format.".to_string(),
            line: Some(1),
            column: Some(1),
        });
    }

    let value = serde_json::from_str::<Value>(input).map_err(|err| NativeJsonError {
        message: err.to_string(),
        line: Some(err.line()),
        column: Some(err.column()),
    })?;

    let safe_indent = match indent {
        "2" | "  " => "  ",
        "4" | "    " => "    ",
        "\t" | "tab" => "\t",
        _ => "  ",
    };

    let mut buf = Vec::with_capacity(input.len() + 64);
    let formatter = PrettyFormatter::with_indent(safe_indent.as_bytes());
    let mut ser = Serializer::with_formatter(&mut buf, formatter);
    value.serialize(&mut ser).map_err(|err| NativeJsonError {
        message: err.to_string(),
        line: None,
        column: None,
    })?;

    String::from_utf8(buf).map_err(|err| NativeJsonError {
        message: err.to_string(),
        line: None,
        column: None,
    })
}

pub fn minify_json_native(input: &str) -> Result<String, NativeJsonError> {
    if input.trim().is_empty() {
        return Err(NativeJsonError {
            message: "Document is empty. Enter JSON to minify.".to_string(),
            line: Some(1),
            column: Some(1),
        });
    }

    let value = serde_json::from_str::<Value>(input).map_err(|err| NativeJsonError {
        message: err.to_string(),
        line: Some(err.line()),
        column: Some(err.column()),
    })?;

    serde_json::to_string(&value).map_err(|err| NativeJsonError {
        message: err.to_string(),
        line: None,
        column: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_empty_input() {
        let res = validate_json_native("   \n ");
        assert_eq!(res.status, "empty");
        assert!(!res.valid);
    }

    #[test]
    fn validates_all_json_types_unicode_and_escapes() {
        let doc = r#"{
            "str": "hello \"escaped\"\nاردو 🚀",
            "num": -42.5e2,
            "boolT": true,
            "boolF": false,
            "nil": null,
            "arr": [1, {"nested": [true, false]}]
        }"#;
        let res = validate_json_native(doc);
        assert!(res.valid);
        assert_eq!(res.status, "valid");
        assert_eq!(res.root_type.as_deref(), Some("object"));
    }

    #[test]
    fn reports_line_and_column_on_invalid_json() {
        let broken = "{\n  \"ok\": true,\n  \"bad\": [1, 2, ]\n}";
        let res = validate_json_native(broken);
        assert!(!res.valid);
        assert_eq!(res.status, "invalid");
        let err = res.error.expect("expected error");
        assert_eq!(err.line, Some(3));
        assert!(err.column.unwrap_or(0) >= 15);
    }

    #[test]
    fn formats_and_minifies_json() {
        let raw = r#"{"a":1,"b":[true,null]}"#;
        let formatted = format_json_native(raw, "2").expect("format ok");
        assert!(formatted.contains("\n  \"a\": 1"));

        let tabbed = format_json_native(raw, "\t").expect("tab format ok");
        assert!(tabbed.contains("\n\t\"a\": 1"));

        let minified = minify_json_native(&formatted).expect("minify ok");
        assert_eq!(minified, raw);
    }

    #[test]
    fn handles_large_json_document() {
        let items: Vec<String> = (0..1500)
            .map(|i| format!(r#"{{"id":{},"name":"item-{}"}}"#, i, i))
            .collect();
        let big = format!("[{}]", items.join(","));
        let res = validate_json_native(&big);
        assert!(res.valid);
        assert_eq!(res.root_type.as_deref(), Some("array"));
    }
}
