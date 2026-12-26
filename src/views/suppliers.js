import { buildCsv, esc, formatDate, formatMoney, round2, todayIso, uid } from '../lib/format.js';
import { downloadFile } from '../lib/exports.js';
import { icon } from '../lib/icons.js';
import { INDIAN_STATES, getStateByCode, validateGstin } from '../lib/india.js';
import { getSupplierById, logAudit } from '../lib/store.js';

let activeTab = 'suppliers'; // 'suppliers' | 'purchases'

export function renderSuppliersView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const suppliers = state.suppliers || [];
  const purchases = state.purchases || [];

  const primaryPurchases = purchases.filter((p) => (p.currency || cur) === cur);
  const totalPurchased = round2(primaryPurchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const totalItc = round2(primaryPurchases.reduce((s, p) => s + Number(p.taxAmount || 0), 0));
  const totalPaid = round2(primaryPurchases.reduce((s, p) => s + Number(p.paidAmount || 0), 0));
  const payable = round2(Math.max(0, totalPurchased - totalPaid));

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Suppliers & Purchases</h1>
          <p class="bc-page-sub">Track vendor GSTINs, inward purchase bills, Input Tax Credit (ITC for GSTR-3B prep), and payables separately from operating expenses.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-purchases-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-secondary" data-action="add-purchase">${icon('plus', 15)} Purchase Bill</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-supplier">${icon('plus', 15)} Add Supplier</button>
        </div>
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Total Purchases</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalPurchased, cur))}</div>
          <div class="bc-kpi-meta">${purchases.length} bill(s) recorded</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Input GST / ITC</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalItc, cur))}</div>
          <div class="bc-kpi-meta">Synced to GSTR-3B Prep</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Paid to Suppliers</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalPaid, cur))}</div>
          <div class="bc-kpi-meta">Recorded settlements</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Payables Outstanding</div>
          <div class="bc-kpi-val ${payable > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(payable, cur))}</div>
          <div class="bc-kpi-meta">${suppliers.length} supplier profile(s)</div>
        </div>
      </div>

      <div class="bc-tabs-row">
        <button type="button" class="bc-tab-btn ${activeTab === 'suppliers' ? 'active' : ''}" data-sup-tab="suppliers">Suppliers (${suppliers.length})</button>
        <button type="button" class="bc-tab-btn ${activeTab === 'purchases' ? 'active' : ''}" data-sup-tab="purchases">Purchase Bills & ITC (${purchases.length})</button>
      </div>

      ${
        activeTab === 'purchases'
          ? `<div class="bc-card">
              <h3>Purchase Register (${purchases.length})</h3>
              ${
                purchases.length
                  ? `<div class="bc-table-wrap">
                      <table class="bc-table">
                        <thead><tr><th>Date</th><th>Bill #</th><th>Supplier</th><th class="bc-num">Taxable</th><th class="bc-num">Input GST</th><th class="bc-num">Total</th><th class="bc-num">Paid</th><th class="bc-num">Due</th><th class="bc-right">Actions</th></tr></thead>
                        <tbody>
                          ${[...purchases]
                            .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                            .map((p) => {
                              const sup = getSupplierById(p.supplierId);
                              const due = round2(Math.max(0, Number(p.totalAmount || 0) - Number(p.paidAmount || 0)));
                              return `<tr>
                                <td>${esc(formatDate(p.date))}</td>
                                <td><strong>${esc(p.billNumber || '—')}</strong></td>
                                <td>${esc(sup?.name || p.supplierName || '—')}</td>
                                <td class="bc-num">${esc(formatMoney(p.taxableAmount || 0, cur))}</td>
                                <td class="bc-num bc-kpi-pos">${esc(formatMoney(p.taxAmount || 0, cur))}</td>
                                <td class="bc-num"><strong>${esc(formatMoney(p.totalAmount || 0, cur))}</strong></td>
                                <td class="bc-num">${esc(formatMoney(p.paidAmount || 0, cur))}</td>
                                <td class="bc-num ${due > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(due, cur))}</td>
                                <td class="bc-right">
                                  <div class="bc-row-actions">
                                    ${due > 0 ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Mark Paid" data-action="pay-purchase" data-id="${esc(p.id)}">${icon('checkCircle', 14)}</button>` : ''}
                                    <button type="button" class="bc-icon-btn bc-danger-icon" title="Delete" data-action="delete-purchase" data-id="${esc(p.id)}">${icon('trash', 14)}</button>
                                  </div>
                                </td>
                              </tr>`;
                            })
                            .join('')}
                        </tbody>
                      </table>
                    </div>`
                  : `<div class="bc-empty"><p>No purchase bills yet. Record inward GST bills to automatically populate ITC in GSTR-3B Prep.</p></div>`
              }
            </div>`
          : `<div class="bc-card">
              ${
                suppliers.length
                  ? `<div class="bc-client-grid">
                      ${suppliers
                        .map((sup) => {
                          const bills = purchases.filter((p) => p.supplierId === sup.id);
                          const tot = round2(bills.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
                          const due = round2(bills.reduce((s, p) => s + Math.max(0, Number(p.totalAmount || 0) - Number(p.paidAmount || 0)), 0));
                          return `<div class="bc-card bc-client-card">
                            <div class="bc-client-head">
                              <div class="bc-client-avatar">${icon('truck', 18)}</div>
                              <div class="bc-client-info">
                                <h3>${esc(sup.name)}</h3>
                                <div class="bc-text-xs bc-text-muted">${esc(sup.state || sup.email || 'Supplier')}</div>
                              </div>
                              <div class="bc-row-actions">
                                <button type="button" class="bc-icon-btn" data-action="edit-supplier" data-id="${esc(sup.id)}">${icon('edit', 14)}</button>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-supplier" data-id="${esc(sup.id)}">${icon('trash', 14)}</button>
                              </div>
                            </div>
                            <div class="bc-client-meta">
                              ${sup.taxId ? `<div>${icon('shield', 13)} GSTIN: ${esc(sup.taxId)}</div>` : ''}
                              ${sup.phone ? `<div>${icon('message', 13)} ${esc(sup.phone)}</div>` : ''}
                              ${sup.email ? `<div>${icon('mail', 13)} ${esc(sup.email)}</div>` : ''}
                            </div>
                            <div class="bc-client-stats">
                              <div><span>Purchased</span><strong>${esc(formatMoney(tot, cur))}</strong></div>
                              <div><span>Payable</span><strong class="${due > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(due, cur))}</strong></div>
                              <div><span>Bills</span><strong>${bills.length}</strong></div>
                            </div>
                          </div>`;
                        })
                        .join('')}
                    </div>`
                  : `<div class="bc-empty"><p>No suppliers added yet.</p><button type="button" class="bc-btn bc-btn-primary" data-action="add-supplier">Add First Supplier</button></div>`
              }
            </div>`
      }
    </div>
  `;
}

function openSupplierModal(supId, ctx) {
  const existing = supId ? getSupplierById(supId) : null;
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Supplier">
        <div class="bc-modal-head"><h2 class="bc-modal-title">${existing ? 'Edit Supplier' : 'Add Supplier'}</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
        <form class="bc-modal-body bc-form-stack" id="sup-form">
          <label class="bc-field"><span>Supplier Name *</span><input type="text" name="name" class="bc-input" required value="${esc(existing?.name || '')}" /></label>
          <div class="bc-field-row">
            <label class="bc-field"><span>GSTIN</span><input type="text" name="taxId" id="sup-gst" class="bc-input bc-mono-input" value="${esc(existing?.taxId || '')}" style="text-transform:uppercase;" /><span class="bc-text-xs bc-text-muted" id="sup-gst-hint"></span></label>
            <label class="bc-field"><span>State</span><select name="stateCode" id="sup-state" class="bc-input"><option value="">— Select —</option>${INDIAN_STATES.map((s) => `<option value="${s.code}" ${existing?.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}</select></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Phone</span><input type="text" name="phone" class="bc-input" value="${esc(existing?.phone || '')}" /></label>
            <label class="bc-field"><span>Email</span><input type="email" name="email" class="bc-input" value="${esc(existing?.email || '')}" /></label>
          </div>
          <label class="bc-field"><span>Address</span><input type="text" name="address" class="bc-input" value="${esc(existing?.address || '')}" /></label>
          <div class="bc-modal-foot"><button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button><button type="submit" class="bc-btn bc-btn-primary">Save Supplier</button></div>
        </form>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', (e) => { if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = ''; }));
  host.querySelector('#sup-gst')?.addEventListener('input', (e) => {
    const val = e.target.value.toUpperCase();
    e.target.value = val;
    const chk = validateGstin(val);
    const hint = host.querySelector('#sup-gst-hint');
    if (hint) { hint.textContent = chk.message; hint.className = `bc-text-xs ${chk.valid ? 'bc-accent-text' : 'bc-kpi-danger'}`; }
    if (chk.stateCode) host.querySelector('#sup-state').value = chk.stateCode;
  });
  host.querySelector('#sup-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const stObj = getStateByCode(f.stateCode.value);
    const item = {
      id: existing?.id || uid('sup'),
      name: f.name.value.trim(),
      taxId: f.taxId.value.trim().toUpperCase(),
      stateCode: stObj?.code || '',
      state: stObj?.name || '',
      phone: f.phone.value.trim(),
      email: f.email.value.trim(),
      address: f.address.value.trim(),
    };
    ctx.updateState((s) => {
      s.suppliers = s.suppliers || [];
      const idx = s.suppliers.findIndex((x) => x.id === item.id);
      if (idx >= 0) s.suppliers[idx] = item;
      else s.suppliers.unshift(item);
      logAudit(existing ? 'Updated Supplier' : 'Added Supplier', item.name);
    });
    host.innerHTML = '';
    ctx.toast('Supplier saved.', 'success');
  });
}

function openPurchaseModal(ctx) {
  const s = ctx.getState();
  const cur = s.business.defaultCurrency || 'INR';
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Record Purchase Bill">
        <div class="bc-modal-head"><h2 class="bc-modal-title">Record Purchase Bill (ITC)</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
        <form class="bc-modal-body bc-form-stack" id="pur-form">
          <div class="bc-field-row">
            <label class="bc-field"><span>Supplier</span>
              <select name="supplierId" class="bc-input">
                <option value="">— Walk-in / Other —</option>
                ${(s.suppliers || []).map((sup) => `<option value="${esc(sup.id)}">${esc(sup.name)}</option>`).join('')}
              </select>
            </label>
            <label class="bc-field"><span>Vendor Bill # *</span><input type="text" name="billNumber" class="bc-input" required placeholder="BILL-001" /></label>
            <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Taxable Amount *</span><input type="number" step="0.01" min="0" name="taxableAmount" id="pur-taxable" class="bc-input" required /></label>
            <label class="bc-field"><span>Input GST (ITC)</span><input type="number" step="0.01" min="0" name="taxAmount" id="pur-tax" class="bc-input" value="0" /></label>
            <label class="bc-field"><span>Paid Now</span><input type="number" step="0.01" min="0" name="paidAmount" class="bc-input" value="0" /></label>
          </div>
          <label class="bc-field"><span>Notes / Items</span><input type="text" name="note" class="bc-input" placeholder="e.g. Raw materials, stock restock" /></label>
          <p class="bc-text-xs bc-text-muted" id="pur-tot-hint" style="margin:0;">Total Bill: ${esc(formatMoney(0, cur))}</p>
          <div class="bc-modal-foot"><button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button><button type="submit" class="bc-btn bc-btn-primary">Save Purchase</button></div>
        </form>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', (e) => { if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = ''; }));
  const tx = host.querySelector('#pur-taxable');
  const gst = host.querySelector('#pur-tax');
  const hint = host.querySelector('#pur-tot-hint');
  const upd = () => {
    const tot = round2((Number(tx.value) || 0) + (Number(gst.value) || 0));
    hint.textContent = `Total Bill: ${formatMoney(tot, cur)}`;
  };
  tx?.addEventListener('input', upd);
  gst?.addEventListener('input', upd);
  host.querySelector('#pur-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const taxableAmount = round2(Number(f.taxableAmount.value) || 0);
    const taxAmount = round2(Number(f.taxAmount.value) || 0);
    const totalAmount = round2(taxableAmount + taxAmount);
    const paidAmount = round2(Math.min(totalAmount, Number(f.paidAmount.value) || 0));
    const sup = getSupplierById(f.supplierId.value);
    ctx.updateState((st) => {
      st.purchases = st.purchases || [];
      st.purchases.unshift({
        id: uid('pur'),
        supplierId: f.supplierId.value,
        supplierName: sup?.name || 'Supplier',
        billNumber: f.billNumber.value.trim(),
        date: f.date.value || todayIso(),
        currency: cur,
        taxableAmount,
        taxAmount,
        totalAmount,
        paidAmount,
        note: f.note.value.trim(),
      });
      logAudit('Recorded Purchase Bill', `${f.billNumber.value.trim()} (${formatMoney(totalAmount, cur)})`);
    });
    activeTab = 'purchases';
    host.innerHTML = '';
    ctx.toast('Purchase bill & ITC saved.', 'success');
  });
}

export function bindSuppliersEvents(root, ctx) {
  root.querySelectorAll('[data-sup-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      activeTab = b.dataset.supTab;
      ctx.rerender();
    }),
  );
  root.querySelector('[data-action="add-supplier"]')?.addEventListener('click', () => openSupplierModal(null, ctx));
  root.querySelectorAll('[data-action="edit-supplier"]').forEach((b) => b.addEventListener('click', () => openSupplierModal(b.dataset.id, ctx)));
  root.querySelectorAll('[data-action="delete-supplier"]').forEach((b) =>
    b.addEventListener('click', () => {
      const sup = getSupplierById(b.dataset.id);
      if (!sup) return;
      ctx.confirm(`Delete supplier "${sup.name}"?`, 'Existing purchase bills will retain the supplier name.', () => {
        ctx.updateState((s) => {
          s.suppliers = (s.suppliers || []).filter((x) => x.id !== sup.id);
          logAudit('Deleted Supplier', sup.name);
        });
        ctx.toast('Supplier removed.', 'info');
      });
    }),
  );
  root.querySelector('[data-action="add-purchase"]')?.addEventListener('click', () => openPurchaseModal(ctx));
  root.querySelectorAll('[data-action="pay-purchase"]').forEach((b) =>
    b.addEventListener('click', () => {
      ctx.updateState((s) => {
        const p = (s.purchases || []).find((x) => x.id === b.dataset.id);
        if (p) {
          p.paidAmount = p.totalAmount;
          logAudit('Settled Purchase Bill', p.billNumber);
        }
      });
      ctx.toast('Purchase bill marked paid.', 'success');
    }),
  );
  root.querySelectorAll('[data-action="delete-purchase"]').forEach((b) =>
    b.addEventListener('click', () => {
      const pur = (ctx.getState().purchases || []).find((x) => x.id === b.dataset.id);
      if (!pur) return;
      ctx.confirm(`Delete purchase bill "${pur.billNumber || 'Bill'}"?`, 'This will also update GSTR-3B ITC calculations.', () => {
        ctx.updateState((s) => {
          s.purchases = (s.purchases || []).filter((x) => x.id !== pur.id);
          logAudit('Deleted Purchase Bill', pur.billNumber || pur.id);
        });
        ctx.toast('Purchase bill deleted.', 'info');
      });
    }),
  );
  root.querySelector('[data-action="export-purchases-csv"]')?.addEventListener('click', () => {
    const purchases = ctx.getState().purchases || [];
    const csv = buildCsv(
      ['Date', 'Bill #', 'Supplier', 'Taxable', 'Input GST', 'Total', 'Paid', 'Note'],
      purchases.map((p) => [p.date, p.billNumber, p.supplierName, p.taxableAmount, p.taxAmount, p.totalAmount, p.paidAmount, p.note]),
    );
    downloadFile(`billcraft-purchases-${todayIso()}.csv`, csv, 'text/csv;charset=utf-8');
    ctx.toast('Exported purchases CSV.', 'success');
  });
}
