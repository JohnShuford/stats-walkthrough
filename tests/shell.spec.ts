import { test, expect } from '@playwright/test';
import { NAV_TITLES } from './helpers/site';

test.describe('site shell', () => {

  const sidebarLinks = '#quarto-sidebar .sidebar-item a.sidebar-link';

  test('sidebar lists units and appendix', async ({ page }) => {
    await page.goto('/');
    const texts = (await page.locator(sidebarLinks).allInnerTexts()).map((t) => t.trim());
    expect(texts).toEqual(NAV_TITLES);
  });

  test('every sidebar link loads', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator(sidebarLinks).evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
    expect(hrefs).toHaveLength(NAV_TITLES.length);
    for (const [i, href] of hrefs.entries()) {
      const res = await page.goto(href);
      expect(res?.status(), href).toBe(200);
      await expect(page.locator('h1').first()).toContainText(NAV_TITLES[i]);
    }
  });

  test('sidebar collapses on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const sidebar = page.locator('#quarto-sidebar');
    await expect(sidebar).toBeHidden();
    await page.locator('.quarto-btn-toggle, [data-bs-target="#quarto-sidebar"]').first().click();
    await expect(sidebar).toBeVisible();
  });

  for (const combo of ['Meta+k', 'Control+k']) {
    test(`search opens with keyboard (${combo})`, async ({ page }) => {
      await page.goto('/');
      await page.locator('body').click();
      await page.keyboard.press(combo);
      const input = page.locator('.aa-Input');
      await expect(input).toBeVisible();
      await expect(input).toBeFocused();
      await input.fill('Appendix');
      await expect(page.locator('.aa-Item a[href*="appendix.html"]').first()).toBeVisible();
    });
  }
});
