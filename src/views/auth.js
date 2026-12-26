import { APP_CONFIG } from '../config/pricing.js';
import {
  clearPendingOtp,
  createOrOpenLocalProfile,
  getAuthMode,
  getCurrentUser,
  isEmailOtpConfigured,
  isFirebaseConfigured,
  listLocalAccounts,
  needsEmailVerification,
  refreshEmailVerification,
  sendPasswordReset,
  sendSignupOtpCode,
  sendVerificationEmail,
  signInWithEmail,
  signInWithGoogle,
  signOut,
  signUpWithEmail,
  verifySignupOtpCode,
} from '../lib/auth.js';
import { esc } from '../lib/format.js';
import { googleIcon, icon } from '../lib/icons.js';

let authTab = 'signup'; // 'signup' | 'signin'
let showPass = false;
let errorMsg = '';
let infoMsg = '';
let showLocalGoogleForm = false;
let resendCooldownUntil = 0;
let pendingSignup = null; // { name, email, password }
let draftName = '';
let draftEmail = '';

export function renderAuthView(params) {
  const mode = getAuthMode();
  const firebaseReady = isFirebaseConfigured();
  const next = params?.get('next') || '/setup';
  const existingAccounts = mode === 'local' ? listLocalAccounts() : [];
  const isDark = typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark';
  const currentUser = getCurrentUser();
  const waitingVerification = needsEmailVerification(currentUser);
  const cooldownLeft = Math.max(0, Math.ceil((resendCooldownUntil - Date.now()) / 1000));

  const rightCardHtml = pendingSignup
    ? `
        <div class="bc-auth-card bc-verify-gate">
          <div class="bc-verify-gate-icon">${icon('mail', 26)}</div>
          <div class="bc-auth-head" style="text-align:center;">
            <h2>Enter verification code</h2>
            <p style="margin-bottom:12px;">We sent a 6-digit verification code to confirm your email before creating your account.</p>
          </div>

          <div class="bc-verify-email-pill">${esc(pendingSignup.email)}</div>

          ${errorMsg ? `<div class="bc-auth-alert bc-auth-error" role="alert">${icon('alert', 15)} <span>${esc(errorMsg)}</span></div>` : ''}
          ${infoMsg ? `<div class="bc-auth-alert bc-auth-info" role="status">${icon('checkCircle', 15)} <span>${esc(infoMsg)}</span></div>` : ''}

          <form id="auth-otp-form" class="bc-form-stack" style="gap:12px;margin-top:8px;">
            <div class="bc-otp-row" role="group" aria-label="6-digit verification code">
              ${[0, 1, 2, 3, 4, 5]
                .map(
                  (i) =>
                    `<input type="text" inputmode="numeric" maxlength="1" pattern="[0-9]" class="bc-otp-box" data-otp-idx="${i}" aria-label="Digit ${i + 1}" ${i === 0 ? 'autocomplete="one-time-code"' : 'autocomplete="off"'} />`,
                )
                .join('')}
            </div>
            <div class="bc-otp-meta">Code expires in 10 minutes. Check Spam / Promotions if not in Inbox.</div>
            <button type="submit" class="bc-btn bc-btn-primary bc-btn-block bc-auth-submit" id="auth-otp-verify-btn">
              ${icon('checkCircle', 16)} Verify &amp; Create Account
            </button>
          </form>

          <div class="bc-form-stack" style="gap:8px;margin-top:10px;">
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="auth-otp-resend-btn" ${cooldownLeft > 0 ? 'disabled' : ''}>
              ${icon('send', 15)} ${cooldownLeft > 0 ? `Resend code in ${cooldownLeft}s` : 'Resend 6-digit code'}
            </button>
            <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" id="auth-otp-back-btn">
              ${icon('arrowLeft', 15)} Edit details / Change email
            </button>
          </div>
        </div>`
    : waitingVerification
    ? `
        <div class="bc-auth-card bc-verify-gate">
          <div class="bc-verify-gate-icon">${icon('mail', 26)}</div>
          <div class="bc-auth-head" style="text-align:center;">
            <h2>Verify your email first</h2>
            <p style="margin-bottom:14px;">To prevent fake signups and misuse, please verify your email address before opening BillCraft.</p>
          </div>

          <div class="bc-verify-email-pill">${esc(currentUser.email)}</div>

          <ol class="bc-verify-steps">
            <li>Open the verification email sent from Firebase Auth to your inbox (check <strong>Spam / Promotions</strong> too).</li>
            <li>Click the secure verification link inside that email.</li>
            <li>Come back here and press <strong>I've verified my email</strong>.</li>
          </ol>

          ${errorMsg ? `<div class="bc-auth-alert bc-auth-error" role="alert">${icon('alert', 15)} <span>${esc(errorMsg)}</span></div>` : ''}
          ${infoMsg ? `<div class="bc-auth-alert bc-auth-info" role="status">${icon('checkCircle', 15)} <span>${esc(infoMsg)}</span></div>` : ''}

          <div class="bc-form-stack" style="gap:10px;margin-top:16px;">
            <button type="button" class="bc-btn bc-btn-primary bc-btn-block bc-auth-submit" id="auth-check-verified-btn">
              ${icon('checkCircle', 16)} I've verified my email
            </button>
            <button type="button" class="bc-btn bc-btn-secondary bc-btn-block" id="auth-resend-verify-btn" ${cooldownLeft > 0 ? 'disabled' : ''}>
              ${icon('send', 15)} ${cooldownLeft > 0 ? `Resend link in ${cooldownLeft}s` : 'Resend verification email'}
            </button>
            <button type="button" class="bc-btn bc-btn-ghost bc-btn-block" id="auth-switch-email-btn">
              ${icon('logout', 15)} Use a different email / Sign out
            </button>
          </div>
        </div>`
    : `
        <div class="bc-auth-card">
          <div class="bc-auth-head">
            <h2>${authTab === 'signup' ? 'Create your free profile' : 'Welcome back'}</h2>
            <p>${authTab === 'signup' ? (isEmailOtpConfigured() ? 'Fill in your details — we will email you a 6-digit verification code.' : 'Next step: verify your email, then enter your company & GST details.') : 'Sign in to access your saved invoices, clients, and GST reports.'}</p>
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
                    <input type="text" name="name" class="bc-input" required placeholder="e.g. Priya Verma" value="${esc(draftName)}" autocomplete="name" />
                  </label>`
                : ''
            }
            <label class="bc-field">
              <span>Email Address *</span>
              <input type="email" name="email" class="bc-input" required placeholder="you@company.com" value="${esc(draftEmail)}" autocomplete="email" />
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
              ${authTab === 'signup' ? (isEmailOtpConfigured() ? 'Send 6-Digit Verification Code' : 'Create Account & Setup Business') : 'Sign In'} ${icon('arrowRight', 16)}
            </button>
          </form>

          <div class="bc-auth-card-foot">
            Your business data belongs to you. <a href="#/privacy">Privacy</a> · <a href="#/terms">Terms</a> · <a href="#/contact">Contact</a>.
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
        </div>`;

  return `
    <div class="bc-auth-page">
      <div class="bc-auth-left">
        <a href="#/" class="bc-brand bc-auth-brand" aria-label="BillCraft Home">
          <span class="bc-nav-brand-icon">${icon('logo', 36)}</span>
          <span class="bc-brand-wordmark">
            <strong>Bill<span class="bc-wm-craft">Craft</span></strong>
            <small>Business Workspace</small>
          </span>
        </a>

        <div class="bc-auth-pitch">
          <span class="bc-auth-kicker">${icon('sparkle', 14)} 100% Free · INR &amp; India GST Ready</span>
          <h1>Create GST invoices your clients trust &amp; pay fast.</h1>
          <p>Sign in once, verify your email, complete our 60-second GST setup, and start generating clean A4, A5, and 80mm PDFs with scannable UPI QR codes.</p>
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
          <span>${firebaseReady ? 'Secured with Google & Firebase Cloud Auth. Cloud Email/Password accounts require email verification before entering the workspace.' : 'Local mode active: passwords are salted & hashed with Web Crypto PBKDF2-SHA256 inside your browser. Connect Firebase anytime (see AUTH_SETUP.md) for live cloud Google login.'}</span>
        </div>
      </div>

      <div class="bc-auth-right">
        <div class="bc-auth-topbar">
          <a href="#/" class="bc-auth-back">${icon('arrowLeft', 15)} Back to Home</a>
          <button type="button" class="bc-nav-util-btn" id="auth-theme-btn" aria-label="Toggle ${isDark ? 'light' : 'dark'} theme" title="Toggle ${isDark ? 'light' : 'dark'} theme">
            ${icon(isDark ? 'sun' : 'moon', 16)}
          </button>
        </div>
        ${rightCardHtml}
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

  // Verification gate actions
  root.querySelector('#auth-check-verified-btn')?.addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.classList.add('is-loading');
    const res = await refreshEmailVerification();
    btn.disabled = false;
    btn.classList.remove('is-loading');
    if (res.ok && res.emailVerified) {
      errorMsg = '';
      infoMsg = '';
      ctx.toast(res.message || 'Email verified! Welcome to BillCraft.', 'success');
      ctx.onAuthSuccess(getCurrentUser(), false, next);
      return;
    }
    errorMsg = res.message || 'Email is not verified yet. Please click the link sent to your inbox first.';
    infoMsg = '';
    ctx.rerender();
  });

  root.querySelector('#auth-resend-verify-btn')?.addEventListener('click', async (e) => {
    if (Date.now() < resendCooldownUntil) return;
    const btn = e.currentTarget;
    btn.disabled = true;
    const res = await sendVerificationEmail();
    if (res.alreadyVerified) {
      errorMsg = '';
      infoMsg = '';
      ctx.toast('Your email is already verified!', 'success');
      ctx.onAuthSuccess(getCurrentUser(), false, next);
      return;
    }
    if (res.ok) {
      resendCooldownUntil = Date.now() + 60_000;
      infoMsg = res.message || 'Verification email sent! Please check your inbox and spam folder.';
      errorMsg = '';
      setTimeout(() => {
        if (needsEmailVerification()) ctx.rerender();
      }, 61_000);
    } else {
      errorMsg = res.message || 'Could not resend verification email right now.';
      infoMsg = '';
    }
    ctx.rerender();
  });

  // 6-Digit OTP box interactions (auto-advance, backspace, full paste)
  const otpBoxes = Array.from(root.querySelectorAll('.bc-otp-box'));
  if (otpBoxes.length === 6) {
    otpBoxes[0].focus();
    otpBoxes.forEach((box, idx) => {
      box.addEventListener('input', () => {
        const digits = box.value.replace(/\D+/g, '');
        if (!digits) {
          box.value = '';
          box.classList.remove('is-filled');
          return;
        }
        if (digits.length > 1) {
          for (let k = 0; k < 6 && idx + k < 6; k++) {
            const ch = digits[k] || '';
            otpBoxes[idx + k].value = ch;
            otpBoxes[idx + k].classList.toggle('is-filled', Boolean(ch));
          }
          otpBoxes[Math.min(5, idx + digits.length - 1)].focus();
          return;
        }
        box.value = digits[0];
        box.classList.add('is-filled');
        if (idx < 5) otpBoxes[idx + 1].focus();
      });
      box.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !box.value && idx > 0) {
          otpBoxes[idx - 1].focus();
          otpBoxes[idx - 1].value = '';
          otpBoxes[idx - 1].classList.remove('is-filled');
        }
      });
      box.addEventListener('paste', (e) => {
        const pasted = (e.clipboardData?.getData('text') || '').replace(/\D+/g, '').slice(0, 6);
        if (!pasted) return;
        e.preventDefault();
        for (let k = 0; k < 6; k++) {
          const ch = pasted[k] || '';
          otpBoxes[k].value = ch;
          otpBoxes[k].classList.toggle('is-filled', Boolean(ch));
        }
        otpBoxes[Math.min(5, pasted.length - 1)].focus();
      });
    });
  }

  root.querySelector('#auth-otp-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!pendingSignup) return;
    const code = otpBoxes.map((b) => b.value.trim()).join('');
    const btn = root.querySelector('#auth-otp-verify-btn');
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-loading');
      btn.textContent = 'Verifying...';
    }
    const check = await verifySignupOtpCode({ email: pendingSignup.email, code });
    if (!check.ok) {
      errorMsg = check.message;
      infoMsg = '';
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('is-loading');
      }
      ctx.rerender();
      return;
    }
    const { name, email, password } = pendingSignup;
    const res = await signUpWithEmail({ name, email, password, otpVerified: true });
    if (!res.ok) {
      errorMsg = res.message;
      infoMsg = '';
      pendingSignup = null;
      ctx.rerender();
      return;
    }
    pendingSignup = null;
    draftName = '';
    draftEmail = '';
    errorMsg = '';
    infoMsg = '';
    resendCooldownUntil = 0;
    trackEvent('registration_completed', { source: 'email_otp' });
    ctx.toast(`Email verified! Welcome to ${APP_CONFIG.brandName}, ${res.user.name}.`, 'success');
    ctx.onAuthSuccess(res.user, true, next);
  });

  root.querySelector('#auth-otp-resend-btn')?.addEventListener('click', async () => {
    if (!pendingSignup || Date.now() < resendCooldownUntil) return;
    const res = await sendSignupOtpCode({ name: pendingSignup.name, email: pendingSignup.email });
    if (res.ok) {
      resendCooldownUntil = Date.now() + 60_000;
      infoMsg = `A fresh 6-digit verification code has been sent to ${pendingSignup.email}.`;
      errorMsg = '';
      setTimeout(() => {
        if (pendingSignup) ctx.rerender();
      }, 61_000);
    } else {
      errorMsg = res.message || 'Could not resend code right now.';
      infoMsg = '';
    }
    ctx.rerender();
  });

  root.querySelector('#auth-otp-back-btn')?.addEventListener('click', () => {
    clearPendingOtp();
    pendingSignup = null;
    errorMsg = '';
    infoMsg = '';
    ctx.rerender();
  });

  root.querySelector('#auth-switch-email-btn')?.addEventListener('click', async () => {
    errorMsg = '';
    infoMsg = '';
    resendCooldownUntil = 0;
    await signOut();
    ctx.toast('Signed out. Enter a different email address.', 'info');
    ctx.rerender();
  });

  root.querySelectorAll('[data-auth-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      authTab = btn.dataset.authTab;
      clearPendingOtp();
      pendingSignup = null;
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
        trackEvent('registration_completed', { source: 'google' });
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
    if (res.isNew) trackEvent('registration_completed', { source: 'local_profile' });
    ctx.toast(`Welcome, ${res.user.name}! (Local profile)`, 'success');
    ctx.onAuthSuccess(res.user, res.isNew, next);
  });

  root.querySelector('#auth-email-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorMsg = '';
    infoMsg = '';
    const f = e.target;
    const email = f.email.value.trim();
    const password = f.password.value;
    draftEmail = email;
    const submitBtn = f.querySelector('button[type="submit"]');

    // When EmailJS 6-digit OTP template is configured, send code FIRST before creating Firebase account
    if (authTab === 'signup' && isEmailOtpConfigured()) {
      const name = f.name.value.trim();
      draftName = name;
      if (password.length < 6) {
        errorMsg = 'Password must be at least 6 characters.';
        ctx.rerender();
        return;
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.classList.add('is-loading');
        submitBtn.textContent = 'Sending code...';
      }
      const otpRes = await sendSignupOtpCode({ name, email });
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.classList.remove('is-loading');
      }
      if (!otpRes.ok) {
        errorMsg = otpRes.message || 'Could not send verification code. Please double-check your email.';
        ctx.rerender();
        return;
      }
      pendingSignup = { name, email, password };
      resendCooldownUntil = Date.now() + 60_000;
      infoMsg = `6-digit verification code sent to ${email}. Enter it below to finish creating your account.`;
      ctx.toast('6-digit verification code sent!', 'success');
      ctx.rerender();
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.classList.add('is-loading');
    }
    const res =
      authTab === 'signup'
        ? await signUpWithEmail({ name: f.name.value, email, password })
        : await signInWithEmail({ email, password });
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.classList.remove('is-loading');
    }

    if (!res.ok) {
      errorMsg = res.message;
      ctx.rerender();
      return;
    }

    if (authTab === 'signup' && res.isNew) {
      trackEvent('registration_completed', { source: 'email_password' });
    }

    // Strict gate: unverified Firebase email/password accounts MUST verify before entering workspace
    if (needsEmailVerification(res.user)) {
      if (authTab === 'signup') {
        resendCooldownUntil = res.verificationSent ? Date.now() + 60_000 : 0;
        infoMsg = res.verificationSent
          ? `Verification link sent to ${res.user.email}. Click it first, then press "I've verified my email".`
          : '';
        errorMsg = res.verificationSent
          ? ''
          : res.verificationError || 'Could not send verification email automatically. Click "Resend verification email" below.';
        ctx.toast('Account created — please verify your email to continue.', 'info');
      } else {
        infoMsg = 'Your email is not verified yet. Open the link from your inbox or resend a fresh one below.';
        errorMsg = '';
        ctx.toast('Email verification required before signing in.', 'warning');
      }
      ctx.rerender();
      return;
    }

    if (authTab === 'signup') {
      ctx.toast(`Account created! Let's set up your business.`, 'success');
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
