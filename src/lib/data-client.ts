import type { Shard, SourceMeta } from './types';

export class DataLoadError extends Error {
  constructor(
    readonly url: string,
    cause: unknown,
  ) {
    super(`Could not load ${url}`, { cause });
    this.name = 'DataLoadError';
  }
}

export type FetchFn = (url: string) => Promise<Response>;

export interface DataClient {
  loadMeta(source: string): Promise<SourceMeta>;
  loadShard(source: string, id: string): Promise<Shard>;
}

/** Loads the static data files, caching each one in memory. Failed loads are not cached. */
export function createDataClient(fetchFn: FetchFn, baseUrl: string): DataClient {
  const cache = new Map<string, Promise<unknown>>();

  const getJson = <T>(path: string): Promise<T> => {
    const url = `${baseUrl}data/${path}`;
    const cached = cache.get(url);
    if (cached) return cached as Promise<T>;
    const pending = fetchFn(url)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as T;
      })
      .catch((err: unknown) => {
        cache.delete(url);
        throw new DataLoadError(url, err);
      });
    cache.set(url, pending);
    return pending;
  };

  return {
    loadMeta: (source) => getJson<SourceMeta>(`${source}/meta.json`),
    loadShard: (source, id) => getJson<Shard>(`${source}/${id}.json`),
  };
}

export const STALE: unique symbol = Symbol('stale');

/** Wraps promises so that only the most recently started one delivers its value; older ones give STALE. */
export function createLatestOnly<T>(): (p: Promise<T>) => Promise<T | typeof STALE> {
  let latest = 0;
  return async (p) => {
    const ticket = ++latest;
    try {
      const value = await p;
      return ticket === latest ? value : STALE;
    } catch (err) {
      if (ticket !== latest) return STALE;
      throw err;
    }
  };
}
