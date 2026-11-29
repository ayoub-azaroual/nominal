import { describe, expect, it } from 'vitest';
import { displayName, normalizeKey, shardId } from './normalize';

describe('normalizeKey', () => {
  it('strips accents and case', () => {
    expect(normalizeKey('Chloé')).toBe('chloe');
    expect(normalizeKey('Zoé')).toBe(normalizeKey('ZOE'));
  });

  it('ignores hyphens, spaces and apostrophes', () => {
    expect(normalizeKey('Jean-Pierre')).toBe('jeanpierre');
    expect(normalizeKey('jean pierre')).toBe('jeanpierre');
    expect(normalizeKey("N'Golo")).toBe('ngolo');
  });

  it('expands ligatures', () => {
    expect(normalizeKey('Chlœ')).toBe('chloe');
    expect(normalizeKey('Lætitia')).toBe('laetitia');
  });
});

describe('displayName', () => {
  it('capitalises each part of the name', () => {
    expect(displayName('JEAN-PIERRE')).toBe('Jean-Pierre');
    expect(displayName("N'GOLO")).toBe("N'Golo");
    expect(displayName('MARIE CLAIRE')).toBe('Marie Claire');
  });

  it('keeps accents', () => {
    expect(displayName('LÉA')).toBe('Léa');
    expect(displayName('ÉMILE')).toBe('Émile');
  });
});

describe('shardId', () => {
  it('uses the first two letters of the key', () => {
    expect(shardId('camille')).toBe('ca');
  });

  it('pads one-letter keys', () => {
    expect(shardId('y')).toBe('y_');
  });
});
