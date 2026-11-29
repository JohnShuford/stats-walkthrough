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
    // The OJS runtime embeds the stdlib's default package resolvers (jsdelivr/unpkg); they run only
    // when a page calls require() or uses the stdlib's Plot/Inputs/d3, which pages shadow with the
    // vendored globals (see dev/smoke.qmd).
    // offline.spec.ts asserts at runtime that no external request is made.
    const allowlisted = ['site_libs/quarto-search/autocomplete.umd.js', 'site_libs/quarto-ojs/quarto-ojs-runtime.js'];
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

  test('vendored libraries present', () => {
    const versions = fs.readFileSync('assets/vendor/VERSIONS.txt', 'utf8').trim().split('\n');
    expect(versions.length).toBeGreaterThanOrEqual(5);
    for (const line of versions) {
      const file = line.split(/\s+/).pop()!;
      expect(fs.existsSync(path.join(SITE, 'assets/vendor', file)), file).toBe(true);
    }
  });

  test('pages load components with import(), not OJS import statements', () => {
    // OJS `import {…} from "…"` makes Quarto fetch `marked` from a CDN (see components/index.js).
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory() && !['node_modules', '_site', '.quarto', '.superpowers', '.git'].includes(e.name)) walk(p);
        else if (e.name.endsWith('.qmd') && /^import\s*\{/m.test(fs.readFileSync(p, 'utf8'))) offenders.push(p);
      }
    };
    walk('.');
    expect(offenders).toEqual([]);
  });

  test('components use theme variables, not hex colors', () => {
    const offenders = fs.readdirSync('components').filter((f) => f.endsWith('.js'))
      .filter((f) => /#[0-9a-fA-F]{3,6}\b/.test(fs.readFileSync(path.join('components', f), 'utf8')));
    expect(offenders).toEqual([]);
  });
});
