// R / SQL / Python tabs with a Copy button.
export function codeTabs(snippets, T) {
  const langs = Object.keys(snippets);
  const root = document.createElement('div');
  root.className = 'sw-code';
  const bar = document.createElement('div');
  bar.className = 'sw-code-bar';
  bar.setAttribute('role', 'tablist');
  const pre = document.createElement('pre');
  const code = document.createElement('code');
  pre.append(code);
  const buttons = langs.map((lang) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.textContent = lang;
    return b;
  });
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'sw-copy';
  copy.textContent = T('card.copy');
  const show = (i) => {
    buttons.forEach((b, j) => b.setAttribute('aria-selected', String(i === j)));
    code.textContent = snippets[langs[i]];
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => show(i)));
  copy.addEventListener('click', async () => {
    await navigator.clipboard.writeText(code.textContent);
    copy.textContent = T('card.copied');
    setTimeout(() => (copy.textContent = T('card.copy')), 1200);
  });
  bar.append(...buttons, copy);
  root.append(bar, pre);
  show(0);
  return root;
}
