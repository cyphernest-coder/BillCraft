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

export function setPageMeta({ title, description, canonicalPath = '', noindex = false }) {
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
