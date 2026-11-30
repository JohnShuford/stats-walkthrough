# CLAUDE.md — working on this site

Read `README.md` for what the site is and how to build and test it. This file is how we work on it.

## Who does what

- **Delta (John Shuford) drives.** Delta sketches each unit, decides the look and the interactive elements, writes every sentence readers see, and approves each unit's design doc before anything is built. Call him Delta.
- **Claude ("Opie") builds.** Components, tests, plans, and placeholder text that Delta rewrites. Offer options with a recommendation; don't make design calls silently, and list every call you made in the handoff.
- **Examples are original.** Nothing copied from the course's instructor materials (no instructor IP); the course is credited as the foundation in the footer and About page.

## Per-unit workflow

1. Delta shares a sketch → play it back, fill gaps as proposals → design doc in `docs/superpowers/specs/YYYY-MM-DD-unit-N-design.md` (committed on `main`) → Delta approves.
2. Build plan in `docs/superpowers/plans/` (on `main`) → Delta reviews.
3. Build on a `unit-N` branch cut from the previous unit's branch, test-first, task by task; self-review the whole branch at the end; report rulings and deferred minors.

## Status and branches

- Units 1–3 are built on stacked branches `unit-1` → `unit-2` → `unit-3`; none merged yet. `main` holds the foundation (live site) and all specs and plans.
- Merge order: `unit-1`, then `unit-2`, then `unit-3`, each only after Delta's text replaces the drafts and `npm run test:release` passes. Pushing to `main` deploys.
- Next up: Delta's Unit 4 sketch (expectation, variance, the Normal).

## Text and the draft gate

- Every sentence a component shows lives in `units/NN-name-text.yml`; formulas (TeX) live in code. Names and labels are plain; sentences start with `DRAFT ` until Delta rewrites them. Page prose sits in `::: {.sw-draft}` blocks.
- `npm run test:release` (`SW_RELEASE=1`) fails while any draft remains. Each unit's text-coverage test fails if a YAML key is unused or missing.

## Technical rules (each one learned the hard way)

- **Offline only.** All libraries are vendored in `assets/vendor/` (`npm run vendor`); nothing loads from a CDN. A static test enforces it.
- **Never use OJS `import {…} from "…"` in pages**: Quarto then fetches `marked` from a CDN. Load components with `SW = import(new URL("../components/index.js", document.baseURI).href)`.
- **No bubbling `input` events out of a panel inside a concept card.** The card is an OJS `viewof`; a bubbling input makes OJS rebuild the panel (see `countingPanel` and `distPanel`).
- **Colors come only from theme variables** (`assets/theme.scss` → `--sw-*`); a test bans hex colors in `components/*.js`.
- **Pure math modules are window-free** and unit-tested in Node (`tests/unit/`). Unit 3's distributions are checked against R through `tests/fixtures/unit3-reference.json` (regenerate with `npm run reference:unit3`; needs R and jsonlite).
- **Snippet tests run the R and Python** they show. R checks skip without `Rscript`; Python checks skip without SciPy, so point `SW_PYTHON` at a Python that has it.
- **Tests:** `npm run render`, then `npx playwright test --project=unit --project=http` (CI runs the same). The `file` project covers `file://` viewing only.

## Writing style

- Never hard-wrap Markdown: one line per paragraph or bullet.
- Site style is "Textbook, color-coded": yellow highlighter for the one big idea, green for a term's first definition, pink for traps, sticky notes for "Try this". No handwritten-note styling.
