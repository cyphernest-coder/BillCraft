import { computeDocumentTotals, formatMoney, getEffectiveStatus, getIndianFY, monthKey, round2, todayIso } from './format.js';

/**
 * Privacy-first, 100% local deterministic AI Business Assistant.
 * Computes exact figures directly from the active business workspace —
 * never hallucinates numbers, never sends financial records to external servers,
 * and always discloses the date range, formula, and matching record links.
 */

export const QUICK_QUESTIONS = [
  'How much revenue did I generate this month?',
  'What is my net profit?',
  'Which invoices are overdue?',
  'Which customers owe me money?',
  'How much GST have I collected?',
  'Which products sell the most?',
  'What are my biggest expenses?',
  'Compare this month to last month',
  'What is my TDS receivable?',
  'Are any items low in stock?',
];

function prevMonthKey(refIso = todayIso()) {
  const [y, m] = refIso.slice(0, 7).split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function answerBusinessQuestion(question, state) {
  const q = String(question || '').trim().toLowerCase();
  const cur = state.business?.defaultCurrency || 'INR';
  const today = todayIso();
  const curM = monthKey(today);
  const lastM = prevMonthKey(today);
  const curFy = getIndianFY(today);

  const validInvoices = (state.documents || []).filter(
    (d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur,
  );
  const creditNotes = (state.documents || []).filter(
    (d) => d.type === 'credit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur,
  );
  const debitNotes = (state.documents || []).filter(
    (d) => d.type === 'debit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur,
  );
  const expenses = (state.expenses || []).filter((e) => (e.currency || cur) === cur);
  const purchases = (state.purchases || []).filter((p) => (p.currency || cur) === cur);
  const clientsMap = new Map((state.clients || []).map((c) => [c.id, c]));

  const invoiceTotals = validInvoices.map((d) => ({ doc: d, t: computeDocumentTotals(d), st: getEffectiveStatus(d) }));
  const cnTotal = round2(creditNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0));
  const dnTotal = round2(debitNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0));

  const sumCashForMonth = (mk) => {
    let sum = 0;
    for (const { doc, t } of invoiceTotals) {
      for (const p of doc.payments || []) {
        if (monthKey(p.date) === mk) sum += Number(p.amount || 0);
      }
      if (!doc.payments?.length && doc.status === 'paid' && monthKey(doc.issueDate) === mk) sum += t.total;
    }
    return round2(sum);
  };

  const sumTotalCash = () =>
    round2(
      invoiceTotals.reduce((s, { doc, t }) => {
        if (doc.payments?.length) return s + t.netCashPaid;
        if (doc.status === 'paid') return s + t.total;
        return s;
      }, 0),
    );

  const sumBilledForMonth = (mk) =>
    round2(invoiceTotals.filter((x) => monthKey(x.doc.issueDate) === mk).reduce((s, x) => s + x.t.total, 0));

  // 1. Overdue
  if (q.includes('overdue') || q.includes('late') || q.includes('follow up') || q.includes('followup')) {
    const overdue = invoiceTotals.filter((x) => x.st === 'overdue').sort((a, b) => b.t.balanceDue - a.t.balanceDue);
    const total = round2(overdue.reduce((s, x) => s + x.t.balanceDue, 0));
    if (!overdue.length) {
      return {
        title: 'No overdue invoices right now',
        answer: `Great news — there are 0 overdue ${cur} invoices as of ${today}.`,
        range: `As of ${today}`,
        formula: 'Non-void invoices where status ≠ paid/draft and dueDate < today',
        links: [{ label: 'View Invoices', href: '#/documents' }],
      };
    }
    return {
      title: `${overdue.length} overdue invoice(s) totaling ${formatMoney(total, cur)}`,
      answer: overdue
        .slice(0, 6)
        .map((x) => `• ${x.doc.number} (${clientsMap.get(x.doc.clientId)?.name || x.doc.clientSnapshot?.name || 'Client'}) — ${formatMoney(x.t.balanceDue, cur)} due ${x.doc.dueDate}`)
        .join('\n'),
      range: `As of ${today}`,
      formula: 'Sum of balanceDue for non-void invoices with dueDate < today',
      links: overdue.slice(0, 5).map((x) => ({ label: `Open ${x.doc.number}`, href: `#/builder?id=${encodeURIComponent(x.doc.id)}` })),
    };
  }

  // 2. Who owes money / Outstanding
  if (q.includes('owe') || q.includes('outstanding') || q.includes('pending') || (q.includes('receivable') && !q.includes('tds'))) {
    const byClient = new Map();
    for (const x of invoiceTotals) {
      if (x.t.balanceDue > 0 && x.st !== 'draft') {
        const name = clientsMap.get(x.doc.clientId)?.name || x.doc.clientSnapshot?.name || 'Unassigned Client';
        byClient.set(name, round2((byClient.get(name) || 0) + x.t.balanceDue));
      }
    }
    const list = [...byClient.entries()].sort((a, b) => b[1] - a[1]);
    const total = round2(list.reduce((s, [, v]) => s + v, 0));
    return {
      title: list.length ? `Outstanding receivables: ${formatMoney(total, cur)}` : 'All issued invoices are paid!',
      answer: list.length
        ? list.slice(0, 8).map(([n, v]) => `• ${n}: ${formatMoney(v, cur)}`).join('\n')
        : 'No unpaid sent/partial/overdue balances found.',
      range: `All time (${cur})`,
      formula: 'Sum of (total − cash paid − TDS deducted) across non-draft, non-void invoices',
      links: [{ label: 'Customers CRM', href: '#/clients' }, { label: 'Payments Ledger', href: '#/payments' }],
    };
  }

  // 3. TDS Receivable
  if (q.includes('tds')) {
    const tds = round2(invoiceTotals.reduce((s, x) => s + x.t.tdsTotal, 0));
    const cash = sumTotalCash();
    return {
      title: `TDS Receivable: ${formatMoney(tds, cur)}`,
      answer: `Across your ${cur} invoices, you recorded ${formatMoney(cash, cur)} in net cash received and ${formatMoney(tds, cur)} deducted as TDS (claimable against Form 26AS / AIS).`,
      range: `All time (${cur})`,
      formula: 'Sum of payments[].tdsAmount across non-void invoices',
      links: [{ label: 'Open Payments Ledger', href: '#/payments' }],
    };
  }

  // 4. Low stock / inventory
  if (q.includes('stock') || q.includes('inventory')) {
    const products = (state.catalog || []).filter((i) => i.itemType === 'product');
    const low = products.filter((p) => Number(p.stockQty || 0) <= Number(p.minStock || 0));
    const val = round2(products.filter((p) => (p.currency || cur) === cur).reduce((s, p) => s + Number(p.stockQty || 0) * Number(p.purchasePrice || p.rate || 0), 0));
    return {
      title: low.length ? `${low.length} product(s) at or below min stock` : `All ${products.length} tracked products are stocked`,
      answer: low.length
        ? low.slice(0, 8).map((p) => `• ${p.name}: ${p.stockQty || 0} ${p.unit || 'pcs'} left (min ${p.minStock || 0})`).join('\n')
        : `Total estimated inventory valuation (${cur}): ${formatMoney(val, cur)}.`,
      range: `Current snapshot`,
      formula: 'Products where stockQty ≤ minStock; valuation = Σ(stockQty × purchasePrice || rate)',
      links: [{ label: 'Products & Inventory', href: '#/catalog' }],
    };
  }

  // 5. GST collected / tax (excludes RCM where recipient pays GST directly)
  if (q.includes('gst') || q.includes('tax') || q.includes('gstr')) {
    const nonRcm = invoiceTotals.filter((x) => !x.t.rcm);
    const rcmTax = round2(invoiceTotals.filter((x) => x.t.rcm).reduce((s, x) => s + x.t.taxTotal, 0));
    const cgst = round2(nonRcm.reduce((s, x) => s + x.t.cgst, 0));
    const sgst = round2(nonRcm.reduce((s, x) => s + x.t.sgst, 0));
    const igst = round2(nonRcm.reduce((s, x) => s + x.t.igst, 0));
    const cnTax = round2(creditNotes.map(computeDocumentTotals).filter((t) => !t.rcm).reduce((s, t) => s + t.taxTotal, 0));
    const dnTax = round2(debitNotes.map(computeDocumentTotals).filter((t) => !t.rcm).reduce((s, t) => s + t.taxTotal, 0));
    const itc = round2(purchases.reduce((s, p) => s + Number(p.taxAmount || 0), 0));
    const netOut = round2(cgst + sgst + igst - cnTax + dnTax);
    const estPayable = round2(Math.max(0, netOut - itc));
    return {
      title: `Output GST: ${formatMoney(netOut, cur)} · Est. Net Payable: ${formatMoney(estPayable, cur)}`,
      answer: `• CGST: ${formatMoney(cgst, cur)}\n• SGST: ${formatMoney(sgst, cur)}\n• IGST: ${formatMoney(igst, cur)}\n• Credit/Debit Note Adj.: ${formatMoney(dnTax - cnTax, cur)}${rcmTax > 0 ? `\n• RCM Tax (paid by recipient, excl.): ${formatMoney(rcmTax, cur)}` : ''}\n• Input Tax Credit (Purchases): ${formatMoney(itc, cur)}\n\nNote: Prepare & verify with your CA before filing on gst.gov.in.`,
      range: `All non-void ${cur} invoices & notes`,
      formula: '(Outward non-RCM GST − Credit Note GST + Debit Note GST) − Purchase Input GST',
      links: [{ label: 'Open GST & Tax Center', href: '#/gst-report' }],
    };
  }

  // 6. Best-selling products / services
  if (q.includes('product') || q.includes('service') || q.includes('best') || q.includes('top item') || q.includes('sell')) {
    const map = new Map();
    for (const { t } of invoiceTotals) {
      for (const it of t.items) {
        const key = (it.description || 'Untitled Item').trim();
        const prev = map.get(key) || { qty: 0, revenue: 0 };
        prev.qty = round2(prev.qty + Number(it.qty || 0));
        prev.revenue = round2(prev.revenue + Number(it.net || 0));
        map.set(key, prev);
      }
    }
    const sorted = [...map.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
    return {
      title: sorted.length ? `Top item: ${sorted[0][0]}` : 'No line-item sales yet',
      answer: sorted.length
        ? sorted.slice(0, 6).map(([name, v]) => `• ${name} — ${formatMoney(v.revenue, cur)} (${v.qty} sold)`).join('\n')
        : 'Create and save invoices to track best-selling products and services.',
      range: `All non-void ${cur} invoices`,
      formula: 'Sum of net pre-tax line totals grouped by item description',
      links: [{ label: 'Reports & Analytics', href: '#/reports' }],
    };
  }

  // 7. Biggest expenses
  if (q.includes('expense') || q.includes('spend') || q.includes('cost')) {
    const byCat = new Map();
    for (const e of expenses) {
      byCat.set(e.category || 'Other', round2((byCat.get(e.category || 'Other') || 0) + Number(e.amount || 0)));
    }
    const list = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
    const expTotal = round2(expenses.reduce((s, e) => s + Number(e.amount || 0), 0));
    const purTotal = round2(purchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
    return {
      title: `Total expenses: ${formatMoney(expTotal, cur)} (+ ${formatMoney(purTotal, cur)} purchases)`,
      answer: list.length
        ? list.slice(0, 6).map(([c, v]) => `• ${c}: ${formatMoney(v, cur)}`).join('\n')
        : 'No expenses recorded yet.',
      range: `All time (${cur})`,
      formula: 'Expenses grouped by category (supplier purchases tracked separately)',
      links: [{ label: 'Expenses Ledger', href: '#/expenses' }, { label: 'Suppliers & Purchases', href: '#/suppliers' }],
    };
  }

  // 8. Compare this month vs last month
  if (q.includes('compare') || q.includes('last month') || q.includes('growth') || q.includes('trend')) {
    const thisCash = sumCashForMonth(curM);
    const lastCash = sumCashForMonth(lastM);
    const thisBill = sumBilledForMonth(curM);
    const lastBill = sumBilledForMonth(lastM);
    const diff = round2(thisCash - lastCash);
    const pct = lastCash > 0 ? `${diff >= 0 ? '+' : ''}${Math.round((diff / lastCash) * 100)}%` : 'N/A (no prior month cash)';
    return {
      title: `Cash Collected: ${curM} vs ${lastM}`,
      answer: `• ${curM}: ${formatMoney(thisCash, cur)} collected (${formatMoney(thisBill, cur)} billed)\n• ${lastM}: ${formatMoney(lastCash, cur)} collected (${formatMoney(lastBill, cur)} billed)\n• Change: ${formatMoney(diff, cur)} (${pct})`,
      range: `${lastM} to ${curM}`,
      formula: 'Sum of payment amounts recorded in each YYYY-MM month',
      links: [{ label: 'Dashboard', href: '#/dashboard' }, { label: 'Reports & Analytics', href: '#/reports' }],
    };
  }

  // 9. Net Profit
  if (q.includes('profit') || q.includes('margin') || q.includes('p&l')) {
    const collected = sumTotalCash();
    const tds = round2(invoiceTotals.reduce((s, x) => s + x.t.tdsTotal, 0));
    const billed = round2(invoiceTotals.reduce((s, x) => s + x.t.total, 0) - cnTotal + dnTotal);
    const exp = round2(expenses.reduce((s, e) => s + Number(e.amount || 0), 0));
    const pur = round2(purchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
    const cashProfit = round2(collected - exp - pur);
    const accrualProfit = round2(billed - exp - pur);
    return {
      title: `Cash Net Profit: ${formatMoney(cashProfit, cur)}`,
      answer: `• Cash Collected: ${formatMoney(collected, cur)} (TDS withheld: ${formatMoney(tds, cur)})\n• Net Billed (after CN/DN): ${formatMoney(billed, cur)}\n• Expenses: ${formatMoney(exp, cur)} · Purchases: ${formatMoney(pur, cur)}\n• Cash Profit: ${formatMoney(cashProfit, cur)}\n• Accrual Profit (billed basis): ${formatMoney(accrualProfit, cur)}`,
      range: `All time (${cur})`,
      formula: 'Cash Profit = Cash Collected − Expenses − Purchases',
      links: [{ label: 'Profit & Loss Report', href: '#/reports' }, { label: 'Expenses', href: '#/expenses' }],
    };
  }

  // 10. Default / Revenue
  const thisMonthBilled = sumBilledForMonth(curM);
  const thisMonthCash = sumCashForMonth(curM);
  const totalBilled = round2(invoiceTotals.reduce((s, x) => s + x.t.total, 0) - cnTotal + dnTotal);
  const totalCash = sumTotalCash();
  return {
    title: `This month (${curM}): ${formatMoney(thisMonthCash, cur)} collected · ${formatMoney(thisMonthBilled, cur)} billed`,
    answer: `All-time (${curFy} included): ${formatMoney(totalCash, cur)} net cash received across ${invoiceTotals.length} non-void invoice(s) (${formatMoney(totalBilled, cur)} net billed after Credit/Debit Notes).\n\nAsk me about overdue invoices, profit, GST payable, top products, biggest expenses, TDS receivable, low stock, or month-over-month comparison!`,
    range: `Month ${curM} / All time`,
    formula: 'Payments matched by payment date for cash; invoices matched by issueDate for billed',
    links: [{ label: 'Dashboard', href: '#/dashboard' }, { label: 'Reports', href: '#/reports' }],
  };
}
