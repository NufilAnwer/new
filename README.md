# JSONDesk by Nufil Labs

**Your JSON workflow, beautifully simplified.**

Format, validate, inspect, and compare JSON files in one fast, local-first desktop application built with **Tauri 2**, **Rust**, **React**, **TypeScript**, and **CodeMirror 6**.

---

## Repository Structure

```text
.
├── app/                     # Tauri 2 desktop application (React + TypeScript + Rust)
│   ├── src/                 # Frontend UI (Editor, Tree Viewer, Compare, Workspaces, Settings, Upgrade)
│   └── src-tauri/           # Rust backend (JSON ops, safe file I/O, workspace persistence, macOS config)
├── packages/
│   ├── json-core/           # @jsondesk/json-core: validator, formatter, minifier, tree, search, deep diff
│   └── licensing/           # @jsondesk/licensing: Polar Customer Portal adapter, mock provider, EntitlementService
├── website/                 # Nufil Labs & JSONDesk 10-page marketing website (Cloudflare Pages)
├── scripts/                 # Icon generator, SHA-256 checksum manifest generator, Cloudflare R2 uploader
├── docs/                    # Polar, Cloudflare, macOS signing, and external setup guides
├── .github/workflows/       # CI, manual macOS DMG build, tag-triggered release pipeline
├── ARCHITECTURE.md
├── ROADMAP.md
├── TESTING.md
├── RELEASE.md
├── SECURITY.md
├── PRIVACY.md
└── CHANGELOG.md
```

---

## Quick Start

### `[WINDOWS]` Local Development & Testing

```powershell
# 1. Install all workspace dependencies
npm install

# 2. Generate desktop icon assets (PNG, ICO, ICNS)
npm run generate:icons

# 3. Build core packages
npm run build:packages

# 4. Run all TypeScript / Vitest suites
npm run test

# 5. Run Rust backend tests
cd app\src-tauri
cargo test
cd ..\..

# 6. Run desktop frontend dev server (browser preview) or website dev server
npm run dev:app
npm run dev:website
```

### `[MACOS]` Building & Testing on a Mac (Apple Silicon / Intel)

```bash
npm install
npm run generate:icons
npm run build:packages
npm --workspace=@jsondesk/app run tauri build -- --bundles dmg,app
```

> **Important:** A successful Windows build or CI check does **not** prove macOS runtime compatibility. Always test the generated `.dmg` on a real Mac before commercial release. See [`TESTING.md`](./TESTING.md) and [`RELEASE.md`](./RELEASE.md).

### `[GITHUB ACTIONS]` Automated macOS Builds

- **CI (`ci.yml`)**: Runs on every pull request and push to `main` (TypeScript typecheck, Vitest suites, production web builds, and Rust `cargo test`).
- **Manual macOS Build (`macos-build.yml`)**: Run from the GitHub Actions tab to build `aarch64-apple-darwin` and/or `x86_64-apple-darwin` `.dmg` installers + SHA-256 checksums (unsigned preview or signed/notarized when Apple secrets are configured).
- **Release (`release.yml`)**: Triggered by pushing a `v*` tag (e.g., `v1.0.0`).

---

## External Service Setup

Before accepting real payments or distributing signed commercial macOS releases:
- Polar Payments & License Keys: [`docs/POLAR_SETUP.md`](./docs/POLAR_SETUP.md)
- Cloudflare Pages & R2 Downloads: [`docs/CLOUDFLARE_SETUP.md`](./docs/CLOUDFLARE_SETUP.md)
- Apple Developer ID Signing & Notarization: [`docs/MACOS_SIGNING.md`](./docs/MACOS_SIGNING.md)
- Full Launch Checklist: [`docs/EXTERNAL_SETUP_CHECKLIST.md`](./docs/EXTERNAL_SETUP_CHECKLIST.md)

---

## Privacy & Security

JSONDesk processes all JSON documents locally on your device. No JSON document contents are uploaded or tracked. See [`SECURITY.md`](./SECURITY.md) and [`PRIVACY.md`](./PRIVACY.md).
