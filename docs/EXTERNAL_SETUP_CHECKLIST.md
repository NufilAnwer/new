# External Setup Checklist (Budget-Aware: <$100 Initial Budget Plan)

This checklist separates every external account and infrastructure step into **Free ($0)** vs **Paid** tiers so Nufil Labs can build, test, and validate JSONDesk end-to-end well within a **<$100 initial budget** before deciding when to fund commercial Apple signing.

---

## Budget Strategy Summary

| Phase | Items | Estimated Cost | When Required |
| --- | --- | --- | --- |
| **Phase 1: Build & Test Everything** | GitHub repo + Actions, Cloudflare Pages + R2 Free Tier, Polar Sandbox + Production account | **$0** | Day 1 (Now) |
| **Phase 2: Branded Web & Downloads** | Custom domain (`nufillabs.com`) via Cloudflare Registrar (at-cost `.com`) | **~$10–$12 / year** | Before public website launch |
| **Phase 3: Commercial macOS Signing** | Apple Developer Program membership (Developer ID + Notarization) | **$99 / year** | Required **before** selling or shipping commercial macOS builds publicly |

> **Staying under $100 during build & validation:** Complete **Phase 1 ($0)** and **Phase 2 (~$10–$12)** first. Use GitHub Actions unsigned macOS test builds (`macos-build.yml` with `signed=false`) and test thoroughly on a borrowed Mac. Only purchase **Phase 3 ($99/year)** once the app, Polar checkout, website, and QA are verified and you are ready to launch commercial macOS downloads.

---

## Phase 1: Free ($0) Setup Checklist

### 1.1 GitHub Repository & Actions ($0)

**[EXTERNAL ACCOUNT SETUP]**
- [ ] Create GitHub repository for JSONDesk (public repos get unlimited standard GitHub Actions minutes; private repos on Free plan include 2,000 Linux minutes/month — note macOS runners consume minutes at a 10x multiplier on private repos).
- [ ] Push `main` branch and verify `.github/workflows/ci.yml` passes (`js-ts-checks` + `rust-checks`).
- [ ] Enable branch protection on `main` requiring `js-ts-checks` and `rust-checks` to pass.

**[GITHUB ACTIONS]**
- [ ] Trigger `.github/workflows/macos-build.yml` manually (`targets: both`, `signed: false`) to verify both `aarch64-apple-darwin` and `x86_64-apple-darwin` `.dmg` test bundles build cleanly and produce `SHA256SUMS.txt`.

### 1.2 Cloudflare Free Tier — Pages & R2 ($0)

**[EXTERNAL ACCOUNT SETUP]**
- [ ] Create a free [Cloudflare](https://dash.cloudflare.com) account.
- [ ] Connect your GitHub repo to **Cloudflare Pages** (build command: `npm --workspace=@jsondesk/website run build`, output: `website/dist`, `NODE_VERSION=22`). See [docs/CLOUDFLARE_SETUP.md](./CLOUDFLARE_SETUP.md).
- [ ] Enable **Cloudflare R2** (requires a payment card on file for overage protection, **$0 billed** within 10 GB storage + 1M Class A + 10M Class B ops/month + **$0 egress**).
- [ ] Create bucket `jsondesk-downloads` and set CORS policy.
- [ ] Create a bucket-scoped R2 S3 API token (`jsondesk-release-uploader`) and save `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` in GitHub Secrets.

### 1.3 Polar Sandbox & Production Account ($0 upfront, transaction fee only on sales)

**[EXTERNAL ACCOUNT SETUP]**
- [ ] Create a **Polar Sandbox** account (`https://sandbox.polar.sh`), create `JSONDesk Pro` ($9.99 one-time), attach **License Keys** benefit (`JSONDESK` prefix, 3 activations, no expiration), and create a Sandbox Checkout Link. See [docs/POLAR_SETUP.md](./POLAR_SETUP.md).
- [ ] Complete an end-to-end test purchase in Polar Sandbox and test activate -> offline restart -> deactivate in JSONDesk locally.
- [ ] Create your **Polar Production** account (`https://polar.sh`), confirm supported payout rail availability for Pakistan under **Settings -> Payouts**, and mirror the product + benefit + checkout link.
- [ ] Add public `VITE_POLAR_ORGANIZATION_ID`, `VITE_POLAR_BENEFIT_ID`, `VITE_POLAR_CHECKOUT_URL`, and `VITE_POLAR_API_BASE_URL` to GitHub Actions **Variables** (NOT Secrets) and Cloudflare Pages environment variables.
- [ ] Audit repo to confirm **zero** private Polar tokens exist in code or git history.

---

## Phase 2: Low-Cost Domain Setup (~$10–$12 / year)

**[EXTERNAL ACCOUNT SETUP]**
- [ ] Register `nufillabs.com` (or your chosen domain) via **Cloudflare Registrar** (wholesale at-cost pricing, free WHOIS privacy, free TLS).
- [ ] Attach `nufillabs.com` (or `jsondesk.nufillabs.com`) to your Cloudflare Pages project.
- [ ] Attach `downloads.nufillabs.com` as a Custom Domain on the `jsondesk-downloads` R2 bucket.
- [ ] Set GitHub Repository Variable `R2_PUBLIC_BASE_URL=https://downloads.nufillabs.com`.
- [ ] Set Cloudflare Pages variable `VITE_DOWNLOAD_BASE_URL=https://downloads.nufillabs.com`.

---

## Phase 3: Paid Commercial macOS Signing ($99 / year) — Required Before Public Launch

**[EXTERNAL ACCOUNT SETUP]**
- [ ] Enroll in the **Apple Developer Program** ($99 USD/year). See [docs/MACOS_SIGNING.md](./MACOS_SIGNING.md).
- [ ] Generate a **Developer ID Application** certificate and export as `.p12`.
- [ ] Create an App Store Connect API Key (`.p8`) OR App-Specific Password for `xcrun notarytool`.
- [ ] Add `APPLE_CERTIFICATE`, `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, and notarization secrets to GitHub Repository Secrets.

**[GITHUB ACTIONS]**
- [ ] Run `.github/workflows/macos-build.yml` with `targets: both`, `signed: true`.
- [ ] Download the signed `.dmg` artifacts and complete the real-Mac Gatekeeper verification checklist in [TESTING.md](../TESTING.md).

---

## Quick Reference: GitHub Secrets & Variables Matrix

**[GITHUB ACTIONS]**

| Name | GitHub Location | Sensitivity | Required For |
| --- | --- | --- | --- |
| `VITE_POLAR_ORGANIZATION_ID` | Repository Variable | Public | Polar license validation |
| `VITE_POLAR_BENEFIT_ID` | Repository Variable | Public | Polar license benefit matching |
| `VITE_POLAR_CHECKOUT_URL` | Repository Variable | Public | "Upgrade to Pro" button |
| `VITE_POLAR_API_BASE_URL` | Repository Variable | Public | `https://api.polar.sh` (or sandbox) |
| `R2_PUBLIC_BASE_URL` | Repository Variable | Public | `https://downloads.nufillabs.com` |
| `R2_ACCOUNT_ID` | Repository Secret | Secret | Optional R2 upload in `release.yml` |
| `R2_ACCESS_KEY_ID` | Repository Secret | Secret | Optional R2 upload in `release.yml` |
| `R2_SECRET_ACCESS_KEY` | Repository Secret | Secret | Optional R2 upload in `release.yml` |
| `R2_BUCKET_NAME` | Repository Secret | Secret | Optional R2 upload (`jsondesk-downloads`) |
| `APPLE_CERTIFICATE` | Repository Secret | Secret | Signed macOS builds (Base64 `.p12`) |
| `APPLE_CERTIFICATE_PASSWORD` | Repository Secret | Secret | Signed macOS builds |
| `APPLE_SIGNING_IDENTITY` | Repository Secret | Secret | Signed macOS builds |
| `APPLE_API_KEY` | Repository Secret | Secret | Notarization (Option A) |
| `APPLE_API_ISSUER` | Repository Secret | Secret | Notarization (Option A) |
| `APPLE_API_KEY_CONTENT` | Repository Secret | Secret | Notarization (Option A, Base64 `.p8`) |
| `APPLE_ID` | Repository Secret | Secret | Notarization (Option B) |
| `APPLE_PASSWORD` | Repository Secret | Secret | Notarization (Option B) |
| `APPLE_TEAM_ID` | Repository Secret | Secret | Notarization (Option B) |
