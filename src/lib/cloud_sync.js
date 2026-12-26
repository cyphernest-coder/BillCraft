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

const SYNC_PREF_KEY_PREFIX = 'billcraft_cloud_sync_pref_v2';

function syncPrefKey(uid = getCurrentUser()?.uid) {
  return uid ? `${SYNC_PREF_KEY_PREFIX}_${uid}` : '';
}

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
  const key = syncPrefKey();
  if (!key) return false;
  try {
    return localStorage.getItem(key) === 'on';
  } catch {
    return false;
  }
}

export function setAutoSyncEnabled(enabled) {
  if (typeof localStorage === 'undefined') return;
  const key = syncPrefKey();
  if (!key) return;
  try {
    localStorage.setItem(key, enabled ? 'on' : 'off');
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
  const appUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
  const fsUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
  const [appMod, fsMod] = await Promise.all([import(appUrl), import(fsUrl)]);
  const app = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(APP_CONFIG.auth.firebaseConfig);
  const db = fsMod.getFirestore(app);
  firestoreCache = { db, fs: fsMod };
  return firestoreCache;
}

function utf8ByteLength(str) {
  if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str).byteLength;
  return str.length * 2;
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
    return { ok: false, message: 'Sign in with Google or verified Cloud Email/Password to use Cloud Sync.' };
  }
  const user = getCurrentUser();
  const bizId = getActiveBusinessId() || 'default';
  emitStatus({ state: 'syncing', message: 'Uploading to cloud...' });
  try {
    const { db, fs } = await ensureFirestore();
    const state = getState();
    const nowIso = new Date().toISOString();
    const payload = JSON.parse(JSON.stringify(state));
    // Measure actual UTF-8 byte size (Firestore doc cap is 1 MiB; keep 900 KB safety ceiling)
    const byteSize = utf8ByteLength(JSON.stringify(payload));
    if (byteSize > 900000) {
      return {
        ok: false,
        message: 'Workspace exceeds Firestore 1 MB single-document limit. Remove large uploaded logos or use JSON v2.0 backup.',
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
    }, { skipEditStamp: true });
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
    return { ok: false, message: 'Sign in with Google or verified Cloud Email/Password to use Cloud Sync.' };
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
 * Smart sync: compares cloud updatedAt vs local lastCloudSyncAt / lastLocalEditAt
 * so it never silently wipes newer local changes.
 */
export async function syncWorkspaceSmart() {
  if (!canUseCloudSync()) {
    return { ok: false, message: 'Sign in with Google or verified Cloud Email/Password first.' };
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
    const localSyncAt = Date.parse(localState?.lastCloudSyncAt || '') || 0;
    const localEditAt = Date.parse(localState?.lastLocalEditAt || '') || 0;
    if (!localHasData && cloud?.data) {
      replaceState({ ...cloud.data, lastCloudSyncAt: cloud.updatedAt || new Date().toISOString() });
      emitStatus({ state: 'synced', message: 'Pulled from cloud', syncedAt: cloud.updatedAt || '' });
      return { ok: true, action: 'pulled', message: 'Loaded your workspace from Cloud Firestore!' };
    }
    if (cloudAt > 0 && localSyncAt === 0 && localHasData) {
      emitStatus({ state: 'ready', message: 'Conflict: choose Push or Pull' });
      return {
        ok: false,
        conflict: true,
        updatedAt: cloud.updatedAt || '',
        message: 'Both this browser and Cloud Firestore have unsynced data. Choose "Push → Cloud" to keep local or "Pull ← Cloud" to load cloud.',
      };
    }
    if (cloudAt > localSyncAt && localSyncAt > 0 && localEditAt > localSyncAt) {
      emitStatus({ state: 'ready', message: 'Conflict: choose Push or Pull' });
      return {
        ok: false,
        conflict: true,
        updatedAt: cloud.updatedAt || '',
        message: 'Both local and cloud copies changed since your last sync. Choose "Push → Cloud" or "Pull ← Cloud".',
      };
    }
    if (cloudAt > localSyncAt && localSyncAt > 0 && cloud?.data) {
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
      const key = syncPrefKey(user.uid);
      if (typeof localStorage !== 'undefined' && key) localStorage.removeItem(key);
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
