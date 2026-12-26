import { bindPublicChrome, getStartFreeHref, renderPublicShell } from '../components/public_chrome.js';
import { APP_CONFIG } from '../config/pricing.js';
import { BUSINESS_SCHOOL_ARTICLES } from '../data/articles.js';
import {
  buildExampleDoc,
  EXAMPLE_ACTIVITY,
  EXAMPLE_BUSINESS,
  EXAMPLE_CASHFLOW_SERIES,
  EXAMPLE_CLIENT,
  EXAMPLE_INVENTORY,
  TEMPLATE_GALLERY_ITEMS,
} from '../data/sample_preview.js';
import { getLang, t } from '../i18n/messages.js';
import { renderCashflowChart, renderStatusDonut } from '../lib/charts.js';
import { esc, formatMoney } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { buildShareUrl, shareOrCopy } from '../lib/share.js';
import { renderDocumentHtml } from '../lib/templates.js';

let heroTab = 'overview';
let showcaseIdx = 0;

const SHOWCASE_STEPS = [
  {
    id: 'invoice',
    label: 'Create Invoice',
    icon: 'fileText',
    step: 'Step 01 · Invoicing',
    title: 'Generate crisp GST tax invoices in under a minute.',
    desc: 'Choose from 6 templates and 3 print sizes (A4, A5 Compact, 80mm Thermal POS). BillCraft calculates CGST + SGST vs IGST, mixed GST slabs, discounts, shipping, round-off, and totals in words automatically.',
    bullets: [
      'Separate Indian FY numbering series (INV/26-27/001)',
      'Tax-inclusive or exclusive pricing per document',
      'Optional Reverse Charge (RCM) notice & UPI QR embed',
    ],
    ctaLabel: 'Try Free Invoice Generator',
    ctaHref: '#/tools/gst-invoice-generator',
  },
  {
    id: 'quote',
    label: 'Generate Quotation',
    icon: 'filePlus',
    step: 'Step 02 · Proposals',
    title: 'Send clear quotations and convert them in one click.',
    desc: 'Win projects faster with itemized quotes, validity dates, HSN/SAC codes, and payment terms. When approved, convert any Quote, Proforma, or Delivery Challan straight into a Tax Invoice inside the app.',
    bullets: [
      'Dedicated QT/ and PI/ FY numbering series',
      'Track draft, sent, accepted, and declined statuses',
      'Zero re-typing when converting to a Tax Invoice',
    ],
    ctaLabel: 'Try Free Quotation Generator',
    ctaHref: '#/tools/quotation-generator',
  },
  {
    id: 'payments',
    label: 'Track Payments',
    icon: 'creditCard',
    step: 'Step 03 · Collections',
    title: 'Track partial payments, TDS deductions and bank matches.',
    desc: 'Record cash/UPI/NEFT receipts against invoices, separate TDS Receivable (1%, 2%, 5%, 10%) from cash received, share stateless ?pay= links on WhatsApp, and match bank statement CSV deposits.',
    bullets: [
      'Multi-payment ledger with printable receipts',
      'Stateless ?pay= View & Pay links with scannable UPI QR',
      'Bank CSV auto-matching (HDFC, ICICI, SBI, Axis, Kotak)',
    ],
    ctaLabel: 'Explore UPI QR Generator',
    ctaHref: '#/tools/upi-qr-generator',
  },
  {
    id: 'inventory',
    label: 'Manage Inventory',
    icon: 'box',
    step: 'Step 04 · Stock',
    title: 'Keep physical products and services neatly organized.',
    desc: 'Add SKUs, purchase prices, tax slabs, and reorder thresholds. BillCraft automatically deducts stock when you create new invoices, flags low-stock items, and keeps a movement history.',
    bullets: [
      'Separate physical products from non-stock services',
      'Low-stock reorder alerts right inside the sidebar',
      'Bulk CSV import & export with validation',
    ],
    ctaLabel: 'See All Platform Features',
    ctaHref: '#/product',
  },
  {
    id: 'reports',
    label: 'View Reports',
    icon: 'barChart',
    step: 'Step 05 · Insights',
    title: 'Understand revenue, profit and GST readiness at a glance.',
    desc: 'Review cash vs accrual Profit & Loss, Invoice Aging (0–30 / 31–60 / 60+), Customer Balances, Cashflow Estimates, GSTR-1 JSON exports, and GSTR-3B preparation summaries with purchase ITC.',
    bullets: [
      'Monthly, quarterly and Indian FY filters',
      'GSTR-1 JSON (b2b, b2cs, cdnr, hsn) & CSV registers',
      'Deterministic local AI assistant over your live data',
    ],
    ctaLabel: 'Preview Business Snapshot',
    ctaHref: '#/snapshot',
  },
];

function renderHeroPreviewContent() {
  if (heroTab === 'invoices') {
    return `
      <div class="bc-frame-head">
        <div><strong>Invoices &amp; Documents</strong><span>Illustrative example list</span></div>
        <span class="bc-badge bc-badge-paid">4 Active</span>
      </div>
      <div class="bc-frame-activity">
        ${EXAMPLE_ACTIVITY.map(
          (a) => `
          <div class="bc-frame-act-row">
            <div><strong>${esc(a.number)}</strong><br/><span>${esc(a.client)} · ${esc(a.date)}</span></div>
            <div style="text-align:right;">
              <strong>${esc(formatMoney(a.amount, 'INR', { compact: true }))}</strong><br/>
              <span class="bc-badge bc-badge-${a.status === 'paid' ? 'paid' : a.status === 'overdue' ? 'overdue' : 'neutral'}" style="font-size:10px;padding:2px 6px;">${esc(a.status.toUpperCase())}</span>
            </div>
          </div>`,
        ).join('')}
      </div>
      <div class="bc-frame-kpis" style="grid-template-columns:repeat(2,minmax(0,1fr));">
        <div class="bc-frame-kpi"><span>Outstanding</span><strong>₹1,18,590</strong><small class="is-warn">2 unpaid invoices</small></div>
        <div class="bc-frame-kpi"><span>FY Series</span><strong>INV/26-27/</strong><small class="is-up">Auto-numbered</small></div>
      </div>
    `;
  }
  if (heroTab === 'inventory') {
    return `
      <div class="bc-frame-head">
        <div><strong>Products &amp; Stock</strong><span>Illustrative inventory view</span></div>
        <span class="bc-badge bc-badge-partial">1 Low Stock</span>
      </div>
      <div class="bc-frame-activity">
        ${EXAMPLE_INVENTORY.map(
          (it) => `
          <div class="bc-frame-act-row">
            <div><strong>${esc(it.name)}</strong><br/><span>${esc(it.sku)} · ${esc(formatMoney(it.rate, 'INR', { compact: true }))}</span></div>
            <div style="text-align:right;">
              <strong>${it.stock === null ? '—' : `${it.stock} units`}</strong><br/>
              <span class="bc-badge ${it.status === 'Low Stock' ? 'bc-badge-overdue' : it.status === 'Service' ? 'bc-badge-neutral' : 'bc-badge-paid'}" style="font-size:10px;padding:2px 6px;">${esc(it.status)}</span>
            </div>
          </div>`,
        ).join('')}
      </div>
    `;
  }
  if (heroTab === 'reports') {
    return `
      <div class="bc-frame-head">
        <div><strong>Reports &amp; Status</strong><span>Illustrative summary</span></div>
        <span class="bc-badge bc-badge-neutral">FY 2026-27</span>
      </div>
      <div class="bc-frame-chart-card">
        <div class="bc-frame-chart-head"><span>Invoice Status Mix</span><span>Example</span></div>
        ${renderStatusDonut([
          { label: 'Paid', count: 14, color: '#059669' },
          { label: 'Sent', count: 5, color: '#2563eb' },
          { label: 'Overdue', count: 2, color: '#dc2626' },
          { label: 'Draft', count: 3, color: '#94a3b8' },
        ])}
      </div>
    `;
  }
  return `
    <div class="bc-frame-head">
      <div><strong>Business Overview</strong><span>Northstar Digital Studio (Example)</span></div>
      <span class="bc-btn bc-btn-primary bc-btn-sm" style="pointer-events:none;font-size:11px;padding:5px 10px;">${icon('plus', 12)} New Invoice</span>
    </div>
    <div class="bc-frame-kpis">
      <div class="bc-frame-kpi"><span>Collected (6 mo)</span><strong>₹9.43L</strong><small class="is-up">Illustrative</small></div>
      <div class="bc-frame-kpi"><span>Pending Dues</span><strong>₹90,270</strong><small class="is-warn">1 sent</small></div>
      <div class="bc-frame-kpi"><span>Overdue</span><strong>₹28,320</strong><small class="is-red">Follow up</small></div>
    </div>
    <div class="bc-frame-chart-card">
      <div class="bc-frame-chart-head"><span>Revenue vs Expenses (INR)</span><span style="color:var(--bc-text-soft);font-weight:500;">Example 6-month view</span></div>
      ${renderCashflowChart(EXAMPLE_CASHFLOW_SERIES, 'INR')}
    </div>
    <div class="bc-frame-activity">
      ${EXAMPLE_ACTIVITY.slice(0, 2)
        .map(
          (a) => `
          <div class="bc-frame-act-row">
            <div><strong>${esc(a.number)}</strong> · <span>${esc(a.client)}</span></div>
            <div style="display:flex;align-items:center;gap:8px;">
              <strong>${esc(formatMoney(a.amount, 'INR', { compact: true }))}</strong>
              <span class="bc-badge bc-badge-${a.status === 'paid' ? 'paid' : 'neutral'}" style="font-size:10px;padding:2px 6px;">${esc(a.status.toUpperCase())}</span>
            </div>
          </div>`,
        )
        .join('')}
    </div>
  `;
}

function renderShowcaseVisual(step) {
  if (step.id === 'invoice') {
    const doc = buildExampleDoc({ template: 'studio', accentColor: '#2563eb' });
    return `<div style="max-height:390px;overflow:auto;border-radius:12px;">
      <div style="width:740px;transform:scale(0.68);transform-origin:top left;margin-bottom:-220px;">
        ${renderDocumentHtml(doc, EXAMPLE_CLIENT, EXAMPLE_BUSINESS, { previewMode: true })}
      </div>
    </div>`;
  }
  if (step.id === 'quote') {
    const doc = buildExampleDoc({
      type: 'quote',
      number: 'QT/26-27/019',
      status: 'sent',
      template: 'executive',
      accentColor: '#0b192c',
      terms: 'Quotation valid for 30 days. Convert to Tax Invoice upon approval.',
    });
    return `<div style="max-height:390px;overflow:auto;border-radius:12px;">
      <div style="width:740px;transform:scale(0.68);transform-origin:top left;margin-bottom:-220px;">
        ${renderDocumentHtml(doc, EXAMPLE_CLIENT, EXAMPLE_BUSINESS, { previewMode: true })}
      </div>
    </div>`;
  }
  if (step.id === 'payments') {
    return `
      <div class="bc-result-box" style="background:var(--bc-surface);">
        <div class="bc-mini-row"><strong>Payment Ledger (Illustrative Example)</strong><span class="bc-badge bc-badge-paid">TDS-Aware</span></div>
        <div class="bc-result-line"><span>Invoice Total (INV/26-27/041)</span><strong>₹44,840.00</strong></div>
        <div class="bc-result-line"><span>Net Cash Received (NEFT / UPI)</span><strong style="color:var(--bc-emerald-text);">₹41,040.00</strong></div>
        <div class="bc-result-line"><span>TDS Receivable (10% · Form 26AS)</span><strong>₹3,800.00</strong></div>
        <div class="bc-result-line"><span>Balance Remaining</span><strong style="color:var(--bc-emerald-text);">₹0.00 (Paid)</strong></div>
        <div class="bc-callout is-emerald" style="margin:8px 0 0;font-size:13px;">
          Bank statement CSV auto-matcher identifies NEFT/UPI deposits by reference number and exact amount.
        </div>
      </div>
    `;
  }
  if (step.id === 'inventory') {
    return `
      <div class="bc-result-box" style="background:var(--bc-surface);">
        <div class="bc-mini-row"><strong>Live Inventory &amp; Alerts (Example)</strong><span class="bc-badge bc-badge-partial">1 Reorder</span></div>
        ${EXAMPLE_INVENTORY.map(
          (it) => `
          <div class="bc-result-line">
            <div><strong style="display:block;">${esc(it.name)}</strong><span class="bc-text-xs">${esc(it.sku)} · ${esc(formatMoney(it.rate, 'INR', { compact: true }))}</span></div>
            <div style="text-align:right;">
              <strong style="display:block;">${it.stock === null ? 'Unlimited' : `${it.stock} left`}</strong>
              <span class="bc-badge ${it.status === 'Low Stock' ? 'bc-badge-overdue' : it.status === 'Service' ? 'bc-badge-neutral' : 'bc-badge-paid'}" style="font-size:10.5px;">${esc(it.status)}</span>
            </div>
          </div>`,
        ).join('')}
      </div>
    `;
  }
  return `
    <div class="bc-result-box" style="background:var(--bc-surface);">
      <div class="bc-mini-row"><strong>6-Month Cashflow (Illustrative Example)</strong><span class="bc-badge bc-badge-neutral">INR</span></div>
      ${renderCashflowChart(EXAMPLE_CASHFLOW_SERIES, 'INR')}
      <div class="bc-frame-kpis" style="margin-top:8px;">
        <div class="bc-frame-kpi"><span>Net Cash Profit</span><strong>₹6.35L</strong><small class="is-up">Excl. unpaid</small></div>
        <div class="bc-frame-kpi"><span>GSTR-1 Export</span><strong>JSON</strong><small class="is-up">b2b/b2cs/hsn</small></div>
        <div class="bc-frame-kpi"><span>ITC Ready</span><strong>3B Prep</strong><small class="is-up">From purchases</small></div>
      </div>
    </div>
  `;
}

export function renderLandingView(state) {
  const lang = getLang(state);
  const startHref = getStartFreeHref(state);
  const activeShowcase = SHOWCASE_STEPS[showcaseIdx] || SHOWCASE_STEPS[0];

  const ecoCategories = [
    {
      title: 'Invoicing & Documents',
      icon: 'fileText',
      items: ['GST tax invoices', 'Proforma invoices', 'Quotations & estimates', 'Credit & debit notes', 'Delivery challans', 'PDF / A4 / A5 / 80mm print', 'Recurring documents'],
    },
    {
      title: 'Financial Management',
      icon: 'wallet',
      items: ['Income & operating expenses', 'Profit & loss (cash vs accrual)', 'Cash-flow estimates', 'TDS receivable tracking', 'Multi-payment ledger', 'Outstanding & aging reports'],
    },
    {
      title: 'Inventory',
      icon: 'box',
      items: ['Physical products vs services', 'SKU, unit & purchase pricing', 'Automatic stock deduction', 'Low-stock reorder alerts', 'Stock movement history', 'Bulk CSV import & export'],
    },
    {
      title: 'Business Management',
      icon: 'briefcase',
      items: ['Customer CRM & statements', 'Suppliers & purchase bills', 'Multi-business workspaces', 'Live project time tracker', '1-click hours to invoice', 'In-app automation checks'],
    },
    {
      title: 'GST & Reporting',
      icon: 'tax',
      items: ['Auto CGST/SGST vs IGST', 'Mod-36 GSTIN validation', 'HSN/SAC & mixed slabs', 'GSTR-1 JSON export', 'GSTR-3B prep with ITC', 'Sales & tax CSV registers'],
    },
    {
      title: 'Payments & Privacy',
      icon: 'shield',
      items: ['Offline scannable UPI QR', 'Stateless ?pay= share links', 'Bank statement CSV matching', 'WhatsApp & email reminders', 'JSON v2.0 backup & restore', 'Optional Firebase Cloud Sync'],
    },
  ];

  const featuredTools = [
    { slug: 'gst-calculator', name: 'GST Calculator', desc: 'Compute inclusive or exclusive GST with CGST, SGST, and IGST splits.', icon: 'calculator', tag: 'Popular' },
    { slug: 'gst-invoice-generator', name: 'GST Invoice Generator', desc: 'Build and print a clean GST invoice directly in your browser without signup.', icon: 'fileText', tag: 'No Login' },
    { slug: 'gstin-validator', name: 'GSTIN Validator', desc: 'Check any 15-character GSTIN with official Mod-36 checksum, state and PAN.', icon: 'shield', tag: 'Verified Math' },
    { slug: 'quotation-generator', name: 'Quotation Generator', desc: 'Create itemized client quotes and print professional PDFs in seconds.', icon: 'filePlus', tag: 'Fast' },
    { slug: 'profit-margin-calculator', name: 'Profit Margin Calculator', desc: 'Compare margin, markup percentage, and true profit excluding GST.', icon: 'trendingUp', tag: 'Pricing' },
    { slug: 'upi-qr-generator', name: 'UPI QR Generator', desc: 'Generate offline scannable UPI payment QR codes with optional fixed amounts.', icon: 'qr', tag: 'Offline' },
  ];

  const previewTemplates = TEMPLATE_GALLERY_ITEMS.slice(0, 3);
  const previewArticles = BUSINESS_SCHOOL_ARTICLES.slice(0, 3);

  const faqs = [
    {
      q: 'Is BillCraft really free right now?',
      a: 'Yes. Every implemented feature is currently 100% free — unlimited invoices, quotes, credit/debit notes, delivery challans, inventory tracking, GSTR-1 JSON export, UPI QR codes, Time Tracker, Bank CSV matching, and zero invoice watermarks.',
    },
    {
      q: 'Do I need to create an account to use the Free Tools?',
      a: 'No. All 10 utilities in the Free Tools directory — including the GST Calculator, GSTIN Validator, GST Invoice Generator, Quotation Generator, and UPI QR Generator — work immediately without signing in.',
    },
    {
      q: 'Where is my business data stored?',
      a: 'By default, all workspace records stay strictly in your browser localStorage with versioned JSON v2.0 backups (Merge or Overwrite). Signed-in Google or Cloud Email users can also optionally enable Firebase Cloud Firestore sync in Settings.',
    },
    {
      q: 'Does BillCraft directly file GST returns with the government portal?',
      a: 'No. BillCraft prepares clean GSTR-1 JSON/CSV exports and GSTR-3B preparation summaries for you or your Chartered Accountant to review and upload using the GST Offline Tool or portal. Direct GSP filing requires a licensed backend.',
    },
    {
      q: 'Can I print receipts for retail counters and standard A4 invoices?',
      a: 'Yes. Documents can be formatted in A4 Standard, A5 Compact, and 80mm Thermal POS layouts directly from the builder.',
    },
    {
      q: 'Are there any invoice watermarks?',
      a: 'No. Every invoice, quotation, credit note, debit note, and delivery challan prints cleanly with your own business branding and zero BillCraft watermarks.',
    },
    {
      q: 'Where can I get help, report a bug, or share feedback?',
      a: `Email us anytime at ${APP_CONFIG.supportEmail} or open the Contact & Feedback page to prepare a structured bug report or suggestion.`,
    },
  ];

  const body = `
    <!-- Hero Section -->
    <section class="bc-hero-v2">
      <div class="bc-container bc-hero-v2-grid">
        <div class="bc-hero-v2-copy">
          <h1 class="bc-hero-v2-title">${esc(t('hero.title', lang))}</h1>
          <p class="bc-hero-v2-lead">${esc(t('hero.subtitle', lang))}</p>
          <div class="bc-hero-v2-ctas">
            <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-xl">${esc(t('hero.ctaPrimary', lang))} ${icon('arrowRight', 16)}</a>
            <a href="#features" data-scroll-to="features" class="bc-btn bc-btn-secondary bc-btn-xl">${esc(t('hero.ctaSecondary', lang))}</a>
          </div>
          <div class="bc-hero-trust-row">
            <span>${icon('checkCircle', 15)} ${esc(t('hero.trust1', lang))}</span>
            <span>${icon('checkCircle', 15)} ${esc(t('hero.trust2', lang))}</span>
            <span>${icon('shield', 15)} ${esc(t('hero.trust3', lang))}</span>
          </div>
        </div>

        <div class="bc-app-frame-wrap">
          <div class="bc-app-frame" role="region" aria-label="Interactive BillCraft Application Preview">
            <div class="bc-app-frame-bar">
              <span class="bc-frame-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="bc-frame-url">billcraft / #/${esc(heroTab === 'overview' ? 'dashboard' : heroTab)}</span>
              <span class="bc-frame-tag">Example preview</span>
            </div>
            <div class="bc-frame-shell">
              <div class="bc-frame-rail">
                <div class="bc-frame-rail-brand">${icon('logo', 20)} <span>Bill<span class="bc-wm-craft">Craft</span></span></div>
                <button type="button" class="bc-frame-nav-btn ${heroTab === 'overview' ? 'is-active' : ''}" data-hero-tab="overview">${icon('dashboard', 13)} Dashboard</button>
                <button type="button" class="bc-frame-nav-btn ${heroTab === 'invoices' ? 'is-active' : ''}" data-hero-tab="invoices">${icon('fileText', 13)} Invoices</button>
                <button type="button" class="bc-frame-nav-btn ${heroTab === 'inventory' ? 'is-active' : ''}" data-hero-tab="inventory">${icon('box', 13)} Inventory</button>
                <button type="button" class="bc-frame-nav-btn ${heroTab === 'reports' ? 'is-active' : ''}" data-hero-tab="reports">${icon('barChart', 13)} Reports</button>
              </div>
              <div class="bc-frame-body" id="hero-preview-body">
                ${renderHeroPreviewContent()}
              </div>
            </div>
          </div>
          <div class="bc-frame-caption">Interactive preview using clearly labeled illustrative example data.</div>
        </div>
      </div>
    </section>

    <!-- Who It's For & How To Start -->
    <section class="bc-sec" style="padding-top:52px;padding-bottom:52px;">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal" style="margin-bottom:28px;">
          <span class="bc-sec-kicker">Who BillCraft Is For</span>
          <h2>Simple billing and business clarity — built for everyday work</h2>
          <p>Start with free no-login tools right away, or set up your private workspace in about a minute.</p>
        </div>
        <div class="bc-who-grid">
          <article class="bc-who-card bc-reveal">
            <span class="bc-benefit-icon">${icon('user', 19)}</span>
            <h3>Freelancers &amp; Consultants</h3>
            <p>Send GST or USD/EUR invoices, track billable hours, log TDS deductions, and share UPI QR links.</p>
          </article>
          <article class="bc-who-card bc-reveal bc-reveal-delay-1">
            <span class="bc-benefit-icon is-emerald">${icon('store', 19)}</span>
            <h3>Retail Shops &amp; Traders</h3>
            <p>Print A4, A5, or 80mm thermal receipts, handle tax-inclusive MRP billing, and monitor low stock.</p>
          </article>
          <article class="bc-who-card bc-reveal bc-reveal-delay-2">
            <span class="bc-benefit-icon is-amber">${icon('briefcase', 19)}</span>
            <h3>Agencies &amp; Studios</h3>
            <p>Manage quotations, recurring retainers, customer statements, bank CSV matching, and P&amp;L.</p>
          </article>
          <article class="bc-who-card bc-reveal bc-reveal-delay-3">
            <span class="bc-benefit-icon is-navy">${icon('tax', 19)}</span>
            <h3>Small Businesses (India GST)</h3>
            <p>Auto CGST/SGST vs IGST, Mod-36 GSTIN checks, HSN/SAC codes, and GSTR-1 JSON preparation.</p>
          </article>
        </div>

        <div class="bc-steps-grid">
          <div class="bc-step-card bc-reveal">
            <span class="bc-step-num">1</span>
            <div>
              <h3>Try a tool or create a free profile</h3>
              <p>Use 10 calculators and generators with zero signup, or sign in to save clients and invoices.</p>
            </div>
          </div>
          <div class="bc-step-card bc-reveal bc-reveal-delay-1">
            <span class="bc-step-num">2</span>
            <div>
              <h3>Add business &amp; GST details</h3>
              <p>Complete the 60-second setup for state code, FY numbering series, logo, and UPI ID.</p>
            </div>
          </div>
          <div class="bc-step-card bc-reveal bc-reveal-delay-2">
            <span class="bc-step-num">3</span>
            <div>
              <h3>Download clean PDFs &amp; track dues</h3>
              <p>Export watermark-free PDFs, share payment reminders, and back up your data anytime.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Product Showcase -->
    <section id="showcase" class="bc-sec bc-sec-alt">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Interactive Walkthrough</span>
          <h2>See how BillCraft handles your daily business workflow</h2>
          <p>Explore all five core workflows below — no account required. Every preview renders using BillCraft’s actual document and chart engine.</p>
        </div>

        <div class="bc-showcase-tabs" role="tablist" aria-label="Product workflow demonstrations">
          ${SHOWCASE_STEPS.map(
            (st, idx) => `
            <button type="button" role="tab" aria-selected="${idx === showcaseIdx}" class="bc-showcase-tab ${idx === showcaseIdx ? 'is-active' : ''}" data-showcase-idx="${idx}">
              ${icon(st.icon, 15)}
              <span>${idx + 1}. ${esc(st.label)}</span>
            </button>`,
          ).join('')}
        </div>

        <div class="bc-showcase-stage" id="showcase-stage" role="tabpanel">
          <div class="bc-showcase-info">
            <div class="bc-showcase-step">${esc(activeShowcase.step)}</div>
            <h3>${esc(activeShowcase.title)}</h3>
            <p>${esc(activeShowcase.desc)}</p>
            <ul class="bc-check-list">
              ${activeShowcase.bullets.map((b) => `<li>${icon('checkCircle', 16)} <span>${esc(b)}</span></li>`).join('')}
            </ul>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <a href="${activeShowcase.ctaHref}" class="bc-btn bc-btn-primary">${esc(activeShowcase.ctaLabel)} ${icon('arrowRight', 15)}</a>
              <a href="${startHref}" class="bc-btn bc-btn-secondary">Open Full App</a>
            </div>
          </div>
          <div class="bc-showcase-preview">
            ${renderShowcaseVisual(activeShowcase)}
          </div>
        </div>
      </div>
    </section>

    <!-- Four Major Benefits -->
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Built on Simplicity, Freedom &amp; Trust</span>
          <h2>Focused on what actually helps small businesses run smoothly</h2>
          <p>BillCraft replaces scattered spreadsheets, messy Word templates, and clunky billing tools with one calm, fast workspace.</p>
        </div>

        <div class="bc-benefits-grid">
          <article class="bc-benefit-card bc-reveal">
            <span class="bc-benefit-icon">${icon('fileText', 22)}</span>
            <h3>Professional invoicing</h3>
            <p>Issue clean, watermark-free GST invoices, proformas, quotations, credit/debit notes, and delivery challans in A4, A5 Compact, or 80mm Thermal POS formats.</p>
            <div class="bc-benefit-visual">
              <div class="bc-mini-row"><span>Format options</span><strong>A4 · A5 · 80mm POS</strong></div>
              <div class="bc-mini-row"><span>Watermark policy</span><strong style="color:var(--bc-emerald-text);">Zero watermarks</strong></div>
            </div>
          </article>

          <article class="bc-benefit-card bc-reveal bc-reveal-delay-1">
            <span class="bc-benefit-icon is-emerald">${icon('barChart', 22)}</span>
            <h3>Complete business visibility</h3>
            <p>See collected cash, overdue invoices, expenses, customer balances, inventory alerts, and net profit in one clear dashboard without exporting ten files.</p>
            <div class="bc-benefit-visual">
              <div class="bc-mini-row"><span>Reports included</span><strong>P&amp;L · Aging · Cashflow</strong></div>
              <div class="bc-mini-row"><span>Tax preparation</span><strong>GSTR-1 JSON &amp; 3B Prep</strong></div>
            </div>
          </article>

          <article class="bc-benefit-card bc-reveal bc-reveal-delay-2">
            <span class="bc-benefit-icon is-amber">${icon('wallet', 22)}</span>
            <h3>Simplified financial management</h3>
            <p>Track partial payments, TDS deductions, supplier purchase bills for ITC, recurring retainers, billable hours, and bank statement CSV matching side by side.</p>
            <div class="bc-benefit-visual">
              <div class="bc-mini-row"><span>Supported currencies</span><strong>INR · USD · EUR · GBP · AUD · CAD</strong></div>
              <div class="bc-mini-row"><span>Payment links</span><strong>UPI QR &amp; ?pay= links</strong></div>
            </div>
          </article>

          <article class="bc-benefit-card bc-reveal bc-reveal-delay-3">
            <span class="bc-benefit-icon is-navy">${icon('lock', 22)}</span>
            <h3>Privacy-conscious business records</h3>
            <p>Data stays in your browser by default with versioned JSON v2.0 backups (Merge or Overwrite). Cross-device Cloud Sync is strictly opt-in for signed-in users.</p>
            <div class="bc-benefit-visual">
              <div class="bc-mini-row"><span>Default storage</span><strong>Browser localStorage</strong></div>
              <div class="bc-mini-row"><span>Portability</span><strong>Full JSON &amp; CSV exports</strong></div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Feature Ecosystem -->
    <section id="features" class="bc-sec bc-sec-alt">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Feature Ecosystem</span>
          <h2>Every module in BillCraft is built and working today</h2>
          <p>No vaporware, no "coming soon" claims. Everything listed below runs directly in your BillCraft workspace.</p>
        </div>
        <div class="bc-eco-grid">
          ${ecoCategories
            .map(
              (cat, i) => `
              <div class="bc-eco-card bc-reveal bc-reveal-delay-${(i % 3) + 1}">
                <div class="bc-eco-card-head">
                  <span class="bc-eco-icon">${icon(cat.icon, 19)}</span>
                  <h3>${esc(cat.title)}</h3>
                </div>
                <ul class="bc-eco-list">
                  ${cat.items.map((item) => `<li>${icon('check', 14)} <span>${esc(item)}</span></li>`).join('')}
                </ul>
              </div>`,
            )
            .join('')}
        </div>
        <div style="text-align:center;margin-top:34px;">
          <a href="#/product" class="bc-btn bc-btn-secondary bc-btn-lg">Explore Full Product Breakdown ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- Free Tools Spotlight -->
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Free Browser Utilities</span>
          <h2>Start solving a business task right now — no signup needed</h2>
          <p>Use our fast, standalone GST, invoicing, QR, and profit calculators directly in your browser. Zero ads, zero paywalls.</p>
        </div>
        <div class="bc-tools-grid">
          ${featuredTools
            .map(
              (tool, i) => `
              <a href="#/tools/${tool.slug}" class="bc-tool-card bc-reveal bc-reveal-delay-${(i % 3) + 1}">
                <div class="bc-tool-card-top">
                  <span class="bc-tool-icon">${icon(tool.icon, 20)}</span>
                  <span class="bc-tool-tag">${esc(tool.tag)}</span>
                </div>
                <h3>${esc(tool.name)}</h3>
                <p>${esc(tool.desc)}</p>
                <span class="bc-tool-cta">Open tool ${icon('arrowRight', 14)}</span>
              </a>`,
            )
            .join('')}
        </div>
        <div style="text-align:center;margin-top:32px;">
          <a href="#/tools" class="bc-btn bc-btn-navy bc-btn-lg">Browse All 10 Free Tools ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- Template Gallery Preview -->
    <section class="bc-sec bc-sec-alt">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Invoice Template Gallery</span>
          <h2>Clean, print-ready designs built for real Indian businesses</h2>
          <p>Preview minimal, professional, GST boxed, freelancer, agency, retail 80mm thermal, and service invoice layouts — then launch straight into the builder.</p>
        </div>
        <div class="bc-tpl-grid">
          ${previewTemplates
            .map((tpl) => {
              const doc = buildExampleDoc({ template: tpl.templateId, accentColor: tpl.accent, printFormat: tpl.format });
              return `
                <article class="bc-tpl-card bc-reveal">
                  <div class="bc-tpl-stage">
                    <div class="bc-tpl-scaler">
                      ${renderDocumentHtml(doc, EXAMPLE_CLIENT, { ...EXAMPLE_BUSINESS, accentColor: tpl.accent, template: tpl.templateId }, { previewMode: true })}
                    </div>
                  </div>
                  <div class="bc-tpl-meta">
                    <div class="bc-tpl-meta-head">
                      <h3>${esc(tpl.name)}</h3>
                      <span class="bc-badge bc-badge-neutral">${esc(tpl.badge)}</span>
                    </div>
                    <p>${esc(tpl.desc)}</p>
                    <div class="bc-tpl-actions">
                      <a href="#/templates" class="bc-btn bc-btn-secondary bc-btn-sm" style="flex:1;">Preview</a>
                      <a href="#/builder?type=invoice&template=${encodeURIComponent(tpl.templateId)}&accent=${encodeURIComponent(tpl.accent)}&format=${encodeURIComponent(tpl.format)}" class="bc-btn bc-btn-primary bc-btn-sm" style="flex:1;">Use Template</a>
                    </div>
                  </div>
                </article>`;
            })
            .join('')}
        </div>
        <div style="text-align:center;margin-top:32px;">
          <a href="#/templates" class="bc-btn bc-btn-secondary bc-btn-lg">Compare All 6 Templates (7 Presets) ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- Privacy & Trust Section -->
    <section class="bc-sec bc-sec-navy">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Privacy &amp; Data Ownership</span>
          <h2>${esc(t('privacy.title', lang))}</h2>
          <p>We explain honestly where your records live, which optional external services exist, and how you keep full portability at all times.</p>
        </div>
        <div class="bc-privacy-grid">
          <div class="bc-privacy-card bc-reveal">
            <span class="bc-icon-wrap">${icon('database', 19)}</span>
            <h3>Local-First Storage</h3>
            <p>Your invoices, clients, inventory, and expenses are stored inside your browser’s <code>localStorage</code> by default — never sold or shared with advertisers.</p>
          </div>
          <div class="bc-privacy-card bc-reveal bc-reveal-delay-1">
            <span class="bc-icon-wrap">${icon('globe', 19)}</span>
            <h3>Optional Cloud Sync</h3>
            <p>Signed-in Google or Cloud Email accounts may optionally turn on Firebase Firestore sync in Settings to carry workspaces across devices.</p>
          </div>
          <div class="bc-privacy-card bc-reveal bc-reveal-delay-2">
            <span class="bc-icon-wrap">${icon('download', 19)}</span>
            <h3>Backup &amp; Portability</h3>
            <p>Export versioned JSON v2.0 backups (Merge or Overwrite restore), GSTR-1 JSON, and CSV registers anytime with zero lock-in.</p>
          </div>
        </div>
        <div style="text-align:center;margin-top:30px;">
          <a href="#/privacy" class="bc-btn bc-btn-light bc-btn-lg">Read Full Privacy Architecture ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- Business School Preview -->
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">BillCraft Business School</span>
          <h2>Practical guides for Indian business owners &amp; freelancers</h2>
          <p>Clear, jargon-free articles on GST basics, invoice preparation, payment habits, pricing margins, and inventory control.</p>
        </div>
        <div class="bc-articles-grid">
          ${previewArticles
            .map(
              (a, i) => `
              <a href="#/learn/${a.slug}" class="bc-article-card bc-reveal bc-reveal-delay-${i + 1}">
                <span class="bc-article-cat">${esc(a.category)}</span>
                <h3>${esc(a.title)}</h3>
                <p>${esc(a.summary)}</p>
                <div class="bc-article-meta">
                  <span>${esc(a.readTime)}</span>
                  <span style="color:var(--bc-primary-text);font-weight:600;">Read guide →</span>
                </div>
              </a>`,
            )
            .join('')}
        </div>
        <div style="text-align:center;margin-top:32px;">
          <a href="#/learn" class="bc-btn bc-btn-secondary bc-btn-lg">Visit Business School ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="bc-sec bc-sec-alt">
      <div class="bc-container bc-faq-wrap">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Questions</span>
          <h2>Clear, honest answers</h2>
        </div>
        <div class="bc-faq-list">
          ${faqs.map((f) => `<details class="bc-faq-item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}
        </div>
        <div class="bc-share-strip bc-reveal">
          <div>
            <h3>Need help or know someone who needs free GST billing?</h3>
            <p>Reach us directly at <a href="mailto:${esc(APP_CONFIG.supportEmail)}"><strong>${esc(APP_CONFIG.supportEmail)}</strong></a> or share BillCraft with a fellow business owner.</p>
          </div>
          <div class="bc-share-strip-actions">
            <a href="#/contact" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('mail', 14)} Contact &amp; Feedback</a>
            <button type="button" class="bc-btn bc-btn-primary bc-btn-sm" id="landing-share-btn">${icon('share', 14)} Share BillCraft</button>
          </div>
        </div>
      </div>
    </section>

    <!-- Final Conversion Band -->
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-cta-band bc-reveal">
          <h2>${esc(t('final.title', lang))}</h2>
          <p>${esc(t('final.subtitle', lang))}</p>
          <div class="bc-cta-band-actions">
            <a href="${startHref}" class="bc-btn bc-btn-light bc-btn-xl">${esc(t('final.cta', lang))} ${icon('arrowRight', 16)}</a>
            <a href="#/tools" class="bc-btn bc-btn-secondary bc-btn-xl" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.28);">Explore Free Tools</a>
          </div>
        </div>
      </div>
    </section>
  `;

  return renderPublicShell({ state, activePath: '/', contentHtml: body });
}

export function bindLandingEvents(root, ctx) {
  bindPublicChrome(root, ctx);

  root.querySelector('#landing-share-btn')?.addEventListener('click', () => {
    shareOrCopy({
      url: buildShareUrl({ path: '' }),
      title: 'BillCraft — Free GST Invoicing & Business Tools',
      text: 'Create free, watermark-free GST invoices, quotes, UPI QR codes & reports in your browser.',
      toast: ctx.toast,
      target: 'landing_page',
    });
  });

  root.querySelectorAll('[data-hero-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      heroTab = btn.dataset.heroTab;
      root.querySelectorAll('[data-hero-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.heroTab === heroTab));
      const body = root.querySelector('#hero-preview-body');
      if (body) body.innerHTML = renderHeroPreviewContent();
      const urlSpan = root.querySelector('.bc-frame-url');
      if (urlSpan) urlSpan.textContent = `billcraft / #/${heroTab === 'overview' ? 'dashboard' : heroTab}`;
    });
  });

  root.querySelectorAll('[data-showcase-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      showcaseIdx = Number(btn.dataset.showcaseIdx);
      const step = SHOWCASE_STEPS[showcaseIdx];
      root.querySelectorAll('[data-showcase-idx]').forEach((b, i) => {
        b.classList.toggle('is-active', i === showcaseIdx);
        b.setAttribute('aria-selected', String(i === showcaseIdx));
      });
      const stage = root.querySelector('#showcase-stage');
      if (stage && step) {
        const startHref = getStartFreeHref(ctx.getState());
        stage.style.animation = 'none';
        void stage.offsetWidth;
        stage.style.animation = '';
        stage.innerHTML = `
          <div class="bc-showcase-info">
            <div class="bc-showcase-step">${esc(step.step)}</div>
            <h3>${esc(step.title)}</h3>
            <p>${esc(step.desc)}</p>
            <ul class="bc-check-list">
              ${step.bullets.map((b) => `<li>${icon('checkCircle', 16)} <span>${esc(b)}</span></li>`).join('')}
            </ul>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <a href="${step.ctaHref}" class="bc-btn bc-btn-primary">${esc(step.ctaLabel)} ${icon('arrowRight', 15)}</a>
              <a href="${startHref}" class="bc-btn bc-btn-secondary">Open Full App</a>
            </div>
          </div>
          <div class="bc-showcase-preview">${renderShowcaseVisual(step)}</div>
        `;
      }
    });
  });
}
