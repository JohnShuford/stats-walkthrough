// Sample spaces, events, and exact probabilities for the Unit 2 casino. Pure: no window, no DOM.

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['S', 'H', 'D', 'C'];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

export const GAMES = {
  die: { outcomes: range(1, 6).map(String) },
  twoDice: { outcomes: range(1, 6).flatMap((a) => range(1, 6).map((b) => `${a}-${b}`)) },
  card: { outcomes: SUITS.flatMap((s) => RANKS.map((r) => `${r}${s}`)) },
};

const dice = (key) => key.split('-').map(Number);
const rank = (key) => key.slice(0, -1);
const suit = (key) => key.slice(-1);

export const EVENTS = {
  die: [
    { id: 'even', test: (k) => Number(k) % 2 === 0 },
    { id: 'gt3', test: (k) => Number(k) > 3 },
    { id: 'prime', test: (k) => [2, 3, 5].includes(Number(k)) },
    { id: 'six', test: (k) => k === '6' },
    { id: 'le2', test: (k) => Number(k) <= 2 },
  ],
  twoDice: [
    { id: 'sum7', test: (k) => dice(k)[0] + dice(k)[1] === 7 },
    { id: 'doubles', test: (k) => dice(k)[0] === dice(k)[1] },
    { id: 'sum10', test: (k) => dice(k)[0] + dice(k)[1] >= 10 },
    { id: 'first6', test: (k) => dice(k)[0] === 6 },
    { id: 'any6', test: (k) => dice(k).includes(6) },
  ],
  card: [
    { id: 'heart', test: (k) => suit(k) === 'H' },
    { id: 'face', test: (k) => ['J', 'Q', 'K'].includes(rank(k)) },
    { id: 'king', test: (k) => rank(k) === 'K' },
    { id: 'red', test: (k) => ['H', 'D'].includes(suit(k)) },
    { id: 'ace', test: (k) => rank(k) === 'A' },
  ],
};

export function eventKeys(game, id) {
  const ev = EVENTS[game].find((e) => e.id === id);
  if (!ev) throw new Error(`unknown event ${game}.${id}`);
  return GAMES[game].outcomes.filter(ev.test);
}

/** Counts, atoms (the four Venn regions), and probabilities for events A and B (arrays of outcome keys). */
export function summarizeEvents(game, A, B) {
  const S = GAMES[game].outcomes;
  const inA = new Set(A), inB = new Set(B);
  const atoms = { a: [], b: [], c: [], d: [] };
  for (const k of S) atoms[inA.has(k) ? (inB.has(k) ? 'b' : 'a') : (inB.has(k) ? 'c' : 'd')].push(k);
  const total = S.length;
  const nA = atoms.a.length + atoms.b.length, nB = atoms.b.length + atoms.c.length, nAB = atoms.b.length;
  const nAorB = nA + nB - nAB;
  return {
    total, nA, nB, nAB, nAorB, atoms,
    pA: nA / total, pB: nB / total, pAB: nAB / total, pAorB: nAorB / total,
    pAgivenB: nB ? nAB / nB : NaN,
    pBgivenA: nA ? nAB / nA : NaN,
    independent: nAB * total === nA * nB,
    disjoint: nAB === 0,
  };
}

/** The 13 set expressions from Delta's sketch, as unions of the four atoms. */
export const EXPRESSIONS = [
  { id: 'A', tex: 'A', atoms: ['a', 'b'] },
  { id: 'B', tex: 'B', atoms: ['b', 'c'] },
  { id: 'AandB', tex: String.raw`A \cap B`, atoms: ['b'], name: true },
  { id: 'empty', tex: String.raw`\varnothing`, atoms: [], name: true },
  { id: 'notA', tex: "A'", atoms: ['c', 'd'], name: true },
  { id: 'notB', tex: "B'", atoms: ['a', 'd'], name: true },
  { id: 'AorB', tex: String.raw`A \cup B`, atoms: ['a', 'b', 'c'], name: true },
  { id: 'AnotB', tex: String.raw`A \cap B'`, atoms: ['a'] },
  { id: 'notAandB', tex: String.raw`A' \cap B`, atoms: ['c'] },
  { id: 'AornotB', tex: String.raw`A \cup B'`, atoms: ['a', 'b', 'd'] },
  { id: 'notAorB', tex: String.raw`A' \cup B`, atoms: ['b', 'c', 'd'] },
  { id: 'neither', tex: String.raw`A' \cap B'`, atoms: ['d'], name: true },
  { id: 'notboth', tex: String.raw`A' \cup B'`, atoms: ['a', 'c', 'd'], name: true },
];

export const atomExpression = (atom) => ({ a: 'AnotB', b: 'AandB', c: 'notAandB', d: 'neither' }[atom]);

const gcd = (a, b) => (b ? gcd(b, a % b) : a);
export const fraction = (n, d) => `${n}/${d}`;
export function reduced(n, d) {
  if (n === 0) return '0';
  const g = gcd(n, d);
  return d / g === 1 ? String(n / g) : `${n / g}/${d / g}`;
}
export function probText(n, d) {
  const r = Math.round((n / d) * 10000) / 10000;
  return `${fraction(n, d)} ≈ ${r === 0 ? '0' : String(r)}`;
}
