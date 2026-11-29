const LIGATURES: ReadonlyArray<readonly [RegExp, string]> = [
  [/œ/g, 'oe'],
  [/æ/g, 'ae'],
];

/** Search key: no accents, no case, letters a–z only ("Jean-Pierre" → "jeanpierre"). */
export function normalizeKey(name: string): string {
  const lower = name.toLowerCase();
  const expanded = LIGATURES.reduce((acc, [pattern, repl]) => acc.replace(pattern, repl), lower);
  return expanded
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z]/g, '');
}

/** Display form: each part capitalised, accents kept ("JEAN-PIERRE" → "Jean-Pierre"). */
export function displayName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/(^|[-\s'’])(\p{L})/gu, (_match, sep: string, letter: string) => sep + letter.toUpperCase());
}

/** Data file id for a search key: its first two letters, padded with "_". */
export function shardId(key: string): string {
  return key.slice(0, 2).padEnd(2, '_');
}
