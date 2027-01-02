import { execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

/**
 * Zero-dependency ES module bundler that wraps each source file in an isolated
 * function scope (no top-level collisions) and writes a self-contained dist/ folder
 * that works on any static host OR directly via file:// in a browser.
 */

const rootDir = path.dirname(fileURLToPath(import.meta.url));
const entryFile = path.join(rootDir, 'src', 'main.js');
const cssFile = path.join(rootDir, 'src', 'styles', 'main.css');
const distDir = path.join(rootDir, 'dist');

const modules = new Map(); // id -> transformed code

function toId(absPath) {
  return path.relative(rootDir, absPath).replace(/\\/g, '/');
}

function resolveImport(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec);
  if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;
  if (fs.existsSync(base + '.js')) return base + '.js';
  throw new Error(`Cannot resolve "${spec}" from ${toId(fromFile)}`);
}

function transformModule(absPath) {
  const id = toId(absPath);
  if (modules.has(id)) return id;
  modules.set(id, ''); // reserve to tolerate cycles

  let code = fs.readFileSync(absPath, 'utf8');
  const deps = [];

  // 1. Rewrite static imports: import { a, b as c } from './x.js';
  code = code.replace(
    /^import\s+\{([^}]+)\}\s+from\s+['"]([^'"]+)['"];?\s*$/gm,
    (_, specs, specPath) => {
      const target = resolveImport(absPath, specPath);
      const targetId = transformModule(target);
      deps.push(targetId);
      const destructured = specs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((part) => {
          const m = part.match(/^(\w+)\s+as\s+(\w+)$/);
          return m ? `${m[1]}: ${m[2]}` : part;
        })
        .join(', ');
      return `const { ${destructured} } = __req(${JSON.stringify(targetId)});`;
    },
  );

  // 2. Rewrite export { a, b as c };
  code = code.replace(/^export\s+\{([^}]+)\};?\s*$/gm, (_, specs) => {
    return specs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((part) => {
        const m = part.match(/^(\w+)\s+as\s+(\w+)$/);
        const localName = m ? m[1] : part;
        const expName = m ? m[2] : part;
        return `Object.defineProperty(__exp, ${JSON.stringify(expName)}, { get: () => ${localName}, enumerable: true });`;
      })
      .join('\n');
  });

  // 3. Track exported declarations (function, async function, const, let)
  const exportedNames = [];
  code = code.replace(
    /^export\s+(async\s+)?function\s+(\w+)/gm,
    (_, isAsync, name) => {
      exportedNames.push(name);
      return `${isAsync || ''}function ${name}`;
    },
  );
  code = code.replace(
    /^export\s+(const|let)\s+(\w+)/gm,
    (_, kind, name) => {
      exportedNames.push(name);
      return `${kind} ${name}`;
    },
  );

  if (exportedNames.length > 0) {
    const getters = exportedNames
      .map((name) => `Object.defineProperty(__exp, ${JSON.stringify(name)}, { get: () => ${name}, enumerable: true });`)
      .join('\n');
    code = `${code}\n${getters}\n`;
  }

  modules.set(id, code);
  return id;
}

const entryId = transformModule(entryFile);

const bundleParts = [
  '(() => {',
  '  const __mods = Object.create(null);',
  '  const __cache = Object.create(null);',
  '  function __req(id) {',
  '    if (__cache[id]) return __cache[id].exports;',
  '    const mod = { exports: {} };',
  '    __cache[id] = mod;',
  '    __mods[id](mod.exports, __req);',
  '    return mod.exports;',
  '  }',
];

for (const [id, modCode] of modules.entries()) {
  bundleParts.push(`  __mods[${JSON.stringify(id)}] = function(__exp, __req) {\n${modCode}\n  };`);
}

bundleParts.push(`  __req(${JSON.stringify(entryId)});`);
bundleParts.push('})();');

function minifyCss(css) {
  let out = '';
  let i = 0;
  const n = css.length;
  let quote = '';
  while (i < n) {
    const ch = css[i];
    const next = css[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\' && next) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) quote = '';
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (ch === '/' && next === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? n : end + 2;
      continue;
    }
    if (ch === ' ' || ch === '\n' || ch === '\r' || ch === '\t') {
      let j = i;
      while (j < n && (css[j] === ' ' || css[j] === '\n' || css[j] === '\r' || css[j] === '\t')) j++;
      const prev = out[out.length - 1] || '';
      const after = css[j] || '';
      const noSpaceAround = '{};:,>';
      if (prev && after && !noSpaceAround.includes(prev) && !noSpaceAround.includes(after)) {
        out += ' ';
      }
      i = j;
      continue;
    }
    if (ch === ';' && css[i + 1] === '}') {
      i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out.trim();
}

function minifyJsSafe(code) {
  // Conservative zero-dependency minifier: removes blank lines, leading indentation,
  // and full-line comments while preserving template literals, strings, and regexes intact.
  const lines = code.split(/\r?\n/);
  const out = [];
  let inBlockComment = false;
  let inTemplate = false;
  for (let li = 0; li < lines.length; li++) {
    const raw = lines[li];
    const trimmed = raw.trim();
    if (!inTemplate) {
      if (inBlockComment) {
        const end = raw.indexOf('*/');
        if (end !== -1) {
          inBlockComment = false;
          const rest = raw.slice(end + 2).trim();
          if (rest) out.push(rest);
        }
        continue;
      }
      if (!trimmed) continue;
      if (trimmed.startsWith('//')) continue;
      if (trimmed.startsWith('/*')) {
        const end = trimmed.indexOf('*/', 2);
        if (end === -1) {
          inBlockComment = true;
          continue;
        }
        const rest = trimmed.slice(end + 2).trim();
        if (!rest) continue;
        out.push(rest);
        continue;
      }
    }
    // Track backtick template literal state safely (outside quotes/escapes)
    let inSingle = false;
    let inDouble = false;
    let escaped = false;
    for (let ci = 0; ci < raw.length; ci++) {
      const c = raw[ci];
      if (escaped) {
        escaped = false;
        continue;
      }
      if (c === '\\') {
        escaped = true;
        continue;
      }
      if (!inTemplate && !inDouble && c === "'") {
        inSingle = !inSingle;
      } else if (!inTemplate && !inSingle && c === '"') {
        inDouble = !inDouble;
      } else if (!inSingle && !inDouble && c === '`') {
        inTemplate = !inTemplate;
      }
    }
    out.push(inTemplate || raw.includes('`') ? raw : trimmed);
  }
  const minified = out.join('\n');
  // Safety verification: ensure minified bundle parses cleanly as valid JS
  new vm.Script(minified, { filename: 'app.js' });
  return minified;
}

function buildBundleParts(targetEntryFile, targetMap) {
  const prevEntries = new Map(modules);
  modules.clear();
  const resolvedEntryId = transformModule(targetEntryFile);
  const localMods = new Map(modules);
  modules.clear();
  for (const [k, v] of prevEntries.entries()) modules.set(k, v);
  if (targetMap) {
    for (const [k, v] of localMods.entries()) targetMap.set(k, v);
  }
  const parts = [
    '(() => {',
    'const __mods = Object.create(null);',
    'const __cache = Object.create(null);',
    'function __req(id) {',
    'if (__cache[id]) return __cache[id].exports;',
    'const mod = { exports: {} };',
    '__cache[id] = mod;',
    '__mods[id](mod.exports, __req);',
    'return mod.exports;',
    '}',
  ];
  for (const [id, modCode] of localMods.entries()) {
    parts.push(`__mods[${JSON.stringify(id)}] = function(__exp, __req) {\n${modCode}\n};`);
  }
  parts.push(`__req(${JSON.stringify(resolvedEntryId)});`);
  parts.push('})();');
  return { code: parts.join('\n'), moduleCount: localMods.size };
}

const fullBuilt = buildBundleParts(entryFile, modules);
const landingEntryFile = path.join(rootDir, 'src', 'landing_entry.js');
const landingBuilt = fs.existsSync(landingEntryFile) ? buildBundleParts(landingEntryFile) : null;

const rawJsOut = fullBuilt.code;
const jsOut = minifyJsSafe(rawJsOut);
const appJsHash = crypto.createHash('sha256').update(jsOut).digest('hex').slice(0, 10);

const landingJsOut = landingBuilt ? minifyJsSafe(landingBuilt.code) : null;
const landingJsHash = landingJsOut ? crypto.createHash('sha256').update(landingJsOut).digest('hex').slice(0, 10) : '';

const publicCssFile = path.join(rootDir, 'src', 'styles', 'public.css');
const rawPublicCss = fs.existsSync(publicCssFile) ? fs.readFileSync(publicCssFile, 'utf8') : '';
const rawMainCss = fs.readFileSync(cssFile, 'utf8');
const rawCssOut = rawMainCss + (rawPublicCss ? `\n\n${rawPublicCss}` : '');
const cssOut = minifyCss(rawCssOut);
const stylesHash = crypto.createHash('sha256').update(cssOut).digest('hex').slice(0, 10);
const publicCssCriticalOut = minifyCss(
  `*,*::before,*::after{box-sizing:border-box;}html,body{margin:0;padding:0;}body{font-family:var(--bc-font,"Inter",sans-serif);color:var(--bc-text);background:var(--bc-bg);overflow-x:clip;}\n${rawPublicCss}\n.bc-badge{display:inline-flex;align-items:center;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:600;line-height:1.2;white-space:nowrap;}\n.bc-badge-paid,.bc-badge-accepted{background:var(--bc-emerald-soft);color:var(--bc-emerald-text);}\n.bc-badge-overdue,.bc-badge-declined{background:var(--bc-danger-soft);color:var(--bc-danger);}\n.bc-badge-neutral{background:var(--bc-surface-2);color:var(--bc-text-muted);}\n.bc-badge-sent{background:var(--bc-info-soft);color:var(--bc-info);}\n.bc-badge-partial{background:var(--bc-warn-soft);color:var(--bc-warn);}\n.bc-faq-list{display:flex;flex-direction:column;gap:10px;}\n.bc-faq-item{background:var(--bc-surface);border:1px solid var(--bc-border);border-radius:10px;padding:16px 20px;}\n.bc-faq-item summary{cursor:pointer;font-weight:600;font-size:15px;list-style:none;min-height:28px;line-height:1.45;display:flex;align-items:center;justify-content:space-between;}\n.bc-faq-item summary::-webkit-details-marker{display:none;}\n.bc-faq-item p{margin:10px 0 0;color:var(--bc-text-muted);font-size:14px;line-height:1.6;}\n.bc-toast{position:fixed;bottom:20px;right:20px;z-index:999;background:var(--bc-navy-900,#0b192c);color:#fff;padding:12px 16px;border-radius:10px;font-size:13.5px;font-weight:500;box-shadow:0 12px 32px rgba(11,25,44,.22);opacity:0;transform:translateY(10px);transition:opacity .2s,transform .2s;}\n.bc-toast.show{opacity:1;transform:translateY(0);}\n.bc-toast-error{background:#b91c1c;}\n.bc-toast-success{background:#047857;}`
);

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

fs.writeFileSync(path.join(distDir, 'app.js'), jsOut, 'utf8');
if (landingJsOut) {
  fs.writeFileSync(path.join(distDir, 'app-landing.js'), landingJsOut, 'utf8');
}
fs.writeFileSync(path.join(distDir, 'styles.css'), cssOut, 'utf8');

const faviconPath = path.join(rootDir, 'assets', 'favicon.svg');
const faviconDataUri = fs.existsSync(faviconPath)
  ? `data:image/svg+xml,${encodeURIComponent(fs.readFileSync(faviconPath, 'utf8').replace(/\s+/g, ' ').trim())}`
  : '';
const siteUrl = 'https://cyphernest-coder.github.io/BillCraft/';
const ogImageUrl = `${siteUrl}assets/og-image.png`;
const pageTitle = 'BillCraft — Everything Your Business Needs. Free.';
const pageDescription =
  'Create professional GST invoices, manage payments, track inventory and understand your business finances — all in one simple, privacy-conscious workspace. Free core features, zero watermarks.';

function escapeHtmlAttr(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const prerenderedHomeHero = `<div class="bc-site"><header class="bc-nav bc-no-print" role="banner"><div class="bc-container bc-nav-inner"><div class="bc-nav-left"><a href="#/" class="bc-brand"><span class="bc-brand-wordmark"><strong>Bill<span class="bc-wm-craft">Craft</span></strong><small>Built for India · Global Ready</small></span></a></div><div class="bc-nav-actions"><a href="#/auth?next=/setup" class="bc-btn bc-btn-primary bc-btn-sm bc-nav-hide-mobile">Start Free</a></div></div></header><main id="bc-main-content" class="bc-site-main"><section class="bc-hero-v2"><div class="bc-container bc-hero-v2-grid"><div class="bc-hero-v2-copy"><h1 class="bc-hero-v2-title">Everything Your Business Needs. Free.</h1><p class="bc-hero-v2-lead">Create professional GST invoices, manage payments, track inventory and understand your business finances — all in one simple, privacy-conscious workspace.</p><div class="bc-hero-v2-ctas"><a href="#/auth?next=/setup" class="bc-btn bc-btn-primary bc-btn-xl">Start Free</a><a href="#features" class="bc-btn bc-btn-secondary bc-btn-xl">Explore Features</a></div><div class="bc-hero-trust-row"><span>100% Free Core Features</span><span>No Watermarks</span><span>Privacy-First Local Storage</span></div></div></div></section></main></div>`;

function buildHtmlPage({ routePath = '', title, description, heading, noscriptBody, jsonLdObj, assetPrefix = './', initialRoute = '', useLandingSplit = false }) {
  const cleanPath = routePath ? `${routePath.replace(/^\/+|\/+$/g, '')}/` : '';
  const canonicalUrl = `${siteUrl}${cleanPath}`;
  const jsonLdString = JSON.stringify(jsonLdObj).replace(/</g, '\\u003c');
  const isSplitHome = useLandingSplit && !cleanPath && Boolean(landingJsOut);
  const initialAppHtml = !cleanPath ? prerenderedHomeHero : '';
  const inlineCss = isSplitHome ? publicCssCriticalOut : cssOut;
  const scriptSrc = isSplitHome
    ? `${assetPrefix}app-landing.js?v=${landingJsHash}`
    : `${assetPrefix}app.js?v=${appJsHash}`;
  const assetConfigScript = isSplitHome
    ? `<script>window.__BC_ASSETS__=${JSON.stringify({ app: `${assetPrefix}app.js?v=${appJsHash}`, styles: `${assetPrefix}styles.css?v=${stylesHash}` })};</script>`
    : '';
  return `<!doctype html>
<html lang="en-IN">
  <head>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      (function(){
        var loaded=false;
        function loadGtm(){
          if(loaded)return;loaded=true;
          var s=document.createElement('script');
          s.async=true;
          s.src='https://www.googletagmanager.com/gtm.js?id=GTM-PVPF2HDN';
          document.head.appendChild(s);
        }
        ['pointerdown','keydown','scroll','touchstart'].forEach(function(ev){
          window.addEventListener(ev,loadGtm,{once:true,passive:true});
        });
        window.addEventListener('load',function(){
          if(window.requestIdleCallback){requestIdleCallback(function(){setTimeout(loadGtm,1500);},{timeout:3500});}
          else{setTimeout(loadGtm,3000);}
        },{once:true});
      })();
    </script>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta http-equiv="Cache-Control" content="no-cache, must-revalidate" />
    <title>${escapeHtmlAttr(title)}</title>
    <meta name="description" content="${escapeHtmlAttr(description)}" />
    <meta name="author" content="BillCraft" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta name="geo.region" content="IN" />
    <meta name="theme-color" content="#0b192c" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="BillCraft" />
    <link rel="canonical" href="${canonicalUrl}" />
    <link rel="manifest" href="${assetPrefix}manifest.webmanifest" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" media="print" onload="this.media='all'" />
    <noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600&family=Plus+Jakarta+Sans:wght@600;700;800&display=swap" /></noscript>
    ${faviconDataUri ? `<link rel="icon" type="image/svg+xml" href="${faviconDataUri}" />` : ''}
    <link rel="icon" type="image/png" sizes="32x32" href="${assetPrefix}assets/favicon-32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="${assetPrefix}assets/favicon-16.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="${assetPrefix}assets/apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:site_name" content="BillCraft" />
    <meta property="og:title" content="${escapeHtmlAttr(title)}" />
    <meta property="og:description" content="${escapeHtmlAttr(description)}" />
    <meta property="og:url" content="${canonicalUrl}" />
    <meta property="og:image" content="${ogImageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtmlAttr(title)}" />
    <meta name="twitter:description" content="${escapeHtmlAttr(description)}" />
    <meta name="twitter:image" content="${ogImageUrl}" />
    <script type="application/ld+json">${jsonLdString}</script>
    <style>${inlineCss}</style>
    ${assetConfigScript}
    ${initialRoute ? `<script>window.__BC_INITIAL_ROUTE__ = ${JSON.stringify(initialRoute)};</script>` : ''}
  </head>
  <body>
    <div id="app">${initialAppHtml}</div>
    <div id="modal-host"></div>
    <div id="toast-host" aria-live="polite"></div>
    <noscript>
      <main style="max-width:760px;margin:40px auto;padding:0 20px;font-family:Inter,Arial,sans-serif;line-height:1.65;color:#0b192c;">
        <h1>${escapeHtmlAttr(heading || title)}</h1>
        <p>${escapeHtmlAttr(description)}</p>
        ${noscriptBody || ''}
        <p><a href="${siteUrl}">Visit BillCraft Home</a> · Please enable JavaScript to use the interactive BillCraft web app and free tools.</p>
      </main>
    </noscript>
    <script src="${scriptSrc}" defer></script>
  </body>
</html>
`;
}

const homeJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'BillCraft',
      url: siteUrl,
      description: pageDescription,
      inLanguage: 'en-IN',
    },
    {
      '@type': 'WebApplication',
      name: 'BillCraft',
      url: siteUrl,
      image: ogImageUrl,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Any (Web Browser)',
      browserRequirements: 'Requires JavaScript',
      inLanguage: 'en-IN',
      areaServed: 'IN',
      description: pageDescription,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' },
      featureList: [
        '6 Document Types: Tax Invoice, Proforma, Quote, Credit Note, Debit Note, Delivery Challan with FY numbering',
        '6 invoice templates in A4 Standard, A5 Compact, and 80mm Thermal POS print formats',
        'Automatic CGST + SGST vs IGST, Mod-36 GSTIN validation, RCM, TDS splits, tax-inclusive pricing, HSN/SAC & mixed GST slabs',
        'GSTR-1 JSON export (b2b, b2cs, cdnr, hsn) and GSTR-3B preparation summary with purchase ITC',
        'Live Inventory & Stock Deduction with low-stock alerts, movement history, and CSV import',
        'Offline scannable UPI QR codes, stateless ?pay= View & Pay links, and WhatsApp/Email reminders',
        'Project Time Tracker with live Start/Stop timer and 1-click conversion into GST invoices',
        'Bank Statement CSV Auto-Reconciliation (HDFC, ICICI, SBI, Axis, Kotak)',
        'Multi-currency (INR, USD, EUR, GBP, AUD, CAD), Multi-Business switcher, deterministic local assistant, JSON v2.0 backup, and optional Firebase Firestore Cloud Sync',
      ],
    },
    {
      '@type': 'Organization',
      name: 'BillCraft',
      url: siteUrl,
      email: 'billcraftapp@gmail.com',
      logo: `${siteUrl}assets/logo-profile-512.png`,
      contactPoint: {
        '@type': 'ContactPoint',
        email: 'billcraftapp@gmail.com',
        contactType: 'customer support',
        availableLanguage: ['English', 'Hindi', 'Gujarati'],
      },
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Is BillCraft really free right now?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Every implemented feature is currently 100% free — unlimited invoices, quotes, credit/debit notes, delivery challans, inventory tracking, GSTR-1 JSON export, UPI QR codes, Time Tracker, Bank CSV matching, and zero invoice watermarks.',
          },
        },
        {
          '@type': 'Question',
          name: 'Do I need to create an account to use the Free Tools?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. All 10 utilities in the Free Tools directory — including the GST Calculator, GSTIN Validator, GST Invoice Generator, Quotation Generator, and UPI QR Generator — work immediately without signing in.',
          },
        },
        {
          '@type': 'Question',
          name: 'Where is my business data stored?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'By default, all workspace records stay strictly in your browser localStorage with versioned JSON v2.0 backups. Signed-in Google or Cloud Email users can also optionally enable Firebase Cloud Firestore sync in Settings.',
          },
        },
        {
          '@type': 'Question',
          name: 'Where can I get help, report a bug, or share feedback?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Email billcraftapp@gmail.com or open the Contact & Feedback page to prepare a structured bug report or suggestion.',
          },
        },
      ],
    },
  ],
};

const homeNoscriptBody = `<ul>
    <li>6 Document Types (Tax Invoice, Proforma, Quote, Credit Note, Debit Note, Delivery Challan) in A4, A5 Compact &amp; 80mm Thermal POS</li>
    <li>Smart India GST (CGST/SGST/IGST, Mod-36 GSTIN, RCM, TDS, tax-inclusive), GSTR-1 JSON &amp; GSTR-3B prep with purchase ITC</li>
    <li>10 Free Tools including GST Calculator, GST Invoice Generator, GSTIN Validator, Quotation Generator, UPI QR Generator &amp; HSN/SAC Lookup</li>
    <li>6 Core Invoice Templates (7 Gallery Presets) &amp; BillCraft Business School educational guides</li>
    <li>Support &amp; Feedback: <a href="mailto:billcraftapp@gmail.com">billcraftapp@gmail.com</a> · <a href="${siteUrl}contact/">Contact Us</a></li>
  </ul>`;

const htmlOut = buildHtmlPage({
  routePath: '',
  title: pageTitle,
  description: pageDescription,
  heading: 'BillCraft — Everything Your Business Needs. Free.',
  noscriptBody: homeNoscriptBody,
  jsonLdObj: homeJsonLd,
  assetPrefix: './',
  useLandingSplit: true,
});

fs.writeFileSync(path.join(distDir, 'index.html'), htmlOut, 'utf8');

// Also write a single-file portable copy you can open offline or attach anywhere
const standaloneBaseHtml = buildHtmlPage({
  routePath: '',
  title: pageTitle,
  description: pageDescription,
  heading: 'BillCraft — Everything Your Business Needs. Free.',
  noscriptBody: homeNoscriptBody,
  jsonLdObj: homeJsonLd,
  assetPrefix: './',
  useLandingSplit: false,
});
const singleFileHtml = standaloneBaseHtml.replace(
  `<script src="./app.js?v=${appJsHash}" defer></script>`,
  () => `<script>${jsOut.replace(/<\/script>/gi, '<\\/script>')}</script>`,
);
fs.writeFileSync(path.join(distDir, 'billcraft-standalone.html'), singleFileHtml, 'utf8');

// Generate static SEO entry HTML pages for GitHub Pages (zero 404s + rich metadata)
const { FREE_TOOLS } = await import('./src/views/tools.js').catch(() => ({ FREE_TOOLS: [] }));
const { BUSINESS_SCHOOL_ARTICLES } = await import('./src/data/articles.js');

const staticPages = [
  {
    routePath: 'product',
    title: 'Product Features — GST Billing, Inventory & Reports | BillCraft',
    description: 'Explore every working module in BillCraft: 6 document types, GST & GSTR-1 JSON, live inventory, payments, time tracker, bank CSV matching, and optional Cloud Sync.',
    heading: 'BillCraft Product Overview',
    priority: '0.9',
  },
  {
    routePath: 'solutions',
    title: 'Business Solutions — Freelancers, Retail, Agencies & SMEs | BillCraft',
    description: 'See how freelancers, retail shops, agencies, and Indian small businesses streamline GST invoicing, inventory, and cash flow with BillCraft.',
    heading: 'BillCraft Business Solutions',
    priority: '0.8',
  },
  {
    routePath: 'templates',
    title: 'Free Invoice Template Gallery — 6 Core Templates (7 Presets) | BillCraft',
    description: 'Preview and compare 6 core watermark-free invoice templates across 7 presets (Minimal, Professional, GST Boxed, Freelancer, Agency, 80mm Thermal POS, and Service).',
    heading: 'Free Invoice Template Gallery',
    priority: '0.9',
  },
  {
    routePath: 'tools',
    title: 'Free Business & GST Tools for India | BillCraft',
    description: '10 free browser-based business tools for India: GST Calculator, GST Invoice Generator, GSTIN Validator, Quotation Generator, UPI QR Generator, and HSN/SAC Lookup.',
    heading: 'Free Business & GST Tools',
    priority: '0.9',
  },
  {
    routePath: 'learn',
    title: 'Business School — GST, Invoicing & Profit Guides | BillCraft',
    description: 'Practical guides covering Indian GST basics, tax invoices, expense tracking, UPI payments, freelancer finances, profit margins, and inventory control.',
    heading: 'BillCraft Business School',
    priority: '0.8',
  },
  {
    routePath: 'about',
    title: 'About BillCraft — Simplicity, Freedom & Trust',
    description: 'Learn why BillCraft builds free, privacy-conscious GST billing and business productivity tools designed for India and global freelancers.',
    heading: 'About BillCraft',
    priority: '0.7',
  },
  {
    routePath: 'privacy',
    title: 'Privacy & Data Ownership — Your Business Data Belongs to You | BillCraft',
    description: 'Plain-language documentation on BillCraft localStorage storage, optional Firebase Cloud Sync, JSON v2.0 backups, external services, and shared link privacy.',
    heading: 'Your Business Data Belongs to You',
    priority: '0.7',
  },
  {
    routePath: 'terms',
    title: 'Terms of Service | BillCraft',
    description: 'Plain-language terms covering BillCraft free software scope, browser storage, backups, GST disclaimers, acceptable use, and account deletion.',
    heading: 'Terms of Service',
    priority: '0.5',
  },
  {
    routePath: 'contact',
    title: 'Contact Us & Feedback — BillCraft Support',
    description: 'Contact BillCraft at billcraftapp@gmail.com for support, bug reports, GST calculation checks, or feature suggestions. Privacy-first feedback with zero spam.',
    heading: 'Contact BillCraft & Send Feedback',
    priority: '0.7',
    schemaType: 'ContactPage',
  },
  {
    routePath: 'partners',
    title: 'Partners — For CAs, Accounting Firms, Incubators & SMEs | BillCraft',
    description: 'Evaluate BillCraft as a free, watermark-free GST invoicing and business toolkit for accounting clients and startup cohorts. Includes fictional workflow demos, honest disclosures, and PDF overview.',
    heading: 'BillCraft Strategic Partnerships',
    priority: '0.8',
    schemaType: 'WebPage',
  },
  {
    routePath: 'snapshot',
    title: 'Monthly Business Snapshot — Printable Financial Summary | BillCraft',
    description: 'Generate a clean monthly summary of revenue, expenses, outstanding dues, and net cash flow from your BillCraft workspace.',
    heading: 'Monthly Business Snapshot',
    priority: '0.6',
  },
  {
    routePath: 'referral',
    title: 'Share BillCraft — Referral Information',
    description: 'Share BillCraft with fellow freelancers and small business owners using a clean link.',
    heading: 'Share BillCraft',
    priority: '0.4',
  },
];

// Pull tool SEO metadata from FREE_TOOLS when available (fallback only if import fails in Node)
const fallbackToolSlugs = [
  ['gst-calculator', 'Free GST Calculator India — CGST, SGST & IGST | BillCraft', 'Free Indian GST calculator for 5%, 12%, 18%, and 28% slabs. Instantly split CGST + SGST vs IGST for tax-inclusive or tax-exclusive amounts.'],
  ['gst-invoice-generator', 'Free GST Invoice Generator (No Login, No Watermark) | BillCraft', 'Generate professional Indian GST tax invoices online for free. Auto CGST/SGST/IGST, HSN/SAC, amounts in words, and A4 PDF printing with zero watermarks.'],
  ['gstin-validator', 'Free GSTIN Validator (Mod-36 Checksum, State & PAN) | BillCraft', 'Validate Indian 15-character GSTIN numbers offline with the official Mod-36 checksum algorithm. Extract state name, state code, and PAN instantly.'],
  ['quotation-generator', 'Free Quotation Generator Online (India GST Ready) | BillCraft', 'Create clean business quotes and estimates online for free with itemized GST, validity terms, and print-ready A4 PDF output.'],
  ['profit-margin-calculator', 'Free Profit Margin & Markup Calculator (Ex-GST) | BillCraft', 'Compare profit margin vs markup percentage accurately excluding GST. Find optimal selling prices for products and services in INR.'],
  ['invoice-template-generator', 'Free Invoice Template Generator & Customizer | BillCraft', 'Customize professional GST invoice templates across 6 layouts, accent colors, and A4, A5, or 80mm thermal POS formats.'],
  ['credit-note-generator', 'Free GST Credit Note Generator Online | BillCraft', 'Create and print clean Indian GST credit notes linked to original invoices for returns, discounts, or billing corrections.'],
  ['debit-note-generator', 'Free GST Debit Note Generator Online | BillCraft', 'Generate printable GST debit notes referencing an original invoice for supplementary charges or price revisions.'],
  ['upi-qr-generator', 'Free UPI QR Code Generator (Offline, Download SVG/PNG) | BillCraft', 'Generate scannable UPI payment QR codes offline with optional fixed INR amount and note. Works with GPay, PhonePe, Paytm, and BHIM.'],
  ['hsn-sac-lookup', 'Free HSN & SAC Code Lookup (India GST Rates) | BillCraft', 'Search common Indian HSN codes for goods and SAC codes for services with typical GST slabs. Copy codes in one click for your invoices.'],
];

const toolEntries = FREE_TOOLS.length
  ? FREE_TOOLS.map((t) => [t.slug, t.seoTitle, t.seoDesc, t.name])
  : fallbackToolSlugs.map(([slug, title, desc]) => [slug, title, desc, title.replace(' | BillCraft', '')]);

for (const [slug, title, description, toolName] of toolEntries) {
  staticPages.push({
    routePath: `tools/${slug}`,
    title,
    description,
    heading: toolName || title.replace(' | BillCraft', ''),
    priority: '0.8',
    schemaType: 'SoftwareApplication',
    toolSlug: slug,
  });
}

for (const art of BUSINESS_SCHOOL_ARTICLES) {
  staticPages.push({
    routePath: `learn/${art.slug}`,
    title: `${art.seoTitle || art.title} | BillCraft`,
    description: art.summary,
    heading: art.title,
    priority: '0.7',
    schemaType: 'Article',
    article: art,
  });
}

const sitemapUrls = [
  { loc: siteUrl, priority: '1.0', changefreq: 'weekly' },
];

const toolFaqMap = {
  'tools/gst-calculator': [
    ['How do I calculate GST exclusive vs inclusive?', 'For GST exclusive, multiply base price by (rate / 100) and add it. For GST inclusive (like MRP), divide the gross price by (1 + rate / 100) to find the taxable base.'],
    ['When do I use CGST + SGST vs IGST?', 'Use equal CGST + SGST for intra-state supplies (same state) and IGST for inter-state supplies (different states).'],
  ],
  'tools/gst-invoice-generator': [
    ['Is this GST invoice generator free without login?', 'Yes. You can create, preview, and print watermark-free GST tax invoices directly in your browser without creating an account.'],
    ['Does it support A4 PDF export?', 'Yes. Click Print / Save PDF and select Save as PDF in your browser print dialog for a clean watermark-free A4 invoice.'],
  ],
  'tools/gstin-validator': [
    ['Does this GSTIN validator check live GST portal status?', 'No. It validates the 15-character structure, state code, embedded PAN, and official Mod-36 checksum digit mathematically offline. Verify active/cancelled status on gst.gov.in.'],
  ],
  'tools/quotation-generator': [
    ['Can I turn a quotation into a tax invoice?', 'Yes. Inside the free BillCraft workspace, convert an accepted quotation directly into a Tax Invoice with zero retyping.'],
  ],
  'tools/profit-margin-calculator': [
    ['What is the difference between profit margin and markup?', 'Profit margin divides gross profit by selling price, while markup divides gross profit by cost. Always calculate both on ex-GST figures.'],
  ],
  'tools/invoice-template-generator': [
    ['Which print formats are supported?', 'All templates support A4 Standard, A5 Compact, and 80mm Thermal POS layouts with zero watermarks.'],
  ],
  'tools/credit-note-generator': [
    ['When should I issue a GST credit note?', 'Issue a credit note linked to an original tax invoice for sales returns, post-sale discounts, or overbilling corrections instead of deleting the original invoice.'],
  ],
  'tools/debit-note-generator': [
    ['When should I issue a GST debit note?', 'Issue a debit note referencing an original invoice for supplementary charges, upward price revisions, or underbilled tax amounts.'],
  ],
  'tools/upi-qr-generator': [
    ['Is my UPI ID sent to a server?', 'No. The QR code is generated locally in your browser using the standard upi://pay URI format and can be downloaded as SVG or PNG.'],
  ],
  'tools/hsn-sac-lookup': [
    ['Are all HSN and SAC codes listed?', 'This tool includes 59 common Indian HSN (goods) and SAC (services) codes as a quick reference. Always verify applicable codes and slabs with CBIC notifications or your CA.'],
  ],
  contact: [
    ['What is the official BillCraft support email?', 'Reach BillCraft at billcraftapp@gmail.com for support, bug reports, GST calculation questions, or feature suggestions.'],
    ['Does the feedback form send emails automatically?', 'No. BillCraft has no backend email relay for feedback. Submitting prepares a prefilled email draft for your default email app — you review it and press Send yourself.'],
  ],
  partners: [
    ['Does BillCraft charge fees or commissions for partnerships?', 'No. BillCraft is currently unlocked for free with no paid partner tiers, monetary commissions, or exclusive lock-in.'],
    ['Does BillCraft file GST returns directly on gst.gov.in?', 'No. BillCraft generates preparation reports and GST Offline Tool-oriented JSON only. Always review exported files in the official GST Offline Tool and with a qualified Chartered Accountant before filing.'],
    ['Do clients need an account to use BillCraft free tools?', 'No. All 10 standalone business and GST tools work directly in the browser without compulsory registration.'],
  ],
};

function renderStaticRouteHref(rawHref) {
  const clean = String(rawHref || '').replace(/^#\/?/, '').replace(/^\/+|\/+$/g, '');
  return clean ? `${siteUrl}${clean}/` : siteUrl;
}

for (const sp of staticPages) {
  const depth = sp.routePath.split('/').filter(Boolean).length;
  const assetPrefix = '../'.repeat(depth);
  const outDir = path.join(distDir, ...sp.routePath.split('/'));
  fs.mkdirSync(outDir, { recursive: true });
  const crumbs = [{ '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl }];
  if (sp.routePath.startsWith('tools/')) {
    crumbs.push({ '@type': 'ListItem', position: 2, name: 'Free Tools', item: `${siteUrl}tools/` });
    crumbs.push({ '@type': 'ListItem', position: 3, name: sp.heading, item: `${siteUrl}${sp.routePath}/` });
  } else if (sp.routePath.startsWith('learn/')) {
    crumbs.push({ '@type': 'ListItem', position: 2, name: 'Business School', item: `${siteUrl}learn/` });
    crumbs.push({ '@type': 'ListItem', position: 3, name: sp.heading, item: `${siteUrl}${sp.routePath}/` });
  } else {
    crumbs.push({ '@type': 'ListItem', position: 2, name: sp.heading, item: `${siteUrl}${sp.routePath}/` });
  }
  const pageUrl = `${siteUrl}${sp.routePath}/`;
  const graph = [
    { '@type': 'BreadcrumbList', itemListElement: crumbs },
    sp.schemaType === 'Article'
      ? {
          '@type': 'Article',
          headline: sp.heading,
          description: sp.description,
          inLanguage: 'en-IN',
          image: ogImageUrl,
          datePublished: sp.article?.updatedIso || '2026-12-31',
          dateModified: sp.article?.updatedIso || '2026-12-31',
          mainEntityOfPage: pageUrl,
          author: { '@type': 'Organization', name: 'BillCraft', url: siteUrl },
          publisher: {
            '@type': 'Organization',
            name: 'BillCraft',
            url: siteUrl,
            logo: { '@type': 'ImageObject', url: `${siteUrl}assets/logo-profile-512.png` },
          },
        }
      : sp.schemaType === 'ContactPage'
      ? {
          '@type': 'ContactPage',
          name: sp.heading,
          description: sp.description,
          url: pageUrl,
          mainEntity: {
            '@type': 'Organization',
            name: 'BillCraft',
            email: 'billcraftapp@gmail.com',
            url: siteUrl,
          },
        }
      : {
          '@type': sp.schemaType || 'WebPage',
          name: sp.heading,
          description: sp.description,
          url: pageUrl,
          inLanguage: sp.schemaType === 'SoftwareApplication' ? 'en-IN' : undefined,
          operatingSystem: sp.schemaType === 'SoftwareApplication' ? 'Any (Web Browser)' : undefined,
          browserRequirements: sp.schemaType === 'SoftwareApplication' ? 'Requires JavaScript' : undefined,
          applicationCategory: sp.schemaType === 'SoftwareApplication' ? 'BusinessApplication' : undefined,
          offers: sp.schemaType === 'SoftwareApplication' ? { '@type': 'Offer', price: '0', priceCurrency: 'INR' } : undefined,
        },
  ];
  if (toolFaqMap[sp.routePath]) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: toolFaqMap[sp.routePath].map(([q, a]) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    });
  }
  const ld = { '@context': 'https://schema.org', '@graph': graph };
  let richNoscript = '';
  if (sp.routePath === 'contact') {
    richNoscript = `<p>Official Support &amp; Feedback Email: <a href="mailto:billcraftapp@gmail.com">billcraftapp@gmail.com</a></p>`;
  } else if (sp.routePath === 'partners') {
    richNoscript = `<p>Partnership Enquiries: <a href="mailto:billcraftapp@gmail.com">billcraftapp@gmail.com</a> · <a href="${siteUrl}assets/billcraft-partnership-overview.pdf">Download Partnership Overview (PDF)</a></p>`;
  } else if (sp.article) {
    const artSectionsHtml = sp.article.sections
      .map(
        (sec) => `<section>
          <h2>${escapeHtmlAttr(sec.heading)}</h2>
          ${(sec.paragraphs || []).map((p) => `<p>${escapeHtmlAttr(p)}</p>`).join('')}
          ${sec.bullets ? `<ul>${sec.bullets.map((b) => `<li>${escapeHtmlAttr(b)}</li>`).join('')}</ul>` : ''}
          ${sec.callout ? `<p><strong>Example:</strong> ${escapeHtmlAttr(sec.callout)}</p>` : ''}
        </section>`,
      )
      .join('');
    const relToolsHtml = (sp.article.relatedTools || []).length
      ? `<h2>Related Free Tools</h2><ul>${sp.article.relatedTools
          .map((tl) => `<li><a href="${renderStaticRouteHref(tl.href)}">${escapeHtmlAttr(tl.label)}</a></li>`)
          .join('')}</ul>`
      : '';
    const relArtsHtml = (sp.article.relatedArticles || []).length
      ? `<h2>Continue Learning</h2><ul>${sp.article.relatedArticles
          .map((slug) => BUSINESS_SCHOOL_ARTICLES.find((a) => a.slug === slug))
          .filter(Boolean)
          .map((a) => `<li><a href="${siteUrl}learn/${a.slug}/">${escapeHtmlAttr(a.title)}</a></li>`)
          .join('')}</ul>`
      : '';
    richNoscript = `<article>${artSectionsHtml}${relToolsHtml}${relArtsHtml}</article>`;
  } else if (sp.toolSlug && toolFaqMap[sp.routePath]) {
    richNoscript = `<section><h2>Frequently Asked Questions</h2>${toolFaqMap[sp.routePath]
      .map(([q, a]) => `<h3>${escapeHtmlAttr(q)}</h3><p>${escapeHtmlAttr(a)}</p>`)
      .join('')}</section>`;
  }
  const pageHtml = buildHtmlPage({
    routePath: sp.routePath,
    title: sp.title,
    description: sp.description,
    heading: sp.heading,
    noscriptBody: `${richNoscript}<nav aria-label="BillCraft Sections"><ul style="display:flex;flex-wrap:wrap;gap:12px;list-style:none;padding:0;margin:16px 0;">
      <li><a href="${siteUrl}">Home</a></li>
      <li><a href="${siteUrl}product/">Product</a></li>
      <li><a href="${siteUrl}templates/">Templates</a></li>
      <li><a href="${siteUrl}tools/">Free Tools</a></li>
      <li><a href="${siteUrl}learn/">Business School</a></li>
      <li><a href="${siteUrl}partners/">Partners</a></li>
      <li><a href="${siteUrl}privacy/">Privacy &amp; Security</a></li>
      <li><a href="${siteUrl}terms/">Terms of Service</a></li>
      <li><a href="${siteUrl}contact/">Contact &amp; Feedback</a></li>
      <li><a href="${siteUrl}about/">About</a></li>
      <li><a href="mailto:billcraftapp@gmail.com">billcraftapp@gmail.com</a></li>
    </ul></nav>`,
    jsonLdObj: ld,
    assetPrefix,
    initialRoute: `/${sp.routePath}`,
  });
  fs.writeFileSync(path.join(outDir, 'index.html'), pageHtml, 'utf8');
  sitemapUrls.push({ loc: pageUrl, priority: sp.priority, changefreq: 'monthly' });
}

function getDeterministicLastmod() {
  const envDate = process.env.BILLCRAFT_LASTMOD;
  if (envDate && /^\d{4}-\d{2}-\d{2}$/.test(envDate)) return envDate;
  try {
    const out = execSync('git log -1 --format=%cs -- src build.mjs assets manifest.webmanifest robots.txt llms.txt', {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(out)) return out;
  } catch {
    // fallback if git is unavailable
  }
  const latestMtime = ['src/main.js', 'build.mjs', 'src/styles/public.css']
    .map((rel) => {
      try {
        return fs.statSync(path.join(rootDir, rel)).mtimeMs;
      } catch {
        return 0;
      }
    })
    .reduce((a, b) => Math.max(a, b), 0);
  return (latestMtime ? new Date(latestMtime) : new Date()).toISOString().slice(0, 10);
}

const lastmod = getDeterministicLastmod();
const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

// Copy root static assets into dist/ so Firebase Hosting (firebase.json -> public: "dist")
// serves favicons, OG image, partnership PDF, manifest, robots.txt, and llms.txt cleanly.
const staticAssetFiles = ['manifest.webmanifest', 'robots.txt', 'llms.txt', 'googlea0cfe3c6ca4ce23b.html'];
for (const file of staticAssetFiles) {
  const srcPath = path.join(rootDir, file);
  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, path.join(distDir, file));
  }
}
const assetsSrcDir = path.join(rootDir, 'assets');
if (fs.existsSync(assetsSrcDir)) {
  fs.cpSync(assetsSrcDir, path.join(distDir, 'assets'), { recursive: true });
}

// GitHub Pages SPA 404 handler: redirects direct workspace/app routes cleanly into #/<route>
// and shows a branded recovery page for unknown URLs.
const spa404Html = `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Page Not Found — BillCraft</title>
    <link rel="icon" type="image/png" sizes="32x32" href="/BillCraft/assets/favicon-32.png" />
    <style>
      :root { color-scheme: light; }
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        font-family: Inter, system-ui, -apple-system, sans-serif;
        background: #f8fafc;
        color: #0b192c;
      }
      .card {
        max-width: 480px;
        width: 100%;
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 16px;
        padding: 32px;
        box-shadow: 0 12px 32px rgba(11, 25, 44, 0.08);
        text-align: center;
      }
      .badge {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 48px;
        height: 48px;
        border-radius: 12px;
        background: #0b192c;
        color: #ffffff;
        font-weight: 800;
        font-size: 18px;
        letter-spacing: -0.02em;
        margin-bottom: 16px;
      }
      h1 { margin: 0 0 8px; font-size: 22px; }
      p { margin: 0 0 20px; color: #475569; font-size: 14px; line-height: 1.6; }
      .actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; }
      a {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 10px 16px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: 600;
        text-decoration: none;
      }
      .primary { background: #059669; color: #ffffff; }
      .secondary { background: #f1f5f9; color: #0b192c; border: 1px solid #cbd5e1; }
    </style>
    <script>
      (function () {
        var base = '/BillCraft/';
        var pathname = window.location.pathname || '/';
        var search = window.location.search || '';
        var hash = window.location.hash || '';
        var knownSpaRoutes = [
          '/dashboard', '/documents', '/builder', '/clients', '/payments', '/time',
          '/catalog', '/expenses', '/suppliers', '/gst-report', '/reports', '/assistant',
          '/automation', '/recurring', '/settings', '/help', '/setup', '/auth', '/login',
          '/signup', '/pay', '/product', '/templates', '/tools', '/learn', '/privacy',
          '/terms', '/contact', '/partners', '/about', '/solutions', '/snapshot', '/referral'
        ];
        var rel = pathname.indexOf(base) === 0 ? pathname.slice(base.length - 1) : pathname;
        var clean = rel.replace(/\\/+$/, '') || '/';
        var matched = knownSpaRoutes.some(function (r) {
          return clean === r || clean.indexOf(r + '/') === 0;
        });
        if (matched && !hash) {
          window.location.replace(base + '#' + clean + search);
        } else if (clean === '/' && search && !hash) {
          window.location.replace(base + search);
        }
      })();
    </script>
  </head>
  <body>
    <main class="card">
      <div class="badge" aria-hidden="true">BC</div>
      <h1>Page not found</h1>
      <p>We couldn&apos;t find that page on BillCraft. Your invoices and workspace data remain safe in your browser.</p>
      <div class="actions">
        <a class="primary" href="/BillCraft/">Go to BillCraft Home</a>
        <a class="secondary" href="/BillCraft/#/dashboard">Open Workspace</a>
        <a class="secondary" href="/BillCraft/tools/">Free Tools</a>
      </div>
    </main>
  </body>
</html>
`;
fs.writeFileSync(path.join(distDir, '404.html'), spa404Html, 'utf8');

console.log(`Built ${modules.size} modules -> dist/`);
console.log(`  dist/index.html      (${Math.round(Buffer.byteLength(htmlOut) / 1024)} KB)`);
console.log(`  dist/app.js          (${Math.round(Buffer.byteLength(jsOut) / 1024)} KB)`);
if (landingJsOut) {
  console.log(`  dist/app-landing.js  (${Math.round(Buffer.byteLength(landingJsOut) / 1024)} KB, ${landingBuilt.moduleCount} modules)`);
}
console.log(`  dist/styles.css      (${Math.round(Buffer.byteLength(cssOut) / 1024)} KB)`);
console.log(`  dist/billcraft-standalone.html (${Math.round(Buffer.byteLength(singleFileHtml) / 1024)} KB)`);
console.log(`  dist/404.html   (${Math.round(Buffer.byteLength(spa404Html) / 1024)} KB)`);
console.log(`  ${staticPages.length} static SEO pages + sitemap.xml (${sitemapUrls.length} URLs)`);

