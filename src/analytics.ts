/**
 * Cookie-free audience measurement with GoatCounter, sent as a tracking pixel.
 * GoatCounter's own script always sends the query string (`q`), which holds the first name here,
 * so we build the request ourselves: path, title, event flag and the referrer's origin, nothing else.
 * Everything is a no-op without a valid site code.
 */

type EventName = 'share-card';

const EVENT_TITLES: Readonly<Record<EventName, string>> = { 'share-card': 'Share card' };
const PAGE_TITLE = 'Nominal';
const CODE_PATTERN = /^[a-z0-9-]+$/;

let endpoint: string | null = null;

function send(params: Readonly<Record<string, string>>): void {
  if (!endpoint) return;
  const query = new URLSearchParams({ ...params, rnd: Math.random().toString(36).slice(2, 8) });
  new Image().src = `${endpoint}?${query.toString()}`;
}

/** Where the visitor came from, reduced to an origin (no path or query), or nothing for internal navigation. */
function referrerOrigin(): string | null {
  try {
    const origin = new URL(document.referrer).origin;
    return origin === location.origin ? null : origin;
  } catch {
    return null;
  }
}

export function initAnalytics(code: string | undefined): void {
  if (!code || !CODE_PATTERN.test(code)) return;
  endpoint = `https://${code}.goatcounter.com/count`;
  const referrer = referrerOrigin();
  send({ p: location.pathname, t: PAGE_TITLE, ...(referrer ? { r: referrer } : {}) });
}

export function trackEvent(name: EventName): void {
  send({ p: name, t: EVENT_TITLES[name], e: 'true' });
}
