import { h } from '../dom.js';
import { pageHeading, statusBadge } from '../ui.js';
import { store, access } from '../store.js';
import { accessBanner, startCard } from './common.js';
import { regionWindow } from '../regions.js';
import { certStatus, plural } from '../dates.js';
import { CERT_LABELS, CERT_ORDER, currentCert } from '../model.js';
import { GOV_UK_SCHEDULE_URL, PROPERTYMARK_SOURCE_URL, CONTACT_EMAIL } from '../config.js';

export function regionCard() {
  const w = regionWindow(store.me.region);
  const head = h('h2', { id: 'region-h' }, 'Your registration window');
  if (!w) {
    return h('section', { class: 'card window', 'aria-labelledby': 'region-h' }, head,
      h('p', {}, 'Tell us where your rental properties are so we can show your region’s registration window.'),
      h('p', {}, h('a', { href: '#/settings' }, 'Choose your region')));
  }
  if (w.state === 'unconfirmed') {
    const multi = w.region.id === 'multiple';
    return h('section', { class: 'card window', 'aria-labelledby': 'region-h' }, head,
      h('p', {}, h('strong', {}, multi ? 'Properties in more than one region' : w.region.name)),
      h('p', {}, multi
        ? 'Each region has its own window. The West Midlands is first, from 15 December 2026 to 14 March 2027. '
        : 'The official dates for this region are not confirmed yet. We will not guess them. ',
        h('a', { href: GOV_UK_SCHEDULE_URL, rel: 'noopener' }, 'Check the official schedule'), ' for your region.'),
      h('p', { class: 'fine' }, 'We will only send region reminders once your region’s dates are confirmed.'),
      h('p', { class: 'fine' }, h('a', { href: '#/settings' }, 'Change region')));
  }
  return h('section', { class: 'card window', 'aria-labelledby': 'region-h' }, head,
    h('p', {}, h('strong', {}, w.region.name)),
    h('b', { class: 'big' }, w.headline),
    h('p', {}, w.detail),
    h('p', { class: 'src' }, 'Source: ', h('a', { href: PROPERTYMARK_SOURCE_URL, rel: 'noopener' }, 'Propertymark'), '. ',
      h('a', { href: GOV_UK_SCHEDULE_URL, rel: 'noopener' }, 'Check the official schedule'), '.'),
    h('p', { class: 'fine' }, h('a', { href: '#/settings' }, 'Change region')));
}

function propertyCard(p) {
  const addr = [p.address_line1, p.town, p.postcode].filter(Boolean).join(', ');
  const hid = `prop-${p.id}-h`;
  return h('li', { class: 'card prop' },
    h('h3', { id: hid }, p.label || p.postcode || 'Property'),
    h('p', { class: 'addr' }, addr),
    h('ul', { class: 'certs', 'aria-label': `Certificates for ${p.label}` }, CERT_ORDER.map((t) => {
      const c = currentCert(p, t);
      const na = t === 'gas' && p.gas_not_applicable && !c;
      return h('li', {}, h('span', { class: 'ctype' }, CERT_LABELS[t].short), statusBadge(c, { na }));
    })),
    h('div', { class: 'actions inline' },
      h('a', { class: 'btn btn-secondary btn-small', href: `#/property/${encodeURIComponent(p.id)}` }, 'Edit details', h('span', { class: 'sr-only' }, ` for ${p.label}`)),
      h('a', { class: 'btn btn-secondary btn-small', href: `#/datasheet?property=${encodeURIComponent(p.id)}` }, 'Data sheet', h('span', { class: 'sr-only' }, ` for ${p.label}`))));
}

export function dashboardView(root) {
  const props = store.properties;
  const a = access();
  let attention = 0;
  for (const p of props) for (const t of CERT_ORDER) {
    const c = currentCert(p, t);
    if (t === 'gas' && p.gas_not_applicable && !c) continue;
    if (certStatus(c).key !== 'valid') attention++;
  }
  const atLimit = props.length >= a.limit;
  const gate = a.needsStart ? startCard(() => dashboardView(root)) : null;
  const addBtn = atLimit || gate ? null : h('a', { class: 'btn btn-primary', href: '#/property/new' }, 'Add a property');

  const list = props.length
    ? h('ul', { class: 'props' }, props.map(propertyCard))
    : h('div', { class: 'card' },
      h('h3', {}, 'No properties yet'),
      h('p', {}, 'Add each rental property and type in its gas safety, electrical (EICR) and EPC dates. Uploading copies is optional.'));

  root.replaceChildren(
    pageHeading('Your properties'),
    accessBanner(),
    gate,
    regionCard(),
    h('section', { 'aria-labelledby': 'props-h' },
      h('h2', { id: 'props-h' }, 'Properties and certificates'),
      props.length ? h('p', { class: 'summary-line' }, attention
        ? `${plural(attention, 'certificate needs', 'certificates need')} attention: expiring within 60 days, expired or missing.`
        : 'All certificates are in date.') : null,
      list,
      h('div', { class: 'actions' }, addBtn,
        props.length ? h('a', { class: 'btn btn-secondary', href: '#/datasheet' }, 'Get your data sheet (PDF)') : null),
      h('p', { class: 'fine' }, `${props.length} of ${a.limit} properties on your plan. `,
        atLimit ? ['Extra properties are £9 a year each. To add more, email ', h('a', { href: `mailto:${CONTACT_EMAIL}` }, CONTACT_EMAIL), '.'] : null),
      h('p', { class: 'fine' }, 'Statuses are worked out from the dates you entered. They do not tell you whether you are compliant. Check your certificates if you are unsure.')),
  );
}
