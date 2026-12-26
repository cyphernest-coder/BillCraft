# BillCraft Deployment & Hosting Guide

## 1. Current Hosting Assessment (GitHub Pages)
BillCraft is currently deployed as a static site at `https://cyphernest-coder.github.io/BillCraft/` directly from the repository root (`index.html`, `app.js`, `styles.css`, and static SEO directories).

**Commercial-Use Policy Assessment:**
- GitHub Pages Terms of Service state it is **not intended for or allowed to be used as a free web-hosting service to run your online business, e-commerce site, or any other website that is primarily directed at either facilitating commercial transactions or providing commercial software as a service (SaaS)**.
- While BillCraft is currently 100% free (`freeForNow: true`), if you later enable paid plans (`MONETIZATION.md`) or treat it as a commercial SaaS product, you should migrate hosting to a commercial-friendly static host.

## 2. Recommended Alternative Hosts (Zero Backend Required)
All three options below support commercial SaaS apps, automatic HTTPS, custom domains, global CDN caching, and free starter tiers:

1. **Cloudflare Pages (Recommended)** — Unlimited bandwidth on the free tier, fast India edge POPs, commercial-friendly.
   - Build command: `node build.mjs`
   - Output directory: `dist`
2. **Firebase Hosting** — Pairs naturally with the existing `billcraft-b1368` Firebase Auth & Firestore project.
   - Deploy with `firebase deploy --only hosting,firestore:rules` using the included [`firebase.json`](./firebase.json) and [`firestore.rules`](./firestore.rules).
3. **Netlify** — Simple GitHub CI deploys, drag-and-drop preview, commercial-friendly.
   - Build command: `node build.mjs`
   - Publish directory: `dist`

> **Important:** The live GitHub Pages deployment has **not** been modified or migrated automatically. Keep it running until you verify your chosen host and update Firebase Auth **Authorized Domains**.

## 3. Pre-Migration Checklist
1. Build and test locally:
   ```bash
   node build.mjs
   node --check dist/app.js
   node tests/verify.mjs
   ```
2. Add your new production domain to:
   - **Firebase Console → Authentication → Settings → Authorized domains**
   - **EmailJS Dashboard → Account → Security / Allowed Origins** (restrict to your production origins to deter public-key abuse)
3. Publish [`firestore.rules`](./firestore.rules) in **Firebase Console → Firestore Database → Rules** (required for opt-in Cloud Sync).
4. Update `siteUrl` in `build.mjs`, `SITE_URL` in `src/components/seo.js`, `websiteUrl` in `src/config/pricing.js`, `robots.txt`, and `llms.txt` **only when** switching canonical domains (and add a redirect from the old URL if possible).

## 4. Configuration / Public Client Keys (No Private Secrets)
BillCraft is a static frontend — **never place private API keys or admin credentials in client files**.

Currently configured public client values live in [`src/config/pricing.js`](./src/config/pricing.js):
| Key Path | Purpose | Secret? |
|---|---|---|
| `APP_CONFIG.auth.mode` | `'firebase'` (live) or `'local'` (offline fallback) | No |
| `APP_CONFIG.auth.firebaseConfig.apiKey` | Firebase Web SDK client key | No (public; protected by Firestore Rules & Authorized Domains) |
| `APP_CONFIG.auth.firebaseConfig.authDomain` | Firebase Auth domain | No |
| `APP_CONFIG.auth.firebaseConfig.projectId` | Firebase project ID (`billcraft-b1368`) | No |
| `APP_CONFIG.auth.firebaseConfig.appId` | Firebase Web App ID | No |
| `APP_CONFIG.emailjs.enabled` | Enables welcome email & 6-digit OTP | No |
| `APP_CONFIG.emailjs.serviceId` | EmailJS service ID | No |
| `APP_CONFIG.emailjs.templateId` | Welcome email template ID | No |
| `APP_CONFIG.emailjs.otpTemplateId` | 6-digit OTP email template ID | No |
| `APP_CONFIG.emailjs.publicKey` | EmailJS browser public key | No (restrict origins in EmailJS dashboard) |

No server-side `.env` variables are required for the current static architecture.
