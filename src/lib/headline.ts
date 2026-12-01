import { headlineFigures } from './stats';
import type { ChartMode, Headline, Series, Sex } from './types';

/** Thresholds of the hook sentence rules. Conservative on purpose: when in doubt, the peak sentence wins. */
const FLIP_MIN_YEARLY_AVG = 20;
const FLIP_SHARE = 0.7;
const COMEBACK_EARLY_VS_MAX = 0.2;
const COMEBACK_TROUGH_RATIO = 0.2;
const COMEBACK_RECOVERY_VS_TROUGH = 3;
const COMEBACK_RECOVERY_VS_EARLY = 0.3;
const COMEBACK_START_VS_TROUGH = 2;
const RECENT_FROM_DECADE = 1990;
const RECENT_START_RATIO = 0.1;
const RECENT_BEFORE_RATIO = 0.01;

interface Decade {
  decade: number;
  F: number;
  M: number;
  total: number;
}

/** Yearly averages per decade, so the incomplete current decade stays comparable. */
function decades(series: Series): Decade[] {
  const groups = new Map<number, { F: number; M: number; n: number }>();
  series.years.forEach((year, i) => {
    const d = Math.floor(year / 10) * 10;
    const g = groups.get(d) ?? { F: 0, M: 0, n: 0 };
    groups.set(d, { F: g.F + (series.F[i] ?? 0), M: g.M + (series.M[i] ?? 0), n: g.n + 1 });
  });
  return [...groups.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([decade, g]) => ({ decade, F: g.F / g.n, M: g.M / g.n, total: (g.F + g.M) / g.n }));
}

const other = (s: Sex): Sex => (s === 'F' ? 'M' : 'F');
const share = (d: Decade, s: Sex): number => (d.total === 0 ? 0 : d[s] / d.total);

function flipFrom(eligible: Decade[], from: Sex): Headline | null {
  const to = other(from);
  const i = eligible.findIndex((d) => share(d, from) >= FLIP_SHARE);
  if (i === -1) return null;
  const j = eligible.findIndex((d, k) => k > i && share(d, to) >= FLIP_SHARE);
  if (j === -1) return null;
  const switched = eligible.find((d, k) => k > i && k <= j && share(d, to) > 0.5);
  return switched ? { kind: 'flip', from, to, decade: switched.decade } : null;
}

function findFlip(ds: Decade[]): Headline | null {
  const eligible = ds.filter((d) => d.total >= FLIP_MIN_YEARLY_AVG);
  const last = eligible[eligible.length - 1];
  const candidates = (['M', 'F'] as const).map((s) => flipFrom(eligible, s)).filter((h) => h !== null);
  // If the name switched back and forth, tell the story that ends with today's majority.
  const current = candidates.find((h) => h.kind === 'flip' && last !== undefined && share(last, h.to) > 0.5);
  return current ?? candidates[0] ?? null;
}

function findRecent(ds: Decade[]): Headline | null {
  const max = Math.max(...ds.map((d) => d.total));
  if (max <= 0) return null;
  const start = ds.findIndex((d) => d.total >= RECENT_START_RATIO * max);
  const first = ds[start];
  if (!first || first.decade < RECENT_FROM_DECADE) return null;
  const quietBefore = ds.slice(0, start).every((d) => d.total < RECENT_BEFORE_RATIO * max);
  return quietBefore ? { kind: 'recent', decade: first.decade } : null;
}

/** A trough between an earlier high and today's level. The deepest qualifying trough wins. */
function findComeback(ds: Decade[]): Headline | null {
  const totals = ds.map((d) => d.total);
  const lastIndex = totals.length - 1;
  const latest = totals[lastIndex] ?? 0;
  const max = Math.max(...totals);
  let best: { t: number; trough: number } | null = null;
  for (let t = 1; t < lastIndex; t++) {
    const early = Math.max(...totals.slice(0, t));
    const trough = totals[t] ?? 0;
    const ok =
      early >= COMEBACK_EARLY_VS_MAX * max &&
      trough <= COMEBACK_TROUGH_RATIO * early &&
      latest >= COMEBACK_RECOVERY_VS_TROUGH * trough &&
      latest >= COMEBACK_RECOVERY_VS_EARLY * early;
    if (ok && (best === null || trough < best.trough)) best = { t, trough };
  }
  if (!best) return null;
  const { t, trough } = best;
  const start = ds.find((d, i) => i > t && d.total >= COMEBACK_START_VS_TROUGH * trough && d.total > 0);
  return start ? { kind: 'comeback', decade: start.decade } : null;
}

/**
 * Picks the story the hook sentence tells. Order: switch of sex, recent name, comeback, else the peak.
 * The peak follows the chart mode so the sentence never contradicts the big numbers.
 */
export function pickHeadline(series: Series, mode: ChartMode = 'split'): Headline {
  const ds = decades(series);
  return (
    findFlip(ds) ??
    findRecent(ds) ??
    findComeback(ds) ?? { kind: 'peak', year: headlineFigures(series, mode).year }
  );
}
