import { exportGstReportCsv } from '../lib/exports.js';
import {
  computeDocumentTotals,
  esc,
  formatDate,
  formatMoney,
  getEffectiveStatus,
  getIndianFY,
  getIndianQuarter,
  monthKey,
  todayIso,
} from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { formatPlaceOfSupply } from '../lib/india.js';
import { getClientById } from '../lib/store.js';

let periodFilter = 'all'; // 'all' | 'month' | 'quarter' | 'fy'

export function renderGstReportView(state) {
  const curMonth = monthKey(todayIso());
  const curQ = getIndianQuarter(todayIso());
  const curFy = getIndianFY(todayIso());
  const primaryCur = state.business.defaultCurrency || 'INR';

  const validInvoices = state.documents.filter((d) => {
    if (d.type !== 'invoice' || getEffectiveStatus(d) === 'void') return false;
    if ((d.currency || 'INR') !== primaryCur) return false;
    if (periodFilter === 'month') return monthKey(d.issueDate) === curMonth;
    if (periodFilter === 'quarter') return getIndianFY(d.issueDate) === curFy && getIndianQuarter(d.issueDate) === curQ;
    if (periodFilter === 'fy') return getIndianFY(d.issueDate) === curFy;
    return true;
  });

  let taxableSum = 0;
  let cgstSum = 0;
  let sgstSum = 0;
  let igstSum = 0;
  let totalTaxSum = 0;
  let grossSum = 0;
  let b2bCount = 0;

  const rows = validInvoices.map((doc) => {
    const t = computeDocumentTotals(doc);
    const c = getClientById(doc.clientId);
    taxableSum += t.taxableAmount;
    cgstSum += t.cgst;
    sgstSum += t.sgst;
    igstSum += t.igst;
    totalTaxSum += t.taxTotal;
    grossSum += t.total;
    if (c?.taxId) b2bCount++;
    return { doc, t, c };
  });

  const periodLabels = {
    all: 'All Time',
    month: 'This Month',
    quarter: `${curQ} ${curFy}`,
    fy: curFy,
  };

  return `
    <div class="bc-page">
      <div class="bc-page-head">
        <div>
          <h1 class="bc-page-title">GST / Tax Report</h1>
          <p class="bc-page-sub">GSTR-1-style sales register for ${esc(periodLabels[periodFilter])} (${esc(primaryCur)} invoices, excluding void & drafts check before filing).</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-primary" data-action="export-gst-csv">${icon('download', 15)} Export GST Register CSV</button>
        </div>
      </div>

      <div class="bc-filter-pills">
        ${[
          ['all', 'All Time'],
          ['month', 'This Month'],
          ['quarter', `${curQ}`],
          ['fy', `${curFy}`],
        ]
          .map(([k, lbl]) => `<button type="button" class="bc-pill ${periodFilter === k ? 'active' : ''}" data-gst-period="${k}">${esc(lbl)}</button>`)
          .join('')}
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Taxable Value</div>
          <div class="bc-kpi-val">${esc(formatMoney(taxableSum, primaryCur))}</div>
          <div class="bc-kpi-meta">${rows.length} invoice(s) · ${b2bCount} B2B with GSTIN</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">CGST Collected</div>
          <div class="bc-kpi-val">${esc(formatMoney(cgstSum, primaryCur))}</div>
          <div class="bc-kpi-meta">Intra-state central share</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">SGST Collected</div>
          <div class="bc-kpi-val">${esc(formatMoney(sgstSum, primaryCur))}</div>
          <div class="bc-kpi-meta">Intra-state state share</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">IGST / Total GST</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalTaxSum, primaryCur))}</div>
          <div class="bc-kpi-meta">IGST: ${esc(formatMoney(igstSum, primaryCur))} · Gross: ${esc(formatMoney(grossSum, primaryCur))}</div>
        </div>
      </div>

      <div class="bc-card">
        <div class="bc-card-head">
          <h3>Tax Invoice Register (${rows.length})</h3>
          <span class="bc-text-xs bc-text-muted">Verify figures with your CA before filing GSTR-1 / GSTR-3B.</span>
        </div>
        ${
          rows.length
            ? `<div class="bc-table-wrap">
                <table class="bc-table">
                  <thead>
                    <tr>
                      <th>Invoice #</th>
                      <th>Date</th>
                      <th>Receiver</th>
                      <th>GSTIN</th>
                      <th>Place of Supply</th>
                      <th class="bc-num">Taxable</th>
                      <th class="bc-num">CGST</th>
                      <th class="bc-num">SGST</th>
                      <th class="bc-num">IGST</th>
                      <th class="bc-num">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${rows
                      .map(
                        ({ doc, t, c }) => `<tr>
                          <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a></td>
                          <td>${esc(formatDate(doc.issueDate))}</td>
                          <td>${esc(c?.name || '—')}</td>
                          <td><span class="bc-text-xs">${esc(c?.taxId || 'B2C')}</span></td>
                          <td><span class="bc-text-xs">${esc(formatPlaceOfSupply(doc.placeOfSupply || c?.stateCode || c?.state || '—'))}</span></td>
                          <td class="bc-num">${esc(formatMoney(t.taxableAmount, primaryCur))}</td>
                          <td class="bc-num">${esc(formatMoney(t.cgst, primaryCur))}</td>
                          <td class="bc-num">${esc(formatMoney(t.sgst, primaryCur))}</td>
                          <td class="bc-num">${esc(formatMoney(t.igst, primaryCur))}</td>
                          <td class="bc-num"><strong>${esc(formatMoney(t.total, primaryCur))}</strong></td>
                        </tr>`,
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : `<div class="bc-empty"><p>No ${esc(primaryCur)} invoices in this period yet.</p></div>`
        }
      </div>
    </div>
  `;
}

export function bindGstReportEvents(root, ctx) {
  root.querySelectorAll('[data-gst-period]').forEach((b) => {
    b.addEventListener('click', () => {
      periodFilter = b.dataset.gstPeriod;
      ctx.rerender();
    });
  });

  root.querySelector('[data-action="export-gst-csv"]')?.addEventListener('click', () => {
    exportGstReportCsv(ctx.getState().documents, periodFilter);
    ctx.toast('Exported GST register CSV.', 'success');
  });
}
