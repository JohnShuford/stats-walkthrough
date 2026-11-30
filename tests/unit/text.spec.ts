import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import yaml from 'js-yaml';
import { createText } from '../../components/text.js';

const SOURCE = fs.readFileSync('units/01-eda-text.yml', 'utf8');
const ALLOWED = new Set(['n', 'k', 'start', 'nA', 'nB', 'tables', 'day', 'count', 'tokens', 'value', 'game', 'a', 'b', 'ab', 'rolls', 'coin', 'p', 'x']);

test('the Unit 1 text file loads and looks keys up', () => {
  const T = createText(SOURCE, yaml.load);
  expect(T('stats.mean.label').length).toBeGreaterThan(0);
  expect(() => T('nope.not.here')).toThrow('missing text: nope.not.here');
});

test('used() records every key looked up', () => {
  const T = createText(SOURCE, yaml.load);
  T('stats.mean.label');
  T('stats.median.label');
  expect(T.used().sort()).toEqual(['stats.mean.label', 'stats.median.label']);
});

test('placeholders are filled', () => {
  const T = createText('a:\n  b: "{day} of {n}"\n', yaml.load);
  expect(T('a.b', { day: 7, n: 8 })).toBe('7 of 8');
});

for (const file of fs.readdirSync('units').filter((f) => f.endsWith('-text.yml'))) test(`every value in ${file} is a non-empty string using only known placeholders`, () => {
  const T = createText(fs.readFileSync(`units/${file}`, 'utf8'), yaml.load);
  expect(T.keys().length).toBeGreaterThan(20);
  for (const key of T.keys()) {
    const raw = T.raw(key);
    expect(typeof raw, key).toBe('string');
    expect(raw.trim().length, key).toBeGreaterThan(0);
    for (const [, name] of raw.matchAll(/\{(\w+)\}/g)) expect(ALLOWED.has(name), `${key}: {${name}}`).toBe(true);
  }
});

test('required keys exist', () => {
  const T = createText(SOURCE, yaml.load);
  const keys = new Set(T.keys());
  const required = [
    ...['mean', 'median', 'variance', 'sd'].flatMap((s) => ['label', 'definition', 'deeper'].map((f) => `stats.${s}.${f}`)),
    'stats.variance.trap',
    ...['label', 'count_one', 'count_many', 'ignoring', 'need_two'].map((f) => `editor.${f}`),
    ...['mean', 'median', 'sd'].map((f) => `tiles.${f}`),
    ...['show_math', 'go_deeper', 'try_it', 'try_it_note', 'equation', 'using_data'].map((f) => `card.${f}`),
    'card.median.sort_first', 'card.variance.step1', 'card.variance.step2', 'card.variance.step3',
    ...['aria', 'need_two', 'help', 'quartile_note', 'close'].map((f) => `box.${f}`),
    ...['q1', 'median', 'q3', 'iqr', 'lower_fence', 'upper_fence', 'whiskers', 'outliers'].flatMap((p) => ['label', 'title', 'plain'].map((f) => `box.${p}.${f}`)),
    ...['aria', 'start', 'legend', 'reset', 'groups.day', 'groups.night', 'you'].map((f) => `sampling.${f}`),
    ...['census', 'simple_random', 'systematic', 'stratified', 'cluster', 'convenience'].map((m) => `sampling.methods.${m}.button`),
  ];
  for (const k of required) expect(keys.has(k), k).toBe(true);
});
