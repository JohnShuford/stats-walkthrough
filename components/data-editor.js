// A labeled text box for a list of numbers. OJS viewof-compatible: .value is the raw text.
export function dataEditor({ value, T }) {
  const root = document.createElement('form');
  root.className = 'sw-editor';
  root.addEventListener('submit', (e) => e.preventDefault());
  const label = document.createElement('label');
  const span = document.createElement('span');
  span.textContent = T('editor.label');
  const input = document.createElement('input');
  input.type = 'text';
  input.value = value;
  input.spellcheck = false;
  input.autocomplete = 'off';
  label.append(span, input);
  root.append(label);
  root.value = value;
  // Runs at the input before the event bubbles to root, so viewof sees the new value.
  input.addEventListener('input', () => { root.value = input.value; });
  return root;
}
