import { test, expect, type Page } from '@playwright/test';
import path from 'node:path';
import { SITE } from './helpers/site';

// Every page must work with no network. "Allowed" = the local server or the local disk.
const isAllowed = (url: string) =>
  url.startsWith('file:') || url.startsWith('http://localhost:4321') || url.startsWith('data:') || url.startsWith('blob:');

function urlFor(projectName: string, page: string) {
  return projectName === 'file' ? 'file://' + path.join(SITE, page) : '/' + page;
}

/** Simulate being offline: abort and record every request that would leave the machine. */
async function goOffline(page: Page): Promise<string[]> {
  const external: string[] = [];
  page.on('request', (req) => {
    if (!isAllowed(req.url())) external.push(req.url());
  });
  await page.route('**/*', (route) => (isAllowed(route.request().url()) ? route.continue() : route.abort()));
  return external;
}

const lambdaSlider = (page: Page) => page.locator('input[type=range]').first();

test('no external requests', async ({ page }, info) => {
  const external = await goOffline(page);
  const pages = ['dev/smoke.html', 'index.html', 'units/01-eda.html'];
  for (const p of pages) {
    await page.goto(urlFor(info.project.name, p));
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500); // late lazy loads (e.g. the OJS stdlib's marked) show up after networkidle
  }
  expect(external).toEqual([]);
});

// Verdict (2026-11-27): Chrome blocks Quarto's module scripts (quarto.js, the OJS runtime) on file://,
// and embed-resources doesn't help (the embedded OJS runtime fails to start). So interactive pages
// need a local server; README "Viewing locally" says so, and the page shows #local-server-hint.
const FILE_VERDICT = 'Chrome blocks module scripts on file:// — use `python3 -m http.server` (see README)';

for (const p of ['index.html', 'units/01-eda.html']) {
  test(`file notice shown on file:// (${p})`, async ({ page }, info) => {
    test.skip(info.project.name !== 'file', 'file:// behavior only');
    await goOffline(page);
    await page.goto(urlFor('file', p));
    await expect(page.locator('#sw-file-notice')).toBeVisible();
    await expect(page.locator('#sw-file-notice')).toContainText('python3 -m http.server');
  });
}

test.describe('smoke page', () => {
  test.beforeEach(async ({ page }, info) => {
    test.fixme(info.project.name === 'file', FILE_VERDICT);
    await goOffline(page);
    await page.goto(urlFor(info.project.name, 'dev/smoke.html'));
  });

  test('OJS runs and the file notice stays hidden', async ({ page }) => {
    await expect(page.locator('#smoke-mean')).toHaveText('4');
    await expect(page.locator('#sw-file-notice')).toBeHidden();
  });

  test('slider updates chart and math', async ({ page }) => {
    await lambdaSlider(page).fill('10');
    await expect(page.locator('#smoke-mean')).toHaveText('10');
    // Bars are drawn in k order 0..30; the Poisson(10) mode is at k = 9 and k = 10 (tie).
    const tallest = await page.locator('#smoke-chart svg g[aria-label="bar"] rect').evaluateAll((rects) => {
      const h = rects.map((r) => Number(r.getAttribute('height')));
      return h.indexOf(Math.max(...h));
    });
    expect([9, 10]).toContain(tallest);
  });

  test('slider works from keyboard', async ({ page }) => {
    await lambdaSlider(page).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('#smoke-mean')).toHaveText('5');
  });

  test('math renders', async ({ page }) => {
    await expect(page.locator('.katex').first()).toBeVisible();
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/\$[^$]+\$|\\\(|\\\[/);
  });
});
