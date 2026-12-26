import { APP_CONFIG } from '../config/pricing.js';
import { sanitizeRefTag, trackEvent } from './analytics.js';

export function buildShareUrl({ path = '', refTag = '' } = {}) {
  const base = APP_CONFIG.websiteUrl.endsWith('/') ? APP_CONFIG.websiteUrl : `${APP_CONFIG.websiteUrl}/`;
  const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
  const cleanTag = sanitizeRefTag(refTag);
  const urlPath = cleanPath ? `${base}${cleanPath}/` : base;
  return cleanTag ? `${urlPath}?ref=${encodeURIComponent(cleanTag)}` : urlPath;
}

export async function shareOrCopy({ url, title = 'BillCraft', text = '', toast, target = 'site' } = {}) {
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
