import { APP_CONFIG } from '../config/pricing.js';
import {
  createOrOpenLocalProfile,
  getAuthMode,
  isFirebaseConfigured,
  listLocalAccounts,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
} from '../lib/auth.js';
import { esc } from '../lib/format.js';
import { googleIcon, icon } from '../lib/icons.js';

let authTab = 'signup'; // 'signup' | 'signin'
let showPass = false;
let errorMsg = '';
let infoMsg = '';
let showLocalGoogleForm = false;

export function renderAuthView(params) {
  const mode = getAuthMode();
  const firebaseReady = isFirebaseConfigured();
  const next = params?.get('next') || '/setup';
  const existingAccounts = mode === 'local' ? listLocalAccounts() : [];
  const isDark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';

  return `
    <div class="bc-auth-page">
      <div class="bc-auth-left">
        <a href="#/" class="bc-brand bc-auth-brand" aria-label="BillCraft Home">
          <span class="bc-nav-brand-icon">${icon('logo', 34)}</span>
          <span class="bc-brand-wordmark">
            <strong>${esc(APP_CONFIG.brandName)}</strong>
            <small>Business Workspace</small>
          </span>
        </a>

        <div class="bc-auth-pitch">
          <span class="bc-auth-kicker">${icon('sparkle', 14)} 100% Free · INR &amp; India GST Ready</span>
          <h1>Create GST invoices your clients trust &amp; pay fast.</h1>
          <p>Sign in once, enter your company &amp; GST details in our 60-second guided setup, and start generating clean A4, A5, and 80mm PDFs with scannable UPI QR codes.</p>
          <ul class="bc-auth-checks">
            <li>${icon('checkCircle', 17)} <span>Auto CGST + SGST vs IGST based on client state</span></li>
            <li>${icon('checkCircle', 17)} <span>Live Mod-36 GSTIN validation &amp; HSN/SAC codes</span></li>
            <li>${icon('checkCircle', 17)} <span>Scannable UPI QR &amp; WhatsApp payment reminders</span></li>
            <li>${icon('checkCircle', 17)} <span>GSTR-1 JSON, inventory tracking &amp; P&amp;L reports</span></li>
          </ul>
          <div class="bc-auth-stats" aria-label="Key product highlights">
            <div class="bc-auth-stat">
              <strong>₹0</strong>
              <span>Core features free</span>
            </div>
            <div class="bc-auth-stat">
              <strong>No marks</strong>
              <span>Zero watermarks</span>
            </div>
            <div class="bc-auth-stat">
              <strong>60 sec</strong>
              <span>Guided GST setup</span>
            </div>
          </div>
        </div>

        <div class="bc-auth-footnote">
          ${icon('shield', 16)}
          <span>${firebaseReady ? 'Secured with Google & Firebase Cloud Auth. Business records stay local in your browser unless you opt into Cloud Sync.' : 'Local mode active: passwords are salted & hashed with Web Crypto PBKDF2-SHA256 inside your browser. Connect Firebase anytime (see AUTH_SETUP.md) for live cloud Google login.'}</span>
        </div>
      </div>

      <div class="bc-auth-right">
        <div class="bc-auth-topbar">
          <a href="#/" class="bc-auth-back">${icon('arrowLeft', 15)} Back to Home</a>
          <button type="button" class="bc-nav-util-btn" id="auth-theme-btn" aria-label="Toggle ${isDark ? 'light' : 'dark'} theme" title="Toggle ${isDark ? 'light' : 'dark'} theme">
            ${icon(isDark ? 'sun' : 'moon', 16)}
          </button>
        </div>

        <div class="bc-auth-card">
          <div class="bc-auth-head">
            <h2>${authTab === 'signup' ? 'Create your free profile' : 'Welcome back'}</h2>
            <p>${authTab === 'signup' ? 'Next step: enter your company & GST details to make your first invoice.' : 'Sign in to access your saved invoices, clients, and GST reports.'}</p>
          </div>

          <button type="button" class="bc-google-btn" id="auth-google-btn">
            ${googleIcon(18)}
            <span>${authTab === 'signup' ? 'Create profile with Google' : 'Continue with Google'}</span>
          </button>

          ${
            !firebaseReady && showLocalGoogleForm
              ? `<form class="bc-local-google-box" id="local-google-form">
                  <div class="bc-text-xs bc-warn-note">
                    ${icon('alert', 13)} Live Google OAuth is not connected yet (add Firebase keys in <code>src/config/pricing.js</code>, see <code>AUTH_SETUP.md</code>). Create a <strong>local offline profile</strong> below to test the exact profile &amp; wizard flow now:
                  </div>
                  <label class="bc-field"><span>Full Name *</span><input type="text" name="name" class="bc-input" required placeholder="e.g. Rohan Sharma" /></label>
                  <label class="bc-field"><span>Email *</span><input type="email" name="email" class="bc-input" required placeholder="you@gmail.com" /></label>
                  <button type="submit" class="bc-btn bc-btn-primary bc-btn-block">Create Local Profile &amp; Continue</button>
                </form>`
              : ''
          }

          <div class="bc-divider"><span>or use email &amp; password</span></div>

          <div class="bc-seg bc-seg-full" style="margin-bottom:16px;" role="tablist" aria-label="Account mode">
            <button type="button" role="tab" aria-selected="${authTab === 'signup'}" class="bc-seg-btn ${authTab === 'signup' ? 'active' : ''}" data-auth-tab="signup">Create Account</button>
            <button type="button" role="tab" aria-selected="${authTab === 'signin'}" class="bc-seg-btn ${authTab === 'signin' ? 'active' : ''}" data-auth-tab="signin">Sign In</button>
          </div>

          ${errorMsg ? `<div class="bc-auth-alert bc-auth-error" role="alert">${icon('alert', 15)} <span>${esc(errorMsg)}</span></div>` : ''}
          ${infoMsg ? `<div class="bc-auth-alert bc-auth-info" role="status">${icon('checkCircle', 15)} <span>${esc(infoMsg)}</span></div>` : ''}

          <form class="bc-form-stack" id="auth-email-form" data-next="${esc(next)}">
            ${
              authTab === 'signup'
                ? `<label class="bc-field">
                    <span>Your Full Name *</span>
                    <input type="text" name="name" class="bc-input" required placeholder="e.g. Priya Verma" autocomplete="name" />
                  </label>`
                : ''
            }
            <label class="bc-field">
              <span>Email Address *</span>
              <input type="email" name="email" class="bc-input" required placeholder="you@company.com" autocomplete="email" />
            </label>
            <label class="bc-field">
              <span>Password *</span>
              <div class="bc-pass-wrap">
                <input type="${showPass ? 'text' : 'password'}" name="password" class="bc-input" required minlength="6" placeholder="${authTab === 'signup' ? 'Min 6 characters' : 'Enter password'}" autocomplete="${authTab === 'signup' ? 'new-password' : 'current-password'}" />
                <button type="button" class="bc-pass-eye" id="toggle-pass-btn" aria-label="${showPass ? 'Hide' : 'Show'} password">${icon(showPass ? 'eyeOff' : 'eye', 17)}</button>
              </div>
            </label>
            ${
              authTab === 'signin'
                ? `<div class="bc-right"><button type="button" class="bc-link-btn bc-text-xs" id="forgot-pass-btn">Forgot password?</button></div>`
                : ''
            }
            <button type="submit" class="bc-btn bc-btn-primary bc-btn-block bc-auth-submit">
              ${authTab === 'signup' ? 'Create Account & Setup Business' : 'Sign In'} ${icon('arrowRight', 16)}
            </button>
          </form>

          <div class="bc-auth-card-foot">
            Your business data belongs to you. <a href="#/privacy">Read how privacy &amp; backups work</a>.
          </div>

          ${
            existingAccounts.length
              ? `<div class="bc-saved-accts">
                  <div class="bc-text-xs bc-text-muted">Saved local profiles on this browser:</div>
                  <div class="bc-acct-chips">
                    ${existingAccounts
                      .map((a) => `<span class="bc-chip">${esc(a.name)} · ${esc(a.email)} (${a.provider === 'local_email' ? 'Email' : 'Profile'})</span>`)
                      .join('')}
                  </div>
                </div>`
              : ''
          }
        </div>
      </div>
    </div>
  `;
}

export function bindAuthEvents(root, ctx, params) {
  const next = params?.get('next') || '/setup';

  root.querySelector('#auth-theme-btn')?.addEventListener('click', () => {
    ctx.updateState((s) => {
      s.ui.theme = s.ui.theme === 'dark' ? 'light' : 'dark';
    });
  });

  root.querySelectorAll('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      authTab = btn.dataset.authTab;
      errorMsg = '';
      infoMsg = '';
      ctx.rerender();
    });
  });

  root.querySelector('#toggle-pass-btn')?.addEventListener('click', () => {
    showPass = !showPass;
    const input = root.querySelector('input[name="password"]');
    if (input) input.type = showPass ? 'text' : 'password';
    const btn = root.querySelector('#toggle-pass-btn');
    if (btn) btn.innerHTML = icon(showPass ? 'eyeOff' : 'eye', 16);
  });

  root.querySelector('#auth-google-btn')?.addEventListener('click', async () => {
    errorMsg = '';
    infoMsg = '';
    const res = await signInWithGoogle();
    if (res.ok) {
      if (res.isNew) {
        if (res.welcomeSent) {
          ctx.toast(`Welcome to ${APP_CONFIG.brandName}, ${res.user.name}! Welcome email sent to ${res.user.email}.`, 'success');
        } else if (res.welcomeError) {
          ctx.toast(`Welcome, ${res.user.name}! Welcome email failed: ${res.welcomeError}`, 'warning');
        } else {
          ctx.toast(`Welcome to ${APP_CONFIG.brandName}, ${res.user.name}!`, 'success');
        }
      } else {
        ctx.toast(`Welcome back, ${res.user.name}!`, 'success');
      }
      ctx.onAuthSuccess(res.user, res.isNew, next);
      return;
    }
    if (res.needsConfig) {
      showLocalGoogleForm = !showLocalGoogleForm;
      ctx.rerender();
      return;
    }
    errorMsg = res.message || 'Google sign-in failed.';
    ctx.rerender();
  });

  root.querySelector('#local-google-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = e.target;
    const res = createOrOpenLocalProfile({ name: f.name.value, email: f.email.value });
    if (!res.ok) {
      errorMsg = res.message;
      ctx.rerender();
      return;
    }
    showLocalGoogleForm = false;
    ctx.toast(`Welcome, ${res.user.name}! (Local profile)`, 'success');
    ctx.onAuthSuccess(res.user, res.isNew, next);
  });

  root.querySelector('#auth-email-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMsg = '';
    infoMsg = '';
    const f = e.target;
    const email = f.email.value;
    const password = f.password.value;
    const res =
      authTab === 'signup'
        ? await signUpWithEmail({ name: f.name.value, email, password })
        : await signInWithEmail({ email, password });

    if (!res.ok) {
      errorMsg = res.message;
      ctx.rerender();
      return;
    }
    if (authTab === 'signup') {
      if (res.user.provider === 'firebase_email') {
        if (res.welcomeSent && res.verificationSent) {
          ctx.toast(`Welcome, ${res.user.name}! Welcome & verification emails sent to ${res.user.email}.`, 'success');
        } else if (res.welcomeError) {
          ctx.toast(`Account created! Welcome email failed: ${res.welcomeError}`, 'warning');
        } else if (res.verificationSent) {
          ctx.toast(`Welcome, ${res.user.name}! Verification email sent to ${res.user.email}.`, 'success');
        } else if (res.welcomeSent) {
          ctx.toast(`Welcome, ${res.user.name}! Welcome email sent — resend the verification link from Settings or the banner.`, 'warning');
        } else {
          ctx.toast(`Welcome, ${res.user.name}! Account created — resend the verification email from Settings or the banner.`, 'warning');
        }
      } else {
        ctx.toast(`Account created! Let's set up your business.`, 'success');
      }
    } else if (res.user.provider === 'firebase_email' && res.user.emailVerified === false) {
      ctx.toast(`Welcome back, ${res.user.name}! Please verify your email from the top banner.`, 'info');
    } else {
      ctx.toast(`Welcome back, ${res.user.name}!`, 'success');
    }
    ctx.onAuthSuccess(res.user, res.isNew, next);
  });

  root.querySelector('#forgot-pass-btn')?.addEventListener('click', async () => {
    const email = root.querySelector('input[name="email"]')?.value || '';
    const res = await sendPasswordReset(email);
    if (res.ok) {
      infoMsg = res.message;
      errorMsg = '';
    } else {
      errorMsg = res.message;
      infoMsg = '';
    }
    ctx.rerender();
  });
}
