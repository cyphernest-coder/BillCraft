import { APP_CONFIG } from '../config/pricing.js';
import { addDaysIso, monthKey, todayIso, uid } from './format.js';

const BASE_STORAGE_KEY = 'billcraft_state_v2';
const LICENSE_KEY = 'billcraft_license_v1';

let activeUserId = null;

function storageKeyForUser(userId = activeUserId) {
  return userId ? `${BASE_STORAGE_KEY}_${userId}` : `${BASE_STORAGE_KEY}_guest`;
}

export function defaultBusiness() {
  return {
    name: '',
    ownerName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    stateCode: '',
    country: APP_CONFIG.defaults.country || 'India',
    website: '',
    gstRegistered: true,
    taxId: '', // GSTIN for India or EIN/VAT globally
    pan: '',
    showHsn: true,
    defaultHsn: '998314',
    bankHolder: '',
    bankName: '',
    bankAccount: '',
    bankIfscOrRouting: '',
    upiId: '',
    paymentLink: '',
    defaultCurrency: APP_CONFIG.defaults.currency || 'INR',
    defaultTaxMode: APP_CONFIG.defaults.taxMode || 'gst_intra',
    defaultTaxLabel: APP_CONFIG.defaults.taxLabel || 'GST',
    defaultTaxRate: APP_CONFIG.defaults.taxRate ?? 18,
    defaultTermsDays: APP_CONFIG.defaults.termsDays ?? 14,
    defaultNotes: 'Thank you for your business! Please quote the invoice number in your payment reference.',
    invoicePrefix: 'INV',
    quotePrefix: 'QT',
    nextInvoiceSeq: 1,
    nextQuoteSeq: 1,
    accentColor: '#059669',
    template: 'studio',
    logoDataUrl: '',
    signatureDataUrl: '',
    signatureText: '',
    hideBranding: APP_CONFIG.freeForNow ? true : false,
  };
}

export function createEmptyState(user = null) {
  const b = defaultBusiness();
  if (user) {
    b.ownerName = user.name || '';
    b.email = user.email || '';
    b.signatureText = user.name || '';
  }
  return {
    schemaVersion: 2,
    isDemoData: false,
    onboardingComplete: false,
    ui: { theme: 'light', pricingCurrency: 'INR', pricingCycle: 'annual' },
    business: b,
    clients: [],
    catalog: [],
    documents: [],
    expenses: [],
    recurring: [],
  };
}

export function createSeedState(user = null) {
  const today = todayIso();
  const daysAgo = (n) => addDaysIso(today, -n);
  const daysAhead = (n) => addDaysIso(today, n);

  const clients = [
    {
      id: 'cl_kiran',
      name: 'Kiran Growth Digital Pvt Ltd',
      contactName: 'Rohan Mehta',
      email: 'finance@kirangrowth.example',
      phone: '+919820012345',
      address: 'Indiranagar 100ft Road, Bengaluru',
      shippingAddress: '',
      state: 'Karnataka',
      stateCode: '29',
      taxId: '29AABCK1234F1Z5',
      currency: 'INR',
      notes: 'Same-state GST (CGST 9% + SGST 9%)',
      createdAt: daysAgo(75),
    },
    {
      id: 'cl_mumbai',
      name: 'Verve Media Solutions',
      contactName: 'Ananya Deshmukh',
      email: 'accounts@vervemedia.example',
      phone: '+919811122334',
      address: 'Bandra Kurla Complex, Mumbai',
      shippingAddress: '',
      state: 'Maharashtra',
      stateCode: '27',
      taxId: '27AABCV5678G1Z9',
      currency: 'INR',
      notes: 'Inter-state GST (IGST 18%)',
      createdAt: daysAgo(52),
    },
    {
      id: 'cl_acme',
      name: 'Acme Studio Labs Inc.',
      contactName: 'Priya Nair',
      email: 'billing@acmestudio.example',
      phone: '+14155550142',
      address: '420 Market Street, Suite 300, San Francisco, CA',
      shippingAddress: '',
      state: '',
      stateCode: '',
      taxId: 'EIN 82-4491023',
      currency: 'USD',
      notes: 'Export of services (0% tax)',
      createdAt: daysAgo(35),
    },
  ];

  const catalog = [
    { id: 'cat_1', name: 'UI/UX & Website Design', description: 'Responsive design & Figma handoff', hsn: '998391', rate: 35000, unit: 'project', taxRate: 18, currency: 'INR' },
    { id: 'cat_2', name: 'Full-Stack Web Development', description: 'Custom web app & deployment', hsn: '998314', rate: 60000, unit: 'project', taxRate: 18, currency: 'INR' },
    { id: 'cat_3', name: 'Digital Marketing & SEO Retainer', description: 'Monthly ads, SEO & analytics reporting', hsn: '998361', rate: 25000, unit: 'month', taxRate: 18, currency: 'INR' },
    { id: 'cat_4', name: 'Photography / Video Editing Day', description: 'Production & color grading', hsn: '998386', rate: 12000, unit: 'day', taxRate: 18, currency: 'INR' },
  ];

  const documents = [
    {
      id: 'doc_201',
      type: 'invoice',
      number: 'INV-2026-001',
      poNumber: 'PO-KGD-88',
      clientId: 'cl_kiran',
      placeOfSupply: '29',
      issueDate: daysAgo(58),
      dueDate: daysAgo(44),
      status: 'paid',
      currency: 'INR',
      taxMode: 'gst_intra',
      taxLabel: 'GST',
      taxRate: 18,
      discountType: 'percent',
      discountValue: 0,
      template: 'studio',
      accentColor: '#059669',
      items: [
        { id: 'it_1', description: 'Website Redesign & Launch', hsn: '998391', qty: 1, rate: 40000, discountPct: 0, taxRate: '' },
        { id: 'it_2', description: 'Performance & SEO Setup', hsn: '998361', qty: 1, rate: 15000, discountPct: 0, taxRate: '' },
      ],
      payments: [{ id: 'pay_1', date: daysAgo(48), amount: 64900, method: 'UPI', note: 'UTR #6319204451' }],
      notes: 'Thank you for partnering with us! GST intra-state invoice (CGST 9% + SGST 9%).',
      terms: 'Net 14 days via UPI or NEFT/RTGS.',
      showUpiQr: true,
      showPayLink: false,
      payLink: '',
    },
    {
      id: 'doc_202',
      type: 'invoice',
      number: 'INV-2026-002',
      poNumber: 'VMS-Q4-12',
      clientId: 'cl_mumbai',
      placeOfSupply: '27',
      issueDate: daysAgo(29),
      dueDate: daysAgo(15),
      status: 'sent',
      currency: 'INR',
      taxMode: 'gst_inter',
      taxLabel: 'GST',
      taxRate: 18,
      discountType: 'percent',
      discountValue: 0,
      template: 'modern',
      accentColor: '#0284c7',
      items: [
        { id: 'it_3', description: 'Custom Analytics Dashboard Build', hsn: '998314', qty: 1, rate: 65000, discountPct: 0, taxRate: '' },
        { id: 'it_4', description: 'Staff Training Session', hsn: '999293', qty: 1, rate: 10000, discountPct: 0, taxRate: 18 },
      ],
      payments: [{ id: 'pay_2', date: daysAgo(24), amount: 30000, method: 'Bank Transfer', note: 'Advance deposit' }],
      notes: 'Inter-state supply from Karnataka to Maharashtra (IGST 18%).',
      terms: 'Balance due within 14 days.',
      showUpiQr: true,
      showPayLink: true,
      payLink: '',
    },
    {
      id: 'doc_203',
      type: 'invoice',
      number: 'INV-2026-003',
      poNumber: '',
      clientId: 'cl_kiran',
      placeOfSupply: '29',
      issueDate: daysAgo(6),
      dueDate: daysAhead(8),
      status: 'sent',
      currency: 'INR',
      taxMode: 'gst_intra',
      taxLabel: 'GST',
      taxRate: 18,
      discountType: 'percent',
      discountValue: 0,
      template: 'studio',
      accentColor: '#059669',
      items: [
        { id: 'it_5', description: 'Digital Marketing & SEO Retainer', hsn: '998361', qty: 1, rate: 25000, discountPct: 0, taxRate: 18 },
        { id: 'it_6', description: 'Printed Campaign Collateral', hsn: '4911', qty: 1, rate: 8000, discountPct: 0, taxRate: 12 },
      ],
      payments: [],
      notes: 'Mixed GST slabs (18% services + 12% print) calculated line by line.',
      terms: 'Net 14 days via UPI or NEFT.',
      showUpiQr: true,
      showPayLink: false,
      payLink: '',
    },
    {
      id: 'doc_204',
      type: 'quote',
      number: 'QT-2026-001',
      poNumber: '',
      clientId: 'cl_acme',
      placeOfSupply: '',
      issueDate: daysAgo(3),
      dueDate: daysAhead(27),
      status: 'sent',
      currency: 'USD',
      taxMode: 'none',
      taxLabel: 'Tax',
      taxRate: 0,
      discountType: 'percent',
      discountValue: 0,
      template: 'classic',
      accentColor: '#0f172a',
      items: [
        { id: 'it_7', description: 'Product Design & Frontend Sprint', hsn: '998314', qty: 1, rate: 2800, discountPct: 0, taxRate: '' },
      ],
      payments: [],
      notes: 'Zero-rated export of services quote. Valid for 30 days.',
      terms: '50% upfront, 50% upon delivery.',
      showUpiQr: false,
      showPayLink: false,
      payLink: '',
    },
  ];

  const expenses = [
    { id: 'exp_1', date: daysAgo(45), category: 'Software & SaaS', vendor: 'Figma / Adobe CC', amount: 4200, currency: 'INR', note: 'Monthly design software' },
    { id: 'exp_2', date: daysAgo(22), category: 'Office & Internet', vendor: 'Airtel Fiber + Coworking', amount: 6500, currency: 'INR', note: 'Studio internet & desk' },
    { id: 'exp_3', date: daysAgo(11), category: 'Contractors', vendor: 'Freelance Copywriter', amount: 9000, currency: 'INR', note: 'Landing page copy' },
  ];

  const recurring = [
    {
      id: 'rec_1',
      title: 'Kiran Monthly SEO Retainer',
      clientId: 'cl_kiran',
      interval: 'monthly',
      nextDate: daysAhead(12),
      currency: 'INR',
      taxMode: 'gst_intra',
      taxLabel: 'GST',
      taxRate: 18,
      items: [{ id: 'rit_1', description: 'Digital Marketing & SEO Retainer', hsn: '998361', qty: 1, rate: 25000, discountPct: 0, taxRate: 18 }],
      notes: 'Monthly retainer invoice (CGST 9% + SGST 9%).',
      active: true,
    },
  ];

  return {
    schemaVersion: 2,
    isDemoData: true,
    onboardingComplete: true,
    ui: { theme: 'light', pricingCurrency: 'INR', pricingCycle: 'annual' },
    business: {
      ...defaultBusiness(),
      name: 'CraftPixel Studio (Sample)',
      ownerName: user?.name || 'Aarav Sharma',
      email: user?.email || 'aarav@craftpixel.example',
      phone: '+91 98201 55432',
      address: 'HSR Layout, Sector 2',
      city: 'Bengaluru',
      state: 'Karnataka',
      stateCode: '29',
      country: 'India',
      gstRegistered: true,
      taxId: '29ABCDE1234F1Z5',
      pan: 'ABCDE1234F',
      showHsn: true,
      bankHolder: 'CraftPixel Studio',
      bankName: 'HDFC Bank',
      bankAccount: 'XXXX-XXXX-4821',
      bankIfscOrRouting: 'HDFC0001234',
      upiId: 'craftpixel@okaxis',
      signatureText: user?.name || 'Aarav Sharma',
      nextInvoiceSeq: 4,
      nextQuoteSeq: 2,
    },
    clients,
    catalog,
    documents,
    expenses,
    recurring,
  };
}

function normalizeState(parsed) {
  const base = createEmptyState();
  return {
    ...base,
    ...parsed,
    ui: { ...base.ui, ...(parsed.ui || {}) },
    business: { ...defaultBusiness(), ...(parsed.business || {}) },
    clients: Array.isArray(parsed.clients) ? parsed.clients : [],
    catalog: Array.isArray(parsed.catalog) ? parsed.catalog : [],
    documents: Array.isArray(parsed.documents) ? parsed.documents : [],
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    recurring: Array.isArray(parsed.recurring) ? parsed.recurring : [],
  };
}

function loadStateForUser(user = null) {
  if (typeof localStorage === 'undefined') return createEmptyState(user);
  try {
    const raw = localStorage.getItem(storageKeyForUser(user?.uid || null));
    if (!raw) return createEmptyState(user);
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return createEmptyState(user);
    return normalizeState(parsed);
  } catch {
    return createEmptyState(user);
  }
}

let state = createEmptyState(null);
const listeners = new Set();

function persist() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(storageKeyForUser(), JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

function notify() {
  for (const fn of listeners) fn(state);
}

/**
 * Switches active workspace to the logged-in user's isolated localStorage bucket.
 */
export function setActiveUser(user) {
  activeUserId = user?.uid || null;
  state = loadStateForUser(user);
  notify();
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function updateState(mutator) {
  mutator(state);
  persist();
  notify();
}

export function replaceState(nextState) {
  state = normalizeState(nextState);
  persist();
  notify();
}

export function generateNextNumber(type = 'invoice') {
  const b = state.business;
  const year = new Date().getFullYear();
  if (type === 'quote') {
    const prefix = (b.quotePrefix || 'QT').toUpperCase();
    const seq = Math.max(1, Number(b.nextQuoteSeq) || 1);
    return `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
  }
  const prefix = (b.invoicePrefix || 'INV').toUpperCase();
  const seq = Math.max(1, Number(b.nextInvoiceSeq) || 1);
  return `${prefix}-${year}-${String(seq).padStart(3, '0')}`;
}

export function bumpSequence(type = 'invoice') {
  if (type === 'quote') {
    state.business.nextQuoteSeq = Math.max(1, Number(state.business.nextQuoteSeq) || 1) + 1;
  } else {
    state.business.nextInvoiceSeq = Math.max(1, Number(state.business.nextInvoiceSeq) || 1) + 1;
  }
}

export function getClientById(clientId) {
  return state.clients.find((c) => c.id === clientId) || null;
}

export function getDocumentById(docId) {
  return state.documents.find((d) => d.id === docId) || null;
}

export function countDocsInCurrentMonth(docs = state.documents) {
  const curMonth = monthKey(todayIso());
  return docs.filter((d) => monthKey(d.issueDate || d.createdAt) === curMonth).length;
}

export function saveDocument(docData, isNew = false) {
  updateState((s) => {
    const clean = {
      ...docData,
      id: docData.id || uid('doc'),
      updatedAt: todayIso(),
    };
    if (isNew) {
      clean.createdAt = todayIso();
      s.documents.unshift(clean);
      bumpSequence(clean.type);
    } else {
      const idx = s.documents.findIndex((d) => d.id === clean.id);
      if (idx >= 0) {
        s.documents[idx] = { ...s.documents[idx], ...clean };
      } else {
        clean.createdAt = todayIso();
        s.documents.unshift(clean);
      }
    }
  });
}

export function convertQuoteToInvoice(quoteId) {
  const quote = getDocumentById(quoteId);
  if (!quote || quote.type !== 'quote') return null;
  const newInvId = uid('doc');
  updateState((s) => {
    const number = generateNextNumber('invoice');
    const dueDays = Math.max(0, Number(s.business.defaultTermsDays) || 14);
    const inv = {
      ...JSON.parse(JSON.stringify(quote)),
      id: newInvId,
      type: 'invoice',
      number,
      issueDate: todayIso(),
      dueDate: addDaysIso(todayIso(), dueDays),
      status: 'sent',
      payments: [],
      convertedFrom: quote.number,
      createdAt: todayIso(),
      updatedAt: todayIso(),
    };
    s.documents.unshift(inv);
    bumpSequence('invoice');
    const qRef = s.documents.find((d) => d.id === quoteId);
    if (qRef) qRef.status = 'accepted';
  });
  return newInvId;
}

export function loadSampleData(user = null) {
  replaceState(createSeedState(user));
}

export function clearAllData(user = null) {
  replaceState(createEmptyState(user));
}

export function exportJsonBackup() {
  return JSON.stringify(
    {
      app: APP_CONFIG.brandName,
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      state,
    },
    null,
    2,
  );
}

export function importJsonBackup(jsonText) {
  const parsed = JSON.parse(jsonText);
  const incoming = parsed?.state && typeof parsed.state === 'object' ? parsed.state : parsed;
  if (!incoming || !Array.isArray(incoming.documents) || !Array.isArray(incoming.clients)) {
    throw new Error('Invalid backup file format. Expected BillCraft JSON export.');
  }
  replaceState(incoming);
}

export { BASE_STORAGE_KEY as STORAGE_KEY, LICENSE_KEY };
