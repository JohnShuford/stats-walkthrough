// Click-to-explain box plot. Every label (and the box) opens a dialog with the formula worked on the data.
// Colors come from theme variables. Text comes from the unit's YAML via T (box.* keys).
import { fmt, paren } from './format.js';
import { quartileSteps } from './summary-stats.js';
import { tex, rich } from './dom.js';

const quartileLines = (sorted, name, p) => {
  const q = quartileSteps(sorted, p);
  const n = sorted.length;
  return [
    String.raw`h = 1 + (n-1)\cdot ${p} = 1 + (${n}-1)\cdot ${p} = ${fmt(q.h)}`,
    q.lo === q.hi
      ? String.raw`${name} = x_{(${q.lo})} = ${fmt(q.value)}`
      : String.raw`\begin{aligned}${name} &= x_{(${q.lo})} + ${fmt(q.frac)}\big(x_{(${q.hi})} - x_{(${q.lo})}\big)\\ &= ${paren(q.xlo)} + ${fmt(q.frac)}\big(${paren(q.xhi)} - ${paren(q.xlo)}\big)\\ &= ${fmt(q.value)}\end{aligned}`,
  ];
};

export function boxPlot(s, T) {
  const d3 = window.d3;
  const root = document.createElement('div');
  root.className = 'sw-boxplot';
  if (s.n < 2) {
    const p = document.createElement('p');
    p.className = 'sw-boxplot-msg';
    p.textContent = T('box.need_two');
    root.append(p);
    return root;
  }
  const W = 680, H = 230, yMid = 110, boxH = 48;
  const x = d3.scaleLinear().domain(d3.extent([...s.sorted, s.lowerFence, s.upperFence])).nice().range([30, W - 30]);
  const svg = d3.create('svg').attr('viewBox', [0, 0, W, H]).attr('width', '100%').attr('role', 'group').attr('aria-label', T('box.aria'));
  svg.append('g').attr('transform', `translate(0,${H - 22})`).call(d3.axisBottom(x).ticks(8)).call((g) => g.select('.domain').attr('stroke', 'var(--sw-faint)'));
  svg.append('g').selectAll('circle').data(s.sorted).join('circle').attr('cx', (d) => x(d)).attr('cy', H - 40).attr('r', 3).attr('fill', 'var(--sw-faint)');
  for (const f of [s.lowerFence, s.upperFence]) svg.append('line').attr('x1', x(f)).attr('x2', x(f)).attr('y1', yMid - 40).attr('y2', yMid + 40).attr('stroke', 'var(--sw-faint)').attr('stroke-dasharray', '4 3');
  const ink = (sel) => sel.attr('stroke', 'var(--sw-ink)').attr('stroke-width', 1.5);
  ink(svg.append('line').attr('x1', x(s.whiskerLow)).attr('x2', x(s.q1)).attr('y1', yMid).attr('y2', yMid));
  ink(svg.append('line').attr('x1', x(s.q3)).attr('x2', x(s.whiskerHigh)).attr('y1', yMid).attr('y2', yMid));
  for (const w of [s.whiskerLow, s.whiskerHigh]) ink(svg.append('line').attr('x1', x(w)).attr('x2', x(w)).attr('y1', yMid - 12).attr('y2', yMid + 12));
  const box = svg.append('rect').attr('class', 'sw-box').attr('x', x(s.q1)).attr('y', yMid - boxH / 2).attr('width', Math.max(1, x(s.q3) - x(s.q1))).attr('height', boxH)
    .attr('fill', 'var(--sw-card)').attr('stroke', 'var(--sw-accent)').attr('stroke-width', 2).style('cursor', 'pointer');
  svg.append('line').attr('x1', x(s.median)).attr('x2', x(s.median)).attr('y1', yMid - boxH / 2).attr('y2', yMid + boxH / 2).attr('stroke', 'var(--sw-accent)').attr('stroke-width', 3);
  svg.append('g').selectAll('circle').data(s.outliers).join('circle').attr('class', 'sw-outlier').attr('cx', (d) => x(d)).attr('cy', yMid).attr('r', 6)
    .attr('fill', 'var(--sw-hl-idea)').attr('stroke', 'var(--sw-ink)').attr('stroke-width', 1.5);

  const dialog = document.createElement('dialog');
  dialog.className = 'sw-dialog';
  const open = (part, lines, rcall) => {
    const h3 = document.createElement('h3');
    h3.textContent = T(`box.${part}.title`);
    const plain = document.createElement('p');
    plain.append(rich(part === 'outliers' && !s.outliers.length ? T('box.outliers.none') : T(`box.${part}.plain`)));
    const note = document.createElement('p');
    note.className = 'sw-note';
    note.innerHTML = 'R: <code></code> · ';
    note.querySelector('code').textContent = rcall;
    note.append(T('box.quartile_note'));
    const form = document.createElement('form');
    form.method = 'dialog';
    const close = document.createElement('button');
    close.textContent = T('box.close');
    form.append(close);
    dialog.replaceChildren(h3, plain, ...lines.map((l) => tex(l, true)), note, form);
    dialog.showModal();
  };
  const parts = {
    q1: () => open('q1', quartileLines(s.sorted, 'Q_1', 0.25), 'quantile(x, 0.25)'),
    median: () => open('median', quartileLines(s.sorted, 'Q_2', 0.5), 'median(x)'),
    q3: () => open('q3', quartileLines(s.sorted, 'Q_3', 0.75), 'quantile(x, 0.75)'),
    iqr: () => open('iqr', [String.raw`\text{IQR} = Q_3 - Q_1 = ${paren(s.q3)} - ${paren(s.q1)} = ${fmt(s.iqr)}`], 'IQR(x)'),
    lower_fence: () => open('lower_fence', [String.raw`Q_1 - 1.5 \cdot \text{IQR} = ${paren(s.q1)} - 1.5 \cdot ${fmt(s.iqr)} = ${fmt(s.lowerFence)}`], 'quantile(x, 0.25) - 1.5 * IQR(x)'),
    upper_fence: () => open('upper_fence', [String.raw`Q_3 + 1.5 \cdot \text{IQR} = ${paren(s.q3)} + 1.5 \cdot ${fmt(s.iqr)} = ${fmt(s.upperFence)}`], 'quantile(x, 0.75) + 1.5 * IQR(x)'),
    whiskers: () => open('whiskers', [String.raw`\text{lower whisker} = ${fmt(s.whiskerLow)},\quad \text{upper whisker} = ${fmt(s.whiskerHigh)}`], 'boxplot.stats(x)$stats'),
    outliers: () => open('outliers', [String.raw`\text{outliers} = \{${s.outliers.map(fmt).join(',\\ ')}\}`], 'boxplot.stats(x)$out'),
  };
  const label = (part, text, xPos, y) => svg.append('text').attr('class', 'sw-hit').attr('data-part', part).attr('x', xPos).attr('y', y).attr('text-anchor', 'middle')
    .attr('tabindex', 0).attr('role', 'button').text(text)
    .on('click', parts[part])
    .on('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); parts[part](); } });
  label('q1', T('box.q1.label', { value: fmt(s.q1) }), x(s.q1), yMid - boxH / 2 - 10);
  label('q3', T('box.q3.label', { value: fmt(s.q3) }), x(s.q3), yMid - boxH / 2 - 10);
  label('median', T('box.median.label', { value: fmt(s.median) }), x(s.median), yMid + boxH / 2 + 18);
  label('lower_fence', T('box.lower_fence.label'), x(s.lowerFence), yMid - 46);
  label('upper_fence', T('box.upper_fence.label'), x(s.upperFence), yMid - 46);
  label('whiskers', T('box.whiskers.label'), (x(s.whiskerLow) + x(s.q1)) / 2, yMid + 24);
  if (s.outliers.length) label('outliers', T('box.outliers.label'), x(s.outliers[s.outliers.length - 1]), yMid - 14);
  // The box itself is the IQR's clickable target, reachable by keyboard like the labels.
  box.attr('data-part', 'iqr').attr('tabindex', 0).attr('role', 'button').attr('aria-label', T('box.iqr.label'))
    .on('click', parts.iqr)
    .on('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); parts.iqr(); } });
  const help = document.createElement('p');
  help.className = 'sw-note';
  help.textContent = T('box.help');
  root.append(svg.node(), dialog, help);
  return root;
}
