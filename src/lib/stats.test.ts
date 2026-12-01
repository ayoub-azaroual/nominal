import { describe, expect, it } from 'vitest';
import { dominantSex, hasBothSexes, headlineFigures, peak, toSeries } from './stats';

const META = { firstYear: 1900, lastYear: 1905 };

describe('toSeries', () => {
  it('fills every year of the source, with 0 for absent years', () => {
    const s = toSeries({ name: 'Zoé', F: [[1902, 10]] }, META);
    expect(s.years).toEqual([1900, 1901, 1902, 1903, 1904, 1905]);
    expect(s.F).toEqual([0, 0, 10, 0, 0, 0]);
    expect(s.M).toEqual([0, 0, 0, 0, 0, 0]);
    expect(s.total).toEqual(s.F);
  });

  it('sums both sexes into the total', () => {
    const s = toSeries({ name: 'Camille', F: [[1900, 5]], M: [[1900, 10], [1905, 5]] }, META);
    expect(s.total).toEqual([15, 0, 0, 0, 0, 5]);
  });

  it('ignores years outside the source range', () => {
    const s = toSeries({ name: 'Paul', M: [[1899, 50], [1901, 5]] }, META);
    expect(s.M).toEqual([0, 5, 0, 0, 0, 0]);
  });
});

describe('hasBothSexes', () => {
  it('is true as soon as one row exists for each sex, however small', () => {
    expect(hasBothSexes({ name: 'Marie', F: [[1900, 50000]], M: [[1950, 5]] })).toBe(true);
  });

  it('is false for a single-sex name', () => {
    expect(hasBothSexes({ name: 'Kevin', M: [[1990, 900]] })).toBe(false);
    expect(hasBothSexes({ name: 'Kevin', F: [], M: [[1990, 900]] })).toBe(false);
  });
});

describe('peak', () => {
  it('returns the year with the most births', () => {
    expect(peak([1900, 1901, 1902], [1, 9, 3])).toEqual({ year: 1901, count: 9 });
  });

  it('breaks ties with the earliest year', () => {
    expect(peak([1900, 1901, 1902], [5, 9, 9])).toEqual({ year: 1901, count: 9 });
  });
});

describe('dominantSex', () => {
  it('picks the sex with the most cumulated births', () => {
    expect(dominantSex(toSeries({ name: 'X', F: [[1900, 10]], M: [[1901, 30]] }, META))).toBe('M');
  });

  it('picks F on a tie', () => {
    expect(dominantSex(toSeries({ name: 'X', F: [[1900, 10]], M: [[1901, 10]] }, META))).toBe('F');
  });
});

describe('headlineFigures', () => {
  const s = toSeries({ name: 'Camille', F: [[1904, 40]], M: [[1900, 30], [1904, 25], [1905, 30]] }, META);

  it('in split mode, uses the peak of the dominant sex, in its colour', () => {
    expect(headlineFigures(s, 'split')).toEqual({ year: 1900, count: 30, color: 'M' });
  });

  it('in total mode, uses the peak of the total', () => {
    expect(headlineFigures(s, 'total')).toEqual({ year: 1904, count: 65, color: 'total' });
  });
});
