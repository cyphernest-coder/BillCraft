import { APP_CONFIG } from '../config/pricing.js';
import { getCurrentUser, isEmailJsConfigured, isFirebaseConfigured, refreshEmailVerification, sendVerificationEmail, sendWelcomeEmail, signOut, updateCurrentUserProfile } from '../lib/auth.js';
import { downloadFile } from '../lib/exports.js';
import { esc, safeUrl } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { COMMON_SAC_CODES, INDIAN_STATES, getStateByCode, validateGstin } from '../lib/india.js';
import { clearAllData, exportJsonBackup, importJsonBackup, loadSampleData } from '../lib/store.js';
import { INVOICE_TEMPLATES } from '../lib/templates.js';
import { resetWizard } from './wizard.js';

export function renderSettingsView(state) {
  const b = state.business;
  const user = getCurrentUser();
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);
  const gstCheck = validateGstin(b.taxId);

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Settings</h1>
          <p class="bc-page-sub">Manage your company details, GSTIN, UPI QR defaults, signature, backups, and account.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="rerun-wizard">${icon('wand', 15)} Open Setup Wizard</button>
        </div>
      </div>

      <div class="bc-settings-grid">
        <form class="bc-card bc-form-stack" id="business-settings-form">
          <h3>Company & GST Profile</h3>
          <div class="bc-logo-uploader">
            <div class="bc-logo-preview">${logoSrc ? `<img src="${logoSrc}" alt="Logo preview">` : icon('logo', 40)}</div>
            <div>
              <strong>Company Logo</strong>
              <p class="bc-text-xs bc-text-muted">PNG/JPG/WEBP under 300 KB. Free on all A4 PDFs.</p>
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
            <label class="bc-field"><span>Invoice Prefix</span><input type="text" name="invoicePrefix" class="bc-input" value="${esc(b.invoicePrefix)}" /></label>
            <label class="bc-field"><span>Next #</span><input type="number" min="1" name="nextInvoiceSeq" class="bc-input" value="${esc(b.nextInvoiceSeq)}" /></label>
            <label class="bc-field"><span>Default SAC/HSN</span>
              <input type="text" list="set-sac-list" name="defaultHsn" class="bc-input" value="${esc(b.defaultHsn || '998314')}" />
              <datalist id="set-sac-list">${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}</datalist>
            </label>
            <label class="bc-field"><span>Due Days</span><input type="number" min="0" name="defaultTermsDays" class="bc-input" value="${esc(b.defaultTermsDays)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Default Invoice Style</span>
              <select name="template" class="bc-input">${INVOICE_TEMPLATES.map((tpl) => `<option value="${tpl.id}" ${(b.template || 'studio') === tpl.id ? 'selected' : ''}>${esc(tpl.name)}</option>`).join('')}</select>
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
            <h3>${icon('shield', 17)} Data Backup & Privacy</h3>
            <p class="bc-text-sm bc-text-muted">All invoices, GSTINs, catalog items, and reports live privately in your profile's browser storage. Export backups regularly.</p>
            <div class="bc-btn-stack">
              <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" data-action="backup-json">${icon('download', 15)} Download JSON Backup</button>
              <label class="bc-btn bc-btn-secondary bc-btn-block">${icon('upload', 15)} Restore JSON Backup<input type="file" id="restore-file-input" accept="application/json,.json" hidden /></label>
              <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" data-action="load-demo">Load Sample Indian GST Data</button>
              <button type="button" class="bc-btn bc-btn-danger-outline bc-btn-block" data-action="clear-all">${icon('trash', 15)} Clear Profile Data</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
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
      s.business.taxId = f.taxId.value.trim().toUpperCase();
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
      s.business.invoicePrefix = f.invoicePrefix.value.trim() || 'INV';
      s.business.nextInvoiceSeq = Math.max(1, Number(f.nextInvoiceSeq.value) || 1);
      s.business.defaultHsn = f.defaultHsn.value.trim();
      s.business.defaultTermsDays = Math.max(0, Number(f.defaultTermsDays.value) || 14);
      if (f.template?.value) s.business.template = f.template.value;
      s.business.signatureText = f.signatureText.value.trim();
      s.business.showHsn = f.showHsn.checked;
      s.onboardingComplete = true;
      s.isDemoData = false;
    });
    ctx.toast('Business & GST settings saved!', 'success');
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
    downloadFile(`billcraft-backup-${new Date().toISOString().slice(0, 10)}.json`, exportJsonBackup(), 'application/json');
    ctx.toast('Backup JSON downloaded.', 'success');
  });

  root.querySelector('#restore-file-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      importJsonBackup(await file.text());
      ctx.toast('Backup restored!', 'success');
    } catch (err) {
      ctx.toast(err.message || 'Could not restore backup.', 'warning');
    }
  });

  root.querySelector('[data-action="load-demo"]')?.addEventListener('click', () => {
    ctx.confirm('Load sample Indian GST data?', 'This replaces your current profile data with sample INR/GST invoices, clients, and catalog.', () => {
      loadSampleData(getCurrentUser());
      ctx.toast('Sample data loaded.', 'success');
    });
  });

  root.querySelector('[data-action="clear-all"]')?.addEventListener('click', () => {
    ctx.confirm('Clear all data in this profile?', 'Download a JSON backup first if you want to keep existing records.', () => {
      clearAllData(getCurrentUser());
      resetWizard();
      ctx.toast('Profile workspace cleared.', 'info');
    });
  });
}
