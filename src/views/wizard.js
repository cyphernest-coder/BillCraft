import { APP_CONFIG } from '../config/pricing.js';
import { getCurrentUser } from '../lib/auth.js';
import { buildUpiUri, esc, safeUrl, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { COMMON_SAC_CODES, INDIAN_STATES, getStateByCode, resolveGstMode, validateGstin } from '../lib/india.js';
import { qrSvg } from '../lib/qr.js';
import { loadSampleData } from '../lib/store.js';
import { INVOICE_TEMPLATES } from '../lib/templates.js';

let step = 1;
let draftBiz = null;
let firstClient = null;
let initializedForUid = null;

function ensureDraft(state) {
  const user = getCurrentUser();
  const key = user?.uid || 'guest';
  if (draftBiz && initializedForUid === key) return;
  initializedForUid = key;
  step = 1;
  draftBiz = JSON.parse(JSON.stringify(state.business));
  if (!draftBiz.ownerName && user?.name) draftBiz.ownerName = user.name;
  if (!draftBiz.email && user?.email) draftBiz.email = user.email;
  if (!draftBiz.signatureText && (draftBiz.ownerName || user?.name)) {
    draftBiz.signatureText = draftBiz.ownerName || user.name;
  }
  if (!draftBiz.country) draftBiz.country = 'India';
  firstClient = {
    name: '',
    contactName: '',
    email: '',
    phone: '',
    address: '',
    state: '',
    stateCode: '',
    taxId: '',
    currency: draftBiz.defaultCurrency || 'INR',
  };
}

export function resetWizard() {
  draftBiz = null;
  firstClient = null;
  initializedForUid = null;
  step = 1;
}

function renderMiniPreview() {
  const b = draftBiz;
  const isGst = b.defaultTaxMode === 'gst_intra' || b.defaultTaxMode === 'gst_inter';
  const sampleMode = resolveGstMode({ business: b, client: firstClient, placeOfSupply: firstClient.stateCode });
  const rate = b.defaultTaxMode === 'none' ? 0 : Number(b.defaultTaxRate) || 0;
  const accent = b.accentColor || '#059669';
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);
  const upiUri = b.upiId ? buildUpiUri({ upiId: b.upiId, payeeName: b.name || 'Your Business', amount: 1000, note: 'Test QR' }) : '';

  return `
    <div class="bc-wiz-preview-card">
      <div class="bc-text-xs bc-text-muted" style="margin-bottom:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">Live Invoice Preview</div>
      <div class="doc-paper doc-tpl-${esc(b.template || 'studio')}" style="--doc-accent:${esc(accent)};padding:20px 22px;font-size:11px;">
        ${b.template === 'studio' ? `<div class="doc-top-bar" style="background:${esc(accent)}"></div>` : ''}
        <div class="${b.template === 'modern' ? 'doc-modern-band' : b.template === 'executive' ? 'doc-exec-band' : 'doc-header'}" style="${b.template === 'modern' ? `background:${esc(accent)};padding:14px 16px;margin:-20px -22px 14px;` : b.template === 'executive' ? 'padding:14px 16px;margin:-20px -22px 14px;' : 'padding-bottom:12px;margin-bottom:12px;'}">
          ${b.template === 'executive' ? `<div class="doc-exec-accent" style="background:${esc(accent)}"></div>` : ''}
          <div>
            ${logoSrc ? `<img class="doc-logo" style="max-height:32px;" src="${logoSrc}" alt="Logo">` : `<div class="${b.template === 'modern' || b.template === 'executive' ? 'doc-brand-name-inv' : 'doc-brand-name'}" style="font-size:14px;">${esc(b.name || 'Your Company Name')}</div>`}
            <div class="${b.template === 'modern' || b.template === 'executive' ? 'doc-meta-inv' : 'doc-meta'}">${esc([b.city, b.state].filter(Boolean).join(', ') || 'City, State')}</div>
            ${b.taxId ? `<div class="${b.template === 'modern' || b.template === 'executive' ? 'doc-meta-inv' : 'doc-meta'}">GSTIN: ${esc(b.taxId)}</div>` : ''}
          </div>
          <div style="text-align:right;">
            <div class="${b.template === 'modern' ? 'doc-kicker-inv' : b.template === 'executive' ? 'doc-exec-pill' : 'doc-kicker'}" style="${b.template === 'executive' ? `background:${esc(accent)}` : b.template !== 'modern' ? `color:${esc(accent)}` : ''}">${isGst ? 'TAX INVOICE' : 'INVOICE'}</div>
            <div style="font-weight:800;font-size:13px;${b.template === 'modern' || b.template === 'executive' ? 'color:#fff;' : ''}">${esc(b.invoicePrefix || 'INV')}-${new Date().getFullYear()}-${String(b.nextInvoiceSeq || 1).padStart(3, '0')}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:11px;">
          <div>
            <div class="doc-section-label">Bill To</div>
            <strong>${esc(firstClient.name || 'Your First Client')}</strong>
            ${firstClient.state ? `<div class="doc-meta">${esc(firstClient.state)}</div>` : ''}
          </div>
          <div style="text-align:right;">
            <div class="doc-section-label">Tax Mode</div>
            <span class="bc-badge bc-badge-sent">${sampleMode === 'gst_intra' ? 'CGST + SGST' : sampleMode === 'gst_inter' ? 'IGST' : sampleMode === 'flat' ? esc(b.defaultTaxLabel || 'VAT') : 'No Tax'} ${rate > 0 ? rate + '%' : ''}</span>
          </div>
        </div>
        <div style="border-top:1px solid #e2e8f0;padding-top:8px;display:flex;justify-content:space-between;font-weight:700;">
          <span>Sample Service ${b.showHsn && b.defaultHsn ? `(${esc(b.defaultHsn)})` : ''}</span>
          <span>${esc(b.defaultCurrency === 'INR' ? '₹' : b.defaultCurrency)} 10,000</span>
        </div>
        ${
          upiUri
            ? `<div style="margin-top:12px;padding:8px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;display:flex;align-items:center;gap:10px;">
                <div style="background:#fff;padding:4px;border-radius:6px;border:1px solid #e2e8f0;">${qrSvg(upiUri, 54)}</div>
                <div><strong style="display:block;font-size:10.5px;">Live UPI Test QR</strong><span class="doc-meta">${esc(b.upiId)}</span></div>
              </div>`
            : ''
        }
        ${
          sigSrc || b.signatureText
            ? `<div style="text-align:right;margin-top:14px;">
                ${sigSrc ? `<img src="${sigSrc}" style="max-height:28px;" alt="sig" />` : `<div class="doc-sig-script" style="font-size:16px;">${esc(b.signatureText)}</div>`}
                <div class="doc-meta">Authorized Signatory</div>
              </div>`
            : ''
        }
      </div>
    </div>
  `;
}

export function renderWizardView(state) {
  ensureDraft(state);
  const b = draftBiz;
  const gstCheck = validateGstin(b.taxId);
  const clientGstCheck = validateGstin(firstClient.taxId);
  const autoGstMode = resolveGstMode({ business: b, client: firstClient, placeOfSupply: firstClient.stateCode });
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);

  const steps = [
    [1, 'Company Info'],
    [2, 'GST & Tax'],
    [3, 'Payments & UPI'],
    [4, 'Design & Sign'],
    [5, 'First Client'],
  ];

  let bodyHtml = '';
  if (step === 1) {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>Tell us about your company or freelance business</h2>
        <p>This appears on the top of every invoice and quote you generate.</p>
      </div>
      <div class="bc-logo-uploader">
        <div class="bc-logo-preview">${logoSrc ? `<img src="${logoSrc}" alt="Logo">` : icon('building', 24)}</div>
        <div>
          <strong>Company Logo (optional)</strong>
          <div class="bc-text-xs bc-text-muted">PNG/JPG/WEBP under 300 KB</div>
          <div class="bc-inline-group" style="margin-top:6px;">
            <label class="bc-btn bc-btn-secondary bc-btn-sm">${icon('upload', 13)} Upload Logo<input type="file" id="wiz-logo-input" accept="image/png,image/jpeg,image/webp" hidden /></label>
            ${logoSrc ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" id="wiz-remove-logo">Remove</button>` : ''}
          </div>
        </div>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Company / Brand Name *</span><input type="text" class="bc-input" data-wb="name" value="${esc(b.name)}" placeholder="e.g. Aarav Digital Studio" /></label>
        <label class="bc-field"><span>Your Full Name</span><input type="text" class="bc-input" data-wb="ownerName" value="${esc(b.ownerName)}" placeholder="e.g. Aarav Sharma" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Business Email</span><input type="email" class="bc-input" data-wb="email" value="${esc(b.email)}" placeholder="billing@yourstudio.in" /></label>
        <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" class="bc-input" data-wb="phone" value="${esc(b.phone)}" placeholder="Enter phone number" /></label>
      </div>
      <label class="bc-field"><span>Street Address</span><input type="text" class="bc-input" data-wb="address" value="${esc(b.address)}" placeholder="Office / building, street, area" /></label>
      <div class="bc-field-row">
        <label class="bc-field"><span>City</span><input type="text" class="bc-input" data-wb="city" value="${esc(b.city)}" placeholder="e.g. Bengaluru / Mumbai" /></label>
        <label class="bc-field"><span>State (for GST split) *</span>
          <select class="bc-input" data-wb="stateCode">
            <option value="">— Select Indian State —</option>
            ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${b.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
          </select>
        </label>
        <label class="bc-field"><span>Country</span><input type="text" class="bc-input" data-wb="country" value="${esc(b.country || 'India')}" /></label>
      </div>
    `;
  } else if (step === 2) {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>Set up your GST & Tax details</h2>
        <p>BillCraft defaults to <strong>India GST (INR)</strong> and automatically splits CGST + SGST vs IGST.</p>
      </div>
      <div class="bc-field">
        <span>Tax System</span>
        <div class="bc-seg bc-seg-full">
          <button type="button" class="bc-seg-btn ${b.defaultTaxMode === 'gst_intra' || b.defaultTaxMode === 'gst_inter' ? 'active' : ''}" data-wiz-tax="gst">India GST</button>
          <button type="button" class="bc-seg-btn ${b.defaultTaxMode === 'flat' ? 'active' : ''}" data-wiz-tax="flat">VAT / Flat Tax</button>
          <button type="button" class="bc-seg-btn ${b.defaultTaxMode === 'none' ? 'active' : ''}" data-wiz-tax="none">Not Registered / No Tax</button>
        </div>
      </div>

      ${
        b.defaultTaxMode !== 'none'
          ? `
          ${
            b.defaultTaxMode === 'gst_intra' || b.defaultTaxMode === 'gst_inter'
              ? `
                <label class="bc-check">
                  <input type="checkbox" id="wiz-gst-reg" ${b.gstRegistered !== false ? 'checked' : ''} />
                  <span>I am GST Registered (show GSTIN & "TAX INVOICE" title)</span>
                </label>
                <div class="bc-field-row">
                  <label class="bc-field bc-field-grow">
                    <span>Your 15-Digit GSTIN</span>
                    <input type="text" maxlength="15" class="bc-input bc-mono-input" data-wb="taxId" value="${esc(b.taxId)}" placeholder="15-char GSTIN" style="text-transform:uppercase;" />
                    ${
                      gstCheck.empty
                        ? '<span class="bc-text-xs bc-text-muted">Auto-detects your state & PAN when entered.</span>'
                        : `<span class="bc-text-xs ${gstCheck.valid ? 'bc-accent-text' : 'bc-kpi-danger'}">${esc(gstCheck.message)}</span>`
                    }
                  </label>
                  <label class="bc-field">
                    <span>PAN (auto-filled from GSTIN)</span>
                    <input type="text" maxlength="10" class="bc-input bc-mono-input" data-wb="pan" value="${esc(b.pan)}" placeholder="10-char PAN" style="text-transform:uppercase;" />
                  </label>
                </div>
                <div class="bc-field">
                  <span>Default GST Slab</span>
                  <div class="bc-filter-pills">
                    ${APP_CONFIG.gstSlabs.map((slab) => `<button type="button" class="bc-pill ${Number(b.defaultTaxRate) === slab ? 'active' : ''}" data-wiz-slab="${slab}">${slab}%</button>`).join('')}
                  </div>
                </div>
                <div class="bc-field-row">
                  <label class="bc-check" style="margin-top:6px;">
                    <input type="checkbox" id="wiz-show-hsn" ${b.showHsn !== false ? 'checked' : ''} />
                    <span>Show HSN / SAC code column on invoices</span>
                  </label>
                  <label class="bc-field">
                    <span>Default HSN / SAC Code</span>
                    <input type="text" list="wiz-sac-list" class="bc-input" data-wb="defaultHsn" value="${esc(b.defaultHsn || '998314')}" placeholder="e.g. 998314" />
                    <datalist id="wiz-sac-list">
                      ${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}
                    </datalist>
                  </label>
                </div>`
              : `
                <div class="bc-field-row">
                  <label class="bc-field"><span>Tax Label</span><input type="text" class="bc-input" data-wb="defaultTaxLabel" value="${esc(b.defaultTaxLabel || 'VAT')}" /></label>
                  <label class="bc-field"><span>Default Tax Rate (%)</span><input type="number" step="0.1" min="0" class="bc-input" data-wb="defaultTaxRate" value="${esc(b.defaultTaxRate)}" /></label>
                  <label class="bc-field"><span>Tax ID / EIN / VAT #</span><input type="text" class="bc-input" data-wb="taxId" value="${esc(b.taxId)}" /></label>
                </div>`
          }`
          : `<div class="bc-auth-alert bc-auth-info">${icon('checkCircle', 15)} <span>No tax will be added by default. You can always enable GST later inside any invoice or Settings.</span></div>`
      }
    `;
  } else if (step === 3) {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>How should clients pay you?</h2>
        <p>Your UPI ID generates a <strong>real scannable QR code</strong> right on the PDF invoice.</p>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Default Currency</span>
          <select class="bc-input" data-wb="defaultCurrency">
            ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${b.defaultCurrency === c.code ? 'selected' : ''}>${c.code} — ${c.name} (${c.symbol})</option>`).join('')}
          </select>
        </label>
        <label class="bc-field"><span>UPI ID (GPay / PhonePe / Paytm)</span><input type="text" class="bc-input" data-wb="upiId" value="${esc(b.upiId)}" placeholder="yourname@okaxis" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Account Holder Name</span><input type="text" class="bc-input" data-wb="bankHolder" value="${esc(b.bankHolder)}" placeholder="As per bank passbook" /></label>
        <label class="bc-field"><span>Bank Name</span><input type="text" class="bc-input" data-wb="bankName" value="${esc(b.bankName)}" placeholder="HDFC / ICICI / SBI" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Account Number</span><input type="text" class="bc-input" data-wb="bankAccount" value="${esc(b.bankAccount)}" placeholder="Enter account number" /></label>
        <label class="bc-field"><span>IFSC / Routing / SWIFT</span><input type="text" class="bc-input" data-wb="bankIfscOrRouting" value="${esc(b.bankIfscOrRouting)}" placeholder="Enter IFSC / SWIFT code" /></label>
      </div>
      <label class="bc-field"><span>Online Payment Link (optional — Razorpay / Stripe / PayPal)</span><input type="url" class="bc-input" data-wb="paymentLink" value="${esc(b.paymentLink)}" placeholder="https://razorpay.me/yourname" /></label>
    `;
  } else if (step === 4) {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>Style, invoice numbering & signature</h2>
        <p>Pick your look and add your authorized signatory signature.</p>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Invoice Template</span>
          <select class="bc-input" data-wb="template">
            ${INVOICE_TEMPLATES.map((tpl) => `<option value="${tpl.id}" ${(b.template || 'studio') === tpl.id ? 'selected' : ''}>${esc(tpl.name)} — ${esc(tpl.desc)}</option>`).join('')}
          </select>
        </label>
        <div class="bc-field">
          <span>Brand Accent Color</span>
          <div class="bc-swatches">
            ${APP_CONFIG.accentColors.map((c) => `<button type="button" class="bc-swatch ${b.accentColor === c.value ? 'active' : ''}" style="background:${c.value}" data-wiz-color="${c.value}" title="${esc(c.name)}"></button>`).join('')}
          </div>
        </div>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Invoice Prefix</span><input type="text" class="bc-input" data-wb="invoicePrefix" value="${esc(b.invoicePrefix || 'INV')}" /></label>
        <label class="bc-field"><span>Starting #</span><input type="number" min="1" class="bc-input" data-wb="nextInvoiceSeq" value="${esc(b.nextInvoiceSeq || 1)}" /></label>
        <label class="bc-field"><span>Default Due Days</span>
          <select class="bc-input" data-wb="defaultTermsDays">
            ${[0, 7, 14, 30, 45].map((d) => `<option value="${d}" ${Number(b.defaultTermsDays) === d ? 'selected' : ''}>${d === 0 ? 'Due on Receipt' : `Net ${d} days`}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Typed Signature Name</span><input type="text" class="bc-input" data-wb="signatureText" value="${esc(b.signatureText)}" placeholder="Your name for signatory block" /></label>
        <div class="bc-field">
          <span>Or Upload Signature PNG</span>
          <div class="bc-inline-group">
            <label class="bc-btn bc-btn-secondary bc-btn-sm">${icon('signature', 14)} Upload Signature<input type="file" id="wiz-sig-input" accept="image/png,image/jpeg,image/webp" hidden /></label>
            ${sigSrc ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" id="wiz-remove-sig">Clear</button>` : ''}
          </div>
        </div>
      </div>
      <label class="bc-field"><span>Default Footer Notes</span><textarea rows="2" class="bc-input" data-wb="defaultNotes">${esc(b.defaultNotes || '')}</textarea></label>
    `;
  } else {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>Who is your first invoice for? (optional)</h2>
        <p>Add a client now to auto-detect <strong>CGST + SGST</strong> vs <strong>IGST</strong> immediately.</p>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Client / Company Name</span><input type="text" class="bc-input" data-wc="name" value="${esc(firstClient.name)}" placeholder="e.g. Kiran Growth Digital" /></label>
        <label class="bc-field"><span>Contact Person</span><input type="text" class="bc-input" data-wc="contactName" value="${esc(firstClient.contactName)}" placeholder="e.g. Rohan Mehta" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Client Email</span><input type="email" class="bc-input" data-wc="email" value="${esc(firstClient.email)}" placeholder="accounts@client.com" /></label>
        <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" class="bc-input" data-wc="phone" value="${esc(firstClient.phone)}" placeholder="Enter phone number" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field">
          <span>Client GSTIN (optional)</span>
          <input type="text" maxlength="15" class="bc-input bc-mono-input" data-wc="taxId" value="${esc(firstClient.taxId)}" placeholder="Leave blank for B2C / export" style="text-transform:uppercase;" />
          ${!clientGstCheck.empty ? `<span class="bc-text-xs ${clientGstCheck.valid ? 'bc-accent-text' : 'bc-kpi-danger'}">${esc(clientGstCheck.message)}</span>` : ''}
        </label>
        <label class="bc-field"><span>Client State</span>
          <select class="bc-input" data-wc="stateCode">
            <option value="">— Select State —</option>
            ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${firstClient.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
          </select>
        </label>
      </div>
      <label class="bc-field"><span>Client Billing Address</span><input type="text" class="bc-input" data-wc="address" value="${esc(firstClient.address)}" placeholder="Street, City" /></label>
      ${
        b.defaultTaxMode === 'gst_intra' || b.defaultTaxMode === 'gst_inter'
          ? `<div class="bc-auth-alert bc-auth-info">
              ${icon('checkCircle', 15)}
              <span>Auto GST detection: <strong>${autoGstMode === 'gst_inter' ? 'IGST (Inter-state supply)' : 'CGST + SGST (Intra-state supply)'}</strong>${b.state && firstClient.state ? ` · ${esc(b.state)} → ${esc(firstClient.state)}` : ''}</span>
            </div>`
          : ''
      }
    `;
  }

  return `
    <div class="bc-wiz-page">
      <div class="bc-wiz-top">
        <a href="#/" class="bc-brand"><span class="bc-brand-icon">${icon('logo', 18)}</span><span>${esc(APP_CONFIG.brandName)}</span></a>
        <div class="bc-inline-group">
          <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" id="wiz-load-sample">Explore with Sample Data</button>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="wiz-skip-btn">Skip to Dashboard</button>
        </div>
      </div>

      <div class="bc-wiz-progress">
        ${steps
          .map(
            ([n, lbl]) => `
            <button type="button" class="bc-wiz-step-dot ${step === n ? 'active' : step > n ? 'done' : ''}" data-goto-step="${n}">
              <span class="bc-wiz-num">${step > n ? icon('check', 13) : n}</span>
              <span class="bc-wiz-lbl">${esc(lbl)}</span>
            </button>`,
          )
          .join('')}
      </div>

      <div class="bc-wiz-grid">
        <div class="bc-card bc-wiz-card">
          <div class="bc-form-stack">${bodyHtml}</div>
          <div class="bc-wiz-foot">
            <button type="button" class="bc-btn bc-btn-secondary" id="wiz-back-btn" ${step === 1 ? 'disabled' : ''}>${icon('arrowLeft', 15)} Back</button>
            ${
              step < 5
                ? `<button type="button" class="bc-btn bc-btn-primary" id="wiz-next-btn">Next Step ${icon('arrowRight', 15)}</button>`
                : `<button type="button" class="bc-btn bc-btn-primary bc-btn-lg" id="wiz-finish-btn">${icon('check', 16)} Save & Make My Invoice</button>`
            }
          </div>
        </div>
        <div class="bc-wiz-side" id="wiz-preview-box">${renderMiniPreview()}</div>
      </div>
    </div>
  `;
}

export function bindWizardEvents(root, ctx) {
  const refreshSide = () => {
    const el = document.getElementById('wiz-preview-box');
    if (el) el.innerHTML = renderMiniPreview();
  };

  root.querySelectorAll('[data-wb]').forEach((el) => {
    const key = el.dataset.wb;
    const handler = () => {
      let val = el.value;
      if (['nextInvoiceSeq', 'defaultTermsDays', 'defaultTaxRate'].includes(key)) val = Number(val) || 0;
      if (key === 'taxId' || key === 'pan') val = String(val).toUpperCase();
      draftBiz[key] = val;

      if (key === 'stateCode') {
        const st = getStateByCode(val);
        draftBiz.state = st ? st.name : '';
      }
      if (key === 'taxId') {
        const check = validateGstin(val);
        if (check.stateCode) {
          draftBiz.stateCode = check.stateCode;
          draftBiz.state = check.stateName;
        }
        if (check.pan) draftBiz.pan = check.pan;
        if (val.length === 15) {
          ctx.rerender();
          return;
        }
      }
      refreshSide();
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelectorAll('[data-wc]').forEach((el) => {
    const key = el.dataset.wc;
    const handler = () => {
      let val = el.value;
      if (key === 'taxId') val = String(val).toUpperCase();
      firstClient[key] = val;
      if (key === 'stateCode') {
        const st = getStateByCode(val);
        firstClient.state = st ? st.name : '';
        ctx.rerender();
        return;
      }
      if (key === 'taxId') {
        const check = validateGstin(val);
        if (check.stateCode) {
          firstClient.stateCode = check.stateCode;
          firstClient.state = check.stateName;
        }
        if (val.length === 15) {
          ctx.rerender();
          return;
        }
      }
      refreshSide();
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelectorAll('[data-wiz-tax]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.wizTax;
      if (m === 'gst') {
        draftBiz.defaultTaxMode = 'gst_intra';
        draftBiz.defaultTaxLabel = 'GST';
        draftBiz.gstRegistered = true;
        if (!draftBiz.defaultTaxRate) draftBiz.defaultTaxRate = 18;
      } else if (m === 'flat') {
        draftBiz.defaultTaxMode = 'flat';
        draftBiz.defaultTaxLabel = 'VAT';
        draftBiz.gstRegistered = false;
      } else {
        draftBiz.defaultTaxMode = 'none';
        draftBiz.defaultTaxRate = 0;
        draftBiz.gstRegistered = false;
      }
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-wiz-slab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draftBiz.defaultTaxRate = Number(btn.dataset.wizSlab);
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-wiz-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draftBiz.accentColor = btn.dataset.wizColor;
      ctx.rerender();
    });
  });

  root.querySelector('#wiz-gst-reg')?.addEventListener('change', (e) => {
    draftBiz.gstRegistered = e.target.checked;
    refreshSide();
  });
  root.querySelector('#wiz-show-hsn')?.addEventListener('change', (e) => {
    draftBiz.showHsn = e.target.checked;
    refreshSide();
  });

  const handleImg = (inputId, targetField) => {
    root.querySelector(inputId)?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 320 * 1024) {
        ctx.toast('Please use an image under 300 KB.', 'warning');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || '');
        if (!safeUrl(url, true)) return;
        draftBiz[targetField] = url;
        ctx.rerender();
      };
      reader.readAsDataURL(file);
    });
  };
  handleImg('#wiz-logo-input', 'logoDataUrl');
  handleImg('#wiz-sig-input', 'signatureDataUrl');
  root.querySelector('#wiz-remove-logo')?.addEventListener('click', () => {
    draftBiz.logoDataUrl = '';
    ctx.rerender();
  });
  root.querySelector('#wiz-remove-sig')?.addEventListener('click', () => {
    draftBiz.signatureDataUrl = '';
    ctx.rerender();
  });

  root.querySelectorAll('[data-goto-step]').forEach((b) => {
    b.addEventListener('click', () => {
      step = Number(b.dataset.gotoStep);
      ctx.rerender();
    });
  });

  root.querySelector('#wiz-back-btn')?.addEventListener('click', () => {
    if (step > 1) {
      step--;
      ctx.rerender();
    }
  });

  root.querySelector('#wiz-next-btn')?.addEventListener('click', () => {
    if (step === 1 && !String(draftBiz.name || '').trim()) {
      ctx.toast('Please enter your company or freelancer name.', 'warning');
      return;
    }
    if (step < 5) {
      step++;
      ctx.rerender();
    }
  });

  root.querySelector('#wiz-skip-btn')?.addEventListener('click', () => {
    ctx.updateState((s) => {
      s.business = { ...s.business, ...draftBiz };
      s.onboardingComplete = true;
    });
    window.location.hash = '#/dashboard';
  });

  root.querySelector('#wiz-load-sample')?.addEventListener('click', () => {
    loadSampleData(getCurrentUser());
    resetWizard();
    ctx.toast('Sample Indian GST agency data loaded!', 'success');
    window.location.hash = '#/dashboard';
  });

  root.querySelector('#wiz-finish-btn')?.addEventListener('click', () => {
    let createdClientId = '';
    ctx.updateState((s) => {
      s.business = { ...s.business, ...draftBiz };
      s.onboardingComplete = true;
      s.isDemoData = false;
      if (firstClient.name.trim()) {
        createdClientId = uid('cl');
        s.clients.unshift({
          ...firstClient,
          id: createdClientId,
          name: firstClient.name.trim(),
          currency: draftBiz.defaultCurrency || 'INR',
          createdAt: todayIso(),
        });
      }
      // Seed a starter catalog item if empty so users see 1-click catalog immediately
      if (!s.catalog.length && draftBiz.defaultHsn) {
        s.catalog.push({
          id: uid('cat'),
          name: 'Professional Services',
          description: 'Standard consulting / project work',
          hsn: draftBiz.defaultHsn,
          rate: draftBiz.defaultCurrency === 'INR' ? 10000 : 500,
          taxRate: draftBiz.defaultTaxMode === 'none' ? 0 : Number(draftBiz.defaultTaxRate) || 18,
          currency: draftBiz.defaultCurrency || 'INR',
        });
      }
    });
    resetWizard();
    ctx.toast('Business profile saved! Ready to build your invoice.', 'success');
    window.location.hash = createdClientId
      ? `#/builder?type=invoice&clientId=${encodeURIComponent(createdClientId)}`
      : '#/builder?type=invoice';
  });
}
