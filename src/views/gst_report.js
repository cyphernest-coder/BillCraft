import { computeGstr3bSummary, exportGstReportCsv, exportGstr1Json, validateGstr1Data } from '../lib/exports.js';
import {
  computeDocumentTotals,
  esc,
  formatDate,
  formatMoney,
  getEffectiveStatus,
  getGstr1Period,
  getIndianFY,
  getIndianQuarter,
  monthKey,
  round2,
  todayIso,
} from '../lib/format.js';
import { icon } from '../lib/icons.js';
import { formatPlaceOfSupply, validateGstin } from '../lib/india.js';
import { getClientById } from '../lib/store.js';

let periodFilter = 'all'; // 'all' | 'month' | 'quarter' | 'fy'
let activeTab = 'register'; // 'register' | 'gstr3b' | 'hsn' | 'notes'

function matchPeriod(isoDate, curMonth, curQ, curFy) {
  if (periodFilter === 'month') return monthKey(isoDate) === curMonth;
  if (periodFilter === 'quarter') return getIndianFY(isoDate) === curFy && getIndianQuarter(isoDate) === curQ;
  if (periodFilter === 'fy') return getIndianFY(isoDate) === curFy;
  return true;
}

export function renderGstReportView(state) {
  const curMonth = monthKey(todayIso());
  const curQ = getIndianQuarter(todayIso());
  const curFy = getIndianFY(todayIso());
  const primaryCur = state.business.defaultCurrency || 'INR';

  const validInvoices = state.documents.filter((d) => {
    if (d.type !== 'invoice' || getEffectiveStatus(d) === 'void') return false;
    if ((d.currency || 'INR') !== primaryCur) return false;
    return matchPeriod(d.issueDate, curMonth, curQ, curFy);
  });

  const notesDocs = state.documents.filter((d) => {
    if (!['credit_note', 'debit_note'].includes(d.type) || getEffectiveStatus(d) === 'void') return false;
    if ((d.currency || 'INR') !== primaryCur) return false;
    return matchPeriod(d.issueDate, curMonth, curQ, curFy);
  });

  let taxableSum = 0;
  let cgstSum = 0;
  let sgstSum = 0;
  let igstSum = 0;
  let totalTaxSum = 0;
  let grossSum = 0;
  let b2bCount = 0;
  let rcmCount = 0;
  let missingHsnCount = 0;
  const hsnMap = new Map();

  const rows = validInvoices.map((doc) => {
    const t = computeDocumentTotals(doc);
    const c = getClientById(doc.clientId) || doc.clientSnapshot;
    taxableSum = round2(taxableSum + t.taxableAmount);
    grossSum = round2(grossSum + t.total);
    if (!t.rcm) {
      cgstSum = round2(cgstSum + t.cgst);
      sgstSum = round2(sgstSum + t.sgst);
      igstSum = round2(igstSum + t.igst);
      totalTaxSum = round2(totalTaxSum + t.taxTotal);
    } else {
      rcmCount++;
    }
    if (c?.taxId && validateGstin(c.taxId).valid) b2bCount++;

    for (const it of t.items) {
      const rawCode = String(it.hsn || state.business?.defaultHsn || '').trim();
      if (!rawCode) missingHsnCount++;
      const code = rawCode || 'UNSPECIFIED';
      const rt = Number(it.effectiveTaxRate || 0);
      const key = `${code}|${rt}`;
      const prev = hsnMap.get(key) || { hsn: code, rate: rt, qty: 0, taxable: 0, tax: 0 };
      prev.qty = round2(prev.qty + Number(it.qty || 0));
      prev.taxable = round2(prev.taxable + Number(it.lineTaxable ?? it.net ?? 0));
      prev.tax = round2(prev.tax + Number(it.itemTaxAmt || 0));
      hsnMap.set(key, prev);
    }
    return { doc, t, c };
  });

  // Net Credit/Debit Notes into HSN summary so this tab matches exported GSTR-1 JSON Table 12
  for (const nd of notesDocs) {
    const t = computeDocumentTotals(nd);
    const sign = nd.type === 'credit_note' ? -1 : 1;
    for (const it of t.items) {
      const code = String(it.hsn || state.business?.defaultHsn || '').trim() || 'UNSPECIFIED';
      const rt = Number(it.effectiveTaxRate || 0);
      const key = `${code}|${rt}`;
      const prev = hsnMap.get(key) || { hsn: code, rate: rt, qty: 0, taxable: 0, tax: 0 };
      prev.qty = round2(prev.qty + sign * Number(it.qty || 0));
      prev.taxable = round2(prev.taxable + sign * Number(it.lineTaxable ?? it.net ?? 0));
      prev.tax = round2(prev.tax + sign * Number(it.itemTaxAmt || 0));
      hsnMap.set(key, prev);
    }
  }

  const hsnRows = [...hsnMap.values()].sort((a, b) => b.taxable - a.taxable);
  const periodDocs = [...validInvoices, ...notesDocs];
  const periodPurchases = (state.purchases || []).filter((p) => (p.currency || primaryCur) === primaryCur && matchPeriod(p.date, curMonth, curQ, curFy));
  const purchaseTaxable = round2(periodPurchases.reduce((s, p) => s + Number(p.taxableAmount || 0), 0));
  const rcmTaxSum = round2(validInvoices.reduce((s, d) => { const t = computeDocumentTotals(d); return s + (t.rcm ? t.taxTotal : 0); }, 0));
  const gstr3b = computeGstr3bSummary(periodDocs, periodPurchases, primaryCur);
  const gstrValidation = validateGstr1Data(periodDocs, state.business, state.clients);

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
          <h1 class="bc-page-title">GST & Taxation Center</h1>
          <p class="bc-page-sub">GSTR-1 CSV/JSON export & GSTR-3B preparation summary for ${esc(periodLabels[periodFilter])} (${esc(primaryCur)}). Verify with your CA before filing on gst.gov.in.</p>
        </div>
        <div class="bc-head-actions">
          <button type="button" class="bc-btn bc-btn-secondary" data-action="export-gstr1-json">${icon('database', 15)} Export GSTR-1 JSON</button>
          <button type="button" class="bc-btn bc-btn-primary" data-action="export-gst-csv">${icon('download', 15)} Export GST CSV</button>
        </div>
      </div>

      <div class="bc-banner-info">
        ${icon('shield', 16)}
        <span><strong>Preparation Report Only:</strong> BillCraft does not submit returns directly to the GST Portal. Upload the exported JSON/CSV to the official GST Offline Tool or review with your CA before filing.${missingHsnCount > 0 ? ` <strong>Note:</strong> ${missingHsnCount} line item(s) lack an HSN/SAC code and appear as <code>UNSPECIFIED</code>.` : ''}</span>
      </div>

      ${
        gstrValidation.errors.length || gstrValidation.warnings.length
          ? `<div style="margin-bottom:12px;padding:12px 14px;border-radius:10px;border:1px solid ${gstrValidation.errors.length ? '#fecaca' : '#fde68a'};background:${gstrValidation.errors.length ? '#fef2f2' : '#fffbeb'};color:${gstrValidation.errors.length ? '#991b1b' : '#92400e'};font-size:13px;line-height:1.5;">
              <strong>${gstrValidation.errors.length ? 'GSTR-1 Readiness Issues' : 'GSTR-1 Pre-Export Checks'}</strong>
              <ul style="margin:6px 0 0;padding-left:18px;">
                ${gstrValidation.errors.map((m) => `<li><strong>Error:</strong> ${esc(m)}</li>`).join('')}
                ${gstrValidation.warnings.map((m) => `<li>${esc(m)}</li>`).join('')}
              </ul>
            </div>`
          : ''
      }

      <div class="bc-toolbar" style="margin-bottom:12px;">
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
        <div class="bc-tabs-row" style="margin:0;">
          <button type="button" class="bc-tab-btn ${activeTab === 'register' ? 'active' : ''}" data-gst-tab="register">Sales Register (${rows.length})</button>
          <button type="button" class="bc-tab-btn ${activeTab === 'gstr3b' ? 'active' : ''}" data-gst-tab="gstr3b">GSTR-3B Prep</button>
          <button type="button" class="bc-tab-btn ${activeTab === 'hsn' ? 'active' : ''}" data-gst-tab="hsn">HSN/SAC (${hsnRows.length})</button>
          <button type="button" class="bc-tab-btn ${activeTab === 'notes' ? 'active' : ''}" data-gst-tab="notes">CN/DN (${notesDocs.length})</button>
        </div>
      </div>

      <div class="bc-kpi-grid">
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">Taxable Value</div>
          <div class="bc-kpi-val">${esc(formatMoney(taxableSum, primaryCur))}</div>
          <div class="bc-kpi-meta">${rows.length} invoice(s) · ${b2bCount} B2B · ${rcmCount} RCM</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">CGST Collected</div>
          <div class="bc-kpi-val">${esc(formatMoney(cgstSum, primaryCur))}</div>
          <div class="bc-kpi-meta">Intra-state (excl. RCM)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">SGST Collected</div>
          <div class="bc-kpi-val">${esc(formatMoney(sgstSum, primaryCur))}</div>
          <div class="bc-kpi-meta">Intra-state (excl. RCM)</div>
        </div>
        <div class="bc-kpi-card">
          <div class="bc-kpi-label">IGST / Output GST</div>
          <div class="bc-kpi-val bc-kpi-pos">${esc(formatMoney(totalTaxSum, primaryCur))}</div>
          <div class="bc-kpi-meta">IGST: ${esc(formatMoney(igstSum, primaryCur))}${rcmTaxSum > 0 ? ` · RCM: ${esc(formatMoney(rcmTaxSum, primaryCur))}` : ` · Gross: ${esc(formatMoney(grossSum, primaryCur))}`}</div>
        </div>
      </div>

      ${
        activeTab === 'gstr3b'
          ? `<div class="bc-card">
              <div class="bc-card-head">
                <h3>GSTR-3B Preparation Summary (${esc(periodLabels[periodFilter])})</h3>
                <span class="bc-text-xs bc-text-muted">Outward supplies minus Credit Notes plus Debit Notes, offset by Purchase Input GST (ITC).</span>
              </div>
              <div class="bc-table-wrap">
                <table class="bc-table">
                  <thead><tr><th>Table / Section</th><th class="bc-num">Taxable Value</th><th class="bc-num">CGST</th><th class="bc-num">SGST</th><th class="bc-num">IGST</th><th class="bc-num">Total Tax</th></tr></thead>
                  <tbody>
                    <tr>
                      <td><strong>3.1(a) Outward Taxable Supplies</strong><div class="bc-text-xs bc-text-muted">Net of CN/DN adjustments</div></td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.taxableOut, primaryCur))}</td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.cgstOut, primaryCur))}</td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.sgstOut, primaryCur))}</td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.igstOut, primaryCur))}</td>
                      <td class="bc-num"><strong>${esc(formatMoney(gstr3b.totalOutTax, primaryCur))}</strong></td>
                    </tr>
                    <tr>
                      <td><strong>3.1(c) Nil-Rated / Exempt Supplies</strong></td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.exemptOut, primaryCur))}</td>
                      <td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td>
                    </tr>
                    <tr>
                      <td><strong>3.1(d) Supplies Under RCM (Ref)</strong></td>
                      <td class="bc-num">${esc(formatMoney(gstr3b.rcmOut, primaryCur))}</td>
                      <td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td>
                      <td class="bc-num">${esc(formatMoney(rcmTaxSum, primaryCur))}</td>
                    </tr>
                    <tr>
                      <td><strong>4(A) Eligible ITC (from Purchases)</strong><div class="bc-text-xs bc-text-muted">Log supplier bills in <a href="#/suppliers">Suppliers</a></div></td>
                      <td class="bc-num">${esc(formatMoney(purchaseTaxable, primaryCur))}</td>
                      <td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td>
                      <td class="bc-num bc-kpi-pos">−${esc(formatMoney(gstr3b.itcTotal, primaryCur))}</td>
                    </tr>
                    <tr class="bc-row-total">
                      <td><strong>Estimated Net GST Payable</strong></td>
                      <td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td><td class="bc-num">—</td>
                      <td class="bc-num"><strong>${esc(formatMoney(gstr3b.netPayable, primaryCur))}</strong></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>`
          : activeTab === 'hsn'
            ? `<div class="bc-card">
                <h3>HSN / SAC Summary (${hsnRows.length})</h3>
                <p class="bc-text-xs bc-text-muted" style="margin:0 0 10px;">Net of Credit &amp; Debit Notes for the selected period.</p>
                ${
                  hsnRows.length
                    ? `<div class="bc-table-wrap">
                        <table class="bc-table">
                          <thead><tr><th>HSN / SAC</th><th class="bc-num">GST Rate</th><th class="bc-num">Qty</th><th class="bc-num">Taxable Value</th><th class="bc-num">Total Tax</th></tr></thead>
                          <tbody>
                            ${hsnRows
                              .map(
                                (h) => `<tr>
                                  <td><strong>${esc(h.hsn)}</strong></td>
                                  <td class="bc-num">${esc(h.rate)}%</td>
                                  <td class="bc-num">${esc(h.qty)}</td>
                                  <td class="bc-num">${esc(formatMoney(h.taxable, primaryCur))}</td>
                                  <td class="bc-num"><strong>${esc(formatMoney(h.tax, primaryCur))}</strong></td>
                                </tr>`,
                              )
                              .join('')}
                          </tbody>
                        </table>
                      </div>`
                    : `<div class="bc-empty"><p>No line items in this period.</p></div>`
                }
              </div>`
            : activeTab === 'notes'
              ? `<div class="bc-card">
                  <h3>Credit & Debit Note Register (${notesDocs.length})</h3>
                  ${
                    notesDocs.length
                      ? `<div class="bc-table-wrap">
                          <table class="bc-table">
                            <thead><tr><th>Note #</th><th>Type</th><th>Orig. Invoice</th><th>Date</th><th>Party</th><th class="bc-num">Taxable</th><th class="bc-num">GST</th><th class="bc-num">Total</th></tr></thead>
                            <tbody>
                              ${notesDocs
                                .map((d) => {
                                  const t = computeDocumentTotals(d);
                                  const c = getClientById(d.clientId) || d.clientSnapshot;
                                  return `<tr>
                                    <td><a href="#/builder?id=${encodeURIComponent(d.id)}" class="bc-row-link">${esc(d.number)}</a></td>
                                    <td><span class="bc-badge ${d.type === 'credit_note' ? 'bc-badge-partial' : 'bc-badge-sent'}">${d.type === 'credit_note' ? 'Credit Note' : 'Debit Note'}</span></td>
                                    <td class="bc-text-xs">${esc(d.originalInvoiceNumber || '—')}</td>
                                    <td>${esc(formatDate(d.issueDate))}</td>
                                    <td>${esc(c?.name || '—')}</td>
                                    <td class="bc-num">${esc(formatMoney(t.taxableAmount, primaryCur))}</td>
                                    <td class="bc-num">${esc(formatMoney(t.taxTotal, primaryCur))}</td>
                                    <td class="bc-num"><strong>${esc(formatMoney(t.total, primaryCur))}</strong></td>
                                  </tr>`;
                                })
                                .join('')}
                            </tbody>
                          </table>
                        </div>`
                      : `<div class="bc-empty"><p>No Credit Notes or Debit Notes in this period.</p></div>`
                  }
                </div>`
              : `<div class="bc-card">
                  <div class="bc-card-head">
                    <h3>Tax Invoice Register (${rows.length})</h3>
                    <span class="bc-text-xs bc-text-muted">Official GST Offline Tool JSON schema (b2b, b2cs, cdnr, hsn).</span>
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
                                    <td><a href="#/builder?id=${encodeURIComponent(doc.id)}" class="bc-row-link">${esc(doc.number)}</a>${t.rcm ? ' <span class="bc-badge bc-badge-partial">RCM</span>' : ''}</td>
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
                </div>`
      }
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

  root.querySelectorAll('[data-gst-tab]').forEach((b) => {
    b.addEventListener('click', () => {
      activeTab = b.dataset.gstTab;
      ctx.rerender();
    });
  });

  const getFilteredDocs = (s) => {
    const curMonth = monthKey(todayIso());
    const curQ = getIndianQuarter(todayIso());
    const curFy = getIndianFY(todayIso());
    const primaryCur = s.business.defaultCurrency || 'INR';
    return s.documents.filter((d) => (d.currency || primaryCur) === primaryCur && matchPeriod(d.issueDate, curMonth, curQ, curFy));
  };

  root.querySelector('[data-action="export-gst-csv"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    exportGstReportCsv(getFilteredDocs(s), periodFilter);
    ctx.toast(`Exported GST register CSV (${periodFilter}).`, 'success');
  });

  root.querySelector('[data-action="export-gstr1-json"]')?.addEventListener('click', () => {
    const s = ctx.getState();
    const filteredDocs = getFilteredDocs(s);
    const fp = periodFilter === 'month' ? getGstr1Period(todayIso()) : '';
    exportGstr1Json(filteredDocs, s.business, s.clients, periodFilter, fp);
    ctx.toast('Exported GSTR-1 JSON (b2b, b2cs, cdnr, hsn).', 'success');
  });
}
