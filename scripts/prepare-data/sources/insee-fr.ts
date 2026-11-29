import type { RawRecord, Sex } from '../../../src/lib/types';

const REQUIRED = ['sexe', 'prenom', 'periode', 'valeur'] as const;
type Column = (typeof REQUIRED)[number];

const SEX_CODES: Readonly<Record<string, Sex>> = { '1': 'M', '2': 'F' };

function detectSeparator(header: string): string {
  return header.includes(';') ? ';' : ',';
}

function columnIndexes(header: string[]): Record<Column, number> {
  const lower = header.map((h) => h.trim().toLowerCase());
  const entries = REQUIRED.map((col) => {
    const index = lower.indexOf(col);
    if (index === -1) throw new Error(`INSEE CSV: missing column "${col}" (header: ${header.join(',')})`);
    return [col, index] as const;
  });
  return Object.fromEntries(entries) as Record<Column, number>;
}

function parseRow(cells: string[], idx: Record<Column, number>): RawRecord | null {
  const sex = SEX_CODES[cells[idx.sexe]?.trim() ?? ''];
  const name = cells[idx.prenom]?.trim() ?? '';
  const period = cells[idx.periode]?.trim() ?? '';
  const value = cells[idx.valeur]?.trim() ?? '';
  if (!sex || name === '' || name.startsWith('_')) return null;
  if (!/^\d{4}$/.test(period) || !/^\d+$/.test(value)) return null;
  const count = Number(value);
  if (count <= 0) return null;
  return { name, sex, year: Number(period), count };
}

/** Adapter for the INSEE national names file ("Fichier des prénoms", 2026 edition). */
export function parseInseeCsv(csv: string): RawRecord[] {
  const lines = csv.split(/\r?\n/).filter((line) => line.trim() !== '');
  const [header, ...rows] = lines;
  if (header === undefined) return [];
  const sep = detectSeparator(header);
  const idx = columnIndexes(header.split(sep));
  return rows.flatMap((line) => {
    const record = parseRow(line.split(sep), idx);
    return record ? [record] : [];
  });
}
