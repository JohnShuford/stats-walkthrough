// Vertical-tab card: a radio-group rail on the left, a panel on the right.
// OJS viewof-compatible: .value is the selected tab id; the page fills the panel with setPanel().
let uid = 0;
export function conceptCard({ tabs, value }) {
  const name = `sw-card-${++uid}`;
  const root = document.createElement('div');
  root.className = 'sw-card';
  const rail = document.createElement('div');
  rail.className = 'sw-tabs';
  rail.setAttribute('role', 'radiogroup');
  for (const t of tabs) {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'radio';
    input.name = name;
    input.value = t.id;
    input.checked = t.id === value;
    input.addEventListener('change', () => {
      root.value = t.id;
      root.dispatchEvent(new Event('input', { bubbles: true }));
    });
    label.append(input, document.createTextNode(t.label));
    rail.append(label);
  }
  const panel = document.createElement('div');
  panel.className = 'sw-panel';
  root.append(rail, panel);
  root.value = value;
  root.setPanel = (el) => panel.replaceChildren(el);
  return root;
}
