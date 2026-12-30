import { APP_CONFIG } from '../config/pricing.js';
import { detectSensitiveFeedbackWarning } from './feedback.js';

export const PARTNER_ORG_TYPES = [
  'Chartered Accountant / Accounting Firm',
  'Startup Incubator / Accelerator',
  'Coworking Space / Business Community',
  'MSME / Trade Association',
  'Educator / Business Advisor',
  'Other Organization',
];

export const PARTNER_INTEREST_AREAS = [
  'Independent Tool Evaluation & Client Recommendation',
  'Guided Pilot / Cohort Onboarding Feedback',
  'Co-Educational Guides / GST Checklists',
  'Product & GST Calculation Review',
  'General Partnership Enquiry',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePartnerEnquiryInput({
  orgName = '',
  contactName = '',
  orgType = '',
  interest = '',
  replyEmail = '',
  message = '',
} = {}) {
  const errors = {};
  const cleanOrg = String(orgName || '').trim();
  const cleanName = String(contactName || '').trim();
  const cleanType = PARTNER_ORG_TYPES.includes(orgType) ? orgType : '';
  const cleanInterest = PARTNER_INTEREST_AREAS.includes(interest) ? interest : '';
  const cleanReply = String(replyEmail || '').trim();
  const cleanMsg = String(message || '').trim();

  if (cleanOrg.length < 2) errors.orgName = 'Please enter your firm or organization name.';
  else if (cleanOrg.length > 120) errors.orgName = 'Please keep the organization name under 120 characters.';
  if (cleanName.length < 2) errors.contactName = 'Please enter your name.';
  else if (cleanName.length > 100) errors.contactName = 'Please keep your name under 100 characters.';
  if (!cleanType) errors.orgType = 'Please choose an organization type.';
  if (!cleanInterest) errors.interest = 'Please choose a collaboration area.';
  if (cleanReply && !EMAIL_RE.test(cleanReply)) {
    errors.replyEmail = 'Please enter a valid reply email address, or leave it blank.';
  }
  if (cleanMsg.length < 15) errors.message = 'Please describe your enquiry in at least 15 characters.';
  else if (cleanMsg.length > 2000) errors.message = 'Please keep your message under 2,000 characters.';

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    warning: detectSensitiveFeedbackWarning(cleanMsg),
    clean: {
      orgName: cleanOrg,
      contactName: cleanName,
      orgType: cleanType || PARTNER_ORG_TYPES[0],
      interest: cleanInterest || PARTNER_INTEREST_AREAS[0],
      replyEmail: cleanReply,
      message: cleanMsg,
    },
  };
}

export function buildPartnerEnquiryMailto({
  orgName = '',
  contactName = '',
  orgType = PARTNER_ORG_TYPES[0],
  interest = PARTNER_INTEREST_AREAS[0],
  replyEmail = '',
  message = '',
} = {}) {
  const recipient = APP_CONFIG.supportEmail || 'billcraftapp@gmail.com';
  const safeType = PARTNER_ORG_TYPES.includes(orgType) ? orgType : PARTNER_ORG_TYPES[0];
  const safeInterest = PARTNER_INTEREST_AREAS.includes(interest) ? interest : PARTNER_INTEREST_AREAS[0];
  const safeOrg = String(orgName || '').trim().slice(0, 120);
  const safeName = String(contactName || '').trim().slice(0, 100);
  const safeReply = String(replyEmail || '').trim().slice(0, 120);
  const safeMsg = String(message || '').trim().slice(0, 2000);

  const subject = `[BillCraft Partnership] ${safeType}${safeOrg ? ` — ${safeOrg}` : ''}`;

  const lines = [
    `Organization: ${safeOrg || '(not provided)'}`,
    `Contact Name: ${safeName || '(not provided)'}`,
    `Organization Type: ${safeType}`,
    `Collaboration Focus: ${safeInterest}`,
    safeReply ? `Reply Email: ${safeReply}` : null,
    '',
    'Enquiry Details:',
    safeMsg,
    '',
    '---',
    'Sent via BillCraft Partners page (https://cyphernest-coder.github.io/BillCraft/partners/).',
    'Reminder: Please do not attach client invoices, GSTIN lists, passwords, or sensitive financial records.',
  ].filter((line) => line !== null);

  const body = lines.join('\n');
  const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return { recipient, subject, body, mailtoUrl };
}
