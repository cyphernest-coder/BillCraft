import { APP_CONFIG } from '../config/pricing.js';

/**
 * Strict HTML escaping for preventing XSS in template literals.
 */
export function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Allow only safe http(s), mailto, tel, or data:image URLs (for logos/payment links).
 */
export function safeUrl(url, allowDataImage = false) {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(raw)) {
    return raw;
  }
  try {
    const parsed = new URL(raw);
    if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Safe CSV cell formatting that also mitigates spreadsheet formula injection.
 */
export function csvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(csvCell).join(','));
  }
  return lines.join('\r\n');
}

export function round2(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  const sign = v < 0 ? -1 : 1;
  const abs = Math.abs(v);
  // Shift via exponential notation to avoid binary float errors like 1.005 * 100 === 100.49999999999999
  const rounded = Number(`${Math.round(Number(`${abs}e2`))}e-2`);
  const result = Number.isFinite(rounded) ? sign * rounded : sign * Math.round((abs + 1e-9) * 100) / 100;
  return result === 0 ? 0 : result;
}

export function getCurrencyMeta(code = 'INR') {
  return APP_CONFIG.currencies[code] || APP_CONFIG.currencies.INR;
}

export function formatMoney(amount, currencyCode = 'INR', opts = {}) {
  const meta = getCurrencyMeta(currencyCode);
  const num = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const maxFrac = opts.decimals ?? 2;
  const minFrac = opts.compact ? (Math.abs(num % 1) < 0.005 ? 0 : 2) : maxFrac;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    }).format(num);
  } catch {
    return `${meta.symbol}${num.toFixed(minFrac)}`;
  }
}

export function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDaysIso(isoDate, days) {
  const base = parseIsoDate(isoDate) || new Date();
  base.setDate(base.getDate() + Number(days || 0));
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addIntervalIso(isoDate, interval = 'monthly') {
  const base = parseIsoDate(isoDate) || new Date();
  if (interval === 'weekly') {
    base.setDate(base.getDate() + 7);
  } else if (interval === 'quarterly') {
    base.setMonth(base.getMonth() + 3);
  } else if (interval === 'yearly') {
    base.setFullYear(base.getFullYear() + 1);
  } else {
    base.setMonth(base.getMonth() + 1);
  }
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseIsoDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

export function formatDate(isoDate) {
  const d = parseIsoDate(isoDate);
  if (!d) return '—';
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function daysUntil(isoDate, refIso = todayIso()) {
  const target = parseIsoDate(isoDate);
  const ref = parseIsoDate(refIso);
  if (!target || !ref) return 0;
  return Math.round((target.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
}

export function monthKey(isoDate) {
  return String(isoDate || '').slice(0, 7);
}

/**
 * Parses an RFC-4180 CSV string into an array of row arrays (handles quoted fields,
 * escaped quotes, commas inside quotes, and CRLF/LF newlines).
 */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const src = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => String(c || '').trim() !== ''));
}

/**
 * Computes complete financial breakdown for an invoice, quote, proforma,
 * credit note, debit note, or delivery challan.
 *
 * Tax modes:
 * - 'none': no tax
 * - 'flat': single Tax/VAT rate applied after discount (or per line item if specified)
 * - 'gst_intra': India GST split equally into CGST (rate/2) + SGST (rate/2)
 * - 'gst_inter': India IGST (full rate)
 *
 * Supports:
 * - pricingMode: 'exclusive' (default) | 'inclusive' (tax extracted from item rate)
 * - rcm: boolean (Reverse Charge Mechanism — GST shown for reference, excluded from payable total)
 * - shippingCharge: number (added before round-off)
 * - roundOffEnabled: boolean (rounds grand total to nearest whole unit)
 * - payments[].tdsAmount / tdsRate: tracks Gross Settled vs Net Cash Received vs TDS Receivable
 */
export function computeDocumentTotals(doc) {
  const items = Array.isArray(doc?.items) ? doc.items : [];
  let subtotal = 0;
  let itemDiscountTotal = 0;
  let hasLineTax = false;
  const fallbackRate = Math.max(0, Number(doc?.taxRate) || 0);
  const taxMode = doc?.taxMode || 'gst_intra';
  const pricingMode = doc?.pricingMode === 'inclusive' ? 'inclusive' : 'exclusive';
  const rcm = Boolean(doc?.rcm) && taxMode !== 'none';
  const shippingCharge = round2(Math.max(0, Number(doc?.shippingCharge) || 0));
  const roundOffEnabled = Boolean(doc?.roundOffEnabled);

  const computedItems = items.map((item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const itemTaxRate = item.taxRate === '' || item.taxRate == null ? null : Math.max(0, Number(item.taxRate) || 0);
    if (taxMode !== 'none' && itemTaxRate !== null) {
      hasLineTax = true;
    }
    const effectiveRate = taxMode === 'none' ? 0 : itemTaxRate !== null ? itemTaxRate : fallbackRate;
    const rawGross = round2(qty * rate);
    const discPct = Math.min(100, Math.max(0, Number(item.discountPct) || 0));
    const rawDiscAmt = round2(rawGross * (discPct / 100));
    const rawNet = round2(rawGross - rawDiscAmt);

    // If tax-inclusive, extract the pre-tax base so GST lines always add up cleanly
    const divisor = pricingMode === 'inclusive' && effectiveRate > 0 ? 1 + effectiveRate / 100 : 1;
    const gross = divisor > 1 ? round2(rawGross / divisor) : rawGross;
    const discAmt = divisor > 1 ? round2(rawDiscAmt / divisor) : rawDiscAmt;
    const net = divisor > 1 ? round2(rawNet / divisor) : rawNet;

    subtotal += gross;
    itemDiscountTotal += discAmt;
    return {
      ...item,
      qty,
      rate,
      gross,
      discountPct: discPct,
      discountAmt: discAmt,
      net,
      rawNet,
      explicitTaxRate: itemTaxRate,
      effectiveTaxRate: effectiveRate,
    };
  });

  subtotal = round2(subtotal);
  itemDiscountTotal = round2(itemDiscountTotal);
  const afterItemDiscount = round2(Math.max(0, subtotal - itemDiscountTotal));

  const docDiscountType = doc?.discountType === 'fixed' ? 'fixed' : 'percent';
  const docDiscountVal = Math.max(0, Number(doc?.discountValue) || 0);
  const docDiscountAmt =
    docDiscountType === 'fixed'
      ? round2(Math.min(afterItemDiscount, docDiscountVal))
      : round2(afterItemDiscount * (Math.min(100, docDiscountVal) / 100));

  const taxableAmount = round2(Math.max(0, afterItemDiscount - docDiscountAmt));
  const discountRatio = afterItemDiscount > 0 ? taxableAmount / afterItemDiscount : 1;

  let taxTotal = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  let taxLines = [];

  if (taxMode !== 'none') {
    if (hasLineTax || pricingMode === 'inclusive') {
      // Proportional invoice discount distributed across lines for accurate mixed-slab GST
      taxTotal = round2(
        computedItems.reduce((sum, it) => {
          const lineTaxable = round2(it.net * discountRatio);
          const effectiveRate = it.explicitTaxRate !== null ? it.explicitTaxRate : fallbackRate;
          const lineTax = round2(lineTaxable * (effectiveRate / 100));
          it.itemTaxAmt = lineTax;
          it.lineTaxable = lineTaxable;
          it.effectiveTaxRate = effectiveRate;
          return sum + lineTax;
        }, 0),
      );
    } else if (fallbackRate > 0) {
      taxTotal = round2(taxableAmount * (fallbackRate / 100));
      computedItems.forEach((it) => {
        const lineTaxable = round2(it.net * discountRatio);
        it.lineTaxable = lineTaxable;
        it.effectiveTaxRate = fallbackRate;
        it.itemTaxAmt = round2(lineTaxable * (fallbackRate / 100));
      });
    } else {
      computedItems.forEach((it) => {
        it.lineTaxable = round2(it.net * discountRatio);
        it.effectiveTaxRate = 0;
        it.itemTaxAmt = 0;
      });
    }

    if (taxTotal > 0 || (!hasLineTax && fallbackRate > 0)) {
      if (taxMode === 'gst_intra') {
        cgst = round2(taxTotal / 2);
        sgst = round2(taxTotal - cgst);
        const halfRate = round2(fallbackRate / 2);
        taxLines = [
          { label: hasLineTax ? 'CGST' : `CGST (${halfRate}%)`, amount: cgst },
          { label: hasLineTax ? 'SGST' : `SGST (${halfRate}%)`, amount: sgst },
        ];
      } else if (taxMode === 'gst_inter') {
        igst = taxTotal;
        taxLines = [
          { label: hasLineTax ? 'IGST' : `IGST (${fallbackRate}%)`, amount: igst },
        ];
      } else {
        const labelBase = (doc?.taxLabel || 'Tax').trim() || 'Tax';
        taxLines = [
          { label: hasLineTax ? labelBase : `${labelBase} (${fallbackRate}%)`, amount: taxTotal },
        ];
      }
    }
  } else {
    computedItems.forEach((it) => {
      it.lineTaxable = round2(it.net * discountRatio);
      it.effectiveTaxRate = 0;
      it.itemTaxAmt = 0;
    });
  }

  // Under Reverse Charge Mechanism (RCM), the recipient pays GST directly to the government,
  // so tax is reported on the invoice but excluded from the supplier's payable total.
  const payableTax = rcm ? 0 : taxTotal;
  const preRoundTotal = round2(taxableAmount + payableTax + shippingCharge);
  const roundedTotal = roundOffEnabled ? Math.round(preRoundTotal) : preRoundTotal;
  const roundOffAmt = round2(roundedTotal - preRoundTotal);
  const total = round2(roundedTotal);

  const payments = Array.isArray(doc?.payments) ? doc.payments : [];
  const tdsTotal = round2(payments.reduce((sum, p) => sum + Math.max(0, Number(p.tdsAmount) || 0), 0));
  const netCashPaid = round2(payments.reduce((sum, p) => sum + Math.max(0, Number(p.amount) || 0), 0));
  const amountPaid = round2(netCashPaid + tdsTotal);
  const balanceDue = round2(Math.max(0, total - amountPaid));

  return {
    items: computedItems,
    subtotal,
    itemDiscountTotal,
    docDiscountAmt,
    totalDiscount: round2(itemDiscountTotal + docDiscountAmt),
    taxableAmount,
    taxTotal,
    payableTax,
    rcm,
    pricingMode,
    shippingCharge,
    roundOffEnabled,
    roundOffAmt,
    cgst,
    sgst,
    igst,
    hasLineTax,
    taxLines,
    preRoundTotal,
    total,
    tdsTotal,
    netCashPaid,
    amountPaid,
    balanceDue,
  };
}

/**
 * Determines effective display status for a document (auto-detecting void & overdue invoices).
 */
export function getEffectiveStatus(doc, refIso = todayIso()) {
  if (!doc) return 'draft';
  if (doc.status === 'void') return 'void';
  if (['quote', 'challan', 'proforma'].includes(doc.type)) {
    return doc.status || 'draft';
  }
  const totals = computeDocumentTotals(doc);
  if (doc.status === 'paid' || (totals.total > 0 && totals.balanceDue <= 0.005)) {
    return 'paid';
  }
  if (doc.status === 'draft') {
    return 'draft';
  }
  if (doc.type === 'credit_note' || doc.type === 'debit_note') {
    return doc.status || 'issued';
  }
  if (doc.dueDate && daysUntil(doc.dueDate, refIso) < 0) {
    return 'overdue';
  }
  if (totals.amountPaid > 0 && totals.balanceDue > 0) {
    return 'partial';
  }
  return doc.status || 'sent';
}

export function getIndianFY(isoDate = todayIso()) {
  const d = parseIsoDate(isoDate) || new Date();
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const startYear = m >= 4 ? y : y - 1;
  return `FY ${startYear}-${String(startYear + 1).slice(-2)}`;
}

export function getIndianFYShort(isoDate = todayIso()) {
  const d = parseIsoDate(isoDate) || new Date();
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const startYear = m >= 4 ? y : y - 1;
  return `${String(startYear).slice(-2)}-${String(startYear + 1).slice(-2)}`;
}

/**
 * GSTR-1 return period code in MMYYYY format (e.g. "122026").
 */
export function getGstr1Period(isoDate = todayIso()) {
  const d = parseIsoDate(isoDate) || new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}`;
}

export function getIndianQuarter(isoDate = todayIso()) {
  const d = parseIsoDate(isoDate) || new Date();
  const m = d.getMonth() + 1;
  if (m >= 4 && m <= 6) return 'Q1 (Apr-Jun)';
  if (m >= 7 && m <= 9) return 'Q2 (Jul-Sep)';
  if (m >= 10 && m <= 12) return 'Q3 (Oct-Dec)';
  return 'Q4 (Jan-Mar)';
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function underThousand(n) {
  let out = '';
  if (n >= 100) {
    out += `${ONES[Math.floor(n / 100)]} Hundred`;
    n %= 100;
    if (n > 0) out += ' ';
  }
  if (n >= 20) {
    out += TENS[Math.floor(n / 10)];
    if (n % 10 > 0) out += ` ${ONES[n % 10]}`;
  } else if (n > 0) {
    out += ONES[n];
  }
  return out;
}

function intToWordsWestern(n) {
  if (n === 0) return 'Zero';
  const scales = ['', 'Thousand', 'Million', 'Billion'];
  const parts = [];
  let i = 0;
  let num = Math.floor(n);
  while (num > 0 && i < scales.length) {
    const chunk = num % 1000;
    if (chunk > 0) {
      parts.unshift(`${underThousand(chunk)}${scales[i] ? ' ' + scales[i] : ''}`);
    }
    num = Math.floor(num / 1000);
    i++;
  }
  return parts.join(' ').trim();
}

function intToWordsIndian(n) {
  if (n === 0) return 'Zero';
  let num = Math.floor(n);
  const parts = [];
  const crore = Math.floor(num / 10000000);
  if (crore > 0) {
    parts.push(`${intToWordsIndian(crore)} Crore`);
    num %= 10000000;
  }
  const lakh = Math.floor(num / 100000);
  if (lakh > 0) {
    parts.push(`${underThousand(lakh)} Lakh`);
    num %= 100000;
  }
  const thousand = Math.floor(num / 1000);
  if (thousand > 0) {
    parts.push(`${underThousand(thousand)} Thousand`);
    num %= 1000;
  }
  if (num > 0) {
    parts.push(underThousand(num));
  }
  return parts.join(' ').trim();
}

const CURRENCY_UNITS = {
  USD: ['Dollar', 'Dollars', 'Cent', 'Cents'],
  INR: ['Rupee', 'Rupees', 'Paise', 'Paise'],
  EUR: ['Euro', 'Euros', 'Cent', 'Cents'],
  GBP: ['Pound', 'Pounds', 'Pence', 'Pence'],
  AUD: ['Australian Dollar', 'Australian Dollars', 'Cent', 'Cents'],
  CAD: ['Canadian Dollar', 'Canadian Dollars', 'Cent', 'Cents'],
};

export function amountInWords(amount, currencyCode = 'USD') {
  const meta = getCurrencyMeta(currencyCode);
  const abs = Math.max(0, round2(Number(amount) || 0));
  const whole = Math.floor(abs);
  const frac = Math.round((abs - whole) * 100);
  const [unitS, unitP, subS, subP] = CURRENCY_UNITS[meta.code] || ['Unit', 'Units', 'Cent', 'Cents'];
  const convert = meta.numbering === 'indian' ? intToWordsIndian : intToWordsWestern;
  let text = `${convert(whole)} ${whole === 1 ? unitS : unitP}`;
  if (frac > 0) {
    text += ` and ${convert(frac)} ${frac === 1 ? subS : subP}`;
  }
  return `${text} Only`;
}

/**
 * Generates a real standard UPI payment URI (compatible with GPay, PhonePe, Paytm, BHIM).
 */
export function buildUpiUri({ upiId, payeeName, amount, note, ref }) {
  const cleanId = String(upiId || '').trim();
  if (!cleanId || !cleanId.includes('@')) return '';
  const params = new URLSearchParams();
  params.set('pa', cleanId);
  if (payeeName) params.set('pn', String(payeeName).trim().slice(0, 50));
  const amt = round2(amount);
  if (amt > 0) params.set('am', amt.toFixed(2));
  params.set('cu', 'INR');
  if (note) params.set('tn', String(note).trim().slice(0, 50));
  if (ref) params.set('tr', String(ref).trim().slice(0, 35));
  return `upi://pay?${params.toString()}`;
}

export function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function debounce(fn, wait = 180) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}
