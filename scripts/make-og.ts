/* eslint-disable no-console -- CLI script */
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = resolve(import.meta.dirname, '..');
const SOURCE = pathToFileURL(resolve(ROOT, 'scripts', 'og.html')).href;
const OUT = resolve(ROOT, 'public', 'og-image.png');

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(SOURCE);
  await page.screenshot({ path: OUT });
  console.log(`Wrote ${OUT}`);
} finally {
  await browser.close();
}
