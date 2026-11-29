import { describe, expect, it } from 'vitest';
import { buildSearch, readUrlState } from './url-state';

describe('readUrlState', () => {
  it('decodes the name and the language', () => {
    expect(readUrlState('?prenom=l%C3%A9a&lang=en')).toEqual({ name: 'léa', lang: 'en' });
  });

  it('ignores an unsupported language', () => {
    expect(readUrlState('?lang=de').lang).toBeNull();
  });

  it('treats an empty or blank name as no name', () => {
    expect(readUrlState('?prenom=').name).toBeNull();
    expect(readUrlState('?prenom=%20%20').name).toBeNull();
    expect(readUrlState('').name).toBeNull();
  });

  it('returns markup untouched (rendering is what escapes it)', () => {
    expect(readUrlState('?prenom=%3Cimg%3E').name).toBe('<img>');
  });
});

describe('buildSearch', () => {
  it('writes the exact spelling in lowercase', () => {
    expect(buildSearch({ name: 'Jean-Pierre', lang: 'fr' })).toBe('?prenom=jean-pierre&lang=fr');
  });

  it('round-trips accents and spaces', () => {
    const search = buildSearch({ name: 'Marie Léa', lang: 'en' });
    expect(readUrlState(search)).toEqual({ name: 'marie léa', lang: 'en' });
  });

  it('omits the name when there is none', () => {
    expect(buildSearch({ name: null, lang: 'en' })).toBe('?lang=en');
  });
});
