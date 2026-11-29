import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { statSnippets } from '../../components/snippets.js';
import { summarize } from '../../components/summary-stats.js';

const DATASETS: Record<string, number[]> = {
  default: [-3, 2, 15, 18, 21, -12, 102, -17],
  decimals: [-2.5, 0.5, 1.25, 10],
  thirty: Array.from({ length: 30 }, (_, i) => Math.round((Math.sin(i * 1.7) * 50 + i) * 100) / 100),
};
const FIELD = { mean: 'mean', median: 'median', variance: 'variance', sd: 'sd' } as const;
const hasR = (() => { try { execFileSync('Rscript', ['--version'], { stdio: 'ignore' }); return true; } catch { return false; } })();

for (const [name, data] of Object.entries(DATASETS)) {
  const s = summarize(data);
  const snips = statSnippets(data);

  for (const stat of Object.keys(FIELD) as (keyof typeof FIELD)[]) {
    test(`Python ${stat} snippet prints the page value (${name})`, () => {
      const out = execFileSync('python3', ['-I', '-c', snips[stat].Python], { encoding: 'utf8' });
      expect(Number(out.trim())).toBeCloseTo(s[FIELD[stat]], 9);
    });

    test(`R ${stat} snippet prints the page value (${name})`, () => {
      test.skip(!hasR, 'Rscript not installed');
      const out = execFileSync('Rscript', ['-e', `options(digits = 15); ${snips[stat].R}`], { encoding: 'utf8' });
      expect(Number(out.replace(/^\[1\]\s*/, '').trim())).toBeCloseTo(s[FIELD[stat]], 9);
    });

    test(`SQL ${stat} snippet names the right function and every value (${name})`, () => {
      const sql = snips[stat].SQL;
      expect(sql.startsWith('-- PostgreSQL')).toBe(true);
      expect(sql).toContain({ mean: 'AVG(x)', median: 'PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x)', variance: 'VAR_SAMP(x)', sd: 'STDDEV_SAMP(x)' }[stat]);
      for (const v of data) expect(sql).toContain(`(${v})`);
    });
  }
}
