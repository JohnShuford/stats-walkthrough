import fs from 'node:fs';
import path from 'node:path';

export const SITE = path.resolve('_site');

export const FOOTER =
  'Built by John Shuford (Delta) & Opie · Grounded in STAT 4000/5000, CU Boulder, Fall 2026 · Not an official university resource.';

export const NAV_TITLES = [
  'Unit 1 — EDA & Sampling',
  'Unit 2 — Probability',
  'Unit 3 — Random Variables',
  'Unit 4 — Expectation, Variance & the Normal',
  'Unit 5 — Sampling, CLT & Confidence Intervals',
  'Unit 6 — More Intervals',
  'Unit 7 — Hypothesis Testing',
  'Appendix',
];

/** All files under _site with one of the given extensions (excluding site_libs for HTML scans when asked). */
export function siteFiles(exts: string[], dir = SITE): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...siteFiles(exts, p));
    else if (exts.some((e) => entry.name.endsWith(e))) out.push(p);
  }
  return out;
}

/** HTML pages Quarto rendered from .qmd sources (not library files). */
export function sitePages(): string[] {
  return siteFiles(['.html']).filter((p) => !p.includes(`${path.sep}site_libs${path.sep}`));
}

/** Text of the HTML with tags stripped and entities for &, ·, — decoded. */
export function visibleText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&middot;|&#183;/g, '·')
    .replace(/&mdash;|&#8212;/g, '—')
    .replace(/\s+/g, ' ');
}
