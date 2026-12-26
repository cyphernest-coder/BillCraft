import { APP_CONFIG } from '../config/pricing.js';
import { buildUpiUri, esc, formatDate, formatMoney, safeUrl } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { decodePayPayload } from '../lib/paylink.js';
import { qrSvg } from '../lib/qr.js';

/**
 * Stateless public "?pay=<base64_payload>" View & Pay screen.
 * Decodes minimal invoice payment info strictly in the browser — zero backend needed.
 */
export function renderPublicPayView(token) {
  const payload = decodePayPayload(token);
  if (!payload) {
    return `
      <div class="bc-pay-page">
        <div class="bc-pay-card">
          <div class="bc-pay-brand">${icon('logo', 32)} <span>Bill<span class="bc-wm-craft">Craft</span></span></div>
          <h1>Invalid or Expired Payment Link</h1>
          <p class="bc-text-muted">This payment link could not be decoded. Please ask the sender to share a fresh link from their invoice.</p>
          <a href="#/" class="bc-btn bc-btn-primary">Go to ${esc(APP_CONFIG.brandName)}</a>
          <p class="bc-text-xs bc-text-muted" style="margin:12px 0 0;">Need help? <a href="#/contact">Contact Us</a> · <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a></p>
        </div>
      </div>`;
  }

  const upiUri =
    payload.upiId && payload.currency === 'INR'
      ? buildUpiUri({
          upiId: payload.upiId,
          payeeName: payload.businessName,
          amount: payload.amountDue,
          note: payload.invoiceNumber,
          ref: payload.invoiceNumber,
        })
      : '';
  const qr = upiUri ? qrSvg(upiUri, 200, '#0f172a', '#ffffff') : '';
  const onlineUrl = safeUrl(payload.payLink, false);

  return `
    <div class="bc-pay-page">
      <div class="bc-pay-card">
        <div class="bc-pay-brand">${icon('logo', 32)} <span>Bill<span class="bc-wm-craft">Craft</span></span></div>
        <div class="bc-pay-kicker">PAYMENT REQUEST</div>
        <h1 class="bc-pay-biz">${esc(payload.businessName)}</h1>
        ${payload.clientName ? `<p class="bc-text-sm bc-text-muted" style="margin:0;">For: <strong>${esc(payload.clientName)}</strong></p>` : ''}

        <div class="bc-pay-amount-box">
          <span class="bc-text-xs bc-text-muted">Amount Due (${esc(payload.currency)})</span>
          <div class="bc-pay-amount">${esc(formatMoney(payload.amountDue, payload.currency))}</div>
          <div class="bc-pay-meta">
            <span>Invoice <strong>${esc(payload.invoiceNumber)}</strong></span>
            ${payload.dueDate ? `<span>Due <strong>${esc(formatDate(payload.dueDate))}</strong></span>` : ''}
          </div>
        </div>

        ${
          qr
            ? `<div class="bc-pay-qr-wrap">
                ${qr}
                <div class="bc-text-xs bc-text-muted">Scan with GPay, PhonePe, Paytm, or any UPI app</div>
              </div>`
            : ''
        }

        <div class="bc-btn-stack" style="width:100%;">
          ${upiUri ? `<a href="${esc(upiUri)}" class="bc-btn bc-btn-primary bc-btn-lg bc-btn-block">${icon('creditCard', 16)} Pay via UPI App</a>` : ''}
          ${
            payload.upiId
              ? `<button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="pay-copy-upi" data-upi="${esc(payload.upiId)}">${icon('copy', 15)} Copy UPI ID: ${esc(payload.upiId)}</button>`
              : ''
          }
          ${onlineUrl ? `<a href="${esc(onlineUrl)}" target="_blank" rel="noopener noreferrer" class="bc-btn bc-btn-secondary bc-btn-block">${icon('link', 15)} Pay via Online Gateway</a>` : ''}
        </div>

        <p class="bc-pay-privacy">
          ${icon('shield', 13)} Stateless zero-server link — only payment details are encoded in this URL.
          Always confirm the payee name (<strong>${esc(payload.businessName)}</strong>) in your UPI app before paying.
        </p>
      </div>
    </div>`;
}

export function bindPublicPayEvents(root, toast) {
  root.querySelector('#pay-copy-upi')?.addEventListener('click', async (e) => {
    const upi = e.currentTarget.dataset.upi;
    try {
      await navigator.clipboard.writeText(upi);
      toast?.('UPI ID copied!', 'success');
    } catch {
      toast?.('Copy failed — please copy manually.', 'warning');
    }
  });
}
