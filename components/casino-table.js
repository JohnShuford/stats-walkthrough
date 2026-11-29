// The casino table: pick a game and events A and B, roll, and watch the tally approach the true probabilities.
// OJS viewof-compatible: .value = { game, A: { id, keys }, B: { id, keys } }.
import { GAMES, EVENTS, eventKeys, summarizeEvents } from './casino.js';
import { outcomeFace } from './drawings.js';

const pct = (x) => (Number.isFinite(x) ? `${Math.round(x * 1000) / 10}%` : '—');
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) (k === 'class' ? (e.className = v) : e.setAttribute(k, v)); e.append(...kids); return e; };

export function casinoTable(T, { coinTarget = '#casino-coin' } = {}) {
  const root = h('div', { class: 'sw-casino' });
  const state = { game: 'die', A: { id: 'even', keys: eventKeys('die', 'even') }, B: { id: 'gt3', keys: eventKeys('die', 'gt3') } };
  let log = [];

  const emit = () => {
    root.value = { game: state.game, A: { ...state.A }, B: { ...state.B } };
    root.dispatchEvent(new Event('input', { bubbles: true }));
  };

  // Game buttons
  const games = h('div', { class: 'sw-casino-games', role: 'group', 'aria-label': T('table.game') });
  const gameButtons = ['die', 'twoDice', 'card'].map((g) => {
    const b = h('button', { type: 'button', 'data-game': g, 'aria-pressed': String(g === state.game) }, T(`games.${g}`));
    b.addEventListener('click', () => setGame(g));
    return b;
  });
  const coinBtn = h('button', { type: 'button', 'data-game': 'coin', 'aria-pressed': 'false' }, T('games.coin'));
  coinBtn.addEventListener('click', () => document.querySelector(coinTarget)?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  games.append(h('span', { class: 'sw-casino-label' }, T('table.game')), ...gameButtons, coinBtn);

  // Event pickers
  const pickers = h('div', { class: 'sw-casino-events' });
  const faceRows = {};
  const selects = {};
  for (const which of ['A', 'B']) {
    const select = h('select', { 'data-event': which, 'aria-label': T(`table.event_${which}`) });
    select.addEventListener('change', () => setEvent(which, select.value));
    selects[which] = select;
    const row = h('div', { class: 'sw-faces', 'data-faces': which, role: 'group', 'aria-label': T('table.faces', { a: which }) });
    faceRows[which] = row;
    pickers.append(h('label', { class: 'sw-casino-pick' }, h('span', { class: `sw-event-tag sw-event-${which}` }, T(`table.event_${which}`)), select), row);
  }

  // Rolling
  const rolls = h('div', { class: 'sw-casino-rolls' });
  const rollButtons = [1, 10, 100].map((n) => {
    const b = h('button', { type: 'button', 'data-roll': String(n) });
    b.addEventListener('click', () => roll(n));
    return b;
  });
  const reset = h('button', { type: 'button', class: 'sw-reset' }, T('table.reset'));
  reset.addEventListener('click', () => { log = []; render(); });
  const recent = h('div', { class: 'sw-recent', 'aria-live': 'polite' });
  rolls.append(...rollButtons, reset);

  const tally = h('div', { class: 'sw-tally' });
  const rollLog = h('span', { class: 'sw-roll-log', hidden: '' });

  function setGame(g) {
    state.game = g;
    const [first, second] = EVENTS[g];
    state.A = { id: first.id, keys: eventKeys(g, first.id) };
    state.B = { id: (g === 'die' ? EVENTS[g][1] : second).id, keys: eventKeys(g, (g === 'die' ? EVENTS[g][1] : second).id) };
    log = [];
    render();
    emit();
  }
  function setEvent(which, id) {
    if (id === 'custom') state[which] = { id: 'custom', keys: [...state[which].keys] };
    else state[which] = { id, keys: eventKeys(state.game, id) };
    render();
    emit();
  }
  function toggleFace(which, face) {
    const keys = new Set(state[which].keys);
    keys.has(face) ? keys.delete(face) : keys.add(face);
    state[which] = { id: 'custom', keys: GAMES.die.outcomes.filter((k) => keys.has(k)) };
    render();
    emit();
  }
  function roll(n) {
    const S = GAMES[state.game].outcomes;
    for (let i = 0; i < n; i++) log.push(S[Math.floor(Math.random() * S.length)]);
    render();
  }

  function render() {
    gameButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.game === state.game)));
    for (const which of ['A', 'B']) {
      const select = selects[which];
      const options = EVENTS[state.game].map((e) => h('option', { value: e.id }, T(`events.${e.id}`)));
      if (state.game === 'die') options.push(h('option', { value: 'custom' }, T('events.custom')));
      select.replaceChildren(...options);
      select.value = state[which].id;
      const row = faceRows[which];
      row.replaceChildren();
      row.hidden = state[which].id !== 'custom';
      if (!row.hidden) {
        for (const k of GAMES.die.outcomes) {
          const on = state[which].keys.includes(k);
          const b = h('button', { type: 'button', 'data-face': k, 'aria-pressed': String(on), 'aria-label': T('table.face', { a: k }) }, outcomeFace('die', k, 26));
          b.addEventListener('click', () => toggleFace(which, k));
          row.append(b);
        }
      }
    }
    const isCard = state.game === 'card';
    rollButtons.forEach((b) => (b.textContent = T(isCard ? 'table.draw' : 'table.roll', { rolls: b.dataset.roll })));
    recent.replaceChildren(...log.slice(-8).map((k) => outcomeFace(state.game, k, 26)));
    if (!log.length) recent.append(h('span', { class: 'sw-note' }, T(isCard ? 'table.none_drawn' : 'table.none_rolled')));

    const s = summarizeEvents(state.game, state.A.keys, state.B.keys);
    const inA = new Set(state.A.keys), inB = new Set(state.B.keys);
    const obs = { A: log.filter((k) => inA.has(k)).length, B: log.filter((k) => inB.has(k)).length, AB: log.filter((k) => inA.has(k) && inB.has(k)).length };
    const theory = { A: s.pA, B: s.pB, AB: s.pAB };
    const row = (k, label) => h('tr', { 'data-tally': k },
      h('th', { scope: 'row' }, label),
      h('td', {}, String(obs[k])),
      h('td', {}, log.length ? pct(obs[k] / log.length) : '—'),
      h('td', {}, pct(theory[k])));
    tally.replaceChildren(h('table', {},
      h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, T('tally.count')), h('th', {}, T('tally.observed')), h('th', {}, T('tally.theory')))),
      h('tbody', {}, row('A', 'A'), row('B', 'B'), row('AB', 'A ∩ B'))),
      h('p', { class: 'sw-note', 'data-tally': 'rolls' }, T(isCard ? 'tally.draws' : 'tally.rolls', { rolls: log.length })));
    const counts = {};
    for (const k of log) counts[k] = (counts[k] ?? 0) + 1;
    rollLog.dataset.counts = JSON.stringify(counts);
  }

  root.append(games, pickers, h('div', { class: 'sw-casino-play' }, rolls, recent), tally, rollLog);
  render();
  root.value = { game: state.game, A: { ...state.A }, B: { ...state.B } };
  return root;
}
