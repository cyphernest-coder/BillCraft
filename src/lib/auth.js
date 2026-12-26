import { APP_CONFIG } from '../config/pricing.js';

/**
 * Hybrid Auth Layer:
 * - 'local' mode (default, zero setup): Real Web Crypto PBKDF2-SHA256 salted password
 *   hashing stored locally in the browser. Per-user isolated workspaces. Google button
 *   opens a clearly labeled local profile creation flow (never fakes Google OAuth).
 * - 'firebase' mode: Real Google OAuth popup + cloud Email/Password via Firebase Auth
 *   (free tier, loaded from gstatic CDN when configured in src/config/pricing.js).
 */

const USERS_KEY = 'billcraft_users_v2';
const SESSION_KEY = 'billcraft_session_v2';
const WELCOME_SENT_KEY = 'billcraft_welcome_sent_v1';
const PBKDF2_ITERATIONS = 100000;

let firebaseAuthInstance = null;
let firebaseModule = null;
const authListeners = new Set();

function notifyAuth() {
  const user = getCurrentUser();
  for (const fn of authListeners) fn(user);
}

export function subscribeAuth(fn) {
  authListeners.add(fn);
  return () => authListeners.delete(fn);
}

export function isFirebaseConfigured() {
  const cfg = APP_CONFIG.auth?.firebaseConfig;
  return (
    APP_CONFIG.auth?.mode === 'firebase' &&
    Boolean(cfg?.apiKey && cfg?.authDomain && cfg?.projectId && cfg?.appId)
  );
}

export function isEmailJsConfigured() {
  const cfg = APP_CONFIG.emailjs;
  return Boolean(cfg?.enabled && cfg?.serviceId && cfg?.templateId && cfg?.publicKey);
}

export function isEmailOtpConfigured() {
  const cfg = APP_CONFIG.emailjs;
  return Boolean(cfg?.enabled && cfg?.serviceId && cfg?.otpTemplateId && cfg?.publicKey);
}

const OTP_EXPIRY_MS = 10 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 30 * 1000;
let pendingOtp = null; // { email, hash, expiresAt, attempts }
let lastOtpSent = { email: '', at: 0 };

async function sha256Hex(text) {
  const c = globalThis.crypto;
  if (!c?.subtle) throw new Error('Secure Web Crypto API is unavailable in this browser.');
  const data = new TextEncoder().encode(String(text));
  const digest = await c.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function generateSixDigitCode() {
  const arr = new Uint32Array(1);
  globalThis.crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

export function clearPendingOtp() {
  pendingOtp = null;
}

/**
 * Sends a 6-digit verification code via EmailJS before creating the account.
 * Only a SHA-256 hash of `email|code` is kept in memory (never plaintext).
 * Note: Client-side OTP prevents casual/fake email signups; tamper-proof
 * server-side verification requires a backend function.
 */
export async function sendSignupOtpCode({ name, email }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName || cleanName.length < 2) return { ok: false, message: 'Please enter your full name.' };
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Please enter a valid email address.' };
  if (!isEmailOtpConfigured()) {
    return { ok: false, needsConfig: true, message: 'OTP EmailJS template is not configured yet.' };
  }
  const now = Date.now();
  if (lastOtpSent.email === cleanEmail && now - lastOtpSent.at < OTP_RESEND_COOLDOWN_MS) {
    const waitSec = Math.ceil((OTP_RESEND_COOLDOWN_MS - (now - lastOtpSent.at)) / 1000);
    return { ok: false, rateLimited: true, message: `Please wait ${waitSec}s before requesting another code.` };
  }
  const cfg = APP_CONFIG.emailjs;
  const code = generateSixDigitCode();
  const hash = await sha256Hex(`${cleanEmail}|${code}`);
  const appUrl =
    typeof window !== 'undefined' && /^https?:\/\//.test(window.location.origin)
      ? `${window.location.origin}${window.location.pathname}`
      : APP_CONFIG.websiteUrl;

  try {
    const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: cfg.serviceId,
        template_id: cfg.otpTemplateId,
        user_id: cfg.publicKey,
        template_params: {
          to_email: cleanEmail,
          to_name: cleanName,
          otp_code: code,
          expiry_minutes: '10',
          app_url: appUrl,
        },
      }),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      return { ok: false, message: errText || `EmailJS returned ${res.status}` };
    }
    pendingOtp = {
      email: cleanEmail,
      hash,
      expiresAt: Date.now() + OTP_EXPIRY_MS,
      attempts: 0,
    };
    lastOtpSent = { email: cleanEmail, at: Date.now() };
    return { ok: true, expiresAt: pendingOtp.expiresAt };
  } catch (err) {
    return { ok: false, message: err?.message || 'Could not send verification code. Check your connection and try again.' };
  }
}

export async function verifySignupOtpCode({ email, code }) {
  const cleanEmail = normalizeEmail(email);
  const cleanCode = String(code || '').replace(/\D+/g, '');
  if (!pendingOtp || pendingOtp.email !== cleanEmail) {
    return { ok: false, message: 'No active code found for this email. Click "Resend code" to get a new one.' };
  }
  if (Date.now() > pendingOtp.expiresAt) {
    pendingOtp = null;
    return { ok: false, expired: true, message: 'That code has expired. Click "Resend code" for a new 6-digit code.' };
  }
  if (cleanCode.length !== 6) {
    return { ok: false, message: 'Please enter all 6 digits of the verification code.' };
  }
  pendingOtp.attempts += 1;
  const candidateHash = await sha256Hex(`${cleanEmail}|${cleanCode}`);
  if (!timingSafeEqual(candidateHash, pendingOtp.hash)) {
    const left = Math.max(0, OTP_MAX_ATTEMPTS - pendingOtp.attempts);
    if (left === 0) {
      pendingOtp = null;
      return { ok: false, locked: true, message: 'Too many incorrect attempts. Please request a new 6-digit code.' };
    }
    return { ok: false, message: `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} remaining.` };
  }
  pendingOtp = null;
  lastOtpSent = { email: '', at: 0 };
  return { ok: true };
}

function readWelcomeSentIds() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(WELCOME_SENT_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markWelcomeSent(uid) {
  if (!uid || typeof localStorage === 'undefined') return;
  try {
    const ids = readWelcomeSentIds();
    if (!ids.includes(uid)) {
      ids.push(uid);
      localStorage.setItem(WELCOME_SENT_KEY, JSON.stringify(ids.slice(-200)));
    }
  } catch {
    // ignore storage quota errors
  }
}

export async function sendWelcomeEmail({ uid, email, name, force = false }) {
  if (!isEmailJsConfigured()) {
    return { ok: false, skipped: true, message: 'Welcome email service is not configured.' };
  }
  const cleanEmail = normalizeEmail(email);
  if (!validateEmail(cleanEmail)) {
    return { ok: false, skipped: true, message: 'Invalid recipient email.' };
  }
  if (!force && uid && readWelcomeSentIds().includes(uid)) {
    return { ok: true, alreadySent: true };
  }
  const cfg = APP_CONFIG.emailjs;
  const cleanName = String(name || '').trim() || cleanEmail.split('@')[0] || 'there';
  const appUrl = getActionCodeSettings().url;
  try {
    const resp = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: cfg.serviceId,
        template_id: cfg.templateId,
        user_id: cfg.publicKey,
        template_params: {
          to_email: cleanEmail,
          to_name: cleanName,
          app_url: appUrl,
        },
      }),
    });
    if (!resp.ok) {
      const text = (await resp.text().catch(() => '')).trim();
      const message = text || `EmailJS responded with status ${resp.status}.`;
      console.warn('[BillCraft EmailJS]', resp.status, message);
      return { ok: false, status: resp.status, message };
    }
    markWelcomeSent(uid);
    return { ok: true, sent: true, message: `Welcome email sent to ${cleanEmail}.` };
  } catch (err) {
    const message = err?.message || 'Failed to send welcome email.';
    console.warn('[BillCraft EmailJS]', message);
    return { ok: false, message };
  }
}

function getCrypto() {
  return globalThis.crypto;
}

function bufToBase64(buf) {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBuf(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function hashPassword(password, saltB64) {
  const c = getCrypto();
  if (!c?.subtle) {
    throw new Error('Secure Web Crypto API is unavailable in this browser.');
  }
  const salt = saltB64 ? base64ToBuf(saltB64) : c.getRandomValues(new Uint8Array(16));
  const enc = new TextEncoder();
  const keyMat = await c.subtle.importKey('raw', enc.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await c.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    keyMat,
    256,
  );
  return { salt: bufToBase64(salt), hash: bufToBase64(bits) };
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readLocalUsers() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const parsed = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users) {
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readSession() {
  if (typeof localStorage === 'undefined') return null;
  try {
    const parsed = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
    if (!parsed?.uid || !parsed?.email) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeSession(user) {
  if (typeof localStorage === 'undefined') return;
  if (!user) {
    localStorage.removeItem(SESSION_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }
}

let currentUser = readSession();

export function getCurrentUser() {
  return currentUser;
}

export function isAuthenticated() {
  return Boolean(currentUser?.uid);
}

/**
 * True when a cloud Email/Password account has not yet clicked its Firebase
 * email verification link. Blocks workspace access and Cloud Sync until verified.
 */
export function needsEmailVerification(user = currentUser) {
  return Boolean(
    user?.uid &&
      user.provider === 'firebase_email' &&
      user.emailVerified !== true &&
      user.otpVerified !== true,
  );
}

export function getAuthMode() {
  return isFirebaseConfigured() ? 'firebase' : 'local';
}

function makeUid(seed) {
  return `u_${String(seed).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}_${Date.now().toString(36)}`;
}

function getActionCodeSettings() {
  const fallback = APP_CONFIG.websiteUrl || 'https://cyphernest-coder.github.io/BillCraft/';
  let url = fallback;
  if (typeof window !== 'undefined' && /^https?:\/\//.test(window.location.origin)) {
    url = `${window.location.origin}${window.location.pathname}`;
  }
  return { url, handleCodeInApp: false };
}

async function waitForFirebaseUser(auth, fb) {
  if (auth.currentUser) return auth.currentUser;
  if (typeof fb.onAuthStateChanged !== 'function') return null;
  return await new Promise((resolve) => {
    let settled = false;
    const finish = (u) => {
      if (settled) return;
      settled = true;
      if (typeof unsub === 'function') unsub();
      clearTimeout(timer);
      resolve(u || null);
    };
    const timer = setTimeout(() => finish(auth.currentUser), 1500);
    const unsub = fb.onAuthStateChanged(auth, (u) => finish(u), () => finish(null));
  });
}

async function ensureFirebase() {
  if (firebaseAuthInstance && firebaseModule) return { auth: firebaseAuthInstance, fb: firebaseModule };
  const appUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
  const authUrl = 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
  const [appMod, authMod] = await Promise.all([import(appUrl), import(authUrl)]);
  const app = appMod.getApps().length ? appMod.getApps()[0] : appMod.initializeApp(APP_CONFIG.auth.firebaseConfig);
  const auth = authMod.getAuth(app);
  firebaseAuthInstance = auth;
  firebaseModule = authMod;
  return { auth, fb: authMod };
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

export function validateEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}

export async function signUpWithEmail({ name, email, password, otpVerified = false }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName || cleanName.length < 2) return { ok: false, message: 'Please enter your full name.' };
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Please enter a valid email address.' };
  if (String(password || '').length < 6) return { ok: false, message: 'Password must be at least 6 characters.' };

  if (isFirebaseConfigured()) {
    try {
      const { auth, fb } = await ensureFirebase();
      const cred = await fb.createUserWithEmailAndPassword(auth, cleanEmail, password);
      await fb.updateProfile(cred.user, { displayName: cleanName });
      let verificationSent = false;
      let verificationError = '';
      try {
        await fb.sendEmailVerification(cred.user, getActionCodeSettings());
        verificationSent = true;
      } catch (verifyErr) {
        try {
          await fb.sendEmailVerification(cred.user);
          verificationSent = true;
        } catch (fallbackErr) {
          verificationError = friendlyFirebaseError(fallbackErr || verifyErr);
          console.warn('[BillCraft Verify Email]', verificationError);
        }
      }
      const verified = Boolean(cred.user.emailVerified);
      const passedVerification = verified || Boolean(otpVerified);
      let welcomeRes = null;
      if (passedVerification) {
        welcomeRes = await sendWelcomeEmail({
          uid: cred.user.uid,
          email: cred.user.email || cleanEmail,
          name: cleanName,
        });
      }
      currentUser = {
        uid: cred.user.uid,
        name: cleanName,
        email: cred.user.email || cleanEmail,
        emailVerified: verified,
        otpVerified: Boolean(otpVerified),
        photoUrl: cred.user.photoURL || '',
        provider: 'firebase_email',
        createdAt: new Date().toISOString(),
      };
      writeSession(currentUser);
      notifyAuth();
      return {
        ok: true,
        user: currentUser,
        isNew: true,
        needsVerification: !passedVerification,
        verificationSent,
        verificationError,
        welcomeSent: Boolean(welcomeRes?.sent),
        welcomeError: welcomeRes?.ok ? '' : welcomeRes?.message || '',
      };
    } catch (err) {
      return { ok: false, message: friendlyFirebaseError(err) };
    }
  }

  // Local PBKDF2-SHA256 account
  const users = readLocalUsers();
  if (users.some((u) => u.email === cleanEmail)) {
    return { ok: false, message: 'An account with this email already exists on this device. Try signing in.' };
  }
  const { salt, hash } = await hashPassword(password);
  const record = {
    uid: makeUid(cleanEmail),
    name: cleanName,
    email: cleanEmail,
    provider: 'local_email',
    salt,
    hash,
    photoUrl: '',
    createdAt: new Date().toISOString(),
  };
  users.push(record);
  writeLocalUsers(users);
  currentUser = {
    uid: record.uid,
    name: record.name,
    email: record.email,
    photoUrl: '',
    provider: 'local_email',
    createdAt: record.createdAt,
  };
  writeSession(currentUser);
  notifyAuth();
  return { ok: true, user: currentUser, isNew: true };
}

export async function signInWithEmail({ email, password }) {
  const cleanEmail = normalizeEmail(email);
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Please enter a valid email address.' };
  if (!password) return { ok: false, message: 'Please enter your password.' };

  if (isFirebaseConfigured()) {
    try {
      const { auth, fb } = await ensureFirebase();
      const cred = await fb.signInWithEmailAndPassword(auth, cleanEmail, password);
      const verified = Boolean(cred.user.emailVerified);
      currentUser = {
        uid: cred.user.uid,
        name: cred.user.displayName || cleanEmail.split('@')[0],
        email: cred.user.email || cleanEmail,
        emailVerified: verified,
        photoUrl: cred.user.photoURL || '',
        provider: 'firebase_email',
        createdAt: new Date().toISOString(),
      };
      writeSession(currentUser);
      notifyAuth();
      return { ok: true, user: currentUser, isNew: false, needsVerification: !verified };
    } catch (err) {
      return { ok: false, message: friendlyFirebaseError(err) };
    }
  }

  const users = readLocalUsers();
  const record = users.find((u) => u.email === cleanEmail);
  if (!record) {
    return { ok: false, message: 'No local account found for that email. Create a free account first.' };
  }
  if (record.provider !== 'local_email' || !record.salt || !record.hash) {
    return { ok: false, message: 'This profile was created via Local Profile mode (no password). Use the Google / Profile option.' };
  }
  const { hash } = await hashPassword(password, record.salt);
  if (!timingSafeEqual(hash, record.hash)) {
    return { ok: false, message: 'Incorrect password. Please try again.' };
  }
  currentUser = {
    uid: record.uid,
    name: record.name,
    email: record.email,
    photoUrl: record.photoUrl || '',
    provider: 'local_email',
    createdAt: record.createdAt,
  };
  writeSession(currentUser);
  notifyAuth();
  return { ok: true, user: currentUser, isNew: false };
}

/**
 * Triggers real Google OAuth popup when Firebase is configured.
 * Returns { ok: false, needsConfig: true } in local mode so the UI never fakes OAuth.
 */
export async function signInWithGoogle() {
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      needsConfig: true,
      message: 'Live Google Sign-In requires connecting your free Firebase Auth keys in src/config/pricing.js (see AUTH_SETUP.md).',
    };
  }
  try {
    const { auth, fb } = await ensureFirebase();
    const provider = new fb.GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await fb.signInWithPopup(auth, provider);
    const isNew =
      typeof fb.getAdditionalUserInfo === 'function'
        ? Boolean(fb.getAdditionalUserInfo(cred)?.isNewUser)
        : Boolean(cred?._tokenResponse?.isNewUser);
    const name = cred.user.displayName || (cred.user.email || '').split('@')[0];
    const email = cred.user.email || '';
    const welcomeRes = isNew ? await sendWelcomeEmail({ uid: cred.user.uid, email, name }) : null;
    currentUser = {
      uid: cred.user.uid,
      name,
      email,
      emailVerified: Boolean(cred.user.emailVerified),
      photoUrl: cred.user.photoURL || '',
      provider: 'firebase_google',
      createdAt: new Date().toISOString(),
    };
    writeSession(currentUser);
    notifyAuth();
    return {
      ok: true,
      user: currentUser,
      isNew,
      welcomeSent: Boolean(welcomeRes?.sent),
      welcomeError: welcomeRes && !welcomeRes.ok ? welcomeRes.message || '' : '',
    };
  } catch (err) {
    return { ok: false, message: friendlyFirebaseError(err) };
  }
}

/**
 * Explicitly labeled local profile creation (used only when Firebase Google OAuth
 * is not yet connected by the owner). Never claims Google verified the email.
 */
export function createOrOpenLocalProfile({ name, email }) {
  const cleanName = String(name || '').trim();
  const cleanEmail = normalizeEmail(email);
  if (!cleanName || cleanName.length < 2) return { ok: false, message: 'Please enter your name.' };
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Please enter a valid email address.' };

  const users = readLocalUsers();
  const existing = users.find((u) => u.email === cleanEmail);
  if (existing) {
    if (existing.provider === 'local_email') {
      return { ok: false, message: 'That email already has a password-protected local account. Sign in with Email & Password.' };
    }
    currentUser = {
      uid: existing.uid,
      name: cleanName || existing.name,
      email: existing.email,
      photoUrl: '',
      provider: 'local_profile',
      createdAt: existing.createdAt,
    };
    writeSession(currentUser);
    notifyAuth();
    return { ok: true, user: currentUser, isNew: false };
  }

  const record = {
    uid: makeUid(cleanEmail),
    name: cleanName,
    email: cleanEmail,
    provider: 'local_profile',
    photoUrl: '',
    createdAt: new Date().toISOString(),
  };
  users.push(record);
  writeLocalUsers(users);
  currentUser = {
    uid: record.uid,
    name: record.name,
    email: record.email,
    photoUrl: '',
    provider: 'local_profile',
    createdAt: record.createdAt,
  };
  writeSession(currentUser);
  notifyAuth();
  return { ok: true, user: currentUser, isNew: true };
}

export async function sendPasswordReset(email) {
  const cleanEmail = normalizeEmail(email);
  if (!validateEmail(cleanEmail)) return { ok: false, message: 'Enter a valid email address.' };
  if (!isFirebaseConfigured()) {
    return {
      ok: false,
      message: 'Email password resets require Firebase Auth (see AUTH_SETUP.md). Local accounts are stored only inside this browser.',
    };
  }
  try {
    const { auth, fb } = await ensureFirebase();
    await fb.sendPasswordResetEmail(auth, cleanEmail, getActionCodeSettings());
    return { ok: true, message: 'Password reset link sent to your email.' };
  } catch (err) {
    return { ok: false, message: friendlyFirebaseError(err) };
  }
}

export async function sendVerificationEmail() {
  if (!isFirebaseConfigured()) {
    return { ok: false, message: 'Email verification requires Firebase Auth (see AUTH_SETUP.md).' };
  }
  if (!currentUser || currentUser.provider !== 'firebase_email') {
    return { ok: false, message: 'Verification emails apply only to cloud Email/Password accounts.' };
  }
  try {
    const { auth, fb } = await ensureFirebase();
    const fbUser = await waitForFirebaseUser(auth, fb);
    if (!fbUser) {
      return { ok: false, message: 'Session expired. Please sign out and sign in again to resend the verification email.' };
    }
    if (fbUser.emailVerified) {
      currentUser = { ...currentUser, emailVerified: true };
      writeSession(currentUser);
      notifyAuth();
      return { ok: true, alreadyVerified: true, message: 'Your email is already verified!' };
    }
    try {
      await fb.sendEmailVerification(fbUser, getActionCodeSettings());
    } catch {
      await fb.sendEmailVerification(fbUser);
    }
    return { ok: true, message: `Verification email sent to ${fbUser.email || currentUser.email}. Check your inbox and spam folder.` };
  } catch (err) {
    return { ok: false, message: friendlyFirebaseError(err) };
  }
}

export async function refreshEmailVerification() {
  if (!isFirebaseConfigured()) {
    return { ok: false, emailVerified: false, message: 'Email verification requires Firebase Auth.' };
  }
  if (!currentUser || currentUser.provider !== 'firebase_email') {
    return { ok: true, emailVerified: Boolean(currentUser?.emailVerified) };
  }
  try {
    const { auth, fb } = await ensureFirebase();
    const fbUser = await waitForFirebaseUser(auth, fb);
    if (!fbUser) {
      return { ok: false, emailVerified: false, message: 'Please sign out and sign in again to refresh verification status.' };
    }
    await fb.reload(fbUser);
    const wasVerified = Boolean(currentUser.emailVerified);
    const verified = Boolean(auth.currentUser?.emailVerified ?? fbUser.emailVerified);
    currentUser = { ...currentUser, emailVerified: verified };
    writeSession(currentUser);
    notifyAuth();
    let welcomeSent = false;
    if (verified && !wasVerified) {
      const wRes = await sendWelcomeEmail({
        uid: currentUser.uid,
        email: currentUser.email,
        name: currentUser.name,
      });
      welcomeSent = Boolean(wRes?.sent);
    }
    return {
      ok: true,
      emailVerified: verified,
      welcomeSent,
      message: verified
        ? welcomeSent
          ? 'Email verified! Welcome to BillCraft — a welcome email has been sent.'
          : 'Email verified! Thank you.'
        : 'Not verified yet — click the link in your inbox (or spam folder) and try again.',
    };
  } catch (err) {
    return { ok: false, emailVerified: Boolean(currentUser.emailVerified), message: friendlyFirebaseError(err) };
  }
}

export function listLocalAccounts() {
  return readLocalUsers().map((u) => ({ uid: u.uid, name: u.name, email: u.email, provider: u.provider }));
}

export async function signOut() {
  const wasCloud = currentUser?.provider === 'firebase_email' || currentUser?.provider === 'firebase_google';
  if (isFirebaseConfigured() && (firebaseAuthInstance || wasCloud)) {
    try {
      const { auth, fb } = await ensureFirebase();
      await fb.signOut(auth);
    } catch {
      // ignore sign out error (e.g. offline)
    }
  }
  currentUser = null;
  writeSession(null);
  notifyAuth();
}

/**
 * Permanently deletes the currently signed-in account (Firebase Auth user for
 * cloud accounts, or local PBKDF2/profile entry for local accounts) and clears
 * the session + welcome-email deduplication marker.
 *
 * Returns `{ ok: false, needsReauth: true, provider }` if Firebase requires
 * recent login before allowing deletion.
 */
export async function deleteCurrentAccount({ password = '', reauthGoogle = false, onBeforeDeleteUser = null } = {}) {
  if (!currentUser?.uid) {
    return { ok: false, message: 'No active account found to delete.' };
  }
  const targetUid = currentUser.uid;
  const provider = currentUser.provider;

  if (isFirebaseConfigured() && (provider === 'firebase_email' || provider === 'firebase_google')) {
    try {
      const { auth, fb } = await ensureFirebase();
      let fbUser = await waitForFirebaseUser(auth, fb);
      if (!fbUser && provider === 'firebase_google' && reauthGoogle) {
        const gProvider = new fb.GoogleAuthProvider();
        const cred = await fb.signInWithPopup(auth, gProvider);
        if (cred?.user?.uid !== targetUid) {
          return { ok: false, message: 'Signed in with a different Google account. Please choose the account you want to delete.' };
        }
        fbUser = cred.user;
      } else if (!fbUser && provider === 'firebase_email' && password) {
        const cred = await fb.signInWithEmailAndPassword(auth, currentUser.email, password);
        if (cred?.user?.uid !== targetUid) {
          return { ok: false, message: 'Could not verify the target account.' };
        }
        fbUser = cred.user;
      }
      if (!fbUser) {
        return {
          ok: false,
          needsReauth: true,
          provider,
          message:
            provider === 'firebase_google'
              ? 'Click "Confirm with Google & Delete" below to verify your Google account and delete it.'
              : 'Please enter your password below to verify and delete your account.',
        };
      }
      if (provider === 'firebase_email' && password) {
        const cred = fb.EmailAuthProvider.credential(fbUser.email || currentUser.email, password);
        await fb.reauthenticateWithCredential(fbUser, cred);
      } else if (provider === 'firebase_google' && reauthGoogle) {
        const gProvider = new fb.GoogleAuthProvider();
        await fb.reauthenticateWithPopup(fbUser, gProvider);
      }
      if (typeof onBeforeDeleteUser === 'function') {
        await onBeforeDeleteUser();
      }
      await fb.deleteUser(fbUser);
    } catch (err) {
      const code = err?.code || '';
      if (code === 'auth/requires-recent-login') {
        return {
          ok: false,
          needsReauth: true,
          provider,
          message:
            provider === 'firebase_email'
              ? 'For security, please enter your password below to confirm deleting this account.'
              : 'For security, Google requires confirming your sign-in before deleting this account.',
        };
      }
      return { ok: false, message: friendlyFirebaseError(err) };
    }
  }

  // Remove from local accounts registry (local_email / local_profile)
  const users = readLocalUsers().filter((u) => u.uid !== targetUid);
  writeLocalUsers(users);

  // Remove welcome-sent marker for this UID
  if (typeof localStorage !== 'undefined') {
    try {
      const ids = readWelcomeSentIds().filter((id) => id !== targetUid);
      localStorage.setItem(WELCOME_SENT_KEY, JSON.stringify(ids));
    } catch {
      // ignore
    }
  }

  currentUser = null;
  writeSession(null);
  notifyAuth();
  return { ok: true, uid: targetUid };
}

export function updateCurrentUserProfile({ name }) {
  if (!currentUser) return;
  const clean = String(name || '').trim();
  if (!clean) return;
  currentUser = { ...currentUser, name: clean };
  writeSession(currentUser);
  const users = readLocalUsers();
  const idx = users.findIndex((u) => u.uid === currentUser.uid);
  if (idx >= 0) {
    users[idx].name = clean;
    writeLocalUsers(users);
  }
  notifyAuth();
}

function friendlyFirebaseError(err) {
  const code = err?.code || '';
  const map = {
    'auth/email-already-in-use': 'An account already exists with this email.',
    'auth/invalid-credential': 'Incorrect email or password.',
    'auth/wrong-password': 'Incorrect password.',
    'auth/user-not-found': 'No account found with that email.',
    'auth/weak-password': 'Password should be at least 6 characters.',
    'auth/popup-closed-by-user': 'Google sign-in popup was closed.',
    'auth/popup-blocked': 'Browser blocked the Google sign-in popup. Please allow popups and try again.',
    'auth/too-many-requests': 'Too many attempts. Please wait a minute before trying again.',
    'auth/unauthorized-domain': 'This domain is not authorized in your Firebase Auth settings.',
  };
  return map[code] || err?.message || 'Authentication failed. Please try again.';
}
