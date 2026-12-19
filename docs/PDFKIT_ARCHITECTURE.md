# PDFKit Architecture (Nufil Labs)

**Product:** PDFKit v1.0.0  
**Publisher:** Nufil Labs  
**Target Platform:** macOS (`aarch64-apple-darwin`, `x86_64-apple-darwin`), developed & verified cross-platform on Windows + GitHub Actions macOS runners.  
**Pricing:** Free (`$0`, offline) / Pro (`$14.99` one-time via Polar).

---

## 1. Local-First & Privacy Architecture

PDFKit is a genuine native desktop application built with **Tauri 2 + Rust + React + TypeScript**:
- All PDF viewing, text search, rotation, extraction, merging, splitting, reordering, deletion, compression, image conversion, annotations, highlights, page numbering, watermarking, and batch workflows execute **100% locally**.
- Zero customer PDF files or page contents are uploaded to Nufil Labs or third-party servers.
- PDFKit **never** attempts to bypass or strip PDF encryption/password restrictions without user authorization. Encrypted PDFs are detected cleanly and reported honestly with clear guidance.

---

## 2. Commercial-Safe Library Licensing Evaluation

Every PDF processing and rendering dependency was evaluated for commercial closed-source macOS distribution (zero AGPL / GPL dependencies):

| Library | Role | License | Commercial Compatibility |
|---|---|---|---|
| `pdfjs-dist` (Mozilla PDF.js) | PDF canvas page rendering, thumbnails, text extraction/search, page-to-PNG/JPEG export | **Apache-2.0** | Commercial-safe; permissive with attribution |
| `pdf-lib` | Pure TS/JS PDF manipulation (rotate, extract, merge, split, reorder, delete, object-stream compression, images-to-PDF, text annotations, highlight overlays, page numbers, watermarks) | **MIT** | Commercial-safe; permissive |
| `lopdf` (`0.48.x`) | Native Rust PDF structural inspection, encryption/corruption detection, stream compression & object pruning | **MIT** | Commercial-safe; permissive |
| Tauri 2 + plugins | Desktop runtime, native file dialogs, URL opener | **MIT / Apache-2.0** | Commercial-safe |

**Explicitly avoided:** MuPDF/PyMuPDF (AGPL-3.0), Ghostscript (AGPL-3.0), iText (AGPL-3.0), Poppler (GPL-2.0/3.0).

---

## 3. Non-Blocking Processing Architecture

Heavy PDF operations (merging large multi-file sets, batch workflows, splitting, compression, watermarking, and page rendering) are offloaded from the React UI thread:
- **Frontend Rendering:** `pdfjs-dist` executes PDF parsing/decoding in its dedicated Web Worker.
- **PDF Transformations (`@jsondesk/pdf-core`):** Runs inside a dedicated module Web Worker (`pdfkit-app/src/workers/pdfWorker.ts`) with progress callbacks (`onProgress`) and cancellation/error isolation, with automatic direct fallback in Node/Vitest environments.
- **Native Rust Commands (`pdfkit-app/src-tauri/src/`):** Uses async/background file & `lopdf` operations with explicit path validation and a 150 MB per-file safety guardrail.

---

## 4. Shared Nufil Labs Platform Reuse

PDFKit directly reuses `@jsondesk/licensing` without duplicating Polar HTTP networking, activation/validation/deactivation state machines, or local storage logic:
- Shared `PolarLicenseAdapter` & `MockLicenseAdapter`
- Shared `LicenseStorageAdapter`
- Product-scoped `ProductEntitlementService<TFeature>` configured for PDFKit's 8 Free features and 13 Pro features (`$14.99` one-time Polar product + separate `VITE_PDFKIT_POLAR_BENEFIT_ID` / `VITE_PDFKIT_POLAR_CHECKOUT_URL` so JSONDesk and PDFKit licenses never cross-unlock!).

---

## 5. Error & Edge-Case Handling

- **Encrypted PDFs:** Detected in both `lopdf` and `pdf-lib`; clearly surfaced with a structured `PDF_ENCRYPTED` error code without claiming to bypass security restrictions.
- **Corrupt / Truncated PDFs:** Validated header & parser checks catch invalid binaries cleanly (`PDF_CORRUPT`) without crashing the app or losing open documents.
- **Very Large PDFs:** Lazy thumbnail rendering, virtualized page navigation, Web Worker processing, progress indicators, and 150 MB Rust file-read guardrail.
- **Missing Fonts:** Standard PDF Type-1 fonts (`Helvetica`, `TimesRoman`, `Courier`) embedded cleanly by `pdf-lib` for annotations, page numbers, and watermarks; viewer gracefully renders fallback glyphs via PDF.js.
- **Invalid Page Ranges:** Strict range parser (`"1-3, 5, 8-10"`) rejects out-of-bounds, inverted, or malformed ranges with clear user-facing messages before processing starts.
- **Permission & Export Errors:** Rust file ops validate destination paths, directory existence, and write permissions, returning structured human-readable errors.
