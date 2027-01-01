import { APP_CONFIG } from '../config/pricing.js';
import { getLang, SUPPORTED_LANGS, t } from '../i18n/messages.js';
import { getCurrentUser } from '../lib/auth.js';
import { esc } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { bindNavScrollElevation, initScrollReveals } from './motion.js';

export function getAppBasePath() {
  if (typeof window === 'undefined') return '';
  const p = window.location.pathname || '/';
  if (p === '/BillCraft' || p.startsWith('/BillCraft/')) return '/BillCraft/';
  if (window.location.protocol === 'file:') return '';
  return '/';
}

export function appHashHref(hashRoute) {
  const clean = String(hashRoute || '#/').startsWith('#') ? String(hashRoute) : `#${hashRoute}`;
  const base = getAppBasePath();
  return `${base}${clean}`;
}

function normalizeShellHashLinks(html) {
  const base = getAppBasePath();
  if (!base) return html;
  return html.replace(/href="#\/([^"]*)"/g, (_, rest) => `href="${base}#/${rest}"`);
}

export function getStartFreeHref(state) {
  const user = getCurrentUser();
  if (!user) return '#/auth?next=/setup';
  return state?.onboardingComplete ? '#/builder?type=invoice' : '#/setup';
}

export function renderPublicShell({ state, activePath = '/', contentHtml = '' }) {
  const user = getCurrentUser();
  const isDark = state?.ui?.theme === 'dark';
  const lang = getLang(state);
  const startHref = getStartFreeHref(state);

  const isActive = (p) => (activePath === p || (p !== '/' && activePath.startsWith(p)) ? 'is-active' : '');

  return normalizeShellHashLinks(`
    <div class="bc-site">
      <a href="#bc-main-content" class="bc-skip-link">Skip to main content</a>

      <header class="bc-nav bc-no-print" role="banner">
        <div class="bc-container bc-nav-inner">
          <div class="bc-nav-left">
            <a href="#/" class="bc-brand" aria-label="BillCraft Home">
              <span class="bc-nav-brand-icon">${icon('logo', 34)}</span>
              <span class="bc-brand-wordmark">
                <strong>Bill<span class="bc-wm-craft">Craft</span></strong>
                <small>${esc(t('brand.tagline', lang))}</small>
              </span>
            </a>

            <nav class="bc-nav-menu" aria-label="Primary Navigation">
              <!-- Product Dropdown -->
              <div class="bc-nav-item-dd" data-dd="product">
                <button type="button" class="bc-nav-trigger ${isActive('/product')}" aria-expanded="false" aria-haspopup="true">
                  <span>${esc(t('nav.product', lang))}</span>
                  ${icon('chevronDown', 14, 'bc-nav-caret')}
                </button>
                <div class="bc-nav-dropdown is-wide" role="menu">
                  <a href="#/product" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('layers', 17)}</span>
                    <span class="bc-dd-copy"><strong>Platform Overview</strong><span>See every workspace module built into BillCraft</span></span>
                  </a>
                  <a href="#/product" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-emerald">${icon('fileText', 17)}</span>
                    <span class="bc-dd-copy"><strong>GST Invoicing &amp; Docs</strong><span>Invoices, Proformas, Quotes, Credit/Debit Notes &amp; Challans</span></span>
                  </a>
                  <a href="#/product" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('box', 17)}</span>
                    <span class="bc-dd-copy"><strong>Inventory &amp; Stock</strong><span>Auto-deduction, low-stock alerts, SKUs &amp; CSV import</span></span>
                  </a>
                  <a href="#/product" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-amber">${icon('tax', 17)}</span>
                    <span class="bc-dd-copy"><strong>GST &amp; Financial Reports</strong><span>GSTR-1 JSON, GSTR-3B prep, P&amp;L, Aging &amp; ITC tracking</span></span>
                  </a>
                  <div class="bc-dd-footer">
                    <span>Core features are 100% free with zero watermarks.</span>
                    <a href="#/snapshot">Business Snapshot ${icon('arrowRight', 13)}</a>
                  </div>
                </div>
              </div>

              <!-- Free Tools Dropdown -->
              <div class="bc-nav-item-dd" data-dd="tools">
                <button type="button" class="bc-nav-trigger ${isActive('/tools')}" aria-expanded="false" aria-haspopup="true">
                  <span>${esc(t('nav.tools', lang))}</span>
                  ${icon('chevronDown', 14, 'bc-nav-caret')}
                </button>
                <div class="bc-nav-dropdown is-wide" role="menu">
                  <a href="#/tools/gst-calculator" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('calculator', 17)}</span>
                    <span class="bc-dd-copy"><strong>GST Calculator</strong><span>Inclusive &amp; exclusive CGST, SGST, IGST math</span></span>
                  </a>
                  <a href="#/tools/gst-invoice-generator" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-emerald">${icon('fileText', 17)}</span>
                    <span class="bc-dd-copy"><strong>GST Invoice Generator</strong><span>Create &amp; print clean tax invoices without signup</span></span>
                  </a>
                  <a href="#/tools/gstin-validator" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('shield', 17)}</span>
                    <span class="bc-dd-copy"><strong>GSTIN Validator</strong><span>Official Mod-36 checksum, state &amp; PAN check</span></span>
                  </a>
                  <a href="#/tools/quotation-generator" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-amber">${icon('filePlus', 17)}</span>
                    <span class="bc-dd-copy"><strong>Quotation Generator</strong><span>Build crisp client quotes &amp; estimates fast</span></span>
                  </a>
                  <a href="#/tools/upi-qr-generator" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-emerald">${icon('qr', 17)}</span>
                    <span class="bc-dd-copy"><strong>UPI QR Generator</strong><span>Generate offline scannable payment QR codes</span></span>
                  </a>
                  <a href="#/tools/hsn-sac-lookup" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('search', 17)}</span>
                    <span class="bc-dd-copy"><strong>HSN / SAC Lookup</strong><span>Search common Indian goods &amp; services codes</span></span>
                  </a>
                  <div class="bc-dd-footer">
                    <span>10 free browser-based business utilities</span>
                    <a href="#/tools">View All Free Tools ${icon('arrowRight', 13)}</a>
                  </div>
                </div>
              </div>

              <a href="#/templates" class="bc-nav-link ${isActive('/templates')}">${esc(t('nav.templates', lang))}</a>

              <!-- Solutions Dropdown -->
              <div class="bc-nav-item-dd" data-dd="solutions">
                <button type="button" class="bc-nav-trigger ${isActive('/solutions')}" aria-expanded="false" aria-haspopup="true">
                  <span>${esc(t('nav.solutions', lang))}</span>
                  ${icon('chevronDown', 14, 'bc-nav-caret')}
                </button>
                <div class="bc-nav-dropdown" role="menu">
                  <a href="#/solutions" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('user', 17)}</span>
                    <span class="bc-dd-copy"><strong>Freelancers &amp; Creators</strong><span>Quotes, time tracking, GST &amp; USD export bills</span></span>
                  </a>
                  <a href="#/solutions" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-emerald">${icon('store', 17)}</span>
                    <span class="bc-dd-copy"><strong>Retail &amp; Distributors</strong><span>80mm thermal POS, inventory &amp; supplier ITC</span></span>
                  </a>
                  <a href="#/solutions" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-amber">${icon('briefcase', 17)}</span>
                    <span class="bc-dd-copy"><strong>Agencies &amp; Studios</strong><span>Retainers, multi-business &amp; profit reports</span></span>
                  </a>
                </div>
              </div>

              <!-- Resources Dropdown -->
              <div class="bc-nav-item-dd" data-dd="resources">
                <button type="button" class="bc-nav-trigger ${isActive('/learn') || isActive('/privacy') || isActive('/contact') || isActive('/partners')}" aria-expanded="false" aria-haspopup="true">
                  <span>${esc(t('nav.resources', lang))}</span>
                  ${icon('chevronDown', 14, 'bc-nav-caret')}
                </button>
                <div class="bc-nav-dropdown" role="menu">
                  <a href="#/learn" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('book', 17)}</span>
                    <span class="bc-dd-copy"><strong>BillCraft Business School</strong><span>Practical guides on GST, invoicing &amp; profits</span></span>
                  </a>
                  <a href="#/privacy" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-emerald">${icon('lock', 17)}</span>
                    <span class="bc-dd-copy"><strong>Privacy &amp; Data Ownership</strong><span>How local storage, sync &amp; backups work</span></span>
                  </a>
                  <a href="#/referral" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon is-amber">${icon('gift', 17)}</span>
                    <span class="bc-dd-copy"><strong>Share BillCraft</strong><span>Invite fellow business owners &amp; program info</span></span>
                  </a>
                  <a href="#/partners" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('briefcase', 17)}</span>
                    <span class="bc-dd-copy"><strong>Partners (CAs &amp; Incubators)</strong><span>Evaluation kit, sample workflows &amp; PDF deck</span></span>
                  </a>
                  <a href="#/contact" class="bc-dd-item" role="menuitem">
                    <span class="bc-dd-icon">${icon('mail', 17)}</span>
                    <span class="bc-dd-copy"><strong>Contact &amp; Feedback</strong><span>Email support, report bugs &amp; share suggestions</span></span>
                  </a>
                </div>
              </div>

              <a href="#/about" class="bc-nav-link ${isActive('/about')}">${esc(t('nav.about', lang))}</a>
              <a href="#/contact" class="bc-nav-link ${isActive('/contact')}">${esc(t('nav.contact', lang))}</a>
            </nav>
          </div>

          <div class="bc-nav-actions">
            <button type="button" class="bc-nav-util-btn" id="pub-theme-btn" aria-label="Toggle ${isDark ? 'light' : 'dark'} theme" title="Toggle ${isDark ? 'light' : 'dark'} theme">
              ${icon(isDark ? 'sun' : 'moon', 16)}
            </button>
            <a href="${user ? '#/dashboard' : '#/auth?next=/dashboard'}" class="bc-btn bc-btn-ghost bc-nav-hide-mobile">
              ${esc(user ? t('nav.dashboard', lang) : t('nav.signIn', lang))}
            </a>
            <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-sm bc-nav-hide-mobile">
              ${esc(t('nav.startFree', lang))}
              ${icon('arrowRight', 14)}
            </a>
            <button type="button" class="bc-nav-util-btn bc-mobile-drawer-btn" id="pub-drawer-open" aria-label="Open navigation menu" aria-expanded="false" aria-controls="pub-mobile-drawer">
              ${icon('menu', 19)}
            </button>
          </div>
        </div>
      </header>

      <!-- Mobile Navigation Drawer -->
      <div class="bc-drawer-backdrop bc-no-print" id="pub-drawer-backdrop"></div>
      <aside class="bc-drawer bc-no-print" id="pub-mobile-drawer" role="dialog" aria-modal="true" aria-label="Site Navigation">
        <div class="bc-drawer-head">
          <a href="#/" class="bc-brand" data-drawer-close>
            <span class="bc-nav-brand-icon">${icon('logo', 30)}</span>
            <strong>Bill<span class="bc-wm-craft">Craft</span></strong>
          </a>
          <button type="button" class="bc-nav-util-btn" id="pub-drawer-close" aria-label="Close navigation menu">
            ${icon('x', 18)}
          </button>
        </div>
        <div class="bc-drawer-body">
          <div class="bc-drawer-group">
            <div class="bc-drawer-group-title">Platform</div>
            <a href="#/" class="bc-drawer-link" data-drawer-close>${icon('dashboard', 17)} Home</a>
            <a href="#/product" class="bc-drawer-link" data-drawer-close>${icon('layers', 17)} Product Features</a>
            <a href="#/templates" class="bc-drawer-link" data-drawer-close>${icon('layout', 17)} Invoice Templates</a>
            <a href="#/solutions" class="bc-drawer-link" data-drawer-close>${icon('briefcase', 17)} Business Solutions</a>
            <a href="#/snapshot" class="bc-drawer-link" data-drawer-close>${icon('barChart', 17)} Business Snapshot</a>
          </div>
          <div class="bc-drawer-group">
            <div class="bc-drawer-group-title">Popular Free Tools</div>
            <a href="#/tools" class="bc-drawer-link" data-drawer-close>${icon('calculator', 17)} All 10 Free Tools</a>
            <a href="#/tools/gst-calculator" class="bc-drawer-link" data-drawer-close>${icon('tax', 17)} GST Calculator</a>
            <a href="#/tools/gst-invoice-generator" class="bc-drawer-link" data-drawer-close>${icon('fileText', 17)} GST Invoice Generator</a>
            <a href="#/tools/gstin-validator" class="bc-drawer-link" data-drawer-close>${icon('shield', 17)} GSTIN Validator</a>
            <a href="#/tools/upi-qr-generator" class="bc-drawer-link" data-drawer-close>${icon('qr', 17)} UPI QR Generator</a>
          </div>
          <div class="bc-drawer-group">
            <div class="bc-drawer-group-title">Resources &amp; Trust</div>
            <a href="#/learn" class="bc-drawer-link" data-drawer-close>${icon('book', 17)} Business School</a>
            <a href="#/privacy" class="bc-drawer-link" data-drawer-close>${icon('lock', 17)} Privacy &amp; Data</a>
            <a href="#/terms" class="bc-drawer-link" data-drawer-close>${icon('fileText', 17)} Terms of Service</a>
            <a href="#/about" class="bc-drawer-link" data-drawer-close>${icon('globe', 17)} About BillCraft</a>
            <a href="#/partners" class="bc-drawer-link" data-drawer-close>${icon('briefcase', 17)} Partners (CAs &amp; Incubators)</a>
            <a href="#/contact" class="bc-drawer-link" data-drawer-close>${icon('mail', 17)} Contact &amp; Feedback</a>
          </div>
        </div>
        <div class="bc-drawer-foot">
          <div class="bc-drawer-utils">
            <label for="drawer-lang-select" class="bc-text-xs bc-text-muted">Language</label>
            <select id="drawer-lang-select" class="bc-lang-select" data-lang-select aria-label="Select language">
              ${SUPPORTED_LANGS.map((l) => `<option value="${l.code}" ${l.code === lang ? 'selected' : ''}>${esc(l.native)}</option>`).join('')}
            </select>
          </div>
          <a href="${user ? '#/dashboard' : '#/auth?next=/dashboard'}" class="bc-btn bc-btn-secondary bc-btn-block" data-drawer-close>
            ${esc(user ? t('nav.dashboard', lang) : t('nav.signIn', lang))}
          </a>
          <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-block" data-drawer-close>
            ${esc(t('nav.startFree', lang))} ${icon('arrowRight', 15)}
          </a>
        </div>
      </aside>

      <main id="bc-main-content" class="bc-site-main">
        ${contentHtml}
      </main>

      <footer class="bc-footer bc-no-print" role="contentinfo">
        <div class="bc-container">
          <div class="bc-footer-grid">
            <div class="bc-footer-brand">
              <a href="#/" class="bc-brand">
                <span class="bc-nav-brand-icon">${icon('logo', 32)}</span>
                <span class="bc-brand-wordmark">
                  <strong>Bill<span class="bc-wm-craft">Craft</span></strong>
                  <small>Built for India · Global Ready</small>
                </span>
              </a>
              <p>Everything your business needs — GST invoicing, payments, inventory, documents, and financial clarity in one free, privacy-conscious workspace.</p>
              <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-sm">${esc(t('nav.startFree', lang))} ${icon('arrowRight', 14)}</a>
            </div>

            <div class="bc-footer-col">
              <h4>Product</h4>
              <ul>
                <li><a href="#/product">Platform Overview</a></li>
                <li><a href="#/templates">Invoice Templates</a></li>
                <li><a href="#/solutions">Business Solutions</a></li>
                <li><a href="#/snapshot">Business Snapshot</a></li>
                <li><a href="#/auth?next=/dashboard">Sign In / Workspace</a></li>
              </ul>
            </div>

            <div class="bc-footer-col">
              <h4>Free Tools</h4>
              <ul>
                <li><a href="#/tools/gst-calculator">GST Calculator</a></li>
                <li><a href="#/tools/gst-invoice-generator">GST Invoice Generator</a></li>
                <li><a href="#/tools/gstin-validator">GSTIN Validator</a></li>
                <li><a href="#/tools/quotation-generator">Quotation Generator</a></li>
                <li><a href="#/tools/upi-qr-generator">UPI QR Generator</a></li>
                <li><a href="#/tools">View All 10 Tools</a></li>
              </ul>
            </div>

            <div class="bc-footer-col">
              <h4>Business School</h4>
              <ul>
                <li><a href="#/learn">All Guides</a></li>
                <li><a href="#/learn/gst-basics-for-small-businesses">GST Basics</a></li>
                <li><a href="#/learn/how-to-prepare-a-gst-invoice">Invoice Checklist</a></li>
                <li><a href="#/learn/getting-paid-faster-upi-reminders">UPI &amp; Payments</a></li>
                <li><a href="#/learn/profit-margin-vs-markup-explained">Margin vs Markup</a></li>
              </ul>
            </div>

            <div class="bc-footer-col">
              <h4>Support &amp; Trust</h4>
              <ul>
                <li><a href="#/contact">Contact Us &amp; Feedback</a></li>
                <li><a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a></li>
                <li><a href="#/about">About BillCraft</a></li>
                <li><a href="#/partners">Partners (CAs &amp; Incubators)</a></li>
                <li><a href="#/privacy">Privacy &amp; Data Ownership</a></li>
                <li><a href="#/terms">Terms of Service</a></li>
                <li><a href="#/referral">Share BillCraft</a></li>
              </ul>
            </div>
          </div>

          <div class="bc-footer-bottom">
            <div>© ${new Date().getFullYear()} ${esc(APP_CONFIG.brandName)} · Privacy-first business productivity platform · <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a></div>
            <div class="bc-footer-bottom-utils">
              <label for="footer-lang-select" class="bc-text-xs bc-text-muted">Language:</label>
              <select id="footer-lang-select" class="bc-lang-select" data-lang-select aria-label="Select site language">
                ${SUPPORTED_LANGS.map((l) => `<option value="${l.code}" ${l.code === lang ? 'selected' : ''}>${esc(l.native)} (${l.code.toUpperCase()})</option>`).join('')}
              </select>
              <button type="button" class="bc-nav-util-btn" data-pub-theme-toggle aria-label="Switch color theme" title="Switch light / dark theme">
                ${icon(isDark ? 'sun' : 'moon', 15)}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  `);
}

export function bindPublicChrome(root, ctx) {
  bindNavScrollElevation(root);
  initScrollReveals(root);

  // Desktop accessible dropdowns with synchronized hover/click state
  const ddItems = Array.from(root.querySelectorAll('.bc-nav-item-dd'));
  const hoverTimers = new WeakMap();
  const hoverOpenedAt = new WeakMap();
  const clickClosed = new WeakSet();

  const clearTimer = (item) => {
    const tId = hoverTimers.get(item);
    if (tId) {
      clearTimeout(tId);
      hoverTimers.delete(item);
    }
  };

  const setDropdownOpen = (item, open) => {
    clearTimer(item);
    item.classList.toggle('is-open', open);
    item.querySelector('.bc-nav-trigger')?.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open) hoverOpenedAt.delete(item);
  };

  const closeAllDropdowns = (exceptItem = null) => {
    ddItems.forEach((item) => {
      if (item !== exceptItem) {
        setDropdownOpen(item, false);
        clickClosed.delete(item);
      }
    });
  };

  ddItems.forEach((item) => {
    const trigger = item.querySelector('.bc-nav-trigger');
    trigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = item.classList.contains('is-open');
      const openedAt = hoverOpenedAt.get(item) || 0;
      const justHoveredOpen = isOpen && openedAt > 0 && Date.now() - openedAt < 300;
      closeAllDropdowns(item);
      if (justHoveredOpen) {
        // User moved onto the trigger and clicked immediately: keep it open instead of toggling shut.
        hoverOpenedAt.delete(item);
        clickClosed.delete(item);
        setDropdownOpen(item, true);
      } else if (!isOpen) {
        clickClosed.delete(item);
        setDropdownOpen(item, true);
      } else {
        clickClosed.add(item);
        setDropdownOpen(item, false);
      }
    });
    item.addEventListener('mouseenter', () => {
      if (clickClosed.has(item)) return;
      clearTimer(item);
      closeAllDropdowns(item);
      if (!item.classList.contains('is-open')) {
        hoverOpenedAt.set(item, Date.now());
      }
      setDropdownOpen(item, true);
    });
    item.addEventListener('mouseleave', () => {
      clearTimer(item);
      const tId = setTimeout(() => {
        clickClosed.delete(item);
        setDropdownOpen(item, false);
      }, 140);
      hoverTimers.set(item, tId);
    });
    item.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => closeAllDropdowns()));
  });

  if (window.__bcDocClickHandler) {
    document.removeEventListener('click', window.__bcDocClickHandler);
  }
  window.__bcDocClickHandler = (e) => {
    if (!e.target.closest('.bc-nav-item-dd')) closeAllDropdowns();
  };
  document.addEventListener('click', window.__bcDocClickHandler);

  // Mobile drawer
  const drawer = root.querySelector('#pub-mobile-drawer');
  const backdrop = root.querySelector('#pub-drawer-backdrop');
  const openBtn = root.querySelector('#pub-drawer-open');
  const closeDrawer = () => {
    drawer?.classList.remove('is-open');
    backdrop?.classList.remove('is-open');
    openBtn?.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };
  const openDrawer = () => {
    drawer?.classList.add('is-open');
    backdrop?.classList.add('is-open');
    openBtn?.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
    drawer?.querySelector('#pub-drawer-close')?.focus();
  };
  openBtn?.addEventListener('click', openDrawer);
  root.querySelector('#pub-drawer-close')?.addEventListener('click', closeDrawer);
  backdrop?.addEventListener('click', closeDrawer);
  root.querySelectorAll('[data-drawer-close]').forEach((el) => el.addEventListener('click', closeDrawer));

  if (window.__bcEscHandler) {
    document.removeEventListener('keydown', window.__bcEscHandler);
  }
  window.__bcEscHandler = (e) => {
    if (e.key === 'Escape') {
      closeAllDropdowns();
      closeDrawer();
    }
  };
  document.addEventListener('keydown', window.__bcEscHandler);

  // Theme toggles
  const toggleTheme = () => {
    ctx.updateState((s) => {
      s.ui.theme = s.ui.theme === 'dark' ? 'light' : 'dark';
    }, { uiOnly: true });
  };
  root.querySelector('#pub-theme-btn')?.addEventListener('click', toggleTheme);
  root.querySelectorAll('[data-pub-theme-toggle]').forEach((btn) => btn.addEventListener('click', toggleTheme));

  // Language switcher (structured i18n)
  root.querySelectorAll('[data-lang-select]').forEach((sel) => {
    sel.addEventListener('change', (e) => {
      const next = e.target.value;
      ctx.updateState((s) => {
        s.ui.lang = next;
      }, { uiOnly: true });
      const meta = SUPPORTED_LANGS.find((l) => l.code === next);
      ctx.toast?.(`Language switched to ${meta?.label || next}. Core UI translated; long guides remain in English.`, 'info');
    });
  });

  // Smooth scroll links
  root.querySelectorAll('[data-scroll-to]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById(link.dataset.scrollTo)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
}
