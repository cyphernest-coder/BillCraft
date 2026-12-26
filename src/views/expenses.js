import { APP_CONFIG } from '../config/pricing.js';
import { exportExpensesCsv } from '../lib/exports.js';
import { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, round2, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { logAudit } from '../lib/store.js';

let searchQuery = '';
let catFilter = 'all';

export function renderExpensesView(state) {
  const defaultCur = state.business.defaultCurrency || 'INR';
  const primaryExpenses = state.expenses.filter((e) => (e.currency || defaultCur) === defaultCur);
  const totalExp = round2(primaryExpenses.reduce((s, e) => s + Number(e.amount || 0), 0));
  const totalPur = round2((state.purchases || []).filter((p) => (p.currency || defaultCur) === defaultCur).reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const cashRev = round2(
    state.documents
      .filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || defaultCur) === defaultCur)
      .reduce((s, d) => s + computeDocumentTotals(d).netCashPaid, 0),
  );
  const profit = round2(cashRev - totalExp - totalPur);

  const byCategory = {};
  for (const e of primaryExpenses) {
    byCategory[e.category] = round2((byCategory[e.category] || 0) + Number(e.amount || 0));
  }
  const catEntries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  const filtered = [...state.expenses]
    .filter((e) => {
      if (catFilter !== 'all' && e.category !== catFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${e.vendor || ''} ${e.category || ''} ${e.note || ''} ${e.method || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Expenses & Profit</h1>
          <p class="bc-page-sub">Track operating expenses separately from <a href="#/suppliers" class="bc-row-link">Supplier Purchases</a> (raw stock / ITC bills).</p>
        </div>
        <div class="bc-head-actions">
          <a href="#/suppliers" class="bc-btn bc-btn-secondary">${icon('truck', 15)} Supplier Purchases</a>
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-exp-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-expense">${icon('plus', 15)} Log Expense</button>
        </div>
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Net Cash Collected</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(cashRev, defaultCur))}</div>
          <div class="bc-kpi-meta">Excludes TDS withheld</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Operating Expenses</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalExp, defaultCur))}</div>
          <div class="bc-kpi-meta">${primaryExpenses.length} expense entry(ies)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Supplier Purchases</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalPur, defaultCur))}</div>
          <div class="bc-kpi-meta"><a href="#/suppliers">Tracked separately →</a></div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Cash Net Profit</div>
          <div class="bc-kpi-val ${profit < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(profit, defaultCur))}</div>
          <div class="bc-kpi-meta">Cash − Expenses − Purchases</div>
        </div>
      </div>

      <div class="bc-dash-grid">
        <div class="bc-card">
          <div class="bc-toolbar">
            <h3 style="margin:0;">Expense Ledger (${filtered.length})</h3>
            <div class="bc-inline-group" style="flex-wrap:wrap;">
              <select id="exp-cat-filter" class="bc-input bc-input-sm">
                <option value="all">All Categories</option>
                ${APP_CONFIG.expenseCategories.map((c) => `<option value="${esc(c)}" ${catFilter === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
              <div class="bc-search-box">
                ${icon('search', 14)}
                <input type="search" id="exp-search" placeholder="Search vendor/note..." value="${esc(searchQuery)}" />
              </div>
            </div>
          </div>
          ${
            filtered.length
              ? `<div class="bc-table-wrap">
                  <table class="bc-table">
                    <thead><tr><th>Date</th><th>Vendor</th><th>Category</th><th>Method</th><th class="bc-num">Tax</th><th class="bc-num">Amount</th><th class="bc-right">Actions</th></tr></thead>
                    <tbody>
                      ${filtered
                        .map(
                          (e) => `<tr>
                            <td>${esc(formatDate(e.date))}</td>
                            <td>
                              <strong>${esc(e.vendor || 'Expense')}</strong>${e.recurring ? ' <span class="bc-badge bc-badge-sent">Recurring</span>' : ''}
                              ${e.note ? `<div class="bc-text-xs bc-text-muted">${esc(e.note)}</div>` : ''}
                            </td>
                            <td><span class="bc-type-tag">${esc(e.category)}</span></td>
                            <td class="bc-text-xs">${esc(e.method || '—')}</td>
                            <td class="bc-num bc-text-xs">${Number(e.taxAmount || 0) > 0 ? esc(formatMoney(e.taxAmount, e.currency || defaultCur)) : '—'}</td>
                            <td class="bc-num"><strong>${esc(formatMoney(e.amount, e.currency || defaultCur))}</strong></td>
                            <td class="bc-right">
                              <div class="bc-row-actions">
                                <button type="button" class="bc-icon-btn" data-action="edit-expense" data-id="${esc(e.id)}" title="Edit">${icon('edit', 14)}</button>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-expense" data-id="${esc(e.id)}" title="Delete">${icon('trash', 14)}</button>
                              </div>
                            </td>
                          </tr>`,
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
              : `<div class="bc-empty"><p>No expenses match this filter yet.</p></div>`
          }
        </div>

        <div class="bc-card">
          <h3>By Category (${esc(defaultCur)})</h3>
          ${
            catEntries.length
              ? `<div class="bc-cat-bars">
                  ${catEntries
                    .map(([cat, amt]) => {
                      const pct = totalExp > 0 ? Math.round((amt / totalExp) * 100) : 0;
                      return `<div class="bc-cat-row">
                        <div class="bc-cat-top"><span>${esc(cat)}</span><strong>${esc(formatMoney(amt, defaultCur))} (${pct}%)</strong></div>
                        <div class="bc-bar-track"><div class="bc-bar-fill" style="width:${pct}%"></div></div>
                      </div>`;
                    })
                    .join('')}
                </div>`
              : `<div class="bc-empty"><p>Log expenses to see category breakdown.</p></div>`
          }
        </div>
      </div>
    </div>
  `;
}

function openExpenseModal(expId, ctx) {
  const s = ctx.getState();
  const existing = expId ? s.expenses.find((e) => e.id === expId) : null;
  const host = document.getElementById('modal-host');
  const defaultCur = existing?.currency || s.business.defaultCurrency || 'INR';
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="${existing ? 'Edit Expense' : 'Log Expense'}">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${existing ? 'Edit Expense' : 'Log Business Expense'}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="exp-form">
          <div class="bc-field-row">
            <label class="bc-field"><span>Vendor / Item *</span><input type="text" name="vendor" class="bc-input" required value="${esc(existing?.vendor || '')}" placeholder="e.g. Jio Fiber, Figma, Domain" /></label>
            <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${esc(existing?.date || todayIso())}" required /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Category</span>
              <select name="category" class="bc-input">${APP_CONFIG.expenseCategories.map((c) => `<option ${existing?.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
            </label>
            <label class="bc-field"><span>Payment Method</span>
              <select name="method" class="bc-input">
                ${['UPI', 'Bank Transfer', 'Card', 'Cash', 'Cheque'].map((m) => `<option ${existing?.method === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </label>
            <label class="bc-field"><span>Currency</span>
              <select name="currency" class="bc-input">${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code}</option>`).join('')}</select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Total Amount *</span><input type="number" step="0.01" min="0.01" name="amount" class="bc-input" value="${esc(existing?.amount ?? '')}" required /></label>
            <label class="bc-field"><span>GST / Tax Portion</span><input type="number" step="0.01" min="0" name="taxAmount" class="bc-input" value="${esc(existing?.taxAmount ?? 0)}" /></label>
          </div>
          <label class="bc-field"><span>Note / Bill Ref</span><input type="text" name="note" class="bc-input" value="${esc(existing?.note || '')}" placeholder="Optional memo" /></label>
          <label class="bc-check"><input type="checkbox" name="recurring" ${existing?.recurring ? 'checked' : ''} /><span>Mark as recurring monthly expense</span></label>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">${existing ? 'Save Changes' : 'Save Expense'}</button>
          </div>
        </form>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#exp-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const amount = round2(Number(f.amount.value) || 0);
    const taxAmount = round2(Number(f.taxAmount.value) || 0);
    if (taxAmount > amount) {
      ctx.toast('GST / tax portion cannot exceed the total expense amount.', 'warning');
      return;
    }
    const item = {
      id: existing?.id || uid('exp'),
      date: f.date.value || todayIso(),
      vendor: f.vendor.value.trim(),
      category: f.category.value,
      method: f.method.value,
      currency: f.currency.value,
      amount,
      taxAmount,
      note: f.note.value.trim(),
      recurring: f.recurring.checked,
    };
    ctx.updateState((st) => {
      const idx = st.expenses.findIndex((x) => x.id === item.id);
      if (idx >= 0) st.expenses[idx] = item;
      else st.expenses.unshift(item);
      logAudit(existing ? 'Updated Expense' : 'Logged Expense', `${item.vendor}: ${formatMoney(item.amount, item.currency)}`);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Expense updated.' : 'Expense logged.', 'success');
  });
}

export function bindExpensesEvents(root, ctx) {
  root.querySelector('#exp-cat-filter')?.addEventListener('change', (e) => {
    catFilter = e.target.value;
    ctx.rerender();
  });
  const search = root.querySelector('#exp-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('exp-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });
  root.querySelector('[data-action="export-exp-csv"]')?.addEventListener('click', () => {
    exportExpensesCsv(ctx.getState().expenses);
    ctx.toast('Exported expenses CSV.', 'success');
  });
  root.querySelector('[data-action="add-expense"]')?.addEventListener('click', () => openExpenseModal(null, ctx));
  root.querySelectorAll('[data-action="edit-expense"]').forEach((btn) =>
    btn.addEventListener('click', () => openExpenseModal(btn.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="delete-expense"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const exp = ctx.getState().expenses.find((e) => e.id === btn.dataset.id);
      if (!exp) return;
      ctx.confirm(`Delete expense "${exp.vendor || 'Expense'}"?`, 'This will update your profit summary immediately.', () => {
        ctx.updateState((s) => {
          s.expenses = s.expenses.filter((e) => e.id !== exp.id);
          logAudit('Deleted Expense', exp.vendor || exp.id);
        });
        ctx.toast('Expense removed.', 'info');
      });
    });
  });
}
