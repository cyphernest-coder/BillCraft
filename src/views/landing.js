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
      a: 'Yes! Right now every feature is 100% free — unlimited invoices, quotes, clients, GST reports, UPI QR codes, logo & signature upload, catalog, and recurring retainers with no watermarks.',
    },
    {
      q: 'How does GST (CGST + SGST vs IGST) work?',
      a: 'Enter your company GSTIN once in our guided setup wizard. When you pick a client, BillCraft compares your state vs the client state and automatically applies CGST + SGST (same state) or IGST (inter-state).',
    },
    {
      q: 'Where is my business data stored?',
      a: 'Your invoices, GSTIN, clients, and reports stay isolated to your own profile in your browser localStorage. Download JSON backups anytime. Owners can also enable free Firebase Auth (AUTH_SETUP.md) for real cloud Google Sign-In.',
    },
    {
      q: 'Can I accept UPI payments directly on my invoice?',
      a: 'Yes. Add your UPI ID during setup and BillCraft renders a real, scannable UPI QR code (GPay, PhonePe, Paytm, BHIM) with the exact balance due straight on the printable A4 PDF.',
    },
    {
      q: 'Can I file or share my GST summary with my CA?',
      a: 'Yes — open the GST / Tax Report page to view Monthly, Quarterly, or Financial Year taxable turnover, CGST, SGST, and IGST totals, and export an accountant-ready CSV.',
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
            <div class="bc-hero-pill">${icon('sparkle', 14)} ${APP_CONFIG.freeForNow ? '100% Free · INR & India GST Built In' : 'Built for Indian & Global Freelancers'}</div>
            <h1 class="bc-hero-title">GST invoices in 60 seconds.<br><span class="bc-accent-text">Get paid faster via UPI.</span></h1>
            <p class="bc-hero-lead">
              Create your profile, enter your company & GSTIN once in our guided setup, and generate clean A4 tax invoices with auto CGST/SGST/IGST, scannable UPI QR codes, digital signatures, and 1-click WhatsApp reminders.
            </p>
            <div class="bc-hero-ctas">
              <a href="${makeInvoiceHref}" class="bc-btn bc-btn-primary bc-btn-lg">Make Invoice Free ${icon('arrowRight', 16)}</a>
              <a href="${user ? '#/dashboard' : '#/auth?next=/dashboard'}" class="bc-btn bc-btn-secondary bc-btn-lg">${user ? 'Open Dashboard' : 'Sign In / Create Profile'}</a>
            </div>
            <div class="bc-hero-trust">
              <span>${icon('shield', 15)} Private per-profile storage</span>
              <span>${icon('tax', 15)} INR & Auto GSTIN check</span>
              <span>${icon('qr', 15)} Real scannable UPI QR</span>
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
                  <div class="bc-mock-num">INV-2026-042</div>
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
                <span class="bc-accent-text">${icon('checkCircle', 14)} Print-Ready A4</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="how" class="bc-lp-strip">
        <div class="bc-container bc-strip-grid">
          <div><strong>1. Create Profile</strong><span>Google or Email & Password</span></div>
          <div><strong>2. Quick GST Setup</strong><span>Company, GSTIN, Bank & UPI QR</span></div>
          <div><strong>3. Make Invoice</strong><span>Auto CGST/SGST vs IGST & PDF</span></div>
          <div><strong>4. Get Paid Faster</strong><span>UPI QR & WhatsApp reminders</span></div>
        </div>
      </section>

      <section id="features" class="bc-lp-section">
        <div class="bc-container">
          <div class="bc-section-head">
            <span class="bc-eyebrow">Complete Small Business Billing</span>
            <h2>Everything you need — zero clutter, zero hidden fees</h2>
            <p>Built around the real workflow of Indian freelancers, agencies, consultants, and service businesses (with global USD/EUR/GBP support too).</p>
          </div>
          <div class="bc-feature-grid">
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('wand', 20)}</div>
              <h3>5-Step Guided Setup</h3>
              <p>We ask for your company info, GSTIN (auto-validated!), bank & UPI ID, logo, and signature once — then every invoice fills itself.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('tax', 20)}</div>
              <h3>Smart India GST Engine</h3>
              <p>Auto-detects CGST + SGST vs IGST from state codes, validates 15-digit GSTIN checksums, handles HSN/SAC codes and mixed GST slabs.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('qr', 20)}</div>
              <h3>Live UPI QR & Signature</h3>
              <p>Embeds a real scannable GPay/PhonePe/Paytm QR with the exact balance due plus your uploaded or typed Authorized Signatory signature.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('catalog', 20)}</div>
              <h3>Catalog & 1-Click Quotes</h3>
              <p>Save frequent services with HSN/SAC & GST rates to insert in 1 click. Convert approved quotes to numbered tax invoices instantly.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('statement', 20)}</div>
              <h3>GST Report & Statements</h3>
              <p>Financial-year & quarterly GSTR-1-style tax register CSV plus printable Client Account Statements ready for your CA.</p>
            </div>
            <div class="bc-feature-card">
              <div class="bc-feat-icon">${icon('message', 20)}</div>
              <h3>WhatsApp & Email Reminders</h3>
              <p>Pre-written Polite, Overdue, and Final Notice reminders with exact pending balance and UPI ID — launch in WhatsApp or Email in 1 click.</p>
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
