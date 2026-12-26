import { APP_CONFIG } from '../config/pricing.js';
import {
  amountInWords,
  buildUpiUri,
  computeDocumentTotals,
  esc,
  formatDate,
  formatMoney,
  getEffectiveStatus,
  safeUrl,
} from './format.js';
import { formatPlaceOfSupply } from './india.js';
import { isPro } from './license.js';
import { qrSvg } from './qr.js';

/**
 * Single source of truth for BillCraft A4 invoice & quote styles.
 */
export const INVOICE_TEMPLATES = [
  { id: 'studio', name: 'Clean Studio', desc: 'Accent top bar & balanced grid' },
  { id: 'modern', name: 'Modern Accent', desc: 'Bold full-width colored header' },
  { id: 'classic', name: 'Classic Ledger', desc: 'Timeless serif editorial layout' },
  { id: 'executive', name: 'Executive Slate', desc: 'Deep slate card with accent trim' },
  { id: 'minimal', name: 'Minimal Swiss', desc: 'Ultra-clean typographic whitespace' },
  { id: 'gst_boxed', name: 'GST Boxed (CA)', desc: 'Classic Indian bordered tax invoice' },
];

const TEMPLATE_IDS = INVOICE_TEMPLATES.map((t) => t.id);

export const PRINT_FORMATS = [
  { id: 'a4', name: 'A4 Standard', desc: 'Full-page GST invoice' },
  { id: 'a5', name: 'A5 Compact', desc: 'Half-page B2B trader slip' },
  { id: 'thermal', name: '80mm Thermal', desc: 'Retail POS receipt' },
];

const PRINT_FORMAT_IDS = PRINT_FORMATS.map((f) => f.id);

/**
 * Renders a print-ready Invoice, Proforma, Quote, Credit Note, Debit Note, or Delivery Challan
 * in 6 designer templates and 3 print formats (A4 Standard, A5 Compact, 80mm Thermal POS).
 * Includes India GSTIN/PAN, Place of Supply, HSN/SAC, mixed GST slabs, RCM, TDS, UPI QR, and Signature.
 */
export function renderDocumentHtml(doc, client, business, opts = {}) {
  const totals = computeDocumentTotals(doc);
  const effectiveStatus = getEffectiveStatus(doc);
  const biz = opts.useSnapshot && doc.businessSnapshot ? { ...business, ...doc.businessSnapshot } : business;
  const cli = client || doc.clientSnapshot || null;
  const currency = doc.currency || biz.defaultCurrency || 'INR';
  const accent = /^#[0-9a-fA-F]{6}$/.test(doc.accentColor || '') ? doc.accentColor : biz.accentColor || '#059669';
  const template = TEMPLATE_IDS.includes(doc.template) ? doc.template : TEMPLATE_IDS.includes(biz.template) ? biz.template : 'studio';
  const rawFmt = opts.printFormat || doc.printFormat || biz.printFormat || 'a4';
  const printFormat = PRINT_FORMAT_IDS.includes(rawFmt) ? rawFmt : 'a4';
  const docType = doc.type || 'invoice';
  const isQuote = docType === 'quote';
  const isChallan = docType === 'challan';
  const isProforma = docType === 'proforma';
  const isNote = docType === 'credit_note' || docType === 'debit_note';
  const isNonPayableDoc = isQuote || isChallan || isProforma || docType === 'credit_note';
  const isGstDoc = doc.taxMode === 'gst_intra' || doc.taxMode === 'gst_inter';
  const titleLabel =
    docType === 'quote'
      ? 'QUOTE / ESTIMATE'
      : docType === 'proforma'
        ? 'PROFORMA INVOICE'
        : docType === 'credit_note'
          ? 'CREDIT NOTE'
          : docType === 'debit_note'
            ? 'DEBIT NOTE'
            : docType === 'challan'
              ? 'DELIVERY CHALLAN'
              : isGstDoc
                ? 'TAX INVOICE'
                : 'INVOICE';
  const showWatermark = APP_CONFIG.freeForNow ? false : (opts.forceWatermark ?? !(isPro() && biz.hideBranding));
  const logoSrc = isPro() || opts.previewMode ? safeUrl(biz.logoDataUrl, true) : '';
  const sigSrc = safeUrl(biz.signatureDataUrl, true);
  const sigText = String(biz.signatureText || biz.ownerName || '').trim();

  const payUrl = safeUrl(doc.payLink || biz.paymentLink, false);
  const upiAmount = totals.balanceDue > 0 ? totals.balanceDue : totals.total;
  const upiUri =
    !isChallan && !isNote && doc.showUpiQr && biz.upiId
      ? buildUpiUri({
          upiId: biz.upiId,
          payeeName: biz.name || biz.ownerName || APP_CONFIG.brandName,
          amount: currency === 'INR' ? upiAmount : 0,
          note: `${doc.number}`,
          ref: doc.number,
        })
      : '';

  let qrHtml = '';
  let qrCaption = '';
  if (upiUri) {
    qrHtml = qrSvg(upiUri, printFormat === 'thermal' ? 76 : 92, '#0f172a', '#ffffff');
    qrCaption = currency === 'INR' ? `Scan & Pay ${formatMoney(upiAmount, 'INR')}` : 'Scan to pay via UPI';
  } else if (!isChallan && doc.showPayLink && payUrl && payUrl.length <= 180) {
    qrHtml = qrSvg(payUrl, printFormat === 'thermal' ? 76 : 92, '#0f172a', '#ffffff');
    qrCaption = 'Scan to pay online';
  }

  const showHsn = Boolean(biz.showHsn !== false && (totals.items.some((it) => String(it.hsn || '').trim()) || isGstDoc));
  const showItemDiscount = totals.items.some((it) => it.discountPct > 0);
  const showItemTax = doc.taxMode !== 'none' && totals.hasLineTax;

  const itemsRows = totals.items
    .map(
      (it) => `
      <tr>
        <td class="doc-td-desc" data-label="Description">${esc(it.description || 'Service / product item')}</td>
        ${showHsn ? `<td class="doc-td-hsn" data-label="HSN/SAC">${esc(it.hsn || '—')}</td>` : ''}
        <td class="doc-td-num" data-label="Qty">${esc(it.qty)}</td>
        <td class="doc-td-num" data-label="Rate">${esc(formatMoney(it.rate, currency))}</td>
        ${showItemDiscount ? `<td class="doc-td-num" data-label="Disc.">${it.discountPct > 0 ? esc(it.discountPct) + '%' : '—'}</td>` : ''}
        ${showItemTax ? `<td class="doc-td-num" data-label="GST %">${esc(it.effectiveTaxRate ?? 0)}%</td>` : ''}
        <td class="doc-td-num doc-td-amt" data-label="Amount">${esc(formatMoney(it.net, currency))}</td>
      </tr>`,
    )
    .join('');

  const statusBadge =
    effectiveStatus === 'void'
      ? `<span class="doc-stamp doc-stamp-void">VOID</span>`
      : !isNonPayableDoc && effectiveStatus === 'paid'
        ? `<span class="doc-stamp doc-stamp-paid">PAID</span>`
        : !isNonPayableDoc && effectiveStatus === 'overdue'
          ? `<span class="doc-stamp doc-stamp-overdue">OVERDUE</span>`
          : !isNonPayableDoc && effectiveStatus === 'partial'
            ? `<span class="doc-stamp doc-stamp-partial">PARTIAL</span>`
            : '';

  const businessAddress = [biz.address, biz.city, biz.state ? `${biz.state}${biz.stateCode ? ' (' + biz.stateCode + ')' : ''}` : '', biz.country].filter(Boolean).join(', ');
  const clientAddress = [cli?.address, cli?.state ? `${cli.state}${cli.stateCode ? ' (' + cli.stateCode + ')' : ''}` : ''].filter(Boolean).join(', ');
  const posLabel = formatPlaceOfSupply(doc.placeOfSupply || cli?.stateCode || cli?.state || '');

  const taxIdLine = (prefix, id, pan) => {
    const parts = [];
    if (id) parts.push(`${prefix}: ${esc(id)}`);
    if (pan) parts.push(`PAN: ${esc(pan)}`);
    return parts.join(' · ');
  };

  const sellerTaxMeta = taxIdLine(isGstDoc || biz.gstRegistered ? 'GSTIN' : 'Tax ID', biz.taxId, biz.pan);

  const headerHtml =
    template === 'modern' && printFormat !== 'thermal'
      ? `
      <div class="doc-modern-band" style="background:${accent}">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-name-inv">${esc(biz.name || 'Your Business')}</div>`}
          ${logoSrc && biz.name ? `<div class="doc-brand-sub-inv">${esc(biz.name)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta-inv">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker-inv">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
      : template === 'executive' && printFormat !== 'thermal'
        ? `
      <div class="doc-exec-band">
        <div class="doc-exec-accent" style="background:${accent}"></div>
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((biz.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name-inv">${esc(biz.name || 'Your Business')}</div>
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta-inv">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-exec-pill" style="background:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
        : template === 'gst_boxed' && printFormat !== 'thermal'
          ? `
      <div class="doc-gst-title-bar" style="background:${accent}14;border-bottom-color:${accent}">
        <span class="doc-gst-title-text" style="color:${accent}">${esc(titleLabel)}</span>
        <span class="doc-gst-num-text">No: <strong>${esc(doc.number || 'DRAFT')}</strong> ${statusBadge}</span>
      </div>
      <div class="doc-header doc-header-gst">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : ''}
          <div class="doc-brand-name">${esc(biz.name || 'Your Business')}</div>
          ${biz.ownerName ? `<div class="doc-meta">${esc(biz.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta"><strong>${sellerTaxMeta}</strong></div>` : ''}
        </div>
        <div class="doc-title-col doc-gst-meta-box">
          <div class="doc-kv"><span>Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
          <div class="doc-kv"><span>${isQuote ? 'Valid Until' : isChallan ? 'Delivery Date' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
          ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
          ${isNote && doc.originalInvoiceNumber ? `<div class="doc-kv"><span>Against Inv #</span><strong>${esc(doc.originalInvoiceNumber)}</strong></div>` : ''}
          ${isNote && doc.originalInvoiceDate ? `<div class="doc-kv"><span>Inv Date</span><strong>${esc(formatDate(doc.originalInvoiceDate))}</strong></div>` : ''}
          ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
        </div>
      </div>`
          : `
      <div class="doc-header">
        <div class="doc-brand-col">
          ${printFormat === 'thermal' ? '' : template === 'minimal' ? (logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : '') : logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((biz.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name">${esc(biz.name || 'Your Business')}</div>
          ${biz.ownerName && printFormat !== 'thermal' ? `<div class="doc-meta">${esc(biz.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${biz.email || biz.phone ? `<div class="doc-meta">${esc([biz.email, biz.phone].filter(Boolean).join(' · '))}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`;

  const rcmBanner = totals.rcm
    ? `<div class="doc-rcm-banner"><strong>Reverse Charge Mechanism (RCM): YES</strong> — GST of ${esc(formatMoney(totals.taxTotal, currency))} is payable directly by the recipient under reverse charge and is excluded from the payable total below.</div>`
    : '';

  const paymentBlock =
    !isChallan && (biz.bankName || biz.bankAccount || biz.upiId || payUrl || qrHtml)
      ? `
      <div class="doc-pay-grid">
        <div class="doc-pay-info">
          <div class="doc-section-label">Payment Details</div>
          ${biz.bankHolder ? `<div><strong>Account Name:</strong> ${esc(biz.bankHolder)}</div>` : ''}
          ${biz.bankName ? `<div><strong>Bank:</strong> ${esc(biz.bankName)}</div>` : ''}
          ${biz.bankAccount ? `<div><strong>Account No.:</strong> ${esc(biz.bankAccount)}</div>` : ''}
          ${biz.bankIfscOrRouting ? `<div><strong>IFSC / Routing:</strong> ${esc(biz.bankIfscOrRouting)}</div>` : ''}
          ${biz.upiId ? `<div><strong>UPI ID:</strong> ${esc(biz.upiId)}</div>` : ''}
          ${
            doc.showPayLink && payUrl
              ? `<div class="doc-pay-link-row"><strong>Pay Online:</strong> <a href="${esc(payUrl)}" target="_blank" rel="noopener noreferrer" style="color:${accent}">${esc(payUrl)}</a></div>`
              : ''
          }
        </div>
        ${
          qrHtml
            ? `<div class="doc-qr-box">
                ${qrHtml}
                <div class="doc-qr-caption">${esc(qrCaption)}</div>
              </div>`
            : ''
        }
      </div>`
      : '';

  const paymentsLog =
    !isNonPayableDoc && doc.payments?.length
      ? `
      <div class="doc-payments-log">
        <div class="doc-section-label">Recorded Payments & TDS</div>
        ${doc.payments
          .map((p) => {
            const tds = Number(p.tdsAmount || 0);
            return `<div class="doc-pay-row">
              <span>${esc(formatDate(p.date))} · ${esc(p.method || 'Payment')}${p.note ? ' (' + esc(p.note) + ')' : ''}${tds > 0 ? ` · TDS: ${esc(formatMoney(tds, currency))}` : ''}</span>
              <strong>${esc(formatMoney(p.amount, currency))}</strong>
            </div>`;
          })
          .join('')}
      </div>`
      : '';

  const signatureBlock =
    sigSrc || sigText
      ? `
      <div class="doc-sig-box">
        <div class="doc-sig-label">For ${esc(biz.name || 'Authorized Signatory')}</div>
        ${sigSrc ? `<img class="doc-sig-img" src="${sigSrc}" alt="Signature" />` : `<div class="doc-sig-script">${esc(sigText)}</div>`}
        <div class="doc-sig-line">${isChallan ? 'Receiver / Authorized Signatory' : 'Authorized Signatory'}</div>
      </div>`
      : '';

  return `
  <article class="doc-paper doc-tpl-${template} doc-fmt-${printFormat} ${effectiveStatus === 'void' ? 'doc-is-void' : ''}" style="--doc-accent:${accent}">
    ${template === 'studio' && printFormat !== 'thermal' ? `<div class="doc-top-bar" style="background:${accent}"></div>` : ''}
    ${headerHtml}
    ${rcmBanner}

    <div class="doc-parties">
      <div class="doc-bill-to">
        <div class="doc-section-label">${isQuote ? 'Prepared For' : isChallan ? 'Deliver To' : 'Bill To'}</div>
        <div class="doc-client-name">${esc(cli?.name || 'Select a Client')}</div>
        ${cli?.contactName ? `<div class="doc-meta">Attn: ${esc(cli.contactName)}</div>` : ''}
        ${clientAddress ? `<div class="doc-meta">${esc(clientAddress)}</div>` : ''}
        ${cli?.email ? `<div class="doc-meta">${esc(cli.email)}</div>` : ''}
        ${cli?.phone ? `<div class="doc-meta">${esc(cli.phone)}</div>` : ''}
        ${cli?.taxId ? `<div class="doc-meta">${isGstDoc ? 'GSTIN' : 'Tax ID'}: ${esc(cli.taxId)}</div>` : ''}
        ${cli?.shippingAddress ? `<div class="doc-meta doc-ship-meta"><strong>Ship To:</strong> ${esc(cli.shippingAddress)}</div>` : ''}
      </div>
      ${
        template === 'gst_boxed' && printFormat !== 'thermal'
          ? `<div class="doc-dates-card doc-gst-bal-box">
              <div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${totals.rcm ? `<div class="doc-kv"><span>Reverse Charge</span><strong>Yes</strong></div>` : ''}
              ${totals.pricingMode === 'inclusive' ? `<div class="doc-kv"><span>Pricing</span><strong>Tax-Inclusive</strong></div>` : ''}
              ${!isNonPayableDoc ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : `<div class="doc-kv"><span>Total Value</span><strong style="color:${accent}">${esc(formatMoney(totals.total, currency))}</strong></div>`}
            </div>`
          : `<div class="doc-dates-card">
              <div class="doc-kv"><span>Issue Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
              <div class="doc-kv"><span>${isQuote ? 'Valid Until' : isChallan ? 'Dispatch Date' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
              ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
              ${isNote && doc.originalInvoiceNumber ? `<div class="doc-kv"><span>Against Inv #</span><strong>${esc(doc.originalInvoiceNumber)}</strong></div>` : ''}
              ${isNote && doc.originalInvoiceDate ? `<div class="doc-kv"><span>Orig. Date</span><strong>${esc(formatDate(doc.originalInvoiceDate))}</strong></div>` : ''}
              ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
              <div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${totals.rcm ? `<div class="doc-kv"><span>Reverse Charge</span><strong>Yes (RCM)</strong></div>` : ''}
              ${!isNonPayableDoc ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : ''}
            </div>`
      }
    </div>

    ${totals.pricingMode === 'inclusive' ? `<div class="doc-pricing-note">Rates entered are tax-inclusive; GST has been extracted for the taxable breakdown below.</div>` : ''}

    <div class="doc-table-wrap">
      <table class="doc-table">
        <thead>
          <tr>
            <th class="doc-th-desc">Description</th>
            ${showHsn ? '<th class="doc-th-hsn">HSN/SAC</th>' : ''}
            <th class="doc-th-num">Qty</th>
            <th class="doc-th-num">Rate</th>
            ${showItemDiscount ? '<th class="doc-th-num">Disc.</th>' : ''}
            ${showItemTax ? '<th class="doc-th-num">GST %</th>' : ''}
            <th class="doc-th-num">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows || `<tr><td colspan="${3 + (showHsn ? 1 : 0) + (showItemDiscount ? 1 : 0) + (showItemTax ? 1 : 0)}" class="doc-empty-row">No line items added yet.</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="doc-summary-wrap">
      <div class="doc-words-col">
        <div class="doc-section-label">Amount in Words</div>
        <div class="doc-words">${esc(amountInWords(totals.total, currency))}</div>
        ${paymentsLog}
      </div>
      <div class="doc-totals-col">
        <div class="doc-tot-row"><span>${totals.pricingMode === 'inclusive' ? 'Taxable Subtotal' : 'Subtotal'}</span><span>${esc(formatMoney(totals.subtotal, currency))}</span></div>
        ${totals.itemDiscountTotal > 0 ? `<div class="doc-tot-row"><span>Line Discounts</span><span>−${esc(formatMoney(totals.itemDiscountTotal, currency))}</span></div>` : ''}
        ${totals.docDiscountAmt > 0 ? `<div class="doc-tot-row"><span>Discount${doc.discountType === 'percent' ? ` (${esc(doc.discountValue)}%)` : ''}</span><span>−${esc(formatMoney(totals.docDiscountAmt, currency))}</span></div>` : ''}
        ${totals.taxLines.map((tl) => `<div class="doc-tot-row ${totals.rcm ? 'doc-tot-rcm' : ''}"><span>${esc(tl.label)}${totals.rcm ? ' (RCM*)' : ''}</span><span>${esc(formatMoney(tl.amount, currency))}</span></div>`).join('')}
        ${totals.shippingCharge > 0 ? `<div class="doc-tot-row"><span>Shipping / Addl.</span><span>${esc(formatMoney(totals.shippingCharge, currency))}</span></div>` : ''}
        ${totals.roundOffAmt !== 0 ? `<div class="doc-tot-row"><span>Round Off</span><span>${totals.roundOffAmt > 0 ? '+' : '−'}${esc(formatMoney(Math.abs(totals.roundOffAmt), currency))}</span></div>` : ''}
        <div class="doc-tot-grand" style="border-top-color:${accent}">
          <span>${totals.rcm ? 'Payable Total' : 'Total'}</span>
          <span>${esc(formatMoney(totals.total, currency))}</span>
        </div>
        ${!isNonPayableDoc && totals.netCashPaid > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>Cash Received</span><span>−${esc(formatMoney(totals.netCashPaid, currency))}</span></div>` : ''}
        ${!isNonPayableDoc && totals.tdsTotal > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>TDS Deducted</span><span>−${esc(formatMoney(totals.tdsTotal, currency))}</span></div>` : ''}
        ${
          !isNonPayableDoc && totals.amountPaid > 0
            ? `<div class="doc-tot-balance" style="background:${accent}14;color:${accent}">
                <span>Balance Due</span>
                <strong>${esc(formatMoney(totals.balanceDue, currency))}</strong>
              </div>`
            : ''
        }
      </div>
    </div>

    ${paymentBlock}

    <div class="doc-bottom-split">
      <div class="doc-footnotes">
        ${doc.notes ? `<div><div class="doc-section-label">Notes</div><p>${esc(doc.notes)}</p></div>` : ''}
        ${doc.terms ? `<div><div class="doc-section-label">Terms & Conditions</div><p>${esc(doc.terms)}</p></div>` : ''}
      </div>
      ${signatureBlock}
    </div>

    <div class="doc-footer">
      <span>${esc(biz.website || biz.email || '')}</span>
      ${showWatermark ? `<span class="doc-watermark">Created with <strong>${esc(APP_CONFIG.brandName)}</strong></span>` : `<span>Computer-generated ${esc(titleLabel.toLowerCase())}</span>`}
    </div>
  </article>`;
}

/**
 * Renders a printable A4 Client Account Statement scoped to the client's primary currency,
 * including Tax Invoices, Debit Notes, and Credit Notes (deducted).
 */
export function renderClientStatementHtml(client, documents, business) {
  const cur = client?.currency || business.defaultCurrency || 'INR';
  const sorted = [...documents]
    .filter((d) => getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur)
    .sort((a, b) => (a.issueDate || '').localeCompare(b.issueDate || ''));
  const otherCurrencyCount = documents.filter((d) => getEffectiveStatus(d) !== 'void' && (d.currency || cur) !== cur).length;

  let billed = 0;
  let credits = 0;
  let paid = 0;
  const rows = sorted
    .map((doc) => {
      const t = computeDocumentTotals(doc);
      const isCredit = doc.type === 'credit_note';
      if (isCredit) {
        credits += t.total;
      } else {
        billed += t.total;
        paid += t.amountPaid;
      }
      const typeLabel = isCredit ? 'CREDIT NOTE' : doc.type === 'debit_note' ? 'DEBIT NOTE' : getEffectiveStatus(doc).toUpperCase();
      return `<tr>
        <td>${esc(formatDate(doc.issueDate))}</td>
        <td><strong>${esc(doc.number)}</strong></td>
        <td>${esc(typeLabel)}</td>
        <td class="doc-td-num">${isCredit ? `−${esc(formatMoney(t.total, cur))}` : esc(formatMoney(t.total, cur))}</td>
        <td class="doc-td-num">${isCredit ? '—' : esc(formatMoney(t.amountPaid, cur))}</td>
        <td class="doc-td-num doc-td-amt">${isCredit ? `−${esc(formatMoney(t.total, cur))}` : esc(formatMoney(t.balanceDue, cur))}</td>
      </tr>`;
    })
    .join('');

  const closing = Math.max(0, billed - credits - paid);
  const accent = business.accentColor || '#059669';

  return `
    <article class="doc-paper doc-tpl-studio" style="--doc-accent:${esc(accent)}">
      <div class="doc-top-bar" style="background:${esc(accent)}"></div>
      <div class="doc-header">
        <div>
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.taxId ? `<div class="doc-meta">GSTIN: ${esc(business.taxId)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${esc(accent)}">ACCOUNT STATEMENT (${esc(cur)})</div>
          <div class="doc-number">${esc(client?.name || '')}</div>
          ${client?.taxId ? `<div class="doc-meta">GSTIN: ${esc(client.taxId)}</div>` : ''}
        </div>
      </div>
      <div class="doc-table-wrap">
        <table class="doc-table">
          <thead>
            <tr><th>Date</th><th>Document #</th><th>Type / Status</th><th class="doc-th-num">Billed</th><th class="doc-th-num">Paid + TDS</th><th class="doc-th-num">Balance</th></tr>
          </thead>
          <tbody>${rows || `<tr><td colspan="6" class="doc-empty-row">No ${esc(cur)} invoices or notes for this client.</td></tr>`}</tbody>
        </table>
      </div>
      <div class="doc-totals-col" style="max-width:300px;margin-left:auto;">
        <div class="doc-tot-row"><span>Total Billed</span><strong>${esc(formatMoney(billed, cur))}</strong></div>
        ${credits > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>Less: Credit Notes</span><strong>−${esc(formatMoney(credits, cur))}</strong></div>` : ''}
        <div class="doc-tot-row doc-tot-paid"><span>Total Received (incl. TDS)</span><strong>${esc(formatMoney(paid, cur))}</strong></div>
        <div class="doc-tot-grand"><span>Closing Balance</span><span>${esc(formatMoney(closing, cur))}</span></div>
      </div>
      ${otherCurrencyCount > 0 ? `<p class="doc-meta" style="margin-top:12px;">Note: ${otherCurrencyCount} document(s) in other currencies are excluded from this ${esc(cur)} statement.</p>` : ''}
    </article>`;
}
