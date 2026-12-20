import { computeDocumentTotals, round2 } from './format.js';

/**
 * Stateless URL-safe Base64 encoder/decoder for "?pay=<payload>" View & Pay links.
 * Strictly zero-backend: encodes only minimal invoice payment details needed
 * by the payer (no client GSTIN, notes, bank account numbers, or private records).
 */

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64u) {
  const clean = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 ? '='.repeat(4 - (clean.length % 4)) : '';
  const bin = atob(clean + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

export function encodePayPayload(payload) {
  const minimal = {
    v: 1,
    b: String(payload.businessName || '').trim().slice(0, 60),
    u: String(payload.upiId || '').trim().slice(0, 60),
    n: String(payload.invoiceNumber || '').trim().slice(0, 32),
    a: round2(Math.max(0, Number(payload.amountDue) || 0)),
    c: String(payload.currency || 'INR').toUpperCase().slice(0, 4),
    d: String(payload.dueDate || '').slice(0, 10),
    cl: String(payload.clientName || '').trim().slice(0, 50),
    l: String(payload.payLink || '').trim().slice(0, 180),
  };
  return toBase64Url(JSON.stringify(minimal));
}

export function decodePayPayload(token) {
  if (!token || typeof token !== 'string' || token.length > 1800) return null;
  try {
    const raw = JSON.parse(fromBase64Url(token));
    if (!raw || typeof raw !== 'object' || !raw.n) return null;
    const amountDue = round2(Math.max(0, Number(raw.a) || 0));
    return {
      version: Number(raw.v) || 1,
      businessName: String(raw.b || 'BillCraft Seller').slice(0, 60),
      upiId: String(raw.u || '').slice(0, 60),
      invoiceNumber: String(raw.n || '').slice(0, 32),
      amountDue,
      currency: String(raw.c || 'INR').toUpperCase().slice(0, 4),
      dueDate: String(raw.d || '').slice(0, 10),
      clientName: String(raw.cl || '').slice(0, 50),
      payLink: String(raw.l || '').slice(0, 180),
    };
  } catch {
    return null;
  }
}

export function buildStatelessPayUrl(doc, client, business) {
  const totals = computeDocumentTotals(doc);
  const amountDue = doc.type === 'quote' ? totals.total : totals.balanceDue > 0 ? totals.balanceDue : totals.total;
  const token = encodePayPayload({
    businessName: business?.name || business?.ownerName || 'BillCraft',
    upiId: business?.upiId || '',
    invoiceNumber: doc.number || '',
    amountDue,
    currency: doc.currency || business?.defaultCurrency || 'INR',
    dueDate: doc.dueDate || '',
    clientName: client?.name || '',
    payLink: doc.payLink || business?.paymentLink || '',
  });
  const base =
    typeof window !== 'undefined' && /^https?:\/\//.test(window.location.origin)
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://cyphernest-coder.github.io/BillCraft/';
  return `${base}?pay=${token}`;
}
