import { APP_CONFIG } from '../config/pricing.js';
import { isEmailJsConfigured, isFirebaseConfigured } from '../lib/auth.js';
import { esc } from '../lib/format.js';
import { icon } from '../lib/icons.js';

export function renderHelpView() {
  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Help, Guides & Architecture</h1>
          <p class="bc-page-sub">Everything you need to run BillCraft smoothly — Indian GST rules, backups, integrations, and honest privacy disclosures.</p>
        </div>
        <div class="bc-head-actions">
          <a href="#/setup" class="bc-btn bc-btn-secondary">${icon('wand', 15)} Setup Wizard</a>
          <a href="#/settings" class="bc-btn bc-btn-primary">${icon('shield', 15)} Backup Data</a>
        </div>
      </div>

      <div class="bc-dash-grid">
        <div class="bc-card bc-form-stack">
          <h3>${icon('tax', 17)} Indian GST, RCM & TDS Quick Guide</h3>
          <ul class="bc-help-list">
            <li><strong>CGST + SGST vs IGST:</strong> Automatically chosen from your business state code and the client's state / Place of Supply.</li>
            <li><strong>Document Series:</strong> Separate Indian FY numbering series (<code>INV/26-27/001</code>, <code>PI/</code>, <code>QT/</code>, <code>CN/</code>, <code>DN/</code>, <code>DC/</code>) or Calendar Year format in Settings.</li>
            <li><strong>Reverse Charge (RCM):</strong> Toggle RCM inside the invoice builder to display the mandatory notice and exclude GST from the payable total.</li>
            <li><strong>TDS Receivable:</strong> Inside Record Payment, choose a preset (1%, 2%, 5%, 10%) or custom TDS amount. Reports separate <em>Net Cash Received</em> from <em>TDS Receivable</em> (Form 26AS).</li>
            <li><strong>GSTR-1 JSON & GSTR-3B Prep:</strong> Export <code>b2b</code>, <code>b2cs</code>, <code>cdnr</code>, and <code>hsn</code> JSON for the GST Offline Tool. BillCraft prepares reports — it does <strong>not</strong> file directly with <code>gst.gov.in</code>.</li>
          </ul>
        </div>

        <div class="bc-card bc-form-stack">
          <h3>${icon('shield', 17)} Privacy, Security &amp; Backup (v2.0)</h3>
          <ul class="bc-help-list">
            <li><strong>Default Local Storage:</strong> Invoices, clients, suppliers, inventory, expenses, and purchases stay in your browser's <code>localStorage</code> by default (unencrypted at rest — lock shared devices).</li>
            <li><strong>Optional Cloud Sync:</strong> Verified Google or Cloud Email/Password users can opt into Firebase Cloud Firestore sync inside Settings (scoped to <code>users/{uid}/workspaces/{bizId}</code>, 900 KB cap).</li>
            <li><strong>Stateless View &amp; Pay Links:</strong> Shareable <code>?pay=...</code> links encode minimal payment details (Business Name, UPI ID, Invoice #, Amount Due, Due Date) in URL-safe Base64 — no database needed. Anyone with the exact URL can view those fields.</li>
            <li><strong>Regular Backups:</strong> Use <em>Settings → Export Full Backup (.json)</em> regularly (a reminder appears after &gt;5 invoices if unbacked for 7 days). Restores support both Merge and Overwrite.</li>
          </ul>
        </div>
      </div>

      <div class="bc-card bc-form-stack">
        <h3>${icon('mail', 17)} Support &amp; Feedback</h3>
        <p class="bc-text-sm bc-text-muted" style="margin:0;line-height:1.65;">
          Need help, spotted a bug, or found an incorrect calculation? Reach us at
          <a href="mailto:${esc(APP_CONFIG.supportEmail)}"><strong>${esc(APP_CONFIG.supportEmail)}</strong></a>
          or open the structured feedback form. Please never share passwords, tokens, or complete financial records.
        </p>
        <div style="display:flex;flex-wrap:wrap;gap:10px;">
          <a href="#/contact" class="bc-btn bc-btn-primary bc-btn-sm">${icon('message', 14)} Open Feedback Form</a>
          <a href="mailto:${esc(APP_CONFIG.supportEmail)}?subject=${encodeURIComponent('[BillCraft Support]')}" class="bc-btn bc-btn-secondary bc-btn-sm">${icon('mail', 14)} Email ${esc(APP_CONFIG.supportEmail)}</a>
          <a href="${esc(APP_CONFIG.supportUrl)}" target="_blank" rel="noopener noreferrer" class="bc-btn bc-btn-ghost bc-btn-sm">GitHub Issues</a>
        </div>
      </div>

      <div class="bc-card">
        <h3>Integrations, Security Scope &amp; Honest Limitations</h3>
        <div class="bc-table-wrap">
          <table class="bc-table">
            <thead><tr><th>Capability</th><th>Status</th><th>Notes</th></tr></thead>
            <tbody>
              <tr><td><strong>Firebase Auth (Google + Email/Password)</strong></td><td><span class="bc-badge ${isFirebaseConfigured() ? 'bc-badge-paid' : 'bc-badge-partial'}">${isFirebaseConfigured() ? 'Active' : 'Local Mode'}</span></td><td>Live public client config in <code>src/config/pricing.js</code>; offline <code>PBKDF2-SHA256</code> local mode available.</td></tr>
              <tr><td><strong>EmailJS Welcome &amp; 6-Digit OTP</strong></td><td><span class="bc-badge ${isEmailJsConfigured() ? 'bc-badge-paid' : 'bc-badge-partial'}">${isEmailJsConfigured() ? 'Active' : 'Needs Keys'}</span></td><td>Welcome email + signup OTP (10-min expiry, 5-attempt lockout). Client-side OTP deters casual spam; Firebase links enforce server-side verification.</td></tr>
              <tr><td><strong>Cloud Multi-Device Sync (Firestore)</strong></td><td><span class="bc-badge bc-badge-partial">Opt-In Only</span></td><td>Requires verified Google / Cloud Email login plus active Firestore rules in Firebase Console (<code>CLOUD_SYNC_SETUP.md</code>).</td></tr>
              <tr><td><strong>Direct GST Portal Filing (GSP API)</strong></td><td><span class="bc-badge bc-badge-neutral">Prep Only</span></td><td>Requires a licensed GST Suvidha Provider backend. Always verify tax filings with your CA before submitting.</td></tr>
              <tr><td><strong>External LLM AI API</strong></td><td><span class="bc-badge bc-badge-neutral">Deterministic Local</span></td><td>Assistant computes exact math locally — never sends financial records out.</td></tr>
              <tr><td><strong>Background Cron Reminders</strong></td><td><span class="bc-badge bc-badge-neutral">In-App Only</span></td><td>Use Automation Center when open; no server cron on GitHub Pages.</td></tr>
            </tbody>
          </table>
        </div>
        <p class="bc-text-xs bc-text-muted" style="margin:12px 0 0;">BillCraft · Provided as-is without warranty · <a href="#/privacy">Privacy</a> · <a href="#/terms">Terms</a> · <a href="#/contact">Contact &amp; Feedback</a> · <a href="mailto:${esc(APP_CONFIG.supportEmail)}">${esc(APP_CONFIG.supportEmail)}</a> · <a href="${esc(APP_CONFIG.supportUrl)}" target="_blank" rel="noopener noreferrer">GitHub Issues</a></p>
      </div>
    </div>`;
}
