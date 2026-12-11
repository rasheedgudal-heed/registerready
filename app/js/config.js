// Single place for deployment settings.
const host = location.hostname;
const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '';
// Local API only for local development (serve with `node dev-server.mjs`: the production CSP has no localhost).

// API base URL. If you change it, also update connect-src in index.html's Content-Security-Policy.
export const API_BASE = isLocal ? 'http://localhost:8787' : 'https://heedifi-api.REPLACE.workers.dev';

// ?demo=1 runs against an in-memory mock of the API contract (js/mock.js). Nothing leaves the browser.
const params = new URLSearchParams(location.search);
export const DEMO = params.get('demo') === '1';
// Demo scenarios for QA: prelaunch (default), active, empty, none (no RegisterReady entitlement).
export const DEMO_SCENARIO = params.get('scenario') || 'prelaunch';

export const PRODUCT = 'rr';
export const MAIN_SITE = 'https://registerready.heedifi.com/';
export const PRIVACY_URL = MAIN_SITE + 'privacy.html';
export const TERMS_URL = MAIN_SITE + 'terms.html';
export const PREORDER_URL = MAIN_SITE + '#pricing';
export const WAITLIST_URL = MAIN_SITE + '#waitlist';
export const CONTACT_EMAIL = 'info@heedifi.com';

// Placeholder until the official GOV.UK schedule page for the private rented sector database is published.
// TODO(product): replace with the official GOV.UK guidance URL once it exists.
export const GOV_UK_SCHEDULE_URL = 'https://www.gov.uk/search/all?keywords=private+rented+sector+database';
export const PROPERTYMARK_SOURCE_URL = 'https://www.propertymark.co.uk/resource/rental-property-register-rollout-begins-on-15-december-2026.html';

export const LAUNCH_DATE = '2027-01-15';
export const DEFAULT_PROPERTY_LIMIT = 3; // "up to 3 properties" on the marketing page
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_UPLOAD_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const EXPIRING_DAYS = 60;

// Consumer Contracts Regulations 2013: RegisterReady is a service (reg 36), so before we provide it inside the
// 14-day cancellation period the customer must expressly ask us to start (reg 36(4)). We refund in full for any
// cancellation within the 14 days, even after starting, with no charge for use, so there is nothing more to
// acknowledge. The server sends the exact wording (GET /me, start_consent); this copy is only a fallback and
// must match heedifi-api/src/consent.js. The box is never pre-ticked.
export const START_TEXT = 'I want to start using RegisterReady now.';
export const START_VERSION = 'ccr-service-2026-12-12';
