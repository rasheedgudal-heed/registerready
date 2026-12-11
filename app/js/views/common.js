import { h } from '../dom.js';
import { formatDate } from '../dates.js';
import { access } from '../store.js';
import { PREORDER_URL, CONTACT_EMAIL } from '../config.js';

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
