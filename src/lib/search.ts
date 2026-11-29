import { normalizeKey } from './normalize';
import type { NameEntry, Shard } from './types';

const MIN_QUERY_LENGTH = 2;

const sumPairs = (pairs: NameEntry['F']): number => (pairs ?? []).reduce((n, [, c]) => n + c, 0);

export function totalBirths(entry: NameEntry): number {
  return sumPairs(entry.F) + sumPairs(entry.M);
}

const byBirthsDesc = (a: NameEntry, b: NameEntry): number => totalBirths(b) - totalBirths(a);

/** Names of the shard starting with the query (accents, case, hyphens ignored), most given first. */
export function suggest(shard: Shard, query: string, limit = 8): NameEntry[] {
  const key = normalizeKey(query);
  if (key.length < MIN_QUERY_LENGTH) return [];
  return shard
    .filter((e) => normalizeKey(e.name).startsWith(key))
    .sort(byBirthsDesc)
    .slice(0, limit);
}

/** Exact spelling first (case-insensitive), else the most given name with the same search key. */
export function resolveName(shard: Shard, query: string): NameEntry | null {
  const wanted = query.trim().toLowerCase();
  if (wanted === '') return null;
  const exact = shard.find((e) => e.name.toLowerCase() === wanted);
  if (exact) return exact;
  const key = normalizeKey(query);
  const variants = shard.filter((e) => normalizeKey(e.name) === key).sort(byBirthsDesc);
  return variants[0] ?? null;
}
