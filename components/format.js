// Number display and text helpers shared by every unit. Pure: no window, no DOM.

/** Up to 4 decimals, trailing zeros dropped, no "-0"; non-finite numbers show as an em dash. */
export function fmt(x) {
  if (!Number.isFinite(x)) return '—';
  const r = Math.round(x * 10000) / 10000;
  return Object.is(r, -0) || r === 0 ? '0' : String(r);
}

/** fmt, wrapped in parentheses when negative, for substituting into formulas: 2 + (-3). */
export function paren(x) {
  return x < 0 ? `(${fmt(x)})` : fmt(x);
}

/** Replace {name} placeholders. A placeholder with no value is a bug, so it throws. */
export function fill(template, vars = {}) {
  return template.replace(/\{(\w+)\}/g, (_, name) => {
    if (!(name in vars)) throw new Error(`missing placeholder: ${name}`);
    return String(vars[name]);
  });
}

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The small Markdown subset used in text YAML files:
 * [text]{.hl} [text]{.hl-def} [text]{.hl-trap}, **bold**, `code`, $tex$.
 * A leading "DRAFT " marks text Delta hasn't approved yet.
 */
export function richText(s) {
  let text = String(s);
  const draft = text.startsWith('DRAFT ');
  if (draft) text = text.slice(6);
  // Pull out code and math first so their contents are not treated as marks.
  const stash = [];
  const keep = (html) => `\u0000${stash.push(html) - 1}\u0000`;
  text = text.replace(/`([^`]+)`/g, (_, c) => keep(`<code>${escapeHtml(c)}</code>`));
  text = text.replace(/\$([^$]+)\$/g, (_, t) => keep(`<span class="sw-tex">${escapeHtml(t)}</span>`));
  let html = escapeHtml(text)
    .replace(/\[([^\]]+)\]\{\.(hl|hl-def|hl-trap)\}/g, '<span class="$2">$1</span>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  html = html.replace(/\u0000(\d+)\u0000/g, (_, i) => stash[Number(i)]);
  return { draft, html };
}
