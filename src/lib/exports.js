import { buildCsv, computeDocumentTotals, getEffectiveStatus, getGstr1Period, round2, todayIso } from './format.js';
import { formatPlaceOfSupply, validateGstin } from './india.js';
import { getClientById } from './store.js';

export function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportDocumentsCsv(documents) {
  const headers = [
    'Number', 'PO Number', 'Type', 'Status', 'Client', 'Place of Supply',
    'Issue Date', 'Due Date', 'Currency', 'Subtotal', 'Discount', 'Taxable Value',
    'CGST', 'SGST', 'IGST', 'Tax Total', 'RCM', 'Shipping', 'Round-Off',
    'Grand Total', 'Cash Paid', 'TDS Deducted', 'Balance Due', 'Tax Mode',
  ];
  const rows = documents.map((doc) => {
    const t = computeDocumentTotals(doc);
    const client = getClientById(doc.clientId);
    return [
      doc.number,
      doc.poNumber || '',
      doc.type,
      getEffectiveStatus(doc),
      client?.name || doc.clientSnapshot?.name || '',
      formatPlaceOfSupply(doc.placeOfSupply || client?.stateCode || ''),
      doc.issueDate,
      doc.dueDate,
      doc.currency,
      t.subtotal.toFixed(2),
      t.totalDiscount.toFixed(2),
      t.taxableAmount.toFixed(2),
      t.cgst.toFixed(2),
      t.sgst.toFixed(2),
      t.igst.toFixed(2),
      t.taxTotal.toFixed(2),
      t.rcm ? 'Yes' : 'No',
      t.shippingCharge.toFixed(2),
      t.roundOffAmt.toFixed(2),
      t.total.toFixed(2),
      t.netCashPaid.toFixed(2),
      t.tdsTotal.toFixed(2),
      t.balanceDue.toFixed(2),
      doc.taxMode || 'gst_intra',
    ];
  });
  downloadFile(`billcraft-documents-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function exportClientsCsv(clients, documents) {
  const headers = ['Client Name', 'Contact', 'Email', 'Phone', 'State', 'GSTIN / Tax ID', 'Currency', 'Total Billed', 'Total Paid', 'TDS', 'Balance Due'];
  const rows = clients.map((c) => {
    const clientInvoices = documents.filter((d) => d.clientId === c.id && d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
    const billed = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
    const paid = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).netCashPaid, 0);
    const tds = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).tdsTotal, 0);
    const due = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0);
    return [c.name, c.contactName, c.email, c.phone, c.state || '', c.taxId || '', c.currency, billed.toFixed(2), paid.toFixed(2), tds.toFixed(2), due.toFixed(2)];
  });
  downloadFile(`billcraft-clients-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function exportCatalogCsv(catalog) {
  const headers = ['Item Name', 'Type', 'SKU', 'Category', 'HSN/SAC', 'Unit', 'Purchase Price', 'Rate', 'GST %', 'Stock Qty', 'Min Stock', 'Description'];
  const rows = catalog.map((it) => [
    it.name,
    it.itemType || 'service',
    it.sku || '',
    it.category || '',
    it.hsn || '',
    it.unit || '',
    Number(it.purchasePrice || 0).toFixed(2),
    Number(it.rate || 0).toFixed(2),
    String(it.taxRate ?? 18),
    String(it.stockQty ?? 0),
    String(it.minStock ?? 0),
    it.description || '',
  ]);
  downloadFile(`billcraft-catalog-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function exportExpensesCsv(expenses) {
  const headers = ['Date', 'Category', 'Vendor', 'Method', 'Currency', 'Amount', 'Tax Amount', 'Recurring', 'Note'];
  const rows = expenses.map((e) => [
    e.date,
    e.category,
    e.vendor,
    e.method || '',
    e.currency,
    Number(e.amount || 0).toFixed(2),
    Number(e.taxAmount || 0).toFixed(2),
    e.recurring || 'No',
    e.note || '',
  ]);
  downloadFile(`billcraft-expenses-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function exportPaymentsCsv(documents) {
  const headers = ['Date', 'Invoice #', 'Client', 'Method', 'Reference / UTR', 'Currency', 'Net Cash Received', 'TDS Deducted', 'Gross Settled'];
  const rows = [];
  for (const doc of documents) {
    if (getEffectiveStatus(doc) === 'void') continue;
    const client = getClientById(doc.clientId);
    for (const p of doc.payments || []) {
      const cash = round2(Number(p.amount) || 0);
      const tds = round2(Number(p.tdsAmount) || 0);
      rows.push([p.date, doc.number, client?.name || doc.clientSnapshot?.name || '', p.method || '', p.note || '', doc.currency || 'INR', cash.toFixed(2), tds.toFixed(2), round2(cash + tds).toFixed(2)]);
    }
  }
  downloadFile(`billcraft-payments-${todayIso()}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function exportGstReportCsv(invoices, periodLabel = 'all') {
  const headers = [
    'Document Number', 'Type', 'Document Date', 'Receiver Name', 'Receiver GSTIN',
    'Place of Supply', 'Supply Type', 'RCM', 'Currency', 'Taxable Value',
    'Default Rate (%)', 'CGST', 'SGST', 'IGST', 'Total Tax', 'Invoice Value',
  ];
  const rows = invoices
    .filter((d) => ['invoice', 'credit_note', 'debit_note'].includes(d.type) && getEffectiveStatus(d) !== 'void')
    .map((doc) => {
      const t = computeDocumentTotals(doc);
      const c = getClientById(doc.clientId);
      const supplyType = doc.taxMode === 'gst_intra' ? 'Intra-State' : doc.taxMode === 'gst_inter' ? 'Inter-State' : doc.taxMode || 'None';
      return [
        doc.number,
        doc.type,
        doc.issueDate,
        c?.name || doc.clientSnapshot?.name || '',
        c?.taxId || doc.clientSnapshot?.taxId || 'Unregistered / B2C',
        formatPlaceOfSupply(doc.placeOfSupply || c?.stateCode || c?.state || ''),
        supplyType,
        t.rcm ? 'Y' : 'N',
        doc.currency,
        t.taxableAmount.toFixed(2),
        t.hasLineTax ? 'Mixed' : String(doc.taxRate || 0),
        t.cgst.toFixed(2),
        t.sgst.toFixed(2),
        t.igst.toFixed(2),
        t.taxTotal.toFixed(2),
        t.total.toFixed(2),
      ];
    });
  const slug = String(periodLabel).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadFile(`billcraft-gst-register-${slug}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

/**
 * Formats date YYYY-MM-DD -> DD-MM-YYYY for Indian GST Offline Tool JSON schema.
 */
function toGstrDate(iso) {
  const parts = String(iso || '').slice(0, 10).split('-');
  if (parts.length !== 3) return iso || '';
  return `${parts[2]}-${parts[1]}-${parts[0]}`;
}

/**
 * Builds an Indian GST Offline Tool compatible GSTR-1 JSON object
 * with b2b, b2cs, cdnr, and hsn summary sections strictly from actual records.
 */
export function buildGstr1Json(documents, business, clients = [], fp = getGstr1Period(todayIso())) {
  const sellerGstin = String(business?.taxId || '').trim().toUpperCase();
  const sellerPos = String(business?.stateCode || validateGstin(sellerGstin).stateCode || '29').padStart(2, '0');
  const clientMap = new Map(clients.map((c) => [c.id, c]));

  const b2bMap = new Map();
  const b2csMap = new Map();
  const cdnrMap = new Map();
  const hsnMap = new Map();
  let curGt = 0;

  const validDocs = (documents || []).filter(
    (d) => ['invoice', 'credit_note', 'debit_note'].includes(d.type) && getEffectiveStatus(d) !== 'void' && (d.currency || 'INR') === 'INR',
  );

  for (const doc of validDocs) {
    const t = computeDocumentTotals(doc);
    const client = clientMap.get(doc.clientId) || doc.clientSnapshot || {};
    const ctin = String(client?.taxId || '').trim().toUpperCase();
    const isB2b = validateGstin(ctin).valid;
    const pos = String(doc.placeOfSupply || client?.stateCode || validateGstin(ctin).stateCode || sellerPos).padStart(2, '0');
    // Respect explicit taxMode on the saved document so GSTR-1 matches issued invoice PDFs.
    const isInter =
      doc.taxMode === 'gst_inter'
        ? true
        : doc.taxMode === 'gst_intra'
          ? false
          : pos !== sellerPos;
    const sign = doc.type === 'credit_note' ? -1 : 1;

    // Group invoice items by effective GST slab
    const rateBuckets = new Map();
    for (const it of t.items) {
      const rt = doc.taxMode === 'none' ? 0 : round2(Number(it.effectiveTaxRate ?? doc.taxRate ?? 0));
      const txval = round2(Number(it.lineTaxable ?? it.net ?? 0));
      const taxAmt = round2(Number(it.itemTaxAmt ?? 0));
      const prev = rateBuckets.get(rt) || { txval: 0, iamt: 0, camt: 0, samt: 0 };
      prev.txval = round2(prev.txval + txval);
      if (isInter) {
        prev.iamt = round2(prev.iamt + taxAmt);
      } else {
        const half = round2(taxAmt / 2);
        prev.camt = round2(prev.camt + half);
        prev.samt = round2(prev.samt + (taxAmt - half));
      }
      rateBuckets.set(rt, prev);

      // HSN/SAC summary
      const hsnCode = String(it.hsn || business?.defaultHsn || '').trim() || 'UNSPECIFIED';
      const hsnKey = `${hsnCode}|${rt}`;
      const hPrev = hsnMap.get(hsnKey) || { hsn_sc: hsnCode, desc: String(it.description || '').slice(0, 30), uqc: 'OTH', qty: 0, val: 0, txval: 0, iamt: 0, camt: 0, samt: 0, rt };
      hPrev.qty = round2(hPrev.qty + sign * Number(it.qty || 0));
      hPrev.txval = round2(hPrev.txval + sign * txval);
      hPrev.val = round2(hPrev.val + sign * (txval + taxAmt));
      if (isInter) hPrev.iamt = round2(hPrev.iamt + sign * taxAmt);
      else {
        const half = round2(taxAmt / 2);
        hPrev.camt = round2(hPrev.camt + sign * half);
        hPrev.samt = round2(hPrev.samt + sign * (taxAmt - half));
      }
      hsnMap.set(hsnKey, hPrev);
    }

    const itms = [...rateBuckets.entries()].map(([rt, b], idx) => ({
      num: idx + 1,
      itm_det: {
        txval: b.txval,
        rt,
        iamt: b.iamt,
        camt: b.camt,
        samt: b.samt,
        csamt: 0,
      },
    }));

    if (doc.type === 'invoice') {
      curGt = round2(curGt + t.total);
      if (isB2b) {
        if (!b2bMap.has(ctin)) b2bMap.set(ctin, { ctin, inv: [] });
        b2bMap.get(ctin).inv.push({
          inum: doc.number,
          idt: toGstrDate(doc.issueDate),
          val: t.total,
          pos,
          rchrg: t.rcm ? 'Y' : 'N',
          inv_typ: 'R',
          itms,
        });
      } else {
        for (const [rt, b] of rateBuckets.entries()) {
          const sply_ty = isInter ? 'INTER' : 'INTRA';
          const key = `${sply_ty}|${pos}|${rt}`;
          const prev = b2csMap.get(key) || { sply_ty, pos, typ: 'OE', rt, txval: 0, iamt: 0, camt: 0, samt: 0, csamt: 0 };
          prev.txval = round2(prev.txval + b.txval);
          prev.iamt = round2(prev.iamt + b.iamt);
          prev.camt = round2(prev.camt + b.camt);
          prev.samt = round2(prev.samt + b.samt);
          b2csMap.set(key, prev);
        }
      }
    } else if (isB2b) {
      if (!cdnrMap.has(ctin)) cdnrMap.set(ctin, { ctin, nt: [] });
      cdnrMap.get(ctin).nt.push({
        ntty: doc.type === 'credit_note' ? 'C' : 'D',
        nt_num: doc.number,
        nt_dt: toGstrDate(doc.issueDate),
        inum: doc.originalInvoiceNumber || '',
        idt: toGstrDate(doc.originalInvoiceDate || ''),
        val: t.total,
        pos,
        rchrg: t.rcm ? 'Y' : 'N',
        itms,
      });
    } else {
      // Unregistered (B2C) Credit/Debit Notes adjust Table 7 (b2cs) so B2CS matches HSN summary.
      for (const [rt, b] of rateBuckets.entries()) {
        const sply_ty = isInter ? 'INTER' : 'INTRA';
        const key = `${sply_ty}|${pos}|${rt}`;
        const prev = b2csMap.get(key) || { sply_ty, pos, typ: 'OE', rt, txval: 0, iamt: 0, camt: 0, samt: 0, csamt: 0 };
        prev.txval = round2(prev.txval + sign * b.txval);
        prev.iamt = round2(prev.iamt + sign * b.iamt);
        prev.camt = round2(prev.camt + sign * b.camt);
        prev.samt = round2(prev.samt + sign * b.samt);
        b2csMap.set(key, prev);
      }
    }
  }

  return {
    gstin: sellerGstin,
    fp,
    gt: curGt,
    cur_gt: curGt,
    version: 'GST3.1.4',
    hash: 'hash',
    b2b: [...b2bMap.values()],
    b2cs: [...b2csMap.values()],
    cdnr: [...cdnrMap.values()],
    hsn: {
      data: [...hsnMap.values()].map((h, i) => ({ num: i + 1, ...h, csamt: 0 })),
    },
  };
}

/**
 * Validates documents, seller GSTIN, client GSTINs, HSN/SAC codes, and B2CS netting
 * before exporting GSTR-1 JSON. Returns { ok, errors, warnings, stats }.
 */
export function validateGstr1Data(documents, business, clients = [], fp = getGstr1Period(todayIso())) {
  const errors = [];
  const warnings = [];
  const clientMap = new Map((clients || []).map((c) => [c.id, c]));

  const sellerGstin = String(business?.taxId || '').trim().toUpperCase();
  if (business?.gstRegistered !== false) {
    if (!sellerGstin) {
      errors.push('Business GSTIN is missing in Settings. Required for official GSTR-1 JSON upload.');
    } else {
      const check = validateGstin(sellerGstin);
      if (!check.valid) {
        errors.push(`Business GSTIN "${sellerGstin}" is invalid: ${check.message}`);
      } else if (business?.stateCode && String(business.stateCode).padStart(2, '0') !== check.stateCode) {
        warnings.push(`Business state code (${business.stateCode}) does not match GSTIN prefix (${check.stateCode}).`);
      }
    }
  }

  const eligible = (documents || []).filter(
    (d) => ['invoice', 'credit_note', 'debit_note'].includes(d.type) && getEffectiveStatus(d) !== 'void',
  );
  const nonInrCount = eligible.filter((d) => (d.currency || 'INR') !== 'INR').length;
  if (nonInrCount > 0) {
    warnings.push(`${nonInrCount} non-INR document(s) are excluded from GSTR-1 JSON (INR only).`);
  }

  let missingHsnCount = 0;
  let invalidClientGstinCount = 0;
  let missingOrigRefCount = 0;
  let missingPosCount = 0;

  for (const doc of eligible) {
    if ((doc.currency || 'INR') !== 'INR') continue;
    const client = clientMap.get(doc.clientId) || doc.clientSnapshot || {};
    const ctin = String(client?.taxId || '').trim().toUpperCase();
    const isB2b = ctin ? validateGstin(ctin).valid : false;
    if (ctin && !isB2b) {
      invalidClientGstinCount++;
    }
    if (!doc.placeOfSupply && !client?.stateCode && !isB2b) {
      missingPosCount++;
    }
    if ((doc.type === 'credit_note' || doc.type === 'debit_note') && isB2b && (!doc.originalInvoiceNumber || !doc.originalInvoiceDate)) {
      missingOrigRefCount++;
    }
    for (const it of doc.items || []) {
      const hsn = String(it?.hsn || business?.defaultHsn || '').trim();
      if (!hsn) missingHsnCount++;
    }
  }

  if (invalidClientGstinCount > 0) {
    warnings.push(`${invalidClientGstinCount} document(s) have an invalid client GSTIN and will be grouped under B2CS (Unregistered).`);
  }
  if (missingHsnCount > 0) {
    warnings.push(`${missingHsnCount} line item(s) lack an HSN/SAC code and appear as "UNSPECIFIED".`);
  }
  if (missingOrigRefCount > 0) {
    warnings.push(`${missingOrigRefCount} B2B Credit/Debit Note(s) are missing original invoice number or date.`);
  }
  if (missingPosCount > 0) {
    warnings.push(`${missingPosCount} document(s) have no Place of Supply set (defaulting to seller state).`);
  }

  const payload = buildGstr1Json(documents, business, clients, fp);
  const negativeB2cs = (payload.b2cs || []).filter((b) => b.txval < 0 || b.iamt < 0 || b.camt < 0 || b.samt < 0);
  if (negativeB2cs.length > 0) {
    warnings.push(`${negativeB2cs.length} B2CS summary bucket(s) are negative after netting credit notes — review with your CA before filing.`);
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      b2bCount: payload.b2b.reduce((s, g) => s + g.inv.length, 0),
      b2csBuckets: payload.b2cs.length,
      cdnrCount: payload.cdnr.reduce((s, g) => s + g.nt.length, 0),
      hsnRows: payload.hsn.data.length,
    },
  };
}

export function exportGstr1Json(documents, business, clients = [], periodLabel = 'all', fpOverride = '') {
  const validDocs = (documents || []).filter((d) => ['invoice', 'credit_note', 'debit_note'].includes(d.type) && getEffectiveStatus(d) !== 'void');
  const inferredDate = validDocs.length ? validDocs.map((d) => d.issueDate).filter(Boolean).sort().at(-1) : todayIso();
  const fp = /^\d{6}$/.test(fpOverride) ? fpOverride : getGstr1Period(inferredDate || todayIso());
  const payload = buildGstr1Json(documents, business, clients, fp);
  const slug = String(periodLabel).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  downloadFile(`billcraft-gstr1-${fp}-${slug}.json`, JSON.stringify(payload, null, 2), 'application/json;charset=utf-8');
  return payload;
}

export function computeGstr3bSummary(documents = [], purchases = [], primaryCur = 'INR') {
  const validInvs = documents.filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void' && (d.currency || primaryCur) === primaryCur);
  const cns = documents.filter((d) => d.type === 'credit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || primaryCur) === primaryCur);
  const dns = documents.filter((d) => d.type === 'debit_note' && getEffectiveStatus(d) !== 'void' && (d.currency || primaryCur) === primaryCur);

  let taxableOut = 0;
  let exemptOut = 0;
  let rcmOut = 0;
  let cgstOut = 0;
  let sgstOut = 0;
  let igstOut = 0;

  for (const inv of validInvs) {
    const t = computeDocumentTotals(inv);
    if (t.rcm) {
      rcmOut = round2(rcmOut + t.taxableAmount);
      continue;
    }
    if (inv.taxMode === 'none' || t.taxTotal === 0) exemptOut = round2(exemptOut + t.taxableAmount);
    else taxableOut = round2(taxableOut + t.taxableAmount);
    cgstOut = round2(cgstOut + t.cgst);
    sgstOut = round2(sgstOut + t.sgst);
    igstOut = round2(igstOut + t.igst);
  }
  for (const cn of cns) {
    const t = computeDocumentTotals(cn);
    if (t.rcm) {
      rcmOut = round2(rcmOut - t.taxableAmount);
      continue;
    }
    if (cn.taxMode === 'none' || t.taxTotal === 0) exemptOut = round2(exemptOut - t.taxableAmount);
    else taxableOut = round2(taxableOut - t.taxableAmount);
    cgstOut = round2(cgstOut - t.cgst);
    sgstOut = round2(sgstOut - t.sgst);
    igstOut = round2(igstOut - t.igst);
  }
  for (const dn of dns) {
    const t = computeDocumentTotals(dn);
    if (t.rcm) {
      rcmOut = round2(rcmOut + t.taxableAmount);
      continue;
    }
    if (dn.taxMode === 'none' || t.taxTotal === 0) exemptOut = round2(exemptOut + t.taxableAmount);
    else taxableOut = round2(taxableOut + t.taxableAmount);
    cgstOut = round2(cgstOut + t.cgst);
    sgstOut = round2(sgstOut + t.sgst);
    igstOut = round2(igstOut + t.igst);
  }

  const itcTotal = round2(purchases.filter((p) => (p.currency || primaryCur) === primaryCur).reduce((s, p) => s + Number(p.taxAmount || 0), 0));
  const totalOutTax = round2(cgstOut + sgstOut + igstOut);
  const netPayable = round2(Math.max(0, totalOutTax - itcTotal));

  return { taxableOut, exemptOut, rcmOut, cgstOut, sgstOut, igstOut, totalOutTax, itcTotal, netPayable };
}
