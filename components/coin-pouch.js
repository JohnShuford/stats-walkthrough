// The dealer's pouch of n coins: Total Probability predicts the next flip, Bayes updates which coin is in play.
// Changing any slider starts a new round (new secret coin, no flips).
import { posterior, totalHeads } from './bayes.js';
import { fmt } from './format.js';
import { tex, rich } from './dom.js';
import { coinFace } from './drawings.js';

const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) (k === 'class' ? (e.className = v) : e.setAttribute(k, v)); e.append(...kids.filter((x) => x != null)); return e; };
const round2 = (x) => Math.round(x * 100) / 100;

export function coinPouch(n, T) {
  const pHeads = Array.from({ length: n }, (_, i) => round2(0.5 + (0.3 * i) / (n - 1)));
  let priors = Array(n).fill(1 / n);
  let flips = [], secret = 0, lastValid = [...priors], revealed = false;

  const root = h('div', { class: 'sw-coins', id: 'sw-coin-pouch' });
  const rows = h('div', { class: 'sw-coin-rows' });
  const controls = h('div', { class: 'sw-coin-controls' });
  const history = h('div', { class: 'sw-flip-history', 'aria-live': 'polite' });
  const impossible = h('p', { class: 'sw-impossible', hidden: '' }, T('coin.impossible'));
  const nextHeads = h('p', { class: 'sw-next-heads' });
  const worked = h('div', { class: 'sw-coin-worked' });
  const revealBox = h('p', { class: 'sw-revealed', hidden: '' });

  const pick = () => { let u = Math.random(), i = 0; while (i < n - 1 && u >= priors[i]) { u -= priors[i]; i++; } return i; };
  const newRound = () => { flips = []; secret = pick(); revealed = false; lastValid = [...priors]; render(); };

  const sliders = pHeads.map((_, i) => {
    const p = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(pHeads[i]), 'data-coin-p': String(i + 1), 'aria-label': `${T('coin.coin', { coin: i + 1 })}: ${T('coin.p_heads')}` });
    const q = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(priors[i]), 'data-coin-prior': String(i + 1), 'aria-label': `${T('coin.coin', { coin: i + 1 })}: ${T('coin.prior')}` });
    p.addEventListener('input', () => { pHeads[i] = Number(p.value); newRound(); });
    q.addEventListener('input', () => {
      const v = Math.min(1, Math.max(0, Number(q.value)));
      const rest = priors.reduce((a, x, j) => (j === i ? a : a + x), 0);
      priors = priors.map((x, j) => (j === i ? v : rest > 0 ? (x / rest) * (1 - v) : (1 - v) / (n - 1)));
      newRound();
    });
    return { p, q };
  });

  const flipBtns = [1, 10].map((k) => {
    const b = h('button', { type: 'button', 'data-flip': String(k) }, T('coin.flip', { rolls: k }));
    b.addEventListener('click', () => { for (let j = 0; j < k; j++) flips.push(Math.random() < pHeads[secret] ? 'H' : 'T'); render(); });
    return b;
  });
  const reveal = h('button', { type: 'button', 'data-reveal': '' }, T('coin.reveal'));
  reveal.addEventListener('click', () => { revealed = true; render(); });
  const again = h('button', { type: 'button', 'data-new-round': '', class: 'sw-reset' }, T('coin.new_round'));
  again.addEventListener('click', newRound);
  controls.append(...flipBtns, reveal, again);

  function render() {
    const res = posterior(priors, pHeads, flips);
    impossible.hidden = res.probs !== null;
    const probs = res.probs ?? lastValid;
    if (res.probs) lastValid = res.probs;
    const heads = flips.filter((f) => f === 'H').length;
    rows.replaceChildren(...pHeads.map((ph, i) => {
      sliders[i].p.value = String(ph);
      sliders[i].q.value = String(round2(priors[i] * 10000) / 10000);
      const bar = h('div', { class: 'sw-bar' }, h('div', { class: 'sw-bar-fill', style: `width:${(probs[i] * 100).toFixed(1)}%` }));
      return h('div', { class: 'sw-coin-row', 'data-coin': String(i + 1) },
        h('div', { class: 'sw-coin-name' }, coinFace('H', 26), T('coin.coin', { coin: i + 1 })),
        h('label', {}, T('coin.p_heads'), sliders[i].p, h('span', { class: 'sw-num' }, fmt(ph))),
        h('label', {}, T('coin.prior'), sliders[i].q, h('span', { class: 'sw-num' }, fmt(priors[i]))),
        h('div', { class: 'sw-coin-post' }, h('span', { class: 'sw-label' }, T('coin.posterior')), bar, h('span', { class: 'sw-num', 'data-posterior': String(i + 1) }, fmt(probs[i]))));
    }));
    history.replaceChildren(
      h('div', { class: 'sw-flip-faces' }, ...flips.slice(-20).map((f) => coinFace(f, 22))),
      h('p', { class: 'sw-note' }, flips.length ? T('coin.history', { rolls: flips.length, a: heads, b: flips.length - heads }) : T('coin.none')));
    const next = totalHeads(probs, pHeads);
    nextHeads.replaceChildren(h('b', {}, T('coin.next_heads')), ' ', h('span', { 'data-next-heads': '' }, fmt(next)),
      tex(String.raw`\;=\; ${probs.map((q, i) => String.raw`${fmt(pHeads[i])} \cdot ${fmt(q)}`).join(' + ')}`));
    // Bayes as a table: prior × likelihood → normalize.
    const like = pHeads.map((ph) => ph ** heads * (1 - ph) ** (flips.length - heads));
    const prod = like.map((l, i) => l * priors[i]);
    const total = prod.reduce((a, x) => a + x, 0);
    worked.replaceChildren(
      h('p', {}, rich(T('coin.bayes_intro'))),
      tex(String.raw`P(C_j \mid \text{flips}) = \frac{P(\text{flips} \mid C_j)\,P(C_j)}{\sum_i P(\text{flips} \mid C_i)\,P(C_i)}`, true),
      h('div', { class: 'sw-scroll' }, h('table', { class: 'sw-devtable' },
        h('thead', {}, h('tr', {}, h('th', {}, T('coin.col_coin')), h('th', {}, T('coin.col_prior')), h('th', {}, T('coin.col_likelihood')), h('th', {}, T('coin.col_product')), h('th', {}, T('coin.col_posterior')))),
        h('tbody', {}, ...pHeads.map((ph, i) => h('tr', {}, h('td', {}, String(i + 1)), h('td', {}, fmt(priors[i])),
          h('td', {}, tex(String.raw`${fmt(ph)}^{${heads}}\,(1-${fmt(ph)})^{${flips.length - heads}} = ${fmt(like[i])}`)),
          h('td', {}, fmt(prod[i])), h('td', {}, total > 0 ? fmt(prod[i] / total) : '—')))))));
    revealBox.hidden = !revealed;
    revealBox.textContent = T('coin.revealed', { coin: secret + 1 });
  }

  // Test hook: replace the flip history with a fixed sequence.
  window.__swCoinFlips = (seq) => { flips = [...seq]; render(); };
  root.append(rows, controls, history, impossible, nextHeads, revealBox, worked);
  newRound();
  return root;
}
