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

/**
 * Renders a print-ready A4 Invoice or Quote document in 6 designer templates:
 * - 'studio', 'modern', 'classic', 'executive', 'minimal', 'gst_boxed'
 * Includes India GSTIN/PAN, Place of Supply, HSN/SAC, mixed GST rates, UPI QR, and Signature.
 */
export function renderDocumentHtml(doc, client, business, opts = {}) {
  const totals = computeDocumentTotals(doc);
  const effectiveStatus = getEffectiveStatus(doc);
  const currency = doc.currency || business.defaultCurrency || 'INR';
  const accent = /^#[0-9a-fA-F]{6}$/.test(doc.accentColor || '') ? doc.accentColor : business.accentColor || '#059669';
  const template = TEMPLATE_IDS.includes(doc.template) ? doc.template : TEMPLATE_IDS.includes(business.template) ? business.template : 'studio';
  const isQuote = doc.type === 'quote';
  const isGstDoc = doc.taxMode === 'gst_intra' || doc.taxMode === 'gst_inter';
  const titleLabel = isQuote ? 'QUOTE / ESTIMATE' : isGstDoc ? 'TAX INVOICE' : 'INVOICE';
  const showWatermark = APP_CONFIG.freeForNow ? false : (opts.forceWatermark ?? !(isPro() && business.hideBranding));
  const logoSrc = isPro() || opts.previewMode ? safeUrl(business.logoDataUrl, true) : '';
  const sigSrc = safeUrl(business.signatureDataUrl, true);
  const sigText = String(business.signatureText || business.ownerName || '').trim();

  const payUrl = safeUrl(doc.payLink || business.paymentLink, false);
  const upiAmount = totals.balanceDue > 0 ? totals.balanceDue : totals.total;
  const upiUri =
    doc.showUpiQr && business.upiId
      ? buildUpiUri({
          upiId: business.upiId,
          payeeName: business.name || business.ownerName || APP_CONFIG.brandName,
          amount: currency === 'INR' ? upiAmount : 0,
          note: `${doc.number}`,
          ref: doc.number,
        })
      : '';

  let qrHtml = '';
  let qrCaption = '';
  if (upiUri) {
    qrHtml = qrSvg(upiUri, 92, '#0f172a', '#ffffff');
    qrCaption = currency === 'INR' ? `Scan & Pay ${formatMoney(upiAmount, 'INR')}` : 'Scan to pay via UPI';
  } else if (doc.showPayLink && payUrl && payUrl.length <= 180) {
    qrHtml = qrSvg(payUrl, 92, '#0f172a', '#ffffff');
    qrCaption = 'Scan to pay online';
  }

  const showHsn = Boolean(business.showHsn !== false && (totals.items.some((it) => String(it.hsn || '').trim()) || isGstDoc));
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
      : !isQuote && effectiveStatus === 'paid'
        ? `<span class="doc-stamp doc-stamp-paid">PAID</span>`
        : !isQuote && effectiveStatus === 'overdue'
          ? `<span class="doc-stamp doc-stamp-overdue">OVERDUE</span>`
          : !isQuote && effectiveStatus === 'partial'
            ? `<span class="doc-stamp doc-stamp-partial">PARTIAL</span>`
            : '';

  const businessAddress = [business.address, business.city, business.state ? `${business.state}${business.stateCode ? ' (' + business.stateCode + ')' : ''}` : '', business.country].filter(Boolean).join(', ');
  const clientAddress = [client?.address, client?.state ? `${client.state}${client.stateCode ? ' (' + client.stateCode + ')' : ''}` : ''].filter(Boolean).join(', ');
  const posLabel = formatPlaceOfSupply(doc.placeOfSupply || client?.stateCode || client?.state || '');

  const taxIdLine = (prefix, id, pan) => {
    const parts = [];
    if (id) parts.push(`${prefix}: ${esc(id)}`);
    if (pan) parts.push(`PAN: ${esc(pan)}`);
    return parts.join(' · ');
  };

  const sellerTaxMeta = taxIdLine(isGstDoc || business.gstRegistered ? 'GSTIN' : 'Tax ID', business.taxId, business.pan);

  const headerHtml =
    template === 'modern'
      ? `
      <div class="doc-modern-band" style="background:${accent}">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-name-inv">${esc(business.name || 'Your Business')}</div>`}
          ${logoSrc && business.name ? `<div class="doc-brand-sub-inv">${esc(business.name)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${business.email ? `<div class="doc-meta-inv">${esc(business.email)}${business.phone ? ' · ' + esc(business.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker-inv">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
      : template === 'executive'
        ? `
      <div class="doc-exec-band">
        <div class="doc-exec-accent" style="background:${accent}"></div>
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((business.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name-inv">${esc(business.name || 'Your Business')}</div>
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${business.email ? `<div class="doc-meta-inv">${esc(business.email)}${business.phone ? ' · ' + esc(business.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-exec-pill" style="background:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
        : template === 'gst_boxed'
          ? `
      <div class="doc-gst-title-bar" style="background:${accent}14;border-bottom-color:${accent}">
        <span class="doc-gst-title-text" style="color:${accent}">${esc(titleLabel)}</span>
        <span class="doc-gst-num-text">No: <strong>${esc(doc.number || 'DRAFT')}</strong> ${statusBadge}</span>
      </div>
      <div class="doc-header doc-header-gst">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : ''}
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.ownerName ? `<div class="doc-meta">${esc(business.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}${business.phone ? ' · ' + esc(business.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta"><strong>${sellerTaxMeta}</strong></div>` : ''}
        </div>
        <div class="doc-title-col doc-gst-meta-box">
          <div class="doc-kv"><span>Invoice Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
          <div class="doc-kv"><span>${isQuote ? 'Valid Until' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
          ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
          ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
        </div>
      </div>`
          : `
      <div class="doc-header">
        <div class="doc-brand-col">
          ${template === 'minimal' ? (logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : '') : logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((business.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.ownerName ? `<div class="doc-meta">${esc(business.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}${business.phone ? ' · ' + esc(business.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`;

  const paymentBlock =
    business.bankName || business.bankAccount || business.upiId || payUrl || qrHtml
      ? `
      <div class="doc-pay-grid">
        <div class="doc-pay-info">
          <div class="doc-section-label">Payment Details</div>
          ${business.bankHolder ? `<div><strong>Account Name:</strong> ${esc(business.bankHolder)}</div>` : ''}
          ${business.bankName ? `<div><strong>Bank:</strong> ${esc(business.bankName)}</div>` : ''}
          ${business.bankAccount ? `<div><strong>Account No.:</strong> ${esc(business.bankAccount)}</div>` : ''}
          ${business.bankIfscOrRouting ? `<div><strong>IFSC / Routing:</strong> ${esc(business.bankIfscOrRouting)}</div>` : ''}
          ${business.upiId ? `<div><strong>UPI ID:</strong> ${esc(business.upiId)}</div>` : ''}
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
    !isQuote && doc.payments?.length
      ? `
      <div class="doc-payments-log">
        <div class="doc-section-label">Recorded Payments</div>
        ${doc.payments
          .map(
            (p) => `<div class="doc-pay-row">
              <span>${esc(formatDate(p.date))} · ${esc(p.method || 'Payment')}${p.note ? ' (' + esc(p.note) + ')' : ''}</span>
              <strong>${esc(formatMoney(p.amount, currency))}</strong>
            </div>`,
          )
          .join('')}
      </div>`
      : '';

  const signatureBlock =
    sigSrc || sigText
      ? `
      <div class="doc-sig-box">
        <div class="doc-sig-label">For ${esc(business.name || 'Authorized Signatory')}</div>
        ${sigSrc ? `<img class="doc-sig-img" src="${sigSrc}" alt="Signature" />` : `<div class="doc-sig-script">${esc(sigText)}</div>`}
        <div class="doc-sig-line">Authorized Signatory</div>
      </div>`
      : '';

  return `
  <article class="doc-paper doc-tpl-${template} ${effectiveStatus === 'void' ? 'doc-is-void' : ''}" style="--doc-accent:${accent}">
    ${template === 'studio' ? `<div class="doc-top-bar" style="background:${accent}"></div>` : ''}
    ${headerHtml}

    <div class="doc-parties">
      <div class="doc-bill-to">
        <div class="doc-section-label">${isQuote ? 'Prepared For' : 'Bill To'}</div>
        <div class="doc-client-name">${esc(client?.name || 'Select a Client')}</div>
        ${client?.contactName ? `<div class="doc-meta">Attn: ${esc(client.contactName)}</div>` : ''}
        ${clientAddress ? `<div class="doc-meta">${esc(clientAddress)}</div>` : ''}
        ${client?.email ? `<div class="doc-meta">${esc(client.email)}</div>` : ''}
        ${client?.phone ? `<div class="doc-meta">${esc(client.phone)}</div>` : ''}
        ${client?.taxId ? `<div class="doc-meta">${isGstDoc ? 'GSTIN' : 'Tax ID'}: ${esc(client.taxId)}</div>` : ''}
        ${client?.shippingAddress ? `<div class="doc-meta doc-ship-meta"><strong>Ship To:</strong> ${esc(client.shippingAddress)}</div>` : ''}
      </div>
      ${
        template === 'gst_boxed'
          ? `<div class="doc-dates-card doc-gst-bal-box">
              <div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${!isQuote ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : `<div class="doc-kv"><span>Total Value</span><strong style="color:${accent}">${esc(formatMoney(totals.total, currency))}</strong></div>`}
            </div>`
          : `<div class="doc-dates-card">
              <div class="doc-kv"><span>Issue Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
              <div class="doc-kv"><span>${isQuote ? 'Valid Until' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
              ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
              ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
              <div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${!isQuote ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : ''}
            </div>`
      }
    </div>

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
          ${itemsRows || '<tr><td colspan="7" class="doc-empty-row">No line items added yet.</td></tr>'}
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
        <div class="doc-tot-row"><span>Subtotal</span><span>${esc(formatMoney(totals.subtotal, currency))}</span></div>
        ${totals.itemDiscountTotal > 0 ? `<div class="doc-tot-row"><span>Line Discounts</span><span>−${esc(formatMoney(totals.itemDiscountTotal, currency))}</span></div>` : ''}
        ${totals.docDiscountAmt > 0 ? `<div class="doc-tot-row"><span>Discount${doc.discountType === 'percent' ? ` (${esc(doc.discountValue)}%)` : ''}</span><span>−${esc(formatMoney(totals.docDiscountAmt, currency))}</span></div>` : ''}
        ${totals.taxLines.map((tl) => `<div class="doc-tot-row"><span>${esc(tl.label)}</span><span>${esc(formatMoney(tl.amount, currency))}</span></div>`).join('')}
        <div class="doc-tot-grand" style="border-top-color:${accent}">
          <span>Total</span>
          <span>${esc(formatMoney(totals.total, currency))}</span>
        </div>
        ${!isQuote && totals.amountPaid > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>Amount Paid</span><span>−${esc(formatMoney(totals.amountPaid, currency))}</span></div>` : ''}
        ${
          !isQuote && totals.amountPaid > 0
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
      <span>${esc(business.website || business.email || '')}</span>
      ${showWatermark ? `<span class="doc-watermark">Created with <strong>${esc(APP_CONFIG.brandName)}</strong></span>` : '<span>Computer-generated invoice</span>'}
    </div>
  </article>`;
}

/**
 * Renders a printable A4 Client Account Statement.
 */
export function renderClientStatementHtml(client, invoices, business) {
  const cur = client?.currency || business.defaultCurrency || 'INR';
  const sorted = [...invoices]
    .filter((d) => getEffectiveStatus(d) !== 'void')
    .sort((a, b) => (a.issueDate || '').localeCompare(b.issueDate || ''));
  let billed = 0;
  let paid = 0;
  const rows = sorted
    .map((inv) => {
      const t = computeDocumentTotals(inv);
      billed += t.total;
      paid += t.amountPaid;
      return `<tr>
        <td>${esc(formatDate(inv.issueDate))}</td>
        <td><strong>${esc(inv.number)}</strong></td>
        <td>${esc(getEffectiveStatus(inv).toUpperCase())}</td>
        <td class="doc-td-num">${esc(formatMoney(t.total, inv.currency || cur))}</td>
        <td class="doc-td-num">${esc(formatMoney(t.amountPaid, inv.currency || cur))}</td>
        <td class="doc-td-num doc-td-amt">${esc(formatMoney(t.balanceDue, inv.currency || cur))}</td>
      </tr>`;
    })
    .join('');

  return `
    <article class="doc-paper doc-tpl-studio" style="--doc-accent:${esc(business.accentColor || '#059669')}">
      <div class="doc-top-bar" style="background:${esc(business.accentColor || '#059669')}"></div>
      <div class="doc-header">
        <div>
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.taxId ? `<div class="doc-meta">GSTIN: ${esc(business.taxId)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${esc(business.accentColor || '#059669')}">ACCOUNT STATEMENT</div>
          <div class="doc-number">${esc(client?.name || '')}</div>
        </div>
      </div>
      <div class="doc-table-wrap">
        <table class="doc-table">
          <thead>
            <tr><th>Date</th><th>Invoice #</th><th>Status</th><th class="doc-th-num">Billed</th><th class="doc-th-num">Paid</th><th class="doc-th-num">Balance</th></tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="6" class="doc-empty-row">No invoices for this client.</td></tr>'}</tbody>
        </table>
      </div>
      <div class="doc-totals-col" style="max-width:300px;margin-left:auto;">
        <div class="doc-tot-row"><span>Total Billed</span><strong>${esc(formatMoney(billed, cur))}</strong></div>
        <div class="doc-tot-row doc-tot-paid"><span>Total Received</span><strong>${esc(formatMoney(paid, cur))}</strong></div>
        <div class="doc-tot-grand"><span>Closing Balance</span><span>${esc(formatMoney(Math.max(0, billed - paid), cur))}</span></div>
      </div>
    </article>`;
}
