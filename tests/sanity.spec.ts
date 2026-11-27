import { test, expect } from '@playwright/test';
import fs from 'node:fs';

test('site was built', () => {
  expect(fs.existsSync('_site/index.html')).toBe(true);
});
