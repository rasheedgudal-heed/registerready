import { h } from '../dom.js';
import { api, session, friendlyError } from '../api.js';
import { pageHeading, field, errorSummary, busy, flash, flashNext } from '../ui.js';
import { DEMO, PREORDER_URL, WAITLIST_URL } from '../config.js';
import { resetStore } from '../store.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function signInView(root, { navigate }) {
  const errBox = h('div', { hidden: true });
  const email = field({ label: 'Email address', type: 'email', name: 'email', required: true,
    hint: 'Use the email address you pre-ordered or paid with.', attrs: { autocomplete: 'email', inputmode: 'email', spellcheck: 'false' } });
  const btn = h('button', { class: 'btn btn-primary', type: 'submit' }, 'Email me a sign-in link');
  const form = h('form', { class: 'f card', novalidate: true }, errBox, email, h('div', {}, btn));

  form.addEventListener('submit', busy(btn, async () => {
    const v = email.control.value.trim();
    email.setError('');
    if (!v || !EMAIL_RE.test(v)) {
      const msg = v ? 'Enter an email address in the correct format, like name@example.com' : 'Enter your email address';
      email.setError(msg); errorSummary(errBox, [[email.control, msg]]); return;
    }
    errorSummary(errBox, []);
    try {
      await api.requestLink(v);
      checkEmail(root, v, navigate);
    } catch (err) {
      flash(friendlyError(err), 'error');
    }
  }, 'Sending…'));

  root.replaceChildren(
    pageHeading('Sign in to RegisterReady'),
    h('p', { class: 'lede' }, 'We will email you a sign-in link. There is no password to remember.'),
    form,
    h('div', { class: 'notice' },
      h('strong', { class: 't' }, 'Not a customer yet?'),
      h('p', {}, 'RegisterReady opens on 15 January 2027. ', h('a', { href: PREORDER_URL }, 'Pre-order at the founding price'), ' or ', h('a', { href: WAITLIST_URL }, 'join the free waitlist'), '.')),
    h('p', { class: 'fine' }, 'We never ask for your GOV.UK One Login details, and we never register on your behalf. RegisterReady uses no cookies and no analytics.'),
  );
}

function checkEmail(root, email, navigate) {
  const kids = [
    pageHeading('Check your email'),
    h('div', { class: 'card' },
      h('p', {}, 'If ', h('strong', {}, email), ' has a RegisterReady account, we have sent a sign-in link to it.'),
      h('p', {}, 'The link works once and expires after 15 minutes. It comes from hello@mail.heedifi.com. If you cannot see it, check your spam or junk folder.'),
      h('p', { class: 'fine' }, 'No email? You may have used a different address when you ordered, or you may not have an account yet. ',
        h('a', { href: PREORDER_URL }, 'Pre-order'), ' or ', h('a', { href: WAITLIST_URL }, 'join the waitlist'), '.')),
    h('div', { class: 'actions' }, h('button', { class: 'btn btn-secondary', type: 'button', onclick: () => navigate('#/signin', true) }, 'Use a different email address')),
  ];
  if (DEMO) {
    kids.splice(2, 0, h('div', { class: 'notice warn' }, h('strong', { class: 't' }, 'Demo mode'),
      h('p', {}, 'No email is sent in demo mode. Use this button to follow the sign-in link.'),
      h('a', { class: 'btn btn-primary', href: '#/verify?token=demo-magic-link' }, 'Open the demo sign-in link')));
  }
  root.replaceChildren(...kids);
  root.querySelector('h1').focus();
}

export async function verifyView(root, { query, navigate }) {
  root.replaceChildren(pageHeading('Signing you in…'), h('p', { class: 'loading' }, 'Checking your sign-in link.'));
  // Remove the single-use token from the address bar and history straight away.
  history.replaceState(null, '', location.pathname + location.search + '#/verify');
  const token = query.get('token');
  try {
    if (!token) throw new Error('missing');
    const res = await api.verify(token);
    if (!res || !res.session) throw new Error('no session');
    session.set(res.session);
    resetStore();
    flashNext('You are signed in.');
    navigate('#/', true);
  } catch (err) {
    root.replaceChildren(
      pageHeading('That sign-in link did not work'),
      h('div', { class: 'card' },
        h('p', {}, 'Sign-in links work once and expire after 15 minutes. This one may have expired or already been used.'),
        err && err.status === 0 ? h('p', {}, friendlyError(err)) : null),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: '#/signin' }, 'Get a new sign-in link')));
    root.querySelector('h1').focus();
  }
}
