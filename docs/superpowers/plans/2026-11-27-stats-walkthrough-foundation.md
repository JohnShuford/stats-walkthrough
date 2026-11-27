# Stats Walkthrough — Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the `stats-walkthrough` repo as a working, deployed Quarto site shell (sidebar, search, footer, editable theme, placeholder pages) with all JS/math libraries vendored and proven to work offline, so Unit 1 can be built on it.

**Architecture:** A Quarto website project. Interactive pages use Quarto's built-in Observable JS (OJS) cells; D3, Observable Plot, Observable Inputs, and KaTeX are vendored into `assets/vendor/` and loaded as classic `<script>` tags (globals) so nothing is fetched from a CDN. Browser behavior is tested with Playwright against both a local HTTP server and `file://`.

**Tech Stack:** Quarto 1.11.x (Homebrew cask), Observable JS (Quarto built-in), D3 7, @observablehq/plot, @observablehq/inputs, KaTeX, Playwright (dev only, `@playwright/test`), GitHub Actions + GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-11-25-stats-walkthrough-site-design.md` (moved into the new repo in Task 1)

**Scope:** This is plan 1 of several. It covers the repo, the shell, the offline check, and deployment. Unit 1 (components + page) and the Appendix each get their own plan after Delta approves their look; Delta writes Unit 1's prose.

## Global Constraints

- Static only: output is plain HTML/CSS/JS in `_site/`. No backend, no framework beyond Quarto.
- Offline: no CDN fetches at view time. All JS libraries and math rendering are vendored into `assets/vendor/`.
- No webR / Shinylive.
- Public repo `JohnShuford/stats-walkthrough`, local path `~/Documents/Projects/stats-walkthrough`. Nothing from the course repo's `_assignments/`, instructor slides, or solution files ever goes in.
- Footer on every page, exact text: `Built by John Shuford (Delta) & Opie · Grounded in STAT 4000/5000, CU Boulder, Fall 2026 · Not an official university resource.`
- No CU logo or wordmark anywhere.
- Site title (placeholder): `Statistics, Walked Through`.
- Look: high-contrast light theme with black; every color, font, and spacing value is a variable in `assets/theme.scss`. Text and UI colors meet WCAG AA.
- No hard-wrapped Markdown: one line per paragraph or bullet in every `.md`/`.qmd`.
- Licenses: content CC BY 4.0 (`LICENSE-CONTENT`), code MIT (`LICENSE`).
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Double-clicking `_site/index.html` (file://) in Chrome** — the reader either gets a working page or a visible message telling them to run `python3 -m http.server`; never a silently blank interactive. Test: Task 3, `offline.spec.ts` file:// project.
2. **Viewing with no network** — zero requests to any external host on every page. Test: Task 3, `offline.spec.ts` "no external requests"; Task 2, `static.spec.ts` "no CDN URLs in built files".
3. **Site served from a subpath** (`https://johnshuford.github.io/stats-walkthrough/`) — all internal links and assets resolve; no root-absolute `href="/` or `src="/`. Test: Task 2, `static.spec.ts` "no root-absolute links".
4. **Phone-width screen (390 px)** — sidebar collapses behind a toggle and opens when tapped; content is not cut off. Test: Task 2, `shell.spec.ts` "sidebar collapses on mobile".
5. **Keyboard-only reader** — Cmd/Ctrl+K opens search; the smoke-page slider moves with arrow keys and the live value updates. Test: Task 2 `shell.spec.ts` "search opens with keyboard"; Task 3 `offline.spec.ts` "slider works from keyboard".

---

## File Structure

```
stats-walkthrough/
  _quarto.yml                 site config: title, sidebar, search, footer, theme, math, vendor include   (Task 2, 3)
  index.qmd                   landing page placeholder                                                     (Task 2)
  about.qmd                   authors, course credit, not-official disclaimer                              (Task 2)
  appendix.qmd                placeholder                                                                  (Task 2)
  units/01-eda.qmd … 07-hypothesis-testing.qmd   placeholders                                              (Task 2)
  dev/smoke.qmd               offline/OJS regression fixture, not in sidebar                               (Task 3)
  assets/theme.scss           style tokens                                                                 (Task 2)
  assets/vendor/              d3, plot, inputs, katex + vendor.html script tags                            (Task 3)
  scripts/vendor.mjs          copies library builds from node_modules into assets/vendor                   (Task 3)
  tests/static.spec.ts        checks on built files (no CDN, no root-absolute links, footer everywhere)     (Task 2, 3)
  tests/shell.spec.ts         browser checks of the shell                                                  (Task 2)
  tests/offline.spec.ts       browser checks of OJS + vendored libs over http and file://                  (Task 3)
  playwright.config.ts        projects: http (serves _site on :4321) and file                              (Task 1)
  package.json                devDependencies only; scripts: render, test, vendor                          (Task 1)
  .github/workflows/publish.yml  render + deploy to Pages                                                  (Task 4)
  docs/superpowers/specs/…    design doc        docs/superpowers/plans/…   this plan                       (Task 1)
  README.md  LICENSE  LICENSE-CONTENT  .gitignore                                                          (Task 1)
```

---

### Task 1: Bootstrap the repo

**Files:**
- Create: `~/Documents/Projects/stats-walkthrough/` with `README.md`, `LICENSE` (MIT, "John Shuford"), `LICENSE-CONTENT` (CC BY 4.0), `.gitignore` (`_site/`, `.quarto/`, `node_modules/`, `test-results/`, `playwright-report/`, `.DS_Store`), `package.json`, `playwright.config.ts`, `tests/sanity.spec.ts`
- Move: spec and this plan from the course repo's `docs/superpowers/` into the same paths in the new repo (delete the course-repo copies; they were never committed there)

**Interfaces:**
- Produces: npm scripts `render` = `quarto render`, `test` = `playwright test`, `vendor` = `node scripts/vendor.mjs`; Playwright projects named `http` (baseURL `http://localhost:4321`, webServer `python3 -m http.server 4321 --directory _site`) and `file` (no webServer; tests build `file://` URLs from `path.resolve('_site', …)`).

- [ ] **Step 1:** `brew install --cask quarto`, then `quarto check`. Expected: Quarto 1.11.x reported, Pandoc OK.
- [ ] **Step 2:** Create the directory, `git init -b main`, move in the spec and plan, add the files listed above. `npm init -y`, `npm i -D @playwright/test`, `npx playwright install chromium`.
- [ ] **Step 3: Write the failing test** `tests/sanity.spec.ts`: test `"site was built"` asserts `fs.existsSync('_site/index.html')` is true. Run `npx playwright test --project=http`. Expected: FAIL (no `_site`; the webServer may also fail to start — either failure is acceptable here).
- [ ] **Step 4:** Add a one-line `_quarto.yml` (`project: {type: website}`) and a one-line `index.qmd` (`# Statistics, Walked Through`), run `npm run render`, rerun the test. Expected: PASS.
- [ ] **Step 5:** README sections: what this is (one paragraph from the spec's Intent), who it's for, how to build (`brew install --cask quarto`, `npm i`, `npm run render`), how to test (`npm test`), "Viewing locally" heading with `TODO(Task 3)` placeholder, license line.
- [ ] **Step 6: Commit** `chore: bootstrap stats-walkthrough repo with design doc and plan`.
- [ ] **Step 7:** `gh repo create JohnShuford/stats-walkthrough --public --source . --push --description "An interactive walk-through of introductory statistical methods"`. Expected: repo URL printed; `git log origin/main -1` matches local.

### Task 2: Site shell — sidebar, search, footer, theme, placeholder pages

**Files:**
- Modify: `_quarto.yml`, `index.qmd`
- Create: `about.qmd`, `appendix.qmd`, `units/01-eda.qmd`, `units/02-probability.qmd`, `units/03-random-variables.qmd`, `units/04-expectation-normal.qmd`, `units/05-sampling-clt-ci.qmd`, `units/06-more-intervals.qmd`, `units/07-hypothesis-testing.qmd`, `assets/theme.scss`, `tests/static.spec.ts`, `tests/shell.spec.ts`
- Delete: `tests/sanity.spec.ts` (superseded)

**Interfaces:**
- Consumes: Task 1 npm scripts and Playwright projects.
- Produces: unit page paths above (later plans fill them); sidebar entry titles `Unit 1 — EDA & Sampling`, `Unit 2 — Probability`, `Unit 3 — Random Variables`, `Unit 4 — Expectation, Variance & the Normal`, `Unit 5 — Sampling, CLT & Confidence Intervals`, `Unit 6 — More Intervals`, `Unit 7 — Hypothesis Testing`, then `Appendix`; theme variables named `$sw-bg`, `$sw-text`, `$sw-accent`, `$sw-muted`, `$sw-border`, `$sw-font-body`, `$sw-font-mono`, `$sw-space` in `assets/theme.scss`, mapped onto Bootstrap/Quarto variables (`$body-bg`, `$body-color`, `$link-color`, …).

- [ ] **Step 1: Write the failing tests.**
  `static.spec.ts` (reads files from `_site/`, no browser):
  - `"footer on every page"`: every `_site/**/*.html` contains the exact footer string from Global Constraints.
  - `"no CDN URLs in built files"`: no `_site/**/*.{html,js,css}` contains `cdn.jsdelivr.net`, `unpkg.com`, `cdnjs`, `fonts.googleapis`, or `fonts.gstatic`.
  - `"no root-absolute links"`: no `_site/**/*.html` matches `/(href|src)="\/(?!\/)/`.
  - `"no CU branding assets"`: no file under `_site/` has `cu-` or `boulder` in its filename.
  `shell.spec.ts` (project `http`):
  - `"sidebar lists units and appendix"`: on `/`, the sidebar's link texts equal the eight titles above, in order.
  - `"every sidebar link loads"`: each sidebar link returns 200 and its `<h1>` contains the unit's title.
  - `"sidebar collapses on mobile"`: at viewport 390×844 the sidebar is hidden; clicking the sidebar toggle makes it visible.
  - `"search opens with keyboard"`: pressing `Meta+K` (and `Control+K` in a second assertion) makes the search input visible and focused; typing `Appendix` shows a result linking to `appendix.html`.
- [ ] **Step 2:** `npm run render && npm test`. Expected: the new tests FAIL (no sidebar, no footer, placeholder pages missing).
- [ ] **Step 3: Implement.** `_quarto.yml`: `website.title`, `website.sidebar` (style `docked`, `collapse-level: 1`, contents in the order above), `website.search` (`location: sidebar`, `type: overlay`, keyboard shortcut `k`), `website.page-footer.center` = exact footer text, `format.html.theme: [default, assets/theme.scss]` (use `default`: some Bootswatch themes import Google Fonts and would break the offline rule), `toc: true`. Placeholder pages: title + one line "This unit is being built." `about.qmd`: authors (John Shuford "Delta" & Opie), credit that the material is grounded in STAT 4000/5000 at CU Boulder, every example is original, not an official university resource, licenses. Theme: black text `#111111` on white `#FFFFFF`, accent black, muted `#555555`, system font stacks; no web fonts.
- [ ] **Step 4:** If Quarto's search doesn't bind Cmd/Ctrl+K natively, add a short `assets/search-shortcut.html` (included via `include-after-body`) that listens for `k` with `metaKey||ctrlKey` and focuses the search input. Rerun `npm run render && npm test`. Expected: all PASS.
- [ ] **Step 5: Commit** `feat: site shell with sidebar, search, footer, and theme tokens`, then `git push`.

### Task 3: Vendored libraries + offline smoke page (the early risk check)

**Files:**
- Create: `scripts/vendor.mjs`, `assets/vendor/` (generated, committed), `assets/vendor/vendor.html`, `dev/smoke.qmd`, `tests/offline.spec.ts`
- Modify: `_quarto.yml`, `package.json` (add deps `d3@7`, `@observablehq/plot`, `@observablehq/inputs`, `katex` as **devDependencies**: they are copied, not bundled), `tests/static.spec.ts`, `README.md`

**Interfaces:**
- Consumes: Task 2 shell and tests.
- Produces: globals `window.d3`, `window.Plot`, `window.Inputs`, `window.katex` on every page, loaded in that order by `assets/vendor/vendor.html` (via `include-in-header`). Convention for all later OJS pages: start with cells `d3 = window.d3`, `Plot = window.Plot`, `Inputs = window.Inputs` to shadow the OJS stdlib's CDN-loading builtins, and render math with `katex.render(...)` into a returned element, never the stdlib `tex`. `dev/smoke.qmd` stays as the regression fixture for this convention.

- [ ] **Step 1:** `npm run vendor` implementation: `scripts/vendor.mjs` copies the UMD/minified builds into `assets/vendor/` (`d3.min.js`, Plot's UMD build, Inputs' UMD build, `katex/katex.min.js`, `katex/katex.min.css`, `katex/fonts/`) and writes `assets/vendor/VERSIONS.txt` with each package's version. Check the actual filenames with `ls node_modules/<pkg>/dist` before writing the copy list. Plot's UMD build expects a global `d3`, which is why d3 loads first.
- [ ] **Step 2: Write `dev/smoke.qmd`** (in no sidebar; `search: false` in its front matter): a slider `lambda` (Inputs.range [0.5, 20], step 0.5, value 4, label "λ"), a Plot bar chart of the Poisson(λ) pmf for k = 0…30 (computed in JS, not with a CDN library), a KaTeX-rendered line `E[X] = \lambda = <value>` with an element id `smoke-mean` holding the current λ as text, and a `<noscript>`/fallback block `#local-server-hint` that is shown by default and hidden by the first OJS cell that runs (text: "If this page looks empty, run `python3 -m http.server` in the `_site` folder and open http://localhost:8000").
- [ ] **Step 3:** Point math at the vendored KaTeX: `html-math-method: {method: katex, url: <relative path to assets/vendor/katex/>}`. Verify the path resolves from both `index.html` (depth 0) and `units/*.html` (depth 1); if Quarto doesn't rewrite it per depth, load KaTeX CSS from `vendor.html` instead and use `html-math-method: plain` plus a small auto-render call. Pick whichever passes the tests.
- [ ] **Step 4: Write the failing tests** in `offline.spec.ts`, for both projects (`http`, and `file` with URLs built from `_site/dev/smoke.html`). In each test, block every request whose URL is not `localhost:4321` or `file:` and record it:
  - `"no external requests"`: load `dev/smoke.html`, `index.html`, and `units/01-eda.html`; the recorded external-request list is empty.
  - `"slider updates chart and math"`: on the smoke page, set λ to 10; `#smoke-mean` text becomes `10` and the chart's tallest bar is at k = 9 or 10 (the Poisson(10) mode).
  - `"slider works from keyboard"`: focus the slider, press `ArrowRight` twice; `#smoke-mean` reads `5`.
  - `"math renders"`: the page contains at least one `.katex` element and no raw `$` delimiters in visible text.
  - `"fallback hint hidden when OJS runs"`: `#local-server-hint` is not visible.
  Add to `static.spec.ts`: `"vendored libraries present"`: each file listed in `VERSIONS.txt` exists.
- [ ] **Step 5:** `npm run vendor && npm run render && npm test`. Expected: the `http` project PASSES. Record the `file` project result as-is; it is the verdict, not something to force green.
- [ ] **Step 6: Decide from the `file` result and record it.**
  - If `file` PASSES: README "Viewing locally" says "open `_site/index.html` in your browser."
  - If `file` FAILS because Chrome blocks module scripts on `file://`: first try `embed-resources: true` on `dev/smoke.qmd` alone and rerun. If that passes, record the per-page option as the path forward. If not, mark the `file` project's interactive tests `test.fixme` with a comment pointing to the README, keep `"fallback hint …"` as a `file` test that asserts the hint **is** visible, and README says "run `python3 -m http.server --directory _site` and open http://localhost:8000; double-clicking shows how to do this."
  - Either way, add one line to the spec's Risks section with the result and date.
- [ ] **Step 7: Commit** `feat: vendor d3/plot/inputs/katex and prove offline OJS smoke page` (include the README and spec updates), then `git push`.

### Task 4: Publish to GitHub Pages

**Files:**
- Create: `.github/workflows/publish.yml`
- Modify: `README.md` (add the live URL)

**Interfaces:**
- Consumes: `npm run render`, `npm test` from Tasks 1–3.
- Produces: live site at `https://johnshuford.github.io/stats-walkthrough/`, updated on every push to `main`.

- [ ] **Step 1:** Workflow on push to `main`: checkout, `quarto-dev/quarto-actions/setup@v2`, `actions/setup-node` (22), `npm ci`, `npx playwright install --with-deps chromium`, `npm run render`, `npm test -- --project=http`, then `actions/upload-pages-artifact` (path `_site`) and `actions/deploy-pages`. Permissions `pages: write`, `id-token: write`. Tests gate the deploy.
- [ ] **Step 2:** Enable Pages with source "GitHub Actions": `gh api -X POST repos/JohnShuford/stats-walkthrough/pages -f build_type=workflow` (or PUT if it already exists).
- [ ] **Step 3: Commit and push** `ci: render, test, and deploy to GitHub Pages`. Watch the run: `gh run watch`. Expected: green.
- [ ] **Step 4: Verify live:** `curl -s https://johnshuford.github.io/stats-walkthrough/ | grep -c "Built by John Shuford (Delta) & Opie"` → `1`; `curl -s -o /dev/null -w "%{http_code}" https://johnshuford.github.io/stats-walkthrough/units/01-eda.html` → `200`; `curl -s …/dev/smoke.html | grep -c local-server-hint` → `1`.
- [ ] **Step 5:** README: live URL at the top. Commit `docs: add live site URL` and push.

---

## Self-review notes

- Spec coverage for this plan's scope: repo/public/licenses (T1), sidebar + collapse + search + footer + editable theme + no CU branding (T2), offline vendoring + `file://` risk check + Quarto/OJS approach (T3), Pages hosting (T4). Deferred to later plans by design: shared components, Unit 1, Appendix, Units 2–7, final visual style (Delta-driven).
- Interfaces used later: the `window.*` shadowing convention and `dev/smoke.qmd` (T3) are what the Unit 1 plan builds on.
