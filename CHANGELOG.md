# Changelog

All notable changes to JSONDesk will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0/).

## [1.0.0] - 2026-12-19

### Added
- **Desktop Application (Tauri 2 + React + TypeScript + Rust):**
  - Offline-first JSON Editor powered by CodeMirror 6 with syntax highlighting, line numbers, code folding, bracket matching, undo/redo, format, minify, copy/paste, clear, file size metrics, drag-and-drop, open/save/save-as/export, and keyboard shortcuts.
  - Real-time JSON Validator with line and column error reporting, empty/malformed/nested handling, and non-destructive editing.
  - Interactive Tree Viewer with expand/collapse, expand all, collapse all, array indexes, type badges, copy value, Pro property path copying, and Pro tree search.
  - Structural JSON Comparison view (Pro) with side-by-side documents, nested object & array diffs, summary metrics, and clear visual indicators.
  - Local Workspaces (Pro) with create, save, reopen, recent workspaces list, local persistence, and missing-file recovery.
  - Settings view with Dark/Light mode, editor indentation, font size, word wrap, license management, and About/version details.
  - Upgrade to Pro view with Polar checkout link integration and live/mock license activation, validation, and deactivation.
- **Core Packages:**
  - `@jsondesk/json-core`: Pure TypeScript JSON validation, formatting, minification, key sorting, TypeScript interface generation, tree builder, tree search, and structural diff engine.
  - `@jsondesk/licensing`: Centralized `EntitlementService`, `PolarLicenseAdapter` (Customer Portal v1 endpoints), and `MockLicenseAdapter`.
- **Marketing Website (`website/`):**
  - Complete 10-page responsive Nufil Labs / JSONDesk website ready for Cloudflare Pages.
- **CI/CD & Infrastructure:**
  - GitHub Actions CI, manual macOS build (`aarch64-apple-darwin` & `x86_64-apple-darwin`), and tag-triggered release pipeline with DMG packaging, SHA-256 checksums, optional Apple signing/notarization, and Cloudflare R2 upload script.
