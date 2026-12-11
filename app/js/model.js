// Domain constants and helpers shared by views and the PDF.
export const CERT_ORDER = ['gas', 'eicr', 'epc'];
export const CERT_LABELS = {
  gas: { short: 'Gas safety (CP12)', long: 'Gas safety certificate (CP12)', months: 12, period: '12 months' },
  eicr: { short: 'Electrical (EICR)', long: 'Electrical installation condition report (EICR)', months: 60, period: '5 years' },
  epc: { short: 'EPC', long: 'Energy Performance Certificate (EPC)', months: 120, period: '10 years' },
};
export const OCCUPANCY_LABELS = {
  single: 'Single household (for example a family or a couple)',
  hmo: 'House in multiple occupation (HMO)',
  other: 'Other or not sure',
};
// The certificate that counts for a type: the one with the latest expiry date.
export function currentCert(property, type) {
  return (property.certs || []).filter((c) => c.type === type)
    .sort((a, b) => (b.expires_on || '').localeCompare(a.expires_on || ''))[0] || null;
}
// UK postcode format check (format only; it does not prove the postcode exists).
const POSTCODE_RE = /^(GIR ?0AA|[A-PR-UWYZ]([0-9]{1,2}|[A-HK-Y][0-9]{1,2}|[0-9][A-HJKPSTUW]|[A-HK-Y][0-9][ABEHMNPRVWXY]) ?[0-9][ABD-HJLNP-UW-Z]{2})$/;
export function normalisePostcode(s) {
  const t = String(s || '').toUpperCase().replace(/\s+/g, '');
  if (t.length < 5) return String(s || '').toUpperCase().trim();
  return `${t.slice(0, -3)} ${t.slice(-3)}`;
}
export const isValidPostcode = (s) => POSTCODE_RE.test(normalisePostcode(s));
// Postcode areas wholly outside England (Scotland, Northern Ireland, most of Wales, Crown dependencies).
// Used only for a gentle hint: the database covers England.
const NON_ENGLAND = /^(AB|DD|DG|EH|FK|G|HS|IV|KA|KW|KY|ML|PA|PH|ZE|BT|CF|LD|SA|GY|JE|IM)[0-9]/;
export const maybeOutsideEngland = (pc) => NON_ENGLAND.test(normalisePostcode(pc));
