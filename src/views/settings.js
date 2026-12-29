import { APP_CONFIG } from '../config/pricing.js';
import { getCurrentUser, deleteCurrentAccount, isEmailJsConfigured, isFirebaseConfigured, refreshEmailVerification, sendVerificationEmail, sendWelcomeEmail, signOut, updateCurrentUserProfile } from '../lib/auth.js';
import { downloadFile } from '../lib/exports.js';
import { esc, formatDate, safeUrl } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { COMMON_SAC_CODES, INDIAN_STATES, getStateByCode, validateGstin } from '../lib/india.js';
import {
  clearAllData,
  createBusinessWorkspace,
  deleteAllUserData,
  exportCorruptQuarantine,
  exportJsonBackup,
  getActiveBusinessId,
  getAutoSnapshotMeta,
  getStorageUsageInfo,
  hasCorruptQuarantine,
  importJsonBackup,
  listBusinesses,
  logAudit,
  parseBackupJson,
  restoreAutoSnapshot,
  saveAutoSnapshot,
  switchBusinessWorkspace,
} from '../lib/store.js';
import {
  canUseCloudSync,
  deleteAllCloudWorkspaces,
  FIRESTORE_RULES_SNIPPET,
  getSyncStatus,
  isAutoSyncEnabled,
  pullWorkspaceFromCloud,
  pushWorkspaceToCloud,
  setAutoSyncEnabled,
  syncWorkspaceSmart,
} from '../lib/cloud_sync.js';
import { INVOICE_TEMPLATES, PRINT_FORMATS } from '../lib/templates.js';
import { resetWizard } from './wizard.js';

export function renderSettingsView(state) {
  const b = state.business;
  const user = getCurrentUser();
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);
  const gstCheck = validateGstin(b.taxId);
  const businesses = listBusinesses();
  const activeBizId = getActiveBusinessId();
  const recentAudit = (state.auditLog || []).slice(0, 15);
  const snapMeta = getAutoSnapshotMeta();
  const storageInfo = getStorageUsageInfo();
  const storageKb = Math.max(1, Math.round((storageInfo.usedBytes || 0) / 1024));
  const hasQuarantine = hasCorruptQuarantine();

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Settings</h1>
          <p class="bc-page-sub">Manage company profile, GSTIN, FY numbering series, multi-business workspaces, v2.0 backups, and audit history.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="rerun-wizard">${icon('wand', 15)} Open Setup Wizard</button>
        </div>
      </div>

      <div class="bc-settings-grid">
        <form class="bc-card bc-form-stack" id="business-settings-form">
          <h3>Company & GST Profile</h3>
          <div class="bc-logo-uploader">
            <div class="bc-logo-preview">${logoSrc ? `<img src="${logoSrc}" alt="Logo preview">` : icon('logo', 42)}</div>
            <div>
              <strong>Company Logo</strong>
              <p class="bc-text-xs bc-text-muted">PNG/JPG/WEBP under 300 KB. Free on all A4/A5 PDFs.</p>
              <div class="bc-inline-group">
                <label class="bc-btn bc-btn-secondary bc-btn-sm">${icon('upload', 13)} Upload Logo<input type="file" id="logo-file-input" accept="image/png,image/jpeg,image/webp" hidden /></label>
                ${logoSrc ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="remove-logo">Remove</button>` : ''}
              </div>
            </div>
          </div>

          <div class="bc-field-row">
            <label class="bc-field"><span>Business Name</span><input type="text" name="name" class="bc-input" value="${esc(b.name)}" /></label>
            <label class="bc-field"><span>Your Name / Signatory</span><input type="text" name="ownerName" class="bc-input" value="${esc(b.ownerName)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Email</span><input type="email" name="email" class="bc-input" value="${esc(b.email)}" /></label>
            <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" name="phone" class="bc-input" value="${esc(b.phone)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Street Address</span><input type="text" name="address" class="bc-input" value="${esc(b.address)}" /></label>
            <label class="bc-field"><span>City</span><input type="text" name="city" class="bc-input" value="${esc(b.city)}" /></label>
            <label class="bc-field"><span>State</span>
              <select name="stateCode" id="set-state-sel" class="bc-input">
                <option value="">— Select State —</option>
                ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${b.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field">
              <span>GSTIN (15-digit)</span>
              <input type="text" name="taxId" id="set-gstin-input" maxlength="15" class="bc-input bc-mono-input" value="${esc(b.taxId)}" style="text-transform:uppercase;" />
              <span class="bc-text-xs ${gstCheck.empty ? 'bc-text-muted' : gstCheck.valid ? 'bc-accent-text' : 'bc-kpi-danger'}" id="set-gstin-hint">${esc(gstCheck.message)}</span>
            </label>
            <label class="bc-field"><span>PAN</span><input type="text" name="pan" id="set-pan-input" maxlength="10" class="bc-input bc-mono-input" value="${esc(b.pan || '')}" style="text-transform:uppercase;" /></label>
            <label class="bc-field"><span>Website</span><input type="text" name="website" class="bc-input" value="${esc(b.website)}" /></label>
          </div>

          <hr class="bc-hr" />
          <h3>Payment Instructions & UPI QR Defaults</h3>
          <div class="bc-field-row">
            <label class="bc-field"><span>Account Holder Name</span><input type="text" name="bankHolder" class="bc-input" value="${esc(b.bankHolder || '')}" /></label>
            <label class="bc-field"><span>Bank Name</span><input type="text" name="bankName" class="bc-input" value="${esc(b.bankName)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Account Number</span><input type="text" name="bankAccount" class="bc-input" value="${esc(b.bankAccount)}" /></label>
            <label class="bc-field"><span>IFSC / Routing / SWIFT</span><input type="text" name="bankIfscOrRouting" class="bc-input" value="${esc(b.bankIfscOrRouting)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>UPI ID (GPay / PhonePe / Paytm)</span><input type="text" name="upiId" class="bc-input" value="${esc(b.upiId)}" placeholder="yourname@okaxis" /></label>
            <label class="bc-field"><span>Online Payment Link</span><input type="url" name="paymentLink" class="bc-input" value="${esc(b.paymentLink)}" placeholder="https://razorpay.me/..." /></label>
          </div>

          <hr class="bc-hr" />
          <h3>Document Numbering Series (FY / Year)</h3>
          <div class="bc-field-row">
            <label class="bc-field"><span>Numbering Format</span>
              <select name="numberingStyle" class="bc-input">
                <option value="fy" ${(b.numberingStyle || 'fy') === 'fy' ? 'selected' : ''}>Indian FY (e.g. INV/26-27/001)</option>
                <option value="year" ${b.numberingStyle === 'year' ? 'selected' : ''}>Calendar Year (e.g. INV-2026-001)</option>
              </select>
            </label>
            <label class="bc-field"><span>Invoice Prefix / Next #</span>
              <div class="bc-inline-group">
                <input type="text" name="invoicePrefix" class="bc-input" value="${esc(b.invoicePrefix)}" />
                <input type="number" min="1" name="nextInvoiceSeq" class="bc-input" style="max-width:86px;" value="${esc(b.nextInvoiceSeq)}" />
              </div>
            </label>
            <label class="bc-field"><span>Proforma Prefix</span><input type="text" name="proformaPrefix" class="bc-input" value="${esc(b.proformaPrefix || 'PI')}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Quote Prefix</span><input type="text" name="quotePrefix" class="bc-input" value="${esc(b.quotePrefix || 'QT')}" /></label>
            <label class="bc-field"><span>Credit Note Prefix</span><input type="text" name="creditNotePrefix" class="bc-input" value="${esc(b.creditNotePrefix || 'CN')}" /></label>
            <label class="bc-field"><span>Debit Note Prefix</span><input type="text" name="debitNotePrefix" class="bc-input" value="${esc(b.debitNotePrefix || 'DN')}" /></label>
            <label class="bc-field"><span>Challan Prefix</span><input type="text" name="challanPrefix" class="bc-input" value="${esc(b.challanPrefix || 'DC')}" /></label>
          </div>

          <hr class="bc-hr" />
          <h3>Invoice, GST & Signature Defaults</h3>
          <div class="bc-field-row">
            <label class="bc-field"><span>Primary Currency</span>
              <select name="defaultCurrency" class="bc-input">${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${b.defaultCurrency === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}</select>
            </label>
            <label class="bc-field"><span>Default Tax Mode</span>
              <select name="defaultTaxMode" class="bc-input">
                <option value="gst_intra" ${b.defaultTaxMode === 'gst_intra' ? 'selected' : ''}>India GST (CGST + SGST)</option>
                <option value="gst_inter" ${b.defaultTaxMode === 'gst_inter' ? 'selected' : ''}>India IGST</option>
                <option value="flat" ${b.defaultTaxMode === 'flat' ? 'selected' : ''}>Flat Tax / VAT</option>
                <option value="none" ${b.defaultTaxMode === 'none' ? 'selected' : ''}>No Tax</option>
              </select>
            </label>
            <label class="bc-field"><span>Default GST %</span>
              <select name="defaultTaxRate" class="bc-input">${APP_CONFIG.gstSlabs.map((slab) => `<option value="${slab}" ${Number(b.defaultTaxRate) === slab ? 'selected' : ''}>${slab}%</option>`).join('')}</select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Default SAC/HSN</span>
              <input type="text" list="set-sac-list" name="defaultHsn" class="bc-input" value="${esc(b.defaultHsn || '998314')}" />
              <datalist id="set-sac-list">${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}</datalist>
            </label>
            <label class="bc-field"><span>Due Days</span><input type="number" min="0" name="defaultTermsDays" class="bc-input" value="${esc(b.defaultTermsDays)}" /></label>
            <label class="bc-field"><span>Default Invoice Style</span>
              <select name="template" class="bc-input">${INVOICE_TEMPLATES.map((tpl) => `<option value="${tpl.id}" ${(b.template || 'studio') === tpl.id ? 'selected' : ''}>${esc(tpl.name)}</option>`).join('')}</select>
            </label>
            <label class="bc-field"><span>Print Format</span>
              <select name="printFormat" class="bc-input">${PRINT_FORMATS.map((pf) => `<option value="${pf.id}" ${(b.printFormat || 'a4') === pf.id ? 'selected' : ''}>${esc(pf.name)}</option>`).join('')}</select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Typed Signature</span><input type="text" name="signatureText" class="bc-input" value="${esc(b.signatureText || '')}" placeholder="Shown in script style on PDFs" /></label>
            <div class="bc-field">
              <span>Or Upload Signature Image</span>
              <div class="bc-inline-group">
                <label class="bc-btn bc-btn-secondary bc-btn-sm">${icon('signature', 13)} Upload Signature<input type="file" id="sig-file-input" accept="image/png,image/jpeg,image/webp" hidden /></label>
                ${sigSrc ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="remove-sig">Remove</button>` : ''}
              </div>
            </div>
          </div>
          <label class="bc-check"><input type="checkbox" name="showHsn" ${b.showHsn !== false ? 'checked' : ''} /><span>Show HSN / SAC code column on invoices</span></label>
          <div class="bc-right">
            <button type="submit" class="bc-btn bc-btn-primary">${icon('check', 15)} Save Business Settings</button>
          </div>
        </form>

        <div class="bc-settings-side">
          <div class="bc-card bc-form-stack">
            <h3>${icon('building', 17)} Multi-Business Workspaces</h3>
            <p class="bc-text-xs bc-text-muted" style="margin:0;">Run separate brands/entities with completely isolated clients, GSTINs, invoices & reports.</p>
            <div class="bc-biz-list">
              ${businesses
                .map(
                  (biz) => `<button type="button" class="bc-biz-row ${biz.id === activeBizId ? 'active' : ''}" data-switch-biz="${esc(biz.id)}">
                    <span><strong>${esc(biz.name)}</strong></span>
                    <span class="bc-badge ${biz.id === activeBizId ? 'bc-badge-paid' : 'bc-badge-neutral'}">${biz.id === activeBizId ? 'Active' : 'Switch'}</span>
                  </button>`,
                )
                .join('')}
            </div>
            <form id="new-biz-form" class="bc-inline-group">
              <input type="text" name="bizName" class="bc-input" placeholder="New business name..." required />
              <button type="submit" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('plus', 13)} Create</button>
            </form>
          </div>

          <div class="bc-card bc-form-stack">
            <h3>${icon('user', 17)} Account & Profile</h3>
            <div class="bc-acct-box">
              <div class="bc-client-avatar bc-avatar-emerald">${esc((user?.name || 'U').slice(0, 2).toUpperCase())}</div>
              <div style="min-width:0;">
                <strong style="display:block;overflow:hidden;text-overflow:ellipsis;">${esc(user?.name || 'User')}</strong>
                <div class="bc-text-xs bc-text-muted" style="overflow:hidden;text-overflow:ellipsis;">${esc(user?.email || '')}</div>
              </div>
            </div>
            <div class="bc-plan-pill-box">
              <span>Login Type:</span>
              <span class="bc-badge bc-badge-sent">${user?.provider === 'firebase_google' ? 'Google (Verified)' : user?.provider === 'firebase_email' ? 'Cloud Email' : user?.provider === 'local_email' ? 'Local Email' : 'Local Profile'}</span>
            </div>
            ${
              user?.provider === 'firebase_email' || user?.provider === 'firebase_google'
                ? `<div class="bc-plan-pill-box">
                    <span>Email Status:</span>
                    <span class="bc-badge ${user?.emailVerified === false ? 'bc-badge-partial' : 'bc-badge-paid'}">${user?.emailVerified === false ? 'Pending Verification' : 'Verified'}</span>
                  </div>`
                : ''
            }
            ${
              user?.provider === 'firebase_email' && user?.emailVerified === false
                ? `<div class="bc-btn-stack">
                    <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm bc-btn-block" id="settings-verify-resend-btn">${icon('mail', 14)} Resend Verification Email</button>
                    <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm bc-btn-block" id="settings-verify-refresh-btn">${icon('checkCircle', 14)} I've Verified — Refresh Status</button>
                  </div>`
                : ''
            }
            ${
              isEmailJsConfigured() && (user?.provider === 'firebase_email' || user?.provider === 'firebase_google')
                ? `<button type="button" class="bc-btn bc-btn-secondary bc-btn-sm bc-btn-block" id="settings-welcome-resend-btn">${icon('mail', 14)} Resend Welcome Email</button>`
                : ''
            }
            <div class="bc-plan-pill-box">
              <span>Plan:</span>
              <span class="bc-badge bc-badge-paid">${APP_CONFIG.freeForNow ? 'Free (All Unlocked)' : 'Active'}</span>
            </div>
            <form id="acct-name-form" class="bc-inline-group">
              <input type="text" name="displayName" class="bc-input" value="${esc(user?.name || '')}" placeholder="Display name" />
              <button type="submit" class="bc-btn bc-btn-secondary bc-btn-sm">Update</button>
            </form>
            ${
              !isFirebaseConfigured()
                ? `<p class="bc-text-xs bc-text-muted" style="margin:0;">To turn on live cloud Google Sign-In across devices, follow <code>AUTH_SETUP.md</code> and add your free Firebase config in <code>src/config/pricing.js</code>.</p>`
                : ''
            }
            <button type="button" class="bc-btn bc-btn-danger-outline bc-btn-block" id="settings-signout-btn">${icon('logout', 15)} Sign Out / Switch Account</button>
          </div>

          <div class="bc-card bc-form-stack">
            <h3>${icon('database', 17)} Cloud Sync (Firebase Firestore)</h3>
            ${
              canUseCloudSync()
                ? `<div class="bc-plan-pill-box">
                    <span>Status:</span>
                    <span class="bc-badge ${getSyncStatus().state === 'synced' ? 'bc-badge-paid' : getSyncStatus().state === 'error' ? 'bc-badge-overdue' : 'bc-badge-neutral'}">${esc(getSyncStatus().message)}</span>
                  </div>
                  <p class="bc-text-xs bc-text-muted" style="margin:0;">Last cloud sync: <strong>${state.lastCloudSyncAt ? esc(state.lastCloudSyncAt.slice(0, 16).replace('T', ' ')) : 'Not synced yet'}</strong>. Syncs your active business privately under <code>users/{uid}/workspaces</code> (see <code>CLOUD_SYNC_SETUP.md</code>).</p>
                  <label class="bc-check"><input type="checkbox" id="cloud-autosync-toggle" ${isAutoSyncEnabled() ? 'checked' : ''} /><span>Auto-sync changes across devices</span></label>
                  <div class="bc-btn-stack">
                    <button type="button" class="bc-btn bc-btn-primary bc-btn-block" id="cloud-sync-smart">${icon('repeat', 14)} Sync Now (Smart Push / Pull)</button>
                    <div class="bc-inline-group">
                      <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" style="flex:1;" id="cloud-push-btn">${icon('upload', 13)} Push → Cloud</button>
                      <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" style="flex:1;" id="cloud-pull-btn">${icon('download', 13)} Pull ← Cloud</button>
                    </div>
                    <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm bc-btn-block" id="cloud-copy-rules">${icon('copy', 13)} Copy Firestore Security Rules</button>
                  </div>`
                : `<p class="bc-text-xs bc-text-muted" style="margin:0;">Sign in with <strong>Google</strong> or <strong>Cloud Email/Password</strong> to enable free cross-device sync via Firebase Cloud Firestore (see <code>CLOUD_SYNC_SETUP.md</code>). Your data remains safely stored locally.</p>`
            }
          </div>

          <div class="bc-card bc-form-stack">
            <h3>${icon('shield', 17)} Backup &amp; Restore (Schema v2.0)</h3>
            <p class="bc-text-xs bc-text-muted" style="margin:0;">
              Last backup: <strong>${state.lastBackupAt ? esc(formatDate(state.lastBackupAt.slice(0, 10))) : 'Never'}</strong> ·
              Storage used: <strong>~${storageKb} KB</strong><br />
              Local safety snapshot: <strong>${snapMeta ? `${esc(formatDate(snapMeta.savedAt.slice(0, 10)))} (${snapMeta.docs} docs)` : 'None yet'}</strong>
            </p>
            ${
              hasQuarantine
                ? `<div class="bc-alert" style="padding:8px 10px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12px;">
                    <strong>Recovery copy available:</strong> Earlier unreadable browser data was quarantined safely.
                    <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="export-quarantine-btn" style="margin-top:6px;">Download Raw Copy</button>
                  </div>`
                : ''
            }
            <div class="bc-btn-stack">
              <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" data-action="backup-json">${icon('download', 15)} Export Full Backup (.json)</button>
              <label class="bc-btn bc-btn-secondary bc-btn-block">${icon('upload', 15)} Import / Restore Backup<input type="file" id="restore-file-input" accept="application/json,.json" hidden /></label>
              <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm bc-btn-block" id="save-snapshot-btn">${icon('shield', 14)} Save Local Safety Snapshot</button>
              ${snapMeta ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm bc-btn-block" id="restore-snapshot-btn">${icon('history', 14)} Restore Last Safety Snapshot</button>` : ''}
              <button type="button" class="bc-btn bc-btn-danger-outline bc-btn-block" data-action="clear-all">${icon('trash', 15)} Clear Profile Data</button>
            </div>
            <div style="margin-top:8px;padding-top:14px;border-top:1px solid rgba(220,38,38,0.28);display:flex;flex-direction:column;gap:8px;">
              <strong style="font-size:13px;color:var(--bc-danger-text, #dc2626);display:flex;align-items:center;gap:6px;">${icon('alert', 14)} Danger Zone — Delete Account</strong>
              <p class="bc-text-xs bc-text-muted" style="margin:0;">Permanently delete your login account, all business workspaces, invoices, clients, inventory, and synced cloud data.</p>
              <button type="button" class="bc-btn bc-btn-danger bc-btn-block" id="settings-delete-account-btn">${icon('trash', 15)} Delete Account &amp; All Data</button>
            </div>
          </div>

          <div class="bc-card bc-form-stack">
            <h3>${icon('history', 17)} Recent Audit Log</h3>
            ${
              recentAudit.length
                ? `<div class="bc-audit-list">
                    ${recentAudit
                      .map(
                        (a) => `<div class="bc-audit-row">
                          <strong>${esc(a.action)}</strong>
                          <span class="bc-text-xs bc-text-muted">${esc(a.detail)} · ${esc(String(a.at || '').slice(0, 10))}</span>
                        </div>`,
                      )
                      .join('')}
                  </div>`
                : `<p class="bc-text-xs bc-text-muted" style="margin:0;">Actions you take (create invoice, record payment, export backup) appear here.</p>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

function openRestoreChoiceModal(jsonText, parsed, ctx) {
  const host = document.getElementById('modal-host');
  const integrityBadge =
    parsed.integrityStatus === 'verified'
      ? `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#ecfdf5;color:#065f46;font-size:11px;font-weight:600;">Integrity verified</span>`
      : parsed.integrityStatus === 'mismatch'
        ? `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fef2f2;color:#991b1b;font-size:11px;font-weight:600;">Checksum mismatch</span>`
        : `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#f1f5f9;color:#475569;font-size:11px;font-weight:600;">Legacy format (no checksum)</span>`;
  const warningsHtml =
    parsed.warnings && parsed.warnings.length
      ? `<div style="padding:10px 12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12px;line-height:1.5;">
          ${parsed.warnings.map((w) => `<div>• ${esc(w)}</div>`).join('')}
        </div>`
      : '';
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Restore Backup">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">Restore Backup (v${esc(parsed.version)})</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <div>${integrityBadge}</div>
          <p class="bc-text-sm bc-text-muted" style="margin:0;">
            Found <strong>${parsed.data.documents.length}</strong> documents, <strong>${parsed.data.clients.length}</strong> clients, <strong>${parsed.data.catalog.length}</strong> catalog items, <strong>${parsed.data.expenses.length}</strong> expenses.
            ${parsed.exportedAt ? `<br>Exported: ${esc(parsed.exportedAt.slice(0, 10))}` : ''}
          </p>
          ${warningsHtml}
          <button type="button" class="bc-btn bc-btn-primary bc-btn-block" id="restore-merge-btn">${icon('layers', 15)} Merge with Existing Data (Safe)</button>
          <button type="button" class="bc-btn bc-btn-danger-outline bc-btn-block" id="restore-overwrite-btn">${icon('upload', 15)} Overwrite Workspace</button>
          <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" data-modal-close>Cancel</button>
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#restore-merge-btn')?.addEventListener('click', () => {
    try {
      const msg = importJsonBackup(jsonText, 'merge');
      host.innerHTML = '';
      ctx.toast(msg, 'success');
    } catch (err) {
      ctx.toast(err.message || 'Merge failed.', 'warning');
    }
  });
  host.querySelector('#restore-overwrite-btn')?.addEventListener('click', () => {
    ctx.confirm(
      'Overwrite current workspace?',
      'A local safety snapshot of your current data will be saved automatically first. Existing records not in the backup will be replaced.',
      () => {
        try {
          const msg = importJsonBackup(jsonText, 'overwrite');
          host.innerHTML = '';
          ctx.toast(msg, 'success');
        } catch (err) {
          ctx.toast(err.message || 'Restore failed.', 'warning');
        }
      },
    );
  });
}

export function bindSettingsEvents(root, ctx) {
  const gstIn = root.querySelector('#set-gstin-input');
  const gstHint = root.querySelector('#set-gstin-hint');
  const panIn = root.querySelector('#set-pan-input');
  const stSel = root.querySelector('#set-state-sel');
  gstIn?.addEventListener('input', () => {
    const val = gstIn.value.toUpperCase();
    gstIn.value = val;
    const chk = validateGstin(val);
    if (gstHint) {
      gstHint.textContent = chk.message;
      gstHint.className = `bc-text-xs ${chk.empty ? 'bc-text-muted' : chk.valid ? 'bc-accent-text' : 'bc-kpi-danger'}`;
    }
    if (chk.stateCode && stSel) stSel.value = chk.stateCode;
    if (chk.pan && panIn) panIn.value = chk.pan;
  });

  root.querySelector('#business-settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const rawTaxId = f.taxId.value.trim().toUpperCase();
    const taxMode = f.defaultTaxMode.value;
    if (rawTaxId && (taxMode === 'gst_intra' || taxMode === 'gst_inter')) {
      const check = validateGstin(rawTaxId);
      if (!check.valid) {
        ctx.toast(`Invalid GSTIN: ${check.message}`, 'warning');
        return;
      }
    }
    const stObj = getStateByCode(f.stateCode.value);
    ctx.updateState((s) => {
      s.business.name = f.name.value.trim();
      s.business.ownerName = f.ownerName.value.trim();
      s.business.email = f.email.value.trim();
      s.business.phone = f.phone.value.trim();
      s.business.address = f.address.value.trim();
      s.business.city = f.city.value.trim();
      s.business.stateCode = stObj?.code || '';
      s.business.state = stObj?.name || '';
      s.business.taxId = rawTaxId;
      s.business.pan = f.pan.value.trim().toUpperCase();
      s.business.website = f.website.value.trim();
      s.business.bankHolder = f.bankHolder.value.trim();
      s.business.bankName = f.bankName.value.trim();
      s.business.bankAccount = f.bankAccount.value.trim();
      s.business.bankIfscOrRouting = f.bankIfscOrRouting.value.trim();
      s.business.upiId = f.upiId.value.trim();
      s.business.paymentLink = f.paymentLink.value.trim();
      s.business.defaultCurrency = f.defaultCurrency.value;
      s.business.defaultTaxMode = f.defaultTaxMode.value;
      s.business.defaultTaxRate = Number(f.defaultTaxRate.value) || 0;
      s.business.numberingStyle = f.numberingStyle?.value === 'year' ? 'year' : 'fy';
      s.business.invoicePrefix = f.invoicePrefix.value.trim() || 'INV';
      s.business.proformaPrefix = f.proformaPrefix?.value.trim() || 'PI';
      s.business.quotePrefix = f.quotePrefix?.value.trim() || 'QT';
      s.business.creditNotePrefix = f.creditNotePrefix?.value.trim() || 'CN';
      s.business.debitNotePrefix = f.debitNotePrefix?.value.trim() || 'DN';
      s.business.challanPrefix = f.challanPrefix?.value.trim() || 'DC';
      s.business.nextInvoiceSeq = Math.max(1, Number(f.nextInvoiceSeq.value) || 1);
      s.business.defaultHsn = f.defaultHsn.value.trim();
      s.business.defaultTermsDays = Math.max(0, Number(f.defaultTermsDays.value) || 14);
      if (f.template?.value) s.business.template = f.template.value;
      if (f.printFormat?.value) s.business.printFormat = f.printFormat.value;
      s.business.signatureText = f.signatureText.value.trim();
      s.business.showHsn = f.showHsn.checked;
      s.onboardingComplete = true;
      s.isDemoData = false;
      logAudit('Updated Settings', s.business.name || 'Business profile');
    });
    ctx.toast('Business & GST settings saved!', 'success');
  });

  root.querySelectorAll('[data-switch-biz]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.switchBiz === getActiveBusinessId()) return;
      switchBusinessWorkspace(btn.dataset.switchBiz);
      ctx.toast('Switched business workspace.', 'success');
    });
  });

  root.querySelector('#new-biz-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = e.target.bizName.value.trim();
    if (!name) return;
    createBusinessWorkspace(name);
    ctx.toast(`Created workspace "${name}".`, 'success');
  });

  const handleUpload = (id, key, label) => {
    root.querySelector(id)?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 320 * 1024) {
        ctx.toast('Please choose an image under 300 KB.', 'warning');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || '');
        if (!safeUrl(url, true)) return;
        ctx.updateState((s) => (s.business[key] = url));
        ctx.toast(`${label} uploaded!`, 'success');
      };
      reader.readAsDataURL(file);
    });
  };
  handleUpload('#logo-file-input', 'logoDataUrl', 'Logo');
  handleUpload('#sig-file-input', 'signatureDataUrl', 'Signature');

  root.querySelector('[data-action="remove-logo"]')?.addEventListener('click', () => {
    ctx.updateState((s) => (s.business.logoDataUrl = ''));
    ctx.toast('Logo removed.', 'info');
  });
  root.querySelector('[data-action="remove-sig"]')?.addEventListener('click', () => {
    ctx.updateState((s) => (s.business.signatureDataUrl = ''));
    ctx.toast('Signature removed.', 'info');
  });

  root.querySelector('[data-action="rerun-wizard"]')?.addEventListener('click', () => {
    resetWizard();
    window.location.hash = '#/setup';
  });

  root.querySelector('#acct-name-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    updateCurrentUserProfile({ name: e.target.displayName.value });
    ctx.toast('Profile name updated.', 'success');
    ctx.rerender();
  });

  root.querySelector('#settings-verify-resend-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await sendVerificationEmail();
    btn.disabled = false;
    ctx.toast(res.message || 'Could not send verification email.', res.ok ? 'success' : 'error');
    if (res.alreadyVerified) ctx.rerender();
  });

  root.querySelector('#settings-verify-refresh-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await refreshEmailVerification();
    btn.disabled = false;
    ctx.toast(res.message || 'Could not refresh status.', res.ok && res.emailVerified ? 'success' : 'info');
    if (res.ok && res.emailVerified) ctx.rerender();
  });

  root.querySelector('#settings-welcome-resend-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const user = getCurrentUser();
    if (!user?.email) return;
    btn.disabled = true;
    const res = await sendWelcomeEmail({ uid: user.uid, email: user.email, name: user.name, force: true });
    btn.disabled = false;
    ctx.toast(res.ok ? res.message || `Welcome email sent to ${user.email}.` : `Welcome email failed: ${res.message || 'Unknown error'}`, res.ok ? 'success' : 'error');
  });

  root.querySelector('#settings-signout-btn')?.addEventListener('click', async () => {
    await signOut();
    window.location.hash = '#/auth?next=/dashboard';
  });

  root.querySelector('[data-action="backup-json"]')?.addEventListener('click', () => {
    downloadFile(`billcraft-backup-v2-${new Date().toISOString().slice(0, 10)}.json`, exportJsonBackup(), 'application/json');
    ctx.toast('Full v2.0 backup JSON downloaded.', 'success');
  });

  root.querySelector('#restore-file-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      openRestoreChoiceModal(text, parsed, ctx);
    } catch (err) {
      ctx.toast(err.message || 'Invalid backup JSON file.', 'warning');
    } finally {
      e.target.value = '';
    }
  });

  root.querySelector('#save-snapshot-btn')?.addEventListener('click', () => {
    const ok = saveAutoSnapshot('manual');
    if (ok) {
      ctx.toast('Local safety snapshot saved.', 'success');
      ctx.rerender();
    } else {
      ctx.toast('Could not save snapshot (browser storage may be full).', 'error');
    }
  });

  root.querySelector('#restore-snapshot-btn')?.addEventListener('click', () => {
    ctx.confirm(
      'Restore last local safety snapshot?',
      'Your current workspace will be replaced with the most recent saved safety snapshot.',
      () => {
        try {
          const msg = restoreAutoSnapshot();
          ctx.toast(msg, 'success');
          ctx.rerender();
        } catch (err) {
          ctx.toast(err.message || 'Could not restore safety snapshot.', 'error');
        }
      },
    );
  });

  root.querySelector('#export-quarantine-btn')?.addEventListener('click', () => {
    const raw = exportCorruptQuarantine();
    if (!raw) {
      ctx.toast('No quarantined data found.', 'info');
      return;
    }
    downloadFile(`billcraft-quarantined-recovery-${new Date().toISOString().slice(0, 10)}.json`, raw, 'application/json');
    ctx.toast('Quarantined raw data downloaded.', 'success');
  });

  root.querySelector('#cloud-autosync-toggle')?.addEventListener('change', (e) => {
    setAutoSyncEnabled(e.target.checked);
    ctx.toast(e.target.checked ? 'Auto-sync enabled.' : 'Auto-sync paused (local only).', 'info');
    ctx.rerender();
  });

  root.querySelector('#cloud-sync-smart')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await syncWorkspaceSmart();
    btn.disabled = false;
    ctx.toast(res.message, res.ok ? 'success' : 'warning');
    ctx.rerender();
  });

  root.querySelector('#cloud-push-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await pushWorkspaceToCloud();
    btn.disabled = false;
    ctx.toast(res.message, res.ok ? 'success' : 'warning');
    ctx.rerender();
  });

  root.querySelector('#cloud-pull-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await pullWorkspaceFromCloud();
    btn.disabled = false;
    ctx.toast(res.message, res.ok ? 'success' : 'warning');
    ctx.rerender();
  });

  root.querySelector('#cloud-copy-rules')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      ctx.toast('Firestore security rules copied!', 'success');
    } catch {
      ctx.toast('Copy rules from CLOUD_SYNC_SETUP.md.', 'info');
    }
  });

  root.querySelector('[data-action="clear-all"]')?.addEventListener('click', () => {
    ctx.confirm('Clear all data in this profile?', 'Download a JSON backup first if you want to keep existing records.', () => {
      clearAllData(getCurrentUser());
      resetWizard();
      ctx.toast('Profile workspace cleared.', 'info');
    });
  });

  root.querySelector('#settings-delete-account-btn')?.addEventListener('click', () => {
    openDeleteAccountModal(ctx);
  });
}

function openDeleteAccountModal(ctx) {
  const user = getCurrentUser();
  if (!user?.uid) return;
  const host = document.getElementById('modal-host');
  if (!host) return;
  const isEmailCloud = user.provider === 'firebase_email';
  const isGoogleCloud = user.provider === 'firebase_google';
  const bizList = listBusinesses();

  let errMsg = '';
  let requireReauth = false;
  let confirmedWord = '';

  const draw = () => {
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Delete Account and All Data">
          <div class="bc-modal-head">
            <h2 class="bc-modal-title" style="color:var(--bc-danger-text, #dc2626);">Delete Account &amp; All Data</h2>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
          <div class="bc-modal-body bc-form-stack">
            <p class="bc-text-sm" style="margin:0;line-height:1.55;">
              This will <strong>permanently delete</strong> your account (<code>${esc(user.email)}</code>) and erase:
            </p>
            <ul class="bc-text-xs bc-text-muted" style="margin:0;padding-left:18px;line-height:1.6;">
              <li>All <strong>${bizList.length}</strong> local business workspace${bizList.length === 1 ? '' : 's'} (invoices, quotes, clients, stock, expenses, reports)</li>
              ${canUseCloudSync() ? '<li>Synced workspace documents in Firebase Cloud Firestore</li>' : ''}
              <li>Your ${isGoogleCloud ? 'Google-linked' : isEmailCloud ? 'Firebase Email/Password' : 'local'} BillCraft login profile</li>
            </ul>
            ${errMsg ? `<div class="bc-auth-alert ${requireReauth ? 'bc-auth-info' : 'bc-auth-error'}" role="alert">${icon(requireReauth ? 'shield' : 'alert', 14)} <span>${esc(errMsg)}</span></div>` : ''}
            <form id="delete-acct-confirm-form" class="bc-form-stack" style="gap:10px;">
              <label class="bc-field">
                <span>Type <code>DELETE</code> to confirm *</span>
                <input type="text" id="del-confirm-word" class="bc-input" autocomplete="off" placeholder="DELETE" value="${esc(confirmedWord)}" required />
              </label>
              ${
                isEmailCloud && requireReauth
                  ? `<label class="bc-field">
                      <span>Enter your account password *</span>
                      <input type="password" id="del-confirm-pass" class="bc-input" autocomplete="current-password" placeholder="Current password" required />
                    </label>`
                  : isEmailCloud
                    ? `<label class="bc-field">
                        <span>Current password (optional unless prompted)</span>
                        <input type="password" id="del-confirm-pass" class="bc-input" autocomplete="current-password" placeholder="Needed only if session is old" />
                      </label>`
                    : ''
              }
              <div class="bc-modal-foot">
                <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
                <button type="submit" class="bc-btn bc-btn-danger" id="del-confirm-submit">${icon('trash', 14)} ${isGoogleCloud && requireReauth ? 'Confirm with Google & Delete' : 'Permanently Delete'}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    host.querySelectorAll('[data-modal-close]').forEach((el) =>
      el.addEventListener('click', (e) => {
        if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
      }),
    );

    host.querySelector('#delete-acct-confirm-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      confirmedWord = (host.querySelector('#del-confirm-word')?.value || '').trim();
      if (confirmedWord !== 'DELETE') {
        errMsg = 'Please type DELETE in all caps to confirm.';
        draw();
        return;
      }
      const password = host.querySelector('#del-confirm-pass')?.value || '';
      const submitBtn = host.querySelector('#del-confirm-submit');
      const origHtml = submitBtn?.innerHTML || '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
        submitBtn.textContent = isGoogleCloud && requireReauth ? 'Opening Google...' : 'Deleting...';
      }

      const targetUid = user.uid;
      const bizIds = bizList.map((b) => b.id);

      let res;
      try {
        res = await deleteCurrentAccount({
          password,
          reauthGoogle: isGoogleCloud && requireReauth,
          onBeforeDeleteUser: async () => {
            if (canUseCloudSync()) {
              await deleteAllCloudWorkspaces(bizIds);
            }
          },
        });
      } catch (err) {
        res = { ok: false, message: err?.message || 'Could not delete account.' };
      }

      if (!res.ok) {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
          submitBtn.innerHTML = origHtml;
        }
        if (res.needsReauth) requireReauth = true;
        errMsg = res.message || 'Could not delete account.';
        draw();
        return;
      }

      // Firebase / local auth account deleted — now erase all local workspaces
      deleteAllUserData(targetUid);
      resetWizard();
      host.innerHTML = '';
      ctx.toast('Account and all associated data permanently deleted.', 'success');
      window.location.hash = '#/';
      ctx.rerender();
    });
  };
  draw();
}
