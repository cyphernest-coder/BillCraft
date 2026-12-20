import { APP_CONFIG } from '../config/pricing.js';
import { esc, formatMoney, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { COMMON_SAC_CODES } from '../lib/india.js';

export function renderCatalogView(state) {
  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Items & Services Catalog</h1>
          <p class="bc-page-sub">Save your reusable services, rates, HSN/SAC codes, and GST slabs to insert in 1 click inside invoices.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-catalog">${icon('plus', 15)} Add Service / Item</button>
        </div>
      </div>

      ${
        state.catalog.length
          ? `<div class="bc-client-grid">
              ${state.catalog
                .map(
                  (it) => `
                  <div class="bc-card bc-client-card">
                    <div class="bc-client-head">
                      <div class="bc-client-avatar bc-avatar-emerald">${icon('catalog', 18)}</div>
                      <div class="bc-client-info">
                        <h3>${esc(it.name)}</h3>
                        <div class="bc-text-sm bc-text-muted">${esc(it.description || 'Reusable line item')}</div>
                      </div>
                      <div class="bc-row-actions">
                        <button type="button" class="bc-icon-btn" data-action="edit-catalog" data-id="${esc(it.id)}" title="Edit">${icon('edit', 14)}</button>
                        <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-catalog" data-id="${esc(it.id)}" title="Delete">${icon('trash', 14)}</button>
                      </div>
                    </div>
                    <div class="bc-client-stats">
                      <div><span>Rate</span><strong>${esc(formatMoney(it.rate, it.currency || 'INR'))}</strong></div>
                      <div><span>HSN / SAC</span><strong>${esc(it.hsn || '—')}</strong></div>
                      <div><span>GST Slab</span><strong>${esc(it.taxRate ?? 18)}%</strong></div>
                    </div>
                  </div>`,
                )
                .join('')}
            </div>`
          : `<div class="bc-card bc-empty">
              <p>No saved services or products yet. Add your frequent items once and stop retyping them on every invoice.</p>
              <button type="button" class="bc-btn bc-btn-primary" data-action="add-catalog">Add First Item</button>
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

  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="${existing ? 'Edit Item' : 'Add Item'}">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${existing ? 'Edit Catalog Item' : 'Add Service / Product'}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="catalog-form">
          <label class="bc-field"><span>Service / Product Name *</span><input type="text" name="name" class="bc-input" required value="${esc(existing?.name || '')}" placeholder="e.g. Website Redesign" /></label>
          <label class="bc-field"><span>Description</span><input type="text" name="description" class="bc-input" value="${esc(existing?.description || '')}" placeholder="Shown on invoice line item" /></label>
          <div class="bc-field-row">
            <label class="bc-field"><span>Rate *</span><input type="number" step="0.01" min="0" name="rate" class="bc-input" required value="${esc(existing?.rate ?? '')}" /></label>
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
            <label class="bc-field"><span>Default GST %</span>
              <select name="taxRate" class="bc-input">
                ${APP_CONFIG.gstSlabs.map((slab) => `<option value="${slab}" ${Number(existing?.taxRate ?? s.business.defaultTaxRate ?? 18) === slab ? 'selected' : ''}>${slab}%</option>`).join('')}
              </select>
            </label>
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

  host.querySelector('#catalog-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const item = {
      id: existing?.id || uid('cat'),
      name: f.name.value.trim(),
      description: f.description.value.trim(),
      rate: Number(f.rate.value) || 0,
      currency: f.currency.value,
      hsn: f.hsn.value.trim(),
      taxRate: Number(f.taxRate.value) || 0,
    };
    ctx.updateState((st) => {
      const idx = st.catalog.findIndex((i) => i.id === item.id);
      if (idx >= 0) st.catalog[idx] = item;
      else st.catalog.unshift(item);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Catalog item updated.' : 'Added to catalog!', 'success');
  });
}

export function bindCatalogEvents(root, ctx) {
  root.querySelectorAll('[data-action="add-catalog"]').forEach((b) =>
    b.addEventListener('click', () => openCatalogModal(null, ctx)),
  );
  root.querySelectorAll('[data-action="edit-catalog"]').forEach((b) =>
    b.addEventListener('click', () => openCatalogModal(b.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="delete-catalog"]').forEach((b) =>
    b.addEventListener('click', () => {
      ctx.updateState((s) => {
        s.catalog = s.catalog.filter((i) => i.id !== b.dataset.id);
      });
      ctx.toast('Item removed from catalog.', 'info');
    }),
  );
}
