import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { DISTRIBUTIONS, DISCRETE_IDS, CONTINUOUS_IDS, defaultParams, fixParams, quantile, displayRange, sample } from '../../components/distributions.js';

const REF = JSON.parse(fs.readFileSync('tests/fixtures/unit3-reference.json', 'utf8')).dists;
const near = (got: number, want: number, rel: number, abs: number, label: string) =>
  expect(Math.abs(got - want), `${label}: got ${got}, want ${want}`).toBeLessThanOrEqual(Math.abs(want) < abs * 1e6 ? abs : rel * Math.abs(want));

test('ids and kinds', () => {
  expect(DISCRETE_IDS).toEqual(['bernoulli', 'binomial', 'geometric', 'negbinom', 'poisson', 'dunif']);
  expect(CONTINUOUS_IDS).toEqual(['unif', 'exp', 'chisq', 'beta', 'weibull']);
  for (const id of DISCRETE_IDS) expect(DISTRIBUTIONS[id].kind).toBe('discrete');
  for (const id of CONTINUOUS_IDS) expect(DISTRIBUTIONS[id].kind).toBe('continuous');
});

for (const c of REF) test(`matches R: ${c.id} ${JSON.stringify(c.params)}`, () => {
  const D = DISTRIBUTIONS[c.id];
  c.x.forEach((x: number, i: number) => {
    near(D.density(x, c.params), c.d[i], 1e-9, 1e-12, `density(${x})`);
    near(D.cdf(x, c.params), c.p[i], 1e-9, 1e-12, `cdf(${x})`);
  });
  near(D.mean(c.params), c.mean, 1e-7, 1e-12, 'mean');
  near(D.variance(c.params), c.variance, 1e-7, 1e-12, 'variance');
});

const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
test('default values (Global Constraints)', () => {
  const d = (id: string, x: number) => r4(DISTRIBUTIONS[id].density(x, defaultParams(id)));
  const F = (id: string, x: number) => r4(DISTRIBUTIONS[id].cdf(x, defaultParams(id)));
  const between = (id: string, a: number, b: number) => r4(F2(id, b) - F2(id, a));
  const F2 = (id: string, x: number) => DISTRIBUTIONS[id].cdf(x, defaultParams(id));
  const m = (id: string) => r4(DISTRIBUTIONS[id].mean(defaultParams(id)));
  const v = (id: string) => r4(DISTRIBUTIONS[id].variance(defaultParams(id)));
  expect(d('bernoulli', 1)).toBe(0.1667);
  expect([d('binomial', 2), F('binomial', 2), m('binomial'), v('binomial')]).toEqual([0.2907, 0.7752, 1.6667, 1.3889]);
  expect([d('geometric', 3), F('geometric', 3), m('geometric'), v('geometric')]).toEqual([0.1157, 0.4213, 6, 30]);
  expect([d('negbinom', 10), F('negbinom', 10), m('negbinom'), v('negbinom')]).toEqual([0.0465, 0.2248, 18, 90]);
  expect([d('poisson', 3), F('poisson', 3)]).toEqual([0.224, 0.6472]);
  expect([d('dunif', 6), m('dunif'), v('dunif')]).toEqual([0.1667, 3.5, 2.9167]);
  expect(between('unif', 2, 5)).toBe(0.3);
  expect(between('exp', 1, 3)).toBe(0.3834);
  expect(between('chisq', 2, 6)).toBe(0.5366);
  expect([between('beta', 0.1, 0.3), d('beta', 0.2), m('beta'), v('beta')]).toEqual([0.4656, 2.4576, 0.2857, 0.0255]);
  expect([between('weibull', 5, 15), m('weibull'), v('weibull')]).toEqual([0.5429, 9.0275, 37.569]);
});

test('default selections', () => {
  expect(DISCRETE_IDS.map((id) => DISTRIBUTIONS[id].defaultSelection)).toEqual([1, 2, 3, 10, 3, 6]);
  expect(CONTINUOUS_IDS.map((id) => DISTRIBUTIONS[id].defaultSelection)).toEqual([[2, 5], [1, 3], [2, 6], [0.1, 0.3], [5, 15]]);
});

test('each discrete PMF sums to 1 over its support', () => {
  for (const id of DISCRETE_IDS) {
    const p = defaultParams(id), D = DISTRIBUTIONS[id];
    const { lo } = D.support(p);
    let s = 0;
    for (let x = lo; x < lo + 5000; x++) s += D.density(x, p);
    expect(Math.abs(s - 1), id).toBeLessThan(1e-9);
  }
});

test('each CDF is nondecreasing and reaches 0.999 at the display range end', () => {
  for (const id of [...DISCRETE_IDS, ...CONTINUOUS_IDS]) {
    const p = defaultParams(id), D = DISTRIBUTIONS[id], r = displayRange(id, p);
    let prev = -1;
    for (let i = 0; i <= 200; i++) {
      const v = D.cdf(r.lo + ((r.hi - r.lo) * i) / 200, p);
      expect(v, id).toBeGreaterThanOrEqual(prev - 1e-15);
      prev = v;
    }
    expect(D.cdf(r.hi, p), id).toBeGreaterThanOrEqual(0.999);
  }
});

test('density is 0 off the support', () => {
  expect(DISTRIBUTIONS.geometric.density(2.5, defaultParams('geometric'))).toBe(0);
  expect(DISTRIBUTIONS.exp.density(-1, defaultParams('exp'))).toBe(0);
  expect(DISTRIBUTIONS.dunif.density(0, defaultParams('dunif'))).toBe(0);
});

test('fixParams keeps a < b and clamps', () => {
  expect(fixParams('dunif', { a: 6, b: 6 }, 'a')).toEqual({ a: 6, b: 7 });
  expect(fixParams('unif', { a: 10, b: 10 }, 'b')).toEqual({ a: 9.5, b: 10 });
  expect(fixParams('dunif', { a: 20, b: 20 }, 'a')).toEqual({ a: 19, b: 20 });
  expect(fixParams('binomial', { n: 99.4, p: 1.5 }, 'n')).toEqual({ n: 50, p: 1 });
  expect(fixParams('binomial', { n: 7.6, p: 0.2 }, 'n')).toEqual({ n: 8, p: 0.2 });
});

test('displayRange caps long tails at 150 bars', () => {
  expect(displayRange('negbinom', { r: 10, p: 0.05 })).toEqual({ lo: 10, hi: 159, truncated: true });
  expect(displayRange('geometric', defaultParams('geometric'))).toEqual({ lo: 1, hi: 38, truncated: false });
  expect(displayRange('dunif', defaultParams('dunif'))).toEqual({ lo: 1, hi: 6, truncated: false });
  expect(displayRange('beta', defaultParams('beta'))).toEqual({ lo: 0, hi: 1, truncated: false });
});

test('edge parameters stay finite', () => {
  const cases: [string, object, number][] = [['binomial', { n: 10, p: 0 }, 0], ['binomial', { n: 10, p: 1 }, 10], ['beta', { alpha: 0.5, beta: 0.5 }, 0.5], ['chisq', { k: 1 }, 2], ['weibull', { k: 0.5, lambda: 10 }, 5]];
  for (const [id, p, x] of cases) {
    const D = DISTRIBUTIONS[id];
    expect(Number.isFinite(D.density(x, p)), `${id} density`).toBe(true);
    for (const t of [0, 0.5, 1, 3, 10, 100]) expect(Number.isFinite(D.cdf(t, p)), `${id} cdf(${t})`).toBe(true);
  }
  expect(DISTRIBUTIONS.binomial.density(10, { n: 10, p: 1 })).toBe(1);
  expect(DISTRIBUTIONS.binomial.density(0, { n: 10, p: 0 })).toBe(1);
});

test('edgeInfinite names exploding edges', () => {
  const e = (id: string, p: object) => DISTRIBUTIONS[id].edgeInfinite(p);
  expect(e('beta', { alpha: 0.5, beta: 5 })).toBe('lo');
  expect(e('beta', { alpha: 2, beta: 0.5 })).toBe('hi');
  expect(e('beta', { alpha: 0.5, beta: 0.5 })).toBe('both');
  expect(e('chisq', { k: 1 })).toBe('lo');
  expect(e('chisq', { k: 2 })).toBe(null);
  expect(e('weibull', { k: 0.5, lambda: 10 })).toBe('lo');
  expect(e('exp', { lambda: 1 })).toBe(null);
});

test('quantile inverts the cdf', () => {
  expect(quantile('geometric', 0.5, defaultParams('geometric'))).toBe(4);
  expect(Math.abs(quantile('exp', 0.5, { lambda: 0.5 }) - 2 * Math.log(2))).toBeLessThan(1e-9);
});

test('sample uses the inverse cdf and stays in the support', () => {
  expect(sample('exp', { lambda: 0.5 }, () => 0.5)).toBeCloseTo(quantile('exp', 0.5, { lambda: 0.5 }), 12);
  for (const id of [...DISCRETE_IDS, ...CONTINUOUS_IDS]) {
    const p = defaultParams(id), { lo, hi } = DISTRIBUTIONS[id].support(p);
    for (let i = 0; i < 1000; i++) {
      const v = sample(id, p);
      expect(v >= lo && v <= hi, `${id}: ${v}`).toBe(true);
      if (DISTRIBUTIONS[id].kind === 'discrete') expect(Number.isInteger(v)).toBe(true);
    }
  }
});
