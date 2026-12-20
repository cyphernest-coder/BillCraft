import { exportDocumentsCsv, exportGstReportCsv } from '../lib/exports.js';
import { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { bumpSequence, convertQuoteToInvoice, generateNextNumber, getClientById, getDocumentById } from '../lib/store.js';

let activeFilter = 'all';
let searchQuery = '';

export function renderDocumentsView(state) {
  const docs = state.documents.filter((doc) => {
    const st = getEffectiveStatus(doc);
    if (activeFilter === 'quotes' && doc.type !== 'quote') return false;
    if (activeFilter === 'invoices' && doc.type !== 'invoice') return false;
    if (['paid', 'overdue', 'draft', 'sent', 'partial', 'void'].includes(activeFilter) && st !== activeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const c = getClientById(doc.clientId);
      const hay = `${doc.number} ${doc.poNumber || ''} ${c?.name || ''} ${c?.email || ''} ${doc.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filters = [
    ['all', 'All'],
    ['invoices', 'Invoices'],
    ['quotes', 'Quotes'],
    ['overdue', 'Overdue'],
    ['sent', 'Sent'],
    ['partial', 'Partial'],
    ['paid', 'Paid'],
    ['draft', 'Draft'],
    ['void', 'Void'],
  ];

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Invoices & Quotes</h1>
          <p class="bc-page-sub">Search, filter, record UPI/bank payments, convert quotes, void, and export GST CSVs.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-docs-csv">${icon('download', 15)} Export CSV</button>
          <a href="#/gst-report" class="bc-btn bc-btn-secondary">${icon('tax', 15)} GST Report</a>
          <a href="#/builder?type=quote" class="bc-btn bc-btn-secondary">${icon('plus', 15)} Quote</a>
          <a href="#/builder?type=invoice" class="bc-btn bc-btn-primary">${icon('plus', 15)} Invoice</a>
        </div>
      </div>

      <div class="bc-card">
        <div class="bc-toolbar">
          <div class="bc-filter-pills">
            ${filters.map(([k, lbl]) => `<button type="button" class="bc-pill ${activeFilter === k ? 'active' : ''}" data-filter="${k}">${lbl}</button>`).join('')}
          </div>
          <div class="bc-search-box">
            ${icon('search', 15)}
            <input type="search" id="docs-search" placeholder="Search invoice #, PO #, client..." value="${esc(searchQuery)}" />
          </div>
        </div>

        ${
          docs.length
            ? `<div class="bc-table-wrap">
                <table class="bc-table">
                  <thead>
                    <tr>
                      <th>Number</th>
                      <th>Client</th>
                      <th>Issued</th>
                      <th>Due / Valid</th>
                      <th>Status</th>
                      <th class="bc-num">Total</th>
                      <th class="bc-num">Balance</th>
                      <th class="bc-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${docs
                      .map((doc) => {
                        const c = getClientById(doc.clientId);
                        const t = computeDocumentTotals(doc);
                        const st = getEffectiveStatus(doc);
                        return `<tr>
                          <td>
                            <a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a>
                            <div class="bc-text-xs bc-text-muted">${doc.type === 'quote' ? 'Quote' : 'Invoice'}${doc.convertedFrom ? ' · from ' + esc(doc.convertedFrom) : ''}</div>
                          </td>
                          <td>${esc(c?.name || 'No client')}</td>
                          <td>${esc(formatDate(doc.issueDate))}</td>
                          <td>${esc(formatDate(doc.dueDate))}</td>
                          <td><span class="bc-badge bc-badge-${esc(st)}">${esc(st)}</span></td>
                          <td class="bc-num">${esc(formatMoney(t.total, doc.currency))}</td>
                          <td class="bc-num"><strong>${doc.type === 'quote' || st === 'void' ? '—' : esc(formatMoney(t.balanceDue, doc.currency))}</strong></td>
                          <td class="bc-right">
                            <div class="bc-row-actions">
                              <a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-icon-btn" title="Edit & Print PDF">${icon('edit', 15)}</a>
                              ${
                                doc.type === 'quote'
                                  ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Convert Quote to Invoice" data-action="convert-quote" data-id="${esc(doc.id)}">${icon('convert', 15)}</button>`
                                  : st !== 'paid' && st !== 'void'
                                    ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Record Payment" data-action="record-payment" data-id="${esc(doc.id)}">${icon('dollar', 15)}</button>`
                                    : ''
                              }
                              ${
                                doc.type === 'invoice' && st !== 'void'
                                  ? `<button type="button" class="bc-icon-btn" title="Mark Void" data-action="void-doc" data-id="${esc(doc.id)}">${icon('ban', 14)}</button>`
                                  : ''
                              }
                              <button type="button" class="bc-icon-btn" title="Send Reminder / Share" data-action="remind-doc" data-id="${esc(doc.id)}">${icon('message', 15)}</button>
                              <button type="button" class="bc-icon-btn" title="Duplicate" data-action="duplicate-doc" data-id="${esc(doc.id)}">${icon('copy', 15)}</button>
                              <button type="button" class="bc-icon-btn bc-danger-icon" title="Delete" data-action="delete-doc" data-id="${esc(doc.id)}">${icon('trash', 15)}</button>
                            </div>
                          </td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="bc-empty">
                <p>No documents match this filter yet.</p>
                <a href="#/builder?type=invoice" class="bc-btn bc-btn-primary">Make Invoice</a>
              </div>`
        }
      </div>
    </div>
  `;
}

export function openRecordPaymentModal(docId, ctx) {
  const doc = getDocumentById(docId);
  if (!doc) return;
  const totals = computeDocumentTotals(doc);
  const host = document.getElementById('modal-host');
  if (!host) return;

  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Record Payment">
        <div class="bc-modal-head">
          <div>
            <h2 class="bc-modal-title">Record Payment — ${esc(doc.number)}</h2>
            <p class="bc-modal-sub">Remaining balance: <strong>${esc(formatMoney(totals.balanceDue, doc.currency))}</strong></p>
          </div>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="pay-form">
          <div class="bc-field-row">
            <label class="bc-field"><span>Amount (${esc(doc.currency)})</span><input type="number" step="0.01" min="0.01" name="amount" class="bc-input" value="${totals.balanceDue.toFixed(2)}" required /></label>
            <label class="bc-field"><span>Payment Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
          </div>
          <label class="bc-field"><span>Method</span>
            <select name="method" class="bc-input">
              <option>UPI</option>
              <option>Bank Transfer (NEFT/IMPS/RTGS)</option>
              <option>Card / Razorpay</option>
              <option>PayPal / Wise</option>
              <option>Cash / Cheque</option>
            </select>
          </label>
          <label class="bc-field"><span>UTR / Reference Note</span><input type="text" name="note" class="bc-input" placeholder="e.g. UTR #631920..." /></label>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">Save Payment</button>
          </div>
        </form>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );

  host.querySelector('#pay-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const amount = Number(f.amount.value);
    if (!Number.isFinite(amount) || amount <= 0) return;
    ctx.updateState((s) => {
      const target = s.documents.find((d) => d.id === docId);
      if (!target) return;
      target.payments = target.payments || [];
      target.payments.push({ id: uid('pay'), date: f.date.value || todayIso(), amount, method: f.method.value, note: f.note.value.trim() });
      const nt = computeDocumentTotals(target);
      target.status = nt.balanceDue <= 0.005 ? 'paid' : 'partial';
    });
    host.innerHTML = '';
    ctx.toast(`Payment of ${formatMoney(amount, doc.currency)} recorded.`, 'success');
  });
}

export function bindDocumentsEvents(root, ctx) {
  root.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      ctx.rerender();
    });
  });

  const search = root.querySelector('#docs-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('docs-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });

  root.querySelector('[data-action="export-docs-csv"]')?.addEventListener('click', () => {
    exportDocumentsCsv(ctx.getState().documents);
    ctx.toast('Exported documents CSV.', 'success');
  });

  root.querySelectorAll('[data-action="convert-quote"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const newId = convertQuoteToInvoice(btn.dataset.id);
      if (newId) {
        ctx.toast('Quote converted to invoice!', 'success');
        window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
      }
    });
  });

  root.querySelectorAll('[data-action="record-payment"]').forEach((btn) =>
    btn.addEventListener('click', () => openRecordPaymentModal(btn.dataset.id, ctx)),
  );

  root.querySelectorAll('[data-action="void-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = getDocumentById(btn.dataset.id);
      if (!doc) return;
      ctx.confirm(`Mark ${doc.number} as VOID?`, 'It stays in your records for audit history but is excluded from revenue & GST reports.', () => {
        ctx.updateState((s) => {
          const target = s.documents.find((d) => d.id === doc.id);
          if (target) target.status = 'void';
        });
        ctx.toast(`${doc.number} marked void.`, 'info');
      });
    });
  });

  root.querySelectorAll('[data-action="remind-doc"]').forEach((btn) =>
    btn.addEventListener('click', () => ctx.openReminderModal(btn.dataset.id)),
  );

  root.querySelectorAll('[data-action="duplicate-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const orig = getDocumentById(btn.dataset.id);
      if (!orig) return;
      const newId = uid('doc');
      ctx.updateState((s) => {
        const copy = JSON.parse(JSON.stringify(orig));
        copy.id = newId;
        copy.number = generateNextNumber(orig.type);
        copy.issueDate = todayIso();
        copy.status = 'draft';
        copy.payments = [];
        copy.createdAt = todayIso();
        delete copy.convertedFrom;
        s.documents.unshift(copy);
        bumpSequence(orig.type);
      });
      ctx.toast('Document duplicated as draft.', 'success');
      window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
    });
  });

  root.querySelectorAll('[data-action="delete-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = getDocumentById(btn.dataset.id);
      if (!doc) return;
      ctx.confirm(`Delete ${doc.number}?`, 'This cannot be undone.', () => {
        ctx.updateState((s) => {
          s.documents = s.documents.filter((d) => d.id !== doc.id);
        });
        ctx.toast(`${doc.number} deleted.`, 'info');
      });
    });
  });
}
