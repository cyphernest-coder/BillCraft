import { buildCsv, computeDocumentTotals, getEffectiveStatus } from './format.js';
import { formatPlaceOfSupply } from './india.js';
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
    'Number',
    'PO Number',
    'Type',
    'Status',
    'Client',
    'Place of Supply',
    'Issue Date',
    'Due Date',
    'Currency',
    'Subtotal',
    'Discount',
    'Taxable Value',
    'CGST',
    'SGST',
    'IGST',
    'Tax Total',
    'Grand Total',
    'Paid',
    'Balance Due',
    'Tax Mode',
  ];
  const rows = documents.map((doc) => {
    const t = computeDocumentTotals(doc);
    const client = getClientById(doc.clientId);
    return [
      doc.number,
      doc.poNumber || '',
      doc.type,
      getEffectiveStatus(doc),
      client?.name || '',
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
      t.total.toFixed(2),
      t.amountPaid.toFixed(2),
      t.balanceDue.toFixed(2),
      doc.taxMode || 'gst_intra',
    ];
  });
  downloadFile(`billcraft-documents-${new Date().toISOString().slice(0, 10)}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function exportClientsCsv(clients, documents) {
  const headers = ['Client Name', 'Contact', 'Email', 'Phone', 'State', 'GSTIN / Tax ID', 'Currency', 'Total Billed', 'Total Paid', 'Balance Due'];
  const rows = clients.map((c) => {
    const clientInvoices = documents.filter((d) => d.clientId === c.id && d.type === 'invoice' && getEffectiveStatus(d) !== 'void');
    const billed = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).total, 0);
    const paid = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).amountPaid, 0);
    const due = clientInvoices.reduce((s, d) => s + computeDocumentTotals(d).balanceDue, 0);
    return [c.name, c.contactName, c.email, c.phone, c.state || '', c.taxId || '', c.currency, billed.toFixed(2), paid.toFixed(2), due.toFixed(2)];
  });
  downloadFile(`billcraft-clients-${new Date().toISOString().slice(0, 10)}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function exportExpensesCsv(expenses) {
  const headers = ['Date', 'Category', 'Vendor', 'Currency', 'Amount', 'Note'];
  const rows = expenses.map((e) => [e.date, e.category, e.vendor, e.currency, Number(e.amount || 0).toFixed(2), e.note]);
  downloadFile(`billcraft-expenses-${new Date().toISOString().slice(0, 10)}.csv`, buildCsv(headers, rows), 'text/csv;charset=utf-8');
}

export function exportGstReportCsv(invoices, periodLabel = 'all') {
  const headers = [
    'Invoice Number',
    'Invoice Date',
    'Receiver Name',
    'Receiver GSTIN',
    'Place of Supply',
    'Supply Type',
    'Currency',
    'Taxable Value',
    'Default Rate (%)',
    'CGST',
    'SGST',
    'IGST',
    'Total Tax',
    'Invoice Value',
  ];
  const rows = invoices
    .filter((d) => d.type === 'invoice' && getEffectiveStatus(d) !== 'void')
    .map((doc) => {
      const t = computeDocumentTotals(doc);
      const c = getClientById(doc.clientId);
      const supplyType = doc.taxMode === 'gst_intra' ? 'Intra-State' : doc.taxMode === 'gst_inter' ? 'Inter-State' : doc.taxMode || 'None';
      return [
        doc.number,
        doc.issueDate,
        c?.name || '',
        c?.taxId || 'Unregistered / B2C',
        formatPlaceOfSupply(doc.placeOfSupply || c?.stateCode || c?.state || ''),
        supplyType,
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
