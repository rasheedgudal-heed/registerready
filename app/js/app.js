// RegisterReady web app: hash router and app shell.
import { DEMO, PRIVACY_URL, TERMS_URL } from './config.js';
import { session, setUnauthorizedHandler, friendlyError } from './api.js';
import { h } from './dom.js';
import { onRouteChange, flashNext, pageHeading } from './ui.js';
import { loadAll, resetStore, access } from './store.js';
import { signInView, verifyView } from './views/auth.js';
import { dashboardView } from './views/dashboard.js';
import { propertyView } from './views/property.js';
import { datasheetView } from './views/datasheet.js';
import { settingsView } from './views/settings.js';

const view = document.getElementById('view');
const nav = document.getElementById('main-nav');

const ROUTES = [
  { re: /^\/signin$/, view: signInView, public: true },
  { re: /^\/verify$/, view: verifyView, public: true },
  { re: /^\/$/, view: dashboardView, nav: 'dashboard' },
  { re: /^\/property\/([^/]+)$/, view: propertyView, keys: ['id'], nav: 'dashboard' },
  { re: /^\/datasheet$/, view: datasheetView, nav: 'datasheet' },
  { re: /^\/settings$/, view: settingsView, nav: 'settings' },
];

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, qs = ''] = raw.split('?');
  return { path: path || '/', query: new URLSearchParams(qs) };
}

export function navigate(hash, replace = false) {
  if (location.hash === hash) { render(); return; }
  if (replace) { history.replaceState(null, '', location.pathname + location.search + hash); render(); }
  else location.hash = hash;
}

let renderSeq = 0;
async function render() {
  const seq = ++renderSeq;
  const { path, query } = parseHash();
  const route = ROUTES.find((r) => r.re.test(path));
  onRouteChange();
  if (!route) { navigate('#/', true); return; }
  const signedIn = Boolean(session.get());
  if (!route.public && !signedIn) { navigate('#/signin', true); return; }
  if (route.view === signInView && signedIn) { navigate('#/', true); return; }

  nav.hidden = route.public;
  for (const a of nav.querySelectorAll('a')) {
    if (a.dataset.nav === route.nav) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  }
  const m = path.match(route.re);
  const params = Object.fromEntries((route.keys || []).map((k, i) => [k, decodeURIComponent(m[i + 1])]));

  if (!route.public) {
    try {
      await loadAll();
    } catch (err) {
      if (seq !== renderSeq || err.status === 401) return;
      view.replaceChildren(pageHeading('We could not load your account'), h('p', {}, friendlyError(err)),
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => render() }, 'Try again'));
      focusHeading();
      return;
    }
    if (seq !== renderSeq) return;
    updateModeTag();
  }
  await route.view(view, { params, query, navigate });
  if (seq === renderSeq && route.view !== verifyView) focusHeading();
}

let firstRender = true;
function focusHeading() {
  // On first load keep focus at the top of the page (skip link first); afterwards move focus to the new h1.
  if (firstRender) { firstRender = false; return; }
  const h1 = document.getElementById('page-h1');
  if (h1) h1.focus();
  window.scrollTo(0, 0);
}

function updateModeTag() {
  const tag = document.getElementById('mode-tag');
  const a = access();
  tag.hidden = a.state !== 'prelaunch';
  tag.textContent = 'Pre-launch';
}

setUnauthorizedHandler(() => {
  resetStore();
  flashNext('Your session has ended. Please sign in again.', 'error');
  navigate('#/signin', true);
});

document.getElementById('skip-link').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('main').focus();
});
document.getElementById('f-privacy').href = PRIVACY_URL;
document.getElementById('f-terms').href = TERMS_URL;
if (DEMO) document.getElementById('demo-bar').hidden = false;

window.addEventListener('hashchange', render);
render();
