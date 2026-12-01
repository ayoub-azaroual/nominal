/* eslint-disable no-console -- CLI script: console output is its interface */
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { unzipSync } from 'fflate';
import type { SourceMeta } from '../../src/lib/types';
import { buildShards } from './build';
import { parseInseeCsv } from './sources/insee-fr';

const ROOT = resolve(import.meta.dirname, '../..');
const RAW_DIR = join(ROOT, 'data-raw');
const ZIP_URL = 'https://www.insee.fr/fr/statistiques/fichier/8595130/prenoms-2025-nat_csv.zip';
const ZIP_PATH = join(RAW_DIR, 'prenoms-2025-nat_csv.zip');
const OUT_DIR = join(ROOT, 'public', 'data', 'insee-fr');
const MAX_SHARD_BYTES = 300 * 1024;

async function downloadIfMissing(): Promise<Uint8Array> {
  if (!existsSync(ZIP_PATH)) {
    console.log(`Downloading ${ZIP_URL}`);
    const res = await fetch(ZIP_URL);
    if (!res.ok) throw new Error(`Download failed: HTTP ${res.status}`);
    await mkdir(RAW_DIR, { recursive: true });
    await writeFile(ZIP_PATH, new Uint8Array(await res.arrayBuffer()));
  }
  return new Uint8Array(await readFile(ZIP_PATH));
}

function decodeCsv(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    console.warn('CSV is not valid UTF-8, falling back to latin1');
    return new TextDecoder('latin1').decode(bytes);
  }
}

function extractCsv(zip: Uint8Array): string {
  const files = unzipSync(zip);
  const csvName = Object.keys(files).find((name) => name.toLowerCase().endsWith('.csv'));
  const bytes = csvName ? files[csvName] : undefined;
  if (!bytes) throw new Error('No CSV found in the INSEE zip');
  return decodeCsv(bytes);
}

async function main(): Promise<void> {
  const csv = extractCsv(await downloadIfMissing());
  const totalRows = csv.split(/\r?\n/).filter((l) => l.trim() !== '').length - 1;
  const records = parseInseeCsv(csv);
  const shards = buildShards(records);

  await rm(OUT_DIR, { recursive: true, force: true });
  await mkdir(OUT_DIR, { recursive: true });

  const sizes = await Promise.all(
    [...shards.entries()].map(async ([id, shard]) => {
      const json = JSON.stringify(shard);
      await writeFile(join(OUT_DIR, `${id}.json`), json);
      return { id, bytes: Buffer.byteLength(json) };
    }),
  );

  const meta: SourceMeta = {
    id: 'insee-fr',
    firstYear: 1900,
    lastYear: 2025,
    sourceLabel: 'INSEE, Fichier des prénoms (édition 2026)',
    sourceUrl: 'https://www.insee.fr/fr/statistiques/8595130',
    noteKey: 'note.insee',
    shards: [...shards.keys()].sort(),
  };
  await writeFile(join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2));

  const biggest = sizes.reduce((a, b) => (b.bytes > a.bytes ? b : a));
  const names = [...shards.values()].reduce((n, s) => n + s.length, 0);
  console.log(`Rows read: ${totalRows}, kept: ${records.length}, excluded: ${totalRows - records.length}`);
  console.log(`Names: ${names}, shards: ${shards.size}`);
  console.log(`Biggest shard: ${biggest.id}.json (${(biggest.bytes / 1024).toFixed(0)} KB)`);
  const tooBig = sizes.filter((s) => s.bytes > MAX_SHARD_BYTES);
  if (tooBig.length > 0) console.warn(`Shards over 300 KB: ${tooBig.map((s) => s.id).join(', ')}`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
