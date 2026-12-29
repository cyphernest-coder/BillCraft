# Changelog — BillCraft

## 2026-12-29 — Production Hardening & Reliability Release

### Added
- **Integrity-checked JSON backups (`src/lib/store.js`):** v2.0 exports now include record `counts` and a deterministic dual FNV-1a (`fnv1a-64`) checksum inside `integrity`. Backward-compatible with legacy `v1.0` and older `v2.0` backups.
- **Automatic & manual local safety snapshots (`src/lib/store.js`, `src/views/settings.js`):** Rate-limited auto-snapshots on workspace edits plus automatic snapshots before **Overwrite Workspace** and **Clear Profile Data**. Added manual Save/Restore Safety Snapshot buttons and storage usage estimate in Settings.
- **Corrupted storage quarantine (`src/lib/store.js`, `src/views/settings.js`):** Unparseable `localStorage` data is quarantined under a recovery key instead of silently overwritten, with a **Download Raw Copy** recovery action in Settings.
- **GSTR-1 pre-export validation (`src/lib/exports.js`, `src/views/gst_report.js`):** New `validateGstr1Data()` checks business GSTIN, state code mismatch, non-INR docs, invalid client GSTINs, missing HSN/SAC codes, missing B2B Credit/Debit Note original invoice references, missing Place of Supply, and negative B2CS buckets.
- **GitHub Pages `404.html` SPA fallback (`build.mjs`):** Automatically redirects direct workspace routes (e.g., `/BillCraft/dashboard`, `/BillCraft/settings`, `/BillCraft/gst-report`) into `#/<route>` and displays a branded recovery page for unknown URLs.
- **Render error recovery boundary (`src/main.js`):** Catches unexpected view rendering errors and shows Retry, Go to Home, and Export Backup JSON actions instead of a blank screen.
- **Documentation:** Added `SECURITY.md`, `BACKUP_AND_RESTORE.md`, `GST_VALIDATION.md`, `PRODUCTION_READINESS.md`, and `CHANGELOG.md`.
- **Automated QA (`tests/verify.mjs`):** Added 5 new regression tests (33 total) covering decimal rounding, backup integrity & sanitization, safety snapshots & quarantine recovery, GSTR-1 validation, and `404.html`.

### Fixed
- **Decimal rounding edge cases (`src/lib/format.js`):** Replaced `Math.round((v + Number.EPSILON) * 100) / 100` with sign-preserving exponential-shift rounding so values like `1.005`, `35.855`, `2.675`, and `-1.005` round accurately without `-0`.
- **Restore safety & accessibility (`src/views/settings.js`):** Overwrite restore now requires explicit confirmation before replacing data, displays integrity verification badges and warnings, and adds `aria-label="Close"` to the restore modal close button.
- **Merge ID handling (`src/lib/store.js`):** Records missing an `id` during backup merge receive a fresh unique ID instead of being silently dropped; skipped duplicate count is reported.
- **Security hardening:** Recursive stripping of `__proto__`, `constructor`, and `prototype` keys in `parseBackupJson()`; 10 MB backup file size limit; `safeUrl()` sanitization of restored business logo/signature data URLs; `win.opener = null` on statement and receipt print popups.

## Earlier Releases
- `51e22fc` — Fixed mobile horizontal overflow on `/contact/` form grid.
- `6a39fcd` — V3: organic growth, Contact/Feedback (`billcraftapp@gmail.com`), SEO expansion & privacy-safe analytics.
- `dd71d33` — Production Readiness V2: GST/GSTR fixes, store/sync hardening, UX confirmations, Terms page, SEO & regression tests.
- `d0d044f` — Production Readiness V1: auth/sync/security alignment, onboarding, SEO noscript, and sync conflict guard.
