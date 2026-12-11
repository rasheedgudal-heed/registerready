import { h, downloadBlob } from '../dom.js';
import { api, session, friendlyError } from '../api.js';
import { pageHeading, selectField, checkbox, busy, flash, flashNext, field, errorSummary } from '../ui.js';
import { store, access, resetStore } from '../store.js';
import { REGIONS } from '../regions.js';
import { formatDate, todayISO } from '../dates.js';
import { PRIVACY_URL, TERMS_URL, CONTACT_EMAIL } from '../config.js';

export function settingsView(root, { navigate }) {
  const me = store.me;
  const a = access();

  // Region and reminders
  const region = selectField({ label: 'Where are your rental properties?', name: 'region', value: me.region,
    hint: 'We use this to show your registration window and time your reminders.',
    options: [['', 'Choose a region'], ...REGIONS.map((r) => [r.id, r.name])] });
  const remCert = checkbox({ label: 'Certificate expiry reminders', name: 'cert_expiry', checked: me.reminders.cert_expiry,
    hint: 'An email 60, 30 and 7 days before a certificate’s expiry date.' });
  const remRegion = checkbox({ label: 'Registration window reminders', name: 'region_window', checked: me.reminders.region_window,
    hint: 'An email 30 and 7 days before your region’s window closes. Only sent once your region’s dates are confirmed.' });
  const saveBtn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Save settings');
  const form = h('form', { class: 'f' },
    region,
    h('fieldset', {}, h('legend', {}, 'Email reminders'), remCert, remRegion,
      a.state === 'prelaunch' ? h('p', { class: 'fine' }, `Reminders start when RegisterReady opens on ${formatDate(a.starts)}.`) : null),
    h('div', {}, saveBtn));
  form.addEventListener('submit', busy(saveBtn, async () => {
    const reminders = { cert_expiry: remCert.control.checked, region_window: remRegion.control.checked };
    try {
      await api.saveSettings(region.control.value || null, reminders);
      me.region = region.control.value; me.reminders = reminders;
      flash('Your settings have been saved.');
    } catch (err) { if (err.status !== 401) flash(friendlyError(err), 'error'); }
  }, 'Saving…'));

  // Export
  const exportBtn = h('button', { class: 'btn btn-secondary', type: 'button' }, 'Download my data (JSON)');
  exportBtn.addEventListener('click', busy(exportBtn, async () => {
    try {
      downloadBlob(await api.exportMe(), `registerready-my-data-${todayISO()}.json`);
      flash('Your data has been downloaded as a JSON file.');
    } catch (err) { if (err.status !== 401) flash(friendlyError(err), 'error'); }
  }, 'Preparing…'));

  // Sign out
  const outBtn = h('button', { class: 'btn btn-secondary', type: 'button' }, 'Sign out');
  outBtn.addEventListener('click', busy(outBtn, async () => {
    await api.logout();
    session.clear(); resetStore();
    flashNext('You have signed out.');
    navigate('#/signin');
  }, 'Signing out…'));

  // Delete account (typed confirmation)
  const delErr = h('div', { hidden: true });
  const confirmField = field({ label: 'To confirm, type DELETE in capital letters', name: 'confirm_delete',
    attrs: { autocomplete: 'off', spellcheck: 'false', autocapitalize: 'characters' } });
  const delBtn = h('button', { class: 'btn btn-danger solid', type: 'submit' }, 'Delete my account permanently');
  const delForm = h('form', { class: 'f', novalidate: true }, delErr, confirmField, h('div', {}, delBtn));
  delForm.addEventListener('submit', busy(delBtn, async () => {
    if (confirmField.control.value.trim() !== 'DELETE') {
      const m = 'Type DELETE to confirm that you want to delete your account';
      confirmField.setError(m); errorSummary(delErr, [[confirmField.control, m]]); return;
    }
    confirmField.setError(''); errorSummary(delErr, []);
    try {
      await api.deleteMe();
      session.clear(); resetStore();
      flashNext('Your account, properties and certificate copies have been deleted.');
      navigate('#/signin');
    } catch (err) { if (err.status !== 401) flash(friendlyError(err), 'error'); }
  }, 'Deleting…'));

  const planLine = a.state === 'prelaunch' ? `Founding pre-order. Opens on ${formatDate(a.starts)}${a.ends ? `, runs until ${formatDate(a.ends)}` : ''}.`
    : a.state === 'active' ? `Active${a.ends ? ` until ${formatDate(a.ends)}` : ''}.`
      : a.state === 'ended' ? `Ended on ${formatDate(a.ends)}.` : 'No RegisterReady plan found.';

  root.replaceChildren(
    pageHeading('Settings'),
    h('section', { class: 'card', 'aria-labelledby': 'acc-h' }, h('h2', { id: 'acc-h' }, 'Your account'),
      h('dl', { class: 'kv' }, h('dt', {}, 'Email'), h('dd', {}, me.email), h('dt', {}, 'Plan'), h('dd', {}, planLine),
        h('dt', {}, 'Properties'), h('dd', {}, `${store.properties.length} of ${a.limit}`)),
      h('p', { class: 'fine' }, 'To change your email address, email ', h('a', { href: `mailto:${CONTACT_EMAIL}` }, CONTACT_EMAIL), '.')),
    h('section', { class: 'card', 'aria-labelledby': 'rem-h' }, h('h2', { id: 'rem-h' }, 'Region and reminders'), form),
    h('section', { class: 'card', 'aria-labelledby': 'data-h' }, h('h2', { id: 'data-h' }, 'Your data'),
      h('p', {}, 'Download everything we hold about you: your account details, settings, properties and certificate dates, as a JSON file. Uploaded certificate copies can be downloaded from each property’s page.'),
      exportBtn,
      h('p', { class: 'fine' }, 'Read our ', h('a', { href: PRIVACY_URL }, 'privacy notice'), ' and ', h('a', { href: TERMS_URL }, 'terms'), '.')),
    h('section', { class: 'card', 'aria-labelledby': 'out-h' }, h('h2', { id: 'out-h' }, 'Sign out'),
      h('p', {}, 'Signs you out on this device.'), outBtn),
    h('section', { class: 'card danger-zone', 'aria-labelledby': 'del-h' }, h('h2', { id: 'del-h' }, 'Delete your account'),
      h('p', {}, 'This permanently deletes your account, your properties, your certificate details and any uploaded copies, and stops all reminders. You cannot undo this. Payment records (including your email address) are kept for 6 years from the order date because the law requires it.'),
      a.state === 'prelaunch' || a.state === 'active' ? h('p', {}, 'If you want a refund, email ', h('a', { href: `mailto:${CONTACT_EMAIL}` }, CONTACT_EMAIL), ' before you delete your account, so we can find your order.') : null,
      h('details', {}, h('summary', {}, 'Delete my account'), h('div', { class: 'a' }, delForm))),
  );
}
