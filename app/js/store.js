// App state shared by views. Loaded once after sign in, refreshed after changes.
import { api } from './api.js';
import { todayISO } from './dates.js';
import { DEFAULT_PROPERTY_LIMIT } from './config.js';

export const store = { me: null, properties: null };

export async function loadAll(force = false) {
  if (force || !store.me) store.me = await api.me();
  if (force || !store.properties) store.properties = await api.listProperties();
  return store;
}
export async function reloadProperties() { store.properties = await api.listProperties(); return store.properties; }
export function resetStore() { store.me = null; store.properties = null; }

// Entitlement state: 'prelaunch' (starts in the future), 'active', 'ended' or 'none'.
export function access() {
  const e = store.me && store.me.rr;
  const today = todayISO();
  if (!e) return { state: 'none', limit: DEFAULT_PROPERTY_LIMIT };
  const limit = e.max_properties || DEFAULT_PROPERTY_LIMIT;
  // Writes need the customer's express request to start now (CCR 2013); reading, export and delete do not.
  const needsStart = !e.access_confirmed_at;
  if (e.starts && e.starts > today) return { state: 'prelaunch', starts: e.starts, ends: e.ends, limit, needsStart, consent: e.start_consent };
  if (e.ends && e.ends < today) return { state: 'ended', ends: e.ends, limit };
  return { state: 'active', starts: e.starts, ends: e.ends, limit, needsStart, consent: e.start_consent };
}
