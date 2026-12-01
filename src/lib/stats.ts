import type { ChartMode, Figures, NameEntry, Series, Sex, SourceMeta, YearCount } from './types';

type YearRange = Pick<SourceMeta, 'firstYear' | 'lastYear'>;

function dense(pairs: readonly YearCount[] | undefined, years: readonly number[], firstYear: number): number[] {
  const values = years.map(() => 0);
  for (const [year, count] of pairs ?? []) {
    const i = year - firstYear;
    if (i >= 0 && i < values.length) values[i] = count;
  }
  return values;
}

/** Dense series over the whole source range; years absent from the data are 0. */
export function toSeries(entry: NameEntry, range: YearRange): Series {
  const years = Array.from({ length: range.lastYear - range.firstYear + 1 }, (_, i) => range.firstYear + i);
  const F = dense(entry.F, years, range.firstYear);
  const M = dense(entry.M, years, range.firstYear);
  const total = F.map((f, i) => f + (M[i] ?? 0));
  return { years, F, M, total };
}

/** True when the data holds at least one row for each sex. No threshold, by design. */
export function hasBothSexes(entry: NameEntry): boolean {
  return (entry.F?.length ?? 0) > 0 && (entry.M?.length ?? 0) > 0;
}

/** Year with the most births; ties go to the earliest year. */
export function peak(years: readonly number[], values: readonly number[]): { year: number; count: number } {
  return values.reduce(
    (best, count, i) => (count > best.count ? { year: years[i] ?? best.year, count } : best),
    { year: years[0] ?? 0, count: values[0] ?? 0 },
  );
}

const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

/** Sex with the most cumulated births; F on a tie. */
export function dominantSex(series: Series): Sex {
  return sum(series.M) > sum(series.F) ? 'M' : 'F';
}

/** The two big numbers: peak year and births that year. */
export function headlineFigures(series: Series, mode: ChartMode): Figures {
  if (mode === 'total') return { ...peak(series.years, series.total), color: 'total' };
  const sex = dominantSex(series);
  return { ...peak(series.years, series[sex]), color: sex };
}
