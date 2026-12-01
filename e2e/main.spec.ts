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

test('hovering the chart shows the year and the counts', async ({ page }) => {
  await page.goto('/?prenom=camille&lang=fr');
  await page.locator('svg.chart').hover();
  await expect(page.locator('svg.chart .tooltip-text')).toHaveText(/^\d{4} · Filles .* · Garçons /);
});
