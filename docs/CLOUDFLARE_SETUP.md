# Cloudflare Setup Guide (Pages Website & R2 Binary Hosting)

JSONDesk uses two Cloudflare services—both starting on the **$0 Free Tier**:
1. **Cloudflare Pages** — hosts the static marketing site (`website/`).
2. **Cloudflare R2** — hosts signed macOS `.dmg` installers, `SHA256SUMS.txt`, and `release-manifest.json` with **$0 egress fees** (Free Tier includes 10 GB storage, 1M Class A write ops/month, and 10M Class B read ops/month).

---

## 1. Cloudflare Pages Deployment (`website/`)

**[EXTERNAL ACCOUNT SETUP]**
1. Log in to [Cloudflare Dashboard](https://dash.cloudflare.com) -> **Workers & Pages -> Create -> Pages -> Connect to Git**.
2. Select your JSONDesk GitHub repository and configure:
   - **Production branch:** `main`
   - **Root directory:** `/` (repository root, so npm workspaces resolve cleanly)
   - **Build command:** `npm --workspace=@jsondesk/website run build`
   - **Build output directory:** `website/dist`
3. Under **Environment variables (Production & Preview)**, add:
   - `NODE_VERSION` = `22`
   - `VITE_POLAR_CHECKOUT_URL` = your Polar Checkout Link
   - `VITE_DOWNLOAD_BASE_URL` = `https://downloads.nufillabs.com` (or your R2 custom domain)
   - `VITE_APP_VERSION` = `1.0.0` (update when releasing new versions)
4. Trigger your first deployment and verify the generated `*.pages.dev` preview URL loads cleanly.
5. Attach your custom domain under **Custom domains** (e.g., `nufillabs.com` or `jsondesk.nufillabs.com`).

### Verify Website Build Locally Before Pushing

**[WINDOWS]**
```powershell
npm ci
npm --workspace=@jsondesk/website run build
```

**[MACOS]**
```bash
npm ci
npm --workspace=@jsondesk/website run build
```

---

## 2. Cloudflare R2 Bucket Setup (`jsondesk-downloads`)

**[EXTERNAL ACCOUNT SETUP]**
1. In the Cloudflare Dashboard, open **R2 Object Storage -> Create bucket**:
   - **Bucket name:** `jsondesk-downloads`
   - **Location:** Automatic
   - **Storage class:** Standard
2. **Attach a Custom Public Domain** (recommended over `r2.dev` for production):
   - Open bucket `jsondesk-downloads` -> **Settings -> Public access -> Custom Domains -> Connect Domain**.
   - Enter `downloads.nufillabs.com` (requires `nufillabs.com` DNS managed in Cloudflare).
   - Confirm DNS record creation; Cloudflare automatically provisions TLS and edge caching.
3. **Configure CORS Policy** (Bucket -> **Settings -> CORS Policy**):
   Allows the marketing site to fetch `release-manifest.json` and `SHA256SUMS.txt` directly from the browser:
   ```json
   [
     {
       "AllowedOrigins": [
         "https://nufillabs.com",
         "https://www.nufillabs.com",
         "https://jsondesk.nufillabs.com",
         "http://localhost:5173"
       ],
       "AllowedMethods": ["GET", "HEAD"],
       "AllowedHeaders": ["*"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```
4. **Create a Scoped R2 S3 API Token** (least privilege!):
   - Open **R2 Object Storage -> Manage R2 API Tokens -> Create API token**.
   - **Token name:** `jsondesk-release-uploader`
   - **Permissions:** `Object Read & Write`
   - **Specify bucket(s):** Apply to specific bucket only -> `jsondesk-downloads`
   - **TTL:** Set an expiration or rotate annually.
   - Save the generated values securely (shown once):
     - **Account ID** (found on the R2 Overview right sidebar)
     - **Access Key ID**
     - **Secret Access Key**

---

## 3. Configure GitHub Actions Secrets & Variables

**[GITHUB ACTIONS]**
1. Go to GitHub Repository -> **Settings -> Secrets and variables -> Actions**.
2. Add the following **Repository Secrets**:
   - `R2_ACCOUNT_ID` — Cloudflare Account ID
   - `R2_ACCESS_KEY_ID` — Scoped R2 S3 Access Key ID
   - `R2_SECRET_ACCESS_KEY` — Scoped R2 S3 Secret Access Key
   - `R2_BUCKET_NAME` — `jsondesk-downloads`
3. Add the following **Repository Variable** (public):
   - `R2_PUBLIC_BASE_URL` — `https://downloads.nufillabs.com`

Once configured, `.github/workflows/release.yml` automatically uploads every release's `.dmg` files, `SHA256SUMS.txt`, and `release-manifest.json` to `releases/v<version>/`.

---

## 4. Manual Upload & Dry-Run Testing (`scripts/upload-r2.mjs`)

Always run `--dry-run` first to verify object keys, `Content-Type`, and `Cache-Control` headers without touching R2.

**[WINDOWS]**
```powershell
# 1. Dry-run (safe, makes zero network calls)
node scripts/upload-r2.mjs --dir release-artifacts --version 1.0.0 --dry-run

# 2. Real upload (set credentials only in current terminal session)
$env:R2_ACCOUNT_ID = "your-account-id"
$env:R2_ACCESS_KEY_ID = "your-access-key-id"
$env:R2_SECRET_ACCESS_KEY = "your-secret-access-key"
$env:R2_BUCKET_NAME = "jsondesk-downloads"
$env:R2_PUBLIC_BASE_URL = "https://downloads.nufillabs.com"

node scripts/upload-r2.mjs --dir release-artifacts --version 1.0.0
```

**[MACOS]**
```bash
# 1. Dry-run
node scripts/upload-r2.mjs --dir release-artifacts --version 1.0.0 --dry-run

# 2. Real upload
export R2_ACCOUNT_ID="your-account-id"
export R2_ACCESS_KEY_ID="your-access-key-id"
export R2_SECRET_ACCESS_KEY="your-secret-access-key"
export R2_BUCKET_NAME="jsondesk-downloads"
export R2_PUBLIC_BASE_URL="https://downloads.nufillabs.com"

node scripts/upload-r2.mjs --dir release-artifacts --version 1.0.0
```

### Expected Object Layout in `jsondesk-downloads`

```text
releases/
  v1.0.0/
    JSONDesk_1.0.0_aarch64.dmg   (Cache-Control: public, max-age=31536000, immutable)
    JSONDesk_1.0.0_x64.dmg       (Cache-Control: public, max-age=31536000, immutable)
    SHA256SUMS.txt               (Cache-Control: public, max-age=300)
    release-manifest.json        (Cache-Control: public, max-age=300)
```

---

## 5. Verify Public Downloads & Checksums

After uploading to R2, download the published files from `https://downloads.nufillabs.com` and verify integrity.

**[MACOS]**
```bash
mkdir -p /tmp/jsondesk-verify && cd /tmp/jsondesk-verify
curl -fSLO "https://downloads.nufillabs.com/releases/v1.0.0/SHA256SUMS.txt"
curl -fSLO "https://downloads.nufillabs.com/releases/v1.0.0/JSONDesk_1.0.0_aarch64.dmg"
curl -fSLO "https://downloads.nufillabs.com/releases/v1.0.0/JSONDesk_1.0.0_x64.dmg"

shasum -a 256 -c SHA256SUMS.txt
```

**[WINDOWS]**
```powershell
New-Item -ItemType Directory -Force -Path "$env:TEMP\jsondesk-verify" | Out-Null
Set-Location "$env:TEMP\jsondesk-verify"

Invoke-WebRequest -Uri "https://downloads.nufillabs.com/releases/v1.0.0/SHA256SUMS.txt" -OutFile "SHA256SUMS.txt"
Invoke-WebRequest -Uri "https://downloads.nufillabs.com/releases/v1.0.0/JSONDesk_1.0.0_aarch64.dmg" -OutFile "JSONDesk_1.0.0_aarch64.dmg"

Get-Content "SHA256SUMS.txt"
Get-FileHash -Algorithm SHA256 "JSONDesk_1.0.0_aarch64.dmg"
```
