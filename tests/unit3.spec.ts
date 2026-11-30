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

test('no stray "null" text in any panel', async ({ page }) => {
  await open(page);
  for (const id of ['binomial', 'poisson']) { await choose(page, id); expect(await panel(page).innerText()).not.toMatch(/\bnull\b/); }
  await dists(page).locator('button[data-toggle="continuous"]').click();
  for (const id of ['unif', 'chisq']) { await choose(page, id); expect(await panel(page).innerText()).not.toMatch(/\bnull\b/); }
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

test.describe('continuous card', () => {
  const toContinuous = async (page: Page) => {
    await dists(page).locator('button[data-toggle="continuous"]').click();
    await expect(dists(page).locator('.sw-card:not([hidden]) .sw-dist-panel[data-dist="unif"]')).toBeVisible();
  };
  const bound = (page: Page, which: string) => panel(page).locator(`input[data-bound="${which}"]`);

  test('switching to Continuous selects Uniform with P(2 ≤ X ≤ 5) = 0.3', async ({ page }) => {
    const errors = await open(page);
    await toContinuous(page);
    expect(r4(await value(prob(page)))).toBe(0.3);
    await expect(panel(page).locator('.sw-dist-chart [data-curve]')).toHaveCount(1);
    await expect(panel(page).locator('.sw-dist-chart [data-area]')).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  const DEFAULTS: [string, number, number, number][] = [
    ['unif', 0.3, 5, 8.3333], ['exp', 0.3834, 2, 4], ['chisq', 0.5366, 4, 8], ['beta', 0.4656, 0.2857, 0.0255], ['weibull', 0.5429, 9.0275, 37.569],
  ];
  for (const [id, p, m, v] of DEFAULTS) test(`${id} defaults match R`, async ({ page }) => {
    await open(page);
    await toContinuous(page);
    await choose(page, id);
    expect(r4(await value(prob(page)))).toBe(p);
    expect(r4(await value(fact(page, 'mean')))).toBe(m);
    expect(r4(await value(fact(page, 'variance')))).toBe(v);
  });

  test('beta: a density above 1, with the trap', async ({ page }) => {
    await open(page);
    await toContinuous(page);
    await choose(page, 'beta');
    await expect(panel(page).locator('.sw-trap-density')).toBeVisible();
    expect(Number(await panel(page).locator('.sw-dist-chart svg').getAttribute('data-ytop'))).toBeGreaterThan(2.4576);
  });

  test('exponential λ = 1 gives 0.3181, with the rate trap', async ({ page }) => {
    await open(page);
    await toContinuous(page);
    await choose(page, 'exp');
    await expect(panel(page).locator('.sw-trap-rate')).toBeVisible();
    await setParam(page, 'lambda', '1');
    expect(r4(await value(prob(page)))).toBe(0.3181);
  });

  test('a = b gives probability 0 and the point trap', async ({ page }) => {
    await open(page);
    await toContinuous(page);
    await expect(panel(page).locator('.sw-point-trap')).toHaveCount(0);
    await bound(page, 'a').fill('4');
    await bound(page, 'b').fill('4');
    expect(await value(prob(page))).toBe(0);
    await expect(panel(page).locator('.sw-point-trap')).toBeVisible();
  });

  test('handle a cannot pass b', async ({ page }) => {
    await open(page);
    await toContinuous(page);
    await panel(page).locator('[data-handle="a"]').focus();
    for (let i = 0; i < 100; i++) await page.keyboard.press('ArrowRight');
    await expect(panel(page).locator('[data-handle="a"]')).toBeFocused();
    const a = Number(await panel(page).locator('[data-handle="a"]').getAttribute('aria-valuenow'));
    const b = Number(await panel(page).locator('[data-handle="b"]').getAttribute('aria-valuenow'));
    expect(a).toBe(b);
    await expect(bound(page, 'a')).toHaveValue(String(b));
  });

  test('dragging handle b with the pointer moves it', async ({ page }) => {
    await open(page);
    await toContinuous(page);
    const handle = panel(page).locator('[data-handle="b"] circle');
    await handle.scrollIntoViewIfNeeded();
    const box = (await handle.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 60, box.y + box.height / 2, { steps: 5 });
    await page.mouse.up();
    expect(Number(await bound(page, 'b').inputValue())).toBeGreaterThan(5);
  });

  test('exploding density shows the clip marker', async ({ page }) => {
    await open(page);
    await toContinuous(page);
    await choose(page, 'beta');
    await expect(panel(page).locator('.sw-clip-marker')).toHaveCount(0);
    await setParam(page, 'alpha', '0.5');
    await expect(panel(page).locator('.sw-clip-marker')).toHaveCount(1);
    expect(await panel(page).innerText()).not.toContain('NaN');
  });

  test('CDF view shows the same probability as the PDF view', async ({ page }) => {
    await open(page);
    await toContinuous(page);
    await choose(page, 'chisq');
    const pdf = await value(prob(page));
    await panel(page).locator('button[data-toggle="cdf"]').click();
    await expect(panel(page).locator('button[data-toggle="cdf"]')).toHaveAttribute('aria-pressed', 'true');
    expect(await value(prob(page))).toBe(pdf);
    await expect(panel(page).locator('.sw-dist-chart [data-cdf-rise]')).toHaveCount(1);
  });

  test('keyboard reaches both handles and the bound inputs', async ({ page }) => {
    await open(page);
    await toContinuous(page);
    await panel(page).locator('[data-handle="b"]').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(bound(page, 'b')).toHaveValue('4.9');
    await bound(page, 'a').focus();
    await page.keyboard.press('Shift+Tab');
    await expect(panel(page).locator('[data-handle="b"]')).not.toBeFocused();
  });
});

test.describe('simulation and table', () => {
  const sim = (page: Page) => panel(page).locator('.sw-sim');
  test('Simulate 100 twice: 200 draws whose observed bars sum to 1 (discrete uniform)', async ({ page }) => {
    await open(page);
    await choose(page, 'dunif');
    await panel(page).locator('button[data-sim="100"]').click();
    await panel(page).locator('button[data-sim="100"]').click();
    await expect(sim(page)).toHaveAttribute('data-count', '200');
    expect(Math.abs(Number(await sim(page).getAttribute('data-area')) - 1)).toBeLessThan(1e-9);
    await expect(panel(page).locator('.sw-sim-rect').first()).toBeAttached();
  });

  test('continuous histogram has area 1 (uniform)', async ({ page }) => {
    await open(page);
    await dists(page).locator('button[data-toggle="continuous"]').click();
    await expect(dists(page).locator('.sw-card:not([hidden]) .sw-dist-panel[data-dist="unif"]')).toBeVisible();
    await panel(page).locator('button[data-sim="100"]').click();
    await expect(sim(page)).toHaveAttribute('data-count', '100');
    expect(Math.abs(Number(await sim(page).getAttribute('data-area')) - 1)).toBeLessThan(1e-9);
  });

  test('changing distribution clears the simulation', async ({ page }) => {
    await open(page);
    await panel(page).locator('button[data-sim="100"]').click();
    await expect(sim(page)).toHaveAttribute('data-count', '100');
    await choose(page, 'poisson');
    await expect(sim(page)).toHaveAttribute('data-count', '0');
    await expect(panel(page).locator('.sw-sim-rect')).toHaveCount(0);
  });

  test('changing a parameter or pressing Reset clears it', async ({ page }) => {
    await open(page);
    await panel(page).locator('button[data-sim="100"]').click();
    await setParam(page, 'p', '0.3');
    await expect(sim(page)).toHaveAttribute('data-count', '0');
    await panel(page).locator('button[data-sim="100"]').click();
    await panel(page).locator('button[data-sim-reset]').click();
    await expect(sim(page)).toHaveAttribute('data-count', '0');
  });

  test('the table lists x, f(x), F(x)', async ({ page }) => {
    await open(page);
    await panel(page).locator('details.sw-dist-table summary').click();
    const row = panel(page).locator('details.sw-dist-table tr[data-x="3"]');
    await expect(row).toContainText('0.1157');
    await expect(row).toContainText('0.4213');
  });
});

test('every Unit 3 text key is used and none are missing', async ({ page, context }) => {
  test.setTimeout(90000);
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const missing: string[] = [];
  page.on('pageerror', (e) => { if (e.message.includes('missing text')) missing.push(e.message); });
  await open(page);
  const visit = async (ids: string[]) => {
    for (const id of ids) {
      await choose(page, id);
      await panel(page).locator('button[data-toggle="cdf"]').click();
      await panel(page).locator('button[data-toggle="density"]').click();
      await panel(page).locator('button[data-sim="100"]').click();
    }
  };
  await visit(['bernoulli', 'binomial', 'geometric', 'negbinom', 'poisson', 'dunif']);
  await choose(page, 'negbinom');
  await setParam(page, 'r', '10');
  await setParam(page, 'p', '0.05');
  await panel(page).locator('.sw-copy').click();
  await dists(page).locator('button[data-toggle="continuous"]').click();
  await visit(['unif', 'exp', 'chisq', 'beta', 'weibull']);
  await choose(page, 'beta');
  await setParam(page, 'alpha', '0.5');
  await choose(page, 'unif');
  await panel(page).locator('input[data-bound="a"]').fill('4');
  await panel(page).locator('input[data-bound="b"]').fill('4');
  await page.waitForTimeout(1500); // the Copy button's label resets to card.copy after 1.2 s
  const { keys, used } = await page.evaluate(() => ({ keys: (window as any).__swText.keys(), used: (window as any).__swText.used() }));
  expect(keys.filter((k: string) => !used.includes(k))).toEqual([]);
  expect(missing).toEqual([]);
});

test('Unit 3 has no horizontal scroll at 390px', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await dists(page).locator('button[data-toggle="continuous"]').click();
  await expect(dists(page).locator('.sw-card:not([hidden]) .sw-dist-panel[data-dist="unif"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test.describe('typing into number boxes', () => {
  const typeInto = async (page: Page, loc: ReturnType<Page['locator']>, text: string) => {
    await loc.click();
    await loc.press('ControlOrMeta+a');
    await loc.press('Backspace');
    await page.keyboard.type(text, { delay: 30 });
  };
  test('typing 0.3 into geometric p gives 0.3, not a clamped mash-up', async ({ page }) => {
    await open(page);
    const box = panel(page).locator('[data-param="p"] input[type=number]');
    await typeInto(page, box, '0.3');
    await expect(box).toHaveValue('0.3');
    expect(r4(await value(prob(page)))).toBe(0.147);
  });
  test('typing 10 into the upper bound b gives 10', async ({ page }) => {
    await open(page);
    await dists(page).locator('button[data-toggle="continuous"]').click();
    await expect(dists(page).locator('.sw-card:not([hidden]) .sw-dist-panel[data-dist="unif"]')).toBeVisible();
    const box = panel(page).locator('input[data-bound="b"]');
    await typeInto(page, box, '10');
    await expect(box).toHaveValue('10');
    expect(r4(await value(prob(page)))).toBe(0.8);
  });
  test('an out-of-range value is clamped when you leave the box', async ({ page }) => {
    await open(page);
    const box = panel(page).locator('[data-param="p"] input[type=number]');
    await typeInto(page, box, '0.01');
    await box.press('Tab');
    await expect(box).toHaveValue('0.05');
  });
});
