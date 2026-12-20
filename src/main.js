import { APP_CONFIG } from './config/pricing.js';
import { getCurrentUser, isAuthenticated, refreshEmailVerification, sendVerificationEmail, signOut, subscribeAuth } from './lib/auth.js';
import { esc, getEffectiveStatus } from './lib/format.js';
import { icon } from './lib/icons.js';
import { buildReminderTemplates, mailtoUrl, whatsappUrl } from './lib/reminders.js';
import { getClientById, getDocumentById, getState, setActiveUser, subscribe, updateState } from './lib/store.js';
import { bindAuthEvents, renderAuthView } from './views/auth.js';
import { bindBuilderEvents, renderBuilderView } from './views/builder.js';
import { bindCatalogEvents, renderCatalogView } from './views/catalog.js';
import { bindClientsEvents, openClientModal, renderClientsView } from './views/clients.js';
import { bindDashboardEvents, renderDashboardView } from './views/dashboard.js';
import { bindDocumentsEvents, renderDocumentsView } from './views/documents.js';
import { bindExpensesEvents, renderExpensesView } from './views/expenses.js';
import { bindGstReportEvents, renderGstReportView } from './views/gst_report.js';
import { bindLandingEvents, renderLandingView } from './views/landing.js';
import { bindRecurringEvents, renderRecurringView } from './views/recurring.js';
import { bindSettingsEvents, renderSettingsView } from './views/settings.js';
import { bindWizardEvents, renderWizardView, resetWizard } from './views/wizard.js';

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
