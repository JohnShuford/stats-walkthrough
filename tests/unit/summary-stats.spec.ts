import { test, expect } from '@playwright/test';
import { parseNumbers, quantile7, quartileSteps, summarize } from '../../components/summary-stats.js';
import { fmt } from '../../components/format.js';

const DEFAULT = [-3, 2, 15, 18, 21, -12, 102, -17];

test('default dataset matches the spec', () => {
  const s = summarize(DEFAULT);
  expect(s.n).toBe(8);
  expect(fmt(s.mean)).toBe('15.75');
  expect(fmt(s.median)).toBe('8.5');
  expect(fmt(s.variance)).toBe('1407.9286');
  expect(fmt(s.sd)).toBe('37.5224');
  expect(s.q1).toBeCloseTo(-5.25, 12);
  expect(s.q3).toBeCloseTo(18.75, 12);
  expect(s.iqr).toBeCloseTo(24, 12);
  expect(s.lowerFence).toBeCloseTo(-41.25, 12);
  expect(s.upperFence).toBeCloseTo(54.75, 12);
  expect(s.outliers).toEqual([102]);
  expect(s.whiskerLow).toBe(-17);
  expect(s.whiskerHigh).toBe(21);
  expect(s.ss).toBeCloseTo(9855.5, 9);
});

test('removing the outlier', () => {
  const s = summarize(DEFAULT.filter((v) => v !== 102));
  expect(fmt(s.mean)).toBe('3.4286');
  expect(s.median).toBe(2);
});

test('odd n', () => {
  const s = summarize([5, 1, 3]);
  expect(s.median).toBe(3);
  expect(s.q1).toBe(2);
  expect(s.q3).toBe(4);
});

test('all values equal', () => {
  const s = summarize([4, 4, 4, 4]);
  expect(s.variance).toBe(0);
  expect(s.sd).toBe(0);
  expect(s.iqr).toBe(0);
  expect(s.outliers).toEqual([]);
});

test('decimals and negatives', () => {
  const x = [-2.5, 0.5, 1.25, 10];
  const s = summarize(x);
  const m = (-2.5 + 0.5 + 1.25 + 10) / 4;
  expect(s.mean).toBeCloseTo(2.3125, 12);
  expect(s.median).toBeCloseTo(0.875, 12);
  expect(s.variance).toBeCloseTo(x.reduce((a, v) => a + (v - m) ** 2, 0) / 3, 12);
});

test('too few values give NaN, not errors', () => {
  const one = summarize([7]);
  expect(one.mean).toBe(7);
  expect(Number.isNaN(one.variance)).toBe(true);
  expect(Number.isNaN(one.q1)).toBe(true);
  expect(Number.isNaN(summarize([]).mean)).toBe(true);
});

test('parseNumbers', () => {
  expect(parseNumbers('1, 2  3')).toEqual({ values: [1, 2, 3], bad: [] });
  expect(parseNumbers('1,,2')).toEqual({ values: [1, 2], bad: [] });
  expect(parseNumbers('abc, 4, 1e3, --3, .5')).toEqual({ values: [4, 0.5], bad: ['abc', '1e3', '--3'] });
  expect(parseNumbers('')).toEqual({ values: [], bad: [] });
});

test('quartileSteps shows the type-7 interpolation', () => {
  const sorted = [...DEFAULT].sort((a, b) => a - b);
  expect(quartileSteps(sorted, 0.25)).toEqual({ h: 2.75, lo: 2, hi: 3, frac: 0.75, xlo: -12, xhi: -3, value: -5.25 });
  expect(quantile7(sorted, 0.5)).toBe(8.5);
});
