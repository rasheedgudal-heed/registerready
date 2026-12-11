// API client for the contract in products/ARCHITECTURE.md. Normalises responses so small shape
// differences in the backend (array vs {properties: []}, etc.) do not break the UI.
import { API_BASE, DEMO, PRODUCT, DEFAULT_PROPERTY_LIMIT } from './config.js';
import { mockFetch } from './mock.js';
import { normaliseDate } from './dates.js';

// The session token lives in sessionStorage: it is gone when the tab is closed and is not shared with
// other tabs or kept on disk the way localStorage is (security review 1, M1). Old localStorage copies
// from earlier versions are removed.
const KEY = DEMO ? 'rr_demo_session' : 'rr_session';
try { localStorage.removeItem('rr_session'); localStorage.removeItem('rr_demo_session'); } catch { /* ignore */ }
export const session = {
  get() { try { return sessionStorage.getItem(KEY); } catch { return null; } },
  set(t) { try { sessionStorage.setItem(KEY, t); } catch { /* storage blocked */ } },
  clear() { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } },
};

export class ApiError extends Error {
  constructor(status, body) {
    super((body && (body.error || body.message)) || `HTTP ${status}`);
    this.status = status;
    this.body = body;
  }
}

let onUnauthorized = () => {};
export function setUnauthorizedHandler(fn) { onUnauthorized = fn; }

async function request(method, path, { json, body, headers = {}, raw = false, auth = true } = {}) {
  const hdrs = { Accept: 'application/json', ...headers };
  const token = session.get();
  if (auth && token) hdrs.Authorization = `Bearer ${token}`;
  let payload = body;
  if (json !== undefined) { hdrs['Content-Type'] = 'application/json'; payload = JSON.stringify(json); }
  const init = { method, headers: hdrs, body: payload, credentials: 'omit', cache: 'no-store' };
  let res;
  try {
    res = DEMO ? await mockFetch(path, init) : await fetch(API_BASE + path, { ...init, mode: 'cors' });
  } catch {
    throw new ApiError(0, { error: 'network' });
  }
  if (res.status === 401 && auth) {
    session.clear();
    onUnauthorized();
    throw new ApiError(401, null);
  }
  if (!res.ok) {
    let data = null;
    try { data = await res.json(); } catch { /* not JSON */ }
    throw new ApiError(res.status, data);
  }
  if (raw) return res;
  if (res.status === 204) return null;
  const ct = res.headers.get('content-type') || '';
  return ct.includes('json') ? res.json() : null;
}

export function friendlyError(err) {
  if (!(err instanceof ApiError)) return 'Something went wrong. Please try again.';
  if (err.status === 0) return 'We could not reach RegisterReady. Check your connection and try again.';
  if (err.status === 429) return 'Too many attempts. Please wait a few minutes and try again.';
  if (err.status === 413) return 'That file is too large. The limit is 10 MB.';
  if (err.status === 415) return 'That file type is not supported. Use PDF, JPG or PNG.';
  if (err.status === 403 && err.body && (err.body.code === 'start_consent_required' || (err.body.error && err.body.error.code === 'start_consent_required'))) {
    return 'Before you add or change anything, tick the box on Your properties to confirm you want to start using RegisterReady now.';
  }
  if (err.status === 402 || err.status === 403) return (err.body && err.body.message) || 'Your plan does not allow this. Email info@heedifi.com and we will help.';
  if (err.status === 404) return 'We could not find that. It may have been deleted.';
  if (err.status >= 500) return 'RegisterReady is having a problem. Please try again in a few minutes.';
  return (err.body && err.body.message) || 'Something went wrong. Please try again.';
}

// ---- Normalisers -------------------------------------------------------------------------
const CERT_TYPES = ['gas', 'eicr', 'epc'];
function normCert(c) {
  const type = String(c.type || '').toLowerCase();
  return {
    id: String(c.id),
    type: CERT_TYPES.includes(type) ? type : type,
    issued_on: normaliseDate(c.issued_on ?? c.issue_date ?? c.issued),
    expires_on: normaliseDate(c.expires_on ?? c.expiry_date ?? c.expires),
    reference: c.reference ?? c.ref ?? '',
    has_file: Boolean(c.has_file ?? c.file ?? c.file_name),
    file_name: c.file_name ?? c.file?.name ?? '',
  };
}
function normProperty(p) {
  return {
    id: String(p.id),
    label: p.label || '',
    address_line1: p.address_line1 || '',
    address_line2: p.address_line2 || '',
    town: p.town || '',
    postcode: p.postcode || '',
    occupancy_type: p.occupancy_type || '',
    households: p.households ?? '',
    gas_not_applicable: Boolean(p.gas_not_applicable),
    certs: (p.certs || p.certificates || []).map(normCert),
  };
}
function normMe(m) {
  const s = m.rr_settings || m.settings || m;
  const ents = (m.entitlements || []).map((e) => ({
    product: e.product, starts: normaliseDate(e.starts), ends: normaliseDate(e.ends),
    max_properties: Number(e.max_properties || e.properties || DEFAULT_PROPERTY_LIMIT),
    access_confirmed_at: e.access_confirmed_at || null,
    start_consent: e.start_consent || null,
  }));
  return {
    email: m.email || '',
    region: s.region || '',
    reminders: { cert_expiry: true, region_window: true, ...(s.reminders || {}) },
    entitlements: ents,
    rr: ents.filter((e) => e.product === PRODUCT).sort((a, b) => (b.ends || '').localeCompare(a.ends || ''))[0] || null,
  };
}

// ---- Endpoints ---------------------------------------------------------------------------
export const api = {
  requestLink: (email) => request('POST', '/auth/request', { json: { email, product: PRODUCT }, auth: false }),
  verify: (token) => request('POST', '/auth/verify', { json: { token }, auth: false }),
  logout: () => request('POST', '/auth/logout').catch(() => null),
  me: async () => normMe(await request('GET', '/me')),
  deleteMe: () => request('DELETE', '/me'),
  // Express request to start now (Consumer Contracts Regulations 2013). consentVersion is the version of the wording shown.
  start: (consentVersion) => request('POST', '/me/start', { json: { product: PRODUCT, confirm: true, consent_version: consentVersion } }),
  exportMe: () => request('GET', '/me/export', { raw: true }).then((r) => r.blob()),
  saveSettings: (region, reminders) => request('PUT', '/rr/settings', { json: { region, reminders } }),

  listProperties: async () => {
    const d = await request('GET', '/rr/properties');
    return (Array.isArray(d) ? d : d.properties || []).map(normProperty);
  },
  createProperty: async (p) => normProperty(unwrap(await request('POST', '/rr/properties', { json: p }), 'property')),
  updateProperty: async (id, p) => normProperty(unwrap(await request('PUT', `/rr/properties/${enc(id)}`, { json: p }), 'property')),
  deleteProperty: (id) => request('DELETE', `/rr/properties/${enc(id)}`),

  createCert: async (propertyId, c) => normCert(unwrap(await request('POST', `/rr/properties/${enc(propertyId)}/certs`, { json: c }), 'cert')),
  updateCert: async (id, c) => normCert(unwrap(await request('PUT', `/rr/certs/${enc(id)}`, { json: c }), 'cert')),
  deleteCert: (id) => request('DELETE', `/rr/certs/${enc(id)}`),
  uploadFile: (id, file) => request('PUT', `/rr/certs/${enc(id)}/file`, {
    body: file, headers: { 'Content-Type': file.type, 'X-File-Name': encodeURIComponent(file.name) },
  }),
  getFile: (id) => request('GET', `/rr/certs/${enc(id)}/file`, { raw: true, headers: { Accept: '*/*' } }).then((r) => r.blob()),
  // Not in ARCHITECTURE.md v1: needed so a user can delete an uploaded file but keep the dates.
  deleteFile: (id) => request('DELETE', `/rr/certs/${enc(id)}/file`),
};
const enc = encodeURIComponent;
const unwrap = (d, key) => (d && d[key]) ? d[key] : d;
