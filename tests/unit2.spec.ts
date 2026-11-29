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

test.describe('venn diagram', () => {
  const venn = (page: Page) => page.locator('.sw-venn');
  const shaded = async (page: Page) => (await venn(page).locator('[data-atom].sw-shaded').evaluateAll((els) => els.map((e) => e.getAttribute('data-atom')))).sort();
  const EXPECT: [string, string[], number][] = [
    ['A', ['a', 'b'], 3], ['B', ['b', 'c'], 3], ['AandB', ['b'], 2], ['empty', [], 0], ['notA', ['c', 'd'], 3], ['notB', ['a', 'd'], 3],
    ['AorB', ['a', 'b', 'c'], 4], ['AnotB', ['a'], 1], ['notAandB', ['c'], 1], ['AornotB', ['a', 'b', 'd'], 5], ['notAorB', ['b', 'c', 'd'], 5],
    ['neither', ['d'], 2], ['notboth', ['a', 'c', 'd'], 4],
  ];

  test('every expression shades its regions and shows its count', async ({ page }) => {
    await open(page);
    for (const [id, atoms, count] of EXPECT) {
      await venn(page).locator(`[data-expr="${id}"]`).click();
      expect(await shaded(page), id).toEqual(atoms);
      await expect(venn(page).locator('.sw-venn-formula'), id).toContainText(`${count}/6`);
    }
  });

  test('clicking a region selects its expression', async ({ page }) => {
    await open(page);
    for (const [atom, expr] of [['a', 'AnotB'], ['b', 'AandB'], ['c', 'notAandB'], ['d', 'neither']]) {
      // Click the region's own interior point (a bounding-box center can fall in a neighboring region).
      const region = venn(page).locator(`.sw-venn-svg [data-atom="${atom}"]`);
      const [hx, hy] = (await region.getAttribute('data-hit'))!.split(',').map(Number);
      await venn(page).locator('.sw-venn-svg').scrollIntoViewIfNeeded();
      const box = (await venn(page).locator('.sw-venn-svg').boundingBox())!;
      const vbW = Number((await venn(page).locator('.sw-venn-svg').getAttribute('viewBox'))!.split(' ')[2]);
      const k = box.width / vbW;
      await page.mouse.click(box.x + hx * k, box.y + hy * k);
      await expect(venn(page).locator(`[data-expr="${expr}"]`)).toHaveAttribute('aria-selected', 'true');
    }
  });

  test('names appear in the title', async ({ page }) => {
    await open(page);
    await venn(page).locator('[data-expr="AorB"]').click();
    await expect(venn(page).locator('.sw-venn-title')).toContainText('Union');
    await venn(page).locator('[data-expr="neither"]').click();
    await expect(venn(page).locator('.sw-venn-title')).toContainText('De Morgan');
  });

  test('changing an event at the table updates the diagram', async ({ page }) => {
    await open(page);
    await page.locator('.sw-casino select[data-event="B"]').selectOption('six');
    await venn(page).locator('[data-expr="AandB"]').click();
    await expect(venn(page).locator('.sw-venn-formula')).toContainText('1/6');
  });

  test('two dice show counts and a full list on request', async ({ page }) => {
    await open(page);
    await page.locator('.sw-casino button[data-game="twoDice"]').click();
    await venn(page).locator('[data-expr="A"]').click();
    await expect(venn(page).locator('.sw-venn-formula')).toContainText('6/36');
    await venn(page).locator('button.sw-venn-show').click();
    await expect(venn(page).locator('.sw-venn-list')).toContainText('3-4');
  });

  test('the expression list works by keyboard', async ({ page }) => {
    await open(page);
    await venn(page).locator('[role="listbox"]').focus();
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(venn(page).locator('[data-expr="B"]')).toHaveAttribute('aria-selected', 'true');
    expect(await shaded(page)).toEqual(['b', 'c']);
  });
});
