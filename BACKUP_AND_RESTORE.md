# Backup & Restore Guide — BillCraft

Last updated: 2026-12-29

BillCraft stores workspace data locally in your browser by default. Maintaining regular backups protects you against browser cache clearing, device loss, or accidental changes.

## Backup Schema (v2.0)

Every manual export downloads a versioned JSON file containing:

```json
{
  "version": "2.0",
  "app": "BillCraft",
  "schemaVersion": 2,
  "exportedAt": "2026-12-29T...",
  "counts": {
    "documents": 12,
    "clients": 5,
    "suppliers": 2,
    "catalog": 8,
    "expenses": 4,
    "purchases": 3
  },
  "integrity": {
    "algorithm": "fnv1a-64",
    "hash": "...",
    "length": 12345
  },
  "data": { ... }
}
```

Included records:
- Business profile, GSTIN, numbering series, print preferences, logo & signature
- All documents (Tax Invoices, Proforma, Quotes, Credit Notes, Debit Notes, Delivery Challans)
- Clients & Suppliers
- Products/Services Catalog & Stock Movement History
- Expenses, Purchases (ITC), Recurring Invoices & Time Entries
- Audit Log & Automation Preferences

Legacy `v1.0` (`{ state }`) and earlier `v2.0` backups without an `integrity` block remain fully supported for backward compatibility.

## Automatic Local Safety Snapshots

BillCraft maintains a local safety snapshot (`billcraft_auto_snapshot_v1_<uid>`) per business workspace:
- **Rate-limited auto-snapshot:** Saved automatically during edits (at most once every 5 minutes) when the workspace has documents or clients.
- **Pre-destructive snapshot:** Saved automatically before **Overwrite Workspace** during backup restore and before **Clear Profile Data**.
- **Manual snapshot:** Triggered anytime from **Settings → Backup & Restore → Save Local Safety Snapshot**.
- **Restore snapshot:** Click **Settings → Backup & Restore → Restore Last Safety Snapshot** (protected by a confirmation dialog).

## Corrupted Data Quarantine

If stored `localStorage` data fails to parse on load, BillCraft does **not** silently discard it. The raw payload is preserved under `billcraft_corrupt_backup_v1_<uid>` and a **Download Raw Copy** recovery button appears in **Settings → Backup & Restore**.

## Restore Modes

When importing a `.json` backup in **Settings → Backup & Restore**:

1. **Integrity Check:** BillCraft validates JSON syntax, enforces a 10 MB limit, strips dangerous keys (`__proto__`, `constructor`, `prototype`), sanitizes image URLs, and verifies the `fnv1a-64` checksum. A badge indicates:
   - `Integrity verified` — payload matches export checksum.
   - `Checksum mismatch` — file was edited or corrupted after export.
   - `Legacy format (no checksum)` — older backup without an integrity block.
2. **Merge with Existing Data (Safe):** Adds missing records by ID without deleting existing records. Duplicate IDs are skipped and reported. Records missing an ID are assigned a fresh unique ID instead of being dropped. Invoice numbering sequences are reconciled automatically.
3. **Overwrite Workspace:** Requires an explicit confirmation prompt, saves a local safety snapshot first, then replaces the active workspace with the backup data and reconciles document sequences.

## Limitations

- Browser `localStorage` typically allows **~5 MB** per origin across all workspaces and snapshots combined. Very large embedded base64 logos/signatures can consume quota quickly.
- Local safety snapshots live in the **same browser storage** as your workspace — clearing browser site data removes both. Always export a `.json` backup to external storage (Drive, email, or local disk) periodically.
- BillCraft displays a backup reminder banner when you have more than 5 invoices and have not exported a backup in the last 7 days.
