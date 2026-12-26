import { APP_CONFIG } from '../config/pricing.js';
import { trackEvent } from '../lib/analytics.js';
import { addDaysIso, computeDocumentTotals, esc, formatDate, formatMoney, round2, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { COMMON_SAC_CODES, INDIAN_STATES, resolveGstMode } from '../lib/india.js';
import { buildStatelessPayUrl } from '../lib/paylink.js';
import {
  bumpSequence,
  createCreditNoteFromInvoice,
  DOC_TYPE_META,
  generateNextNumber,
  getClientById,
  getDocumentById,
  saveDocument,
} from '../lib/store.js';
import { INVOICE_TEMPLATES, PRINT_FORMATS, renderDocumentHtml } from '../lib/templates.js';

let draft = null;
let draftIsNew = true;
let draftKey = '';

const ALL_DOC_TYPES = ['invoice', 'proforma', 'quote', 'credit_note', 'debit_note', 'challan'];

function makeNewDraft(state, type = 'invoice', clientId = '') {
  const b = state.business;
  const docType = ALL_DOC_TYPES.includes(type) ? type : 'invoice';
  const dueDays = Math.max(0, Number(b.defaultTermsDays) || 14);
  const client = clientId ? getClientById(clientId) : state.clients[0] || null;
  const currency = client?.currency || b.defaultCurrency || 'INR';
  const pos = client?.stateCode || b.stateCode || '';
  const taxMode = resolveGstMode({ business: b, client, placeOfSupply: pos });

  return {
    id: uid('doc'),
    type: docType,
    number: generateNextNumber(docType),
    poNumber: '',
    originalInvoiceNumber: '',
    originalInvoiceDate: '',
    clientId: client?.id || '',
    placeOfSupply: pos,
    issueDate: todayIso(),
    dueDate: addDaysIso(todayIso(), docType === 'quote' || docType === 'proforma' ? 30 : docType === 'challan' || docType === 'credit_note' ? 0 : dueDays),
    status: 'draft',
    currency,
    taxMode,
    pricingMode: 'exclusive',
    rcm: false,
    shippingCharge: 0,
    roundOffEnabled: false,
    taxLabel: b.defaultTaxLabel || 'GST',
    taxRate: taxMode === 'none' ? 0 : Number(b.defaultTaxRate ?? 18),
    discountType: 'percent',
    discountValue: 0,
    template: b.template || 'studio',
    printFormat: b.printFormat || 'a4',
    accentColor: b.accentColor || '#059669',
    items: [
      { id: uid('it'), catalogItemId: '', description: '', hsn: b.defaultHsn || '', qty: 1, rate: 0, discountPct: 0, taxRate: '' },
    ],
    payments: [],
    notes: b.defaultNotes || '',
    terms: docType === 'quote' ? 'Quote valid for 30 days.' : docType === 'challan' ? 'Goods delivered for approval / job work. Not a tax invoice.' : dueDays === 0 ? 'Due on receipt.' : `Net ${dueDays} days.`,
    showUpiQr: Boolean(currency === 'INR' && b.upiId && docType !== 'challan' && docType !== 'credit_note'),
    showPayLink: Boolean(b.paymentLink),
    payLink: b.paymentLink || '',
  };
}

export function initBuilderDraft(state, queryParams) {
  const id = queryParams.get('id') || '';
  const type = queryParams.get('type') || 'invoice';
  const clientId = queryParams.get('clientId') || '';
  const tplParam = queryParams.get('template') || '';
  const accentParam = queryParams.get('accent') || '';
  const fmtParam = queryParams.get('format') || '';
  const key = `${id}|${type}|${clientId}|${tplParam}|${accentParam}|${fmtParam}`;

  if (draft && draftKey === key) return;
  draftKey = key;

  if (id) {
    const existing = getDocumentById(id);
    if (existing) {
      draft = JSON.parse(JSON.stringify(existing));
      if (!draft.printFormat) draft.printFormat = state.business.printFormat || 'a4';
      if (!draft.pricingMode) draft.pricingMode = 'exclusive';
      draftIsNew = false;
      return;
    }
  }
  draft = makeNewDraft(state, type, clientId);
  if (tplParam) draft.template = tplParam;
  if (/^#[0-9a-fA-F]{6}$/.test(accentParam)) draft.accentColor = accentParam;
  if (['a4', 'a5', 'thermal'].includes(fmtParam)) draft.printFormat = fmtParam;
  draftIsNew = true;
}

export function renderBuilderView(state, queryParams) {
  initBuilderDraft(state, queryParams);
  const client = getClientById(draft.clientId);
  const docType = draft.type || 'invoice';
  const meta = DOC_TYPE_META[docType] || DOC_TYPE_META.invoice;
  const isQuote = docType === 'quote' || docType === 'proforma';
  const isNote = docType === 'credit_note' || docType === 'debit_note';
  const isChallan = docType === 'challan';
  const isGst = draft.taxMode === 'gst_intra' || draft.taxMode === 'gst_inter';
  const statusOpts = isQuote
    ? ['draft', 'sent', 'accepted', 'declined']
    : isChallan
      ? ['draft', 'dispatched', 'delivered', 'converted', 'void']
      : isNote
        ? ['draft', 'issued', 'void']
        : ['draft', 'sent', 'partial', 'paid', 'void'];
  const totals = computeDocumentTotals(draft);
  const existingInvoices = state.documents.filter((d) => d.type === 'invoice' && d.id !== draft.id);
  const activeFmt = draft.printFormat || state.business.printFormat || 'a4';

  return `
    <div class="bc-page bc-builder-page">
      <div class="bc-page-head bc-no-print">
        <div class="bc-builder-title-wrap">
          <a href="#/documents" class="bc-icon-btn" title="Back to Documents">${icon('arrowLeft', 18)}</a>
          <div>
            <h1 class="bc-page-title">${draftIsNew ? `New ${esc(meta.label)}` : `Edit ${esc(draft.number)}`}</h1>
            <p class="bc-page-sub">Live ${esc(activeFmt.toUpperCase())} preview updates as you type.</p>
          </div>
        </div>
        <div class="bc-head-actions">
          ${!draftIsNew ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="builder-duplicate">${icon('copy', 15)} Duplicate</button>` : ''}
          ${!draftIsNew && docType === 'invoice' ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="builder-credit-note" title="Issue Credit Note">${icon('file', 15)} Credit Note</button>` : ''}
          ${!draftIsNew ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="builder-remind">${icon('message', 15)} Share</button>` : ''}
          <button type="button" class="bc-btn bc-btn-secondary" data-action="builder-print">${icon('printer', 15)} Save / Print PDF</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="builder-save">${icon('check', 15)} ${draftIsNew ? 'Save Document' : 'Save Changes'}</button>
        </div>
      </div>

      <div class="bc-builder-split">
        <div class="bc-builder-form bc-no-print">
          <div class="bc-card bc-form-card">
            <div class="bc-doc-type-tabs" role="tablist" aria-label="Document Type">
              ${ALL_DOC_TYPES.map((t) => `<button type="button" class="bc-pill ${docType === t ? 'active' : ''}" data-action="set-doc-type" data-value="${t}">${esc(DOC_TYPE_META[t].short)}</button>`).join('')}
            </div>

            <div class="bc-field-row">
              <label class="bc-field"><span>Document #</span><input type="text" class="bc-input" data-bind="number" value="${esc(draft.number)}" /></label>
              <label class="bc-field"><span>PO / Ref #</span><input type="text" class="bc-input" data-bind="poNumber" value="${esc(draft.poNumber || '')}" placeholder="Optional" /></label>
              <label class="bc-field">
                <span>Status</span>
                <select class="bc-input" data-bind="status">
                  ${statusOpts.map((s) => `<option value="${s}" ${draft.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`).join('')}
                </select>
              </label>
            </div>

            ${
              isNote
                ? `<div class="bc-field-row bc-note-ref-row">
                    <label class="bc-field">
                      <span>Original Invoice #</span>
                      <input type="text" list="b-orig-inv-list" class="bc-input" data-bind="originalInvoiceNumber" value="${esc(draft.originalInvoiceNumber || '')}" placeholder="e.g. INV/26-27/001" />
                      <datalist id="b-orig-inv-list">${existingInvoices.map((inv) => `<option value="${esc(inv.number)}">${esc(inv.issueDate)}</option>`).join('')}</datalist>
                    </label>
                    <label class="bc-field">
                      <span>Original Inv. Date</span>
                      <input type="date" class="bc-input" data-bind="originalInvoiceDate" value="${esc(draft.originalInvoiceDate || '')}" />
                    </label>
                  </div>`
                : ''
            }

            <div class="bc-field-row">
              <label class="bc-field bc-field-full">
                <span>Client</span>
                <div class="bc-inline-group">
                  <select class="bc-input" data-bind="clientId">
                    <option value="">— Select client —</option>
                    ${state.clients.map((c) => `<option value="${esc(c.id)}" ${draft.clientId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                  </select>
                  <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm bc-shrink-0" data-action="quick-add-client" title="Add client">${icon('plus', 14)}</button>
                </div>
              </label>
            </div>

            <div class="bc-field-row">
              <label class="bc-field">
                <span>Currency</span>
                <select class="bc-input" data-bind="currency">
                  ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${draft.currency === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}
                </select>
              </label>
              <label class="bc-field"><span>Issue Date</span><input type="date" class="bc-input" data-bind="issueDate" value="${esc(draft.issueDate)}" /></label>
              <label class="bc-field"><span>${isQuote ? 'Valid Until' : isChallan ? 'Dispatch Date' : 'Due Date'}</span><input type="date" class="bc-input" data-bind="dueDate" value="${esc(draft.dueDate)}" /></label>
            </div>

            ${
              isGst
                ? `<div class="bc-field-row">
                    <label class="bc-field">
                      <span>Place of Supply</span>
                      <select class="bc-input" data-bind="placeOfSupply">
                        <option value="">— Auto —</option>
                        ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${draft.placeOfSupply === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
                      </select>
                    </label>
                  </div>`
                : ''
            }
          </div>

          <div class="bc-card bc-form-card">
            <div class="bc-card-head">
              <h3>Line Items</h3>
              <div class="bc-inline-group">
                ${state.catalog.length ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="open-catalog-picker">${icon('catalog', 14)} From Catalog</button>` : ''}
                <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-action="add-item">${icon('plus', 14)} Add Item</button>
              </div>
            </div>
            <div class="bc-items-editor">
              ${draft.items
                .map((it, idx) => {
                  const computed = totals.items[idx];
                  return `
                  <div class="bc-item-row" data-idx="${idx}">
                    <div class="bc-item-head">
                      <input type="text" class="bc-input bc-item-desc" placeholder="Service or product description" data-item-field="description" data-idx="${idx}" value="${esc(it.description)}" />
                      <span class="bc-item-total-pill" data-item-total="${idx}" title="Line amount">${esc(formatMoney(computed?.net ?? 0, draft.currency))}</span>
                      <button type="button" class="bc-icon-btn bc-danger-icon bc-shrink-0" data-action="remove-item" data-idx="${idx}" title="Remove item">${icon('trash', 14)}</button>
                    </div>
                    <div class="bc-item-grid">
                      <label class="bc-mini-field bc-mini-rate"><span>Rate (${esc(draft.currency)})</span><input type="number" step="0.01" min="0" class="bc-input bc-num-input" data-item-field="rate" data-idx="${idx}" value="${esc(it.rate)}" /></label>
                      <label class="bc-mini-field"><span>Qty</span><input type="number" step="0.01" min="0" class="bc-input bc-num-input" data-item-field="qty" data-idx="${idx}" value="${esc(it.qty)}" /></label>
                      ${
                        state.business.showHsn !== false
                          ? `<label class="bc-mini-field"><span>HSN / SAC</span><input type="text" list="b-sac-list" class="bc-input" data-item-field="hsn" data-idx="${idx}" value="${esc(it.hsn || '')}" placeholder="998314" /></label>`
                          : ''
                      }
                      <label class="bc-mini-field"><span>Disc %</span><input type="number" step="0.1" min="0" max="100" class="bc-input bc-num-input" data-item-field="discountPct" data-idx="${idx}" value="${esc(it.discountPct || 0)}" /></label>
                      ${
                        draft.taxMode !== 'none'
                          ? `<label class="bc-mini-field"><span>GST %</span>
                              <select class="bc-input" data-item-field="taxRate" data-idx="${idx}">
                                <option value="" ${it.taxRate === '' || it.taxRate == null ? 'selected' : ''}>Def (${esc(draft.taxRate)}%)</option>
                                ${APP_CONFIG.gstSlabs.map((slab) => `<option value="${slab}" ${it.taxRate !== '' && it.taxRate != null && Number(it.taxRate) === slab ? 'selected' : ''}>${slab}%</option>`).join('')}
                              </select>
                            </label>`
                          : ''
                      }
                    </div>
                  </div>`;
                })
                .join('')}
            </div>
            <datalist id="b-sac-list">${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}</datalist>
          </div>

          <div class="bc-card bc-form-card">
            <h3>Taxes, Charges, RCM & Payment QR</h3>
            <div class="bc-field-row">
              <label class="bc-field bc-field-grow">
                <span>Tax Mode</span>
                <select class="bc-input" data-bind="taxMode">
                  <option value="gst_intra" ${draft.taxMode === 'gst_intra' ? 'selected' : ''}>India GST (CGST + SGST)</option>
                  <option value="gst_inter" ${draft.taxMode === 'gst_inter' ? 'selected' : ''}>India IGST (Inter-state)</option>
                  <option value="flat" ${draft.taxMode === 'flat' ? 'selected' : ''}>Flat Tax / VAT</option>
                  <option value="none" ${draft.taxMode === 'none' ? 'selected' : ''}>No Tax / Export (0%)</option>
                </select>
              </label>
              <label class="bc-field">
                <span>Default Rate (%)</span>
                <input type="number" step="0.1" min="0" max="100" class="bc-input" data-bind="taxRate" value="${esc(draft.taxRate)}" ${draft.taxMode === 'none' ? 'disabled' : ''} />
              </label>
              <label class="bc-field">
                <span>Pricing</span>
                <select class="bc-input" data-bind="pricingMode">
                  <option value="exclusive" ${draft.pricingMode !== 'inclusive' ? 'selected' : ''}>Tax-Exclusive</option>
                  <option value="inclusive" ${draft.pricingMode === 'inclusive' ? 'selected' : ''}>Tax-Inclusive</option>
                </select>
              </label>
            </div>
            <div class="bc-field-row">
              <label class="bc-field">
                <span>Overall Discount</span>
                <select class="bc-input" data-bind="discountType">
                  <option value="percent" ${draft.discountType === 'percent' ? 'selected' : ''}>Percent (%)</option>
                  <option value="fixed" ${draft.discountType === 'fixed' ? 'selected' : ''}>Fixed (${esc(draft.currency)})</option>
                </select>
              </label>
              <label class="bc-field"><span>Discount Value</span><input type="number" step="0.01" min="0" class="bc-input" data-bind="discountValue" value="${esc(draft.discountValue || 0)}" /></label>
              <label class="bc-field"><span>Shipping / Addl.</span><input type="number" step="0.01" min="0" class="bc-input" data-bind="shippingCharge" value="${esc(draft.shippingCharge || 0)}" /></label>
            </div>
            <div class="bc-check-row">
              <label class="bc-check"><input type="checkbox" data-bind-check="rcm" ${draft.rcm ? 'checked' : ''} ${draft.taxMode === 'none' ? 'disabled' : ''} /><span><strong>Reverse Charge (RCM)</strong> — GST payable by recipient (excluded from total)</span></label>
              <label class="bc-check"><input type="checkbox" data-bind-check="roundOffEnabled" ${draft.roundOffEnabled ? 'checked' : ''} /><span>Auto Round-Off total to nearest whole ${esc(draft.currency)}</span></label>
            </div>
            <label class="bc-field"><span>Online Payment Link (optional)</span><input type="url" class="bc-input" data-bind="payLink" placeholder="https://razorpay.me/..." value="${esc(draft.payLink || '')}" /></label>
            <div class="bc-check-row">
              <label class="bc-check"><input type="checkbox" data-bind-check="showUpiQr" ${draft.showUpiQr ? 'checked' : ''} /><span>Embed UPI QR code ${state.business.upiId ? `(${esc(state.business.upiId)})` : '(set UPI ID in Settings)'}</span></label>
              <label class="bc-check"><input type="checkbox" data-bind-check="showPayLink" ${draft.showPayLink ? 'checked' : ''} /><span>Show clickable Pay Link & QR</span></label>
            </div>
          </div>

          ${
            !isQuote && !isChallan && docType !== 'credit_note' && (draft.payments?.length || !draftIsNew)
              ? `<div class="bc-card bc-form-card">
                  <div class="bc-card-head">
                    <h3>Payments & TDS Recorded</h3>
                    <span class="bc-text-xs bc-text-muted">Balance: <strong>${esc(formatMoney(totals.balanceDue, draft.currency))}</strong></span>
                  </div>
                  ${
                    draft.payments?.length
                      ? `<div class="bc-pay-history">
                          ${draft.payments
                            .map(
                              (p, idx) => `<div class="bc-pay-hist-row">
                                <span>${esc(formatDate(p.date))} · <strong>${esc(formatMoney(p.amount, draft.currency))}</strong>${Number(p.tdsAmount || 0) > 0 ? ` + TDS ${esc(formatMoney(p.tdsAmount, draft.currency))}` : ''} · ${esc(p.method)}${p.note ? ' (' + esc(p.note) + ')' : ''}</span>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="remove-payment" data-idx="${idx}" title="Remove payment">${icon('trash', 13)}</button>
                              </div>`,
                            )
                            .join('')}
                        </div>`
                      : '<p class="bc-text-xs bc-text-muted" style="margin:0;">No payments logged yet.</p>'
                  }
                  <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-action="quick-add-payment">${icon('plus', 13)} Record Payment / TDS</button>
                </div>`
              : ''
          }

          <div class="bc-card bc-form-card">
            <h3>Design & Notes</h3>
            <div class="bc-field">
              <span>Invoice Style (${INVOICE_TEMPLATES.length} templates)</span>
              <div class="bc-tpl-grid">
                ${INVOICE_TEMPLATES.map(
                  (tpl) => `<button type="button" class="bc-tpl-card ${draft.template === tpl.id ? 'active' : ''}" data-action="set-template" data-value="${tpl.id}">
                    <span class="bc-tpl-mini bc-tpl-mini-${tpl.id}" style="--t-accent:${esc(draft.accentColor)}"><i></i><b></b></span>
                    <span class="bc-tpl-name">${esc(tpl.name)}</span>
                  </button>`,
                ).join('')}
              </div>
            </div>
            <div class="bc-field">
              <span>Accent Color</span>
              <div class="bc-swatches">
                ${APP_CONFIG.accentColors.map((c) => `<button type="button" class="bc-swatch ${draft.accentColor === c.value ? 'active' : ''}" style="background:${c.value}" title="${esc(c.name)}" data-action="set-accent" data-value="${c.value}"></button>`).join('')}
              </div>
            </div>
            <label class="bc-field"><span>Notes</span><textarea rows="2" class="bc-input" data-bind="notes">${esc(draft.notes || '')}</textarea></label>
            <label class="bc-field"><span>Terms</span><textarea rows="2" class="bc-input" data-bind="terms">${esc(draft.terms || '')}</textarea></label>
          </div>
        </div>

        <div class="bc-builder-preview-pane">
          <div class="bc-preview-sticky-wrap">
            <div class="bc-preview-toolbar bc-no-print">
              <span class="bc-text-xs bc-text-muted">${icon('printer', 13)} Print Layout</span>
              <div class="bc-seg">
                ${PRINT_FORMATS.map((f) => `<button type="button" class="bc-seg-btn ${activeFmt === f.id ? 'active' : ''}" data-action="set-print-format" data-value="${f.id}" title="${esc(f.desc)}">${esc(f.name)}</button>`).join('')}
              </div>
            </div>
            <div class="bc-preview-sticky" id="live-doc-preview">
              ${renderDocumentHtml(draft, client, state.business, { printFormat: activeFmt })}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function refreshPreview(state) {
  const el = document.getElementById('live-doc-preview');
  if (!el || !draft) return;
  const client = getClientById(draft.clientId);
  el.innerHTML = renderDocumentHtml(draft, client, state.business, { printFormat: draft.printFormat || 'a4' });
  const totals = computeDocumentTotals(draft);
  totals.items.forEach((computed, idx) => {
    const pill = document.querySelector(`[data-item-total="${idx}"]`);
    if (pill) pill.textContent = formatMoney(computed?.net ?? 0, draft.currency);
  });
}

function printWithFilename(client) {
  const orig = document.title;
  const fmt = draft?.printFormat || 'a4';
  document.body.dataset.printFormat = fmt;
  const safeNum = String(draft?.number || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeClient = String(client?.name || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
  document.title = safeClient ? `${safeNum}_${safeClient}` : safeNum;
  window.print();
  setTimeout(() => {
    document.title = orig;
    delete document.body.dataset.printFormat;
  }, 500);
}

function openCatalogPickerModal(ctx) {
  const items = ctx.getState().catalog;
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Insert from Catalog">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">Insert from Catalog</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          ${items
            .map(
              (it) => `<button type="button" class="bc-picker-row" data-pick-cat="${esc(it.id)}">
                <div><strong>${esc(it.name)}</strong>${it.itemType === 'product' ? ` <span class="bc-badge bc-badge-neutral">Stock: ${esc(it.stockQty ?? 0)}</span>` : ''}<div class="bc-text-xs bc-text-muted">${esc(it.description || '')} ${it.hsn ? '· HSN/SAC ' + esc(it.hsn) : ''} · GST ${esc(it.taxRate ?? 18)}%</div></div>
                <strong>${esc(formatMoney(it.rate, it.currency || 'INR'))}</strong>
              </button>`,
            )
            .join('')}
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelectorAll('[data-pick-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = items.find((i) => i.id === btn.dataset.pickCat);
      if (cat) {
        const blankFirst = draft.items.length === 1 && !draft.items[0].description && !draft.items[0].rate;
        const nextRow = {
          id: uid('it'),
          catalogItemId: cat.id,
          description: cat.description ? `${cat.name} — ${cat.description}` : cat.name,
          hsn: cat.hsn || '',
          qty: 1,
          rate: Number(cat.rate) || 0,
          discountPct: 0,
          taxRate: cat.taxRate ?? '',
        };
        if (blankFirst) draft.items[0] = nextRow;
        else draft.items.push(nextRow);
      }
      host.innerHTML = '';
      ctx.rerender();
    });
  });
}

function openAfterSaveModal(docId, client, ctx) {
  const host = document.getElementById('modal-host');
  const payUrl = buildStatelessPayUrl(draft, client, ctx.getState().business);
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Document Saved">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${icon('checkCircle', 20)} ${esc(draft.number)} Saved!</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <p class="bc-text-muted bc-text-sm" style="margin:0;">What would you like to do next?</p>
          <button type="button" class="bc-btn bc-btn-primary bc-btn-block" id="as-print-btn">${icon('printer', 15)} Download / Print ${esc((draft.printFormat || 'A4').toUpperCase())} PDF</button>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="as-share-btn">${icon('message', 15)} Send via WhatsApp / Email</button>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="as-paylink-btn">${icon('link', 15)} Copy "View & Pay" Link</button>
          <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" data-modal-close>Keep Editing</button>
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#as-print-btn')?.addEventListener('click', () => {
    host.innerHTML = '';
    printWithFilename(client);
  });
  host.querySelector('#as-share-btn')?.addEventListener('click', () => {
    host.innerHTML = '';
    ctx.openReminderModal(docId);
  });
  host.querySelector('#as-paylink-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(payUrl);
      ctx.toast('Stateless View & Pay link copied!', 'success');
    } catch {
      ctx.toast('Could not copy automatically.', 'warning');
    }
  });
}

export function bindBuilderEvents(root, ctx) {
  root.querySelectorAll('[data-bind]').forEach((el) => {
    const field = el.dataset.bind;
    const handler = () => {
      let val = el.value;
      if (['taxRate', 'discountValue', 'shippingCharge'].includes(field)) val = val === '' ? 0 : Number(val);
      draft[field] = val;
      if (field === 'originalInvoiceNumber') {
        const match = ctx.getState().documents.find((d) => d.type === 'invoice' && d.number === val);
        if (match?.issueDate) draft.originalInvoiceDate = match.issueDate;
      }
      if (field === 'clientId') {
        const cl = getClientById(val);
        if (cl) {
          if (cl.currency) draft.currency = cl.currency;
          if (cl.stateCode) draft.placeOfSupply = cl.stateCode;
          draft.taxMode = resolveGstMode({ business: ctx.getState().business, client: cl, placeOfSupply: draft.placeOfSupply });
          draft.showUpiQr = Boolean(draft.currency === 'INR' && ctx.getState().business.upiId && draft.type !== 'challan');
        }
        ctx.rerender();
        return;
      }
      if (field === 'placeOfSupply') {
        const cl = getClientById(draft.clientId);
        draft.taxMode = resolveGstMode({ business: ctx.getState().business, client: cl, placeOfSupply: val });
        ctx.rerender();
        return;
      }
      if (field === 'taxMode' || field === 'discountType' || field === 'taxRate' || field === 'pricingMode') {
        ctx.rerender();
        return;
      }
      refreshPreview(ctx.getState());
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelectorAll('[data-bind-check]').forEach((el) => {
    el.addEventListener('change', () => {
      draft[el.dataset.bindCheck] = el.checked;
      refreshPreview(ctx.getState());
    });
  });

  root.querySelectorAll('[data-item-field]').forEach((el) => {
    const handler = () => {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.itemField;
      if (!draft.items[idx]) return;
      if (field === 'taxRate') {
        draft.items[idx][field] = el.value === '' ? '' : Number(el.value);
      } else if (['qty', 'rate', 'discountPct'].includes(field)) {
        draft.items[idx][field] = Number(el.value) || 0;
      } else {
        draft.items[idx][field] = el.value;
      }
      refreshPreview(ctx.getState());
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelectorAll('[data-action="set-doc-type"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (draft.type === btn.dataset.value) return;
      draft.type = btn.dataset.value;
      if (draftIsNew) draft.number = generateNextNumber(draft.type);
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="set-template"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.template = btn.dataset.value;
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="set-print-format"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.printFormat = btn.dataset.value;
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="set-accent"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.accentColor = btn.dataset.value;
      ctx.rerender();
    });
  });

  root.querySelector('[data-action="add-item"]')?.addEventListener('click', () => {
    draft.items.push({ id: uid('it'), catalogItemId: '', description: '', hsn: ctx.getState().business.defaultHsn || '', qty: 1, rate: 0, discountPct: 0, taxRate: '' });
    ctx.rerender();
  });

  root.querySelector('[data-action="open-catalog-picker"]')?.addEventListener('click', () => openCatalogPickerModal(ctx));

  root.querySelectorAll('[data-action="remove-item"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      if (draft.items.length <= 1) {
        draft.items = [{ id: uid('it'), catalogItemId: '', description: '', hsn: '', qty: 1, rate: 0, discountPct: 0, taxRate: '' }];
      } else {
        draft.items.splice(idx, 1);
      }
      ctx.rerender();
    });
  });

  root.querySelector('[data-action="quick-add-client"]')?.addEventListener('click', () => {
    ctx.openClientModal(null, (createdId) => {
      if (createdId) {
        const cl = getClientById(createdId);
        draft.clientId = createdId;
        if (cl?.currency) draft.currency = cl.currency;
        if (cl?.stateCode) draft.placeOfSupply = cl.stateCode;
        draft.taxMode = resolveGstMode({ business: ctx.getState().business, client: cl, placeOfSupply: draft.placeOfSupply });
        ctx.rerender();
      }
    });
  });

  root.querySelector('[data-action="quick-add-payment"]')?.addEventListener('click', () => {
    const t = computeDocumentTotals(draft);
    const host = document.getElementById('modal-host');
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Add Payment">
          <div class="bc-modal-head"><h2 class="bc-modal-title">Record Payment & TDS</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
          <form class="bc-modal-body bc-form-stack" id="bp-form">
            <label class="bc-field"><span>TDS % Preset (on Taxable ${esc(formatMoney(t.taxableAmount, draft.currency))})</span>
              <select name="tdsPct" id="bp-tds-pct" class="bc-input">
                <option value="0">0% — No TDS deducted</option>
                <option value="1">1% (Sec 194C / Ind.)</option>
                <option value="2">2% (Sec 194C / 194J Tech)</option>
                <option value="5">5% (Sec 194H / Rent)</option>
                <option value="10">10% (Sec 194J Prof.)</option>
              </select>
            </label>
            <div class="bc-field-row">
              <label class="bc-field"><span>Net Cash (${esc(draft.currency)})</span><input type="number" step="0.01" min="0" name="amount" id="bp-cash" class="bc-input" value="${t.balanceDue.toFixed(2)}" required /></label>
              <label class="bc-field"><span>TDS Deducted</span><input type="number" step="0.01" min="0" name="tdsAmount" id="bp-tds" class="bc-input" value="0" /></label>
            </div>
            <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
            <label class="bc-field"><span>Method</span><select name="method" class="bc-input"><option>UPI</option><option>Bank Transfer (NEFT/IMPS)</option><option>Card / Razorpay</option><option>Cash</option><option>Cheque</option></select></label>
            <label class="bc-field"><span>UTR / Reference</span><input type="text" name="note" class="bc-input" placeholder="Optional" /></label>
            <div class="bc-modal-foot"><button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button><button type="submit" class="bc-btn bc-btn-primary">Add Payment</button></div>
          </form>
        </div>
      </div>`;
    host.querySelectorAll('[data-modal-close]').forEach((el) =>
      el.addEventListener('click', (e) => {
        if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
      }),
    );
    host.querySelector('#bp-tds-pct')?.addEventListener('change', (e) => {
      const pct = Number(e.target.value) || 0;
      const tds = round2(t.taxableAmount * (pct / 100));
      host.querySelector('#bp-tds').value = tds.toFixed(2);
      host.querySelector('#bp-cash').value = Math.max(0, round2(t.balanceDue - tds)).toFixed(2);
    });
    host.querySelector('#bp-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const amount = Number(f.amount.value) || 0;
      const tdsAmount = Number(f.tdsAmount.value) || 0;
      if (amount <= 0 && tdsAmount <= 0) return;
      draft.payments = draft.payments || [];
      draft.payments.push({ id: uid('pay'), date: f.date.value, amount, tdsAmount, method: f.method.value, note: f.note.value.trim() });
      const nt = computeDocumentTotals(draft);
      draft.status = nt.balanceDue <= 0.005 ? 'paid' : 'partial';
      host.innerHTML = '';
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="remove-payment"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.payments.splice(Number(btn.dataset.idx), 1);
      const nt = computeDocumentTotals(draft);
      draft.status = nt.amountPaid <= 0 ? 'sent' : nt.balanceDue <= 0.005 ? 'paid' : 'partial';
      ctx.rerender();
    });
  });

  root.querySelector('[data-action="builder-duplicate"]')?.addEventListener('click', () => {
    const newId = uid('doc');
    ctx.updateState((s) => {
      const copy = JSON.parse(JSON.stringify(draft));
      const termsDays = Math.max(0, Number(s.business.defaultTermsDays) || 14);
      copy.id = newId;
      copy.number = generateNextNumber(draft.type);
      copy.issueDate = todayIso();
      copy.dueDate = addDaysIso(todayIso(), draft.type === 'quote' || draft.type === 'proforma' ? 30 : draft.type === 'challan' || draft.type === 'credit_note' ? 0 : termsDays);
      copy.status = 'draft';
      copy.payments = [];
      copy.createdAt = todayIso();
      delete copy.convertedFrom;
      s.documents.unshift(copy);
      bumpSequence(draft.type);
    });
    ctx.toast('Duplicated as draft.', 'success');
    draftKey = '';
    window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
  });

  root.querySelector('[data-action="builder-credit-note"]')?.addEventListener('click', () => {
    const cnId = createCreditNoteFromInvoice(draft.id);
    if (cnId) {
      ctx.toast('Credit Note created against this invoice!', 'success');
      draftKey = '';
      window.location.hash = `#/builder?id=${encodeURIComponent(cnId)}`;
    }
  });

  root.querySelector('[data-action="builder-save"]')?.addEventListener('click', () => {
    const num = String(draft.number || '').trim();
    if (!num) {
      ctx.toast('Please enter a document number before saving.', 'warning');
      return;
    }
    const existingDocs = ctx.getState().documents || [];
    const duplicateNum = existingDocs.find((d) => d.id !== draft.id && String(d.number || '').trim().toUpperCase() === num.toUpperCase());
    if (duplicateNum) {
      ctx.toast(`Document number "${num}" is already used. Please choose a unique number.`, 'warning');
      return;
    }
    const wasFirstInvoice = draftIsNew && draft.type === 'invoice' && existingDocs.filter((d) => d.type === 'invoice').length === 0;
    const cleaned = JSON.parse(JSON.stringify(draft));
    cleaned.number = num;
    saveDocument(cleaned, draftIsNew);
    if (wasFirstInvoice) trackEvent('first_invoice_created', { doc_type: 'invoice', template: cleaned.template });
    else if (draftIsNew) trackEvent('document_created', { doc_type: cleaned.type, template: cleaned.template });
    draftIsNew = false;
    draftKey = `${cleaned.id}|invoice||||`;
    if (cleaned.type !== 'invoice') draftKey = '';
    if (window.location.hash !== `#/builder?id=${encodeURIComponent(cleaned.id)}`) {
      window.location.hash = `#/builder?id=${encodeURIComponent(cleaned.id)}`;
    }
    openAfterSaveModal(cleaned.id, getClientById(cleaned.clientId), ctx);
  });

  root.querySelector('[data-action="builder-print"]')?.addEventListener('click', () => {
    trackEvent('pdf_export_clicked', { doc_type: draft?.type || 'invoice', format: draft?.printFormat || 'a4', template: draft?.template || 'studio' });
    printWithFilename(getClientById(draft.clientId));
  });

  root.querySelector('[data-action="builder-remind"]')?.addEventListener('click', () => {
    ctx.openReminderModal(draft.id);
  });
}
