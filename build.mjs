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
const cssOut = fs.readFileSync(cssFile, 'utf8');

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
const pageTitle = 'BillCraft — Free GST Invoice Generator, Quotes & Profit Ledger (India)';
const pageDescription =
  'Create free INR & India GST tax invoices and quotes in 60 seconds with auto CGST/SGST/IGST, GSTIN checksum validation, scannable UPI QR codes, digital signatures, WhatsApp reminders, and GSTR-1-style reports. Zero watermarks, privacy-first.';

const jsonLd = {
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
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'INR',
      },
      featureList: [
        'Automatic CGST + SGST vs IGST calculation from state codes',
        '15-character Indian GSTIN Mod-36 checksum validator with auto State and PAN detection',
        'Split-pane A4 PDF invoice and quote builder with HSN/SAC codes and mixed GST slabs',
        'Offline scannable UPI QR codes for GPay, PhonePe, Paytm, and BHIM',
        'Digital signature upload or typed Authorized Signatory',
        '1-click WhatsApp and Email payment reminders',
        'Monthly, Quarterly, and Indian Financial Year GST / Tax Register CSV export',
        'Client CRM, Account Statements, Items Catalog, Expenses & Profit Ledger, and Recurring Retainers',
      ],
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Is BillCraft really free right now?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes! Right now every feature is 100% free — unlimited invoices, quotes, clients, GST reports, UPI QR codes, logo & signature upload, catalog, and recurring retainers with no watermarks.',
          },
        },
        {
          '@type': 'Question',
          name: 'How does GST (CGST + SGST vs IGST) work?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Enter your company GSTIN once in our guided setup wizard. When you pick a client, BillCraft compares your state vs the client state and automatically applies CGST + SGST (same state) or IGST (inter-state).',
          },
        },
        {
          '@type': 'Question',
          name: 'Where is my business data stored?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Your invoices, GSTIN, clients, and reports stay isolated to your own profile in your browser localStorage. Download JSON backups anytime. Owners can also enable free Firebase Auth (AUTH_SETUP.md) for real cloud Google Sign-In.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I accept UPI payments directly on my invoice?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. Add your UPI ID during setup and BillCraft renders a real, scannable UPI QR code (GPay, PhonePe, Paytm, BHIM) with the exact balance due straight on the printable A4 PDF.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I file or share my GST summary with my CA?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes — open the GST / Tax Report page to view Monthly, Quarterly, or Financial Year taxable turnover, CGST, SGST, and IGST totals, and export an accountant-ready CSV.',
          },
        },
      ],
    },
  ],
};

const jsonLdString = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

const htmlOut = `<!doctype html>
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
    <title>${pageTitle}</title>
    <meta name="description" content="${pageDescription}" />
    <meta name="keywords" content="free GST invoice generator, India GST billing software, UPI QR code invoice, CGST SGST IGST invoice maker, GSTIN validator, freelance invoice app India, GSTR-1 report, quotation maker, profit ledger, BillCraft" />
    <meta name="author" content="BillCraft" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta name="geo.region" content="IN" />
    <meta name="theme-color" content="#059669" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="BillCraft" />
    <link rel="canonical" href="${siteUrl}" />
    <link rel="manifest" href="./manifest.webmanifest" />
    ${faviconDataUri ? `<link rel="icon" type="image/svg+xml" href="${faviconDataUri}" />` : ''}
    <link rel="icon" type="image/png" sizes="32x32" href="./assets/favicon-32.png" />
    <link rel="apple-touch-icon" sizes="180x180" href="./assets/apple-touch-icon.png" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:site_name" content="BillCraft" />
    <meta property="og:title" content="${pageTitle}" />
    <meta property="og:description" content="Auto CGST/SGST vs IGST, GSTIN checksum validation, scannable UPI QR codes, digital signatures & WhatsApp reminders. Zero watermarks." />
    <meta property="og:url" content="${siteUrl}" />
    <meta property="og:image" content="${ogImageUrl}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${pageTitle}" />
    <meta name="twitter:description" content="Create polished GST-ready invoices with UPI QR codes & WhatsApp reminders. Free & privacy-first." />
    <meta name="twitter:image" content="${ogImageUrl}" />
    <script type="application/ld+json">${jsonLdString}</script>
    <style>${cssOut}</style>
  </head>
  <body>
    <div id="app"></div>
    <div id="modal-host"></div>
    <div id="toast-host" aria-live="polite"></div>
    <noscript>
      <main style="max-width:720px;margin:40px auto;padding:0 20px;font-family:Arial,sans-serif;line-height:1.6;color:#0f172a;">
        <h1>BillCraft — Free GST Invoice Generator, Quotes &amp; Profit Ledger</h1>
        <p>${pageDescription}</p>
        <h2>Included Free Services</h2>
        <ul>
          <li>5-step guided company &amp; GSTIN setup (official Mod-36 checksum, auto State &amp; PAN detection)</li>
          <li>Automatic CGST + SGST vs IGST calculation with HSN/SAC codes and mixed GST slabs (0%, 5%, 12%, 18%, 28%)</li>
          <li>Split-pane A4 PDF invoices &amp; quotes with offline scannable UPI QR codes and digital signatures</li>
          <li>1-click WhatsApp &amp; Email payment reminders</li>
          <li>Monthly, Quarterly &amp; Indian FY (Apr–Mar) GST / Tax Register reports with CSV export</li>
          <li>Client CRM, Account Statements, Items Catalog, Expenses &amp; Profit Tracker, Recurring Retainers</li>
        </ul>
        <p>Please enable JavaScript to launch the interactive BillCraft web app.</p>
      </main>
    </noscript>
    <script src="./app.js"></script>
  </body>
</html>
`;

fs.writeFileSync(path.join(distDir, 'index.html'), htmlOut, 'utf8');

// Also write a single-file portable copy you can open offline or attach anywhere
const singleFileHtml = htmlOut.replace('<script src="./app.js"></script>', () => `<script>${jsOut.replace(/<\/script>/gi, '<\\/script>')}</script>`);
fs.writeFileSync(path.join(distDir, 'billcraft-standalone.html'), singleFileHtml, 'utf8');

console.log(`Built ${modules.size} modules -> dist/`);
console.log(`  dist/index.html (${Math.round(Buffer.byteLength(htmlOut) / 1024)} KB)`);
console.log(`  dist/app.js     (${Math.round(Buffer.byteLength(jsOut) / 1024)} KB)`);
console.log(`  dist/styles.css (${Math.round(Buffer.byteLength(cssOut) / 1024)} KB)`);
console.log(`  dist/billcraft-standalone.html (${Math.round(Buffer.byteLength(singleFileHtml) / 1024)} KB)`);
