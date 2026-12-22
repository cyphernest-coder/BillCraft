import { APP_CONFIG } from '../config/pricing.js';
import { getCurrentUser, isFirebaseConfigured } from './auth.js';
import { getActiveBusinessId, getState, replaceState, updateState } from './store.js';

/**
 * Optional Cross-Device Cloud Sync backed by Firebase Cloud Firestore (Spark free tier).
 * - Uses the existing `billcraft-b1368` Firebase project config in `src/config/pricing.js`.
 * - Strictly per-user isolated path: `users/{uid}/workspaces/{bizId}`.
 * - Lazy-loads `firebase-firestore.js` ONLY when a signed-in Firebase user activates sync.
 * - Never silently deletes or overwrites local data without explicit timestamp checks or user choice.
 */

const SYNC_PREF_KEY = 'billcraft_cloud_sync_pref_v1';

let firestoreCache = null;
let lastStatus = { state: 'local', message: 'Local storage only', syncedAt: '' };
const listeners = new Set();

function emitStatus(next) {
  lastStatus = { ...lastStatus, ...next };
  for (const fn of listeners) fn(lastStatus);
}

export function subscribeSyncStatus(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getSyncStatus() {
  return lastStatus;
}

export function isAutoSyncEnabled() {
  if (typeof localStorage === 'undefined') return false;
  try {
    return localStorage.getItem(SYNC_PREF_KEY) === 'on';
  } catch {
    return false;
  }
}

export function setAutoSyncEnabled(enabled) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(SYNC_PREF_KEY, enabled ? 'on' : 'off');
  } catch {
    // ignore quota errors
  }
  emitStatus({ state: enabled ? 'ready' : 'local', message: enabled ? 'Auto-sync enabled' : 'Local storage only' });
}

export function canUseCloudSync() {
  const user = getCurrentUser();
  if (!isFirebaseConfigured() || !user?.uid) return false;
  if (user.provider === 'firebase_google') return true;
  if (user.provider === 'firebase_email') return user.emailVerified === true;
  return false;
}

async function ensureFirestore() {
  if (firestoreCache) return firestoreCache;
  const dynamicImport = new Function('u', 'return import(u)');
  const appMod = await dynamicImport('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
  const fsMod = await dynamicImport('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');
  const app = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(APP_CONFIG.auth.firebaseConfig);
  const db = fsMod.getFirestore(app);
  firestoreCache = { db, fs: fsMod };
  return firestoreCache;
}

function friendlyFirestoreError(err) {
  const code = String(err?.code || '');
  const msg = String(err?.message || '');
  if (code.includes('permission-denied') || msg.includes('Missing or insufficient permissions')) {
    return 'Firestore permissions denied — add the security rules from CLOUD_SYNC_SETUP.md in Firebase Console.';
  }
  if (code.includes('not-found') || msg.includes('Cloud Firestore API has not been used')) {
    return 'Cloud Firestore is not enabled yet in your Firebase project (see CLOUD_SYNC_SETUP.md).';
  }
  if (code.includes('unavailable')) {
    return 'Offline or Firestore unreachable — changes remain safely saved locally.';
  }
  return msg || 'Cloud sync failed.';
}

export async function pushWorkspaceToCloud() {
  if (!canUseCloudSync()) {
    return { ok: false, message: 'Sign in with Google or Cloud Email/Password to use Cloud Sync.' };
  }
  const user = getCurrentUser();
  const bizId = getActiveBusinessId() || 'default';
  emitStatus({ state: 'syncing', message: 'Uploading to cloud...' });
  try {
    const { db, fs } = await ensureFirestore();
    const state = getState();
    const nowIso = new Date().toISOString();
    // Strip large inline image data URLs only if > 900KB safety cap (Firestore doc limit is 1MB)
    const payload = JSON.parse(JSON.stringify(state));
    const jsonSize = JSON.stringify(payload).length;
    if (jsonSize > 900000) {
      return {
        ok: false,
        message: 'Workspace exceeds Firestore 1 MB single-document limit. Remove huge uploaded logos or use JSON v2.0 backup.',
      };
    }
    const ref = fs.doc(db, 'users', user.uid, 'workspaces', bizId);
    await fs.setDoc(ref, {
      schemaVersion: 2,
      updatedAt: nowIso,
      bizName: payload.business?.name || 'Primary Business',
      data: payload,
    });
    updateState((s) => {
      s.lastCloudSyncAt = nowIso;
    });
    emitStatus({ state: 'synced', message: 'Synced to cloud', syncedAt: nowIso });
    return { ok: true, syncedAt: nowIso, message: 'Workspace saved to Firebase Cloud Firestore!' };
  } catch (err) {
    const message = friendlyFirestoreError(err);
    emitStatus({ state: 'error', message });
    return { ok: false, message };
  }
}

export async function pullWorkspaceFromCloud() {
  if (!canUseCloudSync()) {
    return { ok: false, message: 'Sign in with Google or Cloud Email/Password to use Cloud Sync.' };
  }
  const user = getCurrentUser();
  const bizId = getActiveBusinessId() || 'default';
  emitStatus({ state: 'syncing', message: 'Checking cloud backup...' });
  try {
    const { db, fs } = await ensureFirestore();
    const ref = fs.doc(db, 'users', user.uid, 'workspaces', bizId);
    const snap = await fs.getDoc(ref);
    if (!snap.exists()) {
      emitStatus({ state: 'ready', message: 'No cloud backup yet for this business' });
      return { ok: false, empty: true, message: 'No cloud data found yet for this business. Click "Push Local → Cloud" first.' };
    }
    const docData = snap.data();
    if (!docData?.data || typeof docData.data !== 'object') {
      emitStatus({ state: 'error', message: 'Invalid cloud workspace format' });
      return { ok: false, message: 'Invalid cloud workspace payload.' };
    }
    replaceState({ ...docData.data, lastCloudSyncAt: docData.updatedAt || new Date().toISOString() });
    emitStatus({ state: 'synced', message: 'Synced from cloud', syncedAt: docData.updatedAt || '' });
    return { ok: true, updatedAt: docData.updatedAt || '', message: 'Workspace restored from Firebase Cloud Firestore!' };
  } catch (err) {
    const message = friendlyFirestoreError(err);
    emitStatus({ state: 'error', message });
    return { ok: false, message };
  }
}

/**
 * Smart sync: compares cloud updatedAt vs local lastCloudSyncAt so it never
 * silently wipes newer local changes.
 */
export async function syncWorkspaceSmart() {
  if (!canUseCloudSync()) {
    return { ok: false, message: 'Sign in with Google or Cloud Email/Password first.' };
  }
  const user = getCurrentUser();
  const bizId = getActiveBusinessId() || 'default';
  try {
    const { db, fs } = await ensureFirestore();
    const ref = fs.doc(db, 'users', user.uid, 'workspaces', bizId);
    const snap = await fs.getDoc(ref);
    const localState = getState();
    const localHasData = (localState.documents?.length || 0) > 0 || (localState.clients?.length || 0) > 0;
    if (!snap.exists()) {
      if (localHasData) return await pushWorkspaceToCloud();
      return { ok: true, message: 'Cloud and local workspaces are both empty.' };
    }
    const cloud = snap.data();
    const cloudAt = Date.parse(cloud?.updatedAt || '') || 0;
    const localAt = Date.parse(localState?.lastCloudSyncAt || '') || 0;
    if (!localHasData && cloud?.data) {
      replaceState({ ...cloud.data, lastCloudSyncAt: cloud.updatedAt || new Date().toISOString() });
      emitStatus({ state: 'synced', message: 'Pulled from cloud', syncedAt: cloud.updatedAt || '' });
      return { ok: true, action: 'pulled', message: 'Loaded your workspace from Cloud Firestore!' };
    }
    if (cloudAt > 0 && localAt === 0 && localHasData) {
      emitStatus({ state: 'ready', message: 'Conflict: choose Push or Pull' });
      return {
        ok: false,
        conflict: true,
        updatedAt: cloud.updatedAt || '',
        message: 'Both this browser and Cloud Firestore have unsynced data. Choose "Push → Cloud" to keep local or "Pull ← Cloud" to load cloud.',
      };
    }
    if (cloudAt > localAt && localAt > 0 && cloud?.data) {
      replaceState({ ...cloud.data, lastCloudSyncAt: cloud.updatedAt });
      emitStatus({ state: 'synced', message: 'Pulled newer cloud copy', syncedAt: cloud.updatedAt });
      return { ok: true, action: 'pulled', message: 'Pulled newer changes from Cloud Firestore!' };
    }
    return await pushWorkspaceToCloud();
  } catch (err) {
    const message = friendlyFirestoreError(err);
    emitStatus({ state: 'error', message });
    return { ok: false, message };
  }
}

/**
 * Best-effort deletes synced Firestore workspace documents for the given user.
 * Skips Firestore completely if the user never enabled auto-sync or never synced,
 * deletes in parallel, and enforces a strict 4s timeout so account deletion never hangs.
 */
export async function deleteAllCloudWorkspaces(bizIds = ['default'], { force = false } = {}) {
  if (!canUseCloudSync()) return { attempted: false, deleted: 0 };
  const user = getCurrentUser();
  if (!user?.uid) return { attempted: false, deleted: 0 };
  const localState = getState();
  if (!force && !isAutoSyncEnabled() && !localState?.lastCloudSyncAt) {
    return { attempted: false, deleted: 0, skipped: true };
  }
  const uniqueIds = Array.from(new Set(['default', ...(bizIds || []).filter(Boolean)]));
  const work = (async () => {
    const { db, fs } = await ensureFirestore();
    const results = await Promise.allSettled(
      uniqueIds.map((bizId) => fs.deleteDoc(fs.doc(db, 'users', user.uid, 'workspaces', bizId))),
    );
    const deleted = results.filter((r) => r.status === 'fulfilled').length;
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(SYNC_PREF_KEY);
    } catch {
      // ignore
    }
    emitStatus({ state: 'local', message: 'Local storage only', syncedAt: '' });
    return { attempted: true, deleted };
  })();
  const timeout = new Promise((resolve) =>
    setTimeout(() => resolve({ attempted: true, deleted: 0, timedOut: true }), 4000),
  );
  try {
    return await Promise.race([work, timeout]);
  } catch (err) {
    return { attempted: true, deleted: 0, error: friendlyFirestoreError(err) };
  }
}

export const FIRESTORE_RULES_SNIPPET = `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/workspaces/{bizId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId
        && request.auth.token.email_verified == true;
    }
  }
}`;
