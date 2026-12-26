/**
 * Structured multilingual dictionary for BillCraft public site.
 * Translations are kept completely separate from UI/business logic.
 * Currently full copy is authored in English (en), with localized core navigation,
 * hero, trust signals, and primary CTAs for Hindi (hi) and Gujarati (gu).
 */

export const SUPPORTED_LANGS = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
  { code: 'gu', label: 'Gujarati', native: 'ગુજરાતી' },
];

export const MESSAGES = {
  en: {
    'nav.product': 'Product',
    'nav.tools': 'Free Tools',
    'nav.templates': 'Templates',
    'nav.solutions': 'Business Solutions',
    'nav.resources': 'Resources',
    'nav.about': 'About',
    'nav.contact': 'Contact',
    'nav.signIn': 'Sign in',
    'nav.dashboard': 'Dashboard',
    'nav.startFree': 'Start Free',
    'hero.title': 'Everything Your Business Needs. Free.',
    'hero.subtitle': 'Create GST invoices, manage payments, track inventory and understand your business finances — all in one simple, privacy-conscious workspace.',
    'hero.ctaPrimary': 'Start Using BillCraft — Free',
    'hero.ctaSecondary': 'Explore Features',
    'hero.trust1': 'Free core features',
    'hero.trust2': 'No invoice watermarks',
    'hero.trust3': 'Data ownership and privacy controls',
    'privacy.title': 'Your Business Data Belongs to You.',
    'final.title': 'Your Business Deserves Better Tools.',
    'final.subtitle': 'Start managing your business with professional tools designed to make everyday work simpler.',
    'final.cta': 'Start Using BillCraft — Free',
    'brand.tagline': 'Business Workspace',
  },
  hi: {
    'nav.product': 'प्रोडक्ट',
    'nav.tools': 'फ्री टूल्स',
    'nav.templates': 'टेम्प्लेट्स',
    'nav.solutions': 'बिज़नेस सॉल्यूशंस',
    'nav.resources': 'संसाधन',
    'nav.about': 'हमारे बारे में',
    'nav.contact': 'संपर्क करें',
    'nav.signIn': 'साइन इन',
    'nav.dashboard': 'डैशबोर्ड',
    'nav.startFree': 'मुफ़्त शुरू करें',
    'hero.title': 'आपके बिज़नेस की हर ज़रूरत। बिल्कुल मुफ़्त।',
    'hero.subtitle': 'GST इनवॉइस बनाएं, पेमेंट ट्रैक करें, इन्वेंट्री मैनेज करें और अपने बिज़नेस के फाइनेंस समझें — एक सरल और प्राइवेट वर्कस्पेस में।',
    'hero.ctaPrimary': 'BillCraft मुफ़्त शुरू करें',
    'hero.ctaSecondary': 'फीचर्स देखें',
    'hero.trust1': 'मुख्य फीचर्स मुफ़्त',
    'hero.trust2': 'इनवॉइस पर कोई वॉटरमार्क नहीं',
    'hero.trust3': 'डेटा पर पूरा आपका नियंत्रण',
    'privacy.title': 'आपके बिज़नेस का डेटा सिर्फ आपका है।',
    'final.title': 'आपका बिज़नेस बेहतर टूल्स का हकदार है।',
    'final.subtitle': 'रोज़मर्रा के काम को आसान बनाने वाले प्रोफेशनल टूल्स के साथ अपने बिज़नेस को संभालें।',
    'final.cta': 'BillCraft मुफ़्त शुरू करें',
    'brand.tagline': 'बिज़नेस वर्कस्पेस',
  },
  gu: {
    'nav.product': 'પ્રોડક્ટ',
    'nav.tools': 'ફ્રી ટૂલ્સ',
    'nav.templates': 'ટેમ્પલેટ્સ',
    'nav.solutions': 'બિઝનેસ સોલ્યુશન્સ',
    'nav.resources': 'માહિતી',
    'nav.about': 'અમારા વિશે',
    'nav.contact': 'સંપર્ક',
    'nav.signIn': 'સાઇન ઇન',
    'nav.dashboard': 'ડેશબોર્ડ',
    'nav.startFree': 'ફ્રી શરૂ કરો',
    'hero.title': 'તમારા બિઝનેસની દરેક જરૂરિયાત. તદ્દન ફ્રી.',
    'hero.subtitle': 'GST ઇનવોઇસ બનાવો, પેમેન્ટ મેનેજ કરો, ઇન્વેન્ટરી ટ્રેક કરો અને તમારા બિઝનેસના હિસાબ સરળતાથી સમજો — એક પ્રાઇવેટ વર્કસ્પેસમાં.',
    'hero.ctaPrimary': 'BillCraft ફ્રી શરૂ કરો',
    'hero.ctaSecondary': 'ફીચર્સ જુઓ',
    'hero.trust1': 'મુખ્ય ફીચર્સ ફ્રી',
    'hero.trust2': 'ઇનવોઇસ પર વોટરમાર્ક નહીં',
    'hero.trust3': 'ડેટા પર સંપૂર્ણ તમારો હક',
    'privacy.title': 'તમારા બિઝનેસનો ડેટા તમારો જ છે.',
    'final.title': 'તમારો બિઝનેસ વધુ સારા ટૂલ્સને લાયક છે.',
    'final.subtitle': 'રોજિંદા કામને સરળ બનાવતા પ્રોફેશનલ ટૂલ્સ સાથે તમારા બિઝનેસનું સંચાલન શરૂ કરો.',
    'final.cta': 'BillCraft ફ્રી શરૂ કરો',
    'brand.tagline': 'બિઝનેસ વર્કસ્પેસ',
  },
};

export function getLang(state) {
  const code = state?.ui?.lang || 'en';
  return MESSAGES[code] ? code : 'en';
}

export function t(key, stateOrLang = 'en') {
  const lang = typeof stateOrLang === 'string' ? stateOrLang : getLang(stateOrLang);
  return MESSAGES[lang]?.[key] || MESSAGES.en[key] || key;
}
