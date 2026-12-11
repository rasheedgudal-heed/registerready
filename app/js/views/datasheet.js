import { h, slug } from '../dom.js';
import { pageHeading, busy, flash } from '../ui.js';
import { store } from '../store.js';
import { buildDataSheet, CHECKLIST, DISCLAIMERS } from '../pdf.js';
import { todayISO } from '../dates.js';

function download(properties, name) {
  const doc = buildDataSheet(properties, store.me);
  doc.save(`registerready-${name}-${todayISO()}.pdf`);
}

export function datasheetView(root, { query }) {
  const props = store.properties;
  const focusId = query.get('property');
  const mk = (label, list, name) => {
    const b = h('button', { class: 'btn btn-primary', type: 'button' }, label);
    b.addEventListener('click', busy(b, async () => {
      try { download(list, name); flash('Your data sheet PDF has been downloaded. Check your downloads folder.'); }
      catch { flash('We could not create the PDF. Reload the page and try again.', 'error'); }
    }, 'Creating PDF…'));
    return b;
  };

  const kids = [
    pageHeading('Your property details for registration'),
    h('p', { class: 'lede' }, 'Download a PDF of the property and certificate details you entered, to have to hand when you fill in the official registration form yourself.'),
    h('div', { class: 'notice' }, h('strong', { class: 't' }, 'Not an official form'),
      h('p', {}, 'The official service may ask for different or extra information, and we do not know its exact fields. The PDF is created on your device: it is not sent to us.')),
  ];
  if (!props.length) {
    kids.push(h('div', { class: 'card' }, h('p', {}, 'Add a property first, then come back here for your data sheet.'),
      h('a', { class: 'btn btn-primary', href: '#/property/new' }, 'Add a property')));
  } else {
    const ordered = focusId ? [...props].sort((a, b) => (b.id === focusId) - (a.id === focusId)) : props;
    kids.push(h('section', { 'aria-labelledby': 'dl-h' }, h('h2', { id: 'dl-h' }, 'Download'),
      props.length > 1 ? h('div', { class: 'card' }, h('h3', {}, 'All properties'), h('p', {}, `One PDF with all ${props.length} properties.`), mk('Download PDF for all properties', props, 'all-properties')) : null,
      ordered.map((p) => h('div', { class: 'card', id: `ds-${p.id}` },
        h('h3', {}, p.label),
        h('p', { class: 'fine' }, [p.address_line1, p.town, p.postcode].filter(Boolean).join(', ')),
        mk(`Download PDF for ${p.label}`, [p], slug(p.label))))));
  }
  kids.push(
    h('section', { 'aria-labelledby': 'ck-h' }, h('h2', { id: 'ck-h' }, 'Check before you submit'),
      h('p', {}, 'This checklist is also printed in the PDF.'),
      h('ul', { class: 'checklist' }, CHECKLIST.map((c) => h('li', {}, c)))),
    h('section', { 'aria-labelledby': 'ab-h' }, h('h2', { id: 'ab-h' }, 'About the data sheet'),
      h('ul', { class: 'checklist' }, DISCLAIMERS.map((c) => h('li', {}, c)))),
  );
  root.replaceChildren(...kids);
}
