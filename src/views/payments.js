import { getSampleBankStatementCsv, matchDepositsToInvoices, parseBankStatementCsv } from '../lib/bank_match.js';
import { downloadFile, exportPaymentsCsv } from '../lib/exports.js';
import { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, round2, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { getClientById, logAudit } from '../lib/store.js';

let activeTab = 'ledger'; // 'ledger' | 'reconcile'
let searchQuery = '';
let methodFilter = 'all';
let reconRows = [];
let reconError = '';

export function renderPaymentsView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const rows = [];
  for (const doc of state.documents || []) {
    if (getEffectiveStatus(doc) === 'void') continue;
    const c = getClientById(doc.clientId) || doc.clientSnapshot;
    for (const p of doc.payments || []) {
      rows.push({
        docId: doc.id,
        docNumber: doc.number,
        clientName: c?.name || '—',
        date: p.date || doc.issueDate,
        method: p.method || 'UPI',
        note: p.note || '',
        currency: doc.currency || cur,
        amount: Number(p.amount || 0),
        tdsAmount: Number(p.tdsAmount || 0),
      });
    }
  }
  rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const primaryRows = rows.filter((r) => r.currency === cur);
  const netCash = round2(primaryRows.reduce((s, r) => s + r.amount, 0));
  const tdsTotal = round2(primaryRows.reduce((s, r) => s + r.tdsAmount, 0));
  const grossSettled = round2(netCash + tdsTotal);

  const filtered = rows.filter((r) => {
    if (methodFilter !== 'all' && !r.method.toLowerCase().includes(methodFilter.toLowerCase())) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!`${r.docNumber} ${r.clientName} ${r.note} ${r.method}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const matchedCount = reconRows.filter((r) => r.match && !r.applied && !r.ignored).length;

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Payments, TDS & Bank Match</h1>
          <p class="bc-page-sub">Track partial payments, Net Cash vs TDS Receivable, print receipts, or auto-match Bank Statement CSV deposits to open invoices.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-payments-csv">${icon('download', 15)} Export CSV</button>
          <a href="#/documents" class="bc-btn bc-btn-primary">${icon('plus', 15)} Record on Invoice</a>
        </div>
      </div>

      <div class="bc-kpi-grid bc-kpi-3">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Gross Settled (${esc(cur)})</div>
          <div class="bc-kpi-val">${esc(formatMoney(grossSettled, cur))}</div>
          <div class="bc-kpi-meta">${primaryRows.length} payment entry(ies)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Net Cash Received</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(netCash, cur))}</div>
          <div class="bc-kpi-meta">Deposited to bank / UPI / cash</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">TDS Receivable (26AS)</div>
          <div class="bc-kpi-val">${esc(formatMoney(tdsTotal, cur))}</div>
          <div class="bc-kpi-meta">Deducted at source by clients</div>
        </div>
      </div>

      <div class="bc-tabs-row">
        <button type="button" class="bc-tab-btn ${activeTab === 'ledger' ? 'active' : ''}" data-pay-tab="ledger">Payments & TDS Ledger (${rows.length})</button>
        <button type="button" class="bc-tab-btn ${activeTab === 'reconcile' ? 'active' : ''}" data-pay-tab="reconcile">${icon('checkCircle', 14)} Bank CSV Reconciliation${matchedCount ? ` (${matchedCount})` : ''}</button>
      </div>

      ${
        activeTab === 'reconcile'
          ? `<div class="bc-card bc-form-stack">
              <div class="bc-card-head" style="flex-wrap:wrap;gap:10px;">
                <div>
                  <h3 style="margin:0;">Bank Statement CSV Auto-Reconciliation</h3>
                  <p class="bc-text-xs bc-text-muted" style="margin:4px 0 0;">Upload HDFC, ICICI, SBI, Axis, Kotak, or any bank CSV locally in your browser. Deposits are matched against open invoices — nothing is marked Paid without your confirmation.</p>
                </div>
                <div class="bc-inline-group" style="flex-wrap:wrap;">
                  <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="bank-sample-csv">${icon('download', 14)} Sample CSV</button>
                  <label class="bc-btn bc-btn-primary bc-btn-sm">${icon('upload', 14)} Upload Bank CSV<input type="file" id="bank-csv-file" accept=".csv,text/csv" hidden /></label>
                </div>
              </div>
              ${reconError ? `<div class="bc-banner-warn">${esc(reconError)}</div>` : ''}
              ${
                reconRows.length
                  ? `<div class="bc-table-wrap">
                      <table class="bc-table">
                        <thead><tr><th>Date</th><th>Description / UTR</th><th class="bc-num">Credit</th><th>Suggested Invoice Match</th><th class="bc-right">Action</th></tr></thead>
                        <tbody>
                          ${reconRows
                            .map((r, i) => `
                              <tr class="${r.applied ? 'bc-row-applied' : r.ignored ? 'bc-row-ignored' : ''}">
                                <td>${esc(formatDate(r.date))}</td>
                                <td><strong>${esc(r.description || 'Deposit')}</strong>${r.ref ? `<div class="bc-text-xs bc-text-muted">Ref: ${esc(r.ref)}</div>` : ''}</td>
                                <td class="bc-num bc-kpi-pos"><strong>${esc(formatMoney(r.amount, cur))}</strong></td>
                                <td>
                                  ${
                                    r.match
                                      ? `<a href="#/builder?id=${encodeURIComponent(r.match.docId)}" class="bc-row-link">${esc(r.match.docNumber)}</a>
                                         <div class="bc-text-xs bc-text-muted">${esc(r.match.clientName)} · Due ${esc(formatMoney(r.match.balanceDue, r.match.currency))}</div>
                                         <span class="bc-badge ${r.match.confidence === 'high' ? 'bc-badge-paid' : 'bc-badge-partial'}">${esc(r.match.reasons.join(' · '))}</span>`
                                      : `<span class="bc-text-xs bc-text-muted">No automatic match found</span>`
                                  }
                                </td>
                                <td class="bc-right">
                                  ${
                                    r.applied
                                      ? `<span class="bc-badge bc-badge-paid">Recorded</span>`
                                      : r.ignored
                                        ? `<span class="bc-badge bc-badge-neutral">Ignored</span>`
                                        : `<div class="bc-row-actions">
                                            ${r.match ? `<button type="button" class="bc-btn bc-btn-primary bc-btn-sm" data-recon-apply="${i}">Record Match</button>` : ''}
                                            <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-recon-ignore="${i}">Ignore</button>
                                          </div>`
                                  }
                                </td>
                              </tr>`)
                            .join('')}
                        </tbody>
                      </table>
                    </div>`
                  : `<div class="bc-empty"><p>Upload your bank statement CSV above — parsed 100% locally in your browser (zero server upload).</p></div>`
              }
            </div>`
          : `<div class="bc-card">
              <div class="bc-toolbar">
                <div class="bc-filter-pills">
                  ${[
                    ['all', 'All Methods'],
                    ['upi', 'UPI'],
                    ['bank', 'NEFT/Bank'],
                    ['cash', 'Cash'],
                    ['cheque', 'Cheque'],
                    ['card', 'Card'],
                  ]
                    .map(([k, lbl]) => `<button type="button" class="bc-pill ${methodFilter === k ? 'active' : ''}" data-pay-filter="${k}">${lbl}</button>`)
                    .join('')}
                </div>
                <div class="bc-search-box">
                  ${icon('search', 15)}
                  <input type="search" id="pay-search" placeholder="Search invoice #, client, UTR..." value="${esc(searchQuery)}" />
                </div>
              </div>

              ${
                filtered.length
                  ? `<div class="bc-table-wrap">
                      <table class="bc-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Invoice #</th>
                            <th>Client</th>
                            <th>Method</th>
                            <th>UTR / Ref</th>
                            <th class="bc-num">Net Cash</th>
                            <th class="bc-num">TDS</th>
                            <th class="bc-num">Gross</th>
                            <th class="bc-right">Receipt</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${filtered
                            .map(
                              (r, i) => `<tr>
                                <td>${esc(formatDate(r.date))}</td>
                                <td><a href="#/builder?id=${encodeURIComponent(r.docId)}" class="bc-row-link">${esc(r.docNumber)}</a></td>
                                <td>${esc(r.clientName)}</td>
                                <td><span class="bc-type-tag">${esc(r.method)}</span></td>
                                <td class="bc-text-xs">${esc(r.note || '—')}</td>
                                <td class="bc-num bc-kpi-pos"><strong>${esc(formatMoney(r.amount, r.currency))}</strong></td>
                                <td class="bc-num bc-text-xs">${r.tdsAmount > 0 ? esc(formatMoney(r.tdsAmount, r.currency)) : '—'}</td>
                                <td class="bc-num"><strong>${esc(formatMoney(r.amount + r.tdsAmount, r.currency))}</strong></td>
                                <td class="bc-right"><button type="button" class="bc-icon-btn" title="Print Receipt" data-action="pay-receipt" data-idx="${i}">${icon('printer', 14)}</button></td>
                              </tr>`,
                            )
                            .join('')}
                        </tbody>
                      </table>
                    </div>`
                  : `<div class="bc-empty"><p>No payments logged yet. Open any invoice to record partial payments or upload a Bank Statement CSV.</p></div>`
              }
            </div>`
      }
    </div>
  `;
}

function openReceiptModal(row, business) {
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Payment Receipt">
        <div class="bc-modal-head bc-no-print">
          <h2 class="bc-modal-title">Payment Receipt</h2>
          <button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body" id="receipt-area">
          <div class="bc-receipt-box">
            <div class="bc-text-xs bc-text-muted">PAYMENT RECEIPT</div>
            <h3 style="margin:4px 0 12px;">${esc(business.name || 'BillCraft Seller')}</h3>
            <div class="bc-kv"><span>Received From</span><strong>${esc(row.clientName)}</strong></div>
            <div class="bc-kv"><span>Invoice #</span><strong>${esc(row.docNumber)}</strong></div>
            <div class="bc-kv"><span>Date</span><strong>${esc(formatDate(row.date))}</strong></div>
            <div class="bc-kv"><span>Method</span><strong>${esc(row.method)}</strong></div>
            ${row.note ? `<div class="bc-kv"><span>Ref / UTR</span><strong>${esc(row.note)}</strong></div>` : ''}
            <hr class="bc-hr" />
            <div class="bc-kv"><span>Net Cash Received</span><strong>${esc(formatMoney(row.amount, row.currency))}</strong></div>
            ${row.tdsAmount > 0 ? `<div class="bc-kv"><span>TDS Deducted</span><strong>${esc(formatMoney(row.tdsAmount, row.currency))}</strong></div>` : ''}
            <div class="bc-kv" style="font-size:15px;"><span>Total Settled</span><strong>${esc(formatMoney(row.amount + row.tdsAmount, row.currency))}</strong></div>
          </div>
        </div>
        <div class="bc-modal-foot bc-no-print">
          <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Close</button>
          <button type="button" class="bc-btn bc-btn-primary" id="print-receipt-btn">${icon('printer', 14)} Print Receipt</button>
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#print-receipt-btn')?.addEventListener('click', () => {
    const html = host.querySelector('#receipt-area')?.innerHTML || '';
    const win = window.open('', '_blank', 'width=520,height=640');
    if (win) {
      win.opener = null;
      win.document.write(`<!doctype html><html><head><title>Receipt_${esc(row.docNumber)}</title><style>body{font-family:Inter,system-ui,sans-serif;padding:24px;color:#0f172a}.bc-kv{display:flex;justify-content:space-between;padding:6px 0;font-size:14px}.bc-hr{border:0;border-top:1px solid #e2e8f0;margin:10px 0}</style></head><body>${html}</body></html>`);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 200);
    } else {
      window.print();
    }
  });
}

export function bindPaymentsEvents(root, ctx) {
  root.querySelectorAll('[data-pay-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      activeTab = b.dataset.payTab;
      ctx.rerender();
    }),
  );
  root.querySelectorAll('[data-pay-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      methodFilter = b.dataset.payFilter;
      ctx.rerender();
    }),
  );
  const search = root.querySelector('#pay-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('pay-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });
  root.querySelector('[data-action="export-payments-csv"]')?.addEventListener('click', () => {
    exportPaymentsCsv(ctx.getState().documents);
    ctx.toast('Exported payments & TDS CSV.', 'success');
  });

  root.querySelector('#bank-sample-csv')?.addEventListener('click', () => {
    downloadFile('billcraft-sample-bank-statement.csv', getSampleBankStatementCsv(), 'text/csv;charset=utf-8');
  });

  root.querySelector('#bank-csv-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    reconError = '';
    const parsed = parseBankStatementCsv(await file.text());
    if (!parsed.ok) {
      reconRows = [];
      reconError = parsed.error;
    } else {
      const s = ctx.getState();
      reconRows = matchDepositsToInvoices(parsed.transactions, s.documents, s.clients);
    }
    ctx.rerender();
  });

  root.querySelectorAll('[data-recon-apply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = reconRows[Number(btn.dataset.reconApply)];
      if (!r?.match || r.applied) return;
      const targetCheck = ctx.getState().documents.find((d) => d.id === r.match.docId);
      if (!targetCheck || getEffectiveStatus(targetCheck) === 'paid' || getEffectiveStatus(targetCheck) === 'void') {
        r.ignored = true;
        ctx.toast(`${r.match.docNumber} is already paid or void.`, 'info');
        ctx.rerender();
        return;
      }
      // Mark applied BEFORE updateState so the synchronous subscribe() rerender reflects the updated row
      r.applied = true;
      ctx.updateState((s) => {
        const target = s.documents.find((d) => d.id === r.match.docId);
        if (!target) return;
        target.payments = target.payments || [];
        target.payments.push({
          id: uid('pay'),
          date: r.date || todayIso(),
          amount: r.amount,
          tdsAmount: 0,
          method: 'Bank / UPI (CSV Match)',
          note: r.ref || r.description.slice(0, 40),
        });
        const nt = computeDocumentTotals(target);
        target.status = nt.balanceDue <= 0.005 ? 'paid' : 'partial';
        logAudit('Bank CSV Match', `${target.number}: ${formatMoney(r.amount, target.currency)}`);
      });
      ctx.toast(`Matched ${formatMoney(r.amount, r.match.currency)} to ${r.match.docNumber}!`, 'success');
    });
  });

  root.querySelectorAll('[data-recon-ignore]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = reconRows[Number(btn.dataset.reconIgnore)];
      if (r) r.ignored = true;
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="pay-receipt"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = ctx.getState();
      const rows = [];
      for (const doc of s.documents || []) {
        if (getEffectiveStatus(doc) === 'void') continue;
        const c = getClientById(doc.clientId) || doc.clientSnapshot;
        for (const p of doc.payments || []) {
          rows.push({
            docNumber: doc.number,
            clientName: c?.name || '—',
            date: p.date || doc.issueDate,
            method: p.method || 'UPI',
            note: p.note || '',
            currency: doc.currency || s.business.defaultCurrency || 'INR',
            amount: Number(p.amount || 0),
            tdsAmount: Number(p.tdsAmount || 0),
          });
        }
      }
      rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const filtered = rows.filter((r) => {
        if (methodFilter !== 'all' && !r.method.toLowerCase().includes(methodFilter.toLowerCase())) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (!`${r.docNumber} ${r.clientName} ${r.note} ${r.method}`.toLowerCase().includes(q)) return false;
        }
        return true;
      });
      const item = filtered[Number(btn.dataset.idx)];
      if (item) openReceiptModal(item, s.business);
    });
  });
}
