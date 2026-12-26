import { APP_CONFIG } from '../config/pricing.js';
import { addDaysIso, addIntervalIso, daysUntil, esc, formatDate, formatMoney, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { resolveGstMode } from '../lib/india.js';
import { bumpSequence, generateNextNumber, getClientById } from '../lib/store.js';

export function renderRecurringView(state) {
  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Recurring Retainers</h1>
          <p class="bc-page-sub">Turn repeat monthly/quarterly client retainers into 1-click GST tax invoices.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-recurring">${icon('plus', 15)} New Retainer</button>
        </div>
      </div>

      ${
        state.recurring.length
          ? `<div class="bc-client-grid">
              ${state.recurring
                .map((r) => {
                  const client = getClientById(r.clientId);
                  const total = (r.items || []).reduce((s, i) => s + Number(i.qty || 0) * Number(i.rate || 0), 0) * (1 + (r.taxMode === 'none' ? 0 : (Number(r.taxRate) || 0) / 100));
                  const dueIn = daysUntil(r.nextDate);
                  return `
                    <div class="bc-card bc-client-card">
                      <div class="bc-client-head">
                        <div class="bc-client-avatar bc-avatar-emerald">${icon('repeat', 18)}</div>
                        <div class="bc-client-info">
                          <h3>${esc(r.title)}</h3>
                          <div class="bc-text-sm bc-text-muted">${esc(client?.name || 'No client')} · ${esc(r.interval)}</div>
                        </div>
                        <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-rec" data-id="${esc(r.id)}" title="Delete">${icon('trash', 15)}</button>
                      </div>
                      <div class="bc-client-stats">
                        <div><span>Est. Total</span><strong>${esc(formatMoney(total, r.currency || 'INR'))}</strong></div>
                        <div><span>Next Bill</span><strong>${esc(formatDate(r.nextDate))}</strong></div>
                        <div><span>Status</span><strong class="${dueIn <= 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${dueIn <= 0 ? 'Due Now' : `In ${dueIn}d`}</strong></div>
                      </div>
                      <div class="bc-client-foot">
                        <button type="button" class="bc-btn bc-btn-primary bc-btn-sm" data-action="generate-rec" data-id="${esc(r.id)}">${icon('fileText', 14)} Generate Invoice</button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
          : `<div class="bc-card bc-empty">
              <p>No recurring retainer templates yet.</p>
              <button type="button" class="bc-btn bc-btn-primary" data-action="add-recurring">Create First Retainer</button>
            </div>`
      }
    </div>
  `;
}

export function bindRecurringEvents(root, ctx) {
  root.querySelectorAll('[data-action="add-recurring"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = ctx.getState();
      if (!s.clients.length) {
        ctx.toast('Add a client first before creating a retainer.', 'warning');
        window.location.hash = '#/clients';
        return;
      }
      const host = document.getElementById('modal-host');
      host.innerHTML = `
        <div class="bc-modal-backdrop" data-modal-close>
          <div class="bc-modal" role="dialog" aria-modal="true" aria-label="New Retainer">
            <div class="bc-modal-head">
              <h2 class="bc-modal-title">New Recurring Retainer</h2>
              <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
            </div>
            <form class="bc-modal-body bc-form-stack" id="rec-form">
              <label class="bc-field"><span>Retainer Title *</span><input type="text" name="title" class="bc-input" required placeholder="e.g. Monthly SEO Retainer" /></label>
              <div class="bc-field-row">
                <label class="bc-field"><span>Client</span><select name="clientId" class="bc-input">${s.clients.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
                <label class="bc-field"><span>Interval</span><select name="interval" class="bc-input"><option value="weekly">Weekly</option><option value="monthly" selected>Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></label>
              </div>
              <label class="bc-field"><span>Line Item Description *</span><input type="text" name="description" class="bc-input" required placeholder="Monthly Retainer Services" /></label>
              <div class="bc-field-row">
                <label class="bc-field"><span>Amount *</span><input type="number" step="0.01" min="1" name="rate" class="bc-input" required /></label>
                <label class="bc-field"><span>Currency</span><select name="currency" class="bc-input">${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${s.business.defaultCurrency === c.code ? 'selected' : ''}>${c.code}</option>`).join('')}</select></label>
                <label class="bc-field"><span>Next Bill Date</span><input type="date" name="nextDate" class="bc-input" value="${todayIso()}" required /></label>
              </div>
              <div class="bc-modal-foot">
                <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
                <button type="submit" class="bc-btn bc-btn-primary">Save Retainer</button>
              </div>
            </form>
          </div>
        </div>`;
      host.querySelectorAll('[data-modal-close]').forEach((el) =>
        el.addEventListener('click', (e) => {
          if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
        }),
      );
      host.querySelector('#rec-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = e.target;
        const cl = getClientById(f.clientId.value);
        const taxMode = resolveGstMode({ business: s.business, client: cl, placeOfSupply: cl?.stateCode || '' });
        ctx.updateState((st) => {
          st.recurring.unshift({
            id: uid('rec'),
            title: f.title.value.trim(),
            clientId: f.clientId.value,
            interval: f.interval.value,
            nextDate: f.nextDate.value || todayIso(),
            currency: f.currency.value,
            taxMode,
            taxLabel: st.business.defaultTaxLabel || 'GST',
            taxRate: taxMode === 'none' ? 0 : Number(st.business.defaultTaxRate ?? 18),
            items: [{ id: uid('rit'), description: f.description.value.trim(), hsn: st.business.defaultHsn || '', qty: 1, rate: Number(f.rate.value) || 0, discountPct: 0, taxRate: '' }],
            notes: st.business.defaultNotes || '',
            active: true,
          });
        });
        host.innerHTML = '';
        ctx.toast('Recurring retainer created!', 'success');
      });
    });
  });

  root.querySelectorAll('[data-action="generate-rec"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const newDocId = uid('doc');
      ctx.updateState((st) => {
        const rec = st.recurring.find((r) => r.id === btn.dataset.id);
        if (!rec) return;
        const cl = getClientById(rec.clientId);
        const dueDays = Math.max(0, Number(st.business.defaultTermsDays) || 14);
        st.documents.unshift({
          id: newDocId,
          type: 'invoice',
          number: generateNextNumber('invoice'),
          clientId: rec.clientId,
          placeOfSupply: cl?.stateCode || st.business.stateCode || '',
          issueDate: todayIso(),
          dueDate: addDaysIso(todayIso(), dueDays),
          status: 'draft',
          currency: rec.currency || 'INR',
          taxMode: rec.taxMode || 'gst_intra',
          taxLabel: rec.taxLabel || 'GST',
          taxRate: Number(rec.taxRate ?? 18),
          discountType: 'percent',
          discountValue: 0,
          template: st.business.template || 'studio',
          accentColor: st.business.accentColor || '#059669',
          items: JSON.parse(JSON.stringify(rec.items || [])),
          payments: [],
          notes: rec.notes || st.business.defaultNotes || '',
          terms: `Net ${dueDays} days.`,
          showUpiQr: Boolean((rec.currency || 'INR') === 'INR' && st.business.upiId),
          showPayLink: Boolean(st.business.paymentLink),
          payLink: st.business.paymentLink || '',
          createdAt: todayIso(),
        });
        bumpSequence('invoice');
        rec.nextDate = addIntervalIso(rec.nextDate || todayIso(), rec.interval);
      });
      ctx.toast('Invoice generated & next date rolled forward!', 'success');
      window.location.hash = `#/builder?id=${encodeURIComponent(newDocId)}`;
    });
  });

  root.querySelectorAll('[data-action="delete-rec"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rec = ctx.getState().recurring.find((r) => r.id === btn.dataset.id);
      if (!rec) return;
      ctx.confirm(`Delete retainer "${rec.title}"?`, 'Previously generated invoices stay intact.', () => {
        ctx.updateState((st) => {
          st.recurring = st.recurring.filter((r) => r.id !== rec.id);
        });
        ctx.toast('Retainer removed.', 'info');
      });
    });
  });
}
