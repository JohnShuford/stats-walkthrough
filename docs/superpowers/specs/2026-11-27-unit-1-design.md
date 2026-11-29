# Unit 1 — EDA & Sampling: Design

**Date:** 2026-11-27
**Status:** Approved by Delta 2026-11-29
**Parent spec:** `docs/superpowers/specs/2026-11-25-stats-walkthrough-site-design.md`
**Reference build:** the throwaway prototype on local branch `spike/unit1` (`dev/unit1-spike.qmd`, commits a5fe042..9f69a32). It settles the look and behavior below; the real build re-implements it cleanly, it is not merged.

## Intent

Unit 1 is the first real page of the site and the template every later unit copies. A reader with data experience but no stats training should leave able to say what the mean, median, sample variance, and standard deviation measure, read a box plot, explain why the mean and median react differently to an outlier, and tell the six ways of collecting data apart, including why convenience samples mislead. The page teaches by letting them change the data and watch.

It also produces the site's first **reusable components** and the **site-wide style**, so Units 2–7 go faster.

## Goals

- Unit 1 live at `units/01-eda.html`, with the content and behavior of the prototype, in the approved style, with Delta's own words.
- Components extracted so later units import them instead of copying code.
- The approved style guide applied site-wide through `assets/theme.scss`.
- Tests that pin the math (page numbers equal R / Python results), the interactions, accessibility basics, and offline behavior.

## Non-goals

- Units 2–7, the Appendix, and dark mode.
- Editing the dataset by dragging points on a chart (typing only, as prototyped).
- Saving the reader's edits between visits.

## Anti-goals

- Handwritten-style notes, hand-drawn circles, or script fonts (Delta: "looks corny").
- Highlighter overuse: yellow more than one or two times per section stops meaning anything.
- Any number on the page that disagrees with what the R / SQL / Python snippet prints for the same data.
- Draft text reaching the live site.

## Style (approved 2026-11-27: "Textbook, color-coded")

A well-made textbook a good student has already highlighted. Principles: content first; highlights mark the big moments with one fixed meaning per color; crisp, not decorated (thin rules, whitespace, no shadows except the sticky note); color is never the only signal.

| Token | Value | Use |
|---|---|---|
| Paper | `#FBFAF6` | page background |
| Card | `#FFFFFF` | tiles, panels, code, scene background |
| Ink | `#1B1B1B` | body text (16:1) |
| Pencil | `#4A4A4A` | secondary text (8.6:1) |
| Faint | `#6B665C` | labels, captions (5.6:1) |
| Rule | `#E4E0D6` | lines, borders |
| Wash | `#F4F1EA` | tab rail, code bar |
| Ink blue | `#1F4E79` | links, buttons, active tab, key numbers, chart shapes (8.9:1) |
| Blue wash | `#EEF3F8` | note callouts, scene captions |
| Yellow | `#FFD60A` | **big idea**; also "selected" in animations and charts (always with an outline or number) |
| Green | `#50C878` | **definition** (first use of a term) |
| Pink | `#FF6996` | **common trap**; text always starts "Trap:" |
| Sticky | `#FFF3A8` | "Try this" notes |

Type: headings Charter → Iowan Old Style → Palatino → Georgia (serif); body the system sans-serif at 16px, line height 1.6; math KaTeX; code system monospace. System fonts only.

Authoring classes (defined in `theme.scss`, usable in any `.qmd`): `[text]{.hl}`, `[term]{.hl-def}`, `[Trap:]{.hl-trap}`, `::: {.sticky}` for Try-this notes, `::: {.note}` for plain information. All tokens are also CSS variables (`--sw-paper`, `--sw-accent`, …) for components.

The prototype's `assets/theme.scss` (commit 9f69a32 on `spike/unit1`) is the approved implementation of this table and can be taken as-is.

## Page structure

Top to bottom, as prototyped:

1. **Intro** (Delta's prose) with one yellow big idea.
2. **Start with some data:** data editor → status line → three stat tiles (mean, median, standard deviation) → a Try-this sticky note ("delete the 102…").
3. **Summary statistics:** concept card with vertical tabs Mean · Median · Sample variance · Standard deviation.
4. **Box and whisker plot:** click-to-explain diagram.
5. **Where does data come from? Sampling:** animated scene with six methods, then a vocabulary list.

Each concept follows the three layers from the parent spec: **surface** (definition with green term, result, any pink trap), **Show the math** (equation, then every step on the current data), **Go deeper** (why it works, edge cases).

## Behavior

### Data editor

- Default `[-3, 2, 15, 18, 21, -12, 102, -17]`. Accepts numbers separated by commas and/or whitespace; integers, decimals, negatives (`-3`, `2.5`, `.5`).
- Non-numbers are ignored and named in the status line (`ignoring "abc" (not a number)`); the rest still compute.
- Status line shows the count. With fewer than 2 numbers it says variance and the box plot need at least 2, and those widgets show that message instead of drawing.
- Everything on the page recomputes on every keystroke from one shared `stats` object, so all widgets always agree.

### Statistics (definitions the tests pin)

- Mean = sum / n. Median = middle of sorted data (average of the two middle values for even n).
- Sample variance divides by **n − 1**. Standard deviation = √variance.
- Quartiles: **R type 7** (position h = 1 + (n − 1)p, linear interpolation). IQR = Q3 − Q1. Fences = Q1 − 1.5·IQR and Q3 + 1.5·IQR. Whiskers reach the most extreme values inside the fences; values outside are outliers.
- Display rounding: up to 4 decimals, trailing zeros dropped, no "−0".
- Default dataset results: mean 15.75, median 8.5, s² 1407.9286, s 37.5224, Q1 −5.25, Q3 18.75, IQR 24, fences −41.25 and 54.75, outlier {102}. Without the 102: mean 3.4286, median 2.

### Summary-statistics card

- Vertical tabs on the left (radio inputs, keyboard-operable); active tab ink blue. Stacks above the panel on narrow screens.
- Panel: heading; definition with the term highlighted green; the result in ink blue; collapsible **Show the math** (equation, then worked steps with current values: mean shows every term of the sum; median shows sorted chips with the middle value(s) in yellow; variance shows the deviations table, the sum of squares, and ÷ (n − 1); SD shows √s²); collapsible **Go deeper**; **Try it yourself** code box.
- Pink trap on sample variance: "divide by n − 1, not n."

### Try-it code box

- Tabs R · SQL · Python, plus Copy. Snippets embed the current data and print the same value the page shows.
- R: `mean(x)`, `median(x)`, `var(x)`, `sd(x)`. Python: standard library `statistics` (`mean`, `median`, `variance`, `stdev`), no installs. SQL: PostgreSQL, data as a `VALUES` CTE; `AVG`, `PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x)`, `VAR_SAMP`, `STDDEV_SAMP`, labeled "PostgreSQL".

### Box plot

- Ink-blue box and median line; ink whiskers and caps; dashed fence lines; outliers as yellow dots with an ink outline; a faint dot strip of the raw data under the plot; numeric axis.
- Clickable, keyboard-focusable labels (Tab, Enter/Space): Q1, Median (Q2), Q3, the box (IQR), Lower fence, Upper fence, Whiskers, Outliers (when any). Each opens a modal dialog with a one-line plain explanation, the formula and worked steps on the current data (quartiles show the position h and the interpolation, wrapped onto lines so nothing overflows), the R call, and the note that Python and SQL tools may compute quartiles slightly differently. Escape or Close dismisses it.
- Pink trap in the intro text: an outlier isn't automatically a mistake.

### Sampling scene

48 people with names (alphabetical line-ups need them): 28 day shift (hollow figures), 20 night shift (filled). Target sample n = 8. Buttons in this order, plus Reshuffle crowd:

| Method | What the animation does | Caption beats |
|---|---|---|
| Census | Everyone is picked, fast | Measures everyone; most complete, usually too slow or expensive |
| Simple random | Scattered crowd; 8 picked one at a time at random | Everyone has the same chance; a rerun gives a different 8 |
| Systematic | Line up alphabetically (names shown), random start 1–6, every 6th | The list is the sampling frame; 48 ÷ 8 = every 6th |
| Stratified | Split into day / night groups (labeled), then 5 and 3 picked at random | Proportional: 28/48 × 8 ≈ 5, 20/48 × 8 ≈ 3; both groups guaranteed a voice |
| Cluster | Seat at 12 tables of 4; 2 whole tables picked (bold outline) | Whole groups at random; unlike stratified, most groups get nobody |
| Convenience | Day shift leans toward the break room where "you" stand with a clipboard; the 8 nearest are picked | States the actual day-shift count against the 58% fair share; if a run happens to be fair, says so and suggests rerunning |

- Selected people get a yellow ring with an ink outline **and** a number for pick order.
- Starting a new method cancels any running animation. `prefers-reduced-motion` makes moves instant.
- Captions live in an `aria-live="polite"` region.
- Vocabulary list under the scene: census, sampling frame, simple random, systematic, stratified, cluster, convenience (with a pink trap and green "bias").

## Components (in `components/`, imported by unit pages)

| Module | Exports (names fixed; signatures left to the builder) | Reused later for |
|---|---|---|
| `format.js` | number display rules (4 decimals, no −0, parenthesized negatives) and a KaTeX render helper | every unit |
| `data-editor.js` | the editor and its parse result (`values`, `bad`) | Units 5–6 (bootstrap, CIs) |
| `summary-stats.js` | the shared `stats` object for a numeric array | Units 5–7 |
| `concept-card.js` | vertical-tab card with the four slots (definition, result, show-the-math, go-deeper) | distributions, estimators, tests |
| `code-tabs.js` | R / SQL / Python tabs with Copy | every unit |
| `box-plot.js` | the click-to-explain box plot and its dialog | Units 5–7 |
| `sampling-scene.js` | the six-method crowd animation | Unit 5 (sampling distributions) |

Components read colors from the CSS variables, never hard-coded hex.

## Where the words live

Delta writes the prose. Prose that sits in ordinary page text (intro, section intros, vocabulary) is Markdown in `units/01-eda.qmd`, using the highlight classes. **Text inside components** (the card's definitions and Go-deeper text, box-plot dialog sentences, sampling captions) lives in one plain YAML file per unit, `units/01-eda-text.yml` (Delta's decision, 2026-11-29), so Delta can edit and approve every sentence without touching code. Components read their text from it; captions that include live numbers use named placeholders (e.g. `{day}`, `{n}`) that the component fills in. Highlight marks work inside the YAML strings using the same `.hl` / `.hl-def` / `.hl-trap` classes. A test fails if a component asks for a text key the YAML doesn't define, or the YAML defines a key nothing uses.

Until Delta's text lands, drafts are marked with `.sw-draft` (dashed rule plus "Draft text" label, as in the prototype). A test fails the build if any page in the sidebar contains `.sw-draft`, so draft text cannot reach the live site. `dev/` pages are exempt.

## Foundation fixes folded in

1. **KaTeX on every page.** Quarto only loads KaTeX on pages with Markdown math, so OJS-rendered math broke on pages without any. The vendor loader loads KaTeX and its CSS on every page (prototype commit a5fe042). Test: a page with no Markdown math renders an OJS equation.
2. **Site-wide `file://` notice.** Opening any page from disk breaks search and the phone menu too, not just interactives. Every page gets a small notice, shown only when `location.protocol === "file:"`, with the local-server command. Replaces the per-page hint.
3. **README:** new page folders need their own `_metadata.yml` for the KaTeX path.
4. **Parent spec:** replace the "high-contrast light/black" look with a pointer to this style section.

## Testing

- **Math:** for the default data and for three edge cases (odd n; all values equal; contains decimals and negatives), page values for mean, median, variance, SD, Q1, Q3, fences, and outliers equal the expected values above or computed independently in the test.
- **Snippets agree with the page:** run each Python snippet with `python3` and compare to the page value; run each R snippet with `Rscript` when R is installed (skipped otherwise, including in CI); SQL checked by eye once, noted in the plan.
- **Interactions:** typing updates tiles; removing 102 gives mean 3.4286 and median 2; bad tokens produce the status message; fewer than 2 numbers shows the messages instead of the variance and box plot; each tab shows its panel; each box-plot label opens the right dialog from mouse and keyboard; each sampling method ends with the right number selected (census 48, others 8) and cluster picks exactly 2 tables of 4; convenience caption names a count.
- **Style:** highlight classes render; no hard-coded hex colors in `components/`.
- **Offline / existing:** all foundation tests stay green; zero external requests on Unit 1.
- **Draft gate:** no `.sw-draft` on sidebar pages.

## Decided by Delta

- Layout and elements as sketched and prototyped; the prototype "is so cool."
- Six sampling methods, including census, cluster, and convenience.
- Style: Textbook base with the color-coded highlighter system (yellow big idea, green definition, pink trap), sticky Try-this notes; no handwritten notes.
- Style guide v1 approved as shown.
- Delta writes the prose; component text lives in `units/01-eda-text.yml`.

## Calls made by Claude (flag any to change)

- Yellow keeps both meanings (big idea in text, selected in visuals), always with an outline or number in visuals.
- Day / night shift as the two groups; lunch tables as clusters; break-room door for convenience.
- n = 8 of 48; 28 / 20 split; 12 tables of 4.
- Python snippets use the standard library so they run with no installs.
- SQL snippets target PostgreSQL.
- The prototype is not merged; the build re-implements it as components with tests.
