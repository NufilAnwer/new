# JSONDesk Testing & Verification Guide

This document covers automated test commands, the functional QA test matrix, and the **Borrowed Mac Verification Protocol** for validating both unsigned internal test builds and signed/notarized commercial releases.

Every command block is labeled with its target environment: `[WINDOWS]`, `[MACOS]`, `[GITHUB ACTIONS]`, or `[EXTERNAL ACCOUNT SETUP]`.

---

## 1. Automated Test Suite

### Run All Checks on Windows (Primary Dev Machine)

**[WINDOWS]**
```powershell
# Install dependencies matching package-lock.json
npm ci

# Typecheck all workspaces (@jsondesk/json-core, @jsondesk/licensing, @jsondesk/app, @jsondesk/website)
npm run typecheck

# Run all JS/TS unit & component tests
npm run test

# Build all packages, desktop frontend, and marketing website
npm run build

# Run Rust tests for the Tauri backend
Push-Location app\src-tauri
cargo fmt --check
cargo check --all-targets
cargo test
Pop-Location
```

### Run Individual Workspace Tests

**[WINDOWS]**
```powershell
npm --workspace=@jsondesk/json-core run test
npm --workspace=@jsondesk/licensing run test
npm --workspace=@jsondesk/app run test
npm --workspace=@jsondesk/website run test
```

**[MACOS]**
```bash
npm ci
npm run typecheck
npm run test
npm run build
(cd app/src-tauri && cargo fmt --check && cargo check --all-targets && cargo test)
```

### Verify Release Utility Scripts Locally

**[WINDOWS]**
```powershell
# Validate Node script syntax
node --check scripts/generate-icons.mjs
node --check scripts/generate-checksums.mjs
node --check scripts/upload-r2.mjs

# Test icon generation into a temporary directory (without modifying app/)
node scripts/generate-icons.mjs --out "$env:TEMP\jsondesk-icons-test"

# Test checksum + manifest generation and R2 dry-run
New-Item -ItemType Directory -Force -Path "$env:TEMP\jsondesk-r2-test" | Out-Null
Set-Content -Path "$env:TEMP\jsondesk-r2-test\JSONDesk_1.0.0_aarch64.dmg" -Value "dry-run-fixture"
node scripts/generate-checksums.mjs "$env:TEMP\jsondesk-r2-test" --version 1.0.0 --signed false
node scripts/upload-r2.mjs --dir "$env:TEMP\jsondesk-r2-test" --version 1.0.0 --dry-run
Remove-Item -Recurse -Force "$env:TEMP\jsondesk-icons-test","$env:TEMP\jsondesk-r2-test"
```

### Continuous Integration Verification

**[GITHUB ACTIONS]**
Every push and pull request targeting `main` runs `.github/workflows/ci.yml`:
- `js-ts-checks` (`ubuntu-latest`): `npm ci`, script syntax checks, `npm run typecheck`, `npm run test`, `npm run build`.
- `rust-checks` (`macos-latest` and `windows-latest`): frontend asset build + `cargo fmt --check`, `cargo check --all-targets`, `cargo test`.

---

## 2. Functional QA Test Matrix

Verify every row before tagging a public release:

| Category | Test Case | Expected Result | Automated / Manual |
| --- | --- | --- | --- |
| **Parsing & Validation** | Valid nested JSON (objects, arrays, unicode, escaped strings, numbers) | Parses cleanly with zero errors; accurate line/column metrics | Automated + Manual |
| **Diagnostics** | Malformed JSON (trailing comma, unquoted key, missing bracket, truncated string) | Exact line/column error indicator with clear actionable message | Automated + Manual |
| **Formatting** | Format (2 spaces, 4 spaces, tabs), Minify, Sort Keys | Deterministic output; lossless round-trip for valid JSON | Automated |
| **Large Files** | Open 10 MB – 50 MB JSON fixture | Opens without UI freeze; memory stays bounded; search/tree remains responsive | Manual (`[MACOS]` / `[WINDOWS]`) |
| **Tree & Query** | Expand/collapse nodes, copy JSONPath, filter/search keys & values | Instant filtering; copied JSONPath accurately locates selected node | Automated + Manual |
| **Diff / Compare** | Compare two JSON documents with added, removed, and modified keys | Highlights structural diffs accurately regardless of key order | Automated + Manual |
| **Native File I/O** | Open via File dialog, Drag & Drop `.json`, Save, Save As | Reads/writes UTF-8 cleanly; prompts before discarding unsaved edits | Manual (`[MACOS]`) |
| **Offline-First Core** | Disable Wi-Fi/Ethernet and use all free JSON features | 100% of core features work with zero network calls or error banners | Manual (`[MACOS]` / `[WINDOWS]`) |
| **Pro Licensing (Online)** | Activate valid Polar Sandbox `JSONDESK-...` key | Activates via Polar public API; Pro features unlock immediately | Manual + Automated |
| **Pro Licensing (Offline)** | Restart JSONDesk with Wi-Fi disabled after activation | Cached Pro license remains active offline within grace policy | Manual + Automated |
| **Pro Licensing (Limits)** | Invalid key, revoked key, or activation limit exceeded | Clear user-friendly error; never crashes or leaks raw stack traces | Automated + Manual |
| **Pro Deactivation** | Deactivate license from Settings | Frees activation slot in Polar and returns app to Free tier | Manual + Automated |
| **Website (`website/`)** | Desktop & mobile viewports, download links, Polar checkout CTA | Zero console errors; responsive layout; links match manifest | Automated + Manual |

---

## 3. Borrowed Mac Verification Protocol (Real-Mac QA)

Because development happens on Windows and macOS releases are compiled on GitHub Actions, run this protocol on a **real borrowed Mac** (ideally Apple Silicon `arm64`, plus Intel `x86_64` or Rosetta check) before every major launch.

### Phase A: Download & Integrity Verification

**[MACOS]**
```bash
# 1. Create a clean temporary workspace on the borrowed Mac
mkdir -p ~/Desktop/jsondesk-qa && cd ~/Desktop/jsondesk-qa

# 2. Place the downloaded .dmg and SHA256SUMS.txt in ~/Desktop/jsondesk-qa
#    (from GitHub Actions artifact zip or Cloudflare R2)

# 3. Verify SHA-256 checksum matches 100%
shasum -a 256 -c SHA256SUMS.txt
```

### Phase B: Signature & Gatekeeper Verification

- **For a SIGNED & NOTARIZED release build (required before commercial launch):**

**[MACOS]**
```bash
DMG_FILE="$(ls JSONDesk_*.dmg | head -n 1)"

# 1. Verify notarization ticket is stapled inside the DMG
xcrun stapler validate "$DMG_FILE"

# 2. Verify Gatekeeper accepts the DMG without warning
spctl -a -vv -t open --context context:primary-signature "$DMG_FILE"

# 3. Mount DMG, copy JSONDesk.app to /Applications, then verify the installed .app
hdiutil attach "$DMG_FILE"
cp -R "/Volumes/JSONDesk/JSONDesk.app" /Applications/
hdiutil detach "/Volumes/JSONDesk"

codesign --verify --deep --strict --verbose=2 /Applications/JSONDesk.app
spctl -a -vv /Applications/JSONDesk.app
```

Expected passing checks for commercial release:
- `xcrun stapler validate` -> `The validate action worked!`
- `spctl -a -vv` -> `accepted` and `source=Notarized Developer ID`
- Double-clicking `/Applications/JSONDesk.app` in Finder opens cleanly with only the normal macOS *"downloaded from the Internet — Open"* prompt (no malware/unidentified developer block).

- **For an UNSIGNED internal test build (`macos-build.yml` with `signed=false`):**

**[MACOS]**
```bash
# Confirm expected unsigned status (INTERNAL QA ONLY — NEVER SHIP UNSIGNED!)
DMG_FILE="$(ls JSONDesk_*.dmg | head -n 1)"
hdiutil attach "$DMG_FILE"
cp -R "/Volumes/JSONDesk/JSONDesk.app" ~/Desktop/jsondesk-qa/
hdiutil detach "/Volumes/JSONDesk"

# Inspect signature (will show adhoc / unsigned as expected for test builds)
codesign -dv --verbose=2 ~/Desktop/jsondesk-qa/JSONDesk.app

# On your own QA test copy ONLY (never instruct customers to do this):
# Right-click JSONDesk.app -> Open (or approve once in System Settings -> Privacy & Security)
```

### Phase C: In-App Smoke Test Checklist on the Borrowed Mac

- [ ] Cold launch completes smoothly (<2 seconds); crisp Nufil Labs `{:}` icon renders properly in Finder, Dock, and Cmd+Tab switcher (no blurry or missing icon).
- [ ] macOS native menu bar (`JSONDesk`, `File`, `Edit`, `View`, `Window`), Cmd+O / Cmd+S / Cmd+C / Cmd+V / Cmd+Z / Cmd+Q shortcuts work natively.
- [ ] Open a local `.json` file via native Finder open dialog, format/sort/diff, and save back to disk.
- [ ] Open a 10+ MB JSON file and confirm scrolling, search, and folding remain responsive.
- [ ] Disconnect Wi-Fi and confirm core JSON workflows run completely offline.
- [ ] Reconnect Wi-Fi, activate a Polar Sandbox key (`JSONDESK-...`), disconnect Wi-Fi, quit & relaunch to verify offline Pro persistence, then reconnect and **deactivate** the test license so the borrowed Mac doesn't consume an activation slot.

### Phase D: Clean Uninstall from Borrowed Mac (Mandatory Privacy Cleanup)

Always leave a borrowed Mac completely clean with zero leftover app files, preferences, or license data.

**[MACOS]**
```bash
# 1. Quit JSONDesk if running
osascript -e 'quit app "JSONDesk"' 2>/dev/null || true

# 2. Remove installed app bundle and QA folder
rm -rf /Applications/JSONDesk.app
rm -rf ~/Desktop/jsondesk-qa

# 3. Remove Tauri/JSONDesk local application support, caches, and preferences
rm -rf "$HOME/Library/Application Support/com.nufillabs.jsondesk"
rm -rf "$HOME/Library/Caches/com.nufillabs.jsondesk"
rm -rf "$HOME/Library/Preferences/com.nufillabs.jsondesk.plist"
rm -rf "$HOME/Library/Saved Application State/com.nufillabs.jsondesk.savedState"
rm -rf "$HOME/Library/WebKit/com.nufillabs.jsondesk"

echo "Borrowed Mac cleanup complete."
```
