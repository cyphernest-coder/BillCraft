import { APP_CONFIG } from '../config/pricing.js';
import { isEmailJsConfigured, isFirebaseConfigured } from '../lib/auth.js';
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
          <h3>${icon('shield', 17)} Privacy, Backup & Restore (v2.0)</h3>
          <ul class="bc-help-list">
            <li><strong>Zero-Backend Storage:</strong> All invoices, clients, suppliers, inventory, expenses, and purchases stay strictly in your browser's <code>localStorage</code>.</li>
            <li><strong>Stateless View & Pay Links:</strong> Shareable <code>?pay=...</code> links encode only minimal payment details (Business Name, UPI ID, Invoice #, Amount Due, Due Date) in URL-safe Base64 — no database needed.</li>
            <li><strong>Regular Backups:</strong> Use <em>Settings → Export Full Backup (.json)</em> regularly (a subtle reminder appears after &gt;5 invoices if unbacked for 7 days).</li>
            <li><strong>Merge vs Overwrite:</strong> Restoring a v2.0 (or legacy v1.0) backup lets you safely merge new records by ID or overwrite the workspace.</li>
          </ul>
        </div>
      </div>

      <div class="bc-card">
        <h3>Integrations & Honest Limitations</h3>
        <div class="bc-table-wrap">
          <table class="bc-table">
            <thead><tr><th>Capability</th><th>Status</th><th>Notes</th></tr></thead>
            <tbody>
              <tr><td><strong>Firebase Auth (Google + Email/Password)</strong></td><td><span class="bc-badge ${isFirebaseConfigured() ? 'bc-badge-paid' : 'bc-badge-partial'}">${isFirebaseConfigured() ? 'Configured' : 'Needs Keys'}</span></td><td>Public client config in <code>src/config/pricing.js</code>.</td></tr>
              <tr><td><strong>EmailJS Welcome Emails</strong></td><td><span class="bc-badge ${isEmailJsConfigured() ? 'bc-badge-paid' : 'bc-badge-partial'}">${isEmailJsConfigured() ? 'Configured' : 'Needs Keys'}</span></td><td>Triggers on new Google / Email signups.</td></tr>
              <tr><td><strong>Direct GST Portal Filing (GSP API)</strong></td><td><span class="bc-badge bc-badge-neutral">Prep Only</span></td><td>Requires licensed GST Suvidha Provider backend.</td></tr>
              <tr><td><strong>Cloud Multi-Device Sync (Firestore/DB)</strong></td><td><span class="bc-badge bc-badge-partial">Optional Opt-In</span></td><td>Available in Settings for Google / Cloud Email accounts when Firestore rules are enabled. Default is localStorage + JSON v2.0 backups.</td></tr>
              <tr><td><strong>External LLM AI API</strong></td><td><span class="bc-badge bc-badge-neutral">Deterministic Local</span></td><td>Assistant computes exact math locally — never sends data out.</td></tr>
              <tr><td><strong>Background Cron Reminders</strong></td><td><span class="bc-badge bc-badge-neutral">In-App Only</span></td><td>Use Automation Center when open; no server cron on GitHub Pages.</td></tr>
            </tbody>
          </table>
        </div>
        <p class="bc-text-xs bc-text-muted" style="margin:12px 0 0;">BillCraft v2 · Website: <a href="${APP_CONFIG.websiteUrl}" target="_blank" rel="noopener noreferrer">${APP_CONFIG.websiteUrl}</a></p>
      </div>
    </div>`;
}
