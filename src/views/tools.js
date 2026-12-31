import { bindPublicChrome, getStartFreeHref, renderPublicShell } from '../components/public_chrome.js';
import { HSN_SAC_DATABASE } from '../data/hsn_sac.js';
import { buildExampleDoc, EXAMPLE_BUSINESS, EXAMPLE_CLIENT } from '../data/sample_preview.js';
import { trackEvent } from '../lib/analytics.js';
import {
  amountInWords,
  buildUpiUri,
  computeDocumentTotals,
  esc,
  formatMoney,
  round2,
  todayIso,
} from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { computeGstinCheckDigit, INDIAN_STATES, validateGstin } from '../lib/india.js';
import { qrSvg } from '../lib/qr.js';
import { buildShareUrl, shareOrCopy } from '../lib/share.js';
import { INVOICE_TEMPLATES, PRINT_FORMATS, renderDocumentHtml } from '../lib/templates.js';

export const FREE_TOOLS = [
  {
    slug: 'gst-calculator',
    name: 'GST Calculator',
    category: 'GST & Tax',
    badge: 'Most Used',
    icon: 'calculator',
    shortDesc: 'Calculate inclusive or exclusive Indian GST with CGST, SGST, and IGST splits and amount in words.',
    seoTitle: 'Free GST Calculator India — CGST, SGST & IGST | BillCraft',
    seoDesc: 'Free Indian GST calculator for 5%, 12%, 18%, and 28% slabs. Instantly split CGST + SGST vs IGST for tax-inclusive or tax-exclusive amounts.',
  },
  {
    slug: 'gst-invoice-generator',
    name: 'GST Invoice Generator',
    category: 'Documents',
    badge: 'No Signup',
    icon: 'fileText',
    shortDesc: 'Create, preview, and print a clean watermark-free GST tax invoice directly in your browser.',
    seoTitle: 'Free GST Invoice Generator (No Login, No Watermark) | BillCraft',
    seoDesc: 'Generate professional Indian GST tax invoices online for free. Auto CGST/SGST/IGST, HSN/SAC, amounts in words, and A4 PDF printing with zero watermarks.',
  },
  {
    slug: 'gstin-validator',
    name: 'GSTIN Validator',
    category: 'GST & Tax',
    badge: 'Mod-36 Check',
    icon: 'shield',
    shortDesc: 'Verify any 15-character Indian GSTIN format, state code, embedded PAN, and Mod-36 checksum digit.',
    seoTitle: 'Free GSTIN Validator (Mod-36 Checksum, State & PAN) | BillCraft',
    seoDesc: 'Validate Indian 15-character GSTIN numbers offline with the official Mod-36 checksum algorithm. Extract state name, state code, and PAN instantly.',
  },
  {
    slug: 'quotation-generator',
    name: 'Quotation Generator',
    category: 'Documents',
    badge: 'Fast',
    icon: 'filePlus',
    shortDesc: 'Prepare itemized client quotations with validity terms, GST calculation, and print-ready PDF output.',
    seoTitle: 'Free Quotation Generator Online (India GST Ready) | BillCraft',
    seoDesc: 'Create clean business quotes and estimates online for free with itemized GST, validity terms, and print-ready A4 PDF output.',
  },
  {
    slug: 'profit-margin-calculator',
    name: 'Profit Margin Calculator',
    category: 'Finance',
    badge: 'Pricing',
    icon: 'trendingUp',
    shortDesc: 'Calculate gross profit margin, markup percentage, selling price, and ex-GST net profit.',
    seoTitle: 'Free Profit Margin & Markup Calculator (Ex-GST) | BillCraft',
    seoDesc: 'Compare profit margin vs markup percentage accurately excluding GST. Find optimal selling prices for products and services in INR.',
  },
  {
    slug: 'invoice-template-generator',
    name: 'Invoice Template Generator',
    category: 'Design',
    badge: 'Customizer',
    icon: 'palette',
    shortDesc: 'Customize BillCraft’s 6 templates, 6 accent colors, and A4/A5/80mm thermal sizes with live preview.',
    seoTitle: 'Free Invoice Template Generator & Customizer | BillCraft',
    seoDesc: 'Customize professional GST invoice templates across 6 layouts, accent colors, and A4, A5, or 80mm thermal POS formats.',
  },
  {
    slug: 'credit-note-generator',
    name: 'Credit Note Generator',
    category: 'Documents',
    badge: 'GST Linked',
    icon: 'fileMinus',
    shortDesc: 'Draft a formatted GST credit note linked to an original invoice number with tax split and print preview.',
    seoTitle: 'Free GST Credit Note Generator Online | BillCraft',
    seoDesc: 'Create and print clean Indian GST credit notes linked to original invoices for returns, discounts, or billing corrections.',
  },
  {
    slug: 'debit-note-generator',
    name: 'Debit Note Generator',
    category: 'Documents',
    badge: 'GST Linked',
    icon: 'filePlus',
    shortDesc: 'Generate a clean GST debit note for additional charges or upward price adjustments.',
    seoTitle: 'Free GST Debit Note Generator Online | BillCraft',
    seoDesc: 'Generate printable GST debit notes referencing an original invoice for supplementary charges or price revisions.',
  },
  {
    slug: 'upi-qr-generator',
    name: 'UPI QR Generator',
    category: 'Payments',
    badge: 'Offline QR',
    icon: 'qr',
    shortDesc: 'Create a scannable GPay/PhonePe/Paytm UPI QR code entirely offline in your browser and download SVG or PNG.',
    seoTitle: 'Free UPI QR Code Generator (Offline, Download SVG/PNG) | BillCraft',
    seoDesc: 'Generate scannable UPI payment QR codes offline with optional fixed INR amount and note. Works with GPay, PhonePe, Paytm, and BHIM.',
  },
  {
    slug: 'hsn-sac-lookup',
    name: 'HSN / SAC Lookup',
    category: 'GST & Tax',
    badge: 'Searchable',
    icon: 'search',
    shortDesc: 'Quickly search common Indian HSN (goods) and SAC (services) codes with typical GST slab rates.',
    seoTitle: 'Free HSN & SAC Code Lookup (India GST Rates) | BillCraft',
    seoDesc: 'Search common Indian HSN codes for goods and SAC codes for services with typical GST slabs. Copy codes in one click for your invoices.',
  },
];

export function getToolMeta(slug) {
  return FREE_TOOLS.find((tool) => tool.slug === slug) || null;
}

// Local transient state for tools (never touches user workspace localStorage)
const calcState = { amount: 10000, rate: 18, mode: 'exclusive', supply: 'intra' };
const marginState = { cost: 800, sell: 1000, gstRate: 18, gstIncluded: false };
let gstinInput = '';
const upiState = { upiId: '', payeeName: '', amount: '', note: '' };
let hsnQuery = '';
let hsnFilter = 'all';
const tplCustom = { template: 'studio', accent: '#2563eb', format: 'a4', type: 'invoice' };

function makeToolDocState(type = 'invoice') {
  return {
    type,
    number: type === 'quote' ? 'QT/26-27/001' : type === 'credit_note' ? 'CN/26-27/001' : type === 'debit_note' ? 'DN/26-27/001' : 'INV/26-27/001',
    issueDate: todayIso(),
    dueDate: todayIso(),
    sellerName: '',
    sellerState: '29',
    sellerGstin: '',
    clientName: '',
    clientState: '29',
    clientGstin: '',
    refNumber: '',
    reason: type === 'credit_note' ? 'Sales return / billing adjustment' : type === 'debit_note' ? 'Additional service / price revision' : '',
    taxMode: 'gst_intra',
    template: 'studio',
    accent: '#2563eb',
    notes: '',
    terms: type === 'quote' ? 'Quotation valid for 30 days from date of issue.' : 'Payment due within 14 days.',
    items: [{ description: 'Professional Service / Product', hsn: '998314', qty: 1, rate: 10000, taxRate: 18 }],
  };
}

const docStates = {
  invoice: makeToolDocState('invoice'),
  quote: makeToolDocState('quote'),
  credit_note: makeToolDocState('credit_note'),
  debit_note: makeToolDocState('debit_note'),
};

function renderBreadcrumbs(toolName = '') {
  return `
    <nav class="bc-breadcrumbs bc-no-print" aria-label="Breadcrumb">
      <a href="#/">Home</a>
      <span>/</span>
      ${toolName ? `<a href="#/tools">Free Tools</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">${esc(toolName)}</span>` : `<span style="color:var(--bc-text);font-weight:600;">Free Tools</span>`}
    </nav>
  `;
}

const RELATED_TOOLS_MAP = {
  'gst-calculator': ['gst-invoice-generator', 'hsn-sac-lookup', 'profit-margin-calculator'],
  'gst-invoice-generator': ['gstin-validator', 'hsn-sac-lookup', 'upi-qr-generator'],
  'gstin-validator': ['gst-invoice-generator', 'hsn-sac-lookup', 'gst-calculator'],
  'quotation-generator': ['gst-invoice-generator', 'profit-margin-calculator', 'invoice-template-generator'],
  'profit-margin-calculator': ['gst-calculator', 'quotation-generator', 'invoice-template-generator'],
  'invoice-template-generator': ['gst-invoice-generator', 'quotation-generator', 'upi-qr-generator'],
  'credit-note-generator': ['debit-note-generator', 'gst-invoice-generator', 'gst-calculator'],
  'debit-note-generator': ['credit-note-generator', 'gst-invoice-generator', 'gstin-validator'],
  'upi-qr-generator': ['gst-invoice-generator', 'quotation-generator', 'invoice-template-generator'],
  'hsn-sac-lookup': ['gst-calculator', 'gst-invoice-generator', 'gstin-validator'],
};

function renderRelatedToolsBar(currentSlug) {
  const mapped = (RELATED_TOOLS_MAP[currentSlug] || [])
    .map((s) => FREE_TOOLS.find((x) => x.slug === s))
    .filter(Boolean);
  const others = mapped.length ? mapped : FREE_TOOLS.filter((x) => x.slug !== currentSlug).slice(0, 3);
  return `
    <section class="bc-sec bc-sec-alt bc-no-print">
      <div class="bc-container">
        <div class="bc-sec-head is-left" style="margin-bottom:28px;">
          <span class="bc-sec-kicker">More Free Tools</span>
          <h2 style="font-size:1.65rem;">Continue working without creating an account</h2>
        </div>
        <div class="bc-tools-grid">
          ${others
            .map(
              (o) => `
              <a href="#/tools/${o.slug}" class="bc-tool-card">
                <div class="bc-tool-card-top">
                  <span class="bc-tool-icon">${icon(o.icon, 19)}</span>
                  <span class="bc-tool-tag">${esc(o.badge)}</span>
                </div>
                <h3>${esc(o.name)}</h3>
                <p>${esc(o.shortDesc)}</p>
                <span class="bc-tool-cta">Open tool ${icon('arrowRight', 14)}</span>
              </a>`,
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function renderDirectoryView(state) {
  const startHref = getStartFreeHref(state);
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        ${renderBreadcrumbs()}
        <h1>Free Business &amp; GST Tools</h1>
        <p>Fast, privacy-friendly calculators, generators, and lookups built for Indian freelancers, agencies, and small businesses. Everything runs locally in your browser — no login, no watermarks.</p>
      </div>
    </section>
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-tools-grid">
          ${FREE_TOOLS.map(
            (tool) => `
            <a href="#/tools/${tool.slug}" class="bc-tool-card">
              <div class="bc-tool-card-top">
                <span class="bc-tool-icon">${icon(tool.icon, 20)}</span>
                <span class="bc-tool-tag">${esc(tool.badge)}</span>
              </div>
              <h3>${esc(tool.name)}</h3>
              <p>${esc(tool.shortDesc)}</p>
              <span class="bc-tool-cta">Launch ${esc(tool.category)} tool ${icon('arrowRight', 14)}</span>
            </a>`,
          ).join('')}
        </div>
        <div class="bc-cta-band" style="margin-top:64px;">
          <h2>Need saved clients, inventory, and GSTR-1 exports?</h2>
          <p>Move seamlessly from individual tools into the complete free BillCraft workspace.</p>
          <div class="bc-cta-band-actions">
            <a href="${startHref}" class="bc-btn bc-btn-light bc-btn-lg">Start Using BillCraft — Free ${icon('arrowRight', 15)}</a>
          </div>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/tools', contentHtml: body });
}

function computeGstCalc() {
  const amt = Math.max(0, Number(calcState.amount) || 0);
  const rate = Math.max(0, Number(calcState.rate) || 0);
  let base = 0;
  let gst = 0;
  let gross = 0;
  if (calcState.mode === 'inclusive') {
    gross = amt;
    base = rate > 0 ? amt / (1 + rate / 100) : amt;
    gst = gross - base;
  } else {
    base = amt;
    gst = base * (rate / 100);
    gross = base + gst;
  }
  base = round2(base);
  gst = round2(gst);
  gross = round2(gross);
  const cgst = calcState.supply === 'intra' ? round2(gst / 2) : 0;
  const sgst = calcState.supply === 'intra' ? round2(gst - cgst) : 0;
  const igst = calcState.supply === 'inter' ? gst : 0;
  return { base, gst, gross, cgst, sgst, igst };
}

function renderGstCalcBody() {
  const r = computeGstCalc();
  return `
    <div class="bc-tool-layout">
      <div class="bc-tool-panel bc-form-stack">
        <div class="bc-seg bc-seg-full">
          <button type="button" class="bc-seg-btn ${calcState.mode === 'exclusive' ? 'active' : ''}" data-gc-mode="exclusive">GST Exclusive (Add GST)</button>
          <button type="button" class="bc-seg-btn ${calcState.mode === 'inclusive' ? 'active' : ''}" data-gc-mode="inclusive">GST Inclusive (Remove GST)</button>
        </div>
        <label class="bc-field">
          <span>${calcState.mode === 'inclusive' ? 'Gross Amount (incl. GST) — INR' : 'Net Amount (before GST) — INR'}</span>
          <input type="number" min="0" step="0.01" class="bc-input" id="gc-amount" value="${esc(calcState.amount)}" style="font-size:18px;font-weight:700;" />
        </label>
        <div>
          <span class="bc-text-sm" style="font-weight:600;display:block;margin-bottom:8px;">GST Slab Rate</span>
          <div class="bc-chip-row">
            ${[0, 5, 12, 18, 28]
              .map((slab) => `<button type="button" class="bc-chip ${calcState.rate === slab ? 'is-active' : ''}" data-gc-rate="${slab}">${slab}%</button>`)
              .join('')}
          </div>
        </div>
        <label class="bc-field">
          <span>Custom GST Rate (%)</span>
          <input type="number" min="0" max="100" step="0.1" class="bc-input" id="gc-rate-custom" value="${esc(calcState.rate)}" />
        </label>
        <div class="bc-seg bc-seg-full">
          <button type="button" class="bc-seg-btn ${calcState.supply === 'intra' ? 'active' : ''}" data-gc-supply="intra">Intra-state (CGST + SGST)</button>
          <button type="button" class="bc-seg-btn ${calcState.supply === 'inter' ? 'active' : ''}" data-gc-supply="inter">Inter-state (IGST)</button>
        </div>
      </div>

      <div class="bc-tool-panel">
        <div class="bc-result-box" id="gc-results">
          <span class="bc-text-xs bc-text-muted" style="text-transform:uppercase;font-weight:700;letter-spacing:0.06em;">Total Invoice Value</span>
          <div class="bc-result-big">${esc(formatMoney(r.gross, 'INR'))}</div>
          <div class="bc-text-xs bc-text-muted">${esc(amountInWords(r.gross, 'INR'))}</div>
          <div style="margin-top:8px;">
            <div class="bc-result-line"><span>Taxable Value (Base Amount)</span><strong>${esc(formatMoney(r.base, 'INR'))}</strong></div>
            ${
              calcState.supply === 'intra'
                ? `<div class="bc-result-line"><span>CGST (${round2(calcState.rate / 2)}%)</span><strong>${esc(formatMoney(r.cgst, 'INR'))}</strong></div>
                   <div class="bc-result-line"><span>SGST (${round2(calcState.rate / 2)}%)</span><strong>${esc(formatMoney(r.sgst, 'INR'))}</strong></div>`
                : `<div class="bc-result-line"><span>IGST (${calcState.rate}%)</span><strong>${esc(formatMoney(r.igst, 'INR'))}</strong></div>`
            }
            <div class="bc-result-line"><span>Total GST Amount</span><strong style="color:var(--bc-primary-text);">${esc(formatMoney(r.gst, 'INR'))}</strong></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;">
            <button type="button" class="bc-btn bc-btn-secondary" id="gc-copy-btn">${icon('copy', 15)} Copy Breakdown</button>
            <a href="#/tools/gst-invoice-generator" class="bc-btn bc-btn-primary">Create GST Invoice ${icon('arrowRight', 15)}</a>
          </div>
        </div>
        <div class="bc-callout" style="font-size:13.5px;margin-top:18px;">
          <strong>Formula used:</strong> ${
            calcState.mode === 'inclusive'
              ? 'Base = Gross ÷ (1 + Rate / 100). GST = Gross − Base.'
              : 'GST = Base × (Rate / 100). Gross = Base + GST.'
          }
        </div>
      </div>
    </div>
  `;
}

function renderGstinBody() {
  const res = gstinInput ? validateGstin(gstinInput) : null;
  const expectedDigit =
    gstinInput.trim().length >= 14 ? computeGstinCheckDigit(gstinInput.trim().toUpperCase().replace(/\s+/g, '').slice(0, 14)) : '';
  return `
    <div class="bc-tool-layout">
      <div class="bc-tool-panel bc-form-stack">
        <label class="bc-field">
          <span>Enter 15-character Indian GSTIN</span>
          <input type="text" maxlength="18" class="bc-input" id="gv-input" value="${esc(gstinInput)}" placeholder="e.g. 29XXXXX1234X1Z?" style="font-family:var(--bc-font-mono);font-size:17px;text-transform:uppercase;letter-spacing:0.06em;" />
        </label>
        <p class="bc-text-sm bc-text-muted" style="margin:0;">Checks happen 100% locally in your browser using the official Mod-36 checksum formula — your GSTIN is never transmitted to any server.</p>
        <div class="bc-callout" style="font-size:13.5px;margin:0;">
          <strong>What this validates:</strong> Length (15 chars), valid Indian state code (first 2 digits), PAN structure (chars 3–12), entity code, literal “Z”, and the 15th Mod-36 check digit.<br/><br/>
          <em>Note:</em> Offline validation confirms mathematical structure. To verify live active/cancelled registration status, check the official GST Portal.
        </div>
      </div>

      <div class="bc-tool-panel">
        <div class="bc-result-box" id="gv-results">
          ${
            !res || res.empty
              ? `<div style="padding:18px 0;text-align:center;" class="bc-text-muted">Type a 15-character GSTIN on the left to inspect its state code, PAN, and checksum digit.</div>`
              : `
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="bc-badge ${res.valid ? 'bc-badge-paid' : 'bc-badge-overdue'}" style="font-size:13px;padding:6px 12px;">
                    ${res.valid ? 'Valid Structure & Checksum' : 'Invalid GSTIN'}
                  </span>
                </div>
                <p style="margin:4px 0 8px;font-weight:600;color:${res.valid ? 'var(--bc-emerald-text)' : 'var(--bc-danger-text)'};">${esc(res.message)}</p>
                <div class="bc-result-line"><span>Format Check</span><strong>${res.formatOk ? 'Passed' : 'Failed'}</strong></div>
                <div class="bc-result-line"><span>Mod-36 Checksum</span><strong>${res.checksumOk ? 'Matched' : expectedDigit ? `Mismatch (expected "${esc(expectedDigit)}")` : 'Failed'}</strong></div>
                <div class="bc-result-line"><span>State / UT</span><strong>${res.stateName ? `${esc(res.stateName)} (${esc(res.stateCode)})` : '—'}</strong></div>
                <div class="bc-result-line"><span>Embedded PAN</span><strong style="font-family:var(--bc-font-mono);">${esc(res.pan || '—')}</strong></div>
              `
          }
        </div>
      </div>
    </div>
  `;
}

function renderMarginBody() {
  const cost = Math.max(0, Number(marginState.cost) || 0);
  const sellRaw = Math.max(0, Number(marginState.sell) || 0);
  const rate = Math.max(0, Number(marginState.gstRate) || 0);
  const sellExGst = marginState.gstIncluded && rate > 0 ? round2(sellRaw / (1 + rate / 100)) : round2(sellRaw);
  const gstAmt = round2(sellExGst * (rate / 100));
  const sellInclGst = round2(sellExGst + gstAmt);
  const profit = round2(sellExGst - cost);
  const marginPct = sellExGst > 0 ? round2((profit / sellExGst) * 100) : 0;
  const markupPct = cost > 0 ? round2((profit / cost) * 100) : 0;

  return `
    <div class="bc-tool-layout">
      <div class="bc-tool-panel bc-form-stack">
        <label class="bc-field">
          <span>Cost Price (ex-GST) — INR</span>
          <input type="number" min="0" step="0.01" class="bc-input" id="pm-cost" value="${esc(marginState.cost)}" />
        </label>
        <label class="bc-field">
          <span>Selling Price — INR</span>
          <input type="number" min="0" step="0.01" class="bc-input" id="pm-sell" value="${esc(marginState.sell)}" />
        </label>
        <label class="bc-field">
          <span>GST Rate (%)</span>
          <select class="bc-input" id="pm-gst">
            ${[0, 5, 12, 18, 28].map((r) => `<option value="${r}" ${r === marginState.gstRate ? 'selected' : ''}>${r}% GST</option>`).join('')}
          </select>
        </label>
        <label class="bc-check">
          <input type="checkbox" id="pm-incl" ${marginState.gstIncluded ? 'checked' : ''} />
          <span>My selling price already includes GST (MRP / Tax-Inclusive)</span>
        </label>
      </div>
      <div class="bc-tool-panel">
        <div class="bc-result-box" id="pm-results">
          <span class="bc-text-xs bc-text-muted" style="text-transform:uppercase;font-weight:700;letter-spacing:0.06em;">Net Profit (ex-GST)</span>
          <div class="bc-result-big" style="color:${profit >= 0 ? 'var(--bc-emerald-text)' : 'var(--bc-danger-text)'};">${esc(formatMoney(profit, 'INR'))}</div>
          <div class="bc-result-line"><span>Gross Profit Margin</span><strong>${marginPct}%</strong></div>
          <div class="bc-result-line"><span>Markup Percentage</span><strong>${markupPct}%</strong></div>
          <div class="bc-result-line"><span>Taxable Revenue (ex-GST)</span><strong>${esc(formatMoney(sellExGst, 'INR'))}</strong></div>
          <div class="bc-result-line"><span>GST Collected (not profit)</span><strong>${esc(formatMoney(gstAmt, 'INR'))}</strong></div>
          <div class="bc-result-line"><span>Final Customer Price (incl. GST)</span><strong>${esc(formatMoney(sellInclGst, 'INR'))}</strong></div>
        </div>
      </div>
    </div>
  `;
}

function renderUpiBody() {
  const validId = upiState.upiId.trim().includes('@');
  const uri = validId
    ? buildUpiUri({
        upiId: upiState.upiId.trim(),
        payeeName: upiState.payeeName.trim() || 'Merchant',
        amount: Number(upiState.amount) || 0,
        note: upiState.note.trim(),
      })
    : '';
  const svg = uri ? qrSvg(uri, 220, '#0b192c', '#ffffff') : '';
  return `
    <div class="bc-tool-layout">
      <div class="bc-tool-panel bc-form-stack">
        <label class="bc-field">
          <span>Your UPI ID (VPA) *</span>
          <input type="text" class="bc-input" id="uq-id" value="${esc(upiState.upiId)}" placeholder="yourname@bankhandle" />
        </label>
        <label class="bc-field">
          <span>Business / Payee Name</span>
          <input type="text" class="bc-input" id="uq-name" value="${esc(upiState.payeeName)}" placeholder="Your Business Name" />
        </label>
        <div class="bc-form-grid-2">
          <label class="bc-field">
            <span>Fixed Amount (INR, optional)</span>
            <input type="number" min="0" step="0.01" class="bc-input" id="uq-amount" value="${esc(upiState.amount)}" placeholder="Leave blank for open amount" />
          </label>
          <label class="bc-field">
            <span>Payment Note / Invoice #</span>
            <input type="text" class="bc-input" id="uq-note" value="${esc(upiState.note)}" placeholder="e.g. INV/26-27/042" />
          </label>
        </div>
        <p class="bc-text-xs bc-text-muted" style="margin:0;">Generated 100% offline using BillCraft’s built-in ISO/IEC 18004 QR encoder. No third-party QR API receives your UPI ID.</p>
      </div>
      <div class="bc-tool-panel">
        <div class="bc-result-box" id="uq-results" style="align-items:center;text-align:center;">
          ${
            svg
              ? `<div style="background:#fff;padding:18px;border-radius:14px;border:1px solid var(--bc-border);display:inline-flex;">${svg}</div>
                 <div class="bc-text-sm" style="font-weight:600;">${esc(upiState.payeeName || 'UPI Payment')}</div>
                 <div class="bc-text-xs bc-text-muted">${esc(upiState.upiId)}${Number(upiState.amount) > 0 ? ` · ${esc(formatMoney(Number(upiState.amount), 'INR'))}` : ''}</div>
                 <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:6px;">
                   <button type="button" class="bc-btn bc-btn-primary" id="uq-dl-png">${icon('download', 15)} Download PNG</button>
                   <button type="button" class="bc-btn bc-btn-secondary" id="uq-dl-svg">${icon('download', 15)} Download SVG</button>
                   <button type="button" class="bc-btn bc-btn-secondary" id="uq-copy-uri">${icon('copy', 15)} Copy UPI Link</button>
                 </div>`
              : `<div style="padding:36px 12px;" class="bc-text-muted">Enter a valid UPI ID containing <code>@</code> (e.g. <code>business@okaxis</code>) to generate a scannable QR code offline.</div>`
          }
        </div>
      </div>
    </div>
  `;
}

function renderHsnBody() {
  const q = hsnQuery.trim().toLowerCase();
  const matches = HSN_SAC_DATABASE.filter((row) => {
    if (hsnFilter !== 'all' && row.type !== hsnFilter) return false;
    if (!q) return true;
    return row.code.includes(q) || row.desc.toLowerCase().includes(q) || row.category.toLowerCase().includes(q);
  });
  return `
    <div class="bc-tool-panel bc-form-stack">
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;">
        <input type="search" class="bc-input" id="hsn-search" value="${esc(hsnQuery)}" placeholder="Search by code, product, or service (e.g. 998314, laptop, software, tea)..." style="max-width:480px;flex:1;" />
        <div class="bc-chip-row">
          <button type="button" class="bc-chip ${hsnFilter === 'all' ? 'is-active' : ''}" data-hsn-filter="all">All (${HSN_SAC_DATABASE.length})</button>
          <button type="button" class="bc-chip ${hsnFilter === 'SAC' ? 'is-active' : ''}" data-hsn-filter="SAC">SAC Services</button>
          <button type="button" class="bc-chip ${hsnFilter === 'HSN' ? 'is-active' : ''}" data-hsn-filter="HSN">HSN Goods</button>
        </div>
      </div>
      <div class="bc-table-wrap">
        <table class="bc-table">
          <thead><tr><th>Code</th><th>Type</th><th>Category</th><th>Description</th><th class="bc-num">Typical GST</th><th></th></tr></thead>
          <tbody id="hsn-tbody">
            ${
              matches.length
                ? matches
                    .map(
                      (r) => `
                      <tr>
                        <td><strong><code>${esc(r.code)}</code></strong></td>
                        <td><span class="bc-badge ${r.type === 'SAC' ? 'bc-badge-paid' : 'bc-badge-neutral'}">${esc(r.type)}</span></td>
                        <td>${esc(r.category)}</td>
                        <td style="max-width:420px;">${esc(r.desc)}</td>
                        <td class="bc-num"><strong>${r.rate}%</strong></td>
                        <td><button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-copy-code="${esc(r.code)}">${icon('copy', 13)} Copy</button></td>
                      </tr>`,
                    )
                    .join('')
                : `<tr><td colspan="6" style="text-align:center;padding:28px;" class="bc-text-muted">No matching HSN/SAC codes found. Try a broader term.</td></tr>`
            }
          </tbody>
        </table>
      </div>
      <p class="bc-text-xs bc-text-muted" style="margin:0;">Reference list of commonly used Indian codes. Always confirm the current applicable rate with your Chartered Accountant or official CBIC notifications before filing GST returns.</p>
    </div>
  `;
}

function renderDocToolPreview(d) {
  const sellerObj = {
    name: d.sellerName || 'Your Business Name',
    state: INDIAN_STATES.find((s) => s.code === d.sellerState)?.name || '',
    stateCode: d.sellerState,
    taxId: d.sellerGstin,
    gstRegistered: d.taxMode !== 'none',
    defaultCurrency: 'INR',
    accentColor: d.accent,
    template: d.template,
    showHsn: true,
  };
  const clientObj = {
    name: d.clientName || 'Client / Customer Name',
    state: INDIAN_STATES.find((s) => s.code === d.clientState)?.name || '',
    stateCode: d.clientState,
    taxId: d.clientGstin,
  };
  const docObj = {
    type: d.type,
    number: d.number,
    issueDate: d.issueDate,
    dueDate: d.dueDate,
    status: 'sent',
    currency: 'INR',
    taxMode: d.sellerState === d.clientState ? 'gst_intra' : 'gst_inter',
    taxRate: 18,
    placeOfSupply: d.clientState,
    template: d.template,
    accentColor: d.accent,
    referenceNumber: d.refNumber,
    notes: [d.reason ? `Reason: ${d.reason}` : '', d.notes].filter(Boolean).join('\n'),
    terms: d.terms,
    items: d.items.map((it) => ({
      description: it.description,
      hsn: it.hsn,
      qty: Number(it.qty) || 0,
      rate: Number(it.rate) || 0,
      taxRate: Number(it.taxRate) || 0,
      discountPct: 0,
    })),
    payments: [],
  };
  return renderDocumentHtml(docObj, clientObj, sellerObj, { previewMode: true });
}

function renderDocGeneratorBody(docKey) {
  const d = docStates[docKey];
  const isNote = docKey === 'credit_note' || docKey === 'debit_note';
  const totals = computeDocumentTotals({
    ...d,
    taxMode: d.sellerState === d.clientState ? 'gst_intra' : 'gst_inter',
    items: d.items.map((it) => ({ ...it, qty: Number(it.qty) || 0, rate: Number(it.rate) || 0, taxRate: Number(it.taxRate) || 0 })),
  });
  return `
    <div class="bc-tool-layout" style="grid-template-columns:minmax(0,0.92fr) minmax(0,1.2fr);">
      <div class="bc-tool-panel bc-form-stack bc-no-print">
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Your Business Name</span><input type="text" class="bc-input" data-td="sellerName" value="${esc(d.sellerName)}" placeholder="Your Company" /></label>
          <label class="bc-field"><span>Document #</span><input type="text" class="bc-input" data-td="number" value="${esc(d.number)}" /></label>
        </div>
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Your State</span>
            <select class="bc-input" data-td="sellerState">${INDIAN_STATES.map((s) => `<option value="${s.code}" ${s.code === d.sellerState ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}</select>
          </label>
          <label class="bc-field"><span>Your GSTIN (optional)</span><input type="text" class="bc-input" data-td="sellerGstin" value="${esc(d.sellerGstin)}" placeholder="Leave blank if unregistered" /></label>
        </div>
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Client / Customer Name</span><input type="text" class="bc-input" data-td="clientName" value="${esc(d.clientName)}" placeholder="Customer Name" /></label>
          <label class="bc-field"><span>Place of Supply</span>
            <select class="bc-input" data-td="clientState">${INDIAN_STATES.map((s) => `<option value="${s.code}" ${s.code === d.clientState ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}</select>
          </label>
        </div>
        ${
          isNote
            ? `<div class="bc-form-grid-2">
                <label class="bc-field"><span>Original Invoice #</span><input type="text" class="bc-input" data-td="refNumber" value="${esc(d.refNumber)}" placeholder="INV/26-27/..." /></label>
                <label class="bc-field"><span>Reason</span><input type="text" class="bc-input" data-td="reason" value="${esc(d.reason)}" /></label>
              </div>`
            : ''
        }
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Issue Date</span><input type="date" class="bc-input" data-td="issueDate" value="${esc(d.issueDate)}" /></label>
          <label class="bc-field"><span>${docKey === 'quote' ? 'Valid Until' : 'Due Date'}</span><input type="date" class="bc-input" data-td="dueDate" value="${esc(d.dueDate)}" /></label>
        </div>
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Template</span>
            <select class="bc-input" data-td="template">${INVOICE_TEMPLATES.map((t) => `<option value="${t.id}" ${t.id === d.template ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
          </label>
          <label class="bc-field"><span>Accent Color</span>
            <input type="color" class="bc-input" data-td="accent" value="${esc(d.accent)}" style="height:40px;padding:4px;" />
          </label>
        </div>

        <div style="border-top:1px solid var(--bc-border);padding-top:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <strong class="bc-text-sm">Line Items</strong>
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="td-add-item">${icon('plus', 13)} Add Item</button>
          </div>
          <div id="td-items-wrap" class="bc-form-stack" style="gap:10px;">
            ${d.items
              .map(
                (it, idx) => `
                <div style="padding:10px;border-radius:10px;background:var(--bc-bg);border:1px solid var(--bc-border);display:grid;gap:8px;">
                  <div style="display:flex;gap:8px;">
                    <input type="text" class="bc-input" data-ti="${idx}" data-tf="description" value="${esc(it.description)}" placeholder="Description" style="flex:1;" />
                    ${d.items.length > 1 ? `<button type="button" class="bc-icon-btn bc-danger-icon" data-td-del="${idx}" aria-label="Remove item">${icon('trash', 14)}</button>` : ''}
                  </div>
                  <div style="display:grid;grid-template-columns:1fr 0.7fr 1fr 0.75fr;gap:8px;">
                    <input type="text" class="bc-input" data-ti="${idx}" data-tf="hsn" value="${esc(it.hsn)}" placeholder="HSN/SAC" />
                    <input type="number" min="0" step="1" class="bc-input" data-ti="${idx}" data-tf="qty" value="${esc(it.qty)}" placeholder="Qty" />
                    <input type="number" min="0" step="0.01" class="bc-input" data-ti="${idx}" data-tf="rate" value="${esc(it.rate)}" placeholder="Rate ₹" />
                    <select class="bc-input" data-ti="${idx}" data-tf="taxRate">
                      ${[0, 5, 12, 18, 28].map((r) => `<option value="${r}" ${Number(it.taxRate) === r ? 'selected' : ''}>${r}%</option>`).join('')}
                    </select>
                  </div>
                </div>`,
              )
              .join('')}
          </div>
        </div>

        <div class="bc-mini-row" style="padding:10px 12px;border-radius:10px;background:var(--bc-primary-soft);font-size:14px;">
          <span>Total (${d.sellerState === d.clientState ? 'CGST + SGST' : 'IGST'})</span>
          <strong id="td-total-val">${esc(formatMoney(totals.total, 'INR'))}</strong>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="bc-btn bc-btn-primary" id="td-print-btn">${icon('printer', 15)} Print / Save PDF</button>
          <a href="#/builder?type=${encodeURIComponent(docKey)}&template=${encodeURIComponent(d.template)}&accent=${encodeURIComponent(d.accent)}" class="bc-btn bc-btn-secondary">Save &amp; Manage in BillCraft ${icon('arrowRight', 14)}</a>
        </div>
      </div>

      <div class="bc-tool-doc-preview" id="td-preview-box">
        ${renderDocToolPreview(d)}
      </div>
    </div>
  `;
}

function renderTemplateCustomizerBody() {
  const doc = buildExampleDoc({
    type: tplCustom.type,
    number: tplCustom.type === 'quote' ? 'QT/26-27/019' : 'INV/26-27/042',
    template: tplCustom.template,
    accentColor: tplCustom.accent,
    printFormat: tplCustom.format,
  });
  return `
    <div class="bc-tool-layout" style="grid-template-columns:340px minmax(0,1fr);">
      <div class="bc-tool-panel bc-form-stack">
        <div>
          <span class="bc-text-sm" style="font-weight:600;display:block;margin-bottom:8px;">Template Design</span>
          <div class="bc-chip-row">
            ${INVOICE_TEMPLATES.map((t) => `<button type="button" class="bc-chip ${tplCustom.template === t.id ? 'is-active' : ''}" data-tc-tpl="${t.id}">${esc(t.name)}</button>`).join('')}
          </div>
        </div>
        <div>
          <span class="bc-text-sm" style="font-weight:600;display:block;margin-bottom:8px;">Print Size</span>
          <div class="bc-chip-row">
            ${PRINT_FORMATS.map((f) => `<button type="button" class="bc-chip ${tplCustom.format === f.id ? 'is-active' : ''}" data-tc-fmt="${f.id}">${esc(f.name)}</button>`).join('')}
          </div>
        </div>
        <div>
          <span class="bc-text-sm" style="font-weight:600;display:block;margin-bottom:8px;">Brand Color</span>
          <div class="bc-swatch-row">
            ${['#2563eb', '#0b192c', '#059669', '#4f46e5', '#b45309', '#be123c']
              .map((c) => `<button type="button" class="bc-swatch ${tplCustom.accent === c ? 'is-active' : ''}" data-tc-acc="${c}" style="background:${c};" aria-label="Color ${c}"></button>`)
              .join('')}
          </div>
        </div>
        <div class="bc-seg bc-seg-full">
          <button type="button" class="bc-seg-btn ${tplCustom.type === 'invoice' ? 'active' : ''}" data-tc-type="invoice">Tax Invoice</button>
          <button type="button" class="bc-seg-btn ${tplCustom.type === 'quote' ? 'active' : ''}" data-tc-type="quote">Quotation</button>
        </div>
        <a href="#/builder?type=${encodeURIComponent(tplCustom.type)}&template=${encodeURIComponent(tplCustom.template)}&accent=${encodeURIComponent(tplCustom.accent)}&format=${encodeURIComponent(tplCustom.format)}" class="bc-btn bc-btn-primary bc-btn-block">Use This Design in BillCraft ${icon('arrowRight', 15)}</a>
        <p class="bc-text-xs bc-text-muted" style="margin:0;">Preview displays illustrative example data. Clicking above opens your customized style inside the real BillCraft Builder.</p>
      </div>
      <div class="bc-tool-doc-preview" id="tc-preview-box">
        ${renderDocumentHtml(doc, EXAMPLE_CLIENT, { ...EXAMPLE_BUSINESS, template: tplCustom.template, accentColor: tplCustom.accent }, { previewMode: true, printFormat: tplCustom.format })}
      </div>
    </div>
  `;
}

function renderToolGuideSection(slug) {
  const guides = {
    'gst-calculator': {
      title: 'How Indian GST calculation works',
      points: [
        ['Exclusive vs Inclusive', 'Use Exclusive to add GST on top of your base price (Base × Rate/100). Use Inclusive when you have an MRP or total bill and need the taxable base (Gross ÷ (1 + Rate/100)).'],
        ['CGST + SGST vs IGST', 'Intra-state supplies (seller and buyer in the same state) split GST equally into CGST and SGST. Inter-state supplies charge the full rate as IGST.'],
        ['Verify before filing', 'Always confirm the applicable HSN/SAC slab and place-of-supply rules with your Chartered Accountant or official CBIC notifications.'],
      ],
      guideLink: ['#/learn/gst-basics-for-small-businesses', 'Read GST Basics Guide'],
    },
    'gst-invoice-generator': {
      title: 'What a GST tax invoice should include',
      points: [
        ['Mandatory fields', 'Include supplier name, address, GSTIN, sequential FY invoice number, issue date, buyer details, Place of Supply, HSN/SAC codes, taxable value, and CGST/SGST or IGST breakdown.'],
        ['Zero watermarks', 'Print directly to PDF from your browser (Ctrl+P / Cmd+P → Save as PDF) with no login required and zero BillCraft watermarks.'],
        ['Need client saving?', 'Open the free BillCraft workspace to save clients, track payments, deduct TDS, and export GSTR-1 JSON.'],
      ],
      guideLink: ['#/learn/how-to-prepare-a-gst-invoice', 'Read GST Invoice Checklist'],
    },
    'gstin-validator': {
      title: 'Understanding the 15-character GSTIN format',
      points: [
        ['Structure breakdown', 'Characters 1–2 are the state code, 3–12 are the business PAN, 13 is entity number, 14 is usually Z, and character 15 is the Mod-36 checksum digit.'],
        ['Checksum vs active status', 'This offline tool validates structure and checksum math mathematically. It does not query the live government GST portal for active/cancelled status.'],
        ['Why check before billing?', 'Catching a single-character typo prevents GSTR-1 B2B upload rejections and protects your client’s Input Tax Credit claim.'],
      ],
      guideLink: ['#/learn/gst-basics-for-small-businesses', 'Read GST Basics Guide'],
    },
    'quotation-generator': {
      title: 'Tips for winning client approvals faster',
      points: [
        ['Clear scope & validity', 'Itemize deliverables clearly, specify whether GST is extra, and set a validity date (e.g. 30 days) to encourage timely decisions.'],
        ['1-click invoice conversion', 'Inside the BillCraft workspace, convert an accepted quotation directly into a Tax Invoice without retyping line items.'],
        ['Add payment terms early', 'State advance deposit %, milestone dates, and revision limits so both sides share clear expectations.'],
      ],
      guideLink: ['#/learn/freelancer-finances-india', 'Read Freelancer Finance Guide'],
    },
    'profit-margin-calculator': {
      title: 'Profit margin vs markup explained simply',
      points: [
        ['Margin formula', 'Margin % = (Selling Price − Cost) ÷ Selling Price × 100. It shows how much of each revenue rupee becomes gross profit.'],
        ['Markup formula', 'Markup % = (Selling Price − Cost) ÷ Cost × 100. A 25% markup yields a 20% gross margin — confusing the two underprices goods.'],
        ['Always exclude GST', 'GST collected belongs to the government, not your margin. Toggle "GST included" when entering MRP figures.'],
      ],
      guideLink: ['#/learn/profit-margin-vs-markup-explained', 'Read Margin vs Markup Guide'],
    },
    'invoice-template-generator': {
      title: 'Choosing the right invoice layout for your business',
      points: [
        ['A4 & A5 for B2B / services', 'Clean Studio, Executive Slate, and GST Boxed (CA) highlight HSN/SAC columns, bank details, and formal tax tables clearly.'],
        ['80mm Thermal POS for retail', 'Use 80mm compact monochrome layout for quick retail counter printing without wasting paper or ink.'],
        ['Consistent brand colors', 'Pick one readable accent color and keep your logo crisp on a light background for both digital PDFs and printed copies.'],
      ],
      guideLink: ['#/templates', 'Compare All Templates'],
    },
    'credit-note-generator': {
      title: 'When to issue a GST Credit Note',
      points: [
        ['Common situations', 'Use a credit note when goods are returned, services are reduced, a post-sale discount applies, or an original tax invoice was overcharged.'],
        ['Reference original invoice', 'Always list the original invoice number and date so both your books and GSTR-1 CDNR summary stay reconciled.'],
        ['Avoid deleting issued invoices', 'Preserve sequential FY numbering by issuing a linked credit note instead of deleting or altering finalized invoices.'],
      ],
      guideLink: ['#/learn/how-to-prepare-a-gst-invoice', 'Read Invoice Guide'],
    },
    'debit-note-generator': {
      title: 'When to issue a GST Debit Note',
      points: [
        ['Common situations', 'Issue a debit note when you need to charge an additional amount, revise prices upward, or correct an underbilled tax rate on an existing invoice.'],
        ['Link to original bill', 'Clearly note the original invoice number and reason for revision to support clean audit trails and GSTR-1 reporting.'],
        ['Confirm tax split', 'Apply the same intra-state (CGST+SGST) or inter-state (IGST) treatment as the original supply.'],
      ],
      guideLink: ['#/learn/gst-basics-for-small-businesses', 'Read GST Basics Guide'],
    },
    'upi-qr-generator': {
      title: 'How offline UPI QR codes work',
      points: [
        ['100% browser-generated', 'Your QR code is built locally in JavaScript using the standard upi://pay format. Nothing is uploaded to any server.'],
        ['Fixed vs open amount', 'Leave the amount blank for reusable counter posters, or enter a fixed INR invoice total and reference note to avoid payment typos.'],
        ['Download PNG or SVG', 'Download crisp SVG for print banners or PNG for quick WhatsApp and invoice attachments. Always test-scan before sharing widely.'],
      ],
      guideLink: ['#/learn/getting-paid-faster-upi-reminders', 'Read UPI Payment Tips'],
    },
    'hsn-sac-lookup': {
      title: 'Quick guide to HSN and SAC codes in India',
      points: [
        ['HSN for goods, SAC for services', 'Harmonized System of Nomenclature (HSN) codes classify physical goods, while Services Accounting Codes (SAC, starting with 99) classify services.'],
        ['Copy with one click', 'Search by keyword or code, copy the value instantly, and paste it into your invoice line item inside BillCraft.'],
        ['Check latest notifications', 'Displayed slabs reflect common rates as reference guidance only. Verify exact applicable rates with your CA or CBIC notifications.'],
      ],
      guideLink: ['#/learn/gst-basics-for-small-businesses', 'Read GST Basics Guide'],
    },
  };
  const g = guides[slug];
  if (!g) return '';
  return `
    <section class="bc-sec bc-no-print" style="padding-top:0;">
      <div class="bc-container">
        <div class="bc-tool-panel">
          <h2 style="font-size:20px;margin:0 0 14px;">${esc(g.title)}</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;">
            ${g.points
              .map(
                ([h, p]) => `<div><h3 style="font-size:15px;margin:0 0 6px;">${esc(h)}</h3><p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.6;">${esc(p)}</p></div>`,
              )
              .join('')}
          </div>
          <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <a href="${g.guideLink[0]}" class="bc-btn bc-btn-secondary bc-btn-sm">${esc(g.guideLink[1])} ${icon('arrowRight', 14)}</a>
            <a href="#/contact" class="bc-btn bc-btn-ghost bc-btn-sm">${icon('mail', 14)} Report an issue</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

export function renderToolsView(state, slug = '') {
  if (!slug) return renderDirectoryView(state);
  const meta = getToolMeta(slug);
  if (!meta) return renderDirectoryView(state);

  let toolHtml = '';
  if (slug === 'gst-calculator') toolHtml = renderGstCalcBody();
  else if (slug === 'gstin-validator') toolHtml = renderGstinBody();
  else if (slug === 'profit-margin-calculator') toolHtml = renderMarginBody();
  else if (slug === 'upi-qr-generator') toolHtml = renderUpiBody();
  else if (slug === 'hsn-sac-lookup') toolHtml = renderHsnBody();
  else if (slug === 'gst-invoice-generator') toolHtml = renderDocGeneratorBody('invoice');
  else if (slug === 'quotation-generator') toolHtml = renderDocGeneratorBody('quote');
  else if (slug === 'credit-note-generator') toolHtml = renderDocGeneratorBody('credit_note');
  else if (slug === 'debit-note-generator') toolHtml = renderDocGeneratorBody('debit_note');
  else if (slug === 'invoice-template-generator') toolHtml = renderTemplateCustomizerBody();

  const body = `
    <section class="bc-sub-hero bc-no-print">
      <div class="bc-container">
        ${renderBreadcrumbs(meta.name)}
        <div class="bc-tool-hero-row">
          <div>
            <h1>${esc(meta.name)}</h1>
            <p>${esc(meta.shortDesc)}</p>
          </div>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="tool-share-btn" data-tool-slug="${esc(meta.slug)}" data-tool-name="${esc(meta.name)}">${icon('share', 14)} Share Tool</button>
        </div>
      </div>
    </section>
    <section class="bc-sec" style="padding-top:40px;">
      <div class="bc-container">
        ${toolHtml}
      </div>
    </section>
    ${renderToolGuideSection(slug)}
    ${renderRelatedToolsBar(slug)}
  `;
  return renderPublicShell({ state, activePath: `/tools/${slug}`, contentHtml: body });
}

export function bindToolsEvents(root, ctx, slug = '') {
  bindPublicChrome(root, ctx);
  if (!slug) return;
  trackEvent('tool_used', { tool: slug });

  root.querySelector('#tool-share-btn')?.addEventListener('click', (e) => {
    const toolSlug = e.currentTarget.dataset.toolSlug || slug;
    const toolName = e.currentTarget.dataset.toolName || 'Free Business Tool';
    shareOrCopy({
      url: buildShareUrl({ path: `tools/${toolSlug}` }),
      title: `${toolName} — Free on BillCraft`,
      text: `Try this free ${toolName} from BillCraft — works in your browser with no signup.`,
      toast: ctx.toast,
      target: toolSlug,
    });
  });

  if (slug === 'gst-calculator') {
    const refresh = () => {
      const wrap = root.querySelector('#gc-results');
      if (!wrap) return;
      const r = computeGstCalc();
      const box = root.querySelector('.bc-tool-layout');
      if (box) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderGstCalcBody();
        const nextResults = tmp.querySelector('#gc-results');
        if (nextResults) wrap.innerHTML = nextResults.innerHTML;
        bindCopyBtn();
      }
    };
    const bindCopyBtn = () => {
      root.querySelector('#gc-copy-btn')?.addEventListener('click', async () => {
        const r = computeGstCalc();
        const txt = `Base: ${formatMoney(r.base, 'INR')}\nGST (${calcState.rate}%): ${formatMoney(r.gst, 'INR')}\nTotal: ${formatMoney(r.gross, 'INR')}`;
        try {
          await navigator.clipboard.writeText(txt);
          ctx.toast?.('GST breakdown copied!', 'success');
        } catch {
          ctx.toast?.('Copy failed — please select and copy manually.', 'info');
        }
      });
    };
    root.querySelector('#gc-amount')?.addEventListener('input', (e) => { calcState.amount = e.target.value; refresh(); });
    root.querySelector('#gc-rate-custom')?.addEventListener('input', (e) => { calcState.rate = Number(e.target.value) || 0; refresh(); });
    root.querySelectorAll('[data-gc-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        calcState.mode = b.dataset.gcMode;
        ctx.rerender();
      }),
    );
    root.querySelectorAll('[data-gc-rate]').forEach((b) =>
      b.addEventListener('click', () => {
        calcState.rate = Number(b.dataset.gcRate);
        ctx.rerender();
      }),
    );
    root.querySelectorAll('[data-gc-supply]').forEach((b) =>
      b.addEventListener('click', () => {
        calcState.supply = b.dataset.gcSupply;
        ctx.rerender();
      }),
    );
    bindCopyBtn();
  }

  if (slug === 'gstin-validator') {
    root.querySelector('#gv-input')?.addEventListener('input', (e) => {
      gstinInput = e.target.value.toUpperCase();
      const tmp = document.createElement('div');
      tmp.innerHTML = renderGstinBody();
      const nextRes = tmp.querySelector('#gv-results');
      const cur = root.querySelector('#gv-results');
      if (nextRes && cur) cur.innerHTML = nextRes.innerHTML;
    });
  }

  if (slug === 'profit-margin-calculator') {
    const refresh = () => {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderMarginBody();
      const next = tmp.querySelector('#pm-results');
      const cur = root.querySelector('#pm-results');
      if (next && cur) cur.innerHTML = next.innerHTML;
    };
    root.querySelector('#pm-cost')?.addEventListener('input', (e) => { marginState.cost = e.target.value; refresh(); });
    root.querySelector('#pm-sell')?.addEventListener('input', (e) => { marginState.sell = e.target.value; refresh(); });
    root.querySelector('#pm-gst')?.addEventListener('change', (e) => { marginState.gstRate = Number(e.target.value); refresh(); });
    root.querySelector('#pm-incl')?.addEventListener('change', (e) => { marginState.gstIncluded = e.target.checked; refresh(); });
  }

  if (slug === 'upi-qr-generator') {
    const bindQrActions = () => {
      root.querySelector('#uq-dl-png')?.addEventListener('click', () => {
        const svgEl = root.querySelector('#uq-results svg');
        if (!svgEl) return;
        const svgBlob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 512;
          canvas.height = 512;
          const ctx2d = canvas.getContext('2d');
          ctx2d.fillStyle = '#ffffff';
          ctx2d.fillRect(0, 0, 512, 512);
          ctx2d.imageSmoothingEnabled = false;
          ctx2d.drawImage(img, 0, 0, 512, 512);
          URL.revokeObjectURL(svgUrl);
          canvas.toBlob((pngBlob) => {
            if (!pngBlob) return;
            const pngUrl = URL.createObjectURL(pngBlob);
            const a = document.createElement('a');
            a.href = pngUrl;
            a.download = `upi-qr-${(upiState.payeeName || 'billcraft').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
            ctx.toast?.('UPI QR PNG downloaded!', 'success');
          }, 'image/png');
        };
        img.onerror = () => {
          URL.revokeObjectURL(svgUrl);
          ctx.toast?.('PNG export failed — try SVG download.', 'warning');
        };
        img.src = svgUrl;
      });
      root.querySelector('#uq-dl-svg')?.addEventListener('click', () => {
        const svgEl = root.querySelector('#uq-results svg');
        if (!svgEl) return;
        const blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `upi-qr-${(upiState.payeeName || 'billcraft').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        ctx.toast?.('UPI QR SVG downloaded!', 'success');
      });
      root.querySelector('#uq-copy-uri')?.addEventListener('click', async () => {
        const uri = buildUpiUri({
          upiId: upiState.upiId.trim(),
          payeeName: upiState.payeeName.trim() || 'Merchant',
          amount: Number(upiState.amount) || 0,
          note: upiState.note.trim(),
        });
        try {
          await navigator.clipboard.writeText(uri);
          ctx.toast?.('UPI payment link copied!', 'success');
        } catch {
          ctx.toast?.('Could not copy link.', 'info');
        }
      });
    };
    const refresh = () => {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderUpiBody();
      const next = tmp.querySelector('#uq-results');
      const cur = root.querySelector('#uq-results');
      if (next && cur) {
        cur.innerHTML = next.innerHTML;
        bindQrActions();
      }
    };
    root.querySelector('#uq-id')?.addEventListener('input', (e) => { upiState.upiId = e.target.value; refresh(); });
    root.querySelector('#uq-name')?.addEventListener('input', (e) => { upiState.payeeName = e.target.value; refresh(); });
    root.querySelector('#uq-amount')?.addEventListener('input', (e) => { upiState.amount = e.target.value; refresh(); });
    root.querySelector('#uq-note')?.addEventListener('input', (e) => { upiState.note = e.target.value; refresh(); });
    bindQrActions();
  }

  if (slug === 'hsn-sac-lookup') {
    const bindCopyCodes = () => {
      root.querySelectorAll('[data-copy-code]').forEach((btn) =>
        btn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(btn.dataset.copyCode);
            ctx.toast?.(`Copied code ${btn.dataset.copyCode}`, 'success');
          } catch {
            ctx.toast?.(`Code: ${btn.dataset.copyCode}`, 'info');
          }
        }),
      );
    };
    root.querySelector('#hsn-search')?.addEventListener('input', (e) => {
      hsnQuery = e.target.value;
      const tmp = document.createElement('div');
      tmp.innerHTML = renderHsnBody();
      const nextBody = tmp.querySelector('#hsn-tbody');
      const cur = root.querySelector('#hsn-tbody');
      if (nextBody && cur) {
        cur.innerHTML = nextBody.innerHTML;
        bindCopyCodes();
      }
    });
    root.querySelectorAll('[data-hsn-filter]').forEach((b) =>
      b.addEventListener('click', () => {
        hsnFilter = b.dataset.hsnFilter;
        ctx.rerender();
      }),
    );
    bindCopyCodes();
  }

  const docMap = {
    'gst-invoice-generator': 'invoice',
    'quotation-generator': 'quote',
    'credit-note-generator': 'credit_note',
    'debit-note-generator': 'debit_note',
  };
  if (docMap[slug]) {
    const key = docMap[slug];
    const d = docStates[key];
    const updatePreview = () => {
      const box = root.querySelector('#td-preview-box');
      if (box) box.innerHTML = renderDocToolPreview(d);
      const totals = computeDocumentTotals({
        ...d,
        taxMode: d.sellerState === d.clientState ? 'gst_intra' : 'gst_inter',
        items: d.items.map((it) => ({ ...it, qty: Number(it.qty) || 0, rate: Number(it.rate) || 0, taxRate: Number(it.taxRate) || 0 })),
      });
      const totEl = root.querySelector('#td-total-val');
      if (totEl) totEl.textContent = formatMoney(totals.total, 'INR');
    };
    root.querySelectorAll('[data-td]').forEach((el) => {
      el.addEventListener('input', () => { d[el.dataset.td] = el.value; updatePreview(); });
      el.addEventListener('change', () => { d[el.dataset.td] = el.value; updatePreview(); });
    });
    root.querySelectorAll('[data-ti]').forEach((el) => {
      const handler = () => {
        const idx = Number(el.dataset.ti);
        if (d.items[idx]) d.items[idx][el.dataset.tf] = el.value;
        updatePreview();
      };
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    });
    root.querySelector('#td-add-item')?.addEventListener('click', () => {
      d.items.push({ description: 'New Item', hsn: '', qty: 1, rate: 0, taxRate: 18 });
      ctx.rerender();
    });
    root.querySelectorAll('[data-td-del]').forEach((b) =>
      b.addEventListener('click', () => {
        d.items.splice(Number(b.dataset.tdDel), 1);
        ctx.rerender();
      }),
    );
    root.querySelector('#td-print-btn')?.addEventListener('click', () => window.print());
  }

  if (slug === 'invoice-template-generator') {
    root.querySelectorAll('[data-tc-tpl]').forEach((b) =>
      b.addEventListener('click', () => { tplCustom.template = b.dataset.tcTpl; ctx.rerender(); }),
    );
    root.querySelectorAll('[data-tc-fmt]').forEach((b) =>
      b.addEventListener('click', () => { tplCustom.format = b.dataset.tcFmt; ctx.rerender(); }),
    );
    root.querySelectorAll('[data-tc-acc]').forEach((b) =>
      b.addEventListener('click', () => { tplCustom.accent = b.dataset.tcAcc; ctx.rerender(); }),
    );
    root.querySelectorAll('[data-tc-type]').forEach((b) =>
      b.addEventListener('click', () => { tplCustom.type = b.dataset.tcType; ctx.rerender(); }),
    );
  }
}
