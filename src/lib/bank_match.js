import { buildCsv, computeDocumentTotals, getEffectiveStatus, parseCsv, round2, todayIso } from './format.js';

/**
 * Pure client-side Bank Statement CSV parser & smart deposit-to-invoice matcher.
 * Supports HDFC, ICICI, SBI, Axis, Kotak, and generic bank exports (zero backend).
 * Never marks any invoice Paid automatically — user reviews and confirms every match.
 */

export function getSampleBankStatementCsv() {
  return buildCsv(
    ['Date', 'Description', 'Ref / UTR', 'Debit', 'Credit'],
    [
      [todayIso(), 'UPI/CR/432198765432/KIRAN GROWTH INV-2026-002', 'UTR432198765432', '', '59000.00'],
      [todayIso(), 'NEFT CR-HDFC0001234-AWS HOSTING REFUND', 'NEFT99881122', '', '2450.00'],
      [todayIso(), 'UPI/DR/FIGMA SUBSCRIPTION', 'DR882100', '1200.00', ''],
    ],
  );
}

function norm(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findCol(headers, aliases) {
  const n = headers.map(norm);
  for (const a of aliases) {
    const idx = n.indexOf(norm(a));
    if (idx >= 0) return idx;
  }
  for (const a of aliases) {
    const target = norm(a);
    const idx = n.findIndex((h) => h.includes(target));
    if (idx >= 0) return idx;
  }
  return -1;
}

function parseAmount(raw) {
  const clean = String(raw || '')
    .replace(/[₹$€£,\s]/g, '')
    .trim();
  if (!clean) return 0;
  const num = Number(clean);
  return Number.isFinite(num) ? round2(Math.abs(num)) : 0;
}

function normalizeBankDate(raw) {
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (m) {
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${yyyy}-${mm}-${dd}`;
  }
  return todayIso();
}

export function parseBankStatementCsv(csvText) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one transaction row.', transactions: [] };
  }
  // Find actual header line (some Indian bank CSVs prepend 1-2 account metadata lines)
  let headerIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const joined = rows[i].map(norm).join(' ');
    if (joined.includes('date') && (joined.includes('credit') || joined.includes('deposit') || joined.includes('amount') || joined.includes('narration') || joined.includes('desc'))) {
      headerIdx = i;
      break;
    }
  }

  const headers = rows[headerIdx];
  const iDate = findCol(headers, ['date', 'txndate', 'valuedate', 'transactiondate']);
  const iDesc = findCol(headers, ['description', 'narration', 'particulars', 'remarks', 'details']);
  const iRef = findCol(headers, ['refutr', 'utr', 'refno', 'chqrefno', 'reference', 'cheque']);
  const iCredit = findCol(headers, ['credit', 'deposit', 'depositamt', 'cramt', 'creditamount']);
  const iDebit = findCol(headers, ['debit', 'withdrawal', 'withdrawalamt', 'dramt', 'debitamount']);
  const iAmount = findCol(headers, ['amount', 'txnamount']);
  const iType = findCol(headers, ['type', 'drcr', 'crdr']);

  if (iCredit < 0 && iAmount < 0) {
    return { ok: false, error: 'Could not detect Credit / Deposit or Amount column in CSV header.', transactions: [] };
  }

  const transactions = [];
  for (let r = headerIdx + 1; r < rows.length; r++) {
    const line = rows[r];
    let credit = 0;
    if (iCredit >= 0) {
      credit = parseAmount(line[iCredit]);
    } else if (iAmount >= 0) {
      const amtRaw = String(line[iAmount] || '').trim();
      const typeRaw = iType >= 0 ? String(line[iType] || '').toUpperCase() : '';
      if (typeRaw.includes('CR') || (!typeRaw && !amtRaw.startsWith('-'))) {
        credit = parseAmount(amtRaw);
      }
    }
    const debit = iDebit >= 0 ? parseAmount(line[iDebit]) : 0;
    if (credit <= 0 || debit > credit) continue;

    transactions.push({
      id: `btxn_${r}`,
      date: iDate >= 0 ? normalizeBankDate(line[iDate]) : todayIso(),
      description: iDesc >= 0 ? String(line[iDesc] || '').trim() : '',
      ref: iRef >= 0 ? String(line[iRef] || '').trim() : '',
      amount: credit,
    });
  }

  return { ok: true, transactions };
}

/**
 * Matches bank credit transactions against open (non-void, non-paid) invoices.
 * Returns each transaction annotated with ranked match candidate + confidence reason.
 */
export function matchDepositsToInvoices(transactions, documents = [], clients = []) {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const openInvoices = (documents || [])
    .filter((d) => ['invoice', 'debit_note'].includes(d.type))
    .map((d) => ({ doc: d, totals: computeDocumentTotals(d), status: getEffectiveStatus(d), client: clientMap.get(d.clientId) || d.clientSnapshot }))
    .filter((x) => !['void', 'paid'].includes(x.status) && x.totals.balanceDue > 0.01);

  return transactions.map((txn) => {
    const descNorm = norm(txn.description + ' ' + txn.ref);
    let best = null;
    let bestScore = 0;
    const reasons = [];

    for (const inv of openInvoices) {
      let score = 0;
      const rList = [];
      const invNumNorm = norm(inv.doc.number);
      const clientNameNorm = norm(inv.client?.name || '');

      if (invNumNorm && invNumNorm.length >= 4 && descNorm.includes(invNumNorm)) {
        score += 60;
        rList.push('Invoice # matched');
      }
      if (Math.abs(txn.amount - inv.totals.balanceDue) <= 1.0) {
        score += 45;
        rList.push('Exact balance due');
      } else if (Math.abs(txn.amount - inv.totals.total) <= 1.0) {
        score += 30;
        rList.push('Exact invoice total');
      }
      if (clientNameNorm && clientNameNorm.length >= 4) {
        const firstWord = norm((inv.client?.name || '').split(/\s+/)[0]);
        if (descNorm.includes(clientNameNorm)) {
          score += 25;
          rList.push('Client name matched');
        } else if (firstWord.length >= 4 && descNorm.includes(firstWord)) {
          score += 12;
          rList.push('Client keyword matched');
        }
      }

      if (score > bestScore) {
        bestScore = score;
        best = inv;
        reasons.length = 0;
        reasons.push(...rList);
      }
    }

    const confidence = bestScore >= 60 ? 'high' : bestScore >= 40 ? 'medium' : 'none';
    return {
      ...txn,
      match: best && confidence !== 'none'
        ? {
            docId: best.doc.id,
            docNumber: best.doc.number,
            clientName: best.client?.name || '—',
            balanceDue: best.totals.balanceDue,
            currency: best.doc.currency || 'INR',
            confidence,
            score: bestScore,
            reasons,
          }
        : null,
    };
  });
}
