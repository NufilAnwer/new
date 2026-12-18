# Security Policy — JSONDesk

**Owner:** Nufil Labs  
**Product:** JSONDesk

---

## 1. Local-First Security Model

JSONDesk is designed so that **your JSON documents never leave your device**:
- No JSON content is uploaded to Nufil Labs servers or any third-party service.
- No telemetry or analytics collect document contents, file paths, or keys.
- All parsing, validation, formatting, minification, tree inspection, diffing, and workspace persistence run locally in the desktop runtime.

---

## 2. Credential & Secret Handling

- **Zero Private Tokens in Client Code:** Private Polar organization access tokens, Cloudflare R2 access keys, and Apple signing certificates are never placed in the React frontend, Rust binary, public environment variables, or Git repository.
- **Public License Validation Only:** License activation, validation, and deactivation use Polar's official unauthenticated Customer Portal endpoints (`/v1/customer-portal/license-keys/*`), which require only the public `organization_id` (and optional `benefit_id`) plus the customer's own license key.
- **CI/CD Secrets:** Release credentials (Apple Developer ID `.p12`, notarization credentials, R2 keys) are stored strictly in encrypted GitHub Actions repository secrets.

---

## 3. Desktop Application Hardening

- **Tauri 2 Capability Sandbox:** Permissions are explicitly scoped in `app/src-tauri/capabilities/default.json` to native dialogs, opener, and explicitly mediated Rust commands. No arbitrary shell execution (`tauri-plugin-shell`) is enabled.
- **File Path Validation:** Rust file commands validate paths before reading or writing (rejecting NUL bytes, empty paths, directory targets where files are expected, and enforcing explicit size caps to protect memory against accidental multi-gigabyte loads).
- **Malformed Input Resilience:** Invalid, truncated, or deeply nested JSON inputs are handled safely without panicking or discarding the user's unsaved editor contents.
- **Local License Data Protection:** Only minimal license metadata (masked display key, activation ID, validation timestamp, and license key needed for re-validation/deactivation) is persisted locally in the user's application data storage, and failure to reach the network never destroys local files or blocks Free features.
- **macOS Hardened Runtime:** `app/src-tauri/tauri.conf.json` and `app/src-tauri/entitlements.plist` are preconfigured for macOS Hardened Runtime when signed with a valid Apple Developer ID certificate.

---

## 4. Unsigned vs. Notarized Builds

- Builds produced without an active Apple Developer Program membership and Developer ID Application certificate are **unsigned test builds**.
- Unsigned builds will trigger macOS Gatekeeper warnings and must **never** be represented as notarized commercial releases. See `docs/MACOS_SIGNING.md` for full signing, notarization, stapling, and Gatekeeper verification steps.

---

## 5. Reporting a Vulnerability

If you discover a security vulnerability in JSONDesk or the Nufil Labs website:
1. Do **not** open a public GitHub issue with exploit details.
2. Email `security@nufillabs.com` (configure forwarding before public launch) with steps to reproduce, affected version, and impact assessment.
3. We aim to acknowledge reports within 48 hours and publish fixes promptly.
