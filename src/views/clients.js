import { APP_CONFIG } from '../config/pricing.js';
import { exportClientsCsv } from '../lib/exports.js';
import { computeDocumentTotals, esc, formatMoney, getEffectiveStatus, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { INDIAN_STATES, getStateByCode, validateGstin } from '../lib/india.js';
import { getClientById } from '../lib/store.js';
import { renderClientStatementHtml } from '../lib/templates.js';

export function renderClientsView(state) {
  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Clients</h1>
          <p class="bc-page-sub">Store GSTIN, state codes (for automatic CGST/SGST vs IGST), billing & shipping addresses, and print Account Statements.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-clients-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-client">${icon('plus', 15)} Add Client</button>
        </div>
      </div>

      ${
        state.clients.length
          ? `<div class="bc-client-grid">
              ${state.clients
                .map((c) => {
                  const invoices = state.documents.filter((d) => d.clientId === c.id && d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
                  const cur = c.currency || state.business.defaultCurrency || 'INR';
                  const billed = invoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
                  const due = invoices.reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0);
                  const overdueCount = invoices.filter((d) => getEffectiveStatus(d) === 'overdue').length;
                  return `
                    <div class="bc-card bc-client-card">
                      <div class="bc-client-head">
                        <div class="bc-client-avatar">${esc((c.name || 'C').slice(0, 2).toUpperCase())}</div>
                        <div class="bc-client-info">
                          <h3>${esc(c.name)}</h3>
                          <div class="bc-text-sm bc-text-muted">${esc(c.contactName || c.state || c.email || 'Client profile')}</div>
                        </div>
                        <div class="bc-row-actions">
                          <button type="button" class="bc-icon-btn" title="Edit Client" data-action="edit-client" data-id="${esc(c.id)}">${icon('edit', 15)}</button>
                          <button type="button" class="bc-icon-btn bc-danger-icon" title="Delete Client" data-action="delete-client" data-id="${esc(c.id)}">${icon('trash', 15)}</button>
                        </div>
                      </div>
                      <div class="bc-client-meta">
                        ${c.email ? `<div>${icon('mail', 13)} ${esc(c.email)}</div>` : ''}
                        ${c.phone ? `<div>${icon('message', 13)} ${esc(c.phone)}</div>` : ''}
                        ${c.state ? `<div>${icon('building', 13)} ${esc(c.state)}${c.stateCode ? ' (' + esc(c.stateCode) + ')' : ''}</div>` : ''}
                        ${c.taxId ? `<div>${icon('shield', 13)} GSTIN / Tax ID: ${esc(c.taxId)}</div>` : ''}
                      </div>
                      <div class="bc-client-stats">
                        <div><span>Total Billed</span><strong>${esc(formatMoney(billed, cur))}</strong></div>
                        <div><span>Balance Due</span><strong class="${overdueCount > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(due, cur))}</strong></div>
                        <div><span>Invoices</span><strong>${invoices.length}</strong></div>
                      </div>
                      <div class="bc-client-foot">
                        <a href="#/builder?type=invoice&clientId=${encodeURIComponent(c.id)}" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('plus', 13)} Invoice</a>
                        <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="client-statement" data-id="${esc(c.id)}">${icon('statement', 13)} Statement</button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
          : `<div class="bc-card bc-empty">
              <p>No clients added yet. Add your first client to start invoicing.</p>
              <button type="button" class="bc-btn bc-btn-primary" data-action="add-client">Add First Client</button>
            </div>`
      }
    </div>
  `;
}

function openStatementModal(clientId, ctx) {
  const client = getClientById(clientId);
  if (!client) return;
  const s = ctx.getState();
  const invoices = s.documents.filter((d) => d.clientId === client.id && d.type === 'invoice');
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="Account Statement">
        <div class="bc-modal-head bc-no-print">
          <h2 class="bc-modal-title">Account Statement — ${esc(client.name)}</h2>
          <div class="bc-inline-group">
            <button type="button" class="bc-btn bc-btn-primary bc-btn-sm" id="print-stmt-btn">${icon('printer', 14)} Print Statement PDF</button>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
        </div>
        <div class="bc-modal-body" id="stmt-print-area">
          ${renderClientStatementHtml(client, invoices, s.business)}
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#print-stmt-btn')?.addEventListener('click', () => {
    const area = host.querySelector('#stmt-print-area')?.innerHTML || '';
    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      const css = [...document.styleSheets]
        .map((sheet) => {
          try {
            return [...sheet.cssRules].map((r) => r.cssText).join('\n');
          } catch {
            return '';
          }
        })
        .join('\n');
      win.document.write(`<!doctype html><html><head><title>Statement_${esc(client.name)}</title><style>${css}</style></head><body style="background:#fff;padding:12mm;">${area}</body></html>`);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 250);
    } else {
      window.print();
    }
  });
}

export function openClientModal(clientId, ctx, onSaved) {
  const existing = clientId ? getClientById(clientId) : null;
  const host = document.getElementById('modal-host');
  if (!host) return;
  const defaultCur = existing?.currency || ctx.getState().business.defaultCurrency || 'INR';

  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="${existing ? 'Edit Client' : 'Add Client'}">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${existing ? 'Edit Client' : 'New Client'}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="client-form">
          <label class="bc-field"><span>Business / Client Name *</span><input type="text" name="name" class="bc-input" value="${esc(existing?.name || '')}" required placeholder="e.g. Kiran Growth Digital Pvt Ltd" /></label>
          <div class="bc-field-row">
            <label class="bc-field"><span>Contact Person</span><input type="text" name="contactName" class="bc-input" value="${esc(existing?.contactName || '')}" placeholder="e.g. Rohan Mehta" /></label>
            <label class="bc-field"><span>Preferred Currency</span>
              <select name="currency" class="bc-input">
                ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Email</span><input type="email" name="email" class="bc-input" value="${esc(existing?.email || '')}" placeholder="accounts@client.com" /></label>
            <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" name="phone" class="bc-input" value="${esc(existing?.phone || '')}" placeholder="+91 98200 12345" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field">
              <span>GSTIN / Tax ID (optional)</span>
              <input type="text" name="taxId" id="cl-gstin-input" class="bc-input bc-mono-input" value="${esc(existing?.taxId || '')}" placeholder="e.g. 27AABCV5678G1Z9" style="text-transform:uppercase;" />
              <span class="bc-text-xs bc-text-muted" id="cl-gstin-hint"></span>
            </label>
            <label class="bc-field"><span>State (for GST split)</span>
              <select name="stateCode" id="cl-state-select" class="bc-input">
                <option value="">— Select State —</option>
                ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${existing?.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
              </select>
            </label>
          </div>
          <label class="bc-field"><span>Billing Address</span><textarea rows="2" name="address" class="bc-input" placeholder="Street, City, PIN">${esc(existing?.address || '')}</textarea></label>
          <label class="bc-field"><span>Shipping Address (optional)</span><input type="text" name="shippingAddress" class="bc-input" value="${esc(existing?.shippingAddress || '')}" placeholder="If different from billing address" /></label>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">${existing ? 'Save Changes' : 'Create Client'}</button>
          </div>
        </form>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );

  const gstInput = host.querySelector('#cl-gstin-input');
  const gstHint = host.querySelector('#cl-gstin-hint');
  const stateSel = host.querySelector('#cl-state-select');
  gstInput?.addEventListener('input', () => {
    const val = gstInput.value.toUpperCase();
    gstInput.value = val;
    const chk = validateGstin(val);
    if (gstHint) {
      gstHint.textContent = chk.message;
      gstHint.className = `bc-text-xs ${chk.valid ? 'bc-accent-text' : 'bc-kpi-danger'}`;
    }
    if (chk.stateCode && stateSel) stateSel.value = chk.stateCode;
  });

  host.querySelector('#client-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const savedId = existing?.id || uid('cl');
    const stObj = getStateByCode(f.stateCode.value);
    const data = {
      id: savedId,
      name: f.name.value.trim(),
      contactName: f.contactName.value.trim(),
      currency: f.currency.value,
      email: f.email.value.trim(),
      phone: f.phone.value.trim(),
      address: f.address.value.trim(),
      shippingAddress: f.shippingAddress.value.trim(),
      stateCode: stObj?.code || '',
      state: stObj?.name || '',
      taxId: f.taxId.value.trim().toUpperCase(),
      createdAt: existing?.createdAt || todayIso(),
    };
    ctx.updateState((s) => {
      const idx = s.clients.findIndex((c) => c.id === savedId);
      if (idx >= 0) s.clients[idx] = { ...s.clients[idx], ...data };
      else s.clients.unshift(data);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Client updated.' : 'Client added!', 'success');
    onSaved?.(savedId);
  });
}

export function bindClientsEvents(root, ctx) {
  root.querySelectorAll('[data-action="add-client"]').forEach((btn) =>
    btn.addEventListener('click', () => openClientModal(null, ctx)),
  );
  root.querySelectorAll('[data-action="edit-client"]').forEach((btn) =>
    btn.addEventListener('click', () => openClientModal(btn.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="client-statement"]').forEach((btn) =>
    btn.addEventListener('click', () => openStatementModal(btn.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="delete-client"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = getClientById(btn.dataset.id);
      if (!c) return;
      ctx.confirm(`Delete client "${c.name}"?`, 'Existing invoices stay intact.', () => {
        ctx.updateState((s) => {
          s.clients = s.clients.filter((cl) => cl.id !== c.id);
        });
        ctx.toast('Client removed.', 'info');
      });
    });
  });
  root.querySelector('[data-action="export-clients-csv"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    exportClientsCsv(s.clients, s.documents);
    ctx.toast('Exported clients CSV.', 'success');
  });
}
