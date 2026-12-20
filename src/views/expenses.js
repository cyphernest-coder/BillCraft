import { APP_CONFIG } from '../config/pricing.js';
import { exportExpensesCsv } from '../lib/exports.js';
import { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';

export function renderExpensesView(state) {
  const defaultCur = state.business.defaultCurrency || 'INR';
  const primaryExpenses = state.expenses.filter((e) => (e.currency || defaultCur) === defaultCur);
  const totalExp = primaryExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalRev = state.documents
    .filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || defaultCur) === defaultCur)
    .reduce((s, d) => s + computeDocumentTotals(d).amountPaid, 0);
  const profit = totalRev - totalExp;

  const byCategory = {};
  for (const e of primaryExpenses) {
    byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount || 0);
  }
  const catEntries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Expenses & Profit</h1>
          <p class="bc-page-sub">Track tax-deductible costs alongside collected revenue in ${esc(defaultCur)}.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-exp-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-expense">${icon('plus', 15)} Log Expense</button>
        </div>
      </div>

      <div class="bc-kpi-grid bc-kpi-3">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Collected Revenue (${esc(defaultCur)})</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalRev, defaultCur))}</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Total Expenses (${esc(defaultCur)})</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalExp, defaultCur))}</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Estimated Net Profit</div>
          <div class="bc-kpi-val ${profit < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(profit, defaultCur))}</div>
        </div>
      </div>

      <div class="bc-dash-grid">
        <div class="bc-card">
          <h3>Expense Ledger</h3>
          ${
            state.expenses.length
              ? `<div class="bc-table-wrap">
                  <table class="bc-table">
                    <thead><tr><th>Date</th><th>Vendor</th><th>Category</th><th class="bc-num">Amount</th><th class="bc-right"></th></tr></thead>
                    <tbody>
                      ${[...state.expenses]
                        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                        .map(
                          (e) => `<tr>
                            <td>${esc(formatDate(e.date))}</td>
                            <td><strong>${esc(e.vendor || 'Expense')}</strong>${e.note ? `<div class="bc-text-xs bc-text-muted">${esc(e.note)}</div>` : ''}</td>
                            <td><span class="bc-type-tag">${esc(e.category)}</span></td>
                            <td class="bc-num"><strong>${esc(formatMoney(e.amount, e.currency || defaultCur))}</strong></td>
                            <td class="bc-right"><button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-expense" data-id="${esc(e.id)}" title="Delete">${icon('trash', 14)}</button></td>
                          </tr>`,
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
              : `<div class="bc-empty"><p>No expenses logged yet.</p></div>`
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

export function bindExpensesEvents(root, ctx) {
  root.querySelector('[data-action="export-exp-csv"]')?.addEventListener('click', () => {
    exportExpensesCsv(ctx.getState().expenses);
    ctx.toast('Exported expenses CSV.', 'success');
  });

  root.querySelector('[data-action="add-expense"]')?.addEventListener('click', () => {
    const host = document.getElementById('modal-host');
    const defaultCur = ctx.getState().business.defaultCurrency || 'INR';
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Log Expense">
          <div class="bc-modal-head">
            <h2 class="bc-modal-title">Log Business Expense</h2>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
          <form class="bc-modal-body bc-form-stack" id="exp-form">
            <div class="bc-field-row">
              <label class="bc-field"><span>Vendor / Item *</span><input type="text" name="vendor" class="bc-input" required placeholder="e.g. Jio Fiber, Figma, Domain" /></label>
              <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
            </div>
            <div class="bc-field-row">
              <label class="bc-field"><span>Category</span>
                <select name="category" class="bc-input">${APP_CONFIG.expenseCategories.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
              </label>
              <label class="bc-field"><span>Currency</span>
                <select name="currency" class="bc-input">${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code}</option>`).join('')}</select>
              </label>
            </div>
            <label class="bc-field"><span>Amount *</span><input type="number" step="0.01" min="0.01" name="amount" class="bc-input" required /></label>
            <label class="bc-field"><span>Note / Bill Ref</span><input type="text" name="note" class="bc-input" placeholder="Optional memo" /></label>
            <div class="bc-modal-foot">
              <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
              <button type="submit" class="bc-btn bc-btn-primary">Save Expense</button>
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
      ctx.updateState((s) => {
        s.expenses.unshift({
          id: uid('exp'),
          date: f.date.value || todayIso(),
          vendor: f.vendor.value.trim(),
          category: f.category.value,
          currency: f.currency.value,
          amount: Number(f.amount.value) || 0,
          note: f.note.value.trim(),
        });
      });
      host.innerHTML = '';
      ctx.toast('Expense logged.', 'success');
    });
  });

  root.querySelectorAll('[data-action="delete-expense"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.updateState((s) => {
        s.expenses = s.expenses.filter((e) => e.id !== btn.dataset.id);
      });
      ctx.toast('Expense removed.', 'info');
    });
  });
}
