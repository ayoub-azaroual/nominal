/** Cookie-free audience measurement with GoatCounter. Everything is a no-op without a site code. */

type EventName = 'share-card';

interface GoatCounter {
  count: (vars: { path: string; title: string; event: boolean }) => void;
}

const EVENT_TITLES: Readonly<Record<EventName, string>> = { 'share-card': 'Share card' };
const CODE_PATTERN = /^[a-z0-9-]+$/;

export function initAnalytics(code: string | undefined): void {
  if (!code || !CODE_PATTERN.test(code)) return;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
  // GoatCounter counts pathname + query by default; the query holds the first name, which is not ours to collect.
  script.dataset.goatcounterSettings = JSON.stringify({ path: location.pathname });
  document.head.append(script);
}

export function trackEvent(name: EventName): void {
  const gc = (globalThis as { goatcounter?: GoatCounter }).goatcounter;
  gc?.count({ path: name, title: EVENT_TITLES[name], event: true });
}
