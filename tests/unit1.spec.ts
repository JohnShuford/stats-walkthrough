import { test, expect, type Page } from '@playwright/test';

const PAGE = '/units/01-eda.html';
const DEFAULT = '-3, 2, 15, 18, 21, -12, 102, -17';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(PAGE);
  await expect(page.locator('[data-stat="mean"] .sw-value')).toHaveText('15.75');
  return errors;
}
const editor = (page: Page) => page.locator('.sw-editor input');
const tile = (page: Page, stat: string) => page.locator(`[data-stat="${stat}"] .sw-value`);
const tab = (page: Page, label: string) => page.locator('.sw-tabs label', { hasText: label });

test.describe('data and summary statistics', () => {
  test('default tiles', async ({ page }) => {
    await open(page);
    await expect(tile(page, 'median')).toHaveText('8.5');
    await expect(tile(page, 'sd')).toHaveText('37.5224');
  });

  test('removing the outlier moves the mean more than the median', async ({ page }) => {
    await open(page);
    await editor(page).fill('-3, 2, 15, 18, 21, -12, -17');
    await expect(tile(page, 'mean')).toHaveText('3.4286');
    await expect(tile(page, 'median')).toHaveText('2');
  });

  test('junk tokens are named, not fatal', async ({ page }) => {
    const errors = await open(page);
    await editor(page).fill('4, abc, 6');
    await expect(page.locator('.sw-status')).toContainText('abc');
    await expect(tile(page, 'mean')).toHaveText('5');
    await expect(page.locator('.observablehq--error')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('fewer than 2 numbers', async ({ page }) => {
    const errors = await open(page);
    await editor(page).fill('5');
    await expect(page.locator('.sw-status.sw-warn')).toBeVisible();
    await tab(page, 'Sample variance').click();
    await expect(page.locator('.sw-panel .sw-result')).toContainText('at least 2');
    await expect(page.locator('.observablehq--error')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('each tab shows its panel', async ({ page }) => {
    await open(page);
    const expected: [string, string][] = [['Mean', '15.75'], ['Median', '8.5'], ['Sample variance', '1407.9286'], ['Standard deviation', '37.5224']];
    for (const [label, value] of expected) {
      await tab(page, label).click();
      await expect(page.locator('.sw-panel h3')).toHaveText(label);
      await expect(page.locator('.sw-panel .sw-result')).toContainText(value);
    }
  });

  test('tabs work from the keyboard', async ({ page }) => {
    await open(page);
    await page.locator('.sw-tabs input:checked').focus();
    await page.keyboard.press('ArrowDown');
    await expect(page.locator('.sw-panel h3')).toHaveText('Median');
  });

  test('variance worked steps', async ({ page }) => {
    await open(page);
    await tab(page, 'Sample variance').click();
    await page.locator('.sw-panel details').first().locator('summary').click();
    await expect(page.locator('.sw-devtable tbody tr')).toHaveCount(8);
    const panel = page.locator('.sw-panel details').first();
    await expect(panel).toContainText('9855.5');
    await expect(panel).toContainText('1407.9286');
  });

  test('long dataset stays inside the card', async ({ page }) => {
    await open(page);
    const thirty = Array.from({ length: 30 }, (_, i) => (i * 37) % 101 - 40).join(', ');
    await editor(page).fill(thirty);
    await page.locator('.sw-panel details').first().locator('summary').click();
    const overflow = await page.locator('.sw-card').evaluate((card) => card.scrollWidth - card.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test('copy puts the snippet on the clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await open(page);
    await page.locator('.sw-code-bar .sw-copy').click();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toBe(await page.locator('.sw-code pre code').textContent());
    expect(clip).toContain(`c(${DEFAULT})`);
  });
});

test.describe('box plot', () => {
  const label = (page: Page, part: string) => page.locator(`.sw-boxplot [data-part="${part}"]`);
  const dialog = (page: Page) => page.locator('dialog.sw-dialog');

  test('box plot parts are labeled with values', async ({ page }) => {
    await open(page);
    await expect(label(page, 'q1')).toContainText('-5.25');
    await expect(label(page, 'median')).toContainText('8.5');
    await expect(label(page, 'q3')).toContainText('18.75');
    await expect(page.locator('.sw-boxplot .sw-outlier')).toHaveCount(1);
  });

  test('each part opens its dialog', async ({ page }) => {
    await open(page);
    const titles: Record<string, string> = {
      q1: 'Q1, the first quartile', median: 'Median (Q2)', q3: 'Q3, the third quartile', iqr: 'interquartile range',
      lower_fence: 'Lower outlier fence', upper_fence: 'Upper outlier fence', whiskers: 'Whiskers', outliers: 'Outliers',
    };
    for (const [part, title] of Object.entries(titles)) {
      await label(page, part).click();
      await expect(dialog(page)).toBeVisible();
      await expect(dialog(page).locator('h3')).toContainText(title);
      if (part === 'q1') { await expect(dialog(page)).toContainText('2.75'); await expect(dialog(page)).toContainText('-5.25'); }
      if (part === 'lower_fence') await expect(dialog(page)).toContainText('-41.25');
      if (part === 'upper_fence') await expect(dialog(page)).toContainText('54.75');
      await page.keyboard.press('Escape');
      await expect(dialog(page)).toBeHidden();
    }
  });

  test('the box itself opens the IQR dialog', async ({ page }) => {
    await open(page);
    await page.locator('.sw-boxplot rect.sw-box').click();
    await expect(dialog(page).locator('h3')).toContainText('interquartile range');
    await expect(dialog(page)).toContainText('24');
  });

  test('dialog from keyboard returns focus', async ({ page }) => {
    await open(page);
    await label(page, 'q3').focus();
    await page.keyboard.press('Enter');
    await expect(dialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog(page)).toBeHidden();
    await expect(label(page, 'q3')).toBeFocused();
  });

  test('no outliers', async ({ page }) => {
    await open(page);
    await editor(page).fill('-3, 2, 15, 18, 21, -12, -17');
    await expect(page.locator('.sw-boxplot .sw-outlier')).toHaveCount(0);
    await expect(label(page, 'outliers')).toHaveCount(0);
  });

  test('fewer than 2 numbers shows a message instead', async ({ page }) => {
    await open(page);
    await editor(page).fill('5');
    await expect(page.locator('.sw-boxplot svg')).toHaveCount(0);
    await expect(page.locator('.sw-boxplot')).toContainText('at least 2');
  });
});

test.describe('sampling scene', () => {
  const scene = (page: Page) => page.locator('.sw-scene');
  async function run(page: Page, method: string) {
    await scene(page).locator(`button[data-method="${method}"]`).click();
    await expect(scene(page)).toHaveAttribute('data-done', method, { timeout: 20000 });
  }
  const selected = (page: Page) => scene(page).locator('g.sw-person.sw-selected');

  test.beforeEach(async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await open(page);
  });

  test('each method selects the right number', async ({ page }) => {
    for (const [m, count] of [['census', 48], ['simple_random', 8], ['systematic', 8], ['stratified', 8], ['cluster', 8], ['convenience', 8]] as const) {
      await run(page, m);
      await expect(selected(page), m).toHaveCount(count);
    }
  });

  test('stratified takes 5 day and 3 night', async ({ page }) => {
    await run(page, 'stratified');
    await expect(scene(page).locator('g.sw-person.sw-selected[data-group="day"]')).toHaveCount(5);
    await expect(scene(page).locator('g.sw-person.sw-selected[data-group="night"]')).toHaveCount(3);
  });

  test('systematic takes every 6th in name order', async ({ page }) => {
    await run(page, 'systematic');
    const pos = (await selected(page).evaluateAll((els) => els.map((e) => Number(e.getAttribute('data-pos'))))).sort((a, b) => a - b);
    expect(pos).toHaveLength(8);
    expect(pos[0]).toBeGreaterThanOrEqual(1);
    expect(pos[0]).toBeLessThanOrEqual(6);
    for (let i = 1; i < pos.length; i++) expect(pos[i] - pos[i - 1]).toBe(6);
  });

  test('cluster takes exactly two whole tables', async ({ page }) => {
    await run(page, 'cluster');
    const tables = await selected(page).evaluateAll((els) => els.map((e) => e.getAttribute('data-table')));
    const counts = tables.reduce((m: Record<string, number>, t) => ({ ...m, [t!]: (m[t!] ?? 0) + 1 }), {});
    expect(Object.values(counts)).toEqual([4, 4]);
  });

  test('convenience caption reports the day-shift count', async ({ page }) => {
    await run(page, 'convenience');
    const day = await scene(page).locator('g.sw-person.sw-selected[data-group="day"]').count();
    await expect(scene(page).locator('.sw-caption')).toContainText(`${day} of 8`);
  });

  test('buttons work from the keyboard', async ({ page }) => {
    await scene(page).locator('button[data-method="stratified"]').focus();
    await page.keyboard.press('Enter');
    await expect(scene(page)).toHaveAttribute('data-done', 'stratified', { timeout: 20000 });
  });
});

test('switching methods mid-run', async ({ page }) => {
  await open(page);
  const scene = page.locator('.sw-scene');
  await scene.locator('button[data-method="cluster"]').click();
  await scene.locator('button[data-method="census"]').click();
  await expect(scene).toHaveAttribute('data-done', 'census', { timeout: 30000 });
  await expect(scene.locator('g.sw-person.sw-selected')).toHaveCount(48);
  await expect(scene.locator('rect.sw-table.sw-picked')).toHaveCount(0);
});

// Keys a single tour can't always reach: the convenience caption picks "biased" or "fair" at random.
const CONDITIONAL_KEYS = new Set(['sampling.methods.convenience.fair']);

test('every text key is used and none are missing', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const missing: string[] = [];
  page.on('console', (m) => { if (m.text().includes('missing text')) missing.push(m.text()); });
  page.on('pageerror', (e) => { if (e.message.includes('missing text')) missing.push(e.message); });
  await open(page);
  // Summary card: every tab, its math, its deeper text, and Copy.
  for (const label of ['Mean', 'Median', 'Sample variance', 'Standard deviation']) {
    await tab(page, label).click();
    for (const d of await page.locator('.sw-panel details').all()) await d.locator('summary').click();
  }
  await page.locator('.sw-code-bar .sw-copy').click();
  // Box plot: every part.
  for (const part of ['q1', 'median', 'q3', 'iqr', 'lower_fence', 'upper_fence', 'whiskers', 'outliers']) {
    await page.locator(`.sw-boxplot [data-part="${part}"]`).click();
    await page.keyboard.press('Escape');
  }
  // Sampling: every method.
  for (const m of ['census', 'simple_random', 'systematic', 'stratified', 'cluster', 'convenience']) {
    await page.locator(`.sw-scene button[data-method="${m}"]`).click();
    await expect(page.locator('.sw-scene')).toHaveAttribute('data-done', m, { timeout: 20000 });
  }
  // Editor messages: one number, junk, too few.
  await editor(page).fill('5, abc');
  await expect(page.locator('.sw-status')).toContainText('abc');
  const { keys, used } = await page.evaluate(() => ({ keys: (window as any).__swText.keys(), used: (window as any).__swText.used() }));
  const unused = keys.filter((k: string) => !used.includes(k) && !CONDITIONAL_KEYS.has(k));
  expect(unused).toEqual([]);
  expect(missing).toEqual([]);
});

test('no horizontal scroll at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
