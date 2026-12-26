import { buildCsv, parseCsv, uid } from './format.js';
import { getStateByCode, getStateByName, validateGstin } from './india.js';

/**
 * Bulk CSV importers with sample template generators, duplicate detection,
 * and Mod-36 GSTIN validation for Customers and Products/Services Catalog.
 */

export const CLIENT_CSV_HEADERS = ['Name', 'GSTIN', 'State', 'Phone', 'Email', 'Address', 'Currency'];
export const CATALOG_CSV_HEADERS = ['Item Name', 'Type', 'SKU', 'Category', 'HSN/SAC', 'Unit', 'Purchase Price', 'Rate', 'GST %', 'Stock Qty', 'Min Stock', 'Description'];

export function getSampleClientsCsv() {
  return buildCsv(CLIENT_CSV_HEADERS, [
    ['Sharma Traders Pvt Ltd', '', 'Karnataka', '', 'accounts@sharma.example', 'Bengaluru', 'INR'],
    ['Mehta Digital Agency', '', 'Maharashtra', '', 'billing@mehta.example', 'Mumbai', 'INR'],
  ]);
}

export function getSampleCatalogCsv() {
  return buildCsv(CATALOG_CSV_HEADERS, [
    ['Website Redesign', 'service', 'SRV-WEB', 'Design', '998391', 'project', '0', '45000', '18', '0', '0', 'Responsive website design & build'],
    ['Wireless Barcode Scanner', 'product', 'PRD-SCAN-01', 'Hardware', '847160', 'pcs', '1800', '2950', '18', '15', '5', 'USB/Bluetooth handheld scanner'],
  ]);
}

function normHeader(h) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function findCol(headers, aliases) {
  const norm = headers.map(normHeader);
  for (const a of aliases) {
    const idx = norm.indexOf(normHeader(a));
    if (idx >= 0) return idx;
  }
  return -1;
}

export function previewClientsCsvImport(csvText, existingClients = []) {
  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one client row.', validRows: [], invalidRows: [] };
  }
  const headers = rows[0];
  const iName = findCol(headers, ['name', 'clientname', 'customername', 'businessname']);
  const iGst = findCol(headers, ['gstin', 'taxid', 'gst']);
  const iState = findCol(headers, ['state', 'statecode']);
  const iPhone = findCol(headers, ['phone', 'mobile', 'whatsapp']);
  const iEmail = findCol(headers, ['email', 'mail']);
  const iAddr = findCol(headers, ['address', 'billingaddress']);
  const iCur = findCol(headers, ['currency']);

  if (iName < 0) {
    return { ok: false, error: 'Missing required "Name" column in CSV header.', validRows: [], invalidRows: [] };
  }

  const existingNames = new Set(existingClients.map((c) => String(c.name || '').trim().toLowerCase()));
  const existingGstins = new Set(existingClients.map((c) => String(c.taxId || '').trim().toUpperCase()).filter(Boolean));
  const seenNames = new Set();
  const seenGstins = new Set();

  const validRows = [];
  const invalidRows = [];

  for (let r = 1; r < rows.length; r++) {
    const line = rows[r];
    const rowNum = r + 1;
    const name = String(line[iName] || '').trim();
    const rawGst = iGst >= 0 ? String(line[iGst] || '').trim().toUpperCase() : '';
    const rawState = iState >= 0 ? String(line[iState] || '').trim() : '';
    const phone = iPhone >= 0 ? String(line[iPhone] || '').trim() : '';
    const email = iEmail >= 0 ? String(line[iEmail] || '').trim() : '';
    const address = iAddr >= 0 ? String(line[iAddr] || '').trim() : '';
    const currency = (iCur >= 0 ? String(line[iCur] || '').trim().toUpperCase() : '') || 'INR';

    const issues = [];
    if (!name) issues.push('Missing client name');
    let stateObj = getStateByCode(rawState) || getStateByName(rawState);
    if (rawGst) {
      const check = validateGstin(rawGst);
      if (!check.valid) {
        issues.push(`Invalid GSTIN (${check.message})`);
      } else if (!stateObj && check.stateCode) {
        stateObj = getStateByCode(check.stateCode);
      }
    }
    const lowerName = name.toLowerCase();
    const isDup =
      existingNames.has(lowerName) ||
      seenNames.has(lowerName) ||
      (rawGst && (existingGstins.has(rawGst) || seenGstins.has(rawGst)));

    const record = {
      id: uid('cl'),
      name,
      contactName: '',
      email,
      phone,
      address,
      shippingAddress: '',
      state: stateObj?.name || rawState,
      stateCode: stateObj?.code || '',
      taxId: rawGst,
      currency: ['INR', 'USD', 'EUR', 'GBP', 'AUD', 'CAD'].includes(currency) ? currency : 'INR',
      category: 'Imported',
      notes: '',
      createdAt: new Date().toISOString().slice(0, 10),
    };

    if (issues.length) {
      invalidRows.push({ rowNum, record, issues });
    } else {
      seenNames.add(lowerName);
      if (rawGst) seenGstins.add(rawGst);
      validRows.push({ rowNum, record, duplicate: isDup });
    }
  }

  return { ok: true, validRows, invalidRows };
}

export function previewCatalogCsvImport(csvText, existingCatalog = [], defaultCurrency = 'INR') {
  const rows = parseCsv(csvText);
  if (rows.length < 2) {
    return { ok: false, error: 'CSV must include a header row and at least one item row.', validRows: [], invalidRows: [] };
  }
  const headers = rows[0];
  const iName = findCol(headers, ['itemname', 'name', 'product', 'service']);
  const iType = findCol(headers, ['type', 'itemtype']);
  const iSku = findCol(headers, ['sku', 'code']);
  const iCat = findCol(headers, ['category', 'group']);
  const iHsn = findCol(headers, ['hsnsac', 'hsn', 'sac']);
  const iUnit = findCol(headers, ['unit', 'uom']);
  const iCost = findCol(headers, ['purchaseprice', 'cost', 'buyprice']);
  const iRate = findCol(headers, ['rate', 'price', 'sellingprice']);
  const iGst = findCol(headers, ['gst', 'gstpercent', 'taxrate', 'tax']);
  const iStock = findCol(headers, ['stockqty', 'stock', 'qty', 'quantity']);
  const iMin = findCol(headers, ['minstock', 'reorderlevel']);
  const iDesc = findCol(headers, ['description', 'desc']);

  if (iName < 0 || iRate < 0) {
    return { ok: false, error: 'Missing required "Item Name" or "Rate" column in CSV header.', validRows: [], invalidRows: [] };
  }

  const existingNames = new Set(existingCatalog.map((c) => String(c.name || '').trim().toLowerCase()));
  const seenNames = new Set();
  const validRows = [];
  const invalidRows = [];

  for (let r = 1; r < rows.length; r++) {
    const line = rows[r];
    const rowNum = r + 1;
    const name = String(line[iName] || '').trim();
    const rateCell = String(line[iRate] ?? '').trim();
    const rawRate = rateCell === '' ? NaN : Number(rateCell);
    const rawType = iType >= 0 ? String(line[iType] || '').trim().toLowerCase() : 'service';
    const itemType = rawType.startsWith('prod') || rawType === 'goods' ? 'product' : 'service';
    const gstCell = iGst >= 0 ? String(line[iGst] ?? '').trim() : '';
    const taxRate = gstCell !== '' ? Number(gstCell) : 18;
    const purchasePrice = iCost >= 0 ? Math.max(0, Number(line[iCost]) || 0) : 0;
    const stockQty = iStock >= 0 && itemType === 'product' ? Math.max(0, Number(line[iStock]) || 0) : 0;
    const minStock = iMin >= 0 && itemType === 'product' ? Math.max(0, Number(line[iMin]) || 0) : 0;

    const issues = [];
    if (!name) issues.push('Missing item name');
    if (!Number.isFinite(rawRate) || rawRate < 0) issues.push('Invalid selling rate');
    if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) issues.push('Invalid GST %');

    const record = {
      id: uid('cat'),
      name,
      itemType,
      sku: iSku >= 0 ? String(line[iSku] || '').trim() : '',
      category: iCat >= 0 ? String(line[iCat] || '').trim() : '',
      description: iDesc >= 0 ? String(line[iDesc] || '').trim() : '',
      hsn: iHsn >= 0 ? String(line[iHsn] || '').trim() : '',
      unit: iUnit >= 0 && String(line[iUnit] || '').trim() ? String(line[iUnit]).trim() : itemType === 'product' ? 'pcs' : 'service',
      purchasePrice,
      rate: Number.isFinite(rawRate) ? rawRate : 0,
      taxRate: Number.isFinite(taxRate) ? taxRate : 18,
      stockQty,
      minStock,
      currency: defaultCurrency || 'INR',
    };

    const lowerName = name.toLowerCase();
    if (issues.length) {
      invalidRows.push({ rowNum, record, issues });
    } else {
      const isDup = existingNames.has(lowerName) || seenNames.has(lowerName);
      seenNames.add(lowerName);
      validRows.push({ rowNum, record, duplicate: isDup });
    }
  }

  return { ok: true, validRows, invalidRows };
}
