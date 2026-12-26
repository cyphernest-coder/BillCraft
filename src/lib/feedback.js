import { APP_CONFIG } from '../config/pricing.js';

export const FEEDBACK_CATEGORIES = [
  'General Feedback',
  'Report a Bug',
  'Suggest a Feature',
  'Report an Incorrect Calculation',
  'Report a Usability Problem',
];

export const FEEDBACK_PAGES = [
  'Landing Page / Website',
  'Invoice & Document Builder',
  'GST Calculator / GSTIN Validator',
  'GSTR-1 JSON / GSTR-3B Report',
  'Quotation / Credit / Debit Note',
  'UPI QR Generator / ?pay= Link',
  'Inventory & Products',
  'Payments & Bank CSV Match',
  'Customers / Suppliers',
  'Sign In / Account / Cloud Sync',
  'Mobile Layout / Navigation',
  'Other',
];

export const DEVICE_CATEGORIES = [
  'Desktop / Laptop (Windows)',
  'Desktop / Laptop (Mac)',
  'Desktop / Laptop (Linux / ChromeOS)',
  'Android Phone / Tablet',
  'iPhone / iPad',
  'Other',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENSITIVE_PATTERNS = [
  /\?pay=[A-Za-z0-9\-_]{24,}/i,
  /\b(?:password|passwd|api[_-]?key|access[_-]?token|secret[_-]?key)\s*[:=]\s*\S+/i,
  /\bAIza[0-9A-Za-z\-_]{20,}/,
];

export function detectSensitiveFeedbackWarning(message = '') {
  const txt = String(message || '');
  for (const re of SENSITIVE_PATTERNS) {
    if (re.test(txt)) {
      return 'Your message appears to include a password, token, API key, or payment link. Please remove sensitive details before opening your email app.';
    }
  }
  return '';
}

export function validateFeedbackInput({ category, message, replyEmail = '' }) {
  const errors = {};
  const cleanCat = FEEDBACK_CATEGORIES.includes(category) ? category : '';
  const cleanMsg = String(message || '').trim();
  const cleanReply = String(replyEmail || '').trim();

  if (!cleanCat) errors.category = 'Please choose a feedback category.';
  if (cleanMsg.length < 10) errors.message = 'Please describe your feedback in at least 10 characters.';
  else if (cleanMsg.length > 2000) errors.message = 'Please keep your message under 2,000 characters.';
  if (cleanReply && !EMAIL_RE.test(cleanReply)) {
    errors.replyEmail = 'Please enter a valid reply email address, or leave it blank.';
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    warning: detectSensitiveFeedbackWarning(cleanMsg),
    clean: {
      category: cleanCat || FEEDBACK_CATEGORIES[0],
      message: cleanMsg,
      replyEmail: cleanReply,
    },
  };
}

export function buildFeedbackMailto({
  category = 'General Feedback',
  message = '',
  page = '',
  device = '',
  replyEmail = '',
} = {}) {
  const recipient = APP_CONFIG.supportEmail || 'billcraftapp@gmail.com';
  const safeCat = FEEDBACK_CATEGORIES.includes(category) ? category : 'General Feedback';
  const subject = `[BillCraft Feedback] ${safeCat}`;

  const lines = [
    `Category: ${safeCat}`,
    page ? `Feature / Page: ${String(page).trim().slice(0, 80)}` : null,
    device ? `Device / Browser Category: ${String(device).trim().slice(0, 80)}` : null,
    replyEmail ? `Optional Reply Email: ${String(replyEmail).trim().slice(0, 120)}` : null,
    '',
    'Message:',
    String(message || '').trim().slice(0, 2000),
    '',
    '---',
    'Reminder: Please do not attach complete invoices, passwords, tokens, or sensitive financial records.',
  ].filter((line) => line !== null);

  const body = lines.join('\n');
  const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return { recipient, subject, body, mailtoUrl };
}
