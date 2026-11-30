// The Unit 2 Rules card: probability rules worked with the casino's current events, and counting rules with n, k inputs.
import { fraction, reduced } from './casino.js';
import { comb, perm, withReplacement } from './counting.js';
import { tex, rich } from './dom.js';
import { codeTabs } from './code-tabs.js';
import { miniVenn } from './venn.js';

const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) (k === 'class' ? (e.className = v) : e.setAttribute(k, v)); e.append(...kids.filter((x) => x != null)); return e; };
const num = (x) => x.toLocaleString('en-US');
const f = (n, d) => `${n}/${d}`;
const NO_SQL = '-- SQL is not a good fit for probability rules; use R or Python.';

/** R and Python that check De Morgan's law on the actual sample space and events (outcomes quoted as strings). */
export function demorganSnippets(S, A, B) {
  const q = (xs) => xs.map((x) => `"${x}"`).join(', ');
  return {
    R: `S <- c(${q(S)})\nA <- c(${q(A)})\nB <- c(${q(B)})\nsetequal(setdiff(S, union(A, B)), intersect(setdiff(S, A), setdiff(S, B)))`,
    Python: `S = {${q(S)}}\nA = {${q(A)}}\nB = {${q(B)}}\nprint(S - (A | B) == (S - A) & (S - B))`,
  };
}

export const PROBABILITY_RULES = ['complement', 'union', 'conditional', 'multiplication', 'demorgan', 'total', 'bayes'];
export const COUNTING_RULES = ['multiplication_principle', 'permutations', 'combinations', 'replacement'];

/** Probability tab | Counting tab switch. viewof-compatible: .value is 'probability' or 'counting'. */
export function ruleSwitch(T) {
  const root = h('div', { class: 'sw-rule-switch', role: 'group', 'aria-label': T('rules.tabs') });
  const buttons = ['probability', 'counting'].map((id) => {
    const b = h('button', { type: 'button', 'data-ruletab': id, 'aria-pressed': String(id === 'probability') }, T(`rules.tab_${id}`));
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      root.value = id;
      root.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return b;
  });
  root.append(...buttons);
  root.value = 'probability';
  return root;
}

/** Number of coins in the dealer's pouch (2–5). viewof-compatible. */
export function nSelector(T, value = 2) {
  const root = h('label', { class: 'sw-n-selector' }, T('rules.n_label'));
  const select = h('select', { 'data-n': '' }, ...[2, 3, 4, 5].map((n) => h('option', { value: String(n) }, String(n))));
  select.value = String(value);
  select.addEventListener('change', () => { root.value = Number(select.value); root.dispatchEvent(new Event('input', { bubbles: true })); });
  root.append(select);
  root.value = value;
  return root;
}

export function probabilityPanel(id, s, labels, T, nNode, n) {
  const P = (k) => fraction(k, s.total);
  const worked = (src) => { const el = tex(src, true); el.classList.add('sw-worked'); return el; };
  const general = { complement: "P(A') = 1 - P(A)", union: String.raw`P(A \cup B) = P(A) + P(B) - P(A \cap B)`, conditional: String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)}`,
    multiplication: String.raw`P(A \cap B) = P(A \mid B)\,P(B)`, demorgan: String.raw`(A \cup B)' = A' \cap B' \qquad (A \cap B)' = A' \cup B'`,
    total: String.raw`P(H) = \sum_{i=1}^{n} P(H \mid C_i)\,P(C_i)`, bayes: String.raw`P(C_j \mid H) = \frac{P(H \mid C_j)\,P(C_j)}{\sum_{i=1}^{n} P(H \mid C_i)\,P(C_i)}` }[id];
  const parts = [];
  let code = null;
  const nB0 = s.nB === 0;
  if (id === 'complement') {
    parts.push(worked(String.raw`P(A') = 1 - ${f(s.nA, s.total)} = ${f(s.total - s.nA, s.total)}`), miniVenn(s, { shade: ['c', 'd'] }));
    code = { R: `pA <- ${s.nA}/${s.total}\n1 - pA`, Python: `pA = ${s.nA}/${s.total}\nprint(1 - pA)`, SQL: NO_SQL };
  } else if (id === 'union') {
    parts.push(worked(String.raw`P(A \cup B) = ${f(s.nA, s.total)} + ${f(s.nB, s.total)} - ${f(s.nAB, s.total)} = ${f(s.nAorB, s.total)}`),
      h('p', {}, rich(T('rules.union.trap'))), miniVenn(s, { shade: ['a', 'b', 'c'] }));
    code = { R: `${s.nA}/${s.total} + ${s.nB}/${s.total} - ${s.nAB}/${s.total}`, Python: `print(${s.nA}/${s.total} + ${s.nB}/${s.total} - ${s.nAB}/${s.total})`, SQL: NO_SQL };
  } else if (id === 'conditional') {
    parts.push(nB0
      ? h('p', { class: 'sw-worked' }, T('rules.conditional.undefined'))
      : worked(String.raw`P(A \mid B) = \frac{${f(s.nAB, s.total)}}{${f(s.nB, s.total)}} = \frac{${s.nAB}}{${s.nB}} = ${reduced(s.nAB, s.nB).replace(/^(\d+)\/(\d+)$/, '$1/$2')}`),
      h('p', {}, rich(T('rules.conditional.shrink'))), miniVenn(s, { shade: ['b'], dimOutside: 'B' }), h('p', {}, rich(T('rules.conditional.trap'))));
    code = { R: `${s.nAB} / ${s.nB}   # |A and B| / |B|`, Python: `print(${s.nAB} / ${s.nB})  # |A and B| / |B|`, SQL: NO_SQL };
  } else if (id === 'multiplication') {
    const indep = s.independent;
    const left = String.raw`P(A)\,P(B) = ${f(s.nA, s.total)} \cdot ${f(s.nB, s.total)} = ${f(s.nA * s.nB, s.total * s.total)}`;
    const right = String.raw`P(A \cap B) = ${f(s.nAB, s.total)} = ${f(s.nAB * s.total, s.total * s.total)}`;
    parts.push(nB0 ? null : worked(String.raw`P(A \cap B) = P(A \mid B)\,P(B) = ${reduced(s.nAB, s.nB)} \cdot ${f(s.nB, s.total)} = ${f(s.nAB, s.total)}`),
      h('p', {}, rich(T('rules.multiplication.check'))), tex(left, true), tex(right, true),
      h('p', { class: 'sw-verdict', 'data-independent': String(indep) }, rich(T(indep ? 'rules.multiplication.independent' : 'rules.multiplication.not_independent'))),
      s.disjoint && s.nA > 0 && s.nB > 0 ? h('p', { class: 'sw-disjoint-trap' }, rich(T('rules.multiplication.disjoint_trap'))) : null,
      miniVenn(s, { shade: ['b'] }));
    code = { R: `pA <- ${s.nA}/${s.total}; pB <- ${s.nB}/${s.total}; pAB <- ${s.nAB}/${s.total}\nisTRUE(all.equal(pA * pB, pAB))  # independent?`, Python: `from fractions import Fraction as F\npA, pB, pAB = F(${s.nA}, ${s.total}), F(${s.nB}, ${s.total}), F(${s.nAB}, ${s.total})\nprint(pA * pB == pAB)  # independent?`, SQL: NO_SQL };
  } else if (id === 'demorgan') {
    parts.push(worked(String.raw`|(A \cup B)'| = |A' \cap B'| = ${s.atoms.d.length} \qquad |(A \cap B)'| = |A' \cup B'| = ${s.atoms.a.length + s.atoms.c.length + s.atoms.d.length}`),
      h('div', { class: 'sw-mini-pair' }, miniVenn(s, { shade: ['d'] }), miniVenn(s, { shade: ['a', 'c', 'd'] })), h('p', { class: 'sw-note' }, T('rules.demorgan.pictures')));
    code = { ...demorganSnippets(labels.S ?? [], labels.Akeys ?? [], labels.Bkeys ?? []), SQL: NO_SQL };
  } else if (id === 'total' || id === 'bayes') {
    const terms = Array.from({ length: n }, (_, i) => String.raw`P(H \mid C_${i + 1})\,P(C_${i + 1})`).join(' + ');
    const src = id === 'total' ? String.raw`P(H) = ${terms}` : String.raw`P(C_1 \mid H) = \frac{P(H \mid C_1)\,P(C_1)}{${terms}}`;
    const expanded = tex(src, true);
    expanded.classList.add('sw-expanded');
    expanded.setAttribute('data-tex', src);
    expanded.setAttribute('data-terms', String(n));
    parts.push(nNode, expanded, h('p', {}, rich(T(`rules.${id}.see_coin`))));
    code = id === 'total'
      ? { R: `prior <- rep(1/${n}, ${n})            # chance of each coin\npH <- seq(0.5, 0.8, length.out = ${n})  # P(heads | coin)\nsum(pH * prior)`, Python: `prior = [1/${n}] * ${n}\npH = [0.5 + 0.3 * i / ${n - 1} for i in range(${n})]\nprint(sum(p * q for p, q in zip(pH, prior)))`, SQL: NO_SQL }
      : { R: `prior <- rep(1/${n}, ${n})\npH <- seq(0.5, 0.8, length.out = ${n})\npH * prior / sum(pH * prior)   # after one heads`, Python: `prior = [1/${n}] * ${n}\npH = [0.5 + 0.3 * i / ${n - 1} for i in range(${n})]\nw = [p * q for p, q in zip(pH, prior)]\nprint([x / sum(w) for x in w])  # after one heads`, SQL: NO_SQL };
  }
  return h('div', {},
    h('h3', {}, T(`rules.${id}.label`)),
    h('p', {}, rich(T(`rules.${id}.definition`))),
    h('p', {}, h('b', {}, T('rules.general'))), tex(general, true),
    id === 'total' || id === 'bayes' ? null : h('p', {}, h('b', {}, T('rules.with_yours', { a: labels.A, b: labels.B }))),
    ...parts,
    h('p', {}, h('b', {}, T('rules.try_it'))), codeTabs(code, T));
}

const COUNT_DEFAULTS = { multiplication_principle: [6, 2], permutations: [52, 3], combinations: [52, 5], replacement: [6, 2] };

export function countingPanel(id, T) {
  let [n, k] = COUNT_DEFAULTS[id];
  const result = h('div', { class: 'sw-count-result' });
  const code = h('div');
  const input = (which, value) => {
    const el = h('input', { type: 'number', min: '0', max: '60', step: '1', 'data-count': which, value: String(value) });
    // stopPropagation: the panel sits inside a concept card (an OJS viewof); a bubbling input would rebuild it.
    el.addEventListener('input', (e) => { e.stopPropagation(); const v = Math.max(0, Math.min(60, Math.floor(Number(el.value) || 0))); which === 'n' ? (n = v) : (k = v); update(); });
    return h('label', { class: 'sw-count-input' }, T(`rules.count_${which}`), el);
  };
  const general = { multiplication_principle: String.raw`n_1 \times n_2 \times \cdots \times n_k \quad (\text{here } n^k)`, permutations: String.raw`{}_nP_k = \frac{n!}{(n-k)!}`, combinations: String.raw`\binom{n}{k} = \frac{n!}{k!\,(n-k)!}`, replacement: String.raw`\text{with: } n^k \qquad \text{without: } \frac{n!}{(n-k)!}` }[id];
  function update() {
    let src, value;
    if (id === 'permutations') { value = perm(n, k); src = String.raw`{}_{${n}}P_{${k}} = \frac{${n}!}{${n - k < 0 ? '—' : n - k}!} = ${num(value)}`; }
    else if (id === 'combinations') { value = comb(n, k); src = String.raw`\binom{${n}}{${k}} = \frac{${n}!}{${k}!\,${n - k < 0 ? '—' : n - k}!} = ${num(value)}`; }
    else if (id === 'multiplication_principle') { value = withReplacement(n, k); src = String.raw`${Array(Math.max(k, 1)).fill(n).join(String.raw` \times `)} = ${num(value)}`; }
    else { value = withReplacement(n, k); src = String.raw`\text{with: } ${n}^{${k}} = ${num(value)} \qquad \text{without: } {}_{${n}}P_{${k}} = ${num(perm(n, k))}`; }
    result.replaceChildren(tex(src, true), h('p', { class: 'sw-note' }, num(value)));
    const R = { permutations: `factorial(${n}) / factorial(${n - k})`, combinations: `choose(${n}, ${k})`, multiplication_principle: `${n}^${k}`, replacement: `${n}^${k}            # with replacement\nfactorial(${n}) / factorial(${n - k})  # without` }[id];
    const Py = { permutations: `import math\nprint(math.perm(${n}, ${k}))`, combinations: `import math\nprint(math.comb(${n}, ${k}))`, multiplication_principle: `print(${n} ** ${k})`, replacement: `import math\nprint(${n} ** ${k})       # with replacement\nprint(math.perm(${n}, ${k}))  # without` }[id];
    code.replaceChildren(codeTabs({ R, Python: Py, SQL: '-- SQL is not a good fit for counting rules; use R or Python.' }, T));
  }
  update();
  return h('div', {},
    h('h3', {}, T(`rules.${id}.label`)),
    h('p', {}, rich(T(`rules.${id}.definition`))),
    h('p', {}, h('b', {}, T('rules.general'))), tex(general, true),
    h('div', { class: 'sw-count-inputs' }, input('n', n), input('k', k)),
    result, h('p', {}, rich(T(`rules.${id}.example`))),
    h('p', {}, h('b', {}, T('rules.try_it'))), code);
}
