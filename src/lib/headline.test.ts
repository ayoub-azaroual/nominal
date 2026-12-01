import { describe, expect, it } from 'vitest';
import { pickHeadline } from './headline';
import type { Series } from './types';

const YEARS = Array.from({ length: 2025 - 1900 + 1 }, (_, i) => 1900 + i);

function makeSeries(f: (y: number) => number, m: (y: number) => number = () => 0): Series {
  const F = YEARS.map(f);
  const M = YEARS.map(m);
  return { years: YEARS, F, M, total: F.map((v, i) => v + (M[i] ?? 0)) };
}

describe('pickHeadline', () => {
  it('detects a switch from boys to girls', () => {
    const s = makeSeries((y) => (y < 1970 ? 5 : 100), (y) => (y < 1970 ? 100 : 5));
    expect(pickHeadline(s)).toEqual({ kind: 'flip', from: 'M', to: 'F', decade: 1970 });
  });

  it('ignores a "switch" between decades too small to matter', () => {
    const s = makeSeries((y) => (y < 1950 ? 0 : 8), (y) => (y < 1950 ? 8 : 0));
    expect(pickHeadline(s).kind).not.toBe('flip');
  });

  it('detects a comeback', () => {
    const s = makeSeries((y) => (y < 1950 ? 500 : y < 2000 ? 10 : 400));
    expect(pickHeadline(s)).toEqual({ kind: 'comeback', decade: 2000 });
  });

  it('detects a comeback that rose above its old level (Emma-like)', () => {
    const s = makeSeries((y) => (y < 1930 ? 1000 : y < 1990 ? 20 : y < 2010 ? 5000 : 3000));
    expect(pickHeadline(s)).toEqual({ kind: 'comeback', decade: 1990 });
  });

  it('gives the same peak year as the big numbers of the current mode', () => {
    // Boys peak in 1958, girls are close behind and peak in 1950: the total peaks in 1950.
    const s = makeSeries(
      (y) => (y === 1950 ? 900 : 0),
      (y) => (y === 1950 ? 200 : y === 1958 ? 1000 : 0),
    );
    expect(pickHeadline(s, 'split')).toEqual({ kind: 'peak', year: 1958 });
    expect(pickHeadline(s, 'total')).toEqual({ kind: 'peak', year: 1950 });
  });

  it('detects a recent name', () => {
    const s = makeSeries((y) => (y < 2000 ? 0 : 500));
    expect(pickHeadline(s)).toEqual({ kind: 'recent', decade: 2000 });
  });

  it('calls a name with a negligible early trace "recent", not a comeback', () => {
    const s = makeSeries((y) => (y < 1910 ? 2 : y < 2000 ? 0 : 800));
    expect(pickHeadline(s)).toEqual({ kind: 'recent', decade: 2000 });
  });

  it('falls back to the peak year', () => {
    const s = makeSeries(() => 0, (y) => Math.round(1000 * Math.exp(-(((y - 1960) / 15) ** 2))));
    expect(pickHeadline(s)).toEqual({ kind: 'peak', year: 1960 });
  });

  it('handles a peak in the last, incomplete decade', () => {
    const s = makeSeries((y) => (y - 1899) * 10);
    expect(() => pickHeadline(s)).not.toThrow();
    expect(pickHeadline(s)).toEqual({ kind: 'peak', year: 2025 });
  });

  it('compares the incomplete 2020s on a yearly average', () => {
    // 2020–2025 is 6 years at 400/yr: as an average it matches the 2000s, as a sum it would look smaller.
    const s = makeSeries((y) => (y < 1950 ? 500 : y < 2000 ? 10 : 400));
    expect(pickHeadline(s).kind).toBe('comeback');
  });
});
