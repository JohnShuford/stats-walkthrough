import { test, expect, type Page } from '@playwright/test';

const PAGE = '/units/03-random-variables.html';

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(PAGE);
  await expect(page.locator('.sw-dists .sw-dist-panel').first()).toBeVisible();
  return errors;
}
const dists = (page: Page) => page.locator('.sw-dists');
const panel = (page: Page) => dists(page).locator('.sw-card:not([hidden]) .sw-dist-panel');
const choose = async (page: Page, id: string) => {
  await dists(page).locator(`.sw-card:not([hidden]) .sw-tabs input[value="${id}"]`).locator('..').click();
  await expect(dists(page).locator(`.sw-card:not([hidden]) .sw-dist-panel[data-dist="${id}"]`)).toBeVisible();
};
const prob = (page: Page) => panel(page).locator('.sw-dist-prob');
const fact = (page: Page, k: string) => panel(page).locator(`[data-fact="${k}"]`);
const value = async (loc: ReturnType<Page['locator']>) => Number(await loc.getAttribute('data-value'));
const setParam = async (page: Page, name: string, v: string) => panel(page).locator(`[data-param="${name}"] input[type=number]`).fill(v);
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;

test.describe('discrete card', () => {
  test('defaults: Discrete tab, Geometric, P(X = 3) = 0.1157, mean 6, variance 30', async ({ page }) => {
    const errors = await open(page);
    await expect(dists(page).locator('button[data-toggle="discrete"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(dists(page).locator('.sw-card:not([hidden]) .sw-tabs input[value="geometric"]')).toBeChecked();
    await expect(prob(page)).toContainText('0.1157');
    expect(await value(fact(page, 'mean'))).toBe(6);
    expect(r4(await value(fact(page, 'variance')))).toBe(30);
    expect(errors).toEqual([]);
  });

  const DEFAULTS: [string, number, number, number][] = [
    ['bernoulli', 0.1667, 0.1667, 0.1389], ['binomial', 0.2907, 1.6667, 1.3889], ['geometric', 0.1157, 6, 30],
    ['negbinom', 0.0465, 18, 90], ['poisson', 0.224, 3, 3], ['dunif', 0.1667, 3.5, 2.9167],
  ];
  for (const [id, p, m, v] of DEFAULTS) test(`${id} defaults match R`, async ({ page }) => {
    await open(page);
    await choose(page, id);
    await expect(prob(page)).toHaveAttribute('data-value', /.+/);
    expect(r4(await value(prob(page)))).toBe(p);
    expect(r4(await value(fact(page, 'mean')))).toBe(m);
    expect(r4(await value(fact(page, 'variance')))).toBe(v);
  });

  test('CDF view on geometric: 0.4213 with bars 1–3 lit', async ({ page }) => {
    await open(page);
    await panel(page).locator('button[data-toggle="cdf"]').click();
    await expect(prob(page)).toContainText('0.4213');
    const lit = await panel(page).locator('.sw-dist-chart [data-x][data-lit]').evaluateAll((els) => els.map((e) => e.getAttribute('data-x')));
    expect(lit).toEqual(['1', '2', '3']);
  });

  test('clicking bar 5 selects P(X = 5) = 0.0804', async ({ page }) => {
    await open(page);
    await panel(page).locator('.sw-dist-chart [data-x="5"]').click();
    await expect(prob(page)).toContainText('0.0804');
    await expect(panel(page).locator('input[data-x-input]')).toHaveValue('5');
  });

  test('binomial n = 2 updates prob, mean, snippet, and bars', async ({ page }) => {
    await open(page);
    await choose(page, 'binomial');
    await setParam(page, 'n', '2');
    await expect(panel(page).locator('.sw-dist-chart [data-x]')).toHaveCount(3);
    expect(r4(await value(fact(page, 'mean')))).toBe(0.3333);
    expect(r4(await value(prob(page)))).toBe(0.0278);
    await expect(panel(page).locator('.sw-code code')).toContainText('n <- 2');
  });

  test('binomial p = 1: P(X = 10) = 1 and no NaN', async ({ page }) => {
    await open(page);
    await choose(page, 'binomial');
    await setParam(page, 'p', '1');
    await panel(page).locator('input[data-x-input]').fill('10');
    expect(await value(prob(page))).toBe(1);
    expect(await panel(page).innerText()).not.toContain('NaN');
  });

  test('dunif a pushes b', async ({ page }) => {
    await open(page);
    await choose(page, 'dunif');
    await setParam(page, 'a', '6');
    await expect(panel(page).locator('[data-param="b"] input[type=number]')).toHaveValue('7');
  });

  test('negbinom long tail is capped at 150 bars with a note', async ({ page }) => {
    await open(page);
    await choose(page, 'negbinom');
    await setParam(page, 'r', '10');
    await setParam(page, 'p', '0.05');
    await expect(panel(page).locator('.sw-dist-chart [data-x]')).toHaveCount(150);
    await expect(panel(page).locator('.sw-dist-capped')).toBeVisible();
  });

  test('the trials trap shows on geometric and negbinom only', async ({ page }) => {
    await open(page);
    for (const [id, shown] of [['geometric', 1], ['negbinom', 1], ['binomial', 0], ['poisson', 0]] as const) {
      await choose(page, id);
      await expect(panel(page).locator('.sw-trap-trials')).toHaveCount(shown);
    }
  });

  test('keyboard: list, slider, toggle, and bars', async ({ page }) => {
    await open(page);
    await dists(page).locator('.sw-card:not([hidden]) .sw-tabs input[value="geometric"]').focus();
    await page.keyboard.press('ArrowUp');
    await expect(dists(page).locator('.sw-card:not([hidden]) .sw-tabs input[value="binomial"]')).toBeChecked();
    await panel(page).locator('[data-param="n"] input[type=range]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(panel(page).locator('[data-param="n"] input[type=number]')).toHaveValue('11');
    expect(r4(await value(prob(page)))).toBe(0.2961);
    await panel(page).locator('button[data-toggle="cdf"]').focus();
    await page.keyboard.press('Enter');
    await expect(panel(page).locator('button[data-toggle="cdf"]')).toHaveAttribute('aria-pressed', 'true');
    await panel(page).locator('.sw-dist-chart [data-x="4"]').focus();
    await page.keyboard.press('Enter');
    await expect(panel(page).locator('input[data-x-input]')).toHaveValue('4');
    await expect(panel(page).locator('.sw-dist-chart [data-x="4"]')).toBeFocused();
  });
});

test.describe('PMF / CDF strip', () => {
  test('lights one bar and a running total, following the panel', async ({ page }) => {
    await open(page);
    const strip = page.locator('.sw-pmf-strip');
    await expect(strip.locator('[data-strip="pmf"] [data-lit]')).toHaveCount(1);
    await expect(strip.locator('[data-strip="cdf"] [data-lit]')).toHaveCount(3);
    await panel(page).locator('.sw-dist-chart [data-x="5"]').click();
    await expect(strip.locator('[data-strip="pmf"] [data-lit]')).toHaveAttribute('data-x', '5');
    await expect(strip.locator('[data-strip="cdf"] [data-lit]')).toHaveCount(5);
    await expect(strip.locator('[data-strip="cdf"]')).toContainText('0.5981');
  });
});
