// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Every count is a GET of an image URL: capture them instead of hitting the network. */
let sent: URL[] = [];
class FakeImage {
  set src(value: string) {
    sent.push(new URL(value));
  }
}

async function freshModule(): Promise<typeof import('./analytics')> {
  vi.resetModules();
  return import('./analytics');
}

beforeEach(() => {
  sent = [];
  vi.stubGlobal('Image', FakeImage);
  history.replaceState(null, '', '/?prenom=camille&lang=fr');
});

afterEach(() => {
  vi.unstubAllGlobals();
  document.head.innerHTML = '';
});

describe('analytics', () => {
  it('sends nothing without a valid GoatCounter code', async () => {
    const { initAnalytics, trackEvent } = await freshModule();
    initAnalytics(undefined);
    initAnalytics('');
    initAnalytics('evil.com/x?');
    trackEvent('share-card');
    expect(sent).toHaveLength(0);
  });

  it('loads no third-party script', async () => {
    const { initAnalytics } = await freshModule();
    initAnalytics('nominal-app');
    expect(document.querySelectorAll('script')).toHaveLength(0);
  });

  it('counts one visit with the path only, never the first name in the query string', async () => {
    const { initAnalytics } = await freshModule();
    initAnalytics('nominal-app');
    expect(sent).toHaveLength(1);
    const [hit] = sent;
    expect(hit?.origin).toBe('https://nominal-app.goatcounter.com');
    expect(hit?.pathname).toBe('/count');
    expect(hit?.searchParams.get('p')).toBe('/');
    expect(hit?.searchParams.has('q')).toBe(false);
    expect(hit?.href.toLowerCase()).not.toContain('camille');
  });

  it('sends share clicks as events, without the first name', async () => {
    const { initAnalytics, trackEvent } = await freshModule();
    initAnalytics('nominal-app');
    trackEvent('share-card');
    const event = sent[1];
    expect(event?.searchParams.get('p')).toBe('share-card');
    expect(event?.searchParams.get('e')).toBe('true');
    expect(event?.href.toLowerCase()).not.toContain('camille');
  });

  it('passes on where the visitor came from, as an origin only', async () => {
    vi.spyOn(document, 'referrer', 'get').mockReturnValue('https://t.co/abc?x=1');
    const { initAnalytics } = await freshModule();
    initAnalytics('nominal-app');
    expect(sent[0]?.searchParams.get('r')).toBe('https://t.co');
  });
});
