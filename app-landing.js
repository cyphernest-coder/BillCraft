(() => {
const __mods = Object.create(null);
const __cache = Object.create(null);
function __req(id) {
if (__cache[id]) return __cache[id].exports;
const mod = { exports: {} };
__cache[id] = mod;
__mods[id](mod.exports, __req);
return mod.exports;
}
__mods["src/landing_entry.js"] = function(__exp, __req) {
const { recordVisitAttribution, trackEvent } = __req("src/lib/analytics.js");
const { getCurrentUser } = __req("src/lib/auth.js");
const { esc } = __req("src/lib/format.js");
const { getState, setActiveUser, subscribe, updateState } = __req("src/lib/store.js");
const { bindLandingEvents, renderLandingView } = __req("src/views/landing.js");
setActiveUser(getCurrentUser());
let fullAppState = 'idle'; // idle | loading | loaded
let landingActive = true;
function getStatelessPayToken() {
try {
const qs = new URLSearchParams(window.location.search);
if (qs.get('pay')) return qs.get('pay');
} catch {
}
const raw = window.location.hash || '';
return raw.startsWith('#/pay?') ? '1' : '';
}
function isLandingHash() {
if (getStatelessPayToken()) return false;
const raw = window.location.hash || '';
if (!raw || raw === '#' || raw === '#/' || raw === '#/home' || raw === '#/pricing') return true;
if (raw.startsWith('#/?') || raw.startsWith('#/home?') || raw.startsWith('#/pricing?')) return true;
if (raw.startsWith('#') && !raw.startsWith('#/')) return true; // in-page anchor like #features
return false;
}
function loadFullApp() {
landingActive = false;
if (fullAppState !== 'idle') return;
fullAppState = 'loading';
window.__BC_LANDING_HANDOFF__ = true;
const assets = window.__BC_ASSETS__ || {};
if (assets.styles && !document.querySelector('link[data-bc-full-css]')) {
const link = document.createElement('link');
link.rel = 'stylesheet';
link.href = assets.styles;
link.setAttribute('data-bc-full-css', '1');
document.head.appendChild(link);
}
const script = document.createElement('script');
script.src = assets.app || './app.js';
script.onload = () => {
fullAppState = 'loaded';
};
script.onerror = () => {
fullAppState = 'idle';
showToast('Could not load workspace bundle. Please refresh and try again.', 'error');
};
document.head.appendChild(script);
}
function applyTheme() {
const theme = getState()?.ui?.theme || 'light';
document.documentElement.setAttribute('data-theme', theme);
}
function showToast(message, type = 'info') {
const host = document.getElementById('toast-host');
if (!host) return;
const el = document.createElement('div');
  el.className = `bc-toast bc-toast-${type}`;
  el.innerHTML = `<span>${esc(message)}</span>`;
host.appendChild(el);
requestAnimationFrame(() => el.classList.add('show'));
setTimeout(() => {
el.classList.remove('show');
setTimeout(() => el.remove(), 250);
}, 3400);
}
const ctx = {
getState,
updateState,
toast: showToast,
rerender: () => renderLanding(),
};
function renderLanding() {
if (!landingActive) return;
applyTheme();
const root = document.getElementById('app');
if (!root) return;
root.innerHTML = renderLandingView(getState());
bindLandingEvents(root, ctx);
}
const onHashChange = () => {
if (!isLandingHash()) {
window.removeEventListener('hashchange', onHashChange);
loadFullApp();
return;
}
const h = window.location.hash || '';
if (h.startsWith('#') && !h.startsWith('#/')) return;
renderLanding();
};
const unsub = subscribe(() => {
if (!landingActive) {
unsub();
return;
}
renderLanding();
});
if (!isLandingHash()) {
loadFullApp();
} else {
window.addEventListener('hashchange', onHashChange);
trackEvent('app_boot');
recordVisitAttribution();
trackEvent('page_view', { page_type: 'landing' });
if (document.readyState === 'loading') {
document.addEventListener('DOMContentLoaded', () => renderLanding(), { once: true });
} else {
renderLanding();
}
}
};
__mods["src/lib/analytics.js"] = function(__exp, __req) {
const VISIT_META_KEY = 'billcraft_visit_meta_v1';
const ALLOWED_KEYS = [
'tool',
'doc_type',
'format',
'template',
'source',
'step',
'category',
'method',
'target',
'page_type',
'ref_tag',
'is_returning',
'org_type',
];
function sanitizeRefTag(raw) {
return String(raw || '')
.trim()
.toLowerCase()
.replace(/[^a-z0-9-_]/g, '')
.slice(0, 24);
}
function classifyReferrerHost(referrerStr = '', ownHost = '') {
if (!referrerStr) return 'direct';
try {
const refUrl = new URL(referrerStr);
const host = refUrl.hostname.toLowerCase().replace(/^www\./, '');
if (!host) return 'direct';
if (ownHost && host === String(ownHost).toLowerCase().replace(/^www\./, '')) return 'internal';
if (host.includes('google.')) return 'google';
if (host.includes('bing.com')) return 'bing';
if (host.includes('duckduckgo.com')) return 'duckduckgo';
if (host.includes('yahoo.')) return 'yahoo';
if (host.includes('youtube.com') || host === 'youtu.be') return 'youtube';
if (host.includes('whatsapp.com') || host === 'wa.me') return 'whatsapp';
if (host.includes('linkedin.com') || host === 'lnkd.in') return 'linkedin';
if (host === 't.co' || host.includes('twitter.com') || host.includes('x.com')) return 'x_twitter';
if (host.includes('reddit.com')) return 'reddit';
if (host.includes('github.com') || host.includes('github.io')) return 'github';
return 'other';
} catch {
return 'direct';
}
}
function trackEvent(eventName, params = {}) {
try {
if (typeof window === 'undefined') return;
const safeEvent = String(eventName || '').replace(/[^a-z0-9_]/gi, '_').slice(0, 48);
if (!safeEvent) return;
const safeParams = {};
for (const key of ALLOWED_KEYS) {
if (params[key] !== undefined && params[key] !== null && params[key] !== '') {
safeParams[key] = String(params[key]).slice(0, 64);
}
}
window.dataLayer = window.dataLayer || [];
window.dataLayer.push({ event: safeEvent, ...safeParams });
} catch {
}
}
function readVisitMeta() {
try {
if (typeof localStorage === 'undefined') return null;
const raw = localStorage.getItem(VISIT_META_KEY);
return raw ? JSON.parse(raw) : null;
} catch {
return null;
}
}
function writeVisitMeta(meta) {
try {
if (typeof localStorage === 'undefined') return;
localStorage.setItem(VISIT_META_KEY, JSON.stringify(meta));
} catch {
}
}
function recordVisitAttribution() {
try {
if (typeof window === 'undefined') return null;
const qs = new URLSearchParams(window.location.search || '');
const refTag = sanitizeRefTag(qs.get('ref'));
const source = refTag
? 'referral'
: classifyReferrerHost(typeof document !== 'undefined' ? document.referrer : '', window.location.hostname);
const today = new Date().toISOString().slice(0, 10);
const existing = readVisitMeta();
const isReturning = Boolean(existing && existing.firstVisitDay && existing.firstVisitDay !== today);
const next = {
firstVisitDay: existing?.firstVisitDay || today,
lastVisitDay: today,
visitCount: Number(existing?.visitCount || 0) + 1,
firstSource: existing?.firstSource || source,
firstRef: existing?.firstRef || refTag,
};
writeVisitMeta(next);
trackEvent('visit_session', {
source,
ref_tag: refTag || undefined,
is_returning: isReturning ? 'yes' : 'no',
});
if (refTag) {
trackEvent('referral_visit', { ref_tag: refTag, source: 'referral' });
}
return { ...next, isReturning, currentSource: source, currentRef: refTag };
} catch {
return null;
}
}
function getVisitAttributionSummary() {
return readVisitMeta();
}
Object.defineProperty(__exp, "sanitizeRefTag", { get: () => sanitizeRefTag, enumerable: true });
Object.defineProperty(__exp, "classifyReferrerHost", { get: () => classifyReferrerHost, enumerable: true });
Object.defineProperty(__exp, "trackEvent", { get: () => trackEvent, enumerable: true });
Object.defineProperty(__exp, "recordVisitAttribution", { get: () => recordVisitAttribution, enumerable: true });
Object.defineProperty(__exp, "getVisitAttributionSummary", { get: () => getVisitAttributionSummary, enumerable: true });
};
__mods["src/lib/auth.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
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
function subscribeAuth(fn) {
authListeners.add(fn);
return () => authListeners.delete(fn);
}
function isFirebaseConfigured() {
const cfg = APP_CONFIG.auth?.firebaseConfig;
return (
APP_CONFIG.auth?.mode === 'firebase' &&
Boolean(cfg?.apiKey && cfg?.authDomain && cfg?.projectId && cfg?.appId)
);
}
function isEmailJsConfigured() {
const cfg = APP_CONFIG.emailjs;
return Boolean(cfg?.enabled && cfg?.serviceId && cfg?.templateId && cfg?.publicKey);
}
function isEmailOtpConfigured() {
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
function clearPendingOtp() {
pendingOtp = null;
}
async function sendSignupOtpCode({ name, email }) {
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
async function verifySignupOtpCode({ email, code }) {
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
}
}
async function sendWelcomeEmail({ uid, email, name, force = false }) {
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
function getCurrentUser() {
return currentUser;
}
function isAuthenticated() {
return Boolean(currentUser?.uid);
}
function needsEmailVerification(user = currentUser) {
return Boolean(
user?.uid &&
user.provider === 'firebase_email' &&
user.emailVerified !== true &&
user.otpVerified !== true,
);
}
function getAuthMode() {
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
function validateEmail(email) {
return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizeEmail(email));
}
async function signUpWithEmail({ name, email, password, otpVerified = false }) {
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
async function signInWithEmail({ email, password }) {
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
async function signInWithGoogle() {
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
function createOrOpenLocalProfile({ name, email }) {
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
async function sendPasswordReset(email) {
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
async function sendVerificationEmail() {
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
async function refreshEmailVerification() {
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
function listLocalAccounts() {
return readLocalUsers().map((u) => ({ uid: u.uid, name: u.name, email: u.email, provider: u.provider }));
}
async function signOut() {
const wasCloud = currentUser?.provider === 'firebase_email' || currentUser?.provider === 'firebase_google';
if (isFirebaseConfigured() && (firebaseAuthInstance || wasCloud)) {
try {
const { auth, fb } = await ensureFirebase();
await fb.signOut(auth);
} catch {
}
}
currentUser = null;
writeSession(null);
notifyAuth();
}
async function deleteCurrentAccount({ password = '', reauthGoogle = false, onBeforeDeleteUser = null } = {}) {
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
const users = readLocalUsers().filter((u) => u.uid !== targetUid);
writeLocalUsers(users);
if (typeof localStorage !== 'undefined') {
try {
const ids = readWelcomeSentIds().filter((id) => id !== targetUid);
localStorage.setItem(WELCOME_SENT_KEY, JSON.stringify(ids));
} catch {
}
}
currentUser = null;
writeSession(null);
notifyAuth();
return { ok: true, uid: targetUid };
}
function updateCurrentUserProfile({ name }) {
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
Object.defineProperty(__exp, "subscribeAuth", { get: () => subscribeAuth, enumerable: true });
Object.defineProperty(__exp, "isFirebaseConfigured", { get: () => isFirebaseConfigured, enumerable: true });
Object.defineProperty(__exp, "isEmailJsConfigured", { get: () => isEmailJsConfigured, enumerable: true });
Object.defineProperty(__exp, "isEmailOtpConfigured", { get: () => isEmailOtpConfigured, enumerable: true });
Object.defineProperty(__exp, "clearPendingOtp", { get: () => clearPendingOtp, enumerable: true });
Object.defineProperty(__exp, "sendSignupOtpCode", { get: () => sendSignupOtpCode, enumerable: true });
Object.defineProperty(__exp, "verifySignupOtpCode", { get: () => verifySignupOtpCode, enumerable: true });
Object.defineProperty(__exp, "sendWelcomeEmail", { get: () => sendWelcomeEmail, enumerable: true });
Object.defineProperty(__exp, "getCurrentUser", { get: () => getCurrentUser, enumerable: true });
Object.defineProperty(__exp, "isAuthenticated", { get: () => isAuthenticated, enumerable: true });
Object.defineProperty(__exp, "needsEmailVerification", { get: () => needsEmailVerification, enumerable: true });
Object.defineProperty(__exp, "getAuthMode", { get: () => getAuthMode, enumerable: true });
Object.defineProperty(__exp, "validateEmail", { get: () => validateEmail, enumerable: true });
Object.defineProperty(__exp, "signUpWithEmail", { get: () => signUpWithEmail, enumerable: true });
Object.defineProperty(__exp, "signInWithEmail", { get: () => signInWithEmail, enumerable: true });
Object.defineProperty(__exp, "signInWithGoogle", { get: () => signInWithGoogle, enumerable: true });
Object.defineProperty(__exp, "createOrOpenLocalProfile", { get: () => createOrOpenLocalProfile, enumerable: true });
Object.defineProperty(__exp, "sendPasswordReset", { get: () => sendPasswordReset, enumerable: true });
Object.defineProperty(__exp, "sendVerificationEmail", { get: () => sendVerificationEmail, enumerable: true });
Object.defineProperty(__exp, "refreshEmailVerification", { get: () => refreshEmailVerification, enumerable: true });
Object.defineProperty(__exp, "listLocalAccounts", { get: () => listLocalAccounts, enumerable: true });
Object.defineProperty(__exp, "signOut", { get: () => signOut, enumerable: true });
Object.defineProperty(__exp, "deleteCurrentAccount", { get: () => deleteCurrentAccount, enumerable: true });
Object.defineProperty(__exp, "updateCurrentUserProfile", { get: () => updateCurrentUserProfile, enumerable: true });
};
__mods["src/config/pricing.js"] = function(__exp, __req) {
const APP_CONFIG = {
brandName: 'BillCraft',
tagline: 'Free GST Invoices, Quotes & Profit Ledger for India & Global Freelancers',
supportEmail: 'billcraftapp@gmail.com',
supportUrl: 'https://github.com/cyphernest-coder/BillCraft/issues',
websiteUrl: 'https://cyphernest-coder.github.io/BillCraft/',
defaults: {
currency: 'INR',
country: 'India',
taxMode: 'gst_intra', // 'none' | 'flat' | 'gst_intra' | 'gst_inter'
taxLabel: 'GST',
taxRate: 18,
termsDays: 14,
},
freeForNow: true,
auth: {
mode: 'firebase', // 'local' | 'firebase'
firebaseConfig: {
apiKey: 'AIzaSyA-umi8C6BE4-dIZ1pIDF0264Prr-ABjQQ',
authDomain: 'billcraft-b1368.firebaseapp.com',
projectId: 'billcraft-b1368',
appId: '1:224426325908:web:2f0bce988fe55500d20181',
},
},
emailjs: {
enabled: true,
serviceId: 'service_pnxmrwg',
templateId: 'template_l9ue9su',
otpTemplateId: 'template_tunyw3a',
publicKey: 'qljUvsbq_Q2-KQAhl',
},
freeLimits: {
maxClients: 3,
maxDocsPerMonth: 5,
allowWatermarkRemoval: false,
allowLogoUpload: false,
allowRecurring: false,
allowExpenses: false,
allowTaxExport: false,
},
pricing: {
INR: {
symbol: '₹',
proMonthly: 299,
proAnnual: 2499,
lifetime: 4999,
monthlyCheckoutUrl: '',
annualCheckoutUrl: '',
lifetimeCheckoutUrl: '',
},
USD: {
symbol: '$',
proMonthly: 9,
proAnnual: 79,
lifetime: 149,
monthlyCheckoutUrl: '',
annualCheckoutUrl: '',
lifetimeCheckoutUrl: '',
},
},
licensing: {
mode: 'unconfigured', // 'unconfigured' | 'custom_worker'
verifyEndpoint: '',
productId: 'billcraft-pro',
},
currencies: {
INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', numbering: 'indian' },
USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', numbering: 'western' },
EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE', numbering: 'western' },
GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', numbering: 'western' },
AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU', numbering: 'western' },
CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', locale: 'en-CA', numbering: 'western' },
},
accentColors: [
{ name: 'Blue', value: '#2563eb' },
{ name: 'Emerald', value: '#059669' },
{ name: 'Ocean', value: '#0284c7' },
{ name: 'Indigo', value: '#4f46e5' },
{ name: 'Slate', value: '#0f172a' },
{ name: 'Amber', value: '#b45309' },
{ name: 'Rose', value: '#be123c' },
],
gstSlabs: [0, 5, 12, 18, 28],
expenseCategories: [
'Software & SaaS',
'Hardware & Gear',
'Marketing & Ads',
'Contractors',
'Travel & Meals',
'Office & Internet',
'Bank & Payment Fees',
'Taxes & Compliance',
'Other',
],
};
Object.defineProperty(__exp, "APP_CONFIG", { get: () => APP_CONFIG, enumerable: true });
};
__mods["src/lib/format.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
function esc(value) {
return String(value ?? '')
.replace(/&/g, '&amp;')
.replace(/</g, '&lt;')
.replace(/>/g, '&gt;')
.replace(/"/g, '&quot;')
.replace(/'/g, '&#39;');
}
function safeUrl(url, allowDataImage = false) {
const raw = String(url ?? '').trim();
if (!raw) return '';
if (allowDataImage && /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/.test(raw)) {
return raw;
}
try {
const parsed = new URL(raw);
if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
return parsed.href;
}
} catch {
return '';
}
return '';
}
function csvCell(value) {
let str = String(value ?? '');
if (/^[=+\-@\t\r]/.test(str)) {
str = "'" + str;
}
if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
}
return str;
}
function buildCsv(headers, rows) {
const lines = [headers.map(csvCell).join(',')];
for (const row of rows) {
lines.push(row.map(csvCell).join(','));
}
return lines.join('\r\n');
}
function round2(n) {
const v = Number(n);
if (!Number.isFinite(v)) return 0;
const sign = v < 0 ? -1 : 1;
const abs = Math.abs(v);
  const rounded = Number(`${Math.round(Number(`${abs}e2`))}e-2`);
const result = Number.isFinite(rounded) ? sign * rounded : sign * Math.round((abs + 1e-9) * 100) / 100;
return result === 0 ? 0 : result;
}
function getCurrencyMeta(code = 'INR') {
return APP_CONFIG.currencies[code] || APP_CONFIG.currencies.INR;
}
function formatMoney(amount, currencyCode = 'INR', opts = {}) {
const meta = getCurrencyMeta(currencyCode);
const num = Number.isFinite(Number(amount)) ? Number(amount) : 0;
const maxFrac = opts.decimals ?? 2;
const minFrac = opts.compact ? (Math.abs(num % 1) < 0.005 ? 0 : 2) : maxFrac;
try {
return new Intl.NumberFormat(meta.locale, {
style: 'currency',
currency: meta.code,
minimumFractionDigits: minFrac,
maximumFractionDigits: maxFrac,
}).format(num);
} catch {
    return `${meta.symbol}${num.toFixed(minFrac)}`;
}
}
function todayIso() {
const d = new Date();
const y = d.getFullYear();
const m = String(d.getMonth() + 1).padStart(2, '0');
const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function addDaysIso(isoDate, days) {
const base = parseIsoDate(isoDate) || new Date();
base.setDate(base.getDate() + Number(days || 0));
const y = base.getFullYear();
const m = String(base.getMonth() + 1).padStart(2, '0');
const day = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function addIntervalIso(isoDate, interval = 'monthly') {
const base = parseIsoDate(isoDate) || new Date();
if (interval === 'weekly') {
base.setDate(base.getDate() + 7);
} else if (interval === 'quarterly') {
base.setMonth(base.getMonth() + 3);
} else if (interval === 'yearly') {
base.setFullYear(base.getFullYear() + 1);
} else {
base.setMonth(base.getMonth() + 1);
}
const y = base.getFullYear();
const m = String(base.getMonth() + 1).padStart(2, '0');
const day = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
function parseIsoDate(isoDate) {
if (!isoDate || typeof isoDate !== 'string') return null;
const parts = isoDate.slice(0, 10).split('-').map(Number);
if (parts.length !== 3 || parts.some((p) => !Number.isFinite(p))) return null;
return new Date(parts[0], parts[1] - 1, parts[2]);
}
function formatDate(isoDate) {
const d = parseIsoDate(isoDate);
if (!d) return '—';
return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' });
}
function daysUntil(isoDate, refIso = todayIso()) {
const target = parseIsoDate(isoDate);
const ref = parseIsoDate(refIso);
if (!target || !ref) return 0;
return Math.round((target.getTime() - ref.getTime()) / (1000 * 60 * 60 * 24));
}
function monthKey(isoDate) {
return String(isoDate || '').slice(0, 7);
}
function parseCsv(text) {
const rows = [];
let row = [];
let cell = '';
let inQuotes = false;
const src = String(text || '').replace(/^\uFEFF/, '');
for (let i = 0; i < src.length; i++) {
const ch = src[i];
if (inQuotes) {
if (ch === '"') {
if (src[i + 1] === '"') {
cell += '"';
i++;
} else {
inQuotes = false;
}
} else {
cell += ch;
}
} else if (ch === '"') {
inQuotes = true;
} else if (ch === ',') {
row.push(cell);
cell = '';
} else if (ch === '\r') {
if (src[i + 1] === '\n') i++;
row.push(cell);
rows.push(row);
row = [];
cell = '';
} else if (ch === '\n') {
row.push(cell);
rows.push(row);
row = [];
cell = '';
} else {
cell += ch;
}
}
if (cell.length > 0 || row.length > 0) {
row.push(cell);
rows.push(row);
}
return rows.filter((r) => r.some((c) => String(c || '').trim() !== ''));
}
function computeDocumentTotals(doc) {
const items = Array.isArray(doc?.items) ? doc.items : [];
let subtotal = 0;
let itemDiscountTotal = 0;
let hasLineTax = false;
const fallbackRate = Math.max(0, Number(doc?.taxRate) || 0);
const taxMode = doc?.taxMode || 'gst_intra';
const pricingMode = doc?.pricingMode === 'inclusive' ? 'inclusive' : 'exclusive';
const rcm = Boolean(doc?.rcm) && taxMode !== 'none';
const shippingCharge = round2(Math.max(0, Number(doc?.shippingCharge) || 0));
const roundOffEnabled = Boolean(doc?.roundOffEnabled);
const computedItems = items.map((item) => {
const qty = Math.max(0, Number(item.qty) || 0);
const rate = Math.max(0, Number(item.rate) || 0);
const itemTaxRate = item.taxRate === '' || item.taxRate == null ? null : Math.max(0, Number(item.taxRate) || 0);
if (taxMode !== 'none' && itemTaxRate !== null) {
hasLineTax = true;
}
const effectiveRate = taxMode === 'none' ? 0 : itemTaxRate !== null ? itemTaxRate : fallbackRate;
const rawGross = round2(qty * rate);
const discPct = Math.min(100, Math.max(0, Number(item.discountPct) || 0));
const rawDiscAmt = round2(rawGross * (discPct / 100));
const rawNet = round2(rawGross - rawDiscAmt);
const divisor = pricingMode === 'inclusive' && effectiveRate > 0 ? 1 + effectiveRate / 100 : 1;
const gross = divisor > 1 ? round2(rawGross / divisor) : rawGross;
const discAmt = divisor > 1 ? round2(rawDiscAmt / divisor) : rawDiscAmt;
const net = divisor > 1 ? round2(rawNet / divisor) : rawNet;
subtotal += gross;
itemDiscountTotal += discAmt;
return {
...item,
qty,
rate,
gross,
discountPct: discPct,
discountAmt: discAmt,
net,
rawNet,
explicitTaxRate: itemTaxRate,
effectiveTaxRate: effectiveRate,
};
});
subtotal = round2(subtotal);
itemDiscountTotal = round2(itemDiscountTotal);
const afterItemDiscount = round2(Math.max(0, subtotal - itemDiscountTotal));
const docDiscountType = doc?.discountType === 'fixed' ? 'fixed' : 'percent';
const docDiscountVal = Math.max(0, Number(doc?.discountValue) || 0);
const docDiscountAmt =
docDiscountType === 'fixed'
? round2(Math.min(afterItemDiscount, docDiscountVal))
: round2(afterItemDiscount * (Math.min(100, docDiscountVal) / 100));
const taxableAmount = round2(Math.max(0, afterItemDiscount - docDiscountAmt));
const discountRatio = afterItemDiscount > 0 ? taxableAmount / afterItemDiscount : 1;
let taxTotal = 0;
let cgst = 0;
let sgst = 0;
let igst = 0;
let taxLines = [];
if (taxMode !== 'none') {
if (hasLineTax || pricingMode === 'inclusive') {
taxTotal = round2(
computedItems.reduce((sum, it) => {
const lineTaxable = round2(it.net * discountRatio);
const effectiveRate = it.explicitTaxRate !== null ? it.explicitTaxRate : fallbackRate;
const lineTax = round2(lineTaxable * (effectiveRate / 100));
it.itemTaxAmt = lineTax;
it.lineTaxable = lineTaxable;
it.effectiveTaxRate = effectiveRate;
return sum + lineTax;
}, 0),
);
} else if (fallbackRate > 0) {
taxTotal = round2(taxableAmount * (fallbackRate / 100));
computedItems.forEach((it) => {
const lineTaxable = round2(it.net * discountRatio);
it.lineTaxable = lineTaxable;
it.effectiveTaxRate = fallbackRate;
it.itemTaxAmt = round2(lineTaxable * (fallbackRate / 100));
});
} else {
computedItems.forEach((it) => {
it.lineTaxable = round2(it.net * discountRatio);
it.effectiveTaxRate = 0;
it.itemTaxAmt = 0;
});
}
if (taxTotal > 0 || (!hasLineTax && fallbackRate > 0)) {
if (taxMode === 'gst_intra') {
cgst = round2(taxTotal / 2);
sgst = round2(taxTotal - cgst);
const halfRate = round2(fallbackRate / 2);
taxLines = [
          { label: hasLineTax ? 'CGST' : `CGST (${halfRate}%)`, amount: cgst },
          { label: hasLineTax ? 'SGST' : `SGST (${halfRate}%)`, amount: sgst },
];
} else if (taxMode === 'gst_inter') {
igst = taxTotal;
taxLines = [
          { label: hasLineTax ? 'IGST' : `IGST (${fallbackRate}%)`, amount: igst },
];
} else {
const labelBase = (doc?.taxLabel || 'Tax').trim() || 'Tax';
taxLines = [
          { label: hasLineTax ? labelBase : `${labelBase} (${fallbackRate}%)`, amount: taxTotal },
];
}
}
} else {
computedItems.forEach((it) => {
it.lineTaxable = round2(it.net * discountRatio);
it.effectiveTaxRate = 0;
it.itemTaxAmt = 0;
});
}
const payableTax = rcm ? 0 : taxTotal;
const preRoundTotal = round2(taxableAmount + payableTax + shippingCharge);
const roundedTotal = roundOffEnabled ? Math.round(preRoundTotal) : preRoundTotal;
const roundOffAmt = round2(roundedTotal - preRoundTotal);
const total = round2(roundedTotal);
const payments = Array.isArray(doc?.payments) ? doc.payments : [];
const tdsTotal = round2(payments.reduce((sum, p) => sum + Math.max(0, Number(p.tdsAmount) || 0), 0));
const netCashPaid = round2(payments.reduce((sum, p) => sum + Math.max(0, Number(p.amount) || 0), 0));
const amountPaid = round2(netCashPaid + tdsTotal);
const balanceDue = round2(Math.max(0, total - amountPaid));
return {
items: computedItems,
subtotal,
itemDiscountTotal,
docDiscountAmt,
totalDiscount: round2(itemDiscountTotal + docDiscountAmt),
taxableAmount,
taxTotal,
payableTax,
rcm,
pricingMode,
shippingCharge,
roundOffEnabled,
roundOffAmt,
cgst,
sgst,
igst,
hasLineTax,
taxLines,
preRoundTotal,
total,
tdsTotal,
netCashPaid,
amountPaid,
balanceDue,
};
}
function getEffectiveStatus(doc, refIso = todayIso()) {
if (!doc) return 'draft';
if (doc.status === 'void') return 'void';
if (['quote', 'challan', 'proforma'].includes(doc.type)) {
return doc.status || 'draft';
}
const totals = computeDocumentTotals(doc);
if (doc.status === 'paid' || (totals.total > 0 && totals.balanceDue <= 0.005)) {
return 'paid';
}
if (doc.status === 'draft') {
return 'draft';
}
if (doc.type === 'credit_note' || doc.type === 'debit_note') {
return doc.status || 'issued';
}
if (doc.dueDate && daysUntil(doc.dueDate, refIso) < 0) {
return 'overdue';
}
if (totals.amountPaid > 0 && totals.balanceDue > 0) {
return 'partial';
}
return doc.status || 'sent';
}
function getIndianFY(isoDate = todayIso()) {
const d = parseIsoDate(isoDate) || new Date();
const y = d.getFullYear();
const m = d.getMonth() + 1;
const startYear = m >= 4 ? y : y - 1;
  return `FY ${startYear}-${String(startYear + 1).slice(-2)}`;
}
function getIndianFYShort(isoDate = todayIso()) {
const d = parseIsoDate(isoDate) || new Date();
const y = d.getFullYear();
const m = d.getMonth() + 1;
const startYear = m >= 4 ? y : y - 1;
  return `${String(startYear).slice(-2)}-${String(startYear + 1).slice(-2)}`;
}
function getGstr1Period(isoDate = todayIso()) {
const d = parseIsoDate(isoDate) || new Date();
  return `${String(d.getMonth() + 1).padStart(2, '0')}${d.getFullYear()}`;
}
function getIndianQuarter(isoDate = todayIso()) {
const d = parseIsoDate(isoDate) || new Date();
const m = d.getMonth() + 1;
if (m >= 4 && m <= 6) return 'Q1 (Apr-Jun)';
if (m >= 7 && m <= 9) return 'Q2 (Jul-Sep)';
if (m >= 10 && m <= 12) return 'Q3 (Oct-Dec)';
return 'Q4 (Jan-Mar)';
}
const ONES = [
'', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function underThousand(n) {
let out = '';
if (n >= 100) {
    out += `${ONES[Math.floor(n / 100)]} Hundred`;
n %= 100;
if (n > 0) out += ' ';
}
if (n >= 20) {
out += TENS[Math.floor(n / 10)];
    if (n % 10 > 0) out += ` ${ONES[n % 10]}`;
} else if (n > 0) {
out += ONES[n];
}
return out;
}
function intToWordsWestern(n) {
if (n === 0) return 'Zero';
const scales = ['', 'Thousand', 'Million', 'Billion'];
const parts = [];
let i = 0;
let num = Math.floor(n);
while (num > 0 && i < scales.length) {
const chunk = num % 1000;
if (chunk > 0) {
      parts.unshift(`${underThousand(chunk)}${scales[i] ? ' ' + scales[i] : ''}`);
}
num = Math.floor(num / 1000);
i++;
}
return parts.join(' ').trim();
}
function intToWordsIndian(n) {
if (n === 0) return 'Zero';
let num = Math.floor(n);
const parts = [];
const crore = Math.floor(num / 10000000);
if (crore > 0) {
    parts.push(`${intToWordsIndian(crore)} Crore`);
num %= 10000000;
}
const lakh = Math.floor(num / 100000);
if (lakh > 0) {
    parts.push(`${underThousand(lakh)} Lakh`);
num %= 100000;
}
const thousand = Math.floor(num / 1000);
if (thousand > 0) {
    parts.push(`${underThousand(thousand)} Thousand`);
num %= 1000;
}
if (num > 0) {
parts.push(underThousand(num));
}
return parts.join(' ').trim();
}
const CURRENCY_UNITS = {
USD: ['Dollar', 'Dollars', 'Cent', 'Cents'],
INR: ['Rupee', 'Rupees', 'Paise', 'Paise'],
EUR: ['Euro', 'Euros', 'Cent', 'Cents'],
GBP: ['Pound', 'Pounds', 'Pence', 'Pence'],
AUD: ['Australian Dollar', 'Australian Dollars', 'Cent', 'Cents'],
CAD: ['Canadian Dollar', 'Canadian Dollars', 'Cent', 'Cents'],
};
function amountInWords(amount, currencyCode = 'USD') {
const meta = getCurrencyMeta(currencyCode);
const abs = Math.max(0, round2(Number(amount) || 0));
const whole = Math.floor(abs);
const frac = Math.round((abs - whole) * 100);
const [unitS, unitP, subS, subP] = CURRENCY_UNITS[meta.code] || ['Unit', 'Units', 'Cent', 'Cents'];
const convert = meta.numbering === 'indian' ? intToWordsIndian : intToWordsWestern;
  let text = `${convert(whole)} ${whole === 1 ? unitS : unitP}`;
if (frac > 0) {
    text += ` and ${convert(frac)} ${frac === 1 ? subS : subP}`;
}
  return `${text} Only`;
}
function buildUpiUri({ upiId, payeeName, amount, note, ref }) {
const cleanId = String(upiId || '').trim();
if (!cleanId || !cleanId.includes('@')) return '';
const params = new URLSearchParams();
params.set('pa', cleanId);
if (payeeName) params.set('pn', String(payeeName).trim().slice(0, 50));
const amt = round2(amount);
if (amt > 0) params.set('am', amt.toFixed(2));
params.set('cu', 'INR');
if (note) params.set('tn', String(note).trim().slice(0, 50));
if (ref) params.set('tr', String(ref).trim().slice(0, 35));
  return `upi://pay?${params.toString()}`;
}
function uid(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}
function debounce(fn, wait = 180) {
let timer = null;
return (...args) => {
clearTimeout(timer);
timer = setTimeout(() => fn(...args), wait);
};
}
Object.defineProperty(__exp, "esc", { get: () => esc, enumerable: true });
Object.defineProperty(__exp, "safeUrl", { get: () => safeUrl, enumerable: true });
Object.defineProperty(__exp, "csvCell", { get: () => csvCell, enumerable: true });
Object.defineProperty(__exp, "buildCsv", { get: () => buildCsv, enumerable: true });
Object.defineProperty(__exp, "round2", { get: () => round2, enumerable: true });
Object.defineProperty(__exp, "getCurrencyMeta", { get: () => getCurrencyMeta, enumerable: true });
Object.defineProperty(__exp, "formatMoney", { get: () => formatMoney, enumerable: true });
Object.defineProperty(__exp, "todayIso", { get: () => todayIso, enumerable: true });
Object.defineProperty(__exp, "addDaysIso", { get: () => addDaysIso, enumerable: true });
Object.defineProperty(__exp, "addIntervalIso", { get: () => addIntervalIso, enumerable: true });
Object.defineProperty(__exp, "parseIsoDate", { get: () => parseIsoDate, enumerable: true });
Object.defineProperty(__exp, "formatDate", { get: () => formatDate, enumerable: true });
Object.defineProperty(__exp, "daysUntil", { get: () => daysUntil, enumerable: true });
Object.defineProperty(__exp, "monthKey", { get: () => monthKey, enumerable: true });
Object.defineProperty(__exp, "parseCsv", { get: () => parseCsv, enumerable: true });
Object.defineProperty(__exp, "computeDocumentTotals", { get: () => computeDocumentTotals, enumerable: true });
Object.defineProperty(__exp, "getEffectiveStatus", { get: () => getEffectiveStatus, enumerable: true });
Object.defineProperty(__exp, "getIndianFY", { get: () => getIndianFY, enumerable: true });
Object.defineProperty(__exp, "getIndianFYShort", { get: () => getIndianFYShort, enumerable: true });
Object.defineProperty(__exp, "getGstr1Period", { get: () => getGstr1Period, enumerable: true });
Object.defineProperty(__exp, "getIndianQuarter", { get: () => getIndianQuarter, enumerable: true });
Object.defineProperty(__exp, "amountInWords", { get: () => amountInWords, enumerable: true });
Object.defineProperty(__exp, "buildUpiUri", { get: () => buildUpiUri, enumerable: true });
Object.defineProperty(__exp, "uid", { get: () => uid, enumerable: true });
Object.defineProperty(__exp, "debounce", { get: () => debounce, enumerable: true });
};
__mods["src/lib/store.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { addDaysIso, daysUntil, getIndianFYShort, monthKey, safeUrl, todayIso, uid } = __req("src/lib/format.js");
const BASE_STORAGE_KEY = 'billcraft_state_v2';
const BIZ_INDEX_KEY = 'billcraft_businesses_v1';
const LICENSE_KEY = 'billcraft_license_v1';
const AUTO_SNAPSHOT_KEY = 'billcraft_auto_snapshot_v1';
const CORRUPT_KEY = 'billcraft_corrupt_backup_v1';
const MAX_BACKUP_BYTES = 10 * 1024 * 1024; // 10 MB
let activeUserId = null;
let activeBusinessId = 'default';
let lastUserInfo = null;
let lastAutoSnapshotMs = 0;
const storageErrorListeners = new Set();
function subscribeStorageError(fn) {
storageErrorListeners.add(fn);
return () => storageErrorListeners.delete(fn);
}
function emitStorageError(err) {
for (const fn of storageErrorListeners) fn(err);
}
const DOC_TYPE_META = {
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
function snapshotKeyForUser(userId = activeUserId, bizId = activeBusinessId) {
  const base = userId ? `${AUTO_SNAPSHOT_KEY}_${userId}` : `${AUTO_SNAPSHOT_KEY}_guest`;
  return !bizId || bizId === 'default' ? base : `${base}__biz_${bizId}`;
}
function corruptKeyForUser(userId = activeUserId, bizId = activeBusinessId) {
  const base = userId ? `${CORRUPT_KEY}_${userId}` : `${CORRUPT_KEY}_guest`;
  return !bizId || bizId === 'default' ? base : `${base}__biz_${bizId}`;
}
function computeIntegrityHash(input) {
const s = String(input ?? '');
let h1 = 0x811c9dc5;
let h2 = 0x01000193;
for (let i = 0; i < s.length; i++) {
const ch = s.charCodeAt(i);
h1 ^= ch;
h1 = Math.imul(h1, 0x01000193);
h2 ^= ch + (i & 0xff);
h2 = Math.imul(h2, 0x85ebca6b);
}
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}
function stripDangerousKeys(value, depth = 0) {
if (depth > 20 || value === null || typeof value !== 'object') return value;
if (Array.isArray(value)) {
return value.map((item) => stripDangerousKeys(item, depth + 1));
}
const clean = {};
for (const key of Object.keys(value)) {
if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
clean[key] = stripDangerousKeys(value[key], depth + 1);
}
return clean;
}
function defaultBusiness() {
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
accentColor: '#2563eb',
template: 'studio',
printFormat: 'a4', // 'a4' | 'a5' | 'thermal'
logoDataUrl: '',
signatureDataUrl: '',
signatureText: '',
hideBranding: APP_CONFIG.freeForNow ? true : false,
};
}
function defaultAutomations() {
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
function createEmptyState(user = null) {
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
const safeParsed = stripDangerousKeys(parsed) || {};
const mergedBusiness = { ...defaultBusiness(), ...(safeParsed.business || {}) };
if (mergedBusiness.logoDataUrl) {
mergedBusiness.logoDataUrl = safeUrl(mergedBusiness.logoDataUrl, true);
}
if (mergedBusiness.signatureDataUrl) {
mergedBusiness.signatureDataUrl = safeUrl(mergedBusiness.signatureDataUrl, true);
}
return {
...base,
...safeParsed,
schemaVersion: 2,
lastBackupAt: safeParsed.lastBackupAt || '',
lastCloudSyncAt: safeParsed.lastCloudSyncAt || '',
lastLocalEditAt: safeParsed.lastLocalEditAt || '',
ui: { ...base.ui, ...(safeParsed.ui || {}) },
business: mergedBusiness,
clients: Array.isArray(safeParsed.clients) ? safeParsed.clients : [],
suppliers: Array.isArray(safeParsed.suppliers) ? safeParsed.suppliers : [],
catalog: Array.isArray(safeParsed.catalog) ? safeParsed.catalog : [],
stockMovements: Array.isArray(safeParsed.stockMovements) ? safeParsed.stockMovements : [],
documents: Array.isArray(safeParsed.documents) ? safeParsed.documents : [],
expenses: Array.isArray(safeParsed.expenses) ? safeParsed.expenses : [],
purchases: Array.isArray(safeParsed.purchases) ? safeParsed.purchases : [],
recurring: Array.isArray(safeParsed.recurring) ? safeParsed.recurring : [],
timeEntries: Array.isArray(safeParsed.timeEntries) ? safeParsed.timeEntries : [],
activeTimer: safeParsed.activeTimer && safeParsed.activeTimer.startedAt ? safeParsed.activeTimer : null,
automations: { ...defaultAutomations(), ...(safeParsed.automations || {}) },
auditLog: Array.isArray(safeParsed.auditLog) ? safeParsed.auditLog : [],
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
function listBusinesses() {
const idx = readBizIndex();
return idx.map((b) =>
b.id === activeBusinessId && state?.business?.name ? { ...b, name: state.business.name } : b,
);
}
function getActiveBusinessId() {
return activeBusinessId;
}
function createBusinessWorkspace(name) {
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
function switchBusinessWorkspace(bizId) {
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
const key = storageKeyForUser(user?.uid || null, activeBusinessId);
let raw = null;
try {
raw = localStorage.getItem(key);
if (!raw) return createEmptyState(user);
const parsed = JSON.parse(raw);
if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
throw new Error('Stored workspace data is not a valid object.');
}
return normalizeState(parsed);
} catch (err) {
if (raw) {
try {
localStorage.setItem(corruptKeyForUser(user?.uid || null, activeBusinessId), raw);
} catch {
}
      emitStorageError(new Error(`Recovered from corrupted local data. Raw copy preserved for support. (${err.message || 'parse error'})`));
}
return createEmptyState(user);
}
}
let state = createEmptyState(null);
const listeners = new Set();
function saveAutoSnapshot(reason = 'auto') {
if (typeof localStorage === 'undefined') return false;
try {
const serializedData = JSON.stringify(state);
const payload = {
version: '2.1',
reason,
savedAt: new Date().toISOString(),
docs: (state.documents || []).length,
clients: (state.clients || []).length,
catalog: (state.catalog || []).length,
hash: computeIntegrityHash(serializedData),
data: serializedData,
};
localStorage.setItem(snapshotKeyForUser(), JSON.stringify(payload));
lastAutoSnapshotMs = Date.now();
return true;
} catch {
return false;
}
}
function getAutoSnapshotMeta() {
if (typeof localStorage === 'undefined') return null;
try {
const raw = localStorage.getItem(snapshotKeyForUser());
if (!raw) return null;
const parsed = JSON.parse(raw);
if (!parsed?.data || !parsed?.savedAt) return null;
return {
savedAt: parsed.savedAt,
reason: parsed.reason || 'auto',
docs: Number(parsed.docs) || 0,
clients: Number(parsed.clients) || 0,
catalog: Number(parsed.catalog) || 0,
hash: parsed.hash || '',
};
} catch {
return null;
}
}
function restoreAutoSnapshot() {
if (typeof localStorage === 'undefined') {
throw new Error('Browser storage is unavailable.');
}
const raw = localStorage.getItem(snapshotKeyForUser());
if (!raw) throw new Error('No safety snapshot is available for this workspace.');
const parsed = JSON.parse(raw);
if (!parsed?.data) throw new Error('Safety snapshot is empty or unreadable.');
if (parsed.hash && computeIntegrityHash(parsed.data) !== parsed.hash) {
throw new Error('Safety snapshot integrity check failed.');
}
const nextData = JSON.parse(parsed.data);
replaceState(nextData);
updateState((s) => {
reconcileDocumentSequences(s);
    logAudit('Restored Safety Snapshot', `From ${String(parsed.savedAt || '').slice(0, 16)} (${s.documents.length} docs)`);
});
  return `Restored safety snapshot from ${String(parsed.savedAt || '').slice(0, 10)} (${state.documents.length} docs, ${state.clients.length} clients).`;
}
function hasCorruptQuarantine() {
if (typeof localStorage === 'undefined') return false;
try {
return Boolean(localStorage.getItem(corruptKeyForUser()));
} catch {
return false;
}
}
function exportCorruptQuarantine() {
if (typeof localStorage === 'undefined') return '';
try {
return localStorage.getItem(corruptKeyForUser()) || '';
} catch {
return '';
}
}
function getStorageUsageInfo() {
if (typeof localStorage === 'undefined') return { usedBytes: 0, workspaceBytes: 0, snapshotBytes: 0 };
try {
const ws = localStorage.getItem(storageKeyForUser()) || '';
const snap = localStorage.getItem(snapshotKeyForUser()) || '';
let totalChars = 0;
if (typeof localStorage.length === 'number' && typeof localStorage.key === 'function') {
for (let i = 0; i < localStorage.length; i++) {
const k = localStorage.key(i);
if (!k) continue;
const v = localStorage.getItem(k) || '';
totalChars += k.length + v.length;
}
}
return {
usedBytes: totalChars * 2,
workspaceBytes: ws.length * 2,
snapshotBytes: snap.length * 2,
};
} catch {
return { usedBytes: 0, workspaceBytes: 0, snapshotBytes: 0 };
}
}
function persist() {
if (typeof localStorage === 'undefined') return true;
try {
localStorage.setItem(storageKeyForUser(), JSON.stringify(state));
const idx = readBizIndex();
const cur = idx.find((b) => b.id === activeBusinessId);
if (cur && state.business?.name && cur.name !== state.business.name) {
cur.name = state.business.name;
writeBizIndex(idx);
}
const hasData = (state.documents?.length || 0) > 0 || (state.clients?.length || 0) > 0;
if (hasData && Date.now() - lastAutoSnapshotMs > 5 * 60 * 1000) {
saveAutoSnapshot('auto');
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
function setActiveUser(user) {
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
function getState() {
return state;
}
function subscribe(fn) {
listeners.add(fn);
return () => listeners.delete(fn);
}
function logAudit(action, detail = '') {
if (!Array.isArray(state.auditLog)) state.auditLog = [];
state.auditLog.unshift({
id: uid('aud'),
at: new Date().toISOString(),
action: String(action || 'update'),
detail: String(detail || '').slice(0, 180),
});
if (state.auditLog.length > 200) state.auditLog = state.auditLog.slice(0, 200);
}
function updateState(mutator, opts = {}) {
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
function replaceState(nextState) {
state = normalizeState(nextState);
persist();
notify();
}
function generateNextNumber(type = 'invoice', refIso = todayIso()) {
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
function bumpSequence(type = 'invoice') {
const meta = DOC_TYPE_META[type] || DOC_TYPE_META.invoice;
state.business[meta.seqKey] = Math.max(1, Number(state.business[meta.seqKey]) || 1) + 1;
}
function getClientById(clientId) {
return state.clients.find((c) => c.id === clientId) || null;
}
function getSupplierById(supplierId) {
return (state.suppliers || []).find((s) => s.id === supplierId) || null;
}
function getDocumentById(docId) {
return state.documents.find((d) => d.id === docId) || null;
}
function countDocsInCurrentMonth(docs = state.documents) {
const curMonth = monthKey(todayIso());
return docs.filter((d) => monthKey(d.issueDate || d.createdAt) === curMonth).length;
}
function adjustStock(catalogItemId, deltaQty, reason = 'Manual adjustment', refDoc = '') {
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
function saveDocument(docData, isNew = false) {
updateState((s) => {
const client = s.clients.find((c) => c.id === docData.clientId) || null;
const clean = {
...docData,
id: docData.id || uid('doc'),
updatedAt: todayIso(),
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
function convertDocToInvoice(docId) {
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
function convertQuoteToInvoice(quoteId) {
return convertDocToInvoice(quoteId);
}
function createCreditNoteFromInvoice(invoiceId) {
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
function clearAllData(user = null) {
if ((state.documents?.length || 0) > 0 || (state.clients?.length || 0) > 0) {
saveAutoSnapshot('pre_clear');
}
replaceState(createEmptyState(user));
}
function deleteAllUserData(userId = activeUserId) {
const uidToDelete = userId || null;
const idx = readBizIndex(uidToDelete);
const bizIds = Array.from(new Set(['default', ...idx.map((b) => b.id).filter(Boolean)]));
if (typeof localStorage !== 'undefined') {
for (const bizId of bizIds) {
for (const key of [
storageKeyForUser(uidToDelete, bizId),
snapshotKeyForUser(uidToDelete, bizId),
corruptKeyForUser(uidToDelete, bizId),
]) {
try {
localStorage.removeItem(key);
} catch {
}
}
}
try {
localStorage.removeItem(bizIndexKey(uidToDelete));
} catch {
}
if (uidToDelete && typeof localStorage.length === 'number' && typeof localStorage.key === 'function') {
const prefixes = [
        `${BASE_STORAGE_KEY}_${uidToDelete}`,
        `${AUTO_SNAPSHOT_KEY}_${uidToDelete}`,
        `${CORRUPT_KEY}_${uidToDelete}`,
];
const toRemove = [];
for (let i = 0; i < localStorage.length; i++) {
const k = localStorage.key(i);
        if (k && prefixes.some((p) => k === p || k.startsWith(`${p}__biz_`))) toRemove.push(k);
}
for (const k of toRemove) {
try {
localStorage.removeItem(k);
} catch {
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
function shouldRemindBackup(st = state) {
if (!st || st.automations?.backupReminder === false) return false;
const invCount = (st.documents || []).filter((d) => d.type === 'invoice').length;
if (invCount <= 5) return false;
if (!st.lastBackupAt) return true;
return daysUntil(st.lastBackupAt.slice(0, 10), todayIso()) <= -7;
}
function exportJsonBackup() {
state.lastBackupAt = new Date().toISOString();
  logAudit('Exported Backup', `JSON v2.0 (${state.documents.length} docs, ${state.clients.length} clients)`);
persist();
notify();
const dataJson = JSON.stringify(state);
const integrity = {
algorithm: 'fnv1a-64',
hash: computeIntegrityHash(dataJson),
length: dataJson.length,
};
return JSON.stringify(
{
version: '2.0',
app: APP_CONFIG.brandName,
schemaVersion: 2,
exportedAt: state.lastBackupAt,
counts: {
documents: state.documents.length,
clients: state.clients.length,
suppliers: (state.suppliers || []).length,
catalog: state.catalog.length,
expenses: state.expenses.length,
purchases: (state.purchases || []).length,
},
integrity,
data: state,
},
null,
2,
);
}
function parseBackupJson(jsonText) {
if (typeof jsonText !== 'string' || !jsonText.trim()) {
throw new Error('Backup file is empty.');
}
if (jsonText.length > MAX_BACKUP_BYTES) {
throw new Error('Backup file exceeds the 10 MB safety limit.');
}
let parsed;
try {
parsed = JSON.parse(jsonText);
} catch {
throw new Error('Backup file is not valid JSON. Make sure it was not modified or truncated.');
}
if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
throw new Error('Invalid backup file format. Expected a JSON object.');
}
const rawIncoming = parsed?.data && typeof parsed.data === 'object' && !Array.isArray(parsed.data)
? parsed.data
: parsed?.state && typeof parsed.state === 'object' && !Array.isArray(parsed.state)
? parsed.state
: parsed;
if (!rawIncoming || !Array.isArray(rawIncoming.documents) || !Array.isArray(rawIncoming.clients)) {
throw new Error('Invalid backup file format. Expected BillCraft JSON export containing documents & clients.');
}
let integrityStatus = 'missing';
if (parsed?.integrity?.hash && parsed?.data) {
const actualHash = computeIntegrityHash(JSON.stringify(parsed.data));
integrityStatus = actualHash === parsed.integrity.hash ? 'verified' : 'mismatch';
}
const warnings = [];
if (integrityStatus === 'mismatch') {
warnings.push('Integrity checksum mismatch: this backup file may have been edited or corrupted after export.');
}
const missingDocIds = rawIncoming.documents.filter((d) => !d || !d.id).length;
const missingClientIds = rawIncoming.clients.filter((c) => !c || !c.id).length;
  if (missingDocIds > 0) warnings.push(`${missingDocIds} document(s) missing an ID (new IDs will be assigned safely during merge).`);
  if (missingClientIds > 0) warnings.push(`${missingClientIds} client(s) missing an ID (new IDs will be assigned safely during merge).`);
const normalized = normalizeState(rawIncoming);
normalized.documents = normalized.documents
.filter((d) => d && typeof d === 'object')
.map((d) => (d.id ? d : { ...d, id: uid('doc') }));
normalized.clients = normalized.clients
.filter((c) => c && typeof c === 'object')
.map((c) => (c.id ? c : { ...c, id: uid('cl') }));
return {
version: String(parsed?.version || parsed?.schemaVersion || '1.0'),
exportedAt: parsed?.exportedAt || '',
integrityStatus,
warnings,
data: normalized,
};
}
function mergeById(existing = [], incoming = [], idPrefix = 'rec') {
const map = new Map(existing.filter((it) => it && it.id).map((item) => [item.id, item]));
let added = 0;
let skippedDuplicates = 0;
for (const item of incoming) {
if (!item || typeof item !== 'object') continue;
const itemId = item.id || uid(idPrefix);
if (!map.has(itemId)) {
map.set(itemId, item.id ? item : { ...item, id: itemId });
added++;
} else {
skippedDuplicates++;
}
}
return { merged: [...map.values()], added, skippedDuplicates };
}
function importJsonBackup(jsonText, mode = 'overwrite') {
const parsed = parseBackupJson(jsonText);
if (mode === 'merge') {
let summary = '';
updateState((s) => {
const c = mergeById(s.clients, parsed.data.clients, 'cl');
const sup = mergeById(s.suppliers, parsed.data.suppliers, 'sup');
const cat = mergeById(s.catalog, parsed.data.catalog, 'cat');
const stk = mergeById(s.stockMovements, parsed.data.stockMovements, 'stk');
const docs = mergeById(s.documents, parsed.data.documents, 'doc');
const exp = mergeById(s.expenses, parsed.data.expenses, 'exp');
const pur = mergeById(s.purchases, parsed.data.purchases, 'pur');
const rec = mergeById(s.recurring, parsed.data.recurring, 'rec');
const tm = mergeById(s.timeEntries, parsed.data.timeEntries, 'tm');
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
const dupTotal = docs.skippedDuplicates + c.skippedDuplicates + cat.skippedDuplicates;
      summary = `Merged ${docs.added} docs, ${c.added} clients, ${cat.added} items${dupTotal ? ` (${dupTotal} duplicates skipped)` : ''}.`;
logAudit('Merged Backup', summary);
});
return summary;
}
if ((state.documents?.length || 0) > 0 || (state.clients?.length || 0) > 0) {
saveAutoSnapshot('pre_restore_overwrite');
}
replaceState(parsed.data);
updateState((s) => {
reconcileDocumentSequences(s);
    logAudit('Restored Backup', `Overwrite from v${parsed.version} (${parsed.data.documents.length} docs, integrity: ${parsed.integrityStatus})`);
});
  return `Restored ${parsed.data.documents.length} docs and ${parsed.data.clients.length} clients.`;
}
Object.defineProperty(__exp, "STORAGE_KEY", { get: () => BASE_STORAGE_KEY, enumerable: true });
Object.defineProperty(__exp, "LICENSE_KEY", { get: () => LICENSE_KEY, enumerable: true });
Object.defineProperty(__exp, "subscribeStorageError", { get: () => subscribeStorageError, enumerable: true });
Object.defineProperty(__exp, "computeIntegrityHash", { get: () => computeIntegrityHash, enumerable: true });
Object.defineProperty(__exp, "defaultBusiness", { get: () => defaultBusiness, enumerable: true });
Object.defineProperty(__exp, "defaultAutomations", { get: () => defaultAutomations, enumerable: true });
Object.defineProperty(__exp, "createEmptyState", { get: () => createEmptyState, enumerable: true });
Object.defineProperty(__exp, "listBusinesses", { get: () => listBusinesses, enumerable: true });
Object.defineProperty(__exp, "getActiveBusinessId", { get: () => getActiveBusinessId, enumerable: true });
Object.defineProperty(__exp, "createBusinessWorkspace", { get: () => createBusinessWorkspace, enumerable: true });
Object.defineProperty(__exp, "switchBusinessWorkspace", { get: () => switchBusinessWorkspace, enumerable: true });
Object.defineProperty(__exp, "saveAutoSnapshot", { get: () => saveAutoSnapshot, enumerable: true });
Object.defineProperty(__exp, "getAutoSnapshotMeta", { get: () => getAutoSnapshotMeta, enumerable: true });
Object.defineProperty(__exp, "restoreAutoSnapshot", { get: () => restoreAutoSnapshot, enumerable: true });
Object.defineProperty(__exp, "hasCorruptQuarantine", { get: () => hasCorruptQuarantine, enumerable: true });
Object.defineProperty(__exp, "exportCorruptQuarantine", { get: () => exportCorruptQuarantine, enumerable: true });
Object.defineProperty(__exp, "getStorageUsageInfo", { get: () => getStorageUsageInfo, enumerable: true });
Object.defineProperty(__exp, "setActiveUser", { get: () => setActiveUser, enumerable: true });
Object.defineProperty(__exp, "getState", { get: () => getState, enumerable: true });
Object.defineProperty(__exp, "subscribe", { get: () => subscribe, enumerable: true });
Object.defineProperty(__exp, "logAudit", { get: () => logAudit, enumerable: true });
Object.defineProperty(__exp, "updateState", { get: () => updateState, enumerable: true });
Object.defineProperty(__exp, "replaceState", { get: () => replaceState, enumerable: true });
Object.defineProperty(__exp, "generateNextNumber", { get: () => generateNextNumber, enumerable: true });
Object.defineProperty(__exp, "bumpSequence", { get: () => bumpSequence, enumerable: true });
Object.defineProperty(__exp, "getClientById", { get: () => getClientById, enumerable: true });
Object.defineProperty(__exp, "getSupplierById", { get: () => getSupplierById, enumerable: true });
Object.defineProperty(__exp, "getDocumentById", { get: () => getDocumentById, enumerable: true });
Object.defineProperty(__exp, "countDocsInCurrentMonth", { get: () => countDocsInCurrentMonth, enumerable: true });
Object.defineProperty(__exp, "adjustStock", { get: () => adjustStock, enumerable: true });
Object.defineProperty(__exp, "saveDocument", { get: () => saveDocument, enumerable: true });
Object.defineProperty(__exp, "convertDocToInvoice", { get: () => convertDocToInvoice, enumerable: true });
Object.defineProperty(__exp, "convertQuoteToInvoice", { get: () => convertQuoteToInvoice, enumerable: true });
Object.defineProperty(__exp, "createCreditNoteFromInvoice", { get: () => createCreditNoteFromInvoice, enumerable: true });
Object.defineProperty(__exp, "clearAllData", { get: () => clearAllData, enumerable: true });
Object.defineProperty(__exp, "deleteAllUserData", { get: () => deleteAllUserData, enumerable: true });
Object.defineProperty(__exp, "shouldRemindBackup", { get: () => shouldRemindBackup, enumerable: true });
Object.defineProperty(__exp, "exportJsonBackup", { get: () => exportJsonBackup, enumerable: true });
Object.defineProperty(__exp, "parseBackupJson", { get: () => parseBackupJson, enumerable: true });
Object.defineProperty(__exp, "importJsonBackup", { get: () => importJsonBackup, enumerable: true });
Object.defineProperty(__exp, "DOC_TYPE_META", { get: () => DOC_TYPE_META, enumerable: true });
};
__mods["src/views/landing.js"] = function(__exp, __req) {
const { bindPublicChrome, getStartFreeHref, renderPublicShell } = __req("src/components/public_chrome.js");
const { APP_CONFIG } = __req("src/config/pricing.js");
const { BUSINESS_SCHOOL_ARTICLES } = __req("src/data/articles.js");
const { buildExampleDoc, EXAMPLE_ACTIVITY, EXAMPLE_BUSINESS, EXAMPLE_CASHFLOW_SERIES, EXAMPLE_CLIENT, EXAMPLE_INVENTORY, TEMPLATE_GALLERY_ITEMS } = __req("src/data/sample_preview.js");
const { getLang, t } = __req("src/i18n/messages.js");
const { renderCashflowChart, renderStatusDonut } = __req("src/lib/charts.js");
const { esc, formatMoney } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { buildShareUrl, shareOrCopy } = __req("src/lib/share.js");
const { renderDocumentHtml } = __req("src/lib/templates.js");
let heroTab = 'overview';
let showcaseIdx = 0;
const SHOWCASE_STEPS = [
{
id: 'invoice',
label: 'Create Invoice',
icon: 'fileText',
step: 'Step 01 · Invoicing',
title: 'Generate crisp GST tax invoices in under a minute.',
desc: 'Choose from 6 templates and 3 print sizes (A4, A5 Compact, 80mm Thermal POS). BillCraft calculates CGST + SGST vs IGST, mixed GST slabs, discounts, shipping, round-off, and totals in words automatically.',
bullets: [
'Separate Indian FY numbering series (INV/26-27/001)',
'Tax-inclusive or exclusive pricing per document',
'Optional Reverse Charge (RCM) notice & UPI QR embed',
],
ctaLabel: 'Try Free Invoice Generator',
ctaHref: '#/tools/gst-invoice-generator',
},
{
id: 'quote',
label: 'Generate Quotation',
icon: 'filePlus',
step: 'Step 02 · Proposals',
title: 'Send clear quotations and convert them in one click.',
desc: 'Win projects faster with itemized quotes, validity dates, HSN/SAC codes, and payment terms. When approved, convert any Quote, Proforma, or Delivery Challan straight into a Tax Invoice inside the app.',
bullets: [
'Dedicated QT/ and PI/ FY numbering series',
'Track draft, sent, accepted, and declined statuses',
'Zero re-typing when converting to a Tax Invoice',
],
ctaLabel: 'Try Free Quotation Generator',
ctaHref: '#/tools/quotation-generator',
},
{
id: 'payments',
label: 'Track Payments',
icon: 'creditCard',
step: 'Step 03 · Collections',
title: 'Track partial payments, TDS deductions and bank matches.',
desc: 'Record cash/UPI/NEFT receipts against invoices, separate TDS Receivable (1%, 2%, 5%, 10%) from cash received, share stateless ?pay= links on WhatsApp, and match bank statement CSV deposits.',
bullets: [
'Multi-payment ledger with printable receipts',
'Stateless ?pay= View & Pay links with scannable UPI QR',
'Bank CSV auto-matching (HDFC, ICICI, SBI, Axis, Kotak)',
],
ctaLabel: 'Explore UPI QR Generator',
ctaHref: '#/tools/upi-qr-generator',
},
{
id: 'inventory',
label: 'Manage Inventory',
icon: 'box',
step: 'Step 04 · Stock',
title: 'Keep physical products and services neatly organized.',
desc: 'Add SKUs, purchase prices, tax slabs, and reorder thresholds. BillCraft automatically deducts stock when you create new invoices, flags low-stock items, and keeps a movement history.',
bullets: [
'Separate physical products from non-stock services',
'Low-stock reorder alerts right inside the sidebar',
'Bulk CSV import & export with validation',
],
ctaLabel: 'See All Platform Features',
ctaHref: '#/product',
},
{
id: 'reports',
label: 'View Reports',
icon: 'barChart',
step: 'Step 05 · Insights',
title: 'Understand revenue, profit and GST readiness at a glance.',
desc: 'Review cash vs accrual Profit & Loss, Invoice Aging (0–30 / 31–60 / 60+), Customer Balances, Cashflow Estimates, GSTR-1 JSON exports, and GSTR-3B preparation summaries with purchase ITC.',
bullets: [
'Monthly, quarterly and Indian FY filters',
'GSTR-1 JSON (b2b, b2cs, cdnr, hsn) & CSV registers',
'Deterministic local AI assistant over your live data',
],
ctaLabel: 'Preview Business Snapshot',
ctaHref: '#/snapshot',
},
];
function renderHeroPreviewContent() {
if (heroTab === 'invoices') {
    return `
      <div class="bc-frame-head">
        <div><strong>Invoices &amp; Documents</strong><span>Illustrative example list</span></div>
        <span class="bc-badge bc-badge-paid">4 Active</span>
      </div>
      <div class="bc-frame-activity">
        ${EXAMPLE_ACTIVITY.map(
          (a) => `
<div class="bc-frame-act-row">
<div><strong>${esc(a.number)}</strong><br/><span>${esc(a.client)} · ${esc(a.date)}</span></div>
<div style="text-align:right;">
<strong>${esc(formatMoney(a.amount, 'INR', { compact: true }))}</strong><br/>
<span class="bc-badge bc-badge-${a.status === 'paid' ? 'paid' : a.status === 'overdue' ? 'overdue' : 'neutral'}" style="font-size:10px;padding:2px 6px;">${esc(a.status.toUpperCase())}</span>
</div>
          </div>`,
        ).join('')}
      </div>
      <div class="bc-frame-kpis" style="grid-template-columns:repeat(2,minmax(0,1fr));">
        <div class="bc-frame-kpi"><span>Outstanding</span><strong>₹1,18,590</strong><small class="is-warn">2 unpaid invoices</small></div>
        <div class="bc-frame-kpi"><span>FY Series</span><strong>INV/26-27/</strong><small class="is-up">Auto-numbered</small></div>
      </div>
    `;
}
if (heroTab === 'inventory') {
    return `
      <div class="bc-frame-head">
        <div><strong>Products &amp; Stock</strong><span>Illustrative inventory view</span></div>
        <span class="bc-badge bc-badge-partial">1 Low Stock</span>
      </div>
      <div class="bc-frame-activity">
        ${EXAMPLE_INVENTORY.map(
          (it) => `
<div class="bc-frame-act-row">
<div><strong>${esc(it.name)}</strong><br/><span>${esc(it.sku)} · ${esc(formatMoney(it.rate, 'INR', { compact: true }))}</span></div>
<div style="text-align:right;">
              <strong>${it.stock === null ? '—' : `${it.stock} units`}</strong><br/>
<span class="bc-badge ${it.status === 'Low Stock' ? 'bc-badge-overdue' : it.status === 'Service' ? 'bc-badge-neutral' : 'bc-badge-paid'}" style="font-size:10px;padding:2px 6px;">${esc(it.status)}</span>
</div>
          </div>`,
        ).join('')}
      </div>
    `;
}
if (heroTab === 'reports') {
    return `
      <div class="bc-frame-head">
        <div><strong>Reports &amp; Status</strong><span>Illustrative summary</span></div>
        <span class="bc-badge bc-badge-neutral">FY 2026-27</span>
      </div>
      <div class="bc-frame-chart-card">
        <div class="bc-frame-chart-head"><span>Invoice Status Mix</span><span>Example</span></div>
        ${renderStatusDonut([
          { label: 'Paid', count: 14, color: '#059669' },
          { label: 'Sent', count: 5, color: '#2563eb' },
          { label: 'Overdue', count: 2, color: '#dc2626' },
          { label: 'Draft', count: 3, color: '#94a3b8' },
        ])}
      </div>
    `;
}
  return `
    <div class="bc-frame-head">
      <div><strong>Business Overview</strong><span>Northstar Digital Studio (Example)</span></div>
      <span class="bc-btn bc-btn-primary bc-btn-sm" style="pointer-events:none;font-size:11px;padding:5px 10px;">${icon('plus', 12)} New Invoice</span>
    </div>
    <div class="bc-frame-kpis">
      <div class="bc-frame-kpi"><span>Collected (6 mo)</span><strong>₹9.43L</strong><small class="is-up">Illustrative</small></div>
      <div class="bc-frame-kpi"><span>Pending Dues</span><strong>₹90,270</strong><small class="is-warn">1 sent</small></div>
      <div class="bc-frame-kpi"><span>Overdue</span><strong>₹28,320</strong><small class="is-red">Follow up</small></div>
    </div>
    <div class="bc-frame-chart-card">
      <div class="bc-frame-chart-head"><span>Revenue vs Expenses (INR)</span><span style="color:var(--bc-text-soft);font-weight:500;">Example 6-month view</span></div>
      ${renderCashflowChart(EXAMPLE_CASHFLOW_SERIES, 'INR')}
    </div>
    <div class="bc-frame-activity">
      ${EXAMPLE_ACTIVITY.slice(0, 2)
        .map(
          (a) => `
<div class="bc-frame-act-row">
<div><strong>${esc(a.number)}</strong> · <span>${esc(a.client)}</span></div>
<div style="display:flex;align-items:center;gap:8px;">
<strong>${esc(formatMoney(a.amount, 'INR', { compact: true }))}</strong>
<span class="bc-badge bc-badge-${a.status === 'paid' ? 'paid' : 'neutral'}" style="font-size:10px;padding:2px 6px;">${esc(a.status.toUpperCase())}</span>
</div>
          </div>`,
        )
        .join('')}
    </div>
  `;
}
function renderShowcaseVisual(step) {
if (step.id === 'invoice') {
const doc = buildExampleDoc({ template: 'studio', accentColor: '#2563eb' });
    return `<div class="bc-showcase-doc-wrap">
      <div class="bc-showcase-doc-inner">
        ${renderDocumentHtml(doc, EXAMPLE_CLIENT, EXAMPLE_BUSINESS, { previewMode: true })}
      </div>
    </div>`;
}
if (step.id === 'quote') {
const doc = buildExampleDoc({
type: 'quote',
number: 'QT/26-27/019',
status: 'sent',
template: 'executive',
accentColor: '#0b192c',
terms: 'Quotation valid for 30 days. Convert to Tax Invoice upon approval.',
});
    return `<div class="bc-showcase-doc-wrap">
      <div class="bc-showcase-doc-inner">
        ${renderDocumentHtml(doc, EXAMPLE_CLIENT, EXAMPLE_BUSINESS, { previewMode: true })}
      </div>
    </div>`;
}
if (step.id === 'payments') {
    return `
      <div class="bc-result-box" style="background:var(--bc-surface);">
        <div class="bc-mini-row"><strong>Payment Ledger (Illustrative Example)</strong><span class="bc-badge bc-badge-paid">TDS-Aware</span></div>
        <div class="bc-result-line"><span>Invoice Total (INV/26-27/041)</span><strong>₹44,840.00</strong></div>
        <div class="bc-result-line"><span>Net Cash Received (NEFT / UPI)</span><strong style="color:var(--bc-emerald-text);">₹41,040.00</strong></div>
        <div class="bc-result-line"><span>TDS Receivable (10% · Form 26AS)</span><strong>₹3,800.00</strong></div>
        <div class="bc-result-line"><span>Balance Remaining</span><strong style="color:var(--bc-emerald-text);">₹0.00 (Paid)</strong></div>
        <div class="bc-callout is-emerald" style="margin:8px 0 0;font-size:13px;">
          Bank statement CSV auto-matcher identifies NEFT/UPI deposits by reference number and exact amount.
        </div>
      </div>
    `;
}
if (step.id === 'inventory') {
    return `
      <div class="bc-result-box" style="background:var(--bc-surface);">
        <div class="bc-mini-row"><strong>Live Inventory &amp; Alerts (Example)</strong><span class="bc-badge bc-badge-partial">1 Reorder</span></div>
        ${EXAMPLE_INVENTORY.map(
          (it) => `
<div class="bc-result-line">
<div><strong style="display:block;">${esc(it.name)}</strong><span class="bc-text-xs">${esc(it.sku)} · ${esc(formatMoney(it.rate, 'INR', { compact: true }))}</span></div>
<div style="text-align:right;">
              <strong style="display:block;">${it.stock === null ? 'Unlimited' : `${it.stock} left`}</strong>
<span class="bc-badge ${it.status === 'Low Stock' ? 'bc-badge-overdue' : it.status === 'Service' ? 'bc-badge-neutral' : 'bc-badge-paid'}" style="font-size:10.5px;">${esc(it.status)}</span>
</div>
          </div>`,
        ).join('')}
      </div>
    `;
}
  return `
    <div class="bc-result-box" style="background:var(--bc-surface);">
      <div class="bc-mini-row"><strong>6-Month Cashflow (Illustrative Example)</strong><span class="bc-badge bc-badge-neutral">INR</span></div>
      ${renderCashflowChart(EXAMPLE_CASHFLOW_SERIES, 'INR')}
      <div class="bc-frame-kpis" style="margin-top:8px;">
        <div class="bc-frame-kpi"><span>Net Cash Profit</span><strong>₹6.35L</strong><small class="is-up">Excl. unpaid</small></div>
        <div class="bc-frame-kpi"><span>GSTR-1 Export</span><strong>JSON</strong><small class="is-up">b2b/b2cs/hsn</small></div>
        <div class="bc-frame-kpi"><span>ITC Ready</span><strong>3B Prep</strong><small class="is-up">From purchases</small></div>
      </div>
    </div>
  `;
}
function renderLandingView(state) {
const lang = getLang(state);
const startHref = getStartFreeHref(state);
const activeShowcase = SHOWCASE_STEPS[showcaseIdx] || SHOWCASE_STEPS[0];
const ecoCategories = [
{
title: 'Invoicing & Documents',
icon: 'fileText',
items: ['GST tax invoices', 'Proforma invoices', 'Quotations & estimates', 'Credit & debit notes', 'Delivery challans', 'PDF / A4 / A5 / 80mm print', 'Recurring documents'],
},
{
title: 'Financial Management',
icon: 'wallet',
items: ['Income & operating expenses', 'Profit & loss (cash vs accrual)', 'Cash-flow estimates', 'TDS receivable tracking', 'Multi-payment ledger', 'Outstanding & aging reports'],
},
{
title: 'Inventory',
icon: 'box',
items: ['Physical products vs services', 'SKU, unit & purchase pricing', 'Automatic stock deduction', 'Low-stock reorder alerts', 'Stock movement history', 'Bulk CSV import & export'],
},
{
title: 'Business Management',
icon: 'briefcase',
items: ['Customer CRM & statements', 'Suppliers & purchase bills', 'Multi-business workspaces', 'Live project time tracker', '1-click hours to invoice', 'In-app automation checks'],
},
{
title: 'GST & Reporting',
icon: 'tax',
items: ['Auto CGST/SGST vs IGST', 'Mod-36 GSTIN validation', 'HSN/SAC & mixed slabs', 'GSTR-1 JSON export', 'GSTR-3B prep with ITC', 'Sales & tax CSV registers'],
},
{
title: 'Payments & Privacy',
icon: 'shield',
items: ['Offline scannable UPI QR', 'Stateless ?pay= share links', 'Bank statement CSV matching', 'WhatsApp & email reminders', 'JSON v2.0 backup & restore', 'Optional Firebase Cloud Sync'],
},
];
const featuredTools = [
{ slug: 'gst-calculator', name: 'GST Calculator', desc: 'Compute inclusive or exclusive GST with CGST, SGST, and IGST splits.', icon: 'calculator', tag: 'Popular' },
{ slug: 'gst-invoice-generator', name: 'GST Invoice Generator', desc: 'Build and print a clean GST invoice directly in your browser without signup.', icon: 'fileText', tag: 'No Login' },
{ slug: 'gstin-validator', name: 'GSTIN Validator', desc: 'Check any 15-character GSTIN with official Mod-36 checksum, state and PAN.', icon: 'shield', tag: 'Verified Math' },
{ slug: 'quotation-generator', name: 'Quotation Generator', desc: 'Create itemized client quotes and print professional PDFs in seconds.', icon: 'filePlus', tag: 'Fast' },
{ slug: 'profit-margin-calculator', name: 'Profit Margin Calculator', desc: 'Compare margin, markup percentage, and true profit excluding GST.', icon: 'trendingUp', tag: 'Pricing' },
{ slug: 'upi-qr-generator', name: 'UPI QR Generator', desc: 'Generate offline scannable UPI payment QR codes with optional fixed amounts.', icon: 'qr', tag: 'Offline' },
];
const previewTemplates = TEMPLATE_GALLERY_ITEMS.slice(0, 3);
const previewArticles = BUSINESS_SCHOOL_ARTICLES.slice(0, 3);
const faqs = [
{
q: 'Is BillCraft really free right now?',
a: 'Yes. Every implemented feature is currently 100% free — unlimited invoices, quotes, credit/debit notes, delivery challans, inventory tracking, GSTR-1 JSON export, UPI QR codes, Time Tracker, Bank CSV matching, and zero invoice watermarks.',
},
{
q: 'Do I need to create an account to use the Free Tools?',
a: 'No. All 10 utilities in the Free Tools directory — including the GST Calculator, GSTIN Validator, GST Invoice Generator, Quotation Generator, and UPI QR Generator — work immediately without signing in.',
},
{
q: 'Where is my business data stored?',
a: 'By default, all workspace records stay strictly in your browser localStorage with versioned JSON v2.0 backups (Merge or Overwrite). Signed-in Google or Cloud Email users can also optionally enable Firebase Cloud Firestore sync in Settings.',
},
{
q: 'Does BillCraft directly file GST returns with the government portal?',
a: 'No. BillCraft prepares clean GSTR-1 JSON/CSV exports and GSTR-3B preparation summaries for you or your Chartered Accountant to review and upload using the GST Offline Tool or portal. Direct GSP filing requires a licensed backend.',
},
{
q: 'Can I print receipts for retail counters and standard A4 invoices?',
a: 'Yes. Documents can be formatted in A4 Standard, A5 Compact, and 80mm Thermal POS layouts directly from the builder.',
},
{
q: 'Are there any invoice watermarks?',
a: 'No. Every invoice, quotation, credit note, debit note, and delivery challan prints cleanly with your own business branding and zero BillCraft watermarks.',
},
{
q: 'Where can I get help, report a bug, or share feedback?',
      a: `Email us anytime at ${APP_CONFIG.supportEmail} or open the Contact & Feedback page to prepare a structured bug report or suggestion.`,
},
];
  const body = `
    <!-- Hero Section -->
    <section class="bc-hero-v2">
      <div class="bc-container bc-hero-v2-grid">
        <div class="bc-hero-v2-copy">
          <h1 class="bc-hero-v2-title">${esc(t('hero.title', lang))}</h1>
          <p class="bc-hero-v2-lead">${esc(t('hero.subtitle', lang))}</p>
          <div class="bc-hero-v2-ctas">
            <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-xl">${esc(t('hero.ctaPrimary', lang))} ${icon('arrowRight', 16)}</a>
            <a href="#features" data-scroll-to="features" class="bc-btn bc-btn-secondary bc-btn-xl">${esc(t('hero.ctaSecondary', lang))}</a>
          </div>
          <div class="bc-hero-trust-row">
            <span>${icon('checkCircle', 15)} ${esc(t('hero.trust1', lang))}</span>
            <span>${icon('checkCircle', 15)} ${esc(t('hero.trust2', lang))}</span>
            <span>${icon('shield', 15)} ${esc(t('hero.trust3', lang))}</span>
          </div>
        </div>

        <div class="bc-app-frame-wrap">
          <div class="bc-app-frame" role="region" aria-label="Interactive BillCraft Application Preview">
            <div class="bc-app-frame-bar">
              <span class="bc-frame-dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="bc-frame-url">billcraft / #/${esc(heroTab === 'overview' ? 'dashboard' : heroTab)}</span>
              <span class="bc-frame-tag">Example preview</span>
            </div>
            <div class="bc-frame-shell">
              <div class="bc-frame-rail">
                <div class="bc-frame-rail-brand">${icon('logo', 20)} <span>Bill<span class="bc-wm-craft">Craft</span></span></div>
                <button type="button" class="bc-frame-nav-btn ${heroTab === 'overview' ? 'is-active' : ''}" data-hero-tab="overview">${icon('dashboard', 13)} Dashboard</button>
                <button type="button" class="bc-frame-nav-btn ${heroTab === 'invoices' ? 'is-active' : ''}" data-hero-tab="invoices">${icon('fileText', 13)} Invoices</button>
                <button type="button" class="bc-frame-nav-btn ${heroTab === 'inventory' ? 'is-active' : ''}" data-hero-tab="inventory">${icon('box', 13)} Inventory</button>
                <button type="button" class="bc-frame-nav-btn ${heroTab === 'reports' ? 'is-active' : ''}" data-hero-tab="reports">${icon('barChart', 13)} Reports</button>
              </div>
              <div class="bc-frame-body" id="hero-preview-body">
                ${renderHeroPreviewContent()}
              </div>
            </div>
          </div>
          <div class="bc-frame-caption">Interactive preview using clearly labeled illustrative example data.</div>
        </div>
      </div>
    </section>

    <!-- Who It's For & How To Start -->
    <section class="bc-sec" style="padding-top:52px;padding-bottom:52px;">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal" style="margin-bottom:28px;">
          <span class="bc-sec-kicker">Who BillCraft Is For</span>
          <h2>Simple billing and business clarity — built for everyday work</h2>
          <p>Start with free no-login tools right away, or set up your private workspace in about a minute.</p>
        </div>
        <div class="bc-who-grid">
          <article class="bc-who-card bc-reveal">
            <span class="bc-benefit-icon">${icon('user', 19)}</span>
            <h3>Freelancers &amp; Consultants</h3>
            <p>Send GST or USD/EUR invoices, track billable hours, log TDS deductions, and share UPI QR links.</p>
          </article>
          <article class="bc-who-card bc-reveal bc-reveal-delay-1">
            <span class="bc-benefit-icon is-emerald">${icon('store', 19)}</span>
            <h3>Retail Shops &amp; Traders</h3>
            <p>Print A4, A5, or 80mm thermal receipts, handle tax-inclusive MRP billing, and monitor low stock.</p>
          </article>
          <article class="bc-who-card bc-reveal bc-reveal-delay-2">
            <span class="bc-benefit-icon is-amber">${icon('briefcase', 19)}</span>
            <h3>Agencies &amp; Studios</h3>
            <p>Manage quotations, recurring retainers, customer statements, bank CSV matching, and P&amp;L.</p>
          </article>
          <article class="bc-who-card bc-reveal bc-reveal-delay-3">
            <span class="bc-benefit-icon is-navy">${icon('tax', 19)}</span>
            <h3>Small Businesses (India GST)</h3>
            <p>Auto CGST/SGST vs IGST, Mod-36 GSTIN checks, HSN/SAC codes, and GSTR-1 JSON preparation.</p>
          </article>
        </div>

        <div class="bc-steps-grid">
          <div class="bc-step-card bc-reveal">
            <span class="bc-step-num">1</span>
            <div>
              <h3>Try a tool or create a free profile</h3>
              <p>Use 10 calculators and generators with zero signup, or sign in to save clients and invoices.</p>
            </div>
          </div>
          <div class="bc-step-card bc-reveal bc-reveal-delay-1">
            <span class="bc-step-num">2</span>
            <div>
              <h3>Add business &amp; GST details</h3>
              <p>Complete the 60-second setup for state code, FY numbering series, logo, and UPI ID.</p>
            </div>
          </div>
          <div class="bc-step-card bc-reveal bc-reveal-delay-2">
            <span class="bc-step-num">3</span>
            <div>
              <h3>Download clean PDFs &amp; track dues</h3>
              <p>Export watermark-free PDFs, share payment reminders, and back up your data anytime.</p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Interactive Product Showcase -->
    <section id="showcase" class="bc-sec bc-sec-alt">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Interactive Walkthrough</span>
          <h2>See how BillCraft handles your daily business workflow</h2>
          <p>Explore all five core workflows below — no account required. Every preview renders using BillCraft’s actual document and chart engine.</p>
        </div>

        <div class="bc-showcase-tabs" role="tablist" aria-label="Product workflow demonstrations">
          ${SHOWCASE_STEPS.map(
            (st, idx) => `
<button type="button" role="tab" aria-selected="${idx === showcaseIdx}" class="bc-showcase-tab ${idx === showcaseIdx ? 'is-active' : ''}" data-showcase-idx="${idx}">
${icon(st.icon, 15)}
<span>${idx + 1}. ${esc(st.label)}</span>
            </button>`,
          ).join('')}
        </div>

        <div class="bc-showcase-stage" id="showcase-stage" role="tabpanel">
          <div class="bc-showcase-info">
            <div class="bc-showcase-step">${esc(activeShowcase.step)}</div>
            <h3>${esc(activeShowcase.title)}</h3>
            <p>${esc(activeShowcase.desc)}</p>
            <ul class="bc-check-list">
              ${activeShowcase.bullets.map((b) => `<li>${icon('checkCircle', 16)} <span>${esc(b)}</span></li>`).join('')}
            </ul>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <a href="${activeShowcase.ctaHref}" class="bc-btn bc-btn-primary">${esc(activeShowcase.ctaLabel)} ${icon('arrowRight', 15)}</a>
              <a href="${startHref}" class="bc-btn bc-btn-secondary">Open Full App</a>
            </div>
          </div>
          <div class="bc-showcase-preview">
            ${renderShowcaseVisual(activeShowcase)}
          </div>
        </div>
      </div>
    </section>

    <!-- Four Major Benefits -->
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Built on Simplicity, Freedom &amp; Trust</span>
          <h2>Focused on what actually helps small businesses run smoothly</h2>
          <p>BillCraft replaces scattered spreadsheets, messy Word templates, and clunky billing tools with one calm, fast workspace.</p>
        </div>

        <div class="bc-benefits-grid">
          <article class="bc-benefit-card bc-reveal">
            <span class="bc-benefit-icon">${icon('fileText', 22)}</span>
            <h3>Professional invoicing</h3>
            <p>Issue clean, watermark-free GST invoices, proformas, quotations, credit/debit notes, and delivery challans in A4, A5 Compact, or 80mm Thermal POS formats.</p>
            <div class="bc-benefit-visual">
              <div class="bc-mini-row"><span>Format options</span><strong>A4 · A5 · 80mm POS</strong></div>
              <div class="bc-mini-row"><span>Watermark policy</span><strong style="color:var(--bc-emerald-text);">Zero watermarks</strong></div>
            </div>
          </article>

          <article class="bc-benefit-card bc-reveal bc-reveal-delay-1">
            <span class="bc-benefit-icon is-emerald">${icon('barChart', 22)}</span>
            <h3>Complete business visibility</h3>
            <p>See collected cash, overdue invoices, expenses, customer balances, inventory alerts, and net profit in one clear dashboard without exporting ten files.</p>
            <div class="bc-benefit-visual">
              <div class="bc-mini-row"><span>Reports included</span><strong>P&amp;L · Aging · Cashflow</strong></div>
              <div class="bc-mini-row"><span>Tax preparation</span><strong>GSTR-1 JSON &amp; 3B Prep</strong></div>
            </div>
          </article>

          <article class="bc-benefit-card bc-reveal bc-reveal-delay-2">
            <span class="bc-benefit-icon is-amber">${icon('wallet', 22)}</span>
            <h3>Simplified financial management</h3>
            <p>Track partial payments, TDS deductions, supplier purchase bills for ITC, recurring retainers, billable hours, and bank statement CSV matching side by side.</p>
            <div class="bc-benefit-visual">
              <div class="bc-mini-row"><span>Supported currencies</span><strong>INR · USD · EUR · GBP · AUD · CAD</strong></div>
              <div class="bc-mini-row"><span>Payment links</span><strong>UPI QR &amp; ?pay= links</strong></div>
            </div>
          </article>

          <article class="bc-benefit-card bc-reveal bc-reveal-delay-3">
            <span class="bc-benefit-icon is-navy">${icon('lock', 22)}</span>
            <h3>Privacy-conscious business records</h3>
            <p>Data stays in your browser by default with versioned JSON v2.0 backups (Merge or Overwrite). Cross-device Cloud Sync is strictly opt-in for signed-in users.</p>
            <div class="bc-benefit-visual">
              <div class="bc-mini-row"><span>Default storage</span><strong>Browser localStorage</strong></div>
              <div class="bc-mini-row"><span>Portability</span><strong>Full JSON &amp; CSV exports</strong></div>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Feature Ecosystem -->
    <section id="features" class="bc-sec bc-sec-alt">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Feature Ecosystem</span>
          <h2>Every module in BillCraft is built and working today</h2>
          <p>No vaporware, no "coming soon" claims. Everything listed below runs directly in your BillCraft workspace.</p>
        </div>
        <div class="bc-eco-grid">
          ${ecoCategories
            .map(
              (cat, i) => `
<div class="bc-eco-card bc-reveal bc-reveal-delay-${(i % 3) + 1}">
<div class="bc-eco-card-head">
<span class="bc-eco-icon">${icon(cat.icon, 19)}</span>
<h3>${esc(cat.title)}</h3>
</div>
<ul class="bc-eco-list">
                  ${cat.items.map((item) => `<li>${icon('check', 14)} <span>${esc(item)}</span></li>`).join('')}
</ul>
              </div>`,
            )
            .join('')}
        </div>
        <div style="text-align:center;margin-top:34px;">
          <a href="#/product" class="bc-btn bc-btn-secondary bc-btn-lg">Explore Full Product Breakdown ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- Free Tools Spotlight -->
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Free Browser Utilities</span>
          <h2>Start solving a business task right now — no signup needed</h2>
          <p>Use our fast, standalone GST, invoicing, QR, and profit calculators directly in your browser. Zero ads, zero paywalls.</p>
        </div>
        <div class="bc-tools-grid">
          ${featuredTools
            .map(
              (tool, i) => `
<a href="#/tools/${tool.slug}" class="bc-tool-card bc-reveal bc-reveal-delay-${(i % 3) + 1}">
<div class="bc-tool-card-top">
<span class="bc-tool-icon">${icon(tool.icon, 20)}</span>
<span class="bc-tool-tag">${esc(tool.tag)}</span>
</div>
<h3>${esc(tool.name)}</h3>
<p>${esc(tool.desc)}</p>
<span class="bc-tool-cta">Open tool ${icon('arrowRight', 14)}</span>
              </a>`,
            )
            .join('')}
        </div>
        <div style="text-align:center;margin-top:32px;">
          <a href="#/tools" class="bc-btn bc-btn-navy bc-btn-lg">Browse All 10 Free Tools ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- Template Gallery Preview -->
    <section class="bc-sec bc-sec-alt">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Invoice Template Gallery</span>
          <h2>Clean, print-ready designs built for real Indian businesses</h2>
          <p>Preview minimal, professional, GST boxed, freelancer, agency, retail 80mm thermal, and service invoice layouts — then launch straight into the builder.</p>
        </div>
        <div class="bc-tpl-grid">
          ${previewTemplates
            .map((tpl) => {
              const doc = buildExampleDoc({ template: tpl.templateId, accentColor: tpl.accent, printFormat: tpl.format });
              return `
<article class="bc-tpl-card bc-reveal">
<div class="bc-tpl-stage">
<div class="bc-tpl-scaler">
${renderDocumentHtml(doc, EXAMPLE_CLIENT, { ...EXAMPLE_BUSINESS, accentColor: tpl.accent, template: tpl.templateId }, { previewMode: true })}
</div>
</div>
<div class="bc-tpl-meta">
<div class="bc-tpl-meta-head">
<h3>${esc(tpl.name)}</h3>
<span class="bc-badge bc-badge-neutral">${esc(tpl.badge)}</span>
</div>
<p>${esc(tpl.desc)}</p>
<div class="bc-tpl-actions">
<a href="#/templates" class="bc-btn bc-btn-secondary bc-btn-sm" style="flex:1;">Preview</a>
<a href="#/builder?type=invoice&template=${encodeURIComponent(tpl.templateId)}&accent=${encodeURIComponent(tpl.accent)}&format=${encodeURIComponent(tpl.format)}" class="bc-btn bc-btn-primary bc-btn-sm" style="flex:1;">Use Template</a>
</div>
</div>
                </article>`;
            })
            .join('')}
        </div>
        <div style="text-align:center;margin-top:32px;">
          <a href="#/templates" class="bc-btn bc-btn-secondary bc-btn-lg">Compare All 6 Templates (7 Presets) ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- Privacy & Trust Section -->
    <section class="bc-sec bc-sec-navy">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Privacy &amp; Data Ownership</span>
          <h2>${esc(t('privacy.title', lang))}</h2>
          <p>We explain honestly where your records live, which optional external services exist, and how you keep full portability at all times.</p>
        </div>
        <div class="bc-privacy-grid">
          <div class="bc-privacy-card bc-reveal">
            <span class="bc-icon-wrap">${icon('database', 19)}</span>
            <h3>Local-First Storage</h3>
            <p>Your invoices, clients, inventory, and expenses are stored inside your browser’s <code>localStorage</code> by default — never sold or shared with advertisers.</p>
          </div>
          <div class="bc-privacy-card bc-reveal bc-reveal-delay-1">
            <span class="bc-icon-wrap">${icon('globe', 19)}</span>
            <h3>Optional Cloud Sync</h3>
            <p>Signed-in Google or Cloud Email accounts may optionally turn on Firebase Firestore sync in Settings to carry workspaces across devices.</p>
          </div>
          <div class="bc-privacy-card bc-reveal bc-reveal-delay-2">
            <span class="bc-icon-wrap">${icon('download', 19)}</span>
            <h3>Backup &amp; Portability</h3>
            <p>Export versioned JSON v2.0 backups (Merge or Overwrite restore), GSTR-1 JSON, and CSV registers anytime with zero lock-in.</p>
          </div>
        </div>
        <div style="text-align:center;margin-top:30px;">
          <a href="#/privacy" class="bc-btn bc-btn-light bc-btn-lg">Read Full Privacy Architecture ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- Business School Preview -->
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">BillCraft Business School</span>
          <h2>Practical guides for Indian business owners &amp; freelancers</h2>
          <p>Clear, jargon-free articles on GST basics, invoice preparation, payment habits, pricing margins, and inventory control.</p>
        </div>
        <div class="bc-articles-grid">
          ${previewArticles
            .map(
              (a, i) => `
<a href="#/learn/${a.slug}" class="bc-article-card bc-reveal bc-reveal-delay-${i + 1}">
<span class="bc-article-cat">${esc(a.category)}</span>
<h3>${esc(a.title)}</h3>
<p>${esc(a.summary)}</p>
<div class="bc-article-meta">
<span>${esc(a.readTime)}</span>
<span style="color:var(--bc-primary-text);font-weight:600;">Read guide →</span>
</div>
              </a>`,
            )
            .join('')}
        </div>
        <div style="text-align:center;margin-top:32px;">
          <a href="#/learn" class="bc-btn bc-btn-secondary bc-btn-lg">Visit Business School ${icon('arrowRight', 15)}</a>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="bc-sec bc-sec-alt">
      <div class="bc-container bc-faq-wrap">
        <div class="bc-sec-head bc-reveal">
          <span class="bc-sec-kicker">Questions</span>
          <h2>Clear, honest answers</h2>
        </div>
        <div class="bc-faq-list">
          ${faqs.map((f) => `<details class="bc-faq-item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}
        </div>
        <div class="bc-share-strip bc-reveal">
          <div>
            <h3>Need help or know someone who needs free GST billing?</h3>
            <p>Reach us directly at <a href="mailto:${esc(APP_CONFIG.supportEmail)}"><strong>${esc(APP_CONFIG.supportEmail)}</strong></a> or share BillCraft with a fellow business owner.</p>
          </div>
          <div class="bc-share-strip-actions">
            <a href="#/contact" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('mail', 14)} Contact &amp; Feedback</a>
            <button type="button" class="bc-btn bc-btn-primary bc-btn-sm" id="landing-share-btn">${icon('share', 14)} Share BillCraft</button>
          </div>
        </div>
      </div>
    </section>

    <!-- Final Conversion Band -->
    <section class="bc-sec">
      <div class="bc-container">
        <div class="bc-cta-band bc-reveal">
          <h2>${esc(t('final.title', lang))}</h2>
          <p>${esc(t('final.subtitle', lang))}</p>
          <div class="bc-cta-band-actions">
            <a href="${startHref}" class="bc-btn bc-btn-light bc-btn-xl">${esc(t('final.cta', lang))} ${icon('arrowRight', 16)}</a>
            <a href="#/tools" class="bc-btn bc-btn-secondary bc-btn-xl" style="background:rgba(255,255,255,0.1);color:#fff;border-color:rgba(255,255,255,0.28);">Explore Free Tools</a>
          </div>
        </div>
      </div>
    </section>
  `;
return renderPublicShell({ state, activePath: '/', contentHtml: body });
}
function bindLandingEvents(root, ctx) {
bindPublicChrome(root, ctx);
root.querySelector('#landing-share-btn')?.addEventListener('click', () => {
shareOrCopy({
url: buildShareUrl({ path: '' }),
title: 'BillCraft — Free GST Invoicing & Business Tools',
text: 'Create free, watermark-free GST invoices, quotes, UPI QR codes & reports in your browser.',
toast: ctx.toast,
target: 'landing_page',
});
});
root.querySelectorAll('[data-hero-tab]').forEach((btn) => {
btn.addEventListener('click', () => {
heroTab = btn.dataset.heroTab;
root.querySelectorAll('[data-hero-tab]').forEach((b) => b.classList.toggle('is-active', b.dataset.heroTab === heroTab));
const body = root.querySelector('#hero-preview-body');
if (body) body.innerHTML = renderHeroPreviewContent();
const urlSpan = root.querySelector('.bc-frame-url');
      if (urlSpan) urlSpan.textContent = `billcraft / #/${heroTab === 'overview' ? 'dashboard' : heroTab}`;
});
});
root.querySelectorAll('[data-showcase-idx]').forEach((btn) => {
btn.addEventListener('click', () => {
showcaseIdx = Number(btn.dataset.showcaseIdx);
const step = SHOWCASE_STEPS[showcaseIdx];
root.querySelectorAll('[data-showcase-idx]').forEach((b, i) => {
b.classList.toggle('is-active', i === showcaseIdx);
b.setAttribute('aria-selected', String(i === showcaseIdx));
});
const stage = root.querySelector('#showcase-stage');
if (stage && step) {
const startHref = getStartFreeHref(ctx.getState());
stage.style.animation = 'none';
void stage.offsetWidth;
stage.style.animation = '';
        stage.innerHTML = `
          <div class="bc-showcase-info">
            <div class="bc-showcase-step">${esc(step.step)}</div>
            <h3>${esc(step.title)}</h3>
            <p>${esc(step.desc)}</p>
            <ul class="bc-check-list">
              ${step.bullets.map((b) => `<li>${icon('checkCircle', 16)} <span>${esc(b)}</span></li>`).join('')}
            </ul>
            <div style="display:flex;flex-wrap:wrap;gap:10px;">
              <a href="${step.ctaHref}" class="bc-btn bc-btn-primary">${esc(step.ctaLabel)} ${icon('arrowRight', 15)}</a>
              <a href="${startHref}" class="bc-btn bc-btn-secondary">Open Full App</a>
            </div>
          </div>
          <div class="bc-showcase-preview">${renderShowcaseVisual(step)}</div>
        `;
}
});
});
}
Object.defineProperty(__exp, "renderLandingView", { get: () => renderLandingView, enumerable: true });
Object.defineProperty(__exp, "bindLandingEvents", { get: () => bindLandingEvents, enumerable: true });
};
__mods["src/components/public_chrome.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { getLang, SUPPORTED_LANGS, t } = __req("src/i18n/messages.js");
const { getCurrentUser } = __req("src/lib/auth.js");
const { esc } = __req("src/lib/format.js");
const { icon } = __req("src/lib/icons.js");
const { bindNavScrollElevation, initScrollReveals } = __req("src/components/motion.js");
function getAppBasePath() {
if (typeof window === 'undefined') return '';
const p = window.location.pathname || '/';
if (p === '/BillCraft' || p.startsWith('/BillCraft/')) return '/BillCraft/';
if (window.location.protocol === 'file:') return '';
return '/';
}
function appHashHref(hashRoute) {
  const clean = String(hashRoute || '#/').startsWith('#') ? String(hashRoute) : `#${hashRoute}`;
const base = getAppBasePath();
  return `${base}${clean}`;
}
function normalizeShellHashLinks(html) {
const base = getAppBasePath();
if (!base) return html;
  return html.replace(/href="#\/([^"]*)"/g, (_, rest) => `href="${base}#/${rest}"`);
}
function getStartFreeHref(state) {
const user = getCurrentUser();
if (!user) return '#/auth?next=/setup';
return state?.onboardingComplete ? '#/builder?type=invoice' : '#/setup';
}
function renderPublicShell({ state, activePath = '/', contentHtml = '' }) {
const user = getCurrentUser();
const isDark = state?.ui?.theme === 'dark';
const lang = getLang(state);
const startHref = getStartFreeHref(state);
const isActive = (p) => (activePath === p || (p !== '/' && activePath.startsWith(p)) ? 'is-active' : '');
  return normalizeShellHashLinks(`
    <div class="bc-site">
      <a href="#bc-main-content" class="bc-skip-link">Skip to main content</a>

      <header class="bc-nav bc-no-print" role="banner">
        <div class="bc-container bc-nav-inner">
          <div class="bc-nav-left">
            <a href="#/" class="bc-brand">
              <span class="bc-nav-brand-icon">${icon('logo', 34)}</span>
              <span class="bc-brand-wordmark">
                <strong>Bill<span class="bc-wm-craft">Craft</span></strong>
                <small>${esc(t('brand.tagline', lang))}</small>
              </span>
            </a>

            <nav class="bc-nav-menu" aria-label="Primary Navigation">
              <!-- Product Dropdown -->
              <div class="bc-nav-item-dd" data-dd="product">
                <button type="button" class="bc-nav-trigger ${isActive('/product')}" aria-expanded="false" aria-haspopup="true">
                  <span>${esc(t('nav.product', lang))}</span>
                  ${icon('chevronDown', 14, 'bc-nav-caret')}
                </button>
                <div class="bc-nav-dropdown is-wide">
                  <a href="#/product" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('layers', 17)}</span>
                    <span class="bc-dd-copy"><strong>Platform Overview</strong><span>See every workspace module built into BillCraft</span></span>
                  </a>
                  <a href="#/product" class="bc-dd-item">
                    <span class="bc-dd-icon is-emerald">${icon('fileText', 17)}</span>
                    <span class="bc-dd-copy"><strong>GST Invoicing &amp; Docs</strong><span>Invoices, Proformas, Quotes, Credit/Debit Notes &amp; Challans</span></span>
                  </a>
                  <a href="#/product" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('box', 17)}</span>
                    <span class="bc-dd-copy"><strong>Inventory &amp; Stock</strong><span>Auto-deduction, low-stock alerts, SKUs &amp; CSV import</span></span>
                  </a>
                  <a href="#/product" class="bc-dd-item">
                    <span class="bc-dd-icon is-amber">${icon('tax', 17)}</span>
                    <span class="bc-dd-copy"><strong>GST &amp; Financial Reports</strong><span>GSTR-1 JSON, GSTR-3B prep, P&amp;L, Aging &amp; ITC tracking</span></span>
                  </a>
                  <div class="bc-dd-footer">
                    <span>Core features are 100% free with zero watermarks.</span>
                    <a href="#/snapshot">Business Snapshot ${icon('arrowRight', 13)}</a>
                  </div>
                </div>
              </div>

              <!-- Free Tools Dropdown -->
              <div class="bc-nav-item-dd" data-dd="tools">
                <button type="button" class="bc-nav-trigger ${isActive('/tools')}" aria-expanded="false" aria-haspopup="true">
                  <span>${esc(t('nav.tools', lang))}</span>
                  ${icon('chevronDown', 14, 'bc-nav-caret')}
                </button>
                <div class="bc-nav-dropdown is-wide">
                  <a href="#/tools/gst-calculator" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('calculator', 17)}</span>
                    <span class="bc-dd-copy"><strong>GST Calculator</strong><span>Inclusive &amp; exclusive CGST, SGST, IGST math</span></span>
                  </a>
                  <a href="#/tools/gst-invoice-generator" class="bc-dd-item">
                    <span class="bc-dd-icon is-emerald">${icon('fileText', 17)}</span>
                    <span class="bc-dd-copy"><strong>GST Invoice Generator</strong><span>Create &amp; print clean tax invoices without signup</span></span>
                  </a>
                  <a href="#/tools/gstin-validator" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('shield', 17)}</span>
                    <span class="bc-dd-copy"><strong>GSTIN Validator</strong><span>Official Mod-36 checksum, state &amp; PAN check</span></span>
                  </a>
                  <a href="#/tools/quotation-generator" class="bc-dd-item">
                    <span class="bc-dd-icon is-amber">${icon('filePlus', 17)}</span>
                    <span class="bc-dd-copy"><strong>Quotation Generator</strong><span>Build crisp client quotes &amp; estimates fast</span></span>
                  </a>
                  <a href="#/tools/upi-qr-generator" class="bc-dd-item">
                    <span class="bc-dd-icon is-emerald">${icon('qr', 17)}</span>
                    <span class="bc-dd-copy"><strong>UPI QR Generator</strong><span>Generate offline scannable payment QR codes</span></span>
                  </a>
                  <a href="#/tools/hsn-sac-lookup" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('search', 17)}</span>
                    <span class="bc-dd-copy"><strong>HSN / SAC Lookup</strong><span>Search common Indian goods &amp; services codes</span></span>
                  </a>
                  <div class="bc-dd-footer">
                    <span>10 free browser-based business utilities</span>
                    <a href="#/tools">View All Free Tools ${icon('arrowRight', 13)}</a>
                  </div>
                </div>
              </div>

              <a href="#/templates" class="bc-nav-link ${isActive('/templates')}">${esc(t('nav.templates', lang))}</a>

              <!-- Solutions Dropdown -->
              <div class="bc-nav-item-dd" data-dd="solutions">
                <button type="button" class="bc-nav-trigger ${isActive('/solutions')}" aria-expanded="false" aria-haspopup="true">
                  <span>${esc(t('nav.solutions', lang))}</span>
                  ${icon('chevronDown', 14, 'bc-nav-caret')}
                </button>
                <div class="bc-nav-dropdown" role="menu">
                  <a href="#/solutions" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('user', 17)}</span>
                    <span class="bc-dd-copy"><strong>Freelancers &amp; Creators</strong><span>Quotes, time tracking, GST &amp; USD export bills</span></span>
                  </a>
                  <a href="#/solutions" class="bc-dd-item">
                    <span class="bc-dd-icon is-emerald">${icon('store', 17)}</span>
                    <span class="bc-dd-copy"><strong>Retail &amp; Distributors</strong><span>80mm thermal POS, inventory &amp; supplier ITC</span></span>
                  </a>
                  <a href="#/solutions" class="bc-dd-item">
                    <span class="bc-dd-icon is-amber">${icon('briefcase', 17)}</span>
                    <span class="bc-dd-copy"><strong>Agencies &amp; Studios</strong><span>Retainers, multi-business &amp; profit reports</span></span>
                  </a>
                </div>
              </div>

              <!-- Resources Dropdown -->
              <div class="bc-nav-item-dd" data-dd="resources">
                <button type="button" class="bc-nav-trigger ${isActive('/learn') || isActive('/privacy') || isActive('/contact') || isActive('/partners')}" aria-expanded="false" aria-haspopup="true">
                  <span>${esc(t('nav.resources', lang))}</span>
                  ${icon('chevronDown', 14, 'bc-nav-caret')}
                </button>
                <div class="bc-nav-dropdown" role="menu">
                  <a href="#/learn" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('book', 17)}</span>
                    <span class="bc-dd-copy"><strong>BillCraft Business School</strong><span>Practical guides on GST, invoicing &amp; profits</span></span>
                  </a>
                  <a href="#/privacy" class="bc-dd-item">
                    <span class="bc-dd-icon is-emerald">${icon('lock', 17)}</span>
                    <span class="bc-dd-copy"><strong>Privacy &amp; Data Ownership</strong><span>How local storage, sync &amp; backups work</span></span>
                  </a>
                  <a href="#/referral" class="bc-dd-item">
                    <span class="bc-dd-icon is-amber">${icon('gift', 17)}</span>
                    <span class="bc-dd-copy"><strong>Share BillCraft</strong><span>Invite fellow business owners &amp; program info</span></span>
                  </a>
                  <a href="#/partners" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('briefcase', 17)}</span>
                    <span class="bc-dd-copy"><strong>Partners (CAs &amp; Incubators)</strong><span>Evaluation kit, sample workflows &amp; PDF deck</span></span>
                  </a>
                  <a href="#/contact" class="bc-dd-item">
                    <span class="bc-dd-icon">${icon('mail', 17)}</span>
                    <span class="bc-dd-copy"><strong>Contact &amp; Feedback</strong><span>Email support, report bugs &amp; share suggestions</span></span>
                  </a>
                </div>
              </div>

              <a href="#/about" class="bc-nav-link ${isActive('/about')}">${esc(t('nav.about', lang))}</a>
              <a href="#/contact" class="bc-nav-link ${isActive('/contact')}">${esc(t('nav.contact', lang))}</a>
            </nav>
          </div>

          <div class="bc-nav-actions">
            <button type="button" class="bc-nav-util-btn" id="pub-theme-btn" aria-label="Toggle ${isDark ? 'light' : 'dark'} theme" title="Toggle ${isDark ? 'light' : 'dark'} theme">
              ${icon(isDark ? 'sun' : 'moon', 16)}
            </button>
            <a href="${user ? '#/dashboard' : '#/auth?next=/dashboard'}" class="bc-btn bc-btn-ghost bc-nav-hide-mobile">
              ${esc(user ? t('nav.dashboard', lang) : t('nav.signIn', lang))}
            </a>
            <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-sm bc-nav-hide-mobile">
              ${esc(t('nav.startFree', lang))}
              ${icon('arrowRight', 14)}
            </a>
            <button type="button" class="bc-nav-util-btn bc-mobile-drawer-btn" id="pub-drawer-open" aria-label="Open navigation menu" aria-expanded="false" aria-controls="pub-mobile-drawer">
              ${icon('menu', 19)}
            </button>
          </div>
        </div>
      </header>

      <!-- Mobile Navigation Drawer -->
      <div class="bc-drawer-backdrop bc-no-print" id="pub-drawer-backdrop"></div>
      <aside class="bc-drawer bc-no-print" id="pub-mobile-drawer" role="dialog" aria-modal="true" aria-label="Site Navigation" aria-hidden="true" inert>
        <div class="bc-drawer-head">
          <a href="#/" class="bc-brand" data-drawer-close>
            <span class="bc-nav-brand-icon">${icon('logo', 30)}</span>
            <strong>Bill<span class="bc-wm-craft">Craft</span></strong>
          </a>
          <button type="button" class="bc-nav-util-btn" id="pub-drawer-close" aria-label="Close navigation menu">
            ${icon('x', 18)}
          </button>
        </div>
        <div class="bc-drawer-body">
          <div class="bc-drawer-group">
            <div class="bc-drawer-group-title">Platform</div>
            <a href="#/" class="bc-drawer-link" data-drawer-close>${icon('dashboard', 17)} Home</a>
            <a href="#/product" class="bc-drawer-link" data-drawer-close>${icon('layers', 17)} Product Features</a>
            <a href="#/templates" class="bc-drawer-link" data-drawer-close>${icon('layout', 17)} Invoice Templates</a>
            <a href="#/solutions" class="bc-drawer-link" data-drawer-close>${icon('briefcase', 17)} Business Solutions</a>
            <a href="#/snapshot" class="bc-drawer-link" data-drawer-close>${icon('barChart', 17)} Business Snapshot</a>
          </div>
          <div class="bc-drawer-group">
            <div class="bc-drawer-group-title">Popular Free Tools</div>
            <a href="#/tools" class="bc-drawer-link" data-drawer-close>${icon('calculator', 17)} All 10 Free Tools</a>
            <a href="#/tools/gst-calculator" class="bc-drawer-link" data-drawer-close>${icon('tax', 17)} GST Calculator</a>
            <a href="#/tools/gst-invoice-generator" class="bc-drawer-link" data-drawer-close>${icon('fileText', 17)} GST Invoice Generator</a>
            <a href="#/tools/gstin-validator" class="bc-drawer-link" data-drawer-close>${icon('shield', 17)} GSTIN Validator</a>
            <a href="#/tools/upi-qr-generator" class="bc-drawer-link" data-drawer-close>${icon('qr', 17)} UPI QR Generator</a>
          </div>
          <div class="bc-drawer-group">
            <div class="bc-drawer-group-title">Resources &amp; Trust</div>
            <a href="#/learn" class="bc-drawer-link" data-drawer-close>${icon('book', 17)} Business School</a>
            <a href="#/privacy" class="bc-drawer-link" data-drawer-close>${icon('lock', 17)} Privacy &amp; Data</a>
            <a href="#/terms" class="bc-drawer-link" data-drawer-close>${icon('fileText', 17)} Terms of Service</a>
            <a href="#/about" class="bc-drawer-link" data-drawer-close>${icon('globe', 17)} About BillCraft</a>
            <a href="#/partners" class="bc-drawer-link" data-drawer-close>${icon('briefcase', 17)} Partners (CAs &amp; Incubators)</a>
            <a href="#/contact" class="bc-drawer-link" data-drawer-close>${icon('mail', 17)} Contact &amp; Feedback</a>
          </div>
        </div>
        <div class="bc-drawer-foot">
          <div class="bc-drawer-utils">
            <label for="drawer-lang-select" class="bc-text-xs bc-text-muted">Language</label>
            <select id="drawer-lang-select" class="bc-lang-select" data-lang-select aria-label="Select language">
              ${SUPPORTED_LANGS.map((l) => `<option value="${l.code}" ${l.code === lang ? 'selected' : ''}>${esc(l.native)}</option>`).join('')}
            </select>
          </div>
          <a href="${user ? '#/dashboard' : '#/auth?next=/dashboard'}" class="bc-btn bc-btn-secondary bc-btn-block" data-drawer-close>
            ${esc(user ? t('nav.dashboard', lang) : t('nav.signIn', lang))}
          </a>
          <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-block" data-drawer-close>
            ${esc(t('nav.startFree', lang))} ${icon('arrowRight', 15)}
          </a>
        </div>
      </aside>

      <main id="bc-main-content" class="bc-site-main">
        ${contentHtml}
      </main>

      <footer class="bc-footer bc-no-print" role="contentinfo">
        <div class="bc-container">
          <div class="bc-footer-grid">
            <div class="bc-footer-brand">
              <a href="#/" class="bc-brand">
                <span class="bc-nav-brand-icon">${icon('logo', 32)}</span>
                <span class="bc-brand-wordmark">
                  <strong>Bill<span class="bc-wm-craft">Craft</span></strong>
                  <small>Built for India · Global Ready</small>
                </span>
              </a>
              <p>Everything your business needs — GST invoicing, payments, inventory, documents, and financial clarity in one free, privacy-conscious workspace.</p>
              <a href="${startHref}" class="bc-btn bc-btn-primary bc-btn-sm">${esc(t('nav.startFree', lang))} ${icon('arrowRight', 14)}</a>
            </div>

            <div class="bc-footer-col">
              <h3>Product</h3>
              <ul>
                <li><a href="#/product">Platform Overview</a></li>
                <li><a href="#/templates">Invoice Templates</a></li>
                <li><a href="#/solutions">Business Solutions</a></li>
                <li><a href="#/snapshot">Business Snapshot</a></li>
                <li><a href="#/auth?next=/dashboard">Sign In / Workspace</a></li>
              </ul>
            </div>

            <div class="bc-footer-col">
              <h3>Free Tools</h3>
              <ul>
                <li><a href="#/tools/gst-calculator">GST Calculator</a></li>
                <li><a href="#/tools/gst-invoice-generator">GST Invoice Generator</a></li>
                <li><a href="#/tools/gstin-validator">GSTIN Validator</a></li>
                <li><a href="#/tools/quotation-generator">Quotation Generator</a></li>
                <li><a href="#/tools/upi-qr-generator">UPI QR Generator</a></li>
                <li><a href="#/tools">View All 10 Tools</a></li>
              </ul>
            </div>

            <div class="bc-footer-col">
              <h4>Business School</h4>
              <ul>
                <li><a href="#/learn">All Guides</a></li>
                <li><a href="#/learn/gst-basics-for-small-businesses">GST Basics</a></li>
                <li><a href="#/learn/how-to-prepare-a-gst-invoice">Invoice Checklist</a></li>
                <li><a href="#/learn/getting-paid-faster-upi-reminders">UPI &amp; Payments</a></li>
                <li><a href="#/learn/profit-margin-vs-markup-explained">Margin vs Markup</a></li>
              </ul>
            </div>

            <div class="bc-footer-col">
              <h3>Support &amp; Trust</h3>
              <ul>
                <li><a href="#/contact">Contact Us &amp; Feedback</a></li>
                <li><a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a></li>
                <li><a href="#/about">About BillCraft</a></li>
                <li><a href="#/partners">Partners (CAs &amp; Incubators)</a></li>
                <li><a href="#/privacy">Privacy &amp; Data Ownership</a></li>
                <li><a href="#/terms">Terms of Service</a></li>
                <li><a href="#/referral">Share BillCraft</a></li>
              </ul>
            </div>
          </div>

          <div class="bc-footer-bottom">
            <div>© ${new Date().getFullYear()} ${esc(APP_CONFIG.brandName)} · Privacy-first business productivity platform · <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a></div>
            <div class="bc-footer-bottom-utils">
              <label for="footer-lang-select" class="bc-text-xs bc-text-muted">Language:</label>
              <select id="footer-lang-select" class="bc-lang-select" data-lang-select aria-label="Select site language">
                ${SUPPORTED_LANGS.map((l) => `<option value="${l.code}" ${l.code === lang ? 'selected' : ''}>${esc(l.native)} (${l.code.toUpperCase()})</option>`).join('')}
              </select>
              <button type="button" class="bc-nav-util-btn" data-pub-theme-toggle aria-label="Switch color theme" title="Switch light / dark theme">
                ${icon(isDark ? 'sun' : 'moon', 15)}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  `);
}
function bindPublicChrome(root, ctx) {
bindNavScrollElevation(root);
initScrollReveals(root);
const ddItems = Array.from(root.querySelectorAll('.bc-nav-item-dd'));
const hoverTimers = new WeakMap();
const hoverOpenedAt = new WeakMap();
const clickClosed = new WeakSet();
const clearTimer = (item) => {
const tId = hoverTimers.get(item);
if (tId) {
clearTimeout(tId);
hoverTimers.delete(item);
}
};
const setDropdownOpen = (item, open) => {
clearTimer(item);
item.classList.toggle('is-open', open);
item.querySelector('.bc-nav-trigger')?.setAttribute('aria-expanded', open ? 'true' : 'false');
if (!open) hoverOpenedAt.delete(item);
};
const closeAllDropdowns = (exceptItem = null) => {
ddItems.forEach((item) => {
if (item !== exceptItem) {
setDropdownOpen(item, false);
clickClosed.delete(item);
}
});
};
ddItems.forEach((item) => {
const trigger = item.querySelector('.bc-nav-trigger');
trigger?.addEventListener('click', (e) => {
e.stopPropagation();
const isOpen = item.classList.contains('is-open');
const openedAt = hoverOpenedAt.get(item) || 0;
const justHoveredOpen = isOpen && openedAt > 0 && Date.now() - openedAt < 300;
closeAllDropdowns(item);
if (justHoveredOpen) {
hoverOpenedAt.delete(item);
clickClosed.delete(item);
setDropdownOpen(item, true);
} else if (!isOpen) {
clickClosed.delete(item);
setDropdownOpen(item, true);
} else {
clickClosed.add(item);
setDropdownOpen(item, false);
}
});
item.addEventListener('mouseenter', () => {
if (clickClosed.has(item)) return;
clearTimer(item);
closeAllDropdowns(item);
if (!item.classList.contains('is-open')) {
hoverOpenedAt.set(item, Date.now());
}
setDropdownOpen(item, true);
});
item.addEventListener('mouseleave', () => {
clearTimer(item);
const tId = setTimeout(() => {
clickClosed.delete(item);
setDropdownOpen(item, false);
}, 140);
hoverTimers.set(item, tId);
});
item.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => closeAllDropdowns()));
});
if (window.__bcDocClickHandler) {
document.removeEventListener('click', window.__bcDocClickHandler);
}
window.__bcDocClickHandler = (e) => {
if (!e.target.closest('.bc-nav-item-dd')) closeAllDropdowns();
};
document.addEventListener('click', window.__bcDocClickHandler);
const drawer = root.querySelector('#pub-mobile-drawer');
const backdrop = root.querySelector('#pub-drawer-backdrop');
const openBtn = root.querySelector('#pub-drawer-open');
const closeDrawer = () => {
drawer?.classList.remove('is-open');
drawer?.setAttribute('aria-hidden', 'true');
drawer?.setAttribute('inert', '');
backdrop?.classList.remove('is-open');
openBtn?.setAttribute('aria-expanded', 'false');
document.body.style.overflow = '';
};
const openDrawer = () => {
drawer?.classList.add('is-open');
drawer?.setAttribute('aria-hidden', 'false');
drawer?.removeAttribute('inert');
backdrop?.classList.add('is-open');
openBtn?.setAttribute('aria-expanded', 'true');
document.body.style.overflow = 'hidden';
drawer?.querySelector('#pub-drawer-close')?.focus();
};
openBtn?.addEventListener('click', openDrawer);
root.querySelector('#pub-drawer-close')?.addEventListener('click', closeDrawer);
backdrop?.addEventListener('click', closeDrawer);
root.querySelectorAll('[data-drawer-close]').forEach((el) => el.addEventListener('click', closeDrawer));
if (window.__bcEscHandler) {
document.removeEventListener('keydown', window.__bcEscHandler);
}
window.__bcEscHandler = (e) => {
if (e.key === 'Escape') {
closeAllDropdowns();
closeDrawer();
}
};
document.addEventListener('keydown', window.__bcEscHandler);
const toggleTheme = () => {
ctx.updateState((s) => {
s.ui.theme = s.ui.theme === 'dark' ? 'light' : 'dark';
}, { uiOnly: true });
};
root.querySelector('#pub-theme-btn')?.addEventListener('click', toggleTheme);
root.querySelectorAll('[data-pub-theme-toggle]').forEach((btn) => btn.addEventListener('click', toggleTheme));
root.querySelectorAll('[data-lang-select]').forEach((sel) => {
sel.addEventListener('change', (e) => {
const next = e.target.value;
ctx.updateState((s) => {
s.ui.lang = next;
}, { uiOnly: true });
const meta = SUPPORTED_LANGS.find((l) => l.code === next);
      ctx.toast?.(`Language switched to ${meta?.label || next}. Core UI translated; long guides remain in English.`, 'info');
});
});
root.querySelectorAll('[data-scroll-to]').forEach((link) => {
link.addEventListener('click', (e) => {
e.preventDefault();
document.getElementById(link.dataset.scrollTo)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
});
}
Object.defineProperty(__exp, "getAppBasePath", { get: () => getAppBasePath, enumerable: true });
Object.defineProperty(__exp, "appHashHref", { get: () => appHashHref, enumerable: true });
Object.defineProperty(__exp, "getStartFreeHref", { get: () => getStartFreeHref, enumerable: true });
Object.defineProperty(__exp, "renderPublicShell", { get: () => renderPublicShell, enumerable: true });
Object.defineProperty(__exp, "bindPublicChrome", { get: () => bindPublicChrome, enumerable: true });
};
__mods["src/i18n/messages.js"] = function(__exp, __req) {
const SUPPORTED_LANGS = [
{ code: 'en', label: 'English', native: 'English' },
{ code: 'hi', label: 'Hindi', native: 'हिन्दी' },
{ code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
];
const MESSAGES = {
en: {
'nav.product': 'Product',
'nav.tools': 'Free Tools',
'nav.templates': 'Templates',
'nav.solutions': 'Business Solutions',
'nav.resources': 'Resources',
'nav.about': 'About',
'nav.contact': 'Contact',
'nav.signIn': 'Sign in',
'nav.dashboard': 'Dashboard',
'nav.startFree': 'Start Free',
'hero.title': 'Everything Your Business Needs. Free.',
'hero.subtitle': 'Create GST invoices, manage payments, track inventory and understand your business finances — all in one simple, privacy-conscious workspace.',
'hero.ctaPrimary': 'Start Using BillCraft — Free',
'hero.ctaSecondary': 'Explore Features',
'hero.trust1': 'Free core features',
'hero.trust2': 'No invoice watermarks',
'hero.trust3': 'Data ownership and privacy controls',
'privacy.title': 'Your Business Data Belongs to You.',
'final.title': 'Your Business Deserves Better Tools.',
'final.subtitle': 'Start managing your business with professional tools designed to make everyday work simpler.',
'final.cta': 'Start Using BillCraft — Free',
'brand.tagline': 'Business Workspace',
},
hi: {
'nav.product': 'प्रोडक्ट',
'nav.tools': 'फ्री टूल्स',
'nav.templates': 'टेम्प्लेट्स',
'nav.solutions': 'बिज़नेस सॉल्यूशंस',
'nav.resources': 'संसाधन',
'nav.about': 'हमारे बारे में',
'nav.contact': 'संपर्क करें',
'nav.signIn': 'साइन इन',
'nav.dashboard': 'डैशबोर्ड',
'nav.startFree': 'मुफ़्त शुरू करें',
'hero.title': 'आपके बिज़नेस की हर ज़रूरत। बिल्कुल मुफ़्त।',
'hero.subtitle': 'GST इनवॉइस बनाएं, पेमेंट ट्रैक करें, इन्वेंट्री मैनेज करें और अपने बिज़नेस के फाइनेंस समझें — एक सरल और प्राइवेट वर्कस्पेस में।',
'hero.ctaPrimary': 'BillCraft मुफ़्त शुरू करें',
'hero.ctaSecondary': 'फीचर्स देखें',
'hero.trust1': 'मुख्य फीचर्स मुफ़्त',
'hero.trust2': 'इनवॉइस पर कोई वॉटरमार्क नहीं',
'hero.trust3': 'डेटा पर पूरा आपका नियंत्रण',
'privacy.title': 'आपके बिज़नेस का डेटा सिर्फ आपका है।',
'final.title': 'आपका बिज़नेस बेहतर टूल्स का हकदार है।',
'final.subtitle': 'रोज़मर्रा के काम को आसान बनाने वाले प्रोफेशनल टूल्स के साथ अपने बिज़नेस को संभालें।',
'final.cta': 'BillCraft मुफ़्त शुरू करें',
'brand.tagline': 'बिज़नेस वर्कस्पेस',
},
gu: {
'nav.product': 'પ્રોડક્ટ',
'nav.tools': 'ફ્રી ટૂલ્સ',
'nav.templates': 'ટેમ્પલેટ્સ',
'nav.solutions': 'બિઝનેસ સોલ્યુશન્સ',
'nav.resources': 'માહિતી',
'nav.about': 'અમારા વિશે',
'nav.contact': 'સંપર્ક',
'nav.signIn': 'સાઇન ઇન',
'nav.dashboard': 'ડેશબોર્ડ',
'nav.startFree': 'ફ્રી શરૂ કરો',
'hero.title': 'તમારા બિઝનેસની દરેક જરૂરિયાત. તદ્દન ફ્રી.',
'hero.subtitle': 'GST ઇનવોઇસ બનાવો, પેમેન્ટ મેનેજ કરો, ઇન્વેન્ટરી ટ્રેક કરો અને તમારા બિઝનેસના હિસાબ સરળતાથી સમજો — એક પ્રાઇવેટ વર્કસ્પેસમાં.',
'hero.ctaPrimary': 'BillCraft ફ્રી શરૂ કરો',
'hero.ctaSecondary': 'ફીચર્સ જુઓ',
'hero.trust1': 'મુખ્ય ફીચર્સ ફ્રી',
'hero.trust2': 'ઇનવોઇસ પર વોટરમાર્ક નહીં',
'hero.trust3': 'ડેટા પર સંપૂર્ણ તમારો હક',
'privacy.title': 'તમારા બિઝનેસનો ડેટા તમારો જ છે.',
'final.title': 'તમારો બિઝનેસ વધુ સારા ટૂલ્સને લાયક છે.',
'final.subtitle': 'રોજિંદા કામને સરળ બનાવતા પ્રોફેશનલ ટૂલ્સ સાથે તમારા બિઝનેસનું સંચાલન શરૂ કરો.',
'final.cta': 'BillCraft ફ્રી શરૂ કરો',
'brand.tagline': 'બિઝનેસ વર્કસ્પેસ',
},
};
function getLang(state) {
const code = state?.ui?.lang || 'en';
return MESSAGES[code] ? code : 'en';
}
function t(key, stateOrLang = 'en') {
const lang = typeof stateOrLang === 'string' ? stateOrLang : getLang(stateOrLang);
return MESSAGES[lang]?.[key] || MESSAGES.en[key] || key;
}
Object.defineProperty(__exp, "getLang", { get: () => getLang, enumerable: true });
Object.defineProperty(__exp, "t", { get: () => t, enumerable: true });
Object.defineProperty(__exp, "SUPPORTED_LANGS", { get: () => SUPPORTED_LANGS, enumerable: true });
Object.defineProperty(__exp, "MESSAGES", { get: () => MESSAGES, enumerable: true });
};
__mods["src/lib/icons.js"] = function(__exp, __req) {
const PATHS = {
logo: '<path d="M4 6a2 2 0 0 1 2-2h5a3 3 0 0 1 0 6H4V6zM4 13h7.5a3.5 3.5 0 0 1 0 7H6a2 2 0 0 1-2-2v-5z"/><path d="M20 7.5a5 5 0 0 0-4.2-2.2c-2.6 0-4.3 2-4.3 6.7s1.7 6.7 4.3 6.7a5 5 0 0 0 4.2-2.2"/>',
dashboard: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
fileText: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/>',
plus: '<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',
users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
wallet: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M16 12h.01"/><path d="M2 10h20"/>',
repeat: '<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',
catalog: '<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',
tax: '<path d="M9 14l6-6"/><circle cx="9.5" cy="8.5" r="1.5"/><circle cx="14.5" cy="13.5" r="1.5"/><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1z"/>',
building: '<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M16 10h.01M8 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
signature: '<path d="M3 17c3.333-3.333 5-6 5-8s-1-3-2-3-2 2-1 5 4 6 6 6 3-3 4-5 1 4 3 4 3-1 3-1"/><line x1="3" y1="21" x2="21" y2="21"/>',
settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
check: '<polyline points="20 6 9 17 4 12"/>',
checkCircle: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
x: '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',
alert: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
ban: '<circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/>',
printer: '<polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>',
upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
send: '<line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>',
message: '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/>',
mail: '<path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/>',
trash: '<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
edit: '<path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>',
arrowRight: '<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',
arrowLeft: '<line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/>',
search: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>',
sparkle: '<path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z"/>',
shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>',
crown: '<path d="M2 18l2-11 5 4 3-6 3 6 5-4 2 11z"/><line x1="2" y1="21" x2="22" y2="21"/>',
moon: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
sun: '<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>',
menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
trendingUp: '<polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/>',
qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>',
external: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
dollar: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
globe: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
convert: '<polyline points="16 3 21 3 21 8"/><line x1="4" y1="20" x2="21" y2="3"/><polyline points="21 16 21 21 16 21"/><line x1="15" y1="15" x2="21" y2="21"/>',
wand: '<path d="M15 4V2M15 16v-2M8 9h2M20 9h2M17.8 11.8L19 13M17.8 6.2L19 5M3 21l9-9M12.2 6.2L11 5"/>',
eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
eyeOff: '<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/>',
statement: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8M8 17h5"/>',
truck: '<rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
box: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>',
barChart: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>',
creditCard: '<rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/>',
zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
bot: '<rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><path d="M12 7v4"/><line x1="8" y1="16" x2="8.01" y2="16"/><line x1="16" y1="16" x2="16.01" y2="16"/>',
help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
history: '<polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/>',
layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
database: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/>',
chevronDown: '<polyline points="6 9 12 15 18 9"/>',
calculator: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="16" y1="14" x2="16" y2="18"/><path d="M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M8 18h.01M12 18h.01"/>',
book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>',
palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>',
briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
store: '<path d="M3 9l1.5-5h15L21 9"/><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/><path d="M5 12v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8"/>',
gift: '<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',
fileMinus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="9" y1="15" x2="15" y2="15"/>',
filePlus: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/>',
layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="9" y1="21" x2="9" y2="9"/>',
};
let logoSeq = 0;
function logoMark(size = 32, className = '') {
  const id = `bcl_${++logoSeq}`;
  return `<svg class="bc-icon bc-logo-svg ${className}" width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="${id}_c"><rect x="2" y="2" width="60" height="60" rx="16"/></clipPath><linearGradient id="${id}_bg" x1="4" y1="0" x2="60" y2="64" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#142f54"/><stop offset="52%" stop-color="#0b192c"/><stop offset="100%" stop-color="#06101f"/></linearGradient><radialGradient id="${id}_gl" cx="14" cy="6" r="44" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#3b82f6" stop-opacity="0.34"/><stop offset="100%" stop-color="#3b82f6" stop-opacity="0"/></radialGradient><linearGradient id="${id}_bl" x1="33" y1="16" x2="55" y2="48" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#60a5fa"/><stop offset="52%" stop-color="#3b82f6"/><stop offset="100%" stop-color="#2563eb"/></linearGradient></defs><g clip-path="url(#${id}_c)"><rect x="2" y="2" width="60" height="60" fill="url(#${id}_bg)"/><rect x="2" y="2" width="60" height="60" fill="url(#${id}_gl)"/><rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke="#93c5fd" stroke-opacity="0.2" stroke-width="1.5"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.4 20C9.4 18.067 10.967 16.5 12.9 16.5H21.2C25.62 16.5 29.2 19.72 29.2 23.68C29.2 27.18 26.36 30.08 22.6 30.65H9.4V20ZM15.5 21.75V25.95H20.15C21.62 25.95 22.8 25.02 22.8 23.85C22.8 22.68 21.62 21.75 20.15 21.75H15.5Z" fill="#ffffff"/><path fill-rule="evenodd" clip-rule="evenodd" d="M9.4 33.45H23.15C27.15 33.45 30.4 36.6 30.4 40.48C30.4 44.36 27.15 47.5 23.15 47.5H12.9C10.967 47.5 9.4 45.933 9.4 44V33.45ZM15.5 38.25V42.45H21.45C22.97 42.45 24.2 41.52 24.2 40.35C24.2 39.18 22.97 38.25 21.45 38.25H15.5Z" fill="#ffffff"/><path d="M54.6 24.5L48.7 26.4C48.1 23.6 46.4 21.9 44.1 21.9C41.3 21.9 39.6 24.1 39.6 27.5V36.5C39.6 39.9 41.3 42.1 44.1 42.1C46.4 42.1 48.1 40.4 48.7 37.6L54.6 39.5C53.4 44.5 49.5 47.5 44.1 47.5C37.5 47.5 33.2 42.9 33.2 36.5V27.5C33.2 21.1 37.5 16.5 44.1 16.5C49.5 16.5 53.4 19.5 54.6 24.5Z" fill="url(#${id}_bl)"/></g></svg>`;
}
function icon(name, size = 18, className = '') {
if (name === 'logo') return logoMark(size, className);
const body = PATHS[name] || PATHS.fileText;
  return `<svg class="bc-icon ${className}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}
function googleIcon(size = 18) {
  return `<svg class="bc-icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"/></svg>`;
}
Object.defineProperty(__exp, "icon", { get: () => icon, enumerable: true });
Object.defineProperty(__exp, "googleIcon", { get: () => googleIcon, enumerable: true });
};
__mods["src/components/motion.js"] = function(__exp, __req) {
let activeObserver = null;
function initScrollReveals(root = document) {
if (typeof window === 'undefined') return;
const els = root.querySelectorAll('.bc-reveal');
if (!els.length) return;
const prefersReduced =
window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReduced || typeof IntersectionObserver === 'undefined') {
els.forEach((el) => el.classList.add('is-visible'));
return;
}
if (activeObserver) {
activeObserver.disconnect();
}
activeObserver = new IntersectionObserver(
(entries) => {
for (const entry of entries) {
if (entry.isIntersecting) {
entry.target.classList.add('is-visible');
activeObserver.unobserve(entry.target);
}
}
},
{ threshold: 0.05, rootMargin: '0px 0px -20px 0px' },
);
els.forEach((el) => {
if (!el.classList.contains('is-visible')) {
activeObserver.observe(el);
}
});
}
function bindNavScrollElevation(root = document) {
if (typeof window === 'undefined') return;
const nav = root.querySelector('.bc-nav');
if (!nav) return;
let lastScrolled = null;
let rafPending = false;
const update = () => {
rafPending = false;
const isScrolled = window.scrollY > 12;
if (isScrolled !== lastScrolled) {
lastScrolled = isScrolled;
nav.classList.toggle('is-scrolled', isScrolled);
}
};
const onScroll = () => {
if (!rafPending) {
rafPending = true;
requestAnimationFrame(update);
}
};
requestAnimationFrame(update);
if (window.__bcNavScrollFn) {
window.removeEventListener('scroll', window.__bcNavScrollFn);
}
window.__bcNavScrollFn = onScroll;
window.addEventListener('scroll', onScroll, { passive: true });
}
Object.defineProperty(__exp, "initScrollReveals", { get: () => initScrollReveals, enumerable: true });
Object.defineProperty(__exp, "bindNavScrollElevation", { get: () => bindNavScrollElevation, enumerable: true });
};
__mods["src/data/articles.js"] = function(__exp, __req) {
const BUSINESS_SCHOOL_ARTICLES = [
{
slug: 'gst-basics-for-small-businesses',
category: 'GST Basics',
readTime: '5 min read',
updated: 'Dec 2026',
updatedIso: '2026-12-31',
title: 'GST Basics for Freelancers & Small Businesses in India',
seoTitle: 'GST Basics for Small Businesses in India',
summary: 'Understand CGST, SGST, IGST, registration thresholds, HSN/SAC codes, and how to prepare cleaner monthly records without confusion.',
relatedTools: [
{ label: 'GST Calculator', href: '#/tools/gst-calculator' },
{ label: 'GSTIN Validator', href: '#/tools/gstin-validator' },
{ label: 'HSN/SAC Lookup', href: '#/tools/hsn-sac-lookup' },
{ label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
],
relatedArticles: [
'how-to-prepare-a-gst-invoice',
'freelancer-finances-india',
'business-expense-tracking-guide',
],
sections: [
{
id: 'cgst-sgst-igst',
heading: 'CGST + SGST vs IGST: How to Pick the Right Tax',
paragraphs: [
'Under Indian GST, the tax split depends on the seller’s registered state and the Place of Supply (typically the buyer’s state for most B2B supplies). Choosing the right split keeps both your sales register and your customer’s Input Tax Credit (ITC) claim clean.',
'If both are in the same state (intra-state supply), an 18% GST slab splits equally into 9% CGST and 9% SGST. If the supply crosses state borders (inter-state supply), the full 18% is charged as IGST. The total tax percentage stays identical — only the reporting heads change.',
],
callout: 'Example: A ₹50,000 software invoice from Karnataka (29) to Karnataka (29) charges ₹4,500 CGST + ₹4,500 SGST = ₹9,000 total GST (₹59,000 gross). If billed to Maharashtra (27), it charges ₹9,000 IGST instead.',
},
{
id: 'registration-thresholds',
heading: 'Common GST Registration Thresholds (Overview)',
paragraphs: [
'Small businesses often wonder when GST registration becomes mandatory. Under general Indian GST thresholds, service providers typically register when aggregate annual turnover crosses ₹20 lakh (₹10 lakh in certain special category states), while exclusive suppliers of goods commonly have a ₹40 lakh threshold (₹20 lakh in some states).',
'Certain scenarios — such as inter-state taxable supplies of goods, e-commerce operator supplies, or voluntary registration to claim ITC — can trigger registration requirements earlier. Because notifications and state rules can change, confirm your exact liability with a Chartered Accountant.',
],
},
{
id: 'gstin-structure',
heading: 'Understanding the 15-Character GSTIN',
paragraphs: [
'Every GSTIN encodes three key facts: digits 1–2 are the state code (for example, 24 for Gujarat, 27 for Maharashtra, 29 for Karnataka), characters 3–12 are the business PAN, character 13 is the entity number within that state, character 14 is usually Z, and the 15th character is an official Mod-36 checksum digit.',
'Validating a client’s GSTIN before issuing an invoice prevents single-character typos that cause GSTR-1 mismatches and delay your buyer’s ITC reconciliation later.',
],
},
{
id: 'hsn-sac',
heading: 'Why HSN and SAC Codes Matter',
paragraphs: [
'Goods are classified using HSN (Harmonized System of Nomenclature) codes, while services use SAC (Services Accounting Codes, usually starting with 99). Including accurate codes ensures clean HSN summaries during GSTR-1 return preparation.',
'For example, custom software development commonly uses SAC 998314, while management consulting often uses SAC 998311. Always verify the latest applicable slab and code requirement for your turnover tier against official CBIC notifications.',
],
},
{
id: 'monthly-prep',
heading: 'Preparing Clean Monthly Records for Filing Review',
paragraphs: [
'BillCraft does not file GST returns directly on gst.gov.in — it prepares structured records and GSTR-1 JSON drafts for you and your CA to review. Three simple habits save hours every month:',
],
bullets: [
'Maintain unique sequential invoice numbering per Indian Financial Year (for example, INV/26-27/001).',
'Record supplier purchase bills with vendor GSTINs so potential Input Tax Credit (ITC) is easy to review.',
'Issue linked Credit Notes or Debit Notes instead of deleting finalized tax invoices.',
'Reconcile bank deposits and TDS deductions before exporting your monthly summary.',
],
},
],
},
{
slug: 'how-to-prepare-a-gst-invoice',
category: 'Invoicing',
readTime: '4 min read',
updated: 'Dec 2026',
updatedIso: '2026-12-31',
title: 'How to Prepare a Compliant, Professional GST Invoice',
seoTitle: 'How to Prepare a GST Invoice in India',
summary: 'A practical checklist of every essential field on an Indian tax invoice — from FY numbering to Place of Supply, UPI QR codes, and payment terms.',
relatedTools: [
{ label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
{ label: 'GSTIN Validator', href: '#/tools/gstin-validator' },
{ label: 'HSN/SAC Lookup', href: '#/tools/hsn-sac-lookup' },
{ label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
{ label: 'Credit Note Generator', href: '#/tools/credit-note-generator' },
],
relatedArticles: [
'gst-basics-for-small-businesses',
'getting-paid-faster-upi-reminders',
'freelancer-finances-india',
],
sections: [
{
id: 'mandatory-fields',
heading: 'Essential Fields Every Tax Invoice Needs',
paragraphs: [
'A clear, audit-ready Indian tax invoice should list your business legal name, address, GSTIN (if registered), unique consecutive invoice number for the financial year, issue date, customer details, Place of Supply, line-item description, HSN/SAC code, quantity, taxable value, tax rate, CGST/SGST/IGST split, total in words, and authorized signature.',
],
bullets: [
'Consecutive series unique to the Financial Year (e.g. INV/26-27/001)',
'Taxable value displayed separately from GST amount on every line or summary',
'Buyer GSTIN checked with a Mod-36 validator for B2B invoices',
'Reverse Charge (RCM) indicator whenever applicable',
'Bank details or a scannable UPI QR code to speed up collection',
'Clear due date and payment terms (for example, Net 15 or Due on Receipt)',
],
},
{
id: 'inclusive-vs-exclusive',
heading: 'Tax-Inclusive vs Tax-Exclusive Pricing',
paragraphs: [
'Retail counters often quote MRP/tax-inclusive prices (for example, ₹1,180 including 18% GST). To extract the taxable base, divide by (1 + rate/100): ₹1,180 ÷ 1.18 = ₹1,000 taxable value and ₹180 GST.',
'B2B agencies, wholesalers, and freelancers typically quote tax-exclusive rates: ₹1,000 + 18% GST = ₹1,180. Mixing the two accidentally causes either underbilling or rounding disputes with your customer.',
],
callout: 'Quick check: Subtracting 18% from ₹1,180 gives ₹967.60 — which is incorrect. Always divide an 18% GST-inclusive total by 1.18 to find the true base value.',
},
{
id: 'corrections',
heading: 'Never Silently Delete Issued Invoices',
paragraphs: [
'Once a GST invoice is shared with a customer, keep the original record intact to preserve sequential Financial Year numbering and a reliable audit trail.',
'For returns, discounts, or overbilling, issue a linked Credit Note. For supplementary charges or upward price adjustments, issue a linked Debit Note referencing the original invoice number and date.',
],
},
{
id: 'delivery-checklist',
heading: '30-Second Check Before Sending the PDF',
paragraphs: [
'Before sharing an invoice over email or WhatsApp, run a quick final check: confirm the Place of Supply matches the tax split, verify client GSTIN spelling, make sure the total in words matches the numeric grand total, and confirm your UPI QR or bank IFSC is current.',
],
},
],
},
{
slug: 'business-expense-tracking-guide',
category: 'Expenses & P&L',
readTime: '4 min read',
updated: 'Dec 2026',
updatedIso: '2026-12-31',
title: 'Simple Business Expense Tracking That Actually Sticks',
seoTitle: 'Simple Business Expense Tracking Guide',
summary: 'Separate operating expenses from supplier purchase bills, categorize recurring software costs, and understand true net profit.',
relatedTools: [
{ label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
{ label: 'GST Calculator', href: '#/tools/gst-calculator' },
{ label: 'Explore BillCraft Features', href: '#/product' },
],
relatedArticles: [
'profit-margin-vs-markup-explained',
'freelancer-finances-india',
'inventory-management-fundamentals',
],
sections: [
{
id: 'why-separate',
heading: 'Operating Expenses vs Supplier Purchase Bills',
paragraphs: [
'Operating expenses (rent, software subscriptions, internet, bank fees, marketing) reduce your net profit directly and should be logged consistently even for small amounts.',
'Supplier purchase bills with valid vendor GSTINs go one step further: they help track inventory cost and potential Input Tax Credit (ITC) when preparing GSTR-3B summaries for review with your CA.',
],
},
{
id: 'consistent-categories',
heading: 'Use 6–9 Consistent Categories',
paragraphs: [
'Over-categorizing slows bookkeeping down until people stop doing it. Stick to broad, repeatable buckets that answer real business questions at month-end:',
],
bullets: [
'Software & SaaS (hosting, domains, design tools, productivity apps)',
'Hardware & Equipment (laptops, monitors, office furniture)',
'Marketing & Ads (campaigns, print flyers, sponsorships)',
'Contractors & Sub-work (freelance helpers, delivery partners)',
'Travel, Fuel & Client Meetings',
'Rent, Utilities & Internet',
'Bank Charges & Payment Gateway Fees',
],
},
{
id: 'cash-vs-accrual',
heading: 'Cash Profit vs Accrual Profit',
paragraphs: [
'Accrual profit counts invoices the moment they are issued. Cash profit counts only money that has actually arrived in your bank account (after any TDS deductions and payment fees).',
'Reviewing both numbers side by side explains why a business can look "profitable" on paper while still feeling short on cash — usually because customer payments are stuck in overdue invoices.',
],
callout: 'Example: If you bill ₹1,20,000 in a month, spend ₹35,000 on expenses, and only collect ₹60,000 cash so far, your accrual operating profit is ₹85,000 — but your cash surplus is only ₹25,000.',
},
{
id: 'weekly-habit',
heading: 'A 15-Minute Weekly Routine',
paragraphs: [
'Pick one fixed day each week to enter receipts, tag recurring subscriptions, and match bank withdrawals. Small consistent updates keep monthly summaries accurate without relying on end-of-quarter guesswork.',
],
},
],
},
{
slug: 'getting-paid-faster-upi-reminders',
category: 'Payments',
readTime: '4 min read',
updated: 'Dec 2026',
updatedIso: '2026-12-31',
title: 'Getting Paid Faster: UPI QR, Payment Terms & Polite Follow-Ups',
seoTitle: 'Getting Paid Faster with UPI & Reminders',
summary: 'Reduce overdue invoices using clear net terms, embedded UPI QR codes, TDS tracking, and structured WhatsApp/Email reminders.',
relatedTools: [
{ label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
{ label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
{ label: 'Quotation Generator', href: '#/tools/quotation-generator' },
],
relatedArticles: [
'how-to-prepare-a-gst-invoice',
'freelancer-finances-india',
'business-expense-tracking-guide',
],
sections: [
{
id: 'clear-net-terms',
heading: 'Set Clear Payment Terms Before Work Starts',
paragraphs: [
'Vague invoices invite delayed payments. Replace "Payable soon" with an explicit due date and standard payment term agreed during the quotation stage:',
],
bullets: [
'Due on Receipt — best for retail counters, quick fixes, and small one-off orders.',
'Net 7 or Net 15 — common for freelancers, consultants, and agencies to keep cash flow steady.',
'Net 30 — standard for larger B2B companies with fixed monthly vendor payout cycles.',
'Milestone billing (e.g., 50% advance / 50% on delivery) — reduces exposure on multi-week projects.',
],
},
{
id: 'remove-friction',
heading: 'Remove Payment Friction on Day One',
paragraphs: [
'When clients have to type a 16-digit account number and IFSC code manually, payments get postponed. Including a pre-filled UPI QR code with the exact INR amount and invoice reference lets Indian customers scan and pay via GPay, PhonePe, Paytm, or BHIM in seconds.',
],
},
{
id: 'tds-and-partials',
heading: 'Record Partial Payments & TDS Separately',
paragraphs: [
'If a customer pays part of an invoice now and the balance next week, log each receipt as its own payment entry instead of overwriting the invoice total. Your outstanding balance stays accurate automatically.',
'Similarly, if a B2B client deducts 2% or 10% TDS on a ₹1,00,000 service fee, record the cash received and the TDS receivable separately so the invoice closes cleanly while your Form 26AS claim stays transparent.',
],
callout: 'Example: On a ₹1,00,000 fee + ₹18,000 GST (₹1,18,000 gross) with 10% TDS on the taxable fee, the client pays ₹1,08,000 cash and deducts ₹10,000 TDS — closing the full ₹1,18,000 invoice.',
},
{
id: 'follow-up-cadence',
heading: 'A Respectful Reminder Cadence',
paragraphs: [
'Follow-ups work best when they are polite, predictable, and include the exact amount, invoice number, and payment link:',
],
bullets: [
'2 days before due date: Short friendly heads-up with the invoice PDF and UPI link.',
'On the due date: Polite reminder confirming the amount due today.',
'7 days overdue: Concise follow-up asking if any clarification or PO reference is needed to clear payment.',
],
},
],
},
{
slug: 'freelancer-finances-india',
category: 'Freelancers',
readTime: '5 min read',
updated: 'Dec 2026',
updatedIso: '2026-12-31',
title: 'Freelancer Financial Basics in India: Pricing, Retainers & Records',
seoTitle: 'Freelancer Finance Basics in India',
summary: 'How independent developers, designers, writers, and consultants organize client quotes, time tracking, export invoices, and tax reserves.',
relatedTools: [
{ label: 'Quotation Generator', href: '#/tools/quotation-generator' },
{ label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
{ label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
{ label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
],
relatedArticles: [
'getting-paid-faster-upi-reminders',
'how-to-prepare-a-gst-invoice',
'gst-basics-for-small-businesses',
],
sections: [
{
id: 'quotes-first',
heading: 'Start Every Project with a Written Quote',
paragraphs: [
'Written quotations protect both you and your client by documenting deliverables, revision limits, payment milestones (for example, 50% advance), validity date (such as 15 or 30 days), and whether GST applies.',
'Once approved, convert the quotation directly into a Tax Invoice inside BillCraft so line items, prices, and client details carry over without retyping.',
],
},
{
id: 'domestic-vs-export',
heading: 'Domestic INR vs Foreign Export Invoices',
paragraphs: [
'Domestic projects are billed in INR with applicable GST once registered (CGST + SGST for intra-state clients, IGST for inter-state clients).',
'Export of services billed in USD, EUR, GBP, AUD, or CAD generally uses zero-rated treatment when conditions such as an active Letter of Undertaking (LUT) are met. Keep remittance proofs (like FIRC/FIRA) and confirm specifics with your Chartered Accountant.',
],
},
{
id: 'track-time',
heading: 'Track Billable Hours Even on Fixed Projects',
paragraphs: [
'Logging actual hours reveals your true effective hourly rate so you can price your next retainer or fixed-scope quote with confidence.',
],
callout: 'Example: A ₹60,000 website project that takes 30 hours earns ₹2,000/hour. If scope creep stretches it to 60 hours, your effective rate drops to ₹1,000/hour — clear data for pricing your next quote.',
},
{
id: 'tax-reserves',
heading: 'Build Simple Tax & GST Reserves',
paragraphs: [
'The biggest cash-flow surprise for new freelancers is spending tax money as personal income. Keep GST collected strictly separate from your operating profit, and regularly set aside a portion of each paid invoice for advance income tax.',
'Maintain clean records of software subscriptions, laptop depreciation, internet, and contractor fees so your CA has complete figures during quarterly or annual tax review.',
],
bullets: [
'Never treat GST collected on invoices as spendable revenue.',
'Track TDS deducted by Indian clients separately so it matches your Form 26AS.',
'Keep a dedicated folder or backup export of all FY invoices, quotes, and expense bills.',
],
},
],
},
{
slug: 'profit-margin-vs-markup-explained',
category: 'Profit & Pricing',
readTime: '4 min read',
updated: 'Dec 2026',
updatedIso: '2026-12-31',
title: 'Profit Margin vs Markup: Calculations Every Business Owner Must Know',
seoTitle: 'Profit Margin vs Markup Explained',
summary: 'Stop underpricing products and services. Learn the exact difference between gross margin, markup percentage, and GST impact.',
relatedTools: [
{ label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
{ label: 'GST Calculator', href: '#/tools/gst-calculator' },
{ label: 'Quotation Generator', href: '#/tools/quotation-generator' },
],
relatedArticles: [
'business-expense-tracking-guide',
'inventory-management-fundamentals',
'freelancer-finances-india',
],
sections: [
{
id: 'core-formulas',
heading: 'The Two Formulas Side by Side',
paragraphs: [
'Profit Margin and Markup use the exact same gross profit in rupees — they simply divide it by a different base number. Margin compares profit to Selling Price; Markup compares profit to Cost Price.',
'Profit Margin (%) = (Selling Price − Cost) ÷ Selling Price × 100. Markup (%) = (Selling Price − Cost) ÷ Cost × 100.',
],
callout: 'Example: You buy an item for ₹800 and sell it for ₹1,000 (before GST). Your profit is ₹200. Your Markup is 25% (₹200 ÷ ₹800), while your Profit Margin is 20% (₹200 ÷ ₹1,000).',
},
{
id: 'common-conversions',
heading: 'Quick Reference: Common Markup vs Margin Pairs',
paragraphs: [
'Confusing a 30% markup for a 30% margin is one of the most common pricing mistakes in retail and freelancing. Notice how margin is always lower than markup:',
],
bullets: [
'Cost ₹1,000 → Sell ₹1,200: 20% markup = 16.7% gross margin',
'Cost ₹1,000 → Sell ₹1,250: 25% markup = 20.0% gross margin',
'Cost ₹1,000 → Sell ₹1,500: 50% markup = 33.3% gross margin',
'Cost ₹1,000 → Sell ₹2,000: 100% markup = 50.0% gross margin',
],
},
{
id: 'gst-is-not-profit',
heading: 'Never Count GST Collected as Profit',
paragraphs: [
'GST collected on sales is held on behalf of the government, not revenue. Always calculate profit margin using your taxable (ex-GST) selling price minus your ex-GST landed cost (including freight and packaging).',
'If you price from an MRP or GST-inclusive tag, divide by (1 + rate/100) first before checking your margin.',
],
},
{
id: 'discount-impact',
heading: 'Watch How Discounts Shrink Margin',
paragraphs: [
'A 10% discount on selling price does not reduce your margin by 10% — it comes 100% out of your profit. On a product with a 25% margin (₹250 profit on ₹1,000), a 10% discount (₹100 off) cuts your actual gross profit by 40% (down to ₹150).',
],
},
],
},
{
slug: 'inventory-management-fundamentals',
category: 'Inventory',
readTime: '4 min read',
updated: 'Dec 2026',
updatedIso: '2026-12-31',
title: 'Inventory Management Fundamentals for Retail Shops & Traders',
seoTitle: 'Inventory Management Basics for Shops',
summary: 'Prevent stockouts and dead stock with SKUs, reorder thresholds, movement logs, and accurate stock valuation.',
relatedTools: [
{ label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
{ label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
{ label: 'Credit Note Generator', href: '#/tools/credit-note-generator' },
{ label: 'Debit Note Generator', href: '#/tools/debit-note-generator' },
],
relatedArticles: [
'profit-margin-vs-markup-explained',
'business-expense-tracking-guide',
'how-to-prepare-a-gst-invoice',
],
sections: [
{
id: 'sku-discipline',
heading: 'Separate Physical Products from Services',
paragraphs: [
'Assign short, consistent SKUs (Stock Keeping Units) to physical goods so every sale deducts stock automatically. Keep service lines — such as installation, repair labor, or delivery charges — marked as non-inventory items so they never create false negative stock counts.',
],
callout: 'Simple SKU pattern: CATEGORY-BRAND-SIZE (for example, CAB-USB-1M for a 1-meter USB cable). Avoid spaces and keep codes short enough for 80mm thermal POS receipts.',
},
{
id: 'reorder-points',
heading: 'Set Practical Low-Stock Alerts',
paragraphs: [
'Set each product’s minimum stock level slightly above average sales during supplier delivery lead time. For example, if you sell 5 units per day and restocking takes 4 days, a low-stock alert around 25 units gives you buffer before best-sellers run dry.',
],
},
{
id: 'stock-register-and-returns',
heading: 'Keep a Simple Stock Movement Log (Including Returns)',
paragraphs: [
'Whenever goods move, record why so your physical shelf count matches your register:',
],
bullets: [
'Opening stock / purchase bill received (increases available quantity)',
'Sales invoice issued (reduces available quantity)',
'Customer return with linked Credit Note (restores sellable units or logs damaged stock)',
'Supplier adjustment or damage write-off (keeps valuation honest)',
],
},
{
id: 'valuation',
heading: 'Track Inventory Valuation at Purchase Cost',
paragraphs: [
'Valuing stock on hand at purchase cost rather than selling price prevents overstating business assets and gives a realistic picture of how much cash is tied up on your shelves.',
'Review slow-moving items once a month — clearing dead stock with modest discounts frees cash for fast-moving products.',
],
},
],
},
];
function getArticleBySlug(slug) {
return BUSINESS_SCHOOL_ARTICLES.find((a) => a.slug === slug) || null;
}
Object.defineProperty(__exp, "getArticleBySlug", { get: () => getArticleBySlug, enumerable: true });
Object.defineProperty(__exp, "BUSINESS_SCHOOL_ARTICLES", { get: () => BUSINESS_SCHOOL_ARTICLES, enumerable: true });
};
__mods["src/data/sample_preview.js"] = function(__exp, __req) {
const EXAMPLE_BUSINESS = {
name: 'Northstar Digital Studio',
ownerName: 'Example Signatory',
tagline: 'Product Design & Engineering',
address: 'Example Business Park, Indiranagar',
city: 'Bengaluru',
state: 'Karnataka',
stateCode: '29',
country: 'India',
email: 'billing@example-studio.test',
phone: '',
taxId: '', // Intentionally blank (no fabricated GSTINs)
pan: '',
gstRegistered: true,
defaultCurrency: 'INR',
defaultTaxMode: 'gst_intra',
accentColor: '#2563eb',
template: 'studio',
signatureText: 'Authorized Signatory (Example)',
upiId: '',
bankName: '',
bankAccount: '',
bankIfsc: '',
showHsn: true,
};
const EXAMPLE_CLIENT = {
id: 'example_cli_1',
name: 'Verma Retail Solutions Pvt Ltd (Example)',
address: 'Example Commercial Complex, MG Road',
state: 'Karnataka',
stateCode: '29',
email: 'accounts@example-client.test',
phone: '',
taxId: '',
};
function buildExampleDoc(overrides = {}) {
return {
id: 'example_doc',
type: 'invoice',
number: 'INV/26-27/042',
issueDate: '2026-12-18',
dueDate: '2027-01-01',
status: 'sent',
currency: 'INR',
taxMode: 'gst_intra',
taxRate: 18,
pricingMode: 'exclusive',
placeOfSupply: '29',
discountType: 'none',
discountValue: 0,
shippingCharge: 0,
roundOffEnabled: true,
rcm: false,
showUpiQr: false,
showPayLink: false,
notes: 'Illustrative example invoice generated by BillCraft. Replace with your own business details inside the app.',
terms: 'Payment due within 14 days of invoice date.',
items: [
{ description: 'Web Application Architecture & UI Design', hsn: '998314', qty: 1, rate: 48000, discountPct: 0, taxRate: 18 },
{ description: 'Monthly Technical SEO & Analytics Setup', hsn: '998361', qty: 1, rate: 16500, discountPct: 0, taxRate: 18 },
{ description: 'Cloud Performance Audit & Optimization', hsn: '998313', qty: 1, rate: 12000, discountPct: 0, taxRate: 18 },
],
payments: [],
...overrides,
};
}
const EXAMPLE_CASHFLOW_SERIES = [
{ label: 'Jul', revenue: 118000, expenses: 42000 },
{ label: 'Aug', revenue: 146000, expenses: 51000 },
{ label: 'Sep', revenue: 132000, expenses: 48500 },
{ label: 'Oct', revenue: 174000, expenses: 56000 },
{ label: 'Nov', revenue: 168500, expenses: 49000 },
{ label: 'Dec', revenue: 204500, expenses: 61500 },
];
const EXAMPLE_ACTIVITY = [
{ number: 'INV/26-27/042', client: 'Verma Retail (Example)', amount: 90270, status: 'sent', date: '18 Dec' },
{ number: 'INV/26-27/041', client: 'Shree Traders (Example)', amount: 44840, status: 'paid', date: '14 Dec' },
{ number: 'QT/26-27/019', client: 'Apex Agency (Example)', amount: 65000, status: 'draft', date: '11 Dec' },
{ number: 'INV/26-27/039', client: 'Kiran Foods (Example)', amount: 28320, status: 'overdue', date: '29 Nov' },
];
const EXAMPLE_INVENTORY = [
{ sku: 'PRD-101', name: '80mm Thermal Receipt Printer', stock: 14, min: 5, rate: 4850, status: 'In Stock' },
{ sku: 'PRD-104', name: 'USB Barcode Scanner (2D)', stock: 3, min: 5, rate: 2600, status: 'Low Stock' },
{ sku: 'PRD-109', name: 'Thermal Paper Roll Pack (10s)', stock: 42, min: 10, rate: 590, status: 'In Stock' },
{ sku: 'SVC-201', name: 'Annual Website Maintenance', stock: null, min: 0, rate: 18000, status: 'Service' },
];
const TEMPLATE_GALLERY_ITEMS = [
{
id: 'minimal',
templateId: 'minimal',
format: 'a4',
accent: '#0b192c',
name: 'Minimal Invoice',
category: 'Minimal',
badge: 'Swiss Clean',
desc: 'Ultra-clean typographic hierarchy with generous whitespace. Ideal for modern studios, architects and consultants.',
bestFor: 'Consultants, Designers',
},
{
id: 'professional',
templateId: 'executive',
format: 'a4',
accent: '#2563eb',
name: 'Professional Invoice',
category: 'Professional',
badge: 'Corporate',
desc: 'Structured navy-slate header band with clear payment summary and balanced grid suitable for B2B clients.',
bestFor: 'B2B Firms, IT Companies',
},
{
id: 'gst',
templateId: 'gst_boxed',
format: 'a4',
accent: '#0f172a',
name: 'GST Invoice (CA Boxed)',
category: 'GST',
badge: 'India GST',
desc: 'Classic bordered Indian tax invoice format familiar to Chartered Accountants with HSN/SAC, Place of Supply and tax breakdown.',
bestFor: 'Distributors, Traders, SMEs',
},
{
id: 'freelancer',
templateId: 'studio',
format: 'a4',
accent: '#059669',
name: 'Freelancer Invoice',
category: 'Freelancer',
badge: 'Popular',
desc: 'Crisp accent top rule with clean service rows, payment instructions and UPI/signature area for independent pros.',
bestFor: 'Freelancers, Solo Creators',
},
{
id: 'agency',
templateId: 'modern',
format: 'a4',
accent: '#2563eb',
name: 'Agency Invoice',
category: 'Agency',
badge: 'Bold Header',
desc: 'Full-width branded header banner that puts your agency identity front and center with crisp line-item readability.',
bestFor: 'Marketing & Dev Agencies',
},
{
id: 'retail',
templateId: 'studio',
format: 'thermal',
accent: '#0b192c',
name: 'Retail Invoice (80mm Thermal)',
category: 'Retail',
badge: '80mm POS',
desc: 'Compact receipt layout engineered for 80mm thermal POS printers in retail shops, cafes and electronics counters.',
bestFor: 'Retail Stores, Counters',
},
{
id: 'service',
templateId: 'classic',
format: 'a4',
accent: '#1a355a',
name: 'Service Invoice',
category: 'Service',
badge: 'Editorial',
desc: 'Timeless serif ledger aesthetic crafted for advisory, legal, accounting, coaching and professional service practices.',
bestFor: 'CA Firms, Coaches, Advisors',
},
];
Object.defineProperty(__exp, "buildExampleDoc", { get: () => buildExampleDoc, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_BUSINESS", { get: () => EXAMPLE_BUSINESS, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_CLIENT", { get: () => EXAMPLE_CLIENT, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_CASHFLOW_SERIES", { get: () => EXAMPLE_CASHFLOW_SERIES, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_ACTIVITY", { get: () => EXAMPLE_ACTIVITY, enumerable: true });
Object.defineProperty(__exp, "EXAMPLE_INVENTORY", { get: () => EXAMPLE_INVENTORY, enumerable: true });
Object.defineProperty(__exp, "TEMPLATE_GALLERY_ITEMS", { get: () => TEMPLATE_GALLERY_ITEMS, enumerable: true });
};
__mods["src/lib/charts.js"] = function(__exp, __req) {
const { esc, formatMoney } = __req("src/lib/format.js");
function renderCashflowChart(series, currency = 'USD') {
const width = 560;
const height = 210;
const padL = 56;
const padR = 16;
const padT = 18;
const padB = 34;
const chartW = width - padL - padR;
const chartH = height - padT - padB;
const maxVal = Math.max(100, ...series.flatMap((d) => [d.revenue, d.expenses]));
const stepCount = 4;
const niceMax = Math.ceil(maxVal / 100) * 100;
let gridLines = '';
for (let i = 0; i <= stepCount; i++) {
const val = (niceMax / stepCount) * i;
const y = padT + chartH - (val / niceMax) * chartH;
    const label = val >= 1000 ? `${(val / 1000).toFixed(val % 1000 === 0 ? 0 : 1)}k` : Math.round(val);
    gridLines += `
      <line x1="${padL}" y1="${y}" x2="${width - padR}" y2="${y}" stroke="var(--bc-border)" stroke-dasharray="${i === 0 ? '0' : '3 3'}" />
      <text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="var(--bc-text-muted)" font-size="11">${esc(label)}</text>
    `;
}
const slotW = chartW / Math.max(1, series.length);
const barW = Math.min(22, Math.max(10, slotW * 0.28));
const bars = series
.map((d, idx) => {
const cx = padL + idx * slotW + slotW / 2;
const revH = Math.max(d.revenue > 0 ? 3 : 0, (d.revenue / niceMax) * chartH);
const expH = Math.max(d.expenses > 0 ? 3 : 0, (d.expenses / niceMax) * chartH);
const revY = padT + chartH - revH;
const expY = padT + chartH - expH;
      return `
        <g class="bc-chart-group">
          <rect x="${cx - barW - 2}" y="${revY}" width="${barW}" height="${revH}" rx="4" fill="#059669">
            <title>${esc(d.label)} Collected: ${esc(formatMoney(d.revenue, currency))}</title>
          </rect>
          <rect x="${cx + 2}" y="${expY}" width="${barW}" height="${expH}" rx="4" fill="#cbd5e1">
            <title>${esc(d.label)} Expenses: ${esc(formatMoney(d.expenses, currency))}</title>
          </rect>
          <text x="${cx}" y="${height - 10}" text-anchor="middle" fill="var(--bc-text-muted)" font-size="11">${esc(d.label)}</text>
        </g>`;
})
.join('');
  return `
    <div class="bc-chart-wrap">
      <svg viewBox="0 0 ${width} ${height}" class="bc-svg-chart" role="img" aria-label="6-month revenue vs expenses chart">
        ${gridLines}
        ${bars}
      </svg>
      <div class="bc-chart-legend">
        <span><i class="bc-dot" style="background:#059669"></i> Revenue</span>
        <span><i class="bc-dot" style="background:#cbd5e1"></i> Expenses</span>
      </div>
    </div>`;
}
function renderStatusDonut(segments) {
const total = segments.reduce((s, seg) => s + seg.count, 0);
const size = 148;
const r = 52;
const circ = 2 * Math.PI * r;
let offset = 0;
const circles =
total === 0
      ? `<circle cx="74" cy="74" r="${r}" fill="none" stroke="var(--bc-border)" stroke-width="16" />`
: segments
.filter((seg) => seg.count > 0)
.map((seg) => {
const frac = seg.count / total;
const dash = frac * circ;
            const el = `<circle cx="74" cy="74" r="${r}" fill="none" stroke="${seg.color}" stroke-width="16" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 74 74)"><title>${esc(seg.label)}: ${seg.count}</title></circle>`;
offset += dash;
return el;
})
.join('');
const legend = segments
.map(
      (seg) => `
      <div class="bc-donut-row">
        <span class="bc-donut-label"><i class="bc-dot" style="background:${seg.color}"></i>${esc(seg.label)}</span>
        <strong>${seg.count}</strong>
      </div>`,
)
.join('');
  return `
    <div class="bc-donut-wrap">
      <div class="bc-donut-svg-box">
        <svg viewBox="0 0 ${size} ${size}" width="148" height="148" role="img" aria-label="Invoice status breakdown">
          ${circles}
          <text x="74" y="71" text-anchor="middle" fill="var(--bc-text)" font-size="22" font-weight="700">${total}</text>
          <text x="74" y="88" text-anchor="middle" fill="var(--bc-text-muted)" font-size="11">Invoices</text>
        </svg>
      </div>
      <div class="bc-donut-legend">${legend}</div>
    </div>`;
}
Object.defineProperty(__exp, "renderCashflowChart", { get: () => renderCashflowChart, enumerable: true });
Object.defineProperty(__exp, "renderStatusDonut", { get: () => renderStatusDonut, enumerable: true });
};
__mods["src/lib/share.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { sanitizeRefTag, trackEvent } = __req("src/lib/analytics.js");
function buildShareUrl({ path = '', refTag = '' } = {}) {
  const base = APP_CONFIG.websiteUrl.endsWith('/') ? APP_CONFIG.websiteUrl : `${APP_CONFIG.websiteUrl}/`;
const cleanPath = String(path || '').replace(/^\/+|\/+$/g, '');
const cleanTag = sanitizeRefTag(refTag);
  const urlPath = cleanPath ? `${base}${cleanPath}/` : base;
  return cleanTag ? `${urlPath}?ref=${encodeURIComponent(cleanTag)}` : urlPath;
}
async function shareOrCopy({ url, title = 'BillCraft', text = '', toast, target = 'site' } = {}) {
const finalUrl = url || APP_CONFIG.websiteUrl;
if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
try {
await navigator.share({ title, text, url: finalUrl });
trackEvent('share_clicked', { method: 'native', target });
toast?.('Shared!', 'success');
return { ok: true, method: 'native' };
} catch (err) {
if (err?.name === 'AbortError') return { ok: false, aborted: true };
}
}
try {
if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
await navigator.clipboard.writeText(finalUrl);
trackEvent('share_clicked', { method: 'copy', target });
toast?.('Share link copied to clipboard!', 'success');
return { ok: true, method: 'copy' };
}
} catch {
}
  toast?.(`Copy this link: ${finalUrl}`, 'info');
return { ok: false, method: 'manual' };
}
Object.defineProperty(__exp, "buildShareUrl", { get: () => buildShareUrl, enumerable: true });
Object.defineProperty(__exp, "shareOrCopy", { get: () => shareOrCopy, enumerable: true });
};
__mods["src/lib/templates.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { amountInWords, buildUpiUri, computeDocumentTotals, esc, formatDate, formatMoney, getEffectiveStatus, safeUrl } = __req("src/lib/format.js");
const { formatPlaceOfSupply } = __req("src/lib/india.js");
const { isPro } = __req("src/lib/license.js");
const { qrSvg } = __req("src/lib/qr.js");
const INVOICE_TEMPLATES = [
{ id: 'studio', name: 'Clean Studio', desc: 'Accent top bar & balanced grid' },
{ id: 'modern', name: 'Modern Accent', desc: 'Bold full-width colored header' },
{ id: 'classic', name: 'Classic Ledger', desc: 'Timeless serif editorial layout' },
{ id: 'executive', name: 'Executive Slate', desc: 'Deep slate card with accent trim' },
{ id: 'minimal', name: 'Minimal Swiss', desc: 'Ultra-clean typographic whitespace' },
{ id: 'gst_boxed', name: 'GST Boxed (CA)', desc: 'Classic Indian bordered tax invoice' },
];
const TEMPLATE_IDS = INVOICE_TEMPLATES.map((t) => t.id);
const PRINT_FORMATS = [
{ id: 'a4', name: 'A4 Standard', desc: 'Full-page GST invoice' },
{ id: 'a5', name: 'A5 Compact', desc: 'Half-page B2B trader slip' },
{ id: 'thermal', name: '80mm Thermal', desc: 'Retail POS receipt' },
];
const PRINT_FORMAT_IDS = PRINT_FORMATS.map((f) => f.id);
function renderDocumentHtml(doc, client, business, opts = {}) {
const totals = computeDocumentTotals(doc);
const effectiveStatus = getEffectiveStatus(doc);
const biz = opts.useSnapshot && doc.businessSnapshot ? { ...business, ...doc.businessSnapshot } : business;
const cli = client || doc.clientSnapshot || null;
const currency = doc.currency || biz.defaultCurrency || 'INR';
const accent = /^#[0-9a-fA-F]{6}$/.test(doc.accentColor || '') ? doc.accentColor : biz.accentColor || '#2563eb';
const template = TEMPLATE_IDS.includes(doc.template) ? doc.template : TEMPLATE_IDS.includes(biz.template) ? biz.template : 'studio';
const rawFmt = opts.printFormat || doc.printFormat || biz.printFormat || 'a4';
const printFormat = PRINT_FORMAT_IDS.includes(rawFmt) ? rawFmt : 'a4';
const docType = doc.type || 'invoice';
const isQuote = docType === 'quote';
const isChallan = docType === 'challan';
const isProforma = docType === 'proforma';
const isNote = docType === 'credit_note' || docType === 'debit_note';
const isNonPayableDoc = isQuote || isChallan || isProforma || docType === 'credit_note';
const isGstDoc = doc.taxMode === 'gst_intra' || doc.taxMode === 'gst_inter';
const titleLabel =
docType === 'quote'
? 'QUOTE / ESTIMATE'
: docType === 'proforma'
? 'PROFORMA INVOICE'
: docType === 'credit_note'
? 'CREDIT NOTE'
: docType === 'debit_note'
? 'DEBIT NOTE'
: docType === 'challan'
? 'DELIVERY CHALLAN'
: isGstDoc
? 'TAX INVOICE'
: 'INVOICE';
const showWatermark = APP_CONFIG.freeForNow ? false : (opts.forceWatermark ?? !(isPro() && biz.hideBranding));
const logoSrc = isPro() || opts.previewMode ? safeUrl(biz.logoDataUrl, true) : '';
const sigSrc = safeUrl(biz.signatureDataUrl, true);
const sigText = String(biz.signatureText || biz.ownerName || '').trim();
const payUrl = safeUrl(doc.payLink || biz.paymentLink, false);
const upiAmount = totals.balanceDue > 0 ? totals.balanceDue : totals.total;
const upiUri =
!isChallan && !isNote && doc.showUpiQr && biz.upiId
? buildUpiUri({
upiId: biz.upiId,
payeeName: biz.name || biz.ownerName || APP_CONFIG.brandName,
amount: currency === 'INR' ? upiAmount : 0,
          note: `${doc.number}`,
ref: doc.number,
})
: '';
let qrHtml = '';
let qrCaption = '';
if (upiUri) {
qrHtml = qrSvg(upiUri, printFormat === 'thermal' ? 76 : 92, '#0f172a', '#ffffff');
    qrCaption = currency === 'INR' ? `Scan & Pay ${formatMoney(upiAmount, 'INR')}` : 'Scan to pay via UPI';
} else if (!isChallan && doc.showPayLink && payUrl && payUrl.length <= 180) {
qrHtml = qrSvg(payUrl, printFormat === 'thermal' ? 76 : 92, '#0f172a', '#ffffff');
qrCaption = 'Scan to pay online';
}
const showHsn = Boolean(biz.showHsn !== false && (totals.items.some((it) => String(it.hsn || '').trim()) || isGstDoc));
const showItemDiscount = totals.items.some((it) => it.discountPct > 0);
const showItemTax = doc.taxMode !== 'none' && totals.hasLineTax;
const itemsRows = totals.items
.map(
      (it) => `
      <tr>
        <td class="doc-td-desc" data-label="Description">${esc(it.description || 'Service / product item')}</td>
        ${showHsn ? `<td class="doc-td-hsn" data-label="HSN/SAC">${esc(it.hsn || '—')}</td>` : ''}
        <td class="doc-td-num" data-label="Qty">${esc(it.qty)}</td>
        <td class="doc-td-num" data-label="Rate">${esc(formatMoney(it.rate, currency))}</td>
        ${showItemDiscount ? `<td class="doc-td-num" data-label="Disc.">${it.discountPct > 0 ? esc(it.discountPct) + '%' : '—'}</td>` : ''}
        ${showItemTax ? `<td class="doc-td-num" data-label="GST %">${esc(it.effectiveTaxRate ?? 0)}%</td>` : ''}
        <td class="doc-td-num doc-td-amt" data-label="Amount">${esc(formatMoney(it.net, currency))}</td>
      </tr>`,
)
.join('');
const statusBadge =
effectiveStatus === 'void'
      ? `<span class="doc-stamp doc-stamp-void">VOID</span>`
: !isNonPayableDoc && effectiveStatus === 'paid'
        ? `<span class="doc-stamp doc-stamp-paid">PAID</span>`
: !isNonPayableDoc && effectiveStatus === 'overdue'
          ? `<span class="doc-stamp doc-stamp-overdue">OVERDUE</span>`
: !isNonPayableDoc && effectiveStatus === 'partial'
            ? `<span class="doc-stamp doc-stamp-partial">PARTIAL</span>`
: '';
  const businessAddress = [biz.address, biz.city, biz.state ? `${biz.state}${biz.stateCode ? ' (' + biz.stateCode + ')' : ''}` : '', biz.country].filter(Boolean).join(', ');
  const clientAddress = [cli?.address, cli?.state ? `${cli.state}${cli.stateCode ? ' (' + cli.stateCode + ')' : ''}` : ''].filter(Boolean).join(', ');
const posLabel = formatPlaceOfSupply(doc.placeOfSupply || cli?.stateCode || cli?.state || '');
const taxIdLine = (prefix, id, pan) => {
const parts = [];
    if (id) parts.push(`${prefix}: ${esc(id)}`);
    if (pan) parts.push(`PAN: ${esc(pan)}`);
return parts.join(' · ');
};
const sellerTaxMeta = taxIdLine(isGstDoc || biz.gstRegistered ? 'GSTIN' : 'Tax ID', biz.taxId, biz.pan);
const headerHtml =
template === 'modern' && printFormat !== 'thermal'
      ? `
      <div class="doc-modern-band" style="background:${accent}">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-name-inv">${esc(biz.name || 'Your Business')}</div>`}
          ${logoSrc && biz.name ? `<div class="doc-brand-sub-inv">${esc(biz.name)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta-inv">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker-inv">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
: template === 'executive' && printFormat !== 'thermal'
        ? `
      <div class="doc-exec-band">
        <div class="doc-exec-accent" style="background:${accent}"></div>
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((biz.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name-inv">${esc(biz.name || 'Your Business')}</div>
          ${businessAddress ? `<div class="doc-meta-inv">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta-inv">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta-inv">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-exec-pill" style="background:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number-inv">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`
: template === 'gst_boxed' && printFormat !== 'thermal'
          ? `
      <div class="doc-gst-title-bar" style="background:${accent}14;border-bottom-color:${accent}">
        <span class="doc-gst-title-text" style="color:${accent}">${esc(titleLabel)}</span>
        <span class="doc-gst-num-text">No: <strong>${esc(doc.number || 'DRAFT')}</strong> ${statusBadge}</span>
      </div>
      <div class="doc-header doc-header-gst">
        <div class="doc-brand-col">
          ${logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : ''}
          <div class="doc-brand-name">${esc(biz.name || 'Your Business')}</div>
          ${biz.ownerName ? `<div class="doc-meta">${esc(biz.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${biz.email ? `<div class="doc-meta">${esc(biz.email)}${biz.phone ? ' · ' + esc(biz.phone) : ''}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta"><strong>${sellerTaxMeta}</strong></div>` : ''}
        </div>
        <div class="doc-title-col doc-gst-meta-box">
          <div class="doc-kv"><span>Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
          <div class="doc-kv"><span>${isQuote ? 'Valid Until' : isChallan ? 'Delivery Date' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
          ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
          ${isNote && doc.originalInvoiceNumber ? `<div class="doc-kv"><span>Against Inv #</span><strong>${esc(doc.originalInvoiceNumber)}</strong></div>` : ''}
          ${isNote && doc.originalInvoiceDate ? `<div class="doc-kv"><span>Inv Date</span><strong>${esc(formatDate(doc.originalInvoiceDate))}</strong></div>` : ''}
          ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
        </div>
      </div>`
          : `
      <div class="doc-header">
        <div class="doc-brand-col">
          ${printFormat === 'thermal' ? '' : template === 'minimal' ? (logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : '') : logoSrc ? `<img class="doc-logo" src="${logoSrc}" alt="Business logo">` : `<div class="doc-brand-mark" style="background:${accent}">${esc((biz.name || 'B').slice(0, 1).toUpperCase())}</div>`}
          <div class="doc-brand-name">${esc(biz.name || 'Your Business')}</div>
          ${biz.ownerName && printFormat !== 'thermal' ? `<div class="doc-meta">${esc(biz.ownerName)}</div>` : ''}
          ${businessAddress ? `<div class="doc-meta">${esc(businessAddress)}</div>` : ''}
          ${biz.email || biz.phone ? `<div class="doc-meta">${esc([biz.email, biz.phone].filter(Boolean).join(' · '))}</div>` : ''}
          ${sellerTaxMeta ? `<div class="doc-meta">${sellerTaxMeta}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${accent}">${esc(titleLabel)}</div>
          <div class="doc-number">${esc(doc.number || 'DRAFT')}</div>
          ${statusBadge}
        </div>
      </div>`;
const rcmBanner = totals.rcm
    ? `<div class="doc-rcm-banner"><strong>Reverse Charge Mechanism (RCM): YES</strong> — GST of ${esc(formatMoney(totals.taxTotal, currency))} is payable directly by the recipient under reverse charge and is excluded from the payable total below.</div>`
: '';
const paymentBlock =
!isChallan && (biz.bankName || biz.bankAccount || biz.upiId || payUrl || qrHtml)
      ? `
      <div class="doc-pay-grid">
        <div class="doc-pay-info">
          <div class="doc-section-label">Payment Details</div>
          ${biz.bankHolder ? `<div><strong>Account Name:</strong> ${esc(biz.bankHolder)}</div>` : ''}
          ${biz.bankName ? `<div><strong>Bank:</strong> ${esc(biz.bankName)}</div>` : ''}
          ${biz.bankAccount ? `<div><strong>Account No.:</strong> ${esc(biz.bankAccount)}</div>` : ''}
          ${biz.bankIfscOrRouting ? `<div><strong>IFSC / Routing:</strong> ${esc(biz.bankIfscOrRouting)}</div>` : ''}
          ${biz.upiId ? `<div><strong>UPI ID:</strong> ${esc(biz.upiId)}</div>` : ''}
          ${
            doc.showPayLink && payUrl
              ? `<div class="doc-pay-link-row"><strong>Pay Online:</strong> <a href="${esc(payUrl)}" target="_blank" rel="noopener noreferrer" style="color:${accent}">${esc(payUrl)}</a></div>`
              : ''
          }
        </div>
        ${
          qrHtml
            ? `<div class="doc-qr-box">
${qrHtml}
<div class="doc-qr-caption">${esc(qrCaption)}</div>
              </div>`
            : ''
        }
      </div>`
: '';
const paymentsLog =
!isNonPayableDoc && doc.payments?.length
      ? `
      <div class="doc-payments-log">
        <div class="doc-section-label">Recorded Payments & TDS</div>
        ${doc.payments
          .map((p) => {
            const tds = Number(p.tdsAmount || 0);
            return `<div class="doc-pay-row">
              <span>${esc(formatDate(p.date))} · ${esc(p.method || 'Payment')}${p.note ? ' (' + esc(p.note) + ')' : ''}${tds > 0 ? ` · TDS: ${esc(formatMoney(tds, currency))}` : ''}</span>
<strong>${esc(formatMoney(p.amount, currency))}</strong>
            </div>`;
          })
          .join('')}
      </div>`
: '';
const signatureBlock =
sigSrc || sigText
      ? `
      <div class="doc-sig-box">
        <div class="doc-sig-label">For ${esc(biz.name || 'Authorized Signatory')}</div>
        ${sigSrc ? `<img class="doc-sig-img" src="${sigSrc}" alt="Signature" />` : `<div class="doc-sig-script">${esc(sigText)}</div>`}
        <div class="doc-sig-line">${isChallan ? 'Receiver / Authorized Signatory' : 'Authorized Signatory'}</div>
      </div>`
: '';
  return `
  <article class="doc-paper doc-tpl-${template} doc-fmt-${printFormat} ${effectiveStatus === 'void' ? 'doc-is-void' : ''}" style="--doc-accent:${accent}">
    ${template === 'studio' && printFormat !== 'thermal' ? `<div class="doc-top-bar" style="background:${accent}"></div>` : ''}
    ${headerHtml}
    ${rcmBanner}

    <div class="doc-parties">
      <div class="doc-bill-to">
        <div class="doc-section-label">${isQuote ? 'Prepared For' : isChallan ? 'Deliver To' : 'Bill To'}</div>
        <div class="doc-client-name">${esc(cli?.name || 'Select a Client')}</div>
        ${cli?.contactName ? `<div class="doc-meta">Attn: ${esc(cli.contactName)}</div>` : ''}
        ${clientAddress ? `<div class="doc-meta">${esc(clientAddress)}</div>` : ''}
        ${cli?.email ? `<div class="doc-meta">${esc(cli.email)}</div>` : ''}
        ${cli?.phone ? `<div class="doc-meta">${esc(cli.phone)}</div>` : ''}
        ${cli?.taxId ? `<div class="doc-meta">${isGstDoc ? 'GSTIN' : 'Tax ID'}: ${esc(cli.taxId)}</div>` : ''}
        ${cli?.shippingAddress ? `<div class="doc-meta doc-ship-meta"><strong>Ship To:</strong> ${esc(cli.shippingAddress)}</div>` : ''}
      </div>
      ${
        template === 'gst_boxed' && printFormat !== 'thermal'
          ? `<div class="doc-dates-card doc-gst-bal-box">
<div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${totals.rcm ? `<div class="doc-kv"><span>Reverse Charge</span><strong>Yes</strong></div>` : ''}
              ${totals.pricingMode === 'inclusive' ? `<div class="doc-kv"><span>Pricing</span><strong>Tax-Inclusive</strong></div>` : ''}
              ${!isNonPayableDoc ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : `<div class="doc-kv"><span>Total Value</span><strong style="color:${accent}">${esc(formatMoney(totals.total, currency))}</strong></div>`}
            </div>`
          : `<div class="doc-dates-card">
<div class="doc-kv"><span>Issue Date</span><strong>${esc(formatDate(doc.issueDate))}</strong></div>
<div class="doc-kv"><span>${isQuote ? 'Valid Until' : isChallan ? 'Dispatch Date' : 'Due Date'}</span><strong>${esc(formatDate(doc.dueDate))}</strong></div>
              ${doc.poNumber ? `<div class="doc-kv"><span>PO / Ref #</span><strong>${esc(doc.poNumber)}</strong></div>` : ''}
              ${isNote && doc.originalInvoiceNumber ? `<div class="doc-kv"><span>Against Inv #</span><strong>${esc(doc.originalInvoiceNumber)}</strong></div>` : ''}
              ${isNote && doc.originalInvoiceDate ? `<div class="doc-kv"><span>Orig. Date</span><strong>${esc(formatDate(doc.originalInvoiceDate))}</strong></div>` : ''}
              ${isGstDoc && posLabel ? `<div class="doc-kv"><span>Place of Supply</span><strong>${esc(posLabel)}</strong></div>` : ''}
<div class="doc-kv"><span>Currency</span><strong>${esc(currency)}</strong></div>
              ${totals.rcm ? `<div class="doc-kv"><span>Reverse Charge</span><strong>Yes (RCM)</strong></div>` : ''}
              ${!isNonPayableDoc ? `<div class="doc-kv"><span>Balance Due</span><strong style="color:${accent}">${esc(formatMoney(totals.balanceDue, currency))}</strong></div>` : ''}
            </div>`
      }
    </div>

    ${totals.pricingMode === 'inclusive' ? `<div class="doc-pricing-note">Rates entered are tax-inclusive; GST has been extracted for the taxable breakdown below.</div>` : ''}

    <div class="doc-table-wrap">
      <table class="doc-table">
        <thead>
          <tr>
            <th class="doc-th-desc">Description</th>
            ${showHsn ? '<th class="doc-th-hsn">HSN/SAC</th>' : ''}
            <th class="doc-th-num">Qty</th>
            <th class="doc-th-num">Rate</th>
            ${showItemDiscount ? '<th class="doc-th-num">Disc.</th>' : ''}
            ${showItemTax ? '<th class="doc-th-num">GST %</th>' : ''}
            <th class="doc-th-num">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows || `<tr><td colspan="${3 + (showHsn ? 1 : 0) + (showItemDiscount ? 1 : 0) + (showItemTax ? 1 : 0)}" class="doc-empty-row">No line items added yet.</td></tr>`}
        </tbody>
      </table>
    </div>

    <div class="doc-summary-wrap">
      <div class="doc-words-col">
        <div class="doc-section-label">Amount in Words</div>
        <div class="doc-words">${esc(amountInWords(totals.total, currency))}</div>
        ${paymentsLog}
      </div>
      <div class="doc-totals-col">
        <div class="doc-tot-row"><span>${totals.pricingMode === 'inclusive' ? 'Taxable Subtotal' : 'Subtotal'}</span><span>${esc(formatMoney(totals.subtotal, currency))}</span></div>
        ${totals.itemDiscountTotal > 0 ? `<div class="doc-tot-row"><span>Line Discounts</span><span>−${esc(formatMoney(totals.itemDiscountTotal, currency))}</span></div>` : ''}
        ${totals.docDiscountAmt > 0 ? `<div class="doc-tot-row"><span>Discount${doc.discountType === 'percent' ? ` (${esc(doc.discountValue)}%)` : ''}</span><span>−${esc(formatMoney(totals.docDiscountAmt, currency))}</span></div>` : ''}
        ${totals.taxLines.map((tl) => `<div class="doc-tot-row ${totals.rcm ? 'doc-tot-rcm' : ''}"><span>${esc(tl.label)}${totals.rcm ? ' (RCM*)' : ''}</span><span>${esc(formatMoney(tl.amount, currency))}</span></div>`).join('')}
        ${totals.shippingCharge > 0 ? `<div class="doc-tot-row"><span>Shipping / Addl.</span><span>${esc(formatMoney(totals.shippingCharge, currency))}</span></div>` : ''}
        ${totals.roundOffAmt !== 0 ? `<div class="doc-tot-row"><span>Round Off</span><span>${totals.roundOffAmt > 0 ? '+' : '−'}${esc(formatMoney(Math.abs(totals.roundOffAmt), currency))}</span></div>` : ''}
        <div class="doc-tot-grand" style="border-top-color:${accent}">
          <span>${totals.rcm ? 'Payable Total' : 'Total'}</span>
          <span>${esc(formatMoney(totals.total, currency))}</span>
        </div>
        ${!isNonPayableDoc && totals.netCashPaid > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>Cash Received</span><span>−${esc(formatMoney(totals.netCashPaid, currency))}</span></div>` : ''}
        ${!isNonPayableDoc && totals.tdsTotal > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>TDS Deducted</span><span>−${esc(formatMoney(totals.tdsTotal, currency))}</span></div>` : ''}
        ${
          !isNonPayableDoc && totals.amountPaid > 0
            ? `<div class="doc-tot-balance" style="background:${accent}14;color:${accent}">
<span>Balance Due</span>
<strong>${esc(formatMoney(totals.balanceDue, currency))}</strong>
              </div>`
            : ''
        }
      </div>
    </div>

    ${paymentBlock}

    <div class="doc-bottom-split">
      <div class="doc-footnotes">
        ${doc.notes ? `<div><div class="doc-section-label">Notes</div><p>${esc(doc.notes)}</p></div>` : ''}
        ${doc.terms ? `<div><div class="doc-section-label">Terms & Conditions</div><p>${esc(doc.terms)}</p></div>` : ''}
      </div>
      ${signatureBlock}
    </div>

    <div class="doc-footer">
      <span>${esc(biz.website || biz.email || '')}</span>
      ${showWatermark ? `<span class="doc-watermark">Created with <strong>${esc(APP_CONFIG.brandName)}</strong></span>` : `<span>Computer-generated ${esc(titleLabel.toLowerCase())}</span>`}
    </div>
  </article>`;
}
function renderClientStatementHtml(client, documents, business) {
const cur = client?.currency || business.defaultCurrency || 'INR';
const sorted = [...documents]
.filter((d) => getEffectiveStatus(d) !== 'void' && (d.currency || cur) === cur)
.sort((a, b) => (a.issueDate || '').localeCompare(b.issueDate || ''));
const otherCurrencyCount = documents.filter((d) => getEffectiveStatus(d) !== 'void' && (d.currency || cur) !== cur).length;
let billed = 0;
let credits = 0;
let paid = 0;
const rows = sorted
.map((doc) => {
const t = computeDocumentTotals(doc);
const isCredit = doc.type === 'credit_note';
if (isCredit) {
credits += t.total;
} else {
billed += t.total;
paid += t.amountPaid;
}
const typeLabel = isCredit ? 'CREDIT NOTE' : doc.type === 'debit_note' ? 'DEBIT NOTE' : getEffectiveStatus(doc).toUpperCase();
      return `<tr>
        <td>${esc(formatDate(doc.issueDate))}</td>
        <td><strong>${esc(doc.number)}</strong></td>
        <td>${esc(typeLabel)}</td>
        <td class="doc-td-num">${isCredit ? `−${esc(formatMoney(t.total, cur))}` : esc(formatMoney(t.total, cur))}</td>
        <td class="doc-td-num">${isCredit ? '—' : esc(formatMoney(t.amountPaid, cur))}</td>
        <td class="doc-td-num doc-td-amt">${isCredit ? `−${esc(formatMoney(t.total, cur))}` : esc(formatMoney(t.balanceDue, cur))}</td>
      </tr>`;
})
.join('');
const closing = Math.max(0, billed - credits - paid);
const accent = business.accentColor || '#2563eb';
  return `
    <article class="doc-paper doc-tpl-studio" style="--doc-accent:${esc(accent)}">
      <div class="doc-top-bar" style="background:${esc(accent)}"></div>
      <div class="doc-header">
        <div>
          <div class="doc-brand-name">${esc(business.name || 'Your Business')}</div>
          ${business.taxId ? `<div class="doc-meta">GSTIN: ${esc(business.taxId)}</div>` : ''}
          ${business.email ? `<div class="doc-meta">${esc(business.email)}</div>` : ''}
        </div>
        <div class="doc-title-col">
          <div class="doc-kicker" style="color:${esc(accent)}">ACCOUNT STATEMENT (${esc(cur)})</div>
          <div class="doc-number">${esc(client?.name || '')}</div>
          ${client?.taxId ? `<div class="doc-meta">GSTIN: ${esc(client.taxId)}</div>` : ''}
        </div>
      </div>
      <div class="doc-table-wrap">
        <table class="doc-table">
          <thead>
            <tr><th>Date</th><th>Document #</th><th>Type / Status</th><th class="doc-th-num">Billed</th><th class="doc-th-num">Paid + TDS</th><th class="doc-th-num">Balance</th></tr>
          </thead>
          <tbody>${rows || `<tr><td colspan="6" class="doc-empty-row">No ${esc(cur)} invoices or notes for this client.</td></tr>`}</tbody>
        </table>
      </div>
      <div class="doc-totals-col" style="max-width:300px;margin-left:auto;">
        <div class="doc-tot-row"><span>Total Billed</span><strong>${esc(formatMoney(billed, cur))}</strong></div>
        ${credits > 0 ? `<div class="doc-tot-row doc-tot-paid"><span>Less: Credit Notes</span><strong>−${esc(formatMoney(credits, cur))}</strong></div>` : ''}
        <div class="doc-tot-row doc-tot-paid"><span>Total Received (incl. TDS)</span><strong>${esc(formatMoney(paid, cur))}</strong></div>
        <div class="doc-tot-grand"><span>Closing Balance</span><span>${esc(formatMoney(closing, cur))}</span></div>
      </div>
      ${otherCurrencyCount > 0 ? `<p class="doc-meta" style="margin-top:12px;">Note: ${otherCurrencyCount} document(s) in other currencies are excluded from this ${esc(cur)} statement.</p>` : ''}
    </article>`;
}
Object.defineProperty(__exp, "renderDocumentHtml", { get: () => renderDocumentHtml, enumerable: true });
Object.defineProperty(__exp, "renderClientStatementHtml", { get: () => renderClientStatementHtml, enumerable: true });
Object.defineProperty(__exp, "INVOICE_TEMPLATES", { get: () => INVOICE_TEMPLATES, enumerable: true });
Object.defineProperty(__exp, "PRINT_FORMATS", { get: () => PRINT_FORMATS, enumerable: true });
};
__mods["src/lib/india.js"] = function(__exp, __req) {
const INDIAN_STATES = [
{ code: '01', name: 'Jammu & Kashmir' },
{ code: '02', name: 'Himachal Pradesh' },
{ code: '03', name: 'Punjab' },
{ code: '04', name: 'Chandigarh' },
{ code: '05', name: 'Uttarakhand' },
{ code: '06', name: 'Haryana' },
{ code: '07', name: 'Delhi' },
{ code: '08', name: 'Rajasthan' },
{ code: '09', name: 'Uttar Pradesh' },
{ code: '10', name: 'Bihar' },
{ code: '11', name: 'Sikkim' },
{ code: '12', name: 'Arunachal Pradesh' },
{ code: '13', name: 'Nagaland' },
{ code: '14', name: 'Manipur' },
{ code: '15', name: 'Mizoram' },
{ code: '16', name: 'Tripura' },
{ code: '17', name: 'Meghalaya' },
{ code: '18', name: 'Assam' },
{ code: '19', name: 'West Bengal' },
{ code: '20', name: 'Jharkhand' },
{ code: '21', name: 'Odisha' },
{ code: '22', name: 'Chhattisgarh' },
{ code: '23', name: 'Madhya Pradesh' },
{ code: '24', name: 'Gujarat' },
{ code: '26', name: 'Dadra & Nagar Haveli and Daman & Diu' },
{ code: '27', name: 'Maharashtra' },
{ code: '29', name: 'Karnataka' },
{ code: '30', name: 'Goa' },
{ code: '31', name: 'Lakshadweep' },
{ code: '32', name: 'Kerala' },
{ code: '33', name: 'Tamil Nadu' },
{ code: '34', name: 'Puducherry' },
{ code: '35', name: 'Andaman & Nicobar Islands' },
{ code: '36', name: 'Telangana' },
{ code: '37', name: 'Andhra Pradesh' },
{ code: '38', name: 'Ladakh' },
{ code: '97', name: 'Other Territory' },
];
const COMMON_SAC_CODES = [
{ code: '998314', label: 'IT Design & Software Development' },
{ code: '998313', label: 'IT Consulting & Support' },
{ code: '998361', label: 'Advertising & Digital Marketing' },
{ code: '998391', label: 'Graphic / UI / UX Design' },
{ code: '998386', label: 'Photography & Video Editing' },
{ code: '998311', label: 'Management Consulting' },
{ code: '998222', label: 'Accounting & Bookkeeping' },
{ code: '999293', label: 'Coaching / Training / Tutoring' },
{ code: '998399', label: 'Other Professional Services' },
];
const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
function getStateByCode(code) {
const c = String(code || '').padStart(2, '0');
return INDIAN_STATES.find((s) => s.code === c) || null;
}
function getStateByName(name) {
const n = String(name || '').trim().toLowerCase();
if (!n) return null;
return INDIAN_STATES.find((s) => s.name.toLowerCase() === n) || null;
}
function computeGstinCheckDigit(first14) {
const s = String(first14 || '').toUpperCase();
if (s.length !== 14) return '';
let factor = 2;
let sum = 0;
for (let i = 13; i >= 0; i--) {
const codePoint = GSTIN_CHARS.indexOf(s[i]);
if (codePoint < 0) return '';
let addend = factor * codePoint;
factor = factor === 2 ? 1 : 2;
addend = Math.floor(addend / 36) + (addend % 36);
sum += addend;
}
const rem = sum % 36;
const check = (36 - rem) % 36;
return GSTIN_CHARS[check];
}
function validateGstin(raw) {
const gstin = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
if (!gstin) {
return { valid: false, empty: true, formatOk: false, checksumOk: false, stateCode: '', stateName: '', pan: '', message: '' };
}
if (gstin.length !== 15) {
return {
valid: false,
empty: false,
formatOk: false,
checksumOk: false,
stateCode: '',
stateName: '',
pan: '',
      message: `GSTIN must be 15 characters (${gstin.length}/15).`,
};
}
const stateCode = gstin.slice(0, 2);
const state = getStateByCode(stateCode);
const formatOk = GSTIN_REGEX.test(gstin);
const pan = gstin.slice(2, 12);
if (!formatOk || !state) {
return {
valid: false,
empty: false,
formatOk: false,
checksumOk: false,
stateCode: state ? state.code : '',
stateName: state ? state.name : '',
pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan) ? pan : '',
      message: !state ? `Unknown GST state code "${stateCode}".` : 'Enter a valid 15-character GSTIN.',
};
}
const expected = computeGstinCheckDigit(gstin.slice(0, 14));
const checksumOk = expected === gstin[14];
return {
valid: checksumOk,
empty: false,
formatOk: true,
checksumOk,
stateCode: state.code,
stateName: state.name,
pan,
message: checksumOk
      ? `Valid GSTIN · ${state.name} (${state.code})`
      : `Checksum mismatch (expected last character "${expected}"). Double-check your GSTIN.`,
};
}
function resolveGstMode({ business, client, placeOfSupply }) {
if (!business) return 'gst_intra';
if (business.gstRegistered === false && business.defaultTaxMode === 'none') return 'none';
if (business.defaultTaxMode === 'none') return 'none';
if (business.defaultTaxMode === 'flat') return 'flat';
const sellerCode = business.stateCode || getStateByName(business.state)?.code || validateGstin(business.taxId).stateCode || '';
const supplyCode =
getStateByCode(placeOfSupply)?.code ||
getStateByName(placeOfSupply)?.code ||
client?.stateCode ||
getStateByName(client?.state)?.code ||
validateGstin(client?.taxId).stateCode ||
'';
if (sellerCode && supplyCode) {
return sellerCode === supplyCode ? 'gst_intra' : 'gst_inter';
}
return business.defaultTaxMode === 'gst_inter' ? 'gst_inter' : 'gst_intra';
}
function formatPlaceOfSupply(stateCodeOrName) {
const s = getStateByCode(stateCodeOrName) || getStateByName(stateCodeOrName);
  return s ? `${s.name} (${s.code})` : String(stateCodeOrName || '');
}
Object.defineProperty(__exp, "getStateByCode", { get: () => getStateByCode, enumerable: true });
Object.defineProperty(__exp, "getStateByName", { get: () => getStateByName, enumerable: true });
Object.defineProperty(__exp, "computeGstinCheckDigit", { get: () => computeGstinCheckDigit, enumerable: true });
Object.defineProperty(__exp, "validateGstin", { get: () => validateGstin, enumerable: true });
Object.defineProperty(__exp, "resolveGstMode", { get: () => resolveGstMode, enumerable: true });
Object.defineProperty(__exp, "formatPlaceOfSupply", { get: () => formatPlaceOfSupply, enumerable: true });
Object.defineProperty(__exp, "INDIAN_STATES", { get: () => INDIAN_STATES, enumerable: true });
Object.defineProperty(__exp, "COMMON_SAC_CODES", { get: () => COMMON_SAC_CODES, enumerable: true });
};
__mods["src/lib/license.js"] = function(__exp, __req) {
const { APP_CONFIG } = __req("src/config/pricing.js");
const { LICENSE_KEY, countDocsInCurrentMonth, getState } = __req("src/lib/store.js");
function defaultLicense() {
return {
plan: 'free', // 'free' | 'pro_preview' | 'pro_verified'
key: '',
customerEmail: '',
activatedAt: '',
};
}
function loadLicense() {
if (typeof localStorage === 'undefined') return defaultLicense();
try {
const raw = localStorage.getItem(LICENSE_KEY);
if (!raw) return defaultLicense();
const parsed = JSON.parse(raw);
if (!parsed || typeof parsed !== 'object') return defaultLicense();
return { ...defaultLicense(), ...parsed };
} catch {
return defaultLicense();
}
}
let licenseState = loadLicense();
const listeners = new Set();
function saveLicense() {
if (typeof localStorage === 'undefined') return;
try {
localStorage.setItem(LICENSE_KEY, JSON.stringify(licenseState));
} catch {
}
}
function notify() {
for (const fn of listeners) fn(licenseState);
}
function subscribeLicense(fn) {
listeners.add(fn);
return () => listeners.delete(fn);
}
function getLicense() {
return licenseState;
}
function isPro() {
if (APP_CONFIG.freeForNow) return true;
return licenseState.plan === 'pro_preview' || licenseState.plan === 'pro_verified';
}
function isFreeForNow() {
return Boolean(APP_CONFIG.freeForNow);
}
function isPreviewPro() {
return licenseState.plan === 'pro_preview';
}
function setProPreview(enabled) {
if (enabled) {
licenseState = {
plan: 'pro_preview',
key: '',
customerEmail: 'Local Preview Mode',
activatedAt: new Date().toISOString(),
};
} else {
licenseState = defaultLicense();
}
saveLicense();
notify();
}
function clearLicense() {
licenseState = defaultLicense();
saveLicense();
notify();
}
async function activateLicenseKey(rawKey) {
const key = String(rawKey || '').trim();
if (!key || key.length < 6) {
return { ok: false, message: 'Please enter a valid license key.' };
}
const { mode, verifyEndpoint, productId } = APP_CONFIG.licensing;
if (mode !== 'custom_worker' || !verifyEndpoint) {
return {
ok: false,
message:
'Live license verification is not connected yet. Add your verifyEndpoint in src/config/pricing.js (see MONETIZATION.md), or use "Try Pro Preview" to test Pro features locally.',
};
}
try {
const res = await fetch(verifyEndpoint, {
method: 'POST',
headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ licenseKey: key, product: productId }),
});
const data = await res.json();
if (!res.ok || !data?.valid) {
return { ok: false, message: data?.message || 'License key could not be verified.' };
}
licenseState = {
plan: 'pro_verified',
key,
customerEmail: data.customerEmail || '',
activatedAt: new Date().toISOString(),
};
saveLicense();
notify();
return { ok: true, message: 'Pro license activated! All Pro features are unlocked.' };
} catch {
return { ok: false, message: 'Could not reach the license server. Check your internet connection or endpoint URL.' };
}
}
function checkClientLimit(state = getState()) {
if (isPro()) return { allowed: true, current: state.clients.length, max: Infinity };
const max = APP_CONFIG.freeLimits.maxClients;
const current = state.clients.length;
return { allowed: current < max, current, max };
}
function checkDocLimit(state = getState()) {
if (isPro()) return { allowed: true, current: countDocsInCurrentMonth(state.documents), max: Infinity };
const max = APP_CONFIG.freeLimits.maxDocsPerMonth;
const current = countDocsInCurrentMonth(state.documents);
return { allowed: current < max, current, max };
}
function canUseFeature(feature) {
if (isPro()) return true;
const map = {
removeBranding: APP_CONFIG.freeLimits.allowWatermarkRemoval,
logoUpload: APP_CONFIG.freeLimits.allowLogoUpload,
recurring: APP_CONFIG.freeLimits.allowRecurring,
expenses: APP_CONFIG.freeLimits.allowExpenses,
taxExport: APP_CONFIG.freeLimits.allowTaxExport,
};
return Boolean(map[feature]);
}
Object.defineProperty(__exp, "subscribeLicense", { get: () => subscribeLicense, enumerable: true });
Object.defineProperty(__exp, "getLicense", { get: () => getLicense, enumerable: true });
Object.defineProperty(__exp, "isPro", { get: () => isPro, enumerable: true });
Object.defineProperty(__exp, "isFreeForNow", { get: () => isFreeForNow, enumerable: true });
Object.defineProperty(__exp, "isPreviewPro", { get: () => isPreviewPro, enumerable: true });
Object.defineProperty(__exp, "setProPreview", { get: () => setProPreview, enumerable: true });
Object.defineProperty(__exp, "clearLicense", { get: () => clearLicense, enumerable: true });
Object.defineProperty(__exp, "activateLicenseKey", { get: () => activateLicenseKey, enumerable: true });
Object.defineProperty(__exp, "checkClientLimit", { get: () => checkClientLimit, enumerable: true });
Object.defineProperty(__exp, "checkDocLimit", { get: () => checkDocLimit, enumerable: true });
Object.defineProperty(__exp, "canUseFeature", { get: () => canUseFeature, enumerable: true });
};
__mods["src/lib/qr.js"] = function(__exp, __req) {
const EXP = new Uint8Array(512);
const LOG = new Uint8Array(256);
(() => {
let x = 1;
for (let i = 0; i < 255; i++) {
EXP[i] = x;
LOG[x] = i;
x <<= 1;
if (x & 0x100) x ^= 0x11d;
}
for (let i = 255; i < 512; i++) {
EXP[i] = EXP[i - 255];
}
})();
function gfMul(a, b) {
if (a === 0 || b === 0) return 0;
return EXP[LOG[a] + LOG[b]];
}
function polyMul(p, q) {
const out = new Uint8Array(p.length + q.length - 1);
for (let i = 0; i < p.length; i++) {
for (let j = 0; j < q.length; j++) {
out[i + j] ^= gfMul(p[i], q[j]);
}
}
return out;
}
function rsGeneratorPoly(degree) {
let poly = new Uint8Array([1]);
for (let i = 0; i < degree; i++) {
poly = polyMul(poly, new Uint8Array([1, EXP[i]]));
}
return poly;
}
function rsComputeEcc(data, ecCount) {
const gen = rsGeneratorPoly(ecCount);
const rem = new Uint8Array(ecCount);
for (let i = 0; i < data.length; i++) {
const factor = data[i] ^ rem[0];
rem.copyWithin(0, 1);
rem[ecCount - 1] = 0;
if (factor !== 0) {
for (let j = 0; j < ecCount; j++) {
rem[j] ^= gfMul(gen[j + 1], factor);
}
}
}
return rem;
}
const VERSION_SPECS_M = [
null,
[1, 16, 10, [[1, 16]], []],
[2, 28, 16, [[1, 28]], [6, 18]],
[3, 44, 26, [[1, 44]], [6, 22]],
[4, 64, 18, [[2, 32]], [6, 26]],
[5, 86, 24, [[2, 43]], [6, 30]],
[6, 108, 16, [[4, 27]], [6, 34]],
[7, 124, 18, [[4, 31]], [6, 22, 38]],
[8, 154, 22, [[2, 38], [2, 39]], [6, 24, 42]],
[9, 182, 22, [[3, 36], [2, 37]], [6, 26, 46]],
[10, 216, 26, [[4, 43], [1, 44]], [6, 28, 50]],
];
function selectVersion(byteLen) {
for (let v = 1; v < VERSION_SPECS_M.length; v++) {
const dataCodewords = VERSION_SPECS_M[v][1];
const countBits = v <= 9 ? 8 : 16;
const totalBitsNeeded = 4 + countBits + byteLen * 8;
if (totalBitsNeeded <= dataCodewords * 8) {
return v;
}
}
throw new Error('QR payload exceeds supported Version 10 capacity (213 bytes).');
}
function encodeBytes(bytes, version) {
const [, totalDataCodewords, ecPerBlock, groups] = VERSION_SPECS_M[version];
const bits = [];
const pushBits = (val, len) => {
for (let i = len - 1; i >= 0; i--) {
bits.push((val >>> i) & 1);
}
};
pushBits(0b0100, 4);
pushBits(bytes.length, version <= 9 ? 8 : 16);
for (let i = 0; i < bytes.length; i++) {
pushBits(bytes[i], 8);
}
const capacityBits = totalDataCodewords * 8;
const termLen = Math.min(4, capacityBits - bits.length);
for (let i = 0; i < termLen; i++) bits.push(0);
while (bits.length % 8 !== 0) bits.push(0);
const data = new Uint8Array(totalDataCodewords);
for (let i = 0; i < bits.length / 8; i++) {
let b = 0;
for (let j = 0; j < 8; j++) b = (b << 1) | bits[i * 8 + j];
data[i] = b;
}
let padToggle = 0;
for (let i = bits.length / 8; i < totalDataCodewords; i++) {
data[i] = padToggle % 2 === 0 ? 0xec : 0x11;
padToggle++;
}
const dataBlocks = [];
const ecBlocks = [];
let offset = 0;
for (const [count, len] of groups) {
for (let b = 0; b < count; b++) {
const slice = data.slice(offset, offset + len);
offset += len;
dataBlocks.push(slice);
ecBlocks.push(rsComputeEcc(slice, ecPerBlock));
}
}
const out = [];
const maxDataLen = Math.max(...dataBlocks.map((bl) => bl.length));
for (let i = 0; i < maxDataLen; i++) {
for (const bl of dataBlocks) {
if (i < bl.length) out.push(bl[i]);
}
}
for (let i = 0; i < ecPerBlock; i++) {
for (const ec of ecBlocks) {
out.push(ec[i]);
}
}
return new Uint8Array(out);
}
function formatBits(maskPattern) {
const ecBits = 0b00; // Level M
const data = (ecBits << 3) | (maskPattern & 7);
let rem = data << 10;
for (let i = 14; i >= 10; i--) {
if ((rem >>> i) & 1) {
rem ^= 0x537 << (i - 10);
}
}
return (((data << 10) | rem) ^ 0x5412) & 0x7fff;
}
function versionBits(version) {
let rem = version << 12;
for (let i = 17; i >= 12; i--) {
if ((rem >>> i) & 1) {
rem ^= 0x1f25 << (i - 12);
}
}
return ((version << 12) | rem) & 0x3ffff;
}
function maskBit(mask, r, c) {
switch (mask) {
case 0: return (r + c) % 2 === 0;
case 1: return r % 2 === 0;
case 2: return c % 3 === 0;
case 3: return (r + c) % 3 === 0;
case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
default: return false;
}
}
function penaltyScore(grid, size) {
let score = 0;
const evalRuns = (isRow) => {
for (let i = 0; i < size; i++) {
let runColor = isRow ? grid[i][0] : grid[0][i];
let runLen = 1;
for (let j = 1; j < size; j++) {
const val = isRow ? grid[i][j] : grid[j][i];
if (val === runColor) {
runLen++;
} else {
if (runLen >= 5) score += 3 + (runLen - 5);
runColor = val;
runLen = 1;
}
}
if (runLen >= 5) score += 3 + (runLen - 5);
}
};
evalRuns(true);
evalRuns(false);
for (let r = 0; r < size - 1; r++) {
for (let c = 0; c < size - 1; c++) {
const v = grid[r][c];
if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
score += 3;
}
}
}
const matchPattern = (arr, start) => {
let a = true;
let b = true;
const p1 = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0];
const p2 = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
for (let k = 0; k < 11; k++) {
if (arr[start + k] !== p1[k]) a = false;
if (arr[start + k] !== p2[k]) b = false;
if (!a && !b) return false;
}
return true;
};
const colBuf = new Uint8Array(size);
for (let i = 0; i < size; i++) {
for (let c = 0; c <= size - 11; c++) {
if (matchPattern(grid[i], c)) score += 40;
}
for (let r = 0; r < size; r++) colBuf[r] = grid[r][i];
for (let r = 0; r <= size - 11; r++) {
if (matchPattern(colBuf, r)) score += 40;
}
}
let dark = 0;
for (let r = 0; r < size; r++) {
for (let c = 0; c < size; c++) dark += grid[r][c];
}
const pct = (dark * 100) / (size * size);
const k = Math.floor(Math.abs(pct - 50) / 5);
score += k * 10;
return score;
}
function createBaseMatrix(version) {
const size = 17 + version * 4;
const grid = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
const reserved = Array.from({ length: size }, () => new Uint8Array(size));
const setModule = (r, c, val, isFunc = true) => {
if (r < 0 || c < 0 || r >= size || c >= size) return;
grid[r][c] = val ? 1 : 0;
if (isFunc) reserved[r][c] = 1;
};
const drawFinder = (top, left) => {
for (let r = -1; r <= 7; r++) {
for (let c = -1; c <= 7; c++) {
const rr = top + r;
const cc = left + c;
if (rr < 0 || cc < 0 || rr >= size || cc >= size) continue;
const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
const onBorder = r === 0 || r === 6 || c === 0 || c === 6;
const inCore = r >= 2 && r <= 4 && c >= 2 && c <= 4;
setModule(rr, cc, inOuter && (onBorder || inCore), true);
}
}
};
drawFinder(0, 0);
drawFinder(0, size - 7);
drawFinder(size - 7, 0);
for (let i = 8; i < size - 8; i++) {
setModule(6, i, i % 2 === 0, true);
setModule(i, 6, i % 2 === 0, true);
}
const centers = VERSION_SPECS_M[version][4];
for (let i = 0; i < centers.length; i++) {
for (let j = 0; j < centers.length; j++) {
const cy = centers[i];
const cx = centers[j];
if ((i === 0 && j === 0) || (i === 0 && j === centers.length - 1) || (i === centers.length - 1 && j === 0)) {
continue;
}
for (let r = -2; r <= 2; r++) {
for (let c = -2; c <= 2; c++) {
const isDark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
setModule(cy + r, cx + c, isDark, true);
}
}
}
}
setModule(4 * version + 9, 8, 1, true);
for (let i = 0; i <= 8; i++) {
if (i !== 6) {
reserved[8][i] = 1;
reserved[i][8] = 1;
}
}
for (let i = 0; i < 8; i++) {
reserved[8][size - 1 - i] = 1;
}
for (let i = 0; i < 7; i++) {
reserved[size - 1 - i][8] = 1;
}
if (version >= 7) {
const vBits = versionBits(version);
for (let i = 0; i < 18; i++) {
const bit = (vBits >>> i) & 1;
const a = size - 11 + (i % 3);
const b = Math.floor(i / 3);
setModule(b, a, bit, true);
setModule(a, b, bit, true);
}
}
return { size, grid, reserved };
}
function writeFormatInfo(grid, size, mask) {
const bits = formatBits(mask);
for (let i = 0; i < 15; i++) {
const bit = (bits >>> i) & 1;
if (i < 6) {
grid[i][8] = bit;
} else if (i < 8) {
grid[i + 1][8] = bit;
} else {
grid[size - 15 + i][8] = bit;
}
if (i < 8) {
grid[8][size - i - 1] = bit;
} else if (i < 9) {
grid[8][15 - i] = bit;
} else {
grid[8][14 - i] = bit;
}
}
}
function placeDataBits(grid, reserved, size, codewords) {
let bitIndex = 0;
const totalBits = codewords.length * 8;
let upward = true;
for (let col = size - 1; col >= 1; col -= 2) {
if (col === 6) col--; // Skip vertical timing column
for (let step = 0; step < size; step++) {
const r = upward ? size - 1 - step : step;
for (let dc = 0; dc < 2; dc++) {
const c = col - dc;
if (!reserved[r][c]) {
let bit = 0;
if (bitIndex < totalBits) {
bit = (codewords[bitIndex >>> 3] >>> (7 - (bitIndex & 7))) & 1;
bitIndex++;
}
grid[r][c] = bit;
}
}
}
upward = !upward;
}
}
function utf8Bytes(str) {
if (typeof TextEncoder !== 'undefined') {
return new TextEncoder().encode(String(str));
}
const encoded = unescape(encodeURIComponent(String(str)));
const out = new Uint8Array(encoded.length);
for (let i = 0; i < encoded.length; i++) out[i] = encoded.charCodeAt(i);
return out;
}
function encodeQrMatrix(text) {
const bytes = utf8Bytes(text);
const version = selectVersion(bytes.length);
const codewords = encodeBytes(bytes, version);
const { size, grid: base, reserved } = createBaseMatrix(version);
placeDataBits(base, reserved, size, codewords);
let bestMask = 0;
let bestScore = Infinity;
let bestGrid = null;
for (let mask = 0; mask < 8; mask++) {
const candidate = base.map((row) => Uint8Array.from(row));
for (let r = 0; r < size; r++) {
for (let c = 0; c < size; c++) {
if (!reserved[r][c] && maskBit(mask, r, c)) {
candidate[r][c] ^= 1;
}
}
}
writeFormatInfo(candidate, size, mask);
const s = penaltyScore(candidate, size);
if (s < bestScore) {
bestScore = s;
bestMask = mask;
bestGrid = candidate;
}
}
return { version, size, mask: bestMask, matrix: bestGrid };
}
function qrSvg(text, sizePx = 112, fg = '#0f172a', bg = '#ffffff') {
try {
const { size, matrix } = encodeQrMatrix(text);
const margin = 4;
const total = size + margin * 2;
let paths = '';
for (let r = 0; r < size; r++) {
let c = 0;
while (c < size) {
if (matrix[r][c] === 1) {
let run = 1;
while (c + run < size && matrix[r][c + run] === 1) run++;
          paths += `M${c + margin},${r + margin}h${run}v1h-${run}z`;
c += run;
} else {
c++;
}
}
}
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="${sizePx}" height="${sizePx}" shape-rendering="crispEdges" role="img" aria-label="Payment QR code"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${paths}" fill="${fg}"/></svg>`;
} catch {
return '';
}
}
Object.defineProperty(__exp, "rsGeneratorPoly", { get: () => rsGeneratorPoly, enumerable: true });
Object.defineProperty(__exp, "rsComputeEcc", { get: () => rsComputeEcc, enumerable: true });
Object.defineProperty(__exp, "formatBits", { get: () => formatBits, enumerable: true });
Object.defineProperty(__exp, "versionBits", { get: () => versionBits, enumerable: true });
Object.defineProperty(__exp, "encodeQrMatrix", { get: () => encodeQrMatrix, enumerable: true });
Object.defineProperty(__exp, "qrSvg", { get: () => qrSvg, enumerable: true });
};
__req("src/landing_entry.js");
})();