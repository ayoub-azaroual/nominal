import { describe, expect, it } from 'vitest';
import type { RawRecord } from '../../src/lib/types';
import { buildShards } from './build';

const rec = (name: string, sex: 'F' | 'M', year: number, count: number): RawRecord => ({ name, sex, year, count });

describe('buildShards', () => {
  it('merges both sexes of a name into one entry, in its shard', () => {
    const shards = buildShards([rec('CAMILLE', 'F', 1990, 5000), rec('CAMILLE', 'M', 1950, 300)]);
    expect(shards.get('ca')).toEqual([{ name: 'Camille', F: [[1990, 5000]], M: [[1950, 300]] }]);
  });

  it('keeps spellings that differ only by accents as distinct names', () => {
    const shards = buildShards([rec('LÉA', 'F', 2000, 100), rec('LEA', 'F', 2000, 20)]);
    const names = shards.get('le')?.map((e) => e.name);
    expect(names).toHaveLength(2);
    expect(names).toEqual(expect.arrayContaining(['Léa', 'Lea']));
  });

  it('sorts years inside a series and names inside a shard', () => {
    const shards = buildShards([
      rec('PAUL', 'M', 1960, 30),
      rec('PAUL', 'M', 1950, 10),
      rec('PASCAL', 'M', 1960, 5),
    ]);
    const pa = shards.get('pa');
    expect(pa?.map((e) => e.name)).toEqual(['Pascal', 'Paul']);
    expect(pa?.[1]?.M).toEqual([[1950, 10], [1960, 30]]);
  });

  it('omits the key of a sex the name never had', () => {
    const entry = buildShards([rec('KEVIN', 'M', 1990, 900)]).get('ke')?.[0];
    expect(entry).toEqual({ name: 'Kevin', M: [[1990, 900]] });
    expect(entry && 'F' in entry).toBe(false);
  });

  it('adds up duplicate rows for the same name, sex and year', () => {
    const entry = buildShards([rec('PAUL', 'M', 1950, 10), rec('PAUL', 'M', 1950, 5)]).get('pa')?.[0];
    expect(entry?.M).toEqual([[1950, 15]]);
  });
});
