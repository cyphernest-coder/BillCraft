import { exportDocumentsCsv } from '../lib/exports.js';
import { addDaysIso, computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, round2, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { buildStatelessPayUrl } from '../lib/paylink.js';
import {
  bumpSequence,
  convertDocToInvoice,
  createCreditNoteFromInvoice,
  DOC_TYPE_META,
  generateNextNumber,
  getClientById,
  getDocumentById,
  logAudit,
} from '../lib/store.js';

let activeFilter = 'all';
let searchQuery = '';

export function renderDocumentsView(state) {
  const docs = state.documents.filter((doc) => {
    const st = getEffectiveStatus(doc);
    if (activeFilter === 'invoices' && doc.type !== 'invoice') return false;
    if (activeFilter === 'proforma' && doc.type !== 'proforma') return false;
    if (activeFilter === 'quotes' && doc.type !== 'quote') return false;
    if (activeFilter === 'credit_note' && doc.type !== 'credit_note') return false;
    if (activeFilter === 'debit_note' && doc.type !== 'debit_note') return false;
    if (activeFilter === 'challan' && doc.type !== 'challan') return false;
    if (['paid', 'overdue', 'draft', 'sent', 'partial', 'void'].includes(activeFilter) && st !== activeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const c = getClientById(doc.clientId) || doc.clientSnapshot;
      const hay = `${doc.number} ${doc.poNumber || ''} ${doc.originalInvoiceNumber || ''} ${c?.name || ''} ${c?.email || ''} ${doc.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filters = [
    ['all', 'All'],
    ['invoices', 'Invoices'],
    ['proforma', 'Proforma'],
    ['quotes', 'Quotes'],
    ['credit_note', 'Credit Notes'],
    ['debit_note', 'Debit Notes'],
    ['challan', 'Challans'],
    ['overdue', 'Overdue'],
    ['partial', 'Partial'],
    ['paid', 'Paid'],
    ['draft', 'Draft'],
    ['void', 'Void'],
  ];

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Invoices & Documents</h1>
          <p class="bc-page-sub">Tax Invoices, Proformas, Quotes, Credit/Debit Notes & Delivery Challans — with partial payments, TDS & View & Pay links.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-docs-csv">${icon('download', 15)} Export CSV</button>
          <a href="#/gst-report" class="bc-btn bc-btn-secondary">${icon('tax', 15)} GST Center</a>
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
            <input type="search" id="docs-search" placeholder="Search doc #, PO #, ref invoice, client..." value="${esc(searchQuery)}" />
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
                        const meta = DOC_TYPE_META[doc.type] || DOC_TYPE_META.invoice;
                        const canConvert = ['quote', 'proforma', 'challan'].includes(doc.type);
                        const canPay = ['invoice', 'debit_note'].includes(doc.type) && st !== 'paid' && st !== 'void';
                        const nonBal = ['quote', 'proforma', 'challan', 'credit_note'].includes(doc.type) || st === 'void';
                        return `<tr>
                          <td>
                            <a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a>
                            <div class="bc-text-xs bc-text-muted">${esc(meta.short)}${t.rcm ? ' · RCM' : ''}${doc.convertedFrom ? ' · from ' + esc(doc.convertedFrom) : ''}${doc.originalInvoiceNumber ? ' · ref ' + esc(doc.originalInvoiceNumber) : ''}</div>
                          </td>
                          <td>${esc(c?.name || doc.clientSnapshot?.name || 'No client')}</td>
                          <td>${esc(formatDate(doc.issueDate))}</td>
                          <td>${esc(formatDate(doc.dueDate))}</td>
                          <td><span class="bc-badge bc-badge-${esc(st)}">${esc(st)}</span></td>
                          <td class="bc-num">${esc(formatMoney(t.total, doc.currency))}</td>
                          <td class="bc-num"><strong>${nonBal ? '—' : esc(formatMoney(t.balanceDue, doc.currency))}</strong>${t.tdsTotal > 0 ? `<div class="bc-text-xs bc-text-muted">TDS ${esc(formatMoney(t.tdsTotal, doc.currency))}</div>` : ''}</td>
                          <td class="bc-right">
                            <div class="bc-row-actions">
                              <a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-icon-btn" title="Edit & Print PDF">${icon('edit', 15)}</a>
                              ${canConvert ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Convert to Tax Invoice" data-action="convert-doc" data-id="${esc(doc.id)}">${icon('convert', 15)}</button>` : ''}
                              ${canPay ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Record Payment / TDS" data-action="record-payment" data-id="${esc(doc.id)}">${icon('dollar', 15)}</button>` : ''}
                              ${doc.type === 'invoice' && st !== 'void' ? `<button type="button" class="bc-icon-btn" title="Issue Credit Note" data-action="create-cn" data-id="${esc(doc.id)}">${icon('file', 14)}</button>` : ''}
                              ${!nonBal && st !== 'paid' ? `<button type="button" class="bc-icon-btn" title="Copy View & Pay Link" data-action="copy-pay-link" data-id="${esc(doc.id)}">${icon('link', 14)}</button>` : ''}
                              ${doc.type === 'invoice' && st !== 'void' ? `<button type="button" class="bc-icon-btn" title="Mark Void" data-action="void-doc" data-id="${esc(doc.id)}">${icon('ban', 14)}</button>` : ''}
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
                <div class="bc-inline-group" style="justify-content:center;flex-wrap:wrap;">
                  <a href="#/builder?type=invoice" class="bc-btn bc-btn-primary">New Tax Invoice</a>
                  <a href="#/builder?type=credit_note" class="bc-btn bc-btn-secondary">Credit Note</a>
                  <a href="#/builder?type=challan" class="bc-btn bc-btn-secondary">Delivery Challan</a>
                </div>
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
          <label class="bc-field"><span>TDS % Preset (on Taxable ${esc(formatMoney(totals.taxableAmount, doc.currency))})</span>
            <select name="tdsPct" id="pay-tds-pct" class="bc-input">
              <option value="0">0% — Full cash/bank payment (no TDS)</option>
              <option value="1">1% — Contractor Ind./HUF (194C)</option>
              <option value="2">2% — Contractor Co. / Tech (194C / 194J)</option>
              <option value="5">5% — Commission / Rent (194H / 194IB)</option>
              <option value="10">10% — Professional Services (194J)</option>
            </select>
          </label>
          <div class="bc-field-row">
            <label class="bc-field"><span>Net Cash Received (${esc(doc.currency)})</span><input type="number" step="0.01" min="0" name="amount" id="pay-cash-amt" class="bc-input" value="${totals.balanceDue.toFixed(2)}" required /></label>
            <label class="bc-field"><span>TDS Deducted (${esc(doc.currency)})</span><input type="number" step="0.01" min="0" name="tdsAmount" id="pay-tds-amt" class="bc-input" value="0" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Payment Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
            <label class="bc-field"><span>Method</span>
              <select name="method" class="bc-input">
                <option>UPI</option>
                <option>Bank Transfer (NEFT/IMPS/RTGS)</option>
                <option>Card / Razorpay</option>
                <option>PayPal / Wise</option>
                <option>Cash</option>
                <option>Cheque</option>
              </select>
            </label>
          </div>
          <label class="bc-field"><span>UTR / Reference Note</span><input type="text" name="note" class="bc-input" placeholder="Optional UTR / reference" /></label>
          <p class="bc-text-xs bc-text-muted" id="pay-split-hint" style="margin:0;">Total settled against invoice: <strong>${esc(formatMoney(totals.balanceDue, doc.currency))}</strong></p>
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

  const cashInput = host.querySelector('#pay-cash-amt');
  const tdsInput = host.querySelector('#pay-tds-amt');
  const hint = host.querySelector('#pay-split-hint');
  const updateHint = () => {
    const net = round2((Number(cashInput.value) || 0) + (Number(tdsInput.value) || 0));
    if (hint) hint.innerHTML = `Total settled against invoice: <strong>${esc(formatMoney(net, doc.currency))}</strong>`;
  };
  cashInput?.addEventListener('input', updateHint);
  tdsInput?.addEventListener('input', updateHint);
  host.querySelector('#pay-tds-pct')?.addEventListener('change', (e) => {
    const pct = Number(e.target.value) || 0;
    const tds = round2(totals.taxableAmount * (pct / 100));
    tdsInput.value = tds.toFixed(2);
    cashInput.value = Math.max(0, round2(totals.balanceDue - tds)).toFixed(2);
    updateHint();
  });

  host.querySelector('#pay-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const amount = Number(f.amount.value) || 0;
    const tdsAmount = Number(f.tdsAmount.value) || 0;
    if (!Number.isFinite(amount) || (amount <= 0 && tdsAmount <= 0)) return;
    ctx.updateState((s) => {
      const target = s.documents.find((d) => d.id === docId);
      if (!target) return;
      target.payments = target.payments || [];
      target.payments.push({ id: uid('pay'), date: f.date.value || todayIso(), amount, tdsAmount, method: f.method.value, note: f.note.value.trim() });
      const nt = computeDocumentTotals(target);
      target.status = nt.balanceDue <= 0.005 ? 'paid' : 'partial';
      logAudit('Recorded Payment', `${target.number}: ${formatMoney(amount, target.currency)}${tdsAmount > 0 ? ' + TDS ' + formatMoney(tdsAmount, target.currency) : ''}`);
    });
    host.innerHTML = '';
    ctx.toast(`Payment of ${formatMoney(amount, doc.currency)}${tdsAmount > 0 ? ` (+ TDS ${formatMoney(tdsAmount, doc.currency)})` : ''} recorded.`, 'success');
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

  root.querySelectorAll('[data-action="convert-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const newId = convertDocToInvoice(btn.dataset.id);
      if (newId) {
        ctx.toast('Converted to Tax Invoice!', 'success');
        window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
      }
    });
  });

  root.querySelectorAll('[data-action="create-cn"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cnId = createCreditNoteFromInvoice(btn.dataset.id);
      if (cnId) {
        ctx.toast('Credit Note created against invoice!', 'success');
        window.location.hash = `#/builder?id=${encodeURIComponent(cnId)}`;
      }
    });
  });

  root.querySelectorAll('[data-action="copy-pay-link"]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const doc = getDocumentById(btn.dataset.id);
      if (!doc) return;
      const url = buildStatelessPayUrl(doc, getClientById(doc.clientId), ctx.getState().business);
      try {
        await navigator.clipboard.writeText(url);
        ctx.toast('View & Pay link copied!', 'success');
      } catch {
        ctx.toast('Could not copy automatically.', 'warning');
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
          if (target) {
            target.status = 'void';
            logAudit('Voided Document', target.number);
          }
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
        const termsDays = Math.max(0, Number(s.business.defaultTermsDays) || 14);
        copy.id = newId;
        copy.number = generateNextNumber(orig.type);
        copy.issueDate = todayIso();
        copy.dueDate = addDaysIso(todayIso(), orig.type === 'quote' || orig.type === 'proforma' ? 30 : orig.type === 'challan' || orig.type === 'credit_note' ? 0 : termsDays);
        copy.status = 'draft';
        copy.payments = [];
        copy.createdAt = todayIso();
        delete copy.convertedFrom;
        s.documents.unshift(copy);
        bumpSequence(orig.type);
        logAudit('Duplicated Document', `${orig.number} → ${copy.number}`);
      });
      ctx.toast('Document duplicated as draft.', 'success');
      window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
    });
  });

  root.querySelectorAll('[data-action="delete-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = getDocumentById(btn.dataset.id);
      if (!doc) return;
      const payNote = doc.payments?.length ? ` This document has ${doc.payments.length} recorded payment(s) that will also be deleted.` : '';
      ctx.confirm(`Delete ${doc.number}?`, `This cannot be undone.${payNote}`, () => {
        ctx.updateState((s) => {
          s.documents = s.documents.filter((d) => d.id !== doc.id);
          logAudit('Deleted Document', doc.number);
        });
        ctx.toast(`${doc.number} deleted.`, 'info');
      });
    });
  });
}
