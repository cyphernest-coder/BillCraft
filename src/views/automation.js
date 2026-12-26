import { addDaysIso, addIntervalIso, daysUntil, esc, formatDate, getEffectiveStatus, todayIso, uid } from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { generateNextNumber, logAudit, shouldRemindBackup } from '../lib/store.js';

export function renderAutomationView(state) {
  const auto = state.automations || {};
  const today = todayIso();
  const overdue = state.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) === 'overdue');
  const lowStock = (state.catalog || []).filter((i) => i.itemType === 'product' && Number(i.stockQty || 0) <= Number(i.minStock || 0));
  const expiringQuotes = state.documents.filter((d) => d.type === 'quote' && d.status !== 'accepted' && d.status !== 'declined' && daysUntil(d.dueDate, today) >= 0 && daysUntil(d.dueDate, today) <= 7);
  const dueRetainers = (state.recurring || []).filter((r) => r.active && r.nextDate && r.nextDate <= today);
  const backupDue = shouldRemindBackup(state);

  const rules = [
    { key: 'overdueAlerts', title: 'Overdue Invoice Alerts', desc: 'Highlight overdue invoices and suggest WhatsApp reminders with View & Pay links.', count: overdue.length, href: '#/documents' },
    { key: 'lowStockAlerts', title: 'Low-Stock Product Alerts', desc: 'Flag inventory items at or below minimum reorder stock levels.', count: lowStock.length, href: '#/catalog' },
    { key: 'expiringQuotesAlerts', title: 'Expiring Quote Reminders', desc: 'Track open quotes expiring within the next 7 days.', count: expiringQuotes.length, href: '#/documents' },
    { key: 'autoDecrementStock', title: 'Auto-Decrement Stock on Invoice', desc: 'Automatically deduct product qty and log stock movement when saving a new invoice.', count: (state.stockMovements || []).length, href: '#/catalog' },
    { key: 'backupReminder', title: '7-Day Backup Reminder Banner', desc: 'Show a subtle banner if you have >5 invoices and have not downloaded a JSON backup in 7 days.', count: backupDue ? 1 : 0, href: '#/settings' },
  ];

  const history = auto.history || [];

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">Automation Center</h1>
          <p class="bc-page-sub">Configure in-app smart rules, check actionable alerts, and generate due recurring retainer invoices in 1 click.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-primary" data-action="run-auto-check">${icon('zap', 15)} Run Checks Now (${dueRetainers.length} due)</button>
        </div>
      </div>

      <div class="bc-banner-info">
        ${icon('shield', 16)}
        <span><strong>Client-Side Execution:</strong> Because BillCraft runs on GitHub Pages with no background server, automations execute while the app is open or when you click "Run Checks Now" (no silent background emails).</span>
      </div>

      <div class="bc-auto-grid">
        ${rules
          .map(
            (r) => `<div class="bc-card bc-auto-card">
              <div class="bc-auto-top">
                <div>
                  <h3 style="margin:0;">${esc(r.title)}</h3>
                  <p class="bc-text-sm bc-text-muted" style="margin:4px 0 0;">${esc(r.desc)}</p>
                </div>
                <label class="bc-switch">
                  <input type="checkbox" data-auto-toggle="${r.key}" ${auto[r.key] !== false ? 'checked' : ''} />
                  <span class="bc-switch-slider"></span>
                </label>
              </div>
              <div class="bc-auto-foot">
                <span class="bc-badge ${r.count > 0 && r.key !== 'autoDecrementStock' ? 'bc-badge-partial' : 'bc-badge-neutral'}">${r.count} item(s)</span>
                <a href="${r.href}" class="bc-btn bc-btn-ghost bc-btn-sm">Inspect →</a>
              </div>
            </div>`,
          )
          .join('')}
      </div>

      <div class="bc-card">
        <div class="bc-card-head">
          <h3>Automation Execution History</h3>
          <span class="bc-text-xs bc-text-muted">${auto.lastRunAt ? `Last run: ${esc(auto.lastRunAt.slice(0, 16).replace('T', ' '))}` : 'Not run yet'}</span>
        </div>
        ${
          history.length
            ? `<div class="bc-table-wrap"><table class="bc-table"><thead><tr><th>Timestamp</th><th>Action</th><th>Summary</th></tr></thead><tbody>${history.map((h) => `<tr><td class="bc-text-xs">${esc(formatDate(String(h.at).slice(0, 10)))}</td><td><strong>${esc(h.action)}</strong></td><td class="bc-text-sm">${esc(h.summary)}</td></tr>`).join('')}</tbody></table></div>`
            : `<div class="bc-empty"><p>Click "Run Checks Now" above to scan overdue invoices, low stock, expiring quotes & due retainers.</p></div>`
        }
      </div>
    </div>`;
}

export function bindAutomationEvents(root, ctx) {
  root.querySelectorAll('[data-auto-toggle]').forEach((el) => {
    el.addEventListener('change', () => {
      const key = el.dataset.autoToggle;
      ctx.updateState((s) => {
        s.automations = s.automations || {};
        s.automations[key] = el.checked;
        logAudit('Updated Automation Rule', `${key} → ${el.checked ? 'ON' : 'OFF'}`);
      });
      ctx.toast(`Rule ${el.checked ? 'enabled' : 'disabled'}.`, 'info');
    });
  });

  root.querySelector('[data-action="run-auto-check"]')?.addEventListener('click', () => {
    const today = todayIso();
    let generated = 0;
    let overdueCount = 0;
    let lowCount = 0;

    ctx.updateState((s) => {
      s.automations = s.automations || {};
      s.automations.history = s.automations.history || [];

      overdueCount = s.documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) === 'overdue').length;
      lowCount = (s.catalog || []).filter((i) => i.itemType === 'product' && Number(i.stockQty || 0) <= Number(i.minStock || 0)).length;

      // Draft due recurring retainers
      for (const rec of s.recurring || []) {
        if (!rec.active || !rec.nextDate || rec.nextDate > today) continue;
        const client = s.clients.find((c) => c.id === rec.clientId);
        const num = generateNextNumber('invoice');
        const days = Math.max(0, Number(s.business.defaultTermsDays) || 14);
        const items =
          Array.isArray(rec.items) && rec.items.length
            ? JSON.parse(JSON.stringify(rec.items))
            : [{ id: uid('it'), description: rec.description || rec.title || 'Monthly Retainer', hsn: s.business.defaultHsn || '', qty: 1, rate: Number(rec.amount) || 0, discountPct: 0, taxRate: '' }];
        s.documents.unshift({
          id: uid('doc'),
          type: 'invoice',
          number: num,
          clientId: rec.clientId || '',
          placeOfSupply: client?.stateCode || s.business.stateCode || '',
          issueDate: today,
          dueDate: addDaysIso(today, days),
          status: 'draft',
          currency: rec.currency || s.business.defaultCurrency || 'INR',
          taxMode: rec.taxMode || s.business.defaultTaxMode || 'gst_intra',
          taxLabel: rec.taxLabel || s.business.defaultTaxLabel || 'GST',
          taxRate: Number(rec.taxRate ?? s.business.defaultTaxRate ?? 18),
          discountType: 'percent',
          discountValue: 0,
          template: s.business.template || 'studio',
          printFormat: s.business.printFormat || 'a4',
          accentColor: s.business.accentColor || '#059669',
          items,
          payments: [],
          notes: rec.notes || s.business.defaultNotes || '',
          terms: `Net ${days} days.`,
          showUpiQr: Boolean((rec.currency || s.business.defaultCurrency || 'INR') === 'INR' && s.business.upiId),
          showPayLink: Boolean(s.business.paymentLink),
          payLink: s.business.paymentLink || '',
          clientSnapshot: client
            ? { name: client.name, taxId: client.taxId || '', state: client.state || '', stateCode: client.stateCode || '', address: client.address || '', email: client.email || '', phone: client.phone || '' }
            : null,
          businessSnapshot: {
            name: s.business.name || '',
            taxId: s.business.taxId || '',
            pan: s.business.pan || '',
            state: s.business.state || '',
            stateCode: s.business.stateCode || '',
            address: s.business.address || '',
            city: s.business.city || '',
          },
          createdAt: today,
        });
        s.business.nextInvoiceSeq = Math.max(1, Number(s.business.nextInvoiceSeq) || 1) + 1;
        rec.nextDate = addIntervalIso(rec.nextDate, rec.interval || 'monthly');
        generated++;
      }

      const now = new Date().toISOString();
      s.automations.lastRunAt = now;
      const summary = `${generated} retainer draft(s) created · ${overdueCount} overdue · ${lowCount} low stock`;
      s.automations.history.unshift({ id: uid('ah'), at: now, action: 'Manual Check Run', summary });
      if (s.automations.history.length > 30) s.automations.history = s.automations.history.slice(0, 30);
      logAudit('Automation Run', summary);
    });

    ctx.toast(`Check complete: ${generated} draft invoice(s), ${overdueCount} overdue, ${lowCount} low stock.`, 'success');
  });
}
