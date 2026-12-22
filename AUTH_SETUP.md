# Real Google Login & Email/Password Setup (Free Tier — $0/mo)

**Current status in this repo (`src/config/pricing.js`):**
- `auth.mode` is currently set to **`'firebase'`** (project: **`billcraft-b1368`**) for real **Google OAuth popups**, **Cloud Email/Password login**, verification emails, and password resets.
- `emailjs.enabled` is **`true`** for automated **welcome emails** (`template_l9ue9su`) and **6-digit signup OTP codes** (`template_tunyw3a`).
- **Offline fallback (`'local'` mode):** If you change `auth.mode` to `'local'` (or remove `firebaseConfig`), BillCraft switches cleanly to browser-local accounts using Web Crypto **PBKDF2-SHA256 salted password hashing** with per-user isolated `localStorage` workspaces (and labels Google Sign-In as a local profile option rather than faking OAuth).

To configure your **own** Firebase project for **$0/month** (Firebase Auth free tier includes 50,000 monthly active users):

## Step 1: Create a Free Firebase Project (~2 min)
1. Go to https://console.firebase.google.com and click **Add project**.
2. Open **Build → Authentication → Get started**.
3. Under **Sign-in method**:
   - Enable **Google** (pick your support email → Save).
   - Enable **Email/Password** → Save.
4. Under **Settings → Authorized domains**, add your live domain (e.g. `your-app.netlify.app` or `your-app.pages.dev`). `localhost` is already allowed by default.

## Step 2: Copy Your Web Config
1. Open **Project settings → General → Your apps → Web (`</>`)**.
2. Register the app and copy the `firebaseConfig` values (`apiKey`, `authDomain`, `projectId`, `appId`).

## Step 3: Paste Into `src/config/pricing.js`
```js
auth: {
  mode: 'firebase',
  firebaseConfig: {
    apiKey: 'AIza...',
    authDomain: 'your-project.firebaseapp.com',
    projectId: 'your-project',
    appId: '1:123456:web:abcdef',
  },
},
```

## Step 4: Rebuild & Redeploy
```bash
node build.mjs
```
Re-upload `dist/` (or push root `index.html`, `app.js`, and `styles.css` to GitHub Pages). Real **Create Profile / Sign in with Google** and **Email/Password** (including automatic verification emails on signup and password reset emails!) will now work immediately.

## Step 5: Customize Your Automatic Welcome / Verification Email (Optional, Recommended)
BillCraft automatically sends a Firebase **Email Address Verification** email every time a new user signs up with Email/Password (and includes a **Resend email** / **I've verified** banner + Settings status).

To make that email feel like a warm **Welcome to BillCraft** email (still $0/month):
1. In Firebase Console, open **Build → Authentication → Templates**.
2. Select **Email address verification** and click the pencil (Edit) icon:
   - **Sender name:** `BillCraft`
   - **Subject:** `Welcome to BillCraft — verify your email`
   - **Message:** customize if editable in your project (some projects lock the default body text unless you configure a custom SMTP server) — keep `%LINK%` intact.
   - Save.
3. (Optional) Repeat for **Password reset** to set **Sender name:** `BillCraft`.

> **Good to know:**
> - **Branded Welcome & OTP Emails (EmailJS):** Configured in `src/config/pricing.js` under `emailjs` (`enabled: true`). Every **new** Google Sign-In or Email/Password signup automatically receives the welcome email template (`template_l9ue9su`: `{{to_email}}`, `{{to_name}}`, `{{app_url}}`) once — deduplicated per user UID so returning logins aren't spammed. Email signup also uses a 6-digit OTP template (`template_tunyw3a`) with a 10-minute expiry and 5-attempt lockout. Note: client-side OTP deters casual fake signups, while tamper-proof server-side verification requires Firebase email verification links and/or a backend function. Set `enabled: false` to disable.
> - **Google Sign-In** accounts are already verified by Google, so Firebase does not send a separate verification email (they only receive the EmailJS welcome email).
> - **Data Storage & Sync:** Firebase Auth handles user identity only. Invoice/business data defaults to each user's browser `localStorage` (keyed by Firebase `uid`). Cross-device cloud sync via Firestore is opt-in — see [CLOUD_SYNC_SETUP.md](./CLOUD_SYNC_SETUP.md).
