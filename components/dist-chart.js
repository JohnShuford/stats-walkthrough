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

/** state = { view: 'density'|'cdf', x?, a?, b?, sim?: number[], onSelect?(x), onBounds?(a, b) } */
export function distChart(id, params, state, T) {
  const D = DISTRIBUTIONS[id];
  if (D.kind === 'discrete') return discreteChart(id, params, state, T);
  return s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'sw-dist-svg', role: 'group', 'aria-label': T('chart.label') });
}
