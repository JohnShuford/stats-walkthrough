import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { FOOTER, SITE, siteFiles, sitePages, visibleText } from './helpers/site';

// Static checks on the built files: run once, not per browser project.
test.describe('built files', () => {

  test('footer on every page', () => {
    const pages = sitePages();
    expect(pages.length).toBeGreaterThan(8);
    for (const p of pages) {
      expect(visibleText(fs.readFileSync(p, 'utf8')), path.relative(SITE, p)).toContain(FOOTER);
    }
  });

  test('no CDN URLs in built files', () => {
    const banned = /cdn\.jsdelivr\.net|unpkg\.com|cdnjs|fonts\.googleapis|fonts\.gstatic/;
    // Quarto's search bundle embeds an Algolia-insights loader URL that only runs when the
    // Algolia search provider is configured; this site uses local search, so it is never fetched.
    // offline.spec.ts asserts at runtime that no external request is made.
    const allowlisted = ['site_libs/quarto-search/autocomplete.umd.js'];
    const offenders = siteFiles(['.html', '.js', '.css'])
      .filter((p) => !allowlisted.includes(path.relative(SITE, p).split(path.sep).join('/')))
      .filter((p) => banned.test(fs.readFileSync(p, 'utf8')))
      .map((p) => path.relative(SITE, p));
    expect(offenders).toEqual([]);
  });

  test('no root-absolute links', () => {
    const offenders = sitePages()
      .filter((p) => /(href|src)="\/(?!\/)/.test(fs.readFileSync(p, 'utf8')))
      .map((p) => path.relative(SITE, p));
    expect(offenders).toEqual([]);
  });

  test('no CU branding assets', () => {
    const offenders = siteFiles([''])
      .map((p) => path.relative(SITE, p))
      .filter((p) => /cu-|boulder/i.test(path.basename(p)));
    expect(offenders).toEqual([]);
  });
});
