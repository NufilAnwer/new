# PDFKit Implementation Roadmap (Nufil Labs)

**Product:** PDFKit v1.0.0  
**Target Price:** `$14.99` one-time (Polar)  
**Distribution:** Direct DMG download on Nufil Labs Vercel site + GitHub Releases / Cloudflare R2  

---

## Phase 1 — Shared Platform & Architecture
- [x] Evaluate commercial-safe PDF libraries (`pdfjs-dist` Apache-2.0, `pdf-lib` MIT, `lopdf` MIT — zero AGPL)
- [x] Document architecture (`docs/PDFKIT_ARCHITECTURE.md`)
- [x] Extend `@jsondesk/licensing` cleanly for multi-product entitlements (JSONDesk + PDFKit) without code duplication

## Phase 2 — Core PDF Engine (`@jsondesk/pdf-core`)
- [x] Implement PDF inspection (metadata, page dimensions, encryption & corruption detection)
- [x] Implement strict page range parser (`1-3, 5, 8-10`)
- [x] Implement Free operations: rotate pages, extract pages, export selected pages
- [x] Implement Pro operations: merge PDFs, split PDFs, reorder pages, delete pages, compress PDFs (object streams + metadata strip), images-to-PDF (PNG/JPEG), text annotations, highlight overlays, page numbers, watermarks, batch processing & saved workflows
- [x] Generate real test fixture PDFs (standard multi-page, large 60-page, encrypted header, corrupt binary) and write comprehensive Vitest suite

## Phase 3 — PDFKit Desktop Application (`pdfkit-app/`)
- [x] Build Rust Tauri 2 backend (`pdf_ops.rs` with `lopdf`, `file_ops.rs`, `library_ops.rs` for recent docs & saved workflows + Rust unit tests)
- [x] Generate dedicated PDFKit desktop icons (`PNG`, `ICO`, `ICNS`)
- [x] Build Web Worker wrapper for non-blocking heavy PDF operations with progress reporting
- [x] Build macOS-inspired React + TypeScript UI (PDF Library & Recent Docs, Document Viewer with `pdfjs-dist` Canvas + Thumbnail Sidebar + Text Search + Page Export to PNG/JPEG + Annotation Toolbar, Page Management, Merge Workspace, Split Workspace, Compression Workspace, Images-to-PDF, Batch & Saved Workflows, Settings Dark/Light, Upgrade to Pro)
- [x] Write desktop app integration tests

## Phase 4 — Two-App Nufil Labs Website & Vercel Deployment
- [x] Upgrade `website/` to showcase BOTH **JSONDesk** (`$9.99`) and **PDFKit** (`$14.99`) with two-app navigation, `/pdfkit` product page, two-app Features, two-app Pricing, and two-app Download center
- [x] Add GitHub Actions CI + `pdfkit-macos-build.yml` (`aarch64-apple-darwin` & `x86_64-apple-darwin` `.dmg` + SHA-256)
- [ ] Run GitHub Actions macOS DMG build for PDFKit, publish `pdfkit-v1.0.0-preview.1` pre-release, wire real checksums, and verify live Vercel two-app URLs
