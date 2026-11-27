# Statistics, Walked Through

An interactive walk-through of introductory statistical methods. Edit a dataset and watch the mean, variance, and box plot recompute; drag λ, n, or p and watch a distribution reshape; pick a sampling method and watch who gets selected. Every page has a clean surface, with the math, worked steps, and derivations one click deeper.

## Who it's for

People who work with data every day but never studied statistics formally, and anyone curious about stats. If you know what a table, a column, and an average are, you're ready.

## Viewing locally

TODO(Task 3)

## Building

1. Install [Quarto](https://quarto.org/docs/get-started/) (1.11 or later).
2. `npm install` (test tooling and library copies only; nothing is bundled into the site).
3. `npm run render` builds the site into `_site/`.

## Testing

`npm test` runs the Playwright checks (built files, the site shell, and offline behavior). Run `npx playwright install chromium` once first.

## Credits and license

Built by John Shuford (Delta) & Opie. The material is grounded in STAT 4000/5000 (Statistical Methods and Applications I) at CU Boulder, Fall 2026; every example and dataset here is original. Not an official university resource.

Content (text, figures, examples) is licensed [CC BY 4.0](LICENSE-CONTENT). Code is licensed [MIT](LICENSE).
