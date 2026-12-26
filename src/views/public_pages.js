import { bindPublicChrome, getStartFreeHref, renderPublicShell } from '../components/public_chrome.js';
import { APP_CONFIG } from '../config/pricing.js';
import { BUSINESS_SCHOOL_ARTICLES, getArticleBySlug } from '../data/articles.js';
import { EXAMPLE_CASHFLOW_SERIES } from '../data/sample_preview.js';
import { sanitizeRefTag, trackEvent } from '../lib/analytics.js';
import { getCurrentUser, isEmailJsConfigured, isFirebaseConfigured } from '../lib/auth.js';
import { renderCashflowChart } from '../lib/charts.js';
import {
  buildFeedbackMailto,
  DEVICE_CATEGORIES,
  FEEDBACK_CATEGORIES,
  FEEDBACK_PAGES,
  validateFeedbackInput,
} from '../lib/feedback.js';
import { computeDocumentTotals, esc, formatMoney, getEffectiveStatus, monthKey, todayIso } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { buildShareUrl, shareOrCopy } from '../lib/share.js';

let activeLearnCat = 'All';
let referralTag = '';
let feedbackDraft = {
  category: FEEDBACK_CATEGORIES[0],
  page: '',
  device: '',
  replyEmail: '',
  message: '',
};
let feedbackErrors = {};
let feedbackWarning = '';
let feedbackPrepared = null;

export function renderProductPage(state) {
  const startHref = getStartFreeHref(state);
  const modules = [
    { icon: 'fileText', title: 'Document Suite (6 Types)', desc: 'Tax Invoices, Proforma Invoices, Quotations, Credit Notes (linked to invoices), Debit Notes, and Delivery Challans — with separate FY numbering series, 6 templates, and A4 / A5 / 80mm Thermal POS print layouts.' },
    { icon: 'tax', title: 'India GST & Taxation Center', desc: 'Mod-36 GSTIN validation, automatic CGST+SGST vs IGST from state codes, mixed GST slabs, tax-inclusive pricing, Reverse Charge (RCM), TDS tracking, GSTR-1 JSON export (b2b, b2cs, cdnr, hsn), and GSTR-3B preparation summaries.' },
    { icon: 'box', title: 'Products & Live Inventory', desc: 'Separate physical goods from services, track SKUs, purchase prices, low-stock alerts, stock adjustments, movement logs, auto-deduction on new invoices, and validated bulk CSV import/export.' },
    { icon: 'creditCard', title: 'Payments, TDS & Bank CSV Match', desc: 'Multi-payment ledger separating net cash received from TDS receivable, printable payment receipts, stateless ?pay= View & Pay links with scannable UPI QR, and bank statement CSV deposit auto-matching.' },
    { icon: 'clock', title: 'Time Tracker & Recurring Retainers', desc: 'Persistent live Start/Stop timer and billable project log with 1-click conversion to GST invoices, plus recurring retainer scheduling drafts.' },
    { icon: 'users', title: 'Customer CRM, Suppliers & ITC', desc: 'Customer profiles, B2B balance filters, Account Statements PDF, validated CSV import, operating expense tracking, and supplier purchase bills feeding Input Tax Credit summaries.' },
    { icon: 'barChart', title: 'Reports & Financial Clarity', desc: 'Cash vs Accrual Profit & Loss, Invoice Aging (0–30 / 31–60 / 60+), Customer Balances, Product Performance, and clearly labeled Cashflow Estimates.' },
    { icon: 'bot', title: 'Local Assistant & Multi-Business', desc: 'Deterministic math assistant that answers questions over your local workspace without external LLM uploads, plus completely isolated multi-business workspaces.' },
  ];

  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Product</span></nav>
        <h1>One workspace for invoicing, inventory, GST and financial clarity.</h1>
        <p>Every feature below is genuinely implemented in BillCraft and currently free to use — with zero invoice watermarks.</p>
      </div>
    </section>
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-benefits-grid">
          ${modules
            .map(
              (m) => `
              <article class="bc-benefit-card">
                <span class="bc-benefit-icon">${icon(m.icon, 21)}</span>
                <h3>${esc(m.title)}</h3>
                <p>${esc(m.desc)}</p>
              </article>`,
            )
            .join('')}
        </div>
        <div class="bc-cta-band" style="margin-top:56px;">
          <h2>Try the full BillCraft workspace today.</h2>
          <p>Create your free profile and finish GST setup in about 60 seconds.</p>
          <div class="bc-cta-band-actions">
            <a href="${startHref}" class="bc-btn bc-btn-light bc-btn-lg">Start Using BillCraft — Free ${icon('arrowRight', 15)}</a>
            <a href="#/tools" class="bc-btn bc-btn-secondary bc-btn-lg" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.28);">Try Free Tools First</a>
          </div>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/product', contentHtml: body });
}

export function renderSolutionsPage(state) {
  const startHref = getStartFreeHref(state);
  const solutions = [
    {
      icon: 'user',
      title: 'Freelancers & Independent Professionals',
      desc: 'Send clean quotes, log billable hours with the built-in Time Tracker, invoice Indian clients in INR with GST or global clients in USD/EUR/GBP, and accept UPI payments without friction.',
      points: ['Live timer → 1-click GST invoice', 'TDS deduction tracking (26AS ready)', 'Zero-watermark PDFs & UPI QR codes', 'Multi-currency export support'],
    },
    {
      icon: 'store',
      title: 'Retail Shops, Traders & Distributors',
      desc: 'Print compact 80mm thermal POS receipts or A5/A4 GST bills, track SKU stock quantities with automatic deduction and low-stock alerts, and manage supplier purchase bills for ITC review.',
      points: ['80mm Thermal POS & A5 Compact layouts', 'Tax-inclusive (MRP) GST pricing mode', 'Live inventory & movement logs', 'Bulk CSV import for products & customers'],
    },
    {
      icon: 'briefcase',
      title: 'Agencies, Studios & Consultancies',
      desc: 'Manage multiple client retainers, separate business workspaces if you run more than one entity, compare cash vs accrual P&L, and match incoming NEFT/UPI deposits from bank CSVs.',
      points: ['Isolated multi-business switcher', 'Recurring retainer drafting', 'Bank statement CSV auto-reconciliation', 'Customer account statements & aging'],
    },
    {
      icon: 'tax',
      title: 'Small Businesses Preparing Monthly GST',
      desc: 'Stay organized before handing records to your Chartered Accountant. Validate GSTINs, track HSN/SAC summaries, separate Credit/Debit Notes, and export GSTR-1 JSON in seconds.',
      points: ['Mod-36 GSTIN checksum validation', 'GSTR-1 JSON export (b2b, b2cs, cdnr, hsn)', 'GSTR-3B preparation summary with ITC', 'Sales & tax CSV registers'],
    },
  ];
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Business Solutions</span></nav>
        <h1>Tailored workflows for how you actually work.</h1>
        <p>Whether you bill hourly as a solo developer, run a retail counter, or manage an agency — BillCraft keeps everyday finance calm and structured.</p>
      </div>
    </section>
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-solutions-grid">
          ${solutions
            .map(
              (s) => `
              <article class="bc-solution-card">
                <span class="bc-benefit-icon">${icon(s.icon, 21)}</span>
                <h2 style="font-size:21px;margin:0;">${esc(s.title)}</h2>
                <p style="font-size:14.5px;line-height:1.65;color:var(--bc-text-muted);margin:0;">${esc(s.desc)}</p>
                <ul class="bc-check-list" style="margin:6px 0 10px;">
                  ${s.points.map((pt) => `<li>${icon('checkCircle', 15)} <span>${esc(pt)}</span></li>`).join('')}
                </ul>
                <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-sm" style="align-self:flex-start;">Start Free ${icon('arrowRight', 14)}</a>
              </article>`,
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/solutions', contentHtml: body });
}

export function renderLearnHubPage(state) {
  const cats = ['All', ...Array.from(new Set(BUSINESS_SCHOOL_ARTICLES.map((a) => a.category)))];
  const visible = BUSINESS_SCHOOL_ARTICLES.filter((a) => activeLearnCat === 'All' || a.category === activeLearnCat);
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Business School</span></nav>
        <h1>BillCraft Business School</h1>
        <p>Practical, jargon-free guides on Indian GST basics, invoicing best practices, payment collection, profit math, freelancer finances, and inventory fundamentals.</p>
      </div>
    </section>
    <section class="bc-sec" style="padding-top:36px;">
      <div class="bc-container">
        <div class="bc-chip-row" style="margin-bottom:28px;">
          ${cats.map((c) => `<button type="button" class="bc-chip ${activeLearnCat === c ? 'is-active' : ''}" data-learn-cat="${esc(c)}">${esc(c)}</button>`).join('')}
        </div>
        <div class="bc-articles-grid">
          ${visible
            .map(
              (a) => `
              <a href="#/learn/${a.slug}" class="bc-article-card">
                <span class="bc-article-cat">${esc(a.category)}</span>
                <h3>${esc(a.title)}</h3>
                <p>${esc(a.summary)}</p>
                <div class="bc-article-meta">
                  <span>${esc(a.readTime)} · ${esc(a.updated)}</span>
                  <span style="color:var(--bc-primary-text);font-weight:600;">Read →</span>
                </div>
              </a>`,
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/learn', contentHtml: body });
}

export function renderArticlePage(state, slug) {
  const article = getArticleBySlug(slug);
  if (!article) return renderLearnHubPage(state);
  const others = BUSINESS_SCHOOL_ARTICLES.filter((a) => a.slug !== slug).slice(0, 3);
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs">
          <a href="#/">Home</a><span>/</span><a href="#/learn">Business School</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">${esc(article.category)}</span>
        </nav>
        <div style="font-size:12.5px;font-weight:700;color:var(--bc-primary-text);text-transform:uppercase;letter-spacing:0.06em;margin-bottom:10px;">
          ${esc(article.category)} · ${esc(article.readTime)} · Updated ${esc(article.updated)}
        </div>
        <h1>${esc(article.title)}</h1>
        <p>${esc(article.summary)}</p>
      </div>
    </section>
    <section class="bc-sec" style="padding-top:42px;">
      <div class="bc-container bc-reader-layout">
        <aside class="bc-toc" aria-label="Table of contents">
          <h4>On this page</h4>
          ${article.sections.map((s) => `<a href="#sec-${esc(s.id)}" data-scroll-to="sec-${esc(s.id)}">${esc(s.heading)}</a>`).join('')}
          ${
            article.relatedTools?.length
              ? `<h4 style="margin-top:20px;">Related free tools</h4>
                 ${article.relatedTools.map((tl) => `<a href="${tl.href}" style="color:var(--bc-primary-text);font-weight:600;">${esc(tl.label)} →</a>`).join('')}`
              : ''
          }
        </aside>
        <article class="bc-prose">
          ${article.sections
            .map(
              (s) => `
              <section id="sec-${esc(s.id)}">
                <h2>${esc(s.heading)}</h2>
                ${s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}
                ${s.bullets ? `<ul>${s.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
                ${s.callout ? `<div class="bc-callout is-emerald">${esc(s.callout)}</div>` : ''}
              </section>`,
            )
            .join('')}
          <div class="bc-callout" style="margin-top:36px;">
            <strong>Educational Note:</strong> This guide is provided for general business literacy and is not formal tax or legal advice. Always verify current GST rules, HSN/SAC rates, and compliance obligations with your Chartered Accountant or official CBIC notifications.
          </div>
          <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="article-share-btn" data-share-slug="${esc(article.slug)}" data-share-title="${esc(article.title)}">${icon('share', 14)} Share this guide</button>
            <a href="#/contact" class="bc-btn bc-btn-ghost bc-btn-sm">${icon('mail', 14)} Suggest an edit or question</a>
          </div>
          <div style="margin-top:28px;padding-top:24px;border-top:1px solid var(--bc-border);">
            <h3 style="margin-top:0;">Continue learning</h3>
            <div style="display:flex;flex-wrap:wrap;gap:12px;">
              ${others.map((o) => `<a href="#/learn/${o.slug}" class="bc-btn bc-btn-secondary bc-btn-sm">${esc(o.title)}</a>`).join('')}
            </div>
          </div>
        </article>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: `/learn/${slug}`, contentHtml: body });
}

export function renderAboutPage(state) {
  const startHref = getStartFreeHref(state);
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">About</span></nav>
        <h1>Built to make essential business tools calm, honest and free.</h1>
        <p>BillCraft started with a straightforward goal: independent professionals, small businesses, agencies, and retailers in India deserve clean, trustworthy software without confusing bloat or paywalls blocking basic invoices.</p>
      </div>
    </section>
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-eco-grid">
          <article class="bc-eco-card">
            <div class="bc-eco-card-head"><span class="bc-eco-icon">${icon('wand', 19)}</span><h3>1. Simplicity</h3></div>
            <p class="bc-text-muted" style="font-size:14.5px;line-height:1.65;margin:0;">Business management should not feel complicated. Every workflow — from GST setup to printing an 80mm receipt or exporting GSTR-1 JSON — is designed for clarity first.</p>
          </article>
          <article class="bc-eco-card">
            <div class="bc-eco-card-head"><span class="bc-eco-icon">${icon('gift', 19)}</span><h3>2. Freedom</h3></div>
            <p class="bc-text-muted" style="font-size:14.5px;line-height:1.65;margin:0;">Essential business functionality should remain free. Right now, every implemented feature in BillCraft is unlocked with zero invoice watermarks.</p>
          </article>
          <article class="bc-eco-card">
            <div class="bc-eco-card-head"><span class="bc-eco-icon">${icon('shield', 19)}</span><h3>3. Trust</h3></div>
            <p class="bc-text-muted" style="font-size:14.5px;line-height:1.65;margin:0;">Business data belongs to the user. We explain clearly where data lives, never fabricate statistics or testimonials, and give full JSON/CSV portability.</p>
          </article>
        </div>

        <div class="bc-tool-panel" style="margin-top:36px;">
          <h2 style="font-size:22px;margin:0 0 12px;">India First, Global Ready</h2>
          <p class="bc-text-muted" style="font-size:15px;line-height:1.7;margin:0 0 16px;">BillCraft is crafted around real Indian business needs — Indian Financial Year numbering, Mod-36 GSTIN validation, CGST/SGST vs IGST, HSN/SAC codes, TDS splits, UPI QR codes, and GSTR preparation — while supporting USD, EUR, GBP, AUD, and CAD for international client billing.</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <a href="${startHref}" class="bc-btn bc-btn-primary">Start Using BillCraft — Free ${icon('arrowRight', 15)}</a>
            <a href="#/contact" class="bc-btn bc-btn-secondary">${icon('mail', 15)} Contact &amp; Feedback</a>
          </div>
          <p class="bc-text-xs bc-text-muted" style="margin:14px 0 0;">Official support email: <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a></p>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/about', contentHtml: body });
}

export function renderPrivacyPage(state) {
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Privacy &amp; Data Ownership</span></nav>
        <h1>Your Business Data Belongs to You.</h1>
        <p>Plain-language documentation explaining exactly how BillCraft stores, backs up, syncs, and shares information — with no vague security buzzwords.</p>
      </div>
    </section>
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-benefits-grid">
          <article class="bc-benefit-card">
            <span class="bc-benefit-icon">${icon('database', 20)}</span>
            <h3>Local Storage (Default)</h3>
            <p>All invoices, quotes, customers, suppliers, inventory items, expenses, and time entries are saved strictly inside your own browser’s <code>localStorage</code> by default. If you clear browser data without a backup, local records are deleted.</p>
          </article>
          <article class="bc-benefit-card">
            <span class="bc-benefit-icon is-emerald">${icon('globe', 20)}</span>
            <h3>Optional Cloud Synchronisation</h3>
            <p>Signed-in Google or Cloud Email users may optionally enable Firebase Cloud Firestore sync in Settings. When enabled, workspace data is stored under your isolated account path (<code>users/{uid}/workspaces/{bizId}</code>) subject to Firebase security rules.</p>
          </article>
          <article class="bc-benefit-card">
            <span class="bc-benefit-icon is-amber">${icon('download', 20)}</span>
            <h3>Backup, Restore &amp; Portability</h3>
            <p>Export a complete versioned JSON v2.0 backup anytime and restore it on any device using Merge or Overwrite. You can also export CSV registers and GSTR-1 JSON with zero lock-in.</p>
          </article>
          <article class="bc-benefit-card">
            <span class="bc-benefit-icon is-navy">${icon('link', 20)}</span>
            <h3>Shared Document Privacy (?pay= Links)</h3>
            <p>Stateless View &amp; Pay links encode minimal payment fields (business name, UPI ID, invoice #, amount due, due date) in URL Base64 — never sent to a BillCraft database. Pages carrying <code>?pay=</code> automatically emit <code>noindex, nofollow</code>. Note: because stateless links carry no server state, anyone with the exact link URL can view those encoded fields until paid or ignored; revocable server-managed links require a future backend.</p>
          </article>
        </div>

        <div class="bc-tool-panel" style="margin-top:32px;">
          <h2 style="font-size:20px;margin:0 0 14px;">External Services Used by BillCraft</h2>
          <div class="bc-table-wrap">
            <table class="bc-table">
              <thead><tr><th>Service</th><th>Status</th><th>Purpose &amp; Data Scope</th></tr></thead>
              <tbody>
                <tr><td><strong>Firebase Authentication</strong></td><td><span class="bc-badge ${isFirebaseConfigured() ? 'bc-badge-paid' : 'bc-badge-neutral'}">${isFirebaseConfigured() ? 'Active' : 'Local Mode'}</span></td><td>Live Google Sign-In &amp; Cloud Email/Password accounts (<code>billcraft-b1368</code>). Public client config lives in <code>src/config/pricing.js</code>. Offline <code>PBKDF2-SHA256</code> local mode is available as a fallback.</td></tr>
                <tr><td><strong>Firebase Cloud Firestore</strong></td><td><span class="bc-badge bc-badge-neutral">Opt-In Only</span></td><td>Optional cross-device sync only when a verified Google or Cloud Email user explicitly turns it on in Settings, subject to Firestore security rules (900 KB cap per business).</td></tr>
                <tr><td><strong>EmailJS</strong></td><td><span class="bc-badge ${isEmailJsConfigured() ? 'bc-badge-paid' : 'bc-badge-neutral'}">${isEmailJsConfigured() ? 'Active' : 'Not Configured'}</span></td><td>Sends one-time welcome email and 6-digit signup OTP code (name, email, OTP/app URL). Never receives invoice contents.</td></tr>
                <tr><td><strong>Google Tag (GTM-PVPF2HDN)</strong></td><td><span class="bc-badge bc-badge-neutral">Loaded in Head</span></td><td>Site-level tag configured in the repository HTML header. BillCraft never pushes invoice records, GSTINs, or client financial values to analytics.</td></tr>
                <tr><td><strong>Google Fonts</strong></td><td><span class="bc-badge bc-badge-neutral">Optional CDN</span></td><td>Loads Inter, Plus Jakarta Sans &amp; JetBrains Mono with automatic system font fallbacks if offline.</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div class="bc-tool-panel" style="margin-top:24px;">
          <h2 style="font-size:20px;margin:0 0 12px;">Security Scope, Data Deletion &amp; Support</h2>
          <ul class="bc-help-list">
            <li><strong>Browser Storage Security:</strong> <code>localStorage</code> is stored unencrypted inside your browser profile. Anyone with physical access to an unlocked device/browser profile or a malicious browser extension could read it. Lock shared devices and keep offline JSON v2.0 backups.</li>
            <li><strong>Authentication Scope:</strong> Client-side EmailJS 6-digit OTP (10-minute expiry, 5-attempt lockout) deters casual fake signups but is <em>not</em> tamper-proof server-side verification. Server-enforced identity and cloud isolation rely on Firebase Auth verification links and Firestore Security Rules.</li>
            <li><strong>How to Delete Your Data:</strong> Signed-in users can permanently wipe local workspaces, synced Firestore documents, and their account inside <em>Settings → Danger Zone → Delete Account &amp; All Data</em>. You can also clear your browser's site storage anytime to erase local-only data.</li>
            <li><strong>Tax &amp; Legal Disclaimer:</strong> BillCraft is provided as-is without warranty. GSTR-1 JSON, GSTR-3B summaries, and calculators are preparation aids — always verify figures with a qualified Chartered Accountant before filing with <code>gst.gov.in</code>. See full <a href="#/terms">Terms of Service</a>.</li>
            <li><strong>Support &amp; Issue Reporting:</strong> Contact us at <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a>, submit feedback via the <a href="#/contact">Contact &amp; Feedback page</a>, or report public issues on <a href="${esc(APP_CONFIG.supportUrl)}" target="_blank" rel="noopener noreferrer">GitHub Issues</a>.</li>
          </ul>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/privacy', contentHtml: body });
}

export function renderTermsPage(state) {
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Terms of Service</span></nav>
        <h1>Terms of Service</h1>
        <p>Clear, plain-language terms describing how BillCraft works, your responsibilities, and the honest scope of our free browser-based software.</p>
      </div>
    </section>
    <section class="bc-sec">
      <div class="bc-container" style="max-width:860px;">
        <div class="bc-tool-panel bc-form-stack">
          <h2 style="font-size:20px;margin:0;">1. Service Provided As-Is</h2>
          <p class="bc-text-muted" style="line-height:1.7;margin:0;">BillCraft is currently provided free of charge (<code>freeForNow: true</code>) without warranties of uptime, uninterrupted availability, or regulatory certification. We reserve the right to update features or introduce optional paid tiers in the future while keeping core portability (JSON/CSV exports).</p>

          <h2 style="font-size:20px;margin:12px 0 0;">2. Your Data &amp; Backups</h2>
          <p class="bc-text-muted" style="line-height:1.7;margin:0;">Your business workspace is stored in your browser’s <code>localStorage</code> by default (or optionally in Firebase Cloud Firestore if you enable Cloud Sync). You retain full ownership of your data and are responsible for keeping regular JSON v2.0 backups.</p>

          <h2 style="font-size:20px;margin:12px 0 0;">3. Not Tax, Accounting, or Legal Advice</h2>
          <p class="bc-text-muted" style="line-height:1.7;margin:0;">GST calculators, HSN/SAC lookups, GSTR-1 JSON exports, and GSTR-3B summaries are productivity and preparation aids only. They are not submitted directly to <code>gst.gov.in</code>. Always verify tax calculations, invoice compliance, and return filings with a qualified Chartered Accountant or official government notifications.</p>

          <h2 style="font-size:20px;margin:12px 0 0;">4. Acceptable Use</h2>
          <p class="bc-text-muted" style="line-height:1.7;margin:0;">You agree not to use BillCraft to generate fraudulent invoices, impersonate other businesses, abuse authentication/EmailJS quotas, or violate applicable Indian or local laws.</p>

          <h2 style="font-size:20px;margin:12px 0 0;">5. Account Deletion &amp; Contact</h2>
          <p class="bc-text-muted" style="line-height:1.7;margin:0;">You may delete your account and associated local/cloud workspace data at any time inside <em>Settings → Delete Account &amp; All Data</em>. For questions, bug reports, or feedback, email <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a>, use our <a href="#/contact">Contact &amp; Feedback form</a>, or open an issue on <a href="${esc(APP_CONFIG.supportUrl)}" target="_blank" rel="noopener noreferrer">GitHub Issues</a>.</p>
          <p class="bc-text-xs bc-text-muted" style="margin:8px 0 0;">Related: <a href="#/privacy">Privacy &amp; Data Ownership</a> · <a href="#/contact">Contact Us</a> · <a href="#/about">About BillCraft</a></p>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/terms', contentHtml: body });
}

export function renderSnapshotPage(state) {
  const user = getCurrentUser();
  const isReal = Boolean(user && state?.documents?.length > 0);
  const cur = state?.business?.defaultCurrency || 'INR';

  let monthLabel = new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  let revenue = 204500;
  let expenses = 61500;
  let outstanding = 90270;
  let invCount = 12;
  let series = EXAMPLE_CASHFLOW_SERIES;

  if (isReal) {
    const mk = monthKey(todayIso());
    const invs = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
    invCount = invs.filter((d) => monthKey(d.issueDate) === mk).length;
    revenue = 0;
    outstanding = 0;
    for (const inv of invs) {
      const t = computeDocumentTotals(inv);
      for (const p of inv.payments || []) {
        if (monthKey(p.date) === mk) revenue += Number(p.amount || 0);
      }
      if (!inv.payments?.length && inv.status === 'paid' && monthKey(inv.issueDate) === mk) revenue += t.total;
      if (getEffectiveStatus(inv) !== 'paid' && getEffectiveStatus(inv) !== 'draft') outstanding += t.balanceDue;
    }
    expenses = (state.expenses || [])
      .filter((e) => (e.currency || cur) === cur && monthKey(e.date) === mk)
      .reduce((sum, e) => sum + Number(e.amount || 0), 0);

    const now = new Date();
    series = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const lbl = d.toLocaleDateString('en-US', { month: 'short' });
      let rev = 0;
      for (const inv of invs) {
        for (const p of inv.payments || []) if (monthKey(p.date) === k) rev += Number(p.amount || 0);
        if (!inv.payments?.length && inv.status === 'paid' && monthKey(inv.issueDate) === k) rev += computeDocumentTotals(inv).total;
      }
      const exp = (state.expenses || []).filter((e) => (e.currency || cur) === cur && monthKey(e.date) === k).reduce((s, e) => s + Number(e.amount || 0), 0);
      series.push({ label: lbl, revenue: rev, expenses: exp });
    }
  }

  const net = revenue - expenses;
  const body = `
    <section class="bc-sub-hero bc-no-print">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Business Snapshot</span></nav>
        <h1>Monthly Business Snapshot</h1>
        <p>${
          isReal
            ? `Generated live from your BillCraft workspace (${esc(state.business.name || 'Your Business')}). Print or save as PDF anytime.`
            : 'See a clean monthly summary of revenue, expenses, outstanding dues, and net cash flow — clearly labeled example shown below until you sign in.'
        }</p>
      </div>
    </section>
    <section class="bc-sec" style="padding-top:36px;">
      <div class="bc-container">
        <div class="bc-tool-panel" style="max-width:860px;margin:0 auto;">
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-bottom:22px;padding-bottom:16px;border-bottom:1px solid var(--bc-border);">
            <div>
              <span class="bc-badge ${isReal ? 'bc-badge-paid' : 'bc-badge-neutral'}" style="margin-bottom:6px;">
                ${isReal ? 'Live Workspace Report' : 'Illustrative Example Preview'}
              </span>
              <h2 style="margin:4px 0 0;font-size:24px;">${esc(isReal ? state.business.name || 'Your Business' : 'Northstar Digital Studio (Example)')}</h2>
              <span class="bc-text-sm bc-text-muted">Period: ${esc(monthLabel)} · Currency: ${esc(cur)}</span>
            </div>
            <div class="bc-no-print" style="display:flex;gap:10px;">
              <button type="button" class="bc-btn bc-btn-primary" id="snap-print-btn">${icon('printer', 15)} Download PDF / Print</button>
              ${!isReal ? `<a href="${getStartFreeHref(state)}" class="bc-btn bc-btn-secondary">Use Your Real Data</a>` : ''}
            </div>
          </div>

          <div class="bc-frame-kpis" style="grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:22px;">
            <div class="bc-frame-kpi"><span>Revenue Collected</span><strong>${esc(formatMoney(revenue, cur, { compact: true }))}</strong><small class="is-up">${invCount} invoices</small></div>
            <div class="bc-frame-kpi"><span>Operating Expenses</span><strong>${esc(formatMoney(expenses, cur, { compact: true }))}</strong><small class="is-warn">Recorded this month</small></div>
            <div class="bc-frame-kpi"><span>Net Cash Flow</span><strong style="color:${net >= 0 ? 'var(--bc-emerald-text)' : 'var(--bc-danger-text)'};">${esc(formatMoney(net, cur, { compact: true }))}</strong><small class="is-up">Revenue − Expenses</small></div>
            <div class="bc-frame-kpi"><span>Total Outstanding</span><strong>${esc(formatMoney(outstanding, cur, { compact: true }))}</strong><small class="is-red">Awaiting payment</small></div>
          </div>

          <div class="bc-frame-chart-card">
            <div class="bc-frame-chart-head"><span>6-Month Revenue vs Expenses Trend</span><span>${esc(cur)}</span></div>
            ${renderCashflowChart(series, cur)}
          </div>
          <p class="bc-text-xs bc-text-muted" style="margin:14px 0 0;">Generated client-side by BillCraft. ${isReal ? 'No financial numbers left your device.' : 'Sign in and record real invoices to generate your personal PDF snapshot.'}</p>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/snapshot', contentHtml: body });
}

export function renderContactPage(state) {
  const email = APP_CONFIG.supportEmail || 'billcraftapp@gmail.com';
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Contact &amp; Feedback</span></nav>
        <h1>Contact BillCraft &amp; Send Feedback</h1>
        <p>Questions, bug reports, GST calculation checks, or feature ideas — reach us directly at <a href="mailto:${esc(email)}" id="contact-hero-mail"><strong>${esc(email)}</strong></a>.</p>
      </div>
    </section>
    <section class="bc-sec" style="padding-top:36px;">
      <div class="bc-container">
        <div class="bc-contact-grid">
          <div class="bc-form-stack">
            <div class="bc-tool-panel bc-form-stack">
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="bc-benefit-icon">${icon('mail', 20)}</span>
                <div>
                  <h2 style="font-size:20px;margin:0;">Official Support Email</h2>
                  <p class="bc-text-sm bc-text-muted" style="margin:2px 0 0;">Direct contact for support, privacy requests, and feedback</p>
                </div>
              </div>
              <div class="bc-result-box" style="padding:14px;">
                <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
                  <a href="mailto:${esc(email)}?subject=${encodeURIComponent('[BillCraft Support]')}" id="contact-direct-mail" style="font-size:16px;font-weight:700;word-break:break-all;">${esc(email)}</a>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="contact-copy-email" data-email="${esc(email)}">${icon('copy', 14)} Copy Email</button>
                    <a href="mailto:${esc(email)}?subject=${encodeURIComponent('[BillCraft Support]')}" class="bc-btn bc-btn-primary bc-btn-sm" id="contact-open-mail">${icon('mail', 14)} Email Us</a>
                  </div>
                </div>
              </div>
              <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
                <li><strong>What we can help with:</strong> Bugs, confusing workflows, GST/tax math questions, mobile issues, data backup questions, and feature suggestions.</li>
                <li><strong>Honest response note:</strong> BillCraft is a free, community-focused product — we review every email personally but do not guarantee 24/7 or SLA-bound support hours.</li>
                <li><strong>Public bug tracker:</strong> You can also report non-sensitive bugs on <a href="${esc(APP_CONFIG.supportUrl)}" target="_blank" rel="noopener noreferrer">GitHub Issues</a>.</li>
              </ul>
            </div>

            <div class="bc-tool-panel bc-form-stack">
              <h3 style="margin:0;font-size:16px;">${icon('shield', 16)} Feedback Privacy Notice</h3>
              <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
                <li>Never include passwords, authentication tokens, API keys, or OTP codes.</li>
                <li>Do not send complete customer invoices, GSTIN lists, or sensitive financial records. Describe the issue using simple example numbers instead.</li>
                <li>This page does not store or silently transmit your message to any server — it builds a prefilled email draft for your own email app.</li>
              </ul>
            </div>
          </div>

          <div class="bc-tool-panel bc-form-stack">
            <div>
              <h2 style="font-size:21px;margin:0;">Prepare Structured Feedback</h2>
              <p class="bc-text-sm bc-text-muted" style="margin:6px 0 0;">Fill in the details below to generate a prefilled email to <strong>${esc(email)}</strong>.</p>
            </div>

            <form id="bc-feedback-form" class="bc-form-stack" novalidate>
              <label class="bc-field">
                <span>Feedback Category *</span>
                <select name="category" id="fb-category" class="bc-input">
                  ${FEEDBACK_CATEGORIES.map((cat) => `<option value="${esc(cat)}" ${feedbackDraft.category === cat ? 'selected' : ''}>${esc(cat)}</option>`).join('')}
                </select>
                ${feedbackErrors.category ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(feedbackErrors.category)}</span>` : ''}
              </label>

              <div class="bc-form-grid-2">
                <label class="bc-field">
                  <span>Relevant Page / Feature (Optional)</span>
                  <select name="page" id="fb-page" class="bc-input">
                    <option value="">— Select if relevant —</option>
                    ${FEEDBACK_PAGES.map((pg) => `<option value="${esc(pg)}" ${feedbackDraft.page === pg ? 'selected' : ''}>${esc(pg)}</option>`).join('')}
                  </select>
                </label>
                <label class="bc-field">
                  <span>Device / Browser Category (Optional)</span>
                  <select name="device" id="fb-device" class="bc-input">
                    <option value="">— Select if relevant —</option>
                    ${DEVICE_CATEGORIES.map((dv) => `<option value="${esc(dv)}" ${feedbackDraft.device === dv ? 'selected' : ''}>${esc(dv)}</option>`).join('')}
                  </select>
                </label>
              </div>

              <label class="bc-field">
                <span>Your Feedback *</span>
                <textarea name="message" id="fb-message" rows="5" maxlength="2000" class="bc-input" placeholder="Describe what happened, what you expected, or how we can improve BillCraft... (use example numbers only — no private financial records)">${esc(feedbackDraft.message)}</textarea>
                ${feedbackErrors.message ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(feedbackErrors.message)}</span>` : ''}
              </label>

              <label class="bc-field">
                <span>Optional Reply Email</span>
                <input type="email" name="replyEmail" id="fb-reply" class="bc-input" placeholder="you@example.com (optional)" value="${esc(feedbackDraft.replyEmail)}" autocomplete="email" />
                ${feedbackErrors.replyEmail ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(feedbackErrors.replyEmail)}</span>` : ''}
              </label>

              ${
                feedbackWarning
                  ? `<div class="bc-auth-alert bc-auth-error" role="alert">${icon('alert', 15)} <span>${esc(feedbackWarning)}</span></div>`
                  : ''
              }

              <button type="submit" class="bc-btn bc-btn-primary bc-btn-block">
                ${icon('mail', 15)} Prepare Email to ${esc(email)}
              </button>
              <p class="bc-text-xs bc-text-muted" style="margin:0;">Submitting creates a draft link for your default email app — BillCraft cannot send emails automatically.</p>
            </form>

            ${
              feedbackPrepared
                ? `<div class="bc-result-box bc-form-stack" id="fb-prepared-box" role="status" style="border:1.5px solid var(--bc-emerald-text);background:var(--bc-surface-2);">
                    <div style="display:flex;align-items:center;gap:8px;color:var(--bc-emerald-text);font-weight:700;">
                      ${icon('checkCircle', 17)} Email Draft Ready — Press Send in Your Email App
                    </div>
                    <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.55;">
                      Your email was <strong>not</strong> sent automatically. Click <strong>Open Email App</strong> below, review the draft addressed to <strong>${esc(feedbackPrepared.recipient)}</strong>, and press <strong>Send</strong>.
                    </p>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                      <a href="${esc(feedbackPrepared.mailtoUrl)}" class="bc-btn bc-btn-primary bc-btn-sm" id="fb-launch-mailto">${icon('send', 14)} Open Email App</a>
                      <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="fb-copy-draft">${icon('copy', 14)} Copy Draft Text</button>
                    </div>
                    <details style="font-size:12.5px;">
                      <summary style="cursor:pointer;font-weight:600;color:var(--bc-text-muted);">Preview draft content</summary>
                      <pre style="white-space:pre-wrap;margin:8px 0 0;padding:10px;border-radius:8px;background:var(--bc-surface);border:1px solid var(--bc-border);font-family:var(--bc-font-mono);font-size:11.5px;">To: ${esc(feedbackPrepared.recipient)}\nSubject: ${esc(feedbackPrepared.subject)}\n\n${esc(feedbackPrepared.body)}</pre>
                    </details>
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/contact', contentHtml: body });
}

export function renderReferralPage(state) {
  const cleanTag = sanitizeRefTag(referralTag);
  const shareUrl = buildShareUrl({ path: '', refTag: cleanTag });
  const quickTools = [
    { name: 'GST Calculator', path: 'tools/gst-calculator' },
    { name: 'GST Invoice Generator', path: 'tools/gst-invoice-generator' },
    { name: 'GSTIN Validator', path: 'tools/gstin-validator' },
    { name: 'UPI QR Generator', path: 'tools/upi-qr-generator' },
  ];
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Share &amp; Referral</span></nav>
        <h1>Share BillCraft with fellow business owners</h1>
        <p>Help freelancers, shopkeepers, and agencies switch to clean, watermark-free GST billing and free business tools.</p>
      </div>
    </section>
    <section class="bc-sec" style="padding-top:36px;">
      <div class="bc-container" style="max-width:780px;">
        <div class="bc-tool-panel bc-form-stack">
          <label class="bc-field">
            <span>Create your optional share tag (alphanumeric, dashes, underscores)</span>
            <input type="text" class="bc-input" id="ref-tag-input" value="${esc(referralTag)}" placeholder="e.g. yourname-studio" maxlength="24" />
          </label>
          <div class="bc-result-box" style="padding:16px;">
            <span class="bc-text-xs bc-text-muted">Your Shareable Link</span>
            <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
              <code id="ref-link-out" style="flex:1;padding:10px 12px;font-size:13px;word-break:break-all;">${esc(shareUrl)}</code>
              <button type="button" class="bc-btn bc-btn-secondary" id="ref-copy-btn">${icon('copy', 15)} Copy Link</button>
              <button type="button" class="bc-btn bc-btn-primary" id="ref-native-share-btn">${icon('share', 15)} Share</button>
            </div>
          </div>
          <div>
            <h3 style="font-size:16px;margin:6px 0 10px;">Share a specific free tool</h3>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${quickTools
                .map(
                  (tl) => `<button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-share-tool-path="${esc(tl.path)}" data-share-tool-name="${esc(tl.name)}">${icon('share', 13)} ${esc(tl.name)}</button>`,
                )
                .join('')}
            </div>
          </div>
          <div class="bc-callout" style="font-size:13.5px;margin:0;">
            <strong>Transparent Program Status:</strong> Because BillCraft currently unlocks all core features for free with no paid plans active and no custom referral backend server, referral links do <em>not</em> issue monetary/credit rewards or store personal signups. Anonymous <code>?ref=</code> visits are counted only as coarse referral tags in optional site analytics. Sharing is completely optional.
          </div>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/referral', contentHtml: body });
}

export function bindPublicPageEvents(root, ctx, pageKey = '') {
  bindPublicChrome(root, ctx);
  if (pageKey === 'learn') {
    root.querySelectorAll('[data-learn-cat]').forEach((btn) =>
      btn.addEventListener('click', () => { activeLearnCat = btn.dataset.learnCat; ctx.rerender(); }),
    );
  }
  if (pageKey === 'article') {
    root.querySelector('#article-share-btn')?.addEventListener('click', (e) => {
      const slug = e.currentTarget.dataset.shareSlug || '';
      const title = e.currentTarget.dataset.shareTitle || 'BillCraft Business School';
      shareOrCopy({
        url: buildShareUrl({ path: slug ? `learn/${slug}` : 'learn' }),
        title: `${title} — BillCraft`,
        text: 'Practical free business & GST guide from BillCraft Business School.',
        toast: ctx.toast,
        target: `article_${slug || 'hub'}`,
      });
    });
  }
  if (pageKey === 'snapshot') {
    root.querySelector('#snap-print-btn')?.addEventListener('click', () => window.print());
  }
  if (pageKey === 'contact') {
    const email = APP_CONFIG.supportEmail || 'billcraftapp@gmail.com';
    const trackContactMail = () => trackEvent('contact_email_clicked', { source: 'contact_page' });
    root.querySelector('#contact-hero-mail')?.addEventListener('click', trackContactMail);
    root.querySelector('#contact-direct-mail')?.addEventListener('click', trackContactMail);
    root.querySelector('#contact-open-mail')?.addEventListener('click', trackContactMail);
    root.querySelector('#contact-copy-email')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email);
        ctx.toast?.(`Copied ${email}!`, 'success');
      } catch {
        ctx.toast?.(`Email: ${email}`, 'info');
      }
    });

    const syncDraft = (form) => {
      feedbackDraft = {
        category: form.category.value,
        page: form.page.value,
        device: form.device.value,
        replyEmail: form.replyEmail.value,
        message: form.message.value,
      };
    };

    root.querySelector('#bc-feedback-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      syncDraft(e.target);
      const check = validateFeedbackInput(feedbackDraft);
      feedbackErrors = check.errors;
      feedbackWarning = check.warning;
      if (!check.ok) {
        feedbackPrepared = null;
        ctx.rerender();
        return;
      }
      feedbackPrepared = buildFeedbackMailto({
        category: check.clean.category,
        message: check.clean.message,
        page: feedbackDraft.page,
        device: feedbackDraft.device,
        replyEmail: check.clean.replyEmail,
      });
      trackEvent('feedback_opened', { category: check.clean.category });
      ctx.toast?.('Email draft prepared! Click "Open Email App" and press Send.', 'success');
      ctx.rerender();
    });

    root.querySelector('#fb-launch-mailto')?.addEventListener('click', () => {
      trackEvent('contact_email_clicked', { source: 'feedback_draft', category: feedbackDraft.category });
    });

    root.querySelector('#fb-copy-draft')?.addEventListener('click', async () => {
      if (!feedbackPrepared) return;
      const fullText = `To: ${feedbackPrepared.recipient}\nSubject: ${feedbackPrepared.subject}\n\n${feedbackPrepared.body}`;
      try {
        await navigator.clipboard.writeText(fullText);
        ctx.toast?.('Formatted feedback draft copied!', 'success');
      } catch {
        ctx.toast?.('Open "Preview draft content" to copy manually.', 'info');
      }
    });
  }
  if (pageKey === 'referral') {
    const currentUrl = () => buildShareUrl({ path: '', refTag: referralTag });
    root.querySelector('#ref-tag-input')?.addEventListener('input', (e) => {
      referralTag = e.target.value;
      const out = root.querySelector('#ref-link-out');
      if (out) out.textContent = currentUrl();
    });
    root.querySelector('#ref-copy-btn')?.addEventListener('click', async () => {
      const txt = root.querySelector('#ref-link-out')?.textContent || currentUrl();
      try {
        await navigator.clipboard.writeText(txt);
        trackEvent('share_clicked', { method: 'copy', target: 'referral_page' });
        ctx.toast?.('Share link copied!', 'success');
      } catch {
        ctx.toast?.('Select the link and press Ctrl+C.', 'info');
      }
    });
    root.querySelector('#ref-native-share-btn')?.addEventListener('click', () => {
      shareOrCopy({
        url: currentUrl(),
        title: 'BillCraft — Free GST Invoicing & Business Tools',
        text: 'Create free, watermark-free GST invoices, quotes, UPI QR codes & reports in your browser.',
        toast: ctx.toast,
        target: 'referral_page',
      });
    });
    root.querySelectorAll('[data-share-tool-path]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const p = btn.dataset.shareToolPath;
        const n = btn.dataset.shareToolName;
        shareOrCopy({
          url: buildShareUrl({ path: p, refTag: referralTag }),
          title: `${n} — Free on BillCraft`,
          text: `Try this free ${n} from BillCraft (no signup, no watermark).`,
          toast: ctx.toast,
          target: p.replace('tools/', ''),
        });
      }),
    );
  }
}
