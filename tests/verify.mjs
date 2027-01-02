import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Minimal localStorage shim for auth & store tests in Node
const memStore = new Map();
globalThis.localStorage = {
  getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
  setItem: (k, v) => memStore.set(k, String(v)),
  removeItem: (k) => memStore.delete(k),
};

import { APP_CONFIG } from '../src/config/pricing.js';
import { classifyReferrerHost, recordVisitAttribution, sanitizeRefTag, trackEvent } from '../src/lib/analytics.js';
import { buildFeedbackMailto, FEEDBACK_CATEGORIES, validateFeedbackInput } from '../src/lib/feedback.js';
import { buildShareUrl } from '../src/lib/share.js';
import {
  amountInWords,
  buildCsv,
  buildUpiUri,
  computeDocumentTotals,
  csvCell,
  esc,
  getEffectiveStatus,
  getIndianFY,
  getIndianFYShort,
  getIndianQuarter,
  parseCsv,
  round2,
  safeUrl,
} from '../src/lib/format.js';
import { computeGstinCheckDigit, resolveGstMode, validateGstin } from '../src/lib/india.js';
import { encodeQrMatrix, formatBits, qrSvg, rsComputeEcc } from '../src/lib/qr.js';
import { isPro } from '../src/lib/license.js';
import {
  createOrOpenLocalProfile,
  deleteCurrentAccount,
  getAuthMode,
  getCurrentUser,
  isAuthenticated,
  isEmailJsConfigured,
  isEmailOtpConfigured,
  isFirebaseConfigured,
  needsEmailVerification,
  refreshEmailVerification,
  sendSignupOtpCode,
  sendVerificationEmail,
  sendWelcomeEmail,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
  verifySignupOtpCode,
} from '../src/lib/auth.js';
import {
  adjustStock,
  computeIntegrityHash,
  convertDocToInvoice,
  createBusinessWorkspace,
  createCreditNoteFromInvoice,
  createEmptyState,
  deleteAllUserData,
  exportCorruptQuarantine,
  exportJsonBackup,
  generateNextNumber,
  getAutoSnapshotMeta,
  getState,
  hasCorruptQuarantine,
  importJsonBackup,
  listBusinesses,
  parseBackupJson,
  replaceState,
  restoreAutoSnapshot,
  saveAutoSnapshot,
  saveDocument,
  setActiveUser,
  shouldRemindBackup,
  switchBusinessWorkspace,
  updateState,
} from '../src/lib/store.js';
import { decodePayPayload, encodePayPayload } from '../src/lib/paylink.js';
import { getSampleCatalogCsv, getSampleClientsCsv, previewCatalogCsvImport, previewClientsCsvImport } from '../src/lib/csv_import.js';
import { buildGstr1Json, computeGstr3bSummary, validateGstr1Data } from '../src/lib/exports.js';
import { answerBusinessQuestion } from '../src/lib/assistant.js';
import { getSampleBankStatementCsv, matchDepositsToInvoices, parseBankStatementCsv } from '../src/lib/bank_match.js';
import { canUseCloudSync, FIRESTORE_RULES_SNIPPET } from '../src/lib/cloud_sync.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

async function testAsync(name, fn) {
  await fn();
  passed++;
  console.log(`  PASS  ${name}`);
}

console.log('\nBillCraft Automated Verification (v2 — INR / GST / Auth / Wizard)\n');

// 1. Default INR + GST + Free-for-now
test('Defaults are INR, India GST (18%), and freeForNow unlocked', () => {
  assert.equal(APP_CONFIG.defaults.currency, 'INR');
  assert.equal(APP_CONFIG.defaults.taxMode, 'gst_intra');
  assert.equal(APP_CONFIG.defaults.taxRate, 18);
  assert.equal(APP_CONFIG.freeForNow, true);
  assert.equal(isPro(), true);
});

// 2. GSTIN validation + checksum + auto state/PAN extraction
test('GSTIN validator checks official Mod-36 checksum, state, and PAN', () => {
  const base14 = '29ABCDE1234F1Z';
  const chk = computeGstinCheckDigit(base14);
  const validGstin = base14 + chk;
  const res = validateGstin(validGstin);
  assert.equal(res.valid, true);
  assert.equal(res.checksumOk, true);
  assert.equal(res.stateCode, '29');
  assert.equal(res.stateName, 'Karnataka');
  assert.equal(res.pan, 'ABCDE1234F');

  const wrongCheckChar = chk === '0' ? '1' : '0';
  const bad = validateGstin(base14 + wrongCheckChar);
  assert.equal(bad.valid, false);
  assert.equal(bad.formatOk, true);
  assert.equal(bad.checksumOk, false);
  assert.ok(bad.message.includes('Checksum mismatch'));

  assert.equal(validateGstin('29ABC').valid, false);
  assert.equal(validateGstin('99ABCDE1234F1Z5').valid, false);
});

// 3. Automatic intra-state vs inter-state GST resolution
test('Auto GST mode picks CGST+SGST for same state and IGST for different state', () => {
  const biz = { gstRegistered: true, defaultTaxMode: 'gst_intra', stateCode: '29', state: 'Karnataka' };
  const kaClient = { stateCode: '29', state: 'Karnataka' };
  const mhClient = { stateCode: '27', state: 'Maharashtra' };
  assert.equal(resolveGstMode({ business: biz, client: kaClient }), 'gst_intra');
  assert.equal(resolveGstMode({ business: biz, client: mhClient }), 'gst_inter');
  assert.equal(resolveGstMode({ business: biz, client: kaClient, placeOfSupply: '27' }), 'gst_inter');
  assert.equal(resolveGstMode({ business: { defaultTaxMode: 'none' }, client: mhClient }), 'none');
});

// 4. Financial calculations + mixed GST slabs + void status
test('Mixed GST slabs (18% + 12%) with proportional invoice discount calculate accurately', () => {
  const doc = {
    type: 'invoice',
    status: 'sent',
    dueDate: '2099-01-01',
    taxMode: 'gst_intra',
    taxRate: 18,
    discountType: 'percent',
    discountValue: 10,
    items: [
      { description: 'Software', qty: 1, rate: 10000, discountPct: 0, taxRate: 18 }, // after 10% disc -> 9000 * 18% = 1620
      { description: 'Print', qty: 1, rate: 5000, discountPct: 0, taxRate: 12 },    // after 10% disc -> 4500 * 12% = 540
    ],
    payments: [],
  };
  const t = computeDocumentTotals(doc);
  assert.equal(t.subtotal, 15000);
  assert.equal(t.docDiscountAmt, 1500);
  assert.equal(t.taxableAmount, 13500);
  assert.equal(t.taxTotal, 2160);
  assert.equal(t.cgst, 1080);
  assert.equal(t.sgst, 1080);
  assert.equal(t.total, 15660);
  assert.equal(t.hasLineTax, true);
  assert.equal(getEffectiveStatus({ ...doc, status: 'void' }), 'void');
});

test('Flat tax, Indian odd-cent GST split, IGST, and Indian FY/Quarter helpers', () => {
  const doc = {
    type: 'invoice',
    status: 'sent',
    dueDate: '2026-01-10',
    taxMode: 'gst_inter',
    taxRate: 18,
    items: [{ description: 'SaaS Build', qty: 1, rate: 50000, discountPct: 0 }],
    payments: [{ amount: 20000 }],
  };
  const t = computeDocumentTotals(doc);
  assert.equal(t.igst, 9000);
  assert.equal(t.cgst, 0);
  assert.equal(t.total, 59000);
  assert.equal(t.balanceDue, 39000);
  assert.equal(getEffectiveStatus(doc, '2026-01-11'), 'overdue');
  assert.equal(getIndianFY('2026-12-20'), 'FY 2026-27');
  assert.equal(getIndianQuarter('2026-12-20'), 'Q3 (Oct-Dec)');
  assert.equal(getIndianFY('2027-02-15'), 'FY 2026-27');
  assert.equal(getIndianQuarter('2027-02-15'), 'Q4 (Jan-Mar)');
});

// 5. Number to words
test('Amount in words: Indian INR Lakhs/Crores and Western USD', () => {
  assert.equal(amountInWords(125000, 'INR'), 'One Lakh Twenty Five Thousand Rupees Only');
  assert.equal(amountInWords(23400000.5, 'INR'), 'Two Crore Thirty Four Lakh Rupees and Fifty Paise Only');
  assert.equal(amountInWords(1234.56, 'USD'), 'One Thousand Two Hundred Thirty Four Dollars and Fifty Six Cents Only');
});

// 6. Security helpers
test('HTML escaping, URL allowlist, and CSV formula injection protection', () => {
  assert.equal(esc('<script>"\'&'), '&lt;script&gt;&quot;&#39;&amp;');
  assert.equal(safeUrl('javascript:alert(1)'), '');
  assert.equal(safeUrl('data:text/html,<svg onload=alert(1)>', true), '');
  assert.equal(csvCell('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  const csv = buildCsv(['Name', 'Note'], [['Acme, Inc.', 'Line "A"']]);
  assert.ok(csv.includes('"Acme, Inc."') && csv.includes('"Line ""A"""'));
});

// 7. QR Code ISO/IEC 18004 verification
test('QR format info Table C.1, RS zero-syndrome, and full UPI round-trip decode', () => {
  const expectedM = [0x5412, 0x5125, 0x5e7c, 0x5b4b, 0x45f9, 0x40ce, 0x4f97, 0x4aa0];
  for (let mask = 0; mask < 8; mask++) assert.equal(formatBits(mask), expectedM[mask]);

  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  const data = new Uint8Array([0x40, 0xd2, 0x75, 0x47, 0x76, 0x17, 0x32, 0x06, 0x27, 0x26, 0x96, 0xc6, 0xc6, 0x96, 0x70, 0xec]);
  const ecc = rsComputeEcc(data, 10);
  const full = new Uint8Array(26);
  full.set(data);
  full.set(ecc, 16);
  for (let root = 0; root < 10; root++) {
    let v = 0;
    for (let i = 0; i < full.length; i++) { if (v !== 0) v = EXP[LOG[v] + root]; v ^= full[i]; }
    assert.equal(v, 0);
  }

  const uri = buildUpiUri({ upiId: 'craftpixel@okaxis', payeeName: 'CraftPixel', amount: 59000, note: 'INV-2026-004' });
  const { size, version, mask, matrix } = encodeQrMatrix(uri);
  assert.equal(size, 17 + version * 4);
  let f1 = 0;
  let f2 = 0;
  for (let i = 0; i < 15; i++) {
    f1 |= (i < 6 ? matrix[i][8] : i < 8 ? matrix[i + 1][8] : matrix[size - 15 + i][8]) << i;
    f2 |= (i < 8 ? matrix[8][size - i - 1] : i < 9 ? matrix[8][15 - i] : matrix[8][14 - i]) << i;
  }
  assert.equal(f1, f2);
  assert.equal(f1, formatBits(mask));
  assert.ok(qrSvg(uri, 92).includes('<path d="M'));
});

// 8. Firebase config check + Real PBKDF2-SHA256 local fallback + Per-User Isolation + Honest Google Gate
await testAsync('Firebase auth & EmailJS are configured, welcome email sends once with expected params, and local PBKDF2 fallback stays isolated', async () => {
  const originalMode = APP_CONFIG.auth.mode;
  const originalEmailJs = APP_CONFIG.emailjs.enabled;
  const originalFetch = globalThis.fetch;
  assert.equal(originalMode, 'firebase');
  assert.equal(getAuthMode(), 'firebase');
  assert.equal(isFirebaseConfigured(), true);
  assert.equal(isEmailJsConfigured(), true);

  // Mock fetch to verify exact EmailJS payload + per-UID deduplication offline
  let calls = [];
  globalThis.fetch = async (url, opts) => {
    calls.push({ url, body: JSON.parse(opts.body) });
    return { ok: true, status: 200, text: async () => 'OK' };
  };
  try {
    const w1 = await sendWelcomeEmail({ uid: 'uid_test_1', email: 'new@example.in', name: 'Riya' });
    assert.equal(w1.ok, true);
    assert.equal(w1.sent, true);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://api.emailjs.com/api/v1.0/email/send');
    assert.equal(calls[0].body.service_id, APP_CONFIG.emailjs.serviceId);
    assert.equal(calls[0].body.template_id, APP_CONFIG.emailjs.templateId);
    assert.equal(calls[0].body.user_id, APP_CONFIG.emailjs.publicKey);
    assert.equal(calls[0].body.template_params.to_email, 'new@example.in');
    assert.equal(calls[0].body.template_params.to_name, 'Riya');
    assert.ok(calls[0].body.template_params.app_url.startsWith('http'));

    // Second call for same UID is deduplicated
    const w2 = await sendWelcomeEmail({ uid: 'uid_test_1', email: 'new@example.in', name: 'Riya' });
    assert.equal(w2.ok, true);
    assert.equal(w2.alreadySent, true);
    assert.equal(calls.length, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }

  // Temporarily switch to local mode & disable EmailJS to test offline fallback without network calls
  APP_CONFIG.auth.mode = 'local';
  APP_CONFIG.emailjs.enabled = false;
  try {
    await signOut();
    assert.equal(isAuthenticated(), false);

    // Google button must NOT fake OAuth when Firebase isn't active
    const gRes = await signInWithGoogle();
    assert.equal(gRes.ok, false);
    assert.equal(gRes.needsConfig, true);

    // Verification & welcome helpers must fail/skip safely when disabled
    const vRes = await sendVerificationEmail();
    assert.equal(vRes.ok, false);
    const rRes = await refreshEmailVerification();
    assert.equal(rRes.ok, false);
    const wSkip = await sendWelcomeEmail({ uid: 'uid_test_2', email: 'skip@example.in', name: 'Skip' });
    assert.equal(wSkip.ok, false);
    assert.equal(wSkip.skipped, true);

    // Sign up user A
    const s1 = await signUpWithEmail({ name: 'Aarav', email: 'aarav@example.in', password: 'secretPassword1' });
    assert.equal(s1.ok, true);
    assert.equal(s1.isNew, true);
    assert.equal(isAuthenticated(), true);

    // Ensure plaintext password is never stored
    const rawUsers = memStore.get('billcraft_users_v2') || '';
    assert.ok(!rawUsers.includes('secretPassword1'), 'Plaintext password leaked into storage!');
    assert.ok(rawUsers.includes('salt') && rawUsers.includes('hash'));

    setActiveUser(s1.user);
    updateState((st) => {
      st.business.name = 'Aarav Tech Pvt Ltd';
      st.onboardingComplete = true;
    });

    // Duplicate email rejected
    const dup = await signUpWithEmail({ name: 'Aarav Dup', email: 'aarav@example.in', password: 'otherPassword' });
    assert.equal(dup.ok, false);

    // Sign out + wrong password rejected
    await signOut();
    assert.equal(isAuthenticated(), false);
    const bad = await signInWithEmail({ email: 'aarav@example.in', password: 'wrongPassword' });
    assert.equal(bad.ok, false);

    // Sign in user B via local profile -> isolated empty workspace
    const p2 = createOrOpenLocalProfile({ name: 'Priya', email: 'priya@example.in' });
    assert.equal(p2.ok, true);
    setActiveUser(p2.user);
    assert.equal(getState().business.name, '');
    assert.equal(getState().onboardingComplete, false);

    // Sign back in user A -> sees Aarav Tech Pvt Ltd preserved
    const okA = await signInWithEmail({ email: 'aarav@example.in', password: 'secretPassword1' });
    assert.equal(okA.ok, true);
    setActiveUser(okA.user);
    assert.equal(getState().business.name, 'Aarav Tech Pvt Ltd');
    assert.equal(getCurrentUser().email, 'aarav@example.in');
    await signOut();
  } finally {
    APP_CONFIG.auth.mode = originalMode;
    APP_CONFIG.emailjs.enabled = originalEmailJs;
  }
});

// 9. Empty state & dist build check
test('Empty state uses INR/GST & production dist bundle compiles cleanly', () => {
  const empty = createEmptyState({ name: 'Test', email: 't@example.in' });
  assert.equal(empty.business.defaultCurrency, 'INR');
  assert.equal(empty.business.defaultTaxMode, 'gst_intra');
  assert.equal(empty.documents.length, 0);
  assert.equal(empty.clients.length, 0);

  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  for (const file of ['index.html', 'app.js', 'styles.css', 'billcraft-standalone.html']) {
    const full = path.join(rootDir, 'dist', file);
    assert.ok(fs.existsSync(full), `Missing dist/${file}`);
    assert.ok(fs.statSync(full).size > 2000, `dist/${file} is too small`);
  }
  const appJs = fs.readFileSync(path.join(rootDir, 'dist', 'app.js'), 'utf8');
  assert.ok(!appJs.includes('\nimport '), 'Unresolved import in dist/app.js');
  assert.ok(!appJs.includes('\nexport '), 'Unresolved export in dist/app.js');
});

// 10. RCM, Tax-Inclusive, Shipping, Round-Off & TDS split math
test('RCM excludes GST from payable total; tax-inclusive, shipping, round-off, and TDS split accurately', () => {
  const rcmDoc = {
    type: 'invoice',
    taxMode: 'gst_intra',
    taxRate: 18,
    rcm: true,
    items: [{ description: 'GTA Freight', qty: 1, rate: 10000, discountPct: 0 }],
    payments: [],
  };
  const rt = computeDocumentTotals(rcmDoc);
  assert.equal(rt.rcm, true);
  assert.equal(rt.taxTotal, 1800);
  assert.equal(rt.payableTax, 0);
  assert.equal(rt.total, 10000);

  const inclDoc = {
    type: 'invoice',
    taxMode: 'gst_inter',
    pricingMode: 'inclusive',
    taxRate: 18,
    shippingCharge: 50.4,
    roundOffEnabled: true,
    items: [{ description: 'Retail Kit', qty: 1, rate: 1180, discountPct: 0 }],
    payments: [{ amount: 1100, tdsAmount: 100 }],
  };
  const it = computeDocumentTotals(inclDoc);
  assert.equal(it.subtotal, 1000);
  assert.equal(it.taxTotal, 180);
  assert.equal(it.preRoundTotal, 1230.4);
  assert.equal(it.roundOffAmt, -0.4);
  assert.equal(it.total, 1230);
  assert.equal(it.netCashPaid, 1100);
  assert.equal(it.tdsTotal, 100);
  assert.equal(it.amountPaid, 1200);
  assert.equal(it.balanceDue, 30);
});

// 11. Stateless ?pay= link round-trip
test('Stateless View & Pay token encodes/decodes cleanly and rejects corrupted tokens', () => {
  const tok = encodePayPayload({
    businessName: 'CraftPixel Studio',
    upiId: 'craftpixel@okaxis',
    invoiceNumber: 'INV/26-27/001',
    amountDue: 11800,
    currency: 'INR',
    dueDate: '2026-12-30',
    clientName: 'Kiran Digital',
  });
  const dec = decodePayPayload(tok);
  assert.equal(dec.businessName, 'CraftPixel Studio');
  assert.equal(dec.upiId, 'craftpixel@okaxis');
  assert.equal(dec.invoiceNumber, 'INV/26-27/001');
  assert.equal(dec.amountDue, 11800);
  assert.equal(decodePayPayload('not_valid_base64!!!'), null);
});

// 12. RFC-4180 CSV parser + Bulk Import with Mod-36 GSTIN validation
test('CSV parser and bulk Client/Catalog importers flag invalid GSTINs and duplicates', () => {
  const parsed = parseCsv('Name,Note\n"Acme, LLP","Line ""1"""\nBeta,Plain');
  assert.equal(parsed.length, 3);
  assert.equal(parsed[1][0], 'Acme, LLP');
  assert.equal(parsed[1][1], 'Line "1"');

  const validGst = '29ABCDE1234F1Z' + computeGstinCheckDigit('29ABCDE1234F1Z');
  const badGst = '29ABCDE1234F1Z' + (computeGstinCheckDigit('29ABCDE1234F1Z') === '0' ? '1' : '0');
  const clCsv = `Name,GSTIN,State,Phone\nGood Corp,${validGst},Karnataka,+919800000001\nBad GST Corp,${badGst},Karnataka,+919800000002\nGood Corp,,Karnataka,+919800000003`;
  const clPrev = previewClientsCsvImport(clCsv, []);
  assert.equal(clPrev.ok, true);
  assert.equal(clPrev.validRows.length, 2);
  assert.equal(clPrev.invalidRows.length, 1);
  assert.equal(clPrev.validRows[1].duplicate, true);
  assert.ok(getSampleClientsCsv().includes('Name'));

  const catPrev = previewCatalogCsvImport(getSampleCatalogCsv(), []);
  assert.equal(catPrev.ok, true);
  assert.equal(catPrev.validRows.length, 2);
  assert.equal(catPrev.invalidRows.length, 0);
});

// 13. FY numbering, doc conversion, credit notes, stock auto-decrement, backup v2.0, GSTR-1 JSON, multi-business & AI assistant
test('FY numbering, conversions, credit notes, stock tracking, backup v2.0, GSTR-1 JSON, multi-biz & AI assistant', () => {
  setActiveUser({ uid: 'test_plat', name: 'Tester', email: 'test@example.in' });
  const base = createEmptyState({ name: 'Tester', email: 'test@example.in' });
  base.business.stateCode = '29';
  base.clients.push({ id: 'cl_t1', name: 'Test Client', state: 'Karnataka', stateCode: '29', taxId: '', currency: 'INR' });
  base.documents.push({ id: 'qt_t1', type: 'quote', number: 'QT/26-27/001', clientId: 'cl_t1', issueDate: '2026-12-20', dueDate: '2027-01-19', status: 'sent', currency: 'INR', taxMode: 'gst_intra', taxRate: 18, items: [{ description: 'Design', qty: 1, rate: 10000 }], payments: [] });
  replaceState(base);
  assert.equal(getIndianFYShort('2026-12-20'), '26-27');
  assert.ok(generateNextNumber('invoice', '2026-12-20').startsWith('INV/26-27/'));
  assert.ok(generateNextNumber('credit_note', '2026-12-20').startsWith('CN/26-27/'));
  assert.ok(generateNextNumber('challan', '2026-12-20').startsWith('DC/26-27/'));

  // Add tracked product & verify auto-decrement on new invoice save
  updateState((s) => {
    s.catalog.push({ id: 'prd_1', itemType: 'product', name: 'POS Printer', rate: 5000, purchasePrice: 3000, taxRate: 18, stockQty: 10, minStock: 3 });
  });
  saveDocument({
    id: 'inv_stk_1',
    type: 'invoice',
    number: 'INV/26-27/901',
    clientId: getState().clients[0]?.id || '',
    issueDate: '2026-12-20',
    dueDate: '2026-12-30',
    status: 'sent',
    currency: 'INR',
    taxMode: 'gst_intra',
    taxRate: 18,
    items: [{ catalogItemId: 'prd_1', description: 'POS Printer', hsn: '8443', qty: 4, rate: 5000, discountPct: 0 }],
    payments: [],
  }, true);
  assert.equal(getState().catalog.find((i) => i.id === 'prd_1').stockQty, 6);
  adjustStock('prd_1', 2, 'Restock', 'BILL-1');
  assert.equal(getState().catalog.find((i) => i.id === 'prd_1').stockQty, 8);

  // Convert quote -> invoice & invoice -> credit note
  const quoteId = getState().documents.find((d) => d.type === 'quote')?.id;
  assert.ok(quoteId);
  const convId = convertDocToInvoice(quoteId);
  assert.ok(convId);
  const cnId = createCreditNoteFromInvoice(convId);
  assert.ok(cnId);
  assert.equal(getState().documents.find((d) => d.id === cnId).type, 'credit_note');

  // GSTR-1 JSON schema & GSTR-3B prep
  const g1 = buildGstr1Json(getState().documents, getState().business, getState().clients, '122026');
  assert.ok(Array.isArray(g1.b2b) && Array.isArray(g1.b2cs) && Array.isArray(g1.cdnr) && g1.hsn && Array.isArray(g1.hsn.data));
  const g3b = computeGstr3bSummary(getState().documents, getState().purchases, 'INR');
  assert.ok(typeof g3b.netPayable === 'number' && g3b.totalOutTax >= 0);

  // Backup reminder logic + v2.0 export/merge/overwrite
  updateState((s) => { s.lastBackupAt = ''; });
  while (getState().documents.filter((d) => d.type === 'invoice').length <= 5) {
    updateState((s) => {
      s.documents.push({ id: 'extra_' + s.documents.length, type: 'invoice', number: 'INV/EX/' + s.documents.length, issueDate: '2026-12-01', dueDate: '2026-12-10', status: 'paid', currency: 'INR', taxMode: 'gst_intra', taxRate: 18, items: [{ description: 'Item', qty: 1, rate: 100 }], payments: [{ amount: 118, date: '2026-12-01' }] });
    });
  }
  assert.equal(shouldRemindBackup(getState()), true);
  const backupJson = exportJsonBackup();
  assert.equal(shouldRemindBackup(getState()), false);
  const parsedBak = parseBackupJson(backupJson);
  assert.equal(parsedBak.version, '2.0');
  const mergeMsg = importJsonBackup(backupJson, 'merge');
  assert.ok(mergeMsg.includes('Merged 0 docs'));

  // Local AI Assistant deterministic math
  const aiRes = answerBusinessQuestion('What is my net profit?', getState());
  assert.ok(aiRes.title.includes('Net Profit') && aiRes.formula && aiRes.range);

  // Multi-business workspace isolation
  const biz2 = createBusinessWorkspace('Second Retail Co');
  assert.equal(getState().business.name, 'Second Retail Co');
  assert.equal(getState().documents.length, 0);
  assert.ok(listBusinesses().length >= 2);
  switchBusinessWorkspace('default');
  assert.ok(getState().documents.length > 0);
  assert.ok(biz2);
});

// 15. Bank Statement CSV parser + smart invoice auto-matcher + Firestore Cloud Sync guards
test('Bank CSV auto-matcher detects credits & ranks invoice matches; Cloud Sync guards unauthenticated users', () => {
  const sample = getSampleBankStatementCsv();
  const parsed = parseBankStatementCsv(sample);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.transactions.length, 2); // excludes debit row

  const docs = [
    { id: 'inv_m1', type: 'invoice', number: 'INV-2026-002', clientId: 'c1', status: 'sent', currency: 'INR', taxMode: 'gst_intra', taxRate: 18, items: [{ description: 'Work', qty: 1, rate: 50000 }], payments: [] },
    { id: 'inv_m2', type: 'invoice', number: 'INV-2026-003', clientId: 'c2', status: 'sent', currency: 'INR', taxMode: 'gst_intra', taxRate: 18, items: [{ description: 'Other', qty: 1, rate: 1000 }], payments: [] },
  ];
  const clients = [
    { id: 'c1', name: 'Kiran Growth Digital' },
    { id: 'c2', name: 'Other Client' },
  ];
  const matched = matchDepositsToInvoices(parsed.transactions, docs, clients);
  assert.ok(matched[0].match);
  assert.equal(matched[0].match.docId, 'inv_m1');
  assert.equal(matched[0].match.confidence, 'high');
  assert.equal(matched[1].match, null);

  // HDFC-style preamble rows + DD/MM/YYYY format
  const hdfcCsv = 'Account Statement\nAccount No: 1234\nDate,Narration,Chq/Ref No,Withdrawal Amt,Deposit Amt\n20/12/2026,NEFT INV-2026-002,UTR99,,59000.00\n';
  const hp = parseBankStatementCsv(hdfcCsv);
  assert.equal(hp.ok, true);
  assert.equal(hp.transactions[0].date, '2026-12-20');
  assert.equal(hp.transactions[0].amount, 59000);

  // Cloud sync requires Firebase-signed-in user and enforces per-user Firestore rule snippet
  assert.equal(canUseCloudSync(), false);
  assert.ok(FIRESTORE_RULES_SNIPPET.includes('request.auth.uid == userId'));
  assert.ok(FIRESTORE_RULES_SNIPPET.includes('request.auth.token.email_verified == true'));
});

// 16. Hard Email Verification Gate (blocks unverified Firebase email accounts)
test('Email verification gate blocks unverified cloud email accounts only', () => {
  assert.equal(needsEmailVerification(null), false);
  assert.equal(
    needsEmailVerification({ uid: 'u1', provider: 'firebase_email', emailVerified: false }),
    true,
  );
  assert.equal(
    needsEmailVerification({ uid: 'u1', provider: 'firebase_email' }),
    true,
  );
  assert.equal(
    needsEmailVerification({ uid: 'u1', provider: 'firebase_email', emailVerified: true }),
    false,
  );
  assert.equal(
    needsEmailVerification({ uid: 'u2', provider: 'firebase_google', emailVerified: true }),
    false,
  );
  assert.equal(
    needsEmailVerification({ uid: 'u3', provider: 'local_email' }),
    false,
  );
});

// 17. Account & All Data Deletion (strictly isolated to target UID)
await testAsync('deleteCurrentAccount and deleteAllUserData wipe all target user data without touching other accounts', async () => {
  const originalMode = APP_CONFIG.auth.mode;
  APP_CONFIG.auth.mode = 'local';
  try {
    const a = await signUpWithEmail({ name: 'Keep Me', email: 'keep@example.in', password: 'password123' });
    assert.equal(a.ok, true);
    setActiveUser(a.user);
    updateState((s) => { s.business.name = 'Keep Business'; });
    await signOut();

    const b = await signUpWithEmail({ name: 'Delete Me', email: 'delete@example.in', password: 'password123' });
    assert.equal(b.ok, true);
    setActiveUser(b.user);
    updateState((s) => { s.business.name = 'Delete Business Primary'; });
    createBusinessWorkspace('Delete Business Secondary');

    const delRes = await deleteCurrentAccount();
    assert.equal(delRes.ok, true);
    assert.equal(isAuthenticated(), false);

    const deletedBizIds = deleteAllUserData(b.user.uid);
    assert.ok(deletedBizIds.length >= 2);
    assert.equal(memStore.has(`billcraft_state_v2_${b.user.uid}`), false);
    assert.equal(memStore.has(`billcraft_businesses_v1_${b.user.uid}`), false);

    // Deleted account can no longer sign in
    const retry = await signInWithEmail({ email: 'delete@example.in', password: 'password123' });
    assert.equal(retry.ok, false);

    // Other account remains completely intact
    const keepIn = await signInWithEmail({ email: 'keep@example.in', password: 'password123' });
    assert.equal(keepIn.ok, true);
    setActiveUser(keepIn.user);
    assert.equal(getState().business.name, 'Keep Business');
    await signOut();
  } finally {
    APP_CONFIG.auth.mode = originalMode;
  }
});

// 18. 6-Digit EmailJS OTP send/verify/lockout flow
await testAsync('6-digit OTP sends via EmailJS template, verifies matching code, rejects wrong codes, and locks after 5 attempts', async () => {
  assert.equal(isEmailOtpConfigured(), true);
  assert.equal(APP_CONFIG.emailjs.otpTemplateId, 'template_tunyw3a');
  assert.equal(needsEmailVerification({ uid: 'u9', provider: 'firebase_email', emailVerified: false, otpVerified: true }), false);

  const origTpl = APP_CONFIG.emailjs.otpTemplateId;
  const origFetch = globalThis.fetch;
  let capturedOtp = '';
  let capturedParams = null;
  globalThis.fetch = async (_url, opts) => {
    const body = JSON.parse(opts.body);
    capturedParams = body.template_params;
    capturedOtp = body.template_params.otp_code;
    return { ok: true, status: 200, text: async () => 'OK' };
  };
  APP_CONFIG.emailjs.otpTemplateId = 'template_otp_test';
  try {
    assert.equal(isEmailOtpConfigured(), true);
    const sendRes = await sendSignupOtpCode({ name: 'Rohan', email: 'rohan@example.in' });
    assert.equal(sendRes.ok, true);
    assert.match(capturedOtp, /^\d{6}$/);
    assert.equal(capturedParams.to_email, 'rohan@example.in');
    assert.equal(capturedParams.expiry_minutes, '10');

    // Wrong code fails cleanly
    const wrongOtp = capturedOtp === '000000' ? '111111' : '000000';
    const badRes = await verifySignupOtpCode({ email: 'rohan@example.in', code: wrongOtp });
    assert.equal(badRes.ok, false);

    // Correct code succeeds once, then cannot be reused
    const goodRes = await verifySignupOtpCode({ email: 'rohan@example.in', code: capturedOtp });
    assert.equal(goodRes.ok, true);
    const reuseRes = await verifySignupOtpCode({ email: 'rohan@example.in', code: capturedOtp });
    assert.equal(reuseRes.ok, false);

    // 5 consecutive wrong codes lock out the OTP
    await sendSignupOtpCode({ name: 'Rohan', email: 'rohan@example.in' });
    const bad2 = capturedOtp === '999999' ? '888888' : '999999';
    for (let i = 0; i < 4; i++) {
      const r = await verifySignupOtpCode({ email: 'rohan@example.in', code: bad2 });
      assert.equal(r.ok, false);
      assert.ok(!r.locked);
    }
    const fifth = await verifySignupOtpCode({ email: 'rohan@example.in', code: bad2 });
    assert.equal(fifth.ok, false);
    assert.equal(fifth.locked, true);
  } finally {
    APP_CONFIG.emailjs.otpTemplateId = origTpl;
    globalThis.fetch = origFetch;
  }
});

// 19. Regression tests for Production Readiness audit fixes
test('Mixed 0% line items emit no zero-tax CGST/SGST lines', () => {
  const zeroDoc = {
    type: 'invoice',
    taxMode: 'gst_intra',
    taxRate: 18,
    items: [{ description: 'Exempt Book', qty: 2, rate: 500, discountPct: 0, taxRate: 0 }],
    payments: [],
  };
  const t = computeDocumentTotals(zeroDoc);
  assert.equal(t.taxTotal, 0);
  assert.equal(t.taxLines.length, 0);
});

test('GSTR-1 nets B2C credit notes against b2cs, respects explicit taxMode, and GSTR-3B handles RCM notes', () => {
  const docs = [
    {
      id: 'inv_b2c_1',
      type: 'invoice',
      number: 'INV/26-27/101',
      issueDate: '2026-11-10',
      dueDate: '2026-11-24',
      status: 'sent',
      currency: 'INR',
      placeOfSupply: '29',
      taxMode: 'gst_intra',
      taxRate: 18,
      items: [{ description: 'Retail Service', hsn: '998314', qty: 1, rate: 10000, discountPct: 0, taxRate: 18 }],
      payments: [],
    },
    {
      id: 'cn_b2c_1',
      type: 'credit_note',
      number: 'CN/26-27/101',
      originalInvoiceNumber: 'INV/26-27/101',
      originalInvoiceDate: '2026-11-10',
      issueDate: '2026-11-15',
      dueDate: '2026-11-15',
      status: 'issued',
      currency: 'INR',
      placeOfSupply: '29',
      taxMode: 'gst_intra',
      taxRate: 18,
      items: [{ description: 'Retail Service', hsn: '998314', qty: 1, rate: 2000, discountPct: 0, taxRate: 18 }],
      payments: [],
    },
    {
      id: 'inv_rcm_1',
      type: 'invoice',
      number: 'INV/26-27/102',
      issueDate: '2026-11-12',
      dueDate: '2026-11-26',
      status: 'sent',
      currency: 'INR',
      placeOfSupply: '27',
      taxMode: 'gst_intra',
      taxRate: 18,
      rcm: true,
      items: [{ description: 'GTA Freight', hsn: '9965', qty: 1, rate: 5000, discountPct: 0, taxRate: 18 }],
      payments: [],
    },
    {
      id: 'cn_rcm_1',
      type: 'credit_note',
      number: 'CN/26-27/102',
      issueDate: '2026-11-18',
      dueDate: '2026-11-18',
      status: 'issued',
      currency: 'INR',
      placeOfSupply: '27',
      taxMode: 'gst_intra',
      taxRate: 18,
      rcm: true,
      items: [{ description: 'GTA Freight', hsn: '9965', qty: 1, rate: 1000, discountPct: 0, taxRate: 18 }],
      payments: [],
    },
  ];
  const biz = { taxId: '', stateCode: '29', defaultHsn: '' };
  const g1 = buildGstr1Json(docs, biz, [], '112026');
  assert.equal(g1.fp, '112026');
  // B2CS row for 29 intra 18% should be 10000 - 2000 = 8000 (matching HSN!)
  const b2cs29 = g1.b2cs.find((r) => r.pos === '29' && r.rt === 18);
  assert.equal(b2cs29.txval, 8000);
  assert.equal(b2cs29.camt, 720);
  assert.equal(b2cs29.samt, 720);
  // Explicit taxMode gst_intra respected even if pos=27 (matches PDF invoice tax split)
  const b2cs27 = g1.b2cs.find((r) => r.pos === '27' && r.rt === 18);
  assert.equal(b2cs27.sply_ty, 'INTRA');
  assert.equal(b2cs27.txval, 4000);

  const g3b = computeGstr3bSummary(docs, [], 'INR');
  assert.equal(g3b.taxableOut, 8000);
  assert.equal(g3b.rcmOut, 4000);
  assert.equal(g3b.cgstOut, 720);
  assert.equal(g3b.sgstOut, 720);
  assert.equal(g3b.igstOut, 0);

  // Assistant must exclude RCM tax from output GST collected
  const aiGst = answerBusinessQuestion('How much GST have I collected?', {
    business: { defaultCurrency: 'INR' },
    documents: docs,
    clients: [],
    expenses: [],
    purchases: [],
  });
  assert.ok(aiGst.title.includes('1,440.00'), `Expected ₹1,440.00 non-RCM GST in assistant title, got: ${aiGst.title}`);
  assert.ok(aiGst.answer.includes('RCM Tax'));
});

test('convertDocToInvoice decrements stock; generateNextNumber skips collisions; backup merge preserves stockMovements & reconciles sequences', () => {
  setActiveUser({ uid: 'test_reg_1', name: 'Reg User', email: 'reg@example.in' });
  const base = createEmptyState({ name: 'Reg User', email: 'reg@example.in' });
  base.catalog.push({ id: 'p_reg', itemType: 'product', name: 'Widget', rate: 1000, purchasePrice: 500, taxRate: 18, stockQty: 10, minStock: 2 });
  base.clients.push({ id: 'c_reg', name: 'Client Reg', stateCode: '29', state: 'Karnataka', currency: 'INR' });
  base.documents.push({
    id: 'inv_col_1',
    type: 'invoice',
    number: 'INV/26-27/001',
    issueDate: '2026-12-20',
    dueDate: '2026-12-30',
    status: 'sent',
    currency: 'INR',
    taxMode: 'gst_intra',
    taxRate: 18,
    items: [{ description: 'Item', qty: 1, rate: 100 }],
    payments: [],
  });
  base.documents.push({
    id: 'qt_reg_1',
    type: 'quote',
    number: 'QT/26-27/001',
    clientId: 'c_reg',
    issueDate: '2026-12-20',
    dueDate: '2027-01-20',
    status: 'sent',
    currency: 'INR',
    taxMode: 'gst_intra',
    taxRate: 18,
    items: [{ catalogItemId: 'p_reg', description: 'Widget', qty: 3, rate: 1000 }],
    payments: [],
  });
  replaceState(base);

  // Next number skips existing INV/26-27/001 even when nextInvoiceSeq is 1
  assert.equal(generateNextNumber('invoice', '2026-12-20'), 'INV/26-27/002');
  const convId = convertDocToInvoice('qt_reg_1');
  assert.ok(convId);
  assert.equal(getState().documents.find((d) => d.id === convId).number, 'INV/26-27/002');
  assert.equal(getState().catalog.find((i) => i.id === 'p_reg').stockQty, 7);
  assert.ok(getState().stockMovements.length >= 1);

  // Merge backup with stockMovements & higher doc sequence
  const incoming = JSON.stringify({
    version: '2.0',
    data: {
      ...createEmptyState(),
      documents: [{ id: 'imp_99', type: 'invoice', number: 'INV/26-27/015', issueDate: '2026-12-20', status: 'sent', currency: 'INR', items: [{ qty: 1, rate: 100 }] }],
      clients: [],
      stockMovements: [{ id: 'stk_imp_1', date: '2026-12-20', itemId: 'p_reg', itemName: 'Widget', delta: 5, balance: 12, reason: 'Restock' }],
    },
  });
  importJsonBackup(incoming, 'merge');
  assert.ok(getState().stockMovements.some((m) => m.id === 'stk_imp_1'));
  assert.equal(generateNextNumber('invoice', '2026-12-20'), 'INV/26-27/016');
});

test('Catalog CSV rejects empty rate and detects intra-file duplicates; Client CSV detects intra-file GSTIN duplicates', () => {
  const catCsv = 'Item Name,Type,Rate,GST %\nItem A,service,,18\nItem B,service,500,18\nItem B,service,600,18\n';
  const cp = previewCatalogCsvImport(catCsv, []);
  assert.equal(cp.invalidRows.length, 1);
  assert.equal(cp.validRows.length, 2);
  assert.equal(cp.validRows[0].duplicate, false);
  assert.equal(cp.validRows[1].duplicate, true);

  const validGst = '29ABCDE1234F1Z' + computeGstinCheckDigit('29ABCDE1234F1Z');
  const clCsv = `Name,GSTIN,State\nAlpha Co,${validGst},Karnataka\nBeta Co,${validGst},Karnataka\n`;
  const clp = previewClientsCsvImport(clCsv, []);
  assert.equal(clp.validRows.length, 2);
  assert.equal(clp.validRows[0].duplicate, false);
  assert.equal(clp.validRows[1].duplicate, true);
});

await testAsync('OTP resend cooldown blocks rapid duplicate requests for the same email', async () => {
  const origTpl = APP_CONFIG.emailjs.otpTemplateId;
  const origFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: true, status: 200, text: async () => 'OK' });
  APP_CONFIG.emailjs.otpTemplateId = 'template_otp_rl';
  try {
    const r1 = await sendSignupOtpCode({ name: 'Rate Test', email: 'ratelimit@example.in' });
    assert.equal(r1.ok, true);
    const r2 = await sendSignupOtpCode({ name: 'Rate Test', email: 'ratelimit@example.in' });
    assert.equal(r2.ok, false);
    assert.equal(r2.rateLimited, true);
  } finally {
    APP_CONFIG.emailjs.otpTemplateId = origTpl;
    globalThis.fetch = origFetch;
  }
});

test('Generated static SEO pages include terms/ and match sitemap.xml', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  assert.ok(fs.existsSync(path.join(rootDir, 'dist', 'terms', 'index.html')));
  assert.ok(fs.existsSync(path.join(rootDir, 'dist', 'contact', 'index.html')));
  const sm = fs.readFileSync(path.join(rootDir, 'dist', 'sitemap.xml'), 'utf8');
  assert.ok(sm.includes('/BillCraft/terms/'));
  assert.ok(sm.includes('/BillCraft/contact/'));
  assert.ok(sm.includes('/BillCraft/tools/gst-calculator/'));
  assert.ok(sm.includes('/BillCraft/privacy/'));
});

test('Official support email is billcraftapp@gmail.com and feedback mailto encodes honestly', () => {
  assert.equal(APP_CONFIG.supportEmail, 'billcraftapp@gmail.com');
  assert.ok(FEEDBACK_CATEGORIES.includes('General Feedback'));
  assert.ok(FEEDBACK_CATEGORIES.includes('Report a Bug'));
  assert.ok(FEEDBACK_CATEGORIES.includes('Suggest a Feature'));
  assert.ok(FEEDBACK_CATEGORIES.includes('Report an Incorrect Calculation'));
  assert.ok(FEEDBACK_CATEGORIES.includes('Report a Usability Problem'));

  const bad = validateFeedbackInput({ category: 'Report a Bug', message: 'hi', replyEmail: 'not-an-email' });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.message);
  assert.ok(bad.errors.replyEmail);

  const warn = validateFeedbackInput({
    category: 'Report a Bug',
    message: 'My password=SuperSecret123 stopped working on login',
  });
  assert.equal(warn.ok, true);
  assert.ok(warn.warning.length > 10);

  const draft = buildFeedbackMailto({
    category: 'Report an Incorrect Calculation',
    message: 'CGST + SGST test on ₹1,000 & 18% GST showed unexpected rounding.',
    page: 'GST Calculator / GSTIN Validator',
    device: 'Android Phone / Tablet',
    replyEmail: 'user@example.com',
  });
  assert.equal(draft.recipient, 'billcraftapp@gmail.com');
  assert.ok(draft.mailtoUrl.startsWith('mailto:billcraftapp@gmail.com?subject='));
  assert.ok(draft.mailtoUrl.includes('body='));
  assert.ok(!draft.mailtoUrl.includes('& 18%'), 'Raw ampersand should be URL-encoded');
  assert.ok(decodeURIComponent(draft.mailtoUrl).includes('CGST + SGST test'));
  assert.ok(decodeURIComponent(draft.mailtoUrl).includes('do not attach complete invoices'));
});

test('Referral share URL helper sanitizes tags and builds real canonical links', () => {
  assert.equal(sanitizeRefTag(' My Studio!@# 2026 '), 'mystudio2026');
  assert.equal(
    buildShareUrl({ path: '', refTag: 'Friend-01' }),
    'https://cyphernest-coder.github.io/BillCraft/?ref=friend-01',
  );
  assert.equal(
    buildShareUrl({ path: '/tools/gst-calculator/', refTag: 'wa_share' }),
    'https://cyphernest-coder.github.io/BillCraft/tools/gst-calculator/?ref=wa_share',
  );
  assert.equal(
    buildShareUrl({ path: 'contact' }),
    'https://cyphernest-coder.github.io/BillCraft/contact/',
  );
});

test('Analytics strips PII/financial fields, classifies referrers coarsely, and tracks returning visits', () => {
  const origWin = globalThis.window;
  const origDoc = globalThis.document;
  try {
    globalThis.window = {
      dataLayer: [],
      location: { search: '?ref=WA_Test-1&pay=SECRET_TOKEN', hostname: 'cyphernest-coder.github.io' },
    };
    globalThis.document = { referrer: 'https://www.google.co.in/search?q=gst+invoice+generator' };

    assert.equal(classifyReferrerHost('https://www.google.co.in/search?q=private'), 'google');
    assert.equal(classifyReferrerHost('https://wa.me/919876543210'), 'whatsapp');
    assert.equal(classifyReferrerHost(''), 'direct');

    trackEvent('invoice_created', {
      doc_type: 'invoice',
      amount: 99999,
      clientName: 'Secret Corp',
      gstin: '29ABCDE1234F1Z5',
      email: 'private@corp.in',
      source: 'builder',
    });
    const ev = globalThis.window.dataLayer[0];
    assert.equal(ev.event, 'invoice_created');
    assert.equal(ev.doc_type, 'invoice');
    assert.equal(ev.source, 'builder');
    assert.equal(ev.amount, undefined);
    assert.equal(ev.clientName, undefined);
    assert.equal(ev.gstin, undefined);
    assert.equal(ev.email, undefined);

    memStore.delete('billcraft_visit_meta_v1');
    const a1 = recordVisitAttribution();
    assert.equal(a1.currentRef, 'wa_test-1');
    assert.equal(a1.isReturning, false);
    const serialized = JSON.stringify(globalThis.window.dataLayer);
    assert.ok(!serialized.includes('SECRET_TOKEN'));
    assert.ok(serialized.includes('referral_visit'));

    memStore.set(
      'billcraft_visit_meta_v1',
      JSON.stringify({ firstVisitDay: '2026-01-01', lastVisitDay: '2026-01-01', visitCount: 1, firstSource: 'google', firstRef: '' }),
    );
    const a2 = recordVisitAttribution();
    assert.equal(a2.isReturning, true);
    assert.equal(a2.visitCount, 2);
  } finally {
    globalThis.window = origWin;
    globalThis.document = origDoc;
  }
});

test('All static SEO pages have unique titles, descriptions, valid canonicals, JSON-LD, and billcraftapp@gmail.com in contact', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const robots = fs.readFileSync(path.join(rootDir, 'robots.txt'), 'utf8');
  assert.ok(robots.includes('Sitemap: https://cyphernest-coder.github.io/BillCraft/sitemap.xml'));

  const sm = fs.readFileSync(path.join(rootDir, 'dist', 'sitemap.xml'), 'utf8');
  const locs = Array.from(sm.matchAll(/<loc>([^<]+)<\/loc>/g)).map((m) => m[1]);
  assert.equal(locs.length, new Set(locs).size, 'Duplicate URL found in sitemap.xml');
  assert.ok(locs.length >= 28, `Expected >=28 sitemap URLs, got ${locs.length}`);

  const seenTitles = new Set();
  for (const loc of locs) {
    const rel = loc.replace('https://cyphernest-coder.github.io/BillCraft/', '').replace(/\/+$/, '');
    const htmlPath = rel ? path.join(rootDir, 'dist', ...rel.split('/'), 'index.html') : path.join(rootDir, 'dist', 'index.html');
    assert.ok(fs.existsSync(htmlPath), `Missing built HTML for sitemap URL ${loc}: ${htmlPath}`);
    const html = fs.readFileSync(htmlPath, 'utf8');
    const titleMatch = html.match(/<title>([^<]+)<\/title>/);
    const descMatch = html.match(/<meta name="description" content="([^"]+)"/);
    const canonMatch = html.match(/<link rel="canonical" href="([^"]+)"/);
    const ldMatch = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
    assert.ok(titleMatch && titleMatch[1].trim().length > 5, `Missing title on ${loc}`);
    assert.ok(!seenTitles.has(titleMatch[1]), `Duplicate <title> "${titleMatch[1]}" on ${loc}`);
    seenTitles.add(titleMatch[1]);
    assert.ok(descMatch && descMatch[1].trim().length > 20, `Missing description on ${loc}`);
    assert.equal(canonMatch?.[1], loc, `Canonical mismatch on ${loc}`);
    assert.ok(ldMatch, `Missing JSON-LD on ${loc}`);
    const parsedLd = JSON.parse(ldMatch[1]);
    assert.equal(parsedLd['@context'], 'https://schema.org');
  }

  const homeHtml = fs.readFileSync(path.join(rootDir, 'dist', 'index.html'), 'utf8');
  assert.ok(homeHtml.includes('FAQPage'), 'Homepage JSON-LD missing FAQPage');
  assert.ok(homeHtml.includes('billcraftapp@gmail.com'), 'Homepage missing official support email');

  const contactHtml = fs.readFileSync(path.join(rootDir, 'dist', 'contact', 'index.html'), 'utf8');
  assert.ok(contactHtml.includes('ContactPage'), 'Contact JSON-LD missing ContactPage');
  assert.ok(contactHtml.includes('mailto:billcraftapp@gmail.com'), 'Contact page missing mailto:billcraftapp@gmail.com');

  const appJs = fs.readFileSync(path.join(rootDir, 'dist', 'app.js'), 'utf8');
  assert.ok(appJs.includes('billcraftapp@gmail.com'), 'Bundled app.js missing billcraftapp@gmail.com');
  assert.ok(!appJs.includes('purchase-order-generator'), 'Should not fabricate nonexistent PO generator route');
});

test('Decimal-safe round2 handles binary float edge cases and negatives', () => {
  assert.equal(round2(1.005), 1.01);
  assert.equal(round2(35.855), 35.86);
  assert.equal(round2(2.675), 2.68);
  assert.equal(round2(-1.005), -1.01);
  assert.equal(Object.is(round2(-0.001), 0), true);
  assert.equal(round2(NaN), 0);
  assert.equal(round2(Infinity), 0);
});

test('Backup v2.0 includes integrity checksum, strips prototype pollution, sanitizes image URIs, and assigns missing IDs on merge', () => {
  const prevStorage = globalThis.localStorage;
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    get length() { return mem.size; },
    key: (i) => Array.from(mem.keys())[i] ?? null,
  };
  try {
    setActiveUser({ uid: 'bak_hardening_u1', name: 'Test Owner', email: 'test@example.com' });
    updateState((s) => {
      s.business.name = 'Hardening Co';
      s.clients.push({ id: 'cl_1', name: 'Alpha Corp', state: 'Karnataka', stateCode: '29' });
      s.documents.push({ id: 'doc_1', type: 'invoice', number: 'INV/26-27/001', clientId: 'cl_1', items: [{ qty: 1, rate: 1000 }] });
    });

    const rawBackup = exportJsonBackup();
    const obj = JSON.parse(rawBackup);
    assert.equal(obj.integrity?.algorithm, 'fnv1a-64');
    assert.equal(obj.integrity?.hash, computeIntegrityHash(JSON.stringify(obj.data)));

    const parsedOk = parseBackupJson(rawBackup);
    assert.equal(parsedOk.integrityStatus, 'verified');
    assert.equal(parsedOk.warnings.length, 0);

    // Tampered payload triggers mismatch warning
    const tampered = JSON.parse(rawBackup);
    tampered.data.business.name = 'Tampered Name';
    const parsedTampered = parseBackupJson(JSON.stringify(tampered));
    assert.equal(parsedTampered.integrityStatus, 'mismatch');
    assert.ok(parsedTampered.warnings.some((w) => w.includes('checksum mismatch')));

    // Dangerous keys & unsafe logo URL are stripped
    const evil = '{"version":"2.0","data":{"business":{"name":"Evil","logoDataUrl":"javascript:alert(1)"},"__proto__":{"polluted":true},"clients":[{"name":"NoId Client"}],"documents":[{"type":"invoice","number":"INV-NO-ID","items":[]}]}}';
    const parsedEvil = parseBackupJson(evil);
    assert.equal(parsedEvil.data.business.logoDataUrl, '');
    assert.equal(({}).polluted, undefined);
    assert.ok(parsedEvil.data.clients[0].id);
    assert.ok(parsedEvil.data.documents[0].id);
    assert.ok(parsedEvil.warnings.length >= 2);

    // Merge assigns IDs instead of dropping records and counts skipped duplicates
    const msg = importJsonBackup(rawBackup, 'merge');
    assert.ok(msg.includes('duplicates skipped'));
  } finally {
    deleteAllUserData('bak_hardening_u1');
    globalThis.localStorage = prevStorage;
  }
});

test('Auto/manual safety snapshots protect overwrite and corrupted localStorage is quarantined', () => {
  const prevStorage = globalThis.localStorage;
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
    get length() { return mem.size; },
    key: (i) => Array.from(mem.keys())[i] ?? null,
  };
  try {
    setActiveUser({ uid: 'snap_u1', name: 'Snap User', email: 'snap@example.com' });
    updateState((s) => {
      s.business.name = 'Original Biz';
      s.documents.push({ id: 'doc_orig', type: 'invoice', number: 'INV/26-27/010', items: [{ qty: 2, rate: 500 }] });
      s.clients.push({ id: 'cl_orig', name: 'Original Client' });
    });
    assert.equal(saveAutoSnapshot('manual'), true);
    const meta = getAutoSnapshotMeta();
    assert.ok(meta && meta.docs === 1 && meta.clients === 1);

    // Overwriting with an empty backup creates pre_restore_overwrite snapshot
    importJsonBackup(JSON.stringify({ version: '2.0', data: createEmptyState() }), 'overwrite');
    assert.equal(getState().documents.length, 0);

    // Restoring safety snapshot recovers Original Biz
    const msg = restoreAutoSnapshot();
    assert.ok(msg.includes('1 docs'));
    assert.equal(getState().business.name, 'Original Biz');
    assert.equal(getState().documents.length, 1);

    // Simulate corrupted raw storage payload and verify quarantine preservation
    mem.set('billcraft_state_v2_corrupt_u1', '{not-valid-json');
    setActiveUser({ uid: 'corrupt_u1', name: 'Corrupt Test', email: 'c@example.com' });
    assert.equal(hasCorruptQuarantine(), true);
    assert.equal(exportCorruptQuarantine(), '{not-valid-json');
  } finally {
    deleteAllUserData('snap_u1');
    deleteAllUserData('corrupt_u1');
    globalThis.localStorage = prevStorage;
  }
});

test('validateGstr1Data flags missing GSTIN, invalid client GSTIN, missing HSN, non-INR docs, missing CN refs, and negative B2CS', () => {
  const business = { gstRegistered: true, taxId: '', stateCode: '29', defaultHsn: '' };
  const clients = [
    { id: 'c_bad', name: 'Bad GST Co', taxId: '29ABCDE1234F1Z0', stateCode: '29' },
    { id: 'c_good', name: 'Valid GST Co', taxId: '27AAPFU0939F1ZV', stateCode: '27' },
  ];
  const docs = [
    { id: 'd1', type: 'invoice', number: 'INV-1', currency: 'USD', taxMode: 'none', items: [{ qty: 1, rate: 100 }] },
    { id: 'd2', type: 'credit_note', number: 'CN-1', currency: 'INR', taxMode: 'gst_intra', placeOfSupply: '29', clientId: 'c_bad', items: [{ qty: 1, rate: 500, taxRate: 18 }] },
    { id: 'd3', type: 'credit_note', number: 'CN-2', currency: 'INR', taxMode: 'gst_inter', placeOfSupply: '27', clientId: 'c_good', items: [{ qty: 1, rate: 200, taxRate: 18, hsn: '998314' }] },
  ];
  const res = validateGstr1Data(docs, business, clients, '042026');
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => e.includes('Business GSTIN is missing')));
  assert.ok(res.warnings.some((w) => w.includes('non-INR')));
  assert.ok(res.warnings.some((w) => w.includes('invalid client GSTIN')));
  assert.ok(res.warnings.some((w) => w.includes('HSN/SAC')));
  assert.ok(res.warnings.some((w) => w.includes('original invoice number')));
  assert.ok(res.warnings.some((w) => w.includes('negative')));
});

test('Generated dist/404.html supports GitHub Pages SPA route redirects and fallback links', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const html404Path = path.join(rootDir, 'dist', '404.html');
  assert.ok(fs.existsSync(html404Path), 'Missing dist/404.html');
  const html = fs.readFileSync(html404Path, 'utf8');
  assert.ok(html.includes('/dashboard'), '404.html missing /dashboard route');
  assert.ok(html.includes('/settings'), '404.html missing /settings route');
  assert.ok(html.includes('/gst-report'), '404.html missing /gst-report route');
  assert.ok(html.includes('/partners'), '404.html missing /partners route');
  assert.ok(html.includes('href="/BillCraft/"'), '404.html missing home link');
});

test('Partnership enquiry helper validates fields, detects sensitive text, and builds mailto draft', async () => {
  const {
    buildPartnerEnquiryMailto,
    PARTNER_INTEREST_AREAS,
    PARTNER_ORG_TYPES,
    validatePartnerEnquiryInput,
  } = await import('../src/lib/partners.js');

  const bad = validatePartnerEnquiryInput({
    orgName: 'A',
    contactName: '',
    orgType: 'Invalid',
    interest: 'Invalid',
    replyEmail: 'not-an-email',
    message: 'Too short',
  });
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.orgName);
  assert.ok(bad.errors.contactName);
  assert.ok(bad.errors.orgType);
  assert.ok(bad.errors.interest);
  assert.ok(bad.errors.replyEmail);
  assert.ok(bad.errors.message);

  const sensitive = validatePartnerEnquiryInput({
    orgName: 'Demo CA Firm',
    contactName: 'Priya',
    orgType: PARTNER_ORG_TYPES[0],
    interest: PARTNER_INTEREST_AREAS[0],
    replyEmail: 'priya@example.com',
    message: 'Testing password: supersecretvalue123 for review.',
  });
  assert.equal(sensitive.ok, true);
  assert.ok(sensitive.warning.length > 0, 'Expected sensitive data warning');

  const draft = buildPartnerEnquiryMailto(sensitive.clean);
  assert.equal(draft.recipient, 'billcraftapp@gmail.com');
  assert.ok(draft.subject.includes('[BillCraft Partnership]'));
  assert.ok(draft.subject.includes('Demo CA Firm'));
  assert.ok(draft.mailtoUrl.startsWith('mailto:billcraftapp@gmail.com?'));
  assert.ok(draft.body.includes('Organization: Demo CA Firm'));
});

test('Generated /partners/ page, sitemap.xml, and PDF brochure asset are valid and linked', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const partnersHtmlPath = path.join(rootDir, 'dist', 'partners', 'index.html');
  assert.ok(fs.existsSync(partnersHtmlPath), 'Missing dist/partners/index.html');
  const html = fs.readFileSync(partnersHtmlPath, 'utf8');
  assert.ok(html.includes('rel="canonical" href="https://cyphernest-coder.github.io/BillCraft/partners/"'));
  assert.ok(html.includes('billcraftapp@gmail.com'));
  assert.ok(html.includes('billcraft-partnership-overview.pdf'));
  assert.ok(html.includes('application/ld+json'));

  const sm = fs.readFileSync(path.join(rootDir, 'dist', 'sitemap.xml'), 'utf8');
  assert.ok(sm.includes('https://cyphernest-coder.github.io/BillCraft/partners/'));

  const pdfPath = path.join(rootDir, 'assets', 'billcraft-partnership-overview.pdf');
  assert.ok(fs.existsSync(pdfPath), 'Missing assets/billcraft-partnership-overview.pdf');
  const pdfHead = fs.readFileSync(pdfPath).subarray(0, 5).toString('ascii');
  assert.equal(pdfHead, '%PDF-', 'Partnership brochure is not a valid PDF file');
});

test('Invoice editor uses sticky side preview and blue default while preserving saved colors', async () => {
  const { defaultBusiness } = await import('../src/lib/store.js');
  const { renderDocumentHtml } = await import('../src/lib/templates.js');
  const { APP_CONFIG } = await import('../src/config/pricing.js');

  assert.equal(APP_CONFIG.accentColors[0].value, '#2563eb', 'First accent swatch should be Blue #2563eb');
  assert.ok(APP_CONFIG.accentColors.some((c) => c.value === '#059669'), 'Emerald swatch must remain available');
  assert.equal(defaultBusiness().accentColor, '#2563eb', 'New businesses must default to Blue #2563eb');

  const htmlDefault = renderDocumentHtml(
    { id: 't1', type: 'invoice', number: 'INV-1', items: [{ description: 'Item', qty: 1, rate: 100 }] },
    null,
    { name: 'Test Biz', defaultCurrency: 'INR' },
  );
  assert.ok(htmlDefault.includes('--doc-accent:#2563eb'), 'Default rendered invoice must use blue accent');

  const htmlSaved = renderDocumentHtml(
    { id: 't2', type: 'invoice', number: 'INV-2', accentColor: '#059669', items: [{ description: 'Item', qty: 1, rate: 100 }] },
    null,
    { name: 'Test Biz', defaultCurrency: 'INR', accentColor: '#2563eb' },
  );
  assert.ok(htmlSaved.includes('--doc-accent:#059669'), 'Saved invoice accentColor must be preserved');

  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const css = fs.readFileSync(path.join(rootDir, 'dist', 'styles.css'), 'utf8');
  assert.ok(/overflow-x:\s*clip/.test(css), 'body must use overflow-x: clip for reliable sticky positioning');
  assert.ok(css.includes('.bc-builder-preview-pane') && /position:\s*sticky/.test(css), 'Preview pane must be sticky');
  assert.ok(/overflow-y:\s*auto/.test(css), 'Preview container must allow internal scrolling when taller than viewport');
});

// Audit remediation regression tests
test('dist/ includes all static assets required by Firebase Hosting', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  for (const rel of [
    'manifest.webmanifest',
    'robots.txt',
    'llms.txt',
    'googlea0cfe3c6ca4ce23b.html',
    'assets/favicon-32.png',
    'assets/apple-touch-icon.png',
    'assets/og-image.png',
    'assets/billcraft-partnership-overview.pdf',
  ]) {
    const full = path.join(rootDir, 'dist', rel);
    assert.ok(fs.existsSync(full), `Missing dist/${rel}`);
    assert.ok(fs.statSync(full).size > 0, `Empty dist/${rel}`);
  }
});

test('404.html title is accurate and unknown hash routes render Not Found page', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const html404 = fs.readFileSync(path.join(rootDir, 'dist', '404.html'), 'utf8');
  assert.ok(html404.includes('<title>Page Not Found — BillCraft</title>'), '404.html title must not say Redirecting');
  assert.ok(!html404.includes('<title>Redirecting — BillCraft</title>'));

  const mainSrc = fs.readFileSync(path.join(rootDir, 'src', 'main.js'), 'utf8');
  assert.ok(mainSrc.includes('import { bindPublicChrome, renderPublicShell }'), 'src/main.js must import public chrome helpers for 404 page');
  assert.ok(mainSrc.includes('KNOWN_PROTECTED_ROUTES'), 'src/main.js must whitelist known protected routes');
  assert.ok(mainSrc.includes("title: 'Page Not Found — BillCraft'"), 'Unknown hash routes must set Page Not Found title');
  assert.ok(mainSrc.includes("Page not found"), 'Unknown hash routes must render Page not found UI');
});

test('Public navigation normalizes subpath hash links and synchronizes dropdown state', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const chromeSrc = fs.readFileSync(path.join(rootDir, 'src', 'components', 'public_chrome.js'), 'utf8');
  assert.ok(chromeSrc.includes('export function getAppBasePath()'), 'Missing getAppBasePath helper');
  assert.ok(chromeSrc.includes('normalizeShellHashLinks'), 'Shell must normalize relative #/ links for subpaths');
  assert.ok(chromeSrc.includes('setDropdownOpen'), 'Dropdowns must use unified aria-expanded/is-open setter');
  assert.ok(chromeSrc.includes('clickClosed'), 'Dropdowns must suppress hover reopen immediately after click-close');
});

test('Homepage walkthrough, Privacy, and Partners tables include mobile responsive styles and labels', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const landingSrc = fs.readFileSync(path.join(rootDir, 'src', 'views', 'landing.js'), 'utf8');
  const pagesSrc = fs.readFileSync(path.join(rootDir, 'src', 'views', 'public_pages.js'), 'utf8');
  const publicCss = fs.readFileSync(path.join(rootDir, 'src', 'styles', 'public.css'), 'utf8');

  assert.ok(landingSrc.includes('bc-showcase-doc-wrap'), 'Walkthrough preview must use responsive wrapper class');
  assert.ok(pagesSrc.includes('bc-table bc-table-stack'), 'Privacy services table must use bc-table-stack');
  assert.ok(pagesSrc.includes('data-label="Purpose & Data Scope"'), 'Privacy table cells must carry data-label');
  assert.ok(pagesSrc.includes('class="is-total is-summary"'), 'Partners summary rows must use is-summary');
  assert.ok(publicCss.includes('.bc-showcase-doc-inner'), 'Missing responsive walkthrough inner style');
  assert.ok(publicCss.includes('.bc-table-stack tbody td::before'), 'Missing stacked privacy table mobile CSS');
  assert.ok(publicCss.includes('.bc-demo-table tbody tr.is-summary'), 'Missing stacked partners summary mobile CSS');
});

test('Sitemap lastmod is valid YYYY-MM-DD and package.json test avoids duplicate builds', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const sm = fs.readFileSync(path.join(rootDir, 'dist', 'sitemap.xml'), 'utf8');
  const dates = [...sm.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
  assert.ok(dates.length >= 25, 'Expected sitemap lastmod entries');
  for (const d of dates) {
    assert.match(d, /^\d{4}-\d{2}-\d{2}$/, `Invalid lastmod format: ${d}`);
  }
  assert.equal(new Set(dates).size, 1, 'Sitemap lastmod dates should be consistent');

  const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
  assert.ok(pkg.scripts.test.includes('existsSync'), 'package.json test script should skip build when dist/ exists');
  assert.ok(pkg.scripts.test.includes('build.mjs'), 'package.json test script should auto-build on fresh clone');
});

test('Button variants maintain high contrast, safe :visited specificity, and nested icon visibility', () => {
  const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const fullCss = fs.readFileSync(path.join(rootDir, 'dist', 'styles.css'), 'utf8');
  const indexHtml = fs.readFileSync(path.join(rootDir, 'dist', 'index.html'), 'utf8');
  const inlineCss = (indexHtml.match(/<style>([\s\S]*?)<\/style>/) || ['', ''])[1];

  for (const [label, css] of [['dist/styles.css', fullCss], ['dist/index.html inline CSS', inlineCss]]) {
    assert.ok(!/(^|[};])a:visited\{color:inherit/.test(css), `${label} must not use high-specificity a:visited{color:inherit}`);
    assert.ok(css.includes(':where(a,a:visited)'), `${label} must use zero-specificity :where(a,a:visited)`);
    assert.ok(/\.bc-btn-primary,\.bc-btn-primary:visited\{[^}]*background:#2563eb;[^}]*color:#ffffff/.test(css), `${label} primary button must keep white text on blue`);
    assert.ok(/\.bc-btn-emerald,\.bc-btn-emerald:visited\{[^}]*background:#047857;[^}]*color:#ffffff/.test(css), `${label} emerald button must keep WCAG AA white text`);
    assert.ok(/\.bc-btn-secondary,\.bc-btn-secondary:visited\{[^}]*color:var\(--bc-text\)/.test(css), `${label} secondary button must set explicit text color`);
    assert.ok(/\.bc-btn>span,\.bc-btn>svg,\.bc-btn \.bc-icon\{color:inherit/.test(css), `${label} must keep nested button spans/icons inheriting button color`);
  }
  assert.ok(/\.bc-btn-danger,\.bc-btn-danger:visited\{[^}]*background:#dc2626;[^}]*color:#ffffff/.test(fullCss), 'dist/styles.css danger button must keep WCAG AA white text');
});

console.log(`\nAll ${passed} tests passed.\n`);
