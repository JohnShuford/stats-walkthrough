import { test, expect } from '@playwright/test';

test('OJS math renders on a page with no Markdown math', async ({ page }) => {
  await page.goto('/dev/ojs-math.html');
  await expect(page.locator('#ojs-math .katex')).toBeVisible();
  await expect(page.locator('.observablehq--error')).toHaveCount(0);
});

test('js-yaml is available', async ({ page }) => {
  await page.goto('/dev/smoke.html');
  expect(await page.evaluate(() => typeof (window as any).jsyaml?.load)).toBe('function');
});

test('highlight classes are styled', async ({ page }) => {
  await page.goto('/index.html');
  const styles = await page.evaluate(() => {
    const out: Record<string, string> = {};
    for (const cls of ['hl', 'hl-def', 'hl-trap', 'sticky']) {
      const el = document.createElement(cls === 'sticky' ? 'div' : 'span');
      el.className = cls; el.textContent = 'x'; document.body.append(el);
      const cs = getComputedStyle(el);
      out[cls] = cls === 'sticky' ? cs.backgroundColor : cs.backgroundImage;
    }
    return out;
  });
  for (const cls of ['hl', 'hl-def', 'hl-trap']) expect(styles[cls], cls).toContain('gradient');
  expect(styles.sticky).not.toBe('rgba(0, 0, 0, 0)');
});

test('theme variables exported', async ({ page }) => {
  await page.goto('/index.html');
  const v = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--sw-accent').trim());
  expect(v.toLowerCase()).toBe('#1f4e79');
});

test('file notice hidden over http', async ({ page }) => {
  await page.goto('/index.html');
  await expect(page.locator('#sw-file-notice')).toHaveCount(1);
  await expect(page.locator('#sw-file-notice')).toBeHidden();
});
