import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import { lnGamma, lnBeta, gammaP, betaI } from '../../components/special.js';

const REF = JSON.parse(fs.readFileSync('tests/fixtures/unit3-reference.json', 'utf8')).special;
const close = (got: number, want: number, label: string) => {
  const tol = Math.abs(want) < 1e-4 ? 1e-14 : 1e-10 * Math.abs(want);
  expect(Math.abs(got - want), `${label}: got ${got}, want ${want}`).toBeLessThanOrEqual(tol);
};

test('lnGamma matches R lgamma', () => {
  for (const { x, v } of REF.lgamma) close(lnGamma(x), v, `lgamma(${x})`);
  expect(lnGamma(1)).toBeCloseTo(0, 14);
  close(lnGamma(0.5), Math.log(Math.sqrt(Math.PI)), 'lgamma(0.5)');
});

test('lnBeta agrees with lnGamma', () => {
  close(lnBeta(2, 5), Math.log(1 / 30), 'lbeta(2,5)');
});

test('gammaP matches R pgamma', () => {
  for (const { a, x, v } of REF.pgamma) close(gammaP(a, x), v, `pgamma(${x}, ${a})`);
  expect(gammaP(2, 0)).toBe(0);
  expect(gammaP(2, -1)).toBe(0);
});

test('betaI matches R pbeta', () => {
  for (const { x, a, b, v } of REF.pbeta) close(betaI(x, a, b), v, `pbeta(${x}, ${a}, ${b})`);
  expect(betaI(0, 2, 5)).toBe(0);
  expect(betaI(1, 2, 5)).toBe(1);
});

test('betaI symmetry: I_x(a,b) + I_{1-x}(b,a) = 1', () => {
  for (const [x, a, b] of [[0.2, 2, 5], [0.7, 0.5, 3], [0.95, 10, 0.5]]) expect(Math.abs(betaI(x, a, b) + betaI(1 - x, b, a) - 1)).toBeLessThan(1e-12);
});
