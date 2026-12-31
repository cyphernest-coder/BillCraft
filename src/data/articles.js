/**
 * BillCraft Business School — Practical, India-first educational guides.
 * Written accurately without unverified tax filing claims.
 */
export const BUSINESS_SCHOOL_ARTICLES = [
  {
    slug: 'gst-basics-for-small-businesses',
    category: 'GST Basics',
    readTime: '5 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'GST Basics for Freelancers & Small Businesses in India',
    seoTitle: 'GST Basics for Small Businesses in India',
    summary: 'Understand CGST, SGST, IGST, registration thresholds, HSN/SAC codes, and how to prepare cleaner monthly records without confusion.',
    relatedTools: [
      { label: 'GST Calculator', href: '#/tools/gst-calculator' },
      { label: 'GSTIN Validator', href: '#/tools/gstin-validator' },
      { label: 'HSN/SAC Lookup', href: '#/tools/hsn-sac-lookup' },
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
    ],
    relatedArticles: [
      'how-to-prepare-a-gst-invoice',
      'freelancer-finances-india',
      'business-expense-tracking-guide',
    ],
    sections: [
      {
        id: 'cgst-sgst-igst',
        heading: 'CGST + SGST vs IGST: How to Pick the Right Tax',
        paragraphs: [
          'Under Indian GST, the tax split depends on the seller’s registered state and the Place of Supply (typically the buyer’s state for most B2B supplies). Choosing the right split keeps both your sales register and your customer’s Input Tax Credit (ITC) claim clean.',
          'If both are in the same state (intra-state supply), an 18% GST slab splits equally into 9% CGST and 9% SGST. If the supply crosses state borders (inter-state supply), the full 18% is charged as IGST. The total tax percentage stays identical — only the reporting heads change.',
        ],
        callout: 'Example: A ₹50,000 software invoice from Karnataka (29) to Karnataka (29) charges ₹4,500 CGST + ₹4,500 SGST = ₹9,000 total GST (₹59,000 gross). If billed to Maharashtra (27), it charges ₹9,000 IGST instead.',
      },
      {
        id: 'registration-thresholds',
        heading: 'Common GST Registration Thresholds (Overview)',
        paragraphs: [
          'Small businesses often wonder when GST registration becomes mandatory. Under general Indian GST thresholds, service providers typically register when aggregate annual turnover crosses ₹20 lakh (₹10 lakh in certain special category states), while exclusive suppliers of goods commonly have a ₹40 lakh threshold (₹20 lakh in some states).',
          'Certain scenarios — such as inter-state taxable supplies of goods, e-commerce operator supplies, or voluntary registration to claim ITC — can trigger registration requirements earlier. Because notifications and state rules can change, confirm your exact liability with a Chartered Accountant.',
        ],
      },
      {
        id: 'gstin-structure',
        heading: 'Understanding the 15-Character GSTIN',
        paragraphs: [
          'Every GSTIN encodes three key facts: digits 1–2 are the state code (for example, 24 for Gujarat, 27 for Maharashtra, 29 for Karnataka), characters 3–12 are the business PAN, character 13 is the entity number within that state, character 14 is usually Z, and the 15th character is an official Mod-36 checksum digit.',
          'Validating a client’s GSTIN before issuing an invoice prevents single-character typos that cause GSTR-1 mismatches and delay your buyer’s ITC reconciliation later.',
        ],
      },
      {
        id: 'hsn-sac',
        heading: 'Why HSN and SAC Codes Matter',
        paragraphs: [
          'Goods are classified using HSN (Harmonized System of Nomenclature) codes, while services use SAC (Services Accounting Codes, usually starting with 99). Including accurate codes ensures clean HSN summaries during GSTR-1 return preparation.',
          'For example, custom software development commonly uses SAC 998314, while management consulting often uses SAC 998311. Always verify the latest applicable slab and code requirement for your turnover tier against official CBIC notifications.',
        ],
      },
      {
        id: 'monthly-prep',
        heading: 'Preparing Clean Monthly Records for Filing Review',
        paragraphs: [
          'BillCraft does not file GST returns directly on gst.gov.in — it prepares structured records and GSTR-1 JSON drafts for you and your CA to review. Three simple habits save hours every month:',
        ],
        bullets: [
          'Maintain unique sequential invoice numbering per Indian Financial Year (for example, INV/26-27/001).',
          'Record supplier purchase bills with vendor GSTINs so potential Input Tax Credit (ITC) is easy to review.',
          'Issue linked Credit Notes or Debit Notes instead of deleting finalized tax invoices.',
          'Reconcile bank deposits and TDS deductions before exporting your monthly summary.',
        ],
      },
    ],
  },
  {
    slug: 'how-to-prepare-a-gst-invoice',
    category: 'Invoicing',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'How to Prepare a Compliant, Professional GST Invoice',
    seoTitle: 'How to Prepare a GST Invoice in India',
    summary: 'A practical checklist of every essential field on an Indian tax invoice — from FY numbering to Place of Supply, UPI QR codes, and payment terms.',
    relatedTools: [
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'GSTIN Validator', href: '#/tools/gstin-validator' },
      { label: 'HSN/SAC Lookup', href: '#/tools/hsn-sac-lookup' },
      { label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
      { label: 'Credit Note Generator', href: '#/tools/credit-note-generator' },
    ],
    relatedArticles: [
      'gst-basics-for-small-businesses',
      'getting-paid-faster-upi-reminders',
      'freelancer-finances-india',
    ],
    sections: [
      {
        id: 'mandatory-fields',
        heading: 'Essential Fields Every Tax Invoice Needs',
        paragraphs: [
          'A clear, audit-ready Indian tax invoice should list your business legal name, address, GSTIN (if registered), unique consecutive invoice number for the financial year, issue date, customer details, Place of Supply, line-item description, HSN/SAC code, quantity, taxable value, tax rate, CGST/SGST/IGST split, total in words, and authorized signature.',
        ],
        bullets: [
          'Consecutive series unique to the Financial Year (e.g. INV/26-27/001)',
          'Taxable value displayed separately from GST amount on every line or summary',
          'Buyer GSTIN checked with a Mod-36 validator for B2B invoices',
          'Reverse Charge (RCM) indicator whenever applicable',
          'Bank details or a scannable UPI QR code to speed up collection',
          'Clear due date and payment terms (for example, Net 15 or Due on Receipt)',
        ],
      },
      {
        id: 'inclusive-vs-exclusive',
        heading: 'Tax-Inclusive vs Tax-Exclusive Pricing',
        paragraphs: [
          'Retail counters often quote MRP/tax-inclusive prices (for example, ₹1,180 including 18% GST). To extract the taxable base, divide by (1 + rate/100): ₹1,180 ÷ 1.18 = ₹1,000 taxable value and ₹180 GST.',
          'B2B agencies, wholesalers, and freelancers typically quote tax-exclusive rates: ₹1,000 + 18% GST = ₹1,180. Mixing the two accidentally causes either underbilling or rounding disputes with your customer.',
        ],
        callout: 'Quick check: Subtracting 18% from ₹1,180 gives ₹967.60 — which is incorrect. Always divide an 18% GST-inclusive total by 1.18 to find the true base value.',
      },
      {
        id: 'corrections',
        heading: 'Never Silently Delete Issued Invoices',
        paragraphs: [
          'Once a GST invoice is shared with a customer, keep the original record intact to preserve sequential Financial Year numbering and a reliable audit trail.',
          'For returns, discounts, or overbilling, issue a linked Credit Note. For supplementary charges or upward price adjustments, issue a linked Debit Note referencing the original invoice number and date.',
        ],
      },
      {
        id: 'delivery-checklist',
        heading: '30-Second Check Before Sending the PDF',
        paragraphs: [
          'Before sharing an invoice over email or WhatsApp, run a quick final check: confirm the Place of Supply matches the tax split, verify client GSTIN spelling, make sure the total in words matches the numeric grand total, and confirm your UPI QR or bank IFSC is current.',
        ],
      },
    ],
  },
  {
    slug: 'business-expense-tracking-guide',
    category: 'Expenses & P&L',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Simple Business Expense Tracking That Actually Sticks',
    seoTitle: 'Simple Business Expense Tracking Guide',
    summary: 'Separate operating expenses from supplier purchase bills, categorize recurring software costs, and understand true net profit.',
    relatedTools: [
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
      { label: 'GST Calculator', href: '#/tools/gst-calculator' },
      { label: 'Explore BillCraft Features', href: '#/product' },
    ],
    relatedArticles: [
      'profit-margin-vs-markup-explained',
      'freelancer-finances-india',
      'inventory-management-fundamentals',
    ],
    sections: [
      {
        id: 'why-separate',
        heading: 'Operating Expenses vs Supplier Purchase Bills',
        paragraphs: [
          'Operating expenses (rent, software subscriptions, internet, bank fees, marketing) reduce your net profit directly and should be logged consistently even for small amounts.',
          'Supplier purchase bills with valid vendor GSTINs go one step further: they help track inventory cost and potential Input Tax Credit (ITC) when preparing GSTR-3B summaries for review with your CA.',
        ],
      },
      {
        id: 'consistent-categories',
        heading: 'Use 6–9 Consistent Categories',
        paragraphs: [
          'Over-categorizing slows bookkeeping down until people stop doing it. Stick to broad, repeatable buckets that answer real business questions at month-end:',
        ],
        bullets: [
          'Software & SaaS (hosting, domains, design tools, productivity apps)',
          'Hardware & Equipment (laptops, monitors, office furniture)',
          'Marketing & Ads (campaigns, print flyers, sponsorships)',
          'Contractors & Sub-work (freelance helpers, delivery partners)',
          'Travel, Fuel & Client Meetings',
          'Rent, Utilities & Internet',
          'Bank Charges & Payment Gateway Fees',
        ],
      },
      {
        id: 'cash-vs-accrual',
        heading: 'Cash Profit vs Accrual Profit',
        paragraphs: [
          'Accrual profit counts invoices the moment they are issued. Cash profit counts only money that has actually arrived in your bank account (after any TDS deductions and payment fees).',
          'Reviewing both numbers side by side explains why a business can look "profitable" on paper while still feeling short on cash — usually because customer payments are stuck in overdue invoices.',
        ],
        callout: 'Example: If you bill ₹1,20,000 in a month, spend ₹35,000 on expenses, and only collect ₹60,000 cash so far, your accrual operating profit is ₹85,000 — but your cash surplus is only ₹25,000.',
      },
      {
        id: 'weekly-habit',
        heading: 'A 15-Minute Weekly Routine',
        paragraphs: [
          'Pick one fixed day each week to enter receipts, tag recurring subscriptions, and match bank withdrawals. Small consistent updates keep monthly summaries accurate without relying on end-of-quarter guesswork.',
        ],
      },
    ],
  },
  {
    slug: 'getting-paid-faster-upi-reminders',
    category: 'Payments',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Getting Paid Faster: UPI QR, Payment Terms & Polite Follow-Ups',
    seoTitle: 'Getting Paid Faster with UPI & Reminders',
    summary: 'Reduce overdue invoices using clear net terms, embedded UPI QR codes, TDS tracking, and structured WhatsApp/Email reminders.',
    relatedTools: [
      { label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'Quotation Generator', href: '#/tools/quotation-generator' },
    ],
    relatedArticles: [
      'how-to-prepare-a-gst-invoice',
      'freelancer-finances-india',
      'business-expense-tracking-guide',
    ],
    sections: [
      {
        id: 'clear-net-terms',
        heading: 'Set Clear Payment Terms Before Work Starts',
        paragraphs: [
          'Vague invoices invite delayed payments. Replace "Payable soon" with an explicit due date and standard payment term agreed during the quotation stage:',
        ],
        bullets: [
          'Due on Receipt — best for retail counters, quick fixes, and small one-off orders.',
          'Net 7 or Net 15 — common for freelancers, consultants, and agencies to keep cash flow steady.',
          'Net 30 — standard for larger B2B companies with fixed monthly vendor payout cycles.',
          'Milestone billing (e.g., 50% advance / 50% on delivery) — reduces exposure on multi-week projects.',
        ],
      },
      {
        id: 'remove-friction',
        heading: 'Remove Payment Friction on Day One',
        paragraphs: [
          'When clients have to type a 16-digit account number and IFSC code manually, payments get postponed. Including a pre-filled UPI QR code with the exact INR amount and invoice reference lets Indian customers scan and pay via GPay, PhonePe, Paytm, or BHIM in seconds.',
        ],
      },
      {
        id: 'tds-and-partials',
        heading: 'Record Partial Payments & TDS Separately',
        paragraphs: [
          'If a customer pays part of an invoice now and the balance next week, log each receipt as its own payment entry instead of overwriting the invoice total. Your outstanding balance stays accurate automatically.',
          'Similarly, if a B2B client deducts 2% or 10% TDS on a ₹1,00,000 service fee, record the cash received and the TDS receivable separately so the invoice closes cleanly while your Form 26AS claim stays transparent.',
        ],
        callout: 'Example: On a ₹1,00,000 fee + ₹18,000 GST (₹1,18,000 gross) with 10% TDS on the taxable fee, the client pays ₹1,08,000 cash and deducts ₹10,000 TDS — closing the full ₹1,18,000 invoice.',
      },
      {
        id: 'follow-up-cadence',
        heading: 'A Respectful Reminder Cadence',
        paragraphs: [
          'Follow-ups work best when they are polite, predictable, and include the exact amount, invoice number, and payment link:',
        ],
        bullets: [
          '2 days before due date: Short friendly heads-up with the invoice PDF and UPI link.',
          'On the due date: Polite reminder confirming the amount due today.',
          '7 days overdue: Concise follow-up asking if any clarification or PO reference is needed to clear payment.',
        ],
      },
    ],
  },
  {
    slug: 'freelancer-finances-india',
    category: 'Freelancers',
    readTime: '5 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Freelancer Financial Basics in India: Pricing, Retainers & Records',
    seoTitle: 'Freelancer Finance Basics in India',
    summary: 'How independent developers, designers, writers, and consultants organize client quotes, time tracking, export invoices, and tax reserves.',
    relatedTools: [
      { label: 'Quotation Generator', href: '#/tools/quotation-generator' },
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'UPI QR Generator', href: '#/tools/upi-qr-generator' },
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
    ],
    relatedArticles: [
      'getting-paid-faster-upi-reminders',
      'how-to-prepare-a-gst-invoice',
      'gst-basics-for-small-businesses',
    ],
    sections: [
      {
        id: 'quotes-first',
        heading: 'Start Every Project with a Written Quote',
        paragraphs: [
          'Written quotations protect both you and your client by documenting deliverables, revision limits, payment milestones (for example, 50% advance), validity date (such as 15 or 30 days), and whether GST applies.',
          'Once approved, convert the quotation directly into a Tax Invoice inside BillCraft so line items, prices, and client details carry over without retyping.',
        ],
      },
      {
        id: 'domestic-vs-export',
        heading: 'Domestic INR vs Foreign Export Invoices',
        paragraphs: [
          'Domestic projects are billed in INR with applicable GST once registered (CGST + SGST for intra-state clients, IGST for inter-state clients).',
          'Export of services billed in USD, EUR, GBP, AUD, or CAD generally uses zero-rated treatment when conditions such as an active Letter of Undertaking (LUT) are met. Keep remittance proofs (like FIRC/FIRA) and confirm specifics with your Chartered Accountant.',
        ],
      },
      {
        id: 'track-time',
        heading: 'Track Billable Hours Even on Fixed Projects',
        paragraphs: [
          'Logging actual hours reveals your true effective hourly rate so you can price your next retainer or fixed-scope quote with confidence.',
        ],
        callout: 'Example: A ₹60,000 website project that takes 30 hours earns ₹2,000/hour. If scope creep stretches it to 60 hours, your effective rate drops to ₹1,000/hour — clear data for pricing your next quote.',
      },
      {
        id: 'tax-reserves',
        heading: 'Build Simple Tax & GST Reserves',
        paragraphs: [
          'The biggest cash-flow surprise for new freelancers is spending tax money as personal income. Keep GST collected strictly separate from your operating profit, and regularly set aside a portion of each paid invoice for advance income tax.',
          'Maintain clean records of software subscriptions, laptop depreciation, internet, and contractor fees so your CA has complete figures during quarterly or annual tax review.',
        ],
        bullets: [
          'Never treat GST collected on invoices as spendable revenue.',
          'Track TDS deducted by Indian clients separately so it matches your Form 26AS.',
          'Keep a dedicated folder or backup export of all FY invoices, quotes, and expense bills.',
        ],
      },
    ],
  },
  {
    slug: 'profit-margin-vs-markup-explained',
    category: 'Profit & Pricing',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Profit Margin vs Markup: Calculations Every Business Owner Must Know',
    seoTitle: 'Profit Margin vs Markup Explained',
    summary: 'Stop underpricing products and services. Learn the exact difference between gross margin, markup percentage, and GST impact.',
    relatedTools: [
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
      { label: 'GST Calculator', href: '#/tools/gst-calculator' },
      { label: 'Quotation Generator', href: '#/tools/quotation-generator' },
    ],
    relatedArticles: [
      'business-expense-tracking-guide',
      'inventory-management-fundamentals',
      'freelancer-finances-india',
    ],
    sections: [
      {
        id: 'core-formulas',
        heading: 'The Two Formulas Side by Side',
        paragraphs: [
          'Profit Margin and Markup use the exact same gross profit in rupees — they simply divide it by a different base number. Margin compares profit to Selling Price; Markup compares profit to Cost Price.',
          'Profit Margin (%) = (Selling Price − Cost) ÷ Selling Price × 100. Markup (%) = (Selling Price − Cost) ÷ Cost × 100.',
        ],
        callout: 'Example: You buy an item for ₹800 and sell it for ₹1,000 (before GST). Your profit is ₹200. Your Markup is 25% (₹200 ÷ ₹800), while your Profit Margin is 20% (₹200 ÷ ₹1,000).',
      },
      {
        id: 'common-conversions',
        heading: 'Quick Reference: Common Markup vs Margin Pairs',
        paragraphs: [
          'Confusing a 30% markup for a 30% margin is one of the most common pricing mistakes in retail and freelancing. Notice how margin is always lower than markup:',
        ],
        bullets: [
          'Cost ₹1,000 → Sell ₹1,200: 20% markup = 16.7% gross margin',
          'Cost ₹1,000 → Sell ₹1,250: 25% markup = 20.0% gross margin',
          'Cost ₹1,000 → Sell ₹1,500: 50% markup = 33.3% gross margin',
          'Cost ₹1,000 → Sell ₹2,000: 100% markup = 50.0% gross margin',
        ],
      },
      {
        id: 'gst-is-not-profit',
        heading: 'Never Count GST Collected as Profit',
        paragraphs: [
          'GST collected on sales is held on behalf of the government, not revenue. Always calculate profit margin using your taxable (ex-GST) selling price minus your ex-GST landed cost (including freight and packaging).',
          'If you price from an MRP or GST-inclusive tag, divide by (1 + rate/100) first before checking your margin.',
        ],
      },
      {
        id: 'discount-impact',
        heading: 'Watch How Discounts Shrink Margin',
        paragraphs: [
          'A 10% discount on selling price does not reduce your margin by 10% — it comes 100% out of your profit. On a product with a 25% margin (₹250 profit on ₹1,000), a 10% discount (₹100 off) cuts your actual gross profit by 40% (down to ₹150).',
        ],
      },
    ],
  },
  {
    slug: 'inventory-management-fundamentals',
    category: 'Inventory',
    readTime: '4 min read',
    updated: 'Dec 2026',
    updatedIso: '2026-12-31',
    title: 'Inventory Management Fundamentals for Retail Shops & Traders',
    seoTitle: 'Inventory Management Basics for Shops',
    summary: 'Prevent stockouts and dead stock with SKUs, reorder thresholds, movement logs, and accurate stock valuation.',
    relatedTools: [
      { label: 'GST Invoice Generator', href: '#/tools/gst-invoice-generator' },
      { label: 'Profit Margin Calculator', href: '#/tools/profit-margin-calculator' },
      { label: 'Credit Note Generator', href: '#/tools/credit-note-generator' },
      { label: 'Debit Note Generator', href: '#/tools/debit-note-generator' },
    ],
    relatedArticles: [
      'profit-margin-vs-markup-explained',
      'business-expense-tracking-guide',
      'how-to-prepare-a-gst-invoice',
    ],
    sections: [
      {
        id: 'sku-discipline',
        heading: 'Separate Physical Products from Services',
        paragraphs: [
          'Assign short, consistent SKUs (Stock Keeping Units) to physical goods so every sale deducts stock automatically. Keep service lines — such as installation, repair labor, or delivery charges — marked as non-inventory items so they never create false negative stock counts.',
        ],
        callout: 'Simple SKU pattern: CATEGORY-BRAND-SIZE (for example, CAB-USB-1M for a 1-meter USB cable). Avoid spaces and keep codes short enough for 80mm thermal POS receipts.',
      },
      {
        id: 'reorder-points',
        heading: 'Set Practical Low-Stock Alerts',
        paragraphs: [
          'Set each product’s minimum stock level slightly above average sales during supplier delivery lead time. For example, if you sell 5 units per day and restocking takes 4 days, a low-stock alert around 25 units gives you buffer before best-sellers run dry.',
        ],
      },
      {
        id: 'stock-register-and-returns',
        heading: 'Keep a Simple Stock Movement Log (Including Returns)',
        paragraphs: [
          'Whenever goods move, record why so your physical shelf count matches your register:',
        ],
        bullets: [
          'Opening stock / purchase bill received (increases available quantity)',
          'Sales invoice issued (reduces available quantity)',
          'Customer return with linked Credit Note (restores sellable units or logs damaged stock)',
          'Supplier adjustment or damage write-off (keeps valuation honest)',
        ],
      },
      {
        id: 'valuation',
        heading: 'Track Inventory Valuation at Purchase Cost',
        paragraphs: [
          'Valuing stock on hand at purchase cost rather than selling price prevents overstating business assets and gives a realistic picture of how much cash is tied up on your shelves.',
          'Review slow-moving items once a month — clearing dead stock with modest discounts frees cash for fast-moving products.',
        ],
      },
    ],
  },
];

export function getArticleBySlug(slug) {
  return BUSINESS_SCHOOL_ARTICLES.find((a) => a.slug === slug) || null;
}
