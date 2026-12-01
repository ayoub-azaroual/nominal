import { describe, expect, it } from 'vitest';
import { resolveName, suggest } from './search';
import type { Shard } from './types';

const LE: Shard = [
  { name: 'Lea', F: [[2000, 20]] },
  { name: 'Léa', F: [[2000, 9000], [2001, 8000]] },
  { name: 'Léandre', M: [[2025, 1210]] },
  { name: 'Leon', M: [[1900, 100]] },
];

describe('suggest', () => {
  it('needs at least two letters', () => {
    expect(suggest(LE, 'l')).toEqual([]);
    expect(suggest(LE, 'l-')).toEqual([]);
  });

  it('matches the prefix without accents or case, most given first', () => {
    expect(suggest(LE, 'LEA').map((e) => e.name)).toEqual(['Léa', 'Léandre', 'Lea']);
  });

  it('respects the limit', () => {
    expect(suggest(LE, 'le', 2)).toHaveLength(2);
  });
});

describe('resolveName', () => {
  it('prefers the exact spelling', () => {
    expect(resolveName(LE, 'léa')?.name).toBe('Léa');
    expect(resolveName(LE, 'lea')?.name).toBe('Lea');
  });

  it('falls back to the most given variant with the same key', () => {
    const withoutLea = LE.filter((e) => e.name !== 'Lea');
    expect(resolveName(withoutLea, 'lea')?.name).toBe('Léa');
  });

  it('matches hyphen and space variants of the same name', () => {
    const jp: Shard = [{ name: 'Jean-Pierre', M: [[1950, 10000]] }];
    expect(resolveName(jp, 'jean pierre')?.name).toBe('Jean-Pierre');
  });

  it('returns null for an unknown name', () => {
    expect(resolveName(LE, 'leopoldine')).toBeNull();
    expect(resolveName(LE, '')).toBeNull();
  });
});
