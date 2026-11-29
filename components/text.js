// Look up the sentences a unit's components show, from that unit's text YAML file.
// Pure: the YAML parser is passed in (window.jsyaml.load on pages, js-yaml in tests).
import { fill } from './format.js';

export function createText(source, parse) {
  const data = parse(source) ?? {};
  const flat = new Map();
  const walk = (node, prefix) => {
    for (const [k, v] of Object.entries(node)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (v !== null && typeof v === 'object' && !Array.isArray(v)) walk(v, key);
      else flat.set(key, v);
    }
  };
  walk(data, '');
  const used = new Set();
  const raw = (key) => {
    if (!flat.has(key)) throw new Error(`missing text: ${key}`);
    used.add(key);
    return flat.get(key);
  };
  const T = (key, vars) => (vars ? fill(String(raw(key)), vars) : String(raw(key)));
  T.raw = raw;
  T.keys = () => [...flat.keys()];
  T.used = () => [...used];
  return T;
}
