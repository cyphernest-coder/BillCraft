# BillCraft — Free INR & India GST Invoicing Web App

A zero-dependency, privacy-first **GST Invoice, Quote, Catalog & Profit Ledger** web app built for Indian freelancers, agencies, and small businesses (with global USD/EUR/GBP/AUD/CAD support too).

## What’s Included
- **100% Free Right Now** (`freeForNow: true` in [src/config/pricing.js](./src/config/pricing.js)) — unlimited invoices, quotes, clients, catalog items, logo & signature upload, GST reports, and zero watermarks.
- **Sign In / Create Profile** (`#/auth`): Email & Password (Web Crypto `PBKDF2-SHA256` salted hashing + isolated workspace per user) and ready-to-connect real **Google OAuth via Firebase Auth** (see [AUTH_SETUP.md](./AUTH_SETUP.md)).
- **5-Step Guided Setup Wizard** (`#/setup`): Opens automatically when clicking **Make Invoice** — asks for Company Details & Logo, **GSTIN (with live 15-char checksum validation + auto State/PAN detection)**, HSN/SAC & default GST slab, Bank & **UPI ID (with live test QR)**, Template/Signature, and optional First Client.
- **Live Split-Pane A4 Builder** (`#/builder`): Automatic **CGST+SGST vs IGST** based on seller vs client state, mixed per-item GST slabs, HSN/SAC codes, PO #, Place of Supply, 1-click Catalog insert, digital signature, payment history, Void status, Share-after-save, and auto-named PDF printing.
- **Offline Scannable UPI & Payment QR Codes**: Pure-JS ISO/IEC 18004 QR encoder.
- **GST / Tax Report** (`#/gst-report`): Monthly / Quarterly / Indian FY (`Apr–Mar`) register with Taxable Value, CGST, SGST, IGST & CSV export.
- **Client CRM & Account Statements** (`#/clients`), **Items Catalog** (`#/catalog`), **Expenses & Profit** (`#/expenses`), **Recurring Retainers** (`#/recurring`), **WhatsApp / Email Reminders**, **JSON Backup & Restore**, Light/Dark mode.

## Commands
```bash
node build.mjs           # Rebuild dist/
node tests/verify.mjs    # Run automated test suite
node server.mjs --dist   # Serve locally on http://127.0.0.1:4173
```

See [AUTH_SETUP.md](./AUTH_SETUP.md) to enable real cloud Google Sign-In, and [MONETIZATION.md](./MONETIZATION.md) if you later decide to turn on paid Pro plans.
