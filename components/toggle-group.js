// A row of mutually exclusive buttons (aria-pressed). OJS viewof-compatible: .value is the pressed id.
export function toggleGroup({ ids, labels, value = ids[0], ariaLabel, onChange }) {
  const root = document.createElement('div');
  root.className = 'sw-toggle';
  root.setAttribute('role', 'group');
  if (ariaLabel) root.setAttribute('aria-label', ariaLabel);
  const buttons = ids.map((id, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.toggle = id;
    b.setAttribute('aria-pressed', String(id === value));
    b.textContent = labels[i];
    b.addEventListener('click', () => {
      buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      root.value = id;
      if (onChange) onChange(id);
      else root.dispatchEvent(new Event('input', { bubbles: true }));
    });
    return b;
  });
  root.append(...buttons);
  root.value = value;
  return root;
}
