(() => {
  const __mods = Object.create(null);
  const __cache = Object.create(null);
  function __req(id) {
    if (__cache[id]) return __cache[id].exports;
    const mod = { exports: {} };
    __cache[id] = mod;
    __mods[id](mod.exports, __req);
    return mod.exports;
  }
  __mods["src/main.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getCurrentUser, isAuthenticated, refreshEmailVerification, sendVerificationEmail, signOut, subscribeAuth } = __req("src/lib/auth.js");
const { esc, getEffectiveStatus } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { buildReminderTemplates, mailtoUrl, whatsappUrl } = __req("src/lib/reminders.js");
const { getClientById, getDocumentById, getState, setActiveUser, subscribe, updateState } = __req("src/lib/store.js");
const { bindAuthEvents, renderAuthView } = __req("src/views/auth.js");
const { bindBuilderEvents, renderBuilderView } = __req("src/views/builder.js");
const { bindCatalogEvents, renderCatalogView } = __req("src/views/catalog.js");
const { bindClientsEvents, openClientModal, renderClientsView } = __req("src/views/clients.js");
const { bindDashboardEvents, renderDashboardView } = __req("src/views/dashboard.js");
const { bindDocumentsEvents, renderDocumentsView } = __req("src/views/documents.js");
const { bindExpensesEvents, renderExpensesView } = __req("src/views/expenses.js");
const { bindGstReportEvents, renderGstReportView } = __req("src/views/gst_report.js");
const { bindLandingEvents, renderLandingView } = __req("src/views/landing.js");
const { bindRecurringEvents, renderRecurringView } = __req("src/views/recurring.js");
const { bindSettingsEvents, renderSettingsView } = __req("src/views/settings.js");
const { bindWizardEvents, renderWizardView, resetWizard } = __req("src/views/wizard.js");
let mobileNavOpen = false;
let verifyBannerDismissed = false;

// Bind active storage workspace to currently signed-in user on boot
setActiveUser(getCurrentUser());

function parseRoute() {
  const raw = window.location.hash || '#/';
  const stripped = raw.startsWith('#') ? raw.slice(1) : raw;
  const [pathPart, queryPart = ''] = stripped.split('?');
  const path = pathPart || '/';
  const params = new URLSearchParams(queryPart);
  return { path, params };
}

function showToast(message, type = 'info') {
  const host = document.getElementById('toast-host');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `bc-toast bc-toast-${type}`;
  el.innerHTML = `<span>${esc(message)}</span>`;
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => el.remove(), 250);
  }, 3400);
}

function showConfirm(title, message, onYes) {
  const host = document.getElementById('modal-host');
  if (!host) return;
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="${esc(title)}">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${esc(title)}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body">
          <p class="bc-text-muted">${esc(message)}</p>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="button" class="bc-btn bc-btn-danger" id="confirm-ok-btn">Confirm</button>
          </div>
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#confirm-ok-btn')?.addEventListener('click', () => {
    host.innerHTML = '';
    onYes?.();
  });
}

function openReminderModal(docId) {
  const doc = getDocumentById(docId);
  if (!doc) return;
  const s = getState();
  const client = getClientById(doc.clientId);
  const templates = buildReminderTemplates(doc, client, s.business);
  let activeIdx = 0;
  const host = document.getElementById('modal-host');

  const draw = () => {
    const t = templates[activeIdx];
    const mailHref = mailtoUrl(client?.email || '', t.subject, t.body);
    const waHref = whatsappUrl(client?.phone || '', t.body);
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Send Reminder">
          <div class="bc-modal-head">
            <div>
              <h2 class="bc-modal-title">${doc.type === 'quote' ? 'Share Quote' : 'Share / Payment Reminder'} — ${esc(doc.number)}</h2>
              <p class="bc-modal-sub">${esc(client?.name || 'Client')} · Pick a tone and send in 1 click.</p>
            </div>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
          <div class="bc-modal-body bc-form-stack">
            <div class="bc-filter-pills">
              ${templates.map((tp, i) => `<button type="button" class="bc-pill ${i === activeIdx ? 'active' : ''}" data-tone="${i}">${esc(tp.label)}</button>`).join('')}
            </div>
            <label class="bc-field"><span>Email Subject</span><input type="text" class="bc-input" id="rem-subject" value="${esc(t.subject)}" /></label>
            <label class="bc-field"><span>Message</span><textarea rows="7" class="bc-input" id="rem-body">${esc(t.body)}</textarea></label>
            <div class="bc-reminder-actions">
              <button type="button" class="bc-btn bc-btn-secondary" id="rem-copy-btn">${icon('copy', 15)} Copy Text</button>
              <a href="${esc(mailHref)}" class="bc-btn bc-btn-secondary" id="rem-mail-link">${icon('mail', 15)} Open Email</a>
              <a href="${esc(waHref)}" target="_blank" rel="noopener noreferrer" class="bc-btn bc-btn-primary" id="rem-wa-link">${icon('message', 15)} Open WhatsApp</a>
            </div>
          </div>
        </div>
      </div>`;

    host.querySelectorAll('[data-modal-close]').forEach((el) =>
      el.addEventListener('click', (e) => {
        if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
      }),
    );
    host.querySelectorAll('[data-tone]').forEach((btn) =>
      btn.addEventListener('click', () => {
        activeIdx = Number(btn.dataset.tone);
        draw();
      }),
    );
    const syncLinks = () => {
      const subj = host.querySelector('#rem-subject').value;
      const body = host.querySelector('#rem-body').value;
      host.querySelector('#rem-mail-link').href = mailtoUrl(client?.email || '', subj, body);
      host.querySelector('#rem-wa-link').href = whatsappUrl(client?.phone || '', body);
    };
    host.querySelector('#rem-subject')?.addEventListener('input', syncLinks);
    host.querySelector('#rem-body')?.addEventListener('input', syncLinks);
    host.querySelector('#rem-copy-btn')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(host.querySelector('#rem-body').value);
        showToast('Message copied!', 'success');
      } catch {
        showToast('Select the message text and press Ctrl+C.', 'info');
      }
    });
  };
  draw();
}

function applyTheme() {
  document.documentElement.dataset.theme = getState().ui.theme === 'dark' ? 'dark' : 'light';
}

const ctx = {
  getState,
  updateState,
  toast: showToast,
  confirm: showConfirm,
  openReminderModal,
  openClientModal: (id, cb) => openClientModal(id, ctx, cb),
  rerender: () => render(),
  onAuthSuccess: (user, isNew, next = '/setup') => {
    verifyBannerDismissed = false;
    setActiveUser(user);
    resetWizard();
    const st = getState();
    if (isNew || !st.onboardingComplete || next === '/setup') {
      window.location.hash = st.onboardingComplete && next !== '/setup' ? `#${next}` : '#/setup';
    } else {
      window.location.hash = `#${next || '/dashboard'}`;
    }
    render();
  },
};

function renderShell(activePath, contentHtml) {
  const state = getState();
  const user = getCurrentUser();
  const isDark = state.ui.theme === 'dark';
  const overdueCount = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) === 'overdue').length;

  const navItems = [
    ['/dashboard', 'dashboard', 'Overview', 0],
    ['/documents', 'fileText', 'Invoices & Quotes', overdueCount],
    ['/builder', 'plus', 'Make Invoice', 0],
    ['/clients', 'users', 'Clients', 0],
    ['/catalog', 'catalog', 'Items Catalog', 0],
    ['/gst-report', 'tax', 'GST / Tax Report', 0],
    ['/expenses', 'wallet', 'Expenses & Profit', 0],
    ['/recurring', 'repeat', 'Recurring', 0],
    ['/settings', 'settings', 'Settings', 0],
  ];

  return `
    <div class="bc-app-shell ${mobileNavOpen ? 'nav-open' : ''}">
      <div class="bc-mobile-bar bc-no-print">
        <button type="button" class="bc-icon-btn" id="mobile-menu-btn" aria-label="Open menu">${icon('menu', 20)}</button>
        <a href="#/" class="bc-brand">
          <span class="bc-brand-icon">${icon('logo', 18)}</span>
          <span>${esc(APP_CONFIG.brandName)}</span>
        </a>
        <a href="${state.onboardingComplete ? '#/builder?type=invoice' : '#/setup'}" class="bc-btn bc-btn-primary bc-btn-sm">${icon('plus', 14)} Invoice</a>
      </div>

      <aside class="bc-sidebar bc-no-print">
        <div class="bc-side-top">
          <a href="#/" class="bc-brand">
            <span class="bc-brand-icon">${icon('logo', 20)}</span>
            <span>${esc(APP_CONFIG.brandName)}</span>
          </a>
          <button type="button" class="bc-icon-btn bc-mobile-only" id="mobile-close-btn" aria-label="Close menu">${icon('x', 18)}</button>
        </div>

        <nav class="bc-side-nav">
          ${navItems
            .map(
              ([href, ic, label, badge]) => `
              <a href="#${href}" class="bc-nav-item ${activePath === href ? 'active' : ''}">
                ${icon(ic, 17)}
                <span>${esc(label)}</span>
                ${badge > 0 ? `<span class="bc-nav-badge-red">${badge}</span>` : ''}
              </a>`,
            )
            .join('')}
        </nav>

        <div class="bc-side-bottom">
          <div class="bc-side-user">
            <div class="bc-user-avatar">${esc((user?.name || 'U').slice(0, 2).toUpperCase())}</div>
            <div class="bc-user-meta">
              <strong>${esc(user?.name || 'Account')}</strong>
              <span>${esc(user?.email || '')}</span>
            </div>
            <button type="button" class="bc-icon-btn" id="side-signout-btn" title="Sign Out">${icon('logout', 15)}</button>
          </div>
          ${APP_CONFIG.freeForNow ? `<div class="bc-side-plan-badge">${icon('checkCircle', 14)} Free · All Unlocked</div>` : ''}
          <div class="bc-side-utils">
            <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" id="theme-toggle-btn">${icon(isDark ? 'sun' : 'moon', 15)} ${isDark ? 'Light' : 'Dark'}</button>
            <a href="#/" class="bc-btn bc-btn-ghost bc-btn-sm">Home</a>
          </div>
        </div>
      </aside>

      <div class="bc-sidebar-backdrop bc-no-print" id="sidebar-backdrop"></div>
      <main class="bc-main">
        ${
          user?.provider === 'firebase_email' && user?.emailVerified === false && !verifyBannerDismissed
            ? `<div class="bc-verify-banner bc-no-print" role="status">
                <div class="bc-verify-banner-text">
                  ${icon('mail', 16)}
                  <span>Welcome! Please verify <strong>${esc(user.email)}</strong> — we sent a link to your inbox (check spam too).</span>
                </div>
                <div class="bc-verify-banner-actions">
                  <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="verify-resend-btn">Resend email</button>
                  <button type="button" class="bc-btn bc-btn-primary bc-btn-sm" id="verify-refresh-btn">I've verified</button>
                  <button type="button" class="bc-icon-btn" id="verify-dismiss-btn" aria-label="Dismiss verification notice">${icon('x', 15)}</button>
                </div>
              </div>`
            : ''
        }
        ${contentHtml}
      </main>
    </div>
  `;
}

function render() {
  applyTheme();
  const root = document.getElementById('app');
  if (!root) return;
  const { path, params } = parseRoute();

  // Public routes
  if (path === '/' || path === '/home' || path === '/pricing') {
    root.innerHTML = renderLandingView(getState());
    bindLandingEvents(root, ctx);
    return;
  }

  if (path === '/auth' || path === '/login' || path === '/signup') {
    root.innerHTML = renderAuthView(params);
    bindAuthEvents(root, ctx, params);
    return;
  }

  // Protected routes require login / profile
  if (!isAuthenticated()) {
    const safeNext = path === '/' ? '/setup' : path;
    window.location.hash = `#/auth?next=${encodeURIComponent(safeNext)}`;
    return;
  }

  const state = getState();

  // Clicking Make Invoice before completing company/GST setup opens guided wizard
  if (path === '/builder' && !params.get('id') && !state.onboardingComplete) {
    window.location.hash = '#/setup';
    return;
  }

  if (path === '/setup') {
    root.innerHTML = renderWizardView(state);
    bindWizardEvents(root, ctx);
    return;
  }

  let bodyHtml = '';
  let bindFn = null;
  if (path === '/dashboard') {
    bodyHtml = renderDashboardView(state);
    bindFn = bindDashboardEvents;
  } else if (path === '/documents') {
    bodyHtml = renderDocumentsView(state);
    bindFn = bindDocumentsEvents;
  } else if (path === '/builder') {
    bodyHtml = renderBuilderView(state, params);
    bindFn = bindBuilderEvents;
  } else if (path === '/clients') {
    bodyHtml = renderClientsView(state);
    bindFn = bindClientsEvents;
  } else if (path === '/catalog') {
    bodyHtml = renderCatalogView(state);
    bindFn = bindCatalogEvents;
  } else if (path === '/gst-report') {
    bodyHtml = renderGstReportView(state);
    bindFn = bindGstReportEvents;
  } else if (path === '/expenses') {
    bodyHtml = renderExpensesView(state);
    bindFn = bindExpensesEvents;
  } else if (path === '/recurring') {
    bodyHtml = renderRecurringView(state);
    bindFn = bindRecurringEvents;
  } else if (path === '/settings') {
    bodyHtml = renderSettingsView(state);
    bindFn = bindSettingsEvents;
  } else {
    window.location.hash = '#/dashboard';
    return;
  }

  root.innerHTML = renderShell(path, bodyHtml);
  bindFn?.(root, ctx);

  root.querySelector('#mobile-menu-btn')?.addEventListener('click', () => {
    mobileNavOpen = true;
    root.querySelector('.bc-app-shell')?.classList.add('nav-open');
  });
  const closeNav = () => {
    mobileNavOpen = false;
    root.querySelector('.bc-app-shell')?.classList.remove('nav-open');
  };
  root.querySelector('#mobile-close-btn')?.addEventListener('click', closeNav);
  root.querySelector('#sidebar-backdrop')?.addEventListener('click', closeNav);
  root.querySelectorAll('.bc-nav-item').forEach((el) => el.addEventListener('click', closeNav));
  root.querySelector('#verify-resend-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await sendVerificationEmail();
    btn.disabled = false;
    showToast(res.message || 'Could not send verification email.', res.ok ? 'success' : 'error');
    if (res.alreadyVerified) render();
  });
  root.querySelector('#verify-refresh-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await refreshEmailVerification();
    btn.disabled = false;
    showToast(res.message || 'Could not refresh status.', res.ok && res.emailVerified ? 'success' : 'info');
    if (res.ok && res.emailVerified) render();
  });
  root.querySelector('#verify-dismiss-btn')?.addEventListener('click', () => {
    verifyBannerDismissed = true;
    render();
  });
  root.querySelector('#side-signout-btn')?.addEventListener('click', async () => {
    verifyBannerDismissed = false;
    await signOut();
    showToast('Signed out.', 'info');
    window.location.hash = '#/auth?next=/dashboard';
  });
  root.querySelector('#theme-toggle-btn')?.addEventListener('click', () => {
    updateState((s) => (s.ui.theme = s.ui.theme === 'dark' ? 'light' : 'dark'));
  });
}

window.addEventListener('hashchange', () => {
  mobileNavOpen = false;
  render();
  window.scrollTo(0, 0);
});

subscribeAuth((user) => {
  setActiveUser(user);
});

subscribe(() => {
  const active = document.activeElement;
  const { path } = parseRoute();
  if ((path === '/builder' || path === '/setup') && active && (active.dataset?.bind || active.dataset?.itemField || active.dataset?.wb || active.dataset?.wc)) {
    return;
  }
  render();
});

document.addEventListener('DOMContentLoaded', () => render());
if (document.readyState !== 'loading') render();

  };
  __mods["src/config/pricing.js"] = function(__exp, __req) {
/**
 * Owner-editable SaaS configuration: branding, defaults, Auth (Firebase / Local),
 * and future monetization switches.
 *
 * Right now `freeForNow: true` unlocks EVERY feature for free.
 * Flip `freeForNow: false` whenever you're ready to charge (see MONETIZATION.md).
 * See AUTH_SETUP.md to enable real cloud Google Sign-In + Email/Password via Firebase (free tier).
 */
const APP_CONFIG = {
  brandName: 'BillCraft',
  tagline: 'Free GST Invoices, Quotes & Profit Ledger for India & Global Freelancers',
  supportEmail: 'hello@yourdomain.com',
  websiteUrl: 'https://cyphernest-coder.github.io/BillCraft/',

  /**
   * Default region settings for new profiles.
   */
  defaults: {
    currency: 'INR',
    country: 'India',
    taxMode: 'gst_intra', // 'none' | 'flat' | 'gst_intra' | 'gst_inter'
    taxLabel: 'GST',
    taxRate: 18,
    termsDays: 14,
  },

  /**
   * When true, ALL features are completely free with no limits or watermarks.
   */
  freeForNow: true,

  /**
   * Authentication configuration.
   *
   * - 'local': Works immediately offline in the browser with real Web Crypto PBKDF2-SHA256
   *   salted password hashing + per-user isolated storage. Google button offers a clearly
   *   labeled local profile creation preview (never fakes Google OAuth).
   * - 'firebase': Enables REAL Google OAuth popup + cloud Email/Password login via
   *   Firebase Auth (free tier: 50,000 MAU). Paste your Firebase web config below.
   */
  auth: {
    mode: 'firebase', // 'local' | 'firebase'
    firebaseConfig: {
      apiKey: 'AIzaSyA-umi8C6BE4-dIZ1pIDF0264Prr-ABjQQ',
      authDomain: 'billcraft-b1368.firebaseapp.com',
      projectId: 'billcraft-b1368',
      appId: '1:224426325908:web:2f0bce988fe55500d20181',
    },
  },

  /**
   * EmailJS configuration for automatic branded welcome emails sent on first
   * signup for both Google Sign-In and Email/Password accounts (public client keys).
   * Template variables: {{to_email}}, {{to_name}}, {{app_url}}
   */
  emailjs: {
    enabled: true,
    serviceId: 'service_pnxmrwg',
    templateId: 'template_l9ue9su',
    publicKey: 'qljUvsbq_Q2-KQAhl',
  },

  /**
   * Future monetization settings (used when `freeForNow` is set to false).
   */
  freeLimits: {
    maxClients: 3,
    maxDocsPerMonth: 5,
    allowWatermarkRemoval: false,
    allowLogoUpload: false,
    allowRecurring: false,
    allowExpenses: false,
    allowTaxExport: false,
  },

  pricing: {
    INR: {
      symbol: '₹',
      proMonthly: 299,
      proAnnual: 2499,
      lifetime: 4999,
      monthlyCheckoutUrl: '',
      annualCheckoutUrl: '',
      lifetimeCheckoutUrl: '',
    },
    USD: {
      symbol: '$',
      proMonthly: 9,
      proAnnual: 79,
      lifetime: 149,
      monthlyCheckoutUrl: '',
      annualCheckoutUrl: '',
      lifetimeCheckoutUrl: '',
    },
  },

  licensing: {
    mode: 'unconfigured', // 'unconfigured' | 'custom_worker'
    verifyEndpoint: '',
    productId: 'billcraft-pro',
  },

  currencies: {
    INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', numbering: 'indian' },
    USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', numbering: 'western' },
    EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE', numbering: 'western' },
    GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', numbering: 'western' },
    AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU', numbering: 'western' },
    CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', locale: 'en-CA', numbering: 'western' },
  },

  accentColors: [
    { name: 'Emerald', value: '#059669' },
    { name: 'Ocean', value: '#0284c7' },
    { name: 'Indigo', value: '#4f46e5' },
    { name: 'Slate', value: '#0f172a' },
    { name: 'Amber', value: '#b45309' },
    { name: 'Rose', value: '#be123c' },
  ],

  gstSlabs: [0, 5, 12, 18, 28],

  expenseCategories: [
    'Software & SaaS',
    'Hardware & Gear',
    'Marketing & Ads',
    'Contractors',
    'Travel & Meals',
    'Office & Internet',
    'Bank & Payment Fees',
    'Taxes & Compliance',
    'Other',
  ],
};

Object.defineProperty(__exp, "APP_CONFIG", { get: () => APP_CONFIG, enumerable: true });

  };
  __mods["src/lib/auth.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
/**
 * Hybrid Auth Layer:
 * - 'local' mode (default, zero setup): Real Web Crypto PBKDF2-SHA256 salted password
 *   hashing stored locally in the browser. Per-user isolated workspaces. Google button
 *   opens a clearly labeled local profile creation flow (never fakes Google OAuth).
 * - 'firebase' mode: Real Google OAuth popup + cloud Email/Password via Firebase Auth
 *   (free tier, loaded from gstatic CDN when configured in src/config/pricing.js).
 */

const USERS_KEY = 'billcraft_users_v2';
const SESSION_KEY = 'billcraft_session_v2';
const WELCOME_SENT_KEY = 'billcraft_welcome_sent_v1';
const PBKDF2_ITERATIONS = 100000;

let firebaseAuthInstance = null;
let firebaseModule = null;
const authListeners = new Set();

function notifyAuth() {
  const user = getCurrentUser();
  for (const fn of authListeners) fn(user);
}

function subscribeAuth(fn) {
  authListeners.add(fn);
  return () => authListeners.delete(fn);
}

function isFirebaseConfigured() {
  const cfg = APP_CONFIG.auth?.firebaseConfig;
  return (
    APP_CONFIG.auth?.mode === 'firebase' &&
    Boolean(cfg?.apiKey && cfg?.authDomain && cfg?.projectId && cfg?.appId)
  );
}

function isEmailJsConfigured() {
  const cfg = APP_CONFIG.emailjs;
  return Boolean(cfg?.enabled && cfg?.serviceId && cfg?.templateId && cfg?.publicKey);
}

function readWelcomeSentIds() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(WELCOME_SENT_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markWelcomeSent(uid) {
  if (!uid || typeof localStorage === 'undefined') return;
  try {
    const ids = readWelcomeSentIds();
    if (!ids.includes(uid)) {
      ids.push(uid);
      localStorage.setItem(WELCOME_SENT_KEY, JSON.stringify(ids.slice(-200)));
    }
  } catch {
    // ignore storage quota errors
  }
}

async function sendWelcomeEmail({ uid, email, name, force = false }) {
  if (!isEmailJsConfigured()) {
    return { ok: false, skipped: true, message: 'Welcome email service is not configured.' };
  }
  const cleanEmail = normalizeEmail(email);
  if (!validateEmail(cleanEmail)) {
    return { ok: false, skipped: true, message: 'Invalid recipient email.' };
  }
  if (!force && uid && readWelcomeSentIds().includes(uid)) {
    return { ok: true, alreadySent: true };
  }
  const cfg = APP_CONFIG.emailjs;
  const cleanName = String(name || '').trim() || cleanEmail.split('@')[0] || 'there';
  const appUrl = getActionCodeSettings().url;
  try {
    const resp = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: cfg.serviceId,
        template_id: cfg.templateId,
        user_id: cfg.publicKey,
        template_params: {
          to_email: cleanEmail,
          to_name: cleanName,
          app_url: appUrl,
        },
      }),
    });
    if (!resp.ok) {
      const text = (await resp.text().catch(() => '')).trim();
      const message = text || `EmailJS responded with status ${resp.status}.`;
      console.warn('[BillCraft EmailJS]', resp.status, message);
      return { ok: false, status: resp.status, message };
    }
    markWelcomeSent(uid);
    return { ok: true, sent: true, message: `Welcome email sent to ${cleanEmail}.` };
  } catch (err) {
    const message = err?.message || 'Failed to send welcome email.';
    console.warn('[BillCraft EmailJS]', message);
    return { ok: false, message };
  }
}

function getCrypto() {
  return globalThis.crypto;
}

function bufToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBuf(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hashPassword(password, saltB64) {
  const c = getCrypto();
  if (!c?.subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser.');
  }
  const salt = saltB64 ? base64ToBuf(saltB64) : c.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder();
  const keyMat = await c.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await c.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMat,
    256,
  );
  return { salt: bufToBase64(salt), hash: bufToBase64(bits) };
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readLocalUsers() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readSession() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const parsed = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (!parsed?.uid || !parsed?.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSession(user) {
  if (typeof localStorage === 'undefined') return;
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }
}

let currentUser = readSession();

function getCurrentUser() {
  return currentUser;
}

function isAuthenticated() {
  return Boolean(currentUser?.uid);
}

function getAuthMode() {
  return isFirebaseConfigured() ? 'firebase' : 'local';
}

function makeUid(seed) {
  return `u_${String(seed).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}_${Date.now().toString(36)}`;
}

function getActionCodeSettings() {
  const fallback = APP_CONFIG.websiteUrl || 'https://cyphernest-coder.github.io/BillCraft/';
  let url = fallback;
  if (typeof window !== 'undefined' && /^https?:\/\//.test(window.location.origin)) {
    url = `${window.location.origin}${window.location.pathname}`;
  }
  return { url, handleCodeInApp: false };
}

async function waitForFirebaseUser(auth, fb) {
  if (auth.currentUser) return auth.currentUser;
  if (typeof fb.onAuthStateChanged !== 'function') return null;
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (u) => {
      if (settled) return;
      settled = true;
      if (typeof unsub === 'function') unsub();
      clearTimeout(timer);
      resolve(u || null);
    };
    const timer = setTimeout(() => finish(auth.currentUser), 2000);
    const unsub = fb.onAuthStateChanged(auth, (u) => finish(u), () => finish(null));
  });
}

async function ensureFirebase() {
  if (firebaseAuthInstance && firebaseModule) return { auth: firebaseAuthInstance, fb: firebaseModule };
  const dynamicImport = new Function('u', 'return import(u)');
  const appMod = await dynamicImport('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
  const authMod = await dynamicImport('https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js');
  const app = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(APP_CONFIG.auth.firebaseConfig);
  const auth = authMod.getAuth(app);
  firebaseAuthInstance = auth;
  firebaseModule = authMod;
  return { auth, fb: authMod };
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}

async function signUpWithEmail({ name, email, password }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName || cleanName.length < 2) return { ok: false, message: 'Please enter your full name.' };
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Please enter a valid email address.' };
  if (String(password || '').length < 6) return { ok: false, message: 'Password must be at least 6 characters.' };

  if (isFirebaseConfigured()) {
    try {
      const { auth, fb } = await ensureFirebase();
      const cred = await fb.createUserWithEmailAndPassword(auth, cleanEmail, password);
      await fb.updateProfile(cred.user, { displayName: cleanName });
      let verificationSent = false;
      let verificationError = '';
      try {
        await fb.sendEmailVerification(cred.user, getActionCodeSettings());
        verificationSent = true;
      } catch (verifyErr) {
        verificationError = friendlyFirebaseError(verifyErr);
      }
      const welcomeRes = await sendWelcomeEmail({
        uid: cred.user.uid,
        email: cred.user.email || cleanEmail,
        name: cleanName,
      });
      currentUser = {
        uid: cred.user.uid,
        name: cleanName,
        email: cred.user.email || cleanEmail,
        emailVerified: Boolean(cred.user.emailVerified),
        photoUrl: cred.user.photoURL || '',
        provider: 'firebase_email',
        createdAt: new Date().toISOString(),
      };
      writeSession(currentUser);
      notifyAuth();
      return {
        ok: true,
        user: currentUser,
        isNew: true,
        verificationSent,
        verificationError,
        welcomeSent: Boolean(welcomeRes?.sent),
        welcomeError: welcomeRes?.ok ? '' : welcomeRes?.message || '',
      };
    } catch (err) {
      return { ok: false, message: friendlyFirebaseError(err) };
    }
  }

  // Local PBKDF2-SHA256 account
  const users = readLocalUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    return { ok: false, message: 'An account with this email already exists on this device. Try signing in.' };
  }
  const { salt, hash } = await hashPassword(password);
  const record = {
    uid: makeUid(cleanEmail),
    name: cleanName,
    email: cleanEmail,
    provider: 'local_email',
    salt,
    hash,
    photoUrl: '',
    createdAt: new Date().toISOString(),
  };
  users.push(record);
  writeLocalUsers(users);
  currentUser = {
    uid: record.uid,
    name: record.name,
    email: record.email,
    photoUrl: '',
    provider: 'local_email',
    createdAt: record.createdAt,
  };
  writeSession(currentUser);
  notifyAuth();
  return { ok: true, user: currentUser, isNew: true };
}

async function signInWithEmail({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Please enter a valid email address.' };
  if (!password) return { ok: false, message: 'Please enter your password.' };

  if (isFirebaseConfigured()) {
    try {
      const { auth, fb } = await ensureFirebase();
      const cred = await fb.signInWithEmailAndPassword(auth, cleanEmail, password);
      currentUser = {
        uid: cred.user.uid,
        name: cred.user.displayName || cleanEmail.split('@')[0],
        email: cred.user.email || cleanEmail,
        emailVerified: Boolean(cred.user.emailVerified),
        photoUrl: cred.user.photoURL || '',
        provider: 'firebase_email',
        createdAt: new Date().toISOString(),
      };
      writeSession(currentUser);
      notifyAuth();
      return { ok: true, user: currentUser, isNew: false };
    } catch (err) {
      return { ok: false, message: friendlyFirebaseError(err) };
    }
  }

  const users = readLocalUsers();
  const record = users.find((u) => u.email === cleanEmail);
  if (!record) {
    return { ok: false, message: 'No local account found for that email. Create a free account first.' };
  }
  if (record.provider !== 'local_email' || !record.salt || !record.hash) {
    return { ok: false, message: 'This profile was created via Local Profile mode (no password). Use the Google / Profile option.' };
  }
  const { hash } = await hashPassword(password, record.salt);
  if (!timingSafeEqual(hash, record.hash)) {
    return { ok: false, message: 'Incorrect password. Please try again.' };
  }
  currentUser = {
    uid: record.uid,
    name: record.name,
    email: record.email,
    photoUrl: record.photoUrl || '',
    provider: 'local_email',
    createdAt: record.createdAt,
  };
  writeSession(currentUser);
  notifyAuth();
  return { ok: true, user: currentUser, isNew: false };
}

/**
 * Triggers real Google OAuth popup when Firebase is configured.
 * Returns { ok: false, needsConfig: true } in local mode so the UI never fakes OAuth.
 */
async function signInWithGoogle() {
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      needsConfig: true,
      message: 'Live Google Sign-In requires connecting your free Firebase Auth keys in src/config/pricing.js (see AUTH_SETUP.md).',
    };
  }
  try {
    const { auth, fb } = await ensureFirebase();
    const provider = new fb.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await fb.signInWithPopup(auth, provider);
    const isNew =
      typeof fb.getAdditionalUserInfo === 'function'
        ? Boolean(fb.getAdditionalUserInfo(cred)?.isNewUser)
        : Boolean(cred?._tokenResponse?.isNewUser);
    const name = cred.user.displayName || (cred.user.email || '').split('@')[0];
    const email = cred.user.email || '';
    const welcomeRes = isNew ? await sendWelcomeEmail({ uid: cred.user.uid, email, name }) : null;
    currentUser = {
      uid: cred.user.uid,
      name,
      email,
      emailVerified: Boolean(cred.user.emailVerified),
      photoUrl: cred.user.photoURL || '',
      provider: 'firebase_google',
      createdAt: new Date().toISOString(),
    };
    writeSession(currentUser);
    notifyAuth();
    return {
      ok: true,
      user: currentUser,
      isNew,
      welcomeSent: Boolean(welcomeRes?.sent),
      welcomeError: welcomeRes && !welcomeRes.ok ? welcomeRes.message || '' : '',
    };
  } catch (err) {
    return { ok: false, message: friendlyFirebaseError(err) };
  }
}

/**
 * Explicitly labeled local profile creation (used only when Firebase Google OAuth
 * is not yet connected by the owner). Never claims Google verified the email.
 */
function createOrOpenLocalProfile({ name, email }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName || cleanName.length < 2) return { ok: false, message: 'Please enter your name.' };
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Please enter a valid email address.' };

  const users = readLocalUsers();
  const existing = users.find((u) => u.email === cleanEmail);
  if (existing) {
    if (existing.provider === 'local_email') {
      return { ok: false, message: 'That email already has a password-protected local account. Sign in with Email & Password.' };
    }
    currentUser = {
      uid: existing.uid,
      name: cleanName || existing.name,
      email: existing.email,
      photoUrl: '',
      provider: 'local_profile',
      createdAt: existing.createdAt,
    };
    writeSession(currentUser);
    notifyAuth();
    return { ok: true, user: currentUser, isNew: false };
  }

  const record = {
    uid: makeUid(cleanEmail),
    name: cleanName,
    email: cleanEmail,
    provider: 'local_profile',
    photoUrl: '',
    createdAt: new Date().toISOString(),
  };
  users.push(record);
  writeLocalUsers(users);
  currentUser = {
    uid: record.uid,
    name: record.name,
    email: record.email,
    photoUrl: '',
    provider: 'local_profile',
    createdAt: record.createdAt,
  };
  writeSession(currentUser);
  notifyAuth();
  return { ok: true, user: currentUser, isNew: true };
}

async function sendPasswordReset(email) {
  const cleanEmail = normalizeEmail(email);
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Enter a valid email address.' };
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      message: 'Email password resets require Firebase Auth (see AUTH_SETUP.md). Local accounts are stored only inside this browser.',
    };
  }
  try {
    const { auth, fb } = await ensureFirebase();
    await fb.sendPasswordResetEmail(auth, cleanEmail, getActionCodeSettings());
    return { ok: true, message: 'Password reset link sent to your email.' };
  } catch (err) {
    return { ok: false, message: friendlyFirebaseError(err) };
  }
}

async function sendVerificationEmail() {
  if (!isFirebaseConfigured()) {
    return { ok: false, message: 'Email verification requires Firebase Auth (see AUTH_SETUP.md).' };
  }
  if (!currentUser || currentUser.provider !== 'firebase_email') {
    return { ok: false, message: 'Verification emails apply only to cloud Email/Password accounts.' };
  }
  try {
    const { auth, fb } = await ensureFirebase();
    const fbUser = await waitForFirebaseUser(auth, fb);
    if (!fbUser) {
      return { ok: false, message: 'Session expired. Please sign out and sign in again to resend the verification email.' };
    }
    if (fbUser.emailVerified) {
      currentUser = { ...currentUser, emailVerified: true };
      writeSession(currentUser);
      notifyAuth();
      return { ok: true, alreadyVerified: true, message: 'Your email is already verified!' };
    }
    await fb.sendEmailVerification(fbUser, getActionCodeSettings());
    return { ok: true, message: `Verification email sent to ${fbUser.email || currentUser.email}. Check your inbox and spam folder.` };
  } catch (err) {
    return { ok: false, message: friendlyFirebaseError(err) };
  }
}

async function refreshEmailVerification() {
  if (!isFirebaseConfigured()) {
    return { ok: false, emailVerified: false, message: 'Email verification requires Firebase Auth.' };
  }
  if (!currentUser || currentUser.provider !== 'firebase_email') {
    return { ok: true, emailVerified: Boolean(currentUser?.emailVerified) };
  }
  try {
    const { auth, fb } = await ensureFirebase();
    const fbUser = await waitForFirebaseUser(auth, fb);
    if (!fbUser) {
      return { ok: false, emailVerified: false, message: 'Please sign out and sign in again to refresh verification status.' };
    }
    await fb.reload(fbUser);
    const verified = Boolean(auth.currentUser?.emailVerified ?? fbUser.emailVerified);
    currentUser = { ...currentUser, emailVerified: verified };
    writeSession(currentUser);
    notifyAuth();
    return {
      ok: true,
      emailVerified: verified,
      message: verified ? 'Email verified! Thank you.' : 'Not verified yet — click the link in your inbox (or spam folder) and try again.',
    };
  } catch (err) {
    return { ok: false, emailVerified: Boolean(currentUser.emailVerified), message: friendlyFirebaseError(err) };
  }
}

function listLocalAccounts() {
  return readLocalUsers().map((u) => ({ uid: u.uid, name: u.name, email: u.email, provider: u.provider }));
}

async function signOut() {
  if (isFirebaseConfigured() && firebaseAuthInstance && firebaseModule) {
    try {
      await firebaseModule.signOut(firebaseAuthInstance);
    } catch {
      // ignore sign out error
    }
  }
  currentUser = null;
  writeSession(null);
  notifyAuth();
}

function updateCurrentUserProfile({ name }) {
  if (!currentUser) return;
  const clean = String(name || '').trim();
  if (!clean) return;
  currentUser = { ...currentUser, name: clean };
  writeSession(currentUser);
  const users = readLocalUsers();
  const idx = users.findIndex((u) => u.uid === currentUser.uid);
  if (idx >= 0) {
    users[idx].name = clean;
    writeLocalUsers(users);
  }
  notifyAuth();
}

function friendlyFirebaseError(err) {
  const code = err?.code || '';
  const map = {
    'auth/email-already-in-use': 'An account already exists with this email.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/user-not-found': 'No account found with that email.',
    'auth/weak-password': 'Password should be at least 6 characters.',
    'auth/popup-closed-by-user': 'Google sign-in popup was closed.',
    'auth/popup-blocked': 'Browser blocked the Google sign-in popup. Please allow popups and try again.',
    'auth/too-many-requests': 'Too many attempts. Please wait a minute before trying again.',
    'auth/unauthorized-domain': 'This domain is not authorized in your Firebase Auth settings.',
  };
  return map[code] || err?.message || 'Authentication failed. Please try again.';
}

Object.defineProperty(__exp, "subscribeAuth", { get: () => subscribeAuth, enumerable: true });
Object.defineProperty(__exp, "isFirebaseConfigured", { get: () => isFirebaseConfigured, enumerable: true });
Object.defineProperty(__exp, "isEmailJsConfigured", { get: () => isEmailJsConfigured, enumerable: true });
Object.defineProperty(__exp, "sendWelcomeEmail", { get: () => sendWelcomeEmail, enumerable: true });
Object.defineProperty(__exp, "getCurrentUser", { get: () => getCurrentUser, enumerable: true });
Object.defineProperty(__exp, "isAuthenticated", { get: () => isAuthenticated, enumerable: true });
Object.defineProperty(__exp, "getAuthMode", { get: () => getAuthMode, enumerable: true });
Object.defineProperty(__exp, "validateEmail", { get: () => validateEmail, enumerable: true });
Object.defineProperty(__exp, "signUpWithEmail", { get: () => signUpWithEmail, enumerable: true });
Object.defineProperty(__exp, "signInWithEmail", { get: () => signInWithEmail, enumerable: true });
Object.defineProperty(__exp, "signInWithGoogle", { get: () => signInWithGoogle, enumerable: true });
Object.defineProperty(__exp, "createOrOpenLocalProfile", { get: () => createOrOpenLocalProfile, enumerable: true });
Object.defineProperty(__exp, "sendPasswordReset", { get: () => sendPasswordReset, enumerable: true });
Object.defineProperty(__exp, "sendVerificationEmail", { get: () => sendVerificationEmail, enumerable: true });
Object.defineProperty(__exp, "refreshEmailVerification", { get: () => refreshEmailVerification, enumerable: true });
Object.defineProperty(__exp, "listLocalAccounts", { get: () => listLocalAccounts, enumerable: true });
Object.defineProperty(__exp, "signOut", { get: () => signOut, enumerable: true });
Object.defineProperty(__exp, "updateCurrentUserProfile", { get: () => updateCurrentUserProfile, enumerable: true });

  };
  __mods["src/lib/format.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
/**
 * Strict HTML escaping for preventing XSS in template literals.
 */
function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Allow only safe http(s), mailto, tel, or data:image URLs (for logos/payment links).
 */
function safeUrl(url, allowDataImage = false) {
  const raw = String(url ?? '').trim();
  if (!raw) return '';
  if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(raw)) {
    return raw;
  }
  try {
    const parsed = new URL(raw);
    if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return parsed.href;
    }
  } catch {
    return '';
  }
  return '';
}

/**
 * Safe CSV cell formatting that also mitigates spreadsheet formula injection.
 */
function csvCell(value) {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsv(headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) {
    lines.push(row.map(csvCell).join(','));
  }
  return lines.join('\r\n');
}

function round2(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 0;
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function getCurrencyMeta(code = 'INR') {
  return APP_CONFIG.currencies[code] || APP_CONFIG.currencies.INR;
}

function formatMoney(amount, currencyCode = 'INR', opts = {}) {
  const meta = getCurrencyMeta(currencyCode);
  const num = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const maxFrac = opts.decimals ?? 2;
  const minFrac = opts.compact ? (Math.abs(num % 1) < 0.005 ? 0 : 2) : maxFrac;
  try {
    return new Intl.NumberFormat(meta.locale, {
      style: 'currency',
      currency: meta.code,
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    }).format(num);
  } catch {
    return `${meta.symbol}${num.toFixed(minFrac)}`;
  }
}

function todayIso() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDaysIso(isoDate, days) {
  const base = parseIsoDate(isoDate) || new Date();
  base.setDate(base.getDate() + Number(days || 0));
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addIntervalIso(isoDate, interval = 'monthly') {
  const base = parseIsoDate(isoDate) || new Date();
  if (interval === 'weekly') {
    base.setDate(base.getDate() + 7);
  } else if (interval === 'quarterly') {
    base.setMonth(base.getMonth() + 3);
  } else if (interval === 'yearly') {
    base.setFullYear(base.getFullYear() + 1);
  } else {
    base.setMonth(base.getMonth() + 1);
  }
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const day = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function parseIsoDate(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.slice(0, 10).split('-').map(Number);
  if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) return null;
  return new Date(parts[0], parts[1] - 1, parts[2]);
}

function formatDate(isoDate) {
  const d = parseIsoDate(isoDate);
  if (!d) return '—';
  return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}

function daysUntil(isoDate, refIso = todayIso()) {
  const target = parseIsoDate(isoDate);
  const ref = parseIsoDate(refIso);
  if (!target || !ref) return 0;
  return Math.round((target.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
}

function monthKey(isoDate) {
  return String(isoDate || '').slice(0, 7);
}

/**
 * Computes complete financial breakdown for an invoice or quote.
 *
 * Tax modes:
 * - 'none': no tax
 * - 'flat': single Tax/VAT rate applied after discount (or per line item if specified)
 * - 'gst_intra': India GST split equally into CGST (rate/2) + SGST (rate/2)
 * - 'gst_inter': India IGST (full rate)
 */
function computeDocumentTotals(doc) {
  const items = Array.isArray(doc?.items) ? doc.items : [];
  let subtotal = 0;
  let itemDiscountTotal = 0;
  let hasLineTax = false;
  const fallbackRate = Math.max(0, Number(doc?.taxRate) || 0);
  const taxMode = doc?.taxMode || 'gst_intra';

  const computedItems = items.map((item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const gross = round2(qty * rate);
    const discPct = Math.min(100, Math.max(0, Number(item.discountPct) || 0));
    const discAmt = round2(gross * (discPct / 100));
    const net = round2(gross - discAmt);
    subtotal += gross;
    itemDiscountTotal += discAmt;
    const itemTaxRate = item.taxRate === '' || item.taxRate == null ? null : Math.max(0, Number(item.taxRate) || 0);
    if (taxMode !== 'none' && itemTaxRate !== null) {
      hasLineTax = true;
    }
    return { ...item, qty, rate, gross, discountPct: discPct, discountAmt: discAmt, net, explicitTaxRate: itemTaxRate };
  });

  subtotal = round2(subtotal);
  itemDiscountTotal = round2(itemDiscountTotal);
  const afterItemDiscount = round2(Math.max(0, subtotal - itemDiscountTotal));

  const docDiscountType = doc?.discountType === 'fixed' ? 'fixed' : 'percent';
  const docDiscountVal = Math.max(0, Number(doc?.discountValue) || 0);
  const docDiscountAmt =
    docDiscountType === 'fixed'
      ? round2(Math.min(afterItemDiscount, docDiscountVal))
      : round2(afterItemDiscount * (Math.min(100, docDiscountVal) / 100));

  const taxableAmount = round2(Math.max(0, afterItemDiscount - docDiscountAmt));
  const discountRatio = afterItemDiscount > 0 ? taxableAmount / afterItemDiscount : 1;

  let taxTotal = 0;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  let taxLines = [];

  if (taxMode !== 'none') {
    if (hasLineTax) {
      // Proportional invoice discount distributed across lines for accurate mixed-slab GST
      taxTotal = round2(
        computedItems.reduce((sum, it) => {
          const lineTaxable = round2(it.net * discountRatio);
          const effectiveRate = it.explicitTaxRate !== null ? it.explicitTaxRate : fallbackRate;
          const lineTax = round2(lineTaxable * (effectiveRate / 100));
          it.itemTaxAmt = lineTax;
          it.effectiveTaxRate = effectiveRate;
          return sum + lineTax;
        }, 0),
      );
    } else if (fallbackRate > 0) {
      taxTotal = round2(taxableAmount * (fallbackRate / 100));
      computedItems.forEach((it) => {
        it.effectiveTaxRate = fallbackRate;
        it.itemTaxAmt = round2(round2(it.net * discountRatio) * (fallbackRate / 100));
      });
    } else {
      computedItems.forEach((it) => {
        it.effectiveTaxRate = 0;
        it.itemTaxAmt = 0;
      });
    }

    if (taxTotal > 0 || fallbackRate > 0) {
      if (taxMode === 'gst_intra') {
        cgst = round2(taxTotal / 2);
        sgst = round2(taxTotal - cgst);
        const halfRate = round2(fallbackRate / 2);
        taxLines = [
          { label: hasLineTax ? 'CGST' : `CGST (${halfRate}%)`, amount: cgst },
          { label: hasLineTax ? 'SGST' : `SGST (${halfRate}%)`, amount: sgst },
        ];
      } else if (taxMode === 'gst_inter') {
        igst = taxTotal;
        taxLines = [
          { label: hasLineTax ? 'IGST' : `IGST (${fallbackRate}%)`, amount: igst },
        ];
      } else {
        const labelBase = (doc?.taxLabel || 'Tax').trim() || 'Tax';
        taxLines = [
          { label: hasLineTax ? labelBase : `${labelBase} (${fallbackRate}%)`, amount: taxTotal },
        ];
      }
    }
  } else {
    computedItems.forEach((it) => {
      it.effectiveTaxRate = 0;
      it.itemTaxAmt = 0;
    });
  }

  const total = round2(taxableAmount + taxTotal);
  const payments = Array.isArray(doc?.payments) ? doc.payments : [];
  const amountPaid = round2(payments.reduce((sum, p) => sum + Math.max(0, Number(p.amount) || 0), 0));
  const balanceDue = round2(Math.max(0, total - amountPaid));

  return {
    items: computedItems,
    subtotal,
    itemDiscountTotal,
    docDiscountAmt,
    totalDiscount: round2(itemDiscountTotal + docDiscountAmt),
    taxableAmount,
    taxTotal,
    cgst,
    sgst,
    igst,
    hasLineTax,
    taxLines,
    total,
    amountPaid,
    balanceDue,
  };
}

/**
 * Determines effective display status for a document (auto-detecting void & overdue invoices).
 */
function getEffectiveStatus(doc, refIso = todayIso()) {
  if (!doc) return 'draft';
  if (doc.status === 'void') return 'void';
  if (doc.type === 'quote') {
    return doc.status || 'draft';
  }
  const totals = computeDocumentTotals(doc);
  if (doc.status === 'paid' || (totals.total > 0 && totals.balanceDue <= 0.005)) {
    return 'paid';
  }
  if (doc.status === 'draft') {
    return 'draft';
  }
  if (doc.dueDate && daysUntil(doc.dueDate, refIso) < 0) {
    return 'overdue';
  }
  if (totals.amountPaid > 0 && totals.balanceDue > 0) {
    return 'partial';
  }
  return doc.status || 'sent';
}

function getIndianFY(isoDate = todayIso()) {
  const d = parseIsoDate(isoDate) || new Date();
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const startYear = m >= 4 ? y : y - 1;
  return `FY ${startYear}-${String(startYear + 1).slice(-2)}`;
}

function getIndianQuarter(isoDate = todayIso()) {
  const d = parseIsoDate(isoDate) || new Date();
  const m = d.getMonth() + 1;
  if (m >= 4 && m <= 6) return 'Q1 (Apr-Jun)';
  if (m >= 7 && m <= 9) return 'Q2 (Jul-Sep)';
  if (m >= 10 && m <= 12) return 'Q3 (Oct-Dec)';
  return 'Q4 (Jan-Mar)';
}

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
  'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
  'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function underThousand(n) {
  let out = '';
  if (n >= 100) {
    out += `${ONES[Math.floor(n / 100)]} Hundred`;
    n %= 100;
    if (n > 0) out += ' ';
  }
  if (n >= 20) {
    out += TENS[Math.floor(n / 10)];
    if (n % 10 > 0) out += ` ${ONES[n % 10]}`;
  } else if (n > 0) {
    out += ONES[n];
  }
  return out;
}

function intToWordsWestern(n) {
  if (n === 0) return 'Zero';
  const scales = ['', 'Thousand', 'Million', 'Billion'];
  const parts = [];
  let i = 0;
  let num = Math.floor(n);
  while (num > 0 && i < scales.length) {
    const chunk = num % 1000;
    if (chunk > 0) {
      parts.unshift(`${underThousand(chunk)}${scales[i] ? ' ' + scales[i] : ''}`);
    }
    num = Math.floor(num / 1000);
    i++;
  }
  return parts.join(' ').trim();
}

function intToWordsIndian(n) {
  if (n === 0) return 'Zero';
  let num = Math.floor(n);
  const parts = [];
  const crore = Math.floor(num / 10000000);
  if (crore > 0) {
    parts.push(`${intToWordsIndian(crore)} Crore`);
    num %= 10000000;
  }
  const lakh = Math.floor(num / 100000);
  if (lakh > 0) {
    parts.push(`${underThousand(lakh)} Lakh`);
    num %= 100000;
  }
  const thousand = Math.floor(num / 1000);
  if (thousand > 0) {
    parts.push(`${underThousand(thousand)} Thousand`);
    num %= 1000;
  }
  if (num > 0) {
    parts.push(underThousand(num));
  }
  return parts.join(' ').trim();
}

const CURRENCY_UNITS = {
  USD: ['Dollar', 'Dollars', 'Cent', 'Cents'],
  INR: ['Rupee', 'Rupees', 'Paise', 'Paise'],
  EUR: ['Euro', 'Euros', 'Cent', 'Cents'],
  GBP: ['Pound', 'Pounds', 'Pence', 'Pence'],
  AUD: ['Australian Dollar', 'Australian Dollars', 'Cent', 'Cents'],
  CAD: ['Canadian Dollar', 'Canadian Dollars', 'Cent', 'Cents'],
};

function amountInWords(amount, currencyCode = 'USD') {
  const meta = getCurrencyMeta(currencyCode);
  const abs = Math.max(0, round2(Number(amount) || 0));
  const whole = Math.floor(abs);
  const frac = Math.round((abs - whole) * 100);
  const [unitS, unitP, subS, subP] = CURRENCY_UNITS[meta.code] || ['Unit', 'Units', 'Cent', 'Cents'];
  const convert = meta.numbering === 'indian' ? intToWordsIndian : intToWordsWestern;
  let text = `${convert(whole)} ${whole === 1 ? unitS : unitP}`;
  if (frac > 0) {
    text += ` and ${convert(frac)} ${frac === 1 ? subS : subP}`;
  }
  return `${text} Only`;
}

/**
 * Generates a real standard UPI payment URI (compatible with GPay, PhonePe, Paytm, BHIM).
 */
function buildUpiUri({ upiId, payeeName, amount, note, ref }) {
  const cleanId = String(upiId || '').trim();
  if (!cleanId || !cleanId.includes('@')) return '';
  const params = new URLSearchParams();
  params.set('pa', cleanId);
  if (payeeName) params.set('pn', String(payeeName).trim().slice(0, 50));
  const amt = round2(amount);
  if (amt > 0) params.set('am', amt.toFixed(2));
  params.set('cu', 'INR');
  if (note) params.set('tn', String(note).trim().slice(0, 50));
  if (ref) params.set('tr', String(ref).trim().slice(0, 35));
  return `upi://pay?${params.toString()}`;
}

function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function debounce(fn, wait = 180) {
  let timer = null;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

Object.defineProperty(__exp, "esc", { get: () => esc, enumerable: true });
Object.defineProperty(__exp, "safeUrl", { get: () => safeUrl, enumerable: true });
Object.defineProperty(__exp, "csvCell", { get: () => csvCell, enumerable: true });
Object.defineProperty(__exp, "buildCsv", { get: () => buildCsv, enumerable: true });
Object.defineProperty(__exp, "round2", { get: () => round2, enumerable: true });
Object.defineProperty(__exp, "getCurrencyMeta", { get: () => getCurrencyMeta, enumerable: true });
Object.defineProperty(__exp, "formatMoney", { get: () => formatMoney, enumerable: true });
Object.defineProperty(__exp, "todayIso", { get: () => todayIso, enumerable: true });
Object.defineProperty(__exp, "addDaysIso", { get: () => addDaysIso, enumerable: true });
Object.defineProperty(__exp, "addIntervalIso", { get: () => addIntervalIso, enumerable: true });
Object.defineProperty(__exp, "parseIsoDate", { get: () => parseIsoDate, enumerable: true });
Object.defineProperty(__exp, "formatDate", { get: () => formatDate, enumerable: true });
Object.defineProperty(__exp, "daysUntil", { get: () => daysUntil, enumerable: true });
Object.defineProperty(__exp, "monthKey", { get: () => monthKey, enumerable: true });
Object.defineProperty(__exp, "computeDocumentTotals", { get: () => computeDocumentTotals, enumerable: true });
Object.defineProperty(__exp, "getEffectiveStatus", { get: () => getEffectiveStatus, enumerable: true });
Object.defineProperty(__exp, "getIndianFY", { get: () => getIndianFY, enumerable: true });
Object.defineProperty(__exp, "getIndianQuarter", { get: () => getIndianQuarter, enumerable: true });
Object.defineProperty(__exp, "amountInWords", { get: () => amountInWords, enumerable: true });
Object.defineProperty(__exp, "buildUpiUri", { get: () => buildUpiUri, enumerable: true });
Object.defineProperty(__exp, "uid", { get: () => uid, enumerable: true });
Object.defineProperty(__exp, "debounce", { get: () => debounce, enumerable: true });

  };
  __mods["src/lib/icons.js"] = function(__exp, __req) {
/**
 * Crisp 24x24 inline SVG icon library (zero external dependencies).
 */
const PATHS = {
  logo: '<rect x="3" y="3" width="18" height="18" rx="4" stroke="currentColor" stroke-width="2"/><path d="M8 8h8M8 12h6M8 16h4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="16.5" cy="15.5" r="2" fill="currentColor"/>',
  dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
  fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/>',
  plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  wallet: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 12h.01"/><path d="M2 10h20"/>',
  repeat: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
  catalog: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
  tax: '<path d="M9 14l6-6"/><circle cx="9.5" cy="8.5" r="1.5"/><circle cx="14.5" cy="13.5" r="1.5"/><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/>',
  building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M16 10h.01M8 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  signature: '<path d="M3 17c3.333-3.333 5-6 5-8s-1-3-2-3-2 2-1 5 4 6 6 6 3-3 4-5 1 4 3 4 3-1 3-1"/><line x1="3" y1="21" x2="21" y2="21"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  check: '<polyline points="20 6 9 17 4 12"/>',
  checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
  x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
  alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  ban: '<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
  printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
  message: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
  mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
  trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
  arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
  arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
  search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
  sparkle: '<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
  crown: '<path d="M2 18l2-11 5 4 3-6 3 6 5-4 2 11z"/><line x1="2" y1="21" x2="22" y2="21"/>',
  moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
  sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
  menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  trendingUp: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>',
  external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
  dollar: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
  globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  convert: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/>',
  wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>',
  eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
  eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
  statement: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h5"/>',
};

let logoSeq = 0;

function logoMark(size = 32, className = '') {
  const id = `bcl_${++logoSeq}`;
  return `<svg class="bc-icon bc-logo-svg ${className}" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><linearGradient id="${id}_bg" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#10b981"/><stop offset="52%" stop-color="#059669"/><stop offset="100%" stop-color="#047857"/></linearGradient><linearGradient id="${id}_gl" x1="0" y1="0" x2="0" y2="34" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ffffff" stop-opacity="0.24"/><stop offset="100%" stop-color="#ffffff" stop-opacity="0"/></linearGradient><linearGradient id="${id}_sh" x1="16" y1="12" x2="46" y2="52" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#ecfdf5"/></linearGradient></defs><rect x="2" y="2" width="60" height="60" rx="16" fill="url(#${id}_bg)"/><rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke="#ffffff" stroke-opacity="0.22" stroke-width="1.5"/><path d="M18 2h28a16 16 0 0 1 16 16v8C48 22 22 24 2 28V18A16 16 0 0 1 18 2z" fill="url(#${id}_gl)"/><g transform="translate(-1.5 0)"><path d="M18.5 12h17.8L46 21.7V47a4.5 4.5 0 0 1-4.5 4.5h-23A4.5 4.5 0 0 1 14 47V16.5A4.5 4.5 0 0 1 18.5 12z" fill="url(#${id}_sh)"/><path d="M36.3 12v6.7a3 3 0 0 0 3 3H46L36.3 12z" fill="#6ee7b7"/><rect x="20" y="22.5" width="11.5" height="3.2" rx="1.6" fill="#059669"/><rect x="20" y="29.5" width="18" height="3.2" rx="1.6" fill="#059669" fill-opacity="0.88"/><rect x="20" y="36.5" width="12.5" height="3.2" rx="1.6" fill="#10b981" fill-opacity="0.65"/><circle cx="43.5" cy="44" r="10.2" fill="#047857"/><circle cx="43.5" cy="44" r="8.2" fill="#0f172a"/><path d="M39.8 44.1l2.5 2.5 4.9-5.1" stroke="#34d399" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`;
}

function icon(name, size = 18, className = '') {
  if (name === 'logo') return logoMark(size, className);
  const body = PATHS[name] || PATHS.fileText;
  return `<svg class="bc-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

function googleIcon(size = 18) {
  return `<svg class="bc-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/></svg>`;
}

Object.defineProperty(__exp, "icon", { get: () => icon, enumerable: true });
Object.defineProperty(__exp, "googleIcon", { get: () => googleIcon, enumerable: true });

  };
  __mods["src/lib/reminders.js"] = function(__exp, __req) {
const { computeDocumentTotals, daysUntil, formatDate, formatMoney } = __req("src/lib/format.js");
/**
 * Generates ready-to-send email & WhatsApp payment follow-ups or quote pitches.
 */
function buildReminderTemplates(doc, client, business) {
  const totals = computeDocumentTotals(doc);
  const currency = doc.currency || business.defaultCurrency || 'USD';
  const amountDue = formatMoney(doc.type === 'quote' ? totals.total : totals.balanceDue, currency);
  const clientName = client?.contactName || client?.name || 'there';
  const sender = business.ownerName || business.name || 'Billing Team';
  const dueDiff = daysUntil(doc.dueDate);
  const overdueDays = Math.max(0, -dueDiff);
  const payLine = doc.payLink || business.paymentLink ? `\n\nPay online: ${doc.payLink || business.paymentLink}` : '';
  const upiLine = doc.showUpiQr && business.upiId ? `\nUPI ID: ${business.upiId}` : '';

  if (doc.type === 'quote') {
    return [
      {
        id: 'quote_send',
        label: 'Send Quote',
        subject: `Proposal / Quote ${doc.number} from ${business.name || sender}`,
        body: `Hi ${clientName},\n\nGreat speaking with you! I've attached Quote ${doc.number} for ${amountDue}, valid until ${formatDate(doc.dueDate)}.\n\nPlease reply to approve or let me know if you'd like any adjustments so we can kick off.\n\nBest,\n${sender}`,
      },
      {
        id: 'quote_followup',
        label: 'Follow Up on Quote',
        subject: `Quick follow-up on Quote ${doc.number}`,
        body: `Hi ${clientName},\n\nJust checking in to make sure Quote ${doc.number} (${amountDue}) landed safely in your inbox. Happy to hop on a quick call if you have questions.\n\nBest,\n${sender}`,
      },
    ];
  }

  return [
    {
      id: 'polite',
      label: 'Polite Reminder',
      subject: `Invoice ${doc.number} — ${amountDue} due ${formatDate(doc.dueDate)}`,
      body: `Hi ${clientName},\n\nHope your week is going well! Sharing a quick reminder for Invoice ${doc.number} (${amountDue}), due on ${formatDate(doc.dueDate)}.${payLine}${upiLine}\n\nThank you!\n${sender}`,
    },
    {
      id: 'friendly',
      label: 'Friendly Overdue Nudge',
      subject: `Friendly reminder: Invoice ${doc.number} is ${overdueDays > 0 ? overdueDays + ' days overdue' : 'pending'}`,
      body: `Hi ${clientName},\n\nJust floating Invoice ${doc.number} for ${amountDue} back to the top of your inbox${overdueDays > 0 ? ` — it passed the due date of ${formatDate(doc.dueDate)} (${overdueDays} days ago)` : ''}. If payment is already on the way, please disregard!\n\nLet me know if you need the PDF resent.${payLine}${upiLine}\n\nBest,\n${sender}`,
    },
    {
      id: 'firm',
      label: 'Final Notice',
      subject: `Action required: Overdue Invoice ${doc.number} (${amountDue})`,
      body: `Hi ${clientName},\n\nThis is a follow-up regarding Invoice ${doc.number} for ${amountDue}, which was due on ${formatDate(doc.dueDate)}. Could you please confirm the scheduled payment date so we can keep your account current and avoid any pause in work?${payLine}${upiLine}\n\nThank you for your prompt attention.\n${sender}`,
    },
  ];
}

function mailtoUrl(email, subject, body) {
  const to = encodeURIComponent(String(email || '').trim());
  return `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

function whatsappUrl(phone, body) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  const base = digits ? `https://wa.me/${digits}` : 'https://wa.me/';
  return `${base}?text=${encodeURIComponent(body)}`;
}

Object.defineProperty(__exp, "buildReminderTemplates", { get: () => buildReminderTemplates, enumerable: true });
Object.defineProperty(__exp, "mailtoUrl", { get: () => mailtoUrl, enumerable: true });
Object.defineProperty(__exp, "whatsappUrl", { get: () => whatsappUrl, enumerable: true });

  };
  __mods["src/lib/store.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { addDaysIso, monthKey, todayIso, uid } = __req("src/lib/format.js");
const BASE_STORAGE_KEY = 'billcraft_state_v2';
const LICENSE_KEY = 'billcraft_license_v1';

let activeUserId = null;

function storageKeyForUser(userId = activeUserId) {
  return userId ? `${BASE_STORAGE_KEY}_${userId}` : `${BASE_STORAGE_KEY}_guest`;
}

function defaultBusiness() {
  return {
    name: '',
    ownerName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    stateCode: '',
    country: APP_CONFIG.defaults.country || 'India',
    website: '',
    gstRegistered: true,
    taxId: '', // GSTIN for India or EIN/VAT globally
    pan: '',
    showHsn: true,
    defaultHsn: '998314',
    bankHolder: '',
    bankName: '',
    bankAccount: '',
    bankIfscOrRouting: '',
    upiId: '',
    paymentLink: '',
    defaultCurrency: APP_CONFIG.defaults.currency || 'INR',
    defaultTaxMode: APP_CONFIG.defaults.taxMode || 'gst_intra',
    defaultTaxLabel: APP_CONFIG.defaults.taxLabel || 'GST',
    defaultTaxRate: APP_CONFIG.defaults.taxRate ?? 18,
    defaultTermsDays: APP_CONFIG.defaults.termsDays ?? 14,
    defaultNotes: 'Thank you for your business! Please quote the invoice number in your payment reference.',
    invoicePrefix: 'INV',
    quotePrefix: 'QT',
    nextInvoiceSeq: 1,
    nextQuoteSeq: 1,
    accentColor: '#059669',
    template: 'studio',
    logoDataUrl: '',
    signatureDataUrl: '',
    signatureText: '',
    hideBranding: APP_CONFIG.freeForNow ? true : false,
  };
}

function createEmptyState(user = null) {
  const b = defaultBusiness();
  if (user) {
    b.ownerName = user.name || '';
    b.email = user.email || '';
    b.signatureText = user.name || '';
  }
  return {
    schemaVersion: 2,
    isDemoData: false,
    onboardingComplete: false,
    ui: { theme: 'light', pricingCurrency: 'INR', pricingCycle: 'annual' },
    business: b,
    clients: [],
    catalog: [],
    documents: [],
    expenses: [],
    recurring: [],
  };
}

function createSeedState(user = null) {
  const today = todayIso();
  const daysAgo = (n) => addDaysIso(today, -n);
  const daysAhead = (n) => addDaysIso(today, n);

  const clients = [
    {
      id: 'cl_kiran',
      name: 'Kiran Growth Digital Pvt Ltd',
      contactName: 'Rohan Mehta',
      email: 'finance@kirangrowth.example',
      phone: '+919820012345',
      address: 'Indiranagar 100ft Road, Bengaluru',
      shippingAddress: '',
      state: 'Karnataka',
      stateCode: '29',
      taxId: '29AABCK1234F1Z5',
      currency: 'INR',
      notes: 'Same-state GST (CGST 9% + SGST 9%)',
      createdAt: daysAgo(75),
    },
    {
      id: 'cl_mumbai',
      name: 'Verve Media Solutions',
      contactName: 'Ananya Deshmukh',
      email: 'accounts@vervemedia.example',
      phone: '+919811122334',
      address: 'Bandra Kurla Complex, Mumbai',
      shippingAddress: '',
      state: 'Maharashtra',
      stateCode: '27',
      taxId: '27AABCV5678G1Z9',
      currency: 'INR',
      notes: 'Inter-state GST (IGST 18%)',
      createdAt: daysAgo(52),
    },
    {
      id: 'cl_acme',
      name: 'Acme Studio Labs Inc.',
      contactName: 'Priya Nair',
      email: 'billing@acmestudio.example',
      phone: '+14155550142',
      address: '420 Market Street, Suite 300, San Francisco, CA',
      shippingAddress: '',
      state: '',
      stateCode: '',
      taxId: 'EIN 82-4491023',
      currency: 'USD',
      notes: 'Export of services (0% tax)',
      createdAt: daysAgo(35),
    },
  ];

  const catalog = [
    { id: 'cat_1', name: 'UI/UX & Website Design', description: 'Responsive design & Figma handoff', hsn: '998391', rate: 35000, unit: 'project', taxRate: 18, currency: 'INR' },
    { id: 'cat_2', name: 'Full-Stack Web Development', description: 'Custom web app & deployment', hsn: '998314', rate: 60000, unit: 'project', taxRate: 18, currency: 'INR' },
    { id: 'cat_3', name: 'Digital Marketing & SEO Retainer', description: 'Monthly ads, SEO & analytics reporting', hsn: '998361', rate: 25000, unit: 'month', taxRate: 18, currency: 'INR' },
    { id: 'cat_4', name: 'Photography / Video Editing Day', description: 'Production & color grading', hsn: '998386', rate: 12000, unit: 'day', taxRate: 18, currency: 'INR' },
  ];

  const documents = [
    {
      id: 'doc_201',
      type: 'invoice',
      number: 'INV-2026-001',
      poNumber: 'PO-KGD-88',
      clientId: 'cl_kiran',
      placeOfSupply: '29',
      issueDate: daysAgo(58),
      dueDate: daysAgo(44),
      status: 'paid',
      currency: 'INR',
      taxMode: 'gst_intra',
      taxLabel: 'GST',
      taxRate: 18,
      discountType: 'percent',
      discountValue: 0,
      template: 'studio',
      accentColor: '#059669',
      items: [
        { id: 'it_1', description: 'Website Redesign & Launch', hsn: '998391', qty: 1, rate: 40000, discountPct: 0, taxRate: '' },
        { id: 'it_2', description: 'Performance & SEO Setup', hsn: '998361', qty: 1, rate: 15000, discountPct: 0, taxRate: '' },
      ],
      payments: [{ id: 'pay_1', date: daysAgo(48), amount: 64900, method: 'UPI', note: 'UTR #6319204451' }],
      notes: 'Thank you for partnering with us! GST intra-state invoice (CGST 9% + SGST 9%).',
      terms: 'Net 14 days via UPI or NEFT/RTGS.',
      showUpiQr: true,
      showPayLink: false,
      payLink: '',
    },
    {
      id: 'doc_202',
      type: 'invoice',
      number: 'INV-2026-002',
      poNumber: 'VMS-Q4-12',
      clientId: 'cl_mumbai',
      placeOfSupply: '27',
      issueDate: daysAgo(29),
      dueDate: daysAgo(15),
      status: 'sent',
      currency: 'INR',
      taxMode: 'gst_inter',
      taxLabel: 'GST',
      taxRate: 18,
      discountType: 'percent',
      discountValue: 0,
      template: 'modern',
      accentColor: '#0284c7',
      items: [
        { id: 'it_3', description: 'Custom Analytics Dashboard Build', hsn: '998314', qty: 1, rate: 65000, discountPct: 0, taxRate: '' },
        { id: 'it_4', description: 'Staff Training Session', hsn: '999293', qty: 1, rate: 10000, discountPct: 0, taxRate: 18 },
      ],
      payments: [{ id: 'pay_2', date: daysAgo(24), amount: 30000, method: 'Bank Transfer', note: 'Advance deposit' }],
      notes: 'Inter-state supply from Karnataka to Maharashtra (IGST 18%).',
      terms: 'Balance due within 14 days.',
      showUpiQr: true,
      showPayLink: true,
      payLink: '',
    },
    {
      id: 'doc_203',
      type: 'invoice',
      number: 'INV-2026-003',
      poNumber: '',
      clientId: 'cl_kiran',
      placeOfSupply: '29',
      issueDate: daysAgo(6),
      dueDate: daysAhead(8),
      status: 'sent',
      currency: 'INR',
      taxMode: 'gst_intra',
      taxLabel: 'GST',
      taxRate: 18,
      discountType: 'percent',
      discountValue: 0,
      template: 'studio',
      accentColor: '#059669',
      items: [
        { id: 'it_5', description: 'Digital Marketing & SEO Retainer', hsn: '998361', qty: 1, rate: 25000, discountPct: 0, taxRate: 18 },
        { id: 'it_6', description: 'Printed Campaign Collateral', hsn: '4911', qty: 1, rate: 8000, discountPct: 0, taxRate: 12 },
      ],
      payments: [],
      notes: 'Mixed GST slabs (18% services + 12% print) calculated line by line.',
      terms: 'Net 14 days via UPI or NEFT.',
      showUpiQr: true,
      showPayLink: false,
      payLink: '',
    },
    {
      id: 'doc_204',
      type: 'quote',
      number: 'QT-2026-001',
      poNumber: '',
      clientId: 'cl_acme',
      placeOfSupply: '',
      issueDate: daysAgo(3),
      dueDate: daysAhead(27),
      status: 'sent',
      currency: 'USD',
      taxMode: 'none',
      taxLabel: 'Tax',
      taxRate: 0,
      discountType: 'percent',
      discountValue: 0,
      template: 'classic',
      accentColor: '#0f172a',
      items: [
        { id: 'it_7', description: 'Product Design & Frontend Sprint', hsn: '998314', qty: 1, rate: 2800, discountPct: 0, taxRate: '' },
      ],
      payments: [],
      notes: 'Zero-rated export of services quote. Valid for 30 days.',
      terms: '50% upfront, 50% upon delivery.',
      showUpiQr: false,
      showPayLink: false,
      payLink: '',
    },
  ];

  const expenses = [
    { id: 'exp_1', date: daysAgo(45), category: 'Software & SaaS', vendor: 'Figma / Adobe CC', amount: 4200, currency: 'INR', note: 'Monthly design software' },
    { id: 'exp_2', date: daysAgo(22), category: 'Office & Internet', vendor: 'Airtel Fiber + Coworking', amount: 6500, currency: 'INR', note: 'Studio internet & desk' },
    { id: 'exp_3', date: daysAgo(11), category: 'Contractors', vendor: 'Freelance Copywriter', amount: 9000, currency: 'INR', note: 'Landing page copy' },
  ];

  const recurring = [
    {
      id: 'rec_1',
      title: 'Kiran Monthly SEO Retainer',
      clientId: 'cl_kiran',
      interval: 'monthly',
      nextDate: daysAhead(12),
      currency: 'INR',
      taxMode: 'gst_intra',
      taxLabel: 'GST',
      taxRate: 18,
      items: [{ id: 'rit_1', description: 'Digital Marketing & SEO Retainer', hsn: '998361', qty: 1, rate: 25000, discountPct: 0, taxRate: 18 }],
      notes: 'Monthly retainer invoice (CGST 9% + SGST 9%).',
      active: true,
    },
  ];

  return {
    schemaVersion: 2,
    isDemoData: true,
    onboardingComplete: true,
    ui: { theme: 'light', pricingCurrency: 'INR', pricingCycle: 'annual' },
    business: {
      ...defaultBusiness(),
      name: 'CraftPixel Studio (Sample)',
      ownerName: user?.name || 'Aarav Sharma',
      email: user?.email || 'aarav@craftpixel.example',
      phone: '+91 98201 55432',
      address: 'HSR Layout, Sector 2',
      city: 'Bengaluru',
      state: 'Karnataka',
      stateCode: '29',
      country: 'India',
      gstRegistered: true,
      taxId: '29ABCDE1234F1Z5',
      pan: 'ABCDE1234F',
      showHsn: true,
      bankHolder: 'CraftPixel Studio',
      bankName: 'HDFC Bank',
      bankAccount: 'XXXX-XXXX-4821',
      bankIfscOrRouting: 'HDFC0001234',
      upiId: 'craftpixel@okaxis',
      signatureText: user?.name || 'Aarav Sharma',
      nextInvoiceSeq: 4,
      nextQuoteSeq: 2,
    },
    clients,
    catalog,
    documents,
    expenses,
    recurring,
  };
}

function normalizeState(parsed) {
  const base = createEmptyState();
  return {
    ...base,
    ...parsed,
    ui: { ...base.ui, ...(parsed.ui || {}) },
    business: { ...defaultBusiness(), ...(parsed.business || {}) },
    clients: Array.isArray(parsed.clients) ? parsed.clients : [],
    catalog: Array.isArray(parsed.catalog) ? parsed.catalog : [],
    documents: Array.isArray(parsed.documents) ? parsed.documents : [],
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    recurring: Array.isArray(parsed.recurring) ? parsed.recurring : [],
  };
}

function loadStateForUser(user = null) {
  if (typeof localStorage === 'undefined') return createEmptyState(user);
  try {
    const raw = localStorage.getItem(storageKeyForUser(user?.uid || null));
    if (!raw) return createEmptyState(user);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyState(user);
    return normalizeState(parsed);
  } catch {
    return createEmptyState(user);
  }
}

let state = createEmptyState(null);
const listeners = new Set();

function persist() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(storageKeyForUser(), JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function notify() {
  for (const fn of listeners) fn(state);
}

/**
 * Switches active workspace to the logged-in user's isolated localStorage bucket.
 */
function setActiveUser(user) {
  activeUserId = user?.uid || null;
  state = loadStateForUser(user);
  notify();
}

function getState() {
  return state;
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function updateState(mutator) {
  mutator(state);
  persist();
  notify();
}

function replaceState(nextState) {
  state = normalizeState(nextState);
  persist();
  notify();
}

function generateNextNumber(type = 'invoice') {
  const b = state.business;
  const year = new Date().getFullYear();
  if (type === 'quote') {
    const prefix = (b.quotePrefix || 'QT').toUpperCase();
    const seq = Math.max(1, Number(b.nextQuoteSeq) || 1);
    return `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
  }
  const prefix = (b.invoicePrefix || 'INV').toUpperCase();
  const seq = Math.max(1, Number(b.nextInvoiceSeq) || 1);
  return `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
}

function bumpSequence(type = 'invoice') {
  if (type === 'quote') {
    state.business.nextQuoteSeq = Math.max(1, Number(state.business.nextQuoteSeq) || 1) + 1;
  } else {
    state.business.nextInvoiceSeq = Math.max(1, Number(state.business.nextInvoiceSeq) || 1) + 1;
  }
}

function getClientById(clientId) {
  return state.clients.find((c) => c.id === clientId) || null;
}

function getDocumentById(docId) {
  return state.documents.find((d) => d.id === docId) || null;
}

function countDocsInCurrentMonth(docs = state.documents) {
  const curMonth = monthKey(todayIso());
  return docs.filter((d) => monthKey(d.issueDate || d.createdAt) === curMonth).length;
}

function saveDocument(docData, isNew = false) {
  updateState((s) => {
    const clean = {
      ...docData,
      id: docData.id || uid('doc'),
      updatedAt: todayIso(),
    };
    if (isNew) {
      clean.createdAt = todayIso();
      s.documents.unshift(clean);
      bumpSequence(clean.type);
    } else {
      const idx = s.documents.findIndex((d) => d.id === clean.id);
      if (idx >= 0) {
        s.documents[idx] = { ...s.documents[idx], ...clean };
      } else {
        clean.createdAt = todayIso();
        s.documents.unshift(clean);
      }
    }
  });
}

function convertQuoteToInvoice(quoteId) {
  const quote = getDocumentById(quoteId);
  if (!quote || quote.type !== 'quote') return null;
  const newInvId = uid('doc');
  updateState((s) => {
    const number = generateNextNumber('invoice');
    const dueDays = Math.max(0, Number(s.business.defaultTermsDays) || 14);
    const inv = {
      ...JSON.parse(JSON.stringify(quote)),
      id: newInvId,
      type: 'invoice',
      number,
      issueDate: todayIso(),
      dueDate: addDaysIso(todayIso(), dueDays),
      status: 'sent',
      payments: [],
      convertedFrom: quote.number,
      createdAt: todayIso(),
      updatedAt: todayIso(),
    };
    s.documents.unshift(inv);
    bumpSequence('invoice');
    const qRef = s.documents.find((d) => d.id === quoteId);
    if (qRef) qRef.status = 'accepted';
  });
  return newInvId;
}

function loadSampleData(user = null) {
  replaceState(createSeedState(user));
}

function clearAllData(user = null) {
  replaceState(createEmptyState(user));
}

function exportJsonBackup() {
  return JSON.stringify(
    {
      app: APP_CONFIG.brandName,
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2,
  );
}

function importJsonBackup(jsonText) {
  const parsed = JSON.parse(jsonText);
  const incoming = parsed?.state && typeof parsed.state === 'object' ? parsed.state : parsed;
  if (!incoming || !Array.isArray(incoming.documents) || !Array.isArray(incoming.clients)) {
    throw new Error('Invalid backup file format. Expected BillCraft JSON export.');
  }
  replaceState(incoming);
}

Object.defineProperty(__exp, "STORAGE_KEY", { get: () => BASE_STORAGE_KEY, enumerable: true });
Object.defineProperty(__exp, "LICENSE_KEY", { get: () => LICENSE_KEY, enumerable: true });
Object.defineProperty(__exp, "defaultBusiness", { get: () => defaultBusiness, enumerable: true });
Object.defineProperty(__exp, "createEmptyState", { get: () => createEmptyState, enumerable: true });
Object.defineProperty(__exp, "createSeedState", { get: () => createSeedState, enumerable: true });
Object.defineProperty(__exp, "setActiveUser", { get: () => setActiveUser, enumerable: true });
Object.defineProperty(__exp, "getState", { get: () => getState, enumerable: true });
Object.defineProperty(__exp, "subscribe", { get: () => subscribe, enumerable: true });
Object.defineProperty(__exp, "updateState", { get: () => updateState, enumerable: true });
Object.defineProperty(__exp, "replaceState", { get: () => replaceState, enumerable: true });
Object.defineProperty(__exp, "generateNextNumber", { get: () => generateNextNumber, enumerable: true });
Object.defineProperty(__exp, "bumpSequence", { get: () => bumpSequence, enumerable: true });
Object.defineProperty(__exp, "getClientById", { get: () => getClientById, enumerable: true });
Object.defineProperty(__exp, "getDocumentById", { get: () => getDocumentById, enumerable: true });
Object.defineProperty(__exp, "countDocsInCurrentMonth", { get: () => countDocsInCurrentMonth, enumerable: true });
Object.defineProperty(__exp, "saveDocument", { get: () => saveDocument, enumerable: true });
Object.defineProperty(__exp, "convertQuoteToInvoice", { get: () => convertQuoteToInvoice, enumerable: true });
Object.defineProperty(__exp, "loadSampleData", { get: () => loadSampleData, enumerable: true });
Object.defineProperty(__exp, "clearAllData", { get: () => clearAllData, enumerable: true });
Object.defineProperty(__exp, "exportJsonBackup", { get: () => exportJsonBackup, enumerable: true });
Object.defineProperty(__exp, "importJsonBackup", { get: () => importJsonBackup, enumerable: true });

  };
  __mods["src/views/auth.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { createOrOpenLocalProfile, getAuthMode, isFirebaseConfigured, listLocalAccounts, sendPasswordReset, signInWithEmail, signInWithGoogle, signUpWithEmail } = __req("src/lib/auth.js");
const { esc } = __req("src/lib/format.js");
const { googleIcon, icon } = __req("src/lib/icons.js");
let authTab = 'signup'; // 'signup' | 'signin'
let showPass = false;
let errorMsg = '';
let infoMsg = '';
let showLocalGoogleForm = false;

function renderAuthView(params) {
  const mode = getAuthMode();
  const firebaseReady = isFirebaseConfigured();
  const next = params?.get('next') || '/setup';
  const existingAccounts = mode === 'local' ? listLocalAccounts() : [];

  return `
    <div class="bc-auth-page">
      <div class="bc-auth-left">
        <a href="#/" class="bc-brand bc-auth-brand">
          <span class="bc-brand-icon">${icon('logo', 20)}</span>
          <span>${esc(APP_CONFIG.brandName)}</span>
        </a>
        <div class="bc-auth-pitch">
          <span class="bc-hero-pill">${icon('sparkle', 14)} 100% Free · INR & India GST Ready</span>
          <h1>Create GST invoices your clients trust & pay fast.</h1>
          <p>Sign in once, enter your company & GST details in our 60-second guided setup, and start generating clean A4 PDFs with scannable UPI QR codes.</p>
          <ul class="bc-auth-checks">
            <li>${icon('checkCircle', 16)} Auto CGST + SGST vs IGST based on client state</li>
            <li>${icon('checkCircle', 16)} Live GSTIN validation & HSN/SAC codes</li>
            <li>${icon('checkCircle', 16)} Real scannable UPI QR & WhatsApp reminders</li>
            <li>${icon('checkCircle', 16)} GST Register report, Client Statements & Catalog</li>
          </ul>
        </div>
        <div class="bc-auth-footnote">
          ${icon('shield', 15)}
          <span>${firebaseReady ? 'Secured with Google & Firebase Cloud Auth.' : 'Local mode active: passwords are salted & hashed with Web Crypto PBKDF2-SHA256 inside your browser. Connect Firebase anytime (see AUTH_SETUP.md) for live cloud Google login.'}</span>
        </div>
      </div>

      <div class="bc-auth-right">
        <div class="bc-auth-card">
          <div class="bc-auth-head">
            <h2>${authTab === 'signup' ? 'Create your free profile' : 'Welcome back'}</h2>
            <p>${authTab === 'signup' ? 'Next step: enter your company & GST details to make your first invoice.' : 'Sign in to access your saved invoices, clients, and GST reports.'}</p>
          </div>

          <button type="button" class="bc-google-btn" id="auth-google-btn">
            ${googleIcon(18)}
            <span>${authTab === 'signup' ? 'Create profile with Google' : 'Continue with Google'}</span>
          </button>

          ${
            !firebaseReady && showLocalGoogleForm
              ? `<form class="bc-local-google-box" id="local-google-form">
                  <div class="bc-text-xs bc-warn-note">
                    ${icon('alert', 13)} Live Google OAuth is not connected yet (add Firebase keys in <code>src/config/pricing.js</code>, see <code>AUTH_SETUP.md</code>). Create a <strong>local offline profile</strong> below to test the exact profile & wizard flow now:
                  </div>
                  <label class="bc-field"><span>Full Name *</span><input type="text" name="name" class="bc-input" required placeholder="e.g. Rohan Sharma" /></label>
                  <label class="bc-field"><span>Email *</span><input type="email" name="email" class="bc-input" required placeholder="you@gmail.com" /></label>
                  <button type="submit" class="bc-btn bc-btn-primary bc-btn-block">Create Local Profile & Continue</button>
                </form>`
              : ''
          }

          <div class="bc-divider"><span>or use email & password</span></div>

          <div class="bc-seg bc-seg-full" style="margin-bottom:14px;">
            <button type="button" class="bc-seg-btn ${authTab === 'signup' ? 'active' : ''}" data-auth-tab="signup">Create Account</button>
            <button type="button" class="bc-seg-btn ${authTab === 'signin' ? 'active' : ''}" data-auth-tab="signin">Sign In</button>
          </div>

          ${errorMsg ? `<div class="bc-auth-alert bc-auth-error">${icon('alert', 15)} <span>${esc(errorMsg)}</span></div>` : ''}
          ${infoMsg ? `<div class="bc-auth-alert bc-auth-info">${icon('checkCircle', 15)} <span>${esc(infoMsg)}</span></div>` : ''}

          <form class="bc-form-stack" id="auth-email-form" data-next="${esc(next)}">
            ${
              authTab === 'signup'
                ? `<label class="bc-field">
                    <span>Your Full Name *</span>
                    <input type="text" name="name" class="bc-input" required placeholder="e.g. Priya Verma" autocomplete="name" />
                  </label>`
                : ''
            }
            <label class="bc-field">
              <span>Email Address *</span>
              <input type="email" name="email" class="bc-input" required placeholder="you@company.com" autocomplete="email" />
            </label>
            <label class="bc-field">
              <span>Password *</span>
              <div class="bc-pass-wrap">
                <input type="${showPass ? 'text' : 'password'}" name="password" class="bc-input" required minlength="6" placeholder="${authTab === 'signup' ? 'Min 6 characters' : 'Enter password'}" autocomplete="${authTab === 'signup' ? 'new-password' : 'current-password'}" />
                <button type="button" class="bc-pass-eye" id="toggle-pass-btn" aria-label="Show password">${icon(showPass ? 'eyeOff' : 'eye', 16)}</button>
              </div>
            </label>
            ${
              authTab === 'signin'
                ? `<div class="bc-right"><button type="button" class="bc-link-btn bc-text-xs" id="forgot-pass-btn">Forgot password?</button></div>`
                : ''
            }
            <button type="submit" class="bc-btn bc-btn-primary bc-btn-lg bc-btn-block">
              ${authTab === 'signup' ? 'Create Account & Setup Business' : 'Sign In'} ${icon('arrowRight', 15)}
            </button>
          </form>

          ${
            existingAccounts.length
              ? `<div class="bc-saved-accts">
                  <div class="bc-text-xs bc-text-muted">Saved local profiles on this browser:</div>
                  <div class="bc-acct-chips">
                    ${existingAccounts
                      .map((a) => `<span class="bc-chip">${esc(a.name)} · ${esc(a.email)} (${a.provider === 'local_email' ? 'Email' : 'Profile'})</span>`)
                      .join('')}
                  </div>
                </div>`
              : ''
          }
        </div>
      </div>
    </div>
  `;
}

function bindAuthEvents(root, ctx, params) {
  const next = params?.get('next') || '/setup';

  root.querySelectorAll('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      authTab = btn.dataset.authTab;
      errorMsg = '';
      infoMsg = '';
      ctx.rerender();
    });
  });

  root.querySelector('#toggle-pass-btn')?.addEventListener('click', () => {
    showPass = !showPass;
    const input = root.querySelector('input[name="password"]');
    if (input) input.type = showPass ? 'text' : 'password';
    const btn = root.querySelector('#toggle-pass-btn');
    if (btn) btn.innerHTML = icon(showPass ? 'eyeOff' : 'eye', 16);
  });

  root.querySelector('#auth-google-btn')?.addEventListener('click', async () => {
    errorMsg = '';
    infoMsg = '';
    const res = await signInWithGoogle();
    if (res.ok) {
      if (res.isNew) {
        if (res.welcomeSent) {
          ctx.toast(`Welcome to ${APP_CONFIG.brandName}, ${res.user.name}! Welcome email sent to ${res.user.email}.`, 'success');
        } else if (res.welcomeError) {
          ctx.toast(`Welcome, ${res.user.name}! Welcome email failed: ${res.welcomeError}`, 'warning');
        } else {
          ctx.toast(`Welcome to ${APP_CONFIG.brandName}, ${res.user.name}!`, 'success');
        }
      } else {
        ctx.toast(`Welcome back, ${res.user.name}!`, 'success');
      }
      ctx.onAuthSuccess(res.user, res.isNew, next);
      return;
    }
    if (res.needsConfig) {
      showLocalGoogleForm = !showLocalGoogleForm;
      ctx.rerender();
      return;
    }
    errorMsg = res.message || 'Google sign-in failed.';
    ctx.rerender();
  });

  root.querySelector('#local-google-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const res = createOrOpenLocalProfile({ name: f.name.value, email: f.email.value });
    if (!res.ok) {
      errorMsg = res.message;
      ctx.rerender();
      return;
    }
    showLocalGoogleForm = false;
    ctx.toast(`Welcome, ${res.user.name}! (Local profile)`, 'success');
    ctx.onAuthSuccess(res.user, res.isNew, next);
  });

  root.querySelector('#auth-email-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMsg = '';
    infoMsg = '';
    const f = e.target;
    const email = f.email.value;
    const password = f.password.value;
    const res =
      authTab === 'signup'
        ? await signUpWithEmail({ name: f.name.value, email, password })
        : await signInWithEmail({ email, password });

    if (!res.ok) {
      errorMsg = res.message;
      ctx.rerender();
      return;
    }
    if (authTab === 'signup') {
      if (res.user.provider === 'firebase_email') {
        if (res.welcomeSent && res.verificationSent) {
          ctx.toast(`Welcome, ${res.user.name}! Welcome & verification emails sent to ${res.user.email}.`, 'success');
        } else if (res.welcomeError) {
          ctx.toast(`Account created! Welcome email failed: ${res.welcomeError}`, 'warning');
        } else if (res.verificationSent) {
          ctx.toast(`Welcome, ${res.user.name}! Verification email sent to ${res.user.email}.`, 'success');
        } else if (res.welcomeSent) {
          ctx.toast(`Welcome, ${res.user.name}! Welcome email sent — resend the verification link from Settings or the banner.`, 'warning');
        } else {
          ctx.toast(`Welcome, ${res.user.name}! Account created — resend the verification email from Settings or the banner.`, 'warning');
        }
      } else {
        ctx.toast(`Account created! Let's set up your business.`, 'success');
      }
    } else if (res.user.provider === 'firebase_email' && res.user.emailVerified === false) {
      ctx.toast(`Welcome back, ${res.user.name}! Please verify your email from the top banner.`, 'info');
    } else {
      ctx.toast(`Welcome back, ${res.user.name}!`, 'success');
    }
    ctx.onAuthSuccess(res.user, res.isNew, next);
  });

  root.querySelector('#forgot-pass-btn')?.addEventListener('click', async () => {
    const email = root.querySelector('input[name="email"]')?.value || '';
    const res = await sendPasswordReset(email);
    if (res.ok) {
      infoMsg = res.message;
      errorMsg = '';
    } else {
      errorMsg = res.message;
      infoMsg = '';
    }
    ctx.rerender();
  });
}

Object.defineProperty(__exp, "renderAuthView", { get: () => renderAuthView, enumerable: true });
Object.defineProperty(__exp, "bindAuthEvents", { get: () => bindAuthEvents, enumerable: true });

  };
  __mods["src/views/builder.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { addDaysIso, computeDocumentTotals, esc, formatDate, formatMoney, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { COMMON_SAC_CODES, INDIAN_STATES, resolveGstMode } = __req("src/lib/india.js");
const { generateNextNumber, getClientById, getDocumentById, saveDocument } = __req("src/lib/store.js");
const { INVOICE_TEMPLATES, renderDocumentHtml } = __req("src/lib/templates.js");
let draft = null;
let draftIsNew = true;
let draftKey = '';

function makeNewDraft(state, type = 'invoice', clientId = '') {
  const b = state.business;
  const dueDays = Math.max(0, Number(b.defaultTermsDays) || 14);
  const client = clientId ? getClientById(clientId) : state.clients[0] || null;
  const currency = client?.currency || b.defaultCurrency || 'INR';
  const pos = client?.stateCode || b.stateCode || '';
  const taxMode = resolveGstMode({ business: b, client, placeOfSupply: pos });

  return {
    id: uid('doc'),
    type: type === 'quote' ? 'quote' : 'invoice',
    number: generateNextNumber(type === 'quote' ? 'quote' : 'invoice'),
    poNumber: '',
    clientId: client?.id || '',
    placeOfSupply: pos,
    issueDate: todayIso(),
    dueDate: addDaysIso(todayIso(), type === 'quote' ? 30 : dueDays),
    status: 'draft',
    currency,
    taxMode,
    taxLabel: b.defaultTaxLabel || 'GST',
    taxRate: taxMode === 'none' ? 0 : Number(b.defaultTaxRate ?? 18),
    discountType: 'percent',
    discountValue: 0,
    template: b.template || 'studio',
    accentColor: b.accentColor || '#059669',
    items: [
      { id: uid('it'), description: '', hsn: b.defaultHsn || '', qty: 1, rate: 0, discountPct: 0, taxRate: '' },
    ],
    payments: [],
    notes: b.defaultNotes || '',
    terms: type === 'quote' ? 'Quote valid for 30 days.' : dueDays === 0 ? 'Due on receipt.' : `Net ${dueDays} days.`,
    showUpiQr: Boolean(currency === 'INR' && b.upiId),
    showPayLink: Boolean(b.paymentLink),
    payLink: b.paymentLink || '',
  };
}

function initBuilderDraft(state, queryParams) {
  const id = queryParams.get('id') || '';
  const type = queryParams.get('type') || 'invoice';
  const clientId = queryParams.get('clientId') || '';
  const key = `${id}|${type}|${clientId}`;

  if (draft && draftKey === key) return;
  draftKey = key;

  if (id) {
    const existing = getDocumentById(id);
    if (existing) {
      draft = JSON.parse(JSON.stringify(existing));
      draftIsNew = false;
      return;
    }
  }
  draft = makeNewDraft(state, type, clientId);
  draftIsNew = true;
}

function renderBuilderView(state, queryParams) {
  initBuilderDraft(state, queryParams);
  const client = getClientById(draft.clientId);
  const isQuote = draft.type === 'quote';
  const isGst = draft.taxMode === 'gst_intra' || draft.taxMode === 'gst_inter';
  const statusOpts = isQuote
    ? ['draft', 'sent', 'accepted', 'declined']
    : ['draft', 'sent', 'partial', 'paid', 'void'];
  const totals = computeDocumentTotals(draft);

  return `
    <div class="bc-page bc-builder-page">
      <div class="bc-page-head bc-no-print">
        <div class="bc-builder-title-wrap">
          <a href="#/documents" class="bc-icon-btn" title="Back to Documents">${icon('arrowLeft', 18)}</a>
          <div>
            <h1 class="bc-page-title">${draftIsNew ? (isQuote ? 'New Quote' : 'New Tax Invoice') : `Edit ${esc(draft.number)}`}</h1>
            <p class="bc-page-sub">Live A4 PDF preview updates as you type.</p>
          </div>
        </div>
        <div class="bc-head-actions">
          ${!draftIsNew ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="builder-remind">${icon('message', 15)} Share</button>` : ''}
          <button type="button" class="bc-btn bc-btn-secondary" data-action="builder-print">${icon('printer', 15)} Save / Print PDF</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="builder-save">${icon('check', 15)} ${draftIsNew ? 'Save Document' : 'Save Changes'}</button>
        </div>
      </div>

      <div class="bc-builder-split">
        <div class="bc-builder-form bc-no-print">
          <div class="bc-card bc-form-card">
            <div class="bc-seg bc-seg-full">
              <button type="button" class="bc-seg-btn ${draft.type === 'invoice' ? 'active' : ''}" data-action="set-doc-type" data-value="invoice">Tax Invoice</button>
              <button type="button" class="bc-seg-btn ${draft.type === 'quote' ? 'active' : ''}" data-action="set-doc-type" data-value="quote">Quote / Estimate</button>
            </div>

            <div class="bc-field-row">
              <label class="bc-field"><span>Document #</span><input type="text" class="bc-input" data-bind="number" value="${esc(draft.number)}" /></label>
              <label class="bc-field"><span>PO / Ref #</span><input type="text" class="bc-input" data-bind="poNumber" value="${esc(draft.poNumber || '')}" placeholder="Optional" /></label>
              <label class="bc-field">
                <span>Status</span>
                <select class="bc-input" data-bind="status">
                  ${statusOpts.map((s) => `<option value="${s}" ${draft.status === s ? 'selected' : ''}>${s.charAt(0).toUpperCase() + s.slice(1)}</option>`).join('')}
                </select>
              </label>
            </div>

            <div class="bc-field-row">
              <label class="bc-field bc-field-full">
                <span>Client</span>
                <div class="bc-inline-group">
                  <select class="bc-input" data-bind="clientId">
                    <option value="">— Select client —</option>
                    ${state.clients.map((c) => `<option value="${esc(c.id)}" ${draft.clientId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
                  </select>
                  <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm bc-shrink-0" data-action="quick-add-client" title="Add client">${icon('plus', 14)}</button>
                </div>
              </label>
            </div>

            <div class="bc-field-row">
              <label class="bc-field">
                <span>Currency</span>
                <select class="bc-input" data-bind="currency">
                  ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${draft.currency === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}
                </select>
              </label>
              <label class="bc-field"><span>Issue Date</span><input type="date" class="bc-input" data-bind="issueDate" value="${esc(draft.issueDate)}" /></label>
              <label class="bc-field"><span>${isQuote ? 'Valid Until' : 'Due Date'}</span><input type="date" class="bc-input" data-bind="dueDate" value="${esc(draft.dueDate)}" /></label>
            </div>

            ${
              isGst
                ? `<div class="bc-field-row">
                    <label class="bc-field">
                      <span>Place of Supply</span>
                      <select class="bc-input" data-bind="placeOfSupply">
                        <option value="">— Auto —</option>
                        ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${draft.placeOfSupply === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
                      </select>
                    </label>
                  </div>`
                : ''
            }
          </div>

          <div class="bc-card bc-form-card">
            <div class="bc-card-head">
              <h3>Line Items</h3>
              <div class="bc-inline-group">
                ${state.catalog.length ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="open-catalog-picker">${icon('catalog', 14)} From Catalog</button>` : ''}
                <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-action="add-item">${icon('plus', 14)} Add Item</button>
              </div>
            </div>
            <div class="bc-items-editor">
              ${draft.items
                .map((it, idx) => {
                  const computed = totals.items[idx];
                  return `
                  <div class="bc-item-row" data-idx="${idx}">
                    <div class="bc-item-head">
                      <input type="text" class="bc-input bc-item-desc" placeholder="Service or product description" data-item-field="description" data-idx="${idx}" value="${esc(it.description)}" />
                      <span class="bc-item-total-pill" data-item-total="${idx}" title="Line amount">${esc(formatMoney(computed?.net ?? 0, draft.currency))}</span>
                      <button type="button" class="bc-icon-btn bc-danger-icon bc-shrink-0" data-action="remove-item" data-idx="${idx}" title="Remove item">${icon('trash', 14)}</button>
                    </div>
                    <div class="bc-item-grid">
                      <label class="bc-mini-field bc-mini-rate"><span>Rate (${esc(draft.currency)})</span><input type="number" step="0.01" min="0" class="bc-input bc-num-input" data-item-field="rate" data-idx="${idx}" value="${esc(it.rate)}" /></label>
                      <label class="bc-mini-field"><span>Qty</span><input type="number" step="0.01" min="0" class="bc-input bc-num-input" data-item-field="qty" data-idx="${idx}" value="${esc(it.qty)}" /></label>
                      ${
                        state.business.showHsn !== false
                          ? `<label class="bc-mini-field"><span>HSN / SAC</span><input type="text" list="b-sac-list" class="bc-input" data-item-field="hsn" data-idx="${idx}" value="${esc(it.hsn || '')}" placeholder="998314" /></label>`
                          : ''
                      }
                      <label class="bc-mini-field"><span>Disc %</span><input type="number" step="0.1" min="0" max="100" class="bc-input bc-num-input" data-item-field="discountPct" data-idx="${idx}" value="${esc(it.discountPct || 0)}" /></label>
                      ${
                        draft.taxMode !== 'none'
                          ? `<label class="bc-mini-field"><span>GST %</span>
                              <select class="bc-input" data-item-field="taxRate" data-idx="${idx}">
                                <option value="" ${it.taxRate === '' || it.taxRate == null ? 'selected' : ''}>Def (${esc(draft.taxRate)}%)</option>
                                ${APP_CONFIG.gstSlabs.map((slab) => `<option value="${slab}" ${it.taxRate !== '' && it.taxRate != null && Number(it.taxRate) === slab ? 'selected' : ''}>${slab}%</option>`).join('')}
                              </select>
                            </label>`
                          : ''
                      }
                    </div>
                  </div>`;
                })
                .join('')}
            </div>
            <datalist id="b-sac-list">${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}</datalist>
          </div>

          <div class="bc-card bc-form-card">
            <h3>Taxes, Discount & Payment QR</h3>
            <div class="bc-field-row">
              <label class="bc-field bc-field-grow">
                <span>Tax Mode</span>
                <select class="bc-input" data-bind="taxMode">
                  <option value="gst_intra" ${draft.taxMode === 'gst_intra' ? 'selected' : ''}>India GST (CGST + SGST)</option>
                  <option value="gst_inter" ${draft.taxMode === 'gst_inter' ? 'selected' : ''}>India IGST (Inter-state)</option>
                  <option value="flat" ${draft.taxMode === 'flat' ? 'selected' : ''}>Flat Tax / VAT</option>
                  <option value="none" ${draft.taxMode === 'none' ? 'selected' : ''}>No Tax / Export (0%)</option>
                </select>
              </label>
              <label class="bc-field">
                <span>Default Rate (%)</span>
                <input type="number" step="0.1" min="0" max="100" class="bc-input" data-bind="taxRate" value="${esc(draft.taxRate)}" ${draft.taxMode === 'none' ? 'disabled' : ''} />
              </label>
            </div>
            <div class="bc-field-row">
              <label class="bc-field">
                <span>Overall Discount</span>
                <select class="bc-input" data-bind="discountType">
                  <option value="percent" ${draft.discountType === 'percent' ? 'selected' : ''}>Percent (%)</option>
                  <option value="fixed" ${draft.discountType === 'fixed' ? 'selected' : ''}>Fixed (${esc(draft.currency)})</option>
                </select>
              </label>
              <label class="bc-field"><span>Discount Value</span><input type="number" step="0.01" min="0" class="bc-input" data-bind="discountValue" value="${esc(draft.discountValue || 0)}" /></label>
            </div>
            <label class="bc-field"><span>Online Payment Link (optional)</span><input type="url" class="bc-input" data-bind="payLink" placeholder="https://razorpay.me/..." value="${esc(draft.payLink || '')}" /></label>
            <div class="bc-check-row">
              <label class="bc-check"><input type="checkbox" data-bind-check="showUpiQr" ${draft.showUpiQr ? 'checked' : ''} /><span>Embed UPI QR code ${state.business.upiId ? `(${esc(state.business.upiId)})` : '(set UPI ID in Settings)'}</span></label>
              <label class="bc-check"><input type="checkbox" data-bind-check="showPayLink" ${draft.showPayLink ? 'checked' : ''} /><span>Show clickable Pay Link & QR</span></label>
            </div>
          </div>

          ${
            !isQuote && (draft.payments?.length || !draftIsNew)
              ? `<div class="bc-card bc-form-card">
                  <div class="bc-card-head">
                    <h3>Payments Recorded</h3>
                    <span class="bc-text-xs bc-text-muted">Balance: <strong>${esc(formatMoney(totals.balanceDue, draft.currency))}</strong></span>
                  </div>
                  ${
                    draft.payments?.length
                      ? `<div class="bc-pay-history">
                          ${draft.payments
                            .map(
                              (p, idx) => `<div class="bc-pay-hist-row">
                                <span>${esc(formatDate(p.date))} · <strong>${esc(formatMoney(p.amount, draft.currency))}</strong> · ${esc(p.method)}${p.note ? ' (' + esc(p.note) + ')' : ''}</span>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="remove-payment" data-idx="${idx}" title="Remove payment">${icon('trash', 13)}</button>
                              </div>`,
                            )
                            .join('')}
                        </div>`
                      : '<p class="bc-text-xs bc-text-muted" style="margin:0;">No payments logged yet.</p>'
                  }
                  <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-action="quick-add-payment">${icon('plus', 13)} Record Payment / Advance</button>
                </div>`
              : ''
          }

          <div class="bc-card bc-form-card">
            <h3>Design & Notes</h3>
            <div class="bc-field">
              <span>Invoice Style (${INVOICE_TEMPLATES.length} templates)</span>
              <div class="bc-tpl-grid">
                ${INVOICE_TEMPLATES.map(
                  (tpl) => `<button type="button" class="bc-tpl-card ${draft.template === tpl.id ? 'active' : ''}" data-action="set-template" data-value="${tpl.id}">
                    <span class="bc-tpl-mini bc-tpl-mini-${tpl.id}" style="--t-accent:${esc(draft.accentColor)}"><i></i><b></b></span>
                    <span class="bc-tpl-name">${esc(tpl.name)}</span>
                  </button>`,
                ).join('')}
              </div>
            </div>
            <div class="bc-field">
              <span>Accent Color</span>
              <div class="bc-swatches">
                ${APP_CONFIG.accentColors.map((c) => `<button type="button" class="bc-swatch ${draft.accentColor === c.value ? 'active' : ''}" style="background:${c.value}" title="${esc(c.name)}" data-action="set-accent" data-value="${c.value}"></button>`).join('')}
              </div>
            </div>
            <label class="bc-field"><span>Notes</span><textarea rows="2" class="bc-input" data-bind="notes">${esc(draft.notes || '')}</textarea></label>
            <label class="bc-field"><span>Terms</span><textarea rows="2" class="bc-input" data-bind="terms">${esc(draft.terms || '')}</textarea></label>
          </div>
        </div>

        <div class="bc-builder-preview-pane">
          <div class="bc-preview-sticky" id="live-doc-preview">
            ${renderDocumentHtml(draft, client, state.business)}
          </div>
        </div>
      </div>
    </div>
  `;
}

function refreshPreview(state) {
  const el = document.getElementById('live-doc-preview');
  if (!el || !draft) return;
  const client = getClientById(draft.clientId);
  el.innerHTML = renderDocumentHtml(draft, client, state.business);
  const totals = computeDocumentTotals(draft);
  totals.items.forEach((computed, idx) => {
    const pill = document.querySelector(`[data-item-total="${idx}"]`);
    if (pill) pill.textContent = formatMoney(computed?.net ?? 0, draft.currency);
  });
}

function printWithFilename(client) {
  const orig = document.title;
  const safeNum = String(draft?.number || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeClient = String(client?.name || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
  document.title = safeClient ? `${safeNum}_${safeClient}` : safeNum;
  window.print();
  setTimeout(() => {
    document.title = orig;
  }, 500);
}

function openCatalogPickerModal(ctx) {
  const items = ctx.getState().catalog;
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Insert from Catalog">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">Insert from Catalog</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          ${items
            .map(
              (it) => `<button type="button" class="bc-picker-row" data-pick-cat="${esc(it.id)}">
                <div><strong>${esc(it.name)}</strong><div class="bc-text-xs bc-text-muted">${esc(it.description || '')} ${it.hsn ? '· SAC ' + esc(it.hsn) : ''} · GST ${esc(it.taxRate ?? 18)}%</div></div>
                <strong>${esc(formatMoney(it.rate, it.currency || 'INR'))}</strong>
              </button>`,
            )
            .join('')}
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelectorAll('[data-pick-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cat = items.find((i) => i.id === btn.dataset.pickCat);
      if (cat) {
        const blankFirst = draft.items.length === 1 && !draft.items[0].description && !draft.items[0].rate;
        const nextRow = {
          id: uid('it'),
          description: cat.description ? `${cat.name} — ${cat.description}` : cat.name,
          hsn: cat.hsn || '',
          qty: 1,
          rate: Number(cat.rate) || 0,
          discountPct: 0,
          taxRate: cat.taxRate ?? '',
        };
        if (blankFirst) draft.items[0] = nextRow;
        else draft.items.push(nextRow);
      }
      host.innerHTML = '';
      ctx.rerender();
    });
  });
}

function openAfterSaveModal(docId, client, ctx) {
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Invoice Saved">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${icon('checkCircle', 20)} ${esc(draft.number)} Saved!</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <p class="bc-text-muted bc-text-sm" style="margin:0;">What would you like to do next?</p>
          <button type="button" class="bc-btn bc-btn-primary bc-btn-block" id="as-print-btn">${icon('printer', 15)} Download / Print A4 PDF</button>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="as-share-btn">${icon('message', 15)} Send via WhatsApp / Email</button>
          <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" data-modal-close>Keep Editing</button>
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#as-print-btn')?.addEventListener('click', () => {
    host.innerHTML = '';
    printWithFilename(client);
  });
  host.querySelector('#as-share-btn')?.addEventListener('click', () => {
    host.innerHTML = '';
    ctx.openReminderModal(docId);
  });
}

function bindBuilderEvents(root, ctx) {
  root.querySelectorAll('[data-bind]').forEach((el) => {
    const field = el.dataset.bind;
    const handler = () => {
      let val = el.value;
      if (['taxRate', 'discountValue'].includes(field)) val = val === '' ? 0 : Number(val);
      draft[field] = val;
      if (field === 'clientId') {
        const cl = getClientById(val);
        if (cl) {
          if (cl.currency) draft.currency = cl.currency;
          if (cl.stateCode) draft.placeOfSupply = cl.stateCode;
          draft.taxMode = resolveGstMode({ business: ctx.getState().business, client: cl, placeOfSupply: draft.placeOfSupply });
          draft.showUpiQr = Boolean(draft.currency === 'INR' && ctx.getState().business.upiId);
        }
        ctx.rerender();
        return;
      }
      if (field === 'placeOfSupply') {
        const cl = getClientById(draft.clientId);
        draft.taxMode = resolveGstMode({ business: ctx.getState().business, client: cl, placeOfSupply: val });
        ctx.rerender();
        return;
      }
      if (field === 'taxMode' || field === 'discountType' || field === 'taxRate') {
        ctx.rerender();
        return;
      }
      refreshPreview(ctx.getState());
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelectorAll('[data-bind-check]').forEach((el) => {
    el.addEventListener('change', () => {
      draft[el.dataset.bindCheck] = el.checked;
      refreshPreview(ctx.getState());
    });
  });

  root.querySelectorAll('[data-item-field]').forEach((el) => {
    const handler = () => {
      const idx = Number(el.dataset.idx);
      const field = el.dataset.itemField;
      if (!draft.items[idx]) return;
      if (field === 'taxRate') {
        draft.items[idx][field] = el.value === '' ? '' : Number(el.value);
      } else if (['qty', 'rate', 'discountPct'].includes(field)) {
        draft.items[idx][field] = Number(el.value) || 0;
      } else {
        draft.items[idx][field] = el.value;
      }
      refreshPreview(ctx.getState());
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelectorAll('[data-action="set-doc-type"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (draft.type === btn.dataset.value) return;
      draft.type = btn.dataset.value;
      if (draftIsNew) draft.number = generateNextNumber(draft.type);
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="set-template"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.template = btn.dataset.value;
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="set-accent"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.accentColor = btn.dataset.value;
      ctx.rerender();
    });
  });

  root.querySelector('[data-action="add-item"]')?.addEventListener('click', () => {
    draft.items.push({ id: uid('it'), description: '', hsn: ctx.getState().business.defaultHsn || '', qty: 1, rate: 0, discountPct: 0, taxRate: '' });
    ctx.rerender();
  });

  root.querySelector('[data-action="open-catalog-picker"]')?.addEventListener('click', () => openCatalogPickerModal(ctx));

  root.querySelectorAll('[data-action="remove-item"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      if (draft.items.length <= 1) {
        draft.items = [{ id: uid('it'), description: '', hsn: '', qty: 1, rate: 0, discountPct: 0, taxRate: '' }];
      } else {
        draft.items.splice(idx, 1);
      }
      ctx.rerender();
    });
  });

  root.querySelector('[data-action="quick-add-client"]')?.addEventListener('click', () => {
    ctx.openClientModal(null, (createdId) => {
      if (createdId) {
        const cl = getClientById(createdId);
        draft.clientId = createdId;
        if (cl?.currency) draft.currency = cl.currency;
        if (cl?.stateCode) draft.placeOfSupply = cl.stateCode;
        draft.taxMode = resolveGstMode({ business: ctx.getState().business, client: cl, placeOfSupply: draft.placeOfSupply });
        ctx.rerender();
      }
    });
  });

  root.querySelector('[data-action="quick-add-payment"]')?.addEventListener('click', () => {
    const t = computeDocumentTotals(draft);
    const host = document.getElementById('modal-host');
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Add Payment">
          <div class="bc-modal-head"><h2 class="bc-modal-title">Record Payment</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
          <form class="bc-modal-body bc-form-stack" id="bp-form">
            <label class="bc-field"><span>Amount (${esc(draft.currency)})</span><input type="number" step="0.01" min="0.01" name="amount" class="bc-input" value="${t.balanceDue.toFixed(2)}" required /></label>
            <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
            <label class="bc-field"><span>Method</span><select name="method" class="bc-input"><option>UPI</option><option>Bank Transfer (NEFT/IMPS)</option><option>Card / Razorpay</option><option>Cash</option></select></label>
            <label class="bc-field"><span>UTR / Reference</span><input type="text" name="note" class="bc-input" placeholder="Optional" /></label>
            <div class="bc-modal-foot"><button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button><button type="submit" class="bc-btn bc-btn-primary">Add Payment</button></div>
          </form>
        </div>
      </div>`;
    host.querySelectorAll('[data-modal-close]').forEach((el) =>
      el.addEventListener('click', (e) => {
        if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
      }),
    );
    host.querySelector('#bp-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      draft.payments = draft.payments || [];
      draft.payments.push({ id: uid('pay'), date: f.date.value, amount: Number(f.amount.value) || 0, method: f.method.value, note: f.note.value.trim() });
      const nt = computeDocumentTotals(draft);
      draft.status = nt.balanceDue <= 0.005 ? 'paid' : 'partial';
      host.innerHTML = '';
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="remove-payment"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.payments.splice(Number(btn.dataset.idx), 1);
      const nt = computeDocumentTotals(draft);
      draft.status = nt.amountPaid <= 0 ? 'sent' : nt.balanceDue <= 0.005 ? 'paid' : 'partial';
      ctx.rerender();
    });
  });

  root.querySelector('[data-action="builder-save"]')?.addEventListener('click', () => {
    const cleaned = JSON.parse(JSON.stringify(draft));
    saveDocument(cleaned, draftIsNew);
    draftIsNew = false;
    draftKey = `${cleaned.id}|${cleaned.type}|`;
    if (window.location.hash !== `#/builder?id=${encodeURIComponent(cleaned.id)}`) {
      window.location.hash = `#/builder?id=${encodeURIComponent(cleaned.id)}`;
    }
    openAfterSaveModal(cleaned.id, getClientById(cleaned.clientId), ctx);
  });

  root.querySelector('[data-action="builder-print"]')?.addEventListener('click', () => {
    printWithFilename(getClientById(draft.clientId));
  });

  root.querySelector('[data-action="builder-remind"]')?.addEventListener('click', () => {
    ctx.openReminderModal(draft.id);
  });
}

Object.defineProperty(__exp, "initBuilderDraft", { get: () => initBuilderDraft, enumerable: true });
Object.defineProperty(__exp, "renderBuilderView", { get: () => renderBuilderView, enumerable: true });
Object.defineProperty(__exp, "bindBuilderEvents", { get: () => bindBuilderEvents, enumerable: true });

  };
  __mods["src/lib/india.js"] = function(__exp, __req) {
/**
 * Indian GST states, GSTIN validation (including official Mod-36 checksum),
 * automatic intra-state vs inter-state detection, and common HSN/SAC presets.
 */

const INDIAN_STATES = [
  { code: '01', name: 'Jammu & Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '26', name: 'Dadra & Nagar Haveli and Daman & Diu' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '31', name: 'Lakshadweep' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '34', name: 'Puducherry' },
  { code: '35', name: 'Andaman & Nicobar Islands' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '38', name: 'Ladakh' },
  { code: '97', name: 'Other Territory' },
];

const COMMON_SAC_CODES = [
  { code: '998314', label: 'IT Design & Software Development' },
  { code: '998313', label: 'IT Consulting & Support' },
  { code: '998361', label: 'Advertising & Digital Marketing' },
  { code: '998391', label: 'Graphic / UI / UX Design' },
  { code: '998386', label: 'Photography & Video Editing' },
  { code: '998311', label: 'Management Consulting' },
  { code: '998222', label: 'Accounting & Bookkeeping' },
  { code: '999293', label: 'Coaching / Training / Tutoring' },
  { code: '998399', label: 'Other Professional Services' },
];

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

function getStateByCode(code) {
  const c = String(code || '').padStart(2, '0');
  return INDIAN_STATES.find((s) => s.code === c) || null;
}

function getStateByName(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  return INDIAN_STATES.find((s) => s.name.toLowerCase() === n) || null;
}

/**
 * Computes the official 15th check digit for the first 14 characters of an Indian GSTIN.
 */
function computeGstinCheckDigit(first14) {
  const s = String(first14 || '').toUpperCase();
  if (s.length !== 14) return '';
  let factor = 2;
  let sum = 0;
  for (let i = 13; i >= 0; i--) {
    const codePoint = GSTIN_CHARS.indexOf(s[i]);
    if (codePoint < 0) return '';
    let addend = factor * codePoint;
    factor = factor === 2 ? 1 : 2;
    addend = Math.floor(addend / 36) + (addend % 36);
    sum += addend;
  }
  const rem = sum % 36;
  const check = (36 - rem) % 36;
  return GSTIN_CHARS[check];
}

/**
 * Validates an Indian GSTIN string.
 * Returns { valid, formatOk, checksumOk, stateCode, stateName, pan, message }.
 */
function validateGstin(raw) {
  const gstin = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!gstin) {
    return { valid: false, empty: true, formatOk: false, checksumOk: false, stateCode: '', stateName: '', pan: '', message: '' };
  }
  if (gstin.length !== 15) {
    return {
      valid: false,
      empty: false,
      formatOk: false,
      checksumOk: false,
      stateCode: '',
      stateName: '',
      pan: '',
      message: `GSTIN must be 15 characters (${gstin.length}/15).`,
    };
  }
  const stateCode = gstin.slice(0, 2);
  const state = getStateByCode(stateCode);
  const formatOk = GSTIN_REGEX.test(gstin);
  const pan = gstin.slice(2, 12);

  if (!formatOk || !state) {
    return {
      valid: false,
      empty: false,
      formatOk: false,
      checksumOk: false,
      stateCode: state ? state.code : '',
      stateName: state ? state.name : '',
      pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan) ? pan : '',
      message: !state ? `Unknown GST state code "${stateCode}".` : 'Format should look like 29ABCDE1234F1Z5.',
    };
  }

  const expected = computeGstinCheckDigit(gstin.slice(0, 14));
  const checksumOk = expected === gstin[14];
  return {
    valid: checksumOk,
    empty: false,
    formatOk: true,
    checksumOk,
    stateCode: state.code,
    stateName: state.name,
    pan,
    message: checksumOk
      ? `Valid GSTIN · ${state.name} (${state.code})`
      : `Checksum mismatch (expected last character "${expected}"). Double-check your GSTIN.`,
  };
}

/**
 * Determines whether supply is intra-state (CGST + SGST) or inter-state (IGST).
 */
function resolveGstMode({ business, client, placeOfSupply }) {
  if (!business) return 'gst_intra';
  if (business.gstRegistered === false && business.defaultTaxMode === 'none') return 'none';
  if (business.defaultTaxMode === 'none') return 'none';
  if (business.defaultTaxMode === 'flat') return 'flat';

  const sellerCode = business.stateCode || getStateByName(business.state)?.code || validateGstin(business.taxId).stateCode || '';
  const supplyCode =
    getStateByCode(placeOfSupply)?.code ||
    getStateByName(placeOfSupply)?.code ||
    client?.stateCode ||
    getStateByName(client?.state)?.code ||
    validateGstin(client?.taxId).stateCode ||
    '';

  if (sellerCode && supplyCode) {
    return sellerCode === supplyCode ? 'gst_intra' : 'gst_inter';
  }
  return business.defaultTaxMode === 'gst_inter' ? 'gst_inter' : 'gst_intra';
}

function formatPlaceOfSupply(stateCodeOrName) {
  const s = getStateByCode(stateCodeOrName) || getStateByName(stateCodeOrName);
  return s ? `${s.name} (${s.code})` : String(stateCodeOrName || '');
}

Object.defineProperty(__exp, "getStateByCode", { get: () => getStateByCode, enumerable: true });
Object.defineProperty(__exp, "getStateByName", { get: () => getStateByName, enumerable: true });
Object.defineProperty(__exp, "computeGstinCheckDigit", { get: () => computeGstinCheckDigit, enumerable: true });
Object.defineProperty(__exp, "validateGstin", { get: () => validateGstin, enumerable: true });
Object.defineProperty(__exp, "resolveGstMode", { get: () => resolveGstMode, enumerable: true });
Object.defineProperty(__exp, "formatPlaceOfSupply", { get: () => formatPlaceOfSupply, enumerable: true });
Object.defineProperty(__exp, "INDIAN_STATES", { get: () => INDIAN_STATES, enumerable: true });
Object.defineProperty(__exp, "COMMON_SAC_CODES", { get: () => COMMON_SAC_CODES, enumerable: true });

  };
  __mods["src/lib/templates.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { amountInWords, buildUpiUri, computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, safeUrl } = __req("src/lib/format.js");
const { formatPlaceOfSupply } = __req("src/lib/india.js");
const { isPro } = __req("src/lib/license.js");
const { qrSvg } = __req("src/lib/qr.js");
/**
 * Single source of truth for BillCraft A4 invoice & quote styles.
 */
const INVOICE_TEMPLATES = [
  { id: 'studio', name: 'Clean Studio', desc: 'Accent top bar & balanced grid' },
  { id: 'modern', name: 'Modern Accent', desc: 'Bold full-width colored header' },
  { id: 'classic', name: 'Classic Ledger', desc: 'Timeless serif editorial layout' },
  { id: 'executive', name: 'Executive Slate', desc: 'Deep slate card with accent trim' },
  { id: 'minimal', name: 'Minimal Swiss', desc: 'Ultra-clean typographic whitespace' },
  { id: 'gst_boxed', name: 'GST Boxed (CA)', desc: 'Classic Indian bordered tax invoice' },
];

const TEMPLATE_IDS = INVOICE_TEMPLATES.map((t) => t.id);

/**
 * Renders a print-ready A4 Invoice or Quote document in 6 designer templates:
 * - 'studio', 'modern', 'classic', 'executive', 'minimal', 'gst_boxed'
 * Includes India GSTIN/PAN, Place of Supply, HSN/SAC, mixed GST rates, UPI QR, and Signature.
 */
function renderDocumentHtml(doc, client, business, opts = {}) {
  const totals = computeDocumentTotals(doc);
  const effectiveStatus = getEffectiveStatus(doc);
  const currency = doc.currency || business.defaultCurrency || 'INR';
  const accent = /^#[0-9a-fA-F]{6}$/.test(doc.accentColor || '') ? doc.accentColor : business.accentColor || '#059669';
  const template = TEMPLATE_IDS.includes(doc.template) ? doc.template : TEMPLATE_IDS.includes(business.template) ? business.template : 'studio';
  const isQuote = doc.type === 'quote';
  const isGstDoc = doc.taxMode === 'gst_intra' || doc.taxMode === 'gst_inter';
  const titleLabel = isQuote ? 'QUOTE / ESTIMATE' : isGstDoc ? 'TAX INVOICE' : 'INVOICE';
  const showWatermark = APP_CONFIG.freeForNow ? false : (opts.forceWatermark ?? !(isPro() && business.hideBranding));
  const logoSrc = isPro() || opts.previewMode ? safeUrl(business.logoDataUrl, true) : '';
  const sigSrc = safeUrl(business.signatureDataUrl, true);
  const sigText = String(business.signatureText || business.ownerName || '').trim();

  const payUrl = safeUrl(doc.payLink || business.paymentLink, false);
  const upiAmount = totals.balanceDue > 0 ? totals.balanceDue : totals.total;
  const upiUri =
    doc.showUpiQr && business.upiId
      ? buildUpiUri({
          upiId: business.upiId,
          payeeName: business.name || business.ownerName || APP_CONFIG.brandName,
          amount: currency === 'INR' ? upiAmount : 0,
          note: `${doc.number}`,
          ref: doc.number,
        })
      : '';

  let qrHtml = '';
  let qrCaption = '';
  if (upiUri) {
    qrHtml = qrSvg(upiUri, 92, '#0f172a', '#ffffff');
    qrCaption = currency === 'INR' ? `Scan & Pay ${formatMoney(upiAmount, 'INR')}` : 'Scan to pay via UPI';
  } else if (doc.showPayLink && payUrl && payUrl.length <= 180) {
    qrHtml = qrSvg(payUrl, 92, '#0f172a', '#ffffff');
    qrCaption = 'Scan to pay online';
  }

  const showHsn = Boolean(business.showHsn !== false && (totals.items.some((it) => String(it.hsn || '').trim()) || isGstDoc));
  const showItemDiscount = totals.items.some((it) => it.discountPct > 0);
  const showItemTax = doc.taxMode !== 'none' && totals.hasLineTax;

  const itemsRows = totals.items
    .map(
      (it) => `
      <tr>
        <td class="doc-td-desc" data-label="Description">${esc(it.description || 'Service / product item')}</td>
        ${showHsn ? `<td class="doc-td-hsn" data-label="HSN/SAC">${esc(it.hsn || '—')}</td>` : ''}
        <td class="doc-td-num" data-label="Qty">${esc(it.qty)}</td>
        <td class="doc-td-num" data-label="Rate">${esc(formatMoney(it.rate, currency))}</td>
        ${showItemDiscount ? `<td class="doc-td-num" data-label="Disc.">${it.discountPct > 0 ? esc(it.discountPct) + '%' : '—'}</td>` : ''}
        ${showItemTax ? `<td class="doc-td-num" data-label="GST %">${esc(it.effectiveTaxRate ?? 0)}%</td>` : ''}
        <td class="doc-td-num doc-td-amt" data-label="Amount">${esc(formatMoney(it.net, currency))}</td>
      </tr>`,
    )
    .join('');

  const statusBadge =
    effectiveStatus === 'void'
      ? `<span class="doc-stamp doc-stamp-void">VOID</span>`
      : !isQuote && effectiveStatus === 'paid'
        ? `<span class="doc-stamp doc-stamp-paid">PAID</span>`
        : !isQuote && effectiveStatus === 'overdue'
          ? `<span class="doc-stamp doc-stamp-overdue">OVERDUE</span>`
          : !isQuote && effectiveStatus === 'partial'
            ? `<span class="doc-stamp doc-stamp-partial">PARTIAL</span>`
            : '';

  const businessAddress = [business.address, business.city, business.state ? `${business.state}${business.stateCode ? ' (' + business.stateCode + ')' : ''}` : '', business.country].filter(Boolean).join(', ');
  const clientAddress = [client?.address, client?.state ? `${client.state}${client.stateCode ? ' (' + client.stateCode + ')' : ''}` : ''].filter(Boolean).join(', ');
  const posLabel = formatPlaceOfSupply(doc.placeOfSupply || client?.stateCode || client?.state || '');

  const taxIdLine = (prefix, id, pan) => {
    const parts = [];
    if (id) parts.push(`${prefix}: ${esc(id)}`);
    if (pan) parts.push(`PAN: ${esc(pan)}`);
    return parts.join(' · ');
  };

  const sellerTaxMeta = taxIdLine(isGstDoc || business.gstRegistered ? 'GSTIN' : 'Tax ID', business.taxId, business.pan);

  const headerHtml =
    template === 'modern'
      ? `
      <div class="doc-modern-band" style="background:${accent}">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-name-inv">${esc(business.name || 'Your Business')}</div>`}
          ${logoSrc && business.name ? `<div class="doc-brand-sub-inv">${esc(business.name)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${business.email ? `<div class="doc-meta-inv">${esc(business.email)}${business.phone ? ' · ' + esc(business.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker-inv">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
      : template === 'executive'
        ? `
      <div class="doc-exec-band">
        <div class="doc-exec-accent" style="background:${accent}"></div>
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((business.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name-inv">${esc(business.name || 'Your Business')}</div>
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${business.email ? `<div class="doc-meta-inv">${esc(business.email)}${business.phone ? ' · ' + esc(business.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-exec-pill" style="background:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
        : template === 'gst_boxed'
          ? `
      <div class="doc-gst-title-bar" style="background:${accent}14;border-bottom-color:${accent}">
        <span class="doc-gst-title-text" style="color:${accent}">${esc(titleLabel)}</span>
        <span class="doc-gst-num-text">No: <strong>${esc(doc.number || 'DRAFT')}</strong> ${statusBadge}</span>
      </div>
      <div class="doc-header doc-header-gst">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : ''}
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.ownerName ? `<div class="doc-meta">${esc(business.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}${business.phone ? ' · ' + esc(business.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta"><strong>${sellerTaxMeta}</strong></div>` : ''}
        </div>
        <div class="doc-title-col doc-gst-meta-box">
          <div class="doc-kv"><span>Invoice Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
          <div class="doc-kv"><span>${isQuote ? 'Valid Until' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
          ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
          ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
        </div>
      </div>`
          : `
      <div class="doc-header">
        <div class="doc-brand-col">
          ${template === 'minimal' ? (logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : '') : logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((business.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.ownerName ? `<div class="doc-meta">${esc(business.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}${business.phone ? ' · ' + esc(business.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`;

  const paymentBlock =
    business.bankName || business.bankAccount || business.upiId || payUrl || qrHtml
      ? `
      <div class="doc-pay-grid">
        <div class="doc-pay-info">
          <div class="doc-section-label">Payment Details</div>
          ${business.bankHolder ? `<div><strong>Account Name:</strong> ${esc(business.bankHolder)}</div>` : ''}
          ${business.bankName ? `<div><strong>Bank:</strong> ${esc(business.bankName)}</div>` : ''}
          ${business.bankAccount ? `<div><strong>Account No.:</strong> ${esc(business.bankAccount)}</div>` : ''}
          ${business.bankIfscOrRouting ? `<div><strong>IFSC / Routing:</strong> ${esc(business.bankIfscOrRouting)}</div>` : ''}
          ${business.upiId ? `<div><strong>UPI ID:</strong> ${esc(business.upiId)}</div>` : ''}
          ${
            doc.showPayLink && payUrl
              ? `<div class="doc-pay-link-row"><strong>Pay Online:</strong> <a href="${esc(payUrl)}" target="_blank" rel="noopener noreferrer" style="color:${accent}">${esc(payUrl)}</a></div>`
              : ''
          }
        </div>
        ${
          qrHtml
            ? `<div class="doc-qr-box">
                ${qrHtml}
                <div class="doc-qr-caption">${esc(qrCaption)}</div>
              </div>`
            : ''
        }
      </div>`
      : '';

  const paymentsLog =
    !isQuote && doc.payments?.length
      ? `
      <div class="doc-payments-log">
        <div class="doc-section-label">Recorded Payments</div>
        ${doc.payments
          .map(
            (p) => `<div class="doc-pay-row">
              <span>${esc(formatDate(p.date))} · ${esc(p.method || 'Payment')}${p.note ? ' (' + esc(p.note) + ')' : ''}</span>
              <strong>${esc(formatMoney(p.amount, currency))}</strong>
            </div>`,
          )
          .join('')}
      </div>`
      : '';

  const signatureBlock =
    sigSrc || sigText
      ? `
      <div class="doc-sig-box">
        <div class="doc-sig-label">For ${esc(business.name || 'Authorized Signatory')}</div>
        ${sigSrc ? `<img class="doc-sig-img" src="${sigSrc}" alt="Signature" />` : `<div class="doc-sig-script">${esc(sigText)}</div>`}
        <div class="doc-sig-line">Authorized Signatory</div>
      </div>`
      : '';

  return `
  <article class="doc-paper doc-tpl-${template} ${effectiveStatus === 'void' ? 'doc-is-void' : ''}" style="--doc-accent:${accent}">
    ${template === 'studio' ? `<div class="doc-top-bar" style="background:${accent}"></div>` : ''}
    ${headerHtml}

    <div class="doc-parties">
      <div class="doc-bill-to">
        <div class="doc-section-label">${isQuote ? 'Prepared For' : 'Bill To'}</div>
        <div class="doc-client-name">${esc(client?.name || 'Select a Client')}</div>
        ${client?.contactName ? `<div class="doc-meta">Attn: ${esc(client.contactName)}</div>` : ''}
        ${clientAddress ? `<div class="doc-meta">${esc(clientAddress)}</div>` : ''}
        ${client?.email ? `<div class="doc-meta">${esc(client.email)}</div>` : ''}
        ${client?.phone ? `<div class="doc-meta">${esc(client.phone)}</div>` : ''}
        ${client?.taxId ? `<div class="doc-meta">${isGstDoc ? 'GSTIN' : 'Tax ID'}: ${esc(client.taxId)}</div>` : ''}
        ${client?.shippingAddress ? `<div class="doc-meta doc-ship-meta"><strong>Ship To:</strong> ${esc(client.shippingAddress)}</div>` : ''}
      </div>
      ${
        template === 'gst_boxed'
          ? `<div class="doc-dates-card doc-gst-bal-box">
              <div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${!isQuote ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : `<div class="doc-kv"><span>Total Value</span><strong style="color:${accent}">${esc(formatMoney(totals.total, currency))}</strong></div>`}
            </div>`
          : `<div class="doc-dates-card">
              <div class="doc-kv"><span>Issue Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
              <div class="doc-kv"><span>${isQuote ? 'Valid Until' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
              ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
              ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
              <div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${!isQuote ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : ''}
            </div>`
      }
    </div>

    <div class="doc-table-wrap">
      <table class="doc-table">
        <thead>
          <tr>
            <th class="doc-th-desc">Description</th>
            ${showHsn ? '<th class="doc-th-hsn">HSN/SAC</th>' : ''}
            <th class="doc-th-num">Qty</th>
            <th class="doc-th-num">Rate</th>
            ${showItemDiscount ? '<th class="doc-th-num">Disc.</th>' : ''}
            ${showItemTax ? '<th class="doc-th-num">GST %</th>' : ''}
            <th class="doc-th-num">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows || '<tr><td colspan="7" class="doc-empty-row">No line items added yet.</td></tr>'}
        </tbody>
      </table>
    </div>

    <div class="doc-summary-wrap">
      <div class="doc-words-col">
        <div class="doc-section-label">Amount in Words</div>
        <div class="doc-words">${esc(amountInWords(totals.total, currency))}</div>
        ${paymentsLog}
      </div>
      <div class="doc-totals-col">
        <div class="doc-tot-row"><span>Subtotal</span><span>${esc(formatMoney(totals.subtotal, currency))}</span></div>
        ${totals.itemDiscountTotal > 0 ? `<div class="doc-tot-row"><span>Line Discounts</span><span>−${esc(formatMoney(totals.itemDiscountTotal, currency))}</span></div>` : ''}
        ${totals.docDiscountAmt > 0 ? `<div class="doc-tot-row"><span>Discount${doc.discountType === 'percent' ? ` (${esc(doc.discountValue)}%)` : ''}</span><span>−${esc(formatMoney(totals.docDiscountAmt, currency))}</span></div>` : ''}
        ${totals.taxLines.map((tl) => `<div class="doc-tot-row"><span>${esc(tl.label)}</span><span>${esc(formatMoney(tl.amount, currency))}</span></div>`).join('')}
        <div class="doc-tot-grand" style="border-top-color:${accent}">
          <span>Total</span>
          <span>${esc(formatMoney(totals.total, currency))}</span>
        </div>
        ${!isQuote && totals.amountPaid > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>Amount Paid</span><span>−${esc(formatMoney(totals.amountPaid, currency))}</span></div>` : ''}
        ${
          !isQuote && totals.amountPaid > 0
            ? `<div class="doc-tot-balance" style="background:${accent}14;color:${accent}">
                <span>Balance Due</span>
                <strong>${esc(formatMoney(totals.balanceDue, currency))}</strong>
              </div>`
            : ''
        }
      </div>
    </div>

    ${paymentBlock}

    <div class="doc-bottom-split">
      <div class="doc-footnotes">
        ${doc.notes ? `<div><div class="doc-section-label">Notes</div><p>${esc(doc.notes)}</p></div>` : ''}
        ${doc.terms ? `<div><div class="doc-section-label">Terms & Conditions</div><p>${esc(doc.terms)}</p></div>` : ''}
      </div>
      ${signatureBlock}
    </div>

    <div class="doc-footer">
      <span>${esc(business.website || business.email || '')}</span>
      ${showWatermark ? `<span class="doc-watermark">Created with <strong>${esc(APP_CONFIG.brandName)}</strong></span>` : '<span>Computer-generated invoice</span>'}
    </div>
  </article>`;
}

/**
 * Renders a printable A4 Client Account Statement.
 */
function renderClientStatementHtml(client, invoices, business) {
  const cur = client?.currency || business.defaultCurrency || 'INR';
  const sorted = [...invoices]
    .filter((d) => getEffectiveStatus(d) !== 'void')
    .sort((a, b) => (a.issueDate || '').localeCompare(b.issueDate || ''));
  let billed = 0;
  let paid = 0;
  const rows = sorted
    .map((inv) => {
      const t = computeDocumentTotals(inv);
      billed += t.total;
      paid += t.amountPaid;
      return `<tr>
        <td>${esc(formatDate(inv.issueDate))}</td>
        <td><strong>${esc(inv.number)}</strong></td>
        <td>${esc(getEffectiveStatus(inv).toUpperCase())}</td>
        <td class="doc-td-num">${esc(formatMoney(t.total, inv.currency || cur))}</td>
        <td class="doc-td-num">${esc(formatMoney(t.amountPaid, inv.currency || cur))}</td>
        <td class="doc-td-num doc-td-amt">${esc(formatMoney(t.balanceDue, inv.currency || cur))}</td>
      </tr>`;
    })
    .join('');

  return `
    <article class="doc-paper doc-tpl-studio" style="--doc-accent:${esc(business.accentColor || '#059669')}">
      <div class="doc-top-bar" style="background:${esc(business.accentColor || '#059669')}"></div>
      <div class="doc-header">
        <div>
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.taxId ? `<div class="doc-meta">GSTIN: ${esc(business.taxId)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${esc(business.accentColor || '#059669')}">ACCOUNT STATEMENT</div>
          <div class="doc-number">${esc(client?.name || '')}</div>
        </div>
      </div>
      <div class="doc-table-wrap">
        <table class="doc-table">
          <thead>
            <tr><th>Date</th><th>Invoice #</th><th>Status</th><th class="doc-th-num">Billed</th><th class="doc-th-num">Paid</th><th class="doc-th-num">Balance</th></tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="6" class="doc-empty-row">No invoices for this client.</td></tr>'}</tbody>
        </table>
      </div>
      <div class="doc-totals-col" style="max-width:300px;margin-left:auto;">
        <div class="doc-tot-row"><span>Total Billed</span><strong>${esc(formatMoney(billed, cur))}</strong></div>
        <div class="doc-tot-row doc-tot-paid"><span>Total Received</span><strong>${esc(formatMoney(paid, cur))}</strong></div>
        <div class="doc-tot-grand"><span>Closing Balance</span><span>${esc(formatMoney(Math.max(0, billed - paid), cur))}</span></div>
      </div>
    </article>`;
}

Object.defineProperty(__exp, "renderDocumentHtml", { get: () => renderDocumentHtml, enumerable: true });
Object.defineProperty(__exp, "renderClientStatementHtml", { get: () => renderClientStatementHtml, enumerable: true });
Object.defineProperty(__exp, "INVOICE_TEMPLATES", { get: () => INVOICE_TEMPLATES, enumerable: true });

  };
  __mods["src/lib/license.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { LICENSE_KEY, countDocsInCurrentMonth, getState } = __req("src/lib/store.js");
/**
 * Honest, config-driven licensing and plan gating module.
 *
 * - Free tier uses APP_CONFIG.freeLimits
 * - When licensing.mode === 'custom_worker', verifies license keys via POST to your endpoint
 * - "Pro Preview" is clearly labeled as a local evaluation toggle, NOT a real payment
 */

function defaultLicense() {
  return {
    plan: 'free', // 'free' | 'pro_preview' | 'pro_verified'
    key: '',
    customerEmail: '',
    activatedAt: '',
  };
}

function loadLicense() {
  if (typeof localStorage === 'undefined') return defaultLicense();
  try {
    const raw = localStorage.getItem(LICENSE_KEY);
    if (!raw) return defaultLicense();
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaultLicense();
    return { ...defaultLicense(), ...parsed };
  } catch {
    return defaultLicense();
  }
}

let licenseState = loadLicense();
const listeners = new Set();

function saveLicense() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(LICENSE_KEY, JSON.stringify(licenseState));
  } catch {
    // ignore storage errors
  }
}

function notify() {
  for (const fn of listeners) fn(licenseState);
}

function subscribeLicense(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getLicense() {
  return licenseState;
}

function isPro() {
  if (APP_CONFIG.freeForNow) return true;
  return licenseState.plan === 'pro_preview' || licenseState.plan === 'pro_verified';
}

function isFreeForNow() {
  return Boolean(APP_CONFIG.freeForNow);
}

function isPreviewPro() {
  return licenseState.plan === 'pro_preview';
}

function setProPreview(enabled) {
  if (enabled) {
    licenseState = {
      plan: 'pro_preview',
      key: '',
      customerEmail: 'Local Preview Mode',
      activatedAt: new Date().toISOString(),
    };
  } else {
    licenseState = defaultLicense();
  }
  saveLicense();
  notify();
}

function clearLicense() {
  licenseState = defaultLicense();
  saveLicense();
  notify();
}

/**
 * Verifies a paid license key against the owner's configured backend endpoint.
 * Never fabricates or hardcodes fake license keys as "paid".
 */
async function activateLicenseKey(rawKey) {
  const key = String(rawKey || '').trim();
  if (!key || key.length < 6) {
    return { ok: false, message: 'Please enter a valid license key.' };
  }

  const { mode, verifyEndpoint, productId } = APP_CONFIG.licensing;
  if (mode !== 'custom_worker' || !verifyEndpoint) {
    return {
      ok: false,
      message:
        'Live license verification is not connected yet. Add your verifyEndpoint in src/config/pricing.js (see MONETIZATION.md), or use "Try Pro Preview" to test Pro features locally.',
    };
  }

  try {
    const res = await fetch(verifyEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey: key, product: productId }),
    });
    const data = await res.json();
    if (!res.ok || !data?.valid) {
      return { ok: false, message: data?.message || 'License key could not be verified.' };
    }
    licenseState = {
      plan: 'pro_verified',
      key,
      customerEmail: data.customerEmail || '',
      activatedAt: new Date().toISOString(),
    };
    saveLicense();
    notify();
    return { ok: true, message: 'Pro license activated! All Pro features are unlocked.' };
  } catch {
    return { ok: false, message: 'Could not reach the license server. Check your internet connection or endpoint URL.' };
  }
}

function checkClientLimit(state = getState()) {
  if (isPro()) return { allowed: true, current: state.clients.length, max: Infinity };
  const max = APP_CONFIG.freeLimits.maxClients;
  const current = state.clients.length;
  return { allowed: current < max, current, max };
}

function checkDocLimit(state = getState()) {
  if (isPro()) return { allowed: true, current: countDocsInCurrentMonth(state.documents), max: Infinity };
  const max = APP_CONFIG.freeLimits.maxDocsPerMonth;
  const current = countDocsInCurrentMonth(state.documents);
  return { allowed: current < max, current, max };
}

function canUseFeature(feature) {
  if (isPro()) return true;
  const map = {
    removeBranding: APP_CONFIG.freeLimits.allowWatermarkRemoval,
    logoUpload: APP_CONFIG.freeLimits.allowLogoUpload,
    recurring: APP_CONFIG.freeLimits.allowRecurring,
    expenses: APP_CONFIG.freeLimits.allowExpenses,
    taxExport: APP_CONFIG.freeLimits.allowTaxExport,
  };
  return Boolean(map[feature]);
}

Object.defineProperty(__exp, "subscribeLicense", { get: () => subscribeLicense, enumerable: true });
Object.defineProperty(__exp, "getLicense", { get: () => getLicense, enumerable: true });
Object.defineProperty(__exp, "isPro", { get: () => isPro, enumerable: true });
Object.defineProperty(__exp, "isFreeForNow", { get: () => isFreeForNow, enumerable: true });
Object.defineProperty(__exp, "isPreviewPro", { get: () => isPreviewPro, enumerable: true });
Object.defineProperty(__exp, "setProPreview", { get: () => setProPreview, enumerable: true });
Object.defineProperty(__exp, "clearLicense", { get: () => clearLicense, enumerable: true });
Object.defineProperty(__exp, "activateLicenseKey", { get: () => activateLicenseKey, enumerable: true });
Object.defineProperty(__exp, "checkClientLimit", { get: () => checkClientLimit, enumerable: true });
Object.defineProperty(__exp, "checkDocLimit", { get: () => checkDocLimit, enumerable: true });
Object.defineProperty(__exp, "canUseFeature", { get: () => canUseFeature, enumerable: true });

  };
  __mods["src/lib/qr.js"] = function(__exp, __req) {
/**
 * Pure-JS ISO/IEC 18004 QR Code encoder (Versions 1-10, Byte mode, EC Level M).
 * Produces crisp, offline, zero-dependency SVG QR codes for UPI and payment links.
 */

// GF(256) with primitive polynomial x^8 + x^4 + x^3 + x^2 + 1 (0x11d)
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    EXP[i] = EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return EXP[LOG[a] + LOG[b]];
}

function polyMul(p, q) {
  const out = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      out[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return out;
}

function rsGeneratorPoly(degree) {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i++) {
    poly = polyMul(poly, new Uint8Array([1, EXP[i]]));
  }
  return poly;
}

function rsComputeEcc(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ rem[0];
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    if (factor !== 0) {
      for (let j = 0; j < ecCount; j++) {
        rem[j] ^= gfMul(gen[j + 1], factor);
      }
    }
  }
  return rem;
}

// EC Level M specifications for Versions 1..10 (ISO/IEC 18004 Table 9)
// Each entry: [version, totalDataCodewords, ecPerBlock, [[numBlocks, dataPerBlock], ...], alignmentCenters]
const VERSION_SPECS_M = [
  null,
  [1, 16, 10, [[1, 16]], []],
  [2, 28, 16, [[1, 28]], [6, 18]],
  [3, 44, 26, [[1, 44]], [6, 22]],
  [4, 64, 18, [[2, 32]], [6, 26]],
  [5, 86, 24, [[2, 43]], [6, 30]],
  [6, 108, 16, [[4, 27]], [6, 34]],
  [7, 124, 18, [[4, 31]], [6, 22, 38]],
  [8, 154, 22, [[2, 38], [2, 39]], [6, 24, 42]],
  [9, 182, 22, [[3, 36], [2, 37]], [6, 26, 46]],
  [10, 216, 26, [[4, 43], [1, 44]], [6, 28, 50]],
];

function selectVersion(byteLen) {
  for (let v = 1; v < VERSION_SPECS_M.length; v++) {
    const dataCodewords = VERSION_SPECS_M[v][1];
    const countBits = v <= 9 ? 8 : 16;
    const totalBitsNeeded = 4 + countBits + byteLen * 8;
    if (totalBitsNeeded <= dataCodewords * 8) {
      return v;
    }
  }
  throw new Error('QR payload exceeds supported Version 10 capacity (213 bytes).');
}

function encodeBytes(bytes, version) {
  const [, totalDataCodewords, ecPerBlock, groups] = VERSION_SPECS_M[version];
  const bits = [];
  const pushBits = (val, len) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1);
    }
  };

  // Mode indicator for Byte mode: 0100
  pushBits(0b0100, 4);
  // Character count indicator
  pushBits(bytes.length, version <= 9 ? 8 : 16);
  // Payload bytes
  for (let i = 0; i < bytes.length; i++) {
    pushBits(bytes[i], 8);
  }
  // Terminator (up to 4 zero bits)
  const capacityBits = totalDataCodewords * 8;
  const termLen = Math.min(4, capacityBits - bits.length);
  for (let i = 0; i < termLen; i++) bits.push(0);
  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(totalDataCodewords);
  for (let i = 0; i < bits.length / 8; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
    data[i] = b;
  }
  // Alternate pad codewords 0xEC, 0x11
  let padToggle = 0;
  for (let i = bits.length / 8; i < totalDataCodewords; i++) {
    data[i] = padToggle % 2 === 0 ? 0xec : 0x11;
    padToggle++;
  }

  // Split into RS blocks
  const dataBlocks = [];
  const ecBlocks = [];
  let offset = 0;
  for (const [count, len] of groups) {
    for (let b = 0; b < count; b++) {
      const slice = data.slice(offset, offset + len);
      offset += len;
      dataBlocks.push(slice);
      ecBlocks.push(rsComputeEcc(slice, ecPerBlock));
    }
  }

  // Interleave data codewords, then EC codewords
  const out = [];
  const maxDataLen = Math.max(...dataBlocks.map((bl) => bl.length));
  for (let i = 0; i < maxDataLen; i++) {
    for (const bl of dataBlocks) {
      if (i < bl.length) out.push(bl[i]);
    }
  }
  for (let i = 0; i < ecPerBlock; i++) {
    for (const ec of ecBlocks) {
      out.push(ec[i]);
    }
  }
  return new Uint8Array(out);
}

// BCH(15, 5) format info with mask 0x5412 (EC level M = 00)
function formatBits(maskPattern) {
  const ecBits = 0b00; // Level M
  const data = (ecBits << 3) | (maskPattern & 7);
  let rem = data << 10;
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x537 << (i - 10);
    }
  }
  return (((data << 10) | rem) ^ 0x5412) & 0x7fff;
}

// BCH(18, 6) version info (versions >= 7)
function versionBits(version) {
  let rem = version << 12;
  for (let i = 17; i >= 12; i--) {
    if ((rem >>> i) & 1) {
      rem ^= 0x1f25 << (i - 12);
    }
  }
  return ((version << 12) | rem) & 0x3ffff;
}

function maskBit(mask, r, c) {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return false;
  }
}

function penaltyScore(grid, size) {
  let score = 0;

  // Rule 1: 5+ consecutive same-color modules in row/col
  const evalRuns = (isRow) => {
    for (let i = 0; i < size; i++) {
      let runColor = isRow ? grid[i][0] : grid[0][i];
      let runLen = 1;
      for (let j = 1; j < size; j++) {
        const val = isRow ? grid[i][j] : grid[j][i];
        if (val === runColor) {
          runLen++;
        } else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runColor = val;
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
  };
  evalRuns(true);
  evalRuns(false);

  // Rule 2: 2x2 blocks of same color
  for (let r = 0; r < size - 1; r++) {
    for (let c = 0; c < size - 1; c++) {
      const v = grid[r][c];
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        score += 3;
      }
    }
  }

  // Rule 3: Finder-like pattern 10111010000 or 00001011101
  const matchPattern = (arr, start) => {
    let a = true;
    let b = true;
    const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
    const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
    for (let k = 0; k < 11; k++) {
      if (arr[start + k] !== p1[k]) a = false;
      if (arr[start + k] !== p2[k]) b = false;
      if (!a && !b) return false;
    }
    return true;
  };
  const colBuf = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    for (let c = 0; c <= size - 11; c++) {
      if (matchPattern(grid[i], c)) score += 40;
    }
    for (let r = 0; r < size; r++) colBuf[r] = grid[r][i];
    for (let r = 0; r <= size - 11; r++) {
      if (matchPattern(colBuf, r)) score += 40;
    }
  }

  // Rule 4: Dark module ratio
  let dark = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) dark += grid[r][c];
  }
  const pct = (dark * 100) / (size * size);
  const k = Math.floor(Math.abs(pct - 50) / 5);
  score += k * 10;

  return score;
}

function createBaseMatrix(version) {
  const size = 17 + version * 4;
  const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
  const reserved = Array.from({ length: size }, () => new Uint8Array(size));

  const setModule = (r, c, val, isFunc = true) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r][c] = val ? 1 : 0;
    if (isFunc) reserved[r][c] = 1;
  };

  const drawFinder = (top, left) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = top + r;
        const cc = left + c;
        if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setModule(rr, cc, inOuter && (onBorder || inCore), true);
      }
    }
  };

  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    setModule(6, i, i % 2 === 0, true);
    setModule(i, 6, i % 2 === 0, true);
  }

  // Alignment patterns
  const centers = VERSION_SPECS_M[version][4];
  for (let i = 0; i < centers.length; i++) {
    for (let j = 0; j < centers.length; j++) {
      const cy = centers[i];
      const cx = centers[j];
      // Skip finder overlaps
      if ((i === 0 && j === 0) || (i === 0 && j === centers.length - 1) || (i === centers.length - 1 && j === 0)) {
        continue;
      }
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const isDark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
          setModule(cy + r, cx + c, isDark, true);
        }
      }
    }
  }

  // Dark module
  setModule(4 * version + 9, 8, 1, true);

  // Reserve format info slots
  for (let i = 0; i <= 8; i++) {
    if (i !== 6) {
      reserved[8][i] = 1;
      reserved[i][8] = 1;
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1;
  }
  for (let i = 0; i < 7; i++) {
    reserved[size - 1 - i][8] = 1;
  }

  // Version info for v >= 7
  if (version >= 7) {
    const vBits = versionBits(version);
    for (let i = 0; i < 18; i++) {
      const bit = (vBits >>> i) & 1;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setModule(b, a, bit, true);
      setModule(a, b, bit, true);
    }
  }

  return { size, grid, reserved };
}

function writeFormatInfo(grid, size, mask) {
  const bits = formatBits(mask);
  // Top-left & bottom-left + top-right copies per ISO/IEC 18004 Fig. 25
  // Bit 14 (MSB) placed at (8,0) / (size-1, 8)
  for (let i = 0; i < 15; i++) {
    const bit = (bits >>> i) & 1;
    // Vertical copy (left)
    if (i < 6) {
      grid[i][8] = bit;
    } else if (i < 8) {
      grid[i + 1][8] = bit;
    } else {
      grid[size - 15 + i][8] = bit;
    }
    // Horizontal copy
    if (i < 8) {
      grid[8][size - i - 1] = bit;
    } else if (i < 9) {
      grid[8][15 - i] = bit;
    } else {
      grid[8][14 - i] = bit;
    }
  }
}

function placeDataBits(grid, reserved, size, codewords) {
  let bitIndex = 0;
  const totalBits = codewords.length * 8;
  let upward = true;

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--; // Skip vertical timing column
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r][c]) {
          let bit = 0;
          if (bitIndex < totalBits) {
            bit = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
            bitIndex++;
          }
          grid[r][c] = bit;
        }
      }
    }
    upward = !upward;
  }
}

function utf8Bytes(str) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(String(str));
  }
  const encoded = unescape(encodeURIComponent(String(str)));
  const out = new Uint8Array(encoded.length);
  for (let i = 0; i < encoded.length; i++) out[i] = encoded.charCodeAt(i);
  return out;
}

function encodeQrMatrix(text) {
  const bytes = utf8Bytes(text);
  const version = selectVersion(bytes.length);
  const codewords = encodeBytes(bytes, version);
  const { size, grid: base, reserved } = createBaseMatrix(version);

  // Place unmasked data once
  placeDataBits(base, reserved, size, codewords);

  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = null;

  for (let mask = 0; mask < 8; mask++) {
    const candidate = base.map((row) => Uint8Array.from(row));
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!reserved[r][c] && maskBit(mask, r, c)) {
          candidate[r][c] ^= 1;
        }
      }
    }
    writeFormatInfo(candidate, size, mask);
    const s = penaltyScore(candidate, size);
    if (s < bestScore) {
      bestScore = s;
      bestMask = mask;
      bestGrid = candidate;
    }
  }

  return { version, size, mask: bestMask, matrix: bestGrid };
}

function qrSvg(text, sizePx = 112, fg = '#0f172a', bg = '#ffffff') {
  try {
    const { size, matrix } = encodeQrMatrix(text);
    const margin = 4;
    const total = size + margin * 2;
    let paths = '';
    for (let r = 0; r < size; r++) {
      let c = 0;
      while (c < size) {
        if (matrix[r][c] === 1) {
          let run = 1;
          while (c + run < size && matrix[r][c + run] === 1) run++;
          paths += `M${c + margin},${r + margin}h${run}v1h-${run}z`;
          c += run;
        } else {
          c++;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" role="img" aria-label="Payment QR code"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${paths}" fill="${fg}"/></svg>`;
  } catch {
    return '';
  }
}

Object.defineProperty(__exp, "rsGeneratorPoly", { get: () => rsGeneratorPoly, enumerable: true });
Object.defineProperty(__exp, "rsComputeEcc", { get: () => rsComputeEcc, enumerable: true });
Object.defineProperty(__exp, "formatBits", { get: () => formatBits, enumerable: true });
Object.defineProperty(__exp, "versionBits", { get: () => versionBits, enumerable: true });
Object.defineProperty(__exp, "encodeQrMatrix", { get: () => encodeQrMatrix, enumerable: true });
Object.defineProperty(__exp, "qrSvg", { get: () => qrSvg, enumerable: true });

  };
  __mods["src/views/catalog.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { esc, formatMoney, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { COMMON_SAC_CODES } = __req("src/lib/india.js");
function renderCatalogView(state) {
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

function bindCatalogEvents(root, ctx) {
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

Object.defineProperty(__exp, "renderCatalogView", { get: () => renderCatalogView, enumerable: true });
Object.defineProperty(__exp, "bindCatalogEvents", { get: () => bindCatalogEvents, enumerable: true });

  };
  __mods["src/views/clients.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { exportClientsCsv } = __req("src/lib/exports.js");
const { computeDocumentTotals, esc, formatMoney, getEffectiveStatus, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { INDIAN_STATES, getStateByCode, validateGstin } = __req("src/lib/india.js");
const { getClientById } = __req("src/lib/store.js");
const { renderClientStatementHtml } = __req("src/lib/templates.js");
function renderClientsView(state) {
  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Clients</h1>
          <p class="bc-page-sub">Store GSTIN, state codes (for automatic CGST/SGST vs IGST), billing & shipping addresses, and print Account Statements.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-clients-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-client">${icon('plus', 15)} Add Client</button>
        </div>
      </div>

      ${
        state.clients.length
          ? `<div class="bc-client-grid">
              ${state.clients
                .map((c) => {
                  const invoices = state.documents.filter((d) => d.clientId === c.id && d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
                  const cur = c.currency || state.business.defaultCurrency || 'INR';
                  const billed = invoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
                  const due = invoices.reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0);
                  const overdueCount = invoices.filter((d) => getEffectiveStatus(d) === 'overdue').length;
                  return `
                    <div class="bc-card bc-client-card">
                      <div class="bc-client-head">
                        <div class="bc-client-avatar">${esc((c.name || 'C').slice(0, 2).toUpperCase())}</div>
                        <div class="bc-client-info">
                          <h3>${esc(c.name)}</h3>
                          <div class="bc-text-sm bc-text-muted">${esc(c.contactName || c.state || c.email || 'Client profile')}</div>
                        </div>
                        <div class="bc-row-actions">
                          <button type="button" class="bc-icon-btn" title="Edit Client" data-action="edit-client" data-id="${esc(c.id)}">${icon('edit', 15)}</button>
                          <button type="button" class="bc-icon-btn bc-danger-icon" title="Delete Client" data-action="delete-client" data-id="${esc(c.id)}">${icon('trash', 15)}</button>
                        </div>
                      </div>
                      <div class="bc-client-meta">
                        ${c.email ? `<div>${icon('mail', 13)} ${esc(c.email)}</div>` : ''}
                        ${c.phone ? `<div>${icon('message', 13)} ${esc(c.phone)}</div>` : ''}
                        ${c.state ? `<div>${icon('building', 13)} ${esc(c.state)}${c.stateCode ? ' (' + esc(c.stateCode) + ')' : ''}</div>` : ''}
                        ${c.taxId ? `<div>${icon('shield', 13)} GSTIN / Tax ID: ${esc(c.taxId)}</div>` : ''}
                      </div>
                      <div class="bc-client-stats">
                        <div><span>Total Billed</span><strong>${esc(formatMoney(billed, cur))}</strong></div>
                        <div><span>Balance Due</span><strong class="${overdueCount > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(due, cur))}</strong></div>
                        <div><span>Invoices</span><strong>${invoices.length}</strong></div>
                      </div>
                      <div class="bc-client-foot">
                        <a href="#/builder?type=invoice&clientId=${encodeURIComponent(c.id)}" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('plus', 13)} Invoice</a>
                        <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="client-statement" data-id="${esc(c.id)}">${icon('statement', 13)} Statement</button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
          : `<div class="bc-card bc-empty">
              <p>No clients added yet. Add your first client to start invoicing.</p>
              <button type="button" class="bc-btn bc-btn-primary" data-action="add-client">Add First Client</button>
            </div>`
      }
    </div>
  `;
}

function openStatementModal(clientId, ctx) {
  const client = getClientById(clientId);
  if (!client) return;
  const s = ctx.getState();
  const invoices = s.documents.filter((d) => d.clientId === client.id && d.type === 'invoice');
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="Account Statement">
        <div class="bc-modal-head bc-no-print">
          <h2 class="bc-modal-title">Account Statement — ${esc(client.name)}</h2>
          <div class="bc-inline-group">
            <button type="button" class="bc-btn bc-btn-primary bc-btn-sm" id="print-stmt-btn">${icon('printer', 14)} Print Statement PDF</button>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
        </div>
        <div class="bc-modal-body" id="stmt-print-area">
          ${renderClientStatementHtml(client, invoices, s.business)}
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#print-stmt-btn')?.addEventListener('click', () => {
    const area = host.querySelector('#stmt-print-area')?.innerHTML || '';
    const win = window.open('', '_blank', 'width=900,height=700');
    if (win) {
      const css = [...document.styleSheets]
        .map((sheet) => {
          try {
            return [...sheet.cssRules].map((r) => r.cssText).join('\n');
          } catch {
            return '';
          }
        })
        .join('\n');
      win.document.write(`<!doctype html><html><head><title>Statement_${esc(client.name)}</title><style>${css}</style></head><body style="background:#fff;padding:12mm;">${area}</body></html>`);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 250);
    } else {
      window.print();
    }
  });
}

function openClientModal(clientId, ctx, onSaved) {
  const existing = clientId ? getClientById(clientId) : null;
  const host = document.getElementById('modal-host');
  if (!host) return;
  const defaultCur = existing?.currency || ctx.getState().business.defaultCurrency || 'INR';

  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="${existing ? 'Edit Client' : 'Add Client'}">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${existing ? 'Edit Client' : 'New Client'}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="client-form">
          <label class="bc-field"><span>Business / Client Name *</span><input type="text" name="name" class="bc-input" value="${esc(existing?.name || '')}" required placeholder="e.g. Kiran Growth Digital Pvt Ltd" /></label>
          <div class="bc-field-row">
            <label class="bc-field"><span>Contact Person</span><input type="text" name="contactName" class="bc-input" value="${esc(existing?.contactName || '')}" placeholder="e.g. Rohan Mehta" /></label>
            <label class="bc-field"><span>Preferred Currency</span>
              <select name="currency" class="bc-input">
                ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Email</span><input type="email" name="email" class="bc-input" value="${esc(existing?.email || '')}" placeholder="accounts@client.com" /></label>
            <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" name="phone" class="bc-input" value="${esc(existing?.phone || '')}" placeholder="+91 98200 12345" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field">
              <span>GSTIN / Tax ID (optional)</span>
              <input type="text" name="taxId" id="cl-gstin-input" class="bc-input bc-mono-input" value="${esc(existing?.taxId || '')}" placeholder="e.g. 27AABCV5678G1Z9" style="text-transform:uppercase;" />
              <span class="bc-text-xs bc-text-muted" id="cl-gstin-hint"></span>
            </label>
            <label class="bc-field"><span>State (for GST split)</span>
              <select name="stateCode" id="cl-state-select" class="bc-input">
                <option value="">— Select State —</option>
                ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${existing?.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
              </select>
            </label>
          </div>
          <label class="bc-field"><span>Billing Address</span><textarea rows="2" name="address" class="bc-input" placeholder="Street, City, PIN">${esc(existing?.address || '')}</textarea></label>
          <label class="bc-field"><span>Shipping Address (optional)</span><input type="text" name="shippingAddress" class="bc-input" value="${esc(existing?.shippingAddress || '')}" placeholder="If different from billing address" /></label>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">${existing ? 'Save Changes' : 'Create Client'}</button>
          </div>
        </form>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );

  const gstInput = host.querySelector('#cl-gstin-input');
  const gstHint = host.querySelector('#cl-gstin-hint');
  const stateSel = host.querySelector('#cl-state-select');
  gstInput?.addEventListener('input', () => {
    const val = gstInput.value.toUpperCase();
    gstInput.value = val;
    const chk = validateGstin(val);
    if (gstHint) {
      gstHint.textContent = chk.message;
      gstHint.className = `bc-text-xs ${chk.valid ? 'bc-accent-text' : 'bc-kpi-danger'}`;
    }
    if (chk.stateCode && stateSel) stateSel.value = chk.stateCode;
  });

  host.querySelector('#client-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const savedId = existing?.id || uid('cl');
    const stObj = getStateByCode(f.stateCode.value);
    const data = {
      id: savedId,
      name: f.name.value.trim(),
      contactName: f.contactName.value.trim(),
      currency: f.currency.value,
      email: f.email.value.trim(),
      phone: f.phone.value.trim(),
      address: f.address.value.trim(),
      shippingAddress: f.shippingAddress.value.trim(),
      stateCode: stObj?.code || '',
      state: stObj?.name || '',
      taxId: f.taxId.value.trim().toUpperCase(),
      createdAt: existing?.createdAt || todayIso(),
    };
    ctx.updateState((s) => {
      const idx = s.clients.findIndex((c) => c.id === savedId);
      if (idx >= 0) s.clients[idx] = { ...s.clients[idx], ...data };
      else s.clients.unshift(data);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Client updated.' : 'Client added!', 'success');
    onSaved?.(savedId);
  });
}

function bindClientsEvents(root, ctx) {
  root.querySelectorAll('[data-action="add-client"]').forEach((btn) =>
    btn.addEventListener('click', () => openClientModal(null, ctx)),
  );
  root.querySelectorAll('[data-action="edit-client"]').forEach((btn) =>
    btn.addEventListener('click', () => openClientModal(btn.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="client-statement"]').forEach((btn) =>
    btn.addEventListener('click', () => openStatementModal(btn.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="delete-client"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = getClientById(btn.dataset.id);
      if (!c) return;
      ctx.confirm(`Delete client "${c.name}"?`, 'Existing invoices stay intact.', () => {
        ctx.updateState((s) => {
          s.clients = s.clients.filter((cl) => cl.id !== c.id);
        });
        ctx.toast('Client removed.', 'info');
      });
    });
  });
  root.querySelector('[data-action="export-clients-csv"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    exportClientsCsv(s.clients, s.documents);
    ctx.toast('Exported clients CSV.', 'success');
  });
}

Object.defineProperty(__exp, "renderClientsView", { get: () => renderClientsView, enumerable: true });
Object.defineProperty(__exp, "openClientModal", { get: () => openClientModal, enumerable: true });
Object.defineProperty(__exp, "bindClientsEvents", { get: () => bindClientsEvents, enumerable: true });

  };
  __mods["src/lib/exports.js"] = function(__exp, __req) {
const { buildCsv, computeDocumentTotals, getEffectiveStatus } = __req("src/lib/format.js");
const { formatPlaceOfSupply } = __req("src/lib/india.js");
const { getClientById } = __req("src/lib/store.js");
function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportDocumentsCsv(documents) {
  const headers = [
    'Number',
    'PO Number',
    'Type',
    'Status',
    'Client',
    'Place of Supply',
    'Issue Date',
    'Due Date',
    'Currency',
    'Subtotal',
    'Discount',
    'Taxable Value',
    'CGST',
    'SGST',
    'IGST',
    'Tax Total',
    'Grand Total',
    'Paid',
    'Balance Due',
    'Tax Mode',
  ];
  const rows = documents.map((doc) => {
    const t = computeDocumentTotals(doc);
    const client = getClientById(doc.clientId);
    return [
      doc.number,
      doc.poNumber || '',
      doc.type,
      getEffectiveStatus(doc),
      client?.name || '',
      formatPlaceOfSupply(doc.placeOfSupply || client?.stateCode || ''),
      doc.issueDate,
      doc.dueDate,
      doc.currency,
      t.subtotal.toFixed(2),
      t.totalDiscount.toFixed(2),
      t.taxableAmount.toFixed(2),
      t.cgst.toFixed(2),
      t.sgst.toFixed(2),
      t.igst.toFixed(2),
      t.taxTotal.toFixed(2),
      t.total.toFixed(2),
      t.amountPaid.toFixed(2),
      t.balanceDue.toFixed(2),
      doc.taxMode || 'gst_intra',
    ];
  });
  downloadFile(`billcraft-documents-${new Date().toISOString().slice(0, 10)}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

function exportClientsCsv(clients, documents) {
  const headers = ['Client Name', 'Contact', 'Email', 'Phone', 'State', 'GSTIN / Tax ID', 'Currency', 'Total Billed', 'Total Paid', 'Balance Due'];
  const rows = clients.map((c) => {
    const clientInvoices = documents.filter((d) => d.clientId === c.id && d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
    const billed = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
    const paid = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).amountPaid, 0);
    const due = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0);
    return [c.name, c.contactName, c.email, c.phone, c.state || '', c.taxId || '', c.currency, billed.toFixed(2), paid.toFixed(2), due.toFixed(2)];
  });
  downloadFile(`billcraft-clients-${new Date().toISOString().slice(0, 10)}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

function exportExpensesCsv(expenses) {
  const headers = ['Date', 'Category', 'Vendor', 'Currency', 'Amount', 'Note'];
  const rows = expenses.map((e) => [e.date, e.category, e.vendor, e.currency, Number(e.amount || 0).toFixed(2), e.note]);
  downloadFile(`billcraft-expenses-${new Date().toISOString().slice(0, 10)}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

function exportGstReportCsv(invoices, periodLabel = 'all') {
  const headers = [
    'Invoice Number',
    'Invoice Date',
    'Receiver Name',
    'Receiver GSTIN',
    'Place of Supply',
    'Supply Type',
    'Currency',
    'Taxable Value',
    'Default Rate (%)',
    'CGST',
    'SGST',
    'IGST',
    'Total Tax',
    'Invoice Value',
  ];
  const rows = invoices
    .filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void')
    .map((doc) => {
      const t = computeDocumentTotals(doc);
      const c = getClientById(doc.clientId);
      const supplyType = doc.taxMode === 'gst_intra' ? 'Intra-State' : doc.taxMode === 'gst_inter' ? 'Inter-State' : doc.taxMode || 'None';
      return [
        doc.number,
        doc.issueDate,
        c?.name || '',
        c?.taxId || 'Unregistered / B2C',
        formatPlaceOfSupply(doc.placeOfSupply || c?.stateCode || c?.state || ''),
        supplyType,
        doc.currency,
        t.taxableAmount.toFixed(2),
        t.hasLineTax ? 'Mixed' : String(doc.taxRate || 0),
        t.cgst.toFixed(2),
        t.sgst.toFixed(2),
        t.igst.toFixed(2),
        t.taxTotal.toFixed(2),
        t.total.toFixed(2),
      ];
    });
  const slug = String(periodLabel).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadFile(`billcraft-gst-register-${slug}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

Object.defineProperty(__exp, "downloadFile", { get: () => downloadFile, enumerable: true });
Object.defineProperty(__exp, "exportDocumentsCsv", { get: () => exportDocumentsCsv, enumerable: true });
Object.defineProperty(__exp, "exportClientsCsv", { get: () => exportClientsCsv, enumerable: true });
Object.defineProperty(__exp, "exportExpensesCsv", { get: () => exportExpensesCsv, enumerable: true });
Object.defineProperty(__exp, "exportGstReportCsv", { get: () => exportGstReportCsv, enumerable: true });

  };
  __mods["src/views/dashboard.js"] = function(__exp, __req) {
const { getCurrentUser } = __req("src/lib/auth.js");
const { renderCashflowChart, renderStatusDonut } = __req("src/lib/charts.js");
const { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, monthKey, todayIso } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { getClientById, loadSampleData } = __req("src/lib/store.js");
function renderDashboardView(state) {
  const defaultCur = state.business.defaultCurrency || 'INR';
  const invoices = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
  const primaryInvoices = invoices.filter((d) => (d.currency || defaultCur) === defaultCur);
  const otherCurInvoices = invoices.filter((d) => (d.currency || defaultCur) !== defaultCur);
  const primaryExpenses = state.expenses.filter((e) => (e.currency || defaultCur) === defaultCur);

  let totalBilled = 0;
  let totalCollected = 0;
  let totalPending = 0;
  let totalOverdue = 0;
  let totalGst = 0;
  const statusCounts = { paid: 0, sent: 0, partial: 0, overdue: 0, draft: 0 };

  for (const inv of invoices) {
    const st = getEffectiveStatus(inv);
    if (statusCounts[st] !== undefined) statusCounts[st]++;
  }

  for (const inv of primaryInvoices) {
    const t = computeDocumentTotals(inv);
    const st = getEffectiveStatus(inv);
    totalBilled += t.total;
    totalCollected += t.amountPaid;
    totalGst += t.taxTotal;
    if (st === 'overdue') totalOverdue += t.balanceDue;
    else if (st !== 'paid' && st !== 'draft') totalPending += t.balanceDue;
  }

  const totalExpenses = primaryExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const netProfit = totalCollected - totalExpenses;

  const now = new Date();
  const series = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    let revenue = 0;
    for (const inv of primaryInvoices) {
      for (const p of inv.payments || []) {
        if (monthKey(p.date) === key) revenue += Number(p.amount || 0);
      }
      if (!inv.payments?.length && inv.status === 'paid' && monthKey(inv.issueDate) === key) {
        revenue += computeDocumentTotals(inv).total;
      }
    }
    const expenses = primaryExpenses.filter((e) => monthKey(e.date) === key).reduce((s, e) => s + Number(e.amount || 0), 0);
    series.push({ key, label, revenue, expenses });
  }

  const overdueList = invoices
    .filter((d) => getEffectiveStatus(d) === 'overdue')
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));

  const recentDocs = [...state.documents]
    .sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || ''))
    .slice(0, 6);

  const otherSummary = {};
  for (const inv of otherCurInvoices) {
    const cur = inv.currency || 'USD';
    const t = computeDocumentTotals(inv);
    otherSummary[cur] = otherSummary[cur] || { billed: 0, due: 0 };
    otherSummary[cur].billed += t.total;
    otherSummary[cur].due += t.balanceDue;
  }

  const needsSetup = !state.onboardingComplete || !state.business.name;
  const user = getCurrentUser();

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Overview</h1>
          <p class="bc-page-sub">
            ${state.isDemoData ? 'Viewing sample Indian GST agency data.' : `Welcome${user?.name ? ', ' + esc(user.name) : ''}! Financial summary in ${esc(defaultCur)} as of ${formatDate(todayIso())}.`}
          </p>
        </div>
        <div class="bc-head-actions">
          <a href="#/builder?type=quote" class="bc-btn bc-btn-secondary">${icon('plus', 15)} New Quote</a>
          <a href="${needsSetup ? '#/setup' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">${icon('plus', 15)} Make Invoice</a>
        </div>
      </div>

      ${
        needsSetup
          ? `<div class="bc-setup-cta-card">
              <div>
                <h3>${icon('wand', 18)} Finish your 60-second Company & GST Setup</h3>
                <p>Add your company name, GSTIN, state (for auto CGST/SGST vs IGST), UPI ID, and signature before sending your first invoice.</p>
              </div>
              <div class="bc-inline-group">
                <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-action="load-sample">Load Sample Data</button>
                <a href="#/setup" class="bc-btn bc-btn-primary">${icon('arrowRight', 15)} Start Setup Wizard</a>
              </div>
            </div>`
          : ''
      }

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Collected Revenue (${esc(defaultCur)})</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalCollected, defaultCur))}</div>
          <div class="bc-kpi-meta">Out of ${esc(formatMoney(totalBilled, defaultCur))} billed</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Pending Payment</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalPending, defaultCur))}</div>
          <div class="bc-kpi-meta">${statusCounts.sent + statusCounts.partial} open invoice(s)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Overdue</div>
          <div class="bc-kpi-val ${totalOverdue > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(totalOverdue, defaultCur))}</div>
          <div class="bc-kpi-meta">${statusCounts.overdue} invoice(s) past due</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Net Profit / GST</div>
          <div class="bc-kpi-val">${esc(formatMoney(netProfit, defaultCur))}</div>
          <div class="bc-kpi-meta"><a href="#/gst-report" class="bc-link-sm">GST collected: ${esc(formatMoney(totalGst, defaultCur))}</a></div>
        </div>
      </div>

      ${
        Object.keys(otherSummary).length
          ? `<div class="bc-multi-cur-bar">
              <span>Other currencies tracked separately:</span>
              ${Object.entries(otherSummary)
                .map(([cur, v]) => `<span class="bc-chip">${esc(cur)}: ${esc(formatMoney(v.billed, cur))} billed (${esc(formatMoney(v.due, cur))} due)</span>`)
                .join('')}
            </div>`
          : ''
      }

      <div class="bc-dash-grid">
        <div class="bc-card">
          <div class="bc-card-head">
            <h3>6-Month Cashflow (${esc(defaultCur)})</h3>
            <a href="#/expenses" class="bc-link-sm">Expenses ${icon('arrowRight', 13)}</a>
          </div>
          ${renderCashflowChart(series, defaultCur)}
        </div>
        <div class="bc-card">
          <div class="bc-card-head">
            <h3>Invoice Status</h3>
            <a href="#/documents" class="bc-link-sm">View all ${icon('arrowRight', 13)}</a>
          </div>
          ${renderStatusDonut([
            { label: 'Paid', count: statusCounts.paid, color: '#059669' },
            { label: 'Sent', count: statusCounts.sent, color: '#0284c7' },
            { label: 'Partial', count: statusCounts.partial, color: '#d97706' },
            { label: 'Overdue', count: statusCounts.overdue, color: '#dc2626' },
            { label: 'Draft', count: statusCounts.draft, color: '#94a3b8' },
          ])}
        </div>
      </div>

      ${
        overdueList.length
          ? `<div class="bc-card bc-alert-card">
              <div class="bc-card-head">
                <h3 class="bc-danger-title">${icon('alert', 17)} Overdue Follow-Ups (${overdueList.length})</h3>
                <span class="bc-text-sm bc-text-muted">Send a WhatsApp or Email nudge in 1 click</span>
              </div>
              <div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Invoice</th><th>Client</th><th>Due Date</th><th class="bc-num">Balance Due</th><th class="bc-right">Action</th></tr></thead>
                  <tbody>
                    ${overdueList
                      .map((doc) => {
                        const c = getClientById(doc.clientId);
                        const t = computeDocumentTotals(doc);
                        return `<tr>
                          <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a></td>
                          <td>${esc(c?.name || 'Unknown')}</td>
                          <td>${esc(formatDate(doc.dueDate))}</td>
                          <td class="bc-num"><strong>${esc(formatMoney(t.balanceDue, doc.currency))}</strong></td>
                          <td class="bc-right">
                            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-action="remind-doc" data-id="${esc(doc.id)}">${icon('message', 13)} Remind</button>
                          </td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>
            </div>`
          : ''
      }

      <div class="bc-card">
        <div class="bc-card-head">
          <h3>Recent Invoices & Quotes</h3>
          <a href="#/documents" class="bc-link-sm">All documents ${icon('arrowRight', 13)}</a>
        </div>
        ${
          recentDocs.length
            ? `<div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Number</th><th>Type</th><th>Client</th><th>Issue Date</th><th>Status</th><th class="bc-num">Total</th></tr></thead>
                  <tbody>
                    ${recentDocs
                      .map((doc) => {
                        const c = getClientById(doc.clientId);
                        const t = computeDocumentTotals(doc);
                        const st = getEffectiveStatus(doc);
                        return `<tr>
                          <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a></td>
                          <td><span class="bc-type-tag">${doc.type === 'quote' ? 'Quote' : 'Invoice'}</span></td>
                          <td>${esc(c?.name || '—')}</td>
                          <td>${esc(formatDate(doc.issueDate))}</td>
                          <td><span class="bc-badge bc-badge-${esc(st)}">${esc(st)}</span></td>
                          <td class="bc-num"><strong>${esc(formatMoney(t.total, doc.currency))}</strong></td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="bc-empty">
                <p>No invoices yet. Set up your company & GST details or create your first invoice now.</p>
                <div class="bc-inline-group" style="justify-content:center;">
                  <a href="${needsSetup ? '#/setup' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">Make First Invoice</a>
                  <button type="button" class="bc-btn bc-btn-secondary" data-action="load-sample">Load Sample Data</button>
                </div>
              </div>`
        }
      </div>
    </div>
  `;
}

function bindDashboardEvents(root, ctx) {
  root.querySelectorAll('[data-action="remind-doc"]').forEach((b) =>
    b.addEventListener('click', () => ctx.openReminderModal(b.dataset.id)),
  );
  root.querySelectorAll('[data-action="load-sample"]').forEach((b) =>
    b.addEventListener('click', () => {
      loadSampleData(getCurrentUser());
      ctx.toast('Sample Indian GST agency data loaded!', 'success');
    }),
  );
}

Object.defineProperty(__exp, "renderDashboardView", { get: () => renderDashboardView, enumerable: true });
Object.defineProperty(__exp, "bindDashboardEvents", { get: () => bindDashboardEvents, enumerable: true });

  };
  __mods["src/lib/charts.js"] = function(__exp, __req) {
const { esc, formatMoney } = __req("src/lib/format.js");
/**
 * Lightweight, crisp inline SVG cashflow bar chart (Revenue vs Expenses).
 */
function renderCashflowChart(series, currency = 'USD') {
  const width = 560;
  const height = 210;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const chartW = width - padL - padR;
  const chartH = height - padT - padB;

  const maxVal = Math.max(100, ...series.flatMap((d) => [d.revenue, d.expenses]));
  const stepCount = 4;
  const niceMax = Math.ceil(maxVal / 100) * 100;

  let gridLines = '';
  for (let i = 0; i <= stepCount; i++) {
    const val = (niceMax / stepCount) * i;
    const y = padT + chartH - (val / niceMax) * chartH;
    const label = val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : Math.round(val);
    gridLines += `
      <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--bc-border)" stroke-dasharray="${i === 0 ? '0' : '3 3'}" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--bc-text-muted)" font-size="11">${esc(label)}</text>
    `;
  }

  const slotW = chartW / Math.max(1, series.length);
  const barW = Math.min(22, Math.max(10, slotW * 0.28));

  const bars = series
    .map((d, idx) => {
      const cx = padL + idx * slotW + slotW / 2;
      const revH = Math.max(d.revenue > 0 ? 3 : 0, (d.revenue / niceMax) * chartH);
      const expH = Math.max(d.expenses > 0 ? 3 : 0, (d.expenses / niceMax) * chartH);
      const revY = padT + chartH - revH;
      const expY = padT + chartH - expH;
      return `
        <g class="bc-chart-group">
          <rect x="${cx - barW - 2}" y="${revY}" width="${barW}" height="${revH}" rx="4" fill="#059669">
            <title>${esc(d.label)} Collected: ${esc(formatMoney(d.revenue, currency))}</title>
          </rect>
          <rect x="${cx + 2}" y="${expY}" width="${barW}" height="${expH}" rx="4" fill="#cbd5e1">
            <title>${esc(d.label)} Expenses: ${esc(formatMoney(d.expenses, currency))}</title>
          </rect>
          <text x="${cx}" y="${height - 10}" text-anchor="middle" fill="var(--bc-text-muted)" font-size="11">${esc(d.label)}</text>
        </g>`;
    })
    .join('');

  return `
    <div class="bc-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="bc-svg-chart" role="img" aria-label="6-month revenue vs expenses chart">
        ${gridLines}
        ${bars}
      </svg>
      <div class="bc-chart-legend">
        <span><i class="bc-dot" style="background:#059669"></i> Revenue</span>
        <span><i class="bc-dot" style="background:#cbd5e1"></i> Expenses</span>
      </div>
    </div>`;
}

/**
 * Clean donut chart for invoice status distribution.
 */
function renderStatusDonut(segments) {
  const total = segments.reduce((s, seg) => s + seg.count, 0);
  const size = 148;
  const r = 52;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const circles =
    total === 0
      ? `<circle cx="74" cy="74" r="${r}" fill="none" stroke="var(--bc-border)" stroke-width="16" />`
      : segments
          .filter((seg) => seg.count > 0)
          .map((seg) => {
            const frac = seg.count / total;
            const dash = frac * circ;
            const el = `<circle cx="74" cy="74" r="${r}" fill="none" stroke="${seg.color}" stroke-width="16" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 74 74)"><title>${esc(seg.label)}: ${seg.count}</title></circle>`;
            offset += dash;
            return el;
          })
          .join('');

  const legend = segments
    .map(
      (seg) => `
      <div class="bc-donut-row">
        <span class="bc-donut-label"><i class="bc-dot" style="background:${seg.color}"></i>${esc(seg.label)}</span>
        <strong>${seg.count}</strong>
      </div>`,
    )
    .join('');

  return `
    <div class="bc-donut-wrap">
      <div class="bc-donut-svg-box">
        <svg viewBox="0 0 ${size} ${size}" width="148" height="148" role="img" aria-label="Invoice status breakdown">
          ${circles}
          <text x="74" y="71" text-anchor="middle" fill="var(--bc-text)" font-size="22" font-weight="700">${total}</text>
          <text x="74" y="88" text-anchor="middle" fill="var(--bc-text-muted)" font-size="11">Invoices</text>
        </svg>
      </div>
      <div class="bc-donut-legend">${legend}</div>
    </div>`;
}

Object.defineProperty(__exp, "renderCashflowChart", { get: () => renderCashflowChart, enumerable: true });
Object.defineProperty(__exp, "renderStatusDonut", { get: () => renderStatusDonut, enumerable: true });

  };
  __mods["src/views/documents.js"] = function(__exp, __req) {
const { exportDocumentsCsv, exportGstReportCsv } = __req("src/lib/exports.js");
const { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { bumpSequence, convertQuoteToInvoice, generateNextNumber, getClientById, getDocumentById } = __req("src/lib/store.js");
let activeFilter = 'all';
let searchQuery = '';

function renderDocumentsView(state) {
  const docs = state.documents.filter((doc) => {
    const st = getEffectiveStatus(doc);
    if (activeFilter === 'quotes' && doc.type !== 'quote') return false;
    if (activeFilter === 'invoices' && doc.type !== 'invoice') return false;
    if (['paid', 'overdue', 'draft', 'sent', 'partial', 'void'].includes(activeFilter) && st !== activeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const c = getClientById(doc.clientId);
      const hay = `${doc.number} ${doc.poNumber || ''} ${c?.name || ''} ${c?.email || ''} ${doc.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filters = [
    ['all', 'All'],
    ['invoices', 'Invoices'],
    ['quotes', 'Quotes'],
    ['overdue', 'Overdue'],
    ['sent', 'Sent'],
    ['partial', 'Partial'],
    ['paid', 'Paid'],
    ['draft', 'Draft'],
    ['void', 'Void'],
  ];

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Invoices & Quotes</h1>
          <p class="bc-page-sub">Search, filter, record UPI/bank payments, convert quotes, void, and export GST CSVs.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-docs-csv">${icon('download', 15)} Export CSV</button>
          <a href="#/gst-report" class="bc-btn bc-btn-secondary">${icon('tax', 15)} GST Report</a>
          <a href="#/builder?type=quote" class="bc-btn bc-btn-secondary">${icon('plus', 15)} Quote</a>
          <a href="#/builder?type=invoice" class="bc-btn bc-btn-primary">${icon('plus', 15)} Invoice</a>
        </div>
      </div>

      <div class="bc-card">
        <div class="bc-toolbar">
          <div class="bc-filter-pills">
            ${filters.map(([k, lbl]) => `<button type="button" class="bc-pill ${activeFilter === k ? 'active' : ''}" data-filter="${k}">${lbl}</button>`).join('')}
          </div>
          <div class="bc-search-box">
            ${icon('search', 15)}
            <input type="search" id="docs-search" placeholder="Search invoice #, PO #, client..." value="${esc(searchQuery)}" />
          </div>
        </div>

        ${
          docs.length
            ? `<div class="bc-table-wrap">
                <table class="bc-table">
                  <thead>
                    <tr>
                      <th>Number</th>
                      <th>Client</th>
                      <th>Issued</th>
                      <th>Due / Valid</th>
                      <th>Status</th>
                      <th class="bc-num">Total</th>
                      <th class="bc-num">Balance</th>
                      <th class="bc-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${docs
                      .map((doc) => {
                        const c = getClientById(doc.clientId);
                        const t = computeDocumentTotals(doc);
                        const st = getEffectiveStatus(doc);
                        return `<tr>
                          <td>
                            <a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a>
                            <div class="bc-text-xs bc-text-muted">${doc.type === 'quote' ? 'Quote' : 'Invoice'}${doc.convertedFrom ? ' · from ' + esc(doc.convertedFrom) : ''}</div>
                          </td>
                          <td>${esc(c?.name || 'No client')}</td>
                          <td>${esc(formatDate(doc.issueDate))}</td>
                          <td>${esc(formatDate(doc.dueDate))}</td>
                          <td><span class="bc-badge bc-badge-${esc(st)}">${esc(st)}</span></td>
                          <td class="bc-num">${esc(formatMoney(t.total, doc.currency))}</td>
                          <td class="bc-num"><strong>${doc.type === 'quote' || st === 'void' ? '—' : esc(formatMoney(t.balanceDue, doc.currency))}</strong></td>
                          <td class="bc-right">
                            <div class="bc-row-actions">
                              <a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-icon-btn" title="Edit & Print PDF">${icon('edit', 15)}</a>
                              ${
                                doc.type === 'quote'
                                  ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Convert Quote to Invoice" data-action="convert-quote" data-id="${esc(doc.id)}">${icon('convert', 15)}</button>`
                                  : st !== 'paid' && st !== 'void'
                                    ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Record Payment" data-action="record-payment" data-id="${esc(doc.id)}">${icon('dollar', 15)}</button>`
                                    : ''
                              }
                              ${
                                doc.type === 'invoice' && st !== 'void'
                                  ? `<button type="button" class="bc-icon-btn" title="Mark Void" data-action="void-doc" data-id="${esc(doc.id)}">${icon('ban', 14)}</button>`
                                  : ''
                              }
                              <button type="button" class="bc-icon-btn" title="Send Reminder / Share" data-action="remind-doc" data-id="${esc(doc.id)}">${icon('message', 15)}</button>
                              <button type="button" class="bc-icon-btn" title="Duplicate" data-action="duplicate-doc" data-id="${esc(doc.id)}">${icon('copy', 15)}</button>
                              <button type="button" class="bc-icon-btn bc-danger-icon" title="Delete" data-action="delete-doc" data-id="${esc(doc.id)}">${icon('trash', 15)}</button>
                            </div>
                          </td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="bc-empty">
                <p>No documents match this filter yet.</p>
                <a href="#/builder?type=invoice" class="bc-btn bc-btn-primary">Make Invoice</a>
              </div>`
        }
      </div>
    </div>
  `;
}

function openRecordPaymentModal(docId, ctx) {
  const doc = getDocumentById(docId);
  if (!doc) return;
  const totals = computeDocumentTotals(doc);
  const host = document.getElementById('modal-host');
  if (!host) return;

  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Record Payment">
        <div class="bc-modal-head">
          <div>
            <h2 class="bc-modal-title">Record Payment — ${esc(doc.number)}</h2>
            <p class="bc-modal-sub">Remaining balance: <strong>${esc(formatMoney(totals.balanceDue, doc.currency))}</strong></p>
          </div>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="pay-form">
          <div class="bc-field-row">
            <label class="bc-field"><span>Amount (${esc(doc.currency)})</span><input type="number" step="0.01" min="0.01" name="amount" class="bc-input" value="${totals.balanceDue.toFixed(2)}" required /></label>
            <label class="bc-field"><span>Payment Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
          </div>
          <label class="bc-field"><span>Method</span>
            <select name="method" class="bc-input">
              <option>UPI</option>
              <option>Bank Transfer (NEFT/IMPS/RTGS)</option>
              <option>Card / Razorpay</option>
              <option>PayPal / Wise</option>
              <option>Cash / Cheque</option>
            </select>
          </label>
          <label class="bc-field"><span>UTR / Reference Note</span><input type="text" name="note" class="bc-input" placeholder="e.g. UTR #631920..." /></label>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">Save Payment</button>
          </div>
        </form>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );

  host.querySelector('#pay-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const amount = Number(f.amount.value);
    if (!Number.isFinite(amount) || amount <= 0) return;
    ctx.updateState((s) => {
      const target = s.documents.find((d) => d.id === docId);
      if (!target) return;
      target.payments = target.payments || [];
      target.payments.push({ id: uid('pay'), date: f.date.value || todayIso(), amount, method: f.method.value, note: f.note.value.trim() });
      const nt = computeDocumentTotals(target);
      target.status = nt.balanceDue <= 0.005 ? 'paid' : 'partial';
    });
    host.innerHTML = '';
    ctx.toast(`Payment of ${formatMoney(amount, doc.currency)} recorded.`, 'success');
  });
}

function bindDocumentsEvents(root, ctx) {
  root.querySelectorAll('[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeFilter = btn.dataset.filter;
      ctx.rerender();
    });
  });

  const search = root.querySelector('#docs-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('docs-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });

  root.querySelector('[data-action="export-docs-csv"]')?.addEventListener('click', () => {
    exportDocumentsCsv(ctx.getState().documents);
    ctx.toast('Exported documents CSV.', 'success');
  });

  root.querySelectorAll('[data-action="convert-quote"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const newId = convertQuoteToInvoice(btn.dataset.id);
      if (newId) {
        ctx.toast('Quote converted to invoice!', 'success');
        window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
      }
    });
  });

  root.querySelectorAll('[data-action="record-payment"]').forEach((btn) =>
    btn.addEventListener('click', () => openRecordPaymentModal(btn.dataset.id, ctx)),
  );

  root.querySelectorAll('[data-action="void-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = getDocumentById(btn.dataset.id);
      if (!doc) return;
      ctx.confirm(`Mark ${doc.number} as VOID?`, 'It stays in your records for audit history but is excluded from revenue & GST reports.', () => {
        ctx.updateState((s) => {
          const target = s.documents.find((d) => d.id === doc.id);
          if (target) target.status = 'void';
        });
        ctx.toast(`${doc.number} marked void.`, 'info');
      });
    });
  });

  root.querySelectorAll('[data-action="remind-doc"]').forEach((btn) =>
    btn.addEventListener('click', () => ctx.openReminderModal(btn.dataset.id)),
  );

  root.querySelectorAll('[data-action="duplicate-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const orig = getDocumentById(btn.dataset.id);
      if (!orig) return;
      const newId = uid('doc');
      ctx.updateState((s) => {
        const copy = JSON.parse(JSON.stringify(orig));
        copy.id = newId;
        copy.number = generateNextNumber(orig.type);
        copy.issueDate = todayIso();
        copy.status = 'draft';
        copy.payments = [];
        copy.createdAt = todayIso();
        delete copy.convertedFrom;
        s.documents.unshift(copy);
        bumpSequence(orig.type);
      });
      ctx.toast('Document duplicated as draft.', 'success');
      window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
    });
  });

  root.querySelectorAll('[data-action="delete-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = getDocumentById(btn.dataset.id);
      if (!doc) return;
      ctx.confirm(`Delete ${doc.number}?`, 'This cannot be undone.', () => {
        ctx.updateState((s) => {
          s.documents = s.documents.filter((d) => d.id !== doc.id);
        });
        ctx.toast(`${doc.number} deleted.`, 'info');
      });
    });
  });
}

Object.defineProperty(__exp, "renderDocumentsView", { get: () => renderDocumentsView, enumerable: true });
Object.defineProperty(__exp, "openRecordPaymentModal", { get: () => openRecordPaymentModal, enumerable: true });
Object.defineProperty(__exp, "bindDocumentsEvents", { get: () => bindDocumentsEvents, enumerable: true });

  };
  __mods["src/views/expenses.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { exportExpensesCsv } = __req("src/lib/exports.js");
const { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
function renderExpensesView(state) {
  const defaultCur = state.business.defaultCurrency || 'INR';
  const primaryExpenses = state.expenses.filter((e) => (e.currency || defaultCur) === defaultCur);
  const totalExp = primaryExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const totalRev = state.documents
    .filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || defaultCur) === defaultCur)
    .reduce((s, d) => s + computeDocumentTotals(d).amountPaid, 0);
  const profit = totalRev - totalExp;

  const byCategory = {};
  for (const e of primaryExpenses) {
    byCategory[e.category] = (byCategory[e.category] || 0) + Number(e.amount || 0);
  }
  const catEntries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Expenses & Profit</h1>
          <p class="bc-page-sub">Track tax-deductible costs alongside collected revenue in ${esc(defaultCur)}.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-exp-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-expense">${icon('plus', 15)} Log Expense</button>
        </div>
      </div>

      <div class="bc-kpi-grid bc-kpi-3">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Collected Revenue (${esc(defaultCur)})</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalRev, defaultCur))}</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Total Expenses (${esc(defaultCur)})</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalExp, defaultCur))}</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Estimated Net Profit</div>
          <div class="bc-kpi-val ${profit < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(profit, defaultCur))}</div>
        </div>
      </div>

      <div class="bc-dash-grid">
        <div class="bc-card">
          <h3>Expense Ledger</h3>
          ${
            state.expenses.length
              ? `<div class="bc-table-wrap">
                  <table class="bc-table">
                    <thead><tr><th>Date</th><th>Vendor</th><th>Category</th><th class="bc-num">Amount</th><th class="bc-right"></th></tr></thead>
                    <tbody>
                      ${[...state.expenses]
                        .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                        .map(
                          (e) => `<tr>
                            <td>${esc(formatDate(e.date))}</td>
                            <td><strong>${esc(e.vendor || 'Expense')}</strong>${e.note ? `<div class="bc-text-xs bc-text-muted">${esc(e.note)}</div>` : ''}</td>
                            <td><span class="bc-type-tag">${esc(e.category)}</span></td>
                            <td class="bc-num"><strong>${esc(formatMoney(e.amount, e.currency || defaultCur))}</strong></td>
                            <td class="bc-right"><button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-expense" data-id="${esc(e.id)}" title="Delete">${icon('trash', 14)}</button></td>
                          </tr>`,
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
              : `<div class="bc-empty"><p>No expenses logged yet.</p></div>`
          }
        </div>

        <div class="bc-card">
          <h3>By Category (${esc(defaultCur)})</h3>
          ${
            catEntries.length
              ? `<div class="bc-cat-bars">
                  ${catEntries
                    .map(([cat, amt]) => {
                      const pct = totalExp > 0 ? Math.round((amt / totalExp) * 100) : 0;
                      return `<div class="bc-cat-row">
                        <div class="bc-cat-top"><span>${esc(cat)}</span><strong>${esc(formatMoney(amt, defaultCur))} (${pct}%)</strong></div>
                        <div class="bc-bar-track"><div class="bc-bar-fill" style="width:${pct}%"></div></div>
                      </div>`;
                    })
                    .join('')}
                </div>`
              : `<div class="bc-empty"><p>Log expenses to see category breakdown.</p></div>`
          }
        </div>
      </div>
    </div>
  `;
}

function bindExpensesEvents(root, ctx) {
  root.querySelector('[data-action="export-exp-csv"]')?.addEventListener('click', () => {
    exportExpensesCsv(ctx.getState().expenses);
    ctx.toast('Exported expenses CSV.', 'success');
  });

  root.querySelector('[data-action="add-expense"]')?.addEventListener('click', () => {
    const host = document.getElementById('modal-host');
    const defaultCur = ctx.getState().business.defaultCurrency || 'INR';
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Log Expense">
          <div class="bc-modal-head">
            <h2 class="bc-modal-title">Log Business Expense</h2>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
          <form class="bc-modal-body bc-form-stack" id="exp-form">
            <div class="bc-field-row">
              <label class="bc-field"><span>Vendor / Item *</span><input type="text" name="vendor" class="bc-input" required placeholder="e.g. Jio Fiber, Figma, Domain" /></label>
              <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
            </div>
            <div class="bc-field-row">
              <label class="bc-field"><span>Category</span>
                <select name="category" class="bc-input">${APP_CONFIG.expenseCategories.map((c) => `<option>${esc(c)}</option>`).join('')}</select>
              </label>
              <label class="bc-field"><span>Currency</span>
                <select name="currency" class="bc-input">${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code}</option>`).join('')}</select>
              </label>
            </div>
            <label class="bc-field"><span>Amount *</span><input type="number" step="0.01" min="0.01" name="amount" class="bc-input" required /></label>
            <label class="bc-field"><span>Note / Bill Ref</span><input type="text" name="note" class="bc-input" placeholder="Optional memo" /></label>
            <div class="bc-modal-foot">
              <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
              <button type="submit" class="bc-btn bc-btn-primary">Save Expense</button>
            </div>
          </form>
        </div>
      </div>`;
    host.querySelectorAll('[data-modal-close]').forEach((el) =>
      el.addEventListener('click', (e) => {
        if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
      }),
    );
    host.querySelector('#exp-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      ctx.updateState((s) => {
        s.expenses.unshift({
          id: uid('exp'),
          date: f.date.value || todayIso(),
          vendor: f.vendor.value.trim(),
          category: f.category.value,
          currency: f.currency.value,
          amount: Number(f.amount.value) || 0,
          note: f.note.value.trim(),
        });
      });
      host.innerHTML = '';
      ctx.toast('Expense logged.', 'success');
    });
  });

  root.querySelectorAll('[data-action="delete-expense"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.updateState((s) => {
        s.expenses = s.expenses.filter((e) => e.id !== btn.dataset.id);
      });
      ctx.toast('Expense removed.', 'info');
    });
  });
}

Object.defineProperty(__exp, "renderExpensesView", { get: () => renderExpensesView, enumerable: true });
Object.defineProperty(__exp, "bindExpensesEvents", { get: () => bindExpensesEvents, enumerable: true });

  };
  __mods["src/views/gst_report.js"] = function(__exp, __req) {
const { exportGstReportCsv } = __req("src/lib/exports.js");
const { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, getIndianFY, getIndianQuarter, monthKey, todayIso } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { formatPlaceOfSupply } = __req("src/lib/india.js");
const { getClientById } = __req("src/lib/store.js");
let periodFilter = 'all'; // 'all' | 'month' | 'quarter' | 'fy'

function renderGstReportView(state) {
  const curMonth = monthKey(todayIso());
  const curQ = getIndianQuarter(todayIso());
  const curFy = getIndianFY(todayIso());
  const primaryCur = state.business.defaultCurrency || 'INR';

  const validInvoices = state.documents.filter((d) => {
    if (d.type !== 'invoice' || getEffectiveStatus(d) === 'void') return false;
    if ((d.currency || 'INR') !== primaryCur) return false;
    if (periodFilter === 'month') return monthKey(d.issueDate) === curMonth;
    if (periodFilter === 'quarter') return getIndianFY(d.issueDate) === curFy && getIndianQuarter(d.issueDate) === curQ;
    if (periodFilter === 'fy') return getIndianFY(d.issueDate) === curFy;
    return true;
  });

  let taxableSum = 0;
  let cgstSum = 0;
  let sgstSum = 0;
  let igstSum = 0;
  let totalTaxSum = 0;
  let grossSum = 0;
  let b2bCount = 0;

  const rows = validInvoices.map((doc) => {
    const t = computeDocumentTotals(doc);
    const c = getClientById(doc.clientId);
    taxableSum += t.taxableAmount;
    cgstSum += t.cgst;
    sgstSum += t.sgst;
    igstSum += t.igst;
    totalTaxSum += t.taxTotal;
    grossSum += t.total;
    if (c?.taxId) b2bCount++;
    return { doc, t, c };
  });

  const periodLabels = {
    all: 'All Time',
    month: 'This Month',
    quarter: `${curQ} ${curFy}`,
    fy: curFy,
  };

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">GST / Tax Report</h1>
          <p class="bc-page-sub">GSTR-1-style sales register for ${esc(periodLabels[periodFilter])} (${esc(primaryCur)} invoices, excluding void & drafts check before filing).</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-primary" data-action="export-gst-csv">${icon('download', 15)} Export GST Register CSV</button>
        </div>
      </div>

      <div class="bc-filter-pills">
        ${[
          ['all', 'All Time'],
          ['month', 'This Month'],
          ['quarter', `${curQ}`],
          ['fy', `${curFy}`],
        ]
          .map(([k, lbl]) => `<button type="button" class="bc-pill ${periodFilter === k ? 'active' : ''}" data-gst-period="${k}">${esc(lbl)}</button>`)
          .join('')}
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Taxable Value</div>
          <div class="bc-kpi-val">${esc(formatMoney(taxableSum, primaryCur))}</div>
          <div class="bc-kpi-meta">${rows.length} invoice(s) · ${b2bCount} B2B with GSTIN</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">CGST Collected</div>
          <div class="bc-kpi-val">${esc(formatMoney(cgstSum, primaryCur))}</div>
          <div class="bc-kpi-meta">Intra-state central share</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">SGST Collected</div>
          <div class="bc-kpi-val">${esc(formatMoney(sgstSum, primaryCur))}</div>
          <div class="bc-kpi-meta">Intra-state state share</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">IGST / Total GST</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalTaxSum, primaryCur))}</div>
          <div class="bc-kpi-meta">IGST: ${esc(formatMoney(igstSum, primaryCur))} · Gross: ${esc(formatMoney(grossSum, primaryCur))}</div>
        </div>
      </div>

      <div class="bc-card">
        <div class="bc-card-head">
          <h3>Tax Invoice Register (${rows.length})</h3>
          <span class="bc-text-xs bc-text-muted">Verify figures with your CA before filing GSTR-1 / GSTR-3B.</span>
        </div>
        ${
          rows.length
            ? `<div class="bc-table-wrap">
                <table class="bc-table">
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Date</th>
                      <th>Receiver</th>
                      <th>GSTIN</th>
                      <th>Place of Supply</th>
                      <th class="bc-num">Taxable</th>
                      <th class="bc-num">CGST</th>
                      <th class="bc-num">SGST</th>
                      <th class="bc-num">IGST</th>
                      <th class="bc-num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows
                      .map(
                        ({ doc, t, c }) => `<tr>
                          <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a></td>
                          <td>${esc(formatDate(doc.issueDate))}</td>
                          <td>${esc(c?.name || '—')}</td>
                          <td><span class="bc-text-xs">${esc(c?.taxId || 'B2C')}</span></td>
                          <td><span class="bc-text-xs">${esc(formatPlaceOfSupply(doc.placeOfSupply || c?.stateCode || c?.state || '—'))}</span></td>
                          <td class="bc-num">${esc(formatMoney(t.taxableAmount, primaryCur))}</td>
                          <td class="bc-num">${esc(formatMoney(t.cgst, primaryCur))}</td>
                          <td class="bc-num">${esc(formatMoney(t.sgst, primaryCur))}</td>
                          <td class="bc-num">${esc(formatMoney(t.igst, primaryCur))}</td>
                          <td class="bc-num"><strong>${esc(formatMoney(t.total, primaryCur))}</strong></td>
                        </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="bc-empty"><p>No ${esc(primaryCur)} invoices in this period yet.</p></div>`
        }
      </div>
    </div>
  `;
}

function bindGstReportEvents(root, ctx) {
  root.querySelectorAll('[data-gst-period]').forEach((b) => {
    b.addEventListener('click', () => {
      periodFilter = b.dataset.gstPeriod;
      ctx.rerender();
    });
  });

  root.querySelector('[data-action="export-gst-csv"]')?.addEventListener('click', () => {
    exportGstReportCsv(ctx.getState().documents, periodFilter);
    ctx.toast('Exported GST register CSV.', 'success');
  });
}

Object.defineProperty(__exp, "renderGstReportView", { get: () => renderGstReportView, enumerable: true });
Object.defineProperty(__exp, "bindGstReportEvents", { get: () => bindGstReportEvents, enumerable: true });

  };
  __mods["src/views/landing.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getCurrentUser } = __req("src/lib/auth.js");
const { esc, formatMoney } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { renderPricingCardsHtml } = __req("src/views/pricing_modal.js");
function renderLandingView(state) {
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

function bindLandingEvents(root, ctx) {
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

Object.defineProperty(__exp, "renderLandingView", { get: () => renderLandingView, enumerable: true });
Object.defineProperty(__exp, "bindLandingEvents", { get: () => bindLandingEvents, enumerable: true });

  };
  __mods["src/views/pricing_modal.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { esc, safeUrl } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { activateLicenseKey, getLicense, isPreviewPro, isPro, setProPreview } = __req("src/lib/license.js");
const { getState, updateState } = __req("src/lib/store.js");
function renderPricingCardsHtml(opts = {}) {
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

function openUpgradeModal({ reason = '', onToast, onDone } = {}) {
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

Object.defineProperty(__exp, "renderPricingCardsHtml", { get: () => renderPricingCardsHtml, enumerable: true });
Object.defineProperty(__exp, "openUpgradeModal", { get: () => openUpgradeModal, enumerable: true });

  };
  __mods["src/views/recurring.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { addDaysIso, addIntervalIso, daysUntil, esc, formatDate, formatMoney, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { resolveGstMode } = __req("src/lib/india.js");
const { bumpSequence, generateNextNumber, getClientById } = __req("src/lib/store.js");
function renderRecurringView(state) {
  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Recurring Retainers</h1>
          <p class="bc-page-sub">Turn repeat monthly/quarterly client retainers into 1-click GST tax invoices.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-recurring">${icon('plus', 15)} New Retainer</button>
        </div>
      </div>

      ${
        state.recurring.length
          ? `<div class="bc-client-grid">
              ${state.recurring
                .map((r) => {
                  const client = getClientById(r.clientId);
                  const total = (r.items || []).reduce((s, i) => s + Number(i.qty || 0) * Number(i.rate || 0), 0) * (1 + (r.taxMode === 'none' ? 0 : (Number(r.taxRate) || 0) / 100));
                  const dueIn = daysUntil(r.nextDate);
                  return `
                    <div class="bc-card bc-client-card">
                      <div class="bc-client-head">
                        <div class="bc-client-avatar bc-avatar-emerald">${icon('repeat', 18)}</div>
                        <div class="bc-client-info">
                          <h3>${esc(r.title)}</h3>
                          <div class="bc-text-sm bc-text-muted">${esc(client?.name || 'No client')} · ${esc(r.interval)}</div>
                        </div>
                        <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-rec" data-id="${esc(r.id)}" title="Delete">${icon('trash', 15)}</button>
                      </div>
                      <div class="bc-client-stats">
                        <div><span>Est. Total</span><strong>${esc(formatMoney(total, r.currency || 'INR'))}</strong></div>
                        <div><span>Next Bill</span><strong>${esc(formatDate(r.nextDate))}</strong></div>
                        <div><span>Status</span><strong class="${dueIn <= 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${dueIn <= 0 ? 'Due Now' : `In ${dueIn}d`}</strong></div>
                      </div>
                      <div class="bc-client-foot">
                        <button type="button" class="bc-btn bc-btn-primary bc-btn-sm" data-action="generate-rec" data-id="${esc(r.id)}">${icon('fileText', 14)} Generate Invoice</button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
          : `<div class="bc-card bc-empty">
              <p>No recurring retainer templates yet.</p>
              <button type="button" class="bc-btn bc-btn-primary" data-action="add-recurring">Create First Retainer</button>
            </div>`
      }
    </div>
  `;
}

function bindRecurringEvents(root, ctx) {
  root.querySelectorAll('[data-action="add-recurring"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = ctx.getState();
      if (!s.clients.length) {
        ctx.toast('Add a client first before creating a retainer.', 'warning');
        window.location.hash = '#/clients';
        return;
      }
      const host = document.getElementById('modal-host');
      host.innerHTML = `
        <div class="bc-modal-backdrop" data-modal-close>
          <div class="bc-modal" role="dialog" aria-modal="true" aria-label="New Retainer">
            <div class="bc-modal-head">
              <h2 class="bc-modal-title">New Recurring Retainer</h2>
              <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
            </div>
            <form class="bc-modal-body bc-form-stack" id="rec-form">
              <label class="bc-field"><span>Retainer Title *</span><input type="text" name="title" class="bc-input" required placeholder="e.g. Monthly SEO Retainer" /></label>
              <div class="bc-field-row">
                <label class="bc-field"><span>Client</span><select name="clientId" class="bc-input">${s.clients.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
                <label class="bc-field"><span>Interval</span><select name="interval" class="bc-input"><option value="weekly">Weekly</option><option value="monthly" selected>Monthly</option><option value="quarterly">Quarterly</option><option value="yearly">Yearly</option></select></label>
              </div>
              <label class="bc-field"><span>Line Item Description *</span><input type="text" name="description" class="bc-input" required placeholder="Monthly Retainer Services" /></label>
              <div class="bc-field-row">
                <label class="bc-field"><span>Amount *</span><input type="number" step="0.01" min="1" name="rate" class="bc-input" required /></label>
                <label class="bc-field"><span>Currency</span><select name="currency" class="bc-input">${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${s.business.defaultCurrency === c.code ? 'selected' : ''}>${c.code}</option>`).join('')}</select></label>
                <label class="bc-field"><span>Next Bill Date</span><input type="date" name="nextDate" class="bc-input" value="${todayIso()}" required /></label>
              </div>
              <div class="bc-modal-foot">
                <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
                <button type="submit" class="bc-btn bc-btn-primary">Save Retainer</button>
              </div>
            </form>
          </div>
        </div>`;
      host.querySelectorAll('[data-modal-close]').forEach((el) =>
        el.addEventListener('click', (e) => {
          if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
        }),
      );
      host.querySelector('#rec-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const f = e.target;
        const cl = getClientById(f.clientId.value);
        const taxMode = resolveGstMode({ business: s.business, client: cl, placeOfSupply: cl?.stateCode || '' });
        ctx.updateState((st) => {
          st.recurring.unshift({
            id: uid('rec'),
            title: f.title.value.trim(),
            clientId: f.clientId.value,
            interval: f.interval.value,
            nextDate: f.nextDate.value || todayIso(),
            currency: f.currency.value,
            taxMode,
            taxLabel: st.business.defaultTaxLabel || 'GST',
            taxRate: taxMode === 'none' ? 0 : Number(st.business.defaultTaxRate ?? 18),
            items: [{ id: uid('rit'), description: f.description.value.trim(), hsn: st.business.defaultHsn || '', qty: 1, rate: Number(f.rate.value) || 0, discountPct: 0, taxRate: '' }],
            notes: st.business.defaultNotes || '',
            active: true,
          });
        });
        host.innerHTML = '';
        ctx.toast('Recurring retainer created!', 'success');
      });
    });
  });

  root.querySelectorAll('[data-action="generate-rec"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const newDocId = uid('doc');
      ctx.updateState((st) => {
        const rec = st.recurring.find((r) => r.id === btn.dataset.id);
        if (!rec) return;
        const cl = getClientById(rec.clientId);
        const dueDays = Math.max(0, Number(st.business.defaultTermsDays) || 14);
        st.documents.unshift({
          id: newDocId,
          type: 'invoice',
          number: generateNextNumber('invoice'),
          clientId: rec.clientId,
          placeOfSupply: cl?.stateCode || st.business.stateCode || '',
          issueDate: todayIso(),
          dueDate: addDaysIso(todayIso(), dueDays),
          status: 'draft',
          currency: rec.currency || 'INR',
          taxMode: rec.taxMode || 'gst_intra',
          taxLabel: rec.taxLabel || 'GST',
          taxRate: Number(rec.taxRate ?? 18),
          discountType: 'percent',
          discountValue: 0,
          template: st.business.template || 'studio',
          accentColor: st.business.accentColor || '#059669',
          items: JSON.parse(JSON.stringify(rec.items || [])),
          payments: [],
          notes: rec.notes || st.business.defaultNotes || '',
          terms: `Net ${dueDays} days.`,
          showUpiQr: Boolean((rec.currency || 'INR') === 'INR' && st.business.upiId),
          showPayLink: Boolean(st.business.paymentLink),
          payLink: st.business.paymentLink || '',
          createdAt: todayIso(),
        });
        bumpSequence('invoice');
        rec.nextDate = addIntervalIso(rec.nextDate || todayIso(), rec.interval);
      });
      ctx.toast('Invoice generated & next date rolled forward!', 'success');
      window.location.hash = `#/builder?id=${encodeURIComponent(newDocId)}`;
    });
  });

  root.querySelectorAll('[data-action="delete-rec"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ctx.updateState((st) => {
        st.recurring = st.recurring.filter((r) => r.id !== btn.dataset.id);
      });
      ctx.toast('Retainer removed.', 'info');
    });
  });
}

Object.defineProperty(__exp, "renderRecurringView", { get: () => renderRecurringView, enumerable: true });
Object.defineProperty(__exp, "bindRecurringEvents", { get: () => bindRecurringEvents, enumerable: true });

  };
  __mods["src/views/settings.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getCurrentUser, isEmailJsConfigured, isFirebaseConfigured, refreshEmailVerification, sendVerificationEmail, sendWelcomeEmail, signOut, updateCurrentUserProfile } = __req("src/lib/auth.js");
const { downloadFile } = __req("src/lib/exports.js");
const { esc, safeUrl } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { COMMON_SAC_CODES, INDIAN_STATES, getStateByCode, validateGstin } = __req("src/lib/india.js");
const { clearAllData, exportJsonBackup, importJsonBackup, loadSampleData } = __req("src/lib/store.js");
const { INVOICE_TEMPLATES } = __req("src/lib/templates.js");
const { resetWizard } = __req("src/views/wizard.js");
function renderSettingsView(state) {
  const b = state.business;
  const user = getCurrentUser();
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);
  const gstCheck = validateGstin(b.taxId);

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Settings</h1>
          <p class="bc-page-sub">Manage your company details, GSTIN, UPI QR defaults, signature, backups, and account.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="rerun-wizard">${icon('wand', 15)} Open Setup Wizard</button>
        </div>
      </div>

      <div class="bc-settings-grid">
        <form class="bc-card bc-form-stack" id="business-settings-form">
          <h3>Company & GST Profile</h3>
          <div class="bc-logo-uploader">
            <div class="bc-logo-preview">${logoSrc ? `<img src="${logoSrc}" alt="Logo preview">` : icon('logo', 40)}</div>
            <div>
              <strong>Company Logo</strong>
              <p class="bc-text-xs bc-text-muted">PNG/JPG/WEBP under 300 KB. Free on all A4 PDFs.</p>
              <div class="bc-inline-group">
                <label class="bc-btn bc-btn-secondary bc-btn-sm">${icon('upload', 13)} Upload Logo<input type="file" id="logo-file-input" accept="image/png,image/jpeg,image/webp" hidden /></label>
                ${logoSrc ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="remove-logo">Remove</button>` : ''}
              </div>
            </div>
          </div>

          <div class="bc-field-row">
            <label class="bc-field"><span>Business Name</span><input type="text" name="name" class="bc-input" value="${esc(b.name)}" /></label>
            <label class="bc-field"><span>Your Name / Signatory</span><input type="text" name="ownerName" class="bc-input" value="${esc(b.ownerName)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Email</span><input type="email" name="email" class="bc-input" value="${esc(b.email)}" /></label>
            <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" name="phone" class="bc-input" value="${esc(b.phone)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Street Address</span><input type="text" name="address" class="bc-input" value="${esc(b.address)}" /></label>
            <label class="bc-field"><span>City</span><input type="text" name="city" class="bc-input" value="${esc(b.city)}" /></label>
            <label class="bc-field"><span>State</span>
              <select name="stateCode" id="set-state-sel" class="bc-input">
                <option value="">— Select State —</option>
                ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${b.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field">
              <span>GSTIN (15-digit)</span>
              <input type="text" name="taxId" id="set-gstin-input" maxlength="15" class="bc-input bc-mono-input" value="${esc(b.taxId)}" style="text-transform:uppercase;" />
              <span class="bc-text-xs ${gstCheck.empty ? 'bc-text-muted' : gstCheck.valid ? 'bc-accent-text' : 'bc-kpi-danger'}" id="set-gstin-hint">${esc(gstCheck.message)}</span>
            </label>
            <label class="bc-field"><span>PAN</span><input type="text" name="pan" id="set-pan-input" maxlength="10" class="bc-input bc-mono-input" value="${esc(b.pan || '')}" style="text-transform:uppercase;" /></label>
            <label class="bc-field"><span>Website</span><input type="text" name="website" class="bc-input" value="${esc(b.website)}" /></label>
          </div>

          <hr class="bc-hr" />
          <h3>Payment Instructions & UPI QR Defaults</h3>
          <div class="bc-field-row">
            <label class="bc-field"><span>Account Holder Name</span><input type="text" name="bankHolder" class="bc-input" value="${esc(b.bankHolder || '')}" /></label>
            <label class="bc-field"><span>Bank Name</span><input type="text" name="bankName" class="bc-input" value="${esc(b.bankName)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Account Number</span><input type="text" name="bankAccount" class="bc-input" value="${esc(b.bankAccount)}" /></label>
            <label class="bc-field"><span>IFSC / Routing / SWIFT</span><input type="text" name="bankIfscOrRouting" class="bc-input" value="${esc(b.bankIfscOrRouting)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>UPI ID (GPay / PhonePe / Paytm)</span><input type="text" name="upiId" class="bc-input" value="${esc(b.upiId)}" placeholder="yourname@okaxis" /></label>
            <label class="bc-field"><span>Online Payment Link</span><input type="url" name="paymentLink" class="bc-input" value="${esc(b.paymentLink)}" placeholder="https://razorpay.me/..." /></label>
          </div>

          <hr class="bc-hr" />
          <h3>Invoice, GST & Signature Defaults</h3>
          <div class="bc-field-row">
            <label class="bc-field"><span>Primary Currency</span>
              <select name="defaultCurrency" class="bc-input">${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${b.defaultCurrency === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}</select>
            </label>
            <label class="bc-field"><span>Default Tax Mode</span>
              <select name="defaultTaxMode" class="bc-input">
                <option value="gst_intra" ${b.defaultTaxMode === 'gst_intra' ? 'selected' : ''}>India GST (CGST + SGST)</option>
                <option value="gst_inter" ${b.defaultTaxMode === 'gst_inter' ? 'selected' : ''}>India IGST</option>
                <option value="flat" ${b.defaultTaxMode === 'flat' ? 'selected' : ''}>Flat Tax / VAT</option>
                <option value="none" ${b.defaultTaxMode === 'none' ? 'selected' : ''}>No Tax</option>
              </select>
            </label>
            <label class="bc-field"><span>Default GST %</span>
              <select name="defaultTaxRate" class="bc-input">${APP_CONFIG.gstSlabs.map((slab) => `<option value="${slab}" ${Number(b.defaultTaxRate) === slab ? 'selected' : ''}>${slab}%</option>`).join('')}</select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Invoice Prefix</span><input type="text" name="invoicePrefix" class="bc-input" value="${esc(b.invoicePrefix)}" /></label>
            <label class="bc-field"><span>Next #</span><input type="number" min="1" name="nextInvoiceSeq" class="bc-input" value="${esc(b.nextInvoiceSeq)}" /></label>
            <label class="bc-field"><span>Default SAC/HSN</span>
              <input type="text" list="set-sac-list" name="defaultHsn" class="bc-input" value="${esc(b.defaultHsn || '998314')}" />
              <datalist id="set-sac-list">${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}</datalist>
            </label>
            <label class="bc-field"><span>Due Days</span><input type="number" min="0" name="defaultTermsDays" class="bc-input" value="${esc(b.defaultTermsDays)}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Default Invoice Style</span>
              <select name="template" class="bc-input">${INVOICE_TEMPLATES.map((tpl) => `<option value="${tpl.id}" ${(b.template || 'studio') === tpl.id ? 'selected' : ''}>${esc(tpl.name)}</option>`).join('')}</select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Typed Signature</span><input type="text" name="signatureText" class="bc-input" value="${esc(b.signatureText || '')}" placeholder="Shown in script style on PDFs" /></label>
            <div class="bc-field">
              <span>Or Upload Signature Image</span>
              <div class="bc-inline-group">
                <label class="bc-btn bc-btn-secondary bc-btn-sm">${icon('signature', 13)} Upload Signature<input type="file" id="sig-file-input" accept="image/png,image/jpeg,image/webp" hidden /></label>
                ${sigSrc ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="remove-sig">Remove</button>` : ''}
              </div>
            </div>
          </div>
          <label class="bc-check"><input type="checkbox" name="showHsn" ${b.showHsn !== false ? 'checked' : ''} /><span>Show HSN / SAC code column on invoices</span></label>
          <div class="bc-right">
            <button type="submit" class="bc-btn bc-btn-primary">${icon('check', 15)} Save Business Settings</button>
          </div>
        </form>

        <div class="bc-settings-side">
          <div class="bc-card bc-form-stack">
            <h3>${icon('user', 17)} Account & Profile</h3>
            <div class="bc-acct-box">
              <div class="bc-client-avatar bc-avatar-emerald">${esc((user?.name || 'U').slice(0, 2).toUpperCase())}</div>
              <div style="min-width:0;">
                <strong style="display:block;overflow:hidden;text-overflow:ellipsis;">${esc(user?.name || 'User')}</strong>
                <div class="bc-text-xs bc-text-muted" style="overflow:hidden;text-overflow:ellipsis;">${esc(user?.email || '')}</div>
              </div>
            </div>
            <div class="bc-plan-pill-box">
              <span>Login Type:</span>
              <span class="bc-badge bc-badge-sent">${user?.provider === 'firebase_google' ? 'Google (Verified)' : user?.provider === 'firebase_email' ? 'Cloud Email' : user?.provider === 'local_email' ? 'Local Email' : 'Local Profile'}</span>
            </div>
            ${
              user?.provider === 'firebase_email' || user?.provider === 'firebase_google'
                ? `<div class="bc-plan-pill-box">
                    <span>Email Status:</span>
                    <span class="bc-badge ${user?.emailVerified === false ? 'bc-badge-partial' : 'bc-badge-paid'}">${user?.emailVerified === false ? 'Pending Verification' : 'Verified'}</span>
                  </div>`
                : ''
            }
            ${
              user?.provider === 'firebase_email' && user?.emailVerified === false
                ? `<div class="bc-btn-stack">
                    <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm bc-btn-block" id="settings-verify-resend-btn">${icon('mail', 14)} Resend Verification Email</button>
                    <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm bc-btn-block" id="settings-verify-refresh-btn">${icon('checkCircle', 14)} I've Verified — Refresh Status</button>
                  </div>`
                : ''
            }
            ${
              isEmailJsConfigured() && (user?.provider === 'firebase_email' || user?.provider === 'firebase_google')
                ? `<button type="button" class="bc-btn bc-btn-secondary bc-btn-sm bc-btn-block" id="settings-welcome-resend-btn">${icon('mail', 14)} Resend Welcome Email</button>`
                : ''
            }
            <div class="bc-plan-pill-box">
              <span>Plan:</span>
              <span class="bc-badge bc-badge-paid">${APP_CONFIG.freeForNow ? 'Free (All Unlocked)' : 'Active'}</span>
            </div>
            <form id="acct-name-form" class="bc-inline-group">
              <input type="text" name="displayName" class="bc-input" value="${esc(user?.name || '')}" placeholder="Display name" />
              <button type="submit" class="bc-btn bc-btn-secondary bc-btn-sm">Update</button>
            </form>
            ${
              !isFirebaseConfigured()
                ? `<p class="bc-text-xs bc-text-muted" style="margin:0;">To turn on live cloud Google Sign-In across devices, follow <code>AUTH_SETUP.md</code> and add your free Firebase config in <code>src/config/pricing.js</code>.</p>`
                : ''
            }
            <button type="button" class="bc-btn bc-btn-danger-outline bc-btn-block" id="settings-signout-btn">${icon('logout', 15)} Sign Out / Switch Account</button>
          </div>

          <div class="bc-card bc-form-stack">
            <h3>${icon('shield', 17)} Data Backup & Privacy</h3>
            <p class="bc-text-sm bc-text-muted">All invoices, GSTINs, catalog items, and reports live privately in your profile's browser storage. Export backups regularly.</p>
            <div class="bc-btn-stack">
              <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" data-action="backup-json">${icon('download', 15)} Download JSON Backup</button>
              <label class="bc-btn bc-btn-secondary bc-btn-block">${icon('upload', 15)} Restore JSON Backup<input type="file" id="restore-file-input" accept="application/json,.json" hidden /></label>
              <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" data-action="load-demo">Load Sample Indian GST Data</button>
              <button type="button" class="bc-btn bc-btn-danger-outline bc-btn-block" data-action="clear-all">${icon('trash', 15)} Clear Profile Data</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindSettingsEvents(root, ctx) {
  const gstIn = root.querySelector('#set-gstin-input');
  const gstHint = root.querySelector('#set-gstin-hint');
  const panIn = root.querySelector('#set-pan-input');
  const stSel = root.querySelector('#set-state-sel');
  gstIn?.addEventListener('input', () => {
    const val = gstIn.value.toUpperCase();
    gstIn.value = val;
    const chk = validateGstin(val);
    if (gstHint) {
      gstHint.textContent = chk.message;
      gstHint.className = `bc-text-xs ${chk.empty ? 'bc-text-muted' : chk.valid ? 'bc-accent-text' : 'bc-kpi-danger'}`;
    }
    if (chk.stateCode && stSel) stSel.value = chk.stateCode;
    if (chk.pan && panIn) panIn.value = chk.pan;
  });

  root.querySelector('#business-settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const stObj = getStateByCode(f.stateCode.value);
    ctx.updateState((s) => {
      s.business.name = f.name.value.trim();
      s.business.ownerName = f.ownerName.value.trim();
      s.business.email = f.email.value.trim();
      s.business.phone = f.phone.value.trim();
      s.business.address = f.address.value.trim();
      s.business.city = f.city.value.trim();
      s.business.stateCode = stObj?.code || '';
      s.business.state = stObj?.name || '';
      s.business.taxId = f.taxId.value.trim().toUpperCase();
      s.business.pan = f.pan.value.trim().toUpperCase();
      s.business.website = f.website.value.trim();
      s.business.bankHolder = f.bankHolder.value.trim();
      s.business.bankName = f.bankName.value.trim();
      s.business.bankAccount = f.bankAccount.value.trim();
      s.business.bankIfscOrRouting = f.bankIfscOrRouting.value.trim();
      s.business.upiId = f.upiId.value.trim();
      s.business.paymentLink = f.paymentLink.value.trim();
      s.business.defaultCurrency = f.defaultCurrency.value;
      s.business.defaultTaxMode = f.defaultTaxMode.value;
      s.business.defaultTaxRate = Number(f.defaultTaxRate.value) || 0;
      s.business.invoicePrefix = f.invoicePrefix.value.trim() || 'INV';
      s.business.nextInvoiceSeq = Math.max(1, Number(f.nextInvoiceSeq.value) || 1);
      s.business.defaultHsn = f.defaultHsn.value.trim();
      s.business.defaultTermsDays = Math.max(0, Number(f.defaultTermsDays.value) || 14);
      if (f.template?.value) s.business.template = f.template.value;
      s.business.signatureText = f.signatureText.value.trim();
      s.business.showHsn = f.showHsn.checked;
      s.onboardingComplete = true;
      s.isDemoData = false;
    });
    ctx.toast('Business & GST settings saved!', 'success');
  });

  const handleUpload = (id, key, label) => {
    root.querySelector(id)?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 320 * 1024) {
        ctx.toast('Please choose an image under 300 KB.', 'warning');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || '');
        if (!safeUrl(url, true)) return;
        ctx.updateState((s) => (s.business[key] = url));
        ctx.toast(`${label} uploaded!`, 'success');
      };
      reader.readAsDataURL(file);
    });
  };
  handleUpload('#logo-file-input', 'logoDataUrl', 'Logo');
  handleUpload('#sig-file-input', 'signatureDataUrl', 'Signature');

  root.querySelector('[data-action="remove-logo"]')?.addEventListener('click', () => {
    ctx.updateState((s) => (s.business.logoDataUrl = ''));
    ctx.toast('Logo removed.', 'info');
  });
  root.querySelector('[data-action="remove-sig"]')?.addEventListener('click', () => {
    ctx.updateState((s) => (s.business.signatureDataUrl = ''));
    ctx.toast('Signature removed.', 'info');
  });

  root.querySelector('[data-action="rerun-wizard"]')?.addEventListener('click', () => {
    resetWizard();
    window.location.hash = '#/setup';
  });

  root.querySelector('#acct-name-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    updateCurrentUserProfile({ name: e.target.displayName.value });
    ctx.toast('Profile name updated.', 'success');
    ctx.rerender();
  });

  root.querySelector('#settings-verify-resend-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await sendVerificationEmail();
    btn.disabled = false;
    ctx.toast(res.message || 'Could not send verification email.', res.ok ? 'success' : 'error');
    if (res.alreadyVerified) ctx.rerender();
  });

  root.querySelector('#settings-verify-refresh-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await refreshEmailVerification();
    btn.disabled = false;
    ctx.toast(res.message || 'Could not refresh status.', res.ok && res.emailVerified ? 'success' : 'info');
    if (res.ok && res.emailVerified) ctx.rerender();
  });

  root.querySelector('#settings-welcome-resend-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    const user = getCurrentUser();
    if (!user?.email) return;
    btn.disabled = true;
    const res = await sendWelcomeEmail({ uid: user.uid, email: user.email, name: user.name, force: true });
    btn.disabled = false;
    ctx.toast(res.ok ? res.message || `Welcome email sent to ${user.email}.` : `Welcome email failed: ${res.message || 'Unknown error'}`, res.ok ? 'success' : 'error');
  });

  root.querySelector('#settings-signout-btn')?.addEventListener('click', async () => {
    await signOut();
    window.location.hash = '#/auth?next=/dashboard';
  });

  root.querySelector('[data-action="backup-json"]')?.addEventListener('click', () => {
    downloadFile(`billcraft-backup-${new Date().toISOString().slice(0, 10)}.json`, exportJsonBackup(), 'application/json');
    ctx.toast('Backup JSON downloaded.', 'success');
  });

  root.querySelector('#restore-file-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      importJsonBackup(await file.text());
      ctx.toast('Backup restored!', 'success');
    } catch (err) {
      ctx.toast(err.message || 'Could not restore backup.', 'warning');
    }
  });

  root.querySelector('[data-action="load-demo"]')?.addEventListener('click', () => {
    ctx.confirm('Load sample Indian GST data?', 'This replaces your current profile data with sample INR/GST invoices, clients, and catalog.', () => {
      loadSampleData(getCurrentUser());
      ctx.toast('Sample data loaded.', 'success');
    });
  });

  root.querySelector('[data-action="clear-all"]')?.addEventListener('click', () => {
    ctx.confirm('Clear all data in this profile?', 'Download a JSON backup first if you want to keep existing records.', () => {
      clearAllData(getCurrentUser());
      resetWizard();
      ctx.toast('Profile workspace cleared.', 'info');
    });
  });
}

Object.defineProperty(__exp, "renderSettingsView", { get: () => renderSettingsView, enumerable: true });
Object.defineProperty(__exp, "bindSettingsEvents", { get: () => bindSettingsEvents, enumerable: true });

  };
  __mods["src/views/wizard.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getCurrentUser } = __req("src/lib/auth.js");
const { buildUpiUri, esc, safeUrl, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { COMMON_SAC_CODES, INDIAN_STATES, getStateByCode, resolveGstMode, validateGstin } = __req("src/lib/india.js");
const { qrSvg } = __req("src/lib/qr.js");
const { loadSampleData } = __req("src/lib/store.js");
const { INVOICE_TEMPLATES } = __req("src/lib/templates.js");
let step = 1;
let draftBiz = null;
let firstClient = null;
let initializedForUid = null;

function ensureDraft(state) {
  const user = getCurrentUser();
  const key = user?.uid || 'guest';
  if (draftBiz && initializedForUid === key) return;
  initializedForUid = key;
  step = 1;
  draftBiz = JSON.parse(JSON.stringify(state.business));
  if (!draftBiz.ownerName && user?.name) draftBiz.ownerName = user.name;
  if (!draftBiz.email && user?.email) draftBiz.email = user.email;
  if (!draftBiz.signatureText && (draftBiz.ownerName || user?.name)) {
    draftBiz.signatureText = draftBiz.ownerName || user.name;
  }
  if (!draftBiz.country) draftBiz.country = 'India';
  firstClient = {
    name: '',
    contactName: '',
    email: '',
    phone: '',
    address: '',
    state: '',
    stateCode: '',
    taxId: '',
    currency: draftBiz.defaultCurrency || 'INR',
  };
}

function resetWizard() {
  draftBiz = null;
  firstClient = null;
  initializedForUid = null;
  step = 1;
}

function renderMiniPreview() {
  const b = draftBiz;
  const isGst = b.defaultTaxMode === 'gst_intra' || b.defaultTaxMode === 'gst_inter';
  const sampleMode = resolveGstMode({ business: b, client: firstClient, placeOfSupply: firstClient.stateCode });
  const rate = b.defaultTaxMode === 'none' ? 0 : Number(b.defaultTaxRate) || 0;
  const accent = b.accentColor || '#059669';
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);
  const upiUri = b.upiId ? buildUpiUri({ upiId: b.upiId, payeeName: b.name || 'Your Business', amount: 1000, note: 'Test QR' }) : '';

  return `
    <div class="bc-wiz-preview-card">
      <div class="bc-text-xs bc-text-muted" style="margin-bottom:8px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;">Live Invoice Preview</div>
      <div class="doc-paper doc-tpl-${esc(b.template || 'studio')}" style="--doc-accent:${esc(accent)};padding:20px 22px;font-size:11px;">
        ${b.template === 'studio' ? `<div class="doc-top-bar" style="background:${esc(accent)}"></div>` : ''}
        <div class="${b.template === 'modern' ? 'doc-modern-band' : b.template === 'executive' ? 'doc-exec-band' : 'doc-header'}" style="${b.template === 'modern' ? `background:${esc(accent)};padding:14px 16px;margin:-20px -22px 14px;` : b.template === 'executive' ? 'padding:14px 16px;margin:-20px -22px 14px;' : 'padding-bottom:12px;margin-bottom:12px;'}">
          ${b.template === 'executive' ? `<div class="doc-exec-accent" style="background:${esc(accent)}"></div>` : ''}
          <div>
            ${logoSrc ? `<img class="doc-logo" style="max-height:32px;" src="${logoSrc}" alt="Logo">` : `<div class="${b.template === 'modern' || b.template === 'executive' ? 'doc-brand-name-inv' : 'doc-brand-name'}" style="font-size:14px;">${esc(b.name || 'Your Company Name')}</div>`}
            <div class="${b.template === 'modern' || b.template === 'executive' ? 'doc-meta-inv' : 'doc-meta'}">${esc([b.city, b.state].filter(Boolean).join(', ') || 'City, State')}</div>
            ${b.taxId ? `<div class="${b.template === 'modern' || b.template === 'executive' ? 'doc-meta-inv' : 'doc-meta'}">GSTIN: ${esc(b.taxId)}</div>` : ''}
          </div>
          <div style="text-align:right;">
            <div class="${b.template === 'modern' ? 'doc-kicker-inv' : b.template === 'executive' ? 'doc-exec-pill' : 'doc-kicker'}" style="${b.template === 'executive' ? `background:${esc(accent)}` : b.template !== 'modern' ? `color:${esc(accent)}` : ''}">${isGst ? 'TAX INVOICE' : 'INVOICE'}</div>
            <div style="font-weight:800;font-size:13px;${b.template === 'modern' || b.template === 'executive' ? 'color:#fff;' : ''}">${esc(b.invoicePrefix || 'INV')}-${new Date().getFullYear()}-${String(b.nextInvoiceSeq || 1).padStart(3, '0')}</div>
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:12px;font-size:11px;">
          <div>
            <div class="doc-section-label">Bill To</div>
            <strong>${esc(firstClient.name || 'Your First Client')}</strong>
            ${firstClient.state ? `<div class="doc-meta">${esc(firstClient.state)}</div>` : ''}
          </div>
          <div style="text-align:right;">
            <div class="doc-section-label">Tax Mode</div>
            <span class="bc-badge bc-badge-sent">${sampleMode === 'gst_intra' ? 'CGST + SGST' : sampleMode === 'gst_inter' ? 'IGST' : sampleMode === 'flat' ? esc(b.defaultTaxLabel || 'VAT') : 'No Tax'} ${rate > 0 ? rate + '%' : ''}</span>
          </div>
        </div>
        <div style="border-top:1px solid #e2e8f0;padding-top:8px;display:flex;justify-content:space-between;font-weight:700;">
          <span>Sample Service ${b.showHsn && b.defaultHsn ? `(${esc(b.defaultHsn)})` : ''}</span>
          <span>${esc(b.defaultCurrency === 'INR' ? '₹' : b.defaultCurrency)} 10,000</span>
        </div>
        ${
          upiUri
            ? `<div style="margin-top:12px;padding:8px;border:1px solid #e2e8f0;border-radius:8px;background:#f8fafc;display:flex;align-items:center;gap:10px;">
                <div style="background:#fff;padding:4px;border-radius:6px;border:1px solid #e2e8f0;">${qrSvg(upiUri, 54)}</div>
                <div><strong style="display:block;font-size:10.5px;">Live UPI Test QR</strong><span class="doc-meta">${esc(b.upiId)}</span></div>
              </div>`
            : ''
        }
        ${
          sigSrc || b.signatureText
            ? `<div style="text-align:right;margin-top:14px;">
                ${sigSrc ? `<img src="${sigSrc}" style="max-height:28px;" alt="sig" />` : `<div class="doc-sig-script" style="font-size:16px;">${esc(b.signatureText)}</div>`}
                <div class="doc-meta">Authorized Signatory</div>
              </div>`
            : ''
        }
      </div>
    </div>
  `;
}

function renderWizardView(state) {
  ensureDraft(state);
  const b = draftBiz;
  const gstCheck = validateGstin(b.taxId);
  const clientGstCheck = validateGstin(firstClient.taxId);
  const autoGstMode = resolveGstMode({ business: b, client: firstClient, placeOfSupply: firstClient.stateCode });
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);

  const steps = [
    [1, 'Company Info'],
    [2, 'GST & Tax'],
    [3, 'Payments & UPI'],
    [4, 'Design & Sign'],
    [5, 'First Client'],
  ];

  let bodyHtml = '';
  if (step === 1) {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>Tell us about your company or freelance business</h2>
        <p>This appears on the top of every invoice and quote you generate.</p>
      </div>
      <div class="bc-logo-uploader">
        <div class="bc-logo-preview">${logoSrc ? `<img src="${logoSrc}" alt="Logo">` : icon('building', 24)}</div>
        <div>
          <strong>Company Logo (optional)</strong>
          <div class="bc-text-xs bc-text-muted">PNG/JPG/WEBP under 300 KB</div>
          <div class="bc-inline-group" style="margin-top:6px;">
            <label class="bc-btn bc-btn-secondary bc-btn-sm">${icon('upload', 13)} Upload Logo<input type="file" id="wiz-logo-input" accept="image/png,image/jpeg,image/webp" hidden /></label>
            ${logoSrc ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" id="wiz-remove-logo">Remove</button>` : ''}
          </div>
        </div>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Company / Brand Name *</span><input type="text" class="bc-input" data-wb="name" value="${esc(b.name)}" placeholder="e.g. Aarav Digital Studio" /></label>
        <label class="bc-field"><span>Your Full Name</span><input type="text" class="bc-input" data-wb="ownerName" value="${esc(b.ownerName)}" placeholder="e.g. Aarav Sharma" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Business Email</span><input type="email" class="bc-input" data-wb="email" value="${esc(b.email)}" placeholder="billing@yourstudio.in" /></label>
        <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" class="bc-input" data-wb="phone" value="${esc(b.phone)}" placeholder="+91 98200 12345" /></label>
      </div>
      <label class="bc-field"><span>Street Address</span><input type="text" class="bc-input" data-wb="address" value="${esc(b.address)}" placeholder="Office / building, street, area" /></label>
      <div class="bc-field-row">
        <label class="bc-field"><span>City</span><input type="text" class="bc-input" data-wb="city" value="${esc(b.city)}" placeholder="e.g. Bengaluru / Mumbai" /></label>
        <label class="bc-field"><span>State (for GST split) *</span>
          <select class="bc-input" data-wb="stateCode">
            <option value="">— Select Indian State —</option>
            ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${b.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
          </select>
        </label>
        <label class="bc-field"><span>Country</span><input type="text" class="bc-input" data-wb="country" value="${esc(b.country || 'India')}" /></label>
      </div>
    `;
  } else if (step === 2) {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>Set up your GST & Tax details</h2>
        <p>BillCraft defaults to <strong>India GST (INR)</strong> and automatically splits CGST + SGST vs IGST.</p>
      </div>
      <div class="bc-field">
        <span>Tax System</span>
        <div class="bc-seg bc-seg-full">
          <button type="button" class="bc-seg-btn ${b.defaultTaxMode === 'gst_intra' || b.defaultTaxMode === 'gst_inter' ? 'active' : ''}" data-wiz-tax="gst">India GST</button>
          <button type="button" class="bc-seg-btn ${b.defaultTaxMode === 'flat' ? 'active' : ''}" data-wiz-tax="flat">VAT / Flat Tax</button>
          <button type="button" class="bc-seg-btn ${b.defaultTaxMode === 'none' ? 'active' : ''}" data-wiz-tax="none">Not Registered / No Tax</button>
        </div>
      </div>

      ${
        b.defaultTaxMode !== 'none'
          ? `
          ${
            b.defaultTaxMode === 'gst_intra' || b.defaultTaxMode === 'gst_inter'
              ? `
                <label class="bc-check">
                  <input type="checkbox" id="wiz-gst-reg" ${b.gstRegistered !== false ? 'checked' : ''} />
                  <span>I am GST Registered (show GSTIN & "TAX INVOICE" title)</span>
                </label>
                <div class="bc-field-row">
                  <label class="bc-field bc-field-grow">
                    <span>Your 15-Digit GSTIN</span>
                    <input type="text" maxlength="15" class="bc-input bc-mono-input" data-wb="taxId" value="${esc(b.taxId)}" placeholder="e.g. 29ABCDE1234F1Z5" style="text-transform:uppercase;" />
                    ${
                      gstCheck.empty
                        ? '<span class="bc-text-xs bc-text-muted">Auto-detects your state & PAN when entered.</span>'
                        : `<span class="bc-text-xs ${gstCheck.valid ? 'bc-accent-text' : 'bc-kpi-danger'}">${esc(gstCheck.message)}</span>`
                    }
                  </label>
                  <label class="bc-field">
                    <span>PAN (auto-filled from GSTIN)</span>
                    <input type="text" maxlength="10" class="bc-input bc-mono-input" data-wb="pan" value="${esc(b.pan)}" placeholder="ABCDE1234F" style="text-transform:uppercase;" />
                  </label>
                </div>
                <div class="bc-field">
                  <span>Default GST Slab</span>
                  <div class="bc-filter-pills">
                    ${APP_CONFIG.gstSlabs.map((slab) => `<button type="button" class="bc-pill ${Number(b.defaultTaxRate) === slab ? 'active' : ''}" data-wiz-slab="${slab}">${slab}%</button>`).join('')}
                  </div>
                </div>
                <div class="bc-field-row">
                  <label class="bc-check" style="margin-top:6px;">
                    <input type="checkbox" id="wiz-show-hsn" ${b.showHsn !== false ? 'checked' : ''} />
                    <span>Show HSN / SAC code column on invoices</span>
                  </label>
                  <label class="bc-field">
                    <span>Default HSN / SAC Code</span>
                    <input type="text" list="wiz-sac-list" class="bc-input" data-wb="defaultHsn" value="${esc(b.defaultHsn || '998314')}" placeholder="e.g. 998314" />
                    <datalist id="wiz-sac-list">
                      ${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}
                    </datalist>
                  </label>
                </div>`
              : `
                <div class="bc-field-row">
                  <label class="bc-field"><span>Tax Label</span><input type="text" class="bc-input" data-wb="defaultTaxLabel" value="${esc(b.defaultTaxLabel || 'VAT')}" /></label>
                  <label class="bc-field"><span>Default Tax Rate (%)</span><input type="number" step="0.1" min="0" class="bc-input" data-wb="defaultTaxRate" value="${esc(b.defaultTaxRate)}" /></label>
                  <label class="bc-field"><span>Tax ID / EIN / VAT #</span><input type="text" class="bc-input" data-wb="taxId" value="${esc(b.taxId)}" /></label>
                </div>`
          }`
          : `<div class="bc-auth-alert bc-auth-info">${icon('checkCircle', 15)} <span>No tax will be added by default. You can always enable GST later inside any invoice or Settings.</span></div>`
      }
    `;
  } else if (step === 3) {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>How should clients pay you?</h2>
        <p>Your UPI ID generates a <strong>real scannable QR code</strong> right on the PDF invoice.</p>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Default Currency</span>
          <select class="bc-input" data-wb="defaultCurrency">
            ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${b.defaultCurrency === c.code ? 'selected' : ''}>${c.code} — ${c.name} (${c.symbol})</option>`).join('')}
          </select>
        </label>
        <label class="bc-field"><span>UPI ID (GPay / PhonePe / Paytm)</span><input type="text" class="bc-input" data-wb="upiId" value="${esc(b.upiId)}" placeholder="yourname@okaxis" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Account Holder Name</span><input type="text" class="bc-input" data-wb="bankHolder" value="${esc(b.bankHolder)}" placeholder="As per bank passbook" /></label>
        <label class="bc-field"><span>Bank Name</span><input type="text" class="bc-input" data-wb="bankName" value="${esc(b.bankName)}" placeholder="HDFC / ICICI / SBI" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Account Number</span><input type="text" class="bc-input" data-wb="bankAccount" value="${esc(b.bankAccount)}" placeholder="e.g. 50200012345678" /></label>
        <label class="bc-field"><span>IFSC / Routing / SWIFT</span><input type="text" class="bc-input" data-wb="bankIfscOrRouting" value="${esc(b.bankIfscOrRouting)}" placeholder="e.g. HDFC0001234" /></label>
      </div>
      <label class="bc-field"><span>Online Payment Link (optional — Razorpay / Stripe / PayPal)</span><input type="url" class="bc-input" data-wb="paymentLink" value="${esc(b.paymentLink)}" placeholder="https://razorpay.me/yourname" /></label>
    `;
  } else if (step === 4) {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>Style, invoice numbering & signature</h2>
        <p>Pick your look and add your authorized signatory signature.</p>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Invoice Template</span>
          <select class="bc-input" data-wb="template">
            ${INVOICE_TEMPLATES.map((tpl) => `<option value="${tpl.id}" ${(b.template || 'studio') === tpl.id ? 'selected' : ''}>${esc(tpl.name)} — ${esc(tpl.desc)}</option>`).join('')}
          </select>
        </label>
        <div class="bc-field">
          <span>Brand Accent Color</span>
          <div class="bc-swatches">
            ${APP_CONFIG.accentColors.map((c) => `<button type="button" class="bc-swatch ${b.accentColor === c.value ? 'active' : ''}" style="background:${c.value}" data-wiz-color="${c.value}" title="${esc(c.name)}"></button>`).join('')}
          </div>
        </div>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Invoice Prefix</span><input type="text" class="bc-input" data-wb="invoicePrefix" value="${esc(b.invoicePrefix || 'INV')}" /></label>
        <label class="bc-field"><span>Starting #</span><input type="number" min="1" class="bc-input" data-wb="nextInvoiceSeq" value="${esc(b.nextInvoiceSeq || 1)}" /></label>
        <label class="bc-field"><span>Default Due Days</span>
          <select class="bc-input" data-wb="defaultTermsDays">
            ${[0, 7, 14, 30, 45].map((d) => `<option value="${d}" ${Number(b.defaultTermsDays) === d ? 'selected' : ''}>${d === 0 ? 'Due on Receipt' : `Net ${d} days`}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Typed Signature Name</span><input type="text" class="bc-input" data-wb="signatureText" value="${esc(b.signatureText)}" placeholder="Your name for signatory block" /></label>
        <div class="bc-field">
          <span>Or Upload Signature PNG</span>
          <div class="bc-inline-group">
            <label class="bc-btn bc-btn-secondary bc-btn-sm">${icon('signature', 14)} Upload Signature<input type="file" id="wiz-sig-input" accept="image/png,image/jpeg,image/webp" hidden /></label>
            ${sigSrc ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" id="wiz-remove-sig">Clear</button>` : ''}
          </div>
        </div>
      </div>
      <label class="bc-field"><span>Default Footer Notes</span><textarea rows="2" class="bc-input" data-wb="defaultNotes">${esc(b.defaultNotes || '')}</textarea></label>
    `;
  } else {
    bodyHtml = `
      <div class="bc-wiz-step-head">
        <h2>Who is your first invoice for? (optional)</h2>
        <p>Add a client now to auto-detect <strong>CGST + SGST</strong> vs <strong>IGST</strong> immediately.</p>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Client / Company Name</span><input type="text" class="bc-input" data-wc="name" value="${esc(firstClient.name)}" placeholder="e.g. Kiran Growth Digital" /></label>
        <label class="bc-field"><span>Contact Person</span><input type="text" class="bc-input" data-wc="contactName" value="${esc(firstClient.contactName)}" placeholder="e.g. Rohan Mehta" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field"><span>Client Email</span><input type="email" class="bc-input" data-wc="email" value="${esc(firstClient.email)}" placeholder="accounts@client.com" /></label>
        <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" class="bc-input" data-wc="phone" value="${esc(firstClient.phone)}" placeholder="+91 98200 12345" /></label>
      </div>
      <div class="bc-field-row">
        <label class="bc-field">
          <span>Client GSTIN (optional)</span>
          <input type="text" maxlength="15" class="bc-input bc-mono-input" data-wc="taxId" value="${esc(firstClient.taxId)}" placeholder="Leave blank for B2C / export" style="text-transform:uppercase;" />
          ${!clientGstCheck.empty ? `<span class="bc-text-xs ${clientGstCheck.valid ? 'bc-accent-text' : 'bc-kpi-danger'}">${esc(clientGstCheck.message)}</span>` : ''}
        </label>
        <label class="bc-field"><span>Client State</span>
          <select class="bc-input" data-wc="stateCode">
            <option value="">— Select State —</option>
            ${INDIAN_STATES.map((s) => `<option value="${s.code}" ${firstClient.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}
          </select>
        </label>
      </div>
      <label class="bc-field"><span>Client Billing Address</span><input type="text" class="bc-input" data-wc="address" value="${esc(firstClient.address)}" placeholder="Street, City" /></label>
      ${
        b.defaultTaxMode === 'gst_intra' || b.defaultTaxMode === 'gst_inter'
          ? `<div class="bc-auth-alert bc-auth-info">
              ${icon('checkCircle', 15)}
              <span>Auto GST detection: <strong>${autoGstMode === 'gst_inter' ? 'IGST (Inter-state supply)' : 'CGST + SGST (Intra-state supply)'}</strong>${b.state && firstClient.state ? ` · ${esc(b.state)} → ${esc(firstClient.state)}` : ''}</span>
            </div>`
          : ''
      }
    `;
  }

  return `
    <div class="bc-wiz-page">
      <div class="bc-wiz-top">
        <a href="#/" class="bc-brand"><span class="bc-brand-icon">${icon('logo', 18)}</span><span>${esc(APP_CONFIG.brandName)}</span></a>
        <div class="bc-inline-group">
          <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" id="wiz-load-sample">Explore with Sample Data</button>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="wiz-skip-btn">Skip to Dashboard</button>
        </div>
      </div>

      <div class="bc-wiz-progress">
        ${steps
          .map(
            ([n, lbl]) => `
            <button type="button" class="bc-wiz-step-dot ${step === n ? 'active' : step > n ? 'done' : ''}" data-goto-step="${n}">
              <span class="bc-wiz-num">${step > n ? icon('check', 13) : n}</span>
              <span class="bc-wiz-lbl">${esc(lbl)}</span>
            </button>`,
          )
          .join('')}
      </div>

      <div class="bc-wiz-grid">
        <div class="bc-card bc-wiz-card">
          <div class="bc-form-stack">${bodyHtml}</div>
          <div class="bc-wiz-foot">
            <button type="button" class="bc-btn bc-btn-secondary" id="wiz-back-btn" ${step === 1 ? 'disabled' : ''}>${icon('arrowLeft', 15)} Back</button>
            ${
              step < 5
                ? `<button type="button" class="bc-btn bc-btn-primary" id="wiz-next-btn">Next Step ${icon('arrowRight', 15)}</button>`
                : `<button type="button" class="bc-btn bc-btn-primary bc-btn-lg" id="wiz-finish-btn">${icon('check', 16)} Save & Make My Invoice</button>`
            }
          </div>
        </div>
        <div class="bc-wiz-side" id="wiz-preview-box">${renderMiniPreview()}</div>
      </div>
    </div>
  `;
}

function bindWizardEvents(root, ctx) {
  const refreshSide = () => {
    const el = document.getElementById('wiz-preview-box');
    if (el) el.innerHTML = renderMiniPreview();
  };

  root.querySelectorAll('[data-wb]').forEach((el) => {
    const key = el.dataset.wb;
    const handler = () => {
      let val = el.value;
      if (['nextInvoiceSeq', 'defaultTermsDays', 'defaultTaxRate'].includes(key)) val = Number(val) || 0;
      if (key === 'taxId' || key === 'pan') val = String(val).toUpperCase();
      draftBiz[key] = val;

      if (key === 'stateCode') {
        const st = getStateByCode(val);
        draftBiz.state = st ? st.name : '';
      }
      if (key === 'taxId') {
        const check = validateGstin(val);
        if (check.stateCode) {
          draftBiz.stateCode = check.stateCode;
          draftBiz.state = check.stateName;
        }
        if (check.pan) draftBiz.pan = check.pan;
        if (val.length === 15) {
          ctx.rerender();
          return;
        }
      }
      refreshSide();
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelectorAll('[data-wc]').forEach((el) => {
    const key = el.dataset.wc;
    const handler = () => {
      let val = el.value;
      if (key === 'taxId') val = String(val).toUpperCase();
      firstClient[key] = val;
      if (key === 'stateCode') {
        const st = getStateByCode(val);
        firstClient.state = st ? st.name : '';
        ctx.rerender();
        return;
      }
      if (key === 'taxId') {
        const check = validateGstin(val);
        if (check.stateCode) {
          firstClient.stateCode = check.stateCode;
          firstClient.state = check.stateName;
        }
        if (val.length === 15) {
          ctx.rerender();
          return;
        }
      }
      refreshSide();
    };
    el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', handler);
  });

  root.querySelectorAll('[data-wiz-tax]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const m = btn.dataset.wizTax;
      if (m === 'gst') {
        draftBiz.defaultTaxMode = 'gst_intra';
        draftBiz.defaultTaxLabel = 'GST';
        draftBiz.gstRegistered = true;
        if (!draftBiz.defaultTaxRate) draftBiz.defaultTaxRate = 18;
      } else if (m === 'flat') {
        draftBiz.defaultTaxMode = 'flat';
        draftBiz.defaultTaxLabel = 'VAT';
        draftBiz.gstRegistered = false;
      } else {
        draftBiz.defaultTaxMode = 'none';
        draftBiz.defaultTaxRate = 0;
        draftBiz.gstRegistered = false;
      }
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-wiz-slab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draftBiz.defaultTaxRate = Number(btn.dataset.wizSlab);
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-wiz-color]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draftBiz.accentColor = btn.dataset.wizColor;
      ctx.rerender();
    });
  });

  root.querySelector('#wiz-gst-reg')?.addEventListener('change', (e) => {
    draftBiz.gstRegistered = e.target.checked;
    refreshSide();
  });
  root.querySelector('#wiz-show-hsn')?.addEventListener('change', (e) => {
    draftBiz.showHsn = e.target.checked;
    refreshSide();
  });

  const handleImg = (inputId, targetField) => {
    root.querySelector(inputId)?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 320 * 1024) {
        ctx.toast('Please use an image under 300 KB.', 'warning');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const url = String(reader.result || '');
        if (!safeUrl(url, true)) return;
        draftBiz[targetField] = url;
        ctx.rerender();
      };
      reader.readAsDataURL(file);
    });
  };
  handleImg('#wiz-logo-input', 'logoDataUrl');
  handleImg('#wiz-sig-input', 'signatureDataUrl');
  root.querySelector('#wiz-remove-logo')?.addEventListener('click', () => {
    draftBiz.logoDataUrl = '';
    ctx.rerender();
  });
  root.querySelector('#wiz-remove-sig')?.addEventListener('click', () => {
    draftBiz.signatureDataUrl = '';
    ctx.rerender();
  });

  root.querySelectorAll('[data-goto-step]').forEach((b) => {
    b.addEventListener('click', () => {
      step = Number(b.dataset.gotoStep);
      ctx.rerender();
    });
  });

  root.querySelector('#wiz-back-btn')?.addEventListener('click', () => {
    if (step > 1) {
      step--;
      ctx.rerender();
    }
  });

  root.querySelector('#wiz-next-btn')?.addEventListener('click', () => {
    if (step === 1 && !String(draftBiz.name || '').trim()) {
      ctx.toast('Please enter your company or freelancer name.', 'warning');
      return;
    }
    if (step < 5) {
      step++;
      ctx.rerender();
    }
  });

  root.querySelector('#wiz-skip-btn')?.addEventListener('click', () => {
    ctx.updateState((s) => {
      s.business = { ...s.business, ...draftBiz };
      s.onboardingComplete = true;
    });
    window.location.hash = '#/dashboard';
  });

  root.querySelector('#wiz-load-sample')?.addEventListener('click', () => {
    loadSampleData(getCurrentUser());
    resetWizard();
    ctx.toast('Sample Indian GST agency data loaded!', 'success');
    window.location.hash = '#/dashboard';
  });

  root.querySelector('#wiz-finish-btn')?.addEventListener('click', () => {
    let createdClientId = '';
    ctx.updateState((s) => {
      s.business = { ...s.business, ...draftBiz };
      s.onboardingComplete = true;
      s.isDemoData = false;
      if (firstClient.name.trim()) {
        createdClientId = uid('cl');
        s.clients.unshift({
          ...firstClient,
          id: createdClientId,
          name: firstClient.name.trim(),
          currency: draftBiz.defaultCurrency || 'INR',
          createdAt: todayIso(),
        });
      }
      // Seed a starter catalog item if empty so users see 1-click catalog immediately
      if (!s.catalog.length && draftBiz.defaultHsn) {
        s.catalog.push({
          id: uid('cat'),
          name: 'Professional Services',
          description: 'Standard consulting / project work',
          hsn: draftBiz.defaultHsn,
          rate: draftBiz.defaultCurrency === 'INR' ? 10000 : 500,
          taxRate: draftBiz.defaultTaxMode === 'none' ? 0 : Number(draftBiz.defaultTaxRate) || 18,
          currency: draftBiz.defaultCurrency || 'INR',
        });
      }
    });
    resetWizard();
    ctx.toast('Business profile saved! Ready to build your invoice.', 'success');
    window.location.hash = createdClientId
      ? `#/builder?type=invoice&clientId=${encodeURIComponent(createdClientId)}`
      : '#/builder?type=invoice';
  });
}

Object.defineProperty(__exp, "resetWizard", { get: () => resetWizard, enumerable: true });
Object.defineProperty(__exp, "renderWizardView", { get: () => renderWizardView, enumerable: true });
Object.defineProperty(__exp, "bindWizardEvents", { get: () => bindWizardEvents, enumerable: true });

  };
  __req("src/main.js");
})();