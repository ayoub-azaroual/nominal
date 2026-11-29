import { describe, expect, it, vi } from 'vitest';
import { createDataClient, createLatestOnly, DataLoadError, STALE } from './data-client';

const jsonResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

describe('createDataClient', () => {
  it('loads a shard from /data/<source>/<id>.json', async () => {
    const fetchFn = vi.fn(async () => jsonResponse([{ name: 'Camille', F: [[1990, 5]] }]));
    const client = createDataClient(fetchFn, '/');
    await expect(client.loadShard('insee-fr', 'ca')).resolves.toEqual([{ name: 'Camille', F: [[1990, 5]] }]);
    expect(fetchFn).toHaveBeenCalledWith('/data/insee-fr/ca.json');
  });

  it('fetches the same shard only once', async () => {
    const fetchFn = vi.fn(async () => jsonResponse([]));
    const client = createDataClient(fetchFn, '/');
    await Promise.all([client.loadShard('insee-fr', 'ca'), client.loadShard('insee-fr', 'ca')]);
    await client.loadShard('insee-fr', 'ca');
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it('throws DataLoadError on a non-ok response', async () => {
    const client = createDataClient(async () => jsonResponse({}, 404), '/');
    await expect(client.loadShard('insee-fr', 'zz')).rejects.toBeInstanceOf(DataLoadError);
  });

  it('throws DataLoadError on a network error, and retries next time', async () => {
    const fetchFn = vi
      .fn<(url: string) => Promise<Response>>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(jsonResponse([]));
    const client = createDataClient(fetchFn, '/');
    await expect(client.loadShard('insee-fr', 'ca')).rejects.toBeInstanceOf(DataLoadError);
    await expect(client.loadShard('insee-fr', 'ca')).resolves.toEqual([]);
  });

  it('loads the source metadata', async () => {
    const meta = { id: 'insee-fr', firstYear: 1900, lastYear: 2025, sourceLabel: '', sourceUrl: '', noteKey: 'note.insee', shards: [] };
    const fetchFn = vi.fn(async () => jsonResponse(meta));
    const client = createDataClient(fetchFn, '/app/');
    await expect(client.loadMeta('insee-fr')).resolves.toEqual(meta);
    expect(fetchFn).toHaveBeenCalledWith('/app/data/insee-fr/meta.json');
  });
});

describe('createLatestOnly', () => {
  it('marks a result that arrives after a newer request as stale', async () => {
    const latest = createLatestOnly<string>();
    let resolveA: (v: string) => void = () => undefined;
    const a = latest(new Promise<string>((r) => { resolveA = r; }));
    const b = latest(Promise.resolve('B'));
    await expect(b).resolves.toBe('B');
    resolveA('A');
    await expect(a).resolves.toBe(STALE);
  });

  it('swallows the error of a stale request', async () => {
    const latest = createLatestOnly<string>();
    let rejectA: (e: Error) => void = () => undefined;
    const a = latest(new Promise<string>((_, reject) => { rejectA = reject; }));
    await latest(Promise.resolve('B'));
    rejectA(new Error('late failure'));
    await expect(a).resolves.toBe(STALE);
  });
});
