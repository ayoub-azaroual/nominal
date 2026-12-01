import { expect, test, type Page } from '@playwright/test';

const lines = (page: Page) => page.locator('svg.chart path.line');
const totalToggle = (page: Page) => page.getByTestId('total-toggle');
const searchBox = (page: Page) => page.getByRole('combobox');

async function pick(page: Page, typed: string, option: string): Promise<void> {
  await searchBox(page).fill(typed);
  await page.getByRole('option', { name: option, exact: true }).click();
}

test('opens a name straight from its link', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await expect(page.getByTestId('name')).toHaveText('Camille');
  await expect(lines(page)).toHaveCount(2);
  await expect(totalToggle(page)).toBeVisible();
  await expect(page.getByTestId('headline')).toHaveText(/^Le prénom Camille /);
  await expect(page.getByTestId('note')).toHaveText(/^Les années absentes/);
  await expect(page).toHaveTitle(/Camille/);
});

test('searching and picking a single-sex name shows one blue line and no Total', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await pick(page, 'anth', 'Anthony');
  await expect(page).toHaveURL(/prenom=anthony/);
  await expect(page.getByTestId('name')).toHaveText('Anthony');
  await expect(lines(page)).toHaveCount(1);
  await expect(lines(page).first()).toHaveAttribute('stroke', '#4a8cf0');
  await expect(totalToggle(page)).toBeHidden();
});

test('a girls-only name gets one pink line', async ({ page }) => {
  await page.goto('/?prenom=pauline&lang=fr');
  await expect(lines(page)).toHaveCount(1);
  await expect(lines(page).first()).toHaveAttribute('stroke', '#e8558f');
});

test('suggestions work with the keyboard', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await searchBox(page).fill('jean pi');
  await expect(searchBox(page)).toHaveAttribute('aria-expanded', 'true');
  await searchBox(page).press('ArrowDown');
  await searchBox(page).press('Enter');
  await expect(page.getByTestId('name')).toHaveText('Jean-Pierre');
});

test('tapping a suggestion works even when iOS blurs the input before the click', async ({ page }) => {
  // iOS Safari ignores preventDefault() when moving focus: a tap blurs the input, then clicks
  // whatever is under the finger at that moment (WebKit bug 312692). Replay that exact order.
  await page.goto('/?prenom=camille&lang=fr');
  await searchBox(page).fill('anth');
  const option = page.getByRole('option', { name: 'Anthony', exact: true });
  await option.waitFor();
  await option.evaluate((li) => {
    const box = li.getBoundingClientRect();
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    li.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerType: 'touch' }));
    (document.activeElement as HTMLElement | null)?.blur();
    (document.elementFromPoint(x, y) as HTMLElement | null)?.click();
  });
  await expect(page.getByTestId('name')).toHaveText('Anthony');
  await expect(searchBox(page)).toHaveValue('Anthony');
  await expect(page).toHaveURL(/prenom=anthony/);
});

test('the suggestions close when tapping outside the search box or tabbing away', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await searchBox(page).fill('anth');
  await expect(page.getByRole('listbox')).toBeVisible();
  await page.locator('.tagline').click();
  await expect(page.getByRole('listbox')).toBeHidden();

  await searchBox(page).fill('pau');
  await expect(page.getByRole('listbox')).toBeVisible();
  await searchBox(page).press('Tab');
  await expect(page.getByRole('listbox')).toBeHidden();
});

test('the Total toggle merges the lines, and a new name goes back to two lines', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await totalToggle(page).click();
  await expect(lines(page)).toHaveCount(1);
  await expect(lines(page).first()).toHaveAttribute('stroke', '#16161d');
  await pick(page, 'domin', 'Dominique');
  await expect(lines(page)).toHaveCount(2);
  await expect(totalToggle(page)).toHaveAttribute('aria-pressed', 'false');
});

test('an unknown name shows a friendly message', async ({ page }) => {
  await page.goto('/?prenom=zzzzqx&lang=fr');
  await expect(page.getByTestId('message')).toContainText('zzzzqx');
  await expect(page.getByTestId('message')).toContainText('trop rare');
});

test('markup in the link is shown as text, never injected', async ({ page }) => {
  await page.goto('/?prenom=%3Cimg%20src%3Dx%3E&lang=fr');
  await expect(page.getByTestId('message')).toContainText('<img src=x>');
  await expect(page.locator('img')).toHaveCount(0);
});

test('spelling variants in the link open the right name', async ({ page }) => {
  await page.goto('/?prenom=jean%20pierre&lang=fr');
  await expect(page.getByTestId('name')).toHaveText('Jean-Pierre');
  await page.goto('/?prenom=l%C3%A9a&lang=fr');
  await expect(page.getByTestId('name')).toHaveText('Léa');
  await page.goto('/?prenom=lea&lang=fr');
  await expect(page.getByTestId('name')).toHaveText('Lea');
});

test('English, then switching to French without reloading', async ({ page }) => {
  await page.goto('/?lang=en&prenom=camille');
  await expect(page.locator('svg.chart')).toContainText('Girls');
  await expect(page.getByText('peak year')).toBeVisible();
  await page.evaluate(() => Object.assign(window, { __sameDocument: true }));
  await page.getByRole('button', { name: 'FR' }).click();
  await expect(page).toHaveURL(/lang=fr/);
  await expect(page.locator('svg.chart')).toContainText('Filles');
  expect(await page.evaluate(() => (window as unknown as { __sameDocument?: boolean }).__sameDocument)).toBe(true);
});

test('an unsupported language falls back to the browser language', async ({ page }) => {
  await page.goto('/?lang=de&prenom=camille');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});

test('a data loading error shows a message', async ({ page }) => {
  await page.route('**/data/insee-fr/ca.json', (route) => route.fulfill({ status: 404, body: 'not found' }));
  await page.goto('/?prenom=camille&lang=fr');
  await expect(page.getByTestId('message')).toContainText('Impossible de charger les données');
});

test('the home page shows a featured name without changing the link', async ({ page }) => {
  await page.goto('/');
  await expect(lines(page).first()).toBeVisible();
  await expect(page.getByTestId('name')).not.toBeEmpty();
  expect(new URL(page.url()).searchParams.has('prenom')).toBe(false);
});

test('the back button returns to the previous name', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await pick(page, 'anth', 'Anthony');
  await expect(page.getByTestId('name')).toHaveText('Anthony');
  await page.goBack();
  await expect(page.getByTestId('name')).toHaveText('Camille');
});

function pngSize(bytes: Buffer): { width: number; height: number } {
  // PNG signature (8 bytes), IHDR length + type (8 bytes), then width and height as big-endian uint32.
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

test('the share button downloads a 1200×675 card when the native share sheet is not used', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));
  await page.goto('/?prenom=camille&lang=fr');
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Partager la carte' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('nominal-camille.png');
  const path = await download.path();
  const { readFileSync } = await import('node:fs');
  expect(pngSize(readFileSync(path))).toEqual({ width: 1200, height: 675 });
});

test('on a touch device that can share files, the card goes to the native share sheet', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'native sharing is for touch devices');
  await page.addInitScript(() => {
    const calls: Array<{ name: string; text: string }> = [];
    Object.assign(window, { __shareCalls: calls });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', {
      value: async (data: { files: File[]; text: string }) => {
        calls.push({ name: data.files[0]?.name ?? '', text: data.text });
      },
    });
  });
  await page.goto('/?prenom=jean-pierre&lang=fr');
  await page.getByRole('button', { name: 'Partager la carte' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __shareCalls: unknown[] }).__shareCalls))
    .toEqual([{ name: 'nominal-jean-pierre.png', text: expect.stringContaining('Jean-Pierre') }]);
});

test('a slow earlier load never replaces a name picked meanwhile', async ({ page }) => {
  await page.route('**/data/insee-fr/ca.json', async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goto('/?prenom=camille&lang=fr');
  await pick(page, 'anth', 'Anthony');
  await expect(page.getByTestId('name')).toHaveText('Anthony');
  await page.waitForTimeout(2000);
  await expect(page.getByTestId('name')).toHaveText('Anthony');
});

test('clearing the box closes the suggestions even if a slow answer arrives later', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await page.route('**/data/insee-fr/ma.json', async (route) => {
    await new Promise((r) => setTimeout(r, 1000));
    await route.continue();
  });
  await searchBox(page).fill('ma');
  await searchBox(page).fill('');
  await page.waitForTimeout(1500);
  await expect(page.getByRole('listbox')).toBeHidden();
});

test('chart text stays readable on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone-sized check');
  await page.goto('/?prenom=camille&lang=fr');
  const label = await page.locator('svg.chart text.series-label').first().boundingBox();
  const tick = await page.locator('svg.chart text.tick').first().boundingBox();
  expect(label?.height ?? 0).toBeGreaterThanOrEqual(13);
  expect(tick?.height ?? 0).toBeGreaterThanOrEqual(11);
});

test('the shared text links back to the name', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'native sharing is for touch devices');
  await page.addInitScript(() => {
    const calls: string[] = [];
    Object.assign(window, { __shareTexts: calls });
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', { value: async (data: { text: string }) => { calls.push(data.text); } });
  });
  await page.goto('/?prenom=camille&lang=fr');
  await page.getByRole('button', { name: 'Partager la carte' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __shareTexts: string[] }).__shareTexts[0] ?? ''))
    .toMatch(/https?:\/\/[^ ]+\?prenom=camille/);
});

test('hovering the chart shows the year and the counts', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await page.locator('svg.chart').hover();
  await expect(page.locator('svg.chart .tooltip-text')).toHaveText(/^\d{4} · Filles .* · Garçons /);
});
