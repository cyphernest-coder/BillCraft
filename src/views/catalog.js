import { APP_CONFIG } from '../config/pricing.js';
import { getSampleCatalogCsv, previewCatalogCsvImport } from '../lib/csv_import.js';
import { downloadFile, exportCatalogCsv } from '../lib/exports.js';
import { esc, formatDate, formatMoney, round2, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { COMMON_SAC_CODES } from '../lib/india.js';
import { adjustStock, logAudit } from '../lib/store.js';

let activeTab = 'items'; // 'items' | 'movements'
let typeFilter = 'all'; // 'all' | 'product' | 'service' | 'low'
let searchQuery = '';

export function renderCatalogView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const products = state.catalog.filter((i) => i.itemType === 'product');
  const services = state.catalog.filter((i) => i.itemType !== 'product');
  const lowStock = products.filter((p) => Number(p.stockQty || 0) <= Number(p.minStock || 0));
  const valuation = round2(products.reduce((s, p) => s + Number(p.stockQty || 0) * Number(p.purchasePrice || p.rate || 0), 0));

  const filtered = state.catalog.filter((it) => {
    const isProd = it.itemType === 'product';
    if (typeFilter === 'product' && !isProd) return false;
    if (typeFilter === 'service' && isProd) return false;
    if (typeFilter === 'low' && (!isProd || Number(it.stockQty || 0) > Number(it.minStock || 0))) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = `${it.name} ${it.sku || ''} ${it.category || ''} ${it.hsn || ''} ${it.description || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const movements = state.stockMovements || [];

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Products & Inventory</h1>
          <p class="bc-page-sub">Manage services & tracked products with SKU, HSN/SAC, purchase cost, low-stock alerts, stock history & CSV import.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="import-catalog-csv">${icon('upload', 15)} Import CSV</button>
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-catalog-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-catalog">${icon('plus', 15)} Add Item</button>
        </div>
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Total Catalog Items</div>
          <div class="bc-kpi-val">${state.catalog.length}</div>
          <div class="bc-kpi-meta">${products.length} product(s) · ${services.length} service(s)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Low-Stock Alerts</div>
          <div class="bc-kpi-val ${lowStock.length ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${lowStock.length}</div>
          <div class="bc-kpi-meta">Products at or below min stock</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Inventory Valuation</div>
          <div class="bc-kpi-val">${esc(formatMoney(valuation, cur))}</div>
          <div class="bc-kpi-meta">At purchase price (or rate)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Stock Movements</div>
          <div class="bc-kpi-val">${movements.length}</div>
          <div class="bc-kpi-meta">Auto-logged on invoice & adjust</div>
        </div>
      </div>

      <div class="bc-tabs-row">
        <button type="button" class="bc-tab-btn ${activeTab === 'items' ? 'active' : ''}" data-cat-tab="items">Catalog Items (${state.catalog.length})</button>
        <button type="button" class="bc-tab-btn ${activeTab === 'movements' ? 'active' : ''}" data-cat-tab="movements">${icon('history', 14)} Stock Movement History (${movements.length})</button>
      </div>

      ${
        activeTab === 'movements'
          ? `<div class="bc-card">
              <h3>Stock Movement Log</h3>
              ${
                movements.length
                  ? `<div class="bc-table-wrap">
                      <table class="bc-table">
                        <thead><tr><th>Date</th><th>Product</th><th>Reason</th><th>Ref</th><th class="bc-num">Change</th><th class="bc-num">Balance</th></tr></thead>
                        <tbody>
                          ${movements
                            .map(
                              (m) => `<tr>
                                <td>${esc(formatDate(m.date))}</td>
                                <td><strong>${esc(m.itemName)}</strong></td>
                                <td>${esc(m.reason || '—')}</td>
                                <td class="bc-text-xs">${esc(m.refDoc || '—')}</td>
                                <td class="bc-num"><strong class="${m.delta < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${m.delta > 0 ? '+' : ''}${esc(m.delta)}</strong></td>
                                <td class="bc-num">${esc(m.balance)}</td>
                              </tr>`,
                            )
                            .join('')}
                        </tbody>
                      </table>
                    </div>`
                  : `<div class="bc-empty"><p>No stock movements yet. Adjust product stock or save an invoice using a tracked product.</p></div>`
              }
            </div>`
          : `<div class="bc-card">
              <div class="bc-toolbar">
                <div class="bc-filter-pills">
                  ${[
                    ['all', 'All'],
                    ['product', 'Products'],
                    ['service', 'Services'],
                    ['low', `Low Stock (${lowStock.length})`],
                  ]
                    .map(([k, lbl]) => `<button type="button" class="bc-pill ${typeFilter === k ? 'active' : ''}" data-cat-filter="${k}">${esc(lbl)}</button>`)
                    .join('')}
                </div>
                <div class="bc-search-box">
                  ${icon('search', 15)}
                  <input type="search" id="cat-search" placeholder="Search name, SKU, HSN/SAC..." value="${esc(searchQuery)}" />
                </div>
              </div>
              ${
                filtered.length
                  ? `<div class="bc-client-grid" style="margin-top:14px;">
                      ${filtered
                        .map((it) => {
                          const isProd = it.itemType === 'product';
                          const isLow = isProd && Number(it.stockQty || 0) <= Number(it.minStock || 0);
                          return `
                          <div class="bc-card bc-client-card">
                            <div class="bc-client-head">
                              <div class="bc-client-avatar ${isProd ? '' : 'bc-avatar-emerald'}">${icon(isProd ? 'box' : 'catalog', 18)}</div>
                              <div class="bc-client-info">
                                <h3>${esc(it.name)}</h3>
                                <div class="bc-text-xs bc-text-muted">${isProd ? 'Product' : 'Service'}${it.sku ? ' · SKU ' + esc(it.sku) : ''}${it.category ? ' · ' + esc(it.category) : ''}</div>
                              </div>
                              <div class="bc-row-actions">
                                ${isProd ? `<button type="button" class="bc-icon-btn" data-action="adjust-stock" data-id="${esc(it.id)}" title="Adjust Stock">${icon('layers', 14)}</button>` : ''}
                                <button type="button" class="bc-icon-btn" data-action="edit-catalog" data-id="${esc(it.id)}" title="Edit">${icon('edit', 14)}</button>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-catalog" data-id="${esc(it.id)}" title="Delete">${icon('trash', 14)}</button>
                              </div>
                            </div>
                            ${it.description ? `<div class="bc-text-sm bc-text-muted">${esc(it.description)}</div>` : ''}
                            <div class="bc-client-stats">
                              <div><span>Rate</span><strong>${esc(formatMoney(it.rate, it.currency || cur))}</strong></div>
                              <div><span>HSN / SAC</span><strong>${esc(it.hsn || '—')}</strong></div>
                              <div><span>GST</span><strong>${esc(it.taxRate ?? 18)}%</strong></div>
                            </div>
                            ${
                              isProd
                                ? `<div class="bc-client-foot" style="justify-content:space-between;align-items:center;">
                                    <span class="bc-badge ${isLow ? 'bc-badge-overdue' : 'bc-badge-paid'}">${isLow ? 'Low Stock: ' : 'In Stock: '}${esc(it.stockQty ?? 0)} ${esc(it.unit || 'pcs')}</span>
                                    <span class="bc-text-xs bc-text-muted">Cost: ${esc(formatMoney(it.purchasePrice || 0, it.currency || cur))}</span>
                                  </div>`
                                : ''
                            }
                          </div>`;
                        })
                        .join('')}
                    </div>`
                  : `<div class="bc-empty">
                      <p>No catalog items match this filter yet.</p>
                      <button type="button" class="bc-btn bc-btn-primary" data-action="add-catalog">Add First Item</button>
                    </div>`
              }
            </div>`
      }
    </div>
  `;
}

function openCatalogModal(itemId, ctx) {
  const s = ctx.getState();
  const existing = itemId ? s.catalog.find((i) => i.id === itemId) : null;
  const host = document.getElementById('modal-host');
  if (!host) return;
  const defaultCur = existing?.currency || s.business.defaultCurrency || 'INR';
  const isProd = existing?.itemType === 'product';

  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="${existing ? 'Edit Item' : 'Add Item'}">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${existing ? 'Edit Catalog Item' : 'Add Service / Product'}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="catalog-form">
          <div class="bc-field-row">
            <label class="bc-field"><span>Type</span>
              <select name="itemType" id="cat-type-sel" class="bc-input">
                <option value="service" ${!isProd ? 'selected' : ''}>Service (non-inventory)</option>
                <option value="product" ${isProd ? 'selected' : ''}>Product (track stock)</option>
              </select>
            </label>
            <label class="bc-field"><span>SKU / Code</span><input type="text" name="sku" class="bc-input" value="${esc(existing?.sku || '')}" placeholder="Optional" /></label>
            <label class="bc-field"><span>Category</span><input type="text" name="category" class="bc-input" value="${esc(existing?.category || '')}" placeholder="e.g. Design, Hardware" /></label>
          </div>
          <label class="bc-field"><span>Item / Service Name *</span><input type="text" name="name" class="bc-input" required value="${esc(existing?.name || '')}" placeholder="e.g. Website Redesign or Barcode Scanner" /></label>
          <label class="bc-field"><span>Description</span><input type="text" name="description" class="bc-input" value="${esc(existing?.description || '')}" placeholder="Shown on invoice line item" /></label>
          <div class="bc-field-row">
            <label class="bc-field"><span>Selling Rate *</span><input type="number" step="0.01" min="0" name="rate" class="bc-input" required value="${esc(existing?.rate ?? '')}" /></label>
            <label class="bc-field"><span>Purchase Cost</span><input type="number" step="0.01" min="0" name="purchasePrice" class="bc-input" value="${esc(existing?.purchasePrice ?? 0)}" /></label>
            <label class="bc-field"><span>Currency</span>
              <select name="currency" class="bc-input">
                ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field">
              <span>HSN / SAC Code</span>
              <input type="text" name="hsn" list="sac-suggestions" class="bc-input" value="${esc(existing?.hsn || s.business.defaultHsn || '')}" placeholder="e.g. 998314" />
              <datalist id="sac-suggestions">
                ${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}
              </datalist>
            </label>
            <label class="bc-field"><span>Unit</span><input type="text" name="unit" class="bc-input" value="${esc(existing?.unit || (isProd ? 'pcs' : 'service'))}" placeholder="pcs / hrs / service" /></label>
            <label class="bc-field"><span>Default GST %</span>
              <select name="taxRate" class="bc-input">
                ${APP_CONFIG.gstSlabs.map((slab) => `<option value="${slab}" ${Number(existing?.taxRate ?? s.business.defaultTaxRate ?? 18) === slab ? 'selected' : ''}>${slab}%</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row" id="cat-stock-row" style="${isProd ? '' : 'display:none;'}">
            <label class="bc-field"><span>Stock Quantity</span><input type="number" step="0.01" min="0" name="stockQty" class="bc-input" value="${esc(existing?.stockQty ?? 0)}" /></label>
            <label class="bc-field"><span>Min Stock Alert</span><input type="number" step="0.01" min="0" name="minStock" class="bc-input" value="${esc(existing?.minStock ?? 5)}" /></label>
          </div>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">${existing ? 'Save Changes' : 'Save Item'}</button>
          </div>
        </form>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );

  host.querySelector('#cat-type-sel')?.addEventListener('change', (e) => {
    const row = host.querySelector('#cat-stock-row');
    if (row) row.style.display = e.target.value === 'product' ? '' : 'none';
  });

  host.querySelector('#catalog-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const itemType = f.itemType.value === 'product' ? 'product' : 'service';
    const item = {
      id: existing?.id || uid('cat'),
      itemType,
      sku: f.sku.value.trim(),
      category: f.category.value.trim(),
      name: f.name.value.trim(),
      description: f.description.value.trim(),
      rate: Number(f.rate.value) || 0,
      purchasePrice: Number(f.purchasePrice.value) || 0,
      currency: f.currency.value,
      hsn: f.hsn.value.trim(),
      unit: f.unit.value.trim() || (itemType === 'product' ? 'pcs' : 'service'),
      taxRate: Number(f.taxRate.value) || 0,
      stockQty: itemType === 'product' ? Math.max(0, Number(f.stockQty.value) || 0) : 0,
      minStock: itemType === 'product' ? Math.max(0, Number(f.minStock.value) || 0) : 0,
    };
    ctx.updateState((st) => {
      const idx = st.catalog.findIndex((i) => i.id === item.id);
      if (idx >= 0) st.catalog[idx] = item;
      else st.catalog.unshift(item);
      logAudit(existing ? 'Updated Catalog Item' : 'Added Catalog Item', item.name);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Catalog item updated.' : 'Added to catalog!', 'success');
  });
}

function openStockAdjustModal(itemId, ctx) {
  const item = ctx.getState().catalog.find((i) => i.id === itemId);
  if (!item) return;
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Adjust Stock">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">Adjust Stock — ${esc(item.name)}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="stk-form">
          <p class="bc-text-sm bc-text-muted" style="margin:0;">Current stock: <strong>${esc(item.stockQty ?? 0)} ${esc(item.unit || 'pcs')}</strong></p>
          <label class="bc-field"><span>Quantity Change (+ to add, − to deduct) *</span><input type="number" step="0.01" name="delta" class="bc-input" required placeholder="e.g. 10 or -2" /></label>
          <label class="bc-field"><span>Reason</span>
            <select name="reason" class="bc-input">
              <option>Purchase / Restock</option>
              <option>Manual adjustment</option>
              <option>Damaged / Expired</option>
              <option>Customer return</option>
            </select>
          </label>
          <label class="bc-field"><span>Ref Bill / Doc #</span><input type="text" name="refDoc" class="bc-input" placeholder="Optional" /></label>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">Update Stock</button>
          </div>
        </form>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#stk-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const delta = Number(f.delta.value) || 0;
    if (!delta) return;
    ctx.updateState(() => {
      adjustStock(itemId, delta, f.reason.value, f.refDoc.value.trim());
      logAudit('Adjusted Stock', `${item.name}: ${delta > 0 ? '+' : ''}${delta}`);
    });
    host.innerHTML = '';
    ctx.toast(`Stock updated for ${item.name}.`, 'success');
  });
}

function openCatalogCsvImportModal(ctx) {
  const host = document.getElementById('modal-host');
  let preview = null;
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="Import Catalog CSV">
        <div class="bc-modal-head">
          <div>
            <h2 class="bc-modal-title">Bulk Import Products & Services (CSV)</h2>
            <p class="bc-modal-sub">Upload a CSV matching our template to preview, validate rates/GST %, and flag duplicates before saving.</p>
          </div>
          <button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <div class="bc-inline-group" style="flex-wrap:wrap;">
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="cat-sample-csv">${icon('download', 14)} Download Sample CSV</button>
            <label class="bc-btn bc-btn-primary bc-btn-sm">${icon('upload', 14)} Choose CSV File<input type="file" id="cat-csv-file" accept=".csv,text/csv" hidden /></label>
          </div>
          <div id="cat-csv-preview"></div>
          <div class="bc-modal-foot">
            <label class="bc-check" style="margin-right:auto;"><input type="checkbox" id="cat-skip-dups" checked /><span>Skip duplicate item names</span></label>
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="button" class="bc-btn bc-btn-primary" id="cat-csv-commit" disabled>Import Valid Rows</button>
          </div>
        </div>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#cat-sample-csv')?.addEventListener('click', () => {
    downloadFile('billcraft-sample-catalog.csv', getSampleCatalogCsv(), 'text/csv;charset=utf-8');
  });

  const commitBtn = host.querySelector('#cat-csv-commit');
  const box = host.querySelector('#cat-csv-preview');

  host.querySelector('#cat-csv-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const s = ctx.getState();
    preview = previewCatalogCsvImport(await file.text(), s.catalog, s.business.defaultCurrency || 'INR');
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
      <div class="bc-text-sm" style="margin-bottom:8px;"><strong>${preview.validRows.length}</strong> valid · <strong class="bc-kpi-danger">${preview.invalidRows.length}</strong> invalid</div>
      <div class="bc-table-wrap bc-csv-preview-wrap">
        <table class="bc-table">
          <thead><tr><th>Row</th><th>Name</th><th>Type</th><th>HSN/SAC</th><th>Rate</th><th>GST %</th><th>Status</th></tr></thead>
          <tbody>
            ${allRows
              .map(
                (r) => `<tr class="${r.invalid ? 'bc-row-invalid' : r.duplicate ? 'bc-row-dup' : ''}">
                  <td>${r.rowNum}</td>
                  <td><strong>${esc(r.record.name || '—')}</strong></td>
                  <td>${esc(r.record.itemType)}</td>
                  <td>${esc(r.record.hsn || '—')}</td>
                  <td>${esc(r.record.rate)}</td>
                  <td>${esc(r.record.taxRate)}%</td>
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
    const skipDups = host.querySelector('#cat-skip-dups')?.checked;
    const toAdd = preview.validRows.filter((r) => !(skipDups && r.duplicate)).map((r) => r.record);
    ctx.updateState((s) => {
      s.catalog.unshift(...toAdd);
      logAudit('Imported Catalog CSV', `${toAdd.length} item(s)`);
    });
    host.innerHTML = '';
    ctx.toast(`Imported ${toAdd.length} catalog item(s).`, 'success');
  });
}

export function bindCatalogEvents(root, ctx) {
  root.querySelectorAll('[data-cat-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      activeTab = b.dataset.catTab;
      ctx.rerender();
    }),
  );
  root.querySelectorAll('[data-cat-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      typeFilter = b.dataset.catFilter;
      ctx.rerender();
    }),
  );
  const search = root.querySelector('#cat-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('cat-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });
  root.querySelectorAll('[data-action="add-catalog"]').forEach((b) =>
    b.addEventListener('click', () => openCatalogModal(null, ctx)),
  );
  root.querySelectorAll('[data-action="edit-catalog"]').forEach((b) =>
    b.addEventListener('click', () => openCatalogModal(b.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="adjust-stock"]').forEach((b) =>
    b.addEventListener('click', () => openStockAdjustModal(b.dataset.id, ctx)),
  );
  root.querySelector('[data-action="import-catalog-csv"]')?.addEventListener('click', () => openCatalogCsvImportModal(ctx));
  root.querySelector('[data-action="export-catalog-csv"]')?.addEventListener('click', () => {
    exportCatalogCsv(ctx.getState().catalog);
    ctx.toast('Exported catalog CSV.', 'success');
  });
  root.querySelectorAll('[data-action="delete-catalog"]').forEach((b) =>
    b.addEventListener('click', () => {
      const it = ctx.getState().catalog.find((i) => i.id === b.dataset.id);
      if (!it) return;
      ctx.confirm(`Delete "${it.name}"?`, 'Existing invoices that used this item stay intact.', () => {
        ctx.updateState((s) => {
          s.catalog = s.catalog.filter((i) => i.id !== it.id);
          logAudit('Deleted Catalog Item', it.name);
        });
        ctx.toast('Item removed from catalog.', 'info');
      });
    }),
  );
}
