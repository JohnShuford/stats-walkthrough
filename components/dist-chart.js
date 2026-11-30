// The Unit 3 distribution chart: bars (discrete) or a curve (continuous), PMF/PDF or CDF view,
// the selection, a mean line, and a ±1 SD band. Rebuilt on every change; the panel restores focus.
import { DISTRIBUTIONS, displayRange } from './distributions.js';
import { fmt } from './format.js';

const NS = 'http://www.w3.org/2000/svg';
export const s = (tag, attrs = {}, ...kids) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) e.setAttribute(k, v);
  e.append(...kids.filter((x) => x != null));
  return e;
};

export const W = 640, H = 260, M = { top: 14, right: 16, bottom: 40, left: 52 };
const innerW = W - M.left - M.right, innerH = H - M.top - M.bottom;

function yAxis(yTop, label) {
  const g = s('g', { class: 'sw-axis' });
  const ticks = window.d3.ticks(0, yTop, 4);
  for (const t of ticks) {
    const y = M.top + innerH - (t / yTop) * innerH;
    g.append(s('line', { x1: M.left - 4, x2: M.left, y1: y, y2: y }), s('text', { x: M.left - 7, y: y + 4, 'text-anchor': 'end' }, fmt(t)));
  }
  g.append(s('line', { x1: M.left, x2: M.left, y1: M.top, y2: M.top + innerH }));
  g.append(s('text', { class: 'sw-axis-label', transform: `translate(14 ${M.top + innerH / 2}) rotate(-90)`, 'text-anchor': 'middle' }, label));
  return g;
}

function xAxisLabel(label) {
  return s('text', { class: 'sw-axis-label', x: M.left + innerW / 2, y: H - 4, 'text-anchor': 'middle' }, label);
}

function meanAndSpread(xpos, mean, sd, T) {
  const lo = mean - sd, hi = mean + sd;
  const clamp = (v) => Math.max(M.left, Math.min(M.left + innerW, v));
  const x0 = clamp(xpos(lo)), x1 = clamp(xpos(hi)), xm = xpos(mean);
  return [
    s('rect', { class: 'sw-sd-band', 'data-sd-band': '', 'data-lo': String(lo), 'data-hi': String(hi), x: x0, y: M.top, width: Math.max(0, x1 - x0), height: innerH }, s('title', {}, T('chart.sd_band'))),
    s('line', { class: 'sw-mean-line', 'data-mean-line': '', 'data-value': String(mean), x1: xm, x2: xm, y1: M.top, y2: M.top + innerH }, s('title', {}, T('chart.mean'))),
  ];
}

function discreteChart(id, p, state, T) {
  const D = DISTRIBUTIONS[id];
  const { lo, hi } = displayRange(id, p);
  const n = hi - lo + 1;
  const bw = innerW / n;
  const cdf = state.view === 'cdf';
  const xs = Array.from({ length: n }, (_, i) => lo + i);
  let run = 0;
  const heights = xs.map((x) => (cdf ? (run += D.density(x, p)) : D.density(x, p)));
  if (cdf) heights[heights.length - 1] = Math.min(1, heights[heights.length - 1]);
  const sim = state.sim && state.sim.length ? simProportions(state.sim, xs, cdf) : null;
  const yTop = cdf ? 1 : Math.max(...heights, ...(sim || [0]), 1e-9) * 1.1;
  const yPos = (v) => M.top + innerH - (v / yTop) * innerH;
  const xCenter = (x) => M.left + (x - lo + 0.5) * bw;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sw-dist-svg', role: 'group', 'aria-label': T('chart.label') });
  const mean = D.mean(p), sd = Math.sqrt(D.variance(p));
  svg.append(...meanAndSpread((v) => M.left + (v - lo + 0.5) * bw, mean, sd, T));
  const bars = s('g', { class: 'sw-bars' });
  xs.forEach((x, i) => {
    const lit = cdf ? x <= state.x : x === state.x;
    const y = yPos(heights[i]);
    const bar = s('rect', {
      class: 'sw-bar-rect', 'data-x': String(x), 'data-lit': lit ? '' : null, tabindex: '0', role: 'button',
      'aria-label': T('chart.bar_label', { x, p: fmt(heights[i]) }), 'aria-pressed': String(x === state.x),
      x: M.left + i * bw + bw * 0.12, y, width: Math.max(1, bw * 0.76), height: Math.max(0, M.top + innerH - y),
    });
    const select = () => state.onSelect && state.onSelect(x);
    bar.addEventListener('click', select);
    bar.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(); } });
    bars.append(bar);
  });
  svg.append(bars);
  if (sim) {
    const g = s('g', { class: 'sw-sim-bars', 'aria-hidden': 'true' });
    xs.forEach((x, i) => { const y = yPos(sim[i]); g.append(s('rect', { class: 'sw-sim-rect', x: M.left + i * bw + bw * 0.3, y, width: Math.max(1, bw * 0.4), height: Math.max(0, M.top + innerH - y) })); });
    svg.append(g);
  }
  // x tick labels: every bar when few, else about ten.
  const step = Math.max(1, Math.ceil(n / 12));
  const ticks = s('g', { class: 'sw-axis' }, s('line', { x1: M.left, x2: M.left + innerW, y1: M.top + innerH, y2: M.top + innerH }));
  xs.forEach((x) => { if ((x - lo) % step === 0) ticks.append(s('text', { x: xCenter(x), y: M.top + innerH + 15, 'text-anchor': 'middle' }, String(x))); });
  svg.append(ticks, yAxis(yTop, cdf ? T('chart.cdf_axis') : T('chart.prob_axis')), xAxisLabel(T(`dist.${id}.axis`)));
  return svg;
}

/** Observed proportions at each x (or running proportions in CDF view). */
function simProportions(sim, xs, cdf) {
  const counts = new Map();
  for (const v of sim) counts.set(v, (counts.get(v) || 0) + 1);
  let run = 0;
  return xs.map((x) => { const f = (counts.get(x) || 0) / sim.length; return cdf ? (run += f) : f; });
}

const GRID = 400;

/** Histogram of continuous draws as densities (20 bins over the display range). */
export function simHistogram(sim, lo, hi, bins = 20) {
  const w = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  for (const v of sim) counts[Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / w)))]++;
  return counts.map((c, i) => ({ x0: lo + i * w, x1: lo + (i + 1) * w, density: c / (sim.length * w) }));
}

/** Data x from a pointer position over the chart's current SVG. */
export function pointerToX(svg, clientX, lo, hi) {
  const r = svg.getBoundingClientRect();
  const vx = ((clientX - r.left) / r.width) * W;
  return lo + ((vx - M.left) / innerW) * (hi - lo);
}

function continuousChart(id, p, state, T) {
  const D = DISTRIBUTIONS[id];
  const { lo, hi } = displayRange(id, p);
  const cdf = state.view === 'cdf';
  const xpos = (v) => M.left + ((v - lo) / (hi - lo)) * innerW;
  const xs = Array.from({ length: GRID }, (_, i) => lo + ((hi - lo) * i) / (GRID - 1));
  const f = cdf ? (x) => D.cdf(x, p) : (x) => D.density(x, p);
  const ys = xs.map(f);
  const edge = cdf ? null : D.edgeInfinite(p);
  const near = (x) => (edge === 'lo' || edge === 'both') && x - lo < 0.02 * (hi - lo) || (edge === 'hi' || edge === 'both') && hi - x < 0.02 * (hi - lo);
  const sim = state.sim && state.sim.length && !cdf ? simHistogram(state.sim, lo, hi) : null;
  const finite = ys.filter((y, i) => Number.isFinite(y) && !near(xs[i]));
  const yTop = cdf ? 1 : Math.max(...finite, ...(sim ? sim.map((b) => b.density) : [0]), 1e-9) * 1.1;
  const yPos = (v) => M.top + innerH - (Math.min(v, yTop) / yTop) * innerH;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sw-dist-svg', role: 'group', 'aria-label': T('chart.label'), 'data-ytop': String(yTop) });
  const mean = D.mean(p), sd = Math.sqrt(D.variance(p));
  svg.append(...meanAndSpread(xpos, mean, sd, T));
  if (sim) {
    const g = s('g', { class: 'sw-sim-bars', 'aria-hidden': 'true' });
    for (const b of sim) { const y = yPos(b.density); g.append(s('rect', { class: 'sw-sim-rect', x: xpos(b.x0), y, width: Math.max(0, xpos(b.x1) - xpos(b.x0)), height: M.top + innerH - y })); }
    svg.append(g);
  }
  const a = state.a, b = state.b;
  if (!cdf) {
    // Shaded area between a and b, sampled on its own fine grid so it hugs the curve.
    const n = 120, pts = [];
    for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; pts.push(`${xpos(x)},${yPos(D.density(x, p))}`); }
    svg.append(s('path', { class: 'sw-area', 'data-area': '', d: `M${xpos(a)},${M.top + innerH} L${pts.join(' L')} L${xpos(b)},${M.top + innerH} Z` }));
  }
  const line = xs.map((x, i) => `${i ? 'L' : 'M'}${xpos(x)},${yPos(Number.isFinite(ys[i]) ? ys[i] : yTop)}`).join(' ');
  svg.append(s('path', { class: 'sw-curve', 'data-curve': '', d: line }));
  if (cdf) {
    const Fa = D.cdf(a, p), Fb = D.cdf(b, p);
    svg.append(
      s('line', { class: 'sw-cdf-guide', x1: M.left, x2: xpos(a), y1: yPos(Fa), y2: yPos(Fa) }),
      s('line', { class: 'sw-cdf-guide', x1: M.left, x2: xpos(b), y1: yPos(Fb), y2: yPos(Fb) }),
      s('rect', { class: 'sw-cdf-rise', 'data-cdf-rise': '', x: M.left - 6, y: yPos(Fb), width: 6, height: Math.max(0, yPos(Fa) - yPos(Fb)) }),
    );
  }
  if (edge) {
    const ex = edge === 'hi' ? [hi] : edge === 'lo' ? [lo] : [lo, hi];
    for (const x of ex) svg.append(s('text', { class: 'sw-clip-marker', x: xpos(x) + (x === lo ? 10 : -10), y: M.top + 10, 'text-anchor': 'middle' }, '↑', s('title', {}, T('chart.clipped'))));
  }
  // x axis
  const ticks = s('g', { class: 'sw-axis' }, s('line', { x1: M.left, x2: M.left + innerW, y1: M.top + innerH, y2: M.top + innerH }));
  for (const t of window.d3.ticks(lo, hi, 8)) ticks.append(s('line', { x1: xpos(t), x2: xpos(t), y1: M.top + innerH, y2: M.top + innerH + 4 }), s('text', { x: xpos(t), y: M.top + innerH + 16, 'text-anchor': 'middle' }, fmt(t)));
  svg.append(ticks, yAxis(yTop, cdf ? T('chart.cdf_axis') : T('chart.density_axis')), xAxisLabel(T(`dist.${id}.axis`)));
  // Handles a and b: keyboard sliders and pointer drags.
  const step = Math.round(((hi - lo) / 100) * 1e4) / 1e4;
  for (const which of ['a', 'b']) {
    const v = which === 'a' ? a : b;
    const x = xpos(v);
    const g = s('g', {
      class: 'sw-handle', 'data-handle': which, tabindex: '0', role: 'slider', 'aria-label': T(`chart.handle_${which}`),
      'aria-valuemin': String(lo), 'aria-valuemax': String(hi), 'aria-valuenow': String(v),
    }, s('line', { x1: x, x2: x, y1: M.top, y2: M.top + innerH }), s('circle', { cx: x, cy: M.top + innerH, r: 7 }), s('text', { x, y: M.top - 3, 'text-anchor': 'middle' }, which));
    g.addEventListener('keydown', (e) => {
      const d = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key];
      if (d === undefined || !state.onBounds) return;
      e.preventDefault();
      state.onBounds(which, v + d);
    });
    g.addEventListener('pointerdown', (e) => {
      if (!state.onBounds) return;
      e.preventDefault();
      g.focus();
      const host = svg.parentNode;
      const move = (ev) => { const cur = host.querySelector('svg'); state.onBounds(which, pointerToX(cur, ev.clientX, lo, hi)); };
      const up = () => { window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });
    svg.append(g);
  }
  return svg;
}

/** state = { view: 'density'|'cdf', x?, a?, b?, sim?: number[], onSelect?(x), onBounds?(which, value) } */
export function distChart(id, params, state, T) {
  const D = DISTRIBUTIONS[id];
  if (D.kind === 'discrete') return discreteChart(id, params, state, T);
  return continuousChart(id, params, state, T);
}
