# Polar Setup Guide (JSONDesk Pro Licensing & Checkout)

JSONDesk uses [Polar](https://polar.sh) as its Merchant of Record (MoR) and license key provider for **JSONDesk Pro ($9.99 one-time purchase)**.

Polar handles checkout, VAT/sales tax collection, receipts, and license key generation/validation, while JSONDesk verifies keys directly against Polar's **public** Customer Portal License Key API—meaning **zero private tokens or backend servers are required**.

---

## 1. Account & Payout Setup (Pakistan Founder Notes)

**[EXTERNAL ACCOUNT SETUP]**
1. Create a Polar account and organization (e.g., `nufil-labs`) at:
   - **Sandbox (start here first):** `https://sandbox.polar.sh`
   - **Production (when ready to sell):** `https://polar.sh`
2. Complete organization profile details (Brand name: **Nufil Labs**, support email, website URL).
3. **Payouts & Pakistan Founder Considerations:**
   - Polar acts as **Merchant of Record (MoR)**—Polar is the legal seller of record to global customers and handles EU VAT, US sales tax, and global invoicing automatically.
   - Polar disburses net earnings through its supported payout provider (currently **Stripe Connect / Express** or Polar's currently supported regional payout rails).
   - **Action required before enabling live paid checkout:** In the Polar Dashboard under **Settings -> Payouts**, verify whether Pakistan is directly supported for your chosen payout rail or whether a compliant payout entity/account (e.g., Payoneer-linked/US LLC Stripe Express, Wise/Mercury business account, or Polar's latest supported payout methods for Pakistan) is needed.
   - You can build, configure, and test the **entire** checkout and license activation flow in **Polar Sandbox** at **$0 cost** before finalizing production payouts.

---

## 2. Create the JSONDesk Pro Product & License Key Benefit

Repeat these steps in **Polar Sandbox** (`https://sandbox.polar.sh`) first, then replicate them in **Polar Production** (`https://polar.sh`).

**[EXTERNAL ACCOUNT SETUP]**
1. Navigate to **Products -> New Product**.
2. Configure the product:
   - **Name:** `JSONDesk Pro`
   - **Description:** `One-time lifetime license for JSONDesk Pro (offline JSON desktop workbench by Nufil Labs).`
   - **Pricing:** **One-time purchase**, **$9.99 USD**
3. Navigate to **Benefits -> New Benefit** (or attach directly inside the product editor):
   - **Type:** `License Keys`
   - **Description:** `JSONDesk Pro Desktop License Key`
   - **Key Prefix:** `JSONDESK` (generates keys like `JSONDESK-XXXX-XXXX-XXXX-XXXX`)
   - **Activation Limit:** `3` devices (recommended for a single user across work Mac, personal Mac, and backup/reinstalls)
   - **Expiration:** `No expiration` (matches the one-time purchase promise)
4. Attach the **License Keys** benefit to the `JSONDesk Pro` product and save.
5. Navigate to **Checkout Links -> New Checkout Link**:
   - Select **Product:** `JSONDesk Pro`
   - Set **Success URL** (optional): `https://nufillabs.com/thanks` (or your Pages domain)
   - Copy the generated Checkout Link URL (e.g., `https://buy.polar.sh/polar_cl_...` or sandbox equivalent).

---

## 3. Locate Public IDs (No Private Tokens!)

**[EXTERNAL ACCOUNT SETUP]**
1. **Organization ID (`VITE_POLAR_ORGANIZATION_ID`):**
   - Open Polar Dashboard -> **Settings -> General** (or inspect Organization details in the API/Settings view).
   - Copy the Organization UUID (e.g., `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`).
2. **Benefit ID (`VITE_POLAR_BENEFIT_ID`):**
   - Open **Benefits -> JSONDesk Pro Desktop License Key**.
   - Copy the Benefit UUID.
3. **Checkout URL (`VITE_POLAR_CHECKOUT_URL`):**
   - Copy the Checkout Link created in Step 2.
4. **API Base URL (`VITE_POLAR_API_BASE_URL`):**
   - Sandbox: `https://sandbox-api.polar.sh`
   - Production: `https://api.polar.sh`

> **Why are these safe to embed as `VITE_*` variables?**
> Polar's Customer Portal License Key endpoints (`/v1/customer-portal/license-keys/validate`, `/activate`, `/deactivate`) are intentionally unauthenticated public endpoints scoped by `organization_id` and the user's own license key. **NEVER** create or embed a Polar Organization Access Token (`polar_oat_*`) or personal access token in `app/`, `website/`, or GitHub `vars`.

---

## 4. Configure Local & CI Environment Variables

### Local Development (Windows)

**[WINDOWS]**
```powershell
# Create local env file for the desktop app (never commit .env.local!)
@"
VITE_POLAR_ORGANIZATION_ID=your-sandbox-org-uuid
VITE_POLAR_BENEFIT_ID=your-sandbox-benefit-uuid
VITE_POLAR_CHECKOUT_URL=https://sandbox.polar.sh/checkout/your-sandbox-link
VITE_POLAR_API_BASE_URL=https://sandbox-api.polar.sh
"@ | Set-Content -Path "app\.env.local" -Encoding UTF8

# Create local env file for the marketing website
@"
VITE_POLAR_CHECKOUT_URL=https://sandbox.polar.sh/checkout/your-sandbox-link
"@ | Set-Content -Path "website\.env.local" -Encoding UTF8
```

### Local Development (macOS)

**[MACOS]**
```bash
cat > app/.env.local <<'EOF'
VITE_POLAR_ORGANIZATION_ID=your-sandbox-org-uuid
VITE_POLAR_BENEFIT_ID=your-sandbox-benefit-uuid
VITE_POLAR_CHECKOUT_URL=https://sandbox.polar.sh/checkout/your-sandbox-link
VITE_POLAR_API_BASE_URL=https://sandbox-api.polar.sh
EOF
```

### GitHub Actions Variables (Public Non-Secret Build Config)

**[GITHUB ACTIONS]**
1. Open your GitHub repository -> **Settings -> Secrets and variables -> Actions -> Variables** (use **Variables**, not Secrets, for public `VITE_*` values).
2. Add:
   - `VITE_POLAR_ORGANIZATION_ID`
   - `VITE_POLAR_BENEFIT_ID`
   - `VITE_POLAR_CHECKOUT_URL`
   - `VITE_POLAR_API_BASE_URL` (`https://api.polar.sh` for production releases)

---

## 5. End-to-End Sandbox Testing Before Production

**[EXTERNAL ACCOUNT SETUP]**
1. Open your **Sandbox** Checkout Link in an incognito browser window.
2. Complete a test purchase using Stripe's standard test card (`4242 4242 4242 4242`, any future expiry, any 3-digit CVC).
3. Copy the generated `JSONDESK-...` license key from the Polar sandbox confirmation screen or customer portal.

**[WINDOWS]**
```powershell
# Verify the Polar Sandbox license validation endpoint directly (replace placeholders)
$body = @{
  key = "JSONDESK-YOUR-SANDBOX-KEY"
  organization_id = "your-sandbox-org-uuid"
} | ConvertTo-Json

Invoke-RestMethod `
  -Method Post `
  -Uri "https://sandbox-api.polar.sh/v1/customer-portal/license-keys/validate" `
  -ContentType "application/json" `
  -Body $body
```

**[MACOS]**
```bash
# Verify the Polar Sandbox license validation endpoint on macOS
curl -sS -X POST "https://sandbox-api.polar.sh/v1/customer-portal/license-keys/validate" \
  -H "Content-Type: application/json" \
  -d '{"key":"JSONDESK-YOUR-SANDBOX-KEY","organization_id":"your-sandbox-org-uuid"}'
```

4. Launch JSONDesk locally (`npm run dev:app`), open the Pro License dialog, and test:
   - **Activate** with the sandbox key -> Pro features unlock, activation count increments to `1/3` in Polar Sandbox.
   - **Offline check** -> Disconnect Wi-Fi, restart JSONDesk, confirm cached Pro activation still works offline.
   - **Deactivate** -> Deactivate on the test device, confirm activation count drops back to `0/3` in Polar Sandbox.

---

## 6. Security Verification: Zero Private Tokens in Repo or Bundles

Run this audit before every release to guarantee no private Polar tokens leaked into source code or built bundles.

**[WINDOWS]**
```powershell
# Search repository and build output for Polar private access token prefixes
Select-String -Path "app\src\**\*","website\src\**\*","packages\**\*" -Pattern "polar_oat_|polar_pat_|POLAR_ACCESS_TOKEN" -ErrorAction SilentlyContinue
git grep -E "polar_oat_|polar_pat_|POLAR_ACCESS_TOKEN" || Write-Host "OK: No private Polar tokens found in tracked files."
```

**[MACOS]**
```bash
git grep -E "polar_oat_|polar_pat_|POLAR_ACCESS_TOKEN" || echo "OK: No private Polar tokens found in tracked files."
```

If any match appears, revoke the token immediately in the Polar dashboard and remove it from history before publishing.
