# Statistics, Walked Through

**Live site:** <https://johnshuford.github.io/stats-walkthrough/>

An interactive walk-through of introductory statistical methods. Edit a dataset and watch the mean, variance, and box plot recompute; drag λ, n, or p and watch a distribution reshape; pick a sampling method and watch who gets selected. Every page has a clean surface, with the math, worked steps, and derivations one click deeper.

## Who it's for

People who work with data every day but never studied statistics formally, and anyone curious about stats. If you know what a table, a column, and an average are, you're ready.

## Viewing locally

The easiest way is the [live site](https://johnshuford.github.io/stats-walkthrough/). To view a downloaded copy, serve the built `_site` folder with any local web server, for example:

```bash
python3 -m http.server --directory _site
```

then open <http://localhost:8000>. Everything works offline: all libraries and fonts ship inside the repo, nothing is fetched from the internet.

Double-clicking an HTML file (a `file://` address) is not enough: Chrome blocks the scripts that power the interactive pieces, search, and navigation when pages are opened straight from disk. Pages that rely on them show a short notice with the command above.

## Building

1. Install [Quarto](https://quarto.org/docs/get-started/) (1.11 or later).
2. `npm install` (test tooling and library copies only; nothing is bundled into the site).
3. `npm run render` builds the site into `_site/`.

Adding a new folder of pages? Give it a `_metadata.yml` like `units/_metadata.yml` so math finds the vendored KaTeX (Quarto writes that path into each page as-is). Page text that interactive components show lives in `units/NN-name-text.yml`.

## Testing

`npm test` runs the Playwright checks (built files, the site shell, and offline behavior). Run `npx playwright install chromium` once first.

## Credits and license

Built by John Shuford (Delta) & Opie. The material is grounded in STAT 4000/5000 (Statistical Methods and Applications I) at CU Boulder, Fall 2026; every example and dataset here is original. Not an official university resource.

Content (text, figures, examples) is licensed [CC BY 4.0](LICENSE-CONTENT). Code is licensed [MIT](LICENSE).
