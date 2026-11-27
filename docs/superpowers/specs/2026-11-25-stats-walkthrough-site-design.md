# Stats Walkthrough Site — Design

**Date:** 2026-11-25
**Status:** Draft, awaiting Delta's approval
**Source material:** Notion 📊 Statistics crib sheet (Units 1–7), `docs/reference/` in the STAT 5000 course repo, Delta's sketch `Site Planning.pdf` (Unit 1)

## Intent

An interactive walk-through of the material from STAT 4000/5000 (Statistical Methods and Applications I, CU Boulder, Fall 2026), built as a static website. The reader learns by changing things and watching what happens: edit a dataset and see the mean, variance, and box plot recompute; drag λ, n, or p and watch a distribution reshape; pick a sampling method and watch stick figures get selected.

The interactivity is the point: see how a distribution's shape and tails change as its parameters move, see what one large outlier does to the mean versus the median, and tie every distribution to real-world examples a reader recognizes.

**Why:** Delta wants his teammates at work, who handle data daily but have no formal stats training, to be able to understand statistics, and he wants something shareable with others who are curious about stats (e.g. someone weighing a stats program). Building it also deepens Delta's own understanding of the course.

**Audience:** data-literate non-statisticians. They know tables, columns, averages, and probably SQL. They don't know sampling distributions, p-values, or what a pmf is. Accessible, never dumbed down.

## Design principle: clean surface, deep layers

The site should pull a reader in. The surface of every page is clean: an interactive element, a plain-language explanation, and a real-world example. A reader who wants more can drill down, layer by layer:

1. **Surface:** the interactive, a one-paragraph intuition, a real-world example, and a "what to notice" hint.
2. **Math:** the definition, the equation, and the worked computation with current values substituted, every step shown.
3. **Depth:** derivations, proofs, edge cases, and links to the Appendix and textbook sections.

Layers 2 and 3 are collapsed by default and open in place (no page change), so the exterior stays uncluttered while the depth is always one click away.

## Goals

- One page per unit, following the course arc (see Content map), plus an Appendix.
- Every concept that has a number in it is interactive: editable data or parameter sliders, with charts, numbers, and the worked math updating live.
- Worked math shows every step with the current values substituted ("no skipped steps").
- "Try it" code for each computation in **R, SQL, and Python** (tabbed), where SQL is meaningful; where SQL can't do it (distributions, simulation), say so plainly. Snippets are **copy-and-paste ready**: self-contained (the data is defined inline, needed packages named), with a copy button, and the output they produce matches the numbers on the page.
- Works two ways from the same files: hosted on GitHub Pages (share by link) and cloned/downloaded and opened locally, offline.
- Lightweight: no build server, no backend, no framework beyond Quarto.

## Non-goals

- Not a homework-help site. Nothing from graded course assignments (`_assignments/`, homework, classwork, exams) or instructor solution files appears, in any form.
- Not a replacement for the textbooks; it cites them (Devore = P&S-ES, Ugarte = P&SwR) rather than reproducing them.
- No accounts, progress tracking, quizzes with saved state, or analytics in v1.
- No R running in the browser (webR/Shinylive): too heavy, not offline.

## Anti-goals (would make it a failure even if it works)

- Looks like an official CU Boulder page. Black-and-gold styling is fine; no CU logo, wordmark, or wording implying university endorsement.
- Reproduces the instructor's slides, annotated PDFs, or lecture examples. **Every example, dataset, and scenario on the site is original** (Delta's decision). The course is credited as the foundation of the material, not as the source of specific examples.
- Interactivity that obscures the idea (gratuitous animation, sliders with no explanation of what to notice).
- Math on the page that disagrees with the numbers in the chart.

## Constraints

- **Static only.** Output is plain HTML/CSS/JS in `_site/` (or `docs/` for Pages).
- **Offline.** All JS libraries (Observable runtime, Observable Plot, D3, Inputs, KaTeX/MathJax) are vendored into the repo, not fetched from a CDN at view time. Verified early (see Risks).
- **Public repo** under Delta's GitHub account (`JohnShuford`), separate from the private course repo. Nothing is copied from the course repo except Delta's own notes and reference sheets, reviewed file by file.
- **Markdown style:** no hard-wrapped Markdown; one line per paragraph or bullet (Delta's standing preference).
- **Accessibility:** color is never the only signal (selected stick figures are yellow *and* outlined/labeled); sliders keyboard-operable; charts have text summaries of what changed; all text and UI colors meet WCAG AA contrast.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **A. Quarto + Observable JS (OJS)** | Reactive cells built into Quarto: declare a slider, everything depending on it redraws; `tex` templates render live equations with current values; D3 available for custom animation. Default setup fetches some libraries from a CDN, so they must be vendored for offline use. | **Chosen** |
| B. Quarto + hand-written JS/D3 | Full control, offline by default, but every slider and update must be wired by hand: roughly 3× the code per widget across seven units. | Rejected: too much code for the payoff. Its tools (D3) remain available inside A for the stick-figure animation. |
| C. Quarto + webR/Shinylive | Real R in the browser; 20 MB+ download, slow start, no offline. | Rejected: wrong for a casual shared link. |
| D. JS app framework (React/Svelte + MDX) | Maximum UI control; abandons Quarto, harder math authoring and upkeep. | Rejected. |

Delta's note: start with A, keep it lightweight, and revise the architecture later if needed.

## Site structure

```
<repo>/
  _quarto.yml            site config: sidebar nav, theme, search
  index.qmd              landing: what this is, who it's for, how to use the sliders
  units/
    01-eda.qmd
    02-probability.qmd
    03-random-variables.qmd
    04-expectation-normal.qmd
    05-sampling-clt-ci.qmd
    06-more-intervals.qmd
    07-hypothesis-testing.qmd
  appendix.qmd           full searchable reference (from the Notion crib sheet)
  about.qmd              authors, course context and credit, not-official disclaimer
  components/            shared OJS modules (.js) imported by unit pages
  assets/
    theme.scss           global style tokens (colors, fonts, spacing) in one editable file
    vendor/              pinned copies of JS libraries for offline use
  README.md              how to view locally, how to build, how to contribute content
```

### Shell (from Delta's sketch, p. 2)

- **Footer** on every page: "Built by John Shuford (Delta) & Opie · Grounded in STAT 4000/5000, CU Boulder, Fall 2026 · Not an official university resource."

- **Left sidebar** listing Units 1–7 and the Appendix, collapsible (show/hide toggle). Quarto's built-in sidebar navigation.
- **Search** (Cmd/Ctrl+K) over all pages, so the Appendix works as a searchable reference. Quarto's built-in search; confirm the keyboard shortcut works or add a small binding.
- **Look:** starting direction is a **high-contrast light theme with black** (Delta is leaning away from black and gold). The final look is settled during the build with Delta driving. All colors, fonts, and spacing live as variables in one global stylesheet (`assets/theme.scss`), so the whole site's look can be adjusted in one place.

### Shared components (reused across units)

Delta's direction: "similar elements pulled into" each unit. Each is one OJS module in `components/`:

1. **Data editor:** an editable list of numbers (text field accepting comma-separated values, plus add/remove). Validates input; shows a friendly message on bad input rather than breaking charts.
2. **Concept card with vertical tabs:** left tabs (selected one highlighted), right panel with four fixed slots: *Definition* (plain language), *Equation*, *Using the data above* (every step with current values substituted, live), *Try it* (R / SQL / Python tabs). Used for summary statistics in Unit 1 and reused for distributions, estimators, and tests later.
3. **Parameter controls:** labeled sliders/number inputs (λ, n, p, μ, σ, α, …) with a one-line "what to notice" hint each.
4. **Distribution plot:** pmf bars or pdf curve with optional shaded region and CDF toggle, driven by parameter controls.
5. **Click-to-explain diagram:** an SVG where clicking a labeled part opens a dialog with its formula and current value. First use: the box plot.
6. **Animated scene:** D3 stage for step-through animations with annotations, Play/Next/Back controls, and a "reshuffle" button. First use: sampling methods.

## Unit 1 — EDA & Sampling (detailed, from the sketch pp. 3–5)

**Dataset:** default `[-3, 2, 15, 18, 21, -12, 102, -17]` (Delta's own; 102 makes mean ≠ median visible). Editable via the data editor; everything below recomputes.

**Summary statistics card** with tabs: Mean, Median, Sample Variance, Standard Deviation.

- Each tab: definition, equation, full worked computation with this dataset (e.g. the mean shows the sum written out term by term, then ÷ n), and R/SQL/Python snippets.
- Sample variance shows the deviations table (xᵢ, xᵢ − x̄, (xᵢ − x̄)²), the sum, and ÷ (n − 1), with a "why n − 1?" toggle.
- Median shows the sorted list with the middle value(s) highlighted, handling odd and even n.

**Box-and-whisker plot** (click-to-explain): labeled Q1, Median (Q2), Q3, lower/upper outlier fences, whiskers, outliers. Clicking any label opens a dialog with its formula and current value (IQR = Q3 − Q1, fences = Q1 − 1.5·IQR and Q3 + 1.5·IQR). **Quartile method must be stated** and match the R snippet; default to R's `quantile(type = 7)` and note that other tools differ.

**Sampling methods** (animated scene): a crowd of ~48 stick figures in two shapes (circles and triangles as in the sketch, standing for two groups). Method selector:

- **Simple random:** figures picked one at a time at random, each turning yellow (plus outline) as selected, until n = 8.
- **Systematic:** figures line up (e.g. alphabetically by name), then every k-th one is selected. *(The sketch labeled this sequence "Stratified"; it is systematic sampling, corrected here with Delta's agreement.)*
- **Stratified:** figures separate into their groups (circles vs. triangles), then a random sample is drawn within each group, proportional to group size.
- **Sampling frame** is explained as vocabulary: the list the sample is drawn from, illustrated by the line-up step (who's on the list vs. who's in the crowd).

Animations flow with step annotations; a step-through (carousel-style Next/Back) mode is acceptable where smooth animation is costly (Delta: "okay with carousel if easier").

## Units 2–7 — content map (to be designed in detail one unit at a time)

**Process, per Delta:** build one unit at a time, starting with Unit 1, and reuse its components to move faster through each later unit. **Delta drives the look and the choice of interactive elements.** For each unit, Delta sketches or describes what he wants; Claude proposes how to build it, with mockups when useful; nothing is built until Delta approves that unit's design. The table below is a starting list for those conversations, not a commitment.

Each unit page is built from the Notion section of the same number. Interactive centerpieces, proposed:

| Unit | Topic | Centerpiece interactions |
|---|---|---|
| 2 | Probability | Venn diagram with draggable overlap (union, intersection, conditional); Bayes' theorem with a population-of-dots view (base-rate demo) |
| 3 | Random variables | Distribution explorer: Bernoulli(p), Binomial(n, p), Geometric(p), Poisson(λ), Uniform, Exponential(λ), Normal(μ, σ) with sliders; pmf/pdf ↔ CDF toggle; shaded P(a ≤ X ≤ b) |
| 4 | Expectation, variance, Normal | Same explorer showing E[X] and Var[X] markers and live formulas with current parameters; z-score standardizer |
| 5 | Sampling, CLT, CIs | CLT simulator (pick a population shape, n, number of samples; watch the x̄ histogram become normal); CI "ring toss" (draw 100 intervals, count misses as confidence level changes) |
| 6 | More intervals | t vs. z curves as df changes; two-sample CI with sliders; bootstrap resampling animation using the data editor |
| 7 | Hypothesis testing | Rejection-region visualizer (tail choice, α, z statistic); p-value shading; power curve as n, effect size, α change |

Bayesian inference (lectured after Unit 7) may become Unit 8 later.

## Appendix

Modeled on **language documentation** (like the R or Python docs): a reference you search and jump around in, not read top to bottom. Two parts:

- **Reference:** the Notion crib sheet, organized by topic with consistent entries (what it is, formula, R/SQL/Python, related entries).
- **Plain English ↔ Stats:** a translation glossary between everyday and statistical language (e.g. "typical value" ↔ mean/median, "how spread out" ↔ variance/SD, "how surprised should I be?" ↔ p-value), plus the symbol decoder.


The Notion crib sheet, converted to Quarto Markdown (math is already LaTeX), as one long page with section anchors, covered by site search. HW-specific references in the Notion text ("HW6 states >5", "CW7 2(b)") are removed or rewritten as general statements before publishing. The Notion "Lecture anchor" examples (Jettas, teen calories, bumper, GSS, radon, etc.) are instructor material: each is replaced with an original example, recomputed in R, before the Appendix is published.

## Workflow

- Develop with `quarto preview` (live reload).
- Build with `quarto render`; publish `_site/` to GitHub Pages via a GitHub Action or `quarto publish gh-pages`.
- Local viewing for someone who cloned the repo: open the built HTML. If OJS pages refuse to load from `file://` (browser module security), the README documents a one-line local server (`python3 -m http.server`) as the fallback, and we reconsider if that's unacceptable.

## Risks and early checks

1. **Offline/`file://` behavior of OJS.** Check before building more than one widget: build a single page with one slider and one vendored Plot chart, open it from `file://` with the network off. Result decides whether the README needs the local-server line.
2. **Live math consistency.** All numbers shown in worked steps come from the same computed values that drive the charts, never retyped.
3. **Quartile definitions** differ across R, Python (NumPy default), and SQL (`PERCENTILE_CONT`); snippets must produce the numbers shown or say why they differ.
   - **Result (2026-11-27):** with the network blocked, everything works over a local server (slider, chart, live KaTeX, keyboard, zero external requests). From `file://`, Chrome blocks Quarto's module scripts (`quarto.js`, the OJS runtime), and `embed-resources` doesn't help (the embedded OJS runtime fails to start). The README documents `python3 -m http.server --directory _site`, and interactive pages show a notice with that command when opened from disk.
4. **Scope creep.** Seven units of custom widgets is a lot. Build order: shell + shared components + Unit 1 + Appendix first, ship that, then one unit at a time.

## Decided by Delta

- Quarto, approach A (Quarto + Observable JS); revise architecture later if needed.
- Static, lightweight, works on someone's local machine.
- Separate repo from the course repo.
- Audience: data-literate teammates and stats-curious people; accessible.
- Editable data and parameter sliders throughout.
- Left show/hide sidebar for units + Appendix; Appendix searchable with Cmd+K.
- Look: high-contrast light/black direction, settled during the build with Delta driving; global editable stylesheet.
- Clean surface, deep layers (surface → math → derivations).
- Copy-and-paste-ready snippets.
- Appendix as documentation-style reference plus a Plain English ↔ Stats glossary.
- One unit at a time; Delta approves each unit's look and interactives before it's built.
- All examples original, no instructor examples; credit STAT 4000/5000 at CU Boulder as the foundation.
- Site footer on every page: "Built by John Shuford (Delta) & Opie" with a short course credit line.
- Unit 1 layout as sketched: dataset, vertical-tab summary-stats card, clickable box plot, animated stick-figure sampling (carousel acceptable).

## Calls made by Claude (flag any to change)

- **Repo name** `stats-walkthrough`, local path `~/Documents/Projects/stats-walkthrough`, public on GitHub, hosted on GitHub Pages in addition to local download.
- **Site title** "Statistics, Walked Through" (placeholder).
- **D3** for the sampling animation, inside OJS.
- **Code tabs** R / SQL / Python on every "Try it."
- **Quartiles:** R `type = 7` as the reference method.
- **Sample size** n = 8 out of ~48 figures in the sampling scene.
- **License:** content CC BY 4.0, code MIT (lets teammates reuse with credit).

- **Who writes the prose:** Delta writes Unit 1's explanatory text (definitions, intuition, "what to notice" hints) so the voice is his; Claude builds the interactive pieces and checks the math. Revisit per unit.

## Left to the builder

- Exact component APIs, file names inside `components/`, CSS details, animation timing, slider ranges and defaults beyond those named here, dialog styling.
