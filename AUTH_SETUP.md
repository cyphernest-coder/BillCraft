# Real Google Login & Email/Password Setup (Free Tier — $0/mo)

Right now, **BillCraft** runs in **`local` mode** so it works immediately with zero setup:
- **Email & Password Sign Up / Sign In** uses real Web Crypto **PBKDF2-SHA256 salted password hashing** stored inside the user's browser, with **isolated workspaces per user**.
- **Google Sign-In** does **not** fake OAuth — it shows a clearly labeled local profile option until you connect Firebase.

To turn on **real Google OAuth popups + cloud Email/Password login across devices** for **$0/month** (Firebase Auth free tier includes 50,000 monthly active users):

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
> - **Branded Welcome Emails (EmailJS):** Configured in `src/config/pricing.js` under `emailjs` (`enabled: true`). Every **new** Google Sign-In or Email/Password signup automatically receives the welcome email template (`{{to_email}}`, `{{to_name}}`, `{{app_url}}`) once — deduplicated per user UID so returning logins aren't spammed. Set `enabled: false` to disable.
> - **Google Sign-In** accounts are already verified by Google, so Firebase does not send a separate verification email (they only receive the EmailJS welcome email).
> - Firebase Auth handles user identity & login securely. Invoice data itself remains privacy-first inside each user's browser (keyed by their unique Firebase `uid`) unless you also add Firestore/Supabase cloud sync later.
