import { bindPublicChrome, renderPublicShell } from '../components/public_chrome.js';
import { buildExampleDoc, EXAMPLE_BUSINESS, EXAMPLE_CLIENT, TEMPLATE_GALLERY_ITEMS } from '../data/sample_preview.js';
import { esc } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { renderDocumentHtml } from '../lib/templates.js';

let activeCategory = 'All';
let selectedAccent = '';
let compareIds = ['minimal', 'gst'];

const CATEGORIES = ['All', 'Minimal', 'Professional', 'GST', 'Freelancer', 'Agency', 'Retail', 'Service'];

function renderTemplateCard(tpl) {
  const accent = selectedAccent || tpl.accent;
  const doc = buildExampleDoc({
    template: tpl.templateId,
    accentColor: accent,
    printFormat: tpl.format,
  });
  const isComparing = compareIds.includes(tpl.id);
  const useHref = `#/builder?type=invoice&template=${encodeURIComponent(tpl.templateId)}&accent=${encodeURIComponent(accent)}&format=${encodeURIComponent(tpl.format)}`;
  return `
    <article class="bc-tpl-card">
      <div class="bc-tpl-stage">
        <div class="bc-tpl-scaler ${tpl.format === 'thermal' ? 'is-thermal' : ''}">
          ${renderDocumentHtml(
            doc,
            EXAMPLE_CLIENT,
            { ...EXAMPLE_BUSINESS, accentColor: accent, template: tpl.templateId },
            { previewMode: true, printFormat: tpl.format },
          )}
        </div>
      </div>
      <div class="bc-tpl-meta">
        <div class="bc-tpl-meta-head">
          <h3>${esc(tpl.name)}</h3>
          <span class="bc-badge bc-badge-neutral">${esc(tpl.badge)}</span>
        </div>
        <p>${esc(tpl.desc)}</p>
        <div class="bc-text-xs bc-text-muted"><strong>Best for:</strong> ${esc(tpl.bestFor)}</div>
        <div class="bc-tpl-actions">
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-tpl-preview="${esc(tpl.id)}">${icon('eye', 14)} Preview</button>
          <button type="button" class="bc-btn ${isComparing ? 'bc-btn-navy' : 'bc-btn-ghost'} bc-btn-sm" data-tpl-compare="${esc(tpl.id)}">${isComparing ? 'Compared' : 'Compare'}</button>
          <a href="${useHref}" class="bc-btn bc-btn-primary bc-btn-sm" style="margin-left:auto;">Use</a>
        </div>
      </div>
    </article>
  `;
}

export function renderTemplatesGalleryView(state) {
  const visible = TEMPLATE_GALLERY_ITEMS.filter((t) => activeCategory === 'All' || t.category === activeCategory);
  const swatches = ['#2563eb', '#0b192c', '#059669', '#4f46e5', '#b45309', '#be123c'];

  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs" aria-label="Breadcrumb">
          <a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Invoice Templates</span>
        </nav>
        <h1>Invoice Template Gallery</h1>
        <p>Preview 7 clean, watermark-free designs engineered for Indian GST compliance — from minimal studio layouts to CA-boxed tax invoices and 80mm retail thermal receipts.</p>
      </div>
    </section>

    <section class="bc-sec" style="padding-top:36px;">
      <div class="bc-container">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;margin-bottom:28px;">
          <div class="bc-chip-row" role="tablist" aria-label="Filter templates by style">
            ${CATEGORIES.map((c) => `<button type="button" class="bc-chip ${activeCategory === c ? 'is-active' : ''}" data-tpl-cat="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;gap:12px;">
            <div class="bc-swatch-row" aria-label="Preview accent color">
              <span class="bc-text-xs bc-text-muted">Color:</span>
              <button type="button" class="bc-chip ${selectedAccent === '' ? 'is-active' : ''}" data-tpl-swatch="" style="padding:4px 10px;font-size:11.5px;">Default</button>
              ${swatches.map((hex) => `<button type="button" class="bc-swatch ${selectedAccent === hex ? 'is-active' : ''}" data-tpl-swatch="${hex}" style="background:${hex};" aria-label="Preview color ${hex}"></button>`).join('')}
            </div>
            <button type="button" class="bc-btn bc-btn-navy bc-btn-sm" id="tpl-open-compare">Compare Selected (${compareIds.length}/2)</button>
          </div>
        </div>

        <div class="bc-tpl-grid">
          ${visible.map(renderTemplateCard).join('')}
        </div>

        <p class="bc-text-xs bc-text-muted" style="text-align:center;margin-top:26px;">
          All previews show illustrative example data. Clicking “Use” launches the selected layout, color, and print format directly inside the BillCraft Invoice Builder.
        </p>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/templates', contentHtml: body });
}

function openPreviewModal(tpl) {
  const host = document.getElementById('modal-host');
  if (!host) return;
  const accent = selectedAccent || tpl.accent;
  const doc = buildExampleDoc({ template: tpl.templateId, accentColor: accent, printFormat: tpl.format });
  const useHref = `#/builder?type=invoice&template=${encodeURIComponent(tpl.templateId)}&accent=${encodeURIComponent(accent)}&format=${encodeURIComponent(tpl.format)}`;
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="${esc(tpl.name)} preview">
        <div class="bc-modal-head">
          <div>
            <h2 class="bc-modal-title">${esc(tpl.name)}</h2>
            <p class="bc-modal-sub">${esc(tpl.desc)} · Illustrative example preview</p>
          </div>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body">
          <div class="bc-tool-doc-preview" style="max-height:66vh;overflow:auto;">
            ${renderDocumentHtml(doc, EXAMPLE_CLIENT, { ...EXAMPLE_BUSINESS, accentColor: accent, template: tpl.templateId }, { previewMode: true, printFormat: tpl.format })}
          </div>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Close</button>
            <a href="${useHref}" class="bc-btn bc-btn-primary" data-modal-close>Use This Template ${icon('arrowRight', 15)}</a>
          </div>
        </div>
      </div>
    </div>
  `;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]') || el.tagName === 'A') host.innerHTML = '';
    }),
  );
}

function openCompareModal() {
  const host = document.getElementById('modal-host');
  if (!host) return;
  const items = compareIds.map((id) => TEMPLATE_GALLERY_ITEMS.find((t) => t.id === id)).filter(Boolean);
  if (items.length < 2) return;
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="Compare invoice templates">
        <div class="bc-modal-head">
          <div>
            <h2 class="bc-modal-title">Compare Invoice Designs</h2>
            <p class="bc-modal-sub">Side-by-side comparison using the exact same illustrative invoice data.</p>
          </div>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body">
          <div class="bc-compare-grid">
            ${items
              .map((tpl) => {
                const accent = selectedAccent || tpl.accent;
                const doc = buildExampleDoc({ template: tpl.templateId, accentColor: accent, printFormat: tpl.format });
                const useHref = `#/builder?type=invoice&template=${encodeURIComponent(tpl.templateId)}&accent=${encodeURIComponent(accent)}&format=${encodeURIComponent(tpl.format)}`;
                return `
                  <div class="bc-compare-col">
                    <h4><span>${esc(tpl.name)}</span><a href="${useHref}" class="bc-btn bc-btn-primary bc-btn-sm" data-modal-close>Use</a></h4>
                    <div style="overflow:hidden;border-radius:10px;">
                      <div class="bc-compare-scale">
                        ${renderDocumentHtml(doc, EXAMPLE_CLIENT, { ...EXAMPLE_BUSINESS, accentColor: accent, template: tpl.templateId }, { previewMode: true, printFormat: tpl.format === 'thermal' ? 'a4' : tpl.format })}
                      </div>
                    </div>
                  </div>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]') || el.tagName === 'A') host.innerHTML = '';
    }),
  );
}

export function bindTemplatesGalleryEvents(root, ctx) {
  bindPublicChrome(root, ctx);

  root.querySelectorAll('[data-tpl-cat]').forEach((btn) =>
    btn.addEventListener('click', () => { activeCategory = btn.dataset.tplCat; ctx.rerender(); }),
  );
  root.querySelectorAll('[data-tpl-swatch]').forEach((btn) =>
    btn.addEventListener('click', () => { selectedAccent = btn.dataset.tplSwatch; ctx.rerender(); }),
  );
  root.querySelectorAll('[data-tpl-preview]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const tpl = TEMPLATE_GALLERY_ITEMS.find((t) => t.id === btn.dataset.tplPreview);
      if (tpl) openPreviewModal(tpl);
    }),
  );
  root.querySelectorAll('[data-tpl-compare]').forEach((btn) =>
    btn.addEventListener('click', () => {
      const id = btn.dataset.tplCompare;
      if (compareIds.includes(id)) {
        if (compareIds.length > 1) compareIds = compareIds.filter((x) => x !== id);
      } else {
        compareIds = [compareIds[compareIds.length - 1] || 'minimal', id].slice(-2);
      }
      ctx.rerender();
    }),
  );
  root.querySelector('#tpl-open-compare')?.addEventListener('click', () => {
    if (compareIds.length < 2) {
      ctx.toast?.('Pick two designs to compare side by side.', 'info');
      return;
    }
    openCompareModal();
  });
}
