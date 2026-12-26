/**
 * Privacy-conscious product event measurement helper.
 * Emits ONLY non-sensitive event names and coarse category labels to window.dataLayer.
 * Never transmits invoice amounts, client names, GSTINs, emails, or financial records.
 */
export function trackEvent(eventName, params = {}) {
  try {
    if (typeof window === 'undefined') return;
    const safeEvent = String(eventName || '').replace(/[^a-z0-9_]/gi, '_').slice(0, 48);
    if (!safeEvent) return;
    const allowedKeys = ['tool', 'doc_type', 'format', 'template', 'source', 'step', 'category'];
    const safeParams = {};
    for (const key of allowedKeys) {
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
