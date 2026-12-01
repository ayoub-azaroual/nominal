import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FEATURED_NAMES, SOURCE_ID } from './config';
import { normalizeKey, shardId } from './lib/normalize';
import type { Shard } from './lib/types';

const DATA_DIR = join(import.meta.dirname, '..', 'public', 'data', SOURCE_ID);

describe('FEATURED_NAMES', () => {
  it.each(FEATURED_NAMES)('%s exists in the published data with that exact spelling', (name) => {
    const shard = JSON.parse(readFileSync(join(DATA_DIR, `${shardId(normalizeKey(name))}.json`), 'utf8')) as Shard;
    expect(shard.some((e) => e.name === name)).toBe(true);
  });
});
