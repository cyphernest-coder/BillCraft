import { getCurrentUser } from '../lib/auth.js';
import { renderCashflowChart, renderStatusDonut } from '../lib/charts.js';
import { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, monthKey, todayIso } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { getClientById } from '../lib/store.js';

export function renderDashboardView(state) {
  const defaultCur = state.business.defaultCurrency || 'INR';
  const invoices = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
  const primaryInvoices = invoices.filter((d) => (d.currency || defaultCur) === defaultCur);
  const otherCurInvoices = invoices.filter((d) => (d.currency || defaultCur) !== defaultCur);
  const primaryExpenses = state.expenses.filter((e) => (e.currency || defaultCur) === defaultCur);

  let totalBilled = 0;
  let totalCollected = 0;
  let totalPending = 0;
  let totalOverdue = 0;
  let totalGst = 0;
  const statusCounts = { paid: 0, sent: 0, partial: 0, overdue: 0, draft: 0 };

  for (const inv of invoices) {
    const st = getEffectiveStatus(inv);
    if (statusCounts[st] !== undefined) statusCounts[st]++;
  }

  for (const inv of primaryInvoices) {
    const t = computeDocumentTotals(inv);
    const st = getEffectiveStatus(inv);
    totalBilled += t.total;
    totalCollected += t.amountPaid;
    totalGst += t.taxTotal;
    if (st === 'overdue') totalOverdue += t.balanceDue;
    else if (st !== 'paid' && st !== 'draft') totalPending += t.balanceDue;
  }

  const totalExpenses = primaryExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netProfit = totalCollected - totalExpenses;

  const now = new Date();
  const series = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    let revenue = 0;
    for (const inv of primaryInvoices) {
      for (const p of inv.payments || []) {
        if (monthKey(p.date) === key) revenue += Number(p.amount || 0);
      }
      if (!inv.payments?.length && inv.status === 'paid' && monthKey(inv.issueDate) === key) {
        revenue += computeDocumentTotals(inv).total;
      }
    }
    const expenses = primaryExpenses.filter((e) => monthKey(e.date) === key).reduce((s, e) => s + Number(e.amount || 0), 0);
    series.push({ key, label, revenue, expenses });
  }

  const overdueList = invoices
    .filter((d) => getEffectiveStatus(d) === 'overdue')
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

  const recentDocs = [...state.documents]
    .sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || ''))
    .slice(0, 6);

  const otherSummary = {};
  for (const inv of otherCurInvoices) {
    const cur = inv.currency || 'USD';
    const t = computeDocumentTotals(inv);
    otherSummary[cur] = otherSummary[cur] || { billed: 0, due: 0 };
    otherSummary[cur].billed += t.total;
    otherSummary[cur].due += t.balanceDue;
  }

  const needsSetup = !state.onboardingComplete || !state.business.name;
  const user = getCurrentUser();

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Overview</h1>
          <p class="bc-page-sub">
            Welcome${user?.name ? ', ' + esc(user.name) : ''}! Financial summary in ${esc(defaultCur)} as of ${formatDate(todayIso())}.
          </p>
        </div>
        <div class="bc-head-actions">
          <a href="#/builder?type=quote" class="bc-btn bc-btn-secondary">${icon('plus', 15)} New Quote</a>
          <a href="${needsSetup ? '#/setup' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">${icon('plus', 15)} Make Invoice</a>
        </div>
      </div>

      ${
        needsSetup || state.clients.length === 0 || state.documents.length === 0
          ? (() => {
              const hasBiz = Boolean(state.onboardingComplete && state.business.name);
              const hasClient = state.clients.length > 0;
              const hasDoc = state.documents.length > 0;
              const doneCount = [hasBiz, hasClient, hasDoc].filter(Boolean).length;
              return `<div class="bc-setup-cta-card">
                <div style="flex:1;min-width:240px;">
                  <h3>${icon('wand', 18)} Getting Started (${doneCount}/3 complete)</h3>
                  <p style="margin-bottom:10px;">Set up your GST profile, add a customer, and create your first invoice — everything saves locally automatically.</p>
                  <div class="bc-inline-group" style="flex-wrap:wrap;gap:8px;">
                    <a href="#/setup" class="bc-badge ${hasBiz ? 'bc-badge-paid' : 'bc-badge-neutral'}" style="text-decoration:none;padding:6px 10px;">${hasBiz ? '✓' : '1.'} Business &amp; GST Setup</a>
                    <a href="#/clients" class="bc-badge ${hasClient ? 'bc-badge-paid' : 'bc-badge-neutral'}" style="text-decoration:none;padding:6px 10px;">${hasClient ? '✓' : '2.'} Add First Customer</a>
                    <a href="${needsSetup ? '#/setup' : '#/builder?type=invoice'}" class="bc-badge ${hasDoc ? 'bc-badge-paid' : 'bc-badge-neutral'}" style="text-decoration:none;padding:6px 10px;">${hasDoc ? '✓' : '3.'} Create First Invoice</a>
                  </div>
                </div>
                <div class="bc-inline-group">
                  <a href="${!hasBiz ? '#/setup' : !hasClient ? '#/clients' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">${icon('arrowRight', 15)} ${!hasBiz ? 'Start Setup Wizard' : !hasClient ? 'Add Customer' : 'Create Invoice'}</a>
                </div>
              </div>`;
            })()
          : ''
      }

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Collected Revenue (${esc(defaultCur)})</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalCollected, defaultCur))}</div>
          <div class="bc-kpi-meta">Out of ${esc(formatMoney(totalBilled, defaultCur))} billed</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Pending Payment</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalPending, defaultCur))}</div>
          <div class="bc-kpi-meta">${statusCounts.sent + statusCounts.partial} open invoice(s)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Overdue</div>
          <div class="bc-kpi-val ${totalOverdue > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(totalOverdue, defaultCur))}</div>
          <div class="bc-kpi-meta">${statusCounts.overdue} invoice(s) past due</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Net Profit / GST</div>
          <div class="bc-kpi-val">${esc(formatMoney(netProfit, defaultCur))}</div>
          <div class="bc-kpi-meta"><a href="#/gst-report" class="bc-link-sm">GST collected: ${esc(formatMoney(totalGst, defaultCur))}</a></div>
        </div>
      </div>

      ${
        Object.keys(otherSummary).length
          ? `<div class="bc-multi-cur-bar">
              <span>Other currencies tracked separately:</span>
              ${Object.entries(otherSummary)
                .map(([cur, v]) => `<span class="bc-chip">${esc(cur)}: ${esc(formatMoney(v.billed, cur))} billed (${esc(formatMoney(v.due, cur))} due)</span>`)
                .join('')}
            </div>`
          : ''
      }

      <div class="bc-dash-grid">
        <div class="bc-card">
          <div class="bc-card-head">
            <h3>6-Month Cashflow (${esc(defaultCur)})</h3>
            <a href="#/expenses" class="bc-link-sm">Expenses ${icon('arrowRight', 13)}</a>
          </div>
          ${renderCashflowChart(series, defaultCur)}
        </div>
        <div class="bc-card">
          <div class="bc-card-head">
            <h3>Invoice Status</h3>
            <a href="#/documents" class="bc-link-sm">View all ${icon('arrowRight', 13)}</a>
          </div>
          ${renderStatusDonut([
            { label: 'Paid', count: statusCounts.paid, color: '#059669' },
            { label: 'Sent', count: statusCounts.sent, color: '#0284c7' },
            { label: 'Partial', count: statusCounts.partial, color: '#d97706' },
            { label: 'Overdue', count: statusCounts.overdue, color: '#dc2626' },
            { label: 'Draft', count: statusCounts.draft, color: '#94a3b8' },
          ])}
        </div>
      </div>

      ${
        overdueList.length
          ? `<div class="bc-card bc-alert-card">
              <div class="bc-card-head">
                <h3 class="bc-danger-title">${icon('alert', 17)} Overdue Follow-Ups (${overdueList.length})</h3>
                <span class="bc-text-sm bc-text-muted">Send a WhatsApp or Email nudge in 1 click</span>
              </div>
              <div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Invoice</th><th>Client</th><th>Due Date</th><th class="bc-num">Balance Due</th><th class="bc-right">Action</th></tr></thead>
                  <tbody>
                    ${overdueList
                      .map((doc) => {
                        const c = getClientById(doc.clientId);
                        const t = computeDocumentTotals(doc);
                        return `<tr>
                          <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a></td>
                          <td>${esc(c?.name || 'Unknown')}</td>
                          <td>${esc(formatDate(doc.dueDate))}</td>
                          <td class="bc-num"><strong>${esc(formatMoney(t.balanceDue, doc.currency))}</strong></td>
                          <td class="bc-right">
                            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-action="remind-doc" data-id="${esc(doc.id)}">${icon('message', 13)} Remind</button>
                          </td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>`
          : ''
      }

      <div class="bc-card">
        <div class="bc-card-head">
          <h3>Recent Invoices & Quotes</h3>
          <a href="#/documents" class="bc-link-sm">All documents ${icon('arrowRight', 13)}</a>
        </div>
        ${
          recentDocs.length
            ? `<div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Number</th><th>Type</th><th>Client</th><th>Issue Date</th><th>Status</th><th class="bc-num">Total</th></tr></thead>
                  <tbody>
                    ${recentDocs
                      .map((doc) => {
                        const c = getClientById(doc.clientId);
                        const t = computeDocumentTotals(doc);
                        const st = getEffectiveStatus(doc);
                        return `<tr>
                          <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a></td>
                          <td><span class="bc-type-tag">${doc.type === 'quote' ? 'Quote' : 'Invoice'}</span></td>
                          <td>${esc(c?.name || '—')}</td>
                          <td>${esc(formatDate(doc.issueDate))}</td>
                          <td><span class="bc-badge bc-badge-${esc(st)}">${esc(st)}</span></td>
                          <td class="bc-num"><strong>${esc(formatMoney(t.total, doc.currency))}</strong></td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="bc-empty">
                <p>No invoices yet. Set up your company & GST details or create your first invoice now.</p>
                <div class="bc-inline-group" style="justify-content:center;">
                  <a href="${needsSetup ? '#/setup' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">Make First Invoice</a>
                </div>
              </div>`
        }
      </div>
    </div>
  `;
}

export function bindDashboardEvents(root, ctx) {
  root.querySelectorAll('[data-action="remind-doc"]').forEach((b) =>
    b.addEventListener('click', () => ctx.openReminderModal(b.dataset.id)),
  );
}
