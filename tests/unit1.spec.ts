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
