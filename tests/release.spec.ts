import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import yaml from 'js-yaml';
import { NAV_TITLES } from './helpers/site';

// The merge gate: no draft text may reach the live site. Runs when SW_RELEASE=1 (CI and `npm run test:release`).
test.describe('release gate', () => {
  test.skip(() => !process.env.SW_RELEASE, 'set SW_RELEASE=1 to run the release gate');

  test('no DRAFT text left in any unit text file', () => {
    const drafts: string[] = [];
    const walk = (node: unknown, key: string) => {
      if (typeof node === 'string') { if (node.startsWith('DRAFT ')) drafts.push(key); }
      else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) walk(v, key ? `${key}.${k}` : k);
    };
    for (const f of fs.readdirSync('units').filter((f) => f.endsWith('-text.yml'))) walk(yaml.load(fs.readFileSync(`units/${f}`, 'utf8')), f);
    expect(drafts, `${drafts.length} draft text entries`).toEqual([]);
  });

  test('no draft blocks on any sidebar page', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('#quarto-sidebar .sidebar-item a.sidebar-link').evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).href));
    expect(hrefs).toHaveLength(NAV_TITLES.length);
    const offenders: string[] = [];
    for (const href of hrefs) {
      await page.goto(href);
      await page.waitForLoadState('networkidle');
      const n = await page.locator('.sw-draft').count();
      if (n) offenders.push(`${href} (${n})`);
    }
    expect(offenders).toEqual([]);
  });
});
