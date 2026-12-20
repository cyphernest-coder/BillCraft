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
import {
  amountInWords,
  buildCsv,
  buildUpiUri,
  computeDocumentTotals,
  csvCell,
  esc,
  getEffectiveStatus,
  getIndianFY,
  getIndianQuarter,
  safeUrl,
} from '../src/lib/format.js';
import { computeGstinCheckDigit, resolveGstMode, validateGstin } from '../src/lib/india.js';
import { encodeQrMatrix, formatBits, qrSvg, rsComputeEcc } from '../src/lib/qr.js';
import { isPro } from '../src/lib/license.js';
import {
  createOrOpenLocalProfile,
  getAuthMode,
  getCurrentUser,
  isAuthenticated,
  isEmailJsConfigured,
  isFirebaseConfigured,
  refreshEmailVerification,
  sendVerificationEmail,
  sendWelcomeEmail,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
} from '../src/lib/auth.js';
import { createSeedState, getState, setActiveUser, updateState } from '../src/lib/store.js';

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

// 9. Seed state & dist build check
test('Seed state uses INR/GST & production dist bundle compiles cleanly', () => {
  const seed = createSeedState({ name: 'Test', email: 't@example.in' });
  assert.equal(seed.business.defaultCurrency, 'INR');
  assert.equal(seed.business.defaultTaxMode, 'gst_intra');
  assert.ok(seed.catalog.length >= 3);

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

console.log(`\nAll ${passed} tests passed.\n`);
