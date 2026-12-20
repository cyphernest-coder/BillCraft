import { APP_CONFIG } from '../config/pricing.js';
import { LICENSE_KEY, countDocsInCurrentMonth, getState } from './store.js';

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

export function subscribeLicense(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getLicense() {
  return licenseState;
}

export function isPro() {
  if (APP_CONFIG.freeForNow) return true;
  return licenseState.plan === 'pro_preview' || licenseState.plan === 'pro_verified';
}

export function isFreeForNow() {
  return Boolean(APP_CONFIG.freeForNow);
}

export function isPreviewPro() {
  return licenseState.plan === 'pro_preview';
}

export function setProPreview(enabled) {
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

export function clearLicense() {
  licenseState = defaultLicense();
  saveLicense();
  notify();
}

/**
 * Verifies a paid license key against the owner's configured backend endpoint.
 * Never fabricates or hardcodes fake license keys as "paid".
 */
export async function activateLicenseKey(rawKey) {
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

export function checkClientLimit(state = getState()) {
  if (isPro()) return { allowed: true, current: state.clients.length, max: Infinity };
  const max = APP_CONFIG.freeLimits.maxClients;
  const current = state.clients.length;
  return { allowed: current < max, current, max };
}

export function checkDocLimit(state = getState()) {
  if (isPro()) return { allowed: true, current: countDocsInCurrentMonth(state.documents), max: Infinity };
  const max = APP_CONFIG.freeLimits.maxDocsPerMonth;
  const current = countDocsInCurrentMonth(state.documents);
  return { allowed: current < max, current, max };
}

export function canUseFeature(feature) {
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
