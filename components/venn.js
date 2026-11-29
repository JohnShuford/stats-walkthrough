// Two-event Venn diagram. Regions (atoms) are clickable and keyboard-focusable; an expression list
// shades any of the 13 expressions; outcomes sit in their regions. Shading = ink blue + hatching.
import { EXPRESSIONS, atomExpression, probText } from './casino.js';
import { tex } from './dom.js';
import { outcomeFace } from './drawings.js';

const NS = 'http://www.w3.org/2000/svg';
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const h = (tag, attrs = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) (k === 'class' ? (e.className = v) : e.setAttribute(k, v)); e.append(...kids); return e; };
let uid = 0;

/** Draws the box, circles, and four region shapes. Returns { svg, regions: {a,b,c,d}, geometry }. */
function drawBase({ W, H, r, ax, bx, cy }) {
  const id = `sw-venn-${++uid}`;
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', class: 'sw-venn-svg' });
  const defs = svgEl('defs');
  const pattern = svgEl('pattern', { id: `${id}-hatch`, width: 8, height: 8, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' });
  pattern.append(svgEl('rect', { width: 8, height: 8, class: 'sw-hatch-bg' }), svgEl('line', { x1: 0, y1: 0, x2: 0, y2: 8, class: 'sw-hatch-line' }));
  const mask = (name, holes, base) => {
    const m = svgEl('mask', { id: `${id}-${name}` });
    m.append(base());
    for (const cx of holes) m.append(svgEl('circle', { cx, cy, r, fill: 'black' }));
    return m;
  };
  defs.append(pattern,
    mask('notB', [bx], () => svgEl('rect', { x: 0, y: 0, width: W, height: H, fill: 'white' })),
    mask('notA', [ax], () => svgEl('rect', { x: 0, y: 0, width: W, height: H, fill: 'white' })),
    mask('neither', [ax, bx], () => svgEl('rect', { x: 0, y: 0, width: W, height: H, fill: 'white' })));
  const clipB = svgEl('clipPath', { id: `${id}-clipB` }); clipB.append(svgEl('circle', { cx: bx, cy, r })); defs.append(clipB);
  svg.append(defs);
  const regions = {
    d: svgEl('rect', { x: 4, y: 4, width: W - 8, height: H - 8, mask: `url(#${id}-neither)` }),
    a: svgEl('circle', { cx: ax, cy, r, mask: `url(#${id}-notB)` }),
    c: svgEl('circle', { cx: bx, cy, r, mask: `url(#${id}-notA)` }),
    b: svgEl('circle', { cx: ax, cy, r, 'clip-path': `url(#${id}-clipB)` }),
  };
  // A point inside each region (viewBox units), for tests and for placing labels.
  const inside = { a: [ax - r * 0.55, cy], b: [(ax + bx) / 2, cy], c: [bx + r * 0.55, cy], d: [W - 30, H - 20] };
  for (const [atom, shape] of Object.entries(regions)) {
    shape.setAttribute('data-atom', atom); shape.setAttribute('class', 'sw-region');
    shape.setAttribute('data-hit', inside[atom].join(','));
    svg.append(shape);
  }
  svg.append(svgEl('rect', { x: 4, y: 4, width: W - 8, height: H - 8, class: 'sw-venn-outline' }),
    svgEl('circle', { cx: ax, cy, r, class: 'sw-venn-outline' }), svgEl('circle', { cx: bx, cy, r, class: 'sw-venn-outline' }));
  const label = (x, y, text, cls = 'sw-venn-letter') => { const t = svgEl('text', { x, y, class: cls, 'text-anchor': 'middle' }); t.textContent = text; svg.append(t); };
  label(ax - r * 0.55, cy - r - 8, 'A'); label(bx + r * 0.55, cy - r - 8, 'B'); label(18, 24, 'S', 'sw-venn-letter sw-venn-s');
  return { svg, regions, hatch: `url(#${id}-hatch)`, id };
}

export function venn(summary, table, T, store = { id: 'A' }) {
  const W = 680, H = 330, r = 112, ax = 270, bx = 410, cy = 175;
  const { svg, regions } = drawBase({ W, H, r, ax, bx, cy });
  const root = h('div', { class: 'sw-venn' });
  const title = h('h3', { class: 'sw-venn-title' });
  const formula = h('div', { class: 'sw-venn-formula', 'aria-live': 'polite' });

  // Outcomes inside their regions.
  const anchors = { a: [ax - r * 0.55, cy], b: [(ax + bx) / 2, cy], c: [bx + r * 0.55, cy], d: [W - 70, H - 40] };
  const small = table.game === 'die';
  const layer = svgEl('g', { class: 'sw-venn-outcomes' });
  for (const [atom, [x0, y0]] of Object.entries(anchors)) {
    const keys = summary.atoms[atom];
    if (small) {
      keys.forEach((k, i) => {
        const fo = svgEl('foreignObject', { x: x0 - 34 + (i % 3) * 24, y: y0 - 24 + Math.floor(i / 3) * 26, width: 24, height: 24 });
        fo.append(outcomeFace('die', k, 20));
        layer.append(fo);
      });
    } else {
      const t = svgEl('text', { x: x0, y: y0 + 6, 'text-anchor': 'middle', class: 'sw-venn-count' });
      t.textContent = String(keys.length);
      layer.append(t);
    }
  }
  svg.append(layer);

  // Expression list.
  const list = h('ul', { role: 'listbox', tabindex: '0', class: 'sw-venn-list-box', 'aria-label': T('venn.list') });
  const options = EXPRESSIONS.map((e) => {
    const li = h('li', { role: 'option', 'data-expr': e.id, 'aria-selected': 'false' }, tex(e.tex));
    li.addEventListener('click', () => select(e.id));
    list.append(li);
    return li;
  });
  let cursor = EXPRESSIONS.findIndex((e) => e.id === store.id);
  list.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      ev.preventDefault();
      cursor = (cursor + (ev.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options.forEach((o, i) => o.classList.toggle('sw-cursor', i === cursor));
    } else if (ev.key === 'Enter' || ev.key === ' ') {
      ev.preventDefault();
      select(EXPRESSIONS[cursor].id);
    }
  });

  // Regions are buttons too.
  for (const [atom, shape] of Object.entries(regions)) {
    shape.setAttribute('tabindex', '0');
    shape.setAttribute('role', 'button');
    shape.setAttribute('aria-label', T(`venn.atoms.${atom}`));
    const go = () => select(atomExpression(atom));
    shape.addEventListener('click', go);
    shape.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); go(); } });
  }

  function select(id) {
    store.id = id;
    const e = EXPRESSIONS.find((x) => x.id === id);
    cursor = EXPRESSIONS.indexOf(e);
    options.forEach((o, i) => { o.setAttribute('aria-selected', String(o.dataset.expr === id)); o.classList.toggle('sw-cursor', i === cursor); });
    for (const [atom, shape] of Object.entries(regions)) shape.classList.toggle('sw-shaded', e.atoms.includes(atom));
    const count = e.atoms.reduce((n, a) => n + summary.atoms[a].length, 0);
    title.replaceChildren(tex(e.tex), ...(e.name ? [document.createTextNode(`: ${T(`venn.names.${e.id}`)}`)] : []));
    formula.replaceChildren(tex(String.raw`P(${e.tex}) = \frac{|${e.tex}|}{|S|} = ${probText(count, summary.total).replace('≈', String.raw`\approx`)}`));
    renderList(e);
  }

  // Full outcome list for big games.
  const show = h('button', { type: 'button', class: 'sw-venn-show' }, T('venn.show'));
  const listOut = h('div', { class: 'sw-venn-list', hidden: '' });
  show.addEventListener('click', () => { listOut.hidden = !listOut.hidden; show.textContent = T(listOut.hidden ? 'venn.show' : 'venn.hide'); });
  function renderList(e) {
    const keys = e.atoms.flatMap((a) => summary.atoms[a]);
    listOut.replaceChildren(h('p', { class: 'sw-note' }, keys.length ? keys.join(', ') : T('venn.none')));
  }

  for (const shape of Object.values(regions)) shape.style.setProperty('--sw-hatch', `url(#${svg.querySelector('pattern').id})`);
  const side = h('div', { class: 'sw-venn-side' }, h('p', { class: 'sw-note' }, T('venn.pick')), list);
  root.append(title, h('div', { class: 'sw-venn-body' }, h('div', { class: 'sw-venn-figure' }, svg), side), formula, ...(small ? [] : [show, listOut]));
  select(store.id);
  return root;
}

/** Small, non-interactive Venn for the Rules card: shade some atoms, optionally dim everything outside A or B. */
export function miniVenn(summary, { shade = [], dimOutside = null } = {}) {
  const W = 260, H = 150, r = 52, ax = 105, bx = 155, cy = 78;
  const { svg, regions } = drawBase({ W, H, r, ax, bx, cy });
  svg.classList.add('sw-mini-venn');
  svg.setAttribute('role', 'img');
  svg.setAttribute('width', W);
  for (const [atom, shape] of Object.entries(regions)) {
    shape.classList.toggle('sw-shaded', shade.includes(atom));
    shape.style.setProperty('--sw-hatch', `url(#${svg.querySelector('pattern').id})`);
    if (dimOutside && !(dimOutside === 'B' ? ['b', 'c'] : ['a', 'b']).includes(atom)) shape.classList.add('sw-dimmed');
  }
  return svg;
}
