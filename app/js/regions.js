import { daysBetween, formatDate, plural, todayISO } from './dates.js';

// Only West Midlands dates are confirmed. Do not add dates for other regions until checked against the
// official schedule (see ARCHITECTURE.md, "RR region windows").
export const REGIONS = [
  { id: 'west-midlands', name: 'West Midlands', window: { opens: '2026-12-15', closes: '2027-03-14' } },
  { id: 'east-midlands', name: 'East Midlands' },
  { id: 'north-east', name: 'North East' },
  { id: 'north-west', name: 'North West' },
  { id: 'yorkshire-and-the-humber', name: 'Yorkshire and the Humber' },
  { id: 'east-of-england', name: 'East of England' },
  { id: 'london', name: 'London' },
  { id: 'south-east', name: 'South East' },
  { id: 'south-west', name: 'South West' },
  { id: 'multiple', name: 'More than one region' },
];
export const regionById = (id) => REGIONS.find((r) => r.id === id) || null;

// Returns { state, headline, detail } or null when no region is set.
export function regionWindow(regionId, today = todayISO()) {
  const r = regionById(regionId);
  if (!r) return null;
  if (!r.window) return { region: r, state: 'unconfirmed' };
  const { opens, closes } = r.window;
  const toOpen = daysBetween(today, opens);
  const toClose = daysBetween(today, closes);
  if (toOpen > 0) return { region: r, state: 'upcoming', days: toOpen,
    headline: `Opens in ${plural(toOpen, 'day', 'days')}`,
    detail: `Your registration window runs from ${formatDate(opens)} to ${formatDate(closes)}.` };
  if (toClose > 0) return { region: r, state: 'open', days: toClose,
    headline: `${plural(toClose, 'day', 'days')} left`,
    detail: `Your registration window is open and closes on ${formatDate(closes)}.` };
  if (toClose === 0) return { region: r, state: 'open', days: 0, headline: 'Last day today',
    detail: `Your registration window closes today, ${formatDate(closes)}.` };
  return { region: r, state: 'closed', days: toClose,
    headline: 'Window closed', detail: `Your region's window closed on ${formatDate(closes)}. Check the official guidance for what to do now.` };
}
