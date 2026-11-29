import { test, expect } from '@playwright/test';
import { comb, perm, withReplacement } from '../../components/counting.js';

test('counting', () => {
  expect(comb(52, 5)).toBe(2598960);
  expect(perm(52, 3)).toBe(132600);
  expect(withReplacement(6, 2)).toBe(36);
  expect(comb(5, 0)).toBe(1);
  expect(comb(5, 6)).toBe(0);
  expect(perm(5, 0)).toBe(1);
  expect(perm(5, 6)).toBe(0);
});
