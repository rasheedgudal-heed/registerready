import { h } from '../dom.js';
import { formatDate } from '../dates.js';
import { access, loadAll } from '../store.js';
import { api, friendlyError } from '../api.js';
import { checkbox, busy, flash } from '../ui.js';
import { PREORDER_URL, CONTACT_EMAIL, TERMS_URL, START_TEXT, START_VERSION } from '../config.js';


// Card asking the customer to start now. Shown instead of the editing controls until they have confirmed.
export function startCard(onDone) {
  const a = access();
  const text = (a.consent && a.consent.text) || START_TEXT;
  const version = (a.consent && a.consent.version) || START_VERSION;
  const box = checkbox({ label: text, name: 'start_now',
    hint: 'Starting now does not affect your refund: if you cancel within 14 days of your order, you get a full refund, even after you have started. We will email you a copy of this. Until you tick this box you can look around, download your data or delete your account, but not add or change anything.' });
  const err = h('p', { class: 'err', hidden: true, role: 'alert' });
  const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Start using RegisterReady');
  const form = h('form', { novalidate: true }, box, err, h('div', { class: 'actions' }, btn));
  form.addEventListener('submit', busy(btn, async () => {
    err.hidden = true;
    if (!box.control.checked) {
      err.textContent = 'Tick the box to confirm that you want to start now.';
      err.hidden = false; box.control.focus(); return;
    }
    try {
      await api.start(version);
      await loadAll(true);
      flash('Thanks. You can now add your properties. We have emailed you a copy of what you agreed to.');
      onDone();
    } catch (e) {
      const code = e && e.body && (e.body.code || (e.body.error && e.body.error.code));
      if (code === 'consent_version_outdated') { await loadAll(true).catch(() => {}); onDone(); return; }
      err.textContent = friendlyError(e); err.hidden = false;
    }
  }, 'Starting…'));
  return h('section', { class: 'card start', id: 'start-now', 'aria-labelledby': 'start-h' },
    h('h2', { id: 'start-h' }, 'Start using RegisterReady'),
    h('p', {}, 'You have 14 days from your order to cancel for a full refund, even if you start using RegisterReady during that time. To start now, please confirm below. ',
      h('a', { href: TERMS_URL }, 'Terms, section 6'), '.'),
    form);
}

// Banner explaining the account's access state. Pre-launch customers can still set up properties now.
export function accessBanner() {
  const a = access();
  if (a.state === 'prelaunch') {
    return h('div', { class: 'notice', id: 'prelaunch' },
      h('strong', { class: 't' }, `RegisterReady opens on ${formatDate(a.starts)}`),
      h('p', {}, 'Thanks for your founding pre-order. You can add your properties and certificate dates now, and download your data sheet, so you are ready early. Reminder emails start when RegisterReady opens.'),
      h('p', { class: 'fine' }, 'If we have not opened by 15 January 2027, you get a full refund automatically.'));
  }
  if (a.state === 'ended') {
    return h('div', { class: 'notice warn' }, h('strong', { class: 't' }, `Your RegisterReady year ended on ${formatDate(a.ends)}`),
      h('p', {}, 'You can still download your data or delete your account in Settings. To continue, email ', h('a', { href: `mailto:${CONTACT_EMAIL}` }, CONTACT_EMAIL), '.'));
  }
  if (a.state === 'none') {
    return h('div', { class: 'notice warn' }, h('strong', { class: 't' }, 'We could not find a RegisterReady plan on this account'),
      h('p', {}, h('a', { href: PREORDER_URL }, 'Pre-order RegisterReady'), ', or email ', h('a', { href: `mailto:${CONTACT_EMAIL}` }, CONTACT_EMAIL), ' if you think this is wrong.'));
  }
  return null;
}
