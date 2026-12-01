import { describe, expect, it } from 'vitest';
import { parseInseeCsv } from './insee-fr';

describe('parseInseeCsv', () => {
  it('reads the real 2026 header (lowercase, ";" separated, CRLF)', () => {
    const csv = 'sexe;prenom;periode;valeur;rang\r\n1;GABRIEL;2025;4625;1\r\n2;LOUISE;2025;3000;1\r\n';
    expect(parseInseeCsv(csv)).toEqual([
      { name: 'GABRIEL', sex: 'M', year: 2025, count: 4625 },
      { name: 'LOUISE', sex: 'F', year: 2025, count: 3000 },
    ]);
  });

  it('detects "," and finds columns by name in any order', () => {
    const csv = 'VALEUR,PERIODE,PRENOM,SEXE\n10,1950,MARIE,2\n';
    expect(parseInseeCsv(csv)).toEqual([{ name: 'MARIE', sex: 'F', year: 1950, count: 10 }]);
  });

  it('excludes aggregate rows, unknown years and empty or invalid counts', () => {
    const csv = [
      'sexe;prenom;periode;valeur',
      '1;_PRENOMS_RARES;1950;400',
      '1;PAUL;XXXX;50',
      '1;PAUL;1950;0',
      '1;PAUL;1950;abc',
      '3;PAUL;1950;10',
      '1;PAUL;1951;10',
    ].join('\n');
    expect(parseInseeCsv(csv)).toEqual([{ name: 'PAUL', sex: 'M', year: 1951, count: 10 }]);
  });

  it('fails loudly when a required column is missing', () => {
    expect(() => parseInseeCsv('sexe;prenom;valeur\n1;PAUL;10\n')).toThrow(/periode/i);
  });
});
