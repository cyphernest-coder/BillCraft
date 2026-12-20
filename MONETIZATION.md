# BillCraft — Micro-SaaS Launch & Monetization Playbook

This guide explains how to take **BillCraft** from this folder to a live, revenue-generating SaaS with **$0/month in fixed hosting costs**.

> **Honest note:** Software alone does not generate revenue automatically. Real earnings come from solving a clear problem, picking a focused customer segment, charging cleanly, and consistently showing it to potential buyers.

---

## 1. Host It Live for Free (5 Minutes)

Run the build once to generate `dist/`:
```bash
node build.mjs
```

Pick any $0/month static host:
- **Netlify Drop (fastest):** Go to https://app.netlify.com/drop and drag the `dist/` folder onto the page. You get an instant HTTPS URL.
- **Cloudflare Pages (best global speed):** Connect your GitHub repo or upload `dist/`. Build command: `node build.mjs`, Output directory: `dist`.
- **Vercel / GitHub Pages:** Same — build command `node build.mjs`, output folder `dist`.

*(Optional)* Buy a custom domain later (~$10–$12/year) once you validate paying users.

---

## 2. Accept Real Payments with $0 Monthly Fee

You only pay transaction fees when you actually earn a sale. Choose whichever platform supports payouts in your country:

| Platform | Best For | Fee Model | Supports License Keys? |
|---|---|---|---|
| **Lemon Squeezy** | Global SaaS subscriptions (Merchant of Record handles global VAT/GST) | % per sale, $0/mo | **Yes (built-in!)** |
| **Gumroad** | Fast launch for Pro annual/lifetime pass | % per sale, $0/mo | **Yes (built-in!)** |
| **Razorpay Payment Pages** | Indian freelancers & businesses (UPI / Cards / NetBanking) | ~2% per sale, $0/mo | Pair with manual or webhook key |
| **Stripe Payment Links** | Direct SaaS billing (where supported) | % per sale, $0/mo | Pair with webhook / Worker |

### Step A: Create Your Products
Recommended starter pricing (already pre-filled in `src/config/pricing.js`):
- **Global (USD):** `$9/month`, `$79/year`, or `$149 Lifetime` (run a limited `$39–$49` launch deal to get your first 10 buyers!).
- **India (INR):** `₹299/month`, `₹2,499/year`, or `₹4,999 Lifetime` (intro deal: `₹999–₹1,499`).

### Step B: Paste Your Checkout Links
Edit `src/config/pricing.js`:
```js
USD: {
  monthlyCheckoutUrl: 'https://yourstore.lemonsqueezy.com/buy/xxxx',
  annualCheckoutUrl: 'https://yourstore.lemonsqueezy.com/buy/yyyy',
  lifetimeCheckoutUrl: 'https://yourstore.lemonsqueezy.com/buy/zzzz',
},
INR: {
  monthlyCheckoutUrl: 'https://pages.razorpay.com/your-monthly-link',
  annualCheckoutUrl: 'https://pages.razorpay.com/your-annual-link',
  lifetimeCheckoutUrl: 'https://pages.razorpay.com/your-lifetime-link',
}
```
Rebuild with `node build.mjs` and redeploy `dist/`.

---

## 3. Turn On Real License Key Verification (Optional, Free Tier)

If you sell via **Lemon Squeezy** or **Gumroad**, deploy this tiny free **Cloudflare Worker** (100,000 free requests/day) so browsers don't hit CORS issues and your secrets stay private:

```js
// Cloudflare Worker: verify Gumroad license keys
export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': 'https://your-live-domain.com', // tighten this in production!
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json',
    };
    if (request.method === 'OPTIONS') return new Response(null, { headers: cors });
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });

    const { licenseKey } = await request.json();
    const form = new URLSearchParams({
      product_id: env.GUMROAD_PRODUCT_ID,
      license_key: String(licenseKey || '').trim(),
      increment_uses_count: 'false',
    });

    const resp = await fetch('https://api.gumroad.com/v2/licenses/verify', { method: 'POST', body: form });
    const data = await resp.json();

    if (data.success && !data.purchase?.refunded && !data.purchase?.chargebacked) {
      return new Response(
        JSON.stringify({ valid: true, plan: 'pro', customerEmail: data.purchase?.email || '' }),
        { headers: cors },
      );
    }
    return new Response(JSON.stringify({ valid: false, message: 'Invalid or refunded license key.' }), {
      status: 400,
      headers: cors,
    });
  },
};
```

*(For Lemon Squeezy, replace the `fetch` with `POST https://api.lemonsqueezy.com/v1/licenses/validate` and check `data.valid === true`.)*

Then update `src/config/pricing.js`:
```js
licensing: {
  mode: 'custom_worker',
  verifyEndpoint: 'https://billcraft-license.yourname.workers.dev/verify',
  productId: 'billcraft-pro',
}
```
Rebuild and redeploy.

---

## 4. How to Get Your First 10 Paying Customers

Don't spend on ads first. Pick one niche angle and talk directly to buyers:

1. **Pick a sharp angle** — e.g.:
   - *"GST invoice + instant UPI QR generator for Indian freelancers (no signup, data stays on your device)"*
   - *"Zero-subscription invoice & quote builder for freelance designers and video editors"*
2. **Share short demo videos (30–45 sec)** showing: creating a quote → converting to invoice in 1 click → real scannable UPI QR on PDF → clicking "Open WhatsApp" overdue reminder.
3. **Where to post (genuinely helpful, non-spammy):**
   - **Indie Hackers / X / LinkedIn:** Build-in-public post showing the tool + live free URL.
   - **Reddit:** `r/freelance`, `r/IndiaFreelancers`, `r/SideProject`, `r/smallbusiness` (check each subreddit's self-promo rules first!).
   - **WhatsApp / Discord / Telegram communities:** Local agency owners, web developers, photographers, tutors, and CA/accounting groups.
   - **Direct outreach:** Message 20 freelance designers/editors/consultants with a link offering a free Lifetime Pro pass to the first 5 who give feedback, then testimonial → paid launch.
4. **Add a second income stream from the same app:**
   - Offer **white-label setup** ($49–$199 one-time) where you customize colors, logo, tax rules, and host a private copy for a local business or agency!
   - Bundle the standalone `dist/billcraft-standalone.html` as a paid offline desktop utility on Gumroad / Etsy!

---

## 5. High-Leverage Roadmap Ideas (Once Users Pay)

- Client-facing read-only shareable invoice link
- PDF logo watermark & signature image stamp
- Multi-user cloud sync (Supabase / Firebase free tier) for teams willing to pay `$19–$29/mo`
- Automatic overdue email cron via Resend + Cloudflare Workers
