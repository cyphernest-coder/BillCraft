# BillCraft — Free INR, India GST & Business Management Web App

[![BillCraft — Free GST Invoices, Quotes & Profit Ledger](./assets/og-image.png)](https://cyphernest-coder.github.io/BillCraft/)

**[Try BillCraft Free (Live Web App) →](https://cyphernest-coder.github.io/BillCraft/)**

A zero-dependency, privacy-conscious **GST Invoicing, Inventory, Accounting & Business Intelligence** web app built for Indian freelancers, retail shops, agencies, and small businesses (with multi-currency USD/EUR/GBP/AUD/CAD support). Hosted statically on GitHub Pages: **browser `localStorage` is the default workspace storage**, **Firebase Auth** handles live accounts, and **Firebase Cloud Firestore** sync is strictly opt-in.

## Completed Features
- **100% Free & Privacy-Conscious** (`freeForNow: true` in [src/config/pricing.js](./src/config/pricing.js)) — unlimited documents, clients, catalog items, suppliers, logo & signature upload, GST reports, and zero watermarks.
- **Sign In / Auth** (`#/auth`): Currently configured in **`firebase` mode** (`billcraft-b1368`) for real **Google Sign-In** & **Email/Password** login, automated **EmailJS** welcome emails and **6-digit email OTP verification** (see [AUTH_SETUP.md](./AUTH_SETUP.md)). Also supports an offline **`local` mode** using Web Crypto `PBKDF2-SHA256` salted password hashing if you switch `auth.mode` to `'local'`.
- **5-Step Guided Setup Wizard** (`#/setup`): Company details & logo, **Mod-36 GSTIN validator** (auto State/PAN), HSN/SAC & GST slab defaults, Bank & **UPI ID (live scannable QR)**, template/signature, and first client.
- **Complete Document Suite** (`#/documents`, `#/builder`):
  - **6 Document Types**: Tax Invoice, Proforma Invoice, Quote/Estimate, Credit Note (linked to original invoice), Debit Note, and Delivery Challan.
  - **Separate FY Numbering Series**: e.g. `INV/26-27/001`, `PI/26-27/001`, `QT/26-27/001`, `CN/26-27/001`, `DN/26-27/001`, `DC/26-27/001` (or Calendar Year format in Settings).
  - **1-Click Actions**: Convert Quote/Proforma/Challan → Tax Invoice, Duplicate, Issue Credit Note from Invoice, Void.
  - **GST Power-Ups**: Auto CGST+SGST vs IGST, mixed per-item GST slabs, **Tax-Inclusive vs Exclusive** pricing, **Reverse Charge Mechanism (RCM)** toggle, Shipping/Additional charges, and Auto Round-Off.
  - **6 Templates & 3 Print Layouts**: Clean Studio, Modern Accent, Classic Ledger, Executive Slate, Minimal Swiss, GST Boxed (CA) — printable in **A4 Standard**, **A5 Compact**, and **80mm Thermal POS** receipt formats.
  - **Historical Snapshots**: Saved documents preserve client & business snapshots so later profile edits don't silently alter issued records.
- **Payments, TDS & Stateless View & Pay Links** (`#/payments`, `?pay=<token>`):
  - Multi-payment ledger with **TDS Deducted** presets (1%, 2%, 5%, 10%) separating *Net Cash Received* from *TDS Receivable (26AS)*.
  - Printable payment receipts & CSV export.
  - Zero-server shareable **`?pay=<base64>` View & Pay** link with scannable UPI QR and direct `upi://pay` button (included automatically in WhatsApp reminders).
- **Customer CRM & Bulk CSV Import** (`#/clients`): Search, B2B/balance filters, credit note summaries, Account Statements PDF, and CSV importer (with downloadable template, **Mod-36 GSTIN error flagging**, and duplicate detection).
- **Products & Inventory** (`#/catalog`): Separate physical products vs services, SKU, category, unit, purchase price, stock quantity, min-stock reorder alerts, stock adjustments, movement history, auto-decrement on new invoice save, and bulk CSV import/export.
- **Expenses & Suppliers / Purchases** (`#/expenses`, `#/suppliers`): Operating expenses (method, tax, recurring flag) tracked separately from Supplier Purchase Bills (with Input GST / ITC feeding GSTR-3B Prep).
- **GST & Taxation Center** (`#/gst-report`): Monthly / Quarterly / Indian FY filter, Sales Register, **Official GSTR-1 JSON Export** (`b2b`, `b2cs`, `cdnr`, `hsn`), **GSTR-3B Preparation Summary**, HSN/SAC Summary, and Credit/Debit Note Register.
- **Reports & Analytics** (`#/reports`): Profit & Loss (Cash vs Accrual), Invoice Aging (0–30 / 31–60 / 60+), Customer Balances, Product Performance, and clearly labeled **Cashflow Forecast (Estimate)**.
- **Local AI Business Assistant** (`#/assistant`): Deterministic math over your live workspace data with date ranges, calculation formulas, and record links.
- **Automation Center** (`#/automation`): Rule toggles, overdue/low-stock/expiring-quote counts, 1-click due retainer drafting, and execution history.
- **Multi-Business Workspaces & Backup v2.0** (`#/settings`): Switch or create completely isolated businesses; versioned `{ version: "2.0", exportedAt, data }` JSON backup/restore with **Merge vs Overwrite** preview; 7-day backup reminder banner; audit log.
- **Help & Support** (`#/help`): Guides, GST notes, backup docs, and honest capability table.

## Backup & Restore Instructions (v2.0)
1. Go to **Settings → Backup & Restore (Schema v2.0)** and click **Export Full Backup (.json)**.
2. To restore on the same or another device, click **Import / Restore Backup**, choose the `.json` file (supports v2.0 and legacy v1.0), and pick **Merge with Existing Data** or **Overwrite Workspace**.
3. BillCraft displays a subtle reminder banner when you have `>5` invoices and haven't exported a backup in `7` days.

## Data Architecture, Integrations & Honest Limitations
Because BillCraft is deployed as a static frontend on GitHub Pages (no custom application server):
- **Primary Workspace Storage (Default):** Invoices, quotes, clients, suppliers, inventory, expenses, and settings are stored in each browser profile's **`localStorage`**, isolated by user UID. `localStorage` is **not encrypted** at rest — lock shared devices and keep regular JSON v2.0 backups.
- **Authentication & Email (Live Config in `src/config/pricing.js`):**
  - **Firebase Auth** (`billcraft-b1368`, public client config) for Google Sign-In & Cloud Email/Password accounts.
  - **EmailJS** (`service_pnxmrwg`) for one-time welcome emails (`template_l9ue9su`) and 6-digit signup OTP codes (`template_tunyw3a`). Note: client-side OTP deters casual fake signups, while server-enforced email verification is handled by Firebase verification links + Firestore security rules.
  - **Google Tag** (`GTM-PVPF2HDN`) loaded in page `<head>`. Invoice records, GSTINs, and client financial values are never pushed to analytics. Never put private API secrets in frontend files.
- **Optional Cloud Sync (Firebase Firestore):** Disabled unless a signed-in, **email-verified** Firebase user (Google or verified Cloud Email/Password) enables or triggers sync in **Settings → Cloud Sync**, and Firestore + rules are active in Firebase Console (see [CLOUD_SYNC_SETUP.md](./CLOUD_SYNC_SETUP.md)). Each workspace is scoped to `users/{uid}/workspaces/{bizId}` with a 900 KB safety cap (under Firestore's 1 MB document limit).
- **GST Filing:** Generates GSTR-1 JSON/CSV & GSTR-3B prep summaries for review with your CA / GST Offline Tool — it does **not** file returns directly with `gst.gov.in` (requires a licensed GSP backend).
- **AI Assistant & Automation:** Deterministic local calculations and in-app checks only — no external LLM API calls and no background server cron emails.

## Commands
```bash
node build.mjs           # Rebuild dist/
node --check dist/app.js # Syntax-check bundle
node tests/verify.mjs    # Run automated test suite
node server.mjs --dist   # Serve locally on http://127.0.0.1:4173
```

To deploy to GitHub Pages, copy `dist/index.html`, `dist/app.js`, and `dist/styles.css` to the repo root and push to `main`. See [AUTH_SETUP.md](./AUTH_SETUP.md) for Firebase & EmailJS setup, and [MONETIZATION.md](./MONETIZATION.md) if you later enable paid plans.
