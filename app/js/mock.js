// In-memory mock of the API contract, used only with ?demo=1. Nothing is persisted or sent anywhere.
import { DEMO_SCENARIO, LAUNCH_DATE, START_TEXT, START_VERSION } from './config.js';
import { addMonths, todayISO } from './dates.js';

const today = todayISO();
const plusDays = (n) => { const d = new Date(today + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

let seq = 100;
const id = (p) => `${p}_${++seq}`;
const db = {
  user: { email: 'demo.landlord@example.com', region: 'west-midlands', reminders: { cert_expiry: true, region_window: true } },
  entitlements: [],
  properties: [],
  files: new Map(), // certId -> {blob, name}
};

function seed() {
  const starts = DEMO_SCENARIO === 'active' ? addMonths(today, -1) : LAUNCH_DATE;
  if (DEMO_SCENARIO !== 'none') db.entitlements.push({ product: 'rr', order_id: 'demo-order', amount: 1900, starts, ends: addMonths(starts, 12), max_properties: 3,
    access_confirmed_at: null, start_consent: { version: START_VERSION, text: START_TEXT } });
  if (DEMO_SCENARIO === 'empty' || DEMO_SCENARIO === 'none') return;
  db.properties.push({
    id: 'p_1', label: 'Flat 2, Station Road', address_line1: 'Flat 2, 14 Station Road', address_line2: 'Kings Heath', town: 'Birmingham', postcode: 'B14 7SA',
    occupancy_type: 'single', households: 1, gas_not_applicable: false,
    certs: [
      { id: 'c_1', type: 'gas', issued_on: plusDays(-200), expires_on: addMonths(plusDays(-200), 12), reference: 'GS-448812', has_file: true, file_name: 'gas-safety-2026.pdf' },
      { id: 'c_2', type: 'eicr', issued_on: addMonths(plusDays(41), -60), expires_on: plusDays(41), reference: 'EICR-20220119-07', has_file: false },
      { id: 'c_3', type: 'epc', issued_on: '2021-06-03', expires_on: '2031-06-02', reference: '8204-7731-5520-9186-0302', has_file: false },
    ],
  });
  db.properties.push({
    id: 'p_2', label: '12 Elm Grove', address_line1: '12 Elm Grove', address_line2: '', town: 'Coventry', postcode: 'CV3 5LB',
    occupancy_type: 'hmo', households: 4, gas_not_applicable: false,
    certs: [
      { id: 'c_4', type: 'gas', issued_on: addMonths(plusDays(-9), -12), expires_on: plusDays(-9), reference: 'GS-102937', has_file: false },
      { id: 'c_5', type: 'epc', issued_on: '2019-02-11', expires_on: '2029-02-10', reference: '0390-2847-6130-2299-4051', has_file: false },
    ],
  });
  db.files.set('c_1', { blob: new Blob(['%PDF-1.4\n% demo placeholder file\n'], { type: 'application/pdf' }), name: 'gas-safety-2026.pdf' });
}
seed();

const json = (status, data) => new Response(data === undefined ? null : JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
const delay = () => new Promise((r) => setTimeout(r, 120 + Math.random() * 120));
const clone = (o) => JSON.parse(JSON.stringify(o));
const PROP_FIELDS = ['label', 'address_line1', 'address_line2', 'town', 'postcode', 'occupancy_type', 'households', 'gas_not_applicable'];
const CERT_FIELDS = ['type', 'issued_on', 'expires_on', 'reference'];
const pick = (src, keys) => Object.fromEntries(keys.filter((k) => k in src).map((k) => [k, src[k]]));
const findCert = (cid) => { for (const p of db.properties) { const c = p.certs.find((x) => x.id === cid); if (c) return { p, c }; } return null; };

export async function mockFetch(path, init) {
  await delay();
  const method = init.method || 'GET';
  const auth = (init.headers && init.headers.Authorization) || '';
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : init.body;
  const url = new URL(path, 'https://mock.invalid');
  const p = url.pathname;

  if (p === '/auth/request' && method === 'POST') return json(200, { ok: true });
  if (p === '/auth/verify' && method === 'POST') {
    if (!body || !body.token || body.token === 'expired') return json(400, { error: 'invalid_or_expired' });
    return json(200, { session: 'demo-' + Math.random().toString(36).slice(2), email: db.user.email });
  }
  if (!auth.startsWith('Bearer demo-')) return json(401, { error: 'unauthorised' });
  if (db.deleted) return json(401, { error: 'unauthorised' });

  if (p === '/auth/logout') return json(200, { ok: true });
  if (p === '/me' && method === 'GET') return json(200, { email: db.user.email, entitlements: clone(db.entitlements), rr_settings: { region: db.user.region, reminders: db.user.reminders } });
  if (p === '/me' && method === 'DELETE') { db.deleted = true; db.properties = []; db.files.clear(); return json(200, { ok: true }); }
  if (p === '/me/export' && method === 'GET') {
    return json(200, { exported_at: new Date().toISOString(), user: { email: db.user.email }, entitlements: db.entitlements, rr: { settings: { region: db.user.region, reminders: db.user.reminders }, properties: db.properties } });
  }
  if (p === '/me/start' && method === 'POST') {
    if (!body || body.confirm !== true) return json(400, { error: 'confirmation_required' });
    if (body.consent_version !== START_VERSION) return json(409, { code: 'consent_version_outdated', message: 'The wording has changed.' });
    db.entitlements.forEach((e) => { if (!e.access_confirmed_at) e.access_confirmed_at = new Date().toISOString(); });
    return json(200, { entitlements: clone(db.entitlements) });
  }
  // Like the real API: RegisterReady writes need the start-now request first.
  if (p.startsWith('/rr/') && p !== '/rr/settings' && method !== 'GET' && !db.entitlements.some((e) => e.access_confirmed_at)) {
    return json(403, { code: 'start_consent_required', message: 'Please confirm that you want to start using RegisterReady first.' });
  }
  if (p === '/rr/settings' && method === 'PUT') { Object.assign(db.user, pick(body, ['region', 'reminders'])); return json(200, { ok: true }); }

  if (p === '/rr/properties') {
    if (method === 'GET') return json(200, { properties: clone(db.properties) });
    if (method === 'POST') {
      const limit = db.entitlements[0]?.max_properties || 3;
      if (db.properties.length >= limit) return json(402, { error: 'property_limit', message: 'Your plan covers up to 3 properties. Email info@heedifi.com to add more (£9 a year each).' });
      const prop = { id: id('p'), certs: [], ...pick(body, PROP_FIELDS) };
      db.properties.push(prop);
      return json(201, { property: clone(prop) });
    }
  }
  let m;
  if ((m = p.match(/^\/rr\/properties\/([^/]+)$/))) {
    const prop = db.properties.find((x) => x.id === m[1]);
    if (!prop) return json(404, { error: 'not_found' });
    if (method === 'PUT') { Object.assign(prop, pick(body, PROP_FIELDS)); return json(200, { property: clone(prop) }); }
    if (method === 'DELETE') { prop.certs.forEach((c) => db.files.delete(c.id)); db.properties = db.properties.filter((x) => x !== prop); return json(200, { ok: true }); }
  }
  if ((m = p.match(/^\/rr\/properties\/([^/]+)\/certs$/)) && method === 'POST') {
    const prop = db.properties.find((x) => x.id === m[1]);
    if (!prop) return json(404, { error: 'not_found' });
    const cert = { id: id('c'), has_file: false, ...pick(body, CERT_FIELDS) };
    prop.certs.push(cert);
    return json(201, { cert: clone(cert) });
  }
  if ((m = p.match(/^\/rr\/certs\/([^/]+)$/))) {
    const f = findCert(m[1]);
    if (!f) return json(404, { error: 'not_found' });
    if (method === 'PUT') { Object.assign(f.c, pick(body, CERT_FIELDS)); return json(200, { cert: clone(f.c) }); }
    if (method === 'DELETE') { db.files.delete(f.c.id); f.p.certs = f.p.certs.filter((x) => x !== f.c); return json(200, { ok: true }); }
  }
  if ((m = p.match(/^\/rr\/certs\/([^/]+)\/file$/))) {
    const f = findCert(m[1]);
    if (!f) return json(404, { error: 'not_found' });
    if (method === 'PUT') {
      const blob = init.body;
      if (blob.size > 10 * 1024 * 1024) return json(413, { error: 'too_large' });
      if (!['application/pdf', 'image/jpeg', 'image/png'].includes(blob.type)) return json(415, { error: 'unsupported_type' });
      const name = decodeURIComponent(init.headers['X-File-Name'] || 'certificate');
      db.files.set(f.c.id, { blob, name });
      f.c.has_file = true; f.c.file_name = name;
      return json(200, { ok: true });
    }
    if (method === 'GET') {
      const file = db.files.get(f.c.id);
      if (!file) return json(404, { error: 'not_found' });
      return new Response(file.blob, { status: 200, headers: { 'content-type': file.blob.type } });
    }
    if (method === 'DELETE') { db.files.delete(f.c.id); f.c.has_file = false; f.c.file_name = ''; return json(200, { ok: true }); }
  }
  return json(404, { error: 'not_found' });
}
