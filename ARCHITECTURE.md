# JSONDesk Architecture

**Owner:** Nufil Labs  
**Product:** JSONDesk (v1.0.0)  
**Target Platform:** macOS (`aarch64-apple-darwin`, `x86_64-apple-darwin`) — developed & verified cross-platform on Windows + GitHub Actions macOS runners.

---

## 1. Architectural Principles

1. **Offline-First & Local-First:** All JSON parsing, formatting, minifying, tree inspection, diffing, and workspace operations execute locally on the user's machine. Zero document contents ever leave the device.
2. **Modular Monorepo:** Core domain logic (`@jsondesk/json-core`) and licensing/entitlements (`@jsondesk/licensing`) live in framework-agnostic TypeScript packages with strict contracts and dedicated unit test suites, cleanly separated from UI components (`app/`) and marketing site (`website/`).
3. **Strict Security Boundary:** Private API tokens (Polar organization access tokens, Cloudflare R2 credentials, Apple signing certificates) are **never** embedded in the desktop binary, frontend bundle, or Git repository. Desktop license validation uses Polar's official unauthenticated Customer Portal license-key endpoints (`POST /v1/customer-portal/license-keys/{activate,validate,deactivate}`).
4. **Honest Entitlement Separation:** License state, activation state, Pro feature entitlements, network state, upgrade UI, and license API adapters are cleanly decoupled inside `@jsondesk/licensing`. Free features always work offline without a license key, and local user files are never deleted or locked due to licensing errors.

---

## 2. Technology Decisions

### Desktop Runtime: Tauri 2 + Rust + React + TypeScript + Vite
- Native macOS WKWebView runtime yields small binaries (~8–15 MB) and low idle RAM compared to Electron.
- Tauri 2 capability-based permissions (`app/src-tauri/capabilities/default.json`) enforce least-privilege access to dialogs, file operations, and URL opener.
- Rust backend (`app/src-tauri/src/`) handles safe local file reading/writing/exporting with path validation, workspace persistence, and native Rust JSON processing commands.

### Code Editor Evaluation: CodeMirror 6 vs. Monaco Editor

| Criterion | CodeMirror 6 (Selected) | Monaco Editor |
|---|---|---|
| Bundle Size | ~300 KB modular ES modules | ~5–10 MB monolithic + web workers |
| Cold Start in WKWebView / WebView2 | Instantaneous | Noticeable worker boot latency |
| Multi-Pane Memory (Compare View) | Minimal overhead per editor instance | Heavy per-model memory footprint |
| Vite / Tauri Packaging | Zero worker copy hacks; clean tree-shaking | Requires manual worker asset routing |
| JSON Support | `@codemirror/lang-json`, folding, linting, bracket matching, search, undo/redo, custom themes | Built-in JSON + schema service |

**Decision:** **CodeMirror 6** is selected for JSONDesk v1 to prioritize desktop responsiveness, lean installer size, multi-pane Compare efficiency, and clean Vite/Tauri 2 bundling.

### Payments & Licensing: Polar
- Product model: One-time purchase (`$9.99` proposed) with a Polar License Key Benefit.
- Public Client Endpoints (verified against Polar API v1):
  - `POST /v1/customer-portal/license-keys/activate`
  - `POST /v1/customer-portal/license-keys/validate`
  - `POST /v1/customer-portal/license-keys/deactivate`
- Adapter pattern: `LicenseApiAdapter` interface supports both `PolarLicenseAdapter` (live HTTP client targeting `api.polar.sh` or `sandbox-api.polar.sh`) and `MockLicenseAdapter` (deterministic offline/test provider when credentials are not configured).

### Distribution & Web Infrastructure
- **Website Hosting:** Cloudflare Pages (`website/` static React + Vite build).
- **Installer Storage:** Cloudflare R2 public downloads bucket (`downloads.nufillabs.com` or R2 public URL) with versioned DMG artifacts and SHA-256 checksum manifests.
- **macOS Builds:** GitHub Actions `macos-latest` runners using `tauri-apps/tauri-action@v0` for `aarch64-apple-darwin` and `x86_64-apple-darwin`, with optional Apple Developer ID signing, hardened runtime, notarization, and ticket stapling when Apple credentials are present in repository secrets.

---

## 3. Repository Layout

```text
.
├── .github/workflows/       # CI, manual macOS build, tag-triggered release + R2 upload
├── app/                     # Tauri 2 desktop application
│   ├── src/                 # React + TypeScript + CodeMirror 6 frontend
│   └── src-tauri/           # Rust backend, capabilities, entitlements, icons, tauri.conf.json
├── packages/
│   ├── json-core/           # @jsondesk/json-core: validate, format, minify, tree, search, diff, utilities
│   └── licensing/           # @jsondesk/licensing: Polar adapter, mock provider, EntitlementService
├── website/                 # Nufil Labs & JSONDesk marketing website (10 pages, Cloudflare Pages)
├── scripts/                 # Icon generator, SHA-256 checksum generator, R2 upload utility
├── docs/                    # Polar, Cloudflare, macOS signing, and external setup guides
├── ARCHITECTURE.md
├── ROADMAP.md
├── TESTING.md
├── RELEASE.md
├── SECURITY.md
├── PRIVACY.md
├── CHANGELOG.md
└── README.md
```

---

## 4. Shared Module Boundaries & Contracts

### `@jsondesk/json-core`
- `validateJson(input: string): ValidationResult` — distinguishes empty input, valid JSON (with parsed value, root type, byte size, key/node count), and syntax errors (with message, line, column, offset). Never mutates or destroys invalid user text.
- `formatJson(input: string, indent?: number | '\t'): FormatResult`
- `minifyJson(input: string): FormatResult`
- `sortJsonKeys(input: string, indent?: number | '\t'): FormatResult` (Pro developer utility)
- `jsonToTypeScript(input: string, rootName?: string): FormatResult` (Pro developer utility)
- `buildJsonTree(value: unknown): JsonTreeNode` — structured nodes with deterministic IDs, JSONPath (`$.items[0].name`), dot/bracket path, type metadata, child count, and preview value.
- `searchJsonTree(root: JsonTreeNode, query: string): Set<string>` — returns matching node IDs plus ancestor path IDs for automatic expansion.
- `compareJson(left: unknown, right: unknown): DiffResult` — structural deep comparison for objects, nested objects, arrays (index-aware + added/removed elements), primitive type/value changes, and summary counters (`added`, `removed`, `modified`, `unchanged`, `totalChanges`).

### `@jsondesk/licensing`
- Separate state slices:
  - `licenseStatus`: `'none' | 'granted' | 'revoked' | 'disabled' | 'expired' | 'invalid'`
  - `activationStatus`: `'unactivated' | 'activating' | 'activated' | 'deactivating' | 'limit_reached' | 'error'`
  - `networkState`: `'idle' | 'online' | 'offline' | 'error'`
  - `entitlements`: `EntitlementMap` (`editor`, `formatter`, `minifier`, `validator`, `basicTree`, `fileImportExport` = always free; `compare`, `advancedTree`, `propertyPathCopy`, `savedWorkspaces`, `devUtilities` = Pro)
- `LicenseApiAdapter`: `activate()`, `validate()`, `deactivate()`.
- `EntitlementService`: single source of truth queried via `canUse(feature)` and `getSnapshot()`; persists only local license record (key, displayKey, activationId, validatedAt, status) via injected storage adapter.

### Rust Backend (`app/src-tauri/src/`)
- `json_ops.rs`: Native Rust validation, formatting, minification, and document metrics via `serde_json` (unit-tested with `cargo test`).
- `file_ops.rs`: Validated path checks (rejects null bytes / unsafe paths, enforces max size safety guardrails), UTF-8 file read, atomic-style write, and export.
- `workspace_ops.rs`: Local JSON workspace registry stored in the app's local config directory (`workspaces.json`), supporting create, save, list, reopen, delete, and graceful recovery when referenced files are missing on disk.
