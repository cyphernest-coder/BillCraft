/**
 * Owner-editable SaaS configuration: branding, defaults, Auth (Firebase / Local),
 * and future monetization switches.
 *
 * Right now `freeForNow: true` unlocks EVERY feature for free.
 * Flip `freeForNow: false` whenever you're ready to charge (see MONETIZATION.md).
 * See AUTH_SETUP.md to enable real cloud Google Sign-In + Email/Password via Firebase (free tier).
 */
export const APP_CONFIG = {
  brandName: 'BillCraft',
  tagline: 'Free GST Invoices, Quotes & Profit Ledger for India & Global Freelancers',
  supportEmail: 'billcraftapp@gmail.com',
  supportUrl: 'https://github.com/cyphernest-coder/BillCraft/issues',
  websiteUrl: 'https://cyphernest-coder.github.io/BillCraft/',

  /**
   * Default region settings for new profiles.
   */
  defaults: {
    currency: 'INR',
    country: 'India',
    taxMode: 'gst_intra', // 'none' | 'flat' | 'gst_intra' | 'gst_inter'
    taxLabel: 'GST',
    taxRate: 18,
    termsDays: 14,
  },

  /**
   * When true, ALL features are completely free with no limits or watermarks.
   */
  freeForNow: true,

  /**
   * Authentication configuration.
   *
   * - 'local': Works immediately offline in the browser with real Web Crypto PBKDF2-SHA256
   *   salted password hashing + per-user isolated storage. Google button offers a clearly
   *   labeled local profile creation preview (never fakes Google OAuth).
   * - 'firebase': Enables REAL Google OAuth popup + cloud Email/Password login via
   *   Firebase Auth (free tier: 50,000 MAU). Paste your Firebase web config below.
   */
  auth: {
    mode: 'firebase', // 'local' | 'firebase'
    firebaseConfig: {
      apiKey: 'AIzaSyA-umi8C6BE4-dIZ1pIDF0264Prr-ABjQQ',
      authDomain: 'billcraft-b1368.firebaseapp.com',
      projectId: 'billcraft-b1368',
      appId: '1:224426325908:web:2f0bce988fe55500d20181',
    },
  },

  /**
   * EmailJS configuration for automatic branded welcome emails and optional
   * 6-digit email verification codes (OTP) on signup (public client keys).
   * Welcome template variables: {{to_email}}, {{to_name}}, {{app_url}}
   * OTP template variables: {{to_email}}, {{to_name}}, {{otp_code}}, {{expiry_minutes}}, {{app_url}}
   */
  emailjs: {
    enabled: true,
    serviceId: 'service_pnxmrwg',
    templateId: 'template_l9ue9su',
    otpTemplateId: 'template_tunyw3a',
    publicKey: 'qljUvsbq_Q2-KQAhl',
  },

  /**
   * Future monetization settings (used when `freeForNow` is set to false).
   */
  freeLimits: {
    maxClients: 3,
    maxDocsPerMonth: 5,
    allowWatermarkRemoval: false,
    allowLogoUpload: false,
    allowRecurring: false,
    allowExpenses: false,
    allowTaxExport: false,
  },

  pricing: {
    INR: {
      symbol: '₹',
      proMonthly: 299,
      proAnnual: 2499,
      lifetime: 4999,
      monthlyCheckoutUrl: '',
      annualCheckoutUrl: '',
      lifetimeCheckoutUrl: '',
    },
    USD: {
      symbol: '$',
      proMonthly: 9,
      proAnnual: 79,
      lifetime: 149,
      monthlyCheckoutUrl: '',
      annualCheckoutUrl: '',
      lifetimeCheckoutUrl: '',
    },
  },

  licensing: {
    mode: 'unconfigured', // 'unconfigured' | 'custom_worker'
    verifyEndpoint: '',
    productId: 'billcraft-pro',
  },

  currencies: {
    INR: { code: 'INR', symbol: '₹', name: 'Indian Rupee', locale: 'en-IN', numbering: 'indian' },
    USD: { code: 'USD', symbol: '$', name: 'US Dollar', locale: 'en-US', numbering: 'western' },
    EUR: { code: 'EUR', symbol: '€', name: 'Euro', locale: 'en-IE', numbering: 'western' },
    GBP: { code: 'GBP', symbol: '£', name: 'British Pound', locale: 'en-GB', numbering: 'western' },
    AUD: { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', locale: 'en-AU', numbering: 'western' },
    CAD: { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', locale: 'en-CA', numbering: 'western' },
  },

  accentColors: [
    { name: 'Blue', value: '#2563eb' },
    { name: 'Emerald', value: '#059669' },
    { name: 'Ocean', value: '#0284c7' },
    { name: 'Indigo', value: '#4f46e5' },
    { name: 'Slate', value: '#0f172a' },
    { name: 'Amber', value: '#b45309' },
    { name: 'Rose', value: '#be123c' },
  ],

  gstSlabs: [0, 5, 12, 18, 28],

  expenseCategories: [
    'Software & SaaS',
    'Hardware & Gear',
    'Marketing & Ads',
    'Contractors',
    'Travel & Meals',
    'Office & Internet',
    'Bank & Payment Fees',
    'Taxes & Compliance',
    'Other',
  ],
};
