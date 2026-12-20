import { APP_CONFIG } from '../config/pricing.js';
import { getCurrentUser } from '../lib/auth.js';
import { esc, formatMoney } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { renderPricingCardsHtml } from './pricing_modal.js';

export function renderLandingView(state) {
  const user = getCurrentUser();
  const heroCurrency = state.ui.pricingCurrency === 'USD' ? 'USD' : 'INR';
  const sampleItems =
    heroCurrency === 'INR'
      ? [
          { name: 'Website Redesign & Launch (SAC 998391)', qty: 1, rate: 35000 },
          { name: 'SEO & Analytics Setup (SAC 998361)', qty: 1, rate: 15000 },
        ]
      : [
          { name: 'Product Design Sprint', qty: 1, rate: 1850 },
          { name: 'Responsive Landing Build', qty: 1, rate: 950 },
        ];
  const subtotal = sampleItems.reduce((s, i) => s + i.qty * i.rate, 0);
  const tax = heroCurrency === 'INR' ? subtotal * 0.18 : 0;
  const total = subtotal + tax;

  const makeInvoiceHref = user ? (state.onboardingComplete ? '#/builder?type=invoice' : '#/setup') : '#/auth?next=/setup';

  const faqs = [
    {
      q: 'Is BillCraft really free right now?',
      a: 'Yes! Every feature is currently 100% free — unlimited invoices, quotes, credit/debit notes, delivery challans, inventory tracking, GSTR-1 JSON export, UPI QR codes, Time Tracker, Bank CSV matching, and zero watermarks.',
    },
    {
      q: 'How does GST (CGST + SGST vs IGST), RCM & TDS work?',
      a: 'Enter your company GSTIN once (validated with the official Mod-36 checksum). BillCraft automatically applies CGST + SGST or IGST from state codes, supports HSN/SAC, mixed GST slabs, tax-inclusive pricing, Reverse Charge (RCM), and TDS deduction presets (1%, 2%, 5%, 10%).',
    },
    {
      q: 'Where is my business data stored — can I sync across devices?',
      a: 'By default, data stays private in your browser localStorage with versioned JSON v2.0 backups (Merge or Overwrite). Signed-in Google / Cloud Email users can also turn on optional Firebase Cloud Firestore sync in Settings to sync across phone and laptop.',
    },
    {
      q: 'Can I accept UPI payments & send payment links?',
      a: 'Yes. Add your UPI ID to embed a real scannable GPay/PhonePe/Paytm QR directly on PDFs, or share a stateless "?pay=" View & Pay link via WhatsApp/Email with a 1-tap UPI app button.',
    },
    {
      q: 'Does BillCraft support GSTR-1 JSON, thermal receipts & inventory?',
      a: 'Yes! Export official GSTR-1 JSON (b2b, b2cs, cdnr, hsn) and GSTR-3B prep summaries with purchase ITC, print in A4 Standard, A5 Compact, or 80mm Thermal POS, and auto-deduct product stock with low-stock alerts.',
    },
    {
      q: 'Does BillCraft directly file GST returns or run background cron emails?',
      a: 'No — BillCraft is a preparation and invoicing platform. You export GSTR-1 JSON/CSV for the GST Offline Tool or your CA, and use 1-click WhatsApp/Email reminders inside the app. Direct IRP/E-Invoice filing requires a licensed GSP backend.',
    },
  ];

  return `
    <div class="bc-landing">
      <header class="bc-lp-nav">
        <div class="bc-container bc-lp-nav-inner">
          <a href="#/" class="bc-brand">
            <span class="bc-brand-icon">${icon('logo', 20)}</span>
            <span>${esc(APP_CONFIG.brandName)}</span>
          </a>
          <nav class="bc-lp-links">
            <a href="#features" data-scroll-to="features">Features</a>
            <a href="#how" data-scroll-to="how">How It Works</a>
            <a href="#faq" data-scroll-to="faq">FAQ</a>
          </nav>
          <div class="bc-lp-actions">
            ${
              user
                ? `<a href="#/dashboard" class="bc-btn bc-btn-ghost">Dashboard</a>`
                : `<a href="#/auth?next=/dashboard" class="bc-btn bc-btn-ghost">Sign In</a>`
            }
            <a href="${makeInvoiceHref}" class="bc-btn bc-btn-primary">Make Invoice Free ${icon('arrowRight', 15)}</a>
          </div>
        </div>
      </header>

      <section class="bc-hero">
        <div class="bc-container bc-hero-grid">
          <div class="bc-hero-copy">
            <div class="bc-hero-pill">${icon('sparkle', 14)} ${APP_CONFIG.freeForNow ? '100% Free · GST, Inventory, UPI QR & Cloud Sync Ready' : 'Built for Indian & Global Freelancers'}</div>
            <h1 class="bc-hero-title">Complete GST billing &amp; business hub.<br><span class="bc-accent-text">Free. Private. Ready in 60s.</span></h1>
            <p class="bc-hero-lead">
              Create Tax Invoices, Proformas, Quotes, Credit/Debit Notes &amp; Delivery Challans in A4, A5, or 80mm Thermal POS — with auto CGST/SGST/IGST, live stock deduction, GSTR-1 JSON, UPI QR payment links, Time Tracker, and Bank CSV matching.
            </p>
            <div class="bc-hero-ctas">
              <a href="${makeInvoiceHref}" class="bc-btn bc-btn-primary bc-btn-lg">Make Invoice Free ${icon('arrowRight', 16)}</a>
              <a href="${user ? '#/dashboard' : '#/auth?next=/dashboard'}" class="bc-btn bc-btn-secondary bc-btn-lg">${user ? 'Open Dashboard' : 'Sign In / Create Profile'}</a>
            </div>
            <div class="bc-hero-trust">
              <span>${icon('shield', 15)} Local-first + optional Cloud Sync</span>
              <span>${icon('tax', 15)} GSTR-1 JSON &amp; Mod-36 GSTIN</span>
              <span>${icon('qr', 15)} UPI QR &amp; ?pay= links</span>
            </div>
          </div>

          <div class="bc-hero-visual">
            <div class="bc-preview-switch">
              <button type="button" class="bc-mini-pill ${heroCurrency === 'INR' ? 'active' : ''}" data-action="set-pricing-currency" data-value="INR">₹ INR GST Invoice</button>
              <button type="button" class="bc-mini-pill ${heroCurrency === 'USD' ? 'active' : ''}" data-action="set-pricing-currency" data-value="USD">$ USD Export</button>
            </div>
            <div class="bc-mock-invoice">
              <div class="bc-mock-top"></div>
              <div class="bc-mock-head">
                <div>
                  <div class="bc-mock-brand">CraftPixel Studio</div>
                  <div class="bc-text-xs bc-text-muted">${heroCurrency === 'INR' ? 'GSTIN: 29ABCDE1234F1Z5 · Bengaluru' : 'Export of Services · Zero Rated'}</div>
                </div>
                <div class="bc-text-right">
                  <div class="bc-mock-kicker">${heroCurrency === 'INR' ? 'TAX INVOICE' : 'INVOICE'}</div>
                  <div class="bc-mock-num">INV/26-27/042</div>
                </div>
              </div>
              <div class="bc-mock-meta">
                <div>
                  <span class="bc-mock-lbl">BILL TO</span>
                  <strong>${heroCurrency === 'INR' ? 'Kiran Growth Digital Pvt Ltd' : 'Acme Studio Labs Inc.'}</strong>
                </div>
                <div class="bc-text-right">
                  <span class="bc-mock-lbl">TAX SPLIT</span>
                  <span class="bc-badge bc-badge-paid">${heroCurrency === 'INR' ? 'CGST + SGST 18%' : '0% Export'}</span>
                </div>
              </div>
              <div class="bc-mock-items">
                ${sampleItems
                  .map(
                    (it) => `<div class="bc-mock-item">
                      <span>${esc(it.name)}</span>
                      <strong>${esc(formatMoney(it.rate, heroCurrency))}</strong>
                    </div>`,
                  )
                  .join('')}
              </div>
              <div class="bc-mock-totals">
                <div><span>Subtotal</span><span>${esc(formatMoney(subtotal, heroCurrency))}</span></div>
                ${
                  heroCurrency === 'INR'
                    ? `<div><span>CGST (9%)</span><span>${esc(formatMoney(tax / 2, heroCurrency))}</span></div>
                       <div><span>SGST (9%)</span><span>${esc(formatMoney(tax / 2, heroCurrency))}</span></div>`
                    : ''
                }
                <div class="bc-mock-grand"><span>Total Due</span><span>${esc(formatMoney(total, heroCurrency))}</span></div>
              </div>
              <div class="bc-mock-foot">
                <span>${icon('qr', 14)} ${heroCurrency === 'INR' ? 'Live UPI QR + Signature' : 'Pay link QR + Signature'}</span>
                <span class="bc-accent-text">${icon('checkCircle', 14)} A4 / A5 / 80mm</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" class="bc-lp-strip">
        <div class="bc-container bc-strip-grid">
          <div><strong>1. Create Profile</strong><span>Google or Email &amp; Password</span></div>
          <div><strong>2. Quick GST Setup</strong><span>Company, GSTIN, Bank &amp; UPI QR</span></div>
          <div><strong>3. Bill &amp; Track Stock</strong><span>A4/A5/Thermal PDF &amp; FY series</span></div>
          <div><strong>4. Reconcile &amp; File</strong><span>?pay= links, Bank CSV &amp; GSTR-1</span></div>
        </div>
      </section>

      <section id="features" class="bc-lp-section">
        <div class="bc-container">
          <div class="bc-section-head">
            <span class="bc-eyebrow">Complete Small Business Platform</span>
            <h2>Everything you need — zero clutter, zero hidden fees</h2>
            <p>Built for Indian freelancers, retail shops, agencies, consultants, and distributors — with multi-currency INR, USD, EUR, GBP, AUD &amp; CAD support.</p>
          </div>
          <div class="bc-feature-grid">
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('fileText', 20)}</div>
              <h3>6 Document Types &amp; 3 Print Sizes</h3>
              <p>Tax Invoice, Proforma, Quote, Credit Note, Debit Note &amp; Delivery Challan with FY numbering (<code>INV/26-27/001</code>), 6 templates, A4, A5 Compact &amp; 80mm Thermal POS.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('tax', 20)}</div>
              <h3>Smart GST, RCM, TDS &amp; GSTR-1 JSON</h3>
              <p>Mod-36 GSTIN check, auto CGST/SGST vs IGST, mixed slabs, tax-inclusive pricing, Reverse Charge, TDS splits, GSTR-1 JSON (<code>b2b</code>, <code>b2cs</code>, <code>cdnr</code>, <code>hsn</code>) &amp; GSTR-3B prep.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('box', 20)}</div>
              <h3>Live Inventory &amp; Suppliers (ITC)</h3>
              <p>Separate products vs services, auto-decrement stock on new invoices, low-stock alerts, movement history, bulk CSV import, and purchase bills feeding ITC.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('qr', 20)}</div>
              <h3>UPI QR, ?pay= Links &amp; Bank CSV Match</h3>
              <p>Embed scannable GPay/PhonePe QR codes, share zero-server View &amp; Pay links on WhatsApp, and upload bank statement CSVs to auto-match deposits to open invoices.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('clock', 20)}</div>
              <h3>Project Time Tracker &amp; Retainers</h3>
              <p>Persistent live Start/Stop timer and billable hours log — convert unbilled work straight into a GST invoice in 1 click, plus recurring retainer automation.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('database', 20)}</div>
              <h3>Local AI, Multi-Business &amp; Cloud Sync</h3>
              <p>Deterministic private AI Assistant, P&amp;L/Aging/Forecast reports, isolated multi-business switcher, JSON v2.0 backups, and optional Firebase Firestore cross-device sync.</p>
            </div>
          </div>
        </div>
      </section>

      ${
        APP_CONFIG.freeForNow
          ? `<section class="bc-lp-section bc-lp-alt">
              <div class="bc-container bc-section-head" style="margin-bottom:0;">
                <span class="bc-eyebrow">Early Access</span>
                <h2>All features are 100% free right now</h2>
                <p style="margin-bottom:24px;">No credit card, no invoice limits, no watermark. Just create your free profile and start billing in INR or USD.</p>
                <a href="${makeInvoiceHref}" class="bc-btn bc-btn-primary bc-btn-lg">Start Free Setup Now ${icon('arrowRight', 16)}</a>
              </div>
            </section>`
          : `<section id="pricing" class="bc-lp-section bc-lp-alt">
              <div class="bc-container">
                <div class="bc-section-head">
                  <span class="bc-eyebrow">Simple Pricing</span>
                  <h2>Start free. Upgrade only when it pays for itself.</h2>
                </div>
                ${renderPricingCardsHtml()}
              </div>
            </section>`
      }

      <section id="faq" class="bc-lp-section">
        <div class="bc-container bc-faq-wrap">
          <div class="bc-section-head">
            <span class="bc-eyebrow">Questions</span>
            <h2>Frequently asked questions</h2>
          </div>
          <div class="bc-faq-list">
            ${faqs
              .map(
                (f) => `<details class="bc-faq-item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`,
              )
              .join('')}
          </div>
        </div>
      </section>

      <footer class="bc-lp-footer">
        <div class="bc-container bc-lp-footer-inner">
          <div class="bc-brand">
            <span class="bc-brand-icon">${icon('logo', 18)}</span>
            <span>${esc(APP_CONFIG.brandName)}</span>
          </div>
          <div class="bc-text-sm bc-text-muted">© ${new Date().getFullYear()} ${esc(APP_CONFIG.brandName)} · INR & India GST Invoicing.</div>
          <div class="bc-lp-foot-links">
            <a href="${makeInvoiceHref}">Make Invoice</a>
            <a href="#/auth?next=/dashboard">Sign In</a>
            <a href="#/dashboard">Dashboard</a>
          </div>
        </div>
      </footer>
    </div>
  `;
}

export function bindLandingEvents(root, ctx) {
  root.querySelectorAll('[data-scroll-to]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById(link.dataset.scrollTo)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  root.querySelectorAll('[data-action="set-pricing-currency"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.updateState((s) => (s.ui.pricingCurrency = btn.dataset.value));
    });
  });
  root.querySelectorAll('[data-action="set-pricing-cycle"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.updateState((s) => (s.ui.pricingCycle = btn.dataset.value));
    });
  });
}
