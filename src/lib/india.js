/**
 * Indian GST states, GSTIN validation (including official Mod-36 checksum),
 * automatic intra-state vs inter-state detection, and common HSN/SAC presets.
 */

export const INDIAN_STATES = [
  { code: '01', name: 'Jammu & Kashmir' },
  { code: '02', name: 'Himachal Pradesh' },
  { code: '03', name: 'Punjab' },
  { code: '04', name: 'Chandigarh' },
  { code: '05', name: 'Uttarakhand' },
  { code: '06', name: 'Haryana' },
  { code: '07', name: 'Delhi' },
  { code: '08', name: 'Rajasthan' },
  { code: '09', name: 'Uttar Pradesh' },
  { code: '10', name: 'Bihar' },
  { code: '11', name: 'Sikkim' },
  { code: '12', name: 'Arunachal Pradesh' },
  { code: '13', name: 'Nagaland' },
  { code: '14', name: 'Manipur' },
  { code: '15', name: 'Mizoram' },
  { code: '16', name: 'Tripura' },
  { code: '17', name: 'Meghalaya' },
  { code: '18', name: 'Assam' },
  { code: '19', name: 'West Bengal' },
  { code: '20', name: 'Jharkhand' },
  { code: '21', name: 'Odisha' },
  { code: '22', name: 'Chhattisgarh' },
  { code: '23', name: 'Madhya Pradesh' },
  { code: '24', name: 'Gujarat' },
  { code: '26', name: 'Dadra & Nagar Haveli and Daman & Diu' },
  { code: '27', name: 'Maharashtra' },
  { code: '29', name: 'Karnataka' },
  { code: '30', name: 'Goa' },
  { code: '31', name: 'Lakshadweep' },
  { code: '32', name: 'Kerala' },
  { code: '33', name: 'Tamil Nadu' },
  { code: '34', name: 'Puducherry' },
  { code: '35', name: 'Andaman & Nicobar Islands' },
  { code: '36', name: 'Telangana' },
  { code: '37', name: 'Andhra Pradesh' },
  { code: '38', name: 'Ladakh' },
  { code: '97', name: 'Other Territory' },
];

export const COMMON_SAC_CODES = [
  { code: '998314', label: 'IT Design & Software Development' },
  { code: '998313', label: 'IT Consulting & Support' },
  { code: '998361', label: 'Advertising & Digital Marketing' },
  { code: '998391', label: 'Graphic / UI / UX Design' },
  { code: '998386', label: 'Photography & Video Editing' },
  { code: '998311', label: 'Management Consulting' },
  { code: '998222', label: 'Accounting & Bookkeeping' },
  { code: '999293', label: 'Coaching / Training / Tutoring' },
  { code: '998399', label: 'Other Professional Services' },
];

const GSTIN_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export function getStateByCode(code) {
  const c = String(code || '').padStart(2, '0');
  return INDIAN_STATES.find((s) => s.code === c) || null;
}

export function getStateByName(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  return INDIAN_STATES.find((s) => s.name.toLowerCase() === n) || null;
}

/**
 * Computes the official 15th check digit for the first 14 characters of an Indian GSTIN.
 */
export function computeGstinCheckDigit(first14) {
  const s = String(first14 || '').toUpperCase();
  if (s.length !== 14) return '';
  let factor = 2;
  let sum = 0;
  for (let i = 13; i >= 0; i--) {
    const codePoint = GSTIN_CHARS.indexOf(s[i]);
    if (codePoint < 0) return '';
    let addend = factor * codePoint;
    factor = factor === 2 ? 1 : 2;
    addend = Math.floor(addend / 36) + (addend % 36);
    sum += addend;
  }
  const rem = sum % 36;
  const check = (36 - rem) % 36;
  return GSTIN_CHARS[check];
}

/**
 * Validates an Indian GSTIN string.
 * Returns { valid, formatOk, checksumOk, stateCode, stateName, pan, message }.
 */
export function validateGstin(raw) {
  const gstin = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  if (!gstin) {
    return { valid: false, empty: true, formatOk: false, checksumOk: false, stateCode: '', stateName: '', pan: '', message: '' };
  }
  if (gstin.length !== 15) {
    return {
      valid: false,
      empty: false,
      formatOk: false,
      checksumOk: false,
      stateCode: '',
      stateName: '',
      pan: '',
      message: `GSTIN must be 15 characters (${gstin.length}/15).`,
    };
  }
  const stateCode = gstin.slice(0, 2);
  const state = getStateByCode(stateCode);
  const formatOk = GSTIN_REGEX.test(gstin);
  const pan = gstin.slice(2, 12);

  if (!formatOk || !state) {
    return {
      valid: false,
      empty: false,
      formatOk: false,
      checksumOk: false,
      stateCode: state ? state.code : '',
      stateName: state ? state.name : '',
      pan: /^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan) ? pan : '',
      message: !state ? `Unknown GST state code "${stateCode}".` : 'Format should look like 29ABCDE1234F1Z5.',
    };
  }

  const expected = computeGstinCheckDigit(gstin.slice(0, 14));
  const checksumOk = expected === gstin[14];
  return {
    valid: checksumOk,
    empty: false,
    formatOk: true,
    checksumOk,
    stateCode: state.code,
    stateName: state.name,
    pan,
    message: checksumOk
      ? `Valid GSTIN · ${state.name} (${state.code})`
      : `Checksum mismatch (expected last character "${expected}"). Double-check your GSTIN.`,
  };
}

/**
 * Determines whether supply is intra-state (CGST + SGST) or inter-state (IGST).
 */
export function resolveGstMode({ business, client, placeOfSupply }) {
  if (!business) return 'gst_intra';
  if (business.gstRegistered === false && business.defaultTaxMode === 'none') return 'none';
  if (business.defaultTaxMode === 'none') return 'none';
  if (business.defaultTaxMode === 'flat') return 'flat';

  const sellerCode = business.stateCode || getStateByName(business.state)?.code || validateGstin(business.taxId).stateCode || '';
  const supplyCode =
    getStateByCode(placeOfSupply)?.code ||
    getStateByName(placeOfSupply)?.code ||
    client?.stateCode ||
    getStateByName(client?.state)?.code ||
    validateGstin(client?.taxId).stateCode ||
    '';

  if (sellerCode && supplyCode) {
    return sellerCode === supplyCode ? 'gst_intra' : 'gst_inter';
  }
  return business.defaultTaxMode === 'gst_inter' ? 'gst_inter' : 'gst_intra';
}

export function formatPlaceOfSupply(stateCodeOrName) {
  const s = getStateByCode(stateCodeOrName) || getStateByName(stateCodeOrName);
  return s ? `${s.name} (${s.code})` : String(stateCodeOrName || '');
}
