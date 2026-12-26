import { getCurrentUser } from '../lib/auth.js';
import { renderCashflowChart, renderStatusDonut } from '../lib/charts.js';
import { addDaysIso, computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, monthKey, round2, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { DOC_TYPE_META, bumpSequence, generateNextNumber, getClientById, logAudit } from '../lib/store.js';

export function renderDashboardView(state) {
  const defaultCur = state.business.defaultCurrency || 'INR';
  const invoices = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
  const primaryInvoices = invoices.filter((d) => (d.currency || defaultCur) === defaultCur);
  const otherCurInvoices = invoices.filter((d) => (d.currency || defaultCur) !== defaultCur);
  const primaryExpenses = state.expenses.filter((e) => (e.currency || defaultCur) === defaultCur);
  const primaryPurchases = (state.purchases || []).filter((p) => (p.currency || defaultCur) === defaultCur);

  let totalBilled = 0;
  let totalCashCollected = 0;
  let totalTds = 0;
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
    totalBilled = round2(totalBilled + t.total);
    if (inv.payments?.length) {
      totalCashCollected = round2(totalCashCollected + t.netCashPaid);
      totalTds = round2(totalTds + t.tdsTotal);
    } else if (inv.status === 'paid') {
      totalCashCollected = round2(totalCashCollected + t.total);
    }
    if (!t.rcm) totalGst = round2(totalGst + t.taxTotal);
    if (st === 'overdue') totalOverdue = round2(totalOverdue + t.balanceDue);
    else if (st !== 'paid' && st !== 'draft') totalPending = round2(totalPending + t.balanceDue);
  }

  const totalExpenses = round2(primaryExpenses.reduce((s, e) => s + Number(e.amount || 0), 0));
  const totalPurchases = round2(primaryPurchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const netProfit = round2(totalCashCollected - totalExpenses - totalPurchases);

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
    const purchases = primaryPurchases.filter((p) => monthKey(p.date) === key).reduce((s, p) => s + Number(p.totalAmount || 0), 0);
    series.push({ key, label, revenue: round2(revenue), expenses: round2(expenses + purchases) });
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
                <div class="bc-inline-group" style="flex-wrap:wrap;">
                  ${!hasDoc ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="create-sample-invoice">${icon('fileText', 15)} Try Sample Invoice</button>` : ''}
                  <a href="${!hasBiz ? '#/setup' : !hasClient ? '#/clients' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">${icon('arrowRight', 15)} ${!hasBiz ? 'Start Setup Wizard' : !hasClient ? 'Add Customer' : 'Create Invoice'}</a>
                </div>
              </div>`;
            })()
          : ''
      }

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Cash Collected (${esc(defaultCur)})</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalCashCollected, defaultCur))}</div>
          <div class="bc-kpi-meta">Of ${esc(formatMoney(totalBilled, defaultCur))} billed${totalTds > 0 ? ` · TDS ${esc(formatMoney(totalTds, defaultCur))}` : ''}</div>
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
          <div class="bc-kpi-label">Cash Net Profit / GST</div>
          <div class="bc-kpi-val ${netProfit < 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(netProfit, defaultCur))}</div>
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
                        const c = getClientById(doc.clientId) || doc.clientSnapshot;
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
          <h3>Recent Invoices &amp; Documents</h3>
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
                        const c = getClientById(doc.clientId) || doc.clientSnapshot;
                        const t = computeDocumentTotals(doc);
                        const st = getEffectiveStatus(doc);
                        const meta = DOC_TYPE_META[doc.type] || DOC_TYPE_META.invoice;
                        return `<tr>
                          <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a></td>
                          <td><span class="bc-type-tag">${esc(meta.short)}</span></td>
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
                <p>No invoices yet. Create your first invoice or load a sample draft invoice to explore the builder and PDF print layout.</p>
                <div class="bc-inline-group" style="justify-content:center;flex-wrap:wrap;">
                  <button type="button" class="bc-btn bc-btn-secondary" data-action="create-sample-invoice">${icon('fileText', 15)} Try Sample Draft</button>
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

  root.querySelectorAll('[data-action="create-sample-invoice"]').forEach((b) =>
    b.addEventListener('click', () => {
      const s = ctx.getState();
      const cur = s.business.defaultCurrency || 'INR';
      const sampleDocId = uid('doc');
      ctx.updateState((st) => {
        let clientId = st.clients[0]?.id || '';
        if (!clientId) {
          clientId = uid('cl');
          st.clients.unshift({
            id: clientId,
            name: 'Sample Client Pvt Ltd',
            contactName: 'Accounts Team',
            email: 'accounts@example.in',
            phone: '',
            address: 'MG Road, Bengaluru',
            state: st.business.state || 'Karnataka',
            stateCode: st.business.stateCode || '29',
            taxId: '',
            currency: cur,
            category: 'Sample',
            notes: 'Sample customer — edit or delete anytime.',
            createdAt: todayIso(),
          });
        }
        const number = generateNextNumber('invoice');
        const termsDays = Math.max(0, Number(st.business.defaultTermsDays) || 14);
        st.documents.unshift({
          id: sampleDocId,
          type: 'invoice',
          number,
          poNumber: 'SAMPLE-DEMO',
          clientId,
          placeOfSupply: st.business.stateCode || '29',
          issueDate: todayIso(),
          dueDate: addDaysIso(todayIso(), termsDays),
          status: 'draft',
          currency: cur,
          taxMode: st.business.defaultTaxMode || 'gst_intra',
          pricingMode: 'exclusive',
          rcm: false,
          shippingCharge: 0,
          roundOffEnabled: false,
          taxLabel: st.business.defaultTaxLabel || 'GST',
          taxRate: st.business.defaultTaxMode === 'none' ? 0 : Number(st.business.defaultTaxRate ?? 18),
          discountType: 'percent',
          discountValue: 0,
          template: st.business.template || 'studio',
          printFormat: st.business.printFormat || 'a4',
          accentColor: st.business.accentColor || '#059669',
          items: [
            { id: uid('it'), catalogItemId: '', description: 'Website Design & Development (Sample)', hsn: '998314', qty: 1, rate: cur === 'INR' ? 25000 : 800, discountPct: 0, taxRate: '' },
            { id: uid('it'), catalogItemId: '', description: 'Monthly Maintenance Support (Sample)', hsn: '998313', qty: 1, rate: cur === 'INR' ? 5000 : 200, discountPct: 0, taxRate: '' },
          ],
          payments: [],
          notes: 'Sample draft invoice for exploration — edit or delete anytime.',
          terms: termsDays === 0 ? 'Due on receipt.' : `Net ${termsDays} days.`,
          showUpiQr: Boolean(cur === 'INR' && st.business.upiId),
          showPayLink: Boolean(st.business.paymentLink),
          payLink: st.business.paymentLink || '',
          createdAt: todayIso(),
        });
        bumpSequence('invoice');
        logAudit('Created Sample Invoice', number);
      });
      ctx.toast('Sample draft invoice created — feel free to edit, print, or delete it.', 'success');
      window.location.hash = `#/builder?id=${encodeURIComponent(sampleDocId)}`;
    }),
  );
}
