import { displayName, normalizeKey, shardId } from '../../src/lib/normalize';
import type { NameEntry, RawRecord, Sex, Shard, YearCount } from '../../src/lib/types';

type YearMap = Map<number, number>;
type Draft = { name: string; F?: YearMap; M?: YearMap };

function toSortedPairs(map: YearMap): YearCount[] {
  return [...map.entries()].sort((a, b) => a[0] - b[0]);
}

function finalize(draft: Draft): NameEntry {
  const sexes: Sex[] = ['F', 'M'];
  return sexes.reduce<NameEntry>((entry, sex) => {
    const years = draft[sex];
    return years ? { ...entry, [sex]: toSortedPairs(years) } : entry;
  }, { name: draft.name });
}

/** Source-independent step: group records by exact display name, then split into shards by search key. */
export function buildShards(records: readonly RawRecord[]): Map<string, Shard> {
  const drafts = new Map<string, Draft>();
  for (const r of records) {
    const name = displayName(r.name);
    const draft = drafts.get(name) ?? { name };
    const years = draft[r.sex] ?? new Map<number, number>();
    years.set(r.year, (years.get(r.year) ?? 0) + r.count);
    drafts.set(name, { ...draft, [r.sex]: years });
  }

  const shards = new Map<string, Shard>();
  const sorted = [...drafts.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  for (const draft of sorted) {
    const key = normalizeKey(draft.name);
    if (key === '') continue;
    const id = shardId(key);
    shards.set(id, [...(shards.get(id) ?? []), finalize(draft)]);
  }
  return shards;
}
