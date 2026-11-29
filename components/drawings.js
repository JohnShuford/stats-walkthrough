// Line-drawn dice, cards, and coins (textbook style: ink on card white).
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const PIPS = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] };

export function dieFace(n, size = 28) {
  const svg = el('svg', { viewBox: '0 0 40 40', width: size, height: size, class: 'sw-die', role: 'img', 'aria-label': `die showing ${n}` });
  svg.append(el('rect', { x: 2, y: 2, width: 36, height: 36, rx: 7, class: 'sw-die-body' }));
  for (const [cx, cy] of PIPS[n]) svg.append(el('circle', { cx: cx * 10, cy: cy * 10, r: 3.6, class: 'sw-pip' }));
  return svg;
}

const SUIT = { S: '♠', H: '♥', D: '♦', C: '♣' };
const SUIT_NAME = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
export function cardFace(key, size = 34) {
  const rank = key.slice(0, -1), suit = key.slice(-1);
  const red = suit === 'H' || suit === 'D';
  const svg = el('svg', { viewBox: '0 0 30 42', width: size, height: (size * 42) / 30, class: `sw-card-face${red ? ' sw-red' : ''}`, role: 'img', 'aria-label': `${rank} of ${SUIT_NAME[suit]}` });
  svg.append(el('rect', { x: 1, y: 1, width: 28, height: 40, rx: 3, class: 'sw-card-body' }));
  const r = el('text', { x: 4, y: 12, class: 'sw-card-rank' }); r.textContent = rank; svg.append(r);
  const s = el('text', { x: 15, y: 31, 'text-anchor': 'middle', class: 'sw-card-suit' }); s.textContent = SUIT[suit]; svg.append(s);
  return svg;
}

export function coinFace(side, size = 30) {
  const svg = el('svg', { viewBox: '0 0 40 40', width: size, height: size, class: 'sw-coin', role: 'img', 'aria-label': side === 'H' ? 'heads' : 'tails' });
  svg.append(el('circle', { cx: 20, cy: 20, r: 17, class: 'sw-coin-body' }));
  svg.append(el('circle', { cx: 20, cy: 20, r: 13, class: 'sw-coin-rim' }));
  const t = el('text', { x: 20, y: 25.5, 'text-anchor': 'middle', class: 'sw-coin-letter' }); t.textContent = side; svg.append(t);
  return svg;
}

/** The right drawing for an outcome key in a game. */
export function outcomeFace(game, key, size) {
  if (game === 'die') return dieFace(Number(key), size);
  if (game === 'card') return cardFace(key, size);
  const span = document.createElement('span');
  span.className = 'sw-dice-pair';
  for (const d of key.split('-')) span.append(dieFace(Number(d), size));
  return span;
}
