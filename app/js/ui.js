// Shared UI pieces: page heading/focus, flash messages, form fields, error summary, status badges.
import { h, nextId } from './dom.js';
import { certStatus } from './dates.js';

const flashEl = () => document.getElementById('flash');
let pendingFlash = null;

// Show a message now (announced by the aria-live region).
export function flash(msg, kind = 'ok') {
  const el = flashEl();
  el.className = 'flash' + (kind === 'error' ? ' error' : '');
  el.textContent = '';
  // Small delay so screen readers notice a change even if the text is the same as before.
  setTimeout(() => { el.textContent = msg; }, 30);
}
// Show a message after the next route change.
export function flashNext(msg, kind = 'ok') { pendingFlash = { msg, kind }; }
export function onRouteChange() {
  const el = flashEl();
  el.textContent = '';
  el.className = 'flash';
  if (pendingFlash) { const f = pendingFlash; pendingFlash = null; flash(f.msg, f.kind); }
}

// Page title + h1 that receives focus after navigation, so keyboard and screen reader users land on it.
export function pageHeading(text) {
  document.title = `${text} · RegisterReady`;
  return h('h1', { tabindex: '-1', id: 'page-h1' }, text);
}

export function field({ label, type = 'text', name, value = '', hint, optional, required, attrs = {}, error }) {
  const id = nextId(name);
  const hintId = hint ? id + '-hint' : null;
  const errId = id + '-err';
  const input = h('input', { id, name, type, ...attrs, required: required || undefined, 'aria-describedby': [hintId, error ? errId : null].filter(Boolean).join(' ') || undefined });
  if (type === 'checkbox') input.checked = Boolean(value); else input.value = value ?? '';
  return wrap(id, label, optional, hint, hintId, errId, input, error);
}
export function selectField({ label, name, value = '', options, hint, optional, error }) {
  const id = nextId(name);
  const hintId = hint ? id + '-hint' : null;
  const errId = id + '-err';
  const sel = h('select', { id, name, 'aria-describedby': hintId || undefined },
    options.map(([v, t]) => h('option', { value: v }, t)));
  sel.value = value ?? '';
  return wrap(id, label, optional, hint, hintId, errId, sel, error);
}
function wrap(id, label, optional, hint, hintId, errId, control, error) {
  const errEl = h('span', { class: 'err', id: errId, hidden: !error }, error || '');
  const box = h('div', { class: 'field' },
    h('label', { for: id }, label, optional ? h('span', { class: 'opt' }, ' (optional)') : null),
    hint ? h('span', { class: 'hint', id: hintId }, hint) : null,
    errEl, control);
  box.control = control;
  box.setError = (msg) => {
    errEl.textContent = msg || '';
    errEl.hidden = !msg;
    if (msg) control.setAttribute('aria-invalid', 'true'); else control.removeAttribute('aria-invalid');
    const ids = (control.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== errId);
    if (msg) ids.push(errId);
    if (ids.length) control.setAttribute('aria-describedby', ids.join(' ')); else control.removeAttribute('aria-describedby');
  };
  return box;
}
export function checkbox({ label, name, checked, hint }) {
  const id = nextId(name);
  const input = h('input', { type: 'checkbox', id, name, 'aria-describedby': hint ? id + '-hint' : undefined });
  input.checked = Boolean(checked);
  const el = h('div', { class: 'check' }, input, h('div', {}, h('label', { for: id }, label), hint ? h('span', { class: 'hint', id: id + '-hint' }, hint) : null));
  el.control = input;
  return el;
}

// Error summary at the top of a form (GOV.UK pattern): focus it, link to each field.
export function errorSummary(container, errors) {
  container.replaceChildren();
  if (!errors.length) { container.hidden = true; return; }
  container.hidden = false;
  const box = h('div', { class: 'errsum', tabindex: '-1', role: 'alert' },
    h('h2', {}, errors.length === 1 ? 'There is a problem' : `There are ${errors.length} problems`),
    h('ul', {}, errors.map(([ctl, msg]) => h('li', {}, h('a', { href: '#', onclick: (e) => { e.preventDefault(); ctl.focus(); } }, msg)))));
  container.appendChild(box);
  box.focus();
}

export function statusBadge(cert, { na = false } = {}) {
  if (na) return h('span', { class: 'badge b-na' }, h('span', { class: 'ic', 'aria-hidden': 'true' }, '–'), 'Not applicable');
  const s = certStatus(cert);
  return h('span', { class: `badge b-${s.key}` }, h('span', { class: 'ic', 'aria-hidden': 'true' }, s.icon), s.label);
}

// Button that shows a busy state while an async action runs, and is protected against double clicks.
export function busy(btn, fn, busyText) {
  return async (e) => {
    if (e) e.preventDefault();
    if (btn.getAttribute('aria-disabled') === 'true') return;
    const old = btn.textContent;
    btn.setAttribute('aria-disabled', 'true');
    if (busyText) btn.textContent = busyText;
    try { await fn(); } finally {
      if (btn.isConnected) { btn.removeAttribute('aria-disabled'); btn.textContent = old; }
    }
  };
}
