# JSONDesk 48-Hour Sprint Roadmap

**Owner:** Nufil Labs  
**Target Release:** v1.0.0  

---

## Phase 1 (Hours 0–6) — Environment, Architecture & Foundation
- [x] Inspect Windows host toolchain (Node 24, npm 11, Git, MSVC 2022, WebView2, install Rust/Cargo)
- [x] Verify official docs for Tauri 2, CodeMirror 6 vs. Monaco, and Polar Customer Portal License Key API
- [x] Author `ARCHITECTURE.md`, `ROADMAP.md`, `SECURITY.md`, `PRIVACY.md`, `CHANGELOG.md`
- [x] Initialize npm workspaces monorepo (`packages/json-core`, `packages/licensing`, `app`, `website`)
- [x] Generate valid desktop icon assets and establish dark/light design tokens

## Phase 2 (Hours 6–16) — Core Editor, Validator & File Operations
- [x] Implement `@jsondesk/json-core` validator (line/column error reporting, empty/invalid/unicode/large input)
- [x] Implement formatter, minifier, key sorting, and TypeScript interface generator
- [x] Build Rust backend (`json_ops`, `file_ops`, `workspace_ops`) with Tauri 2 commands and capabilities
- [x] Build CodeMirror 6 JSON editor with syntax highlighting, line numbers, folding, undo/redo, copy/paste, clear, file size metrics, drag-and-drop, open/save/save-as/export, and keyboard shortcuts

## Phase 3 (Hours 16–24) — Tree Viewer & Structural Comparison
- [x] Implement hierarchical JSON Tree Viewer (expand/collapse, expand all, collapse all, array indexes, type badges, copy value, Pro copy property path, Pro tree search)
- [x] Implement side-by-side Structural JSON Comparison engine (added, removed, modified, nested objects, arrays, summary counts, clear visual indicators)
- [x] Write comprehensive unit tests for JSON engine, tree, and comparison

## Phase 4 (Hours 24–32) — Workspaces, Settings & Polar Licensing
- [x] Build `@jsondesk/licensing` with `PolarLicenseAdapter`, `MockLicenseAdapter`, and centralized `EntitlementService`
- [x] Implement Workspaces (create, save, reopen, recent workspaces, local persistence, recovery from missing files)
- [x] Implement Settings (dark/light theme, indentation, font size, word wrap, license management, About & version info)
- [x] Implement Upgrade to Pro view with Polar checkout link and license key activation/validation/deactivation

## Phase 5 (Hours 32–40) — Marketing Website, Cloudflare & GitHub Actions macOS Pipeline
- [x] Build responsive 10-page Nufil Labs / JSONDesk website (`Home`, `Product`, `Features`, `Pricing`, `Download`, `FAQ`, `Contact`, `Privacy`, `Terms`, `Refund`)
- [x] Configure Cloudflare Pages deployment and Cloudflare R2 installer delivery scripts/docs
- [x] Configure GitHub Actions workflows (`ci.yml`, `macos-build.yml`, `release.yml`) for `aarch64-apple-darwin` and `x86_64-apple-darwin`, DMG bundling, SHA-256 checksums, and optional Apple signing/notarization

## Phase 6 (Hours 40–48) — Verification, Security Audit & Launch Readiness
- [x] Run full automated test suites (Vitest across `json-core`, `licensing`, `app`, `website`, plus `cargo test` in `app/src-tauri`)
- [x] Run production builds (`app` frontend + Rust check/build, `website` static build)
- [x] Perform security and privacy audit (verify zero hardcoded secrets, zero document exfiltration, clean capabilities)
- [x] Finalize `README.md`, `TESTING.md`, `RELEASE.md`, and `docs/EXTERNAL_SETUP_CHECKLIST.md`

---

## Post-v1.0.0 Backlog (Not Included in v1)
- macOS real-device verification on borrowed Apple Silicon & Intel Macs
- Paid Apple Developer Program enrollment ($99/year) for Developer ID signing & notarization
- Live Polar production product + checkout link activation
- Live Cloudflare Pages + R2 deployment with custom domain
- JSON Schema validation & auto-update channel (`tauri-plugin-updater`)
