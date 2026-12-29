# GST Validation & Financial Accuracy — BillCraft

Last updated: 2026-12-29

> **Important Disclaimer:** BillCraft generates **preparation reports only**. It does not connect to the GST Network (GSTN) API and does not submit returns or claim official filing acceptance. Always upload exported JSON/CSV files into the official GST Offline Tool and review with a qualified Chartered Accountant (CA) before filing on `gst.gov.in`.

## GSTIN Validation

`validateGstin()` in `src/lib/india.js` verifies:
1. Exact 15-character length after trimming and uppercasing.
2. Official GST state code (`01`–`38`, `97`).
3. Structural regex (`^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$`).
4. Official **Mod-36 check digit** (15th character computed from characters 1–14).
5. Extracts state code, state name, and PAN segment.

## Calculation Rules (`src/lib/format.js`)

- **Decimal-safe rounding (`round2`):** Uses sign-preserving exponential-shift rounding so classic JavaScript binary float edge cases (`1.005`, `35.855`, `2.675`, `-1.005`) round accurately to 2 decimal places without `-0` artifacts.
- **Intra-state vs Inter-state (`resolveGstMode`):**
  - Same seller and supply state → `CGST` + `SGST` (split so `CGST + SGST === taxTotal`, handling odd paise cleanly).
  - Different seller and supply state → `IGST`.
  - Respects explicit `taxMode` saved on each document so GSTR-1 exports match issued PDFs.
- **Mixed GST slabs & proportional discounts:** Invoice-level discounts are distributed proportionally across line items before computing per-slab tax.
- **Zero-rate line items:** `0%` GST items emit no zero-amount CGST/SGST tax lines.
- **Tax-inclusive pricing:** Extracts pre-tax base value (`gross / (1 + rate / 100)`) so line totals and GST summaries reconcile.
- **Reverse Charge Mechanism (RCM):** GST is reported on the document and tracked separately in GSTR-3B preparation (`rcmOut`), while excluded from the supplier's payable total.
- **Shipping, Round-off, and TDS:** Supports shipping charges, optional round-off to nearest whole rupee, and payment-level TDS tracking (Cash Received vs TDS Deducted vs Balance Due).

## GSTR-1 JSON Export & Pre-Export Validation (`src/lib/exports.js`)

`buildGstr1Json()` produces a GST Offline Tool–oriented JSON (`version: "GST3.1.4"`) covering:
- `b2b`: Registered buyer invoices (valid Mod-36 GSTIN).
- `b2cs`: Unregistered / B2C supplies (including netted B2C credit/debit notes).
- `cdnr`: Registered B2B credit/debit notes.
- `hsn`: HSN/SAC summary table (netting credit/debit notes).

`validateGstr1Data()` runs automatically in the **GST & Taxation Center** and flags:
- **Errors:** Missing or invalid business GSTIN (when `gstRegistered` is enabled).
- **Warnings:**
  - Mismatch between business state code and GSTIN prefix.
  - Non-INR documents excluded from GSTR-1 JSON (INR only).
  - Invalid client GSTINs falling back to `b2cs`.
  - Line items missing an HSN/SAC code (exported as `UNSPECIFIED`).
  - B2B Credit/Debit Notes missing original invoice number or date.
  - Documents missing Place of Supply (defaulting to seller state).
  - Negative `b2cs` summary buckets after netting credit notes.

## Official Reference Scope

- GST Offline Tool schema references are based on standard GSTN offline JSON structures (`b2b`, `b2cs`, `cdnr`, `hsn`).
- Portal schema versions change periodically on `gst.gov.in`; always verify compatibility with the latest official GST Offline Tool before uploading.
