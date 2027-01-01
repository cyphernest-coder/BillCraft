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
const { getCurrentUser, isAuthenticated, needsEmailVerification, refreshEmailVerification, sendVerificationEmail, signOut, subscribeAuth } = __req("src/lib/auth.js");
const { downloadFile } = __req("src/lib/exports.js");
const { esc, getEffectiveStatus } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { buildReminderTemplates, mailtoUrl, whatsappUrl } = __req("src/lib/reminders.js");
const { createBusinessWorkspace, exportJsonBackup, getActiveBusinessId, getClientById, getDocumentById, getState, listBusinesses, setActiveUser, shouldRemindBackup, subscribe, subscribeStorageError, switchBusinessWorkspace, updateState } = __req("src/lib/store.js");
const { recordVisitAttribution, trackEvent } = __req("src/lib/analytics.js");
const { canUseCloudSync, getSyncStatus, isAutoSyncEnabled, pushWorkspaceToCloud } = __req("src/lib/cloud_sync.js");
const { bindPublicChrome, renderPublicShell } = __req("src/components/public_chrome.js");
const { setPageMeta } = __req("src/components/seo.js");
const { getArticleBySlug } = __req("src/data/articles.js");
const { bindAssistantEvents, renderAssistantView } = __req("src/views/assistant.js");
const { bindAuthEvents, renderAuthView } = __req("src/views/auth.js");
const { bindAutomationEvents, renderAutomationView } = __req("src/views/automation.js");
const { bindBuilderEvents, renderBuilderView } = __req("src/views/builder.js");
const { bindCatalogEvents, renderCatalogView } = __req("src/views/catalog.js");
const { bindClientsEvents, openClientModal, renderClientsView } = __req("src/views/clients.js");
const { bindDashboardEvents, renderDashboardView } = __req("src/views/dashboard.js");
const { bindDocumentsEvents, renderDocumentsView } = __req("src/views/documents.js");
const { bindExpensesEvents, renderExpensesView } = __req("src/views/expenses.js");
const { bindGstReportEvents, renderGstReportView } = __req("src/views/gst_report.js");
const { renderHelpView } = __req("src/views/help.js");
const { bindLandingEvents, renderLandingView } = __req("src/views/landing.js");
const { bindPaymentsEvents, renderPaymentsView } = __req("src/views/payments.js");
const { bindPublicPayEvents, renderPublicPayView } = __req("src/views/pay_view.js");
const { bindPublicPageEvents, renderAboutPage, renderArticlePage, renderContactPage, renderLearnHubPage, renderPrivacyPage, renderProductPage, renderReferralPage, renderPartnersPage, renderSnapshotPage, renderSolutionsPage, renderTermsPage } = __req("src/views/public_pages.js");
const { bindRecurringEvents, renderRecurringView } = __req("src/views/recurring.js");
const { bindReportsEvents, renderReportsView } = __req("src/views/reports.js");
const { bindSettingsEvents, renderSettingsView } = __req("src/views/settings.js");
const { bindSuppliersEvents, renderSuppliersView } = __req("src/views/suppliers.js");
const { bindTemplatesGalleryEvents, renderTemplatesGalleryView } = __req("src/views/templates_gallery.js");
const { bindTimeTrackerEvents, renderTimeTrackerView } = __req("src/views/time_tracker.js");
const { bindToolsEvents, getToolMeta, renderToolsView } = __req("src/views/tools.js");
const { bindWizardEvents, renderWizardView, resetWizard } = __req("src/views/wizard.js");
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
  supportEmail: 'billcraftapp@gmail.com',
  supportUrl: 'https://github.com/cyphernest-coder/BillCraft/issues',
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
   * EmailJS configuration for automatic branded welcome emails and optional
   * 6-digit email verification codes (OTP) on signup (public client keys).
   * Welcome template variables: {{to_email}}, {{to_name}}, {{app_url}}
   * OTP template variables: {{to_email}}, {{to_name}}, {{otp_code}}, {{expiry_minutes}}, {{app_url}}
   */
  emailjs: {
    enabled: true,
    serviceId: 'service_pnxmrwg',
    templateId: 'template_l9ue9su',
    otpTemplateId: 'template_tunyw3a',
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
    { name: 'Blue', value: '#2563eb' },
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

function isEmailOtpConfigured() {
  const cfg = APP_CONFIG.emailjs;
  return Boolean(cfg?.enabled && cfg?.serviceId && cfg?.otpTemplateId && cfg?.publicKey);
}

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
let pendingOtp = null; // { email, hash, expiresAt, attempts }
let lastOtpSent = { email: '', at: 0 };

async function sha256Hex(text) {
  const c = globalThis.crypto;
  if (!c?.subtle) throw new Error('Secure Web Crypto API is unavailable in this browser.');
  const data = new TextEncoder().encode(String(text));
  const digest = await c.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSixDigitCode() {
  const arr = new Uint32Array(1);
  globalThis.crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function clearPendingOtp() {
  pendingOtp = null;
}

/**
 * Sends a 6-digit verification code via EmailJS before creating the account.
 * Only a SHA-256 hash of `email|code` is kept in memory (never plaintext).
 * Note: Client-side OTP prevents casual/fake email signups; tamper-proof
 * server-side verification requires a backend function.
 */
async function sendSignupOtpCode({ name, email }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName || cleanName.length < 2) return { ok: false, message: 'Please enter your full name.' };
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Please enter a valid email address.' };
  if (!isEmailOtpConfigured()) {
    return { ok: false, needsConfig: true, message: 'OTP EmailJS template is not configured yet.' };
  }
  const now = Date.now();
  if (lastOtpSent.email === cleanEmail && now - lastOtpSent.at < OTP_RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - lastOtpSent.at)) / 1000);
    return { ok: false, rateLimited: true, message: `Please wait ${waitSec}s before requesting another code.` };
  }
  const cfg = APP_CONFIG.emailjs;
  const code = generateSixDigitCode();
  const hash = await sha256Hex(`${cleanEmail}|${code}`);
  const appUrl =
    typeof window !== 'undefined' && /^https?:\/\//.test(window.location.origin)
      ? `${window.location.origin}${window.location.pathname}`
      : APP_CONFIG.websiteUrl;

  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: cfg.serviceId,
        template_id: cfg.otpTemplateId,
        user_id: cfg.publicKey,
        template_params: {
          to_email: cleanEmail,
          to_name: cleanName,
          otp_code: code,
          expiry_minutes: '10',
          app_url: appUrl,
        },
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { ok: false, message: errText || `EmailJS returned ${res.status}` };
    }
    pendingOtp = {
      email: cleanEmail,
      hash,
      expiresAt: Date.now() + OTP_EXPIRY_MS,
      attempts: 0,
    };
    lastOtpSent = { email: cleanEmail, at: Date.now() };
    return { ok: true, expiresAt: pendingOtp.expiresAt };
  } catch (err) {
    return { ok: false, message: err?.message || 'Could not send verification code. Check your connection and try again.' };
  }
}

async function verifySignupOtpCode({ email, code }) {
  const cleanEmail = normalizeEmail(email);
  const cleanCode = String(code || '').replace(/\D+/g, '');
  if (!pendingOtp || pendingOtp.email !== cleanEmail) {
    return { ok: false, message: 'No active code found for this email. Click "Resend code" to get a new one.' };
  }
  if (Date.now() > pendingOtp.expiresAt) {
    pendingOtp = null;
    return { ok: false, expired: true, message: 'That code has expired. Click "Resend code" for a new 6-digit code.' };
  }
  if (cleanCode.length !== 6) {
    return { ok: false, message: 'Please enter all 6 digits of the verification code.' };
  }
  pendingOtp.attempts += 1;
  const candidateHash = await sha256Hex(`${cleanEmail}|${cleanCode}`);
  if (!timingSafeEqual(candidateHash, pendingOtp.hash)) {
    const left = Math.max(0, OTP_MAX_ATTEMPTS - pendingOtp.attempts);
    if (left === 0) {
      pendingOtp = null;
      return { ok: false, locked: true, message: 'Too many incorrect attempts. Please request a new 6-digit code.' };
    }
    return { ok: false, message: `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} remaining.` };
  }
  pendingOtp = null;
  lastOtpSent = { email: '', at: 0 };
  return { ok: true };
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

/**
 * True when a cloud Email/Password account has not yet clicked its Firebase
 * email verification link. Blocks workspace access and Cloud Sync until verified.
 */
function needsEmailVerification(user = currentUser) {
  return Boolean(
    user?.uid &&
      user.provider === 'firebase_email' &&
      user.emailVerified !== true &&
      user.otpVerified !== true,
  );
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
    const timer = setTimeout(() => finish(auth.currentUser), 1500);
    const unsub = fb.onAuthStateChanged(auth, (u) => finish(u), () => finish(null));
  });
}

async function ensureFirebase() {
  if (firebaseAuthInstance && firebaseModule) return { auth: firebaseAuthInstance, fb: firebaseModule };
  const appUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
  const authUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
  const [appMod, authMod] = await Promise.all([import(appUrl), import(authUrl)]);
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

async function signUpWithEmail({ name, email, password, otpVerified = false }) {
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
        try {
          await fb.sendEmailVerification(cred.user);
          verificationSent = true;
        } catch (fallbackErr) {
          verificationError = friendlyFirebaseError(fallbackErr || verifyErr);
          console.warn('[BillCraft Verify Email]', verificationError);
        }
      }
      const verified = Boolean(cred.user.emailVerified);
      const passedVerification = verified || Boolean(otpVerified);
      let welcomeRes = null;
      if (passedVerification) {
        welcomeRes = await sendWelcomeEmail({
          uid: cred.user.uid,
          email: cred.user.email || cleanEmail,
          name: cleanName,
        });
      }
      currentUser = {
        uid: cred.user.uid,
        name: cleanName,
        email: cred.user.email || cleanEmail,
        emailVerified: verified,
        otpVerified: Boolean(otpVerified),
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
        needsVerification: !passedVerification,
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
      const verified = Boolean(cred.user.emailVerified);
      currentUser = {
        uid: cred.user.uid,
        name: cred.user.displayName || cleanEmail.split('@')[0],
        email: cred.user.email || cleanEmail,
        emailVerified: verified,
        photoUrl: cred.user.photoURL || '',
        provider: 'firebase_email',
        createdAt: new Date().toISOString(),
      };
      writeSession(currentUser);
      notifyAuth();
      return { ok: true, user: currentUser, isNew: false, needsVerification: !verified };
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
    try {
      await fb.sendEmailVerification(fbUser, getActionCodeSettings());
    } catch {
      await fb.sendEmailVerification(fbUser);
    }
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
    const wasVerified = Boolean(currentUser.emailVerified);
    const verified = Boolean(auth.currentUser?.emailVerified ?? fbUser.emailVerified);
    currentUser = { ...currentUser, emailVerified: verified };
    writeSession(currentUser);
    notifyAuth();
    let welcomeSent = false;
    if (verified && !wasVerified) {
      const wRes = await sendWelcomeEmail({
        uid: currentUser.uid,
        email: currentUser.email,
        name: currentUser.name,
      });
      welcomeSent = Boolean(wRes?.sent);
    }
    return {
      ok: true,
      emailVerified: verified,
      welcomeSent,
      message: verified
        ? welcomeSent
          ? 'Email verified! Welcome to BillCraft — a welcome email has been sent.'
          : 'Email verified! Thank you.'
        : 'Not verified yet — click the link in your inbox (or spam folder) and try again.',
    };
  } catch (err) {
    return { ok: false, emailVerified: Boolean(currentUser.emailVerified), message: friendlyFirebaseError(err) };
  }
}

function listLocalAccounts() {
  return readLocalUsers().map((u) => ({ uid: u.uid, name: u.name, email: u.email, provider: u.provider }));
}

async function signOut() {
  const wasCloud = currentUser?.provider === 'firebase_email' || currentUser?.provider === 'firebase_google';
  if (isFirebaseConfigured() && (firebaseAuthInstance || wasCloud)) {
    try {
      const { auth, fb } = await ensureFirebase();
      await fb.signOut(auth);
    } catch {
      // ignore sign out error (e.g. offline)
    }
  }
  currentUser = null;
  writeSession(null);
  notifyAuth();
}

/**
 * Permanently deletes the currently signed-in account (Firebase Auth user for
 * cloud accounts, or local PBKDF2/profile entry for local accounts) and clears
 * the session + welcome-email deduplication marker.
 *
 * Returns `{ ok: false, needsReauth: true, provider }` if Firebase requires
 * recent login before allowing deletion.
 */
async function deleteCurrentAccount({ password = '', reauthGoogle = false, onBeforeDeleteUser = null } = {}) {
  if (!currentUser?.uid) {
    return { ok: false, message: 'No active account found to delete.' };
  }
  const targetUid = currentUser.uid;
  const provider = currentUser.provider;

  if (isFirebaseConfigured() && (provider === 'firebase_email' || provider === 'firebase_google')) {
    try {
      const { auth, fb } = await ensureFirebase();
      let fbUser = await waitForFirebaseUser(auth, fb);
      if (!fbUser && provider === 'firebase_google' && reauthGoogle) {
        const gProvider = new fb.GoogleAuthProvider();
        const cred = await fb.signInWithPopup(auth, gProvider);
        if (cred?.user?.uid !== targetUid) {
          return { ok: false, message: 'Signed in with a different Google account. Please choose the account you want to delete.' };
        }
        fbUser = cred.user;
      } else if (!fbUser && provider === 'firebase_email' && password) {
        const cred = await fb.signInWithEmailAndPassword(auth, currentUser.email, password);
        if (cred?.user?.uid !== targetUid) {
          return { ok: false, message: 'Could not verify the target account.' };
        }
        fbUser = cred.user;
      }
      if (!fbUser) {
        return {
          ok: false,
          needsReauth: true,
          provider,
          message:
            provider === 'firebase_google'
              ? 'Click "Confirm with Google & Delete" below to verify your Google account and delete it.'
              : 'Please enter your password below to verify and delete your account.',
        };
      }
      if (provider === 'firebase_email' && password) {
        const cred = fb.EmailAuthProvider.credential(fbUser.email || currentUser.email, password);
        await fb.reauthenticateWithCredential(fbUser, cred);
      } else if (provider === 'firebase_google' && reauthGoogle) {
        const gProvider = new fb.GoogleAuthProvider();
        await fb.reauthenticateWithPopup(fbUser, gProvider);
      }
      if (typeof onBeforeDeleteUser === 'function') {
        await onBeforeDeleteUser();
      }
      await fb.deleteUser(fbUser);
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/requires-recent-login') {
        return {
          ok: false,
          needsReauth: true,
          provider,
          message:
            provider === 'firebase_email'
              ? 'For security, please enter your password below to confirm deleting this account.'
              : 'For security, Google requires confirming your sign-in before deleting this account.',
        };
      }
      return { ok: false, message: friendlyFirebaseError(err) };
    }
  }

  // Remove from local accounts registry (local_email / local_profile)
  const users = readLocalUsers().filter((u) => u.uid !== targetUid);
  writeLocalUsers(users);

  // Remove welcome-sent marker for this UID
  if (typeof localStorage !== 'undefined') {
    try {
      const ids = readWelcomeSentIds().filter((id) => id !== targetUid);
      localStorage.setItem(WELCOME_SENT_KEY, JSON.stringify(ids));
    } catch {
      // ignore
    }
  }

  currentUser = null;
  writeSession(null);
  notifyAuth();
  return { ok: true, uid: targetUid };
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
Object.defineProperty(__exp, "isEmailOtpConfigured", { get: () => isEmailOtpConfigured, enumerable: true });
Object.defineProperty(__exp, "clearPendingOtp", { get: () => clearPendingOtp, enumerable: true });
Object.defineProperty(__exp, "sendSignupOtpCode", { get: () => sendSignupOtpCode, enumerable: true });
Object.defineProperty(__exp, "verifySignupOtpCode", { get: () => verifySignupOtpCode, enumerable: true });
Object.defineProperty(__exp, "sendWelcomeEmail", { get: () => sendWelcomeEmail, enumerable: true });
Object.defineProperty(__exp, "getCurrentUser", { get: () => getCurrentUser, enumerable: true });
Object.defineProperty(__exp, "isAuthenticated", { get: () => isAuthenticated, enumerable: true });
Object.defineProperty(__exp, "needsEmailVerification", { get: () => needsEmailVerification, enumerable: true });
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
Object.defineProperty(__exp, "deleteCurrentAccount", { get: () => deleteCurrentAccount, enumerable: true });
Object.defineProperty(__exp, "updateCurrentUserProfile", { get: () => updateCurrentUserProfile, enumerable: true });

  };
  __mods["src/lib/exports.js"] = function(__exp, __req) {
const { buildCsv, computeDocumentTotals, getEffectiveStatus, getGstr1Period, round2, todayIso } = __req("src/lib/format.js");
const { formatPlaceOfSupply, validateGstin } = __req("src/lib/india.js");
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
    'Number', 'PO Number', 'Type', 'Status', 'Client', 'Place of Supply',
    'Issue Date', 'Due Date', 'Currency', 'Subtotal', 'Discount', 'Taxable Value',
    'CGST', 'SGST', 'IGST', 'Tax Total', 'RCM', 'Shipping', 'Round-Off',
    'Grand Total', 'Cash Paid', 'TDS Deducted', 'Balance Due', 'Tax Mode',
  ];
  const rows = documents.map((doc) => {
    const t = computeDocumentTotals(doc);
    const client = getClientById(doc.clientId);
    return [
      doc.number,
      doc.poNumber || '',
      doc.type,
      getEffectiveStatus(doc),
      client?.name || doc.clientSnapshot?.name || '',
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
      t.rcm ? 'Yes' : 'No',
      t.shippingCharge.toFixed(2),
      t.roundOffAmt.toFixed(2),
      t.total.toFixed(2),
      t.netCashPaid.toFixed(2),
      t.tdsTotal.toFixed(2),
      t.balanceDue.toFixed(2),
      doc.taxMode || 'gst_intra',
    ];
  });
  downloadFile(`billcraft-documents-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

function exportClientsCsv(clients, documents) {
  const headers = ['Client Name', 'Contact', 'Email', 'Phone', 'State', 'GSTIN / Tax ID', 'Currency', 'Total Billed', 'Total Paid', 'TDS', 'Balance Due'];
  const rows = clients.map((c) => {
    const clientInvoices = documents.filter((d) => d.clientId === c.id && d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
    const billed = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
    const paid = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).netCashPaid, 0);
    const tds = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).tdsTotal, 0);
    const due = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0);
    return [c.name, c.contactName, c.email, c.phone, c.state || '', c.taxId || '', c.currency, billed.toFixed(2), paid.toFixed(2), tds.toFixed(2), due.toFixed(2)];
  });
  downloadFile(`billcraft-clients-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

function exportCatalogCsv(catalog) {
  const headers = ['Item Name', 'Type', 'SKU', 'Category', 'HSN/SAC', 'Unit', 'Purchase Price', 'Rate', 'GST %', 'Stock Qty', 'Min Stock', 'Description'];
  const rows = catalog.map((it) => [
    it.name,
    it.itemType || 'service',
    it.sku || '',
    it.category || '',
    it.hsn || '',
    it.unit || '',
    Number(it.purchasePrice || 0).toFixed(2),
    Number(it.rate || 0).toFixed(2),
    String(it.taxRate ?? 18),
    String(it.stockQty ?? 0),
    String(it.minStock ?? 0),
    it.description || '',
  ]);
  downloadFile(`billcraft-catalog-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

function exportExpensesCsv(expenses) {
  const headers = ['Date', 'Category', 'Vendor', 'Method', 'Currency', 'Amount', 'Tax Amount', 'Recurring', 'Note'];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    e.vendor,
    e.method || '',
    e.currency,
    Number(e.amount || 0).toFixed(2),
    Number(e.taxAmount || 0).toFixed(2),
    e.recurring || 'No',
    e.note || '',
  ]);
  downloadFile(`billcraft-expenses-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

function exportPaymentsCsv(documents) {
  const headers = ['Date', 'Invoice #', 'Client', 'Method', 'Reference / UTR', 'Currency', 'Net Cash Received', 'TDS Deducted', 'Gross Settled'];
  const rows = [];
  for (const doc of documents) {
    if (getEffectiveStatus(doc) === 'void') continue;
    const client = getClientById(doc.clientId);
    for (const p of doc.payments || []) {
      const cash = round2(Number(p.amount) || 0);
      const tds = round2(Number(p.tdsAmount) || 0);
      rows.push([p.date, doc.number, client?.name || doc.clientSnapshot?.name || '', p.method || '', p.note || '', doc.currency || 'INR', cash.toFixed(2), tds.toFixed(2), round2(cash + tds).toFixed(2)]);
    }
  }
  downloadFile(`billcraft-payments-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

function exportGstReportCsv(invoices, periodLabel = 'all') {
  const headers = [
    'Document Number', 'Type', 'Document Date', 'Receiver Name', 'Receiver GSTIN',
    'Place of Supply', 'Supply Type', 'RCM', 'Currency', 'Taxable Value',
    'Default Rate (%)', 'CGST', 'SGST', 'IGST', 'Total Tax', 'Invoice Value',
  ];
  const rows = invoices
    .filter((d) => ['invoice', 'credit_note', 'debit_note'].includes(d.type) && getEffectiveStatus(d) !== 'void')
    .map((doc) => {
      const t = computeDocumentTotals(doc);
      const c = getClientById(doc.clientId);
      const supplyType = doc.taxMode === 'gst_intra' ? 'Intra-State' : doc.taxMode === 'gst_inter' ? 'Inter-State' : doc.taxMode || 'None';
      return [
        doc.number,
        doc.type,
        doc.issueDate,
        c?.name || doc.clientSnapshot?.name || '',
        c?.taxId || doc.clientSnapshot?.taxId || 'Unregistered / B2C',
        formatPlaceOfSupply(doc.placeOfSupply || c?.stateCode || c?.state || ''),
        supplyType,
        t.rcm ? 'Y' : 'N',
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

/**
 * Formats date YYYY-MM-DD -> DD-MM-YYYY for Indian GST Offline Tool JSON schema.
 */
function toGstrDate(iso) {
  const parts = String(iso || '').slice(0, 10).split('-');
  if (parts.length !== 3) return iso || '';
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

/**
 * Builds an Indian GST Offline Tool compatible GSTR-1 JSON object
 * with b2b, b2cs, cdnr, and hsn summary sections strictly from actual records.
 */
function buildGstr1Json(documents, business, clients = [], fp = getGstr1Period(todayIso())) {
  const sellerGstin = String(business?.taxId || '').trim().toUpperCase();
  const sellerPos = String(business?.stateCode || validateGstin(sellerGstin).stateCode || '29').padStart(2, '0');
  const clientMap = new Map(clients.map((c) => [c.id, c]));

  const b2bMap = new Map();
  const b2csMap = new Map();
  const cdnrMap = new Map();
  const hsnMap = new Map();
  let curGt = 0;

  const validDocs = (documents || []).filter(
    (d) => ['invoice', 'credit_note', 'debit_note'].includes(d.type) && getEffectiveStatus(d) !== 'void' && (d.currency || 'INR') === 'INR',
  );

  for (const doc of validDocs) {
    const t = computeDocumentTotals(doc);
    const client = clientMap.get(doc.clientId) || doc.clientSnapshot || {};
    const ctin = String(client?.taxId || '').trim().toUpperCase();
    const isB2b = validateGstin(ctin).valid;
    const pos = String(doc.placeOfSupply || client?.stateCode || validateGstin(ctin).stateCode || sellerPos).padStart(2, '0');
    // Respect explicit taxMode on the saved document so GSTR-1 matches issued invoice PDFs.
    const isInter =
      doc.taxMode === 'gst_inter'
        ? true
        : doc.taxMode === 'gst_intra'
          ? false
          : pos !== sellerPos;
    const sign = doc.type === 'credit_note' ? -1 : 1;

    // Group invoice items by effective GST slab
    const rateBuckets = new Map();
    for (const it of t.items) {
      const rt = doc.taxMode === 'none' ? 0 : round2(Number(it.effectiveTaxRate ?? doc.taxRate ?? 0));
      const txval = round2(Number(it.lineTaxable ?? it.net ?? 0));
      const taxAmt = round2(Number(it.itemTaxAmt ?? 0));
      const prev = rateBuckets.get(rt) || { txval: 0, iamt: 0, camt: 0, samt: 0 };
      prev.txval = round2(prev.txval + txval);
      if (isInter) {
        prev.iamt = round2(prev.iamt + taxAmt);
      } else {
        const half = round2(taxAmt / 2);
        prev.camt = round2(prev.camt + half);
        prev.samt = round2(prev.samt + (taxAmt - half));
      }
      rateBuckets.set(rt, prev);

      // HSN/SAC summary
      const hsnCode = String(it.hsn || business?.defaultHsn || '').trim() || 'UNSPECIFIED';
      const hsnKey = `${hsnCode}|${rt}`;
      const hPrev = hsnMap.get(hsnKey) || { hsn_sc: hsnCode, desc: String(it.description || '').slice(0, 30), uqc: 'OTH', qty: 0, val: 0, txval: 0, iamt: 0, camt: 0, samt: 0, rt };
      hPrev.qty = round2(hPrev.qty + sign * Number(it.qty || 0));
      hPrev.txval = round2(hPrev.txval + sign * txval);
      hPrev.val = round2(hPrev.val + sign * (txval + taxAmt));
      if (isInter) hPrev.iamt = round2(hPrev.iamt + sign * taxAmt);
      else {
        const half = round2(taxAmt / 2);
        hPrev.camt = round2(hPrev.camt + sign * half);
        hPrev.samt = round2(hPrev.samt + sign * (taxAmt - half));
      }
      hsnMap.set(hsnKey, hPrev);
    }

    const itms = [...rateBuckets.entries()].map(([rt, b], idx) => ({
      num: idx + 1,
      itm_det: {
        txval: b.txval,
        rt,
        iamt: b.iamt,
        camt: b.camt,
        samt: b.samt,
        csamt: 0,
      },
    }));

    if (doc.type === 'invoice') {
      curGt = round2(curGt + t.total);
      if (isB2b) {
        if (!b2bMap.has(ctin)) b2bMap.set(ctin, { ctin, inv: [] });
        b2bMap.get(ctin).inv.push({
          inum: doc.number,
          idt: toGstrDate(doc.issueDate),
          val: t.total,
          pos,
          rchrg: t.rcm ? 'Y' : 'N',
          inv_typ: 'R',
          itms,
        });
      } else {
        for (const [rt, b] of rateBuckets.entries()) {
          const sply_ty = isInter ? 'INTER' : 'INTRA';
          const key = `${sply_ty}|${pos}|${rt}`;
          const prev = b2csMap.get(key) || { sply_ty, pos, typ: 'OE', rt, txval: 0, iamt: 0, camt: 0, samt: 0, csamt: 0 };
          prev.txval = round2(prev.txval + b.txval);
          prev.iamt = round2(prev.iamt + b.iamt);
          prev.camt = round2(prev.camt + b.camt);
          prev.samt = round2(prev.samt + b.samt);
          b2csMap.set(key, prev);
        }
      }
    } else if (isB2b) {
      if (!cdnrMap.has(ctin)) cdnrMap.set(ctin, { ctin, nt: [] });
      cdnrMap.get(ctin).nt.push({
        ntty: doc.type === 'credit_note' ? 'C' : 'D',
        nt_num: doc.number,
        nt_dt: toGstrDate(doc.issueDate),
        inum: doc.originalInvoiceNumber || '',
        idt: toGstrDate(doc.originalInvoiceDate || ''),
        val: t.total,
        pos,
        rchrg: t.rcm ? 'Y' : 'N',
        itms,
      });
    } else {
      // Unregistered (B2C) Credit/Debit Notes adjust Table 7 (b2cs) so B2CS matches HSN summary.
      for (const [rt, b] of rateBuckets.entries()) {
        const sply_ty = isInter ? 'INTER' : 'INTRA';
        const key = `${sply_ty}|${pos}|${rt}`;
        const prev = b2csMap.get(key) || { sply_ty, pos, typ: 'OE', rt, txval: 0, iamt: 0, camt: 0, samt: 0, csamt: 0 };
        prev.txval = round2(prev.txval + sign * b.txval);
        prev.iamt = round2(prev.iamt + sign * b.iamt);
        prev.camt = round2(prev.camt + sign * b.camt);
        prev.samt = round2(prev.samt + sign * b.samt);
        b2csMap.set(key, prev);
      }
    }
  }

  return {
    gstin: sellerGstin,
    fp,
    gt: curGt,
    cur_gt: curGt,
    version: 'GST3.1.4',
    hash: 'hash',
    b2b: [...b2bMap.values()],
    b2cs: [...b2csMap.values()],
    cdnr: [...cdnrMap.values()],
    hsn: {
      data: [...hsnMap.values()].map((h, i) => ({ num: i + 1, ...h, csamt: 0 })),
    },
  };
}

/**
 * Validates documents, seller GSTIN, client GSTINs, HSN/SAC codes, and B2CS netting
 * before exporting GSTR-1 JSON. Returns { ok, errors, warnings, stats }.
 */
function validateGstr1Data(documents, business, clients = [], fp = getGstr1Period(todayIso())) {
  const errors = [];
  const warnings = [];
  const clientMap = new Map((clients || []).map((c) => [c.id, c]));

  const sellerGstin = String(business?.taxId || '').trim().toUpperCase();
  if (business?.gstRegistered !== false) {
    if (!sellerGstin) {
      errors.push('Business GSTIN is missing in Settings. Required for official GSTR-1 JSON upload.');
    } else {
      const check = validateGstin(sellerGstin);
      if (!check.valid) {
        errors.push(`Business GSTIN "${sellerGstin}" is invalid: ${check.message}`);
      } else if (business?.stateCode && String(business.stateCode).padStart(2, '0') !== check.stateCode) {
        warnings.push(`Business state code (${business.stateCode}) does not match GSTIN prefix (${check.stateCode}).`);
      }
    }
  }

  const eligible = (documents || []).filter(
    (d) => ['invoice', 'credit_note', 'debit_note'].includes(d.type) && getEffectiveStatus(d) !== 'void',
  );
  const nonInrCount = eligible.filter((d) => (d.currency || 'INR') !== 'INR').length;
  if (nonInrCount > 0) {
    warnings.push(`${nonInrCount} non-INR document(s) are excluded from GSTR-1 JSON (INR only).`);
  }

  let missingHsnCount = 0;
  let invalidClientGstinCount = 0;
  let missingOrigRefCount = 0;
  let missingPosCount = 0;

  for (const doc of eligible) {
    if ((doc.currency || 'INR') !== 'INR') continue;
    const client = clientMap.get(doc.clientId) || doc.clientSnapshot || {};
    const ctin = String(client?.taxId || '').trim().toUpperCase();
    const isB2b = ctin ? validateGstin(ctin).valid : false;
    if (ctin && !isB2b) {
      invalidClientGstinCount++;
    }
    if (!doc.placeOfSupply && !client?.stateCode && !isB2b) {
      missingPosCount++;
    }
    if ((doc.type === 'credit_note' || doc.type === 'debit_note') && isB2b && (!doc.originalInvoiceNumber || !doc.originalInvoiceDate)) {
      missingOrigRefCount++;
    }
    for (const it of doc.items || []) {
      const hsn = String(it?.hsn || business?.defaultHsn || '').trim();
      if (!hsn) missingHsnCount++;
    }
  }

  if (invalidClientGstinCount > 0) {
    warnings.push(`${invalidClientGstinCount} document(s) have an invalid client GSTIN and will be grouped under B2CS (Unregistered).`);
  }
  if (missingHsnCount > 0) {
    warnings.push(`${missingHsnCount} line item(s) lack an HSN/SAC code and appear as "UNSPECIFIED".`);
  }
  if (missingOrigRefCount > 0) {
    warnings.push(`${missingOrigRefCount} B2B Credit/Debit Note(s) are missing original invoice number or date.`);
  }
  if (missingPosCount > 0) {
    warnings.push(`${missingPosCount} document(s) have no Place of Supply set (defaulting to seller state).`);
  }

  const payload = buildGstr1Json(documents, business, clients, fp);
  const negativeB2cs = (payload.b2cs || []).filter((b) => b.txval < 0 || b.iamt < 0 || b.camt < 0 || b.samt < 0);
  if (negativeB2cs.length > 0) {
    warnings.push(`${negativeB2cs.length} B2CS summary bucket(s) are negative after netting credit notes — review with your CA before filing.`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      b2bCount: payload.b2b.reduce((s, g) => s + g.inv.length, 0),
      b2csBuckets: payload.b2cs.length,
      cdnrCount: payload.cdnr.reduce((s, g) => s + g.nt.length, 0),
      hsnRows: payload.hsn.data.length,
    },
  };
}

function exportGstr1Json(documents, business, clients = [], periodLabel = 'all', fpOverride = '') {
  const validDocs = (documents || []).filter((d) => ['invoice', 'credit_note', 'debit_note'].includes(d.type) && getEffectiveStatus(d) !== 'void');
  const inferredDate = validDocs.length ? validDocs.map((d) => d.issueDate).filter(Boolean).sort().at(-1) : todayIso();
  const fp = /^\d{6}$/.test(fpOverride) ? fpOverride : getGstr1Period(inferredDate || todayIso());
  const payload = buildGstr1Json(documents, business, clients, fp);
  const slug = String(periodLabel).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadFile(`billcraft-gstr1-${fp}-${slug}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  return payload;
}

function computeGstr3bSummary(documents = [], purchases = [], primaryCur = 'INR') {
  const validInvs = documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || primaryCur) === primaryCur);
  const cns = documents.filter((d) => d.type === 'credit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || primaryCur) === primaryCur);
  const dns = documents.filter((d) => d.type === 'debit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || primaryCur) === primaryCur);

  let taxableOut = 0;
  let exemptOut = 0;
  let rcmOut = 0;
  let cgstOut = 0;
  let sgstOut = 0;
  let igstOut = 0;

  for (const inv of validInvs) {
    const t = computeDocumentTotals(inv);
    if (t.rcm) {
      rcmOut = round2(rcmOut + t.taxableAmount);
      continue;
    }
    if (inv.taxMode === 'none' || t.taxTotal === 0) exemptOut = round2(exemptOut + t.taxableAmount);
    else taxableOut = round2(taxableOut + t.taxableAmount);
    cgstOut = round2(cgstOut + t.cgst);
    sgstOut = round2(sgstOut + t.sgst);
    igstOut = round2(igstOut + t.igst);
  }
  for (const cn of cns) {
    const t = computeDocumentTotals(cn);
    if (t.rcm) {
      rcmOut = round2(rcmOut - t.taxableAmount);
      continue;
    }
    if (cn.taxMode === 'none' || t.taxTotal === 0) exemptOut = round2(exemptOut - t.taxableAmount);
    else taxableOut = round2(taxableOut - t.taxableAmount);
    cgstOut = round2(cgstOut - t.cgst);
    sgstOut = round2(sgstOut - t.sgst);
    igstOut = round2(igstOut - t.igst);
  }
  for (const dn of dns) {
    const t = computeDocumentTotals(dn);
    if (t.rcm) {
      rcmOut = round2(rcmOut + t.taxableAmount);
      continue;
    }
    if (dn.taxMode === 'none' || t.taxTotal === 0) exemptOut = round2(exemptOut + t.taxableAmount);
    else taxableOut = round2(taxableOut + t.taxableAmount);
    cgstOut = round2(cgstOut + t.cgst);
    sgstOut = round2(sgstOut + t.sgst);
    igstOut = round2(igstOut + t.igst);
  }

  const itcTotal = round2(purchases.filter((p) => (p.currency || primaryCur) === primaryCur).reduce((s, p) => s + Number(p.taxAmount || 0), 0));
  const totalOutTax = round2(cgstOut + sgstOut + igstOut);
  const netPayable = round2(Math.max(0, totalOutTax - itcTotal));

  return { taxableOut, exemptOut, rcmOut, cgstOut, sgstOut, igstOut, totalOutTax, itcTotal, netPayable };
}

Object.defineProperty(__exp, "downloadFile", { get: () => downloadFile, enumerable: true });
Object.defineProperty(__exp, "exportDocumentsCsv", { get: () => exportDocumentsCsv, enumerable: true });
Object.defineProperty(__exp, "exportClientsCsv", { get: () => exportClientsCsv, enumerable: true });
Object.defineProperty(__exp, "exportCatalogCsv", { get: () => exportCatalogCsv, enumerable: true });
Object.defineProperty(__exp, "exportExpensesCsv", { get: () => exportExpensesCsv, enumerable: true });
Object.defineProperty(__exp, "exportPaymentsCsv", { get: () => exportPaymentsCsv, enumerable: true });
Object.defineProperty(__exp, "exportGstReportCsv", { get: () => exportGstReportCsv, enumerable: true });
Object.defineProperty(__exp, "buildGstr1Json", { get: () => buildGstr1Json, enumerable: true });
Object.defineProperty(__exp, "validateGstr1Data", { get: () => validateGstr1Data, enumerable: true });
Object.defineProperty(__exp, "exportGstr1Json", { get: () => exportGstr1Json, enumerable: true });
Object.defineProperty(__exp, "computeGstr3bSummary", { get: () => computeGstr3bSummary, enumerable: true });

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
  const sign = v < 0 ? -1 : 1;
  const abs = Math.abs(v);
  // Shift via exponential notation to avoid binary float errors like 1.005 * 100 === 100.49999999999999
  const rounded = Number(`${Math.round(Number(`${abs}e2`))}e-2`);
  const result = Number.isFinite(rounded) ? sign * rounded : sign * Math.round((abs + 1e-9) * 100) / 100;
  return result === 0 ? 0 : result;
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
 * Parses an RFC-4180 CSV string into an array of row arrays (handles quoted fields,
 * escaped quotes, commas inside quotes, and CRLF/LF newlines).
 */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let inQuotes = false;
  const src = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r') {
      if (src[i + 1] === '\n') i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (ch === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => String(c || '').trim() !== ''));
}

/**
 * Computes complete financial breakdown for an invoice, quote, proforma,
 * credit note, debit note, or delivery challan.
 *
 * Tax modes:
 * - 'none': no tax
 * - 'flat': single Tax/VAT rate applied after discount (or per line item if specified)
 * - 'gst_intra': India GST split equally into CGST (rate/2) + SGST (rate/2)
 * - 'gst_inter': India IGST (full rate)
 *
 * Supports:
 * - pricingMode: 'exclusive' (default) | 'inclusive' (tax extracted from item rate)
 * - rcm: boolean (Reverse Charge Mechanism — GST shown for reference, excluded from payable total)
 * - shippingCharge: number (added before round-off)
 * - roundOffEnabled: boolean (rounds grand total to nearest whole unit)
 * - payments[].tdsAmount / tdsRate: tracks Gross Settled vs Net Cash Received vs TDS Receivable
 */
function computeDocumentTotals(doc) {
  const items = Array.isArray(doc?.items) ? doc.items : [];
  let subtotal = 0;
  let itemDiscountTotal = 0;
  let hasLineTax = false;
  const fallbackRate = Math.max(0, Number(doc?.taxRate) || 0);
  const taxMode = doc?.taxMode || 'gst_intra';
  const pricingMode = doc?.pricingMode === 'inclusive' ? 'inclusive' : 'exclusive';
  const rcm = Boolean(doc?.rcm) && taxMode !== 'none';
  const shippingCharge = round2(Math.max(0, Number(doc?.shippingCharge) || 0));
  const roundOffEnabled = Boolean(doc?.roundOffEnabled);

  const computedItems = items.map((item) => {
    const qty = Math.max(0, Number(item.qty) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const itemTaxRate = item.taxRate === '' || item.taxRate == null ? null : Math.max(0, Number(item.taxRate) || 0);
    if (taxMode !== 'none' && itemTaxRate !== null) {
      hasLineTax = true;
    }
    const effectiveRate = taxMode === 'none' ? 0 : itemTaxRate !== null ? itemTaxRate : fallbackRate;
    const rawGross = round2(qty * rate);
    const discPct = Math.min(100, Math.max(0, Number(item.discountPct) || 0));
    const rawDiscAmt = round2(rawGross * (discPct / 100));
    const rawNet = round2(rawGross - rawDiscAmt);

    // If tax-inclusive, extract the pre-tax base so GST lines always add up cleanly
    const divisor = pricingMode === 'inclusive' && effectiveRate > 0 ? 1 + effectiveRate / 100 : 1;
    const gross = divisor > 1 ? round2(rawGross / divisor) : rawGross;
    const discAmt = divisor > 1 ? round2(rawDiscAmt / divisor) : rawDiscAmt;
    const net = divisor > 1 ? round2(rawNet / divisor) : rawNet;

    subtotal += gross;
    itemDiscountTotal += discAmt;
    return {
      ...item,
      qty,
      rate,
      gross,
      discountPct: discPct,
      discountAmt: discAmt,
      net,
      rawNet,
      explicitTaxRate: itemTaxRate,
      effectiveTaxRate: effectiveRate,
    };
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
    if (hasLineTax || pricingMode === 'inclusive') {
      // Proportional invoice discount distributed across lines for accurate mixed-slab GST
      taxTotal = round2(
        computedItems.reduce((sum, it) => {
          const lineTaxable = round2(it.net * discountRatio);
          const effectiveRate = it.explicitTaxRate !== null ? it.explicitTaxRate : fallbackRate;
          const lineTax = round2(lineTaxable * (effectiveRate / 100));
          it.itemTaxAmt = lineTax;
          it.lineTaxable = lineTaxable;
          it.effectiveTaxRate = effectiveRate;
          return sum + lineTax;
        }, 0),
      );
    } else if (fallbackRate > 0) {
      taxTotal = round2(taxableAmount * (fallbackRate / 100));
      computedItems.forEach((it) => {
        const lineTaxable = round2(it.net * discountRatio);
        it.lineTaxable = lineTaxable;
        it.effectiveTaxRate = fallbackRate;
        it.itemTaxAmt = round2(lineTaxable * (fallbackRate / 100));
      });
    } else {
      computedItems.forEach((it) => {
        it.lineTaxable = round2(it.net * discountRatio);
        it.effectiveTaxRate = 0;
        it.itemTaxAmt = 0;
      });
    }

    if (taxTotal > 0 || (!hasLineTax && fallbackRate > 0)) {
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
      it.lineTaxable = round2(it.net * discountRatio);
      it.effectiveTaxRate = 0;
      it.itemTaxAmt = 0;
    });
  }

  // Under Reverse Charge Mechanism (RCM), the recipient pays GST directly to the government,
  // so tax is reported on the invoice but excluded from the supplier's payable total.
  const payableTax = rcm ? 0 : taxTotal;
  const preRoundTotal = round2(taxableAmount + payableTax + shippingCharge);
  const roundedTotal = roundOffEnabled ? Math.round(preRoundTotal) : preRoundTotal;
  const roundOffAmt = round2(roundedTotal - preRoundTotal);
  const total = round2(roundedTotal);

  const payments = Array.isArray(doc?.payments) ? doc.payments : [];
  const tdsTotal = round2(payments.reduce((sum, p) => sum + Math.max(0, Number(p.tdsAmount) || 0), 0));
  const netCashPaid = round2(payments.reduce((sum, p) => sum + Math.max(0, Number(p.amount) || 0), 0));
  const amountPaid = round2(netCashPaid + tdsTotal);
  const balanceDue = round2(Math.max(0, total - amountPaid));

  return {
    items: computedItems,
    subtotal,
    itemDiscountTotal,
    docDiscountAmt,
    totalDiscount: round2(itemDiscountTotal + docDiscountAmt),
    taxableAmount,
    taxTotal,
    payableTax,
    rcm,
    pricingMode,
    shippingCharge,
    roundOffEnabled,
    roundOffAmt,
    cgst,
    sgst,
    igst,
    hasLineTax,
    taxLines,
    preRoundTotal,
    total,
    tdsTotal,
    netCashPaid,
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
  if (['quote', 'challan', 'proforma'].includes(doc.type)) {
    return doc.status || 'draft';
  }
  const totals = computeDocumentTotals(doc);
  if (doc.status === 'paid' || (totals.total > 0 && totals.balanceDue <= 0.005)) {
    return 'paid';
  }
  if (doc.status === 'draft') {
    return 'draft';
  }
  if (doc.type === 'credit_note' || doc.type === 'debit_note') {
    return doc.status || 'issued';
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

function getIndianFYShort(isoDate = todayIso()) {
  const d = parseIsoDate(isoDate) || new Date();
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  const startYear = m >= 4 ? y : y - 1;
  return `${String(startYear).slice(-2)}-${String(startYear + 1).slice(-2)}`;
}

/**
 * GSTR-1 return period code in MMYYYY format (e.g. "122026").
 */
function getGstr1Period(isoDate = todayIso()) {
  const d = parseIsoDate(isoDate) || new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}`;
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
Object.defineProperty(__exp, "parseCsv", { get: () => parseCsv, enumerable: true });
Object.defineProperty(__exp, "computeDocumentTotals", { get: () => computeDocumentTotals, enumerable: true });
Object.defineProperty(__exp, "getEffectiveStatus", { get: () => getEffectiveStatus, enumerable: true });
Object.defineProperty(__exp, "getIndianFY", { get: () => getIndianFY, enumerable: true });
Object.defineProperty(__exp, "getIndianFYShort", { get: () => getIndianFYShort, enumerable: true });
Object.defineProperty(__exp, "getGstr1Period", { get: () => getGstr1Period, enumerable: true });
Object.defineProperty(__exp, "getIndianQuarter", { get: () => getIndianQuarter, enumerable: true });
Object.defineProperty(__exp, "amountInWords", { get: () => amountInWords, enumerable: true });
Object.defineProperty(__exp, "buildUpiUri", { get: () => buildUpiUri, enumerable: true });
Object.defineProperty(__exp, "uid", { get: () => uid, enumerable: true });
Object.defineProperty(__exp, "debounce", { get: () => debounce, enumerable: true });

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
      message: !state ? `Unknown GST state code "${stateCode}".` : 'Enter a valid 15-character GSTIN.',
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
  __mods["src/lib/store.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { addDaysIso, daysUntil, getIndianFYShort, monthKey, safeUrl, todayIso, uid } = __req("src/lib/format.js");
const BASE_STORAGE_KEY = 'billcraft_state_v2';
const BIZ_INDEX_KEY = 'billcraft_businesses_v1';
const LICENSE_KEY = 'billcraft_license_v1';
const AUTO_SNAPSHOT_KEY = 'billcraft_auto_snapshot_v1';
const CORRUPT_KEY = 'billcraft_corrupt_backup_v1';
const MAX_BACKUP_BYTES = 10 * 1024 * 1024; // 10 MB

let activeUserId = null;
let activeBusinessId = 'default';
let lastUserInfo = null;
let lastAutoSnapshotMs = 0;
const storageErrorListeners = new Set();

function subscribeStorageError(fn) {
  storageErrorListeners.add(fn);
  return () => storageErrorListeners.delete(fn);
}

function emitStorageError(err) {
  for (const fn of storageErrorListeners) fn(err);
}

const DOC_TYPE_META = {
  invoice: { label: 'Tax Invoice', short: 'Invoice', prefixKey: 'invoicePrefix', seqKey: 'nextInvoiceSeq', defaultPrefix: 'INV' },
  proforma: { label: 'Proforma Invoice', short: 'Proforma', prefixKey: 'proformaPrefix', seqKey: 'nextProformaSeq', defaultPrefix: 'PI' },
  quote: { label: 'Quote / Estimate', short: 'Quote', prefixKey: 'quotePrefix', seqKey: 'nextQuoteSeq', defaultPrefix: 'QT' },
  credit_note: { label: 'Credit Note', short: 'Credit Note', prefixKey: 'creditNotePrefix', seqKey: 'nextCreditNoteSeq', defaultPrefix: 'CN' },
  debit_note: { label: 'Debit Note', short: 'Debit Note', prefixKey: 'debitNotePrefix', seqKey: 'nextDebitNoteSeq', defaultPrefix: 'DN' },
  challan: { label: 'Delivery Challan', short: 'Challan', prefixKey: 'challanPrefix', seqKey: 'nextChallanSeq', defaultPrefix: 'DC' },
};

function bizIndexKey(userId = activeUserId) {
  return userId ? `${BIZ_INDEX_KEY}_${userId}` : `${BIZ_INDEX_KEY}_guest`;
}

function storageKeyForUser(userId = activeUserId, bizId = activeBusinessId) {
  const base = userId ? `${BASE_STORAGE_KEY}_${userId}` : `${BASE_STORAGE_KEY}_guest`;
  return !bizId || bizId === 'default' ? base : `${base}__biz_${bizId}`;
}

function snapshotKeyForUser(userId = activeUserId, bizId = activeBusinessId) {
  const base = userId ? `${AUTO_SNAPSHOT_KEY}_${userId}` : `${AUTO_SNAPSHOT_KEY}_guest`;
  return !bizId || bizId === 'default' ? base : `${base}__biz_${bizId}`;
}

function corruptKeyForUser(userId = activeUserId, bizId = activeBusinessId) {
  const base = userId ? `${CORRUPT_KEY}_${userId}` : `${CORRUPT_KEY}_guest`;
  return !bizId || bizId === 'default' ? base : `${base}__biz_${bizId}`;
}

/**
 * Deterministic 64-bit-style dual FNV-1a integrity hash (hex string).
 * Synchronous across browsers, file://, and Node.js test environments.
 */
function computeIntegrityHash(input) {
  const s = String(input ?? '');
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + (i & 0xff);
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

/**
 * Recursively strips prototype-pollution keys from untrusted JSON objects.
 */
function stripDangerousKeys(value, depth = 0) {
  if (depth > 20 || value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => stripDangerousKeys(item, depth + 1));
  }
  const clean = {};
  for (const key of Object.keys(value)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    clean[key] = stripDangerousKeys(value[key], depth + 1);
  }
  return clean;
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
    numberingStyle: 'fy', // 'fy' (INV/26-27/001) | 'year' (INV-2026-001)
    invoicePrefix: 'INV',
    proformaPrefix: 'PI',
    quotePrefix: 'QT',
    creditNotePrefix: 'CN',
    debitNotePrefix: 'DN',
    challanPrefix: 'DC',
    nextInvoiceSeq: 1,
    nextProformaSeq: 1,
    nextQuoteSeq: 1,
    nextCreditNoteSeq: 1,
    nextDebitNoteSeq: 1,
    nextChallanSeq: 1,
    accentColor: '#2563eb',
    template: 'studio',
    printFormat: 'a4', // 'a4' | 'a5' | 'thermal'
    logoDataUrl: '',
    signatureDataUrl: '',
    signatureText: '',
    hideBranding: APP_CONFIG.freeForNow ? true : false,
  };
}

function defaultAutomations() {
  return {
    overdueAlerts: true,
    lowStockAlerts: true,
    expiringQuotesAlerts: true,
    backupReminder: true,
    autoDecrementStock: true,
    lastRunAt: '',
    history: [],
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
    lastBackupAt: '',
    lastCloudSyncAt: '',
    lastLocalEditAt: '',
    ui: { theme: 'light', pricingCurrency: 'INR', pricingCycle: 'annual' },
    business: b,
    clients: [],
    suppliers: [],
    catalog: [],
    stockMovements: [],
    documents: [],
    expenses: [],
    purchases: [],
    recurring: [],
    timeEntries: [],
    activeTimer: null,
    automations: defaultAutomations(),
    auditLog: [],
  };
}

function normalizeState(parsed) {
  const base = createEmptyState();
  const safeParsed = stripDangerousKeys(parsed) || {};
  const mergedBusiness = { ...defaultBusiness(), ...(safeParsed.business || {}) };
  if (mergedBusiness.logoDataUrl) {
    mergedBusiness.logoDataUrl = safeUrl(mergedBusiness.logoDataUrl, true);
  }
  if (mergedBusiness.signatureDataUrl) {
    mergedBusiness.signatureDataUrl = safeUrl(mergedBusiness.signatureDataUrl, true);
  }
  return {
    ...base,
    ...safeParsed,
    schemaVersion: 2,
    lastBackupAt: safeParsed.lastBackupAt || '',
    lastCloudSyncAt: safeParsed.lastCloudSyncAt || '',
    lastLocalEditAt: safeParsed.lastLocalEditAt || '',
    ui: { ...base.ui, ...(safeParsed.ui || {}) },
    business: mergedBusiness,
    clients: Array.isArray(safeParsed.clients) ? safeParsed.clients : [],
    suppliers: Array.isArray(safeParsed.suppliers) ? safeParsed.suppliers : [],
    catalog: Array.isArray(safeParsed.catalog) ? safeParsed.catalog : [],
    stockMovements: Array.isArray(safeParsed.stockMovements) ? safeParsed.stockMovements : [],
    documents: Array.isArray(safeParsed.documents) ? safeParsed.documents : [],
    expenses: Array.isArray(safeParsed.expenses) ? safeParsed.expenses : [],
    purchases: Array.isArray(safeParsed.purchases) ? safeParsed.purchases : [],
    recurring: Array.isArray(safeParsed.recurring) ? safeParsed.recurring : [],
    timeEntries: Array.isArray(safeParsed.timeEntries) ? safeParsed.timeEntries : [],
    activeTimer: safeParsed.activeTimer && safeParsed.activeTimer.startedAt ? safeParsed.activeTimer : null,
    automations: { ...defaultAutomations(), ...(safeParsed.automations || {}) },
    auditLog: Array.isArray(safeParsed.auditLog) ? safeParsed.auditLog : [],
  };
}

function readBizIndex(userId = activeUserId) {
  if (typeof localStorage === 'undefined') return [{ id: 'default', name: 'Primary Business' }];
  try {
    const raw = localStorage.getItem(bizIndexKey(userId));
    if (!raw) return [{ id: 'default', name: 'Primary Business' }];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return [{ id: 'default', name: 'Primary Business' }];
    return parsed;
  } catch {
    return [{ id: 'default', name: 'Primary Business' }];
  }
}

function writeBizIndex(list, userId = activeUserId) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(bizIndexKey(userId), JSON.stringify(list));
  } catch (err) {
    emitStorageError(err);
  }
}

function listBusinesses() {
  const idx = readBizIndex();
  return idx.map((b) =>
    b.id === activeBusinessId && state?.business?.name ? { ...b, name: state.business.name } : b,
  );
}

function getActiveBusinessId() {
  return activeBusinessId;
}

function createBusinessWorkspace(name) {
  const cleanName = String(name || '').trim() || 'New Business';
  const id = uid('biz');
  const idx = readBizIndex();
  idx.push({ id, name: cleanName, createdAt: todayIso() });
  writeBizIndex(idx);
  activeBusinessId = id;
  state = createEmptyState(lastUserInfo);
  state.business.name = cleanName;
  persist();
  notify();
  return id;
}

function switchBusinessWorkspace(bizId) {
  const idx = readBizIndex();
  const target = idx.find((b) => b.id === bizId);
  if (!target) return false;
  activeBusinessId = target.id;
  state = loadStateForUser(lastUserInfo || { uid: activeUserId });
  if (!state.business.name && target.name && target.name !== 'Primary Business') {
    state.business.name = target.name;
  }
  notify();
  return true;
}

function loadStateForUser(user = null) {
  if (typeof localStorage === 'undefined') return createEmptyState(user);
  const key = storageKeyForUser(user?.uid || null, activeBusinessId);
  let raw = null;
  try {
    raw = localStorage.getItem(key);
    if (!raw) return createEmptyState(user);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Stored workspace data is not a valid object.');
    }
    return normalizeState(parsed);
  } catch (err) {
    // Quarantine raw corrupted payload so it is never silently overwritten on next save
    if (raw) {
      try {
        localStorage.setItem(corruptKeyForUser(user?.uid || null, activeBusinessId), raw);
      } catch {
        // ignore quota error when quarantining
      }
      emitStorageError(new Error(`Recovered from corrupted local data. Raw copy preserved for support. (${err.message || 'parse error'})`));
    }
    return createEmptyState(user);
  }
}

let state = createEmptyState(null);
const listeners = new Set();

function saveAutoSnapshot(reason = 'auto') {
  if (typeof localStorage === 'undefined') return false;
  try {
    const serializedData = JSON.stringify(state);
    const payload = {
      version: '2.1',
      reason,
      savedAt: new Date().toISOString(),
      docs: (state.documents || []).length,
      clients: (state.clients || []).length,
      catalog: (state.catalog || []).length,
      hash: computeIntegrityHash(serializedData),
      data: serializedData,
    };
    localStorage.setItem(snapshotKeyForUser(), JSON.stringify(payload));
    lastAutoSnapshotMs = Date.now();
    return true;
  } catch {
    // Never fail the primary save just because the optional snapshot hit quota
    return false;
  }
}

function getAutoSnapshotMeta() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(snapshotKeyForUser());
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.data || !parsed?.savedAt) return null;
    return {
      savedAt: parsed.savedAt,
      reason: parsed.reason || 'auto',
      docs: Number(parsed.docs) || 0,
      clients: Number(parsed.clients) || 0,
      catalog: Number(parsed.catalog) || 0,
      hash: parsed.hash || '',
    };
  } catch {
    return null;
  }
}

function restoreAutoSnapshot() {
  if (typeof localStorage === 'undefined') {
    throw new Error('Browser storage is unavailable.');
  }
  const raw = localStorage.getItem(snapshotKeyForUser());
  if (!raw) throw new Error('No safety snapshot is available for this workspace.');
  const parsed = JSON.parse(raw);
  if (!parsed?.data) throw new Error('Safety snapshot is empty or unreadable.');
  if (parsed.hash && computeIntegrityHash(parsed.data) !== parsed.hash) {
    throw new Error('Safety snapshot integrity check failed.');
  }
  const nextData = JSON.parse(parsed.data);
  replaceState(nextData);
  updateState((s) => {
    reconcileDocumentSequences(s);
    logAudit('Restored Safety Snapshot', `From ${String(parsed.savedAt || '').slice(0, 16)} (${s.documents.length} docs)`);
  });
  return `Restored safety snapshot from ${String(parsed.savedAt || '').slice(0, 10)} (${state.documents.length} docs, ${state.clients.length} clients).`;
}

function hasCorruptQuarantine() {
  if (typeof localStorage === 'undefined') return false;
  try {
    return Boolean(localStorage.getItem(corruptKeyForUser()));
  } catch {
    return false;
  }
}

function exportCorruptQuarantine() {
  if (typeof localStorage === 'undefined') return '';
  try {
    return localStorage.getItem(corruptKeyForUser()) || '';
  } catch {
    return '';
  }
}

function getStorageUsageInfo() {
  if (typeof localStorage === 'undefined') return { usedBytes: 0, workspaceBytes: 0, snapshotBytes: 0 };
  try {
    const ws = localStorage.getItem(storageKeyForUser()) || '';
    const snap = localStorage.getItem(snapshotKeyForUser()) || '';
    let totalChars = 0;
    if (typeof localStorage.length === 'number' && typeof localStorage.key === 'function') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (!k) continue;
        const v = localStorage.getItem(k) || '';
        totalChars += k.length + v.length;
      }
    }
    return {
      usedBytes: totalChars * 2,
      workspaceBytes: ws.length * 2,
      snapshotBytes: snap.length * 2,
    };
  } catch {
    return { usedBytes: 0, workspaceBytes: 0, snapshotBytes: 0 };
  }
}

function persist() {
  if (typeof localStorage === 'undefined') return true;
  try {
    localStorage.setItem(storageKeyForUser(), JSON.stringify(state));
    // Keep business switcher name synced with business profile
    const idx = readBizIndex();
    const cur = idx.find((b) => b.id === activeBusinessId);
    if (cur && state.business?.name && cur.name !== state.business.name) {
      cur.name = state.business.name;
      writeBizIndex(idx);
    }
    // Rate-limited automatic safety snapshot when workspace has user data (every 5 minutes)
    const hasData = (state.documents?.length || 0) > 0 || (state.clients?.length || 0) > 0;
    if (hasData && Date.now() - lastAutoSnapshotMs > 5 * 60 * 1000) {
      saveAutoSnapshot('auto');
    }
    return true;
  } catch (err) {
    emitStorageError(err);
    return false;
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
  lastUserInfo = user ? { uid: user.uid, name: user.name || '', email: user.email || '' } : null;
  activeBusinessId = 'default';
  const idx = readBizIndex(activeUserId);
  if (!idx.some((b) => b.id === activeBusinessId)) {
    activeBusinessId = idx[0]?.id || 'default';
  }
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

function logAudit(action, detail = '') {
  if (!Array.isArray(state.auditLog)) state.auditLog = [];
  state.auditLog.unshift({
    id: uid('aud'),
    at: new Date().toISOString(),
    action: String(action || 'update'),
    detail: String(detail || '').slice(0, 180),
  });
  if (state.auditLog.length > 200) state.auditLog = state.auditLog.slice(0, 200);
}

function updateState(mutator, opts = {}) {
  const prevSync = state.lastCloudSyncAt;
  const prevUi = JSON.stringify(state.ui);
  mutator(state);
  const onlyUiChanged = opts.uiOnly || (prevUi !== JSON.stringify(state.ui) && prevSync === state.lastCloudSyncAt && opts.skipEditStamp);
  if (!opts.uiOnly && !opts.skipEditStamp && state.lastCloudSyncAt === prevSync && !onlyUiChanged) {
    state.lastLocalEditAt = new Date().toISOString();
  }
  persist();
  notify();
}

function replaceState(nextState) {
  state = normalizeState(nextState);
  persist();
  notify();
}

function generateNextNumber(type = 'invoice', refIso = todayIso()) {
  const b = state.business;
  const meta = DOC_TYPE_META[type] || DOC_TYPE_META.invoice;
  const prefix = String(b[meta.prefixKey] || meta.defaultPrefix).toUpperCase();
  let seq = Math.max(1, Number(b[meta.seqKey]) || 1);
  const existingNumbers = new Set((state.documents || []).map((d) => String(d.number || '').trim().toUpperCase()));
  const formatCandidate = (n) => {
    if (b.numberingStyle === 'year') {
      const year = String(refIso || todayIso()).slice(0, 4);
      return `${prefix}-${year}-${String(n).padStart(3, '0')}`;
    }
    const fyShort = getIndianFYShort(refIso);
    return `${prefix}/${fyShort}/${String(n).padStart(3, '0')}`;
  };
  let candidate = formatCandidate(seq);
  let guard = 0;
  while (existingNumbers.has(candidate.toUpperCase()) && guard < 10000) {
    seq++;
    candidate = formatCandidate(seq);
    guard++;
  }
  return candidate;
}

function reconcileDocumentSequences(s) {
  for (const meta of Object.values(DOC_TYPE_META)) {
    const prefix = String(s.business[meta.prefixKey] || meta.defaultPrefix).toUpperCase();
    let maxSeq = Math.max(0, (Number(s.business[meta.seqKey]) || 1) - 1);
    for (const d of s.documents || []) {
      const num = String(d.number || '').toUpperCase();
      if (!num.startsWith(prefix)) continue;
      const m = num.match(/(\d+)$/);
      if (m) {
        const n = Number(m[1]);
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    }
    s.business[meta.seqKey] = maxSeq + 1;
  }
}

function bumpSequence(type = 'invoice') {
  const meta = DOC_TYPE_META[type] || DOC_TYPE_META.invoice;
  state.business[meta.seqKey] = Math.max(1, Number(state.business[meta.seqKey]) || 1) + 1;
}

function getClientById(clientId) {
  return state.clients.find((c) => c.id === clientId) || null;
}

function getSupplierById(supplierId) {
  return (state.suppliers || []).find((s) => s.id === supplierId) || null;
}

function getDocumentById(docId) {
  return state.documents.find((d) => d.id === docId) || null;
}

function countDocsInCurrentMonth(docs = state.documents) {
  const curMonth = monthKey(todayIso());
  return docs.filter((d) => monthKey(d.issueDate || d.createdAt) === curMonth).length;
}

function adjustStock(catalogItemId, deltaQty, reason = 'Manual adjustment', refDoc = '') {
  const qtyDelta = Number(deltaQty) || 0;
  if (!qtyDelta) return;
  const item = state.catalog.find((i) => i.id === catalogItemId);
  if (!item || item.itemType !== 'product') return;
  const prev = Number(item.stockQty || 0);
  const next = Math.max(0, Math.round((prev + qtyDelta) * 100) / 100);
  item.stockQty = next;
  state.stockMovements = state.stockMovements || [];
  state.stockMovements.unshift({
    id: uid('stk'),
    date: todayIso(),
    itemId: item.id,
    itemName: item.name,
    delta: qtyDelta,
    balance: next,
    reason,
    refDoc,
  });
  if (state.stockMovements.length > 300) state.stockMovements = state.stockMovements.slice(0, 300);
}

function saveDocument(docData, isNew = false) {
  updateState((s) => {
    const client = s.clients.find((c) => c.id === docData.clientId) || null;
    const clean = {
      ...docData,
      id: docData.id || uid('doc'),
      updatedAt: todayIso(),
      // Preserve historical snapshot so editing client/business later doesn't silently rewrite issued PDFs
      clientSnapshot: client
        ? { name: client.name, taxId: client.taxId || '', state: client.state || '', stateCode: client.stateCode || '', address: client.address || '', email: client.email || '', phone: client.phone || '' }
        : docData.clientSnapshot || null,
      businessSnapshot: {
        name: s.business.name || '',
        taxId: s.business.taxId || '',
        pan: s.business.pan || '',
        state: s.business.state || '',
        stateCode: s.business.stateCode || '',
        address: s.business.address || '',
        city: s.business.city || '',
      },
    };
    if (isNew) {
      clean.createdAt = todayIso();
      s.documents.unshift(clean);
      bumpSequence(clean.type);
      // Auto-decrement inventory stock when saving a new invoice for tracked products
      if (clean.type === 'invoice' && s.automations?.autoDecrementStock !== false) {
        for (const it of clean.items || []) {
          if (it.catalogItemId) {
            adjustStock(it.catalogItemId, -(Number(it.qty) || 0), 'Invoice sale', clean.number);
          }
        }
      }
      logAudit(`Created ${DOC_TYPE_META[clean.type]?.short || clean.type}`, `${clean.number}`);
    } else {
      const idx = s.documents.findIndex((d) => d.id === clean.id);
      if (idx >= 0) {
        s.documents[idx] = { ...s.documents[idx], ...clean };
        logAudit(`Updated ${DOC_TYPE_META[clean.type]?.short || clean.type}`, `${clean.number}`);
      } else {
        clean.createdAt = todayIso();
        s.documents.unshift(clean);
        bumpSequence(clean.type);
        logAudit(`Created ${DOC_TYPE_META[clean.type]?.short || clean.type}`, `${clean.number}`);
      }
    }
  });
}

function convertDocToInvoice(docId) {
  const src = getDocumentById(docId);
  if (!src || !['quote', 'proforma', 'challan'].includes(src.type)) return null;
  const newInvId = uid('doc');
  updateState((s) => {
    const number = generateNextNumber('invoice');
    const dueDays = Math.max(0, Number(s.business.defaultTermsDays) || 14);
    const client = s.clients.find((c) => c.id === src.clientId) || null;
    const inv = {
      ...JSON.parse(JSON.stringify(src)),
      id: newInvId,
      type: 'invoice',
      number,
      issueDate: todayIso(),
      dueDate: addDaysIso(todayIso(), dueDays),
      status: 'sent',
      payments: [],
      convertedFrom: src.number,
      clientSnapshot: client
        ? { name: client.name, taxId: client.taxId || '', state: client.state || '', stateCode: client.stateCode || '', address: client.address || '', email: client.email || '', phone: client.phone || '' }
        : src.clientSnapshot || null,
      businessSnapshot: {
        name: s.business.name || '',
        taxId: s.business.taxId || '',
        pan: s.business.pan || '',
        state: s.business.state || '',
        stateCode: s.business.stateCode || '',
        address: s.business.address || '',
        city: s.business.city || '',
      },
      createdAt: todayIso(),
      updatedAt: todayIso(),
    };
    s.documents.unshift(inv);
    bumpSequence('invoice');
    // Auto-decrement inventory stock when converting a quote/proforma/challan into a tax invoice
    if (s.automations?.autoDecrementStock !== false) {
      for (const it of inv.items || []) {
        if (it.catalogItemId) {
          adjustStock(it.catalogItemId, -(Number(it.qty) || 0), 'Invoice conversion', inv.number);
        }
      }
    }
    const srcRef = s.documents.find((d) => d.id === docId);
    if (srcRef) srcRef.status = srcRef.type === 'challan' ? 'converted' : 'accepted';
    logAudit('Converted to Invoice', `${src.number} → ${number}`);
  });
  return newInvId;
}

function convertQuoteToInvoice(quoteId) {
  return convertDocToInvoice(quoteId);
}

function createCreditNoteFromInvoice(invoiceId) {
  const inv = getDocumentById(invoiceId);
  if (!inv || inv.type !== 'invoice') return null;
  const cnId = uid('doc');
  updateState((s) => {
    const number = generateNextNumber('credit_note');
    const cn = {
      ...JSON.parse(JSON.stringify(inv)),
      id: cnId,
      type: 'credit_note',
      number,
      originalInvoiceNumber: inv.number,
      originalInvoiceDate: inv.issueDate,
      issueDate: todayIso(),
      dueDate: todayIso(),
      status: 'issued',
      payments: [],
      notes: `Credit Note issued against Invoice ${inv.number} dated ${inv.issueDate}.`,
      createdAt: todayIso(),
      updatedAt: todayIso(),
    };
    delete cn.convertedFrom;
    s.documents.unshift(cn);
    bumpSequence('credit_note');
    logAudit('Created Credit Note', `${number} for ${inv.number}`);
  });
  return cnId;
}

function clearAllData(user = null) {
  if ((state.documents?.length || 0) > 0 || (state.clients?.length || 0) > 0) {
    saveAutoSnapshot('pre_clear');
  }
  replaceState(createEmptyState(user));
}

/**
 * Permanently removes all localStorage business workspaces and index records
 * belonging to the specified user ID without affecting any other account.
 * Returns the list of deleted business IDs (used to clean up Cloud Firestore docs).
 */
function deleteAllUserData(userId = activeUserId) {
  const uidToDelete = userId || null;
  const idx = readBizIndex(uidToDelete);
  const bizIds = Array.from(new Set(['default', ...idx.map((b) => b.id).filter(Boolean)]));
  if (typeof localStorage !== 'undefined') {
    for (const bizId of bizIds) {
      for (const key of [
        storageKeyForUser(uidToDelete, bizId),
        snapshotKeyForUser(uidToDelete, bizId),
        corruptKeyForUser(uidToDelete, bizId),
      ]) {
        try {
          localStorage.removeItem(key);
        } catch {
          // ignore storage errors
        }
      }
    }
    try {
      localStorage.removeItem(bizIndexKey(uidToDelete));
    } catch {
      // ignore storage errors
    }
    // Sweep any orphaned keys matching this user's prefix (when localStorage.length/key are available)
    if (uidToDelete && typeof localStorage.length === 'number' && typeof localStorage.key === 'function') {
      const prefixes = [
        `${BASE_STORAGE_KEY}_${uidToDelete}`,
        `${AUTO_SNAPSHOT_KEY}_${uidToDelete}`,
        `${CORRUPT_KEY}_${uidToDelete}`,
      ];
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && prefixes.some((p) => k === p || k.startsWith(`${p}__biz_`))) toRemove.push(k);
      }
      for (const k of toRemove) {
        try {
          localStorage.removeItem(k);
        } catch {
          // ignore
        }
      }
    }
  }
  if (uidToDelete === activeUserId) {
    activeUserId = null;
    activeBusinessId = 'default';
    state = createEmptyState(null);
    notify();
  }
  return bizIds;
}

/**
 * Returns true if user has >5 invoices and hasn't backed up in the last 7 days.
 */
function shouldRemindBackup(st = state) {
  if (!st || st.automations?.backupReminder === false) return false;
  const invCount = (st.documents || []).filter((d) => d.type === 'invoice').length;
  if (invCount <= 5) return false;
  if (!st.lastBackupAt) return true;
  return daysUntil(st.lastBackupAt.slice(0, 10), todayIso()) <= -7;
}

/**
 * Versioned v2.0 full workspace JSON backup schema with integrity verification:
 * { version: "2.0", app: "BillCraft", schemaVersion: 2, exportedAt, counts, integrity, data: {...} }
 */
function exportJsonBackup() {
  state.lastBackupAt = new Date().toISOString();
  logAudit('Exported Backup', `JSON v2.0 (${state.documents.length} docs, ${state.clients.length} clients)`);
  persist();
  notify();
  const dataJson = JSON.stringify(state);
  const integrity = {
    algorithm: 'fnv1a-64',
    hash: computeIntegrityHash(dataJson),
    length: dataJson.length,
  };
  return JSON.stringify(
    {
      version: '2.0',
      app: APP_CONFIG.brandName,
      schemaVersion: 2,
      exportedAt: state.lastBackupAt,
      counts: {
        documents: state.documents.length,
        clients: state.clients.length,
        suppliers: (state.suppliers || []).length,
        catalog: state.catalog.length,
        expenses: state.expenses.length,
        purchases: (state.purchases || []).length,
      },
      integrity,
      data: state,
    },
    null,
    2,
  );
}

/**
 * Validates and parses a BillCraft backup JSON (supports both v2.0 `{ data }` and legacy `{ state }`).
 * Performs size check, prototype-pollution stripping, integrity checksum verification, and field warnings.
 */
function parseBackupJson(jsonText) {
  if (typeof jsonText !== 'string' || !jsonText.trim()) {
    throw new Error('Backup file is empty.');
  }
  if (jsonText.length > MAX_BACKUP_BYTES) {
    throw new Error('Backup file exceeds the 10 MB safety limit.');
  }
  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new Error('Backup file is not valid JSON. Make sure it was not modified or truncated.');
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Invalid backup file format. Expected a JSON object.');
  }

  const rawIncoming = parsed?.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
    ? parsed.data
    : parsed?.state && typeof parsed.state === 'object' && !Array.isArray(parsed.state)
      ? parsed.state
      : parsed;
  if (!rawIncoming || !Array.isArray(rawIncoming.documents) || !Array.isArray(rawIncoming.clients)) {
    throw new Error('Invalid backup file format. Expected BillCraft JSON export containing documents & clients.');
  }

  let integrityStatus = 'missing';
  if (parsed?.integrity?.hash && parsed?.data) {
    const actualHash = computeIntegrityHash(JSON.stringify(parsed.data));
    integrityStatus = actualHash === parsed.integrity.hash ? 'verified' : 'mismatch';
  }

  const warnings = [];
  if (integrityStatus === 'mismatch') {
    warnings.push('Integrity checksum mismatch: this backup file may have been edited or corrupted after export.');
  }

  const missingDocIds = rawIncoming.documents.filter((d) => !d || !d.id).length;
  const missingClientIds = rawIncoming.clients.filter((c) => !c || !c.id).length;
  if (missingDocIds > 0) warnings.push(`${missingDocIds} document(s) missing an ID (new IDs will be assigned safely during merge).`);
  if (missingClientIds > 0) warnings.push(`${missingClientIds} client(s) missing an ID (new IDs will be assigned safely during merge).`);

  const normalized = normalizeState(rawIncoming);
  // Ensure every document and client has a valid object and ID
  normalized.documents = normalized.documents
    .filter((d) => d && typeof d === 'object')
    .map((d) => (d.id ? d : { ...d, id: uid('doc') }));
  normalized.clients = normalized.clients
    .filter((c) => c && typeof c === 'object')
    .map((c) => (c.id ? c : { ...c, id: uid('cl') }));

  return {
    version: String(parsed?.version || parsed?.schemaVersion || '1.0'),
    exportedAt: parsed?.exportedAt || '',
    integrityStatus,
    warnings,
    data: normalized,
  };
}

function mergeById(existing = [], incoming = [], idPrefix = 'rec') {
  const map = new Map(existing.filter((it) => it && it.id).map((item) => [item.id, item]));
  let added = 0;
  let skippedDuplicates = 0;
  for (const item of incoming) {
    if (!item || typeof item !== 'object') continue;
    const itemId = item.id || uid(idPrefix);
    if (!map.has(itemId)) {
      map.set(itemId, item.id ? item : { ...item, id: itemId });
      added++;
    } else {
      skippedDuplicates++;
    }
  }
  return { merged: [...map.values()], added, skippedDuplicates };
}

function importJsonBackup(jsonText, mode = 'overwrite') {
  const parsed = parseBackupJson(jsonText);
  if (mode === 'merge') {
    let summary = '';
    updateState((s) => {
      const c = mergeById(s.clients, parsed.data.clients, 'cl');
      const sup = mergeById(s.suppliers, parsed.data.suppliers, 'sup');
      const cat = mergeById(s.catalog, parsed.data.catalog, 'cat');
      const stk = mergeById(s.stockMovements, parsed.data.stockMovements, 'stk');
      const docs = mergeById(s.documents, parsed.data.documents, 'doc');
      const exp = mergeById(s.expenses, parsed.data.expenses, 'exp');
      const pur = mergeById(s.purchases, parsed.data.purchases, 'pur');
      const rec = mergeById(s.recurring, parsed.data.recurring, 'rec');
      const tm = mergeById(s.timeEntries, parsed.data.timeEntries, 'tm');
      s.clients = c.merged;
      s.suppliers = sup.merged;
      s.catalog = cat.merged;
      s.stockMovements = stk.merged.slice(0, 300);
      s.documents = docs.merged;
      s.expenses = exp.merged;
      s.purchases = pur.merged;
      s.recurring = rec.merged;
      s.timeEntries = tm.merged;
      if (!s.business.name && parsed.data.business.name) {
        s.business = { ...defaultBusiness(), ...parsed.data.business };
      }
      reconcileDocumentSequences(s);
      const dupTotal = docs.skippedDuplicates + c.skippedDuplicates + cat.skippedDuplicates;
      summary = `Merged ${docs.added} docs, ${c.added} clients, ${cat.added} items${dupTotal ? ` (${dupTotal} duplicates skipped)` : ''}.`;
      logAudit('Merged Backup', summary);
    });
    return summary;
  }
  // Always capture a safety snapshot before overwriting existing data
  if ((state.documents?.length || 0) > 0 || (state.clients?.length || 0) > 0) {
    saveAutoSnapshot('pre_restore_overwrite');
  }
  replaceState(parsed.data);
  updateState((s) => {
    reconcileDocumentSequences(s);
    logAudit('Restored Backup', `Overwrite from v${parsed.version} (${parsed.data.documents.length} docs, integrity: ${parsed.integrityStatus})`);
  });
  return `Restored ${parsed.data.documents.length} docs and ${parsed.data.clients.length} clients.`;
}

Object.defineProperty(__exp, "STORAGE_KEY", { get: () => BASE_STORAGE_KEY, enumerable: true });
Object.defineProperty(__exp, "LICENSE_KEY", { get: () => LICENSE_KEY, enumerable: true });
Object.defineProperty(__exp, "subscribeStorageError", { get: () => subscribeStorageError, enumerable: true });
Object.defineProperty(__exp, "computeIntegrityHash", { get: () => computeIntegrityHash, enumerable: true });
Object.defineProperty(__exp, "defaultBusiness", { get: () => defaultBusiness, enumerable: true });
Object.defineProperty(__exp, "defaultAutomations", { get: () => defaultAutomations, enumerable: true });
Object.defineProperty(__exp, "createEmptyState", { get: () => createEmptyState, enumerable: true });
Object.defineProperty(__exp, "listBusinesses", { get: () => listBusinesses, enumerable: true });
Object.defineProperty(__exp, "getActiveBusinessId", { get: () => getActiveBusinessId, enumerable: true });
Object.defineProperty(__exp, "createBusinessWorkspace", { get: () => createBusinessWorkspace, enumerable: true });
Object.defineProperty(__exp, "switchBusinessWorkspace", { get: () => switchBusinessWorkspace, enumerable: true });
Object.defineProperty(__exp, "saveAutoSnapshot", { get: () => saveAutoSnapshot, enumerable: true });
Object.defineProperty(__exp, "getAutoSnapshotMeta", { get: () => getAutoSnapshotMeta, enumerable: true });
Object.defineProperty(__exp, "restoreAutoSnapshot", { get: () => restoreAutoSnapshot, enumerable: true });
Object.defineProperty(__exp, "hasCorruptQuarantine", { get: () => hasCorruptQuarantine, enumerable: true });
Object.defineProperty(__exp, "exportCorruptQuarantine", { get: () => exportCorruptQuarantine, enumerable: true });
Object.defineProperty(__exp, "getStorageUsageInfo", { get: () => getStorageUsageInfo, enumerable: true });
Object.defineProperty(__exp, "setActiveUser", { get: () => setActiveUser, enumerable: true });
Object.defineProperty(__exp, "getState", { get: () => getState, enumerable: true });
Object.defineProperty(__exp, "subscribe", { get: () => subscribe, enumerable: true });
Object.defineProperty(__exp, "logAudit", { get: () => logAudit, enumerable: true });
Object.defineProperty(__exp, "updateState", { get: () => updateState, enumerable: true });
Object.defineProperty(__exp, "replaceState", { get: () => replaceState, enumerable: true });
Object.defineProperty(__exp, "generateNextNumber", { get: () => generateNextNumber, enumerable: true });
Object.defineProperty(__exp, "bumpSequence", { get: () => bumpSequence, enumerable: true });
Object.defineProperty(__exp, "getClientById", { get: () => getClientById, enumerable: true });
Object.defineProperty(__exp, "getSupplierById", { get: () => getSupplierById, enumerable: true });
Object.defineProperty(__exp, "getDocumentById", { get: () => getDocumentById, enumerable: true });
Object.defineProperty(__exp, "countDocsInCurrentMonth", { get: () => countDocsInCurrentMonth, enumerable: true });
Object.defineProperty(__exp, "adjustStock", { get: () => adjustStock, enumerable: true });
Object.defineProperty(__exp, "saveDocument", { get: () => saveDocument, enumerable: true });
Object.defineProperty(__exp, "convertDocToInvoice", { get: () => convertDocToInvoice, enumerable: true });
Object.defineProperty(__exp, "convertQuoteToInvoice", { get: () => convertQuoteToInvoice, enumerable: true });
Object.defineProperty(__exp, "createCreditNoteFromInvoice", { get: () => createCreditNoteFromInvoice, enumerable: true });
Object.defineProperty(__exp, "clearAllData", { get: () => clearAllData, enumerable: true });
Object.defineProperty(__exp, "deleteAllUserData", { get: () => deleteAllUserData, enumerable: true });
Object.defineProperty(__exp, "shouldRemindBackup", { get: () => shouldRemindBackup, enumerable: true });
Object.defineProperty(__exp, "exportJsonBackup", { get: () => exportJsonBackup, enumerable: true });
Object.defineProperty(__exp, "parseBackupJson", { get: () => parseBackupJson, enumerable: true });
Object.defineProperty(__exp, "importJsonBackup", { get: () => importJsonBackup, enumerable: true });
Object.defineProperty(__exp, "DOC_TYPE_META", { get: () => DOC_TYPE_META, enumerable: true });

  };
  __mods["src/lib/icons.js"] = function(__exp, __req) {
/**
 * Crisp 24x24 inline SVG icon library (zero external dependencies).
 */
const PATHS = {
  logo: '<path d="M4 6a2 2 0 0 1 2-2h5a3 3 0 0 1 0 6H4V6zM4 13h7.5a3.5 3.5 0 0 1 0 7H6a2 2 0 0 1-2-2v-5z"/><path d="M20 7.5a5 5 0 0 0-4.2-2.2c-2.6 0-4.3 2-4.3 6.7s1.7 6.7 4.3 6.7a5 5 0 0 0 4.2-2.2"/>',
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
  truck: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
  barChart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
  creditCard: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  history: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
  chevronDown: '<polyline points="6 9 12 15 18 9"/>',
  calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M8 18h.01M12 18h.01"/>',
  book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
  palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/>',
  gift: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
  fileMinus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/>',
  filePlus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>',
};

let logoSeq = 0;

function logoMark(size = 32, className = '') {
  const id = `bcl_${++logoSeq}`;
  return `<svg class="bc-icon bc-logo-svg ${className}" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="${id}_c"><rect x="2" y="2" width="60" height="60" rx="16"/></clipPath><linearGradient id="${id}_bg" x1="4" y1="0" x2="60" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#142f54"/><stop offset="52%" stop-color="#0b192c"/><stop offset="100%" stop-color="#06101f"/></linearGradient><radialGradient id="${id}_gl" cx="14" cy="6" r="44" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3b82f6" stop-opacity="0.34"/><stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/></radialGradient><linearGradient id="${id}_bl" x1="33" y1="16" x2="55" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60a5fa"/><stop offset="52%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs><g clip-path="url(#${id}_c)"><rect x="2" y="2" width="60" height="60" fill="url(#${id}_bg)"/><rect x="2" y="2" width="60" height="60" fill="url(#${id}_gl)"/><rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke="#93c5fd" stroke-opacity="0.2" stroke-width="1.5"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.4 20C9.4 18.067 10.967 16.5 12.9 16.5H21.2C25.62 16.5 29.2 19.72 29.2 23.68C29.2 27.18 26.36 30.08 22.6 30.65H9.4V20ZM15.5 21.75V25.95H20.15C21.62 25.95 22.8 25.02 22.8 23.85C22.8 22.68 21.62 21.75 20.15 21.75H15.5Z" fill="#ffffff"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.4 33.45H23.15C27.15 33.45 30.4 36.6 30.4 40.48C30.4 44.36 27.15 47.5 23.15 47.5H12.9C10.967 47.5 9.4 45.933 9.4 44V33.45ZM15.5 38.25V42.45H21.45C22.97 42.45 24.2 41.52 24.2 40.35C24.2 39.18 22.97 38.25 21.45 38.25H15.5Z" fill="#ffffff"/><path d="M54.6 24.5L48.7 26.4C48.1 23.6 46.4 21.9 44.1 21.9C41.3 21.9 39.6 24.1 39.6 27.5V36.5C39.6 39.9 41.3 42.1 44.1 42.1C46.4 42.1 48.1 40.4 48.7 37.6L54.6 39.5C53.4 44.5 49.5 47.5 44.1 47.5C37.5 47.5 33.2 42.9 33.2 36.5V27.5C33.2 21.1 37.5 16.5 44.1 16.5C49.5 16.5 53.4 19.5 54.6 24.5Z" fill="url(#${id}_bl)"/></g></svg>`;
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
const { buildStatelessPayUrl } = __req("src/lib/paylink.js");
/**
 * Generates ready-to-send email & WhatsApp payment follow-ups or quote pitches,
 * including a stateless "?pay=" View & Pay link with scannable UPI QR.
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
  const statelessPayUrl = doc.type !== 'quote' && (business.upiId || doc.payLink || business.paymentLink)
    ? `\n\nView & Pay (UPI QR): ${buildStatelessPayUrl(doc, client, business)}`
    : '';

  if (doc.type === 'quote' || doc.type === 'proforma') {
    const label = doc.type === 'proforma' ? 'Proforma Invoice' : 'Quote';
    return [
      {
        id: 'quote_send',
        label: `Send ${label}`,
        subject: `${label} ${doc.number} from ${business.name || sender}`,
        body: `Hi ${clientName},\n\nGreat speaking with you! I've attached ${label} ${doc.number} for ${amountDue}, valid until ${formatDate(doc.dueDate)}.\n\nPlease reply to approve or let me know if you'd like any adjustments so we can kick off.\n\nBest,\n${sender}`,
      },
      {
        id: 'quote_followup',
        label: `Follow Up`,
        subject: `Quick follow-up on ${label} ${doc.number}`,
        body: `Hi ${clientName},\n\nJust checking in to make sure ${label} ${doc.number} (${amountDue}) landed safely in your inbox. Happy to hop on a quick call if you have questions.\n\nBest,\n${sender}`,
      },
    ];
  }

  return [
    {
      id: 'polite',
      label: 'Polite Reminder',
      subject: `Invoice ${doc.number} — ${amountDue} due ${formatDate(doc.dueDate)}`,
      body: `Hi ${clientName},\n\nHope your week is going well! Sharing a quick reminder for Invoice ${doc.number} (${amountDue}), due on ${formatDate(doc.dueDate)}.${payLine}${upiLine}${statelessPayUrl}\n\nThank you!\n${sender}`,
    },
    {
      id: 'friendly',
      label: 'Friendly Overdue Nudge',
      subject: `Friendly reminder: Invoice ${doc.number} is ${overdueDays > 0 ? overdueDays + ' days overdue' : 'pending'}`,
      body: `Hi ${clientName},\n\nJust floating Invoice ${doc.number} for ${amountDue} back to the top of your inbox${overdueDays > 0 ? ` — it passed the due date of ${formatDate(doc.dueDate)} (${overdueDays} days ago)` : ''}. If payment is already on the way, please disregard!\n\nLet me know if you need the PDF resent.${payLine}${upiLine}${statelessPayUrl}\n\nBest,\n${sender}`,
    },
    {
      id: 'firm',
      label: 'Final Notice',
      subject: `Action required: Overdue Invoice ${doc.number} (${amountDue})`,
      body: `Hi ${clientName},\n\nThis is a follow-up regarding Invoice ${doc.number} for ${amountDue}, which was due on ${formatDate(doc.dueDate)}. Could you please confirm the scheduled payment date so we can keep your account current and avoid any pause in work?${payLine}${upiLine}${statelessPayUrl}\n\nThank you for your prompt attention.\n${sender}`,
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
  __mods["src/lib/paylink.js"] = function(__exp, __req) {
const { computeDocumentTotals, round2 } = __req("src/lib/format.js");
/**
 * Stateless URL-safe Base64 encoder/decoder for "?pay=<payload>" View & Pay links.
 * Strictly zero-backend: encodes only minimal invoice payment details needed
 * by the payer (no client GSTIN, notes, bank account numbers, or private records).
 */

function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(b64u) {
  const clean = String(b64u || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = clean.length % 4 ? '='.repeat(4 - (clean.length % 4)) : '';
  const bin = atob(clean + pad);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function encodePayPayload(payload) {
  const minimal = {
    v: 1,
    b: String(payload.businessName || '').trim().slice(0, 60),
    u: String(payload.upiId || '').trim().slice(0, 60),
    n: String(payload.invoiceNumber || '').trim().slice(0, 32),
    a: round2(Math.max(0, Number(payload.amountDue) || 0)),
    c: String(payload.currency || 'INR').toUpperCase().slice(0, 4),
    d: String(payload.dueDate || '').slice(0, 10),
    cl: String(payload.clientName || '').trim().slice(0, 50),
    l: String(payload.payLink || '').trim().slice(0, 180),
  };
  return toBase64Url(JSON.stringify(minimal));
}

function decodePayPayload(token) {
  if (!token || typeof token !== 'string' || token.length > 1800) return null;
  try {
    const raw = JSON.parse(fromBase64Url(token));
    if (!raw || typeof raw !== 'object' || !raw.n) return null;
    const amountDue = round2(Math.max(0, Number(raw.a) || 0));
    return {
      version: Number(raw.v) || 1,
      businessName: String(raw.b || 'BillCraft Seller').slice(0, 60),
      upiId: String(raw.u || '').slice(0, 60),
      invoiceNumber: String(raw.n || '').slice(0, 32),
      amountDue,
      currency: String(raw.c || 'INR').toUpperCase().slice(0, 4),
      dueDate: String(raw.d || '').slice(0, 10),
      clientName: String(raw.cl || '').slice(0, 50),
      payLink: String(raw.l || '').slice(0, 180),
    };
  } catch {
    return null;
  }
}

function buildStatelessPayUrl(doc, client, business) {
  const totals = computeDocumentTotals(doc);
  const amountDue = doc.type === 'quote' ? totals.total : totals.balanceDue > 0 ? totals.balanceDue : totals.total;
  const token = encodePayPayload({
    businessName: business?.name || business?.ownerName || 'BillCraft',
    upiId: business?.upiId || '',
    invoiceNumber: doc.number || '',
    amountDue,
    currency: doc.currency || business?.defaultCurrency || 'INR',
    dueDate: doc.dueDate || '',
    clientName: client?.name || '',
    payLink: doc.payLink || business?.paymentLink || '',
  });
  const base =
    typeof window !== 'undefined' && /^https?:\/\//.test(window.location.origin)
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://cyphernest-coder.github.io/BillCraft/';
  return `${base}?pay=${token}`;
}

Object.defineProperty(__exp, "encodePayPayload", { get: () => encodePayPayload, enumerable: true });
Object.defineProperty(__exp, "decodePayPayload", { get: () => decodePayPayload, enumerable: true });
Object.defineProperty(__exp, "buildStatelessPayUrl", { get: () => buildStatelessPayUrl, enumerable: true });

  };
  __mods["src/lib/analytics.js"] = function(__exp, __req) {
/**
 * Privacy-conscious product event measurement helper.
 * Emits ONLY non-sensitive event names and coarse category labels to window.dataLayer.
 * Never transmits invoice amounts, client names, GSTINs, emails, descriptions,
 * authentication credentials, or financial records.
 */

const VISIT_META_KEY = 'billcraft_visit_meta_v1';

const ALLOWED_KEYS = [
  'tool',
  'doc_type',
  'format',
  'template',
  'source',
  'step',
  'category',
  'method',
  'target',
  'page_type',
  'ref_tag',
  'is_returning',
  'org_type',
];

function sanitizeRefTag(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '')
    .slice(0, 24);
}

function classifyReferrerHost(referrerStr = '', ownHost = '') {
  if (!referrerStr) return 'direct';
  try {
    const refUrl = new URL(referrerStr);
    const host = refUrl.hostname.toLowerCase().replace(/^www\./, '');
    if (!host) return 'direct';
    if (ownHost && host === String(ownHost).toLowerCase().replace(/^www\./, '')) return 'internal';
    if (host.includes('google.')) return 'google';
    if (host.includes('bing.com')) return 'bing';
    if (host.includes('duckduckgo.com')) return 'duckduckgo';
    if (host.includes('yahoo.')) return 'yahoo';
    if (host.includes('youtube.com') || host === 'youtu.be') return 'youtube';
    if (host.includes('whatsapp.com') || host === 'wa.me') return 'whatsapp';
    if (host.includes('linkedin.com') || host === 'lnkd.in') return 'linkedin';
    if (host === 't.co' || host.includes('twitter.com') || host.includes('x.com')) return 'x_twitter';
    if (host.includes('reddit.com')) return 'reddit';
    if (host.includes('github.com') || host.includes('github.io')) return 'github';
    return 'other';
  } catch {
    return 'direct';
  }
}

function trackEvent(eventName, params = {}) {
  try {
    if (typeof window === 'undefined') return;
    const safeEvent = String(eventName || '').replace(/[^a-z0-9_]/gi, '_').slice(0, 48);
    if (!safeEvent) return;
    const safeParams = {};
    for (const key of ALLOWED_KEYS) {
      if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
        safeParams[key] = String(params[key]).slice(0, 64);
      }
    }
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: safeEvent, ...safeParams });
  } catch {
    // Analytics must never interrupt user workflows.
  }
}

function readVisitMeta() {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(VISIT_META_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeVisitMeta(meta) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(VISIT_META_KEY, JSON.stringify(meta));
  } catch {
    // Ignore storage quota/privacy mode failures.
  }
}

/**
 * Records coarse, non-PII session attribution & returning-user status locally.
 * Skips any query params other than sanitized ?ref=.
 */
function recordVisitAttribution() {
  try {
    if (typeof window === 'undefined') return null;
    const qs = new URLSearchParams(window.location.search || '');
    const refTag = sanitizeRefTag(qs.get('ref'));
    const source = refTag
      ? 'referral'
      : classifyReferrerHost(typeof document !== 'undefined' ? document.referrer : '', window.location.hostname);
    const today = new Date().toISOString().slice(0, 10);
    const existing = readVisitMeta();
    const isReturning = Boolean(existing && existing.firstVisitDay && existing.firstVisitDay !== today);

    const next = {
      firstVisitDay: existing?.firstVisitDay || today,
      lastVisitDay: today,
      visitCount: Number(existing?.visitCount || 0) + 1,
      firstSource: existing?.firstSource || source,
      firstRef: existing?.firstRef || refTag,
    };
    writeVisitMeta(next);

    trackEvent('visit_session', {
      source,
      ref_tag: refTag || undefined,
      is_returning: isReturning ? 'yes' : 'no',
    });
    if (refTag) {
      trackEvent('referral_visit', { ref_tag: refTag, source: 'referral' });
    }
    return { ...next, isReturning, currentSource: source, currentRef: refTag };
  } catch {
    return null;
  }
}

function getVisitAttributionSummary() {
  return readVisitMeta();
}

Object.defineProperty(__exp, "sanitizeRefTag", { get: () => sanitizeRefTag, enumerable: true });
Object.defineProperty(__exp, "classifyReferrerHost", { get: () => classifyReferrerHost, enumerable: true });
Object.defineProperty(__exp, "trackEvent", { get: () => trackEvent, enumerable: true });
Object.defineProperty(__exp, "recordVisitAttribution", { get: () => recordVisitAttribution, enumerable: true });
Object.defineProperty(__exp, "getVisitAttributionSummary", { get: () => getVisitAttributionSummary, enumerable: true });

  };
  __mods["src/lib/cloud_sync.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getCurrentUser, isFirebaseConfigured } = __req("src/lib/auth.js");
const { getActiveBusinessId, getState, replaceState, updateState } = __req("src/lib/store.js");
/**
 * Optional Cross-Device Cloud Sync backed by Firebase Cloud Firestore (Spark free tier).
 * - Uses the existing `billcraft-b1368` Firebase project config in `src/config/pricing.js`.
 * - Strictly per-user isolated path: `users/{uid}/workspaces/{bizId}`.
 * - Lazy-loads `firebase-firestore.js` ONLY when a signed-in Firebase user activates sync.
 * - Never silently deletes or overwrites local data without explicit timestamp checks or user choice.
 */

const SYNC_PREF_KEY_PREFIX = 'billcraft_cloud_sync_pref_v2';

function syncPrefKey(uid = getCurrentUser()?.uid) {
  return uid ? `${SYNC_PREF_KEY_PREFIX}_${uid}` : '';
}

let firestoreCache = null;
let lastStatus = { state: 'local', message: 'Local storage only', syncedAt: '' };
const listeners = new Set();

function emitStatus(next) {
  lastStatus = { ...lastStatus, ...next };
  for (const fn of listeners) fn(lastStatus);
}

function subscribeSyncStatus(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getSyncStatus() {
  return lastStatus;
}

function isAutoSyncEnabled() {
  if (typeof localStorage === 'undefined') return false;
  const key = syncPrefKey();
  if (!key) return false;
  try {
    return localStorage.getItem(key) === 'on';
  } catch {
    return false;
  }
}

function setAutoSyncEnabled(enabled) {
  if (typeof localStorage === 'undefined') return;
  const key = syncPrefKey();
  if (!key) return;
  try {
    localStorage.setItem(key, enabled ? 'on' : 'off');
  } catch {
    // ignore quota errors
  }
  emitStatus({ state: enabled ? 'ready' : 'local', message: enabled ? 'Auto-sync enabled' : 'Local storage only' });
}

function canUseCloudSync() {
  const user = getCurrentUser();
  if (!isFirebaseConfigured() || !user?.uid) return false;
  if (user.provider === 'firebase_google') return true;
  if (user.provider === 'firebase_email') return user.emailVerified === true;
  return false;
}

async function ensureFirestore() {
  if (firestoreCache) return firestoreCache;
  const appUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
  const fsUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
  const [appMod, fsMod] = await Promise.all([import(appUrl), import(fsUrl)]);
  const app = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(APP_CONFIG.auth.firebaseConfig);
  const db = fsMod.getFirestore(app);
  firestoreCache = { db, fs: fsMod };
  return firestoreCache;
}

function utf8ByteLength(str) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str).byteLength;
  return str.length * 2;
}

function friendlyFirestoreError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  if (code.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
    return 'Firestore permissions denied — add the security rules from CLOUD_SYNC_SETUP.md in Firebase Console.';
  }
  if (code.includes('not-found') || msg.includes('Cloud Firestore API has not been used')) {
    return 'Cloud Firestore is not enabled yet in your Firebase project (see CLOUD_SYNC_SETUP.md).';
  }
  if (code.includes('unavailable')) {
    return 'Offline or Firestore unreachable — changes remain safely saved locally.';
  }
  return msg || 'Cloud sync failed.';
}

async function pushWorkspaceToCloud() {
  if (!canUseCloudSync()) {
    return { ok: false, message: 'Sign in with Google or verified Cloud Email/Password to use Cloud Sync.' };
  }
  const user = getCurrentUser();
  const bizId = getActiveBusinessId() || 'default';
  emitStatus({ state: 'syncing', message: 'Uploading to cloud...' });
  try {
    const { db, fs } = await ensureFirestore();
    const state = getState();
    const nowIso = new Date().toISOString();
    const payload = JSON.parse(JSON.stringify(state));
    // Measure actual UTF-8 byte size (Firestore doc cap is 1 MiB; keep 900 KB safety ceiling)
    const byteSize = utf8ByteLength(JSON.stringify(payload));
    if (byteSize > 900000) {
      return {
        ok: false,
        message: 'Workspace exceeds Firestore 1 MB single-document limit. Remove large uploaded logos or use JSON v2.0 backup.',
      };
    }
    const ref = fs.doc(db, 'users', user.uid, 'workspaces', bizId);
    await fs.setDoc(ref, {
      schemaVersion: 2,
      updatedAt: nowIso,
      bizName: payload.business?.name || 'Primary Business',
      data: payload,
    });
    updateState((s) => {
      s.lastCloudSyncAt = nowIso;
    }, { skipEditStamp: true });
    emitStatus({ state: 'synced', message: 'Synced to cloud', syncedAt: nowIso });
    return { ok: true, syncedAt: nowIso, message: 'Workspace saved to Firebase Cloud Firestore!' };
  } catch (err) {
    const message = friendlyFirestoreError(err);
    emitStatus({ state: 'error', message });
    return { ok: false, message };
  }
}

async function pullWorkspaceFromCloud() {
  if (!canUseCloudSync()) {
    return { ok: false, message: 'Sign in with Google or verified Cloud Email/Password to use Cloud Sync.' };
  }
  const user = getCurrentUser();
  const bizId = getActiveBusinessId() || 'default';
  emitStatus({ state: 'syncing', message: 'Checking cloud backup...' });
  try {
    const { db, fs } = await ensureFirestore();
    const ref = fs.doc(db, 'users', user.uid, 'workspaces', bizId);
    const snap = await fs.getDoc(ref);
    if (!snap.exists()) {
      emitStatus({ state: 'ready', message: 'No cloud backup yet for this business' });
      return { ok: false, empty: true, message: 'No cloud data found yet for this business. Click "Push Local → Cloud" first.' };
    }
    const docData = snap.data();
    if (!docData?.data || typeof docData.data !== 'object') {
      emitStatus({ state: 'error', message: 'Invalid cloud workspace format' });
      return { ok: false, message: 'Invalid cloud workspace payload.' };
    }
    replaceState({ ...docData.data, lastCloudSyncAt: docData.updatedAt || new Date().toISOString() });
    emitStatus({ state: 'synced', message: 'Synced from cloud', syncedAt: docData.updatedAt || '' });
    return { ok: true, updatedAt: docData.updatedAt || '', message: 'Workspace restored from Firebase Cloud Firestore!' };
  } catch (err) {
    const message = friendlyFirestoreError(err);
    emitStatus({ state: 'error', message });
    return { ok: false, message };
  }
}

/**
 * Smart sync: compares cloud updatedAt vs local lastCloudSyncAt / lastLocalEditAt
 * so it never silently wipes newer local changes.
 */
async function syncWorkspaceSmart() {
  if (!canUseCloudSync()) {
    return { ok: false, message: 'Sign in with Google or verified Cloud Email/Password first.' };
  }
  const user = getCurrentUser();
  const bizId = getActiveBusinessId() || 'default';
  try {
    const { db, fs } = await ensureFirestore();
    const ref = fs.doc(db, 'users', user.uid, 'workspaces', bizId);
    const snap = await fs.getDoc(ref);
    const localState = getState();
    const localHasData = (localState.documents?.length || 0) > 0 || (localState.clients?.length || 0) > 0;
    if (!snap.exists()) {
      if (localHasData) return await pushWorkspaceToCloud();
      return { ok: true, message: 'Cloud and local workspaces are both empty.' };
    }
    const cloud = snap.data();
    const cloudAt = Date.parse(cloud?.updatedAt || '') || 0;
    const localSyncAt = Date.parse(localState?.lastCloudSyncAt || '') || 0;
    const localEditAt = Date.parse(localState?.lastLocalEditAt || '') || 0;
    if (!localHasData && cloud?.data) {
      replaceState({ ...cloud.data, lastCloudSyncAt: cloud.updatedAt || new Date().toISOString() });
      emitStatus({ state: 'synced', message: 'Pulled from cloud', syncedAt: cloud.updatedAt || '' });
      return { ok: true, action: 'pulled', message: 'Loaded your workspace from Cloud Firestore!' };
    }
    if (cloudAt > 0 && localSyncAt === 0 && localHasData) {
      emitStatus({ state: 'ready', message: 'Conflict: choose Push or Pull' });
      return {
        ok: false,
        conflict: true,
        updatedAt: cloud.updatedAt || '',
        message: 'Both this browser and Cloud Firestore have unsynced data. Choose "Push → Cloud" to keep local or "Pull ← Cloud" to load cloud.',
      };
    }
    if (cloudAt > localSyncAt && localSyncAt > 0 && localEditAt > localSyncAt) {
      emitStatus({ state: 'ready', message: 'Conflict: choose Push or Pull' });
      return {
        ok: false,
        conflict: true,
        updatedAt: cloud.updatedAt || '',
        message: 'Both local and cloud copies changed since your last sync. Choose "Push → Cloud" or "Pull ← Cloud".',
      };
    }
    if (cloudAt > localSyncAt && localSyncAt > 0 && cloud?.data) {
      replaceState({ ...cloud.data, lastCloudSyncAt: cloud.updatedAt });
      emitStatus({ state: 'synced', message: 'Pulled newer cloud copy', syncedAt: cloud.updatedAt });
      return { ok: true, action: 'pulled', message: 'Pulled newer changes from Cloud Firestore!' };
    }
    return await pushWorkspaceToCloud();
  } catch (err) {
    const message = friendlyFirestoreError(err);
    emitStatus({ state: 'error', message });
    return { ok: false, message };
  }
}

/**
 * Best-effort deletes synced Firestore workspace documents for the given user.
 * Skips Firestore completely if the user never enabled auto-sync or never synced,
 * deletes in parallel, and enforces a strict 4s timeout so account deletion never hangs.
 */
async function deleteAllCloudWorkspaces(bizIds = ['default'], { force = false } = {}) {
  if (!canUseCloudSync()) return { attempted: false, deleted: 0 };
  const user = getCurrentUser();
  if (!user?.uid) return { attempted: false, deleted: 0 };
  const localState = getState();
  if (!force && !isAutoSyncEnabled() && !localState?.lastCloudSyncAt) {
    return { attempted: false, deleted: 0, skipped: true };
  }
  const uniqueIds = Array.from(new Set(['default', ...(bizIds || []).filter(Boolean)]));
  const work = (async () => {
    const { db, fs } = await ensureFirestore();
    const results = await Promise.allSettled(
      uniqueIds.map((bizId) => fs.deleteDoc(fs.doc(db, 'users', user.uid, 'workspaces', bizId))),
    );
    const deleted = results.filter((r) => r.status === 'fulfilled').length;
    try {
      const key = syncPrefKey(user.uid);
      if (typeof localStorage !== 'undefined' && key) localStorage.removeItem(key);
    } catch {
      // ignore
    }
    emitStatus({ state: 'local', message: 'Local storage only', syncedAt: '' });
    return { attempted: true, deleted };
  })();
  const timeout = new Promise((resolve) =>
    setTimeout(() => resolve({ attempted: true, deleted: 0, timedOut: true }), 4000),
  );
  try {
    return await Promise.race([work, timeout]);
  } catch (err) {
    return { attempted: true, deleted: 0, error: friendlyFirestoreError(err) };
  }
}

const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/workspaces/{bizId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId
        && request.auth.token.email_verified == true;
    }
  }
}`;

Object.defineProperty(__exp, "subscribeSyncStatus", { get: () => subscribeSyncStatus, enumerable: true });
Object.defineProperty(__exp, "getSyncStatus", { get: () => getSyncStatus, enumerable: true });
Object.defineProperty(__exp, "isAutoSyncEnabled", { get: () => isAutoSyncEnabled, enumerable: true });
Object.defineProperty(__exp, "setAutoSyncEnabled", { get: () => setAutoSyncEnabled, enumerable: true });
Object.defineProperty(__exp, "canUseCloudSync", { get: () => canUseCloudSync, enumerable: true });
Object.defineProperty(__exp, "pushWorkspaceToCloud", { get: () => pushWorkspaceToCloud, enumerable: true });
Object.defineProperty(__exp, "pullWorkspaceFromCloud", { get: () => pullWorkspaceFromCloud, enumerable: true });
Object.defineProperty(__exp, "syncWorkspaceSmart", { get: () => syncWorkspaceSmart, enumerable: true });
Object.defineProperty(__exp, "deleteAllCloudWorkspaces", { get: () => deleteAllCloudWorkspaces, enumerable: true });
Object.defineProperty(__exp, "FIRESTORE_RULES_SNIPPET", { get: () => FIRESTORE_RULES_SNIPPET, enumerable: true });

  };
  __mods["src/components/public_chrome.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getLang, SUPPORTED_LANGS, t } = __req("src/i18n/messages.js");
const { getCurrentUser } = __req("src/lib/auth.js");
const { esc } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { bindNavScrollElevation, initScrollReveals } = __req("src/components/motion.js");
function getAppBasePath() {
  if (typeof window === 'undefined') return '';
  const p = window.location.pathname || '/';
  if (p === '/BillCraft' || p.startsWith('/BillCraft/')) return '/BillCraft/';
  if (window.location.protocol === 'file:') return '';
  return '/';
}

function appHashHref(hashRoute) {
  const clean = String(hashRoute || '#/').startsWith('#') ? String(hashRoute) : `#${hashRoute}`;
  const base = getAppBasePath();
  return `${base}${clean}`;
}

function normalizeShellHashLinks(html) {
  const base = getAppBasePath();
  if (!base) return html;
  return html.replace(/href="#\/([^"]*)"/g, (_, rest) => `href="${base}#/${rest}"`);
}

function getStartFreeHref(state) {
  const user = getCurrentUser();
  if (!user) return '#/auth?next=/setup';
  return state?.onboardingComplete ? '#/builder?type=invoice' : '#/setup';
}

function renderPublicShell({ state, activePath = '/', contentHtml = '' }) {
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

function bindPublicChrome(root, ctx) {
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

Object.defineProperty(__exp, "getAppBasePath", { get: () => getAppBasePath, enumerable: true });
Object.defineProperty(__exp, "appHashHref", { get: () => appHashHref, enumerable: true });
Object.defineProperty(__exp, "getStartFreeHref", { get: () => getStartFreeHref, enumerable: true });
Object.defineProperty(__exp, "renderPublicShell", { get: () => renderPublicShell, enumerable: true });
Object.defineProperty(__exp, "bindPublicChrome", { get: () => bindPublicChrome, enumerable: true });

  };
  __mods["src/i18n/messages.js"] = function(__exp, __req) {
/**
 * Structured multilingual dictionary for BillCraft public site.
 * Translations are kept completely separate from UI/business logic.
 * Currently full copy is authored in English (en), with localized core navigation,
 * hero, trust signals, and primary CTAs for Hindi (hi) and Gujarati (gu).
 */

const SUPPORTED_LANGS = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
];

const MESSAGES = {
  en: {
    'nav.product': 'Product',
    'nav.tools': 'Free Tools',
    'nav.templates': 'Templates',
    'nav.solutions': 'Business Solutions',
    'nav.resources': 'Resources',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'nav.signIn': 'Sign in',
    'nav.dashboard': 'Dashboard',
    'nav.startFree': 'Start Free',
    'hero.title': 'Everything Your Business Needs. Free.',
    'hero.subtitle': 'Create GST invoices, manage payments, track inventory and understand your business finances — all in one simple, privacy-conscious workspace.',
    'hero.ctaPrimary': 'Start Using BillCraft — Free',
    'hero.ctaSecondary': 'Explore Features',
    'hero.trust1': 'Free core features',
    'hero.trust2': 'No invoice watermarks',
    'hero.trust3': 'Data ownership and privacy controls',
    'privacy.title': 'Your Business Data Belongs to You.',
    'final.title': 'Your Business Deserves Better Tools.',
    'final.subtitle': 'Start managing your business with professional tools designed to make everyday work simpler.',
    'final.cta': 'Start Using BillCraft — Free',
    'brand.tagline': 'Business Workspace',
  },
  hi: {
    'nav.product': 'प्रोडक्ट',
    'nav.tools': 'फ्री टूल्स',
    'nav.templates': 'टेम्प्लेट्स',
    'nav.solutions': 'बिज़नेस सॉल्यूशंस',
    'nav.resources': 'संसाधन',
    'nav.about': 'हमारे बारे में',
    'nav.contact': 'संपर्क करें',
    'nav.signIn': 'साइन इन',
    'nav.dashboard': 'डैशबोर्ड',
    'nav.startFree': 'मुफ़्त शुरू करें',
    'hero.title': 'आपके बिज़नेस की हर ज़रूरत। बिल्कुल मुफ़्त।',
    'hero.subtitle': 'GST इनवॉइस बनाएं, पेमेंट ट्रैक करें, इन्वेंट्री मैनेज करें और अपने बिज़नेस के फाइनेंस समझें — एक सरल और प्राइवेट वर्कस्पेस में।',
    'hero.ctaPrimary': 'BillCraft मुफ़्त शुरू करें',
    'hero.ctaSecondary': 'फीचर्स देखें',
    'hero.trust1': 'मुख्य फीचर्स मुफ़्त',
    'hero.trust2': 'इनवॉइस पर कोई वॉटरमार्क नहीं',
    'hero.trust3': 'डेटा पर पूरा आपका नियंत्रण',
    'privacy.title': 'आपके बिज़नेस का डेटा सिर्फ आपका है।',
    'final.title': 'आपका बिज़नेस बेहतर टूल्स का हकदार है।',
    'final.subtitle': 'रोज़मर्रा के काम को आसान बनाने वाले प्रोफेशनल टूल्स के साथ अपने बिज़नेस को संभालें।',
    'final.cta': 'BillCraft मुफ़्त शुरू करें',
    'brand.tagline': 'बिज़नेस वर्कस्पेस',
  },
  gu: {
    'nav.product': 'પ્રોડક્ટ',
    'nav.tools': 'ફ્રી ટૂલ્સ',
    'nav.templates': 'ટેમ્પલેટ્સ',
    'nav.solutions': 'બિઝનેસ સોલ્યુશન્સ',
    'nav.resources': 'માહિતી',
    'nav.about': 'અમારા વિશે',
    'nav.contact': 'સંપર્ક',
    'nav.signIn': 'સાઇન ઇન',
    'nav.dashboard': 'ડેશબોર્ડ',
    'nav.startFree': 'ફ્રી શરૂ કરો',
    'hero.title': 'તમારા બિઝનેસની દરેક જરૂરિયાત. તદ્દન ફ્રી.',
    'hero.subtitle': 'GST ઇનવોઇસ બનાવો, પેમેન્ટ મેનેજ કરો, ઇન્વેન્ટરી ટ્રેક કરો અને તમારા બિઝનેસના હિસાબ સરળતાથી સમજો — એક પ્રાઇવેટ વર્કસ્પેસમાં.',
    'hero.ctaPrimary': 'BillCraft ફ્રી શરૂ કરો',
    'hero.ctaSecondary': 'ફીચર્સ જુઓ',
    'hero.trust1': 'મુખ્ય ફીચર્સ ફ્રી',
    'hero.trust2': 'ઇનવોઇસ પર વોટરમાર્ક નહીં',
    'hero.trust3': 'ડેટા પર સંપૂર્ણ તમારો હક',
    'privacy.title': 'તમારા બિઝનેસનો ડેટા તમારો જ છે.',
    'final.title': 'તમારો બિઝનેસ વધુ સારા ટૂલ્સને લાયક છે.',
    'final.subtitle': 'રોજિંદા કામને સરળ બનાવતા પ્રોફેશનલ ટૂલ્સ સાથે તમારા બિઝનેસનું સંચાલન શરૂ કરો.',
    'final.cta': 'BillCraft ફ્રી શરૂ કરો',
    'brand.tagline': 'બિઝનેસ વર્કસ્પેસ',
  },
};

function getLang(state) {
  const code = state?.ui?.lang || 'en';
  return MESSAGES[code] ? code : 'en';
}

function t(key, stateOrLang = 'en') {
  const lang = typeof stateOrLang === 'string' ? stateOrLang : getLang(stateOrLang);
  return MESSAGES[lang]?.[key] || MESSAGES.en[key] || key;
}

Object.defineProperty(__exp, "getLang", { get: () => getLang, enumerable: true });
Object.defineProperty(__exp, "t", { get: () => t, enumerable: true });
Object.defineProperty(__exp, "SUPPORTED_LANGS", { get: () => SUPPORTED_LANGS, enumerable: true });
Object.defineProperty(__exp, "MESSAGES", { get: () => MESSAGES, enumerable: true });

  };
  __mods["src/components/motion.js"] = function(__exp, __req) {
/**
 * Lightweight scroll-reveal animation observer with reduced-motion respect.
 * Content stays visible immediately if IntersectionObserver is unavailable
 * or user prefers reduced motion.
 */
let activeObserver = null;

function initScrollReveals(root = document) {
  if (typeof window === 'undefined') return;
  const els = root.querySelectorAll('.bc-reveal');
  if (!els.length) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (prefersReduced || typeof IntersectionObserver === 'undefined') {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }

  if (activeObserver) {
    activeObserver.disconnect();
  }

  activeObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          activeObserver.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
  );

  els.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      el.classList.add('is-visible');
    } else {
      activeObserver.observe(el);
    }
  });
}

function bindNavScrollElevation(root = document) {
  if (typeof window === 'undefined') return;
  const nav = root.querySelector('.bc-nav');
  if (!nav) return;
  const onScroll = () => {
    if (window.scrollY > 12) nav.classList.add('is-scrolled');
    else nav.classList.remove('is-scrolled');
  };
  onScroll();
  window.removeEventListener('scroll', window.__bcNavScrollFn || onScroll);
  window.__bcNavScrollFn = onScroll;
  window.addEventListener('scroll', onScroll, { passive: true });
}

Object.defineProperty(__exp, "initScrollReveals", { get: () => initScrollReveals, enumerable: true });
Object.defineProperty(__exp, "bindNavScrollElevation", { get: () => bindNavScrollElevation, enumerable: true });

  };
  __mods["src/components/seo.js"] = function(__exp, __req) {
/**
 * Dynamic per-route SEO metadata updater for the SPA.
 * Also protects private authenticated workspaces and ?pay= links from indexing.
 */
const SITE_URL = 'https://cyphernest-coder.github.io/BillCraft/';

function upsertMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href) {
  let el = document.head.querySelector('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setPageMeta({ title, description, canonicalPath = '', noindex = false }) {
  if (typeof document === 'undefined') return;
  const fullTitle = title || 'BillCraft — Everything Your Business Needs. Free.';
  document.title = fullTitle;
  const desc =
    description ||
    'Create professional GST invoices, manage payments, track inventory and understand your business finances — all in one simple, privacy-conscious workspace.';
  upsertMeta('name', 'description', desc);
  upsertMeta('property', 'og:title', fullTitle);
  upsertMeta('property', 'og:description', desc);
  upsertMeta('name', 'twitter:title', fullTitle);
  upsertMeta('name', 'twitter:description', desc);
  upsertMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large');
  const cleanRel = String(canonicalPath || '').replace(/^\/+/, '');
  const canonicalUrl = cleanRel ? `${SITE_URL}${cleanRel}${cleanRel.endsWith('/') ? '' : '/'}` : SITE_URL;
  upsertCanonical(canonicalUrl);
  upsertMeta('property', 'og:url', canonicalUrl);
}

Object.defineProperty(__exp, "setPageMeta", { get: () => setPageMeta, enumerable: true });

  };
  __mods["src/data/articles.js"] = function(__exp, __req) {
/**
 * BillCraft Business School — Practical, India-first educational guides.
 * Written accurately without unverified tax filing claims.
 */
const BUSINESS_SCHOOL_ARTICLES = [
  {
    slug: 'gst-basics-for-small-businesses',
    category: 'GST Basics',
    readTime: '5 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'GST Basics for Freelancers & Small Businesses in India',
    seoTitle: 'GST Basics for Small Businesses in India',
    summary: 'Understand CGST, SGST, IGST, registration thresholds, HSN/SAC codes, and how to prepare cleaner monthly records without confusion.',
    relatedTools: [
      { label: 'GST Calculator', href: '#/tools/gst-calculator' },
      { label: 'GSTIN Validator', href: '#/tools/gstin-validator' },
      { label: 'HSN/SAC Lookup', href: '#/tools/hsn-sac-lookup' },
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
    ],
    relatedArticles: [
      'how-to-prepare-a-gst-invoice',
      'freelancer-finances-india',
      'business-expense-tracking-guide',
    ],
    sections: [
      {
        id: 'cgst-sgst-igst',
        heading: 'CGST + SGST vs IGST: How to Pick the Right Tax',
        paragraphs: [
          'Under Indian GST, the tax split depends on the seller’s registered state and the Place of Supply (typically the buyer’s state for most B2B supplies). Choosing the right split keeps both your sales register and your customer’s Input Tax Credit (ITC) claim clean.',
          'If both are in the same state (intra-state supply), an 18% GST slab splits equally into 9% CGST and 9% SGST. If the supply crosses state borders (inter-state supply), the full 18% is charged as IGST. The total tax percentage stays identical — only the reporting heads change.',
        ],
        callout: 'Example: A ₹50,000 software invoice from Karnataka (29) to Karnataka (29) charges ₹4,500 CGST + ₹4,500 SGST = ₹9,000 total GST (₹59,000 gross). If billed to Maharashtra (27), it charges ₹9,000 IGST instead.',
      },
      {
        id: 'registration-thresholds',
        heading: 'Common GST Registration Thresholds (Overview)',
        paragraphs: [
          'Small businesses often wonder when GST registration becomes mandatory. Under general Indian GST thresholds, service providers typically register when aggregate annual turnover crosses ₹20 lakh (₹10 lakh in certain special category states), while exclusive suppliers of goods commonly have a ₹40 lakh threshold (₹20 lakh in some states).',
          'Certain scenarios — such as inter-state taxable supplies of goods, e-commerce operator supplies, or voluntary registration to claim ITC — can trigger registration requirements earlier. Because notifications and state rules can change, confirm your exact liability with a Chartered Accountant.',
        ],
      },
      {
        id: 'gstin-structure',
        heading: 'Understanding the 15-Character GSTIN',
        paragraphs: [
          'Every GSTIN encodes three key facts: digits 1–2 are the state code (for example, 24 for Gujarat, 27 for Maharashtra, 29 for Karnataka), characters 3–12 are the business PAN, character 13 is the entity number within that state, character 14 is usually Z, and the 15th character is an official Mod-36 checksum digit.',
          'Validating a client’s GSTIN before issuing an invoice prevents single-character typos that cause GSTR-1 mismatches and delay your buyer’s ITC reconciliation later.',
        ],
      },
      {
        id: 'hsn-sac',
        heading: 'Why HSN and SAC Codes Matter',
        paragraphs: [
          'Goods are classified using HSN (Harmonized System of Nomenclature) codes, while services use SAC (Services Accounting Codes, usually starting with 99). Including accurate codes ensures clean HSN summaries during GSTR-1 return preparation.',
          'For example, custom software development commonly uses SAC 998314, while management consulting often uses SAC 998311. Always verify the latest applicable slab and code requirement for your turnover tier against official CBIC notifications.',
        ],
      },
      {
        id: 'monthly-prep',
        heading: 'Preparing Clean Monthly Records for Filing Review',
        paragraphs: [
          'BillCraft does not file GST returns directly on gst.gov.in — it prepares structured records and GSTR-1 JSON drafts for you and your CA to review. Three simple habits save hours every month:',
        ],
        bullets: [
          'Maintain unique sequential invoice numbering per Indian Financial Year (for example, INV/26-27/001).',
          'Record supplier purchase bills with vendor GSTINs so potential Input Tax Credit (ITC) is easy to review.',
          'Issue linked Credit Notes or Debit Notes instead of deleting finalized tax invoices.',
          'Reconcile bank deposits and TDS deductions before exporting your monthly summary.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-prepare-a-gst-invoice',
    category: 'Invoicing',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'How to Prepare a Compliant, Professional GST Invoice',
    seoTitle: 'How to Prepare a GST Invoice in India',
    summary: 'A practical checklist of every essential field on an Indian tax invoice — from FY numbering to Place of Supply, UPI QR codes, and payment terms.',
    relatedTools: [
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'GSTIN Validator', href: '#/tools/gstin-validator' },
      { label: 'HSN/SAC Lookup', href: '#/tools/hsn-sac-lookup' },
      { label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
      { label: 'Credit Note Generator', href: '#/tools/credit-note-generator' },
    ],
    relatedArticles: [
      'gst-basics-for-small-businesses',
      'getting-paid-faster-upi-reminders',
      'freelancer-finances-india',
    ],
    sections: [
      {
        id: 'mandatory-fields',
        heading: 'Essential Fields Every Tax Invoice Needs',
        paragraphs: [
          'A clear, audit-ready Indian tax invoice should list your business legal name, address, GSTIN (if registered), unique consecutive invoice number for the financial year, issue date, customer details, Place of Supply, line-item description, HSN/SAC code, quantity, taxable value, tax rate, CGST/SGST/IGST split, total in words, and authorized signature.',
        ],
        bullets: [
          'Consecutive series unique to the Financial Year (e.g. INV/26-27/001)',
          'Taxable value displayed separately from GST amount on every line or summary',
          'Buyer GSTIN checked with a Mod-36 validator for B2B invoices',
          'Reverse Charge (RCM) indicator whenever applicable',
          'Bank details or a scannable UPI QR code to speed up collection',
          'Clear due date and payment terms (for example, Net 15 or Due on Receipt)',
        ],
      },
      {
        id: 'inclusive-vs-exclusive',
        heading: 'Tax-Inclusive vs Tax-Exclusive Pricing',
        paragraphs: [
          'Retail counters often quote MRP/tax-inclusive prices (for example, ₹1,180 including 18% GST). To extract the taxable base, divide by (1 + rate/100): ₹1,180 ÷ 1.18 = ₹1,000 taxable value and ₹180 GST.',
          'B2B agencies, wholesalers, and freelancers typically quote tax-exclusive rates: ₹1,000 + 18% GST = ₹1,180. Mixing the two accidentally causes either underbilling or rounding disputes with your customer.',
        ],
        callout: 'Quick check: Subtracting 18% from ₹1,180 gives ₹967.60 — which is incorrect. Always divide an 18% GST-inclusive total by 1.18 to find the true base value.',
      },
      {
        id: 'corrections',
        heading: 'Never Silently Delete Issued Invoices',
        paragraphs: [
          'Once a GST invoice is shared with a customer, keep the original record intact to preserve sequential Financial Year numbering and a reliable audit trail.',
          'For returns, discounts, or overbilling, issue a linked Credit Note. For supplementary charges or upward price adjustments, issue a linked Debit Note referencing the original invoice number and date.',
        ],
      },
      {
        id: 'delivery-checklist',
        heading: '30-Second Check Before Sending the PDF',
        paragraphs: [
          'Before sharing an invoice over email or WhatsApp, run a quick final check: confirm the Place of Supply matches the tax split, verify client GSTIN spelling, make sure the total in words matches the numeric grand total, and confirm your UPI QR or bank IFSC is current.',
        ],
      },
    ],
  },
  {
    slug: 'business-expense-tracking-guide',
    category: 'Expenses & P&L',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Simple Business Expense Tracking That Actually Sticks',
    seoTitle: 'Simple Business Expense Tracking Guide',
    summary: 'Separate operating expenses from supplier purchase bills, categorize recurring software costs, and understand true net profit.',
    relatedTools: [
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
      { label: 'GST Calculator', href: '#/tools/gst-calculator' },
      { label: 'Explore BillCraft Features', href: '#/product' },
    ],
    relatedArticles: [
      'profit-margin-vs-markup-explained',
      'freelancer-finances-india',
      'inventory-management-fundamentals',
    ],
    sections: [
      {
        id: 'why-separate',
        heading: 'Operating Expenses vs Supplier Purchase Bills',
        paragraphs: [
          'Operating expenses (rent, software subscriptions, internet, bank fees, marketing) reduce your net profit directly and should be logged consistently even for small amounts.',
          'Supplier purchase bills with valid vendor GSTINs go one step further: they help track inventory cost and potential Input Tax Credit (ITC) when preparing GSTR-3B summaries for review with your CA.',
        ],
      },
      {
        id: 'consistent-categories',
        heading: 'Use 6–9 Consistent Categories',
        paragraphs: [
          'Over-categorizing slows bookkeeping down until people stop doing it. Stick to broad, repeatable buckets that answer real business questions at month-end:',
        ],
        bullets: [
          'Software & SaaS (hosting, domains, design tools, productivity apps)',
          'Hardware & Equipment (laptops, monitors, office furniture)',
          'Marketing & Ads (campaigns, print flyers, sponsorships)',
          'Contractors & Sub-work (freelance helpers, delivery partners)',
          'Travel, Fuel & Client Meetings',
          'Rent, Utilities & Internet',
          'Bank Charges & Payment Gateway Fees',
        ],
      },
      {
        id: 'cash-vs-accrual',
        heading: 'Cash Profit vs Accrual Profit',
        paragraphs: [
          'Accrual profit counts invoices the moment they are issued. Cash profit counts only money that has actually arrived in your bank account (after any TDS deductions and payment fees).',
          'Reviewing both numbers side by side explains why a business can look "profitable" on paper while still feeling short on cash — usually because customer payments are stuck in overdue invoices.',
        ],
        callout: 'Example: If you bill ₹1,20,000 in a month, spend ₹35,000 on expenses, and only collect ₹60,000 cash so far, your accrual operating profit is ₹85,000 — but your cash surplus is only ₹25,000.',
      },
      {
        id: 'weekly-habit',
        heading: 'A 15-Minute Weekly Routine',
        paragraphs: [
          'Pick one fixed day each week to enter receipts, tag recurring subscriptions, and match bank withdrawals. Small consistent updates keep monthly summaries accurate without relying on end-of-quarter guesswork.',
        ],
      },
    ],
  },
  {
    slug: 'getting-paid-faster-upi-reminders',
    category: 'Payments',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Getting Paid Faster: UPI QR, Payment Terms & Polite Follow-Ups',
    seoTitle: 'Getting Paid Faster with UPI & Reminders',
    summary: 'Reduce overdue invoices using clear net terms, embedded UPI QR codes, TDS tracking, and structured WhatsApp/Email reminders.',
    relatedTools: [
      { label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'Quotation Generator', href: '#/tools/quotation-generator' },
    ],
    relatedArticles: [
      'how-to-prepare-a-gst-invoice',
      'freelancer-finances-india',
      'business-expense-tracking-guide',
    ],
    sections: [
      {
        id: 'clear-net-terms',
        heading: 'Set Clear Payment Terms Before Work Starts',
        paragraphs: [
          'Vague invoices invite delayed payments. Replace "Payable soon" with an explicit due date and standard payment term agreed during the quotation stage:',
        ],
        bullets: [
          'Due on Receipt — best for retail counters, quick fixes, and small one-off orders.',
          'Net 7 or Net 15 — common for freelancers, consultants, and agencies to keep cash flow steady.',
          'Net 30 — standard for larger B2B companies with fixed monthly vendor payout cycles.',
          'Milestone billing (e.g., 50% advance / 50% on delivery) — reduces exposure on multi-week projects.',
        ],
      },
      {
        id: 'remove-friction',
        heading: 'Remove Payment Friction on Day One',
        paragraphs: [
          'When clients have to type a 16-digit account number and IFSC code manually, payments get postponed. Including a pre-filled UPI QR code with the exact INR amount and invoice reference lets Indian customers scan and pay via GPay, PhonePe, Paytm, or BHIM in seconds.',
        ],
      },
      {
        id: 'tds-and-partials',
        heading: 'Record Partial Payments & TDS Separately',
        paragraphs: [
          'If a customer pays part of an invoice now and the balance next week, log each receipt as its own payment entry instead of overwriting the invoice total. Your outstanding balance stays accurate automatically.',
          'Similarly, if a B2B client deducts 2% or 10% TDS on a ₹1,00,000 service fee, record the cash received and the TDS receivable separately so the invoice closes cleanly while your Form 26AS claim stays transparent.',
        ],
        callout: 'Example: On a ₹1,00,000 fee + ₹18,000 GST (₹1,18,000 gross) with 10% TDS on the taxable fee, the client pays ₹1,08,000 cash and deducts ₹10,000 TDS — closing the full ₹1,18,000 invoice.',
      },
      {
        id: 'follow-up-cadence',
        heading: 'A Respectful Reminder Cadence',
        paragraphs: [
          'Follow-ups work best when they are polite, predictable, and include the exact amount, invoice number, and payment link:',
        ],
        bullets: [
          '2 days before due date: Short friendly heads-up with the invoice PDF and UPI link.',
          'On the due date: Polite reminder confirming the amount due today.',
          '7 days overdue: Concise follow-up asking if any clarification or PO reference is needed to clear payment.',
        ],
      },
    ],
  },
  {
    slug: 'freelancer-finances-india',
    category: 'Freelancers',
    readTime: '5 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Freelancer Financial Basics in India: Pricing, Retainers & Records',
    seoTitle: 'Freelancer Finance Basics in India',
    summary: 'How independent developers, designers, writers, and consultants organize client quotes, time tracking, export invoices, and tax reserves.',
    relatedTools: [
      { label: 'Quotation Generator', href: '#/tools/quotation-generator' },
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
    ],
    relatedArticles: [
      'getting-paid-faster-upi-reminders',
      'how-to-prepare-a-gst-invoice',
      'gst-basics-for-small-businesses',
    ],
    sections: [
      {
        id: 'quotes-first',
        heading: 'Start Every Project with a Written Quote',
        paragraphs: [
          'Written quotations protect both you and your client by documenting deliverables, revision limits, payment milestones (for example, 50% advance), validity date (such as 15 or 30 days), and whether GST applies.',
          'Once approved, convert the quotation directly into a Tax Invoice inside BillCraft so line items, prices, and client details carry over without retyping.',
        ],
      },
      {
        id: 'domestic-vs-export',
        heading: 'Domestic INR vs Foreign Export Invoices',
        paragraphs: [
          'Domestic projects are billed in INR with applicable GST once registered (CGST + SGST for intra-state clients, IGST for inter-state clients).',
          'Export of services billed in USD, EUR, GBP, AUD, or CAD generally uses zero-rated treatment when conditions such as an active Letter of Undertaking (LUT) are met. Keep remittance proofs (like FIRC/FIRA) and confirm specifics with your Chartered Accountant.',
        ],
      },
      {
        id: 'track-time',
        heading: 'Track Billable Hours Even on Fixed Projects',
        paragraphs: [
          'Logging actual hours reveals your true effective hourly rate so you can price your next retainer or fixed-scope quote with confidence.',
        ],
        callout: 'Example: A ₹60,000 website project that takes 30 hours earns ₹2,000/hour. If scope creep stretches it to 60 hours, your effective rate drops to ₹1,000/hour — clear data for pricing your next quote.',
      },
      {
        id: 'tax-reserves',
        heading: 'Build Simple Tax & GST Reserves',
        paragraphs: [
          'The biggest cash-flow surprise for new freelancers is spending tax money as personal income. Keep GST collected strictly separate from your operating profit, and regularly set aside a portion of each paid invoice for advance income tax.',
          'Maintain clean records of software subscriptions, laptop depreciation, internet, and contractor fees so your CA has complete figures during quarterly or annual tax review.',
        ],
        bullets: [
          'Never treat GST collected on invoices as spendable revenue.',
          'Track TDS deducted by Indian clients separately so it matches your Form 26AS.',
          'Keep a dedicated folder or backup export of all FY invoices, quotes, and expense bills.',
        ],
      },
    ],
  },
  {
    slug: 'profit-margin-vs-markup-explained',
    category: 'Profit & Pricing',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Profit Margin vs Markup: Calculations Every Business Owner Must Know',
    seoTitle: 'Profit Margin vs Markup Explained',
    summary: 'Stop underpricing products and services. Learn the exact difference between gross margin, markup percentage, and GST impact.',
    relatedTools: [
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
      { label: 'GST Calculator', href: '#/tools/gst-calculator' },
      { label: 'Quotation Generator', href: '#/tools/quotation-generator' },
    ],
    relatedArticles: [
      'business-expense-tracking-guide',
      'inventory-management-fundamentals',
      'freelancer-finances-india',
    ],
    sections: [
      {
        id: 'core-formulas',
        heading: 'The Two Formulas Side by Side',
        paragraphs: [
          'Profit Margin and Markup use the exact same gross profit in rupees — they simply divide it by a different base number. Margin compares profit to Selling Price; Markup compares profit to Cost Price.',
          'Profit Margin (%) = (Selling Price − Cost) ÷ Selling Price × 100. Markup (%) = (Selling Price − Cost) ÷ Cost × 100.',
        ],
        callout: 'Example: You buy an item for ₹800 and sell it for ₹1,000 (before GST). Your profit is ₹200. Your Markup is 25% (₹200 ÷ ₹800), while your Profit Margin is 20% (₹200 ÷ ₹1,000).',
      },
      {
        id: 'common-conversions',
        heading: 'Quick Reference: Common Markup vs Margin Pairs',
        paragraphs: [
          'Confusing a 30% markup for a 30% margin is one of the most common pricing mistakes in retail and freelancing. Notice how margin is always lower than markup:',
        ],
        bullets: [
          'Cost ₹1,000 → Sell ₹1,200: 20% markup = 16.7% gross margin',
          'Cost ₹1,000 → Sell ₹1,250: 25% markup = 20.0% gross margin',
          'Cost ₹1,000 → Sell ₹1,500: 50% markup = 33.3% gross margin',
          'Cost ₹1,000 → Sell ₹2,000: 100% markup = 50.0% gross margin',
        ],
      },
      {
        id: 'gst-is-not-profit',
        heading: 'Never Count GST Collected as Profit',
        paragraphs: [
          'GST collected on sales is held on behalf of the government, not revenue. Always calculate profit margin using your taxable (ex-GST) selling price minus your ex-GST landed cost (including freight and packaging).',
          'If you price from an MRP or GST-inclusive tag, divide by (1 + rate/100) first before checking your margin.',
        ],
      },
      {
        id: 'discount-impact',
        heading: 'Watch How Discounts Shrink Margin',
        paragraphs: [
          'A 10% discount on selling price does not reduce your margin by 10% — it comes 100% out of your profit. On a product with a 25% margin (₹250 profit on ₹1,000), a 10% discount (₹100 off) cuts your actual gross profit by 40% (down to ₹150).',
        ],
      },
    ],
  },
  {
    slug: 'inventory-management-fundamentals',
    category: 'Inventory',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Inventory Management Fundamentals for Retail Shops & Traders',
    seoTitle: 'Inventory Management Basics for Shops',
    summary: 'Prevent stockouts and dead stock with SKUs, reorder thresholds, movement logs, and accurate stock valuation.',
    relatedTools: [
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
      { label: 'Credit Note Generator', href: '#/tools/credit-note-generator' },
      { label: 'Debit Note Generator', href: '#/tools/debit-note-generator' },
    ],
    relatedArticles: [
      'profit-margin-vs-markup-explained',
      'business-expense-tracking-guide',
      'how-to-prepare-a-gst-invoice',
    ],
    sections: [
      {
        id: 'sku-discipline',
        heading: 'Separate Physical Products from Services',
        paragraphs: [
          'Assign short, consistent SKUs (Stock Keeping Units) to physical goods so every sale deducts stock automatically. Keep service lines — such as installation, repair labor, or delivery charges — marked as non-inventory items so they never create false negative stock counts.',
        ],
        callout: 'Simple SKU pattern: CATEGORY-BRAND-SIZE (for example, CAB-USB-1M for a 1-meter USB cable). Avoid spaces and keep codes short enough for 80mm thermal POS receipts.',
      },
      {
        id: 'reorder-points',
        heading: 'Set Practical Low-Stock Alerts',
        paragraphs: [
          'Set each product’s minimum stock level slightly above average sales during supplier delivery lead time. For example, if you sell 5 units per day and restocking takes 4 days, a low-stock alert around 25 units gives you buffer before best-sellers run dry.',
        ],
      },
      {
        id: 'stock-register-and-returns',
        heading: 'Keep a Simple Stock Movement Log (Including Returns)',
        paragraphs: [
          'Whenever goods move, record why so your physical shelf count matches your register:',
        ],
        bullets: [
          'Opening stock / purchase bill received (increases available quantity)',
          'Sales invoice issued (reduces available quantity)',
          'Customer return with linked Credit Note (restores sellable units or logs damaged stock)',
          'Supplier adjustment or damage write-off (keeps valuation honest)',
        ],
      },
      {
        id: 'valuation',
        heading: 'Track Inventory Valuation at Purchase Cost',
        paragraphs: [
          'Valuing stock on hand at purchase cost rather than selling price prevents overstating business assets and gives a realistic picture of how much cash is tied up on your shelves.',
          'Review slow-moving items once a month — clearing dead stock with modest discounts frees cash for fast-moving products.',
        ],
      },
    ],
  },
];

function getArticleBySlug(slug) {
  return BUSINESS_SCHOOL_ARTICLES.find((a) => a.slug === slug) || null;
}

Object.defineProperty(__exp, "getArticleBySlug", { get: () => getArticleBySlug, enumerable: true });
Object.defineProperty(__exp, "BUSINESS_SCHOOL_ARTICLES", { get: () => BUSINESS_SCHOOL_ARTICLES, enumerable: true });

  };
  __mods["src/views/assistant.js"] = function(__exp, __req) {
const { answerBusinessQuestion, QUICK_QUESTIONS } = __req("src/lib/assistant.js");
const { esc } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
let messages = [];

function renderAssistantView(state) {
  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">AI Business Assistant</h1>
          <p class="bc-page-sub">Ask questions about your revenue, profit, overdue invoices, GST payable, TDS receivable, stock, and expenses — computed live from your local data.</p>
        </div>
        <div class="bc-head-actions">
          ${messages.length ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="ai-clear">Clear Chat</button>` : ''}
        </div>
      </div>

      <div class="bc-banner-info">
        ${icon('shield', 16)}
        <span><strong>100% Local & Private:</strong> Answers are generated by deterministic math directly on your browser's workspace data — no external LLM API is called, zero financial records leave your device, and no numbers are invented.</span>
      </div>

      <div class="bc-card bc-ai-card">
        <div class="bc-ai-chips">
          ${QUICK_QUESTIONS.map((q) => `<button type="button" class="bc-pill" data-ai-q="${esc(q)}">${esc(q)}</button>`).join('')}
        </div>

        <div class="bc-ai-log" id="ai-log">
          ${
            messages.length
              ? messages
                  .map((m) =>
                    m.role === 'user'
                      ? `<div class="bc-ai-msg bc-ai-user"><div class="bc-ai-bubble">${esc(m.text)}</div></div>`
                      : `<div class="bc-ai-msg bc-ai-bot">
                          <div class="bc-ai-avatar">${icon('bot', 16)}</div>
                          <div class="bc-ai-bubble">
                            <div class="bc-ai-title">${esc(m.res.title)}</div>
                            <div class="bc-ai-text">${esc(m.res.answer)}</div>
                            <div class="bc-ai-meta">
                              <span><strong>Range:</strong> ${esc(m.res.range)}</span>
                              <span><strong>Formula:</strong> ${esc(m.res.formula)}</span>
                            </div>
                            ${
                              m.res.links?.length
                                ? `<div class="bc-ai-links">${m.res.links.map((l) => `<a href="${esc(l.href)}" class="bc-btn bc-btn-ghost bc-btn-sm">${esc(l.label)} →</a>`).join('')}</div>`
                                : ''
                            }
                          </div>
                        </div>`,
                  )
                  .join('')
              : `<div class="bc-empty">
                  <p>Click any suggested question above or type your own below to inspect <strong>${esc(state.business.name || 'your business')}</strong>.</p>
                </div>`
          }
        </div>

        <form class="bc-ai-form" id="ai-form">
          <input type="text" id="ai-input" class="bc-input" placeholder="e.g. Which customers owe me money? or What is my net profit?" required />
          <button type="submit" class="bc-btn bc-btn-primary">${icon('bot', 15)} Ask</button>
        </form>
      </div>
    </div>`;
}

function bindAssistantEvents(root, ctx) {
  const ask = (text) => {
    const q = String(text || '').trim();
    if (!q) return;
    const res = answerBusinessQuestion(q, ctx.getState());
    messages.push({ role: 'user', text: q });
    messages.push({ role: 'bot', res });
    if (messages.length > 40) messages = messages.slice(-40);
    ctx.rerender();
    const log = document.getElementById('ai-log');
    if (log) log.scrollTop = log.scrollHeight;
  };

  root.querySelectorAll('[data-ai-q]').forEach((btn) =>
    btn.addEventListener('click', () => ask(btn.dataset.aiQ)),
  );
  root.querySelector('#ai-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const inp = root.querySelector('#ai-input');
    if (inp?.value) ask(inp.value);
  });
  root.querySelector('[data-action="ai-clear"]')?.addEventListener('click', () => {
    messages = [];
    ctx.rerender();
  });
}

Object.defineProperty(__exp, "renderAssistantView", { get: () => renderAssistantView, enumerable: true });
Object.defineProperty(__exp, "bindAssistantEvents", { get: () => bindAssistantEvents, enumerable: true });

  };
  __mods["src/lib/assistant.js"] = function(__exp, __req) {
const { computeDocumentTotals, formatMoney, getEffectiveStatus, getIndianFY, monthKey, round2, todayIso } = __req("src/lib/format.js");
/**
 * Privacy-first, 100% local deterministic AI Business Assistant.
 * Computes exact figures directly from the active business workspace —
 * never hallucinates numbers, never sends financial records to external servers,
 * and always discloses the date range, formula, and matching record links.
 */

const QUICK_QUESTIONS = [
  'How much revenue did I generate this month?',
  'What is my net profit?',
  'Which invoices are overdue?',
  'Which customers owe me money?',
  'How much GST have I collected?',
  'Which products sell the most?',
  'What are my biggest expenses?',
  'Compare this month to last month',
  'What is my TDS receivable?',
  'Are any items low in stock?',
];

function prevMonthKey(refIso = todayIso()) {
  const [y, m] = refIso.slice(0, 7).split('-').map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function answerBusinessQuestion(question, state) {
  const q = String(question || '').trim().toLowerCase();
  const cur = state.business?.defaultCurrency || 'INR';
  const today = todayIso();
  const curM = monthKey(today);
  const lastM = prevMonthKey(today);
  const curFy = getIndianFY(today);

  const validInvoices = (state.documents || []).filter(
    (d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur,
  );
  const creditNotes = (state.documents || []).filter(
    (d) => d.type === 'credit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur,
  );
  const debitNotes = (state.documents || []).filter(
    (d) => d.type === 'debit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur,
  );
  const expenses = (state.expenses || []).filter((e) => (e.currency || cur) === cur);
  const purchases = (state.purchases || []).filter((p) => (p.currency || cur) === cur);
  const clientsMap = new Map((state.clients || []).map((c) => [c.id, c]));

  const invoiceTotals = validInvoices.map((d) => ({ doc: d, t: computeDocumentTotals(d), st: getEffectiveStatus(d) }));
  const cnTotal = round2(creditNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0));
  const dnTotal = round2(debitNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0));

  const sumCashForMonth = (mk) => {
    let sum = 0;
    for (const { doc, t } of invoiceTotals) {
      for (const p of doc.payments || []) {
        if (monthKey(p.date) === mk) sum += Number(p.amount || 0);
      }
      if (!doc.payments?.length && doc.status === 'paid' && monthKey(doc.issueDate) === mk) sum += t.total;
    }
    return round2(sum);
  };

  const sumTotalCash = () =>
    round2(
      invoiceTotals.reduce((s, { doc, t }) => {
        if (doc.payments?.length) return s + t.netCashPaid;
        if (doc.status === 'paid') return s + t.total;
        return s;
      }, 0),
    );

  const sumBilledForMonth = (mk) =>
    round2(invoiceTotals.filter((x) => monthKey(x.doc.issueDate) === mk).reduce((s, x) => s + x.t.total, 0));

  // 1. Overdue
  if (q.includes('overdue') || q.includes('late') || q.includes('follow up') || q.includes('followup')) {
    const overdue = invoiceTotals.filter((x) => x.st === 'overdue').sort((a, b) => b.t.balanceDue - a.t.balanceDue);
    const total = round2(overdue.reduce((s, x) => s + x.t.balanceDue, 0));
    if (!overdue.length) {
      return {
        title: 'No overdue invoices right now',
        answer: `Great news — there are 0 overdue ${cur} invoices as of ${today}.`,
        range: `As of ${today}`,
        formula: 'Non-void invoices where status ≠ paid/draft and dueDate < today',
        links: [{ label: 'View Invoices', href: '#/documents' }],
      };
    }
    return {
      title: `${overdue.length} overdue invoice(s) totaling ${formatMoney(total, cur)}`,
      answer: overdue
        .slice(0, 6)
        .map((x) => `• ${x.doc.number} (${clientsMap.get(x.doc.clientId)?.name || x.doc.clientSnapshot?.name || 'Client'}) — ${formatMoney(x.t.balanceDue, cur)} due ${x.doc.dueDate}`)
        .join('\n'),
      range: `As of ${today}`,
      formula: 'Sum of balanceDue for non-void invoices with dueDate < today',
      links: overdue.slice(0, 5).map((x) => ({ label: `Open ${x.doc.number}`, href: `#/builder?id=${encodeURIComponent(x.doc.id)}` })),
    };
  }

  // 2. Who owes money / Outstanding
  if (q.includes('owe') || q.includes('outstanding') || q.includes('pending') || (q.includes('receivable') && !q.includes('tds'))) {
    const byClient = new Map();
    for (const x of invoiceTotals) {
      if (x.t.balanceDue > 0 && x.st !== 'draft') {
        const name = clientsMap.get(x.doc.clientId)?.name || x.doc.clientSnapshot?.name || 'Unassigned Client';
        byClient.set(name, round2((byClient.get(name) || 0) + x.t.balanceDue));
      }
    }
    const list = [...byClient.entries()].sort((a, b) => b[1] - a[1]);
    const total = round2(list.reduce((s, [, v]) => s + v, 0));
    return {
      title: list.length ? `Outstanding receivables: ${formatMoney(total, cur)}` : 'All issued invoices are paid!',
      answer: list.length
        ? list.slice(0, 8).map(([n, v]) => `• ${n}: ${formatMoney(v, cur)}`).join('\n')
        : 'No unpaid sent/partial/overdue balances found.',
      range: `All time (${cur})`,
      formula: 'Sum of (total − cash paid − TDS deducted) across non-draft, non-void invoices',
      links: [{ label: 'Customers CRM', href: '#/clients' }, { label: 'Payments Ledger', href: '#/payments' }],
    };
  }

  // 3. TDS Receivable
  if (q.includes('tds')) {
    const tds = round2(invoiceTotals.reduce((s, x) => s + x.t.tdsTotal, 0));
    const cash = sumTotalCash();
    return {
      title: `TDS Receivable: ${formatMoney(tds, cur)}`,
      answer: `Across your ${cur} invoices, you recorded ${formatMoney(cash, cur)} in net cash received and ${formatMoney(tds, cur)} deducted as TDS (claimable against Form 26AS / AIS).`,
      range: `All time (${cur})`,
      formula: 'Sum of payments[].tdsAmount across non-void invoices',
      links: [{ label: 'Open Payments Ledger', href: '#/payments' }],
    };
  }

  // 4. Low stock / inventory
  if (q.includes('stock') || q.includes('inventory')) {
    const products = (state.catalog || []).filter((i) => i.itemType === 'product');
    const low = products.filter((p) => Number(p.stockQty || 0) <= Number(p.minStock || 0));
    const val = round2(products.filter((p) => (p.currency || cur) === cur).reduce((s, p) => s + Number(p.stockQty || 0) * Number(p.purchasePrice || p.rate || 0), 0));
    return {
      title: low.length ? `${low.length} product(s) at or below min stock` : `All ${products.length} tracked products are stocked`,
      answer: low.length
        ? low.slice(0, 8).map((p) => `• ${p.name}: ${p.stockQty || 0} ${p.unit || 'pcs'} left (min ${p.minStock || 0})`).join('\n')
        : `Total estimated inventory valuation (${cur}): ${formatMoney(val, cur)}.`,
      range: `Current snapshot`,
      formula: 'Products where stockQty ≤ minStock; valuation = Σ(stockQty × purchasePrice || rate)',
      links: [{ label: 'Products & Inventory', href: '#/catalog' }],
    };
  }

  // 5. GST collected / tax (excludes RCM where recipient pays GST directly)
  if (q.includes('gst') || q.includes('tax') || q.includes('gstr')) {
    const nonRcm = invoiceTotals.filter((x) => !x.t.rcm);
    const rcmTax = round2(invoiceTotals.filter((x) => x.t.rcm).reduce((s, x) => s + x.t.taxTotal, 0));
    const cgst = round2(nonRcm.reduce((s, x) => s + x.t.cgst, 0));
    const sgst = round2(nonRcm.reduce((s, x) => s + x.t.sgst, 0));
    const igst = round2(nonRcm.reduce((s, x) => s + x.t.igst, 0));
    const cnTax = round2(creditNotes.map(computeDocumentTotals).filter((t) => !t.rcm).reduce((s, t) => s + t.taxTotal, 0));
    const dnTax = round2(debitNotes.map(computeDocumentTotals).filter((t) => !t.rcm).reduce((s, t) => s + t.taxTotal, 0));
    const itc = round2(purchases.reduce((s, p) => s + Number(p.taxAmount || 0), 0));
    const netOut = round2(cgst + sgst + igst - cnTax + dnTax);
    const estPayable = round2(Math.max(0, netOut - itc));
    return {
      title: `Output GST: ${formatMoney(netOut, cur)} · Est. Net Payable: ${formatMoney(estPayable, cur)}`,
      answer: `• CGST: ${formatMoney(cgst, cur)}\n• SGST: ${formatMoney(sgst, cur)}\n• IGST: ${formatMoney(igst, cur)}\n• Credit/Debit Note Adj.: ${formatMoney(dnTax - cnTax, cur)}${rcmTax > 0 ? `\n• RCM Tax (paid by recipient, excl.): ${formatMoney(rcmTax, cur)}` : ''}\n• Input Tax Credit (Purchases): ${formatMoney(itc, cur)}\n\nNote: Prepare & verify with your CA before filing on gst.gov.in.`,
      range: `All non-void ${cur} invoices & notes`,
      formula: '(Outward non-RCM GST − Credit Note GST + Debit Note GST) − Purchase Input GST',
      links: [{ label: 'Open GST & Tax Center', href: '#/gst-report' }],
    };
  }

  // 6. Best-selling products / services
  if (q.includes('product') || q.includes('service') || q.includes('best') || q.includes('top item') || q.includes('sell')) {
    const map = new Map();
    for (const { t } of invoiceTotals) {
      for (const it of t.items) {
        const key = (it.description || 'Untitled Item').trim();
        const prev = map.get(key) || { qty: 0, revenue: 0 };
        prev.qty = round2(prev.qty + Number(it.qty || 0));
        prev.revenue = round2(prev.revenue + Number(it.net || 0));
        map.set(key, prev);
      }
    }
    const sorted = [...map.entries()].sort((a, b) => b[1].revenue - a[1].revenue);
    return {
      title: sorted.length ? `Top item: ${sorted[0][0]}` : 'No line-item sales yet',
      answer: sorted.length
        ? sorted.slice(0, 6).map(([name, v]) => `• ${name} — ${formatMoney(v.revenue, cur)} (${v.qty} sold)`).join('\n')
        : 'Create and save invoices to track best-selling products and services.',
      range: `All non-void ${cur} invoices`,
      formula: 'Sum of net pre-tax line totals grouped by item description',
      links: [{ label: 'Reports & Analytics', href: '#/reports' }],
    };
  }

  // 7. Biggest expenses
  if (q.includes('expense') || q.includes('spend') || q.includes('cost')) {
    const byCat = new Map();
    for (const e of expenses) {
      byCat.set(e.category || 'Other', round2((byCat.get(e.category || 'Other') || 0) + Number(e.amount || 0)));
    }
    const list = [...byCat.entries()].sort((a, b) => b[1] - a[1]);
    const expTotal = round2(expenses.reduce((s, e) => s + Number(e.amount || 0), 0));
    const purTotal = round2(purchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
    return {
      title: `Total expenses: ${formatMoney(expTotal, cur)} (+ ${formatMoney(purTotal, cur)} purchases)`,
      answer: list.length
        ? list.slice(0, 6).map(([c, v]) => `• ${c}: ${formatMoney(v, cur)}`).join('\n')
        : 'No expenses recorded yet.',
      range: `All time (${cur})`,
      formula: 'Expenses grouped by category (supplier purchases tracked separately)',
      links: [{ label: 'Expenses Ledger', href: '#/expenses' }, { label: 'Suppliers & Purchases', href: '#/suppliers' }],
    };
  }

  // 8. Compare this month vs last month
  if (q.includes('compare') || q.includes('last month') || q.includes('growth') || q.includes('trend')) {
    const thisCash = sumCashForMonth(curM);
    const lastCash = sumCashForMonth(lastM);
    const thisBill = sumBilledForMonth(curM);
    const lastBill = sumBilledForMonth(lastM);
    const diff = round2(thisCash - lastCash);
    const pct = lastCash > 0 ? `${diff >= 0 ? '+' : ''}${Math.round((diff / lastCash) * 100)}%` : 'N/A (no prior month cash)';
    return {
      title: `Cash Collected: ${curM} vs ${lastM}`,
      answer: `• ${curM}: ${formatMoney(thisCash, cur)} collected (${formatMoney(thisBill, cur)} billed)\n• ${lastM}: ${formatMoney(lastCash, cur)} collected (${formatMoney(lastBill, cur)} billed)\n• Change: ${formatMoney(diff, cur)} (${pct})`,
      range: `${lastM} to ${curM}`,
      formula: 'Sum of payment amounts recorded in each YYYY-MM month',
      links: [{ label: 'Dashboard', href: '#/dashboard' }, { label: 'Reports & Analytics', href: '#/reports' }],
    };
  }

  // 9. Net Profit
  if (q.includes('profit') || q.includes('margin') || q.includes('p&l')) {
    const collected = sumTotalCash();
    const tds = round2(invoiceTotals.reduce((s, x) => s + x.t.tdsTotal, 0));
    const billed = round2(invoiceTotals.reduce((s, x) => s + x.t.total, 0) - cnTotal + dnTotal);
    const exp = round2(expenses.reduce((s, e) => s + Number(e.amount || 0), 0));
    const pur = round2(purchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
    const cashProfit = round2(collected - exp - pur);
    const accrualProfit = round2(billed - exp - pur);
    return {
      title: `Cash Net Profit: ${formatMoney(cashProfit, cur)}`,
      answer: `• Cash Collected: ${formatMoney(collected, cur)} (TDS withheld: ${formatMoney(tds, cur)})\n• Net Billed (after CN/DN): ${formatMoney(billed, cur)}\n• Expenses: ${formatMoney(exp, cur)} · Purchases: ${formatMoney(pur, cur)}\n• Cash Profit: ${formatMoney(cashProfit, cur)}\n• Accrual Profit (billed basis): ${formatMoney(accrualProfit, cur)}`,
      range: `All time (${cur})`,
      formula: 'Cash Profit = Cash Collected − Expenses − Purchases',
      links: [{ label: 'Profit & Loss Report', href: '#/reports' }, { label: 'Expenses', href: '#/expenses' }],
    };
  }

  // 10. Default / Revenue
  const thisMonthBilled = sumBilledForMonth(curM);
  const thisMonthCash = sumCashForMonth(curM);
  const totalBilled = round2(invoiceTotals.reduce((s, x) => s + x.t.total, 0) - cnTotal + dnTotal);
  const totalCash = sumTotalCash();
  return {
    title: `This month (${curM}): ${formatMoney(thisMonthCash, cur)} collected · ${formatMoney(thisMonthBilled, cur)} billed`,
    answer: `All-time (${curFy} included): ${formatMoney(totalCash, cur)} net cash received across ${invoiceTotals.length} non-void invoice(s) (${formatMoney(totalBilled, cur)} net billed after Credit/Debit Notes).\n\nAsk me about overdue invoices, profit, GST payable, top products, biggest expenses, TDS receivable, low stock, or month-over-month comparison!`,
    range: `Month ${curM} / All time`,
    formula: 'Payments matched by payment date for cash; invoices matched by issueDate for billed',
    links: [{ label: 'Dashboard', href: '#/dashboard' }, { label: 'Reports', href: '#/reports' }],
  };
}

Object.defineProperty(__exp, "answerBusinessQuestion", { get: () => answerBusinessQuestion, enumerable: true });
Object.defineProperty(__exp, "QUICK_QUESTIONS", { get: () => QUICK_QUESTIONS, enumerable: true });

  };
  __mods["src/views/auth.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { clearPendingOtp, createOrOpenLocalProfile, getAuthMode, getCurrentUser, isEmailOtpConfigured, isFirebaseConfigured, listLocalAccounts, needsEmailVerification, refreshEmailVerification, sendPasswordReset, sendSignupOtpCode, sendVerificationEmail, signInWithEmail, signInWithGoogle, signOut, signUpWithEmail, verifySignupOtpCode } = __req("src/lib/auth.js");
const { esc } = __req("src/lib/format.js");
const { googleIcon, icon } = __req("src/lib/icons.js");
let authTab = 'signup'; // 'signup' | 'signin'
let showPass = false;
let errorMsg = '';
let infoMsg = '';
let showLocalGoogleForm = false;
let resendCooldownUntil = 0;
let pendingSignup = null; // { name, email, password }
let draftName = '';
let draftEmail = '';

function renderAuthView(params) {
  const mode = getAuthMode();
  const firebaseReady = isFirebaseConfigured();
  const next = params?.get('next') || '/setup';
  const existingAccounts = mode === 'local' ? listLocalAccounts() : [];
  const isDark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
  const currentUser = getCurrentUser();
  const waitingVerification = needsEmailVerification(currentUser);
  const cooldownLeft = Math.max(0, Math.ceil((resendCooldownUntil - Date.now()) / 1000));

  const rightCardHtml = pendingSignup
    ? `
        <div class="bc-auth-card bc-verify-gate">
          <div class="bc-verify-gate-icon">${icon('mail', 26)}</div>
          <div class="bc-auth-head" style="text-align:center;">
            <h2>Enter verification code</h2>
            <p style="margin-bottom:12px;">We sent a 6-digit verification code to confirm your email before creating your account.</p>
          </div>

          <div class="bc-verify-email-pill">${esc(pendingSignup.email)}</div>

          ${errorMsg ? `<div class="bc-auth-alert bc-auth-error" role="alert">${icon('alert', 15)} <span>${esc(errorMsg)}</span></div>` : ''}
          ${infoMsg ? `<div class="bc-auth-alert bc-auth-info" role="status">${icon('checkCircle', 15)} <span>${esc(infoMsg)}</span></div>` : ''}

          <form id="auth-otp-form" class="bc-form-stack" style="gap:12px;margin-top:8px;">
            <div class="bc-otp-row" role="group" aria-label="6-digit verification code">
              ${[0, 1, 2, 3, 4, 5]
                .map(
                  (i) =>
                    `<input type="text" inputmode="numeric" maxlength="1" pattern="[0-9]" class="bc-otp-box" data-otp-idx="${i}" aria-label="Digit ${i + 1}" ${i === 0 ? 'autocomplete="one-time-code"' : 'autocomplete="off"'} />`,
                )
                .join('')}
            </div>
            <div class="bc-otp-meta">Code expires in 10 minutes. Check Spam / Promotions if not in Inbox.</div>
            <button type="submit" class="bc-btn bc-btn-primary bc-btn-block bc-auth-submit" id="auth-otp-verify-btn">
              ${icon('checkCircle', 16)} Verify &amp; Create Account
            </button>
          </form>

          <div class="bc-form-stack" style="gap:8px;margin-top:10px;">
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="auth-otp-resend-btn" ${cooldownLeft > 0 ? 'disabled' : ''}>
              ${icon('send', 15)} ${cooldownLeft > 0 ? `Resend code in ${cooldownLeft}s` : 'Resend 6-digit code'}
            </button>
            <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" id="auth-otp-back-btn">
              ${icon('arrowLeft', 15)} Edit details / Change email
            </button>
          </div>
        </div>`
    : waitingVerification
    ? `
        <div class="bc-auth-card bc-verify-gate">
          <div class="bc-verify-gate-icon">${icon('mail', 26)}</div>
          <div class="bc-auth-head" style="text-align:center;">
            <h2>Verify your email first</h2>
            <p style="margin-bottom:14px;">To prevent fake signups and misuse, please verify your email address before opening BillCraft.</p>
          </div>

          <div class="bc-verify-email-pill">${esc(currentUser.email)}</div>

          <ol class="bc-verify-steps">
            <li>Open the verification email sent from Firebase Auth to your inbox (check <strong>Spam / Promotions</strong> too).</li>
            <li>Click the secure verification link inside that email.</li>
            <li>Come back here and press <strong>I've verified my email</strong>.</li>
          </ol>

          ${errorMsg ? `<div class="bc-auth-alert bc-auth-error" role="alert">${icon('alert', 15)} <span>${esc(errorMsg)}</span></div>` : ''}
          ${infoMsg ? `<div class="bc-auth-alert bc-auth-info" role="status">${icon('checkCircle', 15)} <span>${esc(infoMsg)}</span></div>` : ''}

          <div class="bc-form-stack" style="gap:10px;margin-top:16px;">
            <button type="button" class="bc-btn bc-btn-primary bc-btn-block bc-auth-submit" id="auth-check-verified-btn">
              ${icon('checkCircle', 16)} I've verified my email
            </button>
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="auth-resend-verify-btn" ${cooldownLeft > 0 ? 'disabled' : ''}>
              ${icon('send', 15)} ${cooldownLeft > 0 ? `Resend link in ${cooldownLeft}s` : 'Resend verification email'}
            </button>
            <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" id="auth-switch-email-btn">
              ${icon('logout', 15)} Use a different email / Sign out
            </button>
          </div>
        </div>`
    : `
        <div class="bc-auth-card">
          <div class="bc-auth-head">
            <h2>${authTab === 'signup' ? 'Create your free profile' : 'Welcome back'}</h2>
            <p>${authTab === 'signup' ? (isEmailOtpConfigured() ? 'Fill in your details — we will email you a 6-digit verification code.' : 'Next step: verify your email, then enter your company & GST details.') : 'Sign in to access your saved invoices, clients, and GST reports.'}</p>
          </div>

          <button type="button" class="bc-google-btn" id="auth-google-btn">
            ${googleIcon(18)}
            <span>${authTab === 'signup' ? 'Create profile with Google' : 'Continue with Google'}</span>
          </button>

          ${
            !firebaseReady && showLocalGoogleForm
              ? `<form class="bc-local-google-box" id="local-google-form">
                  <div class="bc-text-xs bc-warn-note">
                    ${icon('alert', 13)} Live Google OAuth is not connected yet (add Firebase keys in <code>src/config/pricing.js</code>, see <code>AUTH_SETUP.md</code>). Create a <strong>local offline profile</strong> below to test the exact profile &amp; wizard flow now:
                  </div>
                  <label class="bc-field"><span>Full Name *</span><input type="text" name="name" class="bc-input" required placeholder="e.g. Rohan Sharma" /></label>
                  <label class="bc-field"><span>Email *</span><input type="email" name="email" class="bc-input" required placeholder="you@gmail.com" /></label>
                  <button type="submit" class="bc-btn bc-btn-primary bc-btn-block">Create Local Profile &amp; Continue</button>
                </form>`
              : ''
          }

          <div class="bc-divider"><span>or use email &amp; password</span></div>

          <div class="bc-seg bc-seg-full" style="margin-bottom:16px;" role="tablist" aria-label="Account mode">
            <button type="button" role="tab" aria-selected="${authTab === 'signup'}" class="bc-seg-btn ${authTab === 'signup' ? 'active' : ''}" data-auth-tab="signup">Create Account</button>
            <button type="button" role="tab" aria-selected="${authTab === 'signin'}" class="bc-seg-btn ${authTab === 'signin' ? 'active' : ''}" data-auth-tab="signin">Sign In</button>
          </div>

          ${errorMsg ? `<div class="bc-auth-alert bc-auth-error" role="alert">${icon('alert', 15)} <span>${esc(errorMsg)}</span></div>` : ''}
          ${infoMsg ? `<div class="bc-auth-alert bc-auth-info" role="status">${icon('checkCircle', 15)} <span>${esc(infoMsg)}</span></div>` : ''}

          <form class="bc-form-stack" id="auth-email-form" data-next="${esc(next)}">
            ${
              authTab === 'signup'
                ? `<label class="bc-field">
                    <span>Your Full Name *</span>
                    <input type="text" name="name" class="bc-input" required placeholder="e.g. Priya Verma" value="${esc(draftName)}" autocomplete="name" />
                  </label>`
                : ''
            }
            <label class="bc-field">
              <span>Email Address *</span>
              <input type="email" name="email" class="bc-input" required placeholder="you@company.com" value="${esc(draftEmail)}" autocomplete="email" />
            </label>
            <label class="bc-field">
              <span>Password *</span>
              <div class="bc-pass-wrap">
                <input type="${showPass ? 'text' : 'password'}" name="password" class="bc-input" required minlength="6" placeholder="${authTab === 'signup' ? 'Min 6 characters' : 'Enter password'}" autocomplete="${authTab === 'signup' ? 'new-password' : 'current-password'}" />
                <button type="button" class="bc-pass-eye" id="toggle-pass-btn" aria-label="${showPass ? 'Hide' : 'Show'} password">${icon(showPass ? 'eyeOff' : 'eye', 17)}</button>
              </div>
            </label>
            ${
              authTab === 'signin'
                ? `<div class="bc-right"><button type="button" class="bc-link-btn bc-text-xs" id="forgot-pass-btn">Forgot password?</button></div>`
                : ''
            }
            <button type="submit" class="bc-btn bc-btn-primary bc-btn-block bc-auth-submit">
              ${authTab === 'signup' ? (isEmailOtpConfigured() ? 'Send 6-Digit Verification Code' : 'Create Account & Setup Business') : 'Sign In'} ${icon('arrowRight', 16)}
            </button>
          </form>

          <div class="bc-auth-card-foot">
            Your business data belongs to you. <a href="#/privacy">Privacy</a> · <a href="#/terms">Terms</a> · <a href="#/contact">Contact</a>.
          </div>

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
        </div>`;

  return `
    <div class="bc-auth-page">
      <div class="bc-auth-left">
        <a href="#/" class="bc-brand bc-auth-brand" aria-label="BillCraft Home">
          <span class="bc-nav-brand-icon">${icon('logo', 36)}</span>
          <span class="bc-brand-wordmark">
            <strong>Bill<span class="bc-wm-craft">Craft</span></strong>
            <small>Business Workspace</small>
          </span>
        </a>

        <div class="bc-auth-pitch">
          <span class="bc-auth-kicker">${icon('sparkle', 14)} 100% Free · INR &amp; India GST Ready</span>
          <h1>Create GST invoices your clients trust &amp; pay fast.</h1>
          <p>Sign in once, verify your email, complete our 60-second GST setup, and start generating clean A4, A5, and 80mm PDFs with scannable UPI QR codes.</p>
          <ul class="bc-auth-checks">
            <li>${icon('checkCircle', 17)} <span>Auto CGST + SGST vs IGST based on client state</span></li>
            <li>${icon('checkCircle', 17)} <span>Live Mod-36 GSTIN validation &amp; HSN/SAC codes</span></li>
            <li>${icon('checkCircle', 17)} <span>Scannable UPI QR &amp; WhatsApp payment reminders</span></li>
            <li>${icon('checkCircle', 17)} <span>GSTR-1 JSON, inventory tracking &amp; P&amp;L reports</span></li>
          </ul>
          <div class="bc-auth-stats" aria-label="Key product highlights">
            <div class="bc-auth-stat">
              <strong>₹0</strong>
              <span>Core features free</span>
            </div>
            <div class="bc-auth-stat">
              <strong>No marks</strong>
              <span>Zero watermarks</span>
            </div>
            <div class="bc-auth-stat">
              <strong>60 sec</strong>
              <span>Guided GST setup</span>
            </div>
          </div>
        </div>

        <div class="bc-auth-footnote">
          ${icon('shield', 16)}
          <span>${firebaseReady ? 'Secured with Google & Firebase Cloud Auth. Cloud Email/Password accounts require email verification before entering the workspace.' : 'Local mode active: passwords are salted & hashed with Web Crypto PBKDF2-SHA256 inside your browser. Connect Firebase anytime (see AUTH_SETUP.md) for live cloud Google login.'}</span>
        </div>
      </div>

      <div class="bc-auth-right">
        <div class="bc-auth-topbar">
          <a href="#/" class="bc-auth-back">${icon('arrowLeft', 15)} Back to Home</a>
          <button type="button" class="bc-nav-util-btn" id="auth-theme-btn" aria-label="Toggle ${isDark ? 'light' : 'dark'} theme" title="Toggle ${isDark ? 'light' : 'dark'} theme">
            ${icon(isDark ? 'sun' : 'moon', 16)}
          </button>
        </div>
        ${rightCardHtml}
      </div>
    </div>
  `;
}

function bindAuthEvents(root, ctx, params) {
  const next = params?.get('next') || '/setup';

  root.querySelector('#auth-theme-btn')?.addEventListener('click', () => {
    ctx.updateState((s) => {
      s.ui.theme = s.ui.theme === 'dark' ? 'light' : 'dark';
    });
  });

  // Verification gate actions
  root.querySelector('#auth-check-verified-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.classList.add('is-loading');
    const res = await refreshEmailVerification();
    btn.disabled = false;
    btn.classList.remove('is-loading');
    if (res.ok && res.emailVerified) {
      errorMsg = '';
      infoMsg = '';
      ctx.toast(res.message || 'Email verified! Welcome to BillCraft.', 'success');
      ctx.onAuthSuccess(getCurrentUser(), false, next);
      return;
    }
    errorMsg = res.message || 'Email is not verified yet. Please click the link sent to your inbox first.';
    infoMsg = '';
    ctx.rerender();
  });

  root.querySelector('#auth-resend-verify-btn')?.addEventListener('click', async (e) => {
    if (Date.now() < resendCooldownUntil) return;
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await sendVerificationEmail();
    if (res.alreadyVerified) {
      errorMsg = '';
      infoMsg = '';
      ctx.toast('Your email is already verified!', 'success');
      ctx.onAuthSuccess(getCurrentUser(), false, next);
      return;
    }
    if (res.ok) {
      resendCooldownUntil = Date.now() + 60_000;
      infoMsg = res.message || 'Verification email sent! Please check your inbox and spam folder.';
      errorMsg = '';
      setTimeout(() => {
        if (needsEmailVerification()) ctx.rerender();
      }, 61_000);
    } else {
      errorMsg = res.message || 'Could not resend verification email right now.';
      infoMsg = '';
    }
    ctx.rerender();
  });

  // 6-Digit OTP box interactions (auto-advance, backspace, full paste)
  const otpBoxes = Array.from(root.querySelectorAll('.bc-otp-box'));
  if (otpBoxes.length === 6) {
    otpBoxes[0].focus();
    otpBoxes.forEach((box, idx) => {
      box.addEventListener('input', () => {
        const digits = box.value.replace(/\D+/g, '');
        if (!digits) {
          box.value = '';
          box.classList.remove('is-filled');
          return;
        }
        if (digits.length > 1) {
          for (let k = 0; k < 6 && idx + k < 6; k++) {
            const ch = digits[k] || '';
            otpBoxes[idx + k].value = ch;
            otpBoxes[idx + k].classList.toggle('is-filled', Boolean(ch));
          }
          otpBoxes[Math.min(5, idx + digits.length - 1)].focus();
          return;
        }
        box.value = digits[0];
        box.classList.add('is-filled');
        if (idx < 5) otpBoxes[idx + 1].focus();
      });
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !box.value && idx > 0) {
          otpBoxes[idx - 1].focus();
          otpBoxes[idx - 1].value = '';
          otpBoxes[idx - 1].classList.remove('is-filled');
        }
      });
      box.addEventListener('paste', (e) => {
        const pasted = (e.clipboardData?.getData('text') || '').replace(/\D+/g, '').slice(0, 6);
        if (!pasted) return;
        e.preventDefault();
        for (let k = 0; k < 6; k++) {
          const ch = pasted[k] || '';
          otpBoxes[k].value = ch;
          otpBoxes[k].classList.toggle('is-filled', Boolean(ch));
        }
        otpBoxes[Math.min(5, pasted.length - 1)].focus();
      });
    });
  }

  root.querySelector('#auth-otp-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pendingSignup) return;
    const code = otpBoxes.map((b) => b.value.trim()).join('');
    const btn = root.querySelector('#auth-otp-verify-btn');
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-loading');
      btn.textContent = 'Verifying...';
    }
    const check = await verifySignupOtpCode({ email: pendingSignup.email, code });
    if (!check.ok) {
      errorMsg = check.message;
      infoMsg = '';
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('is-loading');
      }
      ctx.rerender();
      return;
    }
    const { name, email, password } = pendingSignup;
    const res = await signUpWithEmail({ name, email, password, otpVerified: true });
    if (!res.ok) {
      errorMsg = res.message;
      infoMsg = '';
      pendingSignup = null;
      ctx.rerender();
      return;
    }
    pendingSignup = null;
    draftName = '';
    draftEmail = '';
    errorMsg = '';
    infoMsg = '';
    resendCooldownUntil = 0;
    trackEvent('registration_completed', { source: 'email_otp' });
    ctx.toast(`Email verified! Welcome to ${APP_CONFIG.brandName}, ${res.user.name}.`, 'success');
    ctx.onAuthSuccess(res.user, true, next);
  });

  root.querySelector('#auth-otp-resend-btn')?.addEventListener('click', async () => {
    if (!pendingSignup || Date.now() < resendCooldownUntil) return;
    const res = await sendSignupOtpCode({ name: pendingSignup.name, email: pendingSignup.email });
    if (res.ok) {
      resendCooldownUntil = Date.now() + 60_000;
      infoMsg = `A fresh 6-digit verification code has been sent to ${pendingSignup.email}.`;
      errorMsg = '';
      setTimeout(() => {
        if (pendingSignup) ctx.rerender();
      }, 61_000);
    } else {
      errorMsg = res.message || 'Could not resend code right now.';
      infoMsg = '';
    }
    ctx.rerender();
  });

  root.querySelector('#auth-otp-back-btn')?.addEventListener('click', () => {
    clearPendingOtp();
    pendingSignup = null;
    errorMsg = '';
    infoMsg = '';
    ctx.rerender();
  });

  root.querySelector('#auth-switch-email-btn')?.addEventListener('click', async () => {
    errorMsg = '';
    infoMsg = '';
    resendCooldownUntil = 0;
    await signOut();
    ctx.toast('Signed out. Enter a different email address.', 'info');
    ctx.rerender();
  });

  root.querySelectorAll('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      authTab = btn.dataset.authTab;
      clearPendingOtp();
      pendingSignup = null;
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
        trackEvent('registration_completed', { source: 'google' });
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
    if (res.isNew) trackEvent('registration_completed', { source: 'local_profile' });
    ctx.toast(`Welcome, ${res.user.name}! (Local profile)`, 'success');
    ctx.onAuthSuccess(res.user, res.isNew, next);
  });

  root.querySelector('#auth-email-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMsg = '';
    infoMsg = '';
    const f = e.target;
    const email = f.email.value.trim();
    const password = f.password.value;
    draftEmail = email;
    const submitBtn = f.querySelector('button[type="submit"]');

    // When EmailJS 6-digit OTP template is configured, send code FIRST before creating Firebase account
    if (authTab === 'signup' && isEmailOtpConfigured()) {
      const name = f.name.value.trim();
      draftName = name;
      if (password.length < 6) {
        errorMsg = 'Password must be at least 6 characters.';
        ctx.rerender();
        return;
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
        submitBtn.textContent = 'Sending code...';
      }
      const otpRes = await sendSignupOtpCode({ name, email });
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('is-loading');
      }
      if (!otpRes.ok) {
        errorMsg = otpRes.message || 'Could not send verification code. Please double-check your email.';
        ctx.rerender();
        return;
      }
      pendingSignup = { name, email, password };
      resendCooldownUntil = Date.now() + 60_000;
      infoMsg = `6-digit verification code sent to ${email}. Enter it below to finish creating your account.`;
      ctx.toast('6-digit verification code sent!', 'success');
      ctx.rerender();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
    }
    const res =
      authTab === 'signup'
        ? await signUpWithEmail({ name: f.name.value, email, password })
        : await signInWithEmail({ email, password });
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-loading');
    }

    if (!res.ok) {
      errorMsg = res.message;
      ctx.rerender();
      return;
    }

    if (authTab === 'signup' && res.isNew) {
      trackEvent('registration_completed', { source: 'email_password' });
    }

    // Strict gate: unverified Firebase email/password accounts MUST verify before entering workspace
    if (needsEmailVerification(res.user)) {
      if (authTab === 'signup') {
        resendCooldownUntil = res.verificationSent ? Date.now() + 60_000 : 0;
        infoMsg = res.verificationSent
          ? `Verification link sent to ${res.user.email}. Click it first, then press "I've verified my email".`
          : '';
        errorMsg = res.verificationSent
          ? ''
          : res.verificationError || 'Could not send verification email automatically. Click "Resend verification email" below.';
        ctx.toast('Account created — please verify your email to continue.', 'info');
      } else {
        infoMsg = 'Your email is not verified yet. Open the link from your inbox or resend a fresh one below.';
        errorMsg = '';
        ctx.toast('Email verification required before signing in.', 'warning');
      }
      ctx.rerender();
      return;
    }

    if (authTab === 'signup') {
      ctx.toast(`Account created! Let's set up your business.`, 'success');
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
  __mods["src/views/automation.js"] = function(__exp, __req) {
const { addDaysIso, addIntervalIso, daysUntil, esc, formatDate, getEffectiveStatus, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { generateNextNumber, logAudit, shouldRemindBackup } = __req("src/lib/store.js");
function renderAutomationView(state) {
  const auto = state.automations || {};
  const today = todayIso();
  const overdue = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) === 'overdue');
  const lowStock = (state.catalog || []).filter((i) => i.itemType === 'product' && Number(i.stockQty || 0) <= Number(i.minStock || 0));
  const expiringQuotes = state.documents.filter((d) => d.type === 'quote' && d.status !== 'accepted' && d.status !== 'declined' && daysUntil(d.dueDate, today) >= 0 && daysUntil(d.dueDate, today) <= 7);
  const dueRetainers = (state.recurring || []).filter((r) => r.active && r.nextDate && r.nextDate <= today);
  const backupDue = shouldRemindBackup(state);

  const rules = [
    { key: 'overdueAlerts', title: 'Overdue Invoice Alerts', desc: 'Highlight overdue invoices and suggest WhatsApp reminders with View & Pay links.', count: overdue.length, href: '#/documents' },
    { key: 'lowStockAlerts', title: 'Low-Stock Product Alerts', desc: 'Flag inventory items at or below minimum reorder stock levels.', count: lowStock.length, href: '#/catalog' },
    { key: 'expiringQuotesAlerts', title: 'Expiring Quote Reminders', desc: 'Track open quotes expiring within the next 7 days.', count: expiringQuotes.length, href: '#/documents' },
    { key: 'autoDecrementStock', title: 'Auto-Decrement Stock on Invoice', desc: 'Automatically deduct product qty and log stock movement when saving a new invoice.', count: (state.stockMovements || []).length, href: '#/catalog' },
    { key: 'backupReminder', title: '7-Day Backup Reminder Banner', desc: 'Show a subtle banner if you have >5 invoices and have not downloaded a JSON backup in 7 days.', count: backupDue ? 1 : 0, href: '#/settings' },
  ];

  const history = auto.history || [];

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Automation Center</h1>
          <p class="bc-page-sub">Configure in-app smart rules, check actionable alerts, and generate due recurring retainer invoices in 1 click.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-primary" data-action="run-auto-check">${icon('zap', 15)} Run Checks Now (${dueRetainers.length} due)</button>
        </div>
      </div>

      <div class="bc-banner-info">
        ${icon('shield', 16)}
        <span><strong>Client-Side Execution:</strong> Because BillCraft runs on GitHub Pages with no background server, automations execute while the app is open or when you click "Run Checks Now" (no silent background emails).</span>
      </div>

      <div class="bc-auto-grid">
        ${rules
          .map(
            (r) => `<div class="bc-card bc-auto-card">
              <div class="bc-auto-top">
                <div>
                  <h3 style="margin:0;">${esc(r.title)}</h3>
                  <p class="bc-text-sm bc-text-muted" style="margin:4px 0 0;">${esc(r.desc)}</p>
                </div>
                <label class="bc-switch">
                  <input type="checkbox" data-auto-toggle="${r.key}" ${auto[r.key] !== false ? 'checked' : ''} />
                  <span class="bc-switch-slider"></span>
                </label>
              </div>
              <div class="bc-auto-foot">
                <span class="bc-badge ${r.count > 0 && r.key !== 'autoDecrementStock' ? 'bc-badge-partial' : 'bc-badge-neutral'}">${r.count} item(s)</span>
                <a href="${r.href}" class="bc-btn bc-btn-ghost bc-btn-sm">Inspect →</a>
              </div>
            </div>`,
          )
          .join('')}
      </div>

      <div class="bc-card">
        <div class="bc-card-head">
          <h3>Automation Execution History</h3>
          <span class="bc-text-xs bc-text-muted">${auto.lastRunAt ? `Last run: ${esc(auto.lastRunAt.slice(0, 16).replace('T', ' '))}` : 'Not run yet'}</span>
        </div>
        ${
          history.length
            ? `<div class="bc-table-wrap"><table class="bc-table"><thead><tr><th>Timestamp</th><th>Action</th><th>Summary</th></tr></thead><tbody>${history.map((h) => `<tr><td class="bc-text-xs">${esc(formatDate(String(h.at).slice(0, 10)))}</td><td><strong>${esc(h.action)}</strong></td><td class="bc-text-sm">${esc(h.summary)}</td></tr>`).join('')}</tbody></table></div>`
            : `<div class="bc-empty"><p>Click "Run Checks Now" above to scan overdue invoices, low stock, expiring quotes & due retainers.</p></div>`
        }
      </div>
    </div>`;
}

function bindAutomationEvents(root, ctx) {
  root.querySelectorAll('[data-auto-toggle]').forEach((el) => {
    el.addEventListener('change', () => {
      const key = el.dataset.autoToggle;
      ctx.updateState((s) => {
        s.automations = s.automations || {};
        s.automations[key] = el.checked;
        logAudit('Updated Automation Rule', `${key} → ${el.checked ? 'ON' : 'OFF'}`);
      });
      ctx.toast(`Rule ${el.checked ? 'enabled' : 'disabled'}.`, 'info');
    });
  });

  root.querySelector('[data-action="run-auto-check"]')?.addEventListener('click', () => {
    const today = todayIso();
    let generated = 0;
    let overdueCount = 0;
    let lowCount = 0;

    ctx.updateState((s) => {
      s.automations = s.automations || {};
      s.automations.history = s.automations.history || [];

      overdueCount = s.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) === 'overdue').length;
      lowCount = (s.catalog || []).filter((i) => i.itemType === 'product' && Number(i.stockQty || 0) <= Number(i.minStock || 0)).length;

      // Draft due recurring retainers
      for (const rec of s.recurring || []) {
        if (!rec.active || !rec.nextDate || rec.nextDate > today) continue;
        const client = s.clients.find((c) => c.id === rec.clientId);
        const num = generateNextNumber('invoice');
        const days = Math.max(0, Number(s.business.defaultTermsDays) || 14);
        const items =
          Array.isArray(rec.items) && rec.items.length
            ? JSON.parse(JSON.stringify(rec.items))
            : [{ id: uid('it'), description: rec.description || rec.title || 'Monthly Retainer', hsn: s.business.defaultHsn || '', qty: 1, rate: Number(rec.amount) || 0, discountPct: 0, taxRate: '' }];
        s.documents.unshift({
          id: uid('doc'),
          type: 'invoice',
          number: num,
          clientId: rec.clientId || '',
          placeOfSupply: client?.stateCode || s.business.stateCode || '',
          issueDate: today,
          dueDate: addDaysIso(today, days),
          status: 'draft',
          currency: rec.currency || s.business.defaultCurrency || 'INR',
          taxMode: rec.taxMode || s.business.defaultTaxMode || 'gst_intra',
          taxLabel: rec.taxLabel || s.business.defaultTaxLabel || 'GST',
          taxRate: Number(rec.taxRate ?? s.business.defaultTaxRate ?? 18),
          discountType: 'percent',
          discountValue: 0,
          template: s.business.template || 'studio',
          printFormat: s.business.printFormat || 'a4',
          accentColor: s.business.accentColor || '#2563eb',
          items,
          payments: [],
          notes: rec.notes || s.business.defaultNotes || '',
          terms: `Net ${days} days.`,
          showUpiQr: Boolean((rec.currency || s.business.defaultCurrency || 'INR') === 'INR' && s.business.upiId),
          showPayLink: Boolean(s.business.paymentLink),
          payLink: s.business.paymentLink || '',
          clientSnapshot: client
            ? { name: client.name, taxId: client.taxId || '', state: client.state || '', stateCode: client.stateCode || '', address: client.address || '', email: client.email || '', phone: client.phone || '' }
            : null,
          businessSnapshot: {
            name: s.business.name || '',
            taxId: s.business.taxId || '',
            pan: s.business.pan || '',
            state: s.business.state || '',
            stateCode: s.business.stateCode || '',
            address: s.business.address || '',
            city: s.business.city || '',
          },
          createdAt: today,
        });
        s.business.nextInvoiceSeq = Math.max(1, Number(s.business.nextInvoiceSeq) || 1) + 1;
        rec.nextDate = addIntervalIso(rec.nextDate, rec.interval || 'monthly');
        generated++;
      }

      const now = new Date().toISOString();
      s.automations.lastRunAt = now;
      const summary = `${generated} retainer draft(s) created · ${overdueCount} overdue · ${lowCount} low stock`;
      s.automations.history.unshift({ id: uid('ah'), at: now, action: 'Manual Check Run', summary });
      if (s.automations.history.length > 30) s.automations.history = s.automations.history.slice(0, 30);
      logAudit('Automation Run', summary);
    });

    ctx.toast(`Check complete: ${generated} draft invoice(s), ${overdueCount} overdue, ${lowCount} low stock.`, 'success');
  });
}

Object.defineProperty(__exp, "renderAutomationView", { get: () => renderAutomationView, enumerable: true });
Object.defineProperty(__exp, "bindAutomationEvents", { get: () => bindAutomationEvents, enumerable: true });

  };
  __mods["src/views/builder.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { trackEvent } = __req("src/lib/analytics.js");
const { addDaysIso, computeDocumentTotals, esc, formatDate, formatMoney, round2, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { COMMON_SAC_CODES, INDIAN_STATES, resolveGstMode } = __req("src/lib/india.js");
const { buildStatelessPayUrl } = __req("src/lib/paylink.js");
const { bumpSequence, createCreditNoteFromInvoice, DOC_TYPE_META, generateNextNumber, getClientById, getDocumentById, saveDocument } = __req("src/lib/store.js");
const { INVOICE_TEMPLATES, PRINT_FORMATS, renderDocumentHtml } = __req("src/lib/templates.js");
let draft = null;
let draftIsNew = true;
let draftKey = '';

const ALL_DOC_TYPES = ['invoice', 'proforma', 'quote', 'credit_note', 'debit_note', 'challan'];

function makeNewDraft(state, type = 'invoice', clientId = '') {
  const b = state.business;
  const docType = ALL_DOC_TYPES.includes(type) ? type : 'invoice';
  const dueDays = Math.max(0, Number(b.defaultTermsDays) || 14);
  const client = clientId ? getClientById(clientId) : state.clients[0] || null;
  const currency = client?.currency || b.defaultCurrency || 'INR';
  const pos = client?.stateCode || b.stateCode || '';
  const taxMode = resolveGstMode({ business: b, client, placeOfSupply: pos });

  return {
    id: uid('doc'),
    type: docType,
    number: generateNextNumber(docType),
    poNumber: '',
    originalInvoiceNumber: '',
    originalInvoiceDate: '',
    clientId: client?.id || '',
    placeOfSupply: pos,
    issueDate: todayIso(),
    dueDate: addDaysIso(todayIso(), docType === 'quote' || docType === 'proforma' ? 30 : docType === 'challan' || docType === 'credit_note' ? 0 : dueDays),
    status: 'draft',
    currency,
    taxMode,
    pricingMode: 'exclusive',
    rcm: false,
    shippingCharge: 0,
    roundOffEnabled: false,
    taxLabel: b.defaultTaxLabel || 'GST',
    taxRate: taxMode === 'none' ? 0 : Number(b.defaultTaxRate ?? 18),
    discountType: 'percent',
    discountValue: 0,
    template: b.template || 'studio',
    printFormat: b.printFormat || 'a4',
    accentColor: b.accentColor || '#2563eb',
    items: [
      { id: uid('it'), catalogItemId: '', description: '', hsn: b.defaultHsn || '', qty: 1, rate: 0, discountPct: 0, taxRate: '' },
    ],
    payments: [],
    notes: b.defaultNotes || '',
    terms: docType === 'quote' ? 'Quote valid for 30 days.' : docType === 'challan' ? 'Goods delivered for approval / job work. Not a tax invoice.' : dueDays === 0 ? 'Due on receipt.' : `Net ${dueDays} days.`,
    showUpiQr: Boolean(currency === 'INR' && b.upiId && docType !== 'challan' && docType !== 'credit_note'),
    showPayLink: Boolean(b.paymentLink),
    payLink: b.paymentLink || '',
  };
}

function initBuilderDraft(state, queryParams) {
  const id = queryParams.get('id') || '';
  const type = queryParams.get('type') || 'invoice';
  const clientId = queryParams.get('clientId') || '';
  const tplParam = queryParams.get('template') || '';
  const accentParam = queryParams.get('accent') || '';
  const fmtParam = queryParams.get('format') || '';
  const key = `${id}|${type}|${clientId}|${tplParam}|${accentParam}|${fmtParam}`;

  if (draft && draftKey === key) return;
  draftKey = key;

  if (id) {
    const existing = getDocumentById(id);
    if (existing) {
      draft = JSON.parse(JSON.stringify(existing));
      if (!draft.printFormat) draft.printFormat = state.business.printFormat || 'a4';
      if (!draft.pricingMode) draft.pricingMode = 'exclusive';
      draftIsNew = false;
      return;
    }
  }
  draft = makeNewDraft(state, type, clientId);
  if (tplParam) draft.template = tplParam;
  if (/^#[0-9a-fA-F]{6}$/.test(accentParam)) draft.accentColor = accentParam;
  if (['a4', 'a5', 'thermal'].includes(fmtParam)) draft.printFormat = fmtParam;
  draftIsNew = true;
}

function renderBuilderView(state, queryParams) {
  initBuilderDraft(state, queryParams);
  const client = getClientById(draft.clientId);
  const docType = draft.type || 'invoice';
  const meta = DOC_TYPE_META[docType] || DOC_TYPE_META.invoice;
  const isQuote = docType === 'quote' || docType === 'proforma';
  const isNote = docType === 'credit_note' || docType === 'debit_note';
  const isChallan = docType === 'challan';
  const isGst = draft.taxMode === 'gst_intra' || draft.taxMode === 'gst_inter';
  const statusOpts = isQuote
    ? ['draft', 'sent', 'accepted', 'declined']
    : isChallan
      ? ['draft', 'dispatched', 'delivered', 'converted', 'void']
      : isNote
        ? ['draft', 'issued', 'void']
        : ['draft', 'sent', 'partial', 'paid', 'void'];
  const totals = computeDocumentTotals(draft);
  const existingInvoices = state.documents.filter((d) => d.type === 'invoice' && d.id !== draft.id);
  const activeFmt = draft.printFormat || state.business.printFormat || 'a4';

  return `
    <div class="bc-page bc-builder-page">
      <div class="bc-page-head bc-no-print">
        <div class="bc-builder-title-wrap">
          <a href="#/documents" class="bc-icon-btn" title="Back to Documents">${icon('arrowLeft', 18)}</a>
          <div>
            <h1 class="bc-page-title">${draftIsNew ? `New ${esc(meta.label)}` : `Edit ${esc(draft.number)}`}</h1>
            <p class="bc-page-sub">Live ${esc(activeFmt.toUpperCase())} preview updates as you type.</p>
          </div>
        </div>
        <div class="bc-head-actions">
          ${!draftIsNew ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="builder-duplicate">${icon('copy', 15)} Duplicate</button>` : ''}
          ${!draftIsNew && docType === 'invoice' ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="builder-credit-note" title="Issue Credit Note">${icon('file', 15)} Credit Note</button>` : ''}
          ${!draftIsNew ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="builder-remind">${icon('message', 15)} Share</button>` : ''}
          <button type="button" class="bc-btn bc-btn-secondary" data-action="builder-print">${icon('printer', 15)} Save / Print PDF</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="builder-save">${icon('check', 15)} ${draftIsNew ? 'Save Document' : 'Save Changes'}</button>
        </div>
      </div>

      <div class="bc-builder-split">
        <div class="bc-builder-form bc-no-print">
          <div class="bc-card bc-form-card">
            <div class="bc-doc-type-tabs" role="tablist" aria-label="Document Type">
              ${ALL_DOC_TYPES.map((t) => `<button type="button" class="bc-pill ${docType === t ? 'active' : ''}" data-action="set-doc-type" data-value="${t}">${esc(DOC_TYPE_META[t].short)}</button>`).join('')}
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

            ${
              isNote
                ? `<div class="bc-field-row bc-note-ref-row">
                    <label class="bc-field">
                      <span>Original Invoice #</span>
                      <input type="text" list="b-orig-inv-list" class="bc-input" data-bind="originalInvoiceNumber" value="${esc(draft.originalInvoiceNumber || '')}" placeholder="e.g. INV/26-27/001" />
                      <datalist id="b-orig-inv-list">${existingInvoices.map((inv) => `<option value="${esc(inv.number)}">${esc(inv.issueDate)}</option>`).join('')}</datalist>
                    </label>
                    <label class="bc-field">
                      <span>Original Inv. Date</span>
                      <input type="date" class="bc-input" data-bind="originalInvoiceDate" value="${esc(draft.originalInvoiceDate || '')}" />
                    </label>
                  </div>`
                : ''
            }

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
              <label class="bc-field"><span>${isQuote ? 'Valid Until' : isChallan ? 'Dispatch Date' : 'Due Date'}</span><input type="date" class="bc-input" data-bind="dueDate" value="${esc(draft.dueDate)}" /></label>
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
            <h3>Taxes, Charges, RCM & Payment QR</h3>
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
              <label class="bc-field">
                <span>Pricing</span>
                <select class="bc-input" data-bind="pricingMode">
                  <option value="exclusive" ${draft.pricingMode !== 'inclusive' ? 'selected' : ''}>Tax-Exclusive</option>
                  <option value="inclusive" ${draft.pricingMode === 'inclusive' ? 'selected' : ''}>Tax-Inclusive</option>
                </select>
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
              <label class="bc-field"><span>Shipping / Addl.</span><input type="number" step="0.01" min="0" class="bc-input" data-bind="shippingCharge" value="${esc(draft.shippingCharge || 0)}" /></label>
            </div>
            <div class="bc-check-row">
              <label class="bc-check"><input type="checkbox" data-bind-check="rcm" ${draft.rcm ? 'checked' : ''} ${draft.taxMode === 'none' ? 'disabled' : ''} /><span><strong>Reverse Charge (RCM)</strong> — GST payable by recipient (excluded from total)</span></label>
              <label class="bc-check"><input type="checkbox" data-bind-check="roundOffEnabled" ${draft.roundOffEnabled ? 'checked' : ''} /><span>Auto Round-Off total to nearest whole ${esc(draft.currency)}</span></label>
            </div>
            <label class="bc-field"><span>Online Payment Link (optional)</span><input type="url" class="bc-input" data-bind="payLink" placeholder="https://razorpay.me/..." value="${esc(draft.payLink || '')}" /></label>
            <div class="bc-check-row">
              <label class="bc-check"><input type="checkbox" data-bind-check="showUpiQr" ${draft.showUpiQr ? 'checked' : ''} /><span>Embed UPI QR code ${state.business.upiId ? `(${esc(state.business.upiId)})` : '(set UPI ID in Settings)'}</span></label>
              <label class="bc-check"><input type="checkbox" data-bind-check="showPayLink" ${draft.showPayLink ? 'checked' : ''} /><span>Show clickable Pay Link & QR</span></label>
            </div>
          </div>

          ${
            !isQuote && !isChallan && docType !== 'credit_note' && (draft.payments?.length || !draftIsNew)
              ? `<div class="bc-card bc-form-card">
                  <div class="bc-card-head">
                    <h3>Payments & TDS Recorded</h3>
                    <span class="bc-text-xs bc-text-muted">Balance: <strong>${esc(formatMoney(totals.balanceDue, draft.currency))}</strong></span>
                  </div>
                  ${
                    draft.payments?.length
                      ? `<div class="bc-pay-history">
                          ${draft.payments
                            .map(
                              (p, idx) => `<div class="bc-pay-hist-row">
                                <span>${esc(formatDate(p.date))} · <strong>${esc(formatMoney(p.amount, draft.currency))}</strong>${Number(p.tdsAmount || 0) > 0 ? ` + TDS ${esc(formatMoney(p.tdsAmount, draft.currency))}` : ''} · ${esc(p.method)}${p.note ? ' (' + esc(p.note) + ')' : ''}</span>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="remove-payment" data-idx="${idx}" title="Remove payment">${icon('trash', 13)}</button>
                              </div>`,
                            )
                            .join('')}
                        </div>`
                      : '<p class="bc-text-xs bc-text-muted" style="margin:0;">No payments logged yet.</p>'
                  }
                  <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" data-action="quick-add-payment">${icon('plus', 13)} Record Payment / TDS</button>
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
          <div class="bc-preview-sticky-wrap">
            <div class="bc-preview-toolbar bc-no-print">
              <span class="bc-text-xs bc-text-muted">${icon('printer', 13)} Print Layout</span>
              <div class="bc-seg">
                ${PRINT_FORMATS.map((f) => `<button type="button" class="bc-seg-btn ${activeFmt === f.id ? 'active' : ''}" data-action="set-print-format" data-value="${f.id}" title="${esc(f.desc)}">${esc(f.name)}</button>`).join('')}
              </div>
            </div>
            <div class="bc-preview-sticky" id="live-doc-preview">
              ${renderDocumentHtml(draft, client, state.business, { printFormat: activeFmt })}
            </div>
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
  el.innerHTML = renderDocumentHtml(draft, client, state.business, { printFormat: draft.printFormat || 'a4' });
  const totals = computeDocumentTotals(draft);
  totals.items.forEach((computed, idx) => {
    const pill = document.querySelector(`[data-item-total="${idx}"]`);
    if (pill) pill.textContent = formatMoney(computed?.net ?? 0, draft.currency);
  });
}

function printWithFilename(client) {
  const orig = document.title;
  const fmt = draft?.printFormat || 'a4';
  document.body.dataset.printFormat = fmt;
  const safeNum = String(draft?.number || 'Invoice').replace(/[^a-zA-Z0-9_-]/g, '_');
  const safeClient = String(client?.name || '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 30);
  document.title = safeClient ? `${safeNum}_${safeClient}` : safeNum;
  window.print();
  setTimeout(() => {
    document.title = orig;
    delete document.body.dataset.printFormat;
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
                <div><strong>${esc(it.name)}</strong>${it.itemType === 'product' ? ` <span class="bc-badge bc-badge-neutral">Stock: ${esc(it.stockQty ?? 0)}</span>` : ''}<div class="bc-text-xs bc-text-muted">${esc(it.description || '')} ${it.hsn ? '· HSN/SAC ' + esc(it.hsn) : ''} · GST ${esc(it.taxRate ?? 18)}%</div></div>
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
          catalogItemId: cat.id,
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
  const payUrl = buildStatelessPayUrl(draft, client, ctx.getState().business);
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Document Saved">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${icon('checkCircle', 20)} ${esc(draft.number)} Saved!</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <p class="bc-text-muted bc-text-sm" style="margin:0;">What would you like to do next?</p>
          <button type="button" class="bc-btn bc-btn-primary bc-btn-block" id="as-print-btn">${icon('printer', 15)} Download / Print ${esc((draft.printFormat || 'A4').toUpperCase())} PDF</button>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="as-share-btn">${icon('message', 15)} Send via WhatsApp / Email</button>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="as-paylink-btn">${icon('link', 15)} Copy "View & Pay" Link</button>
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
  host.querySelector('#as-paylink-btn')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(payUrl);
      ctx.toast('Stateless View & Pay link copied!', 'success');
    } catch {
      ctx.toast('Could not copy automatically.', 'warning');
    }
  });
}

function bindBuilderEvents(root, ctx) {
  root.querySelectorAll('[data-bind]').forEach((el) => {
    const field = el.dataset.bind;
    const handler = () => {
      let val = el.value;
      if (['taxRate', 'discountValue', 'shippingCharge'].includes(field)) val = val === '' ? 0 : Number(val);
      draft[field] = val;
      if (field === 'originalInvoiceNumber') {
        const match = ctx.getState().documents.find((d) => d.type === 'invoice' && d.number === val);
        if (match?.issueDate) draft.originalInvoiceDate = match.issueDate;
      }
      if (field === 'clientId') {
        const cl = getClientById(val);
        if (cl) {
          if (cl.currency) draft.currency = cl.currency;
          if (cl.stateCode) draft.placeOfSupply = cl.stateCode;
          draft.taxMode = resolveGstMode({ business: ctx.getState().business, client: cl, placeOfSupply: draft.placeOfSupply });
          draft.showUpiQr = Boolean(draft.currency === 'INR' && ctx.getState().business.upiId && draft.type !== 'challan');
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
      if (field === 'taxMode' || field === 'discountType' || field === 'taxRate' || field === 'pricingMode') {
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

  root.querySelectorAll('[data-action="set-print-format"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      draft.printFormat = btn.dataset.value;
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
    draft.items.push({ id: uid('it'), catalogItemId: '', description: '', hsn: ctx.getState().business.defaultHsn || '', qty: 1, rate: 0, discountPct: 0, taxRate: '' });
    ctx.rerender();
  });

  root.querySelector('[data-action="open-catalog-picker"]')?.addEventListener('click', () => openCatalogPickerModal(ctx));

  root.querySelectorAll('[data-action="remove-item"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      if (draft.items.length <= 1) {
        draft.items = [{ id: uid('it'), catalogItemId: '', description: '', hsn: '', qty: 1, rate: 0, discountPct: 0, taxRate: '' }];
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
          <div class="bc-modal-head"><h2 class="bc-modal-title">Record Payment & TDS</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
          <form class="bc-modal-body bc-form-stack" id="bp-form">
            <label class="bc-field"><span>TDS % Preset (on Taxable ${esc(formatMoney(t.taxableAmount, draft.currency))})</span>
              <select name="tdsPct" id="bp-tds-pct" class="bc-input">
                <option value="0">0% — No TDS deducted</option>
                <option value="1">1% (Sec 194C / Ind.)</option>
                <option value="2">2% (Sec 194C / 194J Tech)</option>
                <option value="5">5% (Sec 194H / Rent)</option>
                <option value="10">10% (Sec 194J Prof.)</option>
              </select>
            </label>
            <div class="bc-field-row">
              <label class="bc-field"><span>Net Cash (${esc(draft.currency)})</span><input type="number" step="0.01" min="0" name="amount" id="bp-cash" class="bc-input" value="${t.balanceDue.toFixed(2)}" required /></label>
              <label class="bc-field"><span>TDS Deducted</span><input type="number" step="0.01" min="0" name="tdsAmount" id="bp-tds" class="bc-input" value="0" /></label>
            </div>
            <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
            <label class="bc-field"><span>Method</span><select name="method" class="bc-input"><option>UPI</option><option>Bank Transfer (NEFT/IMPS)</option><option>Card / Razorpay</option><option>Cash</option><option>Cheque</option></select></label>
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
    host.querySelector('#bp-tds-pct')?.addEventListener('change', (e) => {
      const pct = Number(e.target.value) || 0;
      const tds = round2(t.taxableAmount * (pct / 100));
      host.querySelector('#bp-tds').value = tds.toFixed(2);
      host.querySelector('#bp-cash').value = Math.max(0, round2(t.balanceDue - tds)).toFixed(2);
    });
    host.querySelector('#bp-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const amount = Number(f.amount.value) || 0;
      const tdsAmount = Number(f.tdsAmount.value) || 0;
      if (amount <= 0 && tdsAmount <= 0) return;
      draft.payments = draft.payments || [];
      draft.payments.push({ id: uid('pay'), date: f.date.value, amount, tdsAmount, method: f.method.value, note: f.note.value.trim() });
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

  root.querySelector('[data-action="builder-duplicate"]')?.addEventListener('click', () => {
    const newId = uid('doc');
    ctx.updateState((s) => {
      const copy = JSON.parse(JSON.stringify(draft));
      const termsDays = Math.max(0, Number(s.business.defaultTermsDays) || 14);
      copy.id = newId;
      copy.number = generateNextNumber(draft.type);
      copy.issueDate = todayIso();
      copy.dueDate = addDaysIso(todayIso(), draft.type === 'quote' || draft.type === 'proforma' ? 30 : draft.type === 'challan' || draft.type === 'credit_note' ? 0 : termsDays);
      copy.status = 'draft';
      copy.payments = [];
      copy.createdAt = todayIso();
      delete copy.convertedFrom;
      s.documents.unshift(copy);
      bumpSequence(draft.type);
    });
    ctx.toast('Duplicated as draft.', 'success');
    draftKey = '';
    window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
  });

  root.querySelector('[data-action="builder-credit-note"]')?.addEventListener('click', () => {
    const cnId = createCreditNoteFromInvoice(draft.id);
    if (cnId) {
      ctx.toast('Credit Note created against this invoice!', 'success');
      draftKey = '';
      window.location.hash = `#/builder?id=${encodeURIComponent(cnId)}`;
    }
  });

  root.querySelector('[data-action="builder-save"]')?.addEventListener('click', () => {
    const num = String(draft.number || '').trim();
    if (!num) {
      ctx.toast('Please enter a document number before saving.', 'warning');
      return;
    }
    const existingDocs = ctx.getState().documents || [];
    const duplicateNum = existingDocs.find((d) => d.id !== draft.id && String(d.number || '').trim().toUpperCase() === num.toUpperCase());
    if (duplicateNum) {
      ctx.toast(`Document number "${num}" is already used. Please choose a unique number.`, 'warning');
      return;
    }
    const wasFirstInvoice = draftIsNew && draft.type === 'invoice' && existingDocs.filter((d) => d.type === 'invoice').length === 0;
    const cleaned = JSON.parse(JSON.stringify(draft));
    cleaned.number = num;
    saveDocument(cleaned, draftIsNew);
    if (wasFirstInvoice) trackEvent('first_invoice_created', { doc_type: 'invoice', template: cleaned.template });
    else if (draftIsNew) trackEvent('document_created', { doc_type: cleaned.type, template: cleaned.template });
    draftIsNew = false;
    draftKey = `${cleaned.id}|invoice||||`;
    if (cleaned.type !== 'invoice') draftKey = '';
    if (window.location.hash !== `#/builder?id=${encodeURIComponent(cleaned.id)}`) {
      window.location.hash = `#/builder?id=${encodeURIComponent(cleaned.id)}`;
    }
    openAfterSaveModal(cleaned.id, getClientById(cleaned.clientId), ctx);
  });

  root.querySelector('[data-action="builder-print"]')?.addEventListener('click', () => {
    trackEvent('pdf_export_clicked', { doc_type: draft?.type || 'invoice', format: draft?.printFormat || 'a4', template: draft?.template || 'studio' });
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

const PRINT_FORMATS = [
  { id: 'a4', name: 'A4 Standard', desc: 'Full-page GST invoice' },
  { id: 'a5', name: 'A5 Compact', desc: 'Half-page B2B trader slip' },
  { id: 'thermal', name: '80mm Thermal', desc: 'Retail POS receipt' },
];

const PRINT_FORMAT_IDS = PRINT_FORMATS.map((f) => f.id);

/**
 * Renders a print-ready Invoice, Proforma, Quote, Credit Note, Debit Note, or Delivery Challan
 * in 6 designer templates and 3 print formats (A4 Standard, A5 Compact, 80mm Thermal POS).
 * Includes India GSTIN/PAN, Place of Supply, HSN/SAC, mixed GST slabs, RCM, TDS, UPI QR, and Signature.
 */
function renderDocumentHtml(doc, client, business, opts = {}) {
  const totals = computeDocumentTotals(doc);
  const effectiveStatus = getEffectiveStatus(doc);
  const biz = opts.useSnapshot && doc.businessSnapshot ? { ...business, ...doc.businessSnapshot } : business;
  const cli = client || doc.clientSnapshot || null;
  const currency = doc.currency || biz.defaultCurrency || 'INR';
  const accent = /^#[0-9a-fA-F]{6}$/.test(doc.accentColor || '') ? doc.accentColor : biz.accentColor || '#2563eb';
  const template = TEMPLATE_IDS.includes(doc.template) ? doc.template : TEMPLATE_IDS.includes(biz.template) ? biz.template : 'studio';
  const rawFmt = opts.printFormat || doc.printFormat || biz.printFormat || 'a4';
  const printFormat = PRINT_FORMAT_IDS.includes(rawFmt) ? rawFmt : 'a4';
  const docType = doc.type || 'invoice';
  const isQuote = docType === 'quote';
  const isChallan = docType === 'challan';
  const isProforma = docType === 'proforma';
  const isNote = docType === 'credit_note' || docType === 'debit_note';
  const isNonPayableDoc = isQuote || isChallan || isProforma || docType === 'credit_note';
  const isGstDoc = doc.taxMode === 'gst_intra' || doc.taxMode === 'gst_inter';
  const titleLabel =
    docType === 'quote'
      ? 'QUOTE / ESTIMATE'
      : docType === 'proforma'
        ? 'PROFORMA INVOICE'
        : docType === 'credit_note'
          ? 'CREDIT NOTE'
          : docType === 'debit_note'
            ? 'DEBIT NOTE'
            : docType === 'challan'
              ? 'DELIVERY CHALLAN'
              : isGstDoc
                ? 'TAX INVOICE'
                : 'INVOICE';
  const showWatermark = APP_CONFIG.freeForNow ? false : (opts.forceWatermark ?? !(isPro() && biz.hideBranding));
  const logoSrc = isPro() || opts.previewMode ? safeUrl(biz.logoDataUrl, true) : '';
  const sigSrc = safeUrl(biz.signatureDataUrl, true);
  const sigText = String(biz.signatureText || biz.ownerName || '').trim();

  const payUrl = safeUrl(doc.payLink || biz.paymentLink, false);
  const upiAmount = totals.balanceDue > 0 ? totals.balanceDue : totals.total;
  const upiUri =
    !isChallan && !isNote && doc.showUpiQr && biz.upiId
      ? buildUpiUri({
          upiId: biz.upiId,
          payeeName: biz.name || biz.ownerName || APP_CONFIG.brandName,
          amount: currency === 'INR' ? upiAmount : 0,
          note: `${doc.number}`,
          ref: doc.number,
        })
      : '';

  let qrHtml = '';
  let qrCaption = '';
  if (upiUri) {
    qrHtml = qrSvg(upiUri, printFormat === 'thermal' ? 76 : 92, '#0f172a', '#ffffff');
    qrCaption = currency === 'INR' ? `Scan & Pay ${formatMoney(upiAmount, 'INR')}` : 'Scan to pay via UPI';
  } else if (!isChallan && doc.showPayLink && payUrl && payUrl.length <= 180) {
    qrHtml = qrSvg(payUrl, printFormat === 'thermal' ? 76 : 92, '#0f172a', '#ffffff');
    qrCaption = 'Scan to pay online';
  }

  const showHsn = Boolean(biz.showHsn !== false && (totals.items.some((it) => String(it.hsn || '').trim()) || isGstDoc));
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
      : !isNonPayableDoc && effectiveStatus === 'paid'
        ? `<span class="doc-stamp doc-stamp-paid">PAID</span>`
        : !isNonPayableDoc && effectiveStatus === 'overdue'
          ? `<span class="doc-stamp doc-stamp-overdue">OVERDUE</span>`
          : !isNonPayableDoc && effectiveStatus === 'partial'
            ? `<span class="doc-stamp doc-stamp-partial">PARTIAL</span>`
            : '';

  const businessAddress = [biz.address, biz.city, biz.state ? `${biz.state}${biz.stateCode ? ' (' + biz.stateCode + ')' : ''}` : '', biz.country].filter(Boolean).join(', ');
  const clientAddress = [cli?.address, cli?.state ? `${cli.state}${cli.stateCode ? ' (' + cli.stateCode + ')' : ''}` : ''].filter(Boolean).join(', ');
  const posLabel = formatPlaceOfSupply(doc.placeOfSupply || cli?.stateCode || cli?.state || '');

  const taxIdLine = (prefix, id, pan) => {
    const parts = [];
    if (id) parts.push(`${prefix}: ${esc(id)}`);
    if (pan) parts.push(`PAN: ${esc(pan)}`);
    return parts.join(' · ');
  };

  const sellerTaxMeta = taxIdLine(isGstDoc || biz.gstRegistered ? 'GSTIN' : 'Tax ID', biz.taxId, biz.pan);

  const headerHtml =
    template === 'modern' && printFormat !== 'thermal'
      ? `
      <div class="doc-modern-band" style="background:${accent}">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-name-inv">${esc(biz.name || 'Your Business')}</div>`}
          ${logoSrc && biz.name ? `<div class="doc-brand-sub-inv">${esc(biz.name)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta-inv">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker-inv">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
      : template === 'executive' && printFormat !== 'thermal'
        ? `
      <div class="doc-exec-band">
        <div class="doc-exec-accent" style="background:${accent}"></div>
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((biz.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name-inv">${esc(biz.name || 'Your Business')}</div>
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta-inv">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-exec-pill" style="background:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
        : template === 'gst_boxed' && printFormat !== 'thermal'
          ? `
      <div class="doc-gst-title-bar" style="background:${accent}14;border-bottom-color:${accent}">
        <span class="doc-gst-title-text" style="color:${accent}">${esc(titleLabel)}</span>
        <span class="doc-gst-num-text">No: <strong>${esc(doc.number || 'DRAFT')}</strong> ${statusBadge}</span>
      </div>
      <div class="doc-header doc-header-gst">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : ''}
          <div class="doc-brand-name">${esc(biz.name || 'Your Business')}</div>
          ${biz.ownerName ? `<div class="doc-meta">${esc(biz.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta"><strong>${sellerTaxMeta}</strong></div>` : ''}
        </div>
        <div class="doc-title-col doc-gst-meta-box">
          <div class="doc-kv"><span>Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
          <div class="doc-kv"><span>${isQuote ? 'Valid Until' : isChallan ? 'Delivery Date' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
          ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
          ${isNote && doc.originalInvoiceNumber ? `<div class="doc-kv"><span>Against Inv #</span><strong>${esc(doc.originalInvoiceNumber)}</strong></div>` : ''}
          ${isNote && doc.originalInvoiceDate ? `<div class="doc-kv"><span>Inv Date</span><strong>${esc(formatDate(doc.originalInvoiceDate))}</strong></div>` : ''}
          ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
        </div>
      </div>`
          : `
      <div class="doc-header">
        <div class="doc-brand-col">
          ${printFormat === 'thermal' ? '' : template === 'minimal' ? (logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : '') : logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((biz.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name">${esc(biz.name || 'Your Business')}</div>
          ${biz.ownerName && printFormat !== 'thermal' ? `<div class="doc-meta">${esc(biz.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${biz.email || biz.phone ? `<div class="doc-meta">${esc([biz.email, biz.phone].filter(Boolean).join(' · '))}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`;

  const rcmBanner = totals.rcm
    ? `<div class="doc-rcm-banner"><strong>Reverse Charge Mechanism (RCM): YES</strong> — GST of ${esc(formatMoney(totals.taxTotal, currency))} is payable directly by the recipient under reverse charge and is excluded from the payable total below.</div>`
    : '';

  const paymentBlock =
    !isChallan && (biz.bankName || biz.bankAccount || biz.upiId || payUrl || qrHtml)
      ? `
      <div class="doc-pay-grid">
        <div class="doc-pay-info">
          <div class="doc-section-label">Payment Details</div>
          ${biz.bankHolder ? `<div><strong>Account Name:</strong> ${esc(biz.bankHolder)}</div>` : ''}
          ${biz.bankName ? `<div><strong>Bank:</strong> ${esc(biz.bankName)}</div>` : ''}
          ${biz.bankAccount ? `<div><strong>Account No.:</strong> ${esc(biz.bankAccount)}</div>` : ''}
          ${biz.bankIfscOrRouting ? `<div><strong>IFSC / Routing:</strong> ${esc(biz.bankIfscOrRouting)}</div>` : ''}
          ${biz.upiId ? `<div><strong>UPI ID:</strong> ${esc(biz.upiId)}</div>` : ''}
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
    !isNonPayableDoc && doc.payments?.length
      ? `
      <div class="doc-payments-log">
        <div class="doc-section-label">Recorded Payments & TDS</div>
        ${doc.payments
          .map((p) => {
            const tds = Number(p.tdsAmount || 0);
            return `<div class="doc-pay-row">
              <span>${esc(formatDate(p.date))} · ${esc(p.method || 'Payment')}${p.note ? ' (' + esc(p.note) + ')' : ''}${tds > 0 ? ` · TDS: ${esc(formatMoney(tds, currency))}` : ''}</span>
              <strong>${esc(formatMoney(p.amount, currency))}</strong>
            </div>`;
          })
          .join('')}
      </div>`
      : '';

  const signatureBlock =
    sigSrc || sigText
      ? `
      <div class="doc-sig-box">
        <div class="doc-sig-label">For ${esc(biz.name || 'Authorized Signatory')}</div>
        ${sigSrc ? `<img class="doc-sig-img" src="${sigSrc}" alt="Signature" />` : `<div class="doc-sig-script">${esc(sigText)}</div>`}
        <div class="doc-sig-line">${isChallan ? 'Receiver / Authorized Signatory' : 'Authorized Signatory'}</div>
      </div>`
      : '';

  return `
  <article class="doc-paper doc-tpl-${template} doc-fmt-${printFormat} ${effectiveStatus === 'void' ? 'doc-is-void' : ''}" style="--doc-accent:${accent}">
    ${template === 'studio' && printFormat !== 'thermal' ? `<div class="doc-top-bar" style="background:${accent}"></div>` : ''}
    ${headerHtml}
    ${rcmBanner}

    <div class="doc-parties">
      <div class="doc-bill-to">
        <div class="doc-section-label">${isQuote ? 'Prepared For' : isChallan ? 'Deliver To' : 'Bill To'}</div>
        <div class="doc-client-name">${esc(cli?.name || 'Select a Client')}</div>
        ${cli?.contactName ? `<div class="doc-meta">Attn: ${esc(cli.contactName)}</div>` : ''}
        ${clientAddress ? `<div class="doc-meta">${esc(clientAddress)}</div>` : ''}
        ${cli?.email ? `<div class="doc-meta">${esc(cli.email)}</div>` : ''}
        ${cli?.phone ? `<div class="doc-meta">${esc(cli.phone)}</div>` : ''}
        ${cli?.taxId ? `<div class="doc-meta">${isGstDoc ? 'GSTIN' : 'Tax ID'}: ${esc(cli.taxId)}</div>` : ''}
        ${cli?.shippingAddress ? `<div class="doc-meta doc-ship-meta"><strong>Ship To:</strong> ${esc(cli.shippingAddress)}</div>` : ''}
      </div>
      ${
        template === 'gst_boxed' && printFormat !== 'thermal'
          ? `<div class="doc-dates-card doc-gst-bal-box">
              <div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${totals.rcm ? `<div class="doc-kv"><span>Reverse Charge</span><strong>Yes</strong></div>` : ''}
              ${totals.pricingMode === 'inclusive' ? `<div class="doc-kv"><span>Pricing</span><strong>Tax-Inclusive</strong></div>` : ''}
              ${!isNonPayableDoc ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : `<div class="doc-kv"><span>Total Value</span><strong style="color:${accent}">${esc(formatMoney(totals.total, currency))}</strong></div>`}
            </div>`
          : `<div class="doc-dates-card">
              <div class="doc-kv"><span>Issue Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
              <div class="doc-kv"><span>${isQuote ? 'Valid Until' : isChallan ? 'Dispatch Date' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
              ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
              ${isNote && doc.originalInvoiceNumber ? `<div class="doc-kv"><span>Against Inv #</span><strong>${esc(doc.originalInvoiceNumber)}</strong></div>` : ''}
              ${isNote && doc.originalInvoiceDate ? `<div class="doc-kv"><span>Orig. Date</span><strong>${esc(formatDate(doc.originalInvoiceDate))}</strong></div>` : ''}
              ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
              <div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${totals.rcm ? `<div class="doc-kv"><span>Reverse Charge</span><strong>Yes (RCM)</strong></div>` : ''}
              ${!isNonPayableDoc ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : ''}
            </div>`
      }
    </div>

    ${totals.pricingMode === 'inclusive' ? `<div class="doc-pricing-note">Rates entered are tax-inclusive; GST has been extracted for the taxable breakdown below.</div>` : ''}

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
          ${itemsRows || `<tr><td colspan="${3 + (showHsn ? 1 : 0) + (showItemDiscount ? 1 : 0) + (showItemTax ? 1 : 0)}" class="doc-empty-row">No line items added yet.</td></tr>`}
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
        <div class="doc-tot-row"><span>${totals.pricingMode === 'inclusive' ? 'Taxable Subtotal' : 'Subtotal'}</span><span>${esc(formatMoney(totals.subtotal, currency))}</span></div>
        ${totals.itemDiscountTotal > 0 ? `<div class="doc-tot-row"><span>Line Discounts</span><span>−${esc(formatMoney(totals.itemDiscountTotal, currency))}</span></div>` : ''}
        ${totals.docDiscountAmt > 0 ? `<div class="doc-tot-row"><span>Discount${doc.discountType === 'percent' ? ` (${esc(doc.discountValue)}%)` : ''}</span><span>−${esc(formatMoney(totals.docDiscountAmt, currency))}</span></div>` : ''}
        ${totals.taxLines.map((tl) => `<div class="doc-tot-row ${totals.rcm ? 'doc-tot-rcm' : ''}"><span>${esc(tl.label)}${totals.rcm ? ' (RCM*)' : ''}</span><span>${esc(formatMoney(tl.amount, currency))}</span></div>`).join('')}
        ${totals.shippingCharge > 0 ? `<div class="doc-tot-row"><span>Shipping / Addl.</span><span>${esc(formatMoney(totals.shippingCharge, currency))}</span></div>` : ''}
        ${totals.roundOffAmt !== 0 ? `<div class="doc-tot-row"><span>Round Off</span><span>${totals.roundOffAmt > 0 ? '+' : '−'}${esc(formatMoney(Math.abs(totals.roundOffAmt), currency))}</span></div>` : ''}
        <div class="doc-tot-grand" style="border-top-color:${accent}">
          <span>${totals.rcm ? 'Payable Total' : 'Total'}</span>
          <span>${esc(formatMoney(totals.total, currency))}</span>
        </div>
        ${!isNonPayableDoc && totals.netCashPaid > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>Cash Received</span><span>−${esc(formatMoney(totals.netCashPaid, currency))}</span></div>` : ''}
        ${!isNonPayableDoc && totals.tdsTotal > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>TDS Deducted</span><span>−${esc(formatMoney(totals.tdsTotal, currency))}</span></div>` : ''}
        ${
          !isNonPayableDoc && totals.amountPaid > 0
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
      <span>${esc(biz.website || biz.email || '')}</span>
      ${showWatermark ? `<span class="doc-watermark">Created with <strong>${esc(APP_CONFIG.brandName)}</strong></span>` : `<span>Computer-generated ${esc(titleLabel.toLowerCase())}</span>`}
    </div>
  </article>`;
}

/**
 * Renders a printable A4 Client Account Statement scoped to the client's primary currency,
 * including Tax Invoices, Debit Notes, and Credit Notes (deducted).
 */
function renderClientStatementHtml(client, documents, business) {
  const cur = client?.currency || business.defaultCurrency || 'INR';
  const sorted = [...documents]
    .filter((d) => getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur)
    .sort((a, b) => (a.issueDate || '').localeCompare(b.issueDate || ''));
  const otherCurrencyCount = documents.filter((d) => getEffectiveStatus(d) !== 'void' && (d.currency || cur) !== cur).length;

  let billed = 0;
  let credits = 0;
  let paid = 0;
  const rows = sorted
    .map((doc) => {
      const t = computeDocumentTotals(doc);
      const isCredit = doc.type === 'credit_note';
      if (isCredit) {
        credits += t.total;
      } else {
        billed += t.total;
        paid += t.amountPaid;
      }
      const typeLabel = isCredit ? 'CREDIT NOTE' : doc.type === 'debit_note' ? 'DEBIT NOTE' : getEffectiveStatus(doc).toUpperCase();
      return `<tr>
        <td>${esc(formatDate(doc.issueDate))}</td>
        <td><strong>${esc(doc.number)}</strong></td>
        <td>${esc(typeLabel)}</td>
        <td class="doc-td-num">${isCredit ? `−${esc(formatMoney(t.total, cur))}` : esc(formatMoney(t.total, cur))}</td>
        <td class="doc-td-num">${isCredit ? '—' : esc(formatMoney(t.amountPaid, cur))}</td>
        <td class="doc-td-num doc-td-amt">${isCredit ? `−${esc(formatMoney(t.total, cur))}` : esc(formatMoney(t.balanceDue, cur))}</td>
      </tr>`;
    })
    .join('');

  const closing = Math.max(0, billed - credits - paid);
  const accent = business.accentColor || '#2563eb';

  return `
    <article class="doc-paper doc-tpl-studio" style="--doc-accent:${esc(accent)}">
      <div class="doc-top-bar" style="background:${esc(accent)}"></div>
      <div class="doc-header">
        <div>
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.taxId ? `<div class="doc-meta">GSTIN: ${esc(business.taxId)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${esc(accent)}">ACCOUNT STATEMENT (${esc(cur)})</div>
          <div class="doc-number">${esc(client?.name || '')}</div>
          ${client?.taxId ? `<div class="doc-meta">GSTIN: ${esc(client.taxId)}</div>` : ''}
        </div>
      </div>
      <div class="doc-table-wrap">
        <table class="doc-table">
          <thead>
            <tr><th>Date</th><th>Document #</th><th>Type / Status</th><th class="doc-th-num">Billed</th><th class="doc-th-num">Paid + TDS</th><th class="doc-th-num">Balance</th></tr>
          </thead>
          <tbody>${rows || `<tr><td colspan="6" class="doc-empty-row">No ${esc(cur)} invoices or notes for this client.</td></tr>`}</tbody>
        </table>
      </div>
      <div class="doc-totals-col" style="max-width:300px;margin-left:auto;">
        <div class="doc-tot-row"><span>Total Billed</span><strong>${esc(formatMoney(billed, cur))}</strong></div>
        ${credits > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>Less: Credit Notes</span><strong>−${esc(formatMoney(credits, cur))}</strong></div>` : ''}
        <div class="doc-tot-row doc-tot-paid"><span>Total Received (incl. TDS)</span><strong>${esc(formatMoney(paid, cur))}</strong></div>
        <div class="doc-tot-grand"><span>Closing Balance</span><span>${esc(formatMoney(closing, cur))}</span></div>
      </div>
      ${otherCurrencyCount > 0 ? `<p class="doc-meta" style="margin-top:12px;">Note: ${otherCurrencyCount} document(s) in other currencies are excluded from this ${esc(cur)} statement.</p>` : ''}
    </article>`;
}

Object.defineProperty(__exp, "renderDocumentHtml", { get: () => renderDocumentHtml, enumerable: true });
Object.defineProperty(__exp, "renderClientStatementHtml", { get: () => renderClientStatementHtml, enumerable: true });
Object.defineProperty(__exp, "INVOICE_TEMPLATES", { get: () => INVOICE_TEMPLATES, enumerable: true });
Object.defineProperty(__exp, "PRINT_FORMATS", { get: () => PRINT_FORMATS, enumerable: true });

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
const { getSampleCatalogCsv, previewCatalogCsvImport } = __req("src/lib/csv_import.js");
const { downloadFile, exportCatalogCsv } = __req("src/lib/exports.js");
const { esc, formatDate, formatMoney, round2, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { COMMON_SAC_CODES } = __req("src/lib/india.js");
const { adjustStock, logAudit } = __req("src/lib/store.js");
let activeTab = 'items'; // 'items' | 'movements'
let typeFilter = 'all'; // 'all' | 'product' | 'service' | 'low'
let searchQuery = '';

function renderCatalogView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const products = state.catalog.filter((i) => i.itemType === 'product');
  const services = state.catalog.filter((i) => i.itemType !== 'product');
  const lowStock = products.filter((p) => Number(p.stockQty || 0) <= Number(p.minStock || 0));
  const valuation = round2(products.reduce((s, p) => s + Number(p.stockQty || 0) * Number(p.purchasePrice || p.rate || 0), 0));

  const filtered = state.catalog.filter((it) => {
    const isProd = it.itemType === 'product';
    if (typeFilter === 'product' && !isProd) return false;
    if (typeFilter === 'service' && isProd) return false;
    if (typeFilter === 'low' && (!isProd || Number(it.stockQty || 0) > Number(it.minStock || 0))) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = `${it.name} ${it.sku || ''} ${it.category || ''} ${it.hsn || ''} ${it.description || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const movements = state.stockMovements || [];

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Products & Inventory</h1>
          <p class="bc-page-sub">Manage services & tracked products with SKU, HSN/SAC, purchase cost, low-stock alerts, stock history & CSV import.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="import-catalog-csv">${icon('upload', 15)} Import CSV</button>
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-catalog-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-catalog">${icon('plus', 15)} Add Item</button>
        </div>
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Total Catalog Items</div>
          <div class="bc-kpi-val">${state.catalog.length}</div>
          <div class="bc-kpi-meta">${products.length} product(s) · ${services.length} service(s)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Low-Stock Alerts</div>
          <div class="bc-kpi-val ${lowStock.length ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${lowStock.length}</div>
          <div class="bc-kpi-meta">Products at or below min stock</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Inventory Valuation</div>
          <div class="bc-kpi-val">${esc(formatMoney(valuation, cur))}</div>
          <div class="bc-kpi-meta">At purchase price (or rate)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Stock Movements</div>
          <div class="bc-kpi-val">${movements.length}</div>
          <div class="bc-kpi-meta">Auto-logged on invoice & adjust</div>
        </div>
      </div>

      <div class="bc-tabs-row">
        <button type="button" class="bc-tab-btn ${activeTab === 'items' ? 'active' : ''}" data-cat-tab="items">Catalog Items (${state.catalog.length})</button>
        <button type="button" class="bc-tab-btn ${activeTab === 'movements' ? 'active' : ''}" data-cat-tab="movements">${icon('history', 14)} Stock Movement History (${movements.length})</button>
      </div>

      ${
        activeTab === 'movements'
          ? `<div class="bc-card">
              <h3>Stock Movement Log</h3>
              ${
                movements.length
                  ? `<div class="bc-table-wrap">
                      <table class="bc-table">
                        <thead><tr><th>Date</th><th>Product</th><th>Reason</th><th>Ref</th><th class="bc-num">Change</th><th class="bc-num">Balance</th></tr></thead>
                        <tbody>
                          ${movements
                            .map(
                              (m) => `<tr>
                                <td>${esc(formatDate(m.date))}</td>
                                <td><strong>${esc(m.itemName)}</strong></td>
                                <td>${esc(m.reason || '—')}</td>
                                <td class="bc-text-xs">${esc(m.refDoc || '—')}</td>
                                <td class="bc-num"><strong class="${m.delta < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${m.delta > 0 ? '+' : ''}${esc(m.delta)}</strong></td>
                                <td class="bc-num">${esc(m.balance)}</td>
                              </tr>`,
                            )
                            .join('')}
                        </tbody>
                      </table>
                    </div>`
                  : `<div class="bc-empty"><p>No stock movements yet. Adjust product stock or save an invoice using a tracked product.</p></div>`
              }
            </div>`
          : `<div class="bc-card">
              <div class="bc-toolbar">
                <div class="bc-filter-pills">
                  ${[
                    ['all', 'All'],
                    ['product', 'Products'],
                    ['service', 'Services'],
                    ['low', `Low Stock (${lowStock.length})`],
                  ]
                    .map(([k, lbl]) => `<button type="button" class="bc-pill ${typeFilter === k ? 'active' : ''}" data-cat-filter="${k}">${esc(lbl)}</button>`)
                    .join('')}
                </div>
                <div class="bc-search-box">
                  ${icon('search', 15)}
                  <input type="search" id="cat-search" placeholder="Search name, SKU, HSN/SAC..." value="${esc(searchQuery)}" />
                </div>
              </div>
              ${
                filtered.length
                  ? `<div class="bc-client-grid" style="margin-top:14px;">
                      ${filtered
                        .map((it) => {
                          const isProd = it.itemType === 'product';
                          const isLow = isProd && Number(it.stockQty || 0) <= Number(it.minStock || 0);
                          return `
                          <div class="bc-card bc-client-card">
                            <div class="bc-client-head">
                              <div class="bc-client-avatar ${isProd ? '' : 'bc-avatar-emerald'}">${icon(isProd ? 'box' : 'catalog', 18)}</div>
                              <div class="bc-client-info">
                                <h3>${esc(it.name)}</h3>
                                <div class="bc-text-xs bc-text-muted">${isProd ? 'Product' : 'Service'}${it.sku ? ' · SKU ' + esc(it.sku) : ''}${it.category ? ' · ' + esc(it.category) : ''}</div>
                              </div>
                              <div class="bc-row-actions">
                                ${isProd ? `<button type="button" class="bc-icon-btn" data-action="adjust-stock" data-id="${esc(it.id)}" title="Adjust Stock">${icon('layers', 14)}</button>` : ''}
                                <button type="button" class="bc-icon-btn" data-action="edit-catalog" data-id="${esc(it.id)}" title="Edit">${icon('edit', 14)}</button>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-catalog" data-id="${esc(it.id)}" title="Delete">${icon('trash', 14)}</button>
                              </div>
                            </div>
                            ${it.description ? `<div class="bc-text-sm bc-text-muted">${esc(it.description)}</div>` : ''}
                            <div class="bc-client-stats">
                              <div><span>Rate</span><strong>${esc(formatMoney(it.rate, it.currency || cur))}</strong></div>
                              <div><span>HSN / SAC</span><strong>${esc(it.hsn || '—')}</strong></div>
                              <div><span>GST</span><strong>${esc(it.taxRate ?? 18)}%</strong></div>
                            </div>
                            ${
                              isProd
                                ? `<div class="bc-client-foot" style="justify-content:space-between;align-items:center;">
                                    <span class="bc-badge ${isLow ? 'bc-badge-overdue' : 'bc-badge-paid'}">${isLow ? 'Low Stock: ' : 'In Stock: '}${esc(it.stockQty ?? 0)} ${esc(it.unit || 'pcs')}</span>
                                    <span class="bc-text-xs bc-text-muted">Cost: ${esc(formatMoney(it.purchasePrice || 0, it.currency || cur))}</span>
                                  </div>`
                                : ''
                            }
                          </div>`;
                        })
                        .join('')}
                    </div>`
                  : `<div class="bc-empty">
                      <p>No catalog items match this filter yet.</p>
                      <button type="button" class="bc-btn bc-btn-primary" data-action="add-catalog">Add First Item</button>
                    </div>`
              }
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
  const isProd = existing?.itemType === 'product';

  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="${existing ? 'Edit Item' : 'Add Item'}">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${existing ? 'Edit Catalog Item' : 'Add Service / Product'}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="catalog-form">
          <div class="bc-field-row">
            <label class="bc-field"><span>Type</span>
              <select name="itemType" id="cat-type-sel" class="bc-input">
                <option value="service" ${!isProd ? 'selected' : ''}>Service (non-inventory)</option>
                <option value="product" ${isProd ? 'selected' : ''}>Product (track stock)</option>
              </select>
            </label>
            <label class="bc-field"><span>SKU / Code</span><input type="text" name="sku" class="bc-input" value="${esc(existing?.sku || '')}" placeholder="Optional" /></label>
            <label class="bc-field"><span>Category</span><input type="text" name="category" class="bc-input" value="${esc(existing?.category || '')}" placeholder="e.g. Design, Hardware" /></label>
          </div>
          <label class="bc-field"><span>Item / Service Name *</span><input type="text" name="name" class="bc-input" required value="${esc(existing?.name || '')}" placeholder="e.g. Website Redesign or Barcode Scanner" /></label>
          <label class="bc-field"><span>Description</span><input type="text" name="description" class="bc-input" value="${esc(existing?.description || '')}" placeholder="Shown on invoice line item" /></label>
          <div class="bc-field-row">
            <label class="bc-field"><span>Selling Rate *</span><input type="number" step="0.01" min="0" name="rate" class="bc-input" required value="${esc(existing?.rate ?? '')}" /></label>
            <label class="bc-field"><span>Purchase Cost</span><input type="number" step="0.01" min="0" name="purchasePrice" class="bc-input" value="${esc(existing?.purchasePrice ?? 0)}" /></label>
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
            <label class="bc-field"><span>Unit</span><input type="text" name="unit" class="bc-input" value="${esc(existing?.unit || (isProd ? 'pcs' : 'service'))}" placeholder="pcs / hrs / service" /></label>
            <label class="bc-field"><span>Default GST %</span>
              <select name="taxRate" class="bc-input">
                ${APP_CONFIG.gstSlabs.map((slab) => `<option value="${slab}" ${Number(existing?.taxRate ?? s.business.defaultTaxRate ?? 18) === slab ? 'selected' : ''}>${slab}%</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row" id="cat-stock-row" style="${isProd ? '' : 'display:none;'}">
            <label class="bc-field"><span>Stock Quantity</span><input type="number" step="0.01" min="0" name="stockQty" class="bc-input" value="${esc(existing?.stockQty ?? 0)}" /></label>
            <label class="bc-field"><span>Min Stock Alert</span><input type="number" step="0.01" min="0" name="minStock" class="bc-input" value="${esc(existing?.minStock ?? 5)}" /></label>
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

  host.querySelector('#cat-type-sel')?.addEventListener('change', (e) => {
    const row = host.querySelector('#cat-stock-row');
    if (row) row.style.display = e.target.value === 'product' ? '' : 'none';
  });

  host.querySelector('#catalog-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const itemType = f.itemType.value === 'product' ? 'product' : 'service';
    const item = {
      id: existing?.id || uid('cat'),
      itemType,
      sku: f.sku.value.trim(),
      category: f.category.value.trim(),
      name: f.name.value.trim(),
      description: f.description.value.trim(),
      rate: Number(f.rate.value) || 0,
      purchasePrice: Number(f.purchasePrice.value) || 0,
      currency: f.currency.value,
      hsn: f.hsn.value.trim(),
      unit: f.unit.value.trim() || (itemType === 'product' ? 'pcs' : 'service'),
      taxRate: Number(f.taxRate.value) || 0,
      stockQty: itemType === 'product' ? Math.max(0, Number(f.stockQty.value) || 0) : 0,
      minStock: itemType === 'product' ? Math.max(0, Number(f.minStock.value) || 0) : 0,
    };
    ctx.updateState((st) => {
      const idx = st.catalog.findIndex((i) => i.id === item.id);
      if (idx >= 0) st.catalog[idx] = item;
      else st.catalog.unshift(item);
      logAudit(existing ? 'Updated Catalog Item' : 'Added Catalog Item', item.name);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Catalog item updated.' : 'Added to catalog!', 'success');
  });
}

function openStockAdjustModal(itemId, ctx) {
  const item = ctx.getState().catalog.find((i) => i.id === itemId);
  if (!item) return;
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Adjust Stock">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">Adjust Stock — ${esc(item.name)}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="stk-form">
          <p class="bc-text-sm bc-text-muted" style="margin:0;">Current stock: <strong>${esc(item.stockQty ?? 0)} ${esc(item.unit || 'pcs')}</strong></p>
          <label class="bc-field"><span>Quantity Change (+ to add, − to deduct) *</span><input type="number" step="0.01" name="delta" class="bc-input" required placeholder="e.g. 10 or -2" /></label>
          <label class="bc-field"><span>Reason</span>
            <select name="reason" class="bc-input">
              <option>Purchase / Restock</option>
              <option>Manual adjustment</option>
              <option>Damaged / Expired</option>
              <option>Customer return</option>
            </select>
          </label>
          <label class="bc-field"><span>Ref Bill / Doc #</span><input type="text" name="refDoc" class="bc-input" placeholder="Optional" /></label>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">Update Stock</button>
          </div>
        </form>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#stk-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const delta = Number(f.delta.value) || 0;
    if (!delta) return;
    ctx.updateState(() => {
      adjustStock(itemId, delta, f.reason.value, f.refDoc.value.trim());
      logAudit('Adjusted Stock', `${item.name}: ${delta > 0 ? '+' : ''}${delta}`);
    });
    host.innerHTML = '';
    ctx.toast(`Stock updated for ${item.name}.`, 'success');
  });
}

function openCatalogCsvImportModal(ctx) {
  const host = document.getElementById('modal-host');
  let preview = null;
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="Import Catalog CSV">
        <div class="bc-modal-head">
          <div>
            <h2 class="bc-modal-title">Bulk Import Products & Services (CSV)</h2>
            <p class="bc-modal-sub">Upload a CSV matching our template to preview, validate rates/GST %, and flag duplicates before saving.</p>
          </div>
          <button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <div class="bc-inline-group" style="flex-wrap:wrap;">
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="cat-sample-csv">${icon('download', 14)} Download Sample CSV</button>
            <label class="bc-btn bc-btn-primary bc-btn-sm">${icon('upload', 14)} Choose CSV File<input type="file" id="cat-csv-file" accept=".csv,text/csv" hidden /></label>
          </div>
          <div id="cat-csv-preview"></div>
          <div class="bc-modal-foot">
            <label class="bc-check" style="margin-right:auto;"><input type="checkbox" id="cat-skip-dups" checked /><span>Skip duplicate item names</span></label>
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="button" class="bc-btn bc-btn-primary" id="cat-csv-commit" disabled>Import Valid Rows</button>
          </div>
        </div>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#cat-sample-csv')?.addEventListener('click', () => {
    downloadFile('billcraft-sample-catalog.csv', getSampleCatalogCsv(), 'text/csv;charset=utf-8');
  });

  const commitBtn = host.querySelector('#cat-csv-commit');
  const box = host.querySelector('#cat-csv-preview');

  host.querySelector('#cat-csv-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const s = ctx.getState();
    preview = previewCatalogCsvImport(await file.text(), s.catalog, s.business.defaultCurrency || 'INR');
    if (!preview.ok) {
      box.innerHTML = `<div class="bc-banner-warn">${esc(preview.error)}</div>`;
      commitBtn.disabled = true;
      return;
    }
    const allRows = [
      ...preview.invalidRows.map((r) => ({ ...r, invalid: true })),
      ...preview.validRows.map((r) => ({ ...r, invalid: false })),
    ];
    box.innerHTML = `
      <div class="bc-text-sm" style="margin-bottom:8px;"><strong>${preview.validRows.length}</strong> valid · <strong class="bc-kpi-danger">${preview.invalidRows.length}</strong> invalid</div>
      <div class="bc-table-wrap bc-csv-preview-wrap">
        <table class="bc-table">
          <thead><tr><th>Row</th><th>Name</th><th>Type</th><th>HSN/SAC</th><th>Rate</th><th>GST %</th><th>Status</th></tr></thead>
          <tbody>
            ${allRows
              .map(
                (r) => `<tr class="${r.invalid ? 'bc-row-invalid' : r.duplicate ? 'bc-row-dup' : ''}">
                  <td>${r.rowNum}</td>
                  <td><strong>${esc(r.record.name || '—')}</strong></td>
                  <td>${esc(r.record.itemType)}</td>
                  <td>${esc(r.record.hsn || '—')}</td>
                  <td>${esc(r.record.rate)}</td>
                  <td>${esc(r.record.taxRate)}%</td>
                  <td class="bc-text-xs">${r.invalid ? `<span class="bc-kpi-danger">${esc(r.issues.join(', '))}</span>` : r.duplicate ? '<span class="bc-badge bc-badge-partial">Duplicate</span>' : '<span class="bc-badge bc-badge-paid">Ready</span>'}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>`;
    commitBtn.disabled = preview.validRows.length === 0;
  });

  commitBtn?.addEventListener('click', () => {
    if (!preview?.ok) return;
    const skipDups = host.querySelector('#cat-skip-dups')?.checked;
    const toAdd = preview.validRows.filter((r) => !(skipDups && r.duplicate)).map((r) => r.record);
    ctx.updateState((s) => {
      s.catalog.unshift(...toAdd);
      logAudit('Imported Catalog CSV', `${toAdd.length} item(s)`);
    });
    host.innerHTML = '';
    ctx.toast(`Imported ${toAdd.length} catalog item(s).`, 'success');
  });
}

function bindCatalogEvents(root, ctx) {
  root.querySelectorAll('[data-cat-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      activeTab = b.dataset.catTab;
      ctx.rerender();
    }),
  );
  root.querySelectorAll('[data-cat-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      typeFilter = b.dataset.catFilter;
      ctx.rerender();
    }),
  );
  const search = root.querySelector('#cat-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('cat-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });
  root.querySelectorAll('[data-action="add-catalog"]').forEach((b) =>
    b.addEventListener('click', () => openCatalogModal(null, ctx)),
  );
  root.querySelectorAll('[data-action="edit-catalog"]').forEach((b) =>
    b.addEventListener('click', () => openCatalogModal(b.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="adjust-stock"]').forEach((b) =>
    b.addEventListener('click', () => openStockAdjustModal(b.dataset.id, ctx)),
  );
  root.querySelector('[data-action="import-catalog-csv"]')?.addEventListener('click', () => openCatalogCsvImportModal(ctx));
  root.querySelector('[data-action="export-catalog-csv"]')?.addEventListener('click', () => {
    exportCatalogCsv(ctx.getState().catalog);
    ctx.toast('Exported catalog CSV.', 'success');
  });
  root.querySelectorAll('[data-action="delete-catalog"]').forEach((b) =>
    b.addEventListener('click', () => {
      const it = ctx.getState().catalog.find((i) => i.id === b.dataset.id);
      if (!it) return;
      ctx.confirm(`Delete "${it.name}"?`, 'Existing invoices that used this item stay intact.', () => {
        ctx.updateState((s) => {
          s.catalog = s.catalog.filter((i) => i.id !== it.id);
          logAudit('Deleted Catalog Item', it.name);
        });
        ctx.toast('Item removed from catalog.', 'info');
      });
    }),
  );
}

Object.defineProperty(__exp, "renderCatalogView", { get: () => renderCatalogView, enumerable: true });
Object.defineProperty(__exp, "bindCatalogEvents", { get: () => bindCatalogEvents, enumerable: true });

  };
  __mods["src/lib/csv_import.js"] = function(__exp, __req) {
const { buildCsv, parseCsv, uid } = __req("src/lib/format.js");
const { getStateByCode, getStateByName, validateGstin } = __req("src/lib/india.js");
/**
 * Bulk CSV importers with sample template generators, duplicate detection,
 * and Mod-36 GSTIN validation for Customers and Products/Services Catalog.
 */

const CLIENT_CSV_HEADERS = ['Name', 'GSTIN', 'State', 'Phone', 'Email', 'Address', 'Currency'];
const CATALOG_CSV_HEADERS = ['Item Name', 'Type', 'SKU', 'Category', 'HSN/SAC', 'Unit', 'Purchase Price', 'Rate', 'GST %', 'Stock Qty', 'Min Stock', 'Description'];

function getSampleClientsCsv() {
  return buildCsv(CLIENT_CSV_HEADERS, [
    ['Sharma Traders Pvt Ltd', '', 'Karnataka', '', 'accounts@sharma.example', 'Bengaluru', 'INR'],
    ['Mehta Digital Agency', '', 'Maharashtra', '', 'billing@mehta.example', 'Mumbai', 'INR'],
  ]);
}

function getSampleCatalogCsv() {
  return buildCsv(CATALOG_CSV_HEADERS, [
    ['Website Redesign', 'service', 'SRV-WEB', 'Design', '998391', 'project', '0', '45000', '18', '0', '0', 'Responsive website design & build'],
    ['Wireless Barcode Scanner', 'product', 'PRD-SCAN-01', 'Hardware', '847160', 'pcs', '1800', '2950', '18', '15', '5', 'USB/Bluetooth handheld scanner'],
  ]);
}

function normHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findCol(headers, aliases) {
  const norm = headers.map(normHeader);
  for (const a of aliases) {
    const idx = norm.indexOf(normHeader(a));
    if (idx >= 0) return idx;
  }
  return -1;
}

function previewClientsCsvImport(csvText, existingClients = []) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one client row.', validRows: [], invalidRows: [] };
  }
  const headers = rows[0];
  const iName = findCol(headers, ['name', 'clientname', 'customername', 'businessname']);
  const iGst = findCol(headers, ['gstin', 'taxid', 'gst']);
  const iState = findCol(headers, ['state', 'statecode']);
  const iPhone = findCol(headers, ['phone', 'mobile', 'whatsapp']);
  const iEmail = findCol(headers, ['email', 'mail']);
  const iAddr = findCol(headers, ['address', 'billingaddress']);
  const iCur = findCol(headers, ['currency']);

  if (iName < 0) {
    return { ok: false, error: 'Missing required "Name" column in CSV header.', validRows: [], invalidRows: [] };
  }

  const existingNames = new Set(existingClients.map((c) => String(c.name || '').trim().toLowerCase()));
  const existingGstins = new Set(existingClients.map((c) => String(c.taxId || '').trim().toUpperCase()).filter(Boolean));
  const seenNames = new Set();
  const seenGstins = new Set();

  const validRows = [];
  const invalidRows = [];

  for (let r = 1; r < rows.length; r++) {
    const line = rows[r];
    const rowNum = r + 1;
    const name = String(line[iName] || '').trim();
    const rawGst = iGst >= 0 ? String(line[iGst] || '').trim().toUpperCase() : '';
    const rawState = iState >= 0 ? String(line[iState] || '').trim() : '';
    const phone = iPhone >= 0 ? String(line[iPhone] || '').trim() : '';
    const email = iEmail >= 0 ? String(line[iEmail] || '').trim() : '';
    const address = iAddr >= 0 ? String(line[iAddr] || '').trim() : '';
    const currency = (iCur >= 0 ? String(line[iCur] || '').trim().toUpperCase() : '') || 'INR';

    const issues = [];
    if (!name) issues.push('Missing client name');
    let stateObj = getStateByCode(rawState) || getStateByName(rawState);
    if (rawGst) {
      const check = validateGstin(rawGst);
      if (!check.valid) {
        issues.push(`Invalid GSTIN (${check.message})`);
      } else if (!stateObj && check.stateCode) {
        stateObj = getStateByCode(check.stateCode);
      }
    }
    const lowerName = name.toLowerCase();
    const isDup =
      existingNames.has(lowerName) ||
      seenNames.has(lowerName) ||
      (rawGst && (existingGstins.has(rawGst) || seenGstins.has(rawGst)));

    const record = {
      id: uid('cl'),
      name,
      contactName: '',
      email,
      phone,
      address,
      shippingAddress: '',
      state: stateObj?.name || rawState,
      stateCode: stateObj?.code || '',
      taxId: rawGst,
      currency: ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD'].includes(currency) ? currency : 'INR',
      category: 'Imported',
      notes: '',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    if (issues.length) {
      invalidRows.push({ rowNum, record, issues });
    } else {
      seenNames.add(lowerName);
      if (rawGst) seenGstins.add(rawGst);
      validRows.push({ rowNum, record, duplicate: isDup });
    }
  }

  return { ok: true, validRows, invalidRows };
}

function previewCatalogCsvImport(csvText, existingCatalog = [], defaultCurrency = 'INR') {
  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one item row.', validRows: [], invalidRows: [] };
  }
  const headers = rows[0];
  const iName = findCol(headers, ['itemname', 'name', 'product', 'service']);
  const iType = findCol(headers, ['type', 'itemtype']);
  const iSku = findCol(headers, ['sku', 'code']);
  const iCat = findCol(headers, ['category', 'group']);
  const iHsn = findCol(headers, ['hsnsac', 'hsn', 'sac']);
  const iUnit = findCol(headers, ['unit', 'uom']);
  const iCost = findCol(headers, ['purchaseprice', 'cost', 'buyprice']);
  const iRate = findCol(headers, ['rate', 'price', 'sellingprice']);
  const iGst = findCol(headers, ['gst', 'gstpercent', 'taxrate', 'tax']);
  const iStock = findCol(headers, ['stockqty', 'stock', 'qty', 'quantity']);
  const iMin = findCol(headers, ['minstock', 'reorderlevel']);
  const iDesc = findCol(headers, ['description', 'desc']);

  if (iName < 0 || iRate < 0) {
    return { ok: false, error: 'Missing required "Item Name" or "Rate" column in CSV header.', validRows: [], invalidRows: [] };
  }

  const existingNames = new Set(existingCatalog.map((c) => String(c.name || '').trim().toLowerCase()));
  const seenNames = new Set();
  const validRows = [];
  const invalidRows = [];

  for (let r = 1; r < rows.length; r++) {
    const line = rows[r];
    const rowNum = r + 1;
    const name = String(line[iName] || '').trim();
    const rateCell = String(line[iRate] ?? '').trim();
    const rawRate = rateCell === '' ? NaN : Number(rateCell);
    const rawType = iType >= 0 ? String(line[iType] || '').trim().toLowerCase() : 'service';
    const itemType = rawType.startsWith('prod') || rawType === 'goods' ? 'product' : 'service';
    const gstCell = iGst >= 0 ? String(line[iGst] ?? '').trim() : '';
    const taxRate = gstCell !== '' ? Number(gstCell) : 18;
    const purchasePrice = iCost >= 0 ? Math.max(0, Number(line[iCost]) || 0) : 0;
    const stockQty = iStock >= 0 && itemType === 'product' ? Math.max(0, Number(line[iStock]) || 0) : 0;
    const minStock = iMin >= 0 && itemType === 'product' ? Math.max(0, Number(line[iMin]) || 0) : 0;

    const issues = [];
    if (!name) issues.push('Missing item name');
    if (!Number.isFinite(rawRate) || rawRate < 0) issues.push('Invalid selling rate');
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) issues.push('Invalid GST %');

    const record = {
      id: uid('cat'),
      name,
      itemType,
      sku: iSku >= 0 ? String(line[iSku] || '').trim() : '',
      category: iCat >= 0 ? String(line[iCat] || '').trim() : '',
      description: iDesc >= 0 ? String(line[iDesc] || '').trim() : '',
      hsn: iHsn >= 0 ? String(line[iHsn] || '').trim() : '',
      unit: iUnit >= 0 && String(line[iUnit] || '').trim() ? String(line[iUnit]).trim() : itemType === 'product' ? 'pcs' : 'service',
      purchasePrice,
      rate: Number.isFinite(rawRate) ? rawRate : 0,
      taxRate: Number.isFinite(taxRate) ? taxRate : 18,
      stockQty,
      minStock,
      currency: defaultCurrency || 'INR',
    };

    const lowerName = name.toLowerCase();
    if (issues.length) {
      invalidRows.push({ rowNum, record, issues });
    } else {
      const isDup = existingNames.has(lowerName) || seenNames.has(lowerName);
      seenNames.add(lowerName);
      validRows.push({ rowNum, record, duplicate: isDup });
    }
  }

  return { ok: true, validRows, invalidRows };
}

Object.defineProperty(__exp, "getSampleClientsCsv", { get: () => getSampleClientsCsv, enumerable: true });
Object.defineProperty(__exp, "getSampleCatalogCsv", { get: () => getSampleCatalogCsv, enumerable: true });
Object.defineProperty(__exp, "previewClientsCsvImport", { get: () => previewClientsCsvImport, enumerable: true });
Object.defineProperty(__exp, "previewCatalogCsvImport", { get: () => previewCatalogCsvImport, enumerable: true });
Object.defineProperty(__exp, "CLIENT_CSV_HEADERS", { get: () => CLIENT_CSV_HEADERS, enumerable: true });
Object.defineProperty(__exp, "CATALOG_CSV_HEADERS", { get: () => CATALOG_CSV_HEADERS, enumerable: true });

  };
  __mods["src/views/clients.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getSampleClientsCsv, previewClientsCsvImport } = __req("src/lib/csv_import.js");
const { downloadFile, exportClientsCsv } = __req("src/lib/exports.js");
const { computeDocumentTotals, esc, formatMoney, getEffectiveStatus, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { INDIAN_STATES, getStateByCode, validateGstin } = __req("src/lib/india.js");
const { getClientById, logAudit } = __req("src/lib/store.js");
const { renderClientStatementHtml } = __req("src/lib/templates.js");
let searchQuery = '';
let filterMode = 'all'; // 'all' | 'due' | 'b2b'

function renderClientsView(state) {
  const enriched = state.clients.map((c) => {
    const cur = c.currency || state.business.defaultCurrency || 'INR';
    const invoices = state.documents.filter((d) => d.clientId === c.id && d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
    const creditNotes = state.documents.filter((d) => d.clientId === c.id && d.type === 'credit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
    const billed = invoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
    const cnSum = creditNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
    const due = Math.max(0, invoices.reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0) - cnSum);
    const overdueCount = invoices.filter((d) => getEffectiveStatus(d) === 'overdue').length;
    return { c, cur, billed, cnSum, due, invoicesCount: invoices.length, overdueCount };
  });

  const filtered = enriched.filter(({ c, due }) => {
    if (filterMode === 'due' && due <= 0.01) return false;
    if (filterMode === 'b2b' && !c.taxId) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const hay = `${c.name} ${c.contactName || ''} ${c.email || ''} ${c.phone || ''} ${c.taxId || ''} ${c.state || ''} ${c.category || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Customers & CRM</h1>
          <p class="bc-page-sub">Manage GSTINs (Mod-36 checked), state codes, bulk CSV import, balances, credit notes & Account Statements.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="import-clients-csv">${icon('upload', 15)} Import CSV</button>
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-clients-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-client">${icon('plus', 15)} Add Client</button>
        </div>
      </div>

      <div class="bc-card">
        <div class="bc-toolbar">
          <div class="bc-filter-pills">
            ${[
              ['all', `All (${state.clients.length})`],
              ['due', 'With Balance Due'],
              ['b2b', 'B2B (GSTIN)'],
            ]
              .map(([k, lbl]) => `<button type="button" class="bc-pill ${filterMode === k ? 'active' : ''}" data-cl-filter="${k}">${esc(lbl)}</button>`)
              .join('')}
          </div>
          <div class="bc-search-box">
            ${icon('search', 15)}
            <input type="search" id="cl-search" placeholder="Search name, GSTIN, state, phone..." value="${esc(searchQuery)}" />
          </div>
        </div>

        ${
          filtered.length
            ? `<div class="bc-client-grid" style="margin-top:14px;">
                ${filtered
                  .map(
                    ({ c, cur, billed, cnSum, due, invoicesCount, overdueCount }) => `
                      <div class="bc-card bc-client-card">
                        <div class="bc-client-head">
                          <div class="bc-client-avatar">${esc((c.name || 'C').slice(0, 2).toUpperCase())}</div>
                          <div class="bc-client-info">
                            <h3>${esc(c.name)}</h3>
                            <div class="bc-text-sm bc-text-muted">${esc(c.contactName || c.state || c.email || 'Client profile')}${c.category ? ' · ' + esc(c.category) : ''}</div>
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
                          <div><span>Invoices</span><strong>${invoicesCount}</strong></div>
                        </div>
                        ${cnSum > 0 ? `<div class="bc-text-xs bc-text-muted">Credit Notes issued: ${esc(formatMoney(cnSum, cur))}</div>` : ''}
                        <div class="bc-client-foot">
                          <a href="#/builder?type=invoice&clientId=${encodeURIComponent(c.id)}" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('plus', 13)} Invoice</a>
                          <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-action="client-statement" data-id="${esc(c.id)}">${icon('statement', 13)} Statement</button>
                        </div>
                      </div>`,
                  )
                  .join('')}
              </div>`
            : `<div class="bc-empty">
                <p>No clients match this filter yet.</p>
                <div class="bc-inline-group" style="justify-content:center;">
                  <button type="button" class="bc-btn bc-btn-secondary" data-action="import-clients-csv">Import CSV</button>
                  <button type="button" class="bc-btn bc-btn-primary" data-action="add-client">Add Client</button>
                </div>
              </div>`
        }
      </div>
    </div>
  `;
}

function openStatementModal(clientId, ctx) {
  const client = getClientById(clientId);
  if (!client) return;
  const s = ctx.getState();
  const stmtDocs = s.documents.filter((d) => d.clientId === client.id && ['invoice', 'debit_note', 'credit_note'].includes(d.type));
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
          ${renderClientStatementHtml(client, stmtDocs, s.business)}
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
      win.opener = null;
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

function openClientsCsvImportModal(ctx) {
  const host = document.getElementById('modal-host');
  let preview = null;
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-xl" role="dialog" aria-modal="true" aria-label="Import Clients CSV">
        <div class="bc-modal-head">
          <div>
            <h2 class="bc-modal-title">Bulk Import Customers (CSV)</h2>
            <p class="bc-modal-sub">Every GSTIN is validated with the official Mod-36 checksum before saving.</p>
          </div>
          <button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <div class="bc-inline-group" style="flex-wrap:wrap;">
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="cl-sample-csv">${icon('download', 14)} Download Sample CSV</button>
            <label class="bc-btn bc-btn-primary bc-btn-sm">${icon('upload', 14)} Choose CSV File<input type="file" id="cl-csv-file" accept=".csv,text/csv" hidden /></label>
          </div>
          <div id="cl-csv-preview"></div>
          <div class="bc-modal-foot">
            <label class="bc-check" style="margin-right:auto;"><input type="checkbox" id="cl-skip-dups" checked /><span>Skip duplicate names / GSTINs</span></label>
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="button" class="bc-btn bc-btn-primary" id="cl-csv-commit" disabled>Import Valid Rows</button>
          </div>
        </div>
      </div>
    </div>`;

  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#cl-sample-csv')?.addEventListener('click', () => {
    downloadFile('billcraft-sample-clients.csv', getSampleClientsCsv(), 'text/csv;charset=utf-8');
  });

  const commitBtn = host.querySelector('#cl-csv-commit');
  const box = host.querySelector('#cl-csv-preview');

  host.querySelector('#cl-csv-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    preview = previewClientsCsvImport(await file.text(), ctx.getState().clients);
    if (!preview.ok) {
      box.innerHTML = `<div class="bc-banner-warn">${esc(preview.error)}</div>`;
      commitBtn.disabled = true;
      return;
    }
    const allRows = [
      ...preview.invalidRows.map((r) => ({ ...r, invalid: true })),
      ...preview.validRows.map((r) => ({ ...r, invalid: false })),
    ];
    box.innerHTML = `
      <div class="bc-text-sm" style="margin-bottom:8px;"><strong>${preview.validRows.length}</strong> valid · <strong class="bc-kpi-danger">${preview.invalidRows.length}</strong> invalid (blocked until fixed)</div>
      <div class="bc-table-wrap bc-csv-preview-wrap">
        <table class="bc-table">
          <thead><tr><th>Row</th><th>Name</th><th>GSTIN</th><th>State</th><th>Phone</th><th>Status</th></tr></thead>
          <tbody>
            ${allRows
              .map(
                (r) => `<tr class="${r.invalid ? 'bc-row-invalid' : r.duplicate ? 'bc-row-dup' : ''}">
                  <td>${r.rowNum}</td>
                  <td><strong>${esc(r.record.name || '—')}</strong></td>
                  <td class="bc-text-xs">${esc(r.record.taxId || '—')}</td>
                  <td>${esc(r.record.state || '—')}</td>
                  <td class="bc-text-xs">${esc(r.record.phone || '—')}</td>
                  <td class="bc-text-xs">${r.invalid ? `<span class="bc-kpi-danger">${esc(r.issues.join(', '))}</span>` : r.duplicate ? '<span class="bc-badge bc-badge-partial">Duplicate</span>' : '<span class="bc-badge bc-badge-paid">Ready</span>'}</td>
                </tr>`,
              )
              .join('')}
          </tbody>
        </table>
      </div>`;
    commitBtn.disabled = preview.validRows.length === 0;
  });

  commitBtn?.addEventListener('click', () => {
    if (!preview?.ok) return;
    const skipDups = host.querySelector('#cl-skip-dups')?.checked;
    const toAdd = preview.validRows.filter((r) => !(skipDups && r.duplicate)).map((r) => r.record);
    ctx.updateState((s) => {
      s.clients.unshift(...toAdd);
      logAudit('Imported Clients CSV', `${toAdd.length} customer(s)`);
    });
    host.innerHTML = '';
    ctx.toast(`Imported ${toAdd.length} customer(s).`, 'success');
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
            <label class="bc-field"><span>Category</span><input type="text" name="category" class="bc-input" value="${esc(existing?.category || '')}" placeholder="e.g. Retail, Agency" /></label>
            <label class="bc-field"><span>Preferred Currency</span>
              <select name="currency" class="bc-input">
                ${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code} (${c.symbol})</option>`).join('')}
              </select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Email</span><input type="email" name="email" class="bc-input" value="${esc(existing?.email || '')}" placeholder="accounts@client.com" /></label>
            <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" name="phone" class="bc-input" value="${esc(existing?.phone || '')}" placeholder="Enter phone number" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field">
              <span>GSTIN / Tax ID (optional)</span>
              <input type="text" name="taxId" id="cl-gstin-input" class="bc-input bc-mono-input" value="${esc(existing?.taxId || '')}" placeholder="15-char GSTIN (optional)" style="text-transform:uppercase;" />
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
          <label class="bc-field"><span>Notes (internal CRM)</span><input type="text" name="notes" class="bc-input" value="${esc(existing?.notes || '')}" placeholder="Payment terms, contact preference..." /></label>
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
      category: f.category.value.trim(),
      currency: f.currency.value,
      email: f.email.value.trim(),
      phone: f.phone.value.trim(),
      address: f.address.value.trim(),
      shippingAddress: f.shippingAddress.value.trim(),
      notes: f.notes.value.trim(),
      stateCode: stObj?.code || '',
      state: stObj?.name || '',
      taxId: f.taxId.value.trim().toUpperCase(),
      createdAt: existing?.createdAt || todayIso(),
    };
    ctx.updateState((s) => {
      const idx = s.clients.findIndex((c) => c.id === savedId);
      if (idx >= 0) s.clients[idx] = { ...s.clients[idx], ...data };
      else s.clients.unshift(data);
      logAudit(existing ? 'Updated Client' : 'Added Client', data.name);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Client updated.' : 'Client added!', 'success');
    onSaved?.(savedId);
  });
}

function bindClientsEvents(root, ctx) {
  root.querySelectorAll('[data-cl-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      filterMode = b.dataset.clFilter;
      ctx.rerender();
    }),
  );
  const search = root.querySelector('#cl-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('cl-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });
  root.querySelectorAll('[data-action="add-client"]').forEach((btn) =>
    btn.addEventListener('click', () => openClientModal(null, ctx)),
  );
  root.querySelectorAll('[data-action="edit-client"]').forEach((btn) =>
    btn.addEventListener('click', () => openClientModal(btn.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="client-statement"]').forEach((btn) =>
    btn.addEventListener('click', () => openStatementModal(btn.dataset.id, ctx)),
  );
  root.querySelector('[data-action="import-clients-csv"]')?.addEventListener('click', () => openClientsCsvImportModal(ctx));
  root.querySelectorAll('[data-action="delete-client"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const c = getClientById(btn.dataset.id);
      if (!c) return;
      ctx.confirm(`Delete client "${c.name}"?`, 'Existing invoices stay intact with snapshots.', () => {
        ctx.updateState((s) => {
          s.clients = s.clients.filter((cl) => cl.id !== c.id);
          logAudit('Deleted Client', c.name);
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
  __mods["src/views/dashboard.js"] = function(__exp, __req) {
const { getCurrentUser } = __req("src/lib/auth.js");
const { renderCashflowChart, renderStatusDonut } = __req("src/lib/charts.js");
const { addDaysIso, computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, monthKey, round2, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { DOC_TYPE_META, bumpSequence, generateNextNumber, getClientById, logAudit } = __req("src/lib/store.js");
function renderDashboardView(state) {
  const defaultCur = state.business.defaultCurrency || 'INR';
  const invoices = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
  const primaryInvoices = invoices.filter((d) => (d.currency || defaultCur) === defaultCur);
  const otherCurInvoices = invoices.filter((d) => (d.currency || defaultCur) !== defaultCur);
  const primaryExpenses = state.expenses.filter((e) => (e.currency || defaultCur) === defaultCur);
  const primaryPurchases = (state.purchases || []).filter((p) => (p.currency || defaultCur) === defaultCur);

  let totalBilled = 0;
  let totalCashCollected = 0;
  let totalTds = 0;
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
    totalBilled = round2(totalBilled + t.total);
    if (inv.payments?.length) {
      totalCashCollected = round2(totalCashCollected + t.netCashPaid);
      totalTds = round2(totalTds + t.tdsTotal);
    } else if (inv.status === 'paid') {
      totalCashCollected = round2(totalCashCollected + t.total);
    }
    if (!t.rcm) totalGst = round2(totalGst + t.taxTotal);
    if (st === 'overdue') totalOverdue = round2(totalOverdue + t.balanceDue);
    else if (st !== 'paid' && st !== 'draft') totalPending = round2(totalPending + t.balanceDue);
  }

  const totalExpenses = round2(primaryExpenses.reduce((s, e) => s + Number(e.amount || 0), 0));
  const totalPurchases = round2(primaryPurchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const netProfit = round2(totalCashCollected - totalExpenses - totalPurchases);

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
    const purchases = primaryPurchases.filter((p) => monthKey(p.date) === key).reduce((s, p) => s + Number(p.totalAmount || 0), 0);
    series.push({ key, label, revenue: round2(revenue), expenses: round2(expenses + purchases) });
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
            Welcome${user?.name ? ', ' + esc(user.name) : ''}! Financial summary in ${esc(defaultCur)} as of ${formatDate(todayIso())}.
          </p>
        </div>
        <div class="bc-head-actions">
          <a href="#/builder?type=quote" class="bc-btn bc-btn-secondary">${icon('plus', 15)} New Quote</a>
          <a href="${needsSetup ? '#/setup' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">${icon('plus', 15)} Make Invoice</a>
        </div>
      </div>

      ${
        needsSetup || state.clients.length === 0 || state.documents.length === 0
          ? (() => {
              const hasBiz = Boolean(state.onboardingComplete && state.business.name);
              const hasClient = state.clients.length > 0;
              const hasDoc = state.documents.length > 0;
              const doneCount = [hasBiz, hasClient, hasDoc].filter(Boolean).length;
              return `<div class="bc-setup-cta-card">
                <div style="flex:1;min-width:240px;">
                  <h3>${icon('wand', 18)} Getting Started (${doneCount}/3 complete)</h3>
                  <p style="margin-bottom:10px;">Set up your GST profile, add a customer, and create your first invoice — everything saves locally automatically.</p>
                  <div class="bc-inline-group" style="flex-wrap:wrap;gap:8px;">
                    <a href="#/setup" class="bc-badge ${hasBiz ? 'bc-badge-paid' : 'bc-badge-neutral'}" style="text-decoration:none;padding:6px 10px;">${hasBiz ? '✓' : '1.'} Business &amp; GST Setup</a>
                    <a href="#/clients" class="bc-badge ${hasClient ? 'bc-badge-paid' : 'bc-badge-neutral'}" style="text-decoration:none;padding:6px 10px;">${hasClient ? '✓' : '2.'} Add First Customer</a>
                    <a href="${needsSetup ? '#/setup' : '#/builder?type=invoice'}" class="bc-badge ${hasDoc ? 'bc-badge-paid' : 'bc-badge-neutral'}" style="text-decoration:none;padding:6px 10px;">${hasDoc ? '✓' : '3.'} Create First Invoice</a>
                  </div>
                </div>
                <div class="bc-inline-group" style="flex-wrap:wrap;">
                  ${!hasDoc ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="create-sample-invoice">${icon('fileText', 15)} Try Sample Invoice</button>` : ''}
                  <a href="${!hasBiz ? '#/setup' : !hasClient ? '#/clients' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">${icon('arrowRight', 15)} ${!hasBiz ? 'Start Setup Wizard' : !hasClient ? 'Add Customer' : 'Create Invoice'}</a>
                </div>
              </div>`;
            })()
          : ''
      }

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Cash Collected (${esc(defaultCur)})</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalCashCollected, defaultCur))}</div>
          <div class="bc-kpi-meta">Of ${esc(formatMoney(totalBilled, defaultCur))} billed${totalTds > 0 ? ` · TDS ${esc(formatMoney(totalTds, defaultCur))}` : ''}</div>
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
          <div class="bc-kpi-label">Cash Net Profit / GST</div>
          <div class="bc-kpi-val ${netProfit < 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(netProfit, defaultCur))}</div>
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
                        const c = getClientById(doc.clientId) || doc.clientSnapshot;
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
          <h3>Recent Invoices &amp; Documents</h3>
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
                        const c = getClientById(doc.clientId) || doc.clientSnapshot;
                        const t = computeDocumentTotals(doc);
                        const st = getEffectiveStatus(doc);
                        const meta = DOC_TYPE_META[doc.type] || DOC_TYPE_META.invoice;
                        return `<tr>
                          <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a></td>
                          <td><span class="bc-type-tag">${esc(meta.short)}</span></td>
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
                <p>No invoices yet. Create your first invoice or load a sample draft invoice to explore the builder and PDF print layout.</p>
                <div class="bc-inline-group" style="justify-content:center;flex-wrap:wrap;">
                  <button type="button" class="bc-btn bc-btn-secondary" data-action="create-sample-invoice">${icon('fileText', 15)} Try Sample Draft</button>
                  <a href="${needsSetup ? '#/setup' : '#/builder?type=invoice'}" class="bc-btn bc-btn-primary">Make First Invoice</a>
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

  root.querySelectorAll('[data-action="create-sample-invoice"]').forEach((b) =>
    b.addEventListener('click', () => {
      const s = ctx.getState();
      const cur = s.business.defaultCurrency || 'INR';
      const sampleDocId = uid('doc');
      ctx.updateState((st) => {
        let clientId = st.clients[0]?.id || '';
        if (!clientId) {
          clientId = uid('cl');
          st.clients.unshift({
            id: clientId,
            name: 'Sample Client Pvt Ltd',
            contactName: 'Accounts Team',
            email: 'accounts@example.in',
            phone: '',
            address: 'MG Road, Bengaluru',
            state: st.business.state || 'Karnataka',
            stateCode: st.business.stateCode || '29',
            taxId: '',
            currency: cur,
            category: 'Sample',
            notes: 'Sample customer — edit or delete anytime.',
            createdAt: todayIso(),
          });
        }
        const number = generateNextNumber('invoice');
        const termsDays = Math.max(0, Number(st.business.defaultTermsDays) || 14);
        st.documents.unshift({
          id: sampleDocId,
          type: 'invoice',
          number,
          poNumber: 'SAMPLE-DEMO',
          clientId,
          placeOfSupply: st.business.stateCode || '29',
          issueDate: todayIso(),
          dueDate: addDaysIso(todayIso(), termsDays),
          status: 'draft',
          currency: cur,
          taxMode: st.business.defaultTaxMode || 'gst_intra',
          pricingMode: 'exclusive',
          rcm: false,
          shippingCharge: 0,
          roundOffEnabled: false,
          taxLabel: st.business.defaultTaxLabel || 'GST',
          taxRate: st.business.defaultTaxMode === 'none' ? 0 : Number(st.business.defaultTaxRate ?? 18),
          discountType: 'percent',
          discountValue: 0,
          template: st.business.template || 'studio',
          printFormat: st.business.printFormat || 'a4',
          accentColor: st.business.accentColor || '#2563eb',
          items: [
            { id: uid('it'), catalogItemId: '', description: 'Website Design & Development (Sample)', hsn: '998314', qty: 1, rate: cur === 'INR' ? 25000 : 800, discountPct: 0, taxRate: '' },
            { id: uid('it'), catalogItemId: '', description: 'Monthly Maintenance Support (Sample)', hsn: '998313', qty: 1, rate: cur === 'INR' ? 5000 : 200, discountPct: 0, taxRate: '' },
          ],
          payments: [],
          notes: 'Sample draft invoice for exploration — edit or delete anytime.',
          terms: termsDays === 0 ? 'Due on receipt.' : `Net ${termsDays} days.`,
          showUpiQr: Boolean(cur === 'INR' && st.business.upiId),
          showPayLink: Boolean(st.business.paymentLink),
          payLink: st.business.paymentLink || '',
          createdAt: todayIso(),
        });
        bumpSequence('invoice');
        logAudit('Created Sample Invoice', number);
      });
      ctx.toast('Sample draft invoice created — feel free to edit, print, or delete it.', 'success');
      window.location.hash = `#/builder?id=${encodeURIComponent(sampleDocId)}`;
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
const { exportDocumentsCsv } = __req("src/lib/exports.js");
const { addDaysIso, computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, round2, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { buildStatelessPayUrl } = __req("src/lib/paylink.js");
const { bumpSequence, convertDocToInvoice, createCreditNoteFromInvoice, DOC_TYPE_META, generateNextNumber, getClientById, getDocumentById, logAudit } = __req("src/lib/store.js");
let activeFilter = 'all';
let searchQuery = '';

function renderDocumentsView(state) {
  const docs = state.documents.filter((doc) => {
    const st = getEffectiveStatus(doc);
    if (activeFilter === 'invoices' && doc.type !== 'invoice') return false;
    if (activeFilter === 'proforma' && doc.type !== 'proforma') return false;
    if (activeFilter === 'quotes' && doc.type !== 'quote') return false;
    if (activeFilter === 'credit_note' && doc.type !== 'credit_note') return false;
    if (activeFilter === 'debit_note' && doc.type !== 'debit_note') return false;
    if (activeFilter === 'challan' && doc.type !== 'challan') return false;
    if (['paid', 'overdue', 'draft', 'sent', 'partial', 'void'].includes(activeFilter) && st !== activeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const c = getClientById(doc.clientId) || doc.clientSnapshot;
      const hay = `${doc.number} ${doc.poNumber || ''} ${doc.originalInvoiceNumber || ''} ${c?.name || ''} ${c?.email || ''} ${doc.notes || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const filters = [
    ['all', 'All'],
    ['invoices', 'Invoices'],
    ['proforma', 'Proforma'],
    ['quotes', 'Quotes'],
    ['credit_note', 'Credit Notes'],
    ['debit_note', 'Debit Notes'],
    ['challan', 'Challans'],
    ['overdue', 'Overdue'],
    ['partial', 'Partial'],
    ['paid', 'Paid'],
    ['draft', 'Draft'],
    ['void', 'Void'],
  ];

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Invoices & Documents</h1>
          <p class="bc-page-sub">Tax Invoices, Proformas, Quotes, Credit/Debit Notes & Delivery Challans — with partial payments, TDS & View & Pay links.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-docs-csv">${icon('download', 15)} Export CSV</button>
          <a href="#/gst-report" class="bc-btn bc-btn-secondary">${icon('tax', 15)} GST Center</a>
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
            <input type="search" id="docs-search" placeholder="Search doc #, PO #, ref invoice, client..." value="${esc(searchQuery)}" />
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
                        const meta = DOC_TYPE_META[doc.type] || DOC_TYPE_META.invoice;
                        const canConvert = ['quote', 'proforma', 'challan'].includes(doc.type);
                        const canPay = ['invoice', 'debit_note'].includes(doc.type) && st !== 'paid' && st !== 'void';
                        const nonBal = ['quote', 'proforma', 'challan', 'credit_note'].includes(doc.type) || st === 'void';
                        return `<tr>
                          <td>
                            <a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a>
                            <div class="bc-text-xs bc-text-muted">${esc(meta.short)}${t.rcm ? ' · RCM' : ''}${doc.convertedFrom ? ' · from ' + esc(doc.convertedFrom) : ''}${doc.originalInvoiceNumber ? ' · ref ' + esc(doc.originalInvoiceNumber) : ''}</div>
                          </td>
                          <td>${esc(c?.name || doc.clientSnapshot?.name || 'No client')}</td>
                          <td>${esc(formatDate(doc.issueDate))}</td>
                          <td>${esc(formatDate(doc.dueDate))}</td>
                          <td><span class="bc-badge bc-badge-${esc(st)}">${esc(st)}</span></td>
                          <td class="bc-num">${esc(formatMoney(t.total, doc.currency))}</td>
                          <td class="bc-num"><strong>${nonBal ? '—' : esc(formatMoney(t.balanceDue, doc.currency))}</strong>${t.tdsTotal > 0 ? `<div class="bc-text-xs bc-text-muted">TDS ${esc(formatMoney(t.tdsTotal, doc.currency))}</div>` : ''}</td>
                          <td class="bc-right">
                            <div class="bc-row-actions">
                              <a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-icon-btn" title="Edit & Print PDF">${icon('edit', 15)}</a>
                              ${canConvert ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Convert to Tax Invoice" data-action="convert-doc" data-id="${esc(doc.id)}">${icon('convert', 15)}</button>` : ''}
                              ${canPay ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Record Payment / TDS" data-action="record-payment" data-id="${esc(doc.id)}">${icon('dollar', 15)}</button>` : ''}
                              ${doc.type === 'invoice' && st !== 'void' ? `<button type="button" class="bc-icon-btn" title="Issue Credit Note" data-action="create-cn" data-id="${esc(doc.id)}">${icon('file', 14)}</button>` : ''}
                              ${!nonBal && st !== 'paid' ? `<button type="button" class="bc-icon-btn" title="Copy View & Pay Link" data-action="copy-pay-link" data-id="${esc(doc.id)}">${icon('link', 14)}</button>` : ''}
                              ${doc.type === 'invoice' && st !== 'void' ? `<button type="button" class="bc-icon-btn" title="Mark Void" data-action="void-doc" data-id="${esc(doc.id)}">${icon('ban', 14)}</button>` : ''}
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
                <div class="bc-inline-group" style="justify-content:center;flex-wrap:wrap;">
                  <a href="#/builder?type=invoice" class="bc-btn bc-btn-primary">New Tax Invoice</a>
                  <a href="#/builder?type=credit_note" class="bc-btn bc-btn-secondary">Credit Note</a>
                  <a href="#/builder?type=challan" class="bc-btn bc-btn-secondary">Delivery Challan</a>
                </div>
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
          <label class="bc-field"><span>TDS % Preset (on Taxable ${esc(formatMoney(totals.taxableAmount, doc.currency))})</span>
            <select name="tdsPct" id="pay-tds-pct" class="bc-input">
              <option value="0">0% — Full cash/bank payment (no TDS)</option>
              <option value="1">1% — Contractor Ind./HUF (194C)</option>
              <option value="2">2% — Contractor Co. / Tech (194C / 194J)</option>
              <option value="5">5% — Commission / Rent (194H / 194IB)</option>
              <option value="10">10% — Professional Services (194J)</option>
            </select>
          </label>
          <div class="bc-field-row">
            <label class="bc-field"><span>Net Cash Received (${esc(doc.currency)})</span><input type="number" step="0.01" min="0" name="amount" id="pay-cash-amt" class="bc-input" value="${totals.balanceDue.toFixed(2)}" required /></label>
            <label class="bc-field"><span>TDS Deducted (${esc(doc.currency)})</span><input type="number" step="0.01" min="0" name="tdsAmount" id="pay-tds-amt" class="bc-input" value="0" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Payment Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
            <label class="bc-field"><span>Method</span>
              <select name="method" class="bc-input">
                <option>UPI</option>
                <option>Bank Transfer (NEFT/IMPS/RTGS)</option>
                <option>Card / Razorpay</option>
                <option>PayPal / Wise</option>
                <option>Cash</option>
                <option>Cheque</option>
              </select>
            </label>
          </div>
          <label class="bc-field"><span>UTR / Reference Note</span><input type="text" name="note" class="bc-input" placeholder="Optional UTR / reference" /></label>
          <p class="bc-text-xs bc-text-muted" id="pay-split-hint" style="margin:0;">Total settled against invoice: <strong>${esc(formatMoney(totals.balanceDue, doc.currency))}</strong></p>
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

  const cashInput = host.querySelector('#pay-cash-amt');
  const tdsInput = host.querySelector('#pay-tds-amt');
  const hint = host.querySelector('#pay-split-hint');
  const updateHint = () => {
    const net = round2((Number(cashInput.value) || 0) + (Number(tdsInput.value) || 0));
    if (hint) hint.innerHTML = `Total settled against invoice: <strong>${esc(formatMoney(net, doc.currency))}</strong>`;
  };
  cashInput?.addEventListener('input', updateHint);
  tdsInput?.addEventListener('input', updateHint);
  host.querySelector('#pay-tds-pct')?.addEventListener('change', (e) => {
    const pct = Number(e.target.value) || 0;
    const tds = round2(totals.taxableAmount * (pct / 100));
    tdsInput.value = tds.toFixed(2);
    cashInput.value = Math.max(0, round2(totals.balanceDue - tds)).toFixed(2);
    updateHint();
  });

  host.querySelector('#pay-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const amount = Number(f.amount.value) || 0;
    const tdsAmount = Number(f.tdsAmount.value) || 0;
    if (!Number.isFinite(amount) || (amount <= 0 && tdsAmount <= 0)) return;
    ctx.updateState((s) => {
      const target = s.documents.find((d) => d.id === docId);
      if (!target) return;
      target.payments = target.payments || [];
      target.payments.push({ id: uid('pay'), date: f.date.value || todayIso(), amount, tdsAmount, method: f.method.value, note: f.note.value.trim() });
      const nt = computeDocumentTotals(target);
      target.status = nt.balanceDue <= 0.005 ? 'paid' : 'partial';
      logAudit('Recorded Payment', `${target.number}: ${formatMoney(amount, target.currency)}${tdsAmount > 0 ? ' + TDS ' + formatMoney(tdsAmount, target.currency) : ''}`);
    });
    host.innerHTML = '';
    ctx.toast(`Payment of ${formatMoney(amount, doc.currency)}${tdsAmount > 0 ? ` (+ TDS ${formatMoney(tdsAmount, doc.currency)})` : ''} recorded.`, 'success');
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

  root.querySelectorAll('[data-action="convert-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const newId = convertDocToInvoice(btn.dataset.id);
      if (newId) {
        ctx.toast('Converted to Tax Invoice!', 'success');
        window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
      }
    });
  });

  root.querySelectorAll('[data-action="create-cn"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cnId = createCreditNoteFromInvoice(btn.dataset.id);
      if (cnId) {
        ctx.toast('Credit Note created against invoice!', 'success');
        window.location.hash = `#/builder?id=${encodeURIComponent(cnId)}`;
      }
    });
  });

  root.querySelectorAll('[data-action="copy-pay-link"]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const doc = getDocumentById(btn.dataset.id);
      if (!doc) return;
      const url = buildStatelessPayUrl(doc, getClientById(doc.clientId), ctx.getState().business);
      try {
        await navigator.clipboard.writeText(url);
        ctx.toast('View & Pay link copied!', 'success');
      } catch {
        ctx.toast('Could not copy automatically.', 'warning');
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
          if (target) {
            target.status = 'void';
            logAudit('Voided Document', target.number);
          }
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
        const termsDays = Math.max(0, Number(s.business.defaultTermsDays) || 14);
        copy.id = newId;
        copy.number = generateNextNumber(orig.type);
        copy.issueDate = todayIso();
        copy.dueDate = addDaysIso(todayIso(), orig.type === 'quote' || orig.type === 'proforma' ? 30 : orig.type === 'challan' || orig.type === 'credit_note' ? 0 : termsDays);
        copy.status = 'draft';
        copy.payments = [];
        copy.createdAt = todayIso();
        delete copy.convertedFrom;
        s.documents.unshift(copy);
        bumpSequence(orig.type);
        logAudit('Duplicated Document', `${orig.number} → ${copy.number}`);
      });
      ctx.toast('Document duplicated as draft.', 'success');
      window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
    });
  });

  root.querySelectorAll('[data-action="delete-doc"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = getDocumentById(btn.dataset.id);
      if (!doc) return;
      const payNote = doc.payments?.length ? ` This document has ${doc.payments.length} recorded payment(s) that will also be deleted.` : '';
      ctx.confirm(`Delete ${doc.number}?`, `This cannot be undone.${payNote}`, () => {
        ctx.updateState((s) => {
          s.documents = s.documents.filter((d) => d.id !== doc.id);
          logAudit('Deleted Document', doc.number);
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
const { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, round2, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { logAudit } = __req("src/lib/store.js");
let searchQuery = '';
let catFilter = 'all';

function renderExpensesView(state) {
  const defaultCur = state.business.defaultCurrency || 'INR';
  const primaryExpenses = state.expenses.filter((e) => (e.currency || defaultCur) === defaultCur);
  const totalExp = round2(primaryExpenses.reduce((s, e) => s + Number(e.amount || 0), 0));
  const totalPur = round2((state.purchases || []).filter((p) => (p.currency || defaultCur) === defaultCur).reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const cashRev = round2(
    state.documents
      .filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || defaultCur) === defaultCur)
      .reduce((s, d) => s + computeDocumentTotals(d).netCashPaid, 0),
  );
  const profit = round2(cashRev - totalExp - totalPur);

  const byCategory = {};
  for (const e of primaryExpenses) {
    byCategory[e.category] = round2((byCategory[e.category] || 0) + Number(e.amount || 0));
  }
  const catEntries = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);

  const filtered = [...state.expenses]
    .filter((e) => {
      if (catFilter !== 'all' && e.category !== catFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${e.vendor || ''} ${e.category || ''} ${e.note || ''} ${e.method || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Expenses & Profit</h1>
          <p class="bc-page-sub">Track operating expenses separately from <a href="#/suppliers" class="bc-row-link">Supplier Purchases</a> (raw stock / ITC bills).</p>
        </div>
        <div class="bc-head-actions">
          <a href="#/suppliers" class="bc-btn bc-btn-secondary">${icon('truck', 15)} Supplier Purchases</a>
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-exp-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-expense">${icon('plus', 15)} Log Expense</button>
        </div>
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Net Cash Collected</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(cashRev, defaultCur))}</div>
          <div class="bc-kpi-meta">Excludes TDS withheld</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Operating Expenses</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalExp, defaultCur))}</div>
          <div class="bc-kpi-meta">${primaryExpenses.length} expense entry(ies)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Supplier Purchases</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalPur, defaultCur))}</div>
          <div class="bc-kpi-meta"><a href="#/suppliers">Tracked separately →</a></div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Cash Net Profit</div>
          <div class="bc-kpi-val ${profit < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(profit, defaultCur))}</div>
          <div class="bc-kpi-meta">Cash − Expenses − Purchases</div>
        </div>
      </div>

      <div class="bc-dash-grid">
        <div class="bc-card">
          <div class="bc-toolbar">
            <h3 style="margin:0;">Expense Ledger (${filtered.length})</h3>
            <div class="bc-inline-group" style="flex-wrap:wrap;">
              <select id="exp-cat-filter" class="bc-input bc-input-sm">
                <option value="all">All Categories</option>
                ${APP_CONFIG.expenseCategories.map((c) => `<option value="${esc(c)}" ${catFilter === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
              </select>
              <div class="bc-search-box">
                ${icon('search', 14)}
                <input type="search" id="exp-search" placeholder="Search vendor/note..." value="${esc(searchQuery)}" />
              </div>
            </div>
          </div>
          ${
            filtered.length
              ? `<div class="bc-table-wrap">
                  <table class="bc-table">
                    <thead><tr><th>Date</th><th>Vendor</th><th>Category</th><th>Method</th><th class="bc-num">Tax</th><th class="bc-num">Amount</th><th class="bc-right">Actions</th></tr></thead>
                    <tbody>
                      ${filtered
                        .map(
                          (e) => `<tr>
                            <td>${esc(formatDate(e.date))}</td>
                            <td>
                              <strong>${esc(e.vendor || 'Expense')}</strong>${e.recurring ? ' <span class="bc-badge bc-badge-sent">Recurring</span>' : ''}
                              ${e.note ? `<div class="bc-text-xs bc-text-muted">${esc(e.note)}</div>` : ''}
                            </td>
                            <td><span class="bc-type-tag">${esc(e.category)}</span></td>
                            <td class="bc-text-xs">${esc(e.method || '—')}</td>
                            <td class="bc-num bc-text-xs">${Number(e.taxAmount || 0) > 0 ? esc(formatMoney(e.taxAmount, e.currency || defaultCur)) : '—'}</td>
                            <td class="bc-num"><strong>${esc(formatMoney(e.amount, e.currency || defaultCur))}</strong></td>
                            <td class="bc-right">
                              <div class="bc-row-actions">
                                <button type="button" class="bc-icon-btn" data-action="edit-expense" data-id="${esc(e.id)}" title="Edit">${icon('edit', 14)}</button>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-expense" data-id="${esc(e.id)}" title="Delete">${icon('trash', 14)}</button>
                              </div>
                            </td>
                          </tr>`,
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
              : `<div class="bc-empty"><p>No expenses match this filter yet.</p></div>`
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

function openExpenseModal(expId, ctx) {
  const s = ctx.getState();
  const existing = expId ? s.expenses.find((e) => e.id === expId) : null;
  const host = document.getElementById('modal-host');
  const defaultCur = existing?.currency || s.business.defaultCurrency || 'INR';
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="${existing ? 'Edit Expense' : 'Log Expense'}">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">${existing ? 'Edit Expense' : 'Log Business Expense'}</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <form class="bc-modal-body bc-form-stack" id="exp-form">
          <div class="bc-field-row">
            <label class="bc-field"><span>Vendor / Item *</span><input type="text" name="vendor" class="bc-input" required value="${esc(existing?.vendor || '')}" placeholder="e.g. Jio Fiber, Figma, Domain" /></label>
            <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${esc(existing?.date || todayIso())}" required /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Category</span>
              <select name="category" class="bc-input">${APP_CONFIG.expenseCategories.map((c) => `<option ${existing?.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
            </label>
            <label class="bc-field"><span>Payment Method</span>
              <select name="method" class="bc-input">
                ${['UPI', 'Bank Transfer', 'Card', 'Cash', 'Cheque'].map((m) => `<option ${existing?.method === m ? 'selected' : ''}>${m}</option>`).join('')}
              </select>
            </label>
            <label class="bc-field"><span>Currency</span>
              <select name="currency" class="bc-input">${Object.values(APP_CONFIG.currencies).map((c) => `<option value="${c.code}" ${defaultCur === c.code ? 'selected' : ''}>${c.code}</option>`).join('')}</select>
            </label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Total Amount *</span><input type="number" step="0.01" min="0.01" name="amount" class="bc-input" value="${esc(existing?.amount ?? '')}" required /></label>
            <label class="bc-field"><span>GST / Tax Portion</span><input type="number" step="0.01" min="0" name="taxAmount" class="bc-input" value="${esc(existing?.taxAmount ?? 0)}" /></label>
          </div>
          <label class="bc-field"><span>Note / Bill Ref</span><input type="text" name="note" class="bc-input" value="${esc(existing?.note || '')}" placeholder="Optional memo" /></label>
          <label class="bc-check"><input type="checkbox" name="recurring" ${existing?.recurring ? 'checked' : ''} /><span>Mark as recurring monthly expense</span></label>
          <div class="bc-modal-foot">
            <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
            <button type="submit" class="bc-btn bc-btn-primary">${existing ? 'Save Changes' : 'Save Expense'}</button>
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
    const amount = round2(Number(f.amount.value) || 0);
    const taxAmount = round2(Number(f.taxAmount.value) || 0);
    if (taxAmount > amount) {
      ctx.toast('GST / tax portion cannot exceed the total expense amount.', 'warning');
      return;
    }
    const item = {
      id: existing?.id || uid('exp'),
      date: f.date.value || todayIso(),
      vendor: f.vendor.value.trim(),
      category: f.category.value,
      method: f.method.value,
      currency: f.currency.value,
      amount,
      taxAmount,
      note: f.note.value.trim(),
      recurring: f.recurring.checked,
    };
    ctx.updateState((st) => {
      const idx = st.expenses.findIndex((x) => x.id === item.id);
      if (idx >= 0) st.expenses[idx] = item;
      else st.expenses.unshift(item);
      logAudit(existing ? 'Updated Expense' : 'Logged Expense', `${item.vendor}: ${formatMoney(item.amount, item.currency)}`);
    });
    host.innerHTML = '';
    ctx.toast(existing ? 'Expense updated.' : 'Expense logged.', 'success');
  });
}

function bindExpensesEvents(root, ctx) {
  root.querySelector('#exp-cat-filter')?.addEventListener('change', (e) => {
    catFilter = e.target.value;
    ctx.rerender();
  });
  const search = root.querySelector('#exp-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('exp-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });
  root.querySelector('[data-action="export-exp-csv"]')?.addEventListener('click', () => {
    exportExpensesCsv(ctx.getState().expenses);
    ctx.toast('Exported expenses CSV.', 'success');
  });
  root.querySelector('[data-action="add-expense"]')?.addEventListener('click', () => openExpenseModal(null, ctx));
  root.querySelectorAll('[data-action="edit-expense"]').forEach((btn) =>
    btn.addEventListener('click', () => openExpenseModal(btn.dataset.id, ctx)),
  );
  root.querySelectorAll('[data-action="delete-expense"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const exp = ctx.getState().expenses.find((e) => e.id === btn.dataset.id);
      if (!exp) return;
      ctx.confirm(`Delete expense "${exp.vendor || 'Expense'}"?`, 'This will update your profit summary immediately.', () => {
        ctx.updateState((s) => {
          s.expenses = s.expenses.filter((e) => e.id !== exp.id);
          logAudit('Deleted Expense', exp.vendor || exp.id);
        });
        ctx.toast('Expense removed.', 'info');
      });
    });
  });
}

Object.defineProperty(__exp, "renderExpensesView", { get: () => renderExpensesView, enumerable: true });
Object.defineProperty(__exp, "bindExpensesEvents", { get: () => bindExpensesEvents, enumerable: true });

  };
  __mods["src/views/gst_report.js"] = function(__exp, __req) {
const { computeGstr3bSummary, exportGstReportCsv, exportGstr1Json, validateGstr1Data } = __req("src/lib/exports.js");
const { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, getGstr1Period, getIndianFY, getIndianQuarter, monthKey, round2, todayIso } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { formatPlaceOfSupply, validateGstin } = __req("src/lib/india.js");
const { getClientById } = __req("src/lib/store.js");
let periodFilter = 'all'; // 'all' | 'month' | 'quarter' | 'fy'
let activeTab = 'register'; // 'register' | 'gstr3b' | 'hsn' | 'notes'

function matchPeriod(isoDate, curMonth, curQ, curFy) {
  if (periodFilter === 'month') return monthKey(isoDate) === curMonth;
  if (periodFilter === 'quarter') return getIndianFY(isoDate) === curFy && getIndianQuarter(isoDate) === curQ;
  if (periodFilter === 'fy') return getIndianFY(isoDate) === curFy;
  return true;
}

function renderGstReportView(state) {
  const curMonth = monthKey(todayIso());
  const curQ = getIndianQuarter(todayIso());
  const curFy = getIndianFY(todayIso());
  const primaryCur = state.business.defaultCurrency || 'INR';

  const validInvoices = state.documents.filter((d) => {
    if (d.type !== 'invoice' || getEffectiveStatus(d) === 'void') return false;
    if ((d.currency || 'INR') !== primaryCur) return false;
    return matchPeriod(d.issueDate, curMonth, curQ, curFy);
  });

  const notesDocs = state.documents.filter((d) => {
    if (!['credit_note', 'debit_note'].includes(d.type) || getEffectiveStatus(d) === 'void') return false;
    if ((d.currency || 'INR') !== primaryCur) return false;
    return matchPeriod(d.issueDate, curMonth, curQ, curFy);
  });

  let taxableSum = 0;
  let cgstSum = 0;
  let sgstSum = 0;
  let igstSum = 0;
  let totalTaxSum = 0;
  let grossSum = 0;
  let b2bCount = 0;
  let rcmCount = 0;
  let missingHsnCount = 0;
  const hsnMap = new Map();

  const rows = validInvoices.map((doc) => {
    const t = computeDocumentTotals(doc);
    const c = getClientById(doc.clientId) || doc.clientSnapshot;
    taxableSum = round2(taxableSum + t.taxableAmount);
    grossSum = round2(grossSum + t.total);
    if (!t.rcm) {
      cgstSum = round2(cgstSum + t.cgst);
      sgstSum = round2(sgstSum + t.sgst);
      igstSum = round2(igstSum + t.igst);
      totalTaxSum = round2(totalTaxSum + t.taxTotal);
    } else {
      rcmCount++;
    }
    if (c?.taxId && validateGstin(c.taxId).valid) b2bCount++;

    for (const it of t.items) {
      const rawCode = String(it.hsn || state.business?.defaultHsn || '').trim();
      if (!rawCode) missingHsnCount++;
      const code = rawCode || 'UNSPECIFIED';
      const rt = Number(it.effectiveTaxRate || 0);
      const key = `${code}|${rt}`;
      const prev = hsnMap.get(key) || { hsn: code, rate: rt, qty: 0, taxable: 0, tax: 0 };
      prev.qty = round2(prev.qty + Number(it.qty || 0));
      prev.taxable = round2(prev.taxable + Number(it.lineTaxable ?? it.net ?? 0));
      prev.tax = round2(prev.tax + Number(it.itemTaxAmt || 0));
      hsnMap.set(key, prev);
    }
    return { doc, t, c };
  });

  // Net Credit/Debit Notes into HSN summary so this tab matches exported GSTR-1 JSON Table 12
  for (const nd of notesDocs) {
    const t = computeDocumentTotals(nd);
    const sign = nd.type === 'credit_note' ? -1 : 1;
    for (const it of t.items) {
      const code = String(it.hsn || state.business?.defaultHsn || '').trim() || 'UNSPECIFIED';
      const rt = Number(it.effectiveTaxRate || 0);
      const key = `${code}|${rt}`;
      const prev = hsnMap.get(key) || { hsn: code, rate: rt, qty: 0, taxable: 0, tax: 0 };
      prev.qty = round2(prev.qty + sign * Number(it.qty || 0));
      prev.taxable = round2(prev.taxable + sign * Number(it.lineTaxable ?? it.net ?? 0));
      prev.tax = round2(prev.tax + sign * Number(it.itemTaxAmt || 0));
      hsnMap.set(key, prev);
    }
  }

  const hsnRows = [...hsnMap.values()].sort((a, b) => b.taxable - a.taxable);
  const periodDocs = [...validInvoices, ...notesDocs];
  const periodPurchases = (state.purchases || []).filter((p) => (p.currency || primaryCur) === primaryCur && matchPeriod(p.date, curMonth, curQ, curFy));
  const purchaseTaxable = round2(periodPurchases.reduce((s, p) => s + Number(p.taxableAmount || 0), 0));
  const rcmTaxSum = round2(validInvoices.reduce((s, d) => { const t = computeDocumentTotals(d); return s + (t.rcm ? t.taxTotal : 0); }, 0));
  const gstr3b = computeGstr3bSummary(periodDocs, periodPurchases, primaryCur);
  const gstrValidation = validateGstr1Data(periodDocs, state.business, state.clients);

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
          <h1 class="bc-page-title">GST & Taxation Center</h1>
          <p class="bc-page-sub">GSTR-1 CSV/JSON export & GSTR-3B preparation summary for ${esc(periodLabels[periodFilter])} (${esc(primaryCur)}). Verify with your CA before filing on gst.gov.in.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-gstr1-json">${icon('database', 15)} Export GSTR-1 JSON</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="export-gst-csv">${icon('download', 15)} Export GST CSV</button>
        </div>
      </div>

      <div class="bc-banner-info">
        ${icon('shield', 16)}
        <span><strong>Preparation Report Only:</strong> BillCraft does not submit returns directly to the GST Portal. Upload the exported JSON/CSV to the official GST Offline Tool or review with your CA before filing.${missingHsnCount > 0 ? ` <strong>Note:</strong> ${missingHsnCount} line item(s) lack an HSN/SAC code and appear as <code>UNSPECIFIED</code>.` : ''}</span>
      </div>

      ${
        gstrValidation.errors.length || gstrValidation.warnings.length
          ? `<div style="margin-bottom:12px;padding:12px 14px;border-radius:10px;border:1px solid ${gstrValidation.errors.length ? '#fecaca' : '#fde68a'};background:${gstrValidation.errors.length ? '#fef2f2' : '#fffbeb'};color:${gstrValidation.errors.length ? '#991b1b' : '#92400e'};font-size:13px;line-height:1.5;">
              <strong>${gstrValidation.errors.length ? 'GSTR-1 Readiness Issues' : 'GSTR-1 Pre-Export Checks'}</strong>
              <ul style="margin:6px 0 0;padding-left:18px;">
                ${gstrValidation.errors.map((m) => `<li><strong>Error:</strong> ${esc(m)}</li>`).join('')}
                ${gstrValidation.warnings.map((m) => `<li>${esc(m)}</li>`).join('')}
              </ul>
            </div>`
          : ''
      }

      <div class="bc-toolbar" style="margin-bottom:12px;">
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
        <div class="bc-tabs-row" style="margin:0;">
          <button type="button" class="bc-tab-btn ${activeTab === 'register' ? 'active' : ''}" data-gst-tab="register">Sales Register (${rows.length})</button>
          <button type="button" class="bc-tab-btn ${activeTab === 'gstr3b' ? 'active' : ''}" data-gst-tab="gstr3b">GSTR-3B Prep</button>
          <button type="button" class="bc-tab-btn ${activeTab === 'hsn' ? 'active' : ''}" data-gst-tab="hsn">HSN/SAC (${hsnRows.length})</button>
          <button type="button" class="bc-tab-btn ${activeTab === 'notes' ? 'active' : ''}" data-gst-tab="notes">CN/DN (${notesDocs.length})</button>
        </div>
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Taxable Value</div>
          <div class="bc-kpi-val">${esc(formatMoney(taxableSum, primaryCur))}</div>
          <div class="bc-kpi-meta">${rows.length} invoice(s) · ${b2bCount} B2B · ${rcmCount} RCM</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">CGST Collected</div>
          <div class="bc-kpi-val">${esc(formatMoney(cgstSum, primaryCur))}</div>
          <div class="bc-kpi-meta">Intra-state (excl. RCM)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">SGST Collected</div>
          <div class="bc-kpi-val">${esc(formatMoney(sgstSum, primaryCur))}</div>
          <div class="bc-kpi-meta">Intra-state (excl. RCM)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">IGST / Output GST</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalTaxSum, primaryCur))}</div>
          <div class="bc-kpi-meta">IGST: ${esc(formatMoney(igstSum, primaryCur))}${rcmTaxSum > 0 ? ` · RCM: ${esc(formatMoney(rcmTaxSum, primaryCur))}` : ` · Gross: ${esc(formatMoney(grossSum, primaryCur))}`}</div>
        </div>
      </div>

      ${
        activeTab === 'gstr3b'
          ? `<div class="bc-card">
              <div class="bc-card-head">
                <h3>GSTR-3B Preparation Summary (${esc(periodLabels[periodFilter])})</h3>
                <span class="bc-text-xs bc-text-muted">Outward supplies minus Credit Notes plus Debit Notes, offset by Purchase Input GST (ITC).</span>
              </div>
              <div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Table / Section</th><th class="bc-num">Taxable Value</th><th class="bc-num">CGST</th><th class="bc-num">SGST</th><th class="bc-num">IGST</th><th class="bc-num">Total Tax</th></tr></thead>
                  <tbody>
                    <tr>
                      <td><strong>3.1(a) Outward Taxable Supplies</strong><div class="bc-text-xs bc-text-muted">Net of CN/DN adjustments</div></td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.taxableOut, primaryCur))}</td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.cgstOut, primaryCur))}</td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.sgstOut, primaryCur))}</td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.igstOut, primaryCur))}</td>
                      <td class="bc-num"><strong>${esc(formatMoney(gstr3b.totalOutTax, primaryCur))}</strong></td>
                    </tr>
                    <tr>
                      <td><strong>3.1(c) Nil-Rated / Exempt Supplies</strong></td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.exemptOut, primaryCur))}</td>
                      <td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td>
                    </tr>
                    <tr>
                      <td><strong>3.1(d) Supplies Under RCM (Ref)</strong></td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.rcmOut, primaryCur))}</td>
                      <td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td>
                      <td class="bc-num">${esc(formatMoney(rcmTaxSum, primaryCur))}</td>
                    </tr>
                    <tr>
                      <td><strong>4(A) Eligible ITC (from Purchases)</strong><div class="bc-text-xs bc-text-muted">Log supplier bills in <a href="#/suppliers">Suppliers</a></div></td>
                      <td class="bc-num">${esc(formatMoney(purchaseTaxable, primaryCur))}</td>
                      <td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td>
                      <td class="bc-num bc-kpi-pos">−${esc(formatMoney(gstr3b.itcTotal, primaryCur))}</td>
                    </tr>
                    <tr class="bc-row-total">
                      <td><strong>Estimated Net GST Payable</strong></td>
                      <td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td>
                      <td class="bc-num"><strong>${esc(formatMoney(gstr3b.netPayable, primaryCur))}</strong></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>`
          : activeTab === 'hsn'
            ? `<div class="bc-card">
                <h3>HSN / SAC Summary (${hsnRows.length})</h3>
                <p class="bc-text-xs bc-text-muted" style="margin:0 0 10px;">Net of Credit &amp; Debit Notes for the selected period.</p>
                ${
                  hsnRows.length
                    ? `<div class="bc-table-wrap">
                        <table class="bc-table">
                          <thead><tr><th>HSN / SAC</th><th class="bc-num">GST Rate</th><th class="bc-num">Qty</th><th class="bc-num">Taxable Value</th><th class="bc-num">Total Tax</th></tr></thead>
                          <tbody>
                            ${hsnRows
                              .map(
                                (h) => `<tr>
                                  <td><strong>${esc(h.hsn)}</strong></td>
                                  <td class="bc-num">${esc(h.rate)}%</td>
                                  <td class="bc-num">${esc(h.qty)}</td>
                                  <td class="bc-num">${esc(formatMoney(h.taxable, primaryCur))}</td>
                                  <td class="bc-num"><strong>${esc(formatMoney(h.tax, primaryCur))}</strong></td>
                                </tr>`,
                              )
                              .join('')}
                          </tbody>
                        </table>
                      </div>`
                    : `<div class="bc-empty"><p>No line items in this period.</p></div>`
                }
              </div>`
            : activeTab === 'notes'
              ? `<div class="bc-card">
                  <h3>Credit & Debit Note Register (${notesDocs.length})</h3>
                  ${
                    notesDocs.length
                      ? `<div class="bc-table-wrap">
                          <table class="bc-table">
                            <thead><tr><th>Note #</th><th>Type</th><th>Orig. Invoice</th><th>Date</th><th>Party</th><th class="bc-num">Taxable</th><th class="bc-num">GST</th><th class="bc-num">Total</th></tr></thead>
                            <tbody>
                              ${notesDocs
                                .map((d) => {
                                  const t = computeDocumentTotals(d);
                                  const c = getClientById(d.clientId) || d.clientSnapshot;
                                  return `<tr>
                                    <td><a href="#/builder?id=${encodeURIComponent(d.id)}" class="bc-row-link">${esc(d.number)}</a></td>
                                    <td><span class="bc-badge ${d.type === 'credit_note' ? 'bc-badge-partial' : 'bc-badge-sent'}">${d.type === 'credit_note' ? 'Credit Note' : 'Debit Note'}</span></td>
                                    <td class="bc-text-xs">${esc(d.originalInvoiceNumber || '—')}</td>
                                    <td>${esc(formatDate(d.issueDate))}</td>
                                    <td>${esc(c?.name || '—')}</td>
                                    <td class="bc-num">${esc(formatMoney(t.taxableAmount, primaryCur))}</td>
                                    <td class="bc-num">${esc(formatMoney(t.taxTotal, primaryCur))}</td>
                                    <td class="bc-num"><strong>${esc(formatMoney(t.total, primaryCur))}</strong></td>
                                  </tr>`;
                                })
                                .join('')}
                            </tbody>
                          </table>
                        </div>`
                      : `<div class="bc-empty"><p>No Credit Notes or Debit Notes in this period.</p></div>`
                  }
                </div>`
              : `<div class="bc-card">
                  <div class="bc-card-head">
                    <h3>Tax Invoice Register (${rows.length})</h3>
                    <span class="bc-text-xs bc-text-muted">Official GST Offline Tool JSON schema (b2b, b2cs, cdnr, hsn).</span>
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
                                    <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a>${t.rcm ? ' <span class="bc-badge bc-badge-partial">RCM</span>' : ''}</td>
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
                </div>`
      }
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

  root.querySelectorAll('[data-gst-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      activeTab = b.dataset.gstTab;
      ctx.rerender();
    });
  });

  const getFilteredDocs = (s) => {
    const curMonth = monthKey(todayIso());
    const curQ = getIndianQuarter(todayIso());
    const curFy = getIndianFY(todayIso());
    const primaryCur = s.business.defaultCurrency || 'INR';
    return s.documents.filter((d) => (d.currency || primaryCur) === primaryCur && matchPeriod(d.issueDate, curMonth, curQ, curFy));
  };

  root.querySelector('[data-action="export-gst-csv"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    exportGstReportCsv(getFilteredDocs(s), periodFilter);
    ctx.toast(`Exported GST register CSV (${periodFilter}).`, 'success');
  });

  root.querySelector('[data-action="export-gstr1-json"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    const filteredDocs = getFilteredDocs(s);
    const fp = periodFilter === 'month' ? getGstr1Period(todayIso()) : '';
    exportGstr1Json(filteredDocs, s.business, s.clients, periodFilter, fp);
    ctx.toast('Exported GSTR-1 JSON (b2b, b2cs, cdnr, hsn).', 'success');
  });
}

Object.defineProperty(__exp, "renderGstReportView", { get: () => renderGstReportView, enumerable: true });
Object.defineProperty(__exp, "bindGstReportEvents", { get: () => bindGstReportEvents, enumerable: true });

  };
  __mods["src/views/help.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { isEmailJsConfigured, isFirebaseConfigured } = __req("src/lib/auth.js");
const { esc } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
function renderHelpView() {
  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Help, Guides & Architecture</h1>
          <p class="bc-page-sub">Everything you need to run BillCraft smoothly — Indian GST rules, backups, integrations, and honest privacy disclosures.</p>
        </div>
        <div class="bc-head-actions">
          <a href="#/setup" class="bc-btn bc-btn-secondary">${icon('wand', 15)} Setup Wizard</a>
          <a href="#/settings" class="bc-btn bc-btn-primary">${icon('shield', 15)} Backup Data</a>
        </div>
      </div>

      <div class="bc-dash-grid">
        <div class="bc-card bc-form-stack">
          <h3>${icon('tax', 17)} Indian GST, RCM & TDS Quick Guide</h3>
          <ul class="bc-help-list">
            <li><strong>CGST + SGST vs IGST:</strong> Automatically chosen from your business state code and the client's state / Place of Supply.</li>
            <li><strong>Document Series:</strong> Separate Indian FY numbering series (<code>INV/26-27/001</code>, <code>PI/</code>, <code>QT/</code>, <code>CN/</code>, <code>DN/</code>, <code>DC/</code>) or Calendar Year format in Settings.</li>
            <li><strong>Reverse Charge (RCM):</strong> Toggle RCM inside the invoice builder to display the mandatory notice and exclude GST from the payable total.</li>
            <li><strong>TDS Receivable:</strong> Inside Record Payment, choose a preset (1%, 2%, 5%, 10%) or custom TDS amount. Reports separate <em>Net Cash Received</em> from <em>TDS Receivable</em> (Form 26AS).</li>
            <li><strong>GSTR-1 JSON & GSTR-3B Prep:</strong> Export <code>b2b</code>, <code>b2cs</code>, <code>cdnr</code>, and <code>hsn</code> JSON for the GST Offline Tool. BillCraft prepares reports — it does <strong>not</strong> file directly with <code>gst.gov.in</code>.</li>
          </ul>
        </div>

        <div class="bc-card bc-form-stack">
          <h3>${icon('shield', 17)} Privacy, Security &amp; Backup (v2.0)</h3>
          <ul class="bc-help-list">
            <li><strong>Default Local Storage:</strong> Invoices, clients, suppliers, inventory, expenses, and purchases stay in your browser's <code>localStorage</code> by default (unencrypted at rest — lock shared devices).</li>
            <li><strong>Optional Cloud Sync:</strong> Verified Google or Cloud Email/Password users can opt into Firebase Cloud Firestore sync inside Settings (scoped to <code>users/{uid}/workspaces/{bizId}</code>, 900 KB cap).</li>
            <li><strong>Stateless View &amp; Pay Links:</strong> Shareable <code>?pay=...</code> links encode minimal payment details (Business Name, UPI ID, Invoice #, Amount Due, Due Date) in URL-safe Base64 — no database needed. Anyone with the exact URL can view those fields.</li>
            <li><strong>Regular Backups:</strong> Use <em>Settings → Export Full Backup (.json)</em> regularly (a reminder appears after &gt;5 invoices if unbacked for 7 days). Restores support both Merge and Overwrite.</li>
          </ul>
        </div>
      </div>

      <div class="bc-card bc-form-stack">
        <h3>${icon('mail', 17)} Support &amp; Feedback</h3>
        <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.65;">
          Need help, spotted a bug, or found an incorrect calculation? Reach us at
          <a href="mailto:${esc(APP_CONFIG.supportEmail)}"><strong>${esc(APP_CONFIG.supportEmail)}</strong></a>
          or open the structured feedback form. Please never share passwords, tokens, or complete financial records.
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <a href="#/contact" class="bc-btn bc-btn-primary bc-btn-sm">${icon('message', 14)} Open Feedback Form</a>
          <a href="mailto:${esc(APP_CONFIG.supportEmail)}?subject=${encodeURIComponent('[BillCraft Support]')}" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('mail', 14)} Email ${esc(APP_CONFIG.supportEmail)}</a>
          <a href="${esc(APP_CONFIG.supportUrl)}" target="_blank" rel="noopener noreferrer" class="bc-btn bc-btn-ghost bc-btn-sm">GitHub Issues</a>
        </div>
      </div>

      <div class="bc-card">
        <h3>Integrations, Security Scope &amp; Honest Limitations</h3>
        <div class="bc-table-wrap">
          <table class="bc-table">
            <thead><tr><th>Capability</th><th>Status</th><th>Notes</th></tr></thead>
            <tbody>
              <tr><td><strong>Firebase Auth (Google + Email/Password)</strong></td><td><span class="bc-badge ${isFirebaseConfigured() ? 'bc-badge-paid' : 'bc-badge-partial'}">${isFirebaseConfigured() ? 'Active' : 'Local Mode'}</span></td><td>Live public client config in <code>src/config/pricing.js</code>; offline <code>PBKDF2-SHA256</code> local mode available.</td></tr>
              <tr><td><strong>EmailJS Welcome &amp; 6-Digit OTP</strong></td><td><span class="bc-badge ${isEmailJsConfigured() ? 'bc-badge-paid' : 'bc-badge-partial'}">${isEmailJsConfigured() ? 'Active' : 'Needs Keys'}</span></td><td>Welcome email + signup OTP (10-min expiry, 5-attempt lockout). Client-side OTP deters casual spam; Firebase links enforce server-side verification.</td></tr>
              <tr><td><strong>Cloud Multi-Device Sync (Firestore)</strong></td><td><span class="bc-badge bc-badge-partial">Opt-In Only</span></td><td>Requires verified Google / Cloud Email login plus active Firestore rules in Firebase Console (<code>CLOUD_SYNC_SETUP.md</code>).</td></tr>
              <tr><td><strong>Direct GST Portal Filing (GSP API)</strong></td><td><span class="bc-badge bc-badge-neutral">Prep Only</span></td><td>Requires a licensed GST Suvidha Provider backend. Always verify tax filings with your CA before submitting.</td></tr>
              <tr><td><strong>External LLM AI API</strong></td><td><span class="bc-badge bc-badge-neutral">Deterministic Local</span></td><td>Assistant computes exact math locally — never sends financial records out.</td></tr>
              <tr><td><strong>Background Cron Reminders</strong></td><td><span class="bc-badge bc-badge-neutral">In-App Only</span></td><td>Use Automation Center when open; no server cron on GitHub Pages.</td></tr>
            </tbody>
          </table>
        </div>
        <p class="bc-text-xs bc-text-muted" style="margin:12px 0 0;">BillCraft · Provided as-is without warranty · <a href="#/privacy">Privacy</a> · <a href="#/terms">Terms</a> · <a href="#/contact">Contact &amp; Feedback</a> · <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a> · <a href="${esc(APP_CONFIG.supportUrl)}" target="_blank" rel="noopener noreferrer">GitHub Issues</a></p>
      </div>
    </div>`;
}

Object.defineProperty(__exp, "renderHelpView", { get: () => renderHelpView, enumerable: true });

  };
  __mods["src/views/landing.js"] = function(__exp, __req) {
const { bindPublicChrome, getStartFreeHref, renderPublicShell } = __req("src/components/public_chrome.js");
const { APP_CONFIG } = __req("src/config/pricing.js");
const { BUSINESS_SCHOOL_ARTICLES } = __req("src/data/articles.js");
const { buildExampleDoc, EXAMPLE_ACTIVITY, EXAMPLE_BUSINESS, EXAMPLE_CASHFLOW_SERIES, EXAMPLE_CLIENT, EXAMPLE_INVENTORY, TEMPLATE_GALLERY_ITEMS } = __req("src/data/sample_preview.js");
const { getLang, t } = __req("src/i18n/messages.js");
const { renderCashflowChart, renderStatusDonut } = __req("src/lib/charts.js");
const { esc, formatMoney } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { buildShareUrl, shareOrCopy } = __req("src/lib/share.js");
const { renderDocumentHtml } = __req("src/lib/templates.js");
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
    return `<div class="bc-showcase-doc-wrap">
      <div class="bc-showcase-doc-inner">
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
    return `<div class="bc-showcase-doc-wrap">
      <div class="bc-showcase-doc-inner">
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

function renderLandingView(state) {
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

function bindLandingEvents(root, ctx) {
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

Object.defineProperty(__exp, "renderLandingView", { get: () => renderLandingView, enumerable: true });
Object.defineProperty(__exp, "bindLandingEvents", { get: () => bindLandingEvents, enumerable: true });

  };
  __mods["src/data/sample_preview.js"] = function(__exp, __req) {
/**
 * Clearly labeled illustrative example data used EXCLUSIVELY for public-facing
 * website demonstrations (hero workspace preview, product showcase, and public
 * template gallery). Never written into user localStorage or real workspaces.
 */

const EXAMPLE_BUSINESS = {
  name: 'Northstar Digital Studio',
  ownerName: 'Example Signatory',
  tagline: 'Product Design & Engineering',
  address: 'Example Business Park, Indiranagar',
  city: 'Bengaluru',
  state: 'Karnataka',
  stateCode: '29',
  country: 'India',
  email: 'billing@example-studio.test',
  phone: '',
  taxId: '', // Intentionally blank (no fabricated GSTINs)
  pan: '',
  gstRegistered: true,
  defaultCurrency: 'INR',
  defaultTaxMode: 'gst_intra',
  accentColor: '#2563eb',
  template: 'studio',
  signatureText: 'Authorized Signatory (Example)',
  upiId: '',
  bankName: '',
  bankAccount: '',
  bankIfsc: '',
  showHsn: true,
};

const EXAMPLE_CLIENT = {
  id: 'example_cli_1',
  name: 'Verma Retail Solutions Pvt Ltd (Example)',
  address: 'Example Commercial Complex, MG Road',
  state: 'Karnataka',
  stateCode: '29',
  email: 'accounts@example-client.test',
  phone: '',
  taxId: '',
};

function buildExampleDoc(overrides = {}) {
  return {
    id: 'example_doc',
    type: 'invoice',
    number: 'INV/26-27/042',
    issueDate: '2026-12-18',
    dueDate: '2027-01-01',
    status: 'sent',
    currency: 'INR',
    taxMode: 'gst_intra',
    taxRate: 18,
    pricingMode: 'exclusive',
    placeOfSupply: '29',
    discountType: 'none',
    discountValue: 0,
    shippingCharge: 0,
    roundOffEnabled: true,
    rcm: false,
    showUpiQr: false,
    showPayLink: false,
    notes: 'Illustrative example invoice generated by BillCraft. Replace with your own business details inside the app.',
    terms: 'Payment due within 14 days of invoice date.',
    items: [
      { description: 'Web Application Architecture & UI Design', hsn: '998314', qty: 1, rate: 48000, discountPct: 0, taxRate: 18 },
      { description: 'Monthly Technical SEO & Analytics Setup', hsn: '998361', qty: 1, rate: 16500, discountPct: 0, taxRate: 18 },
      { description: 'Cloud Performance Audit & Optimization', hsn: '998313', qty: 1, rate: 12000, discountPct: 0, taxRate: 18 },
    ],
    payments: [],
    ...overrides,
  };
}

const EXAMPLE_CASHFLOW_SERIES = [
  { label: 'Jul', revenue: 118000, expenses: 42000 },
  { label: 'Aug', revenue: 146000, expenses: 51000 },
  { label: 'Sep', revenue: 132000, expenses: 48500 },
  { label: 'Oct', revenue: 174000, expenses: 56000 },
  { label: 'Nov', revenue: 168500, expenses: 49000 },
  { label: 'Dec', revenue: 204500, expenses: 61500 },
];

const EXAMPLE_ACTIVITY = [
  { number: 'INV/26-27/042', client: 'Verma Retail (Example)', amount: 90270, status: 'sent', date: '18 Dec' },
  { number: 'INV/26-27/041', client: 'Shree Traders (Example)', amount: 44840, status: 'paid', date: '14 Dec' },
  { number: 'QT/26-27/019', client: 'Apex Agency (Example)', amount: 65000, status: 'draft', date: '11 Dec' },
  { number: 'INV/26-27/039', client: 'Kiran Foods (Example)', amount: 28320, status: 'overdue', date: '29 Nov' },
];

const EXAMPLE_INVENTORY = [
  { sku: 'PRD-101', name: '80mm Thermal Receipt Printer', stock: 14, min: 5, rate: 4850, status: 'In Stock' },
  { sku: 'PRD-104', name: 'USB Barcode Scanner (2D)', stock: 3, min: 5, rate: 2600, status: 'Low Stock' },
  { sku: 'PRD-109', name: 'Thermal Paper Roll Pack (10s)', stock: 42, min: 10, rate: 590, status: 'In Stock' },
  { sku: 'SVC-201', name: 'Annual Website Maintenance', stock: null, min: 0, rate: 18000, status: 'Service' },
];

const TEMPLATE_GALLERY_ITEMS = [
  {
    id: 'minimal',
    templateId: 'minimal',
    format: 'a4',
    accent: '#0b192c',
    name: 'Minimal Invoice',
    category: 'Minimal',
    badge: 'Swiss Clean',
    desc: 'Ultra-clean typographic hierarchy with generous whitespace. Ideal for modern studios, architects and consultants.',
    bestFor: 'Consultants, Designers',
  },
  {
    id: 'professional',
    templateId: 'executive',
    format: 'a4',
    accent: '#2563eb',
    name: 'Professional Invoice',
    category: 'Professional',
    badge: 'Corporate',
    desc: 'Structured navy-slate header band with clear payment summary and balanced grid suitable for B2B clients.',
    bestFor: 'B2B Firms, IT Companies',
  },
  {
    id: 'gst',
    templateId: 'gst_boxed',
    format: 'a4',
    accent: '#0f172a',
    name: 'GST Invoice (CA Boxed)',
    category: 'GST',
    badge: 'India GST',
    desc: 'Classic bordered Indian tax invoice format familiar to Chartered Accountants with HSN/SAC, Place of Supply and tax breakdown.',
    bestFor: 'Distributors, Traders, SMEs',
  },
  {
    id: 'freelancer',
    templateId: 'studio',
    format: 'a4',
    accent: '#059669',
    name: 'Freelancer Invoice',
    category: 'Freelancer',
    badge: 'Popular',
    desc: 'Crisp accent top rule with clean service rows, payment instructions and UPI/signature area for independent pros.',
    bestFor: 'Freelancers, Solo Creators',
  },
  {
    id: 'agency',
    templateId: 'modern',
    format: 'a4',
    accent: '#2563eb',
    name: 'Agency Invoice',
    category: 'Agency',
    badge: 'Bold Header',
    desc: 'Full-width branded header banner that puts your agency identity front and center with crisp line-item readability.',
    bestFor: 'Marketing & Dev Agencies',
  },
  {
    id: 'retail',
    templateId: 'studio',
    format: 'thermal',
    accent: '#0b192c',
    name: 'Retail Invoice (80mm Thermal)',
    category: 'Retail',
    badge: '80mm POS',
    desc: 'Compact receipt layout engineered for 80mm thermal POS printers in retail shops, cafes and electronics counters.',
    bestFor: 'Retail Stores, Counters',
  },
  {
    id: 'service',
    templateId: 'classic',
    format: 'a4',
    accent: '#1a355a',
    name: 'Service Invoice',
    category: 'Service',
    badge: 'Editorial',
    desc: 'Timeless serif ledger aesthetic crafted for advisory, legal, accounting, coaching and professional service practices.',
    bestFor: 'CA Firms, Coaches, Advisors',
  },
];

Object.defineProperty(__exp, "buildExampleDoc", { get: () => buildExampleDoc, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_BUSINESS", { get: () => EXAMPLE_BUSINESS, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_CLIENT", { get: () => EXAMPLE_CLIENT, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_CASHFLOW_SERIES", { get: () => EXAMPLE_CASHFLOW_SERIES, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_ACTIVITY", { get: () => EXAMPLE_ACTIVITY, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_INVENTORY", { get: () => EXAMPLE_INVENTORY, enumerable: true });
Object.defineProperty(__exp, "TEMPLATE_GALLERY_ITEMS", { get: () => TEMPLATE_GALLERY_ITEMS, enumerable: true });

  };
  __mods["src/lib/share.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { sanitizeRefTag, trackEvent } = __req("src/lib/analytics.js");
function buildShareUrl({ path = '', refTag = '' } = {}) {
  const base = APP_CONFIG.websiteUrl.endsWith('/') ? APP_CONFIG.websiteUrl : `${APP_CONFIG.websiteUrl}/`;
  const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
  const cleanTag = sanitizeRefTag(refTag);
  const urlPath = cleanPath ? `${base}${cleanPath}/` : base;
  return cleanTag ? `${urlPath}?ref=${encodeURIComponent(cleanTag)}` : urlPath;
}

async function shareOrCopy({ url, title = 'BillCraft', text = '', toast, target = 'site' } = {}) {
  const finalUrl = url || APP_CONFIG.websiteUrl;
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text, url: finalUrl });
      trackEvent('share_clicked', { method: 'native', target });
      toast?.('Shared!', 'success');
      return { ok: true, method: 'native' };
    } catch (err) {
      // User dismissed share sheet — do not show an error
      if (err?.name === 'AbortError') return { ok: false, aborted: true };
    }
  }
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(finalUrl);
      trackEvent('share_clicked', { method: 'copy', target });
      toast?.('Share link copied to clipboard!', 'success');
      return { ok: true, method: 'copy' };
    }
  } catch {
    // Fallback below
  }
  toast?.(`Copy this link: ${finalUrl}`, 'info');
  return { ok: false, method: 'manual' };
}

Object.defineProperty(__exp, "buildShareUrl", { get: () => buildShareUrl, enumerable: true });
Object.defineProperty(__exp, "shareOrCopy", { get: () => shareOrCopy, enumerable: true });

  };
  __mods["src/views/payments.js"] = function(__exp, __req) {
const { getSampleBankStatementCsv, matchDepositsToInvoices, parseBankStatementCsv } = __req("src/lib/bank_match.js");
const { downloadFile, exportPaymentsCsv } = __req("src/lib/exports.js");
const { computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, round2, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { getClientById, logAudit } = __req("src/lib/store.js");
let activeTab = 'ledger'; // 'ledger' | 'reconcile'
let searchQuery = '';
let methodFilter = 'all';
let reconRows = [];
let reconError = '';

function renderPaymentsView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const rows = [];
  for (const doc of state.documents || []) {
    if (getEffectiveStatus(doc) === 'void') continue;
    const c = getClientById(doc.clientId) || doc.clientSnapshot;
    for (const p of doc.payments || []) {
      rows.push({
        docId: doc.id,
        docNumber: doc.number,
        clientName: c?.name || '—',
        date: p.date || doc.issueDate,
        method: p.method || 'UPI',
        note: p.note || '',
        currency: doc.currency || cur,
        amount: Number(p.amount || 0),
        tdsAmount: Number(p.tdsAmount || 0),
      });
    }
  }
  rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const primaryRows = rows.filter((r) => r.currency === cur);
  const netCash = round2(primaryRows.reduce((s, r) => s + r.amount, 0));
  const tdsTotal = round2(primaryRows.reduce((s, r) => s + r.tdsAmount, 0));
  const grossSettled = round2(netCash + tdsTotal);

  const filtered = rows.filter((r) => {
    if (methodFilter !== 'all' && !r.method.toLowerCase().includes(methodFilter.toLowerCase())) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      if (!`${r.docNumber} ${r.clientName} ${r.note} ${r.method}`.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const matchedCount = reconRows.filter((r) => r.match && !r.applied && !r.ignored).length;

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Payments, TDS & Bank Match</h1>
          <p class="bc-page-sub">Track partial payments, Net Cash vs TDS Receivable, print receipts, or auto-match Bank Statement CSV deposits to open invoices.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-payments-csv">${icon('download', 15)} Export CSV</button>
          <a href="#/documents" class="bc-btn bc-btn-primary">${icon('plus', 15)} Record on Invoice</a>
        </div>
      </div>

      <div class="bc-kpi-grid bc-kpi-3">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Gross Settled (${esc(cur)})</div>
          <div class="bc-kpi-val">${esc(formatMoney(grossSettled, cur))}</div>
          <div class="bc-kpi-meta">${primaryRows.length} payment entry(ies)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Net Cash Received</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(netCash, cur))}</div>
          <div class="bc-kpi-meta">Deposited to bank / UPI / cash</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">TDS Receivable (26AS)</div>
          <div class="bc-kpi-val">${esc(formatMoney(tdsTotal, cur))}</div>
          <div class="bc-kpi-meta">Deducted at source by clients</div>
        </div>
      </div>

      <div class="bc-tabs-row">
        <button type="button" class="bc-tab-btn ${activeTab === 'ledger' ? 'active' : ''}" data-pay-tab="ledger">Payments & TDS Ledger (${rows.length})</button>
        <button type="button" class="bc-tab-btn ${activeTab === 'reconcile' ? 'active' : ''}" data-pay-tab="reconcile">${icon('checkCircle', 14)} Bank CSV Reconciliation${matchedCount ? ` (${matchedCount})` : ''}</button>
      </div>

      ${
        activeTab === 'reconcile'
          ? `<div class="bc-card bc-form-stack">
              <div class="bc-card-head" style="flex-wrap:wrap;gap:10px;">
                <div>
                  <h3 style="margin:0;">Bank Statement CSV Auto-Reconciliation</h3>
                  <p class="bc-text-xs bc-text-muted" style="margin:4px 0 0;">Upload HDFC, ICICI, SBI, Axis, Kotak, or any bank CSV locally in your browser. Deposits are matched against open invoices — nothing is marked Paid without your confirmation.</p>
                </div>
                <div class="bc-inline-group" style="flex-wrap:wrap;">
                  <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="bank-sample-csv">${icon('download', 14)} Sample CSV</button>
                  <label class="bc-btn bc-btn-primary bc-btn-sm">${icon('upload', 14)} Upload Bank CSV<input type="file" id="bank-csv-file" accept=".csv,text/csv" hidden /></label>
                </div>
              </div>
              ${reconError ? `<div class="bc-banner-warn">${esc(reconError)}</div>` : ''}
              ${
                reconRows.length
                  ? `<div class="bc-table-wrap">
                      <table class="bc-table">
                        <thead><tr><th>Date</th><th>Description / UTR</th><th class="bc-num">Credit</th><th>Suggested Invoice Match</th><th class="bc-right">Action</th></tr></thead>
                        <tbody>
                          ${reconRows
                            .map((r, i) => `
                              <tr class="${r.applied ? 'bc-row-applied' : r.ignored ? 'bc-row-ignored' : ''}">
                                <td>${esc(formatDate(r.date))}</td>
                                <td><strong>${esc(r.description || 'Deposit')}</strong>${r.ref ? `<div class="bc-text-xs bc-text-muted">Ref: ${esc(r.ref)}</div>` : ''}</td>
                                <td class="bc-num bc-kpi-pos"><strong>${esc(formatMoney(r.amount, cur))}</strong></td>
                                <td>
                                  ${
                                    r.match
                                      ? `<a href="#/builder?id=${encodeURIComponent(r.match.docId)}" class="bc-row-link">${esc(r.match.docNumber)}</a>
                                         <div class="bc-text-xs bc-text-muted">${esc(r.match.clientName)} · Due ${esc(formatMoney(r.match.balanceDue, r.match.currency))}</div>
                                         <span class="bc-badge ${r.match.confidence === 'high' ? 'bc-badge-paid' : 'bc-badge-partial'}">${esc(r.match.reasons.join(' · '))}</span>`
                                      : `<span class="bc-text-xs bc-text-muted">No automatic match found</span>`
                                  }
                                </td>
                                <td class="bc-right">
                                  ${
                                    r.applied
                                      ? `<span class="bc-badge bc-badge-paid">Recorded</span>`
                                      : r.ignored
                                        ? `<span class="bc-badge bc-badge-neutral">Ignored</span>`
                                        : `<div class="bc-row-actions">
                                            ${r.match ? `<button type="button" class="bc-btn bc-btn-primary bc-btn-sm" data-recon-apply="${i}">Record Match</button>` : ''}
                                            <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-recon-ignore="${i}">Ignore</button>
                                          </div>`
                                  }
                                </td>
                              </tr>`)
                            .join('')}
                        </tbody>
                      </table>
                    </div>`
                  : `<div class="bc-empty"><p>Upload your bank statement CSV above — parsed 100% locally in your browser (zero server upload).</p></div>`
              }
            </div>`
          : `<div class="bc-card">
              <div class="bc-toolbar">
                <div class="bc-filter-pills">
                  ${[
                    ['all', 'All Methods'],
                    ['upi', 'UPI'],
                    ['bank', 'NEFT/Bank'],
                    ['cash', 'Cash'],
                    ['cheque', 'Cheque'],
                    ['card', 'Card'],
                  ]
                    .map(([k, lbl]) => `<button type="button" class="bc-pill ${methodFilter === k ? 'active' : ''}" data-pay-filter="${k}">${lbl}</button>`)
                    .join('')}
                </div>
                <div class="bc-search-box">
                  ${icon('search', 15)}
                  <input type="search" id="pay-search" placeholder="Search invoice #, client, UTR..." value="${esc(searchQuery)}" />
                </div>
              </div>

              ${
                filtered.length
                  ? `<div class="bc-table-wrap">
                      <table class="bc-table">
                        <thead>
                          <tr>
                            <th>Date</th>
                            <th>Invoice #</th>
                            <th>Client</th>
                            <th>Method</th>
                            <th>UTR / Ref</th>
                            <th class="bc-num">Net Cash</th>
                            <th class="bc-num">TDS</th>
                            <th class="bc-num">Gross</th>
                            <th class="bc-right">Receipt</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${filtered
                            .map(
                              (r, i) => `<tr>
                                <td>${esc(formatDate(r.date))}</td>
                                <td><a href="#/builder?id=${encodeURIComponent(r.docId)}" class="bc-row-link">${esc(r.docNumber)}</a></td>
                                <td>${esc(r.clientName)}</td>
                                <td><span class="bc-type-tag">${esc(r.method)}</span></td>
                                <td class="bc-text-xs">${esc(r.note || '—')}</td>
                                <td class="bc-num bc-kpi-pos"><strong>${esc(formatMoney(r.amount, r.currency))}</strong></td>
                                <td class="bc-num bc-text-xs">${r.tdsAmount > 0 ? esc(formatMoney(r.tdsAmount, r.currency)) : '—'}</td>
                                <td class="bc-num"><strong>${esc(formatMoney(r.amount + r.tdsAmount, r.currency))}</strong></td>
                                <td class="bc-right"><button type="button" class="bc-icon-btn" title="Print Receipt" data-action="pay-receipt" data-idx="${i}">${icon('printer', 14)}</button></td>
                              </tr>`,
                            )
                            .join('')}
                        </tbody>
                      </table>
                    </div>`
                  : `<div class="bc-empty"><p>No payments logged yet. Open any invoice to record partial payments or upload a Bank Statement CSV.</p></div>`
              }
            </div>`
      }
    </div>
  `;
}

function openReceiptModal(row, business) {
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Payment Receipt">
        <div class="bc-modal-head bc-no-print">
          <h2 class="bc-modal-title">Payment Receipt</h2>
          <button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body" id="receipt-area">
          <div class="bc-receipt-box">
            <div class="bc-text-xs bc-text-muted">PAYMENT RECEIPT</div>
            <h3 style="margin:4px 0 12px;">${esc(business.name || 'BillCraft Seller')}</h3>
            <div class="bc-kv"><span>Received From</span><strong>${esc(row.clientName)}</strong></div>
            <div class="bc-kv"><span>Invoice #</span><strong>${esc(row.docNumber)}</strong></div>
            <div class="bc-kv"><span>Date</span><strong>${esc(formatDate(row.date))}</strong></div>
            <div class="bc-kv"><span>Method</span><strong>${esc(row.method)}</strong></div>
            ${row.note ? `<div class="bc-kv"><span>Ref / UTR</span><strong>${esc(row.note)}</strong></div>` : ''}
            <hr class="bc-hr" />
            <div class="bc-kv"><span>Net Cash Received</span><strong>${esc(formatMoney(row.amount, row.currency))}</strong></div>
            ${row.tdsAmount > 0 ? `<div class="bc-kv"><span>TDS Deducted</span><strong>${esc(formatMoney(row.tdsAmount, row.currency))}</strong></div>` : ''}
            <div class="bc-kv" style="font-size:15px;"><span>Total Settled</span><strong>${esc(formatMoney(row.amount + row.tdsAmount, row.currency))}</strong></div>
          </div>
        </div>
        <div class="bc-modal-foot bc-no-print">
          <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Close</button>
          <button type="button" class="bc-btn bc-btn-primary" id="print-receipt-btn">${icon('printer', 14)} Print Receipt</button>
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#print-receipt-btn')?.addEventListener('click', () => {
    const html = host.querySelector('#receipt-area')?.innerHTML || '';
    const win = window.open('', '_blank', 'width=520,height=640');
    if (win) {
      win.opener = null;
      win.document.write(`<!doctype html><html><head><title>Receipt_${esc(row.docNumber)}</title><style>body{font-family:Inter,system-ui,sans-serif;padding:24px;color:#0f172a}.bc-kv{display:flex;justify-content:space-between;padding:6px 0;font-size:14px}.bc-hr{border:0;border-top:1px solid #e2e8f0;margin:10px 0}</style></head><body>${html}</body></html>`);
      win.document.close();
      win.focus();
      setTimeout(() => win.print(), 200);
    } else {
      window.print();
    }
  });
}

function bindPaymentsEvents(root, ctx) {
  root.querySelectorAll('[data-pay-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      activeTab = b.dataset.payTab;
      ctx.rerender();
    }),
  );
  root.querySelectorAll('[data-pay-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      methodFilter = b.dataset.payFilter;
      ctx.rerender();
    }),
  );
  const search = root.querySelector('#pay-search');
  search?.addEventListener('input', () => {
    searchQuery = search.value;
    ctx.rerender();
    const next = document.getElementById('pay-search');
    if (next) {
      next.focus();
      next.setSelectionRange(searchQuery.length, searchQuery.length);
    }
  });
  root.querySelector('[data-action="export-payments-csv"]')?.addEventListener('click', () => {
    exportPaymentsCsv(ctx.getState().documents);
    ctx.toast('Exported payments & TDS CSV.', 'success');
  });

  root.querySelector('#bank-sample-csv')?.addEventListener('click', () => {
    downloadFile('billcraft-sample-bank-statement.csv', getSampleBankStatementCsv(), 'text/csv;charset=utf-8');
  });

  root.querySelector('#bank-csv-file')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    reconError = '';
    const parsed = parseBankStatementCsv(await file.text());
    if (!parsed.ok) {
      reconRows = [];
      reconError = parsed.error;
    } else {
      const s = ctx.getState();
      reconRows = matchDepositsToInvoices(parsed.transactions, s.documents, s.clients);
    }
    ctx.rerender();
  });

  root.querySelectorAll('[data-recon-apply]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = reconRows[Number(btn.dataset.reconApply)];
      if (!r?.match || r.applied) return;
      const targetCheck = ctx.getState().documents.find((d) => d.id === r.match.docId);
      if (!targetCheck || getEffectiveStatus(targetCheck) === 'paid' || getEffectiveStatus(targetCheck) === 'void') {
        r.ignored = true;
        ctx.toast(`${r.match.docNumber} is already paid or void.`, 'info');
        ctx.rerender();
        return;
      }
      // Mark applied BEFORE updateState so the synchronous subscribe() rerender reflects the updated row
      r.applied = true;
      ctx.updateState((s) => {
        const target = s.documents.find((d) => d.id === r.match.docId);
        if (!target) return;
        target.payments = target.payments || [];
        target.payments.push({
          id: uid('pay'),
          date: r.date || todayIso(),
          amount: r.amount,
          tdsAmount: 0,
          method: 'Bank / UPI (CSV Match)',
          note: r.ref || r.description.slice(0, 40),
        });
        const nt = computeDocumentTotals(target);
        target.status = nt.balanceDue <= 0.005 ? 'paid' : 'partial';
        logAudit('Bank CSV Match', `${target.number}: ${formatMoney(r.amount, target.currency)}`);
      });
      ctx.toast(`Matched ${formatMoney(r.amount, r.match.currency)} to ${r.match.docNumber}!`, 'success');
    });
  });

  root.querySelectorAll('[data-recon-ignore]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = reconRows[Number(btn.dataset.reconIgnore)];
      if (r) r.ignored = true;
      ctx.rerender();
    });
  });

  root.querySelectorAll('[data-action="pay-receipt"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const s = ctx.getState();
      const rows = [];
      for (const doc of s.documents || []) {
        if (getEffectiveStatus(doc) === 'void') continue;
        const c = getClientById(doc.clientId) || doc.clientSnapshot;
        for (const p of doc.payments || []) {
          rows.push({
            docNumber: doc.number,
            clientName: c?.name || '—',
            date: p.date || doc.issueDate,
            method: p.method || 'UPI',
            note: p.note || '',
            currency: doc.currency || s.business.defaultCurrency || 'INR',
            amount: Number(p.amount || 0),
            tdsAmount: Number(p.tdsAmount || 0),
          });
        }
      }
      rows.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      const filtered = rows.filter((r) => {
        if (methodFilter !== 'all' && !r.method.toLowerCase().includes(methodFilter.toLowerCase())) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          if (!`${r.docNumber} ${r.clientName} ${r.note} ${r.method}`.toLowerCase().includes(q)) return false;
        }
        return true;
      });
      const item = filtered[Number(btn.dataset.idx)];
      if (item) openReceiptModal(item, s.business);
    });
  });
}

Object.defineProperty(__exp, "renderPaymentsView", { get: () => renderPaymentsView, enumerable: true });
Object.defineProperty(__exp, "bindPaymentsEvents", { get: () => bindPaymentsEvents, enumerable: true });

  };
  __mods["src/lib/bank_match.js"] = function(__exp, __req) {
const { buildCsv, computeDocumentTotals, getEffectiveStatus, parseCsv, round2, todayIso } = __req("src/lib/format.js");
/**
 * Pure client-side Bank Statement CSV parser & smart deposit-to-invoice matcher.
 * Supports HDFC, ICICI, SBI, Axis, Kotak, and generic bank exports (zero backend).
 * Never marks any invoice Paid automatically — user reviews and confirms every match.
 */

function getSampleBankStatementCsv() {
  return buildCsv(
    ['Date', 'Description', 'Ref / UTR', 'Debit', 'Credit'],
    [
      [todayIso(), 'UPI/CR/SAMPLE/KIRAN GROWTH INV-2026-002', '', '', '59000.00'],
      [todayIso(), 'NEFT CR-SAMPLE REFUND', '', '', '2450.00'],
      [todayIso(), 'UPI/DR/SOFTWARE SUBSCRIPTION', '', '1200.00', ''],
    ],
  );
}

function norm(s) {
  return String(s || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findCol(headers, aliases) {
  const n = headers.map(norm);
  for (const a of aliases) {
    const idx = n.indexOf(norm(a));
    if (idx >= 0) return idx;
  }
  for (const a of aliases) {
    const target = norm(a);
    const idx = n.findIndex((h) => h.includes(target));
    if (idx >= 0) return idx;
  }
  return -1;
}

function parseAmount(raw) {
  const clean = String(raw || '')
    .replace(/[₹$€£,\s]/g, '')
    .trim();
  if (!clean) return 0;
  const num = Number(clean);
  return Number.isFinite(num) ? round2(Math.abs(num)) : 0;
}

function normalizeBankDate(raw) {
  const s = String(raw || '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})/);
  if (m) {
    const dd = m[1].padStart(2, '0');
    const mm = m[2].padStart(2, '0');
    const yyyy = m[3].length === 2 ? `20${m[3]}` : m[3];
    return `${yyyy}-${mm}-${dd}`;
  }
  return todayIso();
}

function parseBankStatementCsv(csvText) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one transaction row.', transactions: [] };
  }
  // Find actual header line (some Indian bank CSVs prepend 1-2 account metadata lines)
  let headerIdx = 0;
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const joined = rows[i].map(norm).join(' ');
    if (joined.includes('date') && (joined.includes('credit') || joined.includes('deposit') || joined.includes('amount') || joined.includes('narration') || joined.includes('desc'))) {
      headerIdx = i;
      break;
    }
  }

  const headers = rows[headerIdx];
  const iDate = findCol(headers, ['date', 'txndate', 'valuedate', 'transactiondate']);
  const iDesc = findCol(headers, ['description', 'narration', 'particulars', 'remarks', 'details']);
  const iRef = findCol(headers, ['refutr', 'utr', 'refno', 'chqrefno', 'reference', 'cheque']);
  const iCredit = findCol(headers, ['credit', 'deposit', 'depositamt', 'cramt', 'creditamount']);
  const iDebit = findCol(headers, ['debit', 'withdrawal', 'withdrawalamt', 'dramt', 'debitamount']);
  const iAmount = findCol(headers, ['amount', 'txnamount']);
  const iType = findCol(headers, ['type', 'drcr', 'crdr']);

  if (iCredit < 0 && iAmount < 0) {
    return { ok: false, error: 'Could not detect Credit / Deposit or Amount column in CSV header.', transactions: [] };
  }

  const transactions = [];
  for (let r = headerIdx + 1; r < rows.length; r++) {
    const line = rows[r];
    let credit = 0;
    if (iCredit >= 0) {
      credit = parseAmount(line[iCredit]);
    } else if (iAmount >= 0) {
      const amtRaw = String(line[iAmount] || '').trim();
      const typeRaw = iType >= 0 ? String(line[iType] || '').toUpperCase() : '';
      if (typeRaw.includes('CR') || (!typeRaw && !amtRaw.startsWith('-'))) {
        credit = parseAmount(amtRaw);
      }
    }
    const debit = iDebit >= 0 ? parseAmount(line[iDebit]) : 0;
    if (credit <= 0 || debit > credit) continue;

    transactions.push({
      id: `btxn_${r}`,
      date: iDate >= 0 ? normalizeBankDate(line[iDate]) : todayIso(),
      description: iDesc >= 0 ? String(line[iDesc] || '').trim() : '',
      ref: iRef >= 0 ? String(line[iRef] || '').trim() : '',
      amount: credit,
    });
  }

  return { ok: true, transactions };
}

/**
 * Matches bank credit transactions against open (non-void, non-paid) invoices.
 * Returns each transaction annotated with ranked match candidate + confidence reason.
 */
function matchDepositsToInvoices(transactions, documents = [], clients = []) {
  const clientMap = new Map(clients.map((c) => [c.id, c]));
  const openInvoices = (documents || [])
    .filter((d) => ['invoice', 'debit_note'].includes(d.type))
    .map((d) => ({ doc: d, totals: computeDocumentTotals(d), status: getEffectiveStatus(d), client: clientMap.get(d.clientId) || d.clientSnapshot }))
    .filter((x) => !['void', 'paid'].includes(x.status) && x.totals.balanceDue > 0.01);

  return transactions.map((txn) => {
    const descNorm = norm(txn.description + ' ' + txn.ref);
    let best = null;
    let bestScore = 0;
    const reasons = [];

    for (const inv of openInvoices) {
      let score = 0;
      const rList = [];
      const invNumNorm = norm(inv.doc.number);
      const clientNameNorm = norm(inv.client?.name || '');

      if (invNumNorm && invNumNorm.length >= 4 && descNorm.includes(invNumNorm)) {
        score += 60;
        rList.push('Invoice # matched');
      }
      if (Math.abs(txn.amount - inv.totals.balanceDue) <= 1.0) {
        score += 45;
        rList.push('Exact balance due');
      } else if (Math.abs(txn.amount - inv.totals.total) <= 1.0) {
        score += 30;
        rList.push('Exact invoice total');
      }
      if (clientNameNorm && clientNameNorm.length >= 4) {
        const firstWord = norm((inv.client?.name || '').split(/\s+/)[0]);
        if (descNorm.includes(clientNameNorm)) {
          score += 25;
          rList.push('Client name matched');
        } else if (firstWord.length >= 4 && descNorm.includes(firstWord)) {
          score += 12;
          rList.push('Client keyword matched');
        }
      }

      if (score > bestScore) {
        bestScore = score;
        best = inv;
        reasons.length = 0;
        reasons.push(...rList);
      }
    }

    const confidence = bestScore >= 60 ? 'high' : bestScore >= 40 ? 'medium' : 'none';
    return {
      ...txn,
      match: best && confidence !== 'none'
        ? {
            docId: best.doc.id,
            docNumber: best.doc.number,
            clientName: best.client?.name || '—',
            balanceDue: best.totals.balanceDue,
            currency: best.doc.currency || 'INR',
            confidence,
            score: bestScore,
            reasons,
          }
        : null,
    };
  });
}

Object.defineProperty(__exp, "getSampleBankStatementCsv", { get: () => getSampleBankStatementCsv, enumerable: true });
Object.defineProperty(__exp, "parseBankStatementCsv", { get: () => parseBankStatementCsv, enumerable: true });
Object.defineProperty(__exp, "matchDepositsToInvoices", { get: () => matchDepositsToInvoices, enumerable: true });

  };
  __mods["src/views/pay_view.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { buildUpiUri, esc, formatDate, formatMoney, safeUrl } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { decodePayPayload } = __req("src/lib/paylink.js");
const { qrSvg } = __req("src/lib/qr.js");
/**
 * Stateless public "?pay=<base64_payload>" View & Pay screen.
 * Decodes minimal invoice payment info strictly in the browser — zero backend needed.
 */
function renderPublicPayView(token) {
  const payload = decodePayPayload(token);
  if (!payload) {
    return `
      <div class="bc-pay-page">
        <div class="bc-pay-card">
          <div class="bc-pay-brand">${icon('logo', 32)} <span>Bill<span class="bc-wm-craft">Craft</span></span></div>
          <h1>Invalid or Expired Payment Link</h1>
          <p class="bc-text-muted">This payment link could not be decoded. Please ask the sender to share a fresh link from their invoice.</p>
          <a href="#/" class="bc-btn bc-btn-primary">Go to ${esc(APP_CONFIG.brandName)}</a>
          <p class="bc-text-xs bc-text-muted" style="margin:12px 0 0;">Need help? <a href="#/contact">Contact Us</a> · <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a></p>
        </div>
      </div>`;
  }

  const upiUri =
    payload.upiId && payload.currency === 'INR'
      ? buildUpiUri({
          upiId: payload.upiId,
          payeeName: payload.businessName,
          amount: payload.amountDue,
          note: payload.invoiceNumber,
          ref: payload.invoiceNumber,
        })
      : '';
  const qr = upiUri ? qrSvg(upiUri, 200, '#0f172a', '#ffffff') : '';
  const onlineUrl = safeUrl(payload.payLink, false);

  return `
    <div class="bc-pay-page">
      <div class="bc-pay-card">
        <div class="bc-pay-brand">${icon('logo', 32)} <span>Bill<span class="bc-wm-craft">Craft</span></span></div>
        <div class="bc-pay-kicker">PAYMENT REQUEST</div>
        <h1 class="bc-pay-biz">${esc(payload.businessName)}</h1>
        ${payload.clientName ? `<p class="bc-text-sm bc-text-muted" style="margin:0;">For: <strong>${esc(payload.clientName)}</strong></p>` : ''}

        <div class="bc-pay-amount-box">
          <span class="bc-text-xs bc-text-muted">Amount Due (${esc(payload.currency)})</span>
          <div class="bc-pay-amount">${esc(formatMoney(payload.amountDue, payload.currency))}</div>
          <div class="bc-pay-meta">
            <span>Invoice <strong>${esc(payload.invoiceNumber)}</strong></span>
            ${payload.dueDate ? `<span>Due <strong>${esc(formatDate(payload.dueDate))}</strong></span>` : ''}
          </div>
        </div>

        ${
          qr
            ? `<div class="bc-pay-qr-wrap">
                ${qr}
                <div class="bc-text-xs bc-text-muted">Scan with GPay, PhonePe, Paytm, or any UPI app</div>
              </div>`
            : ''
        }

        <div class="bc-btn-stack" style="width:100%;">
          ${upiUri ? `<a href="${esc(upiUri)}" class="bc-btn bc-btn-primary bc-btn-lg bc-btn-block">${icon('creditCard', 16)} Pay via UPI App</a>` : ''}
          ${
            payload.upiId
              ? `<button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="pay-copy-upi" data-upi="${esc(payload.upiId)}">${icon('copy', 15)} Copy UPI ID: ${esc(payload.upiId)}</button>`
              : ''
          }
          ${onlineUrl ? `<a href="${esc(onlineUrl)}" target="_blank" rel="noopener noreferrer" class="bc-btn bc-btn-secondary bc-btn-block">${icon('link', 15)} Pay via Online Gateway</a>` : ''}
        </div>

        <p class="bc-pay-privacy">
          ${icon('shield', 13)} Stateless zero-server link — only payment details are encoded in this URL.
          Always confirm the payee name (<strong>${esc(payload.businessName)}</strong>) in your UPI app before paying.
        </p>
      </div>
    </div>`;
}

function bindPublicPayEvents(root, toast) {
  root.querySelector('#pay-copy-upi')?.addEventListener('click', async (e) => {
    const upi = e.currentTarget.dataset.upi;
    try {
      await navigator.clipboard.writeText(upi);
      toast?.('UPI ID copied!', 'success');
    } catch {
      toast?.('Copy failed — please copy manually.', 'warning');
    }
  });
}

Object.defineProperty(__exp, "renderPublicPayView", { get: () => renderPublicPayView, enumerable: true });
Object.defineProperty(__exp, "bindPublicPayEvents", { get: () => bindPublicPayEvents, enumerable: true });

  };
  __mods["src/views/public_pages.js"] = function(__exp, __req) {
const { bindPublicChrome, getStartFreeHref, renderPublicShell } = __req("src/components/public_chrome.js");
const { APP_CONFIG } = __req("src/config/pricing.js");
const { BUSINESS_SCHOOL_ARTICLES, getArticleBySlug } = __req("src/data/articles.js");
const { buildExampleDoc, EXAMPLE_BUSINESS, EXAMPLE_CASHFLOW_SERIES, EXAMPLE_CLIENT } = __req("src/data/sample_preview.js");
const { sanitizeRefTag, trackEvent } = __req("src/lib/analytics.js");
const { getCurrentUser, isEmailJsConfigured, isFirebaseConfigured } = __req("src/lib/auth.js");
const { renderCashflowChart } = __req("src/lib/charts.js");
const { buildFeedbackMailto, DEVICE_CATEGORIES, FEEDBACK_CATEGORIES, FEEDBACK_PAGES, validateFeedbackInput } = __req("src/lib/feedback.js");
const { buildPartnerEnquiryMailto, PARTNER_INTEREST_AREAS, PARTNER_ORG_TYPES, validatePartnerEnquiryInput } = __req("src/lib/partners.js");
const { computeDocumentTotals, esc, formatMoney, getEffectiveStatus, monthKey, todayIso } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { buildShareUrl, shareOrCopy } = __req("src/lib/share.js");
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

let activePartnerDemo = 'invoice';
let partnerDraft = {
  orgName: '',
  contactName: '',
  orgType: PARTNER_ORG_TYPES[0],
  interest: PARTNER_INTEREST_AREAS[0],
  replyEmail: '',
  message: '',
};
let partnerErrors = {};
let partnerWarning = '';
let partnerPrepared = null;

function renderProductPage(state) {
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

function renderSolutionsPage(state) {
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

function renderLearnHubPage(state) {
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

function renderArticlePage(state, slug) {
  const article = getArticleBySlug(slug);
  if (!article) return renderLearnHubPage(state);
  const startHref = getStartFreeHref(state);
  const primaryTool = article.relatedTools?.[0] || null;
  const relatedSlugs = Array.isArray(article.relatedArticles) ? article.relatedArticles : [];
  const others = relatedSlugs.length
    ? relatedSlugs.map((s) => getArticleBySlug(s)).filter(Boolean)
    : BUSINESS_SCHOOL_ARTICLES.filter((a) => a.slug !== slug).slice(0, 3);
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs" aria-label="Breadcrumb">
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
          <p style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--bc-text-muted);margin:0 0 10px;">On this page</p>
          ${article.sections.map((s) => `<a href="#sec-${esc(s.id)}" data-scroll-to="sec-${esc(s.id)}">${esc(s.heading)}</a>`).join('')}
          ${
            article.relatedTools?.length
              ? `<p style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--bc-text-muted);margin:20px 0 10px;">Related free tools</p>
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
          <div class="bc-tool-panel" style="margin-top:28px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;">
            <div style="max-width:460px;">
              <h2 style="font-size:1.15rem;margin:0 0 6px;">Put this guide into practice — free</h2>
              <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.55;">No watermark, no compulsory signup for standalone tools, and data stays in your browser by default.</p>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              ${primaryTool ? `<a href="${primaryTool.href}" class="bc-btn bc-btn-primary bc-btn-sm">${esc(primaryTool.label)} ${icon('arrowRight', 14)}</a>` : ''}
              <a href="${startHref}" class="bc-btn bc-btn-secondary bc-btn-sm">Open BillCraft Free</a>
            </div>
          </div>
          <div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="article-share-btn" data-share-slug="${esc(article.slug)}" data-share-title="${esc(article.title)}">${icon('share', 14)} Share this guide</button>
            <a href="#/contact" class="bc-btn bc-btn-ghost bc-btn-sm">${icon('mail', 14)} Suggest an edit or question</a>
          </div>
          <div style="margin-top:28px;padding-top:24px;border-top:1px solid var(--bc-border);">
            <h2 style="font-size:1.15rem;margin:0 0 12px;">Continue learning</h2>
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

function renderAboutPage(state) {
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

function renderPrivacyPage(state) {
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
            <table class="bc-table bc-table-stack">
              <thead><tr><th>Service</th><th>Status</th><th>Purpose &amp; Data Scope</th></tr></thead>
              <tbody>
                <tr><td data-label="Service"><strong>Firebase Authentication</strong></td><td data-label="Status"><span class="bc-badge ${isFirebaseConfigured() ? 'bc-badge-paid' : 'bc-badge-neutral'}">${isFirebaseConfigured() ? 'Active' : 'Local Mode'}</span></td><td data-label="Purpose & Data Scope">Live Google Sign-In &amp; Cloud Email/Password accounts (<code>billcraft-b1368</code>). Public client config lives in <code>src/config/pricing.js</code>. Offline <code>PBKDF2-SHA256</code> local mode is available as a fallback.</td></tr>
                <tr><td data-label="Service"><strong>Firebase Cloud Firestore</strong></td><td data-label="Status"><span class="bc-badge bc-badge-neutral">Opt-In Only</span></td><td data-label="Purpose & Data Scope">Optional cross-device sync only when a verified Google or Cloud Email user explicitly turns it on in Settings, subject to Firestore security rules (900 KB cap per business).</td></tr>
                <tr><td data-label="Service"><strong>EmailJS</strong></td><td data-label="Status"><span class="bc-badge ${isEmailJsConfigured() ? 'bc-badge-paid' : 'bc-badge-neutral'}">${isEmailJsConfigured() ? 'Active' : 'Not Configured'}</span></td><td data-label="Purpose & Data Scope">Sends one-time welcome email and 6-digit signup OTP code (name, email, OTP/app URL). Never receives invoice contents.</td></tr>
                <tr><td data-label="Service"><strong>Google Tag (GTM-PVPF2HDN)</strong></td><td data-label="Status"><span class="bc-badge bc-badge-neutral">Loaded in Head</span></td><td data-label="Purpose & Data Scope">Site-level tag configured in the repository HTML header. BillCraft never pushes invoice records, GSTINs, or client financial values to analytics.</td></tr>
                <tr><td data-label="Service"><strong>Google Fonts</strong></td><td data-label="Status"><span class="bc-badge bc-badge-neutral">Optional CDN</span></td><td data-label="Purpose & Data Scope">Loads Inter, Plus Jakarta Sans &amp; JetBrains Mono with automatic system font fallbacks if offline.</td></tr>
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

function renderTermsPage(state) {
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

function renderSnapshotPage(state) {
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

function renderContactPage(state) {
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
                <li><strong>CA firm, incubator, or organization?</strong> Review our evaluation kit and PDF deck on the <a href="#/partners">Partners page</a>.</li>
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

function renderReferralPage(state) {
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

function renderPartnersPage(state) {
  const email = APP_CONFIG.supportEmail || 'billcraftapp@gmail.com';
  const startHref = getStartFreeHref(state);
  const pdfHref = '/BillCraft/assets/billcraft-partnership-overview.pdf';
  const sampleDoc = buildExampleDoc();
  const sampleTotals = computeDocumentTotals(sampleDoc, EXAMPLE_BUSINESS);

  const audienceCards = [
    {
      icon: 'tax',
      tag: 'CA & Accounting Firms',
      title: 'Cleaner client input before month-end filing',
      desc: 'Reduce manual clean-up from inconsistent spreadsheets. Clients can validate GSTINs with the official Mod-36 checksum, attach HSN/SAC codes, match tax modes to issued PDFs, and export GSTR-1 preparation JSON with pre-export warnings.',
    },
    {
      icon: 'trendingUp',
      tag: 'Startup Incubators & Accelerators',
      title: 'Zero-budget billing readiness for cohorts',
      desc: 'Give early-stage founders immediate access to watermark-free GST invoices, quotations, proformas, credit/debit notes, and offline UPI QR codes — with zero compulsory signup walls for the 10 standalone tools.',
    },
    {
      icon: 'users',
      tag: 'Coworking & Business Communities',
      title: 'Practical free utilities members can trust',
      desc: 'Recommend clear, browser-based calculators and templates without forcing members onto paid subscriptions or advertising-heavy sites. Supported by plain-language guides in BillCraft Business School.',
    },
    {
      icon: 'store',
      tag: 'MSME & Trade Associations',
      title: 'Approachable invoicing for retail & services',
      desc: 'Supports 80mm thermal POS receipts, A5/A4 prints, tax-inclusive (MRP) pricing, live inventory alerts, TDS tracking, and multi-currency USD/EUR/GBP export invoices in one calm workspace.',
    },
  ];

  const demoTabs = [
    { id: 'invoice', label: '1. GST Invoice Math' },
    { id: 'gstr', label: '2. Pre-Export Checks' },
    { id: 'backup', label: '3. Backup & Safety' },
    { id: 'payments', label: '4. Payments & TDS' },
  ];

  const renderDemoContent = () => {
    if (activePartnerDemo === 'gstr') {
      return `
        <div class="bc-partner-grid-2">
          <div class="bc-result-box" style="padding:16px;">
            <div class="bc-partner-pill is-emerald">Automatic Readiness Checks</div>
            <h3 style="margin:0 0 8px;font-size:17px;">What <code>validateGstr1Data()</code> flags</h3>
            <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
              <li>Missing or invalid business GSTIN (Mod-36 check).</li>
              <li>Mismatch between business state code and GSTIN prefix.</li>
              <li>Non-INR documents excluded from GSTR-1 JSON (INR only).</li>
              <li>Invalid client GSTINs automatically falling back to <code>b2cs</code>.</li>
              <li>Line items missing HSN/SAC (exported as <code>UNSPECIFIED</code>).</li>
              <li>B2B Credit/Debit Notes missing original invoice number or date.</li>
              <li>Negative <code>b2cs</code> buckets after netting credit notes.</li>
            </ul>
          </div>
          <div class="bc-result-box" style="padding:16px;">
            <div class="bc-partner-pill">JSON Export Scope</div>
            <h3 style="margin:0 0 8px;font-size:17px;">GST Offline Tool–oriented structure</h3>
            <p class="bc-text-sm bc-text-muted" style="line-height:1.6;margin:0 0 10px;">
              Exports <code>version: "GST3.1.4"</code> preparation JSON covering <code>b2b</code>, <code>b2cs</code>, <code>cdnr</code>, and <code>hsn</code>, plus GSTR-3B preparation summaries separating Reverse Charge (<code>rcmOut</code>) and supplier ITC inputs.
            </p>
            <div class="bc-partner-disclaimer" style="font-size:12.5px;padding:12px 14px;">
              <strong>Preparation only:</strong> Always upload into the official GST Offline Tool and review with a qualified CA before filing on <code>gst.gov.in</code>.
            </div>
            <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;">
              <a href="#/tools/gstin-validator" class="bc-btn bc-btn-secondary bc-btn-sm">Try GSTIN Validator ${icon('arrowRight', 13)}</a>
              <a href="#/tools/hsn-sac-lookup" class="bc-btn bc-btn-secondary bc-btn-sm">HSN / SAC Lookup</a>
            </div>
          </div>
        </div>
      `;
    }
    if (activePartnerDemo === 'backup') {
      return `
        <div class="bc-partner-grid-2">
          <div class="bc-result-box" style="padding:16px;">
            <div class="bc-partner-pill is-emerald">v2.0 JSON Backups</div>
            <h3 style="margin:0 0 8px;font-size:17px;">Integrity &amp; restore hardening</h3>
            <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
              <li>Deterministic dual FNV-1a (<code>fnv1a-64</code>) checksum detects accidental truncation or edits on restore.</li>
              <li>10 MB import safety cap and recursive stripping of <code>__proto__</code>, <code>constructor</code>, and <code>prototype</code> keys.</li>
              <li>Re-sanitizes embedded logo/signature image URIs during restore.</li>
              <li>Merge mode assigns missing IDs safely, skips duplicate IDs, and reconciles FY numbering sequences.</li>
            </ul>
          </div>
          <div class="bc-result-box" style="padding:16px;">
            <div class="bc-partner-pill">Local Recovery Layer</div>
            <h3 style="margin:0 0 8px;font-size:17px;">Snapshots &amp; quarantine</h3>
            <p class="bc-text-sm bc-text-muted" style="line-height:1.6;margin:0 0 10px;">
              Automatic and manual local safety snapshots are taken before overwrite or clear actions. If browser storage ever contains corrupted JSON, BillCraft quarantines it instead of silently wiping records.
            </p>
            <p class="bc-text-xs bc-text-muted" style="margin:0 0 12px;">
              <strong>Honest note:</strong> <code>fnv1a-64</code> is for corruption detection, not cryptographic authenticity. External JSON backups remain essential because browser storage can be cleared.
            </p>
            <a href="#/privacy" class="bc-btn bc-btn-secondary bc-btn-sm">Read Privacy &amp; Data Ownership ${icon('arrowRight', 13)}</a>
          </div>
        </div>
      `;
    }
    if (activePartnerDemo === 'payments') {
      return `
        <div class="bc-partner-grid-2">
          <div class="bc-result-box" style="padding:16px;">
            <div class="bc-partner-pill is-emerald">Receivables &amp; TDS</div>
            <h3 style="margin:0 0 8px;font-size:17px;">Separate cash received from TDS deducted</h3>
            <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
              <li>Multi-payment ledger tracks partial payments, bank/UPI references, and TDS deductions cleanly.</li>
              <li>Printable payment receipts and customer Account Statements.</li>
              <li>Bank statement CSV auto-matcher detects deposit credits and ranks likely invoice matches.</li>
            </ul>
          </div>
          <div class="bc-result-box" style="padding:16px;">
            <div class="bc-partner-pill">Low-Friction Collection</div>
            <h3 style="margin:0 0 8px;font-size:17px;">Offline UPI QR &amp; stateless View &amp; Pay</h3>
            <p class="bc-text-sm bc-text-muted" style="line-height:1.6;margin:0 0 12px;">
              Generate scannable UPI QR codes completely offline in the browser with Reed-Solomon error correction. Optional <code>?pay=</code> links carry read-only invoice summaries without storing client records on a BillCraft server.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <a href="#/tools/upi-qr-generator" class="bc-btn bc-btn-secondary bc-btn-sm">Try UPI QR Generator ${icon('arrowRight', 13)}</a>
              <a href="#/tools/quotation-generator" class="bc-btn bc-btn-secondary bc-btn-sm">Quotation Generator</a>
            </div>
          </div>
        </div>
      `;
    }
    return `
      <div class="bc-result-box" style="padding:18px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:10px;margin-bottom:12px;font-size:13px;">
          <div><strong>Seller (Example):</strong> ${esc(EXAMPLE_BUSINESS.name)} · ${esc(EXAMPLE_BUSINESS.city)}, ${esc(EXAMPLE_BUSINESS.state)} (${esc(EXAMPLE_BUSINESS.stateCode)})</div>
          <div><strong>Invoice:</strong> <code>${esc(sampleDoc.number)}</code> · <strong>Date:</strong> ${esc(sampleDoc.issueDate)}</div>
        </div>
        <div class="bc-text-xs bc-text-muted" style="margin-bottom:12px;">
          <strong>Buyer (Example):</strong> ${esc(EXAMPLE_CLIENT.name)} · <strong>Place of Supply:</strong> ${esc(EXAMPLE_CLIENT.state)} (${esc(EXAMPLE_CLIENT.stateCode)}) · <strong>Tax Mode:</strong> CGST + SGST (Intra-state, computed live via <code>computeDocumentTotals()</code>)
        </div>
        <div class="bc-demo-table-wrap">
          <table class="bc-demo-table">
            <thead>
              <tr>
                <th>Description (Fictional)</th>
                <th>HSN / SAC</th>
                <th class="is-num">Qty</th>
                <th class="is-num">Rate</th>
                <th class="is-num">GST %</th>
                <th class="is-num">Line Base</th>
              </tr>
            </thead>
            <tbody>
              ${sampleDoc.items
                .map(
                  (it) => `
                  <tr>
                    <td data-label="Description">${esc(it.description)}</td>
                    <td data-label="HSN / SAC"><code>${esc(it.hsn)}</code></td>
                    <td class="is-num" data-label="Qty">${esc(it.qty)}</td>
                    <td class="is-num" data-label="Rate">${esc(formatMoney(it.rate, 'INR'))}</td>
                    <td class="is-num" data-label="GST %">${esc(it.taxRate)}%</td>
                    <td class="is-num" data-label="Line Base">${esc(formatMoney(it.qty * it.rate, 'INR'))}</td>
                  </tr>`,
                )
                .join('')}
              <tr class="is-summary">
                <td colspan="5" class="is-num" data-label="Label">Subtotal (Taxable Value)</td>
                <td class="is-num" data-label="Value">${esc(formatMoney(sampleTotals.subtotal, 'INR'))}</td>
              </tr>
              <tr class="is-summary">
                <td colspan="5" class="is-num" data-label="Label">CGST (9%) + SGST (9%)</td>
                <td class="is-num" data-label="Value">${esc(formatMoney(sampleTotals.cgst, 'INR'))} + ${esc(formatMoney(sampleTotals.sgst, 'INR'))}</td>
              </tr>
              <tr class="is-total is-summary">
                <td colspan="5" class="is-num" data-label="Label">Total Payable (INR)</td>
                <td class="is-num" data-label="Value">${esc(formatMoney(sampleTotals.total, 'INR'))}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
          <span class="bc-text-xs bc-text-muted">Note: GSTIN fields are intentionally blank — no fabricated GSTINs or real customer records are shown.</span>
          <a href="#/tools/gst-invoice-generator" class="bc-btn bc-btn-secondary bc-btn-sm">Try Invoice Generator ${icon('arrowRight', 13)}</a>
        </div>
      </div>
    `;
  };

  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        <nav class="bc-breadcrumbs"><a href="#/">Home</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">Partners</span></nav>
        <div class="bc-partner-pill is-emerald">For CAs, Accounting Firms, Incubators &amp; Business Organizations</div>
        <h1>A credible, free business toolkit you can evaluate and recommend with confidence.</h1>
        <p>BillCraft helps small businesses, freelancers, and startups prepare cleaner GST invoices, quotes, inventory records, and financial summaries — with zero invoice watermarks, no compulsory signup for free tools, and transparent technical disclosures.</p>
        <div class="bc-partner-actions">
          <a href="${pdfHref}" download="BillCraft-Partnership-Overview-V1.pdf" class="bc-btn bc-btn-primary bc-btn-lg" id="partner-hero-pdf">${icon('download', 16)} Download Overview PDF (4 Pages)</a>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-lg" data-scroll-to="partner-enquiry-section">${icon('mail', 16)} Partnership Enquiry</button>
          <a href="#/tools" class="bc-btn bc-btn-ghost bc-btn-lg">Try 10 Free Tools ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <section class="bc-sec" style="padding-top:42px;">
      <div class="bc-container">
        <div class="bc-partner-sec-head">
          <h2>Value for accounting professionals and their clients</h2>
          <p>Every capability listed below is currently implemented and verified in the live BillCraft application — currently unlocked for free with no artificial limits or watermarks.</p>
        </div>
        <div class="bc-partner-grid-2">
          ${audienceCards
            .map(
              (c) => `
              <article class="bc-benefit-card">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
                  <span class="bc-benefit-icon">${icon(c.icon, 20)}</span>
                  <span class="bc-partner-pill" style="margin:0;">${esc(c.tag)}</span>
                </div>
                <h3>${esc(c.title)}</h3>
                <p>${esc(c.desc)}</p>
              </article>`,
            )
            .join('')}
        </div>
      </div>
    </section>

    <section class="bc-sec" style="padding-top:16px;">
      <div class="bc-container">
        <div class="bc-partner-sec-head">
          <h2>Interactive workflow demonstration</h2>
          <p>Inspect how BillCraft structures real accounting workflows using clearly labeled <strong>fictional sample data</strong>. No real customer records or GSTINs are used.</p>
        </div>
        <div class="bc-tool-panel">
          <div class="bc-partner-tabs" role="tablist" aria-label="Workflow demonstrations">
            ${demoTabs
              .map(
                (t) => `<button type="button" role="tab" aria-selected="${activePartnerDemo === t.id ? 'true' : 'false'}" class="bc-partner-tab ${activePartnerDemo === t.id ? 'is-active' : ''}" data-partner-tab="${esc(t.id)}">${esc(t.label)}</button>`,
              )
              .join('')}
          </div>
          <div role="tabpanel" class="bc-partner-panel-in">
            ${renderDemoContent()}
          </div>
        </div>
      </div>
    </section>

    <section class="bc-sec" style="padding-top:16px;">
      <div class="bc-container">
        <div class="bc-partner-sec-head">
          <h2>Partnership proposal &amp; collaboration process</h2>
          <p>Simple, honest, zero-cost ways to evaluate or collaborate with BillCraft. No paid partner fees, no commissions, no exclusive lock-in, and no fabricated certification badges.</p>
        </div>
        <div class="bc-partner-grid-3">
          <article class="bc-benefit-card">
            <span class="bc-partner-pill is-emerald">Option A</span>
            <h3>Evaluate &amp; Recommend</h3>
            <p>Review the live tools independently and share direct links (or optional clean <code>?ref=</code> tags) with clients or cohort founders. Zero contract or registration required.</p>
          </article>
          <article class="bc-benefit-card">
            <span class="bc-partner-pill">Option B</span>
            <h3>Cohort Pilot &amp; Feedback</h3>
            <p>Trial BillCraft with a small group of startups or SME clients and send structured usability or GST edge-case observations directly to guide improvements.</p>
          </article>
          <article class="bc-benefit-card">
            <span class="bc-partner-pill">Option C</span>
            <h3>Co-Educational Content</h3>
            <p>Suggest practical invoicing, GST checklist, or bookkeeping topics for BillCraft Business School (<code>#/learn</code>) — written in plain language for small business owners.</p>
          </article>
        </div>

        <div class="bc-partner-steps">
          <div class="bc-tool-panel" style="padding:18px;">
            <span class="bc-partner-step-num">1</span>
            <h3 style="margin:0 0 6px;font-size:15.5px;">Review &amp; Test</h3>
            <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.55;">Try the 10 free tools or workspace with sample figures directly in your browser.</p>
          </div>
          <div class="bc-tool-panel" style="padding:18px;">
            <span class="bc-partner-step-num">2</span>
            <h3 style="margin:0 0 6px;font-size:15.5px;">Send Enquiry</h3>
            <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.55;">Use the form below to draft a structured email to <code>${esc(email)}</code>.</p>
          </div>
          <div class="bc-tool-panel" style="padding:18px;">
            <span class="bc-partner-step-num">3</span>
            <h3 style="margin:0 0 6px;font-size:15.5px;">Scope Pilot</h3>
            <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.55;">Align on lightweight evaluation goals, feedback channels, and disclaimers.</p>
          </div>
          <div class="bc-tool-panel" style="padding:18px;">
            <span class="bc-partner-step-num">4</span>
            <h3 style="margin:0 0 6px;font-size:15.5px;">Iterate Honestly</h3>
            <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.55;">Verified fixes and GST math updates ship transparently to all BillCraft users.</p>
          </div>
        </div>
      </div>
    </section>

    <section class="bc-sec" style="padding-top:16px;">
      <div class="bc-container">
        <div class="bc-partner-deck-card">
          <div>
            <span class="bc-partner-pill is-emerald">Downloadable PDF · 4 Pages · ~168 KB</span>
            <h2 style="margin:4px 0 8px;font-size:23px;">BillCraft Strategic Partnership Overview (V1)</h2>
            <p class="bc-text-sm bc-text-muted" style="margin:0 0 12px;line-height:1.6;">
              A concise, shareable presentation for internal review by CA partners, incubator mentors, and operations teams.
              Covers verified modules, the fictional invoice workflow, collaboration options, and honest security/GST/product disclosures.
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <a href="${pdfHref}" download="BillCraft-Partnership-Overview-V1.pdf" class="bc-btn bc-btn-primary" id="partner-deck-download">${icon('download', 15)} Download PDF Presentation</a>
              <a href="${pdfHref}" target="_blank" rel="noopener noreferrer" class="bc-btn bc-btn-secondary" id="partner-deck-open">${icon('external', 15)} Open in New Tab</a>
            </div>
          </div>
          <div class="bc-result-box" style="padding:16px;">
            <strong style="font-size:13.5px;display:block;margin-bottom:8px;">What's inside:</strong>
            <ul class="bc-help-list" style="font-size:12.5px;margin:0;">
              <li>Page 1: Executive overview &amp; verified product counts</li>
              <li>Page 2: Value for CAs, incubators &amp; module summary</li>
              <li>Page 3: Fictional GST invoice demo &amp; collaboration process</li>
              <li>Page 4: Security, privacy, GST disclaimer &amp; limitations</li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <section class="bc-sec" style="padding-top:16px;">
      <div class="bc-container">
        <div class="bc-partner-sec-head">
          <h2>Honest security, privacy, GST &amp; limitation disclosures</h2>
          <p>We state what BillCraft does — and what it does <em>not</em> do — so accounting professionals can make informed recommendations.</p>
        </div>

        <div class="bc-partner-disclaimer" style="margin-bottom:18px;">
          <strong>Important GST Disclaimer:</strong> BillCraft generates <strong>preparation reports only</strong> (JSON schema oriented to the official GST Offline Tool). It does <strong>not</strong> connect to GSTN APIs, does <strong>not</strong> verify live active/cancelled GSTIN status, and does <strong>not</strong> submit returns directly to <code>gst.gov.in</code>. Always verify exported files inside the official GST Offline Tool and review with a qualified Chartered Accountant before filing.
        </div>

        <div class="bc-partner-grid-2">
          <div class="bc-tool-panel bc-form-stack">
            <h3 style="margin:0;font-size:16.5px;">${icon('lock', 16)} Privacy &amp; Storage</h3>
            <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
              <li><strong>Local-first storage:</strong> Invoices and business data stay in browser <code>localStorage</code> under isolated per-user keys (plaintext at rest on device).</li>
              <li><strong>Optional Cloud Sync:</strong> Uses Firebase Firestore only if signed in and explicitly enabled (verified email required for password accounts).</li>
              <li><strong>No BillCraft invoice server:</strong> No custom backend owned by BillCraft stores customer invoices or payment credentials.</li>
              <li><strong>Privacy-safe analytics:</strong> PII and financial amounts are stripped before events emit.</li>
            </ul>
          </div>

          <div class="bc-tool-panel bc-form-stack">
            <h3 style="margin:0;font-size:16.5px;">${icon('shield', 16)} Security Controls</h3>
            <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
              <li><code>esc()</code> HTML escaping and <code>safeUrl()</code> URL/image sanitization across rendered views.</li>
              <li>10 MB backup import limit, prototype-pollution key stripping, and <code>fnv1a-64</code> corruption detection checksum.</li>
              <li>CSV exports neutralize spreadsheet formula injection (<code>=</code>, <code>+</code>, <code>-</code>, <code>@</code>).</li>
              <li>Print windows set <code>win.opener = null</code>; local fallback profiles use PBKDF2-SHA256 hashing.</li>
            </ul>
          </div>

          <div class="bc-tool-panel bc-form-stack">
            <h3 style="margin:0;font-size:16.5px;">${icon('alert', 16)} Known Product Limitations</h3>
            <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
              <li>Browser <code>localStorage</code> is ~5 MB per origin and can be cleared by the user/browser; regular JSON backups are essential.</li>
              <li>Legacy GitHub Pages hosting does not allow custom HTTP response headers (such as strict CSP or <code>X-Frame-Options</code>).</li>
              <li>Single-user workspace model — multi-user role-based team permissions inside one workspace are not implemented yet.</li>
            </ul>
          </div>

          <div class="bc-tool-panel bc-form-stack">
            <h3 style="margin:0;font-size:16.5px;">${icon('checkCircle', 16)} What We Do Not Claim</h3>
            <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
              <li>No certified third-party ERP integrations (Tally, Zoho Books, banking APIs, or payment gateways).</li>
              <li>No formal security certifications, customer counts, testimonials, or partner endorsements are claimed.</li>
              <li>No guaranteed 24/7 or SLA-bound support — every enquiry is reviewed personally via email.</li>
            </ul>
          </div>
        </div>
        <p class="bc-text-sm bc-text-muted" style="margin:14px 0 0;">
          Full documentation: <a href="#/privacy">Privacy &amp; Data Ownership</a> · <a href="#/terms">Terms of Service</a> · <a href="#/about">About BillCraft</a>
        </p>
      </div>
    </section>

    <section class="bc-sec" id="partner-enquiry-section" style="padding-top:16px;">
      <div class="bc-container">
        <div class="bc-contact-grid">
          <div class="bc-form-stack">
            <div class="bc-tool-panel bc-form-stack">
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="bc-benefit-icon">${icon('mail', 20)}</span>
                <div>
                  <h2 style="font-size:20px;margin:0;">Partnership Enquiry</h2>
                  <p class="bc-text-sm bc-text-muted" style="margin:2px 0 0;">Direct contact — zero mailing lists, zero spam</p>
                </div>
              </div>
              <div class="bc-result-box" style="padding:14px;">
                <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;">
                  <a href="mailto:${esc(email)}?subject=${encodeURIComponent('[BillCraft Partnership]')}" id="partner-direct-mail" style="font-size:16px;font-weight:700;word-break:break-all;">${esc(email)}</a>
                  <div style="display:flex;gap:8px;flex-wrap:wrap;">
                    <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="partner-copy-email" data-email="${esc(email)}">${icon('copy', 14)} Copy Email</button>
                    <a href="mailto:${esc(email)}?subject=${encodeURIComponent('[BillCraft Partnership]')}" class="bc-btn bc-btn-primary bc-btn-sm" id="partner-open-mail">${icon('mail', 14)} Email Directly</a>
                  </div>
                </div>
              </div>
              <ul class="bc-help-list" style="font-size:13.5px;margin:0;">
                <li><strong>No automatic sending:</strong> Because BillCraft has no backend email relay, this form creates a prefilled draft for your default email app — you review it and press Send yourself.</li>
                <li><strong>Privacy reminder:</strong> Never attach real client invoices, GSTIN lists, passwords, API keys, or OTP codes.</li>
                <li><strong>Prefer exploring first?</strong> <a href="${startHref}">Open the workspace</a> or <a href="#/tools">use any free tool</a> with zero signup.</li>
              </ul>
            </div>
          </div>

          <div class="bc-tool-panel bc-form-stack">
            <div>
              <h2 style="font-size:21px;margin:0;">Prepare Structured Enquiry</h2>
              <p class="bc-text-sm bc-text-muted" style="margin:6px 0 0;">Share brief details to generate a prefilled email to <strong>${esc(email)}</strong>.</p>
            </div>

            <form id="bc-partner-form" class="bc-form-stack" novalidate>
              <div class="bc-form-grid-2">
                <label class="bc-field">
                  <span>Firm / Organization Name *</span>
                  <input type="text" name="orgName" id="pt-org" class="bc-input" placeholder="e.g. Sharma & Associates CA" maxlength="120" value="${esc(partnerDraft.orgName)}" />
                  ${partnerErrors.orgName ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(partnerErrors.orgName)}</span>` : ''}
                </label>
                <label class="bc-field">
                  <span>Your Name *</span>
                  <input type="text" name="contactName" id="pt-name" class="bc-input" placeholder="e.g. Priya Sharma" maxlength="100" value="${esc(partnerDraft.contactName)}" />
                  ${partnerErrors.contactName ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(partnerErrors.contactName)}</span>` : ''}
                </label>
              </div>

              <div class="bc-form-grid-2">
                <label class="bc-field">
                  <span>Organization Type *</span>
                  <select name="orgType" id="pt-type" class="bc-input">
                    ${PARTNER_ORG_TYPES.map((t) => `<option value="${esc(t)}" ${partnerDraft.orgType === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
                  </select>
                  ${partnerErrors.orgType ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(partnerErrors.orgType)}</span>` : ''}
                </label>
                <label class="bc-field">
                  <span>Collaboration Focus *</span>
                  <select name="interest" id="pt-interest" class="bc-input">
                    ${PARTNER_INTEREST_AREAS.map((a) => `<option value="${esc(a)}" ${partnerDraft.interest === a ? 'selected' : ''}>${esc(a)}</option>`).join('')}
                  </select>
                  ${partnerErrors.interest ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(partnerErrors.interest)}</span>` : ''}
                </label>
              </div>

              <label class="bc-field">
                <span>Optional Reply Email</span>
                <input type="email" name="replyEmail" id="pt-reply" class="bc-input" placeholder="you@organization.example (optional)" value="${esc(partnerDraft.replyEmail)}" autocomplete="email" />
                ${partnerErrors.replyEmail ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(partnerErrors.replyEmail)}</span>` : ''}
              </label>

              <label class="bc-field">
                <span>Enquiry Details *</span>
                <textarea name="message" id="pt-message" rows="4" maxlength="2000" class="bc-input" placeholder="Tell us how your firm, incubator, or community would like to evaluate BillCraft... (no private client records)">${esc(partnerDraft.message)}</textarea>
                ${partnerErrors.message ? `<span class="bc-text-xs bc-kpi-danger" role="alert">${esc(partnerErrors.message)}</span>` : ''}
              </label>

              ${
                partnerWarning
                  ? `<div class="bc-auth-alert bc-auth-error" role="alert">${icon('alert', 15)} <span>${esc(partnerWarning)}</span></div>`
                  : ''
              }

              <button type="submit" class="bc-btn bc-btn-primary bc-btn-block">
                ${icon('mail', 15)} Prepare Partnership Email to ${esc(email)}
              </button>
              <p class="bc-text-xs bc-text-muted" style="margin:0;">Generates a draft link for your default email app — BillCraft does not store or silently transmit form entries.</p>
            </form>

            ${
              partnerPrepared
                ? `<div class="bc-result-box bc-form-stack" id="pt-prepared-box" role="status" style="border:1.5px solid var(--bc-emerald-text);background:var(--bc-surface-2);">
                    <div style="display:flex;align-items:center;gap:8px;color:var(--bc-emerald-text);font-weight:700;">
                      ${icon('checkCircle', 17)} Partnership Email Draft Ready — Press Send in Your Email App
                    </div>
                    <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.55;">
                      Your email was <strong>not</strong> sent automatically. Click <strong>Open Email App</strong> below, review the draft addressed to <strong>${esc(partnerPrepared.recipient)}</strong>, and press <strong>Send</strong>.
                    </p>
                    <div style="display:flex;flex-wrap:wrap;gap:8px;">
                      <a href="${esc(partnerPrepared.mailtoUrl)}" class="bc-btn bc-btn-primary bc-btn-sm" id="pt-launch-mailto">${icon('send', 14)} Open Email App</a>
                      <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="pt-copy-draft">${icon('copy', 14)} Copy Draft Text</button>
                    </div>
                    <details style="font-size:12.5px;">
                      <summary style="cursor:pointer;font-weight:600;color:var(--bc-text-muted);">Preview draft content</summary>
                      <pre style="white-space:pre-wrap;margin:8px 0 0;padding:10px;border-radius:8px;background:var(--bc-surface);border:1px solid var(--bc-border);font-family:var(--bc-font-mono);font-size:11.5px;">To: ${esc(partnerPrepared.recipient)}\nSubject: ${esc(partnerPrepared.subject)}\n\n${esc(partnerPrepared.body)}</pre>
                    </details>
                  </div>`
                : ''
            }
          </div>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/partners', contentHtml: body });
}

function bindPublicPageEvents(root, ctx, pageKey = '') {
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
  if (pageKey === 'partners') {
    const email = APP_CONFIG.supportEmail || 'billcraftapp@gmail.com';
    root.querySelectorAll('[data-partner-tab]').forEach((btn) =>
      btn.addEventListener('click', () => {
        activePartnerDemo = btn.dataset.partnerTab || 'invoice';
        ctx.rerender();
      }),
    );
    const trackPartnerMail = (source) => trackEvent('contact_email_clicked', { source });
    root.querySelector('#partner-direct-mail')?.addEventListener('click', () => trackPartnerMail('partners_direct'));
    root.querySelector('#partner-open-mail')?.addEventListener('click', () => trackPartnerMail('partners_button'));
    root.querySelector('#partner-copy-email')?.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(email);
        ctx.toast?.(`Copied ${email}!`, 'success');
      } catch {
        ctx.toast?.(`Email: ${email}`, 'info');
      }
    });

    const syncPartnerDraft = (form) => {
      partnerDraft = {
        orgName: form.orgName.value,
        contactName: form.contactName.value,
        orgType: form.orgType.value,
        interest: form.interest.value,
        replyEmail: form.replyEmail.value,
        message: form.message.value,
      };
    };

    root.querySelector('#bc-partner-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      syncPartnerDraft(e.target);
      const check = validatePartnerEnquiryInput(partnerDraft);
      partnerErrors = check.errors;
      partnerWarning = check.warning;
      if (!check.ok) {
        partnerPrepared = null;
        ctx.rerender();
        return;
      }
      partnerPrepared = buildPartnerEnquiryMailto(check.clean);
      trackEvent('partner_enquiry_prepared', { org_type: check.clean.orgType });
      ctx.toast?.('Partnership email draft prepared! Click "Open Email App" and press Send.', 'success');
      ctx.rerender();
    });

    root.querySelector('#pt-launch-mailto')?.addEventListener('click', () => {
      trackPartnerMail('partners_draft');
    });

    root.querySelector('#pt-copy-draft')?.addEventListener('click', async () => {
      if (!partnerPrepared) return;
      const fullText = `To: ${partnerPrepared.recipient}\nSubject: ${partnerPrepared.subject}\n\n${partnerPrepared.body}`;
      try {
        await navigator.clipboard.writeText(fullText);
        ctx.toast?.('Formatted partnership draft copied!', 'success');
      } catch {
        ctx.toast?.('Open "Preview draft content" to copy manually.', 'info');
      }
    });
  }
}

Object.defineProperty(__exp, "renderProductPage", { get: () => renderProductPage, enumerable: true });
Object.defineProperty(__exp, "renderSolutionsPage", { get: () => renderSolutionsPage, enumerable: true });
Object.defineProperty(__exp, "renderLearnHubPage", { get: () => renderLearnHubPage, enumerable: true });
Object.defineProperty(__exp, "renderArticlePage", { get: () => renderArticlePage, enumerable: true });
Object.defineProperty(__exp, "renderAboutPage", { get: () => renderAboutPage, enumerable: true });
Object.defineProperty(__exp, "renderPrivacyPage", { get: () => renderPrivacyPage, enumerable: true });
Object.defineProperty(__exp, "renderTermsPage", { get: () => renderTermsPage, enumerable: true });
Object.defineProperty(__exp, "renderSnapshotPage", { get: () => renderSnapshotPage, enumerable: true });
Object.defineProperty(__exp, "renderContactPage", { get: () => renderContactPage, enumerable: true });
Object.defineProperty(__exp, "renderReferralPage", { get: () => renderReferralPage, enumerable: true });
Object.defineProperty(__exp, "renderPartnersPage", { get: () => renderPartnersPage, enumerable: true });
Object.defineProperty(__exp, "bindPublicPageEvents", { get: () => bindPublicPageEvents, enumerable: true });

  };
  __mods["src/lib/feedback.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const FEEDBACK_CATEGORIES = [
  'General Feedback',
  'Report a Bug',
  'Suggest a Feature',
  'Report an Incorrect Calculation',
  'Report a Usability Problem',
];

const FEEDBACK_PAGES = [
  'Landing Page / Website',
  'Invoice & Document Builder',
  'GST Calculator / GSTIN Validator',
  'GSTR-1 JSON / GSTR-3B Report',
  'Quotation / Credit / Debit Note',
  'UPI QR Generator / ?pay= Link',
  'Inventory & Products',
  'Payments & Bank CSV Match',
  'Customers / Suppliers',
  'Sign In / Account / Cloud Sync',
  'Mobile Layout / Navigation',
  'Other',
];

const DEVICE_CATEGORIES = [
  'Desktop / Laptop (Windows)',
  'Desktop / Laptop (Mac)',
  'Desktop / Laptop (Linux / ChromeOS)',
  'Android Phone / Tablet',
  'iPhone / iPad',
  'Other',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SENSITIVE_PATTERNS = [
  /\?pay=[A-Za-z0-9\-_]{24,}/i,
  /\b(?:password|passwd|api[_-]?key|access[_-]?token|secret[_-]?key)\s*[:=]\s*\S+/i,
  /\bAIza[0-9A-Za-z\-_]{20,}/,
];

function detectSensitiveFeedbackWarning(message = '') {
  const txt = String(message || '');
  for (const re of SENSITIVE_PATTERNS) {
    if (re.test(txt)) {
      return 'Your message appears to include a password, token, API key, or payment link. Please remove sensitive details before opening your email app.';
    }
  }
  return '';
}

function validateFeedbackInput({ category, message, replyEmail = '' }) {
  const errors = {};
  const cleanCat = FEEDBACK_CATEGORIES.includes(category) ? category : '';
  const cleanMsg = String(message || '').trim();
  const cleanReply = String(replyEmail || '').trim();

  if (!cleanCat) errors.category = 'Please choose a feedback category.';
  if (cleanMsg.length < 10) errors.message = 'Please describe your feedback in at least 10 characters.';
  else if (cleanMsg.length > 2000) errors.message = 'Please keep your message under 2,000 characters.';
  if (cleanReply && !EMAIL_RE.test(cleanReply)) {
    errors.replyEmail = 'Please enter a valid reply email address, or leave it blank.';
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    warning: detectSensitiveFeedbackWarning(cleanMsg),
    clean: {
      category: cleanCat || FEEDBACK_CATEGORIES[0],
      message: cleanMsg,
      replyEmail: cleanReply,
    },
  };
}

function buildFeedbackMailto({
  category = 'General Feedback',
  message = '',
  page = '',
  device = '',
  replyEmail = '',
} = {}) {
  const recipient = APP_CONFIG.supportEmail || 'billcraftapp@gmail.com';
  const safeCat = FEEDBACK_CATEGORIES.includes(category) ? category : 'General Feedback';
  const subject = `[BillCraft Feedback] ${safeCat}`;

  const lines = [
    `Category: ${safeCat}`,
    page ? `Feature / Page: ${String(page).trim().slice(0, 80)}` : null,
    device ? `Device / Browser Category: ${String(device).trim().slice(0, 80)}` : null,
    replyEmail ? `Optional Reply Email: ${String(replyEmail).trim().slice(0, 120)}` : null,
    '',
    'Message:',
    String(message || '').trim().slice(0, 2000),
    '',
    '---',
    'Reminder: Please do not attach complete invoices, passwords, tokens, or sensitive financial records.',
  ].filter((line) => line !== null);

  const body = lines.join('\n');
  const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return { recipient, subject, body, mailtoUrl };
}

Object.defineProperty(__exp, "detectSensitiveFeedbackWarning", { get: () => detectSensitiveFeedbackWarning, enumerable: true });
Object.defineProperty(__exp, "validateFeedbackInput", { get: () => validateFeedbackInput, enumerable: true });
Object.defineProperty(__exp, "buildFeedbackMailto", { get: () => buildFeedbackMailto, enumerable: true });
Object.defineProperty(__exp, "FEEDBACK_CATEGORIES", { get: () => FEEDBACK_CATEGORIES, enumerable: true });
Object.defineProperty(__exp, "FEEDBACK_PAGES", { get: () => FEEDBACK_PAGES, enumerable: true });
Object.defineProperty(__exp, "DEVICE_CATEGORIES", { get: () => DEVICE_CATEGORIES, enumerable: true });

  };
  __mods["src/lib/partners.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { detectSensitiveFeedbackWarning } = __req("src/lib/feedback.js");
const PARTNER_ORG_TYPES = [
  'Chartered Accountant / Accounting Firm',
  'Startup Incubator / Accelerator',
  'Coworking Space / Business Community',
  'MSME / Trade Association',
  'Educator / Business Advisor',
  'Other Organization',
];

const PARTNER_INTEREST_AREAS = [
  'Independent Tool Evaluation & Client Recommendation',
  'Guided Pilot / Cohort Onboarding Feedback',
  'Co-Educational Guides / GST Checklists',
  'Product & GST Calculation Review',
  'General Partnership Enquiry',
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validatePartnerEnquiryInput({
  orgName = '',
  contactName = '',
  orgType = '',
  interest = '',
  replyEmail = '',
  message = '',
} = {}) {
  const errors = {};
  const cleanOrg = String(orgName || '').trim();
  const cleanName = String(contactName || '').trim();
  const cleanType = PARTNER_ORG_TYPES.includes(orgType) ? orgType : '';
  const cleanInterest = PARTNER_INTEREST_AREAS.includes(interest) ? interest : '';
  const cleanReply = String(replyEmail || '').trim();
  const cleanMsg = String(message || '').trim();

  if (cleanOrg.length < 2) errors.orgName = 'Please enter your firm or organization name.';
  else if (cleanOrg.length > 120) errors.orgName = 'Please keep the organization name under 120 characters.';
  if (cleanName.length < 2) errors.contactName = 'Please enter your name.';
  else if (cleanName.length > 100) errors.contactName = 'Please keep your name under 100 characters.';
  if (!cleanType) errors.orgType = 'Please choose an organization type.';
  if (!cleanInterest) errors.interest = 'Please choose a collaboration area.';
  if (cleanReply && !EMAIL_RE.test(cleanReply)) {
    errors.replyEmail = 'Please enter a valid reply email address, or leave it blank.';
  }
  if (cleanMsg.length < 15) errors.message = 'Please describe your enquiry in at least 15 characters.';
  else if (cleanMsg.length > 2000) errors.message = 'Please keep your message under 2,000 characters.';

  return {
    ok: Object.keys(errors).length === 0,
    errors,
    warning: detectSensitiveFeedbackWarning(cleanMsg),
    clean: {
      orgName: cleanOrg,
      contactName: cleanName,
      orgType: cleanType || PARTNER_ORG_TYPES[0],
      interest: cleanInterest || PARTNER_INTEREST_AREAS[0],
      replyEmail: cleanReply,
      message: cleanMsg,
    },
  };
}

function buildPartnerEnquiryMailto({
  orgName = '',
  contactName = '',
  orgType = PARTNER_ORG_TYPES[0],
  interest = PARTNER_INTEREST_AREAS[0],
  replyEmail = '',
  message = '',
} = {}) {
  const recipient = APP_CONFIG.supportEmail || 'billcraftapp@gmail.com';
  const safeType = PARTNER_ORG_TYPES.includes(orgType) ? orgType : PARTNER_ORG_TYPES[0];
  const safeInterest = PARTNER_INTEREST_AREAS.includes(interest) ? interest : PARTNER_INTEREST_AREAS[0];
  const safeOrg = String(orgName || '').trim().slice(0, 120);
  const safeName = String(contactName || '').trim().slice(0, 100);
  const safeReply = String(replyEmail || '').trim().slice(0, 120);
  const safeMsg = String(message || '').trim().slice(0, 2000);

  const subject = `[BillCraft Partnership] ${safeType}${safeOrg ? ` — ${safeOrg}` : ''}`;

  const lines = [
    `Organization: ${safeOrg || '(not provided)'}`,
    `Contact Name: ${safeName || '(not provided)'}`,
    `Organization Type: ${safeType}`,
    `Collaboration Focus: ${safeInterest}`,
    safeReply ? `Reply Email: ${safeReply}` : null,
    '',
    'Enquiry Details:',
    safeMsg,
    '',
    '---',
    'Sent via BillCraft Partners page (https://cyphernest-coder.github.io/BillCraft/partners/).',
    'Reminder: Please do not attach client invoices, GSTIN lists, passwords, or sensitive financial records.',
  ].filter((line) => line !== null);

  const body = lines.join('\n');
  const mailtoUrl = `mailto:${recipient}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return { recipient, subject, body, mailtoUrl };
}

Object.defineProperty(__exp, "validatePartnerEnquiryInput", { get: () => validatePartnerEnquiryInput, enumerable: true });
Object.defineProperty(__exp, "buildPartnerEnquiryMailto", { get: () => buildPartnerEnquiryMailto, enumerable: true });
Object.defineProperty(__exp, "PARTNER_ORG_TYPES", { get: () => PARTNER_ORG_TYPES, enumerable: true });
Object.defineProperty(__exp, "PARTNER_INTEREST_AREAS", { get: () => PARTNER_INTEREST_AREAS, enumerable: true });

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
          accentColor: st.business.accentColor || '#2563eb',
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
      const rec = ctx.getState().recurring.find((r) => r.id === btn.dataset.id);
      if (!rec) return;
      ctx.confirm(`Delete retainer "${rec.title}"?`, 'Previously generated invoices stay intact.', () => {
        ctx.updateState((st) => {
          st.recurring = st.recurring.filter((r) => r.id !== rec.id);
        });
        ctx.toast('Retainer removed.', 'info');
      });
    });
  });
}

Object.defineProperty(__exp, "renderRecurringView", { get: () => renderRecurringView, enumerable: true });
Object.defineProperty(__exp, "bindRecurringEvents", { get: () => bindRecurringEvents, enumerable: true });

  };
  __mods["src/views/reports.js"] = function(__exp, __req) {
const { buildCsv, computeDocumentTotals, daysUntil, esc, formatMoney, getEffectiveStatus, round2, todayIso } = __req("src/lib/format.js");
const { downloadFile } = __req("src/lib/exports.js");
const { icon } = __req("src/lib/icons.js");
const { getClientById } = __req("src/lib/store.js");
let activeTab = 'pnl'; // 'pnl' | 'aging' | 'customers' | 'products' | 'forecast'

function renderReportsView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const invoices = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
  const creditNotes = state.documents.filter((d) => d.type === 'credit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
  const debitNotes = state.documents.filter((d) => d.type === 'debit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
  const expenses = (state.expenses || []).filter((e) => (e.currency || cur) === cur);
  const purchases = (state.purchases || []).filter((p) => (p.currency || cur) === cur);

  const billedGross = round2(invoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0));
  const cnTotal = round2(creditNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0));
  const dnTotal = round2(debitNotes.reduce((s, d) => s + computeDocumentTotals(d).total, 0));
  const netSales = round2(billedGross - cnTotal + dnTotal);
  const netCash = round2(invoices.reduce((s, d) => s + computeDocumentTotals(d).netCashPaid, 0));
  const tdsTotal = round2(invoices.reduce((s, d) => s + computeDocumentTotals(d).tdsTotal, 0));
  const expTotal = round2(expenses.reduce((s, e) => s + Number(e.amount || 0), 0));
  const purTotal = round2(purchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const cashProfit = round2(netCash - expTotal - purTotal);
  const accrualProfit = round2(netSales - expTotal - purTotal);

  // Aging buckets
  const buckets = { current: 0, d30: 0, d60: 0, d60plus: 0 };
  const unpaidList = [];
  for (const d of invoices) {
    const t = computeDocumentTotals(d);
    const st = getEffectiveStatus(d);
    if (t.balanceDue <= 0.01 || st === 'draft') continue;
    const overdueDays = Math.max(0, -daysUntil(d.dueDate, todayIso()));
    if (overdueDays === 0) buckets.current = round2(buckets.current + t.balanceDue);
    else if (overdueDays <= 30) buckets.d30 = round2(buckets.d30 + t.balanceDue);
    else if (overdueDays <= 60) buckets.d60 = round2(buckets.d60 + t.balanceDue);
    else buckets.d60plus = round2(buckets.d60plus + t.balanceDue);
    unpaidList.push({ doc: d, client: getClientById(d.clientId)?.name || '—', bal: t.balanceDue, overdueDays });
  }
  unpaidList.sort((a, b) => b.overdueDays - a.overdueDays);

  // Customer performance
  const custMap = new Map();
  for (const d of invoices) {
    const name = getClientById(d.clientId)?.name || d.clientSnapshot?.name || 'Unassigned';
    const t = computeDocumentTotals(d);
    const prev = custMap.get(name) || { count: 0, billed: 0, paid: 0, due: 0 };
    prev.count++;
    prev.billed = round2(prev.billed + t.total);
    prev.paid = round2(prev.paid + t.netCashPaid);
    prev.due = round2(prev.due + t.balanceDue);
    custMap.set(name, prev);
  }
  const custRows = [...custMap.entries()].sort((a, b) => b[1].billed - a[1].billed);

  // Product performance
  const prodMap = new Map();
  for (const d of invoices) {
    const t = computeDocumentTotals(d);
    for (const it of t.items) {
      const k = (it.description || 'Untitled Item').trim();
      const prev = prodMap.get(k) || { qty: 0, revenue: 0 };
      prev.qty = round2(prev.qty + Number(it.qty || 0));
      prev.revenue = round2(prev.revenue + Number(it.net || 0));
      prodMap.set(k, prev);
    }
  }
  const prodRows = [...prodMap.entries()].sort((a, b) => b[1].revenue - a[1].revenue);

  // Forecast (estimates clearly labeled)
  const expectedIn = round2(invoices.filter((d) => getEffectiveStatus(d) !== 'draft').reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0));
  const recurringMonthly = round2((state.recurring || []).filter((r) => r.active && (r.currency || cur) === cur).reduce((s, r) => s + Number(r.amount || 0), 0));
  const recurringExpenses = round2(expenses.filter((e) => e.recurring).reduce((s, e) => s + Number(e.amount || 0), 0));
  const estNet30 = round2(expectedIn + recurringMonthly - recurringExpenses);

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Reports & Analytics</h1>
          <p class="bc-page-sub">Live financial reports computed strictly from your local ${esc(cur)} records — P&L, Aging, Top Clients/Items & Cashflow Estimates.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-report-csv">${icon('download', 15)} Export Current CSV</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="print-report">${icon('printer', 15)} Print Report</button>
        </div>
      </div>

      <div class="bc-tabs-row bc-no-print">
        ${[
          ['pnl', 'Profit & Loss'],
          ['aging', `Aging (${unpaidList.length})`],
          ['customers', `Customers (${custRows.length})`],
          ['products', `Products (${prodRows.length})`],
          ['forecast', 'Cashflow Forecast (Est.)'],
        ]
          .map(([k, lbl]) => `<button type="button" class="bc-tab-btn ${activeTab === k ? 'active' : ''}" data-rep-tab="${k}">${esc(lbl)}</button>`)
          .join('')}
      </div>

      ${
        activeTab === 'pnl'
          ? `<div class="bc-kpi-grid">
              <div class="bc-kpi-card"><div class="bc-kpi-label">Net Billed (Accrual)</div><div class="bc-kpi-val">${esc(formatMoney(netSales, cur))}</div><div class="bc-kpi-meta">After CN/DN adjustments</div></div>
              <div class="bc-kpi-card"><div class="bc-kpi-label">Net Cash Collected</div><div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(netCash, cur))}</div><div class="bc-kpi-meta">TDS withheld: ${esc(formatMoney(tdsTotal, cur))}</div></div>
              <div class="bc-kpi-card"><div class="bc-kpi-label">Total Outflows</div><div class="bc-kpi-val">${esc(formatMoney(expTotal + purTotal, cur))}</div><div class="bc-kpi-meta">Exp: ${esc(formatMoney(expTotal, cur))} · Pur: ${esc(formatMoney(purTotal, cur))}</div></div>
              <div class="bc-kpi-card"><div class="bc-kpi-label">Cash Net Profit</div><div class="bc-kpi-val ${cashProfit < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(cashProfit, cur))}</div><div class="bc-kpi-meta">Accrual: ${esc(formatMoney(accrualProfit, cur))}</div></div>
            </div>
            <div class="bc-card">
              <h3>Profit & Loss Statement (${esc(cur)})</h3>
              <div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Line Item</th><th class="bc-num">Amount</th></tr></thead>
                  <tbody>
                    <tr><td>Gross Invoiced Sales (${invoices.length} invoices)</td><td class="bc-num">${esc(formatMoney(billedGross, cur))}</td></tr>
                    <tr><td>Less: Credit Notes (${creditNotes.length})</td><td class="bc-num">−${esc(formatMoney(cnTotal, cur))}</td></tr>
                    <tr><td>Add: Debit Notes (${debitNotes.length})</td><td class="bc-num">+${esc(formatMoney(dnTotal, cur))}</td></tr>
                    <tr class="bc-row-total"><td><strong>Net Sales (Accrual Revenue)</strong></td><td class="bc-num"><strong>${esc(formatMoney(netSales, cur))}</strong></td></tr>
                    <tr><td>Less: Operating Expenses</td><td class="bc-num">−${esc(formatMoney(expTotal, cur))}</td></tr>
                    <tr><td>Less: Supplier Purchases</td><td class="bc-num">−${esc(formatMoney(purTotal, cur))}</td></tr>
                    <tr class="bc-row-total"><td><strong>Estimated Accrual Profit</strong></td><td class="bc-num"><strong>${esc(formatMoney(accrualProfit, cur))}</strong></td></tr>
                    <tr><td><strong>Net Cash Profit (Cash Collected − Outflows)</strong></td><td class="bc-num"><strong class="${cashProfit < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(cashProfit, cur))}</strong></td></tr>
                  </tbody>
                </table>
              </div>
            </div>`
          : activeTab === 'aging'
            ? `<div class="bc-kpi-grid">
                <div class="bc-kpi-card"><div class="bc-kpi-label">Not Yet Due</div><div class="bc-kpi-val">${esc(formatMoney(buckets.current, cur))}</div></div>
                <div class="bc-kpi-card"><div class="bc-kpi-label">1–30 Days Overdue</div><div class="bc-kpi-val">${esc(formatMoney(buckets.d30, cur))}</div></div>
                <div class="bc-kpi-card"><div class="bc-kpi-label">31–60 Days Overdue</div><div class="bc-kpi-val bc-kpi-danger">${esc(formatMoney(buckets.d60, cur))}</div></div>
                <div class="bc-kpi-card"><div class="bc-kpi-label">60+ Days Overdue</div><div class="bc-kpi-val bc-kpi-danger">${esc(formatMoney(buckets.d60plus, cur))}</div></div>
              </div>
              <div class="bc-card">
                <h3>Outstanding Invoices by Age</h3>
                ${unpaidList.length ? `<div class="bc-table-wrap"><table class="bc-table"><thead><tr><th>Invoice #</th><th>Client</th><th>Due Date</th><th class="bc-num">Days Overdue</th><th class="bc-num">Balance</th></tr></thead><tbody>${unpaidList.map((u) => `<tr><td><a href="#/builder?id=${encodeURIComponent(u.doc.id)}" class="bc-row-link">${esc(u.doc.number)}</a></td><td>${esc(u.client)}</td><td>${esc(u.doc.dueDate)}</td><td class="bc-num">${u.overdueDays > 0 ? `<span class="bc-badge bc-badge-overdue">${u.overdueDays}d</span>` : 'Current'}</td><td class="bc-num"><strong>${esc(formatMoney(u.bal, cur))}</strong></td></tr>`).join('')}</tbody></table></div>` : `<div class="bc-empty"><p>All issued invoices are fully settled!</p></div>`}
              </div>`
            : activeTab === 'customers'
              ? `<div class="bc-card"><h3>Customer Revenue & Balances</h3>${custRows.length ? `<div class="bc-table-wrap"><table class="bc-table"><thead><tr><th>Customer</th><th class="bc-num">Invoices</th><th class="bc-num">Billed</th><th class="bc-num">Cash Paid</th><th class="bc-num">Balance Due</th></tr></thead><tbody>${custRows.map(([n, v]) => `<tr><td><strong>${esc(n)}</strong></td><td class="bc-num">${v.count}</td><td class="bc-num">${esc(formatMoney(v.billed, cur))}</td><td class="bc-num bc-kpi-pos">${esc(formatMoney(v.paid, cur))}</td><td class="bc-num ${v.due > 0 ? 'bc-kpi-danger' : ''}"><strong>${esc(formatMoney(v.due, cur))}</strong></td></tr>`).join('')}</tbody></table></div>` : `<div class="bc-empty"><p>No customer invoices yet.</p></div>`}</div>`
              : activeTab === 'products'
                ? `<div class="bc-card"><h3>Best-Selling Products & Services</h3>${prodRows.length ? `<div class="bc-table-wrap"><table class="bc-table"><thead><tr><th>Item / Service</th><th class="bc-num">Qty Sold</th><th class="bc-num">Pre-Tax Revenue</th></tr></thead><tbody>${prodRows.map(([n, v]) => `<tr><td><strong>${esc(n)}</strong></td><td class="bc-num">${esc(v.qty)}</td><td class="bc-num"><strong>${esc(formatMoney(v.revenue, cur))}</strong></td></tr>`).join('')}</tbody></table></div>` : `<div class="bc-empty"><p>No invoiced items yet.</p></div>`}</div>`
                : `<div class="bc-card bc-form-stack">
                    <div class="bc-banner-info">${icon('shield', 16)}<span><strong>Estimate Only:</strong> Forecast figures below project potential 30-day cashflow from open receivables and recurring items — they are NOT actual realized accounting results.</span></div>
                    <div class="bc-kpi-grid">
                      <div class="bc-kpi-card"><div class="bc-kpi-label">Expected In (Open AR)</div><div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(expectedIn, cur))}</div><div class="bc-kpi-meta">Sent/partial/overdue balances</div></div>
                      <div class="bc-kpi-card"><div class="bc-kpi-label">Est. Recurring Revenue</div><div class="bc-kpi-val">${esc(formatMoney(recurringMonthly, cur))}</div><div class="bc-kpi-meta">Active retainers</div></div>
                      <div class="bc-kpi-card"><div class="bc-kpi-label">Est. Recurring Expenses</div><div class="bc-kpi-val">${esc(formatMoney(recurringExpenses, cur))}</div><div class="bc-kpi-meta">Expenses flagged recurring</div></div>
                      <div class="bc-kpi-card"><div class="bc-kpi-label">Projected 30-Day Net</div><div class="bc-kpi-val ${estNet30 < 0 ? 'bc-kpi-danger' : 'bc-kpi-pos'}">${esc(formatMoney(estNet30, cur))}</div><div class="bc-kpi-meta">Estimate — not actual</div></div>
                    </div>
                  </div>`
      }
    </div>
  `;
}

function bindReportsEvents(root, ctx) {
  root.querySelectorAll('[data-rep-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      activeTab = b.dataset.repTab;
      ctx.rerender();
    }),
  );
  root.querySelector('[data-action="print-report"]')?.addEventListener('click', () => window.print());
  root.querySelector('[data-action="export-report-csv"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    const cur = s.business.defaultCurrency || 'INR';
    const invoices = s.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur);
    const csv = buildCsv(
      ['Invoice #', 'Date', 'Due Date', 'Client', 'Status', 'Taxable', 'Tax', 'Total', 'Cash Paid', 'TDS', 'Balance'],
      invoices.map((d) => {
        const t = computeDocumentTotals(d);
        return [
          d.number,
          d.issueDate,
          d.dueDate,
          getClientById(d.clientId)?.name || d.clientSnapshot?.name || '',
          getEffectiveStatus(d),
          t.taxableAmount.toFixed(2),
          t.taxTotal.toFixed(2),
          t.total.toFixed(2),
          t.netCashPaid.toFixed(2),
          t.tdsTotal.toFixed(2),
          t.balanceDue.toFixed(2),
        ];
      }),
    );
    downloadFile(`billcraft-report-${cur}-${todayIso()}.csv`, csv, 'text/csv;charset=utf-8');
    ctx.toast(`Exported ${cur} report CSV.`, 'success');
  });
}

Object.defineProperty(__exp, "renderReportsView", { get: () => renderReportsView, enumerable: true });
Object.defineProperty(__exp, "bindReportsEvents", { get: () => bindReportsEvents, enumerable: true });

  };
  __mods["src/views/settings.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getCurrentUser, deleteCurrentAccount, isEmailJsConfigured, isFirebaseConfigured, refreshEmailVerification, sendVerificationEmail, sendWelcomeEmail, signOut, updateCurrentUserProfile } = __req("src/lib/auth.js");
const { downloadFile } = __req("src/lib/exports.js");
const { esc, formatDate, safeUrl } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { COMMON_SAC_CODES, INDIAN_STATES, getStateByCode, validateGstin } = __req("src/lib/india.js");
const { clearAllData, createBusinessWorkspace, deleteAllUserData, exportCorruptQuarantine, exportJsonBackup, getActiveBusinessId, getAutoSnapshotMeta, getStorageUsageInfo, hasCorruptQuarantine, importJsonBackup, listBusinesses, logAudit, parseBackupJson, restoreAutoSnapshot, saveAutoSnapshot, switchBusinessWorkspace } = __req("src/lib/store.js");
const { canUseCloudSync, deleteAllCloudWorkspaces, FIRESTORE_RULES_SNIPPET, getSyncStatus, isAutoSyncEnabled, pullWorkspaceFromCloud, pushWorkspaceToCloud, setAutoSyncEnabled, syncWorkspaceSmart } = __req("src/lib/cloud_sync.js");
const { INVOICE_TEMPLATES, PRINT_FORMATS } = __req("src/lib/templates.js");
const { resetWizard } = __req("src/views/wizard.js");
function renderSettingsView(state) {
  const b = state.business;
  const user = getCurrentUser();
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);
  const gstCheck = validateGstin(b.taxId);
  const businesses = listBusinesses();
  const activeBizId = getActiveBusinessId();
  const recentAudit = (state.auditLog || []).slice(0, 15);
  const snapMeta = getAutoSnapshotMeta();
  const storageInfo = getStorageUsageInfo();
  const storageKb = Math.max(1, Math.round((storageInfo.usedBytes || 0) / 1024));
  const hasQuarantine = hasCorruptQuarantine();

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Settings</h1>
          <p class="bc-page-sub">Manage company profile, GSTIN, FY numbering series, multi-business workspaces, v2.0 backups, and audit history.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="rerun-wizard">${icon('wand', 15)} Open Setup Wizard</button>
        </div>
      </div>

      <div class="bc-settings-grid">
        <form class="bc-card bc-form-stack" id="business-settings-form">
          <h3>Company & GST Profile</h3>
          <div class="bc-logo-uploader">
            <div class="bc-logo-preview">${logoSrc ? `<img src="${logoSrc}" alt="Logo preview">` : icon('logo', 42)}</div>
            <div>
              <strong>Company Logo</strong>
              <p class="bc-text-xs bc-text-muted">PNG/JPG/WEBP under 300 KB. Free on all A4/A5 PDFs.</p>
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
          <h3>Document Numbering Series (FY / Year)</h3>
          <div class="bc-field-row">
            <label class="bc-field"><span>Numbering Format</span>
              <select name="numberingStyle" class="bc-input">
                <option value="fy" ${(b.numberingStyle || 'fy') === 'fy' ? 'selected' : ''}>Indian FY (e.g. INV/26-27/001)</option>
                <option value="year" ${b.numberingStyle === 'year' ? 'selected' : ''}>Calendar Year (e.g. INV-2026-001)</option>
              </select>
            </label>
            <label class="bc-field"><span>Invoice Prefix / Next #</span>
              <div class="bc-inline-group">
                <input type="text" name="invoicePrefix" class="bc-input" value="${esc(b.invoicePrefix)}" />
                <input type="number" min="1" name="nextInvoiceSeq" class="bc-input" style="max-width:86px;" value="${esc(b.nextInvoiceSeq)}" />
              </div>
            </label>
            <label class="bc-field"><span>Proforma Prefix</span><input type="text" name="proformaPrefix" class="bc-input" value="${esc(b.proformaPrefix || 'PI')}" /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Quote Prefix</span><input type="text" name="quotePrefix" class="bc-input" value="${esc(b.quotePrefix || 'QT')}" /></label>
            <label class="bc-field"><span>Credit Note Prefix</span><input type="text" name="creditNotePrefix" class="bc-input" value="${esc(b.creditNotePrefix || 'CN')}" /></label>
            <label class="bc-field"><span>Debit Note Prefix</span><input type="text" name="debitNotePrefix" class="bc-input" value="${esc(b.debitNotePrefix || 'DN')}" /></label>
            <label class="bc-field"><span>Challan Prefix</span><input type="text" name="challanPrefix" class="bc-input" value="${esc(b.challanPrefix || 'DC')}" /></label>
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
            <label class="bc-field"><span>Default SAC/HSN</span>
              <input type="text" list="set-sac-list" name="defaultHsn" class="bc-input" value="${esc(b.defaultHsn || '998314')}" />
              <datalist id="set-sac-list">${COMMON_SAC_CODES.map((c) => `<option value="${c.code}">${esc(c.label)}</option>`).join('')}</datalist>
            </label>
            <label class="bc-field"><span>Due Days</span><input type="number" min="0" name="defaultTermsDays" class="bc-input" value="${esc(b.defaultTermsDays)}" /></label>
            <label class="bc-field"><span>Default Invoice Style</span>
              <select name="template" class="bc-input">${INVOICE_TEMPLATES.map((tpl) => `<option value="${tpl.id}" ${(b.template || 'studio') === tpl.id ? 'selected' : ''}>${esc(tpl.name)}</option>`).join('')}</select>
            </label>
            <label class="bc-field"><span>Print Format</span>
              <select name="printFormat" class="bc-input">${PRINT_FORMATS.map((pf) => `<option value="${pf.id}" ${(b.printFormat || 'a4') === pf.id ? 'selected' : ''}>${esc(pf.name)}</option>`).join('')}</select>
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
            <h3>${icon('building', 17)} Multi-Business Workspaces</h3>
            <p class="bc-text-xs bc-text-muted" style="margin:0;">Run separate brands/entities with completely isolated clients, GSTINs, invoices & reports.</p>
            <div class="bc-biz-list">
              ${businesses
                .map(
                  (biz) => `<button type="button" class="bc-biz-row ${biz.id === activeBizId ? 'active' : ''}" data-switch-biz="${esc(biz.id)}">
                    <span><strong>${esc(biz.name)}</strong></span>
                    <span class="bc-badge ${biz.id === activeBizId ? 'bc-badge-paid' : 'bc-badge-neutral'}">${biz.id === activeBizId ? 'Active' : 'Switch'}</span>
                  </button>`,
                )
                .join('')}
            </div>
            <form id="new-biz-form" class="bc-inline-group">
              <input type="text" name="bizName" class="bc-input" placeholder="New business name..." required />
              <button type="submit" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('plus', 13)} Create</button>
            </form>
          </div>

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
            <h3>${icon('database', 17)} Cloud Sync (Firebase Firestore)</h3>
            ${
              canUseCloudSync()
                ? `<div class="bc-plan-pill-box">
                    <span>Status:</span>
                    <span class="bc-badge ${getSyncStatus().state === 'synced' ? 'bc-badge-paid' : getSyncStatus().state === 'error' ? 'bc-badge-overdue' : 'bc-badge-neutral'}">${esc(getSyncStatus().message)}</span>
                  </div>
                  <p class="bc-text-xs bc-text-muted" style="margin:0;">Last cloud sync: <strong>${state.lastCloudSyncAt ? esc(state.lastCloudSyncAt.slice(0, 16).replace('T', ' ')) : 'Not synced yet'}</strong>. Syncs your active business privately under <code>users/{uid}/workspaces</code> (see <code>CLOUD_SYNC_SETUP.md</code>).</p>
                  <label class="bc-check"><input type="checkbox" id="cloud-autosync-toggle" ${isAutoSyncEnabled() ? 'checked' : ''} /><span>Auto-sync changes across devices</span></label>
                  <div class="bc-btn-stack">
                    <button type="button" class="bc-btn bc-btn-primary bc-btn-block" id="cloud-sync-smart">${icon('repeat', 14)} Sync Now (Smart Push / Pull)</button>
                    <div class="bc-inline-group">
                      <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" style="flex:1;" id="cloud-push-btn">${icon('upload', 13)} Push → Cloud</button>
                      <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" style="flex:1;" id="cloud-pull-btn">${icon('download', 13)} Pull ← Cloud</button>
                    </div>
                    <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm bc-btn-block" id="cloud-copy-rules">${icon('copy', 13)} Copy Firestore Security Rules</button>
                  </div>`
                : `<p class="bc-text-xs bc-text-muted" style="margin:0;">Sign in with <strong>Google</strong> or <strong>Cloud Email/Password</strong> to enable free cross-device sync via Firebase Cloud Firestore (see <code>CLOUD_SYNC_SETUP.md</code>). Your data remains safely stored locally.</p>`
            }
          </div>

          <div class="bc-card bc-form-stack">
            <h3>${icon('shield', 17)} Backup &amp; Restore (Schema v2.0)</h3>
            <p class="bc-text-xs bc-text-muted" style="margin:0;">
              Last backup: <strong>${state.lastBackupAt ? esc(formatDate(state.lastBackupAt.slice(0, 10))) : 'Never'}</strong> ·
              Storage used: <strong>~${storageKb} KB</strong><br />
              Local safety snapshot: <strong>${snapMeta ? `${esc(formatDate(snapMeta.savedAt.slice(0, 10)))} (${snapMeta.docs} docs)` : 'None yet'}</strong>
            </p>
            ${
              hasQuarantine
                ? `<div class="bc-alert" style="padding:8px 10px;border-radius:8px;background:#fef2f2;border:1px solid #fecaca;color:#991b1b;font-size:12px;">
                    <strong>Recovery copy available:</strong> Earlier unreadable browser data was quarantined safely.
                    <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="export-quarantine-btn" style="margin-top:6px;">Download Raw Copy</button>
                  </div>`
                : ''
            }
            <div class="bc-btn-stack">
              <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" data-action="backup-json">${icon('download', 15)} Export Full Backup (.json)</button>
              <label class="bc-btn bc-btn-secondary bc-btn-block">${icon('upload', 15)} Import / Restore Backup<input type="file" id="restore-file-input" accept="application/json,.json" hidden /></label>
              <button type="button" class="bc-btn bc-btn-ghost bc-btn-sm bc-btn-block" id="save-snapshot-btn">${icon('shield', 14)} Save Local Safety Snapshot</button>
              ${snapMeta ? `<button type="button" class="bc-btn bc-btn-ghost bc-btn-sm bc-btn-block" id="restore-snapshot-btn">${icon('history', 14)} Restore Last Safety Snapshot</button>` : ''}
              <button type="button" class="bc-btn bc-btn-danger-outline bc-btn-block" data-action="clear-all">${icon('trash', 15)} Clear Profile Data</button>
            </div>
            <div style="margin-top:8px;padding-top:14px;border-top:1px solid rgba(220,38,38,0.28);display:flex;flex-direction:column;gap:8px;">
              <strong style="font-size:13px;color:var(--bc-danger-text, #dc2626);display:flex;align-items:center;gap:6px;">${icon('alert', 14)} Danger Zone — Delete Account</strong>
              <p class="bc-text-xs bc-text-muted" style="margin:0;">Permanently delete your login account, all business workspaces, invoices, clients, inventory, and synced cloud data.</p>
              <button type="button" class="bc-btn bc-btn-danger bc-btn-block" id="settings-delete-account-btn">${icon('trash', 15)} Delete Account &amp; All Data</button>
            </div>
          </div>

          <div class="bc-card bc-form-stack">
            <h3>${icon('history', 17)} Recent Audit Log</h3>
            ${
              recentAudit.length
                ? `<div class="bc-audit-list">
                    ${recentAudit
                      .map(
                        (a) => `<div class="bc-audit-row">
                          <strong>${esc(a.action)}</strong>
                          <span class="bc-text-xs bc-text-muted">${esc(a.detail)} · ${esc(String(a.at || '').slice(0, 10))}</span>
                        </div>`,
                      )
                      .join('')}
                  </div>`
                : `<p class="bc-text-xs bc-text-muted" style="margin:0;">Actions you take (create invoice, record payment, export backup) appear here.</p>`
            }
          </div>
        </div>
      </div>
    </div>
  `;
}

function openRestoreChoiceModal(jsonText, parsed, ctx) {
  const host = document.getElementById('modal-host');
  const integrityBadge =
    parsed.integrityStatus === 'verified'
      ? `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#ecfdf5;color:#065f46;font-size:11px;font-weight:600;">Integrity verified</span>`
      : parsed.integrityStatus === 'mismatch'
        ? `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#fef2f2;color:#991b1b;font-size:11px;font-weight:600;">Checksum mismatch</span>`
        : `<span style="display:inline-block;padding:2px 8px;border-radius:999px;background:#f1f5f9;color:#475569;font-size:11px;font-weight:600;">Legacy format (no checksum)</span>`;
  const warningsHtml =
    parsed.warnings && parsed.warnings.length
      ? `<div style="padding:10px 12px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;color:#92400e;font-size:12px;line-height:1.5;">
          ${parsed.warnings.map((w) => `<div>• ${esc(w)}</div>`).join('')}
        </div>`
      : '';
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Restore Backup">
        <div class="bc-modal-head">
          <h2 class="bc-modal-title">Restore Backup (v${esc(parsed.version)})</h2>
          <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
        </div>
        <div class="bc-modal-body bc-form-stack">
          <div>${integrityBadge}</div>
          <p class="bc-text-sm bc-text-muted" style="margin:0;">
            Found <strong>${parsed.data.documents.length}</strong> documents, <strong>${parsed.data.clients.length}</strong> clients, <strong>${parsed.data.catalog.length}</strong> catalog items, <strong>${parsed.data.expenses.length}</strong> expenses.
            ${parsed.exportedAt ? `<br>Exported: ${esc(parsed.exportedAt.slice(0, 10))}` : ''}
          </p>
          ${warningsHtml}
          <button type="button" class="bc-btn bc-btn-primary bc-btn-block" id="restore-merge-btn">${icon('layers', 15)} Merge with Existing Data (Safe)</button>
          <button type="button" class="bc-btn bc-btn-danger-outline bc-btn-block" id="restore-overwrite-btn">${icon('upload', 15)} Overwrite Workspace</button>
          <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" data-modal-close>Cancel</button>
        </div>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) =>
    el.addEventListener('click', (e) => {
      if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
    }),
  );
  host.querySelector('#restore-merge-btn')?.addEventListener('click', () => {
    try {
      const msg = importJsonBackup(jsonText, 'merge');
      host.innerHTML = '';
      ctx.toast(msg, 'success');
    } catch (err) {
      ctx.toast(err.message || 'Merge failed.', 'warning');
    }
  });
  host.querySelector('#restore-overwrite-btn')?.addEventListener('click', () => {
    ctx.confirm(
      'Overwrite current workspace?',
      'A local safety snapshot of your current data will be saved automatically first. Existing records not in the backup will be replaced.',
      () => {
        try {
          const msg = importJsonBackup(jsonText, 'overwrite');
          host.innerHTML = '';
          ctx.toast(msg, 'success');
        } catch (err) {
          ctx.toast(err.message || 'Restore failed.', 'warning');
        }
      },
    );
  });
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
    const rawTaxId = f.taxId.value.trim().toUpperCase();
    const taxMode = f.defaultTaxMode.value;
    if (rawTaxId && (taxMode === 'gst_intra' || taxMode === 'gst_inter')) {
      const check = validateGstin(rawTaxId);
      if (!check.valid) {
        ctx.toast(`Invalid GSTIN: ${check.message}`, 'warning');
        return;
      }
    }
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
      s.business.taxId = rawTaxId;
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
      s.business.numberingStyle = f.numberingStyle?.value === 'year' ? 'year' : 'fy';
      s.business.invoicePrefix = f.invoicePrefix.value.trim() || 'INV';
      s.business.proformaPrefix = f.proformaPrefix?.value.trim() || 'PI';
      s.business.quotePrefix = f.quotePrefix?.value.trim() || 'QT';
      s.business.creditNotePrefix = f.creditNotePrefix?.value.trim() || 'CN';
      s.business.debitNotePrefix = f.debitNotePrefix?.value.trim() || 'DN';
      s.business.challanPrefix = f.challanPrefix?.value.trim() || 'DC';
      s.business.nextInvoiceSeq = Math.max(1, Number(f.nextInvoiceSeq.value) || 1);
      s.business.defaultHsn = f.defaultHsn.value.trim();
      s.business.defaultTermsDays = Math.max(0, Number(f.defaultTermsDays.value) || 14);
      if (f.template?.value) s.business.template = f.template.value;
      if (f.printFormat?.value) s.business.printFormat = f.printFormat.value;
      s.business.signatureText = f.signatureText.value.trim();
      s.business.showHsn = f.showHsn.checked;
      s.onboardingComplete = true;
      s.isDemoData = false;
      logAudit('Updated Settings', s.business.name || 'Business profile');
    });
    ctx.toast('Business & GST settings saved!', 'success');
  });

  root.querySelectorAll('[data-switch-biz]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.switchBiz === getActiveBusinessId()) return;
      switchBusinessWorkspace(btn.dataset.switchBiz);
      ctx.toast('Switched business workspace.', 'success');
    });
  });

  root.querySelector('#new-biz-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = e.target.bizName.value.trim();
    if (!name) return;
    createBusinessWorkspace(name);
    ctx.toast(`Created workspace "${name}".`, 'success');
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
    downloadFile(`billcraft-backup-v2-${new Date().toISOString().slice(0, 10)}.json`, exportJsonBackup(), 'application/json');
    ctx.toast('Full v2.0 backup JSON downloaded.', 'success');
  });

  root.querySelector('#restore-file-input')?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      openRestoreChoiceModal(text, parsed, ctx);
    } catch (err) {
      ctx.toast(err.message || 'Invalid backup JSON file.', 'warning');
    } finally {
      e.target.value = '';
    }
  });

  root.querySelector('#save-snapshot-btn')?.addEventListener('click', () => {
    const ok = saveAutoSnapshot('manual');
    if (ok) {
      ctx.toast('Local safety snapshot saved.', 'success');
      ctx.rerender();
    } else {
      ctx.toast('Could not save snapshot (browser storage may be full).', 'error');
    }
  });

  root.querySelector('#restore-snapshot-btn')?.addEventListener('click', () => {
    ctx.confirm(
      'Restore last local safety snapshot?',
      'Your current workspace will be replaced with the most recent saved safety snapshot.',
      () => {
        try {
          const msg = restoreAutoSnapshot();
          ctx.toast(msg, 'success');
          ctx.rerender();
        } catch (err) {
          ctx.toast(err.message || 'Could not restore safety snapshot.', 'error');
        }
      },
    );
  });

  root.querySelector('#export-quarantine-btn')?.addEventListener('click', () => {
    const raw = exportCorruptQuarantine();
    if (!raw) {
      ctx.toast('No quarantined data found.', 'info');
      return;
    }
    downloadFile(`billcraft-quarantined-recovery-${new Date().toISOString().slice(0, 10)}.json`, raw, 'application/json');
    ctx.toast('Quarantined raw data downloaded.', 'success');
  });

  root.querySelector('#cloud-autosync-toggle')?.addEventListener('change', (e) => {
    setAutoSyncEnabled(e.target.checked);
    ctx.toast(e.target.checked ? 'Auto-sync enabled.' : 'Auto-sync paused (local only).', 'info');
    ctx.rerender();
  });

  root.querySelector('#cloud-sync-smart')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await syncWorkspaceSmart();
    btn.disabled = false;
    ctx.toast(res.message, res.ok ? 'success' : 'warning');
    ctx.rerender();
  });

  root.querySelector('#cloud-push-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await pushWorkspaceToCloud();
    btn.disabled = false;
    ctx.toast(res.message, res.ok ? 'success' : 'warning');
    ctx.rerender();
  });

  root.querySelector('#cloud-pull-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await pullWorkspaceFromCloud();
    btn.disabled = false;
    ctx.toast(res.message, res.ok ? 'success' : 'warning');
    ctx.rerender();
  });

  root.querySelector('#cloud-copy-rules')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(FIRESTORE_RULES_SNIPPET);
      ctx.toast('Firestore security rules copied!', 'success');
    } catch {
      ctx.toast('Copy rules from CLOUD_SYNC_SETUP.md.', 'info');
    }
  });

  root.querySelector('[data-action="clear-all"]')?.addEventListener('click', () => {
    ctx.confirm('Clear all data in this profile?', 'Download a JSON backup first if you want to keep existing records.', () => {
      clearAllData(getCurrentUser());
      resetWizard();
      ctx.toast('Profile workspace cleared.', 'info');
    });
  });

  root.querySelector('#settings-delete-account-btn')?.addEventListener('click', () => {
    openDeleteAccountModal(ctx);
  });
}

function openDeleteAccountModal(ctx) {
  const user = getCurrentUser();
  if (!user?.uid) return;
  const host = document.getElementById('modal-host');
  if (!host) return;
  const isEmailCloud = user.provider === 'firebase_email';
  const isGoogleCloud = user.provider === 'firebase_google';
  const bizList = listBusinesses();

  let errMsg = '';
  let requireReauth = false;
  let confirmedWord = '';

  const draw = () => {
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Delete Account and All Data">
          <div class="bc-modal-head">
            <h2 class="bc-modal-title" style="color:var(--bc-danger-text, #dc2626);">Delete Account &amp; All Data</h2>
            <button type="button" class="bc-icon-btn" data-modal-close aria-label="Close">${icon('x', 18)}</button>
          </div>
          <div class="bc-modal-body bc-form-stack">
            <p class="bc-text-sm" style="margin:0;line-height:1.55;">
              This will <strong>permanently delete</strong> your account (<code>${esc(user.email)}</code>) and erase:
            </p>
            <ul class="bc-text-xs bc-text-muted" style="margin:0;padding-left:18px;line-height:1.6;">
              <li>All <strong>${bizList.length}</strong> local business workspace${bizList.length === 1 ? '' : 's'} (invoices, quotes, clients, stock, expenses, reports)</li>
              ${canUseCloudSync() ? '<li>Synced workspace documents in Firebase Cloud Firestore</li>' : ''}
              <li>Your ${isGoogleCloud ? 'Google-linked' : isEmailCloud ? 'Firebase Email/Password' : 'local'} BillCraft login profile</li>
            </ul>
            ${errMsg ? `<div class="bc-auth-alert ${requireReauth ? 'bc-auth-info' : 'bc-auth-error'}" role="alert">${icon(requireReauth ? 'shield' : 'alert', 14)} <span>${esc(errMsg)}</span></div>` : ''}
            <form id="delete-acct-confirm-form" class="bc-form-stack" style="gap:10px;">
              <label class="bc-field">
                <span>Type <code>DELETE</code> to confirm *</span>
                <input type="text" id="del-confirm-word" class="bc-input" autocomplete="off" placeholder="DELETE" value="${esc(confirmedWord)}" required />
              </label>
              ${
                isEmailCloud && requireReauth
                  ? `<label class="bc-field">
                      <span>Enter your account password *</span>
                      <input type="password" id="del-confirm-pass" class="bc-input" autocomplete="current-password" placeholder="Current password" required />
                    </label>`
                  : isEmailCloud
                    ? `<label class="bc-field">
                        <span>Current password (optional unless prompted)</span>
                        <input type="password" id="del-confirm-pass" class="bc-input" autocomplete="current-password" placeholder="Needed only if session is old" />
                      </label>`
                    : ''
              }
              <div class="bc-modal-foot">
                <button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button>
                <button type="submit" class="bc-btn bc-btn-danger" id="del-confirm-submit">${icon('trash', 14)} ${isGoogleCloud && requireReauth ? 'Confirm with Google & Delete' : 'Permanently Delete'}</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `;

    host.querySelectorAll('[data-modal-close]').forEach((el) =>
      el.addEventListener('click', (e) => {
        if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = '';
      }),
    );

    host.querySelector('#delete-acct-confirm-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      confirmedWord = (host.querySelector('#del-confirm-word')?.value || '').trim();
      if (confirmedWord !== 'DELETE') {
        errMsg = 'Please type DELETE in all caps to confirm.';
        draw();
        return;
      }
      const password = host.querySelector('#del-confirm-pass')?.value || '';
      const submitBtn = host.querySelector('#del-confirm-submit');
      const origHtml = submitBtn?.innerHTML || '';
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
        submitBtn.textContent = isGoogleCloud && requireReauth ? 'Opening Google...' : 'Deleting...';
      }

      const targetUid = user.uid;
      const bizIds = bizList.map((b) => b.id);

      let res;
      try {
        res = await deleteCurrentAccount({
          password,
          reauthGoogle: isGoogleCloud && requireReauth,
          onBeforeDeleteUser: async () => {
            if (canUseCloudSync()) {
              await deleteAllCloudWorkspaces(bizIds);
            }
          },
        });
      } catch (err) {
        res = { ok: false, message: err?.message || 'Could not delete account.' };
      }

      if (!res.ok) {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.classList.remove('is-loading');
          submitBtn.innerHTML = origHtml;
        }
        if (res.needsReauth) requireReauth = true;
        errMsg = res.message || 'Could not delete account.';
        draw();
        return;
      }

      // Firebase / local auth account deleted — now erase all local workspaces
      deleteAllUserData(targetUid);
      resetWizard();
      host.innerHTML = '';
      ctx.toast('Account and all associated data permanently deleted.', 'success');
      window.location.hash = '#/';
      ctx.rerender();
    });
  };
  draw();
}

Object.defineProperty(__exp, "renderSettingsView", { get: () => renderSettingsView, enumerable: true });
Object.defineProperty(__exp, "bindSettingsEvents", { get: () => bindSettingsEvents, enumerable: true });

  };
  __mods["src/views/wizard.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { trackEvent } = __req("src/lib/analytics.js");
const { getCurrentUser } = __req("src/lib/auth.js");
const { buildUpiUri, esc, getIndianFYShort, safeUrl, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { COMMON_SAC_CODES, INDIAN_STATES, getStateByCode, resolveGstMode, validateGstin } = __req("src/lib/india.js");
const { qrSvg } = __req("src/lib/qr.js");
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
  const accent = b.accentColor || '#2563eb';
  const logoSrc = safeUrl(b.logoDataUrl, true);
  const sigSrc = safeUrl(b.signatureDataUrl, true);
  const upiUri = b.upiId ? buildUpiUri({ upiId: b.upiId, payeeName: b.name || 'Your Business', amount: 1000, note: 'Test QR' }) : '';
  const sampleNum =
    b.numberingStyle === 'year'
      ? `${b.invoicePrefix || 'INV'}-${new Date().getFullYear()}-${String(b.nextInvoiceSeq || 1).padStart(3, '0')}`
      : `${b.invoicePrefix || 'INV'}/${getIndianFYShort()}/${String(b.nextInvoiceSeq || 1).padStart(3, '0')}`;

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
            <div style="font-weight:800;font-size:13px;${b.template === 'modern' || b.template === 'executive' ? 'color:#fff;' : ''}">${esc(sampleNum)}</div>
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
        <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" class="bc-input" data-wb="phone" value="${esc(b.phone)}" placeholder="Enter phone number" /></label>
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
                    <input type="text" maxlength="15" class="bc-input bc-mono-input" data-wb="taxId" value="${esc(b.taxId)}" placeholder="15-char GSTIN" style="text-transform:uppercase;" />
                    ${
                      gstCheck.empty
                        ? '<span class="bc-text-xs bc-text-muted">Auto-detects your state & PAN when entered.</span>'
                        : `<span class="bc-text-xs ${gstCheck.valid ? 'bc-accent-text' : 'bc-kpi-danger'}">${esc(gstCheck.message)}</span>`
                    }
                  </label>
                  <label class="bc-field">
                    <span>PAN (auto-filled from GSTIN)</span>
                    <input type="text" maxlength="10" class="bc-input bc-mono-input" data-wb="pan" value="${esc(b.pan)}" placeholder="10-char PAN" style="text-transform:uppercase;" />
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
        <label class="bc-field"><span>Account Number</span><input type="text" class="bc-input" data-wb="bankAccount" value="${esc(b.bankAccount)}" placeholder="Enter account number" /></label>
        <label class="bc-field"><span>IFSC / Routing / SWIFT</span><input type="text" class="bc-input" data-wb="bankIfscOrRouting" value="${esc(b.bankIfscOrRouting)}" placeholder="Enter IFSC / SWIFT code" /></label>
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
        <label class="bc-field"><span>Phone / WhatsApp</span><input type="text" class="bc-input" data-wc="phone" value="${esc(firstClient.phone)}" placeholder="Enter phone number" /></label>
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
        <a href="#/" class="bc-brand"><span class="bc-brand-icon">${icon('logo', 30)}</span><span>Bill<span class="bc-wm-craft">Craft</span></span></a>
        <div class="bc-inline-group">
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
          itemType: 'service',
          name: 'Professional Services',
          description: 'Standard consulting / project work',
          hsn: draftBiz.defaultHsn,
          unit: 'service',
          rate: draftBiz.defaultCurrency === 'INR' ? 10000 : 500,
          taxRate: draftBiz.defaultTaxMode === 'none' ? 0 : Number(draftBiz.defaultTaxRate) || 18,
          currency: draftBiz.defaultCurrency || 'INR',
        });
      }
    });
    trackEvent('onboarding_completed', { source: 'wizard' });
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
  __mods["src/views/suppliers.js"] = function(__exp, __req) {
const { buildCsv, esc, formatDate, formatMoney, round2, todayIso, uid } = __req("src/lib/format.js");
const { downloadFile } = __req("src/lib/exports.js");
const { icon } = __req("src/lib/icons.js");
const { INDIAN_STATES, getStateByCode, validateGstin } = __req("src/lib/india.js");
const { getSupplierById, logAudit } = __req("src/lib/store.js");
let activeTab = 'suppliers'; // 'suppliers' | 'purchases'

function renderSuppliersView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const suppliers = state.suppliers || [];
  const purchases = state.purchases || [];

  const primaryPurchases = purchases.filter((p) => (p.currency || cur) === cur);
  const totalPurchased = round2(primaryPurchases.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
  const totalItc = round2(primaryPurchases.reduce((s, p) => s + Number(p.taxAmount || 0), 0));
  const totalPaid = round2(primaryPurchases.reduce((s, p) => s + Number(p.paidAmount || 0), 0));
  const payable = round2(Math.max(0, totalPurchased - totalPaid));

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Suppliers & Purchases</h1>
          <p class="bc-page-sub">Track vendor GSTINs, inward purchase bills, Input Tax Credit (ITC for GSTR-3B prep), and payables separately from operating expenses.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-purchases-csv">${icon('download', 15)} Export CSV</button>
          <button type="button" class="bc-btn bc-btn-secondary" data-action="add-purchase">${icon('plus', 15)} Purchase Bill</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-supplier">${icon('plus', 15)} Add Supplier</button>
        </div>
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Total Purchases</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalPurchased, cur))}</div>
          <div class="bc-kpi-meta">${purchases.length} bill(s) recorded</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Input GST / ITC</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalItc, cur))}</div>
          <div class="bc-kpi-meta">Synced to GSTR-3B Prep</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Paid to Suppliers</div>
          <div class="bc-kpi-val">${esc(formatMoney(totalPaid, cur))}</div>
          <div class="bc-kpi-meta">Recorded settlements</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Payables Outstanding</div>
          <div class="bc-kpi-val ${payable > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(payable, cur))}</div>
          <div class="bc-kpi-meta">${suppliers.length} supplier profile(s)</div>
        </div>
      </div>

      <div class="bc-tabs-row">
        <button type="button" class="bc-tab-btn ${activeTab === 'suppliers' ? 'active' : ''}" data-sup-tab="suppliers">Suppliers (${suppliers.length})</button>
        <button type="button" class="bc-tab-btn ${activeTab === 'purchases' ? 'active' : ''}" data-sup-tab="purchases">Purchase Bills & ITC (${purchases.length})</button>
      </div>

      ${
        activeTab === 'purchases'
          ? `<div class="bc-card">
              <h3>Purchase Register (${purchases.length})</h3>
              ${
                purchases.length
                  ? `<div class="bc-table-wrap">
                      <table class="bc-table">
                        <thead><tr><th>Date</th><th>Bill #</th><th>Supplier</th><th class="bc-num">Taxable</th><th class="bc-num">Input GST</th><th class="bc-num">Total</th><th class="bc-num">Paid</th><th class="bc-num">Due</th><th class="bc-right">Actions</th></tr></thead>
                        <tbody>
                          ${[...purchases]
                            .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
                            .map((p) => {
                              const sup = getSupplierById(p.supplierId);
                              const due = round2(Math.max(0, Number(p.totalAmount || 0) - Number(p.paidAmount || 0)));
                              return `<tr>
                                <td>${esc(formatDate(p.date))}</td>
                                <td><strong>${esc(p.billNumber || '—')}</strong></td>
                                <td>${esc(sup?.name || p.supplierName || '—')}</td>
                                <td class="bc-num">${esc(formatMoney(p.taxableAmount || 0, cur))}</td>
                                <td class="bc-num bc-kpi-pos">${esc(formatMoney(p.taxAmount || 0, cur))}</td>
                                <td class="bc-num"><strong>${esc(formatMoney(p.totalAmount || 0, cur))}</strong></td>
                                <td class="bc-num">${esc(formatMoney(p.paidAmount || 0, cur))}</td>
                                <td class="bc-num ${due > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(due, cur))}</td>
                                <td class="bc-right">
                                  <div class="bc-row-actions">
                                    ${due > 0 ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Mark Paid" data-action="pay-purchase" data-id="${esc(p.id)}">${icon('checkCircle', 14)}</button>` : ''}
                                    <button type="button" class="bc-icon-btn bc-danger-icon" title="Delete" data-action="delete-purchase" data-id="${esc(p.id)}">${icon('trash', 14)}</button>
                                  </div>
                                </td>
                              </tr>`;
                            })
                            .join('')}
                        </tbody>
                      </table>
                    </div>`
                  : `<div class="bc-empty"><p>No purchase bills yet. Record inward GST bills to automatically populate ITC in GSTR-3B Prep.</p></div>`
              }
            </div>`
          : `<div class="bc-card">
              ${
                suppliers.length
                  ? `<div class="bc-client-grid">
                      ${suppliers
                        .map((sup) => {
                          const bills = purchases.filter((p) => p.supplierId === sup.id);
                          const tot = round2(bills.reduce((s, p) => s + Number(p.totalAmount || 0), 0));
                          const due = round2(bills.reduce((s, p) => s + Math.max(0, Number(p.totalAmount || 0) - Number(p.paidAmount || 0)), 0));
                          return `<div class="bc-card bc-client-card">
                            <div class="bc-client-head">
                              <div class="bc-client-avatar">${icon('truck', 18)}</div>
                              <div class="bc-client-info">
                                <h3>${esc(sup.name)}</h3>
                                <div class="bc-text-xs bc-text-muted">${esc(sup.state || sup.email || 'Supplier')}</div>
                              </div>
                              <div class="bc-row-actions">
                                <button type="button" class="bc-icon-btn" data-action="edit-supplier" data-id="${esc(sup.id)}">${icon('edit', 14)}</button>
                                <button type="button" class="bc-icon-btn bc-danger-icon" data-action="delete-supplier" data-id="${esc(sup.id)}">${icon('trash', 14)}</button>
                              </div>
                            </div>
                            <div class="bc-client-meta">
                              ${sup.taxId ? `<div>${icon('shield', 13)} GSTIN: ${esc(sup.taxId)}</div>` : ''}
                              ${sup.phone ? `<div>${icon('message', 13)} ${esc(sup.phone)}</div>` : ''}
                              ${sup.email ? `<div>${icon('mail', 13)} ${esc(sup.email)}</div>` : ''}
                            </div>
                            <div class="bc-client-stats">
                              <div><span>Purchased</span><strong>${esc(formatMoney(tot, cur))}</strong></div>
                              <div><span>Payable</span><strong class="${due > 0 ? 'bc-kpi-danger' : ''}">${esc(formatMoney(due, cur))}</strong></div>
                              <div><span>Bills</span><strong>${bills.length}</strong></div>
                            </div>
                          </div>`;
                        })
                        .join('')}
                    </div>`
                  : `<div class="bc-empty"><p>No suppliers added yet.</p><button type="button" class="bc-btn bc-btn-primary" data-action="add-supplier">Add First Supplier</button></div>`
              }
            </div>`
      }
    </div>
  `;
}

function openSupplierModal(supId, ctx) {
  const existing = supId ? getSupplierById(supId) : null;
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Supplier">
        <div class="bc-modal-head"><h2 class="bc-modal-title">${existing ? 'Edit Supplier' : 'Add Supplier'}</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
        <form class="bc-modal-body bc-form-stack" id="sup-form">
          <label class="bc-field"><span>Supplier Name *</span><input type="text" name="name" class="bc-input" required value="${esc(existing?.name || '')}" /></label>
          <div class="bc-field-row">
            <label class="bc-field"><span>GSTIN</span><input type="text" name="taxId" id="sup-gst" class="bc-input bc-mono-input" value="${esc(existing?.taxId || '')}" style="text-transform:uppercase;" /><span class="bc-text-xs bc-text-muted" id="sup-gst-hint"></span></label>
            <label class="bc-field"><span>State</span><select name="stateCode" id="sup-state" class="bc-input"><option value="">— Select —</option>${INDIAN_STATES.map((s) => `<option value="${s.code}" ${existing?.stateCode === s.code ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}</select></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Phone</span><input type="text" name="phone" class="bc-input" value="${esc(existing?.phone || '')}" /></label>
            <label class="bc-field"><span>Email</span><input type="email" name="email" class="bc-input" value="${esc(existing?.email || '')}" /></label>
          </div>
          <label class="bc-field"><span>Address</span><input type="text" name="address" class="bc-input" value="${esc(existing?.address || '')}" /></label>
          <div class="bc-modal-foot"><button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button><button type="submit" class="bc-btn bc-btn-primary">Save Supplier</button></div>
        </form>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', (e) => { if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = ''; }));
  host.querySelector('#sup-gst')?.addEventListener('input', (e) => {
    const val = e.target.value.toUpperCase();
    e.target.value = val;
    const chk = validateGstin(val);
    const hint = host.querySelector('#sup-gst-hint');
    if (hint) { hint.textContent = chk.message; hint.className = `bc-text-xs ${chk.valid ? 'bc-accent-text' : 'bc-kpi-danger'}`; }
    if (chk.stateCode) host.querySelector('#sup-state').value = chk.stateCode;
  });
  host.querySelector('#sup-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const stObj = getStateByCode(f.stateCode.value);
    const item = {
      id: existing?.id || uid('sup'),
      name: f.name.value.trim(),
      taxId: f.taxId.value.trim().toUpperCase(),
      stateCode: stObj?.code || '',
      state: stObj?.name || '',
      phone: f.phone.value.trim(),
      email: f.email.value.trim(),
      address: f.address.value.trim(),
    };
    ctx.updateState((s) => {
      s.suppliers = s.suppliers || [];
      const idx = s.suppliers.findIndex((x) => x.id === item.id);
      if (idx >= 0) s.suppliers[idx] = item;
      else s.suppliers.unshift(item);
      logAudit(existing ? 'Updated Supplier' : 'Added Supplier', item.name);
    });
    host.innerHTML = '';
    ctx.toast('Supplier saved.', 'success');
  });
}

function openPurchaseModal(ctx) {
  const s = ctx.getState();
  const cur = s.business.defaultCurrency || 'INR';
  const host = document.getElementById('modal-host');
  host.innerHTML = `
    <div class="bc-modal-backdrop" data-modal-close>
      <div class="bc-modal" role="dialog" aria-modal="true" aria-label="Record Purchase Bill">
        <div class="bc-modal-head"><h2 class="bc-modal-title">Record Purchase Bill (ITC)</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
        <form class="bc-modal-body bc-form-stack" id="pur-form">
          <div class="bc-field-row">
            <label class="bc-field"><span>Supplier</span>
              <select name="supplierId" class="bc-input">
                <option value="">— Walk-in / Other —</option>
                ${(s.suppliers || []).map((sup) => `<option value="${esc(sup.id)}">${esc(sup.name)}</option>`).join('')}
              </select>
            </label>
            <label class="bc-field"><span>Vendor Bill # *</span><input type="text" name="billNumber" class="bc-input" required placeholder="BILL-001" /></label>
            <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
          </div>
          <div class="bc-field-row">
            <label class="bc-field"><span>Taxable Amount *</span><input type="number" step="0.01" min="0" name="taxableAmount" id="pur-taxable" class="bc-input" required /></label>
            <label class="bc-field"><span>Input GST (ITC)</span><input type="number" step="0.01" min="0" name="taxAmount" id="pur-tax" class="bc-input" value="0" /></label>
            <label class="bc-field"><span>Paid Now</span><input type="number" step="0.01" min="0" name="paidAmount" class="bc-input" value="0" /></label>
          </div>
          <label class="bc-field"><span>Notes / Items</span><input type="text" name="note" class="bc-input" placeholder="e.g. Raw materials, stock restock" /></label>
          <p class="bc-text-xs bc-text-muted" id="pur-tot-hint" style="margin:0;">Total Bill: ${esc(formatMoney(0, cur))}</p>
          <div class="bc-modal-foot"><button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button><button type="submit" class="bc-btn bc-btn-primary">Save Purchase</button></div>
        </form>
      </div>
    </div>`;
  host.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', (e) => { if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = ''; }));
  const tx = host.querySelector('#pur-taxable');
  const gst = host.querySelector('#pur-tax');
  const hint = host.querySelector('#pur-tot-hint');
  const upd = () => {
    const tot = round2((Number(tx.value) || 0) + (Number(gst.value) || 0));
    hint.textContent = `Total Bill: ${formatMoney(tot, cur)}`;
  };
  tx?.addEventListener('input', upd);
  gst?.addEventListener('input', upd);
  host.querySelector('#pur-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const taxableAmount = round2(Number(f.taxableAmount.value) || 0);
    const taxAmount = round2(Number(f.taxAmount.value) || 0);
    const totalAmount = round2(taxableAmount + taxAmount);
    const paidAmount = round2(Math.min(totalAmount, Number(f.paidAmount.value) || 0));
    const sup = getSupplierById(f.supplierId.value);
    ctx.updateState((st) => {
      st.purchases = st.purchases || [];
      st.purchases.unshift({
        id: uid('pur'),
        supplierId: f.supplierId.value,
        supplierName: sup?.name || 'Supplier',
        billNumber: f.billNumber.value.trim(),
        date: f.date.value || todayIso(),
        currency: cur,
        taxableAmount,
        taxAmount,
        totalAmount,
        paidAmount,
        note: f.note.value.trim(),
      });
      logAudit('Recorded Purchase Bill', `${f.billNumber.value.trim()} (${formatMoney(totalAmount, cur)})`);
    });
    activeTab = 'purchases';
    host.innerHTML = '';
    ctx.toast('Purchase bill & ITC saved.', 'success');
  });
}

function bindSuppliersEvents(root, ctx) {
  root.querySelectorAll('[data-sup-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      activeTab = b.dataset.supTab;
      ctx.rerender();
    }),
  );
  root.querySelector('[data-action="add-supplier"]')?.addEventListener('click', () => openSupplierModal(null, ctx));
  root.querySelectorAll('[data-action="edit-supplier"]').forEach((b) => b.addEventListener('click', () => openSupplierModal(b.dataset.id, ctx)));
  root.querySelectorAll('[data-action="delete-supplier"]').forEach((b) =>
    b.addEventListener('click', () => {
      const sup = getSupplierById(b.dataset.id);
      if (!sup) return;
      ctx.confirm(`Delete supplier "${sup.name}"?`, 'Existing purchase bills will retain the supplier name.', () => {
        ctx.updateState((s) => {
          s.suppliers = (s.suppliers || []).filter((x) => x.id !== sup.id);
          logAudit('Deleted Supplier', sup.name);
        });
        ctx.toast('Supplier removed.', 'info');
      });
    }),
  );
  root.querySelector('[data-action="add-purchase"]')?.addEventListener('click', () => openPurchaseModal(ctx));
  root.querySelectorAll('[data-action="pay-purchase"]').forEach((b) =>
    b.addEventListener('click', () => {
      ctx.updateState((s) => {
        const p = (s.purchases || []).find((x) => x.id === b.dataset.id);
        if (p) {
          p.paidAmount = p.totalAmount;
          logAudit('Settled Purchase Bill', p.billNumber);
        }
      });
      ctx.toast('Purchase bill marked paid.', 'success');
    }),
  );
  root.querySelectorAll('[data-action="delete-purchase"]').forEach((b) =>
    b.addEventListener('click', () => {
      const pur = (ctx.getState().purchases || []).find((x) => x.id === b.dataset.id);
      if (!pur) return;
      ctx.confirm(`Delete purchase bill "${pur.billNumber || 'Bill'}"?`, 'This will also update GSTR-3B ITC calculations.', () => {
        ctx.updateState((s) => {
          s.purchases = (s.purchases || []).filter((x) => x.id !== pur.id);
          logAudit('Deleted Purchase Bill', pur.billNumber || pur.id);
        });
        ctx.toast('Purchase bill deleted.', 'info');
      });
    }),
  );
  root.querySelector('[data-action="export-purchases-csv"]')?.addEventListener('click', () => {
    const purchases = ctx.getState().purchases || [];
    const csv = buildCsv(
      ['Date', 'Bill #', 'Supplier', 'Taxable', 'Input GST', 'Total', 'Paid', 'Note'],
      purchases.map((p) => [p.date, p.billNumber, p.supplierName, p.taxableAmount, p.taxAmount, p.totalAmount, p.paidAmount, p.note]),
    );
    downloadFile(`billcraft-purchases-${todayIso()}.csv`, csv, 'text/csv;charset=utf-8');
    ctx.toast('Exported purchases CSV.', 'success');
  });
}

Object.defineProperty(__exp, "renderSuppliersView", { get: () => renderSuppliersView, enumerable: true });
Object.defineProperty(__exp, "bindSuppliersEvents", { get: () => bindSuppliersEvents, enumerable: true });

  };
  __mods["src/views/templates_gallery.js"] = function(__exp, __req) {
const { bindPublicChrome, renderPublicShell } = __req("src/components/public_chrome.js");
const { buildExampleDoc, EXAMPLE_BUSINESS, EXAMPLE_CLIENT, TEMPLATE_GALLERY_ITEMS } = __req("src/data/sample_preview.js");
const { esc } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { renderDocumentHtml } = __req("src/lib/templates.js");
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

function renderTemplatesGalleryView(state) {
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

function bindTemplatesGalleryEvents(root, ctx) {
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

Object.defineProperty(__exp, "renderTemplatesGalleryView", { get: () => renderTemplatesGalleryView, enumerable: true });
Object.defineProperty(__exp, "bindTemplatesGalleryEvents", { get: () => bindTemplatesGalleryEvents, enumerable: true });

  };
  __mods["src/views/time_tracker.js"] = function(__exp, __req) {
const { addDaysIso, esc, formatDate, formatMoney, round2, todayIso, uid } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { resolveGstMode } = __req("src/lib/india.js");
const { bumpSequence, generateNextNumber, getClientById, logAudit } = __req("src/lib/store.js");
let filterStatus = 'unbilled'; // 'unbilled' | 'billed' | 'all'
let tickerId = null;

function formatElapsed(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(sec % 60).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

function stopTicker() {
  if (tickerId) {
    clearInterval(tickerId);
    tickerId = null;
  }
}

function renderTimeTrackerView(state) {
  const cur = state.business.defaultCurrency || 'INR';
  const entries = state.timeEntries || [];
  const timer = state.activeTimer || null;

  const unbilled = entries.filter((e) => !e.billedDocId);
  const billed = entries.filter((e) => Boolean(e.billedDocId));
  const unbilledHours = round2(unbilled.reduce((s, e) => s + Number(e.hours || 0), 0));
  const unbilledAmount = round2(unbilled.reduce((s, e) => s + Number(e.hours || 0) * Number(e.rate || 0), 0));
  const billedHours = round2(billed.reduce((s, e) => s + Number(e.hours || 0), 0));

  const visible = (filterStatus === 'unbilled' ? unbilled : filterStatus === 'billed' ? billed : entries)
    .slice()
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  const elapsedMs = timer?.startedAt ? Date.now() - timer.startedAt : 0;

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Project Time Tracker</h1>
          <p class="bc-page-sub">Track billable hours with a live timer (survives page refreshes) and convert unbilled entries into a GST invoice in 1 click.</p>
        </div>
        <div class="bc-head-actions">
          ${unbilled.length ? `<button type="button" class="bc-btn bc-btn-secondary" data-action="bill-all-unbilled">${icon('fileText', 15)} Convert Unbilled → Invoice</button>` : ''}
          <button type="button" class="bc-btn bc-btn-primary" data-action="add-time-manual">${icon('plus', 15)} Log Hours</button>
        </div>
      </div>

      <div class="bc-kpi-grid bc-kpi-3">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Unbilled Hours</div>
          <div class="bc-kpi-val">${esc(unbilledHours.toFixed(2))} h</div>
          <div class="bc-kpi-meta">${unbilled.length} open entry(ies)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Unbilled Value (${esc(cur)})</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(unbilledAmount, cur))}</div>
          <div class="bc-kpi-meta">Ready to convert to invoice</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Billed Hours</div>
          <div class="bc-kpi-val">${esc(billedHours.toFixed(2))} h</div>
          <div class="bc-kpi-meta">${billed.length} invoiced entry(ies)</div>
        </div>
      </div>

      <div class="bc-card bc-timer-card">
        <div class="bc-timer-row">
          <div class="bc-timer-fields">
            <input type="text" id="tm-task" class="bc-input" placeholder="What are you working on?" value="${esc(timer?.task || '')}" ${timer ? 'disabled' : ''} />
            <select id="tm-client" class="bc-input" ${timer ? 'disabled' : ''}>
              <option value="">— Any Client —</option>
              ${state.clients.map((c) => `<option value="${esc(c.id)}" ${timer?.clientId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
            </select>
            <input type="number" id="tm-rate" step="0.01" min="0" class="bc-input" style="max-width:130px;" placeholder="Rate/hr (${esc(cur)})" value="${esc(timer?.rate ?? 1500)}" ${timer ? 'disabled' : ''} />
          </div>
          <div class="bc-timer-ctrl">
            <span class="bc-timer-display ${timer ? 'running' : ''}" id="tm-clock">${formatElapsed(elapsedMs)}</span>
            ${
              timer
                ? `<button type="button" class="bc-btn bc-btn-danger" id="tm-stop-btn">${icon('ban', 15)} Stop & Save</button>`
                : `<button type="button" class="bc-btn bc-btn-primary" id="tm-start-btn">${icon('clock', 15)} Start Timer</button>`
            }
          </div>
        </div>
      </div>

      <div class="bc-card">
        <div class="bc-toolbar">
          <div class="bc-filter-pills">
            ${[
              ['unbilled', `Unbilled (${unbilled.length})`],
              ['billed', `Billed (${billed.length})`],
              ['all', `All (${entries.length})`],
            ]
              .map(([k, lbl]) => `<button type="button" class="bc-pill ${filterStatus === k ? 'active' : ''}" data-tm-filter="${k}">${esc(lbl)}</button>`)
              .join('')}
          </div>
        </div>
        ${
          visible.length
            ? `<div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Date</th><th>Task / Project</th><th>Client</th><th class="bc-num">Hours</th><th class="bc-num">Rate/hr</th><th class="bc-num">Amount</th><th>Status</th><th class="bc-right">Actions</th></tr></thead>
                  <tbody>
                    ${visible
                      .map((e) => {
                        const cl = getClientById(e.clientId);
                        const amt = round2((Number(e.hours) || 0) * (Number(e.rate) || 0));
                        return `<tr>
                          <td>${esc(formatDate(e.date))}</td>
                          <td><strong>${esc(e.task || 'Billable Work')}</strong></td>
                          <td>${esc(cl?.name || '—')}</td>
                          <td class="bc-num">${esc(Number(e.hours || 0).toFixed(2))}</td>
                          <td class="bc-num">${esc(formatMoney(e.rate || 0, e.currency || cur))}</td>
                          <td class="bc-num"><strong>${esc(formatMoney(amt, e.currency || cur))}</strong></td>
                          <td>${e.billedDocId ? `<a href="#/builder?id=${encodeURIComponent(e.billedDocId)}" class="bc-badge bc-badge-paid">Billed</a>` : `<span class="bc-badge bc-badge-partial">Unbilled</span>`}</td>
                          <td class="bc-right">
                            <div class="bc-row-actions">
                              ${!e.billedDocId ? `<button type="button" class="bc-icon-btn bc-accent-text" title="Convert to Invoice" data-action="bill-one-time" data-id="${esc(e.id)}">${icon('convert', 14)}</button>` : ''}
                              <button type="button" class="bc-icon-btn bc-danger-icon" title="Delete" data-action="del-time" data-id="${esc(e.id)}">${icon('trash', 14)}</button>
                            </div>
                          </td>
                        </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="bc-empty"><p>No time entries yet. Start the live timer above or log hours manually.</p></div>`
        }
      </div>
    </div>`;
}

function convertEntriesToInvoice(entryIds, ctx) {
  const s = ctx.getState();
  const entries = (s.timeEntries || []).filter((e) => entryIds.includes(e.id) && !e.billedDocId);
  if (!entries.length) {
    ctx.toast('No unbilled time entries selected.', 'info');
    return;
  }
  const clientId = entries.find((e) => e.clientId)?.clientId || s.clients[0]?.id || '';
  const client = getClientById(clientId);
  const b = s.business;
  const cur = client?.currency || b.defaultCurrency || 'INR';
  const pos = client?.stateCode || b.stateCode || '';
  const taxMode = resolveGstMode({ business: b, client, placeOfSupply: pos });
  const days = Math.max(0, Number(b.defaultTermsDays) || 14);
  const newId = uid('doc');

  ctx.updateState((st) => {
    const number = generateNextNumber('invoice');
    st.documents.unshift({
      id: newId,
      type: 'invoice',
      number,
      poNumber: '',
      clientId,
      placeOfSupply: pos,
      issueDate: todayIso(),
      dueDate: addDaysIso(todayIso(), days),
      status: 'draft',
      currency: cur,
      taxMode,
      taxLabel: b.defaultTaxLabel || 'GST',
      taxRate: taxMode === 'none' ? 0 : Number(b.defaultTaxRate ?? 18),
      discountType: 'percent',
      discountValue: 0,
      template: b.template || 'studio',
      printFormat: b.printFormat || 'a4',
      accentColor: b.accentColor || '#2563eb',
      items: entries.map((e) => ({
        id: uid('it'),
        description: `${e.task || 'Billable Work'} (${e.date})`,
        hsn: b.defaultHsn || '998314',
        qty: round2(Number(e.hours) || 0),
        rate: round2(Number(e.rate) || 0),
        discountPct: 0,
        taxRate: '',
      })),
      payments: [],
      notes: b.defaultNotes || '',
      terms: `Net ${days} days.`,
      showUpiQr: Boolean(cur === 'INR' && b.upiId),
      createdAt: todayIso(),
    });
    bumpSequence('invoice');
    for (const e of st.timeEntries || []) {
      if (entryIds.includes(e.id)) e.billedDocId = newId;
    }
    logAudit('Converted Time to Invoice', `${entries.length} time entry(ies) → ${number}`);
  });
  ctx.toast(`Created draft invoice from ${entries.length} time entry(ies)!`, 'success');
  window.location.hash = `#/builder?id=${encodeURIComponent(newId)}`;
}

function bindTimeTrackerEvents(root, ctx) {
  stopTicker();
  const activeTimer = ctx.getState().activeTimer;
  if (activeTimer?.startedAt) {
    tickerId = setInterval(() => {
      const clock = document.getElementById('tm-clock');
      if (!clock) {
        stopTicker();
        return;
      }
      clock.textContent = formatElapsed(Date.now() - activeTimer.startedAt);
    }, 1000);
  }

  root.querySelectorAll('[data-tm-filter]').forEach((b) =>
    b.addEventListener('click', () => {
      filterStatus = b.dataset.tmFilter;
      ctx.rerender();
    }),
  );

  root.querySelector('#tm-start-btn')?.addEventListener('click', () => {
    const task = root.querySelector('#tm-task')?.value.trim() || 'Billable Work';
    const clientId = root.querySelector('#tm-client')?.value || '';
    const rate = Math.max(0, Number(root.querySelector('#tm-rate')?.value) || 0);
    ctx.updateState((s) => {
      s.activeTimer = { startedAt: Date.now(), task, clientId, rate };
    });
    ctx.toast('Timer started!', 'success');
  });

  root.querySelector('#tm-stop-btn')?.addEventListener('click', () => {
    stopTicker();
    ctx.updateState((s) => {
      const t = s.activeTimer;
      if (!t?.startedAt) return;
      const hours = Math.max(0.02, round2((Date.now() - t.startedAt) / 3600000));
      s.timeEntries = s.timeEntries || [];
      s.timeEntries.unshift({
        id: uid('tm'),
        date: todayIso(),
        task: t.task || 'Billable Work',
        clientId: t.clientId || '',
        hours,
        rate: Number(t.rate) || 0,
        currency: s.business.defaultCurrency || 'INR',
        billedDocId: '',
      });
      s.activeTimer = null;
      logAudit('Logged Time', `${t.task}: ${hours}h`);
    });
    ctx.toast('Timer stopped and saved!', 'success');
  });

  root.querySelector('[data-action="add-time-manual"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    const cur = s.business.defaultCurrency || 'INR';
    const host = document.getElementById('modal-host');
    host.innerHTML = `
      <div class="bc-modal-backdrop" data-modal-close>
        <div class="bc-modal bc-modal-sm" role="dialog" aria-modal="true" aria-label="Log Hours">
          <div class="bc-modal-head"><h2 class="bc-modal-title">Log Billable Hours</h2><button type="button" class="bc-icon-btn" data-modal-close>${icon('x', 18)}</button></div>
          <form class="bc-modal-body bc-form-stack" id="tm-manual-form">
            <label class="bc-field"><span>Task / Project *</span><input type="text" name="task" class="bc-input" required placeholder="e.g. API Integration" /></label>
            <label class="bc-field"><span>Client</span><select name="clientId" class="bc-input"><option value="">— Any Client —</option>${s.clients.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select></label>
            <div class="bc-field-row">
              <label class="bc-field"><span>Date</span><input type="date" name="date" class="bc-input" value="${todayIso()}" required /></label>
              <label class="bc-field"><span>Hours *</span><input type="number" step="0.01" min="0.01" name="hours" class="bc-input" value="1" required /></label>
              <label class="bc-field"><span>Rate/hr (${esc(cur)})</span><input type="number" step="0.01" min="0" name="rate" class="bc-input" value="1500" required /></label>
            </div>
            <div class="bc-modal-foot"><button type="button" class="bc-btn bc-btn-secondary" data-modal-close>Cancel</button><button type="submit" class="bc-btn bc-btn-primary">Save Entry</button></div>
          </form>
        </div>
      </div>`;
    host.querySelectorAll('[data-modal-close]').forEach((el) => el.addEventListener('click', (e) => { if (e.target === el || el.closest('button[data-modal-close]')) host.innerHTML = ''; }));
    host.querySelector('#tm-manual-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      ctx.updateState((st) => {
        st.timeEntries = st.timeEntries || [];
        st.timeEntries.unshift({
          id: uid('tm'),
          date: f.date.value || todayIso(),
          task: f.task.value.trim(),
          clientId: f.clientId.value,
          hours: round2(Number(f.hours.value) || 0),
          rate: round2(Number(f.rate.value) || 0),
          currency: cur,
          billedDocId: '',
        });
        logAudit('Logged Time', `${f.task.value.trim()}: ${f.hours.value}h`);
      });
      host.innerHTML = '';
      ctx.toast('Hours logged.', 'success');
    });
  });

  root.querySelector('[data-action="bill-all-unbilled"]')?.addEventListener('click', () => {
    const ids = (ctx.getState().timeEntries || []).filter((e) => !e.billedDocId).map((e) => e.id);
    convertEntriesToInvoice(ids, ctx);
  });

  root.querySelectorAll('[data-action="bill-one-time"]').forEach((b) =>
    b.addEventListener('click', () => convertEntriesToInvoice([b.dataset.id], ctx)),
  );

  root.querySelectorAll('[data-action="del-time"]').forEach((b) =>
    b.addEventListener('click', () => {
      const entry = (ctx.getState().timeEntries || []).find((e) => e.id === b.dataset.id);
      if (!entry) return;
      ctx.confirm(`Delete time entry "${entry.task || 'Entry'}"?`, 'This cannot be undone.', () => {
        ctx.updateState((s) => {
          s.timeEntries = (s.timeEntries || []).filter((e) => e.id !== entry.id);
          logAudit('Deleted Time Entry', entry.task || entry.id);
        });
        ctx.toast('Time entry deleted.', 'info');
      });
    }),
  );
}

Object.defineProperty(__exp, "renderTimeTrackerView", { get: () => renderTimeTrackerView, enumerable: true });
Object.defineProperty(__exp, "bindTimeTrackerEvents", { get: () => bindTimeTrackerEvents, enumerable: true });

  };
  __mods["src/views/tools.js"] = function(__exp, __req) {
const { bindPublicChrome, getStartFreeHref, renderPublicShell } = __req("src/components/public_chrome.js");
const { HSN_SAC_DATABASE } = __req("src/data/hsn_sac.js");
const { buildExampleDoc, EXAMPLE_BUSINESS, EXAMPLE_CLIENT } = __req("src/data/sample_preview.js");
const { trackEvent } = __req("src/lib/analytics.js");
const { amountInWords, buildUpiUri, computeDocumentTotals, esc, formatMoney, round2, todayIso } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { computeGstinCheckDigit, INDIAN_STATES, validateGstin } = __req("src/lib/india.js");
const { qrSvg } = __req("src/lib/qr.js");
const { buildShareUrl, shareOrCopy } = __req("src/lib/share.js");
const { INVOICE_TEMPLATES, PRINT_FORMATS, renderDocumentHtml } = __req("src/lib/templates.js");
const FREE_TOOLS = [
  {
    slug: 'gst-calculator',
    name: 'GST Calculator',
    category: 'GST & Tax',
    badge: 'Most Used',
    icon: 'calculator',
    shortDesc: 'Calculate inclusive or exclusive Indian GST with CGST, SGST, and IGST splits and amount in words.',
    seoTitle: 'Free GST Calculator India — CGST, SGST & IGST | BillCraft',
    seoDesc: 'Free Indian GST calculator for 5%, 12%, 18%, and 28% slabs. Instantly split CGST + SGST vs IGST for tax-inclusive or tax-exclusive amounts.',
  },
  {
    slug: 'gst-invoice-generator',
    name: 'GST Invoice Generator',
    category: 'Documents',
    badge: 'No Signup',
    icon: 'fileText',
    shortDesc: 'Create, preview, and print a clean watermark-free GST tax invoice directly in your browser.',
    seoTitle: 'Free GST Invoice Generator (No Login, No Watermark) | BillCraft',
    seoDesc: 'Generate professional Indian GST tax invoices online for free. Auto CGST/SGST/IGST, HSN/SAC, amounts in words, and A4 PDF printing with zero watermarks.',
  },
  {
    slug: 'gstin-validator',
    name: 'GSTIN Validator',
    category: 'GST & Tax',
    badge: 'Mod-36 Check',
    icon: 'shield',
    shortDesc: 'Verify any 15-character Indian GSTIN format, state code, embedded PAN, and Mod-36 checksum digit.',
    seoTitle: 'Free GSTIN Validator (Mod-36 Checksum, State & PAN) | BillCraft',
    seoDesc: 'Validate Indian 15-character GSTIN numbers offline with the official Mod-36 checksum algorithm. Extract state name, state code, and PAN instantly.',
  },
  {
    slug: 'quotation-generator',
    name: 'Quotation Generator',
    category: 'Documents',
    badge: 'Fast',
    icon: 'filePlus',
    shortDesc: 'Prepare itemized client quotations with validity terms, GST calculation, and print-ready PDF output.',
    seoTitle: 'Free Quotation Generator Online (India GST Ready) | BillCraft',
    seoDesc: 'Create clean business quotes and estimates online for free with itemized GST, validity terms, and print-ready A4 PDF output.',
  },
  {
    slug: 'profit-margin-calculator',
    name: 'Profit Margin Calculator',
    category: 'Finance',
    badge: 'Pricing',
    icon: 'trendingUp',
    shortDesc: 'Calculate gross profit margin, markup percentage, selling price, and ex-GST net profit.',
    seoTitle: 'Free Profit Margin & Markup Calculator (Ex-GST) | BillCraft',
    seoDesc: 'Compare profit margin vs markup percentage accurately excluding GST. Find optimal selling prices for products and services in INR.',
  },
  {
    slug: 'invoice-template-generator',
    name: 'Invoice Template Generator',
    category: 'Design',
    badge: 'Customizer',
    icon: 'palette',
    shortDesc: 'Customize BillCraft’s 6 templates, 6 accent colors, and A4/A5/80mm thermal sizes with live preview.',
    seoTitle: 'Free Invoice Template Generator & Customizer | BillCraft',
    seoDesc: 'Customize professional GST invoice templates across 6 layouts, accent colors, and A4, A5, or 80mm thermal POS formats.',
  },
  {
    slug: 'credit-note-generator',
    name: 'Credit Note Generator',
    category: 'Documents',
    badge: 'GST Linked',
    icon: 'fileMinus',
    shortDesc: 'Draft a formatted GST credit note linked to an original invoice number with tax split and print preview.',
    seoTitle: 'Free GST Credit Note Generator Online | BillCraft',
    seoDesc: 'Create and print clean Indian GST credit notes linked to original invoices for returns, discounts, or billing corrections.',
  },
  {
    slug: 'debit-note-generator',
    name: 'Debit Note Generator',
    category: 'Documents',
    badge: 'GST Linked',
    icon: 'filePlus',
    shortDesc: 'Generate a clean GST debit note for additional charges or upward price adjustments.',
    seoTitle: 'Free GST Debit Note Generator Online | BillCraft',
    seoDesc: 'Generate printable GST debit notes referencing an original invoice for supplementary charges or price revisions.',
  },
  {
    slug: 'upi-qr-generator',
    name: 'UPI QR Generator',
    category: 'Payments',
    badge: 'Offline QR',
    icon: 'qr',
    shortDesc: 'Create a scannable GPay/PhonePe/Paytm UPI QR code entirely offline in your browser and download SVG or PNG.',
    seoTitle: 'Free UPI QR Code Generator (Offline, Download SVG/PNG) | BillCraft',
    seoDesc: 'Generate scannable UPI payment QR codes offline with optional fixed INR amount and note. Works with GPay, PhonePe, Paytm, and BHIM.',
  },
  {
    slug: 'hsn-sac-lookup',
    name: 'HSN / SAC Lookup',
    category: 'GST & Tax',
    badge: 'Searchable',
    icon: 'search',
    shortDesc: 'Quickly search common Indian HSN (goods) and SAC (services) codes with typical GST slab rates.',
    seoTitle: 'Free HSN & SAC Code Lookup (India GST Rates) | BillCraft',
    seoDesc: 'Search common Indian HSN codes for goods and SAC codes for services with typical GST slabs. Copy codes in one click for your invoices.',
  },
];

function getToolMeta(slug) {
  return FREE_TOOLS.find((tool) => tool.slug === slug) || null;
}

// Local transient state for tools (never touches user workspace localStorage)
const calcState = { amount: 10000, rate: 18, mode: 'exclusive', supply: 'intra' };
const marginState = { cost: 800, sell: 1000, gstRate: 18, gstIncluded: false };
let gstinInput = '';
const upiState = { upiId: '', payeeName: '', amount: '', note: '' };
let hsnQuery = '';
let hsnFilter = 'all';
const tplCustom = { template: 'studio', accent: '#2563eb', format: 'a4', type: 'invoice' };

function makeToolDocState(type = 'invoice') {
  return {
    type,
    number: type === 'quote' ? 'QT/26-27/001' : type === 'credit_note' ? 'CN/26-27/001' : type === 'debit_note' ? 'DN/26-27/001' : 'INV/26-27/001',
    issueDate: todayIso(),
    dueDate: todayIso(),
    sellerName: '',
    sellerState: '29',
    sellerGstin: '',
    clientName: '',
    clientState: '29',
    clientGstin: '',
    refNumber: '',
    reason: type === 'credit_note' ? 'Sales return / billing adjustment' : type === 'debit_note' ? 'Additional service / price revision' : '',
    taxMode: 'gst_intra',
    template: 'studio',
    accent: '#2563eb',
    notes: '',
    terms: type === 'quote' ? 'Quotation valid for 30 days from date of issue.' : 'Payment due within 14 days.',
    items: [{ description: 'Professional Service / Product', hsn: '998314', qty: 1, rate: 10000, taxRate: 18 }],
  };
}

const docStates = {
  invoice: makeToolDocState('invoice'),
  quote: makeToolDocState('quote'),
  credit_note: makeToolDocState('credit_note'),
  debit_note: makeToolDocState('debit_note'),
};

function renderBreadcrumbs(toolName = '') {
  return `
    <nav class="bc-breadcrumbs bc-no-print" aria-label="Breadcrumb">
      <a href="#/">Home</a>
      <span>/</span>
      ${toolName ? `<a href="#/tools">Free Tools</a><span>/</span><span style="color:var(--bc-text);font-weight:600;">${esc(toolName)}</span>` : `<span style="color:var(--bc-text);font-weight:600;">Free Tools</span>`}
    </nav>
  `;
}

const RELATED_TOOLS_MAP = {
  'gst-calculator': ['gst-invoice-generator', 'hsn-sac-lookup', 'profit-margin-calculator'],
  'gst-invoice-generator': ['gstin-validator', 'hsn-sac-lookup', 'upi-qr-generator'],
  'gstin-validator': ['gst-invoice-generator', 'hsn-sac-lookup', 'gst-calculator'],
  'quotation-generator': ['gst-invoice-generator', 'profit-margin-calculator', 'invoice-template-generator'],
  'profit-margin-calculator': ['gst-calculator', 'quotation-generator', 'invoice-template-generator'],
  'invoice-template-generator': ['gst-invoice-generator', 'quotation-generator', 'upi-qr-generator'],
  'credit-note-generator': ['debit-note-generator', 'gst-invoice-generator', 'gst-calculator'],
  'debit-note-generator': ['credit-note-generator', 'gst-invoice-generator', 'gstin-validator'],
  'upi-qr-generator': ['gst-invoice-generator', 'quotation-generator', 'invoice-template-generator'],
  'hsn-sac-lookup': ['gst-calculator', 'gst-invoice-generator', 'gstin-validator'],
};

function renderRelatedToolsBar(currentSlug) {
  const mapped = (RELATED_TOOLS_MAP[currentSlug] || [])
    .map((s) => FREE_TOOLS.find((x) => x.slug === s))
    .filter(Boolean);
  const others = mapped.length ? mapped : FREE_TOOLS.filter((x) => x.slug !== currentSlug).slice(0, 3);
  return `
    <section class="bc-sec bc-sec-alt bc-no-print">
      <div class="bc-container">
        <div class="bc-sec-head is-left" style="margin-bottom:28px;">
          <span class="bc-sec-kicker">More Free Tools</span>
          <h2 style="font-size:1.65rem;">Continue working without creating an account</h2>
        </div>
        <div class="bc-tools-grid">
          ${others
            .map(
              (o) => `
              <a href="#/tools/${o.slug}" class="bc-tool-card">
                <div class="bc-tool-card-top">
                  <span class="bc-tool-icon">${icon(o.icon, 19)}</span>
                  <span class="bc-tool-tag">${esc(o.badge)}</span>
                </div>
                <h3>${esc(o.name)}</h3>
                <p>${esc(o.shortDesc)}</p>
                <span class="bc-tool-cta">Open tool ${icon('arrowRight', 14)}</span>
              </a>`,
            )
            .join('')}
        </div>
      </div>
    </section>
  `;
}

function renderDirectoryView(state) {
  const startHref = getStartFreeHref(state);
  const body = `
    <section class="bc-sub-hero">
      <div class="bc-container">
        ${renderBreadcrumbs()}
        <h1>Free Business &amp; GST Tools</h1>
        <p>Fast, privacy-friendly calculators, generators, and lookups built for Indian freelancers, agencies, and small businesses. Everything runs locally in your browser — no login, no watermarks.</p>
      </div>
    </section>
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-tools-grid">
          ${FREE_TOOLS.map(
            (tool) => `
            <a href="#/tools/${tool.slug}" class="bc-tool-card">
              <div class="bc-tool-card-top">
                <span class="bc-tool-icon">${icon(tool.icon, 20)}</span>
                <span class="bc-tool-tag">${esc(tool.badge)}</span>
              </div>
              <h3>${esc(tool.name)}</h3>
              <p>${esc(tool.shortDesc)}</p>
              <span class="bc-tool-cta">Launch ${esc(tool.category)} tool ${icon('arrowRight', 14)}</span>
            </a>`,
          ).join('')}
        </div>
        <div class="bc-cta-band" style="margin-top:64px;">
          <h2>Need saved clients, inventory, and GSTR-1 exports?</h2>
          <p>Move seamlessly from individual tools into the complete free BillCraft workspace.</p>
          <div class="bc-cta-band-actions">
            <a href="${startHref}" class="bc-btn bc-btn-light bc-btn-lg">Start Using BillCraft — Free ${icon('arrowRight', 15)}</a>
          </div>
        </div>
      </div>
    </section>
  `;
  return renderPublicShell({ state, activePath: '/tools', contentHtml: body });
}

function computeGstCalc() {
  const amt = Math.max(0, Number(calcState.amount) || 0);
  const rate = Math.max(0, Number(calcState.rate) || 0);
  let base = 0;
  let gst = 0;
  let gross = 0;
  if (calcState.mode === 'inclusive') {
    gross = amt;
    base = rate > 0 ? amt / (1 + rate / 100) : amt;
    gst = gross - base;
  } else {
    base = amt;
    gst = base * (rate / 100);
    gross = base + gst;
  }
  base = round2(base);
  gst = round2(gst);
  gross = round2(gross);
  const cgst = calcState.supply === 'intra' ? round2(gst / 2) : 0;
  const sgst = calcState.supply === 'intra' ? round2(gst - cgst) : 0;
  const igst = calcState.supply === 'inter' ? gst : 0;
  return { base, gst, gross, cgst, sgst, igst };
}

function renderGstCalcBody() {
  const r = computeGstCalc();
  return `
    <div class="bc-tool-layout">
      <div class="bc-tool-panel bc-form-stack">
        <div class="bc-seg bc-seg-full">
          <button type="button" class="bc-seg-btn ${calcState.mode === 'exclusive' ? 'active' : ''}" data-gc-mode="exclusive">GST Exclusive (Add GST)</button>
          <button type="button" class="bc-seg-btn ${calcState.mode === 'inclusive' ? 'active' : ''}" data-gc-mode="inclusive">GST Inclusive (Remove GST)</button>
        </div>
        <label class="bc-field">
          <span>${calcState.mode === 'inclusive' ? 'Gross Amount (incl. GST) — INR' : 'Net Amount (before GST) — INR'}</span>
          <input type="number" min="0" step="0.01" class="bc-input" id="gc-amount" value="${esc(calcState.amount)}" style="font-size:18px;font-weight:700;" />
        </label>
        <div>
          <span class="bc-text-sm" style="font-weight:600;display:block;margin-bottom:8px;">GST Slab Rate</span>
          <div class="bc-chip-row">
            ${[0, 5, 12, 18, 28]
              .map((slab) => `<button type="button" class="bc-chip ${calcState.rate === slab ? 'is-active' : ''}" data-gc-rate="${slab}">${slab}%</button>`)
              .join('')}
          </div>
        </div>
        <label class="bc-field">
          <span>Custom GST Rate (%)</span>
          <input type="number" min="0" max="100" step="0.1" class="bc-input" id="gc-rate-custom" value="${esc(calcState.rate)}" />
        </label>
        <div class="bc-seg bc-seg-full">
          <button type="button" class="bc-seg-btn ${calcState.supply === 'intra' ? 'active' : ''}" data-gc-supply="intra">Intra-state (CGST + SGST)</button>
          <button type="button" class="bc-seg-btn ${calcState.supply === 'inter' ? 'active' : ''}" data-gc-supply="inter">Inter-state (IGST)</button>
        </div>
      </div>

      <div class="bc-tool-panel">
        <div class="bc-result-box" id="gc-results">
          <span class="bc-text-xs bc-text-muted" style="text-transform:uppercase;font-weight:700;letter-spacing:0.06em;">Total Invoice Value</span>
          <div class="bc-result-big">${esc(formatMoney(r.gross, 'INR'))}</div>
          <div class="bc-text-xs bc-text-muted">${esc(amountInWords(r.gross, 'INR'))}</div>
          <div style="margin-top:8px;">
            <div class="bc-result-line"><span>Taxable Value (Base Amount)</span><strong>${esc(formatMoney(r.base, 'INR'))}</strong></div>
            ${
              calcState.supply === 'intra'
                ? `<div class="bc-result-line"><span>CGST (${round2(calcState.rate / 2)}%)</span><strong>${esc(formatMoney(r.cgst, 'INR'))}</strong></div>
                   <div class="bc-result-line"><span>SGST (${round2(calcState.rate / 2)}%)</span><strong>${esc(formatMoney(r.sgst, 'INR'))}</strong></div>`
                : `<div class="bc-result-line"><span>IGST (${calcState.rate}%)</span><strong>${esc(formatMoney(r.igst, 'INR'))}</strong></div>`
            }
            <div class="bc-result-line"><span>Total GST Amount</span><strong style="color:var(--bc-primary-text);">${esc(formatMoney(r.gst, 'INR'))}</strong></div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;">
            <button type="button" class="bc-btn bc-btn-secondary" id="gc-copy-btn">${icon('copy', 15)} Copy Breakdown</button>
            <a href="#/tools/gst-invoice-generator" class="bc-btn bc-btn-primary">Create GST Invoice ${icon('arrowRight', 15)}</a>
          </div>
        </div>
        <div class="bc-callout" style="font-size:13.5px;margin-top:18px;">
          <strong>Formula used:</strong> ${
            calcState.mode === 'inclusive'
              ? 'Base = Gross ÷ (1 + Rate / 100). GST = Gross − Base.'
              : 'GST = Base × (Rate / 100). Gross = Base + GST.'
          }
        </div>
      </div>
    </div>
  `;
}

function renderGstinBody() {
  const res = gstinInput ? validateGstin(gstinInput) : null;
  const expectedDigit =
    gstinInput.trim().length >= 14 ? computeGstinCheckDigit(gstinInput.trim().toUpperCase().replace(/\s+/g, '').slice(0, 14)) : '';
  return `
    <div class="bc-tool-layout">
      <div class="bc-tool-panel bc-form-stack">
        <label class="bc-field">
          <span>Enter 15-character Indian GSTIN</span>
          <input type="text" maxlength="18" class="bc-input" id="gv-input" value="${esc(gstinInput)}" placeholder="e.g. 29XXXXX1234X1Z?" style="font-family:var(--bc-font-mono);font-size:17px;text-transform:uppercase;letter-spacing:0.06em;" />
        </label>
        <p class="bc-text-sm bc-text-muted" style="margin:0;">Checks happen 100% locally in your browser using the official Mod-36 checksum formula — your GSTIN is never transmitted to any server.</p>
        <div class="bc-callout" style="font-size:13.5px;margin:0;">
          <strong>What this validates:</strong> Length (15 chars), valid Indian state code (first 2 digits), PAN structure (chars 3–12), entity code, literal “Z”, and the 15th Mod-36 check digit.<br/><br/>
          <em>Note:</em> Offline validation confirms mathematical structure. To verify live active/cancelled registration status, check the official GST Portal.
        </div>
      </div>

      <div class="bc-tool-panel">
        <div class="bc-result-box" id="gv-results">
          ${
            !res || res.empty
              ? `<div style="padding:18px 0;text-align:center;" class="bc-text-muted">Type a 15-character GSTIN on the left to inspect its state code, PAN, and checksum digit.</div>`
              : `
                <div style="display:flex;align-items:center;gap:10px;">
                  <span class="bc-badge ${res.valid ? 'bc-badge-paid' : 'bc-badge-overdue'}" style="font-size:13px;padding:6px 12px;">
                    ${res.valid ? 'Valid Structure & Checksum' : 'Invalid GSTIN'}
                  </span>
                </div>
                <p style="margin:4px 0 8px;font-weight:600;color:${res.valid ? 'var(--bc-emerald-text)' : 'var(--bc-danger-text)'};">${esc(res.message)}</p>
                <div class="bc-result-line"><span>Format Check</span><strong>${res.formatOk ? 'Passed' : 'Failed'}</strong></div>
                <div class="bc-result-line"><span>Mod-36 Checksum</span><strong>${res.checksumOk ? 'Matched' : expectedDigit ? `Mismatch (expected "${esc(expectedDigit)}")` : 'Failed'}</strong></div>
                <div class="bc-result-line"><span>State / UT</span><strong>${res.stateName ? `${esc(res.stateName)} (${esc(res.stateCode)})` : '—'}</strong></div>
                <div class="bc-result-line"><span>Embedded PAN</span><strong style="font-family:var(--bc-font-mono);">${esc(res.pan || '—')}</strong></div>
              `
          }
        </div>
      </div>
    </div>
  `;
}

function renderMarginBody() {
  const cost = Math.max(0, Number(marginState.cost) || 0);
  const sellRaw = Math.max(0, Number(marginState.sell) || 0);
  const rate = Math.max(0, Number(marginState.gstRate) || 0);
  const sellExGst = marginState.gstIncluded && rate > 0 ? round2(sellRaw / (1 + rate / 100)) : round2(sellRaw);
  const gstAmt = round2(sellExGst * (rate / 100));
  const sellInclGst = round2(sellExGst + gstAmt);
  const profit = round2(sellExGst - cost);
  const marginPct = sellExGst > 0 ? round2((profit / sellExGst) * 100) : 0;
  const markupPct = cost > 0 ? round2((profit / cost) * 100) : 0;

  return `
    <div class="bc-tool-layout">
      <div class="bc-tool-panel bc-form-stack">
        <label class="bc-field">
          <span>Cost Price (ex-GST) — INR</span>
          <input type="number" min="0" step="0.01" class="bc-input" id="pm-cost" value="${esc(marginState.cost)}" />
        </label>
        <label class="bc-field">
          <span>Selling Price — INR</span>
          <input type="number" min="0" step="0.01" class="bc-input" id="pm-sell" value="${esc(marginState.sell)}" />
        </label>
        <label class="bc-field">
          <span>GST Rate (%)</span>
          <select class="bc-input" id="pm-gst">
            ${[0, 5, 12, 18, 28].map((r) => `<option value="${r}" ${r === marginState.gstRate ? 'selected' : ''}>${r}% GST</option>`).join('')}
          </select>
        </label>
        <label class="bc-check">
          <input type="checkbox" id="pm-incl" ${marginState.gstIncluded ? 'checked' : ''} />
          <span>My selling price already includes GST (MRP / Tax-Inclusive)</span>
        </label>
      </div>
      <div class="bc-tool-panel">
        <div class="bc-result-box" id="pm-results">
          <span class="bc-text-xs bc-text-muted" style="text-transform:uppercase;font-weight:700;letter-spacing:0.06em;">Net Profit (ex-GST)</span>
          <div class="bc-result-big" style="color:${profit >= 0 ? 'var(--bc-emerald-text)' : 'var(--bc-danger-text)'};">${esc(formatMoney(profit, 'INR'))}</div>
          <div class="bc-result-line"><span>Gross Profit Margin</span><strong>${marginPct}%</strong></div>
          <div class="bc-result-line"><span>Markup Percentage</span><strong>${markupPct}%</strong></div>
          <div class="bc-result-line"><span>Taxable Revenue (ex-GST)</span><strong>${esc(formatMoney(sellExGst, 'INR'))}</strong></div>
          <div class="bc-result-line"><span>GST Collected (not profit)</span><strong>${esc(formatMoney(gstAmt, 'INR'))}</strong></div>
          <div class="bc-result-line"><span>Final Customer Price (incl. GST)</span><strong>${esc(formatMoney(sellInclGst, 'INR'))}</strong></div>
        </div>
      </div>
    </div>
  `;
}

function renderUpiBody() {
  const validId = upiState.upiId.trim().includes('@');
  const uri = validId
    ? buildUpiUri({
        upiId: upiState.upiId.trim(),
        payeeName: upiState.payeeName.trim() || 'Merchant',
        amount: Number(upiState.amount) || 0,
        note: upiState.note.trim(),
      })
    : '';
  const svg = uri ? qrSvg(uri, 220, '#0b192c', '#ffffff') : '';
  return `
    <div class="bc-tool-layout">
      <div class="bc-tool-panel bc-form-stack">
        <label class="bc-field">
          <span>Your UPI ID (VPA) *</span>
          <input type="text" class="bc-input" id="uq-id" value="${esc(upiState.upiId)}" placeholder="yourname@bankhandle" />
        </label>
        <label class="bc-field">
          <span>Business / Payee Name</span>
          <input type="text" class="bc-input" id="uq-name" value="${esc(upiState.payeeName)}" placeholder="Your Business Name" />
        </label>
        <div class="bc-form-grid-2">
          <label class="bc-field">
            <span>Fixed Amount (INR, optional)</span>
            <input type="number" min="0" step="0.01" class="bc-input" id="uq-amount" value="${esc(upiState.amount)}" placeholder="Leave blank for open amount" />
          </label>
          <label class="bc-field">
            <span>Payment Note / Invoice #</span>
            <input type="text" class="bc-input" id="uq-note" value="${esc(upiState.note)}" placeholder="e.g. INV/26-27/042" />
          </label>
        </div>
        <p class="bc-text-xs bc-text-muted" style="margin:0;">Generated 100% offline using BillCraft’s built-in ISO/IEC 18004 QR encoder. No third-party QR API receives your UPI ID.</p>
      </div>
      <div class="bc-tool-panel">
        <div class="bc-result-box" id="uq-results" style="align-items:center;text-align:center;">
          ${
            svg
              ? `<div style="background:#fff;padding:18px;border-radius:14px;border:1px solid var(--bc-border);display:inline-flex;">${svg}</div>
                 <div class="bc-text-sm" style="font-weight:600;">${esc(upiState.payeeName || 'UPI Payment')}</div>
                 <div class="bc-text-xs bc-text-muted">${esc(upiState.upiId)}${Number(upiState.amount) > 0 ? ` · ${esc(formatMoney(Number(upiState.amount), 'INR'))}` : ''}</div>
                 <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin-top:6px;">
                   <button type="button" class="bc-btn bc-btn-primary" id="uq-dl-png">${icon('download', 15)} Download PNG</button>
                   <button type="button" class="bc-btn bc-btn-secondary" id="uq-dl-svg">${icon('download', 15)} Download SVG</button>
                   <button type="button" class="bc-btn bc-btn-secondary" id="uq-copy-uri">${icon('copy', 15)} Copy UPI Link</button>
                 </div>`
              : `<div style="padding:36px 12px;" class="bc-text-muted">Enter a valid UPI ID containing <code>@</code> (e.g. <code>business@okaxis</code>) to generate a scannable QR code offline.</div>`
          }
        </div>
      </div>
    </div>
  `;
}

function renderHsnBody() {
  const q = hsnQuery.trim().toLowerCase();
  const matches = HSN_SAC_DATABASE.filter((row) => {
    if (hsnFilter !== 'all' && row.type !== hsnFilter) return false;
    if (!q) return true;
    return row.code.includes(q) || row.desc.toLowerCase().includes(q) || row.category.toLowerCase().includes(q);
  });
  return `
    <div class="bc-tool-panel bc-form-stack">
      <div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;">
        <input type="search" class="bc-input" id="hsn-search" value="${esc(hsnQuery)}" placeholder="Search by code, product, or service (e.g. 998314, laptop, software, tea)..." style="max-width:480px;flex:1;" />
        <div class="bc-chip-row">
          <button type="button" class="bc-chip ${hsnFilter === 'all' ? 'is-active' : ''}" data-hsn-filter="all">All (${HSN_SAC_DATABASE.length})</button>
          <button type="button" class="bc-chip ${hsnFilter === 'SAC' ? 'is-active' : ''}" data-hsn-filter="SAC">SAC Services</button>
          <button type="button" class="bc-chip ${hsnFilter === 'HSN' ? 'is-active' : ''}" data-hsn-filter="HSN">HSN Goods</button>
        </div>
      </div>
      <div class="bc-table-wrap">
        <table class="bc-table">
          <thead><tr><th>Code</th><th>Type</th><th>Category</th><th>Description</th><th class="bc-num">Typical GST</th><th></th></tr></thead>
          <tbody id="hsn-tbody">
            ${
              matches.length
                ? matches
                    .map(
                      (r) => `
                      <tr>
                        <td><strong><code>${esc(r.code)}</code></strong></td>
                        <td><span class="bc-badge ${r.type === 'SAC' ? 'bc-badge-paid' : 'bc-badge-neutral'}">${esc(r.type)}</span></td>
                        <td>${esc(r.category)}</td>
                        <td style="max-width:420px;">${esc(r.desc)}</td>
                        <td class="bc-num"><strong>${r.rate}%</strong></td>
                        <td><button type="button" class="bc-btn bc-btn-ghost bc-btn-sm" data-copy-code="${esc(r.code)}">${icon('copy', 13)} Copy</button></td>
                      </tr>`,
                    )
                    .join('')
                : `<tr><td colspan="6" style="text-align:center;padding:28px;" class="bc-text-muted">No matching HSN/SAC codes found. Try a broader term.</td></tr>`
            }
          </tbody>
        </table>
      </div>
      <p class="bc-text-xs bc-text-muted" style="margin:0;">Reference list of commonly used Indian codes. Always confirm the current applicable rate with your Chartered Accountant or official CBIC notifications before filing GST returns.</p>
    </div>
  `;
}

function renderDocToolPreview(d) {
  const sellerObj = {
    name: d.sellerName || 'Your Business Name',
    state: INDIAN_STATES.find((s) => s.code === d.sellerState)?.name || '',
    stateCode: d.sellerState,
    taxId: d.sellerGstin,
    gstRegistered: d.taxMode !== 'none',
    defaultCurrency: 'INR',
    accentColor: d.accent,
    template: d.template,
    showHsn: true,
  };
  const clientObj = {
    name: d.clientName || 'Client / Customer Name',
    state: INDIAN_STATES.find((s) => s.code === d.clientState)?.name || '',
    stateCode: d.clientState,
    taxId: d.clientGstin,
  };
  const docObj = {
    type: d.type,
    number: d.number,
    issueDate: d.issueDate,
    dueDate: d.dueDate,
    status: 'sent',
    currency: 'INR',
    taxMode: d.sellerState === d.clientState ? 'gst_intra' : 'gst_inter',
    taxRate: 18,
    placeOfSupply: d.clientState,
    template: d.template,
    accentColor: d.accent,
    referenceNumber: d.refNumber,
    notes: [d.reason ? `Reason: ${d.reason}` : '', d.notes].filter(Boolean).join('\n'),
    terms: d.terms,
    items: d.items.map((it) => ({
      description: it.description,
      hsn: it.hsn,
      qty: Number(it.qty) || 0,
      rate: Number(it.rate) || 0,
      taxRate: Number(it.taxRate) || 0,
      discountPct: 0,
    })),
    payments: [],
  };
  return renderDocumentHtml(docObj, clientObj, sellerObj, { previewMode: true });
}

function renderDocGeneratorBody(docKey) {
  const d = docStates[docKey];
  const isNote = docKey === 'credit_note' || docKey === 'debit_note';
  const totals = computeDocumentTotals({
    ...d,
    taxMode: d.sellerState === d.clientState ? 'gst_intra' : 'gst_inter',
    items: d.items.map((it) => ({ ...it, qty: Number(it.qty) || 0, rate: Number(it.rate) || 0, taxRate: Number(it.taxRate) || 0 })),
  });
  return `
    <div class="bc-tool-layout" style="grid-template-columns:minmax(0,0.92fr) minmax(0,1.2fr);">
      <div class="bc-tool-panel bc-form-stack bc-no-print">
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Your Business Name</span><input type="text" class="bc-input" data-td="sellerName" value="${esc(d.sellerName)}" placeholder="Your Company" /></label>
          <label class="bc-field"><span>Document #</span><input type="text" class="bc-input" data-td="number" value="${esc(d.number)}" /></label>
        </div>
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Your State</span>
            <select class="bc-input" data-td="sellerState">${INDIAN_STATES.map((s) => `<option value="${s.code}" ${s.code === d.sellerState ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}</select>
          </label>
          <label class="bc-field"><span>Your GSTIN (optional)</span><input type="text" class="bc-input" data-td="sellerGstin" value="${esc(d.sellerGstin)}" placeholder="Leave blank if unregistered" /></label>
        </div>
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Client / Customer Name</span><input type="text" class="bc-input" data-td="clientName" value="${esc(d.clientName)}" placeholder="Customer Name" /></label>
          <label class="bc-field"><span>Place of Supply</span>
            <select class="bc-input" data-td="clientState">${INDIAN_STATES.map((s) => `<option value="${s.code}" ${s.code === d.clientState ? 'selected' : ''}>${esc(s.name)} (${s.code})</option>`).join('')}</select>
          </label>
        </div>
        ${
          isNote
            ? `<div class="bc-form-grid-2">
                <label class="bc-field"><span>Original Invoice #</span><input type="text" class="bc-input" data-td="refNumber" value="${esc(d.refNumber)}" placeholder="INV/26-27/..." /></label>
                <label class="bc-field"><span>Reason</span><input type="text" class="bc-input" data-td="reason" value="${esc(d.reason)}" /></label>
              </div>`
            : ''
        }
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Issue Date</span><input type="date" class="bc-input" data-td="issueDate" value="${esc(d.issueDate)}" /></label>
          <label class="bc-field"><span>${docKey === 'quote' ? 'Valid Until' : 'Due Date'}</span><input type="date" class="bc-input" data-td="dueDate" value="${esc(d.dueDate)}" /></label>
        </div>
        <div class="bc-form-grid-2">
          <label class="bc-field"><span>Template</span>
            <select class="bc-input" data-td="template">${INVOICE_TEMPLATES.map((t) => `<option value="${t.id}" ${t.id === d.template ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select>
          </label>
          <label class="bc-field"><span>Accent Color</span>
            <input type="color" class="bc-input" data-td="accent" value="${esc(d.accent)}" style="height:40px;padding:4px;" />
          </label>
        </div>

        <div style="border-top:1px solid var(--bc-border);padding-top:12px;">
          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;">
            <strong class="bc-text-sm">Line Items</strong>
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="td-add-item">${icon('plus', 13)} Add Item</button>
          </div>
          <div id="td-items-wrap" class="bc-form-stack" style="gap:10px;">
            ${d.items
              .map(
                (it, idx) => `
                <div style="padding:10px;border-radius:10px;background:var(--bc-bg);border:1px solid var(--bc-border);display:grid;gap:8px;">
                  <div style="display:flex;gap:8px;">
                    <input type="text" class="bc-input" data-ti="${idx}" data-tf="description" value="${esc(it.description)}" placeholder="Description" style="flex:1;" />
                    ${d.items.length > 1 ? `<button type="button" class="bc-icon-btn bc-danger-icon" data-td-del="${idx}" aria-label="Remove item">${icon('trash', 14)}</button>` : ''}
                  </div>
                  <div style="display:grid;grid-template-columns:1fr 0.7fr 1fr 0.75fr;gap:8px;">
                    <input type="text" class="bc-input" data-ti="${idx}" data-tf="hsn" value="${esc(it.hsn)}" placeholder="HSN/SAC" />
                    <input type="number" min="0" step="1" class="bc-input" data-ti="${idx}" data-tf="qty" value="${esc(it.qty)}" placeholder="Qty" />
                    <input type="number" min="0" step="0.01" class="bc-input" data-ti="${idx}" data-tf="rate" value="${esc(it.rate)}" placeholder="Rate ₹" />
                    <select class="bc-input" data-ti="${idx}" data-tf="taxRate">
                      ${[0, 5, 12, 18, 28].map((r) => `<option value="${r}" ${Number(it.taxRate) === r ? 'selected' : ''}>${r}%</option>`).join('')}
                    </select>
                  </div>
                </div>`,
              )
              .join('')}
          </div>
        </div>

        <div class="bc-mini-row" style="padding:10px 12px;border-radius:10px;background:var(--bc-primary-soft);font-size:14px;">
          <span>Total (${d.sellerState === d.clientState ? 'CGST + SGST' : 'IGST'})</span>
          <strong id="td-total-val">${esc(formatMoney(totals.total, 'INR'))}</strong>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <button type="button" class="bc-btn bc-btn-primary" id="td-print-btn">${icon('printer', 15)} Print / Save PDF</button>
          <a href="#/builder?type=${encodeURIComponent(docKey)}&template=${encodeURIComponent(d.template)}&accent=${encodeURIComponent(d.accent)}" class="bc-btn bc-btn-secondary">Save &amp; Manage in BillCraft ${icon('arrowRight', 14)}</a>
        </div>
      </div>

      <div class="bc-tool-doc-preview" id="td-preview-box">
        ${renderDocToolPreview(d)}
      </div>
    </div>
  `;
}

function renderTemplateCustomizerBody() {
  const doc = buildExampleDoc({
    type: tplCustom.type,
    number: tplCustom.type === 'quote' ? 'QT/26-27/019' : 'INV/26-27/042',
    template: tplCustom.template,
    accentColor: tplCustom.accent,
    printFormat: tplCustom.format,
  });
  return `
    <div class="bc-tool-layout" style="grid-template-columns:340px minmax(0,1fr);">
      <div class="bc-tool-panel bc-form-stack">
        <div>
          <span class="bc-text-sm" style="font-weight:600;display:block;margin-bottom:8px;">Template Design</span>
          <div class="bc-chip-row">
            ${INVOICE_TEMPLATES.map((t) => `<button type="button" class="bc-chip ${tplCustom.template === t.id ? 'is-active' : ''}" data-tc-tpl="${t.id}">${esc(t.name)}</button>`).join('')}
          </div>
        </div>
        <div>
          <span class="bc-text-sm" style="font-weight:600;display:block;margin-bottom:8px;">Print Size</span>
          <div class="bc-chip-row">
            ${PRINT_FORMATS.map((f) => `<button type="button" class="bc-chip ${tplCustom.format === f.id ? 'is-active' : ''}" data-tc-fmt="${f.id}">${esc(f.name)}</button>`).join('')}
          </div>
        </div>
        <div>
          <span class="bc-text-sm" style="font-weight:600;display:block;margin-bottom:8px;">Brand Color</span>
          <div class="bc-swatch-row">
            ${['#2563eb', '#0b192c', '#059669', '#4f46e5', '#b45309', '#be123c']
              .map((c) => `<button type="button" class="bc-swatch ${tplCustom.accent === c ? 'is-active' : ''}" data-tc-acc="${c}" style="background:${c};" aria-label="Color ${c}"></button>`)
              .join('')}
          </div>
        </div>
        <div class="bc-seg bc-seg-full">
          <button type="button" class="bc-seg-btn ${tplCustom.type === 'invoice' ? 'active' : ''}" data-tc-type="invoice">Tax Invoice</button>
          <button type="button" class="bc-seg-btn ${tplCustom.type === 'quote' ? 'active' : ''}" data-tc-type="quote">Quotation</button>
        </div>
        <a href="#/builder?type=${encodeURIComponent(tplCustom.type)}&template=${encodeURIComponent(tplCustom.template)}&accent=${encodeURIComponent(tplCustom.accent)}&format=${encodeURIComponent(tplCustom.format)}" class="bc-btn bc-btn-primary bc-btn-block">Use This Design in BillCraft ${icon('arrowRight', 15)}</a>
        <p class="bc-text-xs bc-text-muted" style="margin:0;">Preview displays illustrative example data. Clicking above opens your customized style inside the real BillCraft Builder.</p>
      </div>
      <div class="bc-tool-doc-preview" id="tc-preview-box">
        ${renderDocumentHtml(doc, EXAMPLE_CLIENT, { ...EXAMPLE_BUSINESS, template: tplCustom.template, accentColor: tplCustom.accent }, { previewMode: true, printFormat: tplCustom.format })}
      </div>
    </div>
  `;
}

function renderToolGuideSection(slug) {
  const guides = {
    'gst-calculator': {
      title: 'How Indian GST calculation works',
      points: [
        ['Exclusive vs Inclusive', 'Use Exclusive to add GST on top of your base price (Base × Rate/100). Use Inclusive when you have an MRP or total bill and need the taxable base (Gross ÷ (1 + Rate/100)).'],
        ['CGST + SGST vs IGST', 'Intra-state supplies (seller and buyer in the same state) split GST equally into CGST and SGST. Inter-state supplies charge the full rate as IGST.'],
        ['Verify before filing', 'Always confirm the applicable HSN/SAC slab and place-of-supply rules with your Chartered Accountant or official CBIC notifications.'],
      ],
      guideLink: ['#/learn/gst-basics-for-small-businesses', 'Read GST Basics Guide'],
    },
    'gst-invoice-generator': {
      title: 'What a GST tax invoice should include',
      points: [
        ['Mandatory fields', 'Include supplier name, address, GSTIN, sequential FY invoice number, issue date, buyer details, Place of Supply, HSN/SAC codes, taxable value, and CGST/SGST or IGST breakdown.'],
        ['Zero watermarks', 'Print directly to PDF from your browser (Ctrl+P / Cmd+P → Save as PDF) with no login required and zero BillCraft watermarks.'],
        ['Need client saving?', 'Open the free BillCraft workspace to save clients, track payments, deduct TDS, and export GSTR-1 JSON.'],
      ],
      guideLink: ['#/learn/how-to-prepare-a-gst-invoice', 'Read GST Invoice Checklist'],
    },
    'gstin-validator': {
      title: 'Understanding the 15-character GSTIN format',
      points: [
        ['Structure breakdown', 'Characters 1–2 are the state code, 3–12 are the business PAN, 13 is entity number, 14 is usually Z, and character 15 is the Mod-36 checksum digit.'],
        ['Checksum vs active status', 'This offline tool validates structure and checksum math mathematically. It does not query the live government GST portal for active/cancelled status.'],
        ['Why check before billing?', 'Catching a single-character typo prevents GSTR-1 B2B upload rejections and protects your client’s Input Tax Credit claim.'],
      ],
      guideLink: ['#/learn/gst-basics-for-small-businesses', 'Read GST Basics Guide'],
    },
    'quotation-generator': {
      title: 'Tips for winning client approvals faster',
      points: [
        ['Clear scope & validity', 'Itemize deliverables clearly, specify whether GST is extra, and set a validity date (e.g. 30 days) to encourage timely decisions.'],
        ['1-click invoice conversion', 'Inside the BillCraft workspace, convert an accepted quotation directly into a Tax Invoice without retyping line items.'],
        ['Add payment terms early', 'State advance deposit %, milestone dates, and revision limits so both sides share clear expectations.'],
      ],
      guideLink: ['#/learn/freelancer-finances-india', 'Read Freelancer Finance Guide'],
    },
    'profit-margin-calculator': {
      title: 'Profit margin vs markup explained simply',
      points: [
        ['Margin formula', 'Margin % = (Selling Price − Cost) ÷ Selling Price × 100. It shows how much of each revenue rupee becomes gross profit.'],
        ['Markup formula', 'Markup % = (Selling Price − Cost) ÷ Cost × 100. A 25% markup yields a 20% gross margin — confusing the two underprices goods.'],
        ['Always exclude GST', 'GST collected belongs to the government, not your margin. Toggle "GST included" when entering MRP figures.'],
      ],
      guideLink: ['#/learn/profit-margin-vs-markup-explained', 'Read Margin vs Markup Guide'],
    },
    'invoice-template-generator': {
      title: 'Choosing the right invoice layout for your business',
      points: [
        ['A4 & A5 for B2B / services', 'Clean Studio, Executive Slate, and GST Boxed (CA) highlight HSN/SAC columns, bank details, and formal tax tables clearly.'],
        ['80mm Thermal POS for retail', 'Use 80mm compact monochrome layout for quick retail counter printing without wasting paper or ink.'],
        ['Consistent brand colors', 'Pick one readable accent color and keep your logo crisp on a light background for both digital PDFs and printed copies.'],
      ],
      guideLink: ['#/templates', 'Compare All Templates'],
    },
    'credit-note-generator': {
      title: 'When to issue a GST Credit Note',
      points: [
        ['Common situations', 'Use a credit note when goods are returned, services are reduced, a post-sale discount applies, or an original tax invoice was overcharged.'],
        ['Reference original invoice', 'Always list the original invoice number and date so both your books and GSTR-1 CDNR summary stay reconciled.'],
        ['Avoid deleting issued invoices', 'Preserve sequential FY numbering by issuing a linked credit note instead of deleting or altering finalized invoices.'],
      ],
      guideLink: ['#/learn/how-to-prepare-a-gst-invoice', 'Read Invoice Guide'],
    },
    'debit-note-generator': {
      title: 'When to issue a GST Debit Note',
      points: [
        ['Common situations', 'Issue a debit note when you need to charge an additional amount, revise prices upward, or correct an underbilled tax rate on an existing invoice.'],
        ['Link to original bill', 'Clearly note the original invoice number and reason for revision to support clean audit trails and GSTR-1 reporting.'],
        ['Confirm tax split', 'Apply the same intra-state (CGST+SGST) or inter-state (IGST) treatment as the original supply.'],
      ],
      guideLink: ['#/learn/gst-basics-for-small-businesses', 'Read GST Basics Guide'],
    },
    'upi-qr-generator': {
      title: 'How offline UPI QR codes work',
      points: [
        ['100% browser-generated', 'Your QR code is built locally in JavaScript using the standard upi://pay format. Nothing is uploaded to any server.'],
        ['Fixed vs open amount', 'Leave the amount blank for reusable counter posters, or enter a fixed INR invoice total and reference note to avoid payment typos.'],
        ['Download PNG or SVG', 'Download crisp SVG for print banners or PNG for quick WhatsApp and invoice attachments. Always test-scan before sharing widely.'],
      ],
      guideLink: ['#/learn/getting-paid-faster-upi-reminders', 'Read UPI Payment Tips'],
    },
    'hsn-sac-lookup': {
      title: 'Quick guide to HSN and SAC codes in India',
      points: [
        ['HSN for goods, SAC for services', 'Harmonized System of Nomenclature (HSN) codes classify physical goods, while Services Accounting Codes (SAC, starting with 99) classify services.'],
        ['Copy with one click', 'Search by keyword or code, copy the value instantly, and paste it into your invoice line item inside BillCraft.'],
        ['Check latest notifications', 'Displayed slabs reflect common rates as reference guidance only. Verify exact applicable rates with your CA or CBIC notifications.'],
      ],
      guideLink: ['#/learn/gst-basics-for-small-businesses', 'Read GST Basics Guide'],
    },
  };
  const g = guides[slug];
  if (!g) return '';
  return `
    <section class="bc-sec bc-no-print" style="padding-top:0;">
      <div class="bc-container">
        <div class="bc-tool-panel">
          <h2 style="font-size:20px;margin:0 0 14px;">${esc(g.title)}</h2>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;">
            ${g.points
              .map(
                ([h, p]) => `<div><h3 style="font-size:15px;margin:0 0 6px;">${esc(h)}</h3><p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.6;">${esc(p)}</p></div>`,
              )
              .join('')}
          </div>
          <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
            <a href="${g.guideLink[0]}" class="bc-btn bc-btn-secondary bc-btn-sm">${esc(g.guideLink[1])} ${icon('arrowRight', 14)}</a>
            <a href="#/contact" class="bc-btn bc-btn-ghost bc-btn-sm">${icon('mail', 14)} Report an issue</a>
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderToolsView(state, slug = '') {
  if (!slug) return renderDirectoryView(state);
  const meta = getToolMeta(slug);
  if (!meta) return renderDirectoryView(state);

  let toolHtml = '';
  if (slug === 'gst-calculator') toolHtml = renderGstCalcBody();
  else if (slug === 'gstin-validator') toolHtml = renderGstinBody();
  else if (slug === 'profit-margin-calculator') toolHtml = renderMarginBody();
  else if (slug === 'upi-qr-generator') toolHtml = renderUpiBody();
  else if (slug === 'hsn-sac-lookup') toolHtml = renderHsnBody();
  else if (slug === 'gst-invoice-generator') toolHtml = renderDocGeneratorBody('invoice');
  else if (slug === 'quotation-generator') toolHtml = renderDocGeneratorBody('quote');
  else if (slug === 'credit-note-generator') toolHtml = renderDocGeneratorBody('credit_note');
  else if (slug === 'debit-note-generator') toolHtml = renderDocGeneratorBody('debit_note');
  else if (slug === 'invoice-template-generator') toolHtml = renderTemplateCustomizerBody();

  const body = `
    <section class="bc-sub-hero bc-no-print">
      <div class="bc-container">
        ${renderBreadcrumbs(meta.name)}
        <div class="bc-tool-hero-row">
          <div>
            <h1>${esc(meta.name)}</h1>
            <p>${esc(meta.shortDesc)}</p>
          </div>
          <button type="button" class="bc-btn bc-btn-secondary bc-btn-sm" id="tool-share-btn" data-tool-slug="${esc(meta.slug)}" data-tool-name="${esc(meta.name)}">${icon('share', 14)} Share Tool</button>
        </div>
      </div>
    </section>
    <section class="bc-sec" style="padding-top:40px;">
      <div class="bc-container">
        ${toolHtml}
      </div>
    </section>
    ${renderToolGuideSection(slug)}
    ${renderRelatedToolsBar(slug)}
  `;
  return renderPublicShell({ state, activePath: `/tools/${slug}`, contentHtml: body });
}

function bindToolsEvents(root, ctx, slug = '') {
  bindPublicChrome(root, ctx);
  if (!slug) return;
  trackEvent('tool_used', { tool: slug });

  root.querySelector('#tool-share-btn')?.addEventListener('click', (e) => {
    const toolSlug = e.currentTarget.dataset.toolSlug || slug;
    const toolName = e.currentTarget.dataset.toolName || 'Free Business Tool';
    shareOrCopy({
      url: buildShareUrl({ path: `tools/${toolSlug}` }),
      title: `${toolName} — Free on BillCraft`,
      text: `Try this free ${toolName} from BillCraft — works in your browser with no signup.`,
      toast: ctx.toast,
      target: toolSlug,
    });
  });

  if (slug === 'gst-calculator') {
    const refresh = () => {
      const wrap = root.querySelector('#gc-results');
      if (!wrap) return;
      const r = computeGstCalc();
      const box = root.querySelector('.bc-tool-layout');
      if (box) {
        const tmp = document.createElement('div');
        tmp.innerHTML = renderGstCalcBody();
        const nextResults = tmp.querySelector('#gc-results');
        if (nextResults) wrap.innerHTML = nextResults.innerHTML;
        bindCopyBtn();
      }
    };
    const bindCopyBtn = () => {
      root.querySelector('#gc-copy-btn')?.addEventListener('click', async () => {
        const r = computeGstCalc();
        const txt = `Base: ${formatMoney(r.base, 'INR')}\nGST (${calcState.rate}%): ${formatMoney(r.gst, 'INR')}\nTotal: ${formatMoney(r.gross, 'INR')}`;
        try {
          await navigator.clipboard.writeText(txt);
          ctx.toast?.('GST breakdown copied!', 'success');
        } catch {
          ctx.toast?.('Copy failed — please select and copy manually.', 'info');
        }
      });
    };
    root.querySelector('#gc-amount')?.addEventListener('input', (e) => { calcState.amount = e.target.value; refresh(); });
    root.querySelector('#gc-rate-custom')?.addEventListener('input', (e) => { calcState.rate = Number(e.target.value) || 0; refresh(); });
    root.querySelectorAll('[data-gc-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        calcState.mode = b.dataset.gcMode;
        ctx.rerender();
      }),
    );
    root.querySelectorAll('[data-gc-rate]').forEach((b) =>
      b.addEventListener('click', () => {
        calcState.rate = Number(b.dataset.gcRate);
        ctx.rerender();
      }),
    );
    root.querySelectorAll('[data-gc-supply]').forEach((b) =>
      b.addEventListener('click', () => {
        calcState.supply = b.dataset.gcSupply;
        ctx.rerender();
      }),
    );
    bindCopyBtn();
  }

  if (slug === 'gstin-validator') {
    root.querySelector('#gv-input')?.addEventListener('input', (e) => {
      gstinInput = e.target.value.toUpperCase();
      const tmp = document.createElement('div');
      tmp.innerHTML = renderGstinBody();
      const nextRes = tmp.querySelector('#gv-results');
      const cur = root.querySelector('#gv-results');
      if (nextRes && cur) cur.innerHTML = nextRes.innerHTML;
    });
  }

  if (slug === 'profit-margin-calculator') {
    const refresh = () => {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderMarginBody();
      const next = tmp.querySelector('#pm-results');
      const cur = root.querySelector('#pm-results');
      if (next && cur) cur.innerHTML = next.innerHTML;
    };
    root.querySelector('#pm-cost')?.addEventListener('input', (e) => { marginState.cost = e.target.value; refresh(); });
    root.querySelector('#pm-sell')?.addEventListener('input', (e) => { marginState.sell = e.target.value; refresh(); });
    root.querySelector('#pm-gst')?.addEventListener('change', (e) => { marginState.gstRate = Number(e.target.value); refresh(); });
    root.querySelector('#pm-incl')?.addEventListener('change', (e) => { marginState.gstIncluded = e.target.checked; refresh(); });
  }

  if (slug === 'upi-qr-generator') {
    const bindQrActions = () => {
      root.querySelector('#uq-dl-png')?.addEventListener('click', () => {
        const svgEl = root.querySelector('#uq-results svg');
        if (!svgEl) return;
        const svgBlob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = 512;
          canvas.height = 512;
          const ctx2d = canvas.getContext('2d');
          ctx2d.fillStyle = '#ffffff';
          ctx2d.fillRect(0, 0, 512, 512);
          ctx2d.imageSmoothingEnabled = false;
          ctx2d.drawImage(img, 0, 0, 512, 512);
          URL.revokeObjectURL(svgUrl);
          canvas.toBlob((pngBlob) => {
            if (!pngBlob) return;
            const pngUrl = URL.createObjectURL(pngBlob);
            const a = document.createElement('a');
            a.href = pngUrl;
            a.download = `upi-qr-${(upiState.payeeName || 'billcraft').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
            a.click();
            setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
            ctx.toast?.('UPI QR PNG downloaded!', 'success');
          }, 'image/png');
        };
        img.onerror = () => {
          URL.revokeObjectURL(svgUrl);
          ctx.toast?.('PNG export failed — try SVG download.', 'warning');
        };
        img.src = svgUrl;
      });
      root.querySelector('#uq-dl-svg')?.addEventListener('click', () => {
        const svgEl = root.querySelector('#uq-results svg');
        if (!svgEl) return;
        const blob = new Blob([svgEl.outerHTML], { type: 'image/svg+xml' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `upi-qr-${(upiState.payeeName || 'billcraft').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.svg`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        ctx.toast?.('UPI QR SVG downloaded!', 'success');
      });
      root.querySelector('#uq-copy-uri')?.addEventListener('click', async () => {
        const uri = buildUpiUri({
          upiId: upiState.upiId.trim(),
          payeeName: upiState.payeeName.trim() || 'Merchant',
          amount: Number(upiState.amount) || 0,
          note: upiState.note.trim(),
        });
        try {
          await navigator.clipboard.writeText(uri);
          ctx.toast?.('UPI payment link copied!', 'success');
        } catch {
          ctx.toast?.('Could not copy link.', 'info');
        }
      });
    };
    const refresh = () => {
      const tmp = document.createElement('div');
      tmp.innerHTML = renderUpiBody();
      const next = tmp.querySelector('#uq-results');
      const cur = root.querySelector('#uq-results');
      if (next && cur) {
        cur.innerHTML = next.innerHTML;
        bindQrActions();
      }
    };
    root.querySelector('#uq-id')?.addEventListener('input', (e) => { upiState.upiId = e.target.value; refresh(); });
    root.querySelector('#uq-name')?.addEventListener('input', (e) => { upiState.payeeName = e.target.value; refresh(); });
    root.querySelector('#uq-amount')?.addEventListener('input', (e) => { upiState.amount = e.target.value; refresh(); });
    root.querySelector('#uq-note')?.addEventListener('input', (e) => { upiState.note = e.target.value; refresh(); });
    bindQrActions();
  }

  if (slug === 'hsn-sac-lookup') {
    const bindCopyCodes = () => {
      root.querySelectorAll('[data-copy-code]').forEach((btn) =>
        btn.addEventListener('click', async () => {
          try {
            await navigator.clipboard.writeText(btn.dataset.copyCode);
            ctx.toast?.(`Copied code ${btn.dataset.copyCode}`, 'success');
          } catch {
            ctx.toast?.(`Code: ${btn.dataset.copyCode}`, 'info');
          }
        }),
      );
    };
    root.querySelector('#hsn-search')?.addEventListener('input', (e) => {
      hsnQuery = e.target.value;
      const tmp = document.createElement('div');
      tmp.innerHTML = renderHsnBody();
      const nextBody = tmp.querySelector('#hsn-tbody');
      const cur = root.querySelector('#hsn-tbody');
      if (nextBody && cur) {
        cur.innerHTML = nextBody.innerHTML;
        bindCopyCodes();
      }
    });
    root.querySelectorAll('[data-hsn-filter]').forEach((b) =>
      b.addEventListener('click', () => {
        hsnFilter = b.dataset.hsnFilter;
        ctx.rerender();
      }),
    );
    bindCopyCodes();
  }

  const docMap = {
    'gst-invoice-generator': 'invoice',
    'quotation-generator': 'quote',
    'credit-note-generator': 'credit_note',
    'debit-note-generator': 'debit_note',
  };
  if (docMap[slug]) {
    const key = docMap[slug];
    const d = docStates[key];
    const updatePreview = () => {
      const box = root.querySelector('#td-preview-box');
      if (box) box.innerHTML = renderDocToolPreview(d);
      const totals = computeDocumentTotals({
        ...d,
        taxMode: d.sellerState === d.clientState ? 'gst_intra' : 'gst_inter',
        items: d.items.map((it) => ({ ...it, qty: Number(it.qty) || 0, rate: Number(it.rate) || 0, taxRate: Number(it.taxRate) || 0 })),
      });
      const totEl = root.querySelector('#td-total-val');
      if (totEl) totEl.textContent = formatMoney(totals.total, 'INR');
    };
    root.querySelectorAll('[data-td]').forEach((el) => {
      el.addEventListener('input', () => { d[el.dataset.td] = el.value; updatePreview(); });
      el.addEventListener('change', () => { d[el.dataset.td] = el.value; updatePreview(); });
    });
    root.querySelectorAll('[data-ti]').forEach((el) => {
      const handler = () => {
        const idx = Number(el.dataset.ti);
        if (d.items[idx]) d.items[idx][el.dataset.tf] = el.value;
        updatePreview();
      };
      el.addEventListener('input', handler);
      el.addEventListener('change', handler);
    });
    root.querySelector('#td-add-item')?.addEventListener('click', () => {
      d.items.push({ description: 'New Item', hsn: '', qty: 1, rate: 0, taxRate: 18 });
      ctx.rerender();
    });
    root.querySelectorAll('[data-td-del]').forEach((b) =>
      b.addEventListener('click', () => {
        d.items.splice(Number(b.dataset.tdDel), 1);
        ctx.rerender();
      }),
    );
    root.querySelector('#td-print-btn')?.addEventListener('click', () => window.print());
  }

  if (slug === 'invoice-template-generator') {
    root.querySelectorAll('[data-tc-tpl]').forEach((b) =>
      b.addEventListener('click', () => { tplCustom.template = b.dataset.tcTpl; ctx.rerender(); }),
    );
    root.querySelectorAll('[data-tc-fmt]').forEach((b) =>
      b.addEventListener('click', () => { tplCustom.format = b.dataset.tcFmt; ctx.rerender(); }),
    );
    root.querySelectorAll('[data-tc-acc]').forEach((b) =>
      b.addEventListener('click', () => { tplCustom.accent = b.dataset.tcAcc; ctx.rerender(); }),
    );
    root.querySelectorAll('[data-tc-type]').forEach((b) =>
      b.addEventListener('click', () => { tplCustom.type = b.dataset.tcType; ctx.rerender(); }),
    );
  }
}

Object.defineProperty(__exp, "getToolMeta", { get: () => getToolMeta, enumerable: true });
Object.defineProperty(__exp, "renderToolsView", { get: () => renderToolsView, enumerable: true });
Object.defineProperty(__exp, "bindToolsEvents", { get: () => bindToolsEvents, enumerable: true });
Object.defineProperty(__exp, "FREE_TOOLS", { get: () => FREE_TOOLS, enumerable: true });

  };
  __mods["src/data/hsn_sac.js"] = function(__exp, __req) {
/**
 * Curated reference list of common Indian HSN (goods) & SAC (services) codes
 * with typical GST slab rates. Always verify the exact current rate for your
 * specific supply with your CA or CBIC notifications before filing.
 */
const HSN_SAC_DATABASE = [
  // Services (SAC - 99xx)
  { code: '998314', type: 'SAC', rate: 18, category: 'IT & Software', desc: 'Information technology design and development services (custom software, web apps, mobile apps)' },
  { code: '998313', type: 'SAC', rate: 18, category: 'IT & Software', desc: 'Information technology consulting and support services' },
  { code: '998315', type: 'SAC', rate: 18, category: 'IT & Software', desc: 'Hosting and information technology infrastructure provisioning services' },
  { code: '998316', type: 'SAC', rate: 18, category: 'IT & Software', desc: 'IT infrastructure and network management services' },
  { code: '998319', type: 'SAC', rate: 18, category: 'IT & Software', desc: 'Other information technology services n.e.c.' },
  { code: '998361', type: 'SAC', rate: 18, category: 'Marketing & Ads', desc: 'Advertising services (digital marketing, SEO, paid ads campaigns, media strategy)' },
  { code: '998363', type: 'SAC', rate: 18, category: 'Marketing & Ads', desc: 'Sale of advertising space in print media / online' },
  { code: '998365', type: 'SAC', rate: 18, category: 'Marketing & Ads', desc: 'Sale of Internet advertising space' },
  { code: '998391', type: 'SAC', rate: 18, category: 'Design & Creative', desc: 'Specialty design services (UI/UX, graphic design, branding, interior design)' },
  { code: '998386', type: 'SAC', rate: 18, category: 'Design & Creative', desc: 'Photographic and videographic processing / editing services' },
  { code: '998382', type: 'SAC', rate: 18, category: 'Design & Creative', desc: 'Photography services' },
  { code: '998311', type: 'SAC', rate: 18, category: 'Consulting', desc: 'Management consulting and management services' },
  { code: '998312', type: 'SAC', rate: 18, category: 'Consulting', desc: 'Business consulting services' },
  { code: '998222', type: 'SAC', rate: 18, category: 'Accounting & Legal', desc: 'Accounting, auditing, bookkeeping and tax return preparation services' },
  { code: '998223', type: 'SAC', rate: 18, category: 'Accounting & Legal', desc: 'Bookkeeping services except tax returns' },
  { code: '998211', type: 'SAC', rate: 18, category: 'Accounting & Legal', desc: 'Legal advisory and representation services' },
  { code: '998321', type: 'SAC', rate: 18, category: 'Architecture & Eng.', desc: 'Architectural advisory services' },
  { code: '998331', type: 'SAC', rate: 18, category: 'Architecture & Eng.', desc: 'Engineering advisory services' },
  { code: '998399', type: 'SAC', rate: 18, category: 'Professional Services', desc: 'Other professional, technical and business services n.e.c.' },
  { code: '999293', type: 'SAC', rate: 18, category: 'Education & Training', desc: 'Commercial training and coaching services' },
  { code: '998511', type: 'SAC', rate: 18, category: 'HR & Staffing', desc: 'Executive / retained search services' },
  { code: '998512', type: 'SAC', rate: 18, category: 'HR & Staffing', desc: 'Permanent placement services' },
  { code: '998596', type: 'SAC', rate: 18, category: 'Events & Ops', desc: 'Events, exhibitions, conventions and trade shows organization' },
  { code: '998711', type: 'SAC', rate: 18, category: 'Maintenance & Repair', desc: 'Maintenance and repair services of fabricated metal products' },
  { code: '998713', type: 'SAC', rate: 18, category: 'Maintenance & Repair', desc: 'Maintenance and repair services of computers and peripheral equipment' },
  { code: '996511', type: 'SAC', rate: 5, category: 'Logistics & Transport', desc: 'Road transport services of goods (GTA — commonly 5% RCM or 12% forward charge)' },
  { code: '996812', type: 'SAC', rate: 18, category: 'Logistics & Transport', desc: 'Courier services' },
  { code: '997212', type: 'SAC', rate: 18, category: 'Real Estate & Rent', desc: 'Rental or leasing services involving own or leased non-residential property' },
  { code: '996331', type: 'SAC', rate: 5, category: 'Food & Hospitality', desc: 'Restaurant services (non-specified premises; typically 5% without ITC)' },
  { code: '998912', type: 'SAC', rate: 18, category: 'Printing & Publishing', desc: 'Printing and reproduction services of recorded media' },
  { code: '999729', type: 'SAC', rate: 18, category: 'Personal Care', desc: 'Beauty, salon and wellness services' },
  { code: '999311', type: 'SAC', rate: 0, category: 'Healthcare', desc: 'Inpatient / clinical healthcare services by authorized practitioners (generally exempt)' },

  // Goods (HSN)
  { code: '8471', type: 'HSN', rate: 18, category: 'Electronics & IT', desc: 'Automatic data processing machines — laptops, desktop computers, servers' },
  { code: '8517', type: 'HSN', rate: 18, category: 'Electronics & IT', desc: 'Smartphones, mobile phones, routers, networking & telecom apparatus' },
  { code: '8443', type: 'HSN', rate: 18, category: 'Electronics & IT', desc: 'Printers, POS thermal receipt printers, copiers, ink cartridges' },
  { code: '8528', type: 'HSN', rate: 18, category: 'Electronics & IT', desc: 'Monitors, projectors and display units (check size threshold for 28% TVs)' },
  { code: '8504', type: 'HSN', rate: 18, category: 'Electronics & IT', desc: 'Electrical transformers, chargers, power adapters, UPS units' },
  { code: '8507', type: 'HSN', rate: 18, category: 'Electronics & IT', desc: 'Lithium-ion / rechargeable batteries (non-lead-acid)' },
  { code: '8518', type: 'HSN', rate: 18, category: 'Electronics & IT', desc: 'Microphones, speakers, headphones, audio amplifiers' },
  { code: '9403', type: 'HSN', rate: 18, category: 'Furniture & Office', desc: 'Other furniture and parts (office desks, wooden/metal racks, cabinets)' },
  { code: '9401', type: 'HSN', rate: 18, category: 'Furniture & Office', desc: 'Seats and office chairs' },
  { code: '4820', type: 'HSN', rate: 12, category: 'Stationery & Paper', desc: 'Notebooks, registers, account books, letter pads, diaries' },
  { code: '4802', type: 'HSN', rate: 12, category: 'Stationery & Paper', desc: 'Uncoated paper used for writing, printing or graphic purposes (A4 copier paper)' },
  { code: '4901', type: 'HSN', rate: 0, category: 'Books & Print', desc: 'Printed books, brochures, leaflets and similar printed matter (exempt)' },
  { code: '4911', type: 'HSN', rate: 12, category: 'Books & Print', desc: 'Commercial printed matter, catalogues, posters, flyers' },
  { code: '6109', type: 'HSN', rate: 5, category: 'Apparel & Textiles', desc: 'T-shirts, singlets and vests, knitted (5% up to threshold, verify value band)' },
  { code: '6205', type: 'HSN', rate: 5, category: 'Apparel & Textiles', desc: 'Men’s or boys’ shirts (verify current value-based slab with CA)' },
  { code: '6206', type: 'HSN', rate: 5, category: 'Apparel & Textiles', desc: 'Women’s or girls’ blouses, shirts and shirt-blouses' },
  { code: '6404', type: 'HSN', rate: 12, category: 'Footwear', desc: 'Footwear with outer soles of rubber/plastics and textile uppers' },
  { code: '3304', type: 'HSN', rate: 18, category: 'Beauty & Cosmetics', desc: 'Beauty or make-up preparations and skincare products' },
  { code: '3004', type: 'HSN', rate: 12, category: 'Pharma & Medical', desc: 'Medicaments put up in measured doses / retail pack (most standard medicines)' },
  { code: '9018', type: 'HSN', rate: 12, category: 'Pharma & Medical', desc: 'Instruments and appliances used in medical, surgical, or dental sciences' },
  { code: '2106', type: 'HSN', rate: 18, category: 'Food & FMCG', desc: 'Food preparations not elsewhere specified (health mixes, packaged food)' },
  { code: '0902', type: 'HSN', rate: 5, category: 'Food & FMCG', desc: 'Tea, whether or not flavoured (packaged)' },
  { code: '0901', type: 'HSN', rate: 5, category: 'Food & FMCG', desc: 'Coffee, whether or not roasted or decaffeinated' },
  { code: '7326', type: 'HSN', rate: 18, category: 'Hardware & Industrial', desc: 'Other articles of iron or steel' },
  { code: '3926', type: 'HSN', rate: 18, category: 'Packaging & Plastic', desc: 'Other articles of plastics, containers and packaging materials' },
  { code: '4819', type: 'HSN', rate: 12, category: 'Packaging & Plastic', desc: 'Cartons, boxes and cases of corrugated paper or paperboard' },
  { code: '8708', type: 'HSN', rate: 28, category: 'Automotive', desc: 'Parts and accessories of motor vehicles (commonly 28% GST)' },
];

Object.defineProperty(__exp, "HSN_SAC_DATABASE", { get: () => HSN_SAC_DATABASE, enumerable: true });

  };
  __req("src/main.js");
})();