// The Unit 3 distribution panel (fills a concept card) and the PMF / CDF strip.
// The panel owns its parameters, selection, and view, so dragging redraws without an OJS round trip.
// It never lets an `input` event bubble: it sits inside a concept card, an OJS viewof, and a bubbling
// input would make OJS rebuild the panel (see the Unit 2 counting-panel fix).
import { DISTRIBUTIONS, defaultParams, fixParams, displayRange, sample } from './distributions.js';
import { distSnippets } from './dist-snippets.js';
import { distChart, simHistogram, s } from './dist-chart.js';
import { toggleGroup } from './toggle-group.js';
import { codeTabs } from './code-tabs.js';
import { tex, rich } from './dom.js';
import { fmt } from './format.js';

const h = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) (k === 'class' ? (e.className = v) : e.setAttribute(k, v));
  e.append(...kids.filter((x) => x != null));
  return e;
};
/** Parameter values in formulas: integers as-is, others to 4 decimals. */
const pv = (v) => (Number.isInteger(v) ? String(v) : fmt(v));

const SUPPORT = {
  bernoulli: () => String.raw`x \in \{0, 1\}`,
  binomial: ({ n }) => String.raw`x = 0, 1, \dots, ${n}`,
  geometric: () => String.raw`x = 1, 2, 3, \dots`,
  negbinom: ({ r }) => String.raw`x = ${r}, ${r + 1}, ${r + 2}, \dots`,
  poisson: () => String.raw`x = 0, 1, 2, \dots`,
  dunif: ({ a, b }) => String.raw`x = ${a}, ${a + 1}, \dots, ${b}`,
  unif: ({ a, b }) => String.raw`${pv(a)} \le x \le ${pv(b)}`,
  exp: () => String.raw`x \ge 0`,
  chisq: () => String.raw`x \ge 0`,
  beta: () => String.raw`0 \le x \le 1`,
  weibull: () => String.raw`x \ge 0`,
};

/** The PMF at x with the current numbers substituted (no "= value"). */
const WORKED = {
  bernoulli: ({ p }, x) => String.raw`${pv(p)}^{${x}}(1 - ${pv(p)})^{${1 - x}}`,
  binomial: ({ n, p }, x) => String.raw`\binom{${n}}{${x}}(${pv(p)})^{${x}}(1 - ${pv(p)})^{${n - x}}`,
  geometric: ({ p }, x) => String.raw`(1 - ${pv(p)})^{${x - 1}}(${pv(p)})`,
  negbinom: ({ r, p }, x) => String.raw`\binom{${x - 1}}{${r - 1}}(${pv(p)})^{${r}}(1 - ${pv(p)})^{${x - r}}`,
  poisson: ({ lambda }, x) => String.raw`\frac{e^{-${pv(lambda)}}\,${pv(lambda)}^{${x}}}{${x}!}`,
  dunif: ({ a, b }) => String.raw`\frac{1}{${b} - ${a} + 1}`,
};

function paramControl(def, id, value, T, onValue) {
  const range = h('input', { type: 'range', min: String(def.min), max: String(def.max), step: String(def.step), value: String(value), 'aria-label': T(`params.${id}.${def.name}`) });
  const number = h('input', { type: 'number', min: String(def.min), max: String(def.max), step: 'any', value: String(value), 'aria-label': T(`params.${id}.${def.name}`) });
  // While typing, only in-range values apply and the box is never rewritten under the cursor
  // (typing "0.3" must not become "0.053"); leaving the box clamps and writes back.
  let current = value;
  range.addEventListener('input', () => onValue(Number(range.value)));
  number.addEventListener('input', () => {
    const v = Number(number.value);
    if (number.value !== '' && Number.isFinite(v) && v >= def.min && v <= def.max) onValue(v);
  });
  number.addEventListener('change', () => {
    const v = Number(number.value);
    // Re-render only if leaving the box changes something; a re-render here would eat the click
    // that moved focus away (e.g. on Copy).
    if (number.value !== '' && Number.isFinite(v) && v !== current) onValue(v);
    number.value = String(current);
  });
  const el = h('div', { class: 'sw-dist-param', 'data-param': def.name },
    h('span', { class: 'sw-dist-param-name' }, tex(def.tex), ' ', T(`params.${id}.${def.name}`)), range, number);
  el.set = (v) => { current = v; range.value = String(v); if (document.activeElement !== number && Number(number.value) !== v) number.value = String(v); };
  return el;
}

/** One distribution's panel. opts.onChange(value) is called on every change. */
export function distPanel(id, T, opts = {}) {
  const D = DISTRIBUTIONS[id];
  const discrete = D.kind === 'discrete';
  const st = { params: defaultParams(id), view: 'density', sim: [] };
  if (discrete) st.x = D.defaultSelection; else [st.a, st.b] = D.defaultSelection;

  const root = h('div', { class: 'sw-dist-panel', 'data-dist': id });
  root.addEventListener('input', (e) => { if (e.target !== root) e.stopPropagation(); });

  const controls = D.params.map((def) => paramControl(def, id, st.params[def.name], T, (v) => {
    st.params = fixParams(id, { ...st.params, [def.name]: v }, def.name);
    controls.forEach((c, i) => c.set(st.params[D.params[i].name]));
    st.sim = [];
    clampSelection();
    update();
  }));
  const viewToggle = toggleGroup({
    ids: ['density', 'cdf'], labels: [T(discrete ? 'chart.pmf' : 'chart.pdf'), T('chart.cdf')], value: 'density',
    ariaLabel: T('chart.view_label'), onChange: (v) => { st.view = v; update(); },
  });
  const xInput = discrete ? h('input', { type: 'number', step: '1', 'data-x-input': '', value: String(st.x) }) : null;
  const r4 = (v) => Math.round(v * 1e4) / 1e4;
  const boundInputs = discrete ? null : ['a', 'b'].map((which) => {
    const el = h('input', { type: 'number', step: 'any', 'data-bound': which, value: String(st[which]), 'aria-label': T(`chart.handle_${which}`) });
    el.addEventListener('input', () => {
      const v = Number(el.value), { lo, hi } = displayRange(id, st.params);
      const ordered = which === 'a' ? v <= st.b : v >= st.a;
      if (el.value !== '' && Number.isFinite(v) && v >= lo && v <= hi && ordered) setBound(which, v, false);
    });
    el.addEventListener('change', () => {
      const v = Number(el.value);
      if (el.value !== '' && Number.isFinite(v) && v !== st[which]) setBound(which, v, true);
      else el.value = String(st[which]);
    });
    return el;
  });
  /** Move bound a or b, clamped to the display range and never past the other bound. */
  function setBound(which, v, writeBack = true) {
    const { lo, hi } = displayRange(id, st.params);
    v = r4(Math.max(lo, Math.min(hi, v)));
    if (which === 'a') st.a = Math.min(v, st.b); else st.b = Math.max(v, st.a);
    syncBounds(writeBack ? null : which);
    update();
  }
  function syncBounds(skip) {
    boundInputs.forEach((el, i) => { const which = i ? 'b' : 'a'; if (which !== skip || Number(el.value) !== st[which]) el.value = String(st[which]); });
  }
  if (xInput) {
    xInput.addEventListener('input', () => {
      const v = Number(xInput.value), { lo, hi } = displayRange(id, st.params);
      if (xInput.value !== '' && Number.isInteger(v) && v >= lo && v <= hi) { st.x = v; update(); }
    });
    xInput.addEventListener('change', () => {
      const v = Number(xInput.value);
      if (xInput.value !== '' && Number.isFinite(v) && Math.round(v) !== st.x) { st.x = Math.round(v); clampSelection(); update(); }
      else xInput.value = String(st.x);
    });
  }

  const chartBox = h('div', { class: 'sw-dist-chart' });
  const capped = h('p', { class: 'sw-dist-capped sw-note' });
  const probBox = h('div', { class: 'sw-dist-prob' });
  const factsBox = h('dl', { class: 'sw-dist-facts' });
  const mathBox = h('div');
  const codeBox = h('div');
  const simBtn = h('button', { type: 'button', 'data-sim': '100' }, T('sim.button'));
  const resetBtn = h('button', { type: 'button', 'data-sim-reset': '', class: 'sw-reset' }, T('sim.reset'));
  const simInfo = h('span', { class: 'sw-sim', 'aria-live': 'polite' });
  simBtn.addEventListener('click', () => { for (let i = 0; i < 100; i++) st.sim.push(sample(id, st.params)); update(); });
  resetBtn.addEventListener('click', () => { st.sim = []; update(); });
  const tableBody = h('tbody');

  function clampSelection(writeBack = true) {
    if (!discrete) {
      const { lo, hi } = displayRange(id, st.params);
      st.a = r4(Math.max(lo, Math.min(hi, st.a)));
      st.b = r4(Math.max(st.a, Math.min(hi, st.b)));
      if (boundInputs) syncBounds(null);
      return;
    }
    const { lo, hi } = displayRange(id, st.params);
    const before = st.x;
    st.x = Math.max(lo, Math.min(hi, st.x));
    if (writeBack || st.x !== before) xInput.value = String(st.x);
    xInput.min = String(lo);
    xInput.max = String(hi);
  }

  function workedProbability() {
    const p = st.params;
    if (discrete) {
      const x = st.x;
      if (st.view === 'density') {
        const v = D.density(x, p);
        return { v, src: String.raw`P(X = ${x}) = ${WORKED[id](p, x)} = ${fmt(v)}` };
      }
      const { lo } = D.support(p);
      const v = D.cdf(x, p);
      const terms = [];
      for (let k = lo; k <= x; k++) terms.push(fmt(D.density(k, p)));
      const sum = terms.length <= 6 ? terms.join(' + ') : String.raw`f(${lo}) + f(${lo + 1}) + \cdots + f(${x})`;
      return { v, src: String.raw`P(X \le ${x}) = ${sum} = ${fmt(v)}` };
    }
    const { a, b } = st;
    if (a === b) return { v: 0, src: String.raw`P(X = ${fmt(a)}) = 0` };
    const Fa = D.cdf(a, p), Fb = D.cdf(b, p);
    const v = Math.max(0, Fb - Fa);
    return { v, src: String.raw`\begin{aligned} P(${fmt(a)} \le X \le ${fmt(b)}) &= F(${fmt(b)}) - F(${fmt(a)}) \\ &= ${fmt(Fb)} - ${fmt(Fa)} = ${fmt(v)} \end{aligned}` };
  }

  function update() {
    const p = st.params;
    const range = displayRange(id, p);
    const act = document.activeElement && root.contains(document.activeElement) ? document.activeElement : null;
    const focusedX = act ? act.getAttribute('data-x') : null;
    const focusedHandle = act ? act.getAttribute('data-handle') : null;
    chartBox.replaceChildren(distChart(id, p, {
      view: st.view, x: st.x, a: st.a, b: st.b, sim: st.sim,
      onSelect: (x) => { st.x = x; clampSelection(); update(); },
      onBounds: (which, v) => setBound(which, v),
    }, T));
    if (focusedX != null) { const bar = chartBox.querySelector(`[data-x="${st.x}"]`); if (bar) bar.focus(); }
    if (focusedHandle) chartBox.querySelector(`[data-handle="${focusedHandle}"]`).focus();
    if (!discrete) pointBox.replaceChildren(...(st.a === st.b ? [pointTrap] : []));
    capped.hidden = !range.truncated;
    if (range.truncated) capped.textContent = T('chart.capped', { x: range.hi, p: fmt(1 - D.cdf(range.hi, p)) });
    // Simulation summary: count, and the plotted area (observed proportions or histogram), which is 1
    // when every draw lands in the display range.
    const n = st.sim.length;
    let area = 0;
    if (n) {
      if (discrete) area = st.sim.filter((x) => x >= range.lo && x <= range.hi).length / n;
      else area = simHistogram(st.sim, range.lo, range.hi).reduce((t, b) => t + b.density * (b.x1 - b.x0), 0);
    }
    simInfo.dataset.count = String(n);
    simInfo.dataset.area = String(area);
    simInfo.textContent = n ? T('sim.count', { count: n }) : '';
    // Table of x, f(x), F(x).
    const tx = discrete
      ? Array.from({ length: range.hi - range.lo + 1 }, (_, i) => range.lo + i)
      : Array.from({ length: 11 }, (_, i) => range.lo + ((range.hi - range.lo) * i) / 10);
    tableBody.replaceChildren(...tx.map((x) => h('tr', { 'data-x': String(discrete ? x : fmt(x)) },
      h('td', {}, fmt(x)), h('td', {}, fmt(D.density(x, p))), h('td', {}, fmt(D.cdf(x, p))))));
    const { v, src } = workedProbability();
    probBox.dataset.value = String(v);
    probBox.replaceChildren(tex(src, true));
    const mean = D.mean(p), variance = D.variance(p);
    factsBox.replaceChildren(
      h('dt', {}, T('facts.situation')), h('dd', { 'data-fact': 'situation' }, rich(T(`dist.${id}.situation`))),
      h('dt', {}, T('facts.support')), h('dd', { 'data-fact': 'support' }, tex(SUPPORT[id](p))),
      h('dt', {}, T('facts.mean')), h('dd', { 'data-fact': 'mean', 'data-value': String(mean) }, tex(`${D.texMean} = ${fmt(mean)}`)),
      h('dt', {}, T('facts.variance')), h('dd', { 'data-fact': 'variance', 'data-value': String(variance) }, tex(`${D.texVariance} = ${fmt(variance)}`)),
    );
    mathBox.replaceChildren(
      h('p', {}, h('b', {}, T(discrete ? 'facts.pmf' : 'facts.pdf'))), h('div', { 'data-fact': 'density' }, tex(D.texDensity, true)),
      h('p', {}, h('b', {}, T('facts.cdf'))), h('div', { 'data-fact': 'cdf' }, D.texCdf ? tex(D.texCdf, true) : h('p', {}, rich(T('facts.no_closed_form')))),
    );
    codeBox.replaceChildren(codeTabs(distSnippets(id, p, discrete ? st.x : [st.a, st.b]), T));
    root.value = { id, kind: D.kind, params: { ...p }, view: st.view, x: st.x, a: st.a, b: st.b };
    if (opts.onChange) opts.onChange(root.value);
    root.dispatchEvent(new Event('input')); // does not bubble
  }

  const TRAPS = { geometric: 'trials', negbinom: 'trials', beta: 'density', exp: 'rate' };
  const trap = TRAPS[id] ? h('p', { class: `sw-trap sw-trap-${TRAPS[id]}` }, rich(T(`traps.${TRAPS[id]}`))) : null;
  const pointTrap = h('p', { class: 'sw-trap sw-point-trap' }, rich(T('traps.point')));
  const pointBox = h('div');
  root.append(...[
    h('h3', {}, T(`dist.${id}.name`), ' ', tex(D.notation)),
    h('p', { class: 'sw-dist-story' }, rich(T(`dist.${id}.story`))),
    h('div', { class: 'sw-dist-params' }, ...controls),
    h('div', { class: 'sw-dist-view' }, viewToggle,
      xInput ? h('label', { class: 'sw-dist-x' }, T('chart.x_label'), ' ', xInput) : null,
      boundInputs ? h('label', { class: 'sw-dist-x' }, T('chart.a_label'), ' ', boundInputs[0]) : null,
      boundInputs ? h('label', { class: 'sw-dist-x' }, T('chart.b_label'), ' ', boundInputs[1]) : null),
    chartBox, capped, h('div', { class: 'sw-sim-controls' }, simBtn, resetBtn, simInfo), probBox, discrete ? null : pointBox, trap, factsBox,
    h('details', {}, h('summary', {}, T('card.show_math')), mathBox),
    h('details', { class: 'sw-dist-table' }, h('summary', {}, T('table.summary')),
      h('div', { class: 'sw-scroll' }, h('table', { class: 'sw-devtable' },
        h('thead', {}, h('tr', {}, h('th', {}, 'x'), h('th', {}, T(discrete ? 'table.pmf' : 'table.pdf')), h('th', {}, T('table.cdf')))), tableBody))),
    h('details', {}, h('summary', {}, T('card.go_deeper')), h('p', {}, rich(T(`dist.${id}.deeper`)))),
    h('p', {}, h('b', {}, T('card.try_it')), ' ', h('span', { class: 'sw-note' }, `(${T('card.try_it_note')})`)),
    codeBox,
  ].filter((x) => x != null));
  clampSelection();
  update();
  return root;
}

/** The PMF / CDF strip: one bar vs. a running total, for the discrete distribution in the card. */
export function pmfCdfStrip(T) {
  const root = h('div', { class: 'sw-pmf-strip' });
  const card = (kind) => {
    const chart = h('div', { class: 'sw-strip-chart' });
    const line = h('p', { class: 'sw-strip-value' });
    const el = h('div', { class: 'sw-strip-card', 'data-strip': kind },
      h('h4', {}, T(`strip.${kind}_title`)),
      tex(kind === 'pmf' ? 'f(x) = P(X = x)' : String.raw`F(a) = P(X \le a)`, true),
      h('p', { class: 'sw-strip-tag' }, T(kind === 'pmf' ? 'strip.one_bar' : 'strip.running_total')),
      chart, line);
    el.chart = chart; el.line = line;
    return el;
  };
  const pmf = card('pmf'), cdf = card('cdf');
  root.append(h('div', { class: 'sw-strip-cards' }, pmf, cdf), h('p', { class: 'sw-strip-pdf' }, rich(T('strip.pdf_line'))));
  root.update = (value) => {
    if (!value || value.kind !== 'discrete') return;
    const { id, params, x } = value;
    const D = DISTRIBUTIONS[id];
    const { lo, hi } = displayRange(id, params);
    const top = Math.min(hi, lo + 39);
    const xs = Array.from({ length: top - lo + 1 }, (_, i) => lo + i);
    const dens = xs.map((k) => D.density(k, params));
    const yTop = Math.max(...dens, 1e-9);
    const mini = (lit) => {
      const w = 300, hgt = 90, bw = w / xs.length;
      const svg = s('svg', { viewBox: `0 0 ${w} ${hgt}`, class: 'sw-strip-svg', 'aria-hidden': 'true' });
      xs.forEach((k, i) => {
        const bh = (dens[i] / yTop) * (hgt - 6);
        svg.append(s('rect', { class: 'sw-bar-rect', 'data-x': String(k), 'data-lit': lit(k) ? '' : null, x: i * bw + bw * 0.1, y: hgt - bh, width: Math.max(1, bw * 0.8), height: bh }));
      });
      return svg;
    };
    pmf.chart.replaceChildren(mini((k) => k === x));
    cdf.chart.replaceChildren(mini((k) => k <= x));
    pmf.line.replaceChildren(tex(`f(${x}) = P(X = ${x}) = ${fmt(D.density(x, params))}`));
    cdf.line.replaceChildren(tex(String.raw`F(${x}) = P(X \le ${x}) = ${fmt(D.cdf(x, params))}`));
  };
  return root;
}
