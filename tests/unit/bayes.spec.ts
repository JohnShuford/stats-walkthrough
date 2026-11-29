import { test, expect } from '@playwright/test';
import { posterior, totalHeads, normalize } from '../../components/bayes.js';

const PRI = [0.5, 0.5], PH = [0.5, 0.8];

test('default coins', () => {
  expect(totalHeads(PRI, PH)).toBeCloseTo(0.65, 12);
  expect(posterior(PRI, PH, ['H']).probs![1]).toBeCloseTo(0.6154, 4);
  expect(posterior(PRI, PH, ['H', 'H']).probs![1]).toBeCloseTo(0.7191, 4);
  expect(posterior(PRI, PH, ['H', 'T']).probs![1]).toBeCloseTo(0.3902, 4);
  expect(posterior(PRI, PH, []).probs).toEqual(PRI);
});

test('edge cases stay valid', () => {
  const p = posterior([0.5, 0.5], [0.5, 1], ['T']).probs!;
  expect(p).toEqual([1, 0]);
  expect(posterior([0.5, 0.5], [1, 1], ['T']).probs).toBeNull();
  expect(posterior([0, 1], [0.5, 0.8], ['H']).probs![0]).toBe(0);
  expect(normalize([1, 3])).toEqual([0.25, 0.75]);
});
