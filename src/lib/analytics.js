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

export function sanitizeRefTag(raw) {
  return String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '')
    .slice(0, 24);
}

export function classifyReferrerHost(referrerStr = '', ownHost = '') {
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

export function trackEvent(eventName, params = {}) {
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
export function recordVisitAttribution() {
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

export function getVisitAttributionSummary() {
  return readVisitMeta();
}
