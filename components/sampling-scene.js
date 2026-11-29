// Six sampling methods acted out by a crowd of 48 (28 day shift, 20 night shift).
// Text comes from the unit's YAML via T (sampling.* keys); colors from theme variables.
// Starting a method cancels any run in progress. prefers-reduced-motion makes moves instant.
import { rich } from './dom.js';

const NAMES = ('Ava Ben Cal Dee Eli Fay Gus Hal Ivy Jon Kai Lea Max Nia Oli Pam Quin Rae Sam Tia Uma Vic Wes Xan ' +
  'Yara Zed Abe Bea Cy Dot Ed Flo Gil Hope Ian Joy Kit Lou Mo Ned Ona Pip Roy Sue Ted Val Wyn Zoe').split(' ');
const METHODS = ['census', 'simple_random', 'systematic', 'stratified', 'cluster', 'convenience'];

export function samplingScene(T, { n = 8 } = {}) {
  const d3 = window.d3;
  const W = 680, H = 300, DAY = 28;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dur = reduce ? 0 : 900, gap = reduce ? 0 : 420;

  const alphabetical = [...NAMES].sort((a, b) => a.localeCompare(b));
  const P = d3.shuffle([...NAMES]).map((name, i) => ({ name, group: i < DAY ? 'day' : 'night', pos: alphabetical.indexOf(name) + 1 }));

  // Layouts: each sets d.tx, d.ty for every person.
  const scatter = () => {
    const cells = d3.shuffle(d3.range(48));
    P.forEach((d, i) => { const c = cells[i]; d.tx = 40 + (c % 12) * 52 + (Math.random() - 0.5) * 26; d.ty = 55 + Math.floor(c / 12) * 62 + (Math.random() - 0.5) * 22; });
  };
  const lineup = () => { P.forEach((d) => { const i = d.pos - 1; d.tx = 40 + (i % 12) * 52; d.ty = 55 + Math.floor(i / 12) * 62; }); };
  const strata = () => {
    P.filter((d) => d.group === 'day').forEach((d, i) => { d.tx = 40 + (i % 7) * 44; d.ty = 70 + Math.floor(i / 7) * 56; });
    P.filter((d) => d.group === 'night').forEach((d, i) => { d.tx = 420 + (i % 5) * 50; d.ty = 70 + Math.floor(i / 5) * 56; });
  };
  const tables = d3.range(12).map((t) => ({ t, cx: 70 + (t % 6) * 108, cy: 95 + Math.floor(t / 6) * 130 }));
  const seats = [[-16, -18], [16, -18], [-16, 22], [16, 22]];
  const seatAtTables = () => { d3.shuffle(P.slice()).forEach((d, i) => { const tb = tables[Math.floor(i / 4)]; d.table = tb.t; d.tx = tb.cx + seats[i % 4][0]; d.ty = tb.cy + seats[i % 4][1]; }); };
  const collectorAt = { x: 14, y: 150 };
  const nearBreakRoom = () => {
    // Day shift leans toward the break room (left), mixed in with some night shift.
    const cells = d3.range(48).map((c) => ({ c, key: (c % 12) + Math.random() * 14 })).sort((a, b) => a.key - b.key).map((o) => o.c);
    const ordered = [...d3.shuffle(P.filter((d) => d.group === 'day')), ...d3.shuffle(P.filter((d) => d.group === 'night'))];
    ordered.forEach((d, i) => { const c = cells[i]; d.tx = 52 + (c % 12) * 51 + (Math.random() - 0.5) * 20; d.ty = 55 + Math.floor(c / 12) * 62 + (Math.random() - 0.5) * 18; });
  };

  const svg = d3.create('svg').attr('viewBox', [0, 0, W, H]).attr('width', '100%').attr('role', 'img').attr('aria-label', T('sampling.aria')).attr('class', 'sw-scene-svg');
  const groupLabels = svg.append('g').attr('opacity', 0);
  groupLabels.append('text').attr('x', 172).attr('y', 30).attr('text-anchor', 'middle').attr('font-weight', 700).text(T('sampling.groups.day', { count: DAY }));
  groupLabels.append('text').attr('x', 520).attr('y', 30).attr('text-anchor', 'middle').attr('font-weight', 700).text(T('sampling.groups.night', { count: 48 - DAY }));
  const tablesG = svg.append('g').attr('opacity', 0);
  const tableRects = tablesG.selectAll('rect').data(tables).join('rect').attr('class', 'sw-table')
    .attr('x', (d) => d.cx - 36).attr('y', (d) => d.cy - 42).attr('width', 72).attr('height', 88).attr('rx', 8);
  tablesG.selectAll('text').data(tables).join('text').attr('x', (d) => d.cx).attr('y', (d) => d.cy + 60).attr('text-anchor', 'middle').attr('class', 'sw-table-label').text((d) => `${d.t + 1}`);
  const collector = svg.append('g').attr('opacity', 0).attr('transform', `translate(${collectorAt.x},${collectorAt.y})`);
  collector.append('rect').attr('x', -8).attr('y', -11).attr('width', 16).attr('height', 22).attr('rx', 2).attr('class', 'sw-clipboard');
  collector.append('path').attr('d', 'M-4,-4 H4 M-4,1 H4 M-4,6 H2').attr('class', 'sw-clipboard-lines');
  collector.append('text').attr('y', 26).attr('text-anchor', 'middle').attr('font-size', 9).attr('font-weight', 700).text(T('sampling.you'));

  const people = svg.append('g').selectAll('g').data(P).join('g')
    .attr('class', 'sw-person').attr('data-group', (d) => d.group).attr('data-name', (d) => d.name).attr('data-pos', (d) => d.pos);
  people.append('circle').attr('class', 'sw-halo').attr('r', 15).attr('cy', -1);
  people.append('circle').attr('class', 'sw-head').attr('r', 4.5).attr('cy', -10);
  people.append('path').attr('class', 'sw-body').attr('d', 'M0,-5 L-6.5,9 L6.5,9 Z');
  people.append('text').attr('class', 'sw-order').attr('y', -19).attr('text-anchor', 'middle');
  people.append('text').attr('class', 'sw-name').attr('y', 21).attr('text-anchor', 'middle').text((d) => d.name);

  const root = document.createElement('div');
  root.className = 'sw-scene';
  const caption = document.createElement('p');
  caption.className = 'sw-caption';
  caption.setAttribute('aria-live', 'polite');
  const say = (key, vars) => caption.replaceChildren(rich(T(key, vars)));
  say('sampling.start');

  let token = 0;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const move = (showNames = false) => {
    people.transition().duration(dur).attr('transform', (d) => `translate(${d.tx},${d.ty})`);
    people.select('.sw-name').transition().duration(dur).attr('opacity', showNames ? 1 : 0);
  };
  const hideOverlays = () => {
    groupLabels.attr('opacity', 0); tablesG.attr('opacity', 0); collector.attr('opacity', 0);
    tableRects.classed('sw-picked', false);
    people.attr('data-table', null);
  };
  const clear = () => { people.classed('sw-selected', false).select('.sw-order').text(''); root.removeAttribute('data-done'); };
  const pick = (d, i) => { people.filter((p) => p === d).classed('sw-selected', true).select('.sw-order').text(i + 1); };
  const pickAll = async (my, chosen, wait = gap) => {
    for (const [i, d] of chosen.entries()) { if (my !== token) return false; pick(d, i); await sleep(wait); }
    return my === token;
  };

  const runs = {
    census: async (my) => {
      scatter(); move(); say('sampling.methods.census.start');
      await sleep(dur);
      if (!(await pickAll(my, d3.shuffle(P.slice()), gap / 8))) return false;
      say('sampling.methods.census.done');
      return true;
    },
    simple_random: async (my) => {
      scatter(); move(); say('sampling.methods.simple_random.start', { n });
      await sleep(dur);
      if (!(await pickAll(my, d3.shuffle(P.slice()).slice(0, n)))) return false;
      say('sampling.methods.simple_random.done', { n });
      return true;
    },
    systematic: async (my) => {
      lineup(); move(true); say('sampling.methods.systematic.step1');
      await sleep(dur + (reduce ? 0 : 1200)); if (my !== token) return false;
      const k = 48 / n, start = 1 + Math.floor(Math.random() * k);
      say('sampling.methods.systematic.step2', { n, k, start });
      await sleep(gap * 2);
      const byPos = [...P].sort((a, b) => a.pos - b.pos);
      return pickAll(my, d3.range(n).map((i) => byPos[start - 1 + i * k]));
    },
    stratified: async (my) => {
      strata(); move(); groupLabels.transition().duration(dur).attr('opacity', 1);
      say('sampling.methods.stratified.step1');
      await sleep(dur + (reduce ? 0 : 1200)); if (my !== token) return false;
      const nA = Math.round((DAY / 48) * n), nB = n - nA;
      say('sampling.methods.stratified.step2', { n, nA, nB });
      await sleep(gap * 2);
      return pickAll(my, [...d3.shuffle(P.filter((d) => d.group === 'day')).slice(0, nA), ...d3.shuffle(P.filter((d) => d.group === 'night')).slice(0, nB)]);
    },
    cluster: async (my) => {
      seatAtTables(); people.attr('data-table', (d) => d.table); move(); tablesG.transition().duration(dur).attr('opacity', 1);
      say('sampling.methods.cluster.step1');
      await sleep(dur + (reduce ? 0 : 1200)); if (my !== token) return false;
      const picked = d3.shuffle(d3.range(12)).slice(0, n / 4).sort((a, b) => a - b);
      say('sampling.methods.cluster.step2', { tables: picked.map((t) => t + 1).join(' & ') });
      tableRects.classed('sw-picked', (d) => picked.includes(d.t));
      await sleep(gap * 2);
      return pickAll(my, P.filter((d) => picked.includes(d.table)).sort((a, b) => a.table - b.table));
    },
    convenience: async (my) => {
      nearBreakRoom(); move(); collector.transition().duration(dur).attr('opacity', 1);
      say('sampling.methods.convenience.start');
      await sleep(dur + (reduce ? 0 : 900)); if (my !== token) return false;
      const dist = (d) => Math.hypot(d.tx - collectorAt.x, d.ty - collectorAt.y);
      const chosen = [...P].sort((a, b) => dist(a) - dist(b)).slice(0, n);
      if (!(await pickAll(my, chosen))) return false;
      const day = chosen.filter((d) => d.group === 'day').length;
      say(day >= 6 ? 'sampling.methods.convenience.biased' : 'sampling.methods.convenience.fair', { day, n });
      return true;
    },
  };

  const controls = document.createElement('div');
  controls.className = 'sw-scene-controls';
  const buttons = METHODS.map((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.method = m;
    b.textContent = T(`sampling.methods.${m}.button`);
    b.addEventListener('click', async () => {
      const my = ++token;
      clear(); hideOverlays();
      buttons.forEach((x) => x.classList.toggle('sw-on', x === b));
      if (await runs[m](my) && my === token) root.dataset.done = m;
    });
    return b;
  });
  const reset = document.createElement('button');
  reset.type = 'button';
  reset.className = 'sw-reset';
  reset.textContent = T('sampling.reset');
  reset.addEventListener('click', () => {
    ++token; clear(); hideOverlays(); buttons.forEach((x) => x.classList.remove('sw-on'));
    scatter(); move(); say('sampling.start');
  });
  controls.append(...buttons, reset);

  scatter();
  people.attr('transform', (d) => `translate(${d.tx},${d.ty})`);
  const legend = document.createElement('p');
  legend.className = 'sw-legend';
  legend.append(rich(T('sampling.legend')));
  root.append(controls, caption, svg.node(), legend);
  return root;
}
