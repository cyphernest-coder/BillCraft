import { addDaysIso, esc, formatDate, formatMoney, round2, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { resolveGstMode } from '../lib/india.js';
import { bumpSequence, generateNextNumber, getClientById, logAudit } from '../lib/store.js';

let filterStatus = 'unbilled'; // 'unbilled' | 'billed' | 'all'
let tickerId = null;

function formatElapsed(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function stopTicker() {
  if (tickerId) {
    clearInterval(tickerId);
    tickerId = null;
  }
}

export function renderTimeTrackerView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const entries = state.timeEntries || [];
  const timer = state.activeTimer || null;

  const unbilled = entries.filter((e) => !e.billedDocId);
  const billed = entries.filter((e) => Boolean(e.billedDocId));
  const unbilledHours = round2(unbilled.reduce((s, e) => s + Number(e.hours || 0), 0));
  const unbilledAmount = round2(unbilled.reduce((s, e) => s + Number(e.hours || 0) * Number(e.rate || 0), 0));
  const billedHours = round2(billed.reduce((s, e) => s + Number(e.hours || 0), 0));

  const visible = (filterStatus === 'unbilled' ? unbilled : filterStatus === 'billed' ? billed : entries)
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const elapsedMs = timer?.startedAt ? Date.now() - timer.startedAt : 0;

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Project Time Tracker</h1>
          <p class="bc-page-sub">Track billable hours with a live timer (survives page refreshes) and convert unbilled entries into a GST invoice in 1 click.</p>
        </div>
        <div class="bc-head-actions">
          ${unbilled.length ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="bill-all-unbilled">${icon('fileText', 15)} Convert Unbilled → Invoice</button>` : ''}
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-time-manual">${icon('plus', 15)} Log Hours</button>
        </div>
      </div>

      <div class="bc-kpi-grid bc-kpi-3">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Unbilled Hours</div>
          <div class="bc-kpi-val">${esc(unbilledHours.toFixed(2))} h</div>
          <div class="bc-kpi-meta">${unbilled.length} open entry(ies)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Unbilled Value (${esc(cur)})</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(unbilledAmount, cur))}</div>
          <div class="bc-kpi-meta">Ready to convert to invoice</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Billed Hours</div>
          <div class="bc-kpi-val">${esc(billedHours.toFixed(2))} h</div>
          <div class="bc-kpi-meta">${billed.length} invoiced entry(ies)</div>
        </div>
      </div>

      <div class="bc-card bc-timer-card">
        <div class="bc-timer-row">
          <div class="bc-timer-fields">
            <input type="text" id="tm-task" class="bc-input" placeholder="What are you working on?" value="${esc(timer?.task || '')}" ${timer ? 'disabled' : ''} />
            <select id="tm-client" class="bc-input" ${timer ? 'disabled' : ''}>
              <option value="">— Any Client —</option>
              ${state.clients.map((c) => `<option value="${esc(c.id)}" ${timer?.clientId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
            <input type="number" id="tm-rate" step="0.01" min="0" class="bc-input" style="max-width:130px;" placeholder="Rate/hr (${esc(cur)})" value="${esc(timer?.rate ?? 1500)}" ${timer ? 'disabled' : ''} />
          </div>
          <div class="bc-timer-ctrl">
            <span class="bc-timer-display ${timer ? 'running' : ''}" id="tm-clock">${formatElapsed(elapsedMs)}</span>
            ${
              timer
                ? `<button type="button" class="bc-btn bc-btn-danger" id="tm-stop-btn">${icon('ban', 15)} Stop & Save</button>`
                : `<button type="button" class="bc-btn bc-btn-primary" id="tm-start-btn">${icon('clock', 15)} Start Timer</button>`
            }
          </div>
        </div>
      </div>

      <div class="bc-card">
        <div class="bc-toolbar">
          <div class="bc-filter-pills">
            ${[
              ['unbilled', `Unbilled (${unbilled.length})`],
              ['billed', `Billed (${billed.length})`],
              ['all', `All (${entries.length})`],
            ]
              .map(([k, lbl]) => `<button type="button" class="bc-pill ${filterStatus === k ? 'active' : ''}" data-tm-filter="${k}">${esc(lbl)}</button>`)
              .join('')}
          </div>
        </div>
        ${
          visible.length
            ? `<div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Date</th><th>Task / Project</th><th>Client</th><th class="bc-num">Hours</th><th class="bc-num">Rate/hr</th><th class="bc-num">Amount</th><th>Status</th><th class="bc-right">Actions</th></tr></thead>
                  <tbody>
                    ${visible
                      .map((e) => {
                        const cl = getClientById(e.clientId);
                        const amt = round2((Number(e.hours) || 0) * (Number(e.rate) || 0));
                        return `<tr>
                          <td>${esc(formatDate(e.date))}</td>
                          <td><strong>${esc(e.task || 'Billable Work')}</strong></td>
                          <td>${esc(cl?.name || '—')}</td>
                          <td class="bc-num">${esc(Number(e.hours || 0).toFixed(2))}</td>
                          <td class="bc-num">${esc(formatMoney(e.rate || 0, e.currency || cur))}</td>
                          <td class="bc-num"><strong>${esc(formatMoney(amt, e.currency || cur))}</strong></td>
                          <td>${e.billedDocId ? `<a href="#/builder?id=${encodeURIComponent(e.billedDocId)}" class="bc-badge bc-badge-paid">Billed</a>` : `<span class="bc-badge bc-badge-partial">Unbilled</span>`}</td>
                          <td class="bc-right">
                            <div class="bc-row-actions">
                              ${!e.billedDocId ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Convert to Invoice" data-action="bill-one-time" data-id="${esc(e.id)}">${icon('convert', 14)}</button>` : ''}
                              <button type="button" class="bc-icon-btn bc-danger-icon" title="Delete" data-action="del-time" data-id="${esc(e.id)}">${icon('trash', 14)}</button>
                            </div>
                          </td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="bc-empty"><p>No time entries yet. Start the live timer above or log hours manually.</p></div>`
        }
      </div>
    </div>`;
}

function convertEntriesToInvoice(entryIds, ctx) {
  const s = ctx.getState();
  const entries = (s.timeEntries || []).filter((e) => entryIds.includes(e.id) && !e.billedDocId);
  if (!entries.length) {
    ctx.toast('No unbilled time entries selected.', 'info');
    return;
  }
  const clientId = entries.find((e) => e.clientId)?.clientId || s.clients[0]?.id || '';
  const client = getClientById(clientId);
  const b = s.business;
  const cur = client?.currency || b.defaultCurrency || 'INR';
  const pos = client?.stateCode || b.stateCode || '';
  const taxMode = resolveGstMode({ business: b, client, placeOfSupply: pos });
  const days = Math.max(0, Number(b.defaultTermsDays) || 14);
  const newId = uid('doc');

  ctx.updateState((st) => {
    const number = generateNextNumber('invoice');
    st.documents.unshift({
      id: newId,
      type: 'invoice',
      number,
      poNumber: '',
      clientId,
      placeOfSupply: pos,
      issueDate: todayIso(),
      dueDate: addDaysIso(todayIso(), days),
      status: 'draft',
      currency: cur,
      taxMode,
      taxLabel: b.defaultTaxLabel || 'GST',
      taxRate: taxMode === 'none' ? 0 : Number(b.defaultTaxRate ?? 18),
      discountType: 'percent',
      discountValue: 0,
      template: b.template || 'studio',
      printFormat: b.printFormat || 'a4',
      accentColor: b.accentColor || '#059669',
      items: entries.map((e) => ({
        id: uid('it'),
        description: `${e.task || 'Billable Work'} (${e.date})`,
        hsn: b.defaultHsn || '998314',
        qty: round2(Number(e.hours) || 0),
        rate: round2(Number(e.rate) || 0),
        discountPct: 0,
        taxRate: '',
      })),
      payments: [],
      notes: b.defaultNotes || '',
      terms: `Net ${days} days.`,
      showUpiQr: Boolean(cur === 'INR' && b.upiId),
      createdAt: todayIso(),
    });
    bumpSequence('invoice');
    for (const e of st.timeEntries || []) {
      if (entryIds.includes(e.id)) e.billedDocId = newId;
    }
    logAudit('Converted Time to Invoice', `${entries.length} time entry(ies) → ${number}`);
  });
  ctx.toast(`Created draft invoice from ${entries.length} time entry(ies)!`, 'success');
  window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
}

export function bindTimeTrackerEvents(root, ctx) {
  stopTicker();
  const activeTimer = ctx.getState().activeTimer;
  if (activeTimer?.startedAt) {
    tickerId = setInterval(() => {
      const clock = document.getElementById('tm-clock');
      if (!clock) {
        stopTicker();
        return;
      }
      clock.textContent = formatElapsed(Date.now() - activeTimer.startedAt);
    }, 1000);
  }

  root.querySelectorAll('[data-tm-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      filterStatus = b.dataset.tmFilter;
      ctx.rerender();
    }),
  );

  root.querySelector('#tm-start-btn')?.addEventListener('click', () => {
    const task = root.querySelector('#tm-task')?.value.trim() || 'Billable Work';
    const clientId = root.querySelector('#tm-client')?.value || '';
    const rate = Math.max(0, Number(root.querySelector('#tm-rate')?.value) || 0);
    ctx.updateState((s) => {
      s.activeTimer = { startedAt: Date.now(), task, clientId, rate };
    });
    ctx.toast('Timer started!', 'success');
  });

  root.querySelector('#tm-stop-btn')?.addEventListener('click', () => {
    stopTicker();
    ctx.updateState((s) => {
      const t = s.activeTimer;
      if (!t?.startedAt) return;
      const hours = Math.max(0.02, round2((Date.now() - t.startedAt) / 3600000));
      s.timeEntries = s.timeEntries || [];
      s.timeEntries.unshift({
        id: uid('tm'),
        date: todayIso(),
        task: t.task || 'Billable Work',
        clientId: t.clientId || '',
        hours,
        rate: Number(t.rate) || 0,
        currency: s.business.defaultCurrency || 'INR',
        billedDocId: '',
      });
      s.activeTimer = null;
      logAudit('Logged Time', `${t.task}: ${hours}h`);
    });
    ctx.toast('Timer stopped and saved!', 'success');
  });

  root.querySelector('[data-action="add-time-manual"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    const cur = s.business.defaultCurrency || 'INR';
    const host = document.getElementById('modal-host');
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Log Hours">
          <div class="bc-modal-head"><h2 class="bc-modal-title">Log Billable Hours</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
          <form class="bc-modal-body bc-form-stack" id="tm-manual-form">
            <label class="bc-field"><span>Task / Project *</span><input type="text" name="task" class="bc-input" required placeholder="e.g. API Integration" /></label>
            <label class="bc-field"><span>Client</span><select name="clientId" class="bc-input"><option value="">— Any Client —</option>${s.clients.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
            <div class="bc-field-row">
              <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
              <label class="bc-field"><span>Hours *</span><input type="number" step="0.01" min="0.01" name="hours" class="bc-input" value="1" required /></label>
              <label class="bc-field"><span>Rate/hr (${esc(cur)})</span><input type="number" step="0.01" min="0" name="rate" class="bc-input" value="1500" required /></label>
            </div>
            <div class="bc-modal-foot"><button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button><button type="submit" class="bc-btn bc-btn-primary">Save Entry</button></div>
          </form>
        </div>
      </div>`;
    host.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', (e) => { if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = ''; }));
    host.querySelector('#tm-manual-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      ctx.updateState((st) => {
        st.timeEntries = st.timeEntries || [];
        st.timeEntries.unshift({
          id: uid('tm'),
          date: f.date.value || todayIso(),
          task: f.task.value.trim(),
          clientId: f.clientId.value,
          hours: round2(Number(f.hours.value) || 0),
          rate: round2(Number(f.rate.value) || 0),
          currency: cur,
          billedDocId: '',
        });
        logAudit('Logged Time', `${f.task.value.trim()}: ${f.hours.value}h`);
      });
      host.innerHTML = '';
      ctx.toast('Hours logged.', 'success');
    });
  });

  root.querySelector('[data-action="bill-all-unbilled"]')?.addEventListener('click', () => {
    const ids = (ctx.getState().timeEntries || []).filter((e) => !e.billedDocId).map((e) => e.id);
    convertEntriesToInvoice(ids, ctx);
  });

  root.querySelectorAll('[data-action="bill-one-time"]').forEach((b) =>
    b.addEventListener('click', () => convertEntriesToInvoice([b.dataset.id], ctx)),
  );

  root.querySelectorAll('[data-action="del-time"]').forEach((b) =>
    b.addEventListener('click', () => {
      const entry = (ctx.getState().timeEntries || []).find((e) => e.id === b.dataset.id);
      if (!entry) return;
      ctx.confirm(`Delete time entry "${entry.task || 'Entry'}"?`, 'This cannot be undone.', () => {
        ctx.updateState((s) => {
          s.timeEntries = (s.timeEntries || []).filter((e) => e.id !== entry.id);
          logAudit('Deleted Time Entry', entry.task || entry.id);
        });
        ctx.toast('Time entry deleted.', 'info');
      });
    }),
  );
}
