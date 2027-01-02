import { APP_CONFIG } from './config/pricing.js';
import { getCurrentUser, isAuthenticated, needsEmailVerification, refreshEmailVerification, sendVerificationEmail, signOut, subscribeAuth } from './lib/auth.js';
import { downloadFile } from './lib/exports.js';
import { esc, getEffectiveStatus } from './lib/format.js';
import { icon } from './lib/icons.js';
import { buildReminderTemplates, mailtoUrl, whatsappUrl } from './lib/reminders.js';
import {
  createBusinessWorkspace,
  exportJsonBackup,
  getActiveBusinessId,
  getClientById,
  getDocumentById,
  getState,
  listBusinesses,
  setActiveUser,
  shouldRemindBackup,
  subscribe,
  subscribeStorageError,
  switchBusinessWorkspace,
  updateState,
} from './lib/store.js';
import { recordVisitAttribution, trackEvent } from './lib/analytics.js';
import { canUseCloudSync, getSyncStatus, isAutoSyncEnabled, pushWorkspaceToCloud } from './lib/cloud_sync.js';
import { bindPublicChrome, renderPublicShell } from './components/public_chrome.js';
import { setPageMeta } from './components/seo.js';
import { getArticleBySlug } from './data/articles.js';
import { bindAssistantEvents, renderAssistantView } from './views/assistant.js';
import { bindAuthEvents, renderAuthView } from './views/auth.js';
import { bindAutomationEvents, renderAutomationView } from './views/automation.js';
import { bindBuilderEvents, renderBuilderView } from './views/builder.js';
import { bindCatalogEvents, renderCatalogView } from './views/catalog.js';
import { bindClientsEvents, openClientModal, renderClientsView } from './views/clients.js';
import { bindDashboardEvents, renderDashboardView } from './views/dashboard.js';
import { bindDocumentsEvents, renderDocumentsView } from './views/documents.js';
import { bindExpensesEvents, renderExpensesView } from './views/expenses.js';
import { bindGstReportEvents, renderGstReportView } from './views/gst_report.js';
import { renderHelpView } from './views/help.js';
import { bindLandingEvents, renderLandingView } from './views/landing.js';
import { bindPaymentsEvents, renderPaymentsView } from './views/payments.js';
import { bindPublicPayEvents, renderPublicPayView } from './views/pay_view.js';
import {
  bindPublicPageEvents,
  renderAboutPage,
  renderArticlePage,
  renderContactPage,
  renderLearnHubPage,
  renderPrivacyPage,
  renderProductPage,
  renderReferralPage,
  renderPartnersPage,
  renderSnapshotPage,
  renderSolutionsPage,
  renderTermsPage,
} from './views/public_pages.js';
import { bindRecurringEvents, renderRecurringView } from './views/recurring.js';
import { bindReportsEvents, renderReportsView } from './views/reports.js';
import { bindSettingsEvents, renderSettingsView } from './views/settings.js';
import { bindSuppliersEvents, renderSuppliersView } from './views/suppliers.js';
import { bindTemplatesGalleryEvents, renderTemplatesGalleryView } from './views/templates_gallery.js';
import { bindTimeTrackerEvents, renderTimeTrackerView } from './views/time_tracker.js';
import { bindToolsEvents, getToolMeta, renderToolsView } from './views/tools.js';
import { bindWizardEvents, renderWizardView, resetWizard } from './views/wizard.js';

let mobileNavOpen = false;
let verifyBannerDismissed = false;
let backupBannerDismissed = false;
let lastPublicPageView = '';

function trackPublicView(pageType, extra = {}) {
  const key = `${pageType}:${extra.tool || extra.category || ''}`;
  if (lastPublicPageView === key) return;
  lastPublicPageView = key;
  trackEvent('page_view', { page_type: pageType, ...extra });
}

// Bind active storage workspace to currently signed-in user on boot
setActiveUser(getCurrentUser());

function getStatelessPayToken() {
  try {
    const qs = new URLSearchParams(window.location.search);
    const token = qs.get('pay');
    if (token) return token;
  } catch {
    // ignore
  }
  const raw = window.location.hash || '';
  if (raw.startsWith('#/pay?')) {
    const hp = new URLSearchParams(raw.slice(6));
    return hp.get('pay') || hp.get('token') || '';
  }
  return '';
}

function parseRoute() {
  let raw = window.location.hash || '';
  if (!raw && typeof window.__BC_INITIAL_ROUTE__ === 'string' && window.__BC_INITIAL_ROUTE__) {
    raw = `#${window.__BC_INITIAL_ROUTE__}`;
  }
  if (!raw) raw = '#/';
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
              <h2 class="bc-modal-title">${doc.type === 'quote' || doc.type === 'proforma' ? 'Share Document' : 'Share / Payment Reminder'} — ${esc(doc.number)}</h2>
              <p class="bc-modal-sub">${esc(client?.name || 'Client')} · Includes stateless View & Pay link when applicable.</p>
            </div>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
          <div class="bc-modal-body bc-form-stack">
            <div class="bc-filter-pills">
              ${templates.map((tp, i) => `<button type="button" class="bc-pill ${i === activeIdx ? 'active' : ''}" data-tone="${i}">${esc(tp.label)}</button>`).join('')}
            </div>
            <label class="bc-field"><span>Email Subject</span><input type="text" class="bc-input" id="rem-subject" value="${esc(t.subject)}" /></label>
            <label class="bc-field"><span>Message</span><textarea rows="8" class="bc-input" id="rem-body">${esc(t.body)}</textarea></label>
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
    backupBannerDismissed = false;
    if (needsEmailVerification(user)) {
      window.location.hash = `#/auth?next=${encodeURIComponent(next || '/setup')}`;
      render();
      return;
    }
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
  const lowStockCount = (state.catalog || []).filter((i) => i.itemType === 'product' && Number(i.stockQty || 0) <= Number(i.minStock || 0)).length;
  const businesses = listBusinesses();
  const activeBizId = getActiveBusinessId();
  const showBackupBanner = shouldRemindBackup(state) && !backupBannerDismissed;

  const navGroups = [
    {
      label: 'OVERVIEW',
      items: [
        ['/dashboard', 'dashboard', 'Dashboard', 0],
        ['/reports', 'barChart', 'Reports & Analytics', 0],
      ],
    },
    {
      label: 'SALES',
      items: [
        ['/documents', 'fileText', 'Invoices & Docs', overdueCount],
        ['/builder', 'plus', 'Make Invoice', 0],
        ['/clients', 'users', 'Customers', 0],
        ['/payments', 'creditCard', 'Payments & Bank', 0],
        ['/time', 'clock', 'Time Tracker', 0],
      ],
    },
    {
      label: 'MANAGEMENT',
      items: [
        ['/catalog', 'box', 'Products & Stock', lowStockCount],
        ['/expenses', 'wallet', 'Expenses', 0],
        ['/suppliers', 'truck', 'Suppliers & ITC', 0],
        ['/gst-report', 'tax', 'GST & Taxation', 0],
      ],
    },
    {
      label: 'INTELLIGENCE',
      items: [
        ['/assistant', 'bot', 'AI Assistant', 0],
        ['/automation', 'zap', 'Automation', 0],
        ['/recurring', 'repeat', 'Recurring', 0],
      ],
    },
    {
      label: 'SYSTEM',
      items: [
        ['/settings', 'settings', 'Settings', 0],
        ['/help', 'help', 'Help & Support', 0],
      ],
    },
  ];

  return `
    <div class="bc-app-shell ${mobileNavOpen ? 'nav-open' : ''}">
      <div class="bc-mobile-bar bc-no-print">
        <button type="button" class="bc-icon-btn" id="mobile-menu-btn" aria-label="Open menu">${icon('menu', 20)}</button>
        <a href="#/" class="bc-brand">
          <span class="bc-brand-icon">${icon('logo', 28)}</span>
          <span>Bill<span class="bc-wm-craft">Craft</span></span>
        </a>
        <a href="${state.onboardingComplete ? '#/builder?type=invoice' : '#/setup'}" class="bc-btn bc-btn-primary bc-btn-sm">${icon('plus', 14)} Invoice</a>
      </div>

      <aside class="bc-sidebar bc-no-print">
        <div class="bc-side-top">
          <a href="#/" class="bc-brand">
            <span class="bc-brand-icon">${icon('logo', 32)}</span>
            <span>Bill<span class="bc-wm-craft">Craft</span></span>
          </a>
          <button type="button" class="bc-icon-btn bc-mobile-only" id="mobile-close-btn" aria-label="Close menu">${icon('x', 18)}</button>
        </div>

        <div class="bc-biz-switcher">
          <label class="bc-sr-only" for="side-biz-select">Switch business workspace</label>
          <select id="side-biz-select" class="bc-biz-select" title="Switch Business">
            ${businesses.map((bz) => `<option value="${esc(bz.id)}" ${bz.id === activeBizId ? 'selected' : ''}>${esc(bz.name)}</option>`).join('')}
            <option value="__new__">+ New Business Workspace</option>
          </select>
        </div>

        <nav class="bc-side-nav">
          ${navGroups
            .map(
              (grp) => `
              <div class="bc-nav-group">
                <div class="bc-nav-group-label">${esc(grp.label)}</div>
                ${grp.items
                  .map(
                    ([href, ic, label, badge]) => `
                    <a href="#${href}" class="bc-nav-item ${activePath === href ? 'active' : ''}">
                      ${icon(ic, 16)}
                      <span>${esc(label)}</span>
                      ${badge > 0 ? `<span class="bc-nav-badge-red">${badge}</span>` : ''}
                    </a>`,
                  )
                  .join('')}
              </div>`,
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
        ${
          showBackupBanner
            ? `<div class="bc-backup-banner bc-no-print" role="status">
                <div class="bc-verify-banner-text">
                  ${icon('shield', 16)}
                  <span>You have <strong>${state.documents.filter((d) => d.type === 'invoice').length}</strong> invoices and haven't backed up in 7+ days. Download a safe JSON copy now.</span>
                </div>
                <div class="bc-verify-banner-actions">
                  <button type="button" class="bc-btn bc-btn-primary bc-btn-sm" id="banner-backup-btn">${icon('download', 13)} Download Backup</button>
                  <button type="button" class="bc-icon-btn" id="banner-backup-dismiss" aria-label="Dismiss backup reminder">${icon('x', 15)}</button>
                </div>
              </div>`
            : ''
        }
        ${contentHtml}
      </main>
    </div>
  `;
}

function renderErrorRecovery(root, err) {
  const msg = String(err?.message || err || 'Unexpected rendering error');
  root.innerHTML = `
    <main style="max-width:560px;margin:64px auto;padding:28px;border:1px solid var(--bc-border, #e2e8f0);border-radius:16px;background:var(--bc-surface, #fff);font-family:Inter,system-ui,sans-serif;text-align:center;">
      <h1 style="margin:0 0 10px;font-size:22px;color:var(--bc-text, #0b192c);">Something went wrong</h1>
      <p style="margin:0 0 16px;font-size:14px;color:var(--bc-muted, #475569);line-height:1.6;">
        Your saved business data is safe in your browser. Try reloading this page or export an emergency backup.
      </p>
      <p style="margin:0 0 20px;padding:10px 12px;border-radius:10px;background:#fef2f2;color:#991b1b;font-size:12px;font-family:monospace;word-break:break-word;">${esc(msg)}</p>
      <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:center;">
        <button type="button" class="bc-btn bc-btn-primary" id="err-retry-btn">Try Again</button>
        <button type="button" class="bc-btn bc-btn-secondary" id="err-home-btn">Go to Home</button>
        <button type="button" class="bc-btn bc-btn-secondary" id="err-backup-btn">Export Backup JSON</button>
      </div>
    </main>
  `;
  root.querySelector('#err-retry-btn')?.addEventListener('click', () => render());
  root.querySelector('#err-home-btn')?.addEventListener('click', () => {
    window.location.hash = '#/';
    render();
  });
  root.querySelector('#err-backup-btn')?.addEventListener('click', () => {
    try {
      downloadFile(`billcraft-emergency-backup-${new Date().toISOString().slice(0, 10)}.json`, exportJsonBackup(), 'application/json');
      showToast('Emergency backup downloaded!', 'success');
    } catch {
      showToast('Could not generate emergency backup.', 'error');
    }
  });
}

function render() {
  applyTheme();
  const root = document.getElementById('app');
  if (!root) return;
  try {
    renderInner(root);
  } catch (err) {
    renderErrorRecovery(root, err);
  }
}

function renderInner(root) {

  // Stateless public "?pay=<base64>" View & Pay link (bypasses auth gate completely, strictly noindex)
  const payToken = getStatelessPayToken();
  if (payToken) {
    setPageMeta({
      title: 'Payment Request — BillCraft',
      description: 'Stateless UPI payment view.',
      noindex: true,
    });
    root.innerHTML = renderPublicPayView(payToken);
    bindPublicPayEvents(root, showToast);
    return;
  }

  const { path, params } = parseRoute();

  // Public routes
  if (path === '/' || path === '/home' || path === '/pricing') {
    setPageMeta({
      title: 'BillCraft — Everything Your Business Needs. Free.',
      description: 'Create professional GST invoices, manage payments, track inventory and understand your business finances — all in one simple, privacy-conscious workspace.',
      canonicalPath: '',
    });
    root.innerHTML = renderLandingView(getState());
    bindLandingEvents(root, ctx);
    trackPublicView('landing');
    return;
  }

  if (path === '/product') {
    setPageMeta({
      title: 'Product Features — GST Billing, Inventory & Reports | BillCraft',
      description: 'Explore every working module in BillCraft: 6 document types, GST & GSTR-1 JSON, live inventory, payments, time tracker, bank CSV matching, and optional Cloud Sync.',
      canonicalPath: 'product',
    });
    root.innerHTML = renderProductPage(getState());
    bindPublicPageEvents(root, ctx, 'product');
    return;
  }

  if (path === '/solutions') {
    setPageMeta({
      title: 'Business Solutions — Freelancers, Retail, Agencies & SMEs | BillCraft',
      description: 'See how freelancers, retail shops, agencies, and Indian small businesses streamline GST invoicing, inventory, and cash flow with BillCraft.',
      canonicalPath: 'solutions',
    });
    root.innerHTML = renderSolutionsPage(getState());
    bindPublicPageEvents(root, ctx, 'solutions');
    return;
  }

  if (path === '/templates') {
    setPageMeta({
      title: 'Free Invoice Template Gallery — Minimal, GST, Agency & 80mm Retail | BillCraft',
      description: 'Preview and compare 7 watermark-free invoice templates including Minimal, Professional, GST Boxed (CA), Freelancer, Agency, 80mm Thermal POS, and Service.',
      canonicalPath: 'templates',
    });
    root.innerHTML = renderTemplatesGalleryView(getState());
    bindTemplatesGalleryEvents(root, ctx);
    return;
  }

  if (path === '/tools' || path.startsWith('/tools/')) {
    const slug = path.startsWith('/tools/') ? path.slice('/tools/'.length).replace(/\/+$/, '') : '';
    const tMeta = slug ? getToolMeta(slug) : null;
    setPageMeta({
      title: tMeta ? tMeta.seoTitle : 'Free Business & GST Tools for India | BillCraft',
      description: tMeta
        ? tMeta.seoDesc
        : '10 free browser-based business tools for India: GST Calculator, GST Invoice Generator, GSTIN Validator, Quotation Generator, UPI QR Generator, and HSN/SAC Lookup.',
      canonicalPath: tMeta ? `tools/${tMeta.slug}` : 'tools',
    });
    root.innerHTML = renderToolsView(getState(), tMeta ? tMeta.slug : '');
    bindToolsEvents(root, ctx, tMeta ? tMeta.slug : '');
    trackPublicView(tMeta ? 'tool' : 'tools_hub', tMeta ? { tool: tMeta.slug } : {});
    return;
  }

  if (path === '/learn' || path.startsWith('/learn/')) {
    const slug = path.startsWith('/learn/') ? path.slice('/learn/'.length).replace(/\/+$/, '') : '';
    const art = slug ? getArticleBySlug(slug) : null;
    if (art) {
      setPageMeta({
        title: `${art.seoTitle || art.title} | BillCraft`,
        description: art.summary,
        canonicalPath: `learn/${art.slug}`,
      });
      root.innerHTML = renderArticlePage(getState(), art.slug);
      bindPublicPageEvents(root, ctx, 'article');
      trackPublicView('article', { category: art.category });
    } else {
      setPageMeta({
        title: 'Business School — GST, Invoicing & Profit Guides | BillCraft',
        description: 'Practical guides covering Indian GST basics, tax invoices, expense tracking, UPI payments, freelancer finances, profit margins, and inventory control.',
        canonicalPath: 'learn',
      });
      root.innerHTML = renderLearnHubPage(getState());
      bindPublicPageEvents(root, ctx, 'learn');
      trackPublicView('learn_hub');
    }
    return;
  }

  if (path === '/about') {
    setPageMeta({
      title: 'About BillCraft — Simplicity, Freedom & Trust',
      description: 'Learn why BillCraft builds free, privacy-conscious GST billing and business productivity tools designed for India and global freelancers.',
      canonicalPath: 'about',
    });
    root.innerHTML = renderAboutPage(getState());
    bindPublicPageEvents(root, ctx, 'about');
    trackPublicView('about');
    return;
  }

  if (path === '/privacy') {
    setPageMeta({
      title: 'Privacy & Data Ownership — Your Business Data Belongs to You | BillCraft',
      description: 'Plain-language documentation on BillCraft localStorage storage, optional Firebase Cloud Sync, JSON v2.0 backups, external services, and shared link privacy.',
      canonicalPath: 'privacy',
    });
    root.innerHTML = renderPrivacyPage(getState());
    bindPublicPageEvents(root, ctx, 'privacy');
    trackPublicView('privacy');
    return;
  }

  if (path === '/terms') {
    setPageMeta({
      title: 'Terms of Service — BillCraft',
      description: 'Plain-language terms covering BillCraft free software scope, local storage, backups, GST disclaimers, acceptable use, and account deletion.',
      canonicalPath: 'terms',
    });
    root.innerHTML = renderTermsPage(getState());
    bindPublicPageEvents(root, ctx, 'terms');
    trackPublicView('terms');
    return;
  }

  if (path === '/snapshot') {
    setPageMeta({
      title: 'Monthly Business Snapshot — Printable Financial Summary | BillCraft',
      description: 'Generate a clean monthly summary of revenue, expenses, outstanding dues, and net cash flow from your BillCraft workspace.',
      canonicalPath: 'snapshot',
    });
    root.innerHTML = renderSnapshotPage(getState());
    bindPublicPageEvents(root, ctx, 'snapshot');
    trackPublicView('snapshot');
    return;
  }

  if (path === '/contact' || path === '/feedback' || path === '/support') {
    setPageMeta({
      title: 'Contact Us & Feedback — BillCraft Support',
      description: 'Contact BillCraft at billcraftapp@gmail.com for support, bug reports, GST calculation checks, or feature suggestions. Privacy-first feedback with zero spam.',
      canonicalPath: 'contact',
    });
    root.innerHTML = renderContactPage(getState());
    bindPublicPageEvents(root, ctx, 'contact');
    trackPublicView('contact');
    return;
  }

  if (path === '/referral') {
    setPageMeta({
      title: 'Share BillCraft — Referral Information',
      description: 'Share BillCraft with fellow freelancers and small business owners using a clean link.',
      canonicalPath: 'referral',
    });
    root.innerHTML = renderReferralPage(getState());
    bindPublicPageEvents(root, ctx, 'referral');
    trackPublicView('referral');
    return;
  }

  if (path === '/partners' || path === '/partnerships' || path === '/for-accountants') {
    setPageMeta({
      title: 'Partners — For CAs, Accounting Firms, Incubators & SMEs | BillCraft',
      description: 'Evaluate BillCraft as a free, watermark-free GST invoicing and business toolkit for accounting clients and startup cohorts. Includes fictional workflow demos, honest disclosures, and PDF overview.',
      canonicalPath: 'partners',
    });
    root.innerHTML = renderPartnersPage(getState());
    bindPublicPageEvents(root, ctx, 'partners');
    trackPublicView('partners');
    return;
  }

  if (path === '/auth' || path === '/login' || path === '/signup') {
    setPageMeta({
      title: 'Sign In or Create Free Profile — BillCraft',
      description: 'Access your private BillCraft workspace.',
      noindex: true,
    });
    root.innerHTML = renderAuthView(params);
    bindAuthEvents(root, ctx, params);
    return;
  }

  const KNOWN_PROTECTED_ROUTES = new Set([
    '/setup',
    '/dashboard',
    '/documents',
    '/builder',
    '/clients',
    '/payments',
    '/time',
    '/catalog',
    '/expenses',
    '/suppliers',
    '/gst-report',
    '/reports',
    '/assistant',
    '/automation',
    '/recurring',
    '/settings',
    '/help',
  ]);

  if (!KNOWN_PROTECTED_ROUTES.has(path)) {
    setPageMeta({
      title: 'Page Not Found — BillCraft',
      description: 'The requested page could not be found on BillCraft.',
      noindex: true,
    });
    const notFoundHtml = `
      <section class="bc-section" style="padding:72px 0 88px;">
        <div class="bc-container" style="max-width:600px;text-align:center;">
          <div style="display:inline-flex;align-items:center;justify-content:center;width:64px;height:64px;border-radius:16px;background:var(--bc-primary-soft);color:var(--bc-primary-text);font-weight:800;font-size:20px;margin-bottom:20px;" aria-hidden="true">404</div>
          <h1 style="font-size:clamp(28px,4vw,38px);margin:0 0 12px;letter-spacing:-0.02em;">Page not found</h1>
          <p class="bc-text-muted" style="font-size:15px;line-height:1.65;margin:0 0 28px;">
            We couldn&apos;t find <code>${esc(path)}</code> on BillCraft. Your invoices and workspace data remain safe in your browser.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:center;">
            <a href="#/" class="bc-btn bc-btn-primary">Go to Home ${icon('arrowRight', 15)}</a>
            <a href="#/tools" class="bc-btn bc-btn-secondary">Free Tools</a>
            <a href="${isAuthenticated() ? '#/dashboard' : '#/auth?next=/dashboard'}" class="bc-btn bc-btn-ghost">${isAuthenticated() ? 'Open Workspace' : 'Sign In'}</a>
          </div>
        </div>
      </section>
    `;
    root.innerHTML = renderPublicShell({ state: getState(), activePath: '', contentHtml: notFoundHtml });
    bindPublicChrome(root, ctx);
    return;
  }

  // Protected routes require login / profile (always noindex)
  setPageMeta({
    title: 'BillCraft Workspace',
    description: 'Private business invoicing and accounting workspace.',
    noindex: true,
  });

  // Protected routes require login AND verified email for cloud Email/Password accounts
  if (!isAuthenticated() || needsEmailVerification()) {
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
  } else if (path === '/payments') {
    bodyHtml = renderPaymentsView(state);
    bindFn = bindPaymentsEvents;
  } else if (path === '/time') {
    bodyHtml = renderTimeTrackerView(state);
    bindFn = bindTimeTrackerEvents;
  } else if (path === '/catalog') {
    bodyHtml = renderCatalogView(state);
    bindFn = bindCatalogEvents;
  } else if (path === '/expenses') {
    bodyHtml = renderExpensesView(state);
    bindFn = bindExpensesEvents;
  } else if (path === '/suppliers') {
    bodyHtml = renderSuppliersView(state);
    bindFn = bindSuppliersEvents;
  } else if (path === '/gst-report') {
    bodyHtml = renderGstReportView(state);
    bindFn = bindGstReportEvents;
  } else if (path === '/reports') {
    bodyHtml = renderReportsView(state);
    bindFn = bindReportsEvents;
  } else if (path === '/assistant') {
    bodyHtml = renderAssistantView(state);
    bindFn = bindAssistantEvents;
  } else if (path === '/automation') {
    bodyHtml = renderAutomationView(state);
    bindFn = bindAutomationEvents;
  } else if (path === '/recurring') {
    bodyHtml = renderRecurringView(state);
    bindFn = bindRecurringEvents;
  } else if (path === '/settings') {
    bodyHtml = renderSettingsView(state);
    bindFn = bindSettingsEvents;
  } else if (path === '/help') {
    bodyHtml = renderHelpView(state);
    bindFn = null;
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

  root.querySelector('#side-biz-select')?.addEventListener('change', (e) => {
    const val = e.target.value;
    if (val === '__new__') {
      const host = document.getElementById('modal-host');
      if (!host) {
        render();
        return;
      }
      host.innerHTML = `
        <div class="bc-modal-backdrop" data-modal-close>
          <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="New Business Workspace">
            <div class="bc-modal-head">
              <h2 class="bc-modal-title">New Business Workspace</h2>
              <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
            </div>
            <form class="bc-modal-body bc-form-stack" id="quick-new-biz-form">
              <p class="bc-text-sm bc-text-muted" style="margin:0;">Create an isolated workspace with separate GSTIN, clients, invoices, and inventory.</p>
              <label class="bc-field"><span>Business Name *</span><input type="text" name="bizName" class="bc-input" required placeholder="e.g. Second Retail Co" autofocus /></label>
              <div class="bc-modal-foot">
                <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
                <button type="submit" class="bc-btn bc-btn-primary">Create Workspace</button>
              </div>
            </form>
          </div>
        </div>`;
      host.querySelectorAll('[data-modal-close]').forEach((el) =>
        el.addEventListener('click', (ev) => {
          if (ev.target === el || el.closest('button[data-modal-close]')) {
            host.innerHTML = '';
            render();
          }
        }),
      );
      host.querySelector('#quick-new-biz-form')?.addEventListener('submit', (ev) => {
        ev.preventDefault();
        const name = ev.target.bizName.value.trim();
        if (!name) return;
        host.innerHTML = '';
        createBusinessWorkspace(name);
        showToast(`Created workspace "${name}".`, 'success');
      });
      return;
    }
    switchBusinessWorkspace(val);
    showToast('Switched business workspace.', 'success');
  });

  root.querySelector('#banner-backup-btn')?.addEventListener('click', () => {
    downloadFile(`billcraft-backup-v2-${new Date().toISOString().slice(0, 10)}.json`, exportJsonBackup(), 'application/json');
    showToast('Backup JSON v2.0 downloaded!', 'success');
  });
  root.querySelector('#banner-backup-dismiss')?.addEventListener('click', () => {
    backupBannerDismissed = true;
    render();
  });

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
    updateState((s) => (s.ui.theme = s.ui.theme === 'dark' ? 'light' : 'dark'), { uiOnly: true });
  });
}

window.addEventListener('hashchange', () => {
  mobileNavOpen = false;
  render();
  window.scrollTo(0, 0);
});

// Close active app modals via Escape key for accessibility
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const host = document.getElementById('modal-host');
    if (host && host.innerHTML.trim()) {
      host.innerHTML = '';
    }
  }
});

let lastStorageToastAt = 0;
subscribeStorageError((err) => {
  const now = Date.now();
  if (now - lastStorageToastAt < 4000) return;
  lastStorageToastAt = now;
  const msg = String(err?.message || '');
  if (msg.toLowerCase().includes('corrupt') || msg.toLowerCase().includes('recovered')) {
    showToast(msg, 'error');
  } else {
    showToast('Browser storage is full! Export a JSON backup and remove large logos/old data.', 'error');
  }
});

subscribeAuth((user) => {
  setActiveUser(user);
});

let autoSyncTimer = null;
let lastPushedSyncStamp = '';
let lastObservedEditStamp = getState()?.lastLocalEditAt || '';

subscribe((st) => {
  if (canUseCloudSync() && isAutoSyncEnabled()) {
    const syncStamp = st?.lastCloudSyncAt || '';
    const editStamp = st?.lastLocalEditAt || '';
    if (syncStamp !== lastPushedSyncStamp) {
      lastPushedSyncStamp = syncStamp;
      lastObservedEditStamp = editStamp;
    } else if (editStamp && editStamp !== lastObservedEditStamp) {
      lastObservedEditStamp = editStamp;
      clearTimeout(autoSyncTimer);
      autoSyncTimer = setTimeout(() => {
        if (canUseCloudSync() && isAutoSyncEnabled() && getSyncStatus().state !== 'syncing') {
          pushWorkspaceToCloud().then((r) => {
            if (r?.syncedAt) lastPushedSyncStamp = r.syncedAt;
          });
        }
      }, 4500);
    }
  }
  const active = document.activeElement;
  const { path } = parseRoute();
  if ((path === '/builder' || path === '/setup') && active && (active.dataset?.bind || active.dataset?.itemField || active.dataset?.wb || active.dataset?.wc)) {
    return;
  }
  render();
});

trackEvent('app_boot');
recordVisitAttribution();
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => render(), { once: true });
} else {
  render();
}
