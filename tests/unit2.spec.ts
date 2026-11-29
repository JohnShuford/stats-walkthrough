import { test, expect, type Page } from '@playwright/test';

const PAGE = '/units/02-probability.html';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(PAGE);
  await expect(page.locator('.sw-casino')).toBeVisible();
  return errors;
}
const table = (page: Page) => page.locator('.sw-casino');
const tally = (page: Page, k: string) => table(page).locator(`[data-tally="${k}"]`);

test.describe('casino table', () => {
  test('defaults: one die, A even, B greater than 3', async ({ page }) => {
    await open(page);
    await expect(table(page).locator('button[data-game="die"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(table(page).locator('select[data-event="A"]')).toHaveValue('even');
    await expect(table(page).locator('select[data-event="B"]')).toHaveValue('gt3');
    await expect(tally(page, 'A')).toContainText('50%');
    await expect(tally(page, 'AB')).toContainText('33.3%');
  });

  test('roll 100 records 100 outcomes', async ({ page }) => {
    await open(page);
    await table(page).locator('button[data-roll="100"]').click();
    await expect(tally(page, 'rolls')).toContainText('100');
    const counts = await table(page).locator('.sw-roll-log').getAttribute('data-counts');
    const byFace = JSON.parse(counts!);
    expect(Object.values(byFace).reduce((a: number, b) => a + (b as number), 0)).toBe(100);
  });

  test('switching games resets the tally', async ({ page }) => {
    await open(page);
    await table(page).locator('button[data-roll="10"]').click();
    await expect(tally(page, 'rolls')).toContainText('10');
    await table(page).locator('button[data-game="twoDice"]').click();
    await expect(tally(page, 'rolls')).toContainText('0');
    await expect(table(page).locator('select[data-event="A"]')).toHaveValue('sum7');
  });

  test('build your own event from faces', async ({ page }) => {
    await open(page);
    await table(page).locator('select[data-event="A"]').selectOption('custom');
    const faces = table(page).locator('[data-faces="A"] button[data-face]');
    await expect(faces).toHaveCount(6);
    for (const f of ['2', '4', '6']) await table(page).locator(`[data-faces="A"] button[data-face="${f}"]`).click(); // clear the even faces it starts with
    await table(page).locator('[data-faces="A"] button[data-face="1"]').click();
    await table(page).locator('[data-faces="A"] button[data-face="2"]').click();
    await expect(table(page).locator('[data-faces="A"] button[data-face="1"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(tally(page, 'A')).toContainText('33.3%');
  });

  test('empty custom event does not break the page', async ({ page }) => {
    const errors = await open(page);
    await table(page).locator('select[data-event="B"]').selectOption('custom');
    for (const f of ['4', '5', '6']) await table(page).locator(`[data-faces="B"] button[data-face="${f}"]`).click();
    await expect(tally(page, 'B')).toContainText('0%');
    await expect(page.locator('.observablehq--error')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('cards say Draw, and menus work by keyboard', async ({ page }) => {
    await open(page);
    await table(page).locator('button[data-game="card"]').focus();
    await page.keyboard.press('Enter');
    await expect(table(page).locator('button[data-roll="1"]')).toContainText('Draw');
    // Native selects are keyboard-operable by the browser; arrow-key behavior differs by OS (macOS opens the picker),
    // so check the select takes keyboard focus, then change it by value.
    await page.keyboard.press('Tab');
    await expect(table(page).locator('button[data-game="coin"]')).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(table(page).locator('select[data-event="A"]')).toBeFocused();
    await table(page).locator('select[data-event="B"]').selectOption('king');
    await expect(table(page).locator('[data-tally="B"]')).toContainText('7.7%');
  });
});
