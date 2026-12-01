import { describe, expect, it } from 'vitest';
import { en } from './en';
import { fr } from './fr';
import { detectLang, formatNumber, headlineText, t } from './i18n';

describe('dictionaries', () => {
  it('have exactly the same keys', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
  });

  it('carry the exact data note', () => {
    expect(t('fr', 'note.insee')).toBe(
      "Les années absentes des données de l'INSEE (prénom trop rare cette année-là) sont affichées à 0. Effectifs arrondis à 5 près par l'INSEE.",
    );
    expect(t('en', 'note.insee')).toBe(
      'Years missing from the INSEE data (name too rare that year) are shown as 0. Counts rounded to the nearest 5 by INSEE.',
    );
  });
});

describe('t', () => {
  it('fills parameters', () => {
    expect(t('en', 'error.notFound', { query: 'Zzz' })).toContain('Zzz');
  });
});

describe('headlineText', () => {
  it('writes the switch sentence', () => {
    const flip = { kind: 'flip', from: 'M', to: 'F', decade: 1970 } as const;
    expect(headlineText('fr', 'Camille', flip)).toBe('Le prénom Camille est passé du bleu au rose dans les années 1970.');
    expect(headlineText('en', 'Camille', flip)).toBe('Camille went from blue to pink in the 1970s.');
  });

  it('writes the other sentences', () => {
    expect(headlineText('fr', 'Louise', { kind: 'comeback', decade: 2000 })).toBe(
      'Le prénom Louise revient à la mode depuis les années 2000.',
    );
    expect(headlineText('en', 'Louise', { kind: 'comeback', decade: 2000 })).toBe(
      'Louise has been making a comeback since the 2000s.',
    );
    expect(headlineText('fr', 'Kylian', { kind: 'recent', decade: 2000 })).toBe('Le prénom Kylian est apparu dans les années 2000.');
    expect(headlineText('en', 'Kylian', { kind: 'recent', decade: 2000 })).toBe('Kylian first appeared in the 2000s.');
    expect(headlineText('fr', 'Marie', { kind: 'peak', year: 1900 })).toBe('Le prénom Marie a connu son pic en 1900.');
    expect(headlineText('en', 'Marie', { kind: 'peak', year: 1900 })).toBe('Marie peaked in 1900.');
  });
});

describe('detectLang', () => {
  it('picks the first supported browser language', () => {
    expect(detectLang(['fr-FR'])).toBe('fr');
    expect(detectLang(['de', 'en'])).toBe('en');
    expect(detectLang(['de', 'fr-CA', 'en'])).toBe('fr');
  });

  it('defaults to English', () => {
    expect(detectLang([])).toBe('en');
    expect(detectLang(['de'])).toBe('en');
  });
});

describe('formatNumber', () => {
  it('follows the language', () => {
    expect(formatNumber('fr', 9300)).toBe('9 300');
    expect(formatNumber('en', 9300)).toBe('9,300');
  });
});
