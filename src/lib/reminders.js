import { computeDocumentTotals, daysUntil, formatDate, formatMoney } from './format.js';
import { buildStatelessPayUrl } from './paylink.js';

/**
 * Generates ready-to-send email & WhatsApp payment follow-ups or quote pitches,
 * including a stateless "?pay=" View & Pay link with scannable UPI QR.
 */
export function buildReminderTemplates(doc, client, business) {
  const totals = computeDocumentTotals(doc);
  const currency = doc.currency || business.defaultCurrency || 'USD';
  const amountDue = formatMoney(doc.type === 'quote' ? totals.total : totals.balanceDue, currency);
  const clientName = client?.contactName || client?.name || 'there';
  const sender = business.ownerName || business.name || 'Billing Team';
  const dueDiff = daysUntil(doc.dueDate);
  const overdueDays = Math.max(0, -dueDiff);
  const payLine = doc.payLink || business.paymentLink ? `\n\nPay online: ${doc.payLink || business.paymentLink}` : '';
  const upiLine = doc.showUpiQr && business.upiId ? `\nUPI ID: ${business.upiId}` : '';
  const statelessPayUrl = doc.type !== 'quote' && (business.upiId || doc.payLink || business.paymentLink)
    ? `\n\nView & Pay (UPI QR): ${buildStatelessPayUrl(doc, client, business)}`
    : '';

  if (doc.type === 'quote' || doc.type === 'proforma') {
    const label = doc.type === 'proforma' ? 'Proforma Invoice' : 'Quote';
    return [
      {
        id: 'quote_send',
        label: `Send ${label}`,
        subject: `${label} ${doc.number} from ${business.name || sender}`,
        body: `Hi ${clientName},\n\nGreat speaking with you! I've attached ${label} ${doc.number} for ${amountDue}, valid until ${formatDate(doc.dueDate)}.\n\nPlease reply to approve or let me know if you'd like any adjustments so we can kick off.\n\nBest,\n${sender}`,
      },
      {
        id: 'quote_followup',
        label: `Follow Up`,
        subject: `Quick follow-up on ${label} ${doc.number}`,
        body: `Hi ${clientName},\n\nJust checking in to make sure ${label} ${doc.number} (${amountDue}) landed safely in your inbox. Happy to hop on a quick call if you have questions.\n\nBest,\n${sender}`,
      },
    ];
  }

  return [
    {
      id: 'polite',
      label: 'Polite Reminder',
      subject: `Invoice ${doc.number} — ${amountDue} due ${formatDate(doc.dueDate)}`,
      body: `Hi ${clientName},\n\nHope your week is going well! Sharing a quick reminder for Invoice ${doc.number} (${amountDue}), due on ${formatDate(doc.dueDate)}.${payLine}${upiLine}${statelessPayUrl}\n\nThank you!\n${sender}`,
    },
    {
      id: 'friendly',
      label: 'Friendly Overdue Nudge',
      subject: `Friendly reminder: Invoice ${doc.number} is ${overdueDays > 0 ? overdueDays + ' days overdue' : 'pending'}`,
      body: `Hi ${clientName},\n\nJust floating Invoice ${doc.number} for ${amountDue} back to the top of your inbox${overdueDays > 0 ? ` — it passed the due date of ${formatDate(doc.dueDate)} (${overdueDays} days ago)` : ''}. If payment is already on the way, please disregard!\n\nLet me know if you need the PDF resent.${payLine}${upiLine}${statelessPayUrl}\n\nBest,\n${sender}`,
    },
    {
      id: 'firm',
      label: 'Final Notice',
      subject: `Action required: Overdue Invoice ${doc.number} (${amountDue})`,
      body: `Hi ${clientName},\n\nThis is a follow-up regarding Invoice ${doc.number} for ${amountDue}, which was due on ${formatDate(doc.dueDate)}. Could you please confirm the scheduled payment date so we can keep your account current and avoid any pause in work?${payLine}${upiLine}${statelessPayUrl}\n\nThank you for your prompt attention.\n${sender}`,
    },
  ];
}

export function mailtoUrl(email, subject, body) {
  const to = encodeURIComponent(String(email || '').trim());
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function whatsappUrl(phone, body) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(body)}`;
}
