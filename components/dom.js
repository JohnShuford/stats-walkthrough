// Browser helpers: render math and the YAML text subset into elements.
import { richText } from './format.js';

/** KaTeX-rendered math. */
export function tex(src, display = false) {
  const el = document.createElement(display ? 'div' : 'span');
  window.katex.render(src, el, { displayMode: display, throwOnError: false });
  return el;
}

/** A span from the YAML text subset (highlights, bold, code, $math$), marked if still a draft. */
export function rich(s) {
  const { draft, html } = richText(s);
  const el = document.createElement('span');
  el.innerHTML = html;
  for (const m of el.querySelectorAll('.sw-tex')) window.katex.render(m.textContent, m, { throwOnError: false });
  if (draft) el.classList.add('sw-draft');
  return el;
}
