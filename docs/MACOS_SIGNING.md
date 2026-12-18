# macOS Code Signing & Notarization Guide

## Honest Reality Check: Paid Apple Developer Program Required for Public Releases

**To distribute JSONDesk commercially to macOS users without Gatekeeper blocking the app, you MUST enroll in the Apple Developer Program ($99 USD/year).**

- **Without a paid Apple Developer ID certificate & Apple Notarization:**
  - macOS Gatekeeper blocks downloaded `.dmg` / `.app` bundles with *"JSONDesk cannot be opened because Apple cannot check it for malicious software"* (or requires manual Privacy & Security approval on macOS Sequoia).
  - Unsigned builds are strictly for **internal/developer testing only** (for example, testing on a borrowed Mac before launch). **Never sell or publicly ship an unsigned macOS build.**
- **With a paid Apple Developer Program membership ($99/year):**
  - You sign the `.app` and `.dmg` with a **Developer ID Application** certificate, enable **Hardened Runtime**, add a **secure timestamp**, submit to **Apple Notary Service (`notarytool`)**, and **staple** the notarization ticket so Gatekeeper verifies the app even offline.

---

## 1. Enroll & Create a Developer ID Application Certificate

**[EXTERNAL ACCOUNT SETUP]**
1. Enroll in the [Apple Developer Program](https://developer.apple.com/programs/) ($99 USD/year) as an Individual or Organization.
2. Once approved, you need a **Certificate Signing Request (CSR)** and private key:
   - **On a Mac (Keychain Access):** Open **Keychain Access -> Certificate Assistant -> Request a Certificate From a Certificate Authority** -> enter your email -> select **Saved to disk** -> save `CertificateSigningRequest.certSigningRequest`.
   - **On Windows/Linux (OpenSSL, if generating without a Mac):** Generate an RSA 2048-bit key and CSR (keep `developer_id.key` strictly offline and encrypted!).
3. Log in to [Apple Developer Certificates](https://developer.apple.com/account/resources/certificates/list) -> click **+** -> select **Developer ID Application** -> upload your CSR -> download `developerID_application.cer`.

### Export to `.p12` and Base64-Encode for GitHub Actions

**[MACOS]**
```bash
# 1. Double-click developerID_application.cer to import it into your login Keychain.
# 2. In Keychain Access -> My Certificates, locate:
#      Developer ID Application: Your Name (TEAMID1234)
# 3. Right-click -> Export -> save as developer-id.p12 with a strong password.

# 4. Find the exact signing identity string (used for APPLE_SIGNING_IDENTITY)
security find-identity -v -p codesigning

# 5. Base64-encode the .p12 file (single line, no wrapping) for GitHub Secrets
base64 -i developer-id.p12 | pbcopy
# Paste into GitHub Secret: APPLE_CERTIFICATE
# Then delete the temporary .p12 from disk or move to an encrypted backup vault!
```

**[WINDOWS]**
```powershell
# If you created developer_id.key + developerID_application.cer with OpenSSL:
openssl x509 -in developerID_application.cer -inform DER -out developerID_application.pem -outform PEM
openssl pkcs12 -export `
  -inkey developer_id.key `
  -in developerID_application.pem `
  -out developer-id.p12

# Base64-encode developer-id.p12 to clipboard (never commit .p12 or .key!)
[Convert]::ToBase64String([IO.File]::ReadAllBytes("developer-id.p12")) | Set-Clipboard
```

---

## 2. Create Apple Notarization Credentials

Choose **one** of the two supported authentication methods for `xcrun notarytool`:

### Option A: App Store Connect API Key (Recommended for CI)

**[EXTERNAL ACCOUNT SETUP]**
1. Open [App Store Connect -> Users and Access -> Integrations -> App Store Connect API](https://appstoreconnect.apple.com/access/integrations/api).
2. Click **Generate API Key** (Name: `JSONDesk CI Notarization`, Role: `Developer` or `App Manager`).
3. Download the `.p8` key file (available once!), and record:
   - **Key ID** -> `APPLE_API_KEY`
   - **Issuer ID** -> `APPLE_API_ISSUER`
4. Base64-encode the `.p8` file -> `APPLE_API_KEY_CONTENT`.

**[MACOS]**
```bash
base64 -i AuthKey_XXXXXXXXXX.p8 | pbcopy
```

**[WINDOWS]**
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("AuthKey_XXXXXXXXXX.p8")) | Set-Clipboard
```

### Option B: Apple ID + App-Specific Password

**[EXTERNAL ACCOUNT SETUP]**
1. Sign in to [account.apple.com](https://account.apple.com) -> **Sign-In and Security -> App-Specific Passwords** -> generate a password named `JSONDesk Notary CI`.
2. Record:
   - Your Apple ID email -> `APPLE_ID`
   - App-Specific Password -> `APPLE_PASSWORD`
   - 10-character Team ID (from Apple Developer Membership page) -> `APPLE_TEAM_ID`

---

## 3. Configure GitHub Actions Secrets

**[GITHUB ACTIONS]**
Go to **Settings -> Secrets and variables -> Actions -> Secrets** and add:

| Secret | Required | Value |
| --- | --- | --- |
| `APPLE_CERTIFICATE` | Yes | Base64-encoded `.p12` Developer ID Application certificate |
| `APPLE_CERTIFICATE_PASSWORD` | Yes | Password protecting the `.p12` file |
| `APPLE_SIGNING_IDENTITY` | Yes | Exact identity string, e.g. `Developer ID Application: Your Name (TEAMID1234)` |
| `APPLE_API_KEY` | Option A | App Store Connect API Key ID |
| `APPLE_API_ISSUER` | Option A | App Store Connect Issuer UUID |
| `APPLE_API_KEY_CONTENT` | Option A | Base64-encoded `.p8` API key file |
| `APPLE_ID` | Option B | Apple ID email |
| `APPLE_PASSWORD` | Option B | Apple App-Specific Password |
| `APPLE_TEAM_ID` | Option B | 10-character Apple Team ID |

Both `.github/workflows/macos-build.yml` (when `signed=true`) and `.github/workflows/release.yml` import `APPLE_CERTIFICATE` into an ephemeral per-job keychain, sign with Hardened Runtime + secure timestamp, submit to `notarytool`, staple the ticket, validate via `stapler` + `spctl`, and delete the temporary keychain in an `always()` cleanup step.

---

## 4. Manual Local Signing, Notarization & Gatekeeper Verification Reference

Use these commands when verifying a release locally on macOS (or troubleshooting CI).

**[MACOS]**
```bash
IDENTITY="Developer ID Application: Your Name (TEAMID1234)"
APP_PATH="app/src-tauri/target/aarch64-apple-darwin/release/bundle/macos/JSONDesk.app"
DMG_PATH="app/src-tauri/target/aarch64-apple-darwin/release/bundle/dmg/JSONDesk_1.0.0_aarch64.dmg"

# 1. Verify Hardened Runtime + deep signature on .app
codesign --force --deep --options runtime --timestamp --sign "$IDENTITY" "$APP_PATH"
codesign --verify --deep --strict --verbose=2 "$APP_PATH"

# 2. Sign the .dmg container with a secure timestamp
codesign --force --sign "$IDENTITY" --timestamp "$DMG_PATH"
codesign --verify --verbose=2 "$DMG_PATH"

# 3. Submit DMG to Apple Notary Service and wait for approval
xcrun notarytool submit "$DMG_PATH" \
  --apple-id "$APPLE_ID" \
  --password "$APPLE_PASSWORD" \
  --team-id "$APPLE_TEAM_ID" \
  --wait

# (If notarization fails, inspect the detailed rejection log with the submission ID:)
# xcrun notarytool log <SUBMISSION_ID> --apple-id "$APPLE_ID" --password "$APPLE_PASSWORD" --team-id "$APPLE_TEAM_ID"

# 4. Staple the notarization ticket so Gatekeeper works offline
xcrun stapler staple "$DMG_PATH"
xcrun stapler validate "$DMG_PATH"

# 5. Run Gatekeeper assessment on both the DMG and the mounted .app
spctl -a -vv -t open --context context:primary-signature "$DMG_PATH"
spctl -a -vv "$APP_PATH"
```

### Expected Passing Output on a Real Mac

- `codesign --verify`: `valid on disk` and `satisfies its Designated Requirement`
- `xcrun stapler validate`: `The validate action worked!`
- `spctl -a -vv`: `accepted` and `source=Notarized Developer ID`

---

## 5. Unsigned Test Builds Warning

> **WARNING: Unsigned builds are strictly for internal QA on your own or borrowed test Macs.**
>
> When `.github/workflows/macos-build.yml` runs with `signed=false` (or when `APPLE_CERTIFICATE` is unset in `release.yml`), the workflow explicitly labels artifacts as **UNSIGNED & NOT NOTARIZED** and marks GitHub Releases as **Draft Prereleases**.
>
> On a borrowed test Mac, macOS will block an unsigned app downloaded from a browser because of the `com.apple.quarantine` attribute. Never ship unsigned builds to paying users or instruct customers to disable Gatekeeper globally (`spctl --master-disable` must NEVER be recommended).
