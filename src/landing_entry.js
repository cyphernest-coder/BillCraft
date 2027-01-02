import { recordVisitAttribution, trackEvent } from './lib/analytics.js';
import { getCurrentUser } from './lib/auth.js';
import { esc } from './lib/format.js';
import { getState, setActiveUser, subscribe, updateState } from './lib/store.js';
import { bindLandingEvents, renderLandingView } from './views/landing.js';

setActiveUser(getCurrentUser());

let fullAppState = 'idle'; // idle | loading | loaded
let landingActive = true;

function getStatelessPayToken() {
  try {
    const qs = new URLSearchParams(window.location.search);
    if (qs.get('pay')) return qs.get('pay');
  } catch {
    // ignore
  }
  const raw = window.location.hash || '';
  return raw.startsWith('#/pay?') ? '1' : '';
}

function isLandingHash() {
  if (getStatelessPayToken()) return false;
  const raw = window.location.hash || '';
  if (!raw || raw === '#' || raw === '#/' || raw === '#/home' || raw === '#/pricing') return true;
  if (raw.startsWith('#/?') || raw.startsWith('#/home?') || raw.startsWith('#/pricing?')) return true;
  if (raw.startsWith('#') && !raw.startsWith('#/')) return true; // in-page anchor like #features
  return false;
}

function loadFullApp() {
  landingActive = false;
  if (fullAppState !== 'idle') return;
  fullAppState = 'loading';
  window.__BC_LANDING_HANDOFF__ = true;

  const assets = window.__BC_ASSETS__ || {};
  if (assets.styles && !document.querySelector('link[data-bc-full-css]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = assets.styles;
    link.setAttribute('data-bc-full-css', '1');
    document.head.appendChild(link);
  }

  const script = document.createElement('script');
  script.src = assets.app || './app.js';
  script.onload = () => {
    fullAppState = 'loaded';
  };
  script.onerror = () => {
    fullAppState = 'idle';
    showToast('Could not load workspace bundle. Please refresh and try again.', 'error');
  };
  document.head.appendChild(script);
}

function applyTheme() {
  const theme = getState()?.ui?.theme || 'light';
  document.documentElement.setAttribute('data-theme', theme);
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

const ctx = {
  getState,
  updateState,
  toast: showToast,
  rerender: () => renderLanding(),
};

function renderLanding() {
  if (!landingActive) return;
  applyTheme();
  const root = document.getElementById('app');
  if (!root) return;
  root.innerHTML = renderLandingView(getState());
  bindLandingEvents(root, ctx);
}

const onHashChange = () => {
  if (!isLandingHash()) {
    window.removeEventListener('hashchange', onHashChange);
    loadFullApp();
    return;
  }
  const h = window.location.hash || '';
  if (h.startsWith('#') && !h.startsWith('#/')) return;
  renderLanding();
};

const unsub = subscribe(() => {
  if (!landingActive) {
    unsub();
    return;
  }
  renderLanding();
});

if (!isLandingHash()) {
  loadFullApp();
} else {
  window.addEventListener('hashchange', onHashChange);
  trackEvent('app_boot');
  recordVisitAttribution();
  trackEvent('page_view', { page_type: 'landing' });
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => renderLanding(), { once: true });
  } else {
    renderLanding();
  }
}
