// Copy pinned browser builds of each library from node_modules into assets/vendor/,
// so the site never fetches code from a CDN. Rerun after changing a version in package.json.
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'assets/vendor';

// [package, file inside the package, destination inside assets/vendor]
// Load order matters and is fixed in assets/vendor/loader.html:
// d3 before plot (plot's UMD reads the global d3), htl before inputs.
const FILES = [
  ['d3', 'dist/d3.min.js', 'd3.min.js'],
  ['@observablehq/plot', 'dist/plot.umd.min.js', 'plot.umd.min.js'],
  ['htl', 'dist/htl.min.js', 'htl.min.js'],
  ['@observablehq/inputs', 'dist/inputs.min.js', 'inputs.min.js'],
  ['katex', 'dist/katex.min.js', 'katex/katex.min.js'],
  ['js-yaml', 'dist/js-yaml.min.js', 'js-yaml.min.js'],
  ['katex', 'dist/katex.min.css', 'katex/katex.min.css'],
];

const version = (pkg) => JSON.parse(fs.readFileSync(path.join('node_modules', pkg, 'package.json'), 'utf8')).version;

fs.rmSync(OUT, { recursive: true, force: true });
const lines = [];
for (const [pkg, src, dest] of FILES) {
  const to = path.join(OUT, dest);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(path.join('node_modules', pkg, src), to);
  lines.push(`${pkg}@${version(pkg)} ${dest}`);
}
// KaTeX fonts (woff2 only: every browser that runs this site supports it).
fs.mkdirSync(path.join(OUT, 'katex/fonts'), { recursive: true });
for (const f of fs.readdirSync('node_modules/katex/dist/fonts').filter((f) => f.endsWith('.woff2'))) {
  fs.copyFileSync(path.join('node_modules/katex/dist/fonts', f), path.join(OUT, 'katex/fonts', f));
}
fs.writeFileSync(path.join(OUT, 'VERSIONS.txt'), lines.join('\n') + '\n');
console.log(lines.join('\n'));
