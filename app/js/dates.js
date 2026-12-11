// Date-only helpers. All dates are ISO "YYYY-MM-DD" strings handled in UTC so there are no time zone shifts.
import { EXPIRING_DAYS } from './config.js';
const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const DAY = 86400000;

export function todayISO() {
  // Calendar date in the UK, whatever the device's zone.
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t).value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}
export function isISODate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d && y > 1900 && y < 2200;
}
export function normaliseDate(s) {
  if (!s) return '';
  return String(s).slice(0, 10);
}
const toUTC = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export function daysBetween(a, b) { return Math.round((toUTC(b) - toUTC(a)) / DAY); }
export function addMonths(s, months) {
  const [y, m, d] = s.split('-').map(Number);
  const total = (m - 1) + months;
  const ny = y + Math.floor(total / 12), nm = (total % 12) + 1;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return iso(ny, nm, Math.min(d, last));
}
export function formatDate(s) {
  if (!isISODate(s)) return '';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(toUTC(s)));
}
export function formatShort(s) {
  if (!isISODate(s)) return '';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(toUTC(s)));
}
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Status of one certificate on a given day: valid | expiring | expired | missing.
export function certStatus(cert, today = todayISO()) {
  if (!cert || !isISODate(cert.expires_on)) return { key: 'missing', label: 'Missing', icon: '?' };
  const days = daysBetween(today, cert.expires_on);
  if (days < 0) return { key: 'expired', days, label: `Expired on ${formatShort(cert.expires_on)}`, icon: '✕' };
  if (days === 0) return { key: 'expiring', days, label: 'Expires today', icon: '!' };
  if (days <= EXPIRING_DAYS) return { key: 'expiring', days, label: `Expires in ${plural(days, 'day', 'days')} (${formatShort(cert.expires_on)})`, icon: '!' };
  return { key: 'valid', days, label: `Valid until ${formatShort(cert.expires_on)}`, icon: '✓' };
}
