// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { initAnalytics, trackEvent } from './analytics';

afterEach(() => {
  document.head.innerHTML = '';
  vi.unstubAllGlobals();
});

describe('analytics', () => {
  it('adds no script without a GoatCounter code, and tracking is a no-op', () => {
    initAnalytics(undefined);
    initAnalytics('');
    expect(document.querySelectorAll('script')).toHaveLength(0);
    expect(() => trackEvent('share-card')).not.toThrow();
  });

  it('adds the GoatCounter script for a valid code', () => {
    initAnalytics('nominal');
    const script = document.querySelector('script');
    expect(script?.dataset.goatcounter).toBe('https://nominal.goatcounter.com/count');
    expect(script?.src).toBe('https://gc.zgo.at/count.js');
  });

  it('counts the page path only, never the first name in the query string', () => {
    initAnalytics('nominal');
    const settings = JSON.parse(document.querySelector('script')?.dataset.goatcounterSettings ?? '{}') as { path?: string };
    expect(settings.path).toBe(location.pathname);
  });

  it('refuses a code that is not a plain subdomain', () => {
    initAnalytics('evil.com/x?');
    expect(document.querySelectorAll('script')).toHaveLength(0);
  });

  it('sends share events as GoatCounter events', () => {
    const count = vi.fn();
    vi.stubGlobal('goatcounter', { count });
    trackEvent('share-card');
    expect(count).toHaveBeenCalledWith({ path: 'share-card', title: 'Share card', event: true });
  });
});
