import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { distSnippets } from '../../components/dist-snippets.js';
import { DISTRIBUTIONS, DISCRETE_IDS, CONTINUOUS_IDS, defaultParams } from '../../components/distributions.js';

// Python with SciPy: SW_PYTHON if set, else python3; tests skip when SciPy is missing (as R tests skip without Rscript).
const PY = process.env.SW_PYTHON || 'python3';
const ok = (cmd: string, args: string[]) => { try { execFileSync(cmd, args, { stdio: 'ignore' }); return true; } catch { return false; } };
const hasR = ok('Rscript', ['--version']);
const hasSciPy = ok(PY, ['-I', '-c', 'import scipy']);

const OTHER: Record<string, [object, number | [number, number]]> = {
  bernoulli: [{ p: 0.7 }, 0], binomial: [{ n: 25, p: 0.4 }, 12], geometric: [{ p: 0.3 }, 4], negbinom: [{ r: 5, p: 0.5 }, 9],
  poisson: [{ lambda: 12.5 }, 10], dunif: [{ a: 3, b: 17 }, 8],
  unif: [{ a: -5, b: 15 }, [-1, 7.5]], exp: [{ lambda: 3 }, [0.1, 0.9]], chisq: [{ k: 15 }, [10, 20]], beta: [{ alpha: 0.5, beta: 0.5 }, [0.05, 0.6]], weibull: [{ k: 3, lambda: 40 }, [20, 50]],
};
const cases = [...DISCRETE_IDS, ...CONTINUOUS_IDS].flatMap((id) => [
  [id, defaultParams(id), DISTRIBUTIONS[id].defaultSelection] as const,
  [id, OTHER[id][0], OTHER[id][1]] as const,
]);
const expected = (id: string, p: any, sel: any) => {
  const D = DISTRIBUTIONS[id];
  return D.kind === 'discrete' ? [D.density(sel, p), D.cdf(sel, p)] : [D.cdf(sel[1], p) - D.cdf(sel[0], p)];
};
const numbers = (out: string) => out.trim().split('\n').map((l) => Number(l.replace(/^\[1\]\s*/, '')));

for (const [id, p, sel] of cases) {
  const label = `${id} ${JSON.stringify(p)} at ${JSON.stringify(sel)}`;
  const snip = distSnippets(id, p, sel);
  test(`R snippet prints the page's values: ${label}`, () => {
    test.skip(!hasR, 'Rscript not installed');
    const got = numbers(execFileSync('Rscript', ['-e', snip.R], { encoding: 'utf8' }));
    const want = expected(id, p, sel);
    expect(got.length).toBe(want.length);
    got.forEach((g, i) => expect(Math.abs(g - want[i]), `${g} vs ${want[i]}`).toBeLessThan(1e-8));
  });
  test(`Python snippet prints the page's values: ${label}`, () => {
    test.skip(!hasSciPy, 'SciPy not installed');
    const got = numbers(execFileSync(PY, ['-I', '-c', snip.Python], { encoding: 'utf8' }));
    const want = expected(id, p, sel);
    expect(got.length).toBe(want.length);
    got.forEach((g, i) => expect(Math.abs(g - want[i]), `${g} vs ${want[i]}`).toBeLessThan(1e-8));
  });
  test(`SQL snippet carries the current values: ${label}`, () => {
    for (const v of Object.values(p)) expect(snip.SQL).toContain(String(v));
    if (id === 'chisq') expect(snip.SQL).toContain('-- PostgreSQL has no built-in chi-square CDF; use R or Python.');
    else if (id === 'beta') expect(snip.SQL).toContain('-- PostgreSQL has no built-in beta CDF; use R or Python.');
    else expect(snip.SQL).toMatch(/SELECT/);
  });
}

test('trials-vs-failures shifts are visible in the snippets', () => {
  const g = distSnippets('geometric', { p: 0.3 }, 4), nb = distSnippets('negbinom', { r: 5, p: 0.5 }, 9);
  expect(g.R).toContain('dgeom(x - 1, p)');
  expect(nb.R).toContain('dnbinom(x - r, r, p)');
  expect(nb.Python).toContain('stats.nbinom(r, p).pmf(x - r)');
  expect(distSnippets('exp', { lambda: 3 }, [0.1, 0.9]).Python).toContain('scale=1 / lam');
});
