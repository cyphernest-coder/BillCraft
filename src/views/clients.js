import { APP_CONFIG } from '../config/pricing.js';
import { getSampleClientsCsv, previewClientsCsvImport } from '../lib/csv_import.js';
import { downloadFile, exportClientsCsv } from '../lib/exports.js';
import { computeDocumentTotals, esc, formatMoney, getEffectiveStatus, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { INDIAN_STATES, getStateByCode, validateGstin } from '../lib/india.js';
import { getClientById, logAudit } from '../lib/store.js';
import { renderClientStatementHtml } from '../lib/templates.js';

let searchQuery = '';
let filterMode = 'all'; // 'all' | 'due' | 'b2b'

export function renderClientsView(state) {
  const enriched = state.clients.map((c) => {
    const invoices = state.documents.filter((d) => d.clientId === c.id && d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
    const creditNotes = state.documents.filter((d) => d.clientId === c.id && d.type === 'credit_note' && getEffectiveStatus(d) !== 'void');
    const cur = c.currency || state.business.defaultCurrency || 'INR';
    const billed = invoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
    const cnSum = creditNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
    const due = invoices.reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0);
    const overdueCount = invoices.filter((d) => getEffectiveStatus(d) === 'overdue').length;
    return { c, cur, billed, cnSum, due, invoicesCount: invoices.length, overdueCount };
  });

  const filtered = enriched.filter(({ c, due }) => {
    if (filterMode === 'due' && due <= 0.01) return false;
    if (filterMode === 'b2b' && !c.taxId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = `${c.name} ${c.contactName || ''} ${c.email || ''} ${c.phone || ''} ${c.taxId || ''} ${c.state || ''} ${c.category || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Customers & CRM</h1>
          <p class="bc-page-sub">Manage GSTINs (Mod-36 checked), state codes, bulk CSV import, balances, credit notes & Account Statements.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="import-clients-csv">${icon('upload', 15)} Import CSV</button>
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-clients-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-client">${icon('plus', 15)} Add Client</button>
        </div>
      </div>

      <div class="bc-card">
        <div class="bc-toolbar">
          <div class="bc-filter-pills">
            ${[
              ['all', `All (${state.clients.length})`],
              ['due', 'With Balance Due'],
              ['b2b', 'B2B (GSTIN)'],
            ]
              .map(([k, lbl]) => `<button type="button" class="bc-pill ${filterMode === k ? 'active' : ''}" data-cl-filter="${k}">${esc(lbl)}</button>`)
              .join('')}
          </div>
          <div class="bc-search-box">
            ${icon('search', 15)}
            <input type="search" id="cl-search" placeholder="Search name, GSTIN, state, phone..." value="${esc(searchQuery)}" />
          </div>
        </div>

        ${
          filtered.length
            ? `<div class="bc-client-grid" style="margin-top:14px;">
                ${filtered
                  .map(
                    ({ c, cur, billed, cnSum, due, invoicesCount, overdueCount }) => `
                      <div class="bc-card bc-client-card">
                        <div class="bc-client-head">
                          <div class="bc-client-avatar">${esc((c.name || 'C').slice(0, 2).toUpperCase())}</div>
                          <div class="bc-client-info">
                            <h3>${esc(c.name)}</h3>
                            <div class="bc-text-sm bc-text-muted">${esc(c.contactName || c.state || c.email || 'Client profile')}${c.category ? ' · ' + esc(c.category) : ''}</div>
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
                          <div><span>Invoices</span><strong>${invoicesCount}</strong></div>
                        </div>
                        ${cnSum > 0 ? `<div class="bc-text-xs bc-text-muted">Credit Notes issued: ${esc(formatMoney(cnSum, cur))}</div>` : ''}
                        <div class="bc-client-foot">
                          <a href="#/builder?type=invoice&clientId=${encodeURIComponent(c.id)}" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('plus', 13)} Invoice</a>
                          <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="client-statement" data-id="${esc(c.id)}">${icon('statement', 13)} Statement</button>
                        </div>
                      </div>`,
                  )
                  .join('')}
              </div>`
            : `<div class="bc-empty">
                <p>No clients match this filter yet.</p>
                <div class="bc-inline-group" style="justify-content:center;">
                  <button type="button" class="bc-btn bc-btn-secondary" data-action="import-clients-csv">Import CSV</button>
                  <button type="button" class="bc-btn bc-btn-primary" data-action="add-client">Add Client</button>
                </div>
              </div>`
        }
      </div>
    </div>
  `;
}

function openStatementModal(clientId, ctx) {
  const client = getClientById(clientId);
  if (!client) return;
  const s = ctx.getState();
  const invoices = s.documents.filter((d) => d.clientId === client.id && (d.type === 'invoice' || d.type === 'debit_note'));
  const creditNotes = s.documents.filter((d) => d.clientId === client.id && d.type === 'credit_note' && getEffectiveStatus(d) !== 'void');
  const cnTotal = creditNotes.reduce((sum, d) => sum + computeDocumentTotals(d).total, 0);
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
          ${cnTotal > 0 ? `<p class="bc-text-sm bc-text-muted" style="margin-top:10px;">Note: ${creditNotes.length} Credit Note(s) totaling <strong>${esc(formatMoney(cnTotal, client.currency || s.business.defaultCurrency || 'INR'))}</strong> are issued against this customer.</p>` : ''}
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

function openClientsCsvImportModal(ctx) {
  const host = document.getElementById('modal-host');
  let preview = null;
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="Import Clients CSV">
        <div class="bc-modal-head">
          <div>
            <h2 class="bc-modal-title">Bulk Import Customers (CSV)</h2>
            <p class="bc-modal-sub">Every GSTIN is validated with the official Mod-36 checksum before saving.</p>
          </div>
          <button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <div class="bc-inline-group" style="flex-wrap:wrap;">
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="cl-sample-csv">${icon('download', 14)} Download Sample CSV</button>
            <label class="bc-btn bc-btn-primary bc-btn-sm">${icon('upload', 14)} Choose CSV File<input type="file" id="cl-csv-file" accept=".csv,text/csv" hidden /></label>
          </div>
          <div id="cl-csv-preview"></div>
          <div class="bc-modal-foot">
            <label class="bc-check" style="margin-right:auto;"><input type="checkbox" id="cl-skip-dups" checked /><span>Skip duplicate names / GSTINs</span></label>
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="button" class="bc-btn bc-btn-primary" id="cl-csv-commit" disabled>Import Valid Rows</button>
          </div>
        </div>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#cl-sample-csv')?.addEventListener('click', () => {
    downloadFile('billcraft-sample-clients.csv', getSampleClientsCsv(), 'text/csv;charset=utf-8');
  });

  const commitBtn = host.querySelector('#cl-csv-commit');
  const box = host.querySelector('#cl-csv-preview');

  host.querySelector('#cl-csv-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    preview = previewClientsCsvImport(await file.text(), ctx.getState().clients);
    if (!preview.ok) {
      box.innerHTML = `<div class="bc-banner-warn">${esc(preview.error)}</div>`;
      commitBtn.disabled = true;
      return;
    }
    const allRows = [
      ...preview.invalidRows.map((r) => ({ ...r, invalid: true })),
      ...preview.validRows.map((r) => ({ ...r, invalid: false })),
    ];
    box.innerHTML = `
      <div class="bc-text-sm" style="margin-bottom:8px;"><strong>${preview.validRows.length}</strong> valid · <strong class="bc-kpi-danger">${preview.invalidRows.length}</strong> invalid (blocked until fixed)</div>
      <div class="bc-table-wrap bc-csv-preview-wrap">
        <table class="bc-table">
          <thead><tr><th>Row</th><th>Name</th><th>GSTIN</th><th>State</th><th>Phone</th><th>Status</th></tr></thead>
          <tbody>
            ${allRows
              .map(
                (r) => `<tr class="${r.invalid ? 'bc-row-invalid' : r.duplicate ? 'bc-row-dup' : ''}">
                  <td>${r.rowNum}</td>
                  <td><strong>${esc(r.record.name || '—')}</strong></td>
                  <td class="bc-text-xs">${esc(r.record.taxId || '—')}</td>
                  <td>${esc(r.record.state || '—')}</td>
                  <td class="bc-text-xs">${esc(r.record.phone || '—')}</td>
                  <td class="bc-text-xs">${r.invalid ? `<span class="bc-kpi-danger">${esc(r.issues.join(', '))}</span>` : r.duplicate ? '<span class="bc-badge bc-badge-partial">Duplicate</span>' : '<span class="bc-badge bc-badge-paid">Ready</span>'}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>`;
    commitBtn.disabled = preview.validRows.length === 0;
  });

  commitBtn?.addEventListener('click', () => {
    if (!preview?.ok) return;
    const skipDups = host.querySelector('#cl-skip-dups')?.checked;
    const toAdd = preview.validRows.filter((r) => !(skipDups && r.duplicate)).map((r) => r.record);
    ctx.updateState((s) => {
      s.clients.unshift(...toAdd);
      logAudit('Imported Clients CSV', `${toAdd.length} customer(s)`);
    });
    host.innerHTML = '';
    ctx.toast(`Imported ${toAdd.length} customer(s).`, 'success');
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
            <label class="bc-field"><span>Category</span><input type="text" name="category" class="bc-input" value="${esc(existing?.category || '')}" placeholder="e.g. Retail, Agency" /></label>
            <label class="bc-field"><span>Preferred Currency</span>
              <select name="currency" class="bc-input">
                ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Email</span><input type="email" name="email" class="bc-input" value="${esc(existing?.email || '')}" placeholder="accounts@client.com" /></label>
            <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" name="phone" class="bc-input" value="${esc(existing?.phone || '')}" placeholder="Enter phone number" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field">
              <span>GSTIN / Tax ID (optional)</span>
              <input type="text" name="taxId" id="cl-gstin-input" class="bc-input bc-mono-input" value="${esc(existing?.taxId || '')}" placeholder="15-char GSTIN (optional)" style="text-transform:uppercase;" />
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
          <label class="bc-field"><span>Notes (internal CRM)</span><input type="text" name="notes" class="bc-input" value="${esc(existing?.notes || '')}" placeholder="Payment terms, contact preference..." /></label>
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
      category: f.category.value.trim(),
      currency: f.currency.value,
      email: f.email.value.trim(),
      phone: f.phone.value.trim(),
      address: f.address.value.trim(),
      shippingAddress: f.shippingAddress.value.trim(),
      notes: f.notes.value.trim(),
      stateCode: stObj?.code || '',
      state: stObj?.name || '',
      taxId: f.taxId.value.trim().toUpperCase(),
      createdAt: existing?.createdAt || todayIso(),
    };
    ctx.updateState((s) => {
      const idx = s.clients.findIndex((c) => c.id === savedId);
      if (idx >= 0) s.clients[idx] = { ...s.clients[idx], ...data };
      else s.clients.unshift(data);
      logAudit(existing ? 'Updated Client' : 'Added Client', data.name);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Client updated.' : 'Client added!', 'success');
    onSaved?.(savedId);
  });
}

export function bindClientsEvents(root, ctx) {
  root.querySelectorAll('[data-cl-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      filterMode = b.dataset.clFilter;
      ctx.rerender();
    }),
  );
  const search = root.querySelector('#cl-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('cl-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });
  root.querySelectorAll('[data-action="add-client"]').forEach((btn) =>
    btn.addEventListener('click', () => openClientModal(null, ctx)),
  );
  root.querySelectorAll('[data-action="edit-client"]').forEach((btn) =>
    btn.addEventListener('click', () => openClientModal(btn.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="client-statement"]').forEach((btn) =>
    btn.addEventListener('click', () => openStatementModal(btn.dataset.id, ctx)),
  );
  root.querySelector('[data-action="import-clients-csv"]')?.addEventListener('click', () => openClientsCsvImportModal(ctx));
  root.querySelectorAll('[data-action="delete-client"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = getClientById(btn.dataset.id);
      if (!c) return;
      ctx.confirm(`Delete client "${c.name}"?`, 'Existing invoices stay intact with snapshots.', () => {
        ctx.updateState((s) => {
          s.clients = s.clients.filter((cl) => cl.id !== c.id);
          logAudit('Deleted Client', c.name);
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
