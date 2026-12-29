# Security Policy & Protections — BillCraft

Last updated: 2026-12-29

## Architecture & Data Privacy

BillCraft is a static, client-side web application hosted on GitHub Pages (`https://cyphernest-coder.github.io/BillCraft/`).

- **Local-first storage:** All invoices, clients, suppliers, catalog items, stock movements, expenses, and settings are stored locally in the user's browser `localStorage` under isolated per-user and per-business workspace keys (`billcraft_state_v2_<uid>`).
- **Optional Cloud Sync:** When explicitly enabled with a signed-in Google or verified Email/Password account, workspace data syncs to Firebase Cloud Firestore under user-scoped security rules (`firestore.rules`).
- **No server-side backend owned by BillCraft:** There is no custom backend storing customer invoices or payment credentials.

## Implemented Protections

1. **XSS & Output Encoding**
   - All dynamic text rendered in HTML templates passes through `esc()` (`&`, `<`, `>`, `"`, `'`).
   - External URLs and embedded logos/signatures are filtered through `safeUrl()` (allowing only `https:`, `http:`, `mailto:`, `tel:`, or base64 raster `data:image/*` when explicitly enabled).
   - `normalizeState()` re-sanitizes `business.logoDataUrl` and `business.signatureDataUrl` when loading or restoring JSON backups.
   - No `eval()` or `new Function()` usage exists anywhere in `src/`.

2. **Safe File Imports & Prototype-Pollution Defense**
   - JSON backup imports enforce a **10 MB safety limit**, validate JSON structure, and recursively strip `__proto__`, `constructor`, and `prototype` keys before normalizing state.
   - JSON backups include a deterministic dual FNV-1a integrity checksum (`integrity.algorithm: "fnv1a-64"`) checked during restore. Tampered/corrupted files trigger a visible warning badge in the Restore dialog.
   - CSV exports neutralize spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`).
   - CSV bulk importers validate required headers, numeric fields, Mod-36 GSTIN checksums, and duplicate records before importing.

3. **Popup & External Link Hardening**
   - Statement and receipt print windows explicitly set `win.opener = null` before writing print HTML.
   - External links (WhatsApp, etc.) use `rel="noopener noreferrer"`.

4. **Local Authentication Fallback**
   - When Firebase is unavailable or local-only mode is used, local profile credentials are isolated with PBKDF2 hashing.
   - Cloud Email/Password accounts require email verification before accessing workspace routes.

5. **Privacy-Safe Analytics**
   - `trackEvent()` strips PII and financial fields (`amount`, `clientName`, `gstin`, `email`, etc.) before emitting events to `dataLayer`.

## Known Limitations & Honest Risks

- **Browser `localStorage` is plaintext at rest:** Anyone with physical access to an unlocked browser profile or malicious browser extension can read `localStorage`. Avoid using shared/public computers without signing out and clearing browser data.
- **No Content Security Policy (CSP) header control on GitHub Pages:** GitHub Pages legacy static hosting does not support custom HTTP response headers (such as strict `Content-Security-Policy` or `X-Frame-Options`).
- **Client-side checksum is for corruption/tamper detection, not cryptographic authenticity:** The `fnv1a-64` checksum detects accidental truncation or edits, not adversarial forgery.
- **Public Firebase Web Config:** Client-side Firebase config identifiers are intentionally public in frontend apps; security relies on Firebase Authentication and Firestore Security Rules (`firestore.rules`).

## Reporting Security Issues

If you discover a security issue, please report it privately to **billcraftapp@gmail.com** rather than opening a public issue with sensitive details.
