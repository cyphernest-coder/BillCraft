/**
 * BillCraft Business School — Practical, India-first educational guides.
 * Written accurately without unverified tax filing claims.
 */
export const BUSINESS_SCHOOL_ARTICLES = [
  {
    slug: 'gst-basics-for-small-businesses',
    category: 'GST Basics',
    readTime: '6 min read',
    updated: 'Dec 2026',
    title: 'GST Basics for Freelancers & Small Businesses in India',
    summary: 'Understand CGST, SGST, IGST, registration thresholds, HSN/SAC codes, and how to prepare cleaner monthly records without confusion.',
    relatedTools: [
      { label: 'GST Calculator', href: '#/tools/gst-calculator' },
      { label: 'GSTIN Validator', href: '#/tools/gstin-validator' },
      { label: 'HSN/SAC Lookup', href: '#/tools/hsn-sac-lookup' },
    ],
    sections: [
      {
        id: 'cgst-sgst-igst',
        heading: 'CGST + SGST vs IGST: How to Pick the Right Tax',
        paragraphs: [
          'Under Indian GST, the tax split depends on the seller’s registered state and the Place of Supply (typically the buyer’s state for most B2B supplies).',
          'If both are in the same state (intra-state supply), an 18% GST slab splits equally into 9% CGST and 9% SGST. If the supply crosses state borders (inter-state supply), the full 18% is charged as IGST.',
        ],
        callout: 'Example: A ₹50,000 software invoice from Karnataka (29) to Karnataka (29) charges ₹4,500 CGST + ₹4,500 SGST = ₹9,000 total GST. If billed to Maharashtra (27), it charges ₹9,000 IGST instead.',
      },
      {
        id: 'gstin-structure',
        heading: 'Understanding the 15-Character GSTIN',
        paragraphs: [
          'Every GSTIN encodes three key facts: digits 1–2 are the state code (e.g. 24 for Gujarat, 27 for Maharashtra, 29 for Karnataka), characters 3–12 are the business PAN, and the 15th character is an official Mod-36 checksum digit.',
          'Validating a client’s GSTIN before issuing an invoice prevents typos that cause GSTR-1 mismatches later.',
        ],
      },
      {
        id: 'hsn-sac',
        heading: 'Why HSN and SAC Codes Matter',
        paragraphs: [
          'Goods are classified using HSN (Harmonized System of Nomenclature) codes, while services use SAC (Services Accounting Codes, usually starting with 99). Including accurate codes ensures clean HSN summaries during return preparation.',
        ],
      },
      {
        id: 'monthly-prep',
        heading: 'Preparing Clean Monthly Records',
        paragraphs: [
          'Keep separate sequential numbering per Indian Financial Year (for example, INV/26-27/001), track purchase bills with supplier GSTINs for Input Tax Credit (ITC) review, and issue linked Credit Notes instead of deleting issued tax invoices.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-prepare-a-gst-invoice',
    category: 'Invoicing',
    readTime: '5 min read',
    updated: 'Dec 2026',
    title: 'How to Prepare a Compliant, Professional GST Invoice',
    summary: 'A practical checklist of every essential field on an Indian tax invoice — from FY numbering to Place of Supply, UPI QR codes, and payment terms.',
    relatedTools: [
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'Invoice Template Gallery', href: '#/templates' },
    ],
    sections: [
      {
        id: 'mandatory-fields',
        heading: 'Essential Fields Every Tax Invoice Needs',
        paragraphs: [
          'A clear tax invoice should list your business legal name, address, GSTIN (if registered), unique consecutive invoice number for the financial year, issue date, customer details, Place of Supply, line-item description, HSN/SAC code, quantity, taxable value, tax rate, CGST/SGST/IGST split, total in words, and authorized signature.',
        ],
        bullets: [
          'Consecutive series unique to the FY (e.g. INV/26-27/001)',
          'Taxable value shown separately from GST amount',
          'Reverse Charge (RCM) indicator when applicable',
          'Bank details or scannable UPI QR code to speed up collection',
        ],
      },
      {
        id: 'inclusive-vs-exclusive',
        heading: 'Tax-Inclusive vs Tax-Exclusive Pricing',
        paragraphs: [
          'Retail counters often quote MRP/tax-inclusive prices (e.g. ₹1,180 including 18% GST). The base taxable value is ₹1,180 ÷ 1.18 = ₹1,000, and GST is ₹180. B2B agencies typically quote tax-exclusive rates (₹1,000 + 18% GST = ₹1,180).',
        ],
      },
      {
        id: 'corrections',
        heading: 'Never Silently Delete Issued Invoices',
        paragraphs: [
          'Once a GST invoice is shared with a customer, use a linked Credit Note (for reductions/returns) or Debit Note (for additional charges) to preserve a clean audit trail.',
        ],
      },
    ],
  },
  {
    slug: 'business-expense-tracking-guide',
    category: 'Expenses & P&L',
    readTime: '5 min read',
    updated: 'Dec 2026',
    title: 'Simple Business Expense Tracking That Actually Sticks',
    summary: 'Separate operating expenses from supplier purchase bills, categorize recurring software costs, and understand true net profit.',
    relatedTools: [
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
      { label: 'Open BillCraft Workspace', href: '#/auth?next=/expenses' },
    ],
    sections: [
      {
        id: 'why-separate',
        heading: 'Operating Expenses vs Supplier Purchase Bills',
        paragraphs: [
          'Operating expenses (rent, software subscriptions, internet, bank fees, marketing) reduce your net profit directly. Supplier purchase bills with valid vendor GSTINs also help track potential Input Tax Credit (ITC) when preparing GSTR-3B summaries with your CA.',
        ],
      },
      {
        id: 'consistent-categories',
        heading: 'Use 6–9 Consistent Categories',
        paragraphs: [
          'Over-categorizing slows bookkeeping down. Stick to broad, practical buckets like Software & SaaS, Hardware & Gear, Marketing & Ads, Contractors, Travel & Meals, Office & Internet, and Bank & Payment Fees.',
        ],
      },
      {
        id: 'cash-vs-accrual',
        heading: 'Cash Profit vs Accrual Profit',
        paragraphs: [
          'Accrual profit counts invoices when they are issued. Cash profit counts only money that has actually arrived in your bank account (after TDS deductions). Reviewing both helps avoid running short on cash even during a "profitable" month.',
        ],
      },
    ],
  },
  {
    slug: 'getting-paid-faster-upi-reminders',
    category: 'Payments',
    readTime: '4 min read',
    updated: 'Dec 2026',
    title: 'Getting Paid Faster: UPI QR, Payment Terms & Polite Follow-Ups',
    summary: 'Reduce overdue invoices using clear net terms, embedded UPI QR codes, TDS tracking, and structured WhatsApp/Email reminders.',
    relatedTools: [
      { label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
    ],
    sections: [
      {
        id: 'remove-friction',
        heading: 'Remove Payment Friction on Day One',
        paragraphs: [
          'When clients have to type a 16-digit account number and IFSC code manually, payments get delayed. Including a pre-filled UPI QR code with the exact amount and invoice reference lets Indian customers pay in under 15 seconds.',
        ],
      },
      {
        id: 'tds-tracking',
        heading: 'Record TDS Separately from Cash Received',
        paragraphs: [
          'If a B2B client deducts 2% or 10% TDS on a ₹1,00,000 service fee, record the cash received and the TDS receivable separately so the invoice closes cleanly while your Form 26AS claim stays accurate.',
        ],
      },
      {
        id: 'follow-up-cadence',
        heading: 'A Respectful Reminder Cadence',
        paragraphs: [
          'Send a friendly heads-up 2 days before the due date, a polite reminder on the due date with the payment link, and a concise escalation after 7 days overdue.',
        ],
      },
    ],
  },
  {
    slug: 'freelancer-finances-india',
    category: 'Freelancers',
    readTime: '6 min read',
    updated: 'Dec 2026',
    title: 'Freelancer Financial Basics in India: Pricing, Retainers & Records',
    summary: 'How independent developers, designers, writers, and consultants organize client quotes, time tracking, export invoices, and tax reserves.',
    relatedTools: [
      { label: 'Quotation Generator', href: '#/tools/quotation-generator' },
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
    ],
    sections: [
      {
        id: 'quotes-first',
        heading: 'Start Every Project with a Clear Quote',
        paragraphs: [
          'Written quotations protect both you and your client by documenting deliverables, revision limits, payment milestones (e.g. 50% advance), validity date, and whether GST applies.',
        ],
      },
      {
        id: 'domestic-vs-export',
        heading: 'Domestic INR vs Foreign Export Invoices',
        paragraphs: [
          'Domestic projects are billed in INR with applicable GST (once registered). Export of services billed in USD/EUR/GBP generally uses zero-rated treatment when conditions such as LUT are met — confirm specifics with your CA.',
        ],
      },
      {
        id: 'track-time',
        heading: 'Track Billable Hours Even on Fixed Projects',
        paragraphs: [
          'Logging actual hours reveals your true effective hourly rate so you can price your next retainer or fixed-scope quote with confidence.',
        ],
      },
    ],
  },
  {
    slug: 'profit-margin-vs-markup-explained',
    category: 'Profit & Pricing',
    readTime: '4 min read',
    updated: 'Dec 2026',
    title: 'Profit Margin vs Markup: Calculations Every Business Owner Must Know',
    summary: 'Stop underpricing products and services. Learn the exact difference between gross margin, markup percentage, and GST impact.',
    relatedTools: [
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
      { label: 'GST Calculator', href: '#/tools/gst-calculator' },
    ],
    sections: [
      {
        id: 'core-formulas',
        heading: 'The Two Formulas Side by Side',
        paragraphs: [
          'Profit Margin = (Selling Price − Cost) ÷ Selling Price × 100. Markup = (Selling Price − Cost) ÷ Cost × 100.',
        ],
        callout: 'Example: You buy an item for ₹800 and sell it for ₹1,000 (before GST). Your profit is ₹200. Your Markup is 25% (₹200 ÷ ₹800), while your Profit Margin is 20% (₹200 ÷ ₹1,000).',
      },
      {
        id: 'gst-is-not-profit',
        heading: 'Never Count GST Collected as Profit',
        paragraphs: [
          'GST collected on sales is held on behalf of the government, not revenue. Always calculate profit margin on taxable (ex-GST) selling price minus your ex-GST landed cost.',
        ],
      },
    ],
  },
  {
    slug: 'inventory-management-fundamentals',
    category: 'Inventory',
    readTime: '5 min read',
    updated: 'Dec 2026',
    title: 'Inventory Management Fundamentals for Retail Shops & Traders',
    summary: 'Prevent stockouts and dead stock with SKUs, reorder thresholds, movement logs, and accurate stock valuation.',
    relatedTools: [
      { label: 'Credit Note Generator', href: '#/tools/credit-note-generator' },
      { label: 'Debit Note Generator', href: '#/tools/debit-note-generator' },
    ],
    sections: [
      {
        id: 'sku-discipline',
        heading: 'Separate Physical Products from Services',
        paragraphs: [
          'Assign short, consistent SKUs to physical goods so sales deduct stock automatically while service lines (like installation or delivery fees) never create false negative inventory.',
        ],
      },
      {
        id: 'reorder-points',
        heading: 'Set Practical Low-Stock Alerts',
        paragraphs: [
          'Set your minimum stock level slightly above average sales during supplier delivery lead time. Reorder proactively before best-sellers run dry.',
        ],
      },
      {
        id: 'valuation',
        heading: 'Track Inventory Valuation at Purchase Cost',
        paragraphs: [
          'Valuing stock on hand at purchase cost rather than selling price prevents overstating business assets and gives a realistic picture of cash tied up in shelves.',
        ],
      },
    ],
  },
];

export function getArticleBySlug(slug) {
  return BUSINESS_SCHOOL_ARTICLES.find((a) => a.slug === slug) || null;
}
