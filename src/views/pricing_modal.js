import { APP_CONFIG } from '../config/pricing.js';
import { esc, safeUrl } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { activateLicenseKey, getLicense, isPreviewPro, isPro, setProPreview } from '../lib/license.js';
import { getState, updateState } from '../lib/store.js';

export function renderPricingCardsHtml(opts = {}) {
  const ui = getState().ui;
  const cur = ui.pricingCurrency === 'INR' ? 'INR' : 'USD';
  const cycle = ui.pricingCycle === 'monthly' ? 'monthly' : 'annual';
  const p = APP_CONFIG.pricing[cur];
  const proPrice = cycle === 'annual' ? p.proAnnual : p.proMonthly;
  const perMonthEq = cycle === 'annual' ? Math.round(p.proAnnual / 12) : p.proMonthly;
  const checkoutUrl = safeUrl(cycle === 'annual' ? p.annualCheckoutUrl : p.monthlyCheckoutUrl, false);
  const lifetimeUrl = safeUrl(p.lifetimeCheckoutUrl, false);
  const activePro = isPro();
  const preview = isPreviewPro();

  return `
    <div class="bc-price-controls">
      <div class="bc-seg">
        <button type="button" class="bc-seg-btn ${cycle === 'monthly' ? 'active' : ''}" data-action="set-pricing-cycle" data-value="monthly">Monthly</button>
        <button type="button" class="bc-seg-btn ${cycle === 'annual' ? 'active' : ''}" data-action="set-pricing-cycle" data-value="annual">Annual <span class="bc-save-pill">Save ~28%</span></button>
      </div>
      <div class="bc-seg">
        <button type="button" class="bc-seg-btn ${cur === 'USD' ? 'active' : ''}" data-action="set-pricing-currency" data-value="USD">USD ($)</button>
        <button type="button" class="bc-seg-btn ${cur === 'INR' ? 'active' : ''}" data-action="set-pricing-currency" data-value="INR">INR (₹)</button>
      </div>
    </div>

    <div class="bc-pricing-grid ${opts.compact ? 'compact' : ''}">
      <div class="bc-price-card">
        <div class="bc-price-tier">Free Forever</div>
        <div class="bc-price-val">${esc(p.symbol)}0<span>/mo</span></div>
        <p class="bc-price-desc">Ideal for new freelancers sending their first invoices.</p>
        <ul class="bc-price-list">
          <li>${icon('check', 15)} Up to ${APP_CONFIG.freeLimits.maxClients} active clients</li>
          <li>${icon('check', 15)} Up to ${APP_CONFIG.freeLimits.maxDocsPerMonth} invoices & quotes / month</li>
          <li>${icon('check', 15)} Print-ready A4 PDF & UPI QR codes</li>
          <li>${icon('check', 15)} Email & WhatsApp follow-up templates</li>
          <li>${icon('check', 15)} Standard CSV export & JSON backup</li>
        </ul>
        <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" data-action="goto-app">
          ${activePro ? 'Included in Your Plan' : 'Start Free'}
        </button>
      </div>

      <div class="bc-price-card bc-price-featured">
        <div class="bc-popular-tag">${icon('crown', 13)} Most Popular</div>
        <div class="bc-price-tier">Pro Studio</div>
        <div class="bc-price-val">${esc(p.symbol)}${esc(proPrice)}<span>/${cycle === 'annual' ? 'yr' : 'mo'}</span></div>
        <div class="bc-price-sub">${cycle === 'annual' ? `Equals ${esc(p.symbol)}${perMonthEq}/mo billed annually` : 'Cancel anytime · zero hidden fees'}</div>
        <ul class="bc-price-list">
          <li>${icon('check', 15)} <strong>Unlimited</strong> clients, invoices & quotes</li>
          <li>${icon('check', 15)} <strong>Remove</strong> "${esc(APP_CONFIG.brandName)}" PDF watermark</li>
          <li>${icon('check', 15)} Upload your custom business logo</li>
          <li>${icon('check', 15)} Recurring retainer generator</li>
          <li>${icon('check', 15)} Expense tracker, profit & tax CSV reports</li>
          <li>${icon('check', 15)} Priority email support & lifetime updates</li>
        </ul>
        ${
          checkoutUrl
            ? `<a class="bc-btn bc-btn-primary bc-btn-block" href="${esc(checkoutUrl)}" target="_blank" rel="noopener noreferrer">Upgrade to Pro ${icon('external', 15)}</a>`
            : `<button type="button" class="bc-btn bc-btn-primary bc-btn-block" data-action="toggle-pro-preview">
                ${preview ? 'Exit Pro Preview' : 'Try Pro Preview (Local Demo)'}
              </button>
              <p class="bc-micro-note">Owner setup: paste your checkout link in <code>src/config/pricing.js</code> to accept live payments.</p>`
        }
      </div>

      <div class="bc-price-card">
        <div class="bc-price-tier">Lifetime Deal</div>
        <div class="bc-price-val">${esc(p.symbol)}${esc(p.lifetime)}<span> once</span></div>
        <p class="bc-price-desc">Pay once, keep every Pro feature for your solo business forever.</p>
        <ul class="bc-price-list">
          <li>${icon('check', 15)} Everything in Pro Studio</li>
          <li>${icon('check', 15)} No recurring subscription</li>
          <li>${icon('check', 15)} Perfect for agencies & consultants</li>
          <li>${icon('check', 15)} Full offline-first data ownership</li>
        </ul>
        ${
          lifetimeUrl
            ? `<a class="bc-btn bc-btn-secondary bc-btn-block" href="${esc(lifetimeUrl)}" target="_blank" rel="noopener noreferrer">Buy Lifetime Pass ${icon('external', 15)}</a>`
            : `<button type="button" class="bc-btn bc-btn-secondary bc-btn-block" data-action="open-settings-plan">Configure Checkout Link</button>`
        }
      </div>
    </div>
  `;
}

export function openUpgradeModal({ reason = '', onToast, onDone } = {}) {
  const host = document.getElementById('modal-host');
  if (!host) return;
  const lic = getLicense();

  const render = () => {
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="Upgrade to Pro">
          <div class="bc-modal-head">
            <div>
              <h2 class="bc-modal-title">${icon('crown', 20)} Upgrade to ${esc(APP_CONFIG.brandName)} Pro</h2>
              ${reason ? `<p class="bc-modal-sub">${esc(reason)}</p>` : `<p class="bc-modal-sub">Unlock unlimited billing, custom branding, recurring retainers, and profit reports.</p>`}
            </div>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
          <div class="bc-modal-body">
            ${renderPricingCardsHtml({ compact: true })}

            <div class="bc-license-bar">
              <div>
                <strong>Already purchased a license key?</strong>
                <div class="bc-text-muted bc-text-sm">
                  ${
                    lic.plan === 'pro_verified'
                      ? `Verified license active${lic.customerEmail ? ' (' + esc(lic.customerEmail) + ')' : ''}.`
                      : APP_CONFIG.licensing.mode === 'custom_worker'
                        ? 'Enter your key to unlock Pro instantly.'
                        : 'Live verification endpoint not yet connected (see MONETIZATION.md).'
                  }
                </div>
              </div>
              <form class="bc-license-form" id="modal-license-form">
                <input type="text" name="licenseKey" class="bc-input" placeholder="XXXX-XXXX-XXXX-XXXX" value="${esc(lic.key || '')}" />
                <button type="submit" class="bc-btn bc-btn-secondary">Activate</button>
              </form>
            </div>
          </div>
        </div>
      </div>`;

    host.querySelectorAll('[data-modal-close]').forEach((el) => {
      el.addEventListener('click', (e) => {
        if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
      });
    });

    host.querySelectorAll('[data-action="set-pricing-cycle"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateState((s) => (s.ui.pricingCycle = btn.dataset.value));
        render();
      });
    });

    host.querySelectorAll('[data-action="set-pricing-currency"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        updateState((s) => (s.ui.pricingCurrency = btn.dataset.value));
        render();
      });
    });

    host.querySelectorAll('[data-action="toggle-pro-preview"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = !isPreviewPro();
        setProPreview(next);
        onToast?.(next ? 'Pro Preview enabled locally (demo mode, not a live purchase).' : 'Switched back to Free plan.', 'info');
        host.innerHTML = '';
        onDone?.();
      });
    });

    host.querySelectorAll('[data-action="goto-app"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        host.innerHTML = '';
      });
    });

    host.querySelectorAll('[data-action="open-settings-plan"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        host.innerHTML = '';
        window.location.hash = '#/settings';
      });
    });

    const form = host.querySelector('#modal-license-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const key = form.elements.licenseKey.value;
      const result = await activateLicenseKey(key);
      onToast?.(result.message, result.ok ? 'success' : 'warning');
      if (result.ok) {
        host.innerHTML = '';
        onDone?.();
      }
    });
  };

  render();
}
