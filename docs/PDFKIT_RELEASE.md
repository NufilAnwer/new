# PDFKit Release & Borrowed-Mac Verification Guide

This runbook covers the complete end-to-end release lifecycle for **PDFKit** by **Nufil Labs**: local pre-release checks, **Polar `$14.99` Pro** licensing configuration, **GitHub Actions** macOS `.dmg` builds (`aarch64-apple-darwin` & `x86_64-apple-darwin`), **Apple Developer ID** signing & notarization, **borrowed-Mac QA verification**, **Cloudflare R2** distribution, and **Vercel** live `/downloads/pdfkit/:file` updates.

Every command block is explicitly tagged with where it runs:
- **`[WINDOWS]`** — Local Windows PowerShell 5.1+ development machine
- **`[MACOS]`** — Real or borrowed Mac (Apple Silicon or Intel)
- **`[GITHUB ACTIONS]`** — GitHub web UI / workflow triggers / repository Secrets & Variables
- **`[EXTERNAL ACCOUNT SETUP]`** — Polar, Apple Developer, Cloudflare, or Vercel web dashboards

---

## 1. Pre-Release Local Validation

Before triggering a macOS build or publishing a release, verify the entire monorepo (especially `@jsondesk/pdf-core`, `@jsondesk/licensing`, `pdfkit-app`, and `pdfkit-app/src-tauri`) compiles and passes all tests cleanly.

**[WINDOWS]**
```powershell
# 1. Verify scripts syntax and regenerate PDFKit Tauri icons
node --check scripts/generate-pdfkit-icons.mjs
npm run generate:pdfkit-icons

# 2. Build shared packages, typecheck, test, and build PDFKit + website
npm run build:packages
npm run typecheck
npm run test
npm run build:pdfkit
npm run build:website

# 3. Verify Rust crate formatting, compilation, and unit tests
Push-Location pdfkit-app\src-tauri
cargo fmt --check
cargo check --all-targets
cargo test
Pop-Location
```

**[MACOS]**
```bash
# 1. Verify scripts syntax and regenerate PDFKit Tauri icons
node --check scripts/generate-pdfkit-icons.mjs
npm run generate:pdfkit-icons

# 2. Build shared packages, typecheck, test, and build PDFKit + website
npm run build:packages
npm run typecheck
npm run test
npm run build:pdfkit
npm run build:website

# 3. Verify Rust crate formatting, compilation, and unit tests
(cd pdfkit-app/src-tauri && cargo fmt --check && cargo check --all-targets && cargo test)
```

---

## 2. Polar `$14.99` One-Time Product & Licensing Setup

PDFKit shares the same Nufil Labs Polar organization (`VITE_POLAR_ORGANIZATION_ID`) and public Customer Portal License Key API (`VITE_POLAR_API_BASE_URL`) as JSONDesk, but uses its **own separate Benefit ID and Checkout URL** so JSONDesk keys and PDFKit keys **never** cross-unlock.

> **Security rule:** Never create or commit a Polar Organization Access Token (`polar_oat_*`) or any private token into `pdfkit-app/`, `website/`, or GitHub Actions Variables. Polar's Customer Portal License Key endpoints are intentionally public and scoped by `organization_id` + the buyer's license key.

### 2.1 Create the `PDFKit Pro` Product in Polar (Sandbox First, Then Production)

**[EXTERNAL ACCOUNT SETUP]**
1. Start in **Polar Sandbox** (`https://sandbox.polar.sh`) first; replicate the exact configuration in **Polar Production** (`https://polar.sh`) once verified.
2. Under your Nufil Labs organization, open **Products -> New Product**:
   - **Name:** `PDFKit Pro`
   - **Description:** `One-time lifetime license for PDFKit Pro — local-first macOS PDF studio by Nufil Labs (merge, split, reorder, compress, images-to-PDF, annotations, watermarks, page numbers, and batch workflows).`
   - **Pricing:** **One-time purchase**, **$14.99 USD**
3. Open **Benefits -> New Benefit** (or add directly inside the product editor):
   - **Type:** `License Keys`
   - **Description:** `PDFKit Pro Desktop License Key`
   - **Key Prefix:** `PDFKIT` (generates keys like `PDFKIT-XXXX-XXXX-XXXX-XXXX`)
   - **Activation Limit:** `3` devices
   - **Expiration:** `No expiration`
4. Attach the `PDFKit Pro Desktop License Key` benefit to `PDFKit Pro` and save.
5. Open **Checkout Links -> New Checkout Link**:
   - **Product:** `PDFKit Pro`
   - **Success URL (optional):** `https://nufillabs.com/thanks` (or your Vercel deployment URL)
   - Copy the generated Checkout Link URL (`https://buy.polar.sh/polar_cl_...` or sandbox equivalent).
6. Record the four **public** configuration values:
   - `VITE_POLAR_ORGANIZATION_ID` — Organization UUID (**Settings -> General**)
   - `VITE_PDFKIT_POLAR_BENEFIT_ID` — Benefit UUID for `PDFKit Pro Desktop License Key`
   - `VITE_PDFKIT_POLAR_CHECKOUT_URL` — Checkout Link URL for `PDFKit Pro`
   - `VITE_POLAR_API_BASE_URL` — `https://sandbox-api.polar.sh` (sandbox) or `https://api.polar.sh` (production)

### 2.2 Configure Local `.env.local` for Sandbox Testing

**[WINDOWS]**
```powershell
@"
VITE_POLAR_ORGANIZATION_ID=your-polar-org-uuid
VITE_PDFKIT_POLAR_BENEFIT_ID=your-pdfkit-sandbox-benefit-uuid
VITE_PDFKIT_POLAR_CHECKOUT_URL=https://sandbox.polar.sh/checkout/your-pdfkit-link
VITE_POLAR_API_BASE_URL=https://sandbox-api.polar.sh
"@ | Set-Content -Path "pdfkit-app\.env.local" -Encoding UTF8
```

**[MACOS]**
```bash
cat > pdfkit-app/.env.local <<'EOF'
VITE_POLAR_ORGANIZATION_ID=your-polar-org-uuid
VITE_PDFKIT_POLAR_BENEFIT_ID=your-pdfkit-sandbox-benefit-uuid
VITE_PDFKIT_POLAR_CHECKOUT_URL=https://sandbox.polar.sh/checkout/your-pdfkit-link
VITE_POLAR_API_BASE_URL=https://sandbox-api.polar.sh
EOF
```

### 2.3 Configure GitHub Actions Public Variables

**[GITHUB ACTIONS]**
1. Open your repository -> **Settings -> Secrets and variables -> Actions -> Variables** (use **Variables**, not Secrets, for public `VITE_*` values).
2. Add or verify:
   - `VITE_POLAR_ORGANIZATION_ID`
   - `VITE_POLAR_API_BASE_URL` (`https://api.polar.sh` for production releases)
   - `VITE_PDFKIT_POLAR_BENEFIT_ID`
   - `VITE_PDFKIT_POLAR_CHECKOUT_URL`

---

## 3. Apple Developer ID Signing & Notarization

> **Commercial Launch Requirement:** Unsigned macOS `.dmg` builds are strictly for **internal testing** (for example, QA on a borrowed Mac). Before selling or publicly distributing PDFKit Pro, enroll in the **Apple Developer Program ($99 USD/year)** so every `.app` and `.dmg` is signed with a **Developer ID Application** certificate, Hardened Runtime enabled, notarized via `xcrun notarytool`, and stapled for offline Gatekeeper verification.

**[EXTERNAL ACCOUNT SETUP]**
1. Enroll in the [Apple Developer Program](https://developer.apple.com/programs/) ($99 USD/year).
2. Create a **Developer ID Application** certificate in Apple Developer Certificates and export it as a password-protected `.p12` bundle (`developer-id.p12`). See [docs/MACOS_SIGNING.md](./MACOS_SIGNING.md) for step-by-step CSR & `.p12` creation.
3. Create notarization credentials using either:
   - **Option A (Recommended for CI):** App Store Connect API Key (`.p8` file, Key ID, Issuer UUID), or
   - **Option B:** Apple ID email, App-Specific Password, and 10-character Team ID.

**[WINDOWS]**
```powershell
# Base64-encode .p12 and .p8 files to clipboard for GitHub Secrets (never commit these files!)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("developer-id.p12")) | Set-Clipboard
# Paste into GitHub Secret: APPLE_CERTIFICATE

[Convert]::ToBase64String([IO.File]::ReadAllBytes("AuthKey_XXXXXXXXXX.p8")) | Set-Clipboard
# Paste into GitHub Secret: APPLE_API_KEY_CONTENT
```

**[MACOS]**
```bash
# Locate exact signing identity string for APPLE_SIGNING_IDENTITY
security find-identity -v -p codesigning

# Base64-encode .p12 and .p8 files to clipboard for GitHub Secrets
base64 -i developer-id.p12 | pbcopy
base64 -i AuthKey_XXXXXXXXXX.p8 | pbcopy
```

**[GITHUB ACTIONS]**
Add the following under **Settings -> Secrets and variables -> Actions -> Secrets** (shared across JSONDesk and PDFKit):

| Secret | Required | Purpose |
| --- | --- | --- |
| `APPLE_CERTIFICATE` | Yes | Base64-encoded `.p12` Developer ID Application certificate |
| `APPLE_CERTIFICATE_PASSWORD` | Yes | Password protecting `.p12` |
| `APPLE_SIGNING_IDENTITY` | Yes | Exact string, e.g. `Developer ID Application: Nufil Labs (TEAMID1234)` |
| `APPLE_API_KEY` | Option A | App Store Connect API Key ID |
| `APPLE_API_ISSUER` | Option A | App Store Connect Issuer UUID |
| `APPLE_API_KEY_CONTENT` | Option A | Base64-encoded `.p8` key file |
| `APPLE_ID` | Option B | Apple ID email |
| `APPLE_PASSWORD` | Option B | Apple App-Specific Password |
| `APPLE_TEAM_ID` | Option B | 10-character Apple Team ID |

---

## 4. Building macOS `.dmg` Installers via GitHub Actions

PDFKit's macOS build workflow lives in `.github/workflows/pdfkit-macos-build.yml`.

**[GITHUB ACTIONS]**
1. Open **Actions -> PDFKit macOS Build -> Run workflow**.
2. Select inputs:
   - **targets:** `both` (builds both `aarch64-apple-darwin` Apple Silicon and `x86_64-apple-darwin` Intel), or select a single architecture for faster iteration.
   - **signed:**
     - `false` — **Unsigned internal test build** (workflow prints an explicit `UNSIGNED TEST BUILD` warning banner and tags artifact names with `-unsigned-test`).
     - `true` — **Signed & notarized release build** (requires Apple Developer Secrets above; if any required secret is missing, the workflow falls back safely with a clear warning).
3. Wait for both matrix jobs to complete and download the uploaded workflow artifacts:
   - `pdfkit-macos-aarch64-apple-darwin-unsigned-test` (or `-signed`)
   - `pdfkit-macos-x86_64-apple-darwin-unsigned-test` (or `-signed`)
4. Confirm each downloaded folder contains:
   - `PDFKit_<version>_<arch>.dmg`
   - `SHA256SUMS.txt`
   - `release-manifest.json`
   - `build-<target>.log`

---

## 5. Borrowed-Mac QA & Gatekeeper Verification Checklist

Use this section when testing a downloaded `.dmg` on a borrowed Mac before public release.

### 5.1 Checksum, Mount & Signature Verification

**[MACOS]**
```bash
# 1. Inspect architecture of the borrowed Mac (arm64 = Apple Silicon, x86_64 = Intel)
uname -m

# 2. Verify SHA-256 integrity against SHA256SUMS.txt
cd ~/Downloads/pdfkit-macos-aarch64-apple-darwin-*   # or x86_64 folder
shasum -a 256 -c SHA256SUMS.txt

# 3. Mount the .dmg and copy PDFKit.app to /Applications
hdiutil attach PDFKit_*.dmg
cp -R "/Volumes/PDFKit/PDFKit.app" /Applications/
hdiutil detach "/Volumes/PDFKit"

# 4. Inspect code signature and notarization status
codesign --verify --deep --strict --verbose=2 /Applications/PDFKit.app
spctl --assess --type execute --verbose=4 /Applications/PDFKit.app
xcrun stapler validate /Applications/PDFKit.app
xcrun stapler validate PDFKit_*.dmg
```

- **For Signed & Notarized Releases (`signed: true`):**
  - `codesign --verify` must exit `0` with `valid on disk` and `satisfies its Designated Requirement`.
  - `spctl --assess` must report `accepted` with `source=Notarized Developer ID`.
  - `xcrun stapler validate` must report `The validate action worked!` on both `.app` and `.dmg`.
  - Double-clicking `/Applications/PDFKit.app` must open cleanly with **zero** Gatekeeper warnings.
- **For Unsigned Internal Test Builds (`signed: false`) on a Borrowed Mac ONLY:**
  - `spctl` will reject the unsigned test bundle as expected.
  - To run an **internal test build** on the borrowed Mac, open **System Settings -> Privacy & Security -> Open Anyway** after the first launch attempt, or run:

**[MACOS]**
```bash
# INTERNAL TESTING ONLY — never instruct public customers to run this!
xattr -dr com.apple.quarantine /Applications/PDFKit.app
open /Applications/PDFKit.app
```

### 5.2 Functional Smoke Test Matrix on macOS

Verify every row on the borrowed Mac before signing off on a release:

- [ ] **App Launch & Icon:** Dock icon shows the PDFKit dark-slate / crimson-border folded-document icon cleanly (sharp on Retina displays).
- [ ] **Local Viewing & Navigation:** Open a multi-page PDF via native macOS file dialog and drag-and-drop; verify smooth page rendering, zoom, thumbnails, and text search.
- [ ] **Free Operations (offline, no license):** Rotate pages, extract pages, inspect PDF metadata/structure, and save output to a new file.
- [ ] **Pro Operations Gating:** Verify Pro tools (merge, split, reorder, delete, compress, images-to-PDF, annotations, highlights, page numbers, watermarks, batch workflows) prompt cleanly for upgrade/activation when unlicensed.
- [ ] **Polar Sandbox/Production Licensing:** Activate a `PDFKIT-...` license key -> confirm Pro unlocks immediately -> **disable Wi-Fi** -> quit & relaunch PDFKit -> confirm Pro remains active offline -> re-enable Wi-Fi -> test deactivate.
- [ ] **Cross-Product Isolation:** Verify a `JSONDESK-...` license key is rejected by PDFKit (and vice versa).
- [ ] **Edge Cases:** Open a password-encrypted PDF (clean `PDF_ENCRYPTED` message, no crash) and a malformed/truncated `.pdf` file (clean `PDF_CORRUPT` message, no crash).
- [ ] **Cleanup on Borrowed Mac:** When finished testing on someone else's Mac, deactivate your test license inside PDFKit and remove `/Applications/PDFKit.app` and downloaded test `.dmg` files.

---

## 6. Publishing Releases: GitHub Releases, Cloudflare R2 & Vercel Downloads

### 6.1 Publish GitHub Release (Backs `/downloads/pdfkit/:file` on Vercel)

**[WINDOWS]**
```powershell
# Combine both architecture folders into one release staging directory
New-Item -ItemType Directory -Force -Path release-artifacts-pdfkit | Out-Null
Copy-Item "path\to\pdfkit-macos-aarch64-apple-darwin-*\*.dmg" release-artifacts-pdfkit\
Copy-Item "path\to\pdfkit-macos-x86_64-apple-darwin-*\*.dmg" release-artifacts-pdfkit\

# Generate combined SHA256SUMS.txt and release-manifest.json
node scripts/generate-checksums.mjs release-artifacts-pdfkit --version 1.0.0 --signed true
```

**[EXTERNAL ACCOUNT SETUP]**
1. Open your GitHub repository -> **Releases -> Draft a new release**.
2. Create a tag matching the PDFKit release convention (e.g., `pdfkit-v1.0.0-preview.1` for preview builds or `pdfkit-v1.0.0` for GA).
3. Upload:
   - `PDFKit_<version>_aarch64.dmg`
   - `PDFKit_<version>_x64.dmg`
   - `SHA256SUMS.txt`
   - `release-manifest.json`
4. Mark **Set as a pre-release** for unsigned preview builds; publish as a full release only when signed & notarized.

### 6.2 Upload Release Artifacts to Cloudflare R2 (Zero-Egress Mirror)

**[EXTERNAL ACCOUNT SETUP]**
1. In the [Cloudflare Dashboard](https://dash.cloudflare.com) -> **R2 Object Storage**, ensure your downloads bucket (e.g. `jsondesk-downloads` or `nufillabs-downloads`) and Custom Domain (`downloads.nufillabs.com`) are active. See [docs/CLOUDFLARE_SETUP.md](./CLOUDFLARE_SETUP.md) for bucket & CORS setup.
2. Confirm your bucket-scoped R2 S3 API credentials (`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_BASE_URL`).

**[WINDOWS]**
```powershell
# Dry-run first to inspect exact R2 keys and headers without uploading
$env:R2_PUBLIC_BASE_URL = "https://downloads.nufillabs.com"
node scripts/upload-r2.mjs `
  --dir release-artifacts-pdfkit `
  --version 1.0.0 `
  --prefix releases/pdfkit/v1.0.0 `
  --dry-run

# Live upload (set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME first)
node scripts/upload-r2.mjs `
  --dir release-artifacts-pdfkit `
  --version 1.0.0 `
  --prefix releases/pdfkit/v1.0.0
```

**[MACOS]**
```bash
# Dry-run first
R2_PUBLIC_BASE_URL="https://downloads.nufillabs.com" \
  node scripts/upload-r2.mjs \
    --dir release-artifacts-pdfkit \
    --version 1.0.0 \
    --prefix releases/pdfkit/v1.0.0 \
    --dry-run

# Live upload (with R2_* env vars exported in shell)
node scripts/upload-r2.mjs \
  --dir release-artifacts-pdfkit \
  --version 1.0.0 \
  --prefix releases/pdfkit/v1.0.0
```

### 6.3 Update Vercel Live `/downloads/pdfkit/:file` Redirects

Both root `vercel.json` and `website/vercel.json` route `/downloads/pdfkit/:file` to the active PDFKit GitHub Release (or Cloudflare R2 custom domain once switched).

> **Critical routing order:** `/downloads/pdfkit/:file` **must always stay ABOVE** `/downloads/:file` in `redirects` in both `vercel.json` and `website/vercel.json`. Otherwise `/downloads/:file` would match first.

When cutting a new release tag (for example moving from `pdfkit-v1.0.0-preview.1` to `pdfkit-v1.0.0`, or switching to `https://downloads.nufillabs.com/releases/pdfkit/v1.0.0/:file`):

1. Update the `/downloads/pdfkit/:file` `destination` in **both**:
   - `vercel.json`
   - `website/vercel.json`
2. Push to `main` (or trigger a Vercel production deployment).
3. Verify the live redirect responds with `HTTP 307` pointing to the expected release asset and does **not** break `/downloads/:file` for JSONDesk:

**[WINDOWS]**
```powershell
# Verify PDFKit download redirect (should return 307 -> pdfkit release tag)
Invoke-WebRequest -Uri "https://nufillabs.com/downloads/pdfkit/SHA256SUMS.txt" -MaximumRedirection 0 -ErrorAction SilentlyContinue | Select-Object StatusCode, @{n='Location';e={$_.Headers.Location}}

# Verify JSONDesk download redirect remains intact
Invoke-WebRequest -Uri "https://nufillabs.com/downloads/SHA256SUMS.txt" -MaximumRedirection 0 -ErrorAction SilentlyContinue | Select-Object StatusCode, @{n='Location';e={$_.Headers.Location}}
```

**[MACOS]**
```bash
# Verify PDFKit download redirect (expect HTTP 307 -> pdfkit release URL)
curl -sI "https://nufillabs.com/downloads/pdfkit/SHA256SUMS.txt" | grep -iE "^(http/|location:)"

# Verify JSONDesk download redirect remains intact
curl -sI "https://nufillabs.com/downloads/SHA256SUMS.txt" | grep -iE "^(http/|location:)"
```
