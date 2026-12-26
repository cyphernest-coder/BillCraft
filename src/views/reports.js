import { buildCsv, computeDocumentTotals, daysUntil, esc, formatMoney, getEffectiveStatus, round2, todayIso } from '../lib/format.js';
import { downloadFile } from '../lib/exports.js';
import { icon } from '../lib/icons.js';
import { getClientById } from '../lib/store.js';

let activeTab = 'pnl'; // 'pnl' | 'aging' | 'customers' | 'products' | 'forecast'

export function renderReportsView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const invoices = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
  const creditNotes = state.documents.filter((d) => d.type === 'credit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
  const debitNotes = state.documents.filter((d) => d.type === 'debit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
  const expenses = (state.expenses || []).filter((e) => (e.currency || cur) === cur);
  const purchases = (state.purchases || []).filter((p) => (p.currency || cur) === cur);

  const billedGross = round2(invoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0));
  const cnTotal = round2(creditNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0));
  const dnTotal = round2(debitNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0));
  const netSales = round2(billedGross - cnTotal + dnTotal);
  const netCash = round2(invoices.reduce((s, d) => s + computeDocumentTotals(d).netCashPaid, 0));
  const tdsTotal = round2(invoices.reduce((s, d) => s + computeDocumentTotals(d).tdsTotal, 0));
  const expTotal = round2(expenses.reduce((s, e) => s + Number(e.amount || 0), 0));
  const purTotal = round2(purchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const cashProfit = round2(netCash - expTotal - purTotal);
  const accrualProfit = round2(netSales - expTotal - purTotal);

  // Aging buckets
  const buckets = { current: 0, d30: 0, d60: 0, d60plus: 0 };
  const unpaidList = [];
  for (const d of invoices) {
    const t = computeDocumentTotals(d);
    const st = getEffectiveStatus(d);
    if (t.balanceDue <= 0.01 || st === 'draft') continue;
    const overdueDays = Math.max(0, -daysUntil(d.dueDate, todayIso()));
    if (overdueDays === 0) buckets.current = round2(buckets.current + t.balanceDue);
    else if (overdueDays <= 30) buckets.d30 = round2(buckets.d30 + t.balanceDue);
    else if (overdueDays <= 60) buckets.d60 = round2(buckets.d60 + t.balanceDue);
    else buckets.d60plus = round2(buckets.d60plus + t.balanceDue);
    unpaidList.push({ doc: d, client: getClientById(d.clientId)?.name || '—', bal: t.balanceDue, overdueDays });
  }
  unpaidList.sort((a, b) => b.overdueDays - a.overdueDays);

  // Customer performance
  const custMap = new Map();
  for (const d of invoices) {
    const name = getClientById(d.clientId)?.name || d.clientSnapshot?.name || 'Unassigned';
    const t = computeDocumentTotals(d);
    const prev = custMap.get(name) || { count: 0, billed: 0, paid: 0, due: 0 };
    prev.count++;
    prev.billed = round2(prev.billed + t.total);
    prev.paid = round2(prev.paid + t.netCashPaid);
    prev.due = round2(prev.due + t.balanceDue);
    custMap.set(name, prev);
  }
  const custRows = [...custMap.entries()].sort((a, b) => b[1].billed - a[1].billed);

  // Product performance
  const prodMap = new Map();
  for (const d of invoices) {
    const t = computeDocumentTotals(d);
    for (const it of t.items) {
      const k = (it.description || 'Untitled Item').trim();
      const prev = prodMap.get(k) || { qty: 0, revenue: 0 };
      prev.qty = round2(prev.qty + Number(it.qty || 0));
      prev.revenue = round2(prev.revenue + Number(it.net || 0));
      prodMap.set(k, prev);
    }
  }
  const prodRows = [...prodMap.entries()].sort((a, b) => b[1].revenue - a[1].revenue);

  // Forecast (estimates clearly labeled)
  const expectedIn = round2(invoices.filter((d) => getEffectiveStatus(d) !== 'draft').reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0));
  const recurringMonthly = round2((state.recurring || []).filter((r) => r.active && (r.currency || cur) === cur).reduce((s, r) => s + Number(r.amount || 0), 0));
  const recurringExpenses = round2(expenses.filter((e) => e.recurring).reduce((s, e) => s + Number(e.amount || 0), 0));
  const estNet30 = round2(expectedIn + recurringMonthly - recurringExpenses);

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Reports & Analytics</h1>
          <p class="bc-page-sub">Live financial reports computed strictly from your local ${esc(cur)} records — P&L, Aging, Top Clients/Items & Cashflow Estimates.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-report-csv">${icon('download', 15)} Export Current CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="print-report">${icon('printer', 15)} Print Report</button>
        </div>
      </div>

      <div class="bc-tabs-row bc-no-print">
        ${[
          ['pnl', 'Profit & Loss'],
          ['aging', `Aging (${unpaidList.length})`],
          ['customers', `Customers (${custRows.length})`],
          ['products', `Products (${prodRows.length})`],
          ['forecast', 'Cashflow Forecast (Est.)'],
        ]
          .map(([k, lbl]) => `<button type="button" class="bc-tab-btn ${activeTab === k ? 'active' : ''}" data-rep-tab="${k}">${esc(lbl)}</button>`)
          .join('')}
      </div>

      ${
        activeTab === 'pnl'
          ? `<div class="bc-kpi-grid">
              <div class="bc-kpi-card"><div class="bc-kpi-label">Net Billed (Accrual)</div><div class="bc-kpi-val">${esc(formatMoney(netSales, cur))}</div><div class="bc-kpi-meta">After CN/DN adjustments</div></div>
              <div class="bc-kpi-card"><div class="bc-kpi-label">Net Cash Collected</div><div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(netCash, cur))}</div><div class="bc-kpi-meta">TDS withheld: ${esc(formatMoney(tdsTotal, cur))}</div></div>
              <div class="bc-kpi-card"><div class="bc-kpi-label">Total Outflows</div><div class="bc-kpi-val">${esc(formatMoney(expTotal + purTotal, cur))}</div><div class="bc-kpi-meta">Exp: ${esc(formatMoney(expTotal, cur))} · Pur: ${esc(formatMoney(purTotal, cur))}</div></div>
              <div class="bc-kpi-card"><div class="bc-kpi-label">Cash Net Profit</div><div class="bc-kpi-val ${cashProfit < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(cashProfit, cur))}</div><div class="bc-kpi-meta">Accrual: ${esc(formatMoney(accrualProfit, cur))}</div></div>
            </div>
            <div class="bc-card">
              <h3>Profit & Loss Statement (${esc(cur)})</h3>
              <div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Line Item</th><th class="bc-num">Amount</th></tr></thead>
                  <tbody>
                    <tr><td>Gross Invoiced Sales (${invoices.length} invoices)</td><td class="bc-num">${esc(formatMoney(billedGross, cur))}</td></tr>
                    <tr><td>Less: Credit Notes (${creditNotes.length})</td><td class="bc-num">−${esc(formatMoney(cnTotal, cur))}</td></tr>
                    <tr><td>Add: Debit Notes (${debitNotes.length})</td><td class="bc-num">+${esc(formatMoney(dnTotal, cur))}</td></tr>
                    <tr class="bc-row-total"><td><strong>Net Sales (Accrual Revenue)</strong></td><td class="bc-num"><strong>${esc(formatMoney(netSales, cur))}</strong></td></tr>
                    <tr><td>Less: Operating Expenses</td><td class="bc-num">−${esc(formatMoney(expTotal, cur))}</td></tr>
                    <tr><td>Less: Supplier Purchases</td><td class="bc-num">−${esc(formatMoney(purTotal, cur))}</td></tr>
                    <tr class="bc-row-total"><td><strong>Estimated Accrual Profit</strong></td><td class="bc-num"><strong>${esc(formatMoney(accrualProfit, cur))}</strong></td></tr>
                    <tr><td><strong>Net Cash Profit (Cash Collected − Outflows)</strong></td><td class="bc-num"><strong class="${cashProfit < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(cashProfit, cur))}</strong></td></tr>
                  </tbody>
                </table>
              </div>
            </div>`
          : activeTab === 'aging'
            ? `<div class="bc-kpi-grid">
                <div class="bc-kpi-card"><div class="bc-kpi-label">Not Yet Due</div><div class="bc-kpi-val">${esc(formatMoney(buckets.current, cur))}</div></div>
                <div class="bc-kpi-card"><div class="bc-kpi-label">1–30 Days Overdue</div><div class="bc-kpi-val">${esc(formatMoney(buckets.d30, cur))}</div></div>
                <div class="bc-kpi-card"><div class="bc-kpi-label">31–60 Days Overdue</div><div class="bc-kpi-val bc-kpi-danger">${esc(formatMoney(buckets.d60, cur))}</div></div>
                <div class="bc-kpi-card"><div class="bc-kpi-label">60+ Days Overdue</div><div class="bc-kpi-val bc-kpi-danger">${esc(formatMoney(buckets.d60plus, cur))}</div></div>
              </div>
              <div class="bc-card">
                <h3>Outstanding Invoices by Age</h3>
                ${unpaidList.length ? `<div class="bc-table-wrap"><table class="bc-table"><thead><tr><th>Invoice #</th><th>Client</th><th>Due Date</th><th class="bc-num">Days Overdue</th><th class="bc-num">Balance</th></tr></thead><tbody>${unpaidList.map((u) => `<tr><td><a href="#/builder?id=${encodeURIComponent(u.doc.id)}" class="bc-row-link">${esc(u.doc.number)}</a></td><td>${esc(u.client)}</td><td>${esc(u.doc.dueDate)}</td><td class="bc-num">${u.overdueDays > 0 ? `<span class="bc-badge bc-badge-overdue">${u.overdueDays}d</span>` : 'Current'}</td><td class="bc-num"><strong>${esc(formatMoney(u.bal, cur))}</strong></td></tr>`).join('')}</tbody></table></div>` : `<div class="bc-empty"><p>All issued invoices are fully settled!</p></div>`}
              </div>`
            : activeTab === 'customers'
              ? `<div class="bc-card"><h3>Customer Revenue & Balances</h3>${custRows.length ? `<div class="bc-table-wrap"><table class="bc-table"><thead><tr><th>Customer</th><th class="bc-num">Invoices</th><th class="bc-num">Billed</th><th class="bc-num">Cash Paid</th><th class="bc-num">Balance Due</th></tr></thead><tbody>${custRows.map(([n, v]) => `<tr><td><strong>${esc(n)}</strong></td><td class="bc-num">${v.count}</td><td class="bc-num">${esc(formatMoney(v.billed, cur))}</td><td class="bc-num bc-kpi-pos">${esc(formatMoney(v.paid, cur))}</td><td class="bc-num ${v.due > 0 ? 'bc-kpi-danger' : ''}"><strong>${esc(formatMoney(v.due, cur))}</strong></td></tr>`).join('')}</tbody></table></div>` : `<div class="bc-empty"><p>No customer invoices yet.</p></div>`}</div>`
              : activeTab === 'products'
                ? `<div class="bc-card"><h3>Best-Selling Products & Services</h3>${prodRows.length ? `<div class="bc-table-wrap"><table class="bc-table"><thead><tr><th>Item / Service</th><th class="bc-num">Qty Sold</th><th class="bc-num">Pre-Tax Revenue</th></tr></thead><tbody>${prodRows.map(([n, v]) => `<tr><td><strong>${esc(n)}</strong></td><td class="bc-num">${esc(v.qty)}</td><td class="bc-num"><strong>${esc(formatMoney(v.revenue, cur))}</strong></td></tr>`).join('')}</tbody></table></div>` : `<div class="bc-empty"><p>No invoiced items yet.</p></div>`}</div>`
                : `<div class="bc-card bc-form-stack">
                    <div class="bc-banner-info">${icon('shield', 16)}<span><strong>Estimate Only:</strong> Forecast figures below project potential 30-day cashflow from open receivables and recurring items — they are NOT actual realized accounting results.</span></div>
                    <div class="bc-kpi-grid">
                      <div class="bc-kpi-card"><div class="bc-kpi-label">Expected In (Open AR)</div><div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(expectedIn, cur))}</div><div class="bc-kpi-meta">Sent/partial/overdue balances</div></div>
                      <div class="bc-kpi-card"><div class="bc-kpi-label">Est. Recurring Revenue</div><div class="bc-kpi-val">${esc(formatMoney(recurringMonthly, cur))}</div><div class="bc-kpi-meta">Active retainers</div></div>
                      <div class="bc-kpi-card"><div class="bc-kpi-label">Est. Recurring Expenses</div><div class="bc-kpi-val">${esc(formatMoney(recurringExpenses, cur))}</div><div class="bc-kpi-meta">Expenses flagged recurring</div></div>
                      <div class="bc-kpi-card"><div class="bc-kpi-label">Projected 30-Day Net</div><div class="bc-kpi-val ${estNet30 < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(estNet30, cur))}</div><div class="bc-kpi-meta">Estimate — not actual</div></div>
                    </div>
                  </div>`
      }
    </div>
  `;
}

export function bindReportsEvents(root, ctx) {
  root.querySelectorAll('[data-rep-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      activeTab = b.dataset.repTab;
      ctx.rerender();
    }),
  );
  root.querySelector('[data-action="print-report"]')?.addEventListener('click', () => window.print());
  root.querySelector('[data-action="export-report-csv"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    const cur = s.business.defaultCurrency || 'INR';
    const invoices = s.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
    const csv = buildCsv(
      ['Invoice #', 'Date', 'Due Date', 'Client', 'Status', 'Taxable', 'Tax', 'Total', 'Cash Paid', 'TDS', 'Balance'],
      invoices.map((d) => {
        const t = computeDocumentTotals(d);
        return [
          d.number,
          d.issueDate,
          d.dueDate,
          getClientById(d.clientId)?.name || d.clientSnapshot?.name || '',
          getEffectiveStatus(d),
          t.taxableAmount.toFixed(2),
          t.taxTotal.toFixed(2),
          t.total.toFixed(2),
          t.netCashPaid.toFixed(2),
          t.tdsTotal.toFixed(2),
          t.balanceDue.toFixed(2),
        ];
      }),
    );
    downloadFile(`billcraft-report-${cur}-${todayIso()}.csv`, csv, 'text/csv;charset=utf-8');
    ctx.toast(`Exported ${cur} report CSV.`, 'success');
  });
}
