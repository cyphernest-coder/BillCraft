import { APP_CONFIG } from '../config/pricing.js';
import { addDaysIso, daysUntil, getIndianFYShort, monthKey, todayIso, uid } from './format.js';

const BASE_STORAGE_KEY = 'billcraft_state_v2';
const BIZ_INDEX_KEY = 'billcraft_businesses_v1';
const LICENSE_KEY = 'billcraft_license_v1';

let activeUserId = null;
let activeBusinessId = 'default';
let lastUserInfo = null;
const storageErrorListeners = new Set();

export function subscribeStorageError(fn) {
  storageErrorListeners.add(fn);
  return () => storageErrorListeners.delete(fn);
}

function emitStorageError(err) {
  for (const fn of storageErrorListeners) fn(err);
}

export const DOC_TYPE_META = {
  invoice: { label: 'Tax Invoice', short: 'Invoice', prefixKey: 'invoicePrefix', seqKey: 'nextInvoiceSeq', defaultPrefix: 'INV' },
  proforma: { label: 'Proforma Invoice', short: 'Proforma', prefixKey: 'proformaPrefix', seqKey: 'nextProformaSeq', defaultPrefix: 'PI' },
  quote: { label: 'Quote / Estimate', short: 'Quote', prefixKey: 'quotePrefix', seqKey: 'nextQuoteSeq', defaultPrefix: 'QT' },
  credit_note: { label: 'Credit Note', short: 'Credit Note', prefixKey: 'creditNotePrefix', seqKey: 'nextCreditNoteSeq', defaultPrefix: 'CN' },
  debit_note: { label: 'Debit Note', short: 'Debit Note', prefixKey: 'debitNotePrefix', seqKey: 'nextDebitNoteSeq', defaultPrefix: 'DN' },
  challan: { label: 'Delivery Challan', short: 'Challan', prefixKey: 'challanPrefix', seqKey: 'nextChallanSeq', defaultPrefix: 'DC' },
};

function bizIndexKey(userId = activeUserId) {
  return userId ? `${BIZ_INDEX_KEY}_${userId}` : `${BIZ_INDEX_KEY}_guest`;
}

function storageKeyForUser(userId = activeUserId, bizId = activeBusinessId) {
  const base = userId ? `${BASE_STORAGE_KEY}_${userId}` : `${BASE_STORAGE_KEY}_guest`;
  return !bizId || bizId === 'default' ? base : `${base}__biz_${bizId}`;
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
    numberingStyle: 'fy', // 'fy' (INV/26-27/001) | 'year' (INV-2026-001)
    invoicePrefix: 'INV',
    proformaPrefix: 'PI',
    quotePrefix: 'QT',
    creditNotePrefix: 'CN',
    debitNotePrefix: 'DN',
    challanPrefix: 'DC',
    nextInvoiceSeq: 1,
    nextProformaSeq: 1,
    nextQuoteSeq: 1,
    nextCreditNoteSeq: 1,
    nextDebitNoteSeq: 1,
    nextChallanSeq: 1,
    accentColor: '#059669',
    template: 'studio',
    printFormat: 'a4', // 'a4' | 'a5' | 'thermal'
    logoDataUrl: '',
    signatureDataUrl: '',
    signatureText: '',
    hideBranding: APP_CONFIG.freeForNow ? true : false,
  };
}

export function defaultAutomations() {
  return {
    overdueAlerts: true,
    lowStockAlerts: true,
    expiringQuotesAlerts: true,
    backupReminder: true,
    autoDecrementStock: true,
    lastRunAt: '',
    history: [],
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
    lastBackupAt: '',
    lastCloudSyncAt: '',
    lastLocalEditAt: '',
    ui: { theme: 'light', pricingCurrency: 'INR', pricingCycle: 'annual' },
    business: b,
    clients: [],
    suppliers: [],
    catalog: [],
    stockMovements: [],
    documents: [],
    expenses: [],
    purchases: [],
    recurring: [],
    timeEntries: [],
    activeTimer: null,
    automations: defaultAutomations(),
    auditLog: [],
  };
}

function normalizeState(parsed) {
  const base = createEmptyState();
  return {
    ...base,
    ...parsed,
    schemaVersion: 2,
    lastBackupAt: parsed.lastBackupAt || '',
    lastCloudSyncAt: parsed.lastCloudSyncAt || '',
    lastLocalEditAt: parsed.lastLocalEditAt || '',
    ui: { ...base.ui, ...(parsed.ui || {}) },
    business: { ...defaultBusiness(), ...(parsed.business || {}) },
    clients: Array.isArray(parsed.clients) ? parsed.clients : [],
    suppliers: Array.isArray(parsed.suppliers) ? parsed.suppliers : [],
    catalog: Array.isArray(parsed.catalog) ? parsed.catalog : [],
    stockMovements: Array.isArray(parsed.stockMovements) ? parsed.stockMovements : [],
    documents: Array.isArray(parsed.documents) ? parsed.documents : [],
    expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
    purchases: Array.isArray(parsed.purchases) ? parsed.purchases : [],
    recurring: Array.isArray(parsed.recurring) ? parsed.recurring : [],
    timeEntries: Array.isArray(parsed.timeEntries) ? parsed.timeEntries : [],
    activeTimer: parsed.activeTimer && parsed.activeTimer.startedAt ? parsed.activeTimer : null,
    automations: { ...defaultAutomations(), ...(parsed.automations || {}) },
    auditLog: Array.isArray(parsed.auditLog) ? parsed.auditLog : [],
  };
}

function readBizIndex(userId = activeUserId) {
  if (typeof localStorage === 'undefined') return [{ id: 'default', name: 'Primary Business' }];
  try {
    const raw = localStorage.getItem(bizIndexKey(userId));
    if (!raw) return [{ id: 'default', name: 'Primary Business' }];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return [{ id: 'default', name: 'Primary Business' }];
    return parsed;
  } catch {
    return [{ id: 'default', name: 'Primary Business' }];
  }
}

function writeBizIndex(list, userId = activeUserId) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(bizIndexKey(userId), JSON.stringify(list));
  } catch (err) {
    emitStorageError(err);
  }
}

export function listBusinesses() {
  const idx = readBizIndex();
  return idx.map((b) =>
    b.id === activeBusinessId && state?.business?.name ? { ...b, name: state.business.name } : b,
  );
}

export function getActiveBusinessId() {
  return activeBusinessId;
}

export function createBusinessWorkspace(name) {
  const cleanName = String(name || '').trim() || 'New Business';
  const id = uid('biz');
  const idx = readBizIndex();
  idx.push({ id, name: cleanName, createdAt: todayIso() });
  writeBizIndex(idx);
  activeBusinessId = id;
  state = createEmptyState(lastUserInfo);
  state.business.name = cleanName;
  persist();
  notify();
  return id;
}

export function switchBusinessWorkspace(bizId) {
  const idx = readBizIndex();
  const target = idx.find((b) => b.id === bizId);
  if (!target) return false;
  activeBusinessId = target.id;
  state = loadStateForUser(lastUserInfo || { uid: activeUserId });
  if (!state.business.name && target.name && target.name !== 'Primary Business') {
    state.business.name = target.name;
  }
  notify();
  return true;
}

function loadStateForUser(user = null) {
  if (typeof localStorage === 'undefined') return createEmptyState(user);
  try {
    const raw = localStorage.getItem(storageKeyForUser(user?.uid || null, activeBusinessId));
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
  if (typeof localStorage === 'undefined') return true;
  try {
    localStorage.setItem(storageKeyForUser(), JSON.stringify(state));
    // Keep business switcher name synced with business profile
    const idx = readBizIndex();
    const cur = idx.find((b) => b.id === activeBusinessId);
    if (cur && state.business?.name && cur.name !== state.business.name) {
      cur.name = state.business.name;
      writeBizIndex(idx);
    }
    return true;
  } catch (err) {
    emitStorageError(err);
    return false;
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
  lastUserInfo = user ? { uid: user.uid, name: user.name || '', email: user.email || '' } : null;
  activeBusinessId = 'default';
  const idx = readBizIndex(activeUserId);
  if (!idx.some((b) => b.id === activeBusinessId)) {
    activeBusinessId = idx[0]?.id || 'default';
  }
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

export function logAudit(action, detail = '') {
  if (!Array.isArray(state.auditLog)) state.auditLog = [];
  state.auditLog.unshift({
    id: uid('aud'),
    at: new Date().toISOString(),
    action: String(action || 'update'),
    detail: String(detail || '').slice(0, 180),
  });
  if (state.auditLog.length > 200) state.auditLog = state.auditLog.slice(0, 200);
}

export function updateState(mutator, opts = {}) {
  const prevSync = state.lastCloudSyncAt;
  const prevUi = JSON.stringify(state.ui);
  mutator(state);
  const onlyUiChanged = opts.uiOnly || (prevUi !== JSON.stringify(state.ui) && prevSync === state.lastCloudSyncAt && opts.skipEditStamp);
  if (!opts.uiOnly && !opts.skipEditStamp && state.lastCloudSyncAt === prevSync && !onlyUiChanged) {
    state.lastLocalEditAt = new Date().toISOString();
  }
  persist();
  notify();
}

export function replaceState(nextState) {
  state = normalizeState(nextState);
  persist();
  notify();
}

export function generateNextNumber(type = 'invoice', refIso = todayIso()) {
  const b = state.business;
  const meta = DOC_TYPE_META[type] || DOC_TYPE_META.invoice;
  const prefix = String(b[meta.prefixKey] || meta.defaultPrefix).toUpperCase();
  let seq = Math.max(1, Number(b[meta.seqKey]) || 1);
  const existingNumbers = new Set((state.documents || []).map((d) => String(d.number || '').trim().toUpperCase()));
  const formatCandidate = (n) => {
    if (b.numberingStyle === 'year') {
      const year = String(refIso || todayIso()).slice(0, 4);
      return `${prefix}-${year}-${String(n).padStart(3, '0')}`;
    }
    const fyShort = getIndianFYShort(refIso);
    return `${prefix}/${fyShort}/${String(n).padStart(3, '0')}`;
  };
  let candidate = formatCandidate(seq);
  let guard = 0;
  while (existingNumbers.has(candidate.toUpperCase()) && guard < 10000) {
    seq++;
    candidate = formatCandidate(seq);
    guard++;
  }
  return candidate;
}

function reconcileDocumentSequences(s) {
  for (const meta of Object.values(DOC_TYPE_META)) {
    const prefix = String(s.business[meta.prefixKey] || meta.defaultPrefix).toUpperCase();
    let maxSeq = Math.max(0, (Number(s.business[meta.seqKey]) || 1) - 1);
    for (const d of s.documents || []) {
      const num = String(d.number || '').toUpperCase();
      if (!num.startsWith(prefix)) continue;
      const m = num.match(/(\d+)$/);
      if (m) {
        const n = Number(m[1]);
        if (Number.isFinite(n) && n > maxSeq) maxSeq = n;
      }
    }
    s.business[meta.seqKey] = maxSeq + 1;
  }
}

export function bumpSequence(type = 'invoice') {
  const meta = DOC_TYPE_META[type] || DOC_TYPE_META.invoice;
  state.business[meta.seqKey] = Math.max(1, Number(state.business[meta.seqKey]) || 1) + 1;
}

export function getClientById(clientId) {
  return state.clients.find((c) => c.id === clientId) || null;
}

export function getSupplierById(supplierId) {
  return (state.suppliers || []).find((s) => s.id === supplierId) || null;
}

export function getDocumentById(docId) {
  return state.documents.find((d) => d.id === docId) || null;
}

export function countDocsInCurrentMonth(docs = state.documents) {
  const curMonth = monthKey(todayIso());
  return docs.filter((d) => monthKey(d.issueDate || d.createdAt) === curMonth).length;
}

export function adjustStock(catalogItemId, deltaQty, reason = 'Manual adjustment', refDoc = '') {
  const qtyDelta = Number(deltaQty) || 0;
  if (!qtyDelta) return;
  const item = state.catalog.find((i) => i.id === catalogItemId);
  if (!item || item.itemType !== 'product') return;
  const prev = Number(item.stockQty || 0);
  const next = Math.max(0, Math.round((prev + qtyDelta) * 100) / 100);
  item.stockQty = next;
  state.stockMovements = state.stockMovements || [];
  state.stockMovements.unshift({
    id: uid('stk'),
    date: todayIso(),
    itemId: item.id,
    itemName: item.name,
    delta: qtyDelta,
    balance: next,
    reason,
    refDoc,
  });
  if (state.stockMovements.length > 300) state.stockMovements = state.stockMovements.slice(0, 300);
}

export function saveDocument(docData, isNew = false) {
  updateState((s) => {
    const client = s.clients.find((c) => c.id === docData.clientId) || null;
    const clean = {
      ...docData,
      id: docData.id || uid('doc'),
      updatedAt: todayIso(),
      // Preserve historical snapshot so editing client/business later doesn't silently rewrite issued PDFs
      clientSnapshot: client
        ? { name: client.name, taxId: client.taxId || '', state: client.state || '', stateCode: client.stateCode || '', address: client.address || '', email: client.email || '', phone: client.phone || '' }
        : docData.clientSnapshot || null,
      businessSnapshot: {
        name: s.business.name || '',
        taxId: s.business.taxId || '',
        pan: s.business.pan || '',
        state: s.business.state || '',
        stateCode: s.business.stateCode || '',
        address: s.business.address || '',
        city: s.business.city || '',
      },
    };
    if (isNew) {
      clean.createdAt = todayIso();
      s.documents.unshift(clean);
      bumpSequence(clean.type);
      // Auto-decrement inventory stock when saving a new invoice for tracked products
      if (clean.type === 'invoice' && s.automations?.autoDecrementStock !== false) {
        for (const it of clean.items || []) {
          if (it.catalogItemId) {
            adjustStock(it.catalogItemId, -(Number(it.qty) || 0), 'Invoice sale', clean.number);
          }
        }
      }
      logAudit(`Created ${DOC_TYPE_META[clean.type]?.short || clean.type}`, `${clean.number}`);
    } else {
      const idx = s.documents.findIndex((d) => d.id === clean.id);
      if (idx >= 0) {
        s.documents[idx] = { ...s.documents[idx], ...clean };
        logAudit(`Updated ${DOC_TYPE_META[clean.type]?.short || clean.type}`, `${clean.number}`);
      } else {
        clean.createdAt = todayIso();
        s.documents.unshift(clean);
        bumpSequence(clean.type);
        logAudit(`Created ${DOC_TYPE_META[clean.type]?.short || clean.type}`, `${clean.number}`);
      }
    }
  });
}

export function convertDocToInvoice(docId) {
  const src = getDocumentById(docId);
  if (!src || !['quote', 'proforma', 'challan'].includes(src.type)) return null;
  const newInvId = uid('doc');
  updateState((s) => {
    const number = generateNextNumber('invoice');
    const dueDays = Math.max(0, Number(s.business.defaultTermsDays) || 14);
    const client = s.clients.find((c) => c.id === src.clientId) || null;
    const inv = {
      ...JSON.parse(JSON.stringify(src)),
      id: newInvId,
      type: 'invoice',
      number,
      issueDate: todayIso(),
      dueDate: addDaysIso(todayIso(), dueDays),
      status: 'sent',
      payments: [],
      convertedFrom: src.number,
      clientSnapshot: client
        ? { name: client.name, taxId: client.taxId || '', state: client.state || '', stateCode: client.stateCode || '', address: client.address || '', email: client.email || '', phone: client.phone || '' }
        : src.clientSnapshot || null,
      businessSnapshot: {
        name: s.business.name || '',
        taxId: s.business.taxId || '',
        pan: s.business.pan || '',
        state: s.business.state || '',
        stateCode: s.business.stateCode || '',
        address: s.business.address || '',
        city: s.business.city || '',
      },
      createdAt: todayIso(),
      updatedAt: todayIso(),
    };
    s.documents.unshift(inv);
    bumpSequence('invoice');
    // Auto-decrement inventory stock when converting a quote/proforma/challan into a tax invoice
    if (s.automations?.autoDecrementStock !== false) {
      for (const it of inv.items || []) {
        if (it.catalogItemId) {
          adjustStock(it.catalogItemId, -(Number(it.qty) || 0), 'Invoice conversion', inv.number);
        }
      }
    }
    const srcRef = s.documents.find((d) => d.id === docId);
    if (srcRef) srcRef.status = srcRef.type === 'challan' ? 'converted' : 'accepted';
    logAudit('Converted to Invoice', `${src.number} → ${number}`);
  });
  return newInvId;
}

export function convertQuoteToInvoice(quoteId) {
  return convertDocToInvoice(quoteId);
}

export function createCreditNoteFromInvoice(invoiceId) {
  const inv = getDocumentById(invoiceId);
  if (!inv || inv.type !== 'invoice') return null;
  const cnId = uid('doc');
  updateState((s) => {
    const number = generateNextNumber('credit_note');
    const cn = {
      ...JSON.parse(JSON.stringify(inv)),
      id: cnId,
      type: 'credit_note',
      number,
      originalInvoiceNumber: inv.number,
      originalInvoiceDate: inv.issueDate,
      issueDate: todayIso(),
      dueDate: todayIso(),
      status: 'issued',
      payments: [],
      notes: `Credit Note issued against Invoice ${inv.number} dated ${inv.issueDate}.`,
      createdAt: todayIso(),
      updatedAt: todayIso(),
    };
    delete cn.convertedFrom;
    s.documents.unshift(cn);
    bumpSequence('credit_note');
    logAudit('Created Credit Note', `${number} for ${inv.number}`);
  });
  return cnId;
}

export function clearAllData(user = null) {
  replaceState(createEmptyState(user));
}

/**
 * Permanently removes all localStorage business workspaces and index records
 * belonging to the specified user ID without affecting any other account.
 * Returns the list of deleted business IDs (used to clean up Cloud Firestore docs).
 */
export function deleteAllUserData(userId = activeUserId) {
  const uidToDelete = userId || null;
  const idx = readBizIndex(uidToDelete);
  const bizIds = Array.from(new Set(['default', ...idx.map((b) => b.id).filter(Boolean)]));
  if (typeof localStorage !== 'undefined') {
    for (const bizId of bizIds) {
      try {
        localStorage.removeItem(storageKeyForUser(uidToDelete, bizId));
      } catch {
        // ignore storage errors
      }
    }
    try {
      localStorage.removeItem(bizIndexKey(uidToDelete));
    } catch {
      // ignore storage errors
    }
    // Sweep any orphaned keys matching this user's prefix (when localStorage.length/key are available)
    if (uidToDelete && typeof localStorage.length === 'number' && typeof localStorage.key === 'function') {
      const prefix = `${BASE_STORAGE_KEY}_${uidToDelete}`;
      const toRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k === prefix || k.startsWith(`${prefix}__biz_`))) toRemove.push(k);
      }
      for (const k of toRemove) {
        try {
          localStorage.removeItem(k);
        } catch {
          // ignore
        }
      }
    }
  }
  if (uidToDelete === activeUserId) {
    activeUserId = null;
    activeBusinessId = 'default';
    state = createEmptyState(null);
    notify();
  }
  return bizIds;
}

/**
 * Returns true if user has >5 invoices and hasn't backed up in the last 7 days.
 */
export function shouldRemindBackup(st = state) {
  if (!st || st.automations?.backupReminder === false) return false;
  const invCount = (st.documents || []).filter((d) => d.type === 'invoice').length;
  if (invCount <= 5) return false;
  if (!st.lastBackupAt) return true;
  return daysUntil(st.lastBackupAt.slice(0, 10), todayIso()) <= -7;
}

/**
 * Versioned v2.0 full workspace JSON backup schema:
 * { version: "2.0", app: "BillCraft", exportedAt, data: {...} }
 */
export function exportJsonBackup() {
  state.lastBackupAt = new Date().toISOString();
  logAudit('Exported Backup', `JSON v2.0 (${state.documents.length} docs, ${state.clients.length} clients)`);
  persist();
  notify();
  return JSON.stringify(
    {
      version: '2.0',
      app: APP_CONFIG.brandName,
      schemaVersion: 2,
      exportedAt: state.lastBackupAt,
      data: state,
    },
    null,
    2,
  );
}

/**
 * Validates and restores a BillCraft backup JSON (supports both v2.0 `{ data }` and legacy `{ state }`).
 * mode: 'overwrite' | 'merge'
 */
export function parseBackupJson(jsonText) {
  const parsed = JSON.parse(jsonText);
  const incoming = parsed?.data && typeof parsed.data === 'object'
    ? parsed.data
    : parsed?.state && typeof parsed.state === 'object'
      ? parsed.state
      : parsed;
  if (!incoming || !Array.isArray(incoming.documents) || !Array.isArray(incoming.clients)) {
    throw new Error('Invalid backup file format. Expected BillCraft JSON export containing documents & clients.');
  }
  return {
    version: String(parsed?.version || parsed?.schemaVersion || '1.0'),
    exportedAt: parsed?.exportedAt || '',
    data: normalizeState(incoming),
  };
}

function mergeById(existing = [], incoming = []) {
  const map = new Map(existing.map((item) => [item.id, item]));
  let added = 0;
  for (const item of incoming) {
    if (!item?.id) continue;
    if (!map.has(item.id)) {
      map.set(item.id, item);
      added++;
    }
  }
  return { merged: [...map.values()], added };
}

export function importJsonBackup(jsonText, mode = 'overwrite') {
  const parsed = parseBackupJson(jsonText);
  if (mode === 'merge') {
    let summary = '';
    updateState((s) => {
      const c = mergeById(s.clients, parsed.data.clients);
      const sup = mergeById(s.suppliers, parsed.data.suppliers);
      const cat = mergeById(s.catalog, parsed.data.catalog);
      const stk = mergeById(s.stockMovements, parsed.data.stockMovements);
      const docs = mergeById(s.documents, parsed.data.documents);
      const exp = mergeById(s.expenses, parsed.data.expenses);
      const pur = mergeById(s.purchases, parsed.data.purchases);
      const rec = mergeById(s.recurring, parsed.data.recurring);
      const tm = mergeById(s.timeEntries, parsed.data.timeEntries);
      s.clients = c.merged;
      s.suppliers = sup.merged;
      s.catalog = cat.merged;
      s.stockMovements = stk.merged.slice(0, 300);
      s.documents = docs.merged;
      s.expenses = exp.merged;
      s.purchases = pur.merged;
      s.recurring = rec.merged;
      s.timeEntries = tm.merged;
      if (!s.business.name && parsed.data.business.name) {
        s.business = { ...defaultBusiness(), ...parsed.data.business };
      }
      reconcileDocumentSequences(s);
      summary = `Merged ${docs.added} docs, ${c.added} clients, ${cat.added} items.`;
      logAudit('Merged Backup', summary);
    });
    return summary;
  }
  replaceState(parsed.data);
  updateState((s) => {
    reconcileDocumentSequences(s);
    logAudit('Restored Backup', `Overwrite from v${parsed.version} (${parsed.data.documents.length} docs)`);
  });
  return `Restored ${parsed.data.documents.length} docs and ${parsed.data.clients.length} clients.`;
}

export { BASE_STORAGE_KEY as STORAGE_KEY, LICENSE_KEY };
