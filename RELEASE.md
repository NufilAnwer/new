# JSONDesk Release Runbook

This runbook documents the complete release lifecycle for **JSONDesk by Nufil Labs**, from local pre-flight checks on Windows through GitHub Actions macOS builds, notarization, Cloudflare R2 publication, and real-Mac verification.

Every command block below is explicitly labeled by execution environment:
`[WINDOWS]`, `[MACOS]`, `[GITHUB ACTIONS]`, or `[EXTERNAL ACCOUNT SETUP]`.

---

## 1. Release Policy & Versioning

- JSONDesk follows Semantic Versioning (`MAJOR.MINOR.PATCH`, git tags `vX.Y.Z`).
- **Unsigned builds are NEVER shipped as public production releases.** If `APPLE_CERTIFICATE` secrets are absent, `.github/workflows/release.yml` automatically marks the GitHub Release as a **Draft Prerelease** with an unmistakable unsigned warning.
- Keep versions synchronized across:
  - `package.json`
  - `app/package.json`
  - `app/src-tauri/tauri.conf.json`
  - `app/src-tauri/Cargo.toml`
  - `website/package.json` (and `VITE_APP_VERSION` in Cloudflare Pages)

---

## 2. Pre-Flight Verification (Developer Machine)

Run all local checks and confirm the git working tree is clean before tagging.

**[WINDOWS]**
```powershell
# 1. Confirm clean git status on main
git status
git pull origin main

# 2. Install exact lockfile dependencies and regenerate icons if needed
npm ci
npm run generate:icons

# 3. Run full JS/TS typecheck, tests, and workspace builds
npm run typecheck
npm run test
npm run build

# 4. Run Rust format check and tests
Push-Location app\src-tauri
cargo fmt --check
cargo check --all-targets
cargo test
Pop-Location

# 5. Validate build/release scripts syntax
node --check scripts/generate-icons.mjs
node --check scripts/generate-checksums.mjs
node --check scripts/upload-r2.mjs

# 6. Audit for accidentally leaked private secrets
git grep -E "polar_oat_|polar_pat_|BEGIN PRIVATE KEY|BEGIN RSA PRIVATE KEY"
```

**[MACOS]**
```bash
git status
git pull origin main

npm ci
npm run generate:icons
npm run typecheck
npm run test
npm run build

(cd app/src-tauri && cargo fmt --check && cargo check --all-targets && cargo test)

node --check scripts/generate-icons.mjs
node --check scripts/generate-checksums.mjs
node --check scripts/upload-r2.mjs
```

---

## 3. Optional: Unsigned Internal Preview Build (Before Tagging)

Before cutting a real release tag—or before purchasing an Apple Developer membership—run the manual test workflow to verify both macOS architectures compile and bundle cleanly.

**[GITHUB ACTIONS]**
1. Open **GitHub -> Actions -> macOS Build** (`.github/workflows/macos-build.yml`).
2. Click **Run workflow**:
   - `targets`: `both` (or `aarch64-apple-darwin` / `x86_64-apple-darwin`)
   - `signed`: `false` (for internal test build) or `true` (to test Apple signing secrets without publishing a release)
3. Download the uploaded artifacts (`*.dmg`, `SHA256SUMS.txt`, `release-manifest.json`, `build-*.log`) and inspect them on a real Mac using the Borrowed Mac Verification Protocol in [TESTING.md](./TESTING.md).

---

## 4. Cut & Tag a Release

Once pre-flight checks pass and version numbers are updated and committed to `main`:

**[WINDOWS]**
```powershell
# Replace 1.0.0 with the target SemVer release
$VERSION = "1.0.0"

git tag -a "v$VERSION" -m "Release JSONDesk v$VERSION"
git push origin "v$VERSION"
```

**[MACOS]**
```bash
VERSION="1.0.0"

git tag -a "v${VERSION}" -m "Release JSONDesk v${VERSION}"
git push origin "v${VERSION}"
```

---

## 5. Monitor the Automated Release Pipeline

**[GITHUB ACTIONS]**
Pushing `v*` automatically triggers `.github/workflows/release.yml`, which executes in 4 stages:
1. **`verify`** (`ubuntu-latest`): `npm ci`, `npm run typecheck`, `npm run test`, `npm run build`.
2. **`verify-rust`** (`macos-latest`): builds frontend context, runs `cargo fmt --check` and `cargo test`.
3. **`build-macos`** (`macos-latest`, matrix `aarch64-apple-darwin` + `x86_64-apple-darwin`):
   - **If `APPLE_CERTIFICATE` secrets exist:** imports Developer ID `.p12` into a temporary keychain, builds Hardened Runtime bundles, signs `.dmg` with `--timestamp`, submits to `xcrun notarytool --wait`, staples ticket (`xcrun stapler staple`), validates (`xcrun stapler validate`), and checks Gatekeeper (`spctl -a -vv`).
   - **If `APPLE_CERTIFICATE` secrets are missing:** builds explicit unsigned preview `.dmg` artifacts and flags the release as a draft prerelease.
4. **`publish`** (`ubuntu-latest`):
   - Runs `node scripts/generate-checksums.mjs` to create `SHA256SUMS.txt` and `release-manifest.json`.
   - Uploads artifacts to Cloudflare R2 (`releases/v<version>/`) via `scripts/upload-r2.mjs` when all 4 R2 secrets are configured.
   - Creates/updates the GitHub Release with all `.dmg` files, `SHA256SUMS.txt`, and `release-manifest.json`.

---

## 6. Post-Release Verification (Real Mac & Public Downloads)

Before announcing the release publicly, verify the live published files from end to end.

**[MACOS]**
```bash
VERSION="1.0.0"
mkdir -p "/tmp/jsondesk-release-check-${VERSION}"
cd "/tmp/jsondesk-release-check-${VERSION}"

# 1. Download published artifacts from Cloudflare R2 (or GitHub Release URL)
curl -fSLO "https://downloads.nufillabs.com/releases/v${VERSION}/SHA256SUMS.txt"
curl -fSLO "https://downloads.nufillabs.com/releases/v${VERSION}/release-manifest.json"
curl -fSLO "https://downloads.nufillabs.com/releases/v${VERSION}/JSONDesk_${VERSION}_aarch64.dmg"
curl -fSLO "https://downloads.nufillabs.com/releases/v${VERSION}/JSONDesk_${VERSION}_x64.dmg"

# 2. Verify SHA-256 checksums match exactly
shasum -a 256 -c SHA256SUMS.txt

# 3. Verify notarization staple and Gatekeeper acceptance (signed releases only)
xcrun stapler validate "JSONDesk_${VERSION}_aarch64.dmg"
spctl -a -vv -t open --context context:primary-signature "JSONDesk_${VERSION}_aarch64.dmg"
```

**[EXTERNAL ACCOUNT SETUP]**
1. Confirm Cloudflare Pages updated `VITE_APP_VERSION` (if static env var is used) and the website download buttons point to `v<version>`.
2. Test clicking the macOS Apple Silicon and Intel download buttons in an incognito browser window.
3. Verify the Polar Checkout Link opens cleanly for `JSONDesk Pro ($9.99)`.

---

## 7. Rollback Procedure

If a critical defect is discovered after publishing:

**[GITHUB ACTIONS]**
1. Open the faulty GitHub Release and mark it as **Draft** or **Pre-release** (or add a clear deprecation notice at the top of the release notes).

**[EXTERNAL ACCOUNT SETUP]**
2. In Cloudflare Pages, roll back the deployment to the previous known-good commit (so website download links immediately revert to the prior version `vX.Y.(Z-1)`).
3. Do **not** overwrite existing immutable versioned `.dmg` files in R2 (`releases/v1.0.0/` has a 1-year immutable `Cache-Control` header). Always ship fixes as a new patch tag (e.g., `v1.0.1`).
