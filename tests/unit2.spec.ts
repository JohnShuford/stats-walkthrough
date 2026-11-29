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

test.describe('rules card', () => {
  const rules = (page: Page) => page.locator('.sw-rules');
  const ruleTab = async (page: Page, id: string) => rules(page).locator(`.sw-tabs input[value="${id}"]`).locator('..').click();
  const panel = (page: Page) => rules(page).locator('.sw-panel');

  test('union works with the current events', async ({ page }) => {
    await open(page);
    await ruleTab(page, 'union');
    await expect(panel(page).locator('.sw-worked')).toContainText('4/6');
  });

  test('conditional gives 2/3 and dims outside B', async ({ page }) => {
    await open(page);
    await ruleTab(page, 'conditional');
    await expect(panel(page).locator('.sw-worked')).toContainText('2/3');
    await expect(panel(page).locator('.sw-mini-venn .sw-dimmed')).toHaveCount(2);
  });

  test('conditional on an impossible B is undefined', async ({ page }) => {
    await open(page);
    await page.locator('.sw-casino select[data-event="B"]').selectOption('custom');
    for (const f of ['4', '5', '6']) await page.locator(`.sw-casino [data-faces="B"] button[data-face="${f}"]`).click();
    await ruleTab(page, 'conditional');
    await expect(panel(page).locator('.sw-worked')).toContainText('undefined');
  });

  test('independence check', async ({ page }) => {
    await open(page);
    await ruleTab(page, 'multiplication');
    await expect(panel(page).locator('.sw-verdict')).toHaveAttribute('data-independent', 'false');
    await page.locator('.sw-casino button[data-game="twoDice"]').click();
    await page.locator('.sw-casino select[data-event="B"]').selectOption('first6');
    await expect(panel(page).locator('.sw-verdict')).toHaveAttribute('data-independent', 'true');
  });

  test('disjoint events show the trap', async ({ page }) => {
    await open(page);
    await page.locator('.sw-casino select[data-event="A"]').selectOption('six');
    await page.locator('.sw-casino select[data-event="B"]').selectOption('le2');
    await ruleTab(page, 'multiplication');
    await expect(panel(page).locator('.sw-verdict')).toHaveAttribute('data-independent', 'false');
    await expect(panel(page).locator('.sw-disjoint-trap')).toBeVisible();
  });

  test('n selector expands Total Probability and Bayes', async ({ page }) => {
    await open(page);
    await ruleTab(page, 'total');
    await rules(page).locator('select[data-n]').selectOption('3');
    await expect(panel(page).locator('.sw-expanded')).toHaveAttribute('data-terms', '3');
    const terms = async () => ((await panel(page).locator('.sw-expanded').getAttribute('data-tex'))!.match(/P\(H\s*\\mid\s*C_/g) ?? []).length;
    expect(await terms()).toBe(3);
    await ruleTab(page, 'bayes');
    await rules(page).locator('select[data-n]').selectOption('5');
    await expect(panel(page).locator('.sw-expanded')).toHaveAttribute('data-terms', '5');
    expect(await terms()).toBeGreaterThanOrEqual(5);
  });

  test('counting: combinations and permutations', async ({ page }) => {
    await open(page);
    await rules(page).locator('button[data-ruletab="counting"]').click();
    await ruleTab(page, 'combinations');
    await expect(panel(page).locator('.sw-count-result')).toContainText('2,598,960');
    await ruleTab(page, 'permutations');
    await expect(panel(page).locator('.sw-count-result')).toContainText('132,600');
    await panel(page).locator('input[data-count="k"]').fill('2');
    await expect(panel(page).locator('.sw-count-result')).toContainText('2,652');
  });

  test('rule tabs switch by keyboard', async ({ page }) => {
    await open(page);
    await rules(page).locator('button[data-ruletab="counting"]').focus();
    await page.keyboard.press('Enter');
    await expect(rules(page).locator('button[data-ruletab="counting"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(rules(page).locator('.sw-card:not([hidden]) .sw-tabs label').first()).toContainText('Multiplication principle');
    await expect(rules(page).locator('.sw-card:not([hidden])')).toHaveCount(1);
  });
});

test.describe('casino coin', () => {
  const pouch = (page: Page) => page.locator('.sw-coins');
  const post = (page: Page, i: number) => pouch(page).locator(`[data-posterior="${i}"]`);
  const flips = (page: Page, seq: string[]) => page.evaluate((s) => (window as any).__swCoinFlips(s), seq);

  test('defaults: P(next heads) is 0.65', async ({ page }) => {
    await open(page);
    await expect(pouch(page).locator('[data-next-heads]')).toContainText('0.65');
  });

  test('Bayes updates match the hand calculation', async ({ page }) => {
    await open(page);
    await flips(page, ['H']);
    await expect(post(page, 2)).toContainText('0.6154');
    await flips(page, ['H', 'H']);
    await expect(post(page, 2)).toContainText('0.7191');
    await flips(page, ['H', 'T']);
    await expect(post(page, 2)).toContainText('0.3902');
  });

  test('priors always sum to 1', async ({ page }) => {
    await open(page);
    await pouch(page).locator('input[data-coin-prior="1"]').fill('0.8');
    const priors = await pouch(page).locator('input[data-coin-prior]').evaluateAll((els) => els.map((e) => Number((e as HTMLInputElement).value)));
    expect(priors.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6);
    expect(priors[0]).toBeCloseTo(0.8, 6);
  });

  test('a coin that always lands heads is ruled out by one tails', async ({ page }) => {
    await open(page);
    await pouch(page).locator('input[data-coin-p="2"]').fill('1');
    await flips(page, ['T']);
    await expect(post(page, 2)).toContainText('0');
    await expect(post(page, 1)).toContainText('1');
  });

  test('impossible evidence shows a message', async ({ page }) => {
    await open(page);
    await pouch(page).locator('input[data-coin-p="1"]').fill('1');
    await pouch(page).locator('input[data-coin-p="2"]').fill('1');
    await flips(page, ['T']);
    await expect(pouch(page).locator('.sw-impossible')).toBeVisible();
  });

  test('n from the rules card sets the number of coins', async ({ page }) => {
    await open(page);
    await page.locator('.sw-rules .sw-tabs input[value="total"]').locator('..').click();
    await page.locator('.sw-rules select[data-n]').selectOption('3');
    await expect(pouch(page).locator('[data-coin]')).toHaveCount(3);
  });

  test('flip, reveal, and new round by keyboard', async ({ page }) => {
    await open(page);
    await pouch(page).locator('button[data-flip="10"]').focus();
    await page.keyboard.press('Enter');
    await expect(pouch(page).locator('.sw-flip-history')).toContainText('10');
    await pouch(page).locator('button[data-reveal]').focus();
    await page.keyboard.press('Enter');
    await expect(pouch(page).locator('.sw-revealed')).toBeVisible();
    await pouch(page).locator('button[data-new-round]').focus();
    await page.keyboard.press('Enter');
    await expect(pouch(page).locator('.sw-revealed')).toBeHidden();
    await expect(pouch(page).locator('.sw-flip-history')).not.toContainText('10');
  });
});
