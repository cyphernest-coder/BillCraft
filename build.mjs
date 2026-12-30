import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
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

const jsOut = bundleParts.join('\n');
const appJsHash = crypto.createHash('sha256').update(jsOut).digest('hex').slice(0, 10);
const publicCssFile = path.join(rootDir, 'src', 'styles', 'public.css');
const cssOut =
  fs.readFileSync(cssFile, 'utf8') +
  (fs.existsSync(publicCssFile) ? `\n\n${fs.readFileSync(publicCssFile, 'utf8')}` : '');

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

fs.writeFileSync(path.join(distDir, 'app.js'), jsOut, 'utf8');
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

function buildHtmlPage({ routePath = '', title, description, heading, noscriptBody, jsonLdObj, assetPrefix = './', initialRoute = '' }) {
  const cleanPath = routePath ? `${routePath.replace(/^\/+|\/+$/g, '')}/` : '';
  const canonicalUrl = `${siteUrl}${cleanPath}`;
  const jsonLdString = JSON.stringify(jsonLdObj).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="en-IN">
  <head>
    <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-PVPF2HDN"></script>
    <script>
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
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
    <style>${cssOut}</style>
    ${initialRoute ? `<script>window.__BC_INITIAL_ROUTE__ = ${JSON.stringify(initialRoute)};</script>` : ''}
  </head>
  <body>
    <div id="app"></div>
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
    <script src="${assetPrefix}app.js?v=${appJsHash}"></script>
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

const htmlOut = buildHtmlPage({
  routePath: '',
  title: pageTitle,
  description: pageDescription,
  heading: 'BillCraft — Everything Your Business Needs. Free.',
  noscriptBody: `<ul>
    <li>6 Document Types (Tax Invoice, Proforma, Quote, Credit Note, Debit Note, Delivery Challan) in A4, A5 Compact &amp; 80mm Thermal POS</li>
    <li>Smart India GST (CGST/SGST/IGST, Mod-36 GSTIN, RCM, TDS, tax-inclusive), GSTR-1 JSON &amp; GSTR-3B prep with purchase ITC</li>
    <li>10 Free Tools including GST Calculator, GST Invoice Generator, GSTIN Validator, Quotation Generator, UPI QR Generator &amp; HSN/SAC Lookup</li>
    <li>6 Core Invoice Templates (7 Gallery Presets) &amp; BillCraft Business School educational guides</li>
    <li>Support &amp; Feedback: <a href="mailto:billcraftapp@gmail.com">billcraftapp@gmail.com</a> · <a href="${siteUrl}contact/">Contact Us</a></li>
  </ul>`,
  jsonLdObj: homeJsonLd,
  assetPrefix: './',
});

fs.writeFileSync(path.join(distDir, 'index.html'), htmlOut, 'utf8');

// Also write a single-file portable copy you can open offline or attach anywhere
const singleFileHtml = htmlOut.replace(
  `<script src="./app.js?v=${appJsHash}"></script>`,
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
    title: 'Free Business & GST Tools — Calculators, Generators & Validators | BillCraft',
    description: '10 free browser-based business tools for India: GST Calculator, GST Invoice Generator, GSTIN Validator, Quotation Generator, UPI QR Generator, HSN/SAC Lookup, and more.',
    heading: 'Free Business & GST Tools',
    priority: '0.9',
  },
  {
    routePath: 'learn',
    title: 'BillCraft Business School — Free Guides on GST, Invoicing & Profits',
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

// Dynamically add tool & article pages (use regex fallback if tools.js cannot import in Node due to DOM refs)
const toolSlugs = [
  ['gst-calculator', 'Free GST Calculator India — Inclusive & Exclusive CGST/SGST/IGST | BillCraft', 'Free Indian GST calculator for 5%, 12%, 18%, and 28% slabs. Instantly split CGST + SGST vs IGST.'],
  ['gst-invoice-generator', 'Free GST Invoice Generator (No Login, No Watermark) | BillCraft', 'Generate professional Indian GST tax invoices online for free with auto CGST/SGST/IGST and PDF print.'],
  ['gstin-validator', 'Free GSTIN Validator (Mod-36 Checksum, State & PAN) | BillCraft', 'Validate Indian 15-character GSTIN numbers offline with the official Mod-36 checksum algorithm.'],
  ['quotation-generator', 'Free Quotation Generator Online (India GST Ready) | BillCraft', 'Create clean business quotes and estimates online for free with itemized GST and PDF print.'],
  ['profit-margin-calculator', 'Free Profit Margin & Markup Calculator (Ex-GST) | BillCraft', 'Compare profit margin vs markup percentage accurately excluding GST in INR.'],
  ['invoice-template-generator', 'Free Invoice Template Generator & Customizer | BillCraft', 'Customize professional GST invoice templates across 6 layouts, accent colors, and A4/A5/80mm sizes.'],
  ['credit-note-generator', 'Free GST Credit Note Generator Online | BillCraft', 'Create and print clean Indian GST credit notes linked to original invoices.'],
  ['debit-note-generator', 'Free GST Debit Note Generator Online | BillCraft', 'Generate printable GST debit notes referencing an original invoice for supplementary charges.'],
  ['upi-qr-generator', 'Free UPI QR Code Generator (Offline, Download SVG/PNG) | BillCraft', 'Generate scannable UPI payment QR codes offline with optional fixed INR amount and note.'],
  ['hsn-sac-lookup', 'Free HSN & SAC Code Lookup (India GST Rates) | BillCraft', 'Search common Indian HSN codes for goods and SAC codes for services with typical GST slabs.'],
];

for (const [slug, title, description] of toolSlugs) {
  staticPages.push({
    routePath: `tools/${slug}`,
    title,
    description,
    heading: title.replace(' | BillCraft', ''),
    priority: '0.8',
    schemaType: 'SoftwareApplication',
  });
}

for (const art of BUSINESS_SCHOOL_ARTICLES) {
  staticPages.push({
    routePath: `learn/${art.slug}`,
    title: `${art.title} | BillCraft Business School`,
    description: art.summary,
    heading: art.title,
    priority: '0.7',
    schemaType: 'Article',
  });
}

// Keep unused FREE_TOOLS reference silent
void FREE_TOOLS;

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
  'tools/quotation-generator': [
    ['Can I turn a quotation into a tax invoice?', 'Yes. Inside the free BillCraft workspace, convert an accepted quotation directly into a Tax Invoice with zero retyping.'],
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

for (const sp of staticPages) {
  const depth = sp.routePath.split('/').filter(Boolean).length;
  const assetPrefix = '../'.repeat(depth);
  const outDir = path.join(distDir, ...sp.routePath.split('/'));
  fs.mkdirSync(outDir, { recursive: true });
  const crumbs = [
    { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
    { '@type': 'ListItem', position: 2, name: sp.heading, item: `${siteUrl}${sp.routePath}/` },
  ];
  const graph = [
    { '@type': 'BreadcrumbList', itemListElement: crumbs },
    sp.schemaType === 'Article'
      ? {
          '@type': 'Article',
          headline: sp.heading,
          description: sp.description,
          inLanguage: 'en-IN',
          publisher: { '@type': 'Organization', name: 'BillCraft', url: siteUrl },
        }
      : sp.schemaType === 'ContactPage'
      ? {
          '@type': 'ContactPage',
          name: sp.heading,
          description: sp.description,
          url: `${siteUrl}${sp.routePath}/`,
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
          url: `${siteUrl}${sp.routePath}/`,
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
  const contactNote =
    sp.routePath === 'contact'
      ? `<p>Official Support &amp; Feedback Email: <a href="mailto:billcraftapp@gmail.com">billcraftapp@gmail.com</a></p>`
      : sp.routePath === 'partners'
      ? `<p>Partnership Enquiries: <a href="mailto:billcraftapp@gmail.com">billcraftapp@gmail.com</a> · <a href="${siteUrl}assets/billcraft-partnership-overview.pdf">Download Partnership Overview (PDF)</a></p>`
      : '';
  const pageHtml = buildHtmlPage({
    routePath: sp.routePath,
    title: sp.title,
    description: sp.description,
    heading: sp.heading,
    noscriptBody: `${contactNote}<nav aria-label="BillCraft Sections"><ul style="display:flex;flex-wrap:wrap;gap:12px;list-style:none;padding:0;margin:16px 0;">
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
  sitemapUrls.push({ loc: `${siteUrl}${sp.routePath}/`, priority: sp.priority, changefreq: 'monthly' });
}

const lastmod = new Date().toISOString().slice(0, 10);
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

// GitHub Pages SPA 404 handler: redirects direct workspace/app routes cleanly into #/<route>
// and shows a branded recovery page for unknown URLs.
const spa404Html = `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Redirecting — BillCraft</title>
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
console.log(`  dist/index.html (${Math.round(Buffer.byteLength(htmlOut) / 1024)} KB)`);
console.log(`  dist/app.js     (${Math.round(Buffer.byteLength(jsOut) / 1024)} KB)`);
console.log(`  dist/styles.css (${Math.round(Buffer.byteLength(cssOut) / 1024)} KB)`);
console.log(`  dist/billcraft-standalone.html (${Math.round(Buffer.byteLength(singleFileHtml) / 1024)} KB)`);
console.log(`  dist/404.html   (${Math.round(Buffer.byteLength(spa404Html) / 1024)} KB)`);
console.log(`  ${staticPages.length} static SEO pages + sitemap.xml (${sitemapUrls.length} URLs)`);

