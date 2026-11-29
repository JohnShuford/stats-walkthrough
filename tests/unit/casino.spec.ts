import { test, expect } from '@playwright/test';
import { GAMES, EVENTS, eventKeys, summarizeEvents, EXPRESSIONS, atomExpression, fraction, reduced, probText } from '../../components/casino.js';

test('game sizes', () => {
  expect(GAMES.die.outcomes).toHaveLength(6);
  expect(GAMES.twoDice.outcomes).toHaveLength(36);
  expect(GAMES.card.outcomes).toHaveLength(52);
  expect(GAMES.card.outcomes).toContain('QH');
  expect(GAMES.card.outcomes).toContain('10S');
});

test('event sizes', () => {
  const sizes: Record<string, [string, number][]> = {
    die: [['even', 3], ['gt3', 3], ['prime', 3], ['six', 1], ['le2', 2]],
    twoDice: [['sum7', 6], ['doubles', 6], ['sum10', 6], ['first6', 6], ['any6', 11]],
    card: [['heart', 13], ['face', 12], ['king', 4], ['red', 26], ['ace', 4]],
  };
  for (const [game, list] of Object.entries(sizes)) {
    expect(EVENTS[game].map((e: any) => e.id)).toEqual(list.map(([id]) => id));
    for (const [id, n] of list) expect(eventKeys(game, id), `${game}.${id}`).toHaveLength(n);
  }
  expect(eventKeys('die', 'prime')).toEqual(['2', '3', '5']);
});

test('one die: even and greater than 3', () => {
  const s = summarizeEvents('die', eventKeys('die', 'even'), eventKeys('die', 'gt3'));
  expect([s.total, s.nA, s.nB, s.nAB, s.nAorB]).toEqual([6, 3, 3, 2, 4]);
  expect(s.pAgivenB).toBeCloseTo(2 / 3, 12);
  expect(s.independent).toBe(false);
  expect(s.disjoint).toBe(false);
  expect(s.atoms).toEqual({ a: ['2'], b: ['4', '6'], c: ['5'], d: ['1', '3'] });
});

test('two dice: sum 7 and first die 6 are independent', () => {
  const s = summarizeEvents('twoDice', eventKeys('twoDice', 'sum7'), eventKeys('twoDice', 'first6'));
  expect([s.nA, s.nB, s.nAB]).toEqual([6, 6, 1]);
  expect(s.independent).toBe(true);
});

test('cards: heart and face card are independent', () => {
  const s = summarizeEvents('card', eventKeys('card', 'heart'), eventKeys('card', 'face'));
  expect([s.nA, s.nB, s.nAB]).toEqual([13, 12, 3]);
  expect(s.independent).toBe(true);
});

test('disjoint is not independent', () => {
  const s = summarizeEvents('die', eventKeys('die', 'six'), eventKeys('die', 'le2'));
  expect(s.disjoint).toBe(true);
  expect(s.independent).toBe(false);
});

test('empty B: conditional is undefined, nothing throws', () => {
  const s = summarizeEvents('die', ['1', '2'], []);
  expect(Number.isNaN(s.pAgivenB)).toBe(true);
  expect(s.nAorB).toBe(2);
});

test('expressions shade the right atoms and counts', () => {
  const ids = EXPRESSIONS.map((e: any) => e.id);
  expect(ids).toEqual(['A', 'B', 'AandB', 'empty', 'notA', 'notB', 'AorB', 'AnotB', 'notAandB', 'AornotB', 'notAorB', 'neither', 'notboth']);
  const s = summarizeEvents('die', eventKeys('die', 'even'), eventKeys('die', 'gt3'));
  const count = (id: string) => EXPRESSIONS.find((e: any) => e.id === id)!.atoms.reduce((n: number, a: 'a' | 'b' | 'c' | 'd') => n + s.atoms[a].length, 0);
  expect([count('A'), count('AnotB'), count('neither'), count('notboth'), count('AorB'), count('empty'), count('AornotB')]).toEqual([3, 1, 2, 4, 4, 0, 5]);
  expect(EXPRESSIONS.find((e: any) => e.id === 'neither')!.atoms).toEqual(['d']);
});

test('atoms map to their atomic expressions', () => {
  expect(['a', 'b', 'c', 'd'].map(atomExpression)).toEqual(['AnotB', 'AandB', 'notAandB', 'neither']);
});

test('fraction helpers', () => {
  expect(fraction(2, 6)).toBe('2/6');
  expect(reduced(2, 6)).toBe('1/3');
  expect(reduced(0, 6)).toBe('0');
  expect(reduced(6, 6)).toBe('1');
  expect(probText(2, 6)).toBe('2/6 ≈ 0.3333');
});
