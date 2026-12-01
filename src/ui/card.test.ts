import { describe, expect, it } from 'vitest';
import { cardFileName, wrapText } from './card';

describe('cardFileName', () => {
  it('builds a plain file name from the first name', () => {
    expect(cardFileName('Camille')).toBe('nominal-camille.png');
    expect(cardFileName('Jean-Pierre')).toBe('nominal-jean-pierre.png');
    expect(cardFileName('Léa')).toBe('nominal-lea.png');
    expect(cardFileName("N'Golo")).toBe('nominal-n-golo.png');
    expect(cardFileName('Marie Claire')).toBe('nominal-marie-claire.png');
  });
});

describe('wrapText', () => {
  const measure = (s: string): number => s.length * 10;

  it('breaks lines between words to fit the width', () => {
    expect(wrapText(measure, 'aaa bbb ccc ddd', 75, 3)).toEqual(['aaa bbb', 'ccc ddd']);
  });

  it('caps the number of lines with an ellipsis', () => {
    expect(wrapText(measure, 'aaa bbb ccc ddd eee', 35, 2)).toEqual(['aaa', 'bbb…']);
  });

  it('keeps a single long word on its own line', () => {
    expect(wrapText(measure, 'aaaaaaaaaa', 30, 2)).toEqual(['aaaaaaaaaa']);
  });
});
