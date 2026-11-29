import { test, expect } from '@playwright/test';
import { fmt, paren, fill, richText } from '../../components/format.js';

test('fmt rounds to 4 decimals and drops trailing zeros', () => {
  expect(fmt(1407.928571)).toBe('1407.9286');
  expect(fmt(-0.00001)).toBe('0');
  expect(fmt(2.5)).toBe('2.5');
  expect(fmt(NaN)).toBe('—');
  expect(fmt(Infinity)).toBe('—');
});

test('paren wraps negatives', () => {
  expect(paren(-3)).toBe('(-3)');
  expect(paren(4)).toBe('4');
});

test('fill replaces named placeholders and refuses missing ones', () => {
  expect(fill('{day} of {n}', { day: 7, n: 8 })).toBe('7 of 8');
  expect(() => fill('{day} of {n}', { day: 7 })).toThrow('missing placeholder: n');
});

test('richText converts marks, escapes HTML, and detects drafts', () => {
  expect(richText('DRAFT The [mean]{.hl-def} <b>')).toEqual({ draft: true, html: 'The <span class="hl-def">mean</span> &lt;b&gt;' });
  expect(richText('[Trap:]{.hl-trap} **n − 1** and [big]{.hl}')).toEqual({ draft: false, html: '<span class="hl-trap">Trap:</span> <b>n − 1</b> and <span class="hl">big</span>' });
  expect(richText('use `var(x)` and $\\bar{x}$').html).toBe('use <code>var(x)</code> and <span class="sw-tex">\\bar{x}</span>');
});
