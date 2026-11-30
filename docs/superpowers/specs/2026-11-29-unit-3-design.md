# Unit 3 — Random Variables & Distributions: Design

**Date:** 2026-11-29
**Status:** Approved by Delta 2026-11-29
**Parent spec:** `docs/superpowers/specs/2026-11-25-stats-walkthrough-site-design.md`
**Builds on:** Unit 1 design (style guide, concept card, code tabs, text YAML, draft gate) and Unit 2 design (casino drawings, tally idea, Probability | Counting switch pattern).
**Source:** Delta's sketch (2026-11-29): a PMF ("one bar") vs CDF ("running total") strip; a Discrete | Continuous card with a distribution list on the left; a panel with the chart, parameter sliders (e.g. Geo(p) with a p slider), the situation, support, PMF, mean, variance, and a code bar. Continuous list from Delta: Uniform, Exponential, Chi-square, Beta, Weibull.

## Intent

Delta's original ask for the site was "what happens if I change the λ value, if I increase the n, change the probability of a Bernoulli trial." Unit 3 is that page. A reader picks a distribution, drags its parameters, and watches the shape, the mean, the spread, and every probability move. They should leave able to read a PMF, PDF, and CDF; tell discrete from continuous; know which situation each distribution models; and compute probabilities in R, Python, or SQL.

## Goals

- `units/03-random-variables.html` with the PMF/CDF strip and one distributions card (Discrete | Continuous tabs).
- Six discrete distributions: Bernoulli, Binomial, Geometric, Negative Binomial, Poisson, Discrete Uniform.
- Five continuous distributions: Uniform, Exponential, Chi-square, Beta, Weibull.
- Every number on the card follows the sliders: chart, worked probability, mean, variance, snippets.
- Reusable pure modules for distributions and the special functions behind them (Units 4+ reuse them for Normal, t, and F).

## Non-goals

- The Normal distribution (it arrives with the CLT in a later unit).
- Fitting distributions to real data.
- Joint distributions and covariance.

## Anti-goals

- A plot that looks like a calculator readout. The chart is the star; numbers support it.
- Any value on the page that disagrees with R.
- Parameterization surprises left unflagged (R vs Python vs the course's definitions).

## The PMF / CDF strip (top of page)

Two side-by-side cards from Delta's sketch: **PMF** f(x) = P(X = x), "one bar"; **CDF** F(a) = P(X ≤ a), "running total." Each shows a tiny bar chart of the currently selected discrete distribution: the PMF card lights one bar, the CDF card lights every bar up to a. A short line under both names the continuous counterpart: the PDF is a curve, and probability is area under it.

## The distributions card

```
┌ Discrete | Continuous ───────────────────────────────┐
│ Bernoulli   │  Geometric            Geo(p)           │
│ Binomial    │  ▇                    p ──●──── 1/6    │
│ ▶Geometric  │  ▇▅                   [PMF | CDF]      │
│ Neg Binom   │  ▇▅▄▃▂▁▁ ← click a bar                 │
│ Poisson     │  P(X = 3) = (5/6)²(1/6) = 0.1157       │
│ Disc Unif   │  [Simulate 100] [Reset]  observed ▒    │
│             │  Situation · Support · PMF · Mean · Var│
│             │  R | Python | SQL                      │
└──────────────────────────────────────────────────────┘
```

- Tabs **Discrete | Continuous** across the top (Unit 2's switch pattern), vertical list on the left (Unit 1's concept card).
- **Panel, top to bottom:** name and notation (e.g. Geo(p)); sliders for the parameters; the chart with a **PMF | CDF** (or **PDF | CDF**) switch; the worked probability; Simulate; the facts row (situation, support, PMF/PDF formula, CDF where it has a closed form, mean, variance); Show the math / Go deeper; R | Python | SQL.
- **Mean and spread on the chart:** a vertical line at the mean and a shaded ±1 SD band, both moving with the sliders.
- **Simulate 100:** draws 100 values and shows observed bars (discrete) or a histogram (continuous) over the theoretical shape, with a running count; Reset clears it. Changing a parameter clears it too.
- **Accessible:** sliders are native range inputs with visible values; the selected x (discrete) and a/b handles (continuous) are also number inputs; a "Show the table" disclosure lists x, f(x), F(x) for the visible range.

### Discrete tab

Click a bar (or type x) to select it. PMF view: P(X = x) worked with the current parameters. CDF view: bars 0..x light up and the running total is written out, P(X ≤ x) = f(…) + … + f(x).

| Distribution | Story (casino) | Parameters (default; range) | Support |
|---|---|---|---|
| Bernoulli | one roll: is it a six? | p (1/6; 0–1) | 0, 1 |
| Binomial | sixes in n rolls | n (10; 1–50), p (1/6; 0–1) | 0..n |
| Geometric | rolls until the first six | p (1/6; 0.05–1) | 1, 2, … |
| Negative Binomial | rolls until the r-th six | r (3; 1–10), p (1/6; 0.05–1) | r, r+1, … |
| Poisson | jackpots per hour | λ (3; 0.1–20) | 0, 1, … |
| Discrete Uniform | one die face | a (1), b (6); integers, a < b ≤ 20 | a..b |

Geometric and Negative Binomial count **trials** (matching the sketch's "count trials until 1st success"). R's `dgeom`/`dnbinom` and SciPy's `nbinom` count **failures**, so their snippets shift by one (or by r) and a pink trap says so. Infinite supports display up to the smallest x where F(x) ≥ 0.999.

### Continuous tab

Drag handles a and b (or type them) to shade the area under the curve. PDF view: P(a ≤ X ≤ b) = F(b) − F(a), worked. Dragging a and b together shrinks the area to zero: the pink trap "P(X = a) = 0 for a continuous variable." CDF view: the same probability shows as the rise of the S-curve between a and b.

| Distribution | Story | Parameters (default; range) | Support |
|---|---|---|---|
| Uniform | a spinner landing anywhere from a to b | a (0), b (10); a < b | [a, b] |
| Exponential | waiting time until the next jackpot (pairs with Poisson) | λ rate (0.5; 0.1–5) | [0, ∞) |
| Chi-square | sum of k squared random noises (preview; returns in testing) | k (4; 1–30) | [0, ∞) |
| Beta | an unknown win rate (ties to the casino coin) | α (2; 0.5–10), β (5; 0.5–10) | [0, 1] |
| Weibull | hours until a slot machine breaks | shape k (1.5; 0.5–5), scale λ (10; 1–50) | [0, ∞) |

- Pink trap: **a PDF value is not a probability** and can exceed 1 (Beta(2, 5) peaks near 2.46).
- Densities that blow up at an edge (Beta with α or β < 1, Chi-square with k = 1, Weibull with k < 1) are clipped at the top of the chart with a small "continues upward" marker.
- Exponential uses the rate λ like R (`pexp(x, rate)`); SciPy uses scale = 1/λ, flagged in the snippet. Weibull follows R's (shape, scale).
- SQL: Uniform, Exponential, and Discrete distributions get PostgreSQL snippets where the formula is elementary; Chi-square, Beta, and Weibull CDFs get a "not suited to SQL" note.

## Components (new, in `components/`)

| Module | Purpose | Reused later for |
|---|---|---|
| `special.js` | log-gamma, regularized incomplete gamma and beta (pure, Node-tested) | Normal, t, F in later units |
| `distributions.js` | one entry per distribution: params, support, pmf/pdf, cdf, mean, variance, sample (pure) | Units 4–8 |
| `dist-chart.js` | bars or curve, PMF/CDF switch, selection, a/b handles, mean line, ±1 SD band, simulation overlay | later distribution pages |
| `dist-card.js` | the Discrete \| Continuous card: list, sliders, facts row, worked probability, snippets | — |
| `dist-snippets.js` | R / Python / SQL for each distribution with current parameters | — |

Reuses the concept card, code tabs, format helpers, text YAML, theme tokens, and Unit 2's drawings for the story icons.

## Style

Unit 1's approved "Textbook, color-coded" guide, unchanged. Bars and curves in ink blue; the selected bar or shaded area in highlighter yellow with ink outline; the mean line in ink, the ±1 SD band as a light wash; simulated results as a hatched overlay so they're distinct without color. Green highlighter for first appearances (random variable, PMF, CDF, PDF, support, expected value, variance); pink for traps (trials vs failures; P(X = a) = 0; a PDF value isn't a probability; rate vs scale); yellow for one big idea per section.

## Testing

- **Numbers match R:** a committed fixture (`tests/fixtures/unit3-reference.json`, generated by `scripts/unit3-reference.R`) holds R's d/p values, means, and variances for every distribution on a grid of parameters and x values, including edge parameters; the pure modules must match to 1e-9 relative (1e-12 absolute near zero). CI doesn't need R.
- **Properties:** each PMF sums to 1 over its support (to 1e-9 after truncation); each CDF is nondecreasing and ends at 1; mean and variance match the sum/integral computed numerically.
- **Page:** for each distribution, dragging each slider updates the chart, worked probability, mean, variance, and snippets; the discrete CDF view lights exactly bars ≤ x; the continuous area equals F(b) − F(a); a = b shows probability 0 and the trap; Simulate 100 counts sum to 100; keyboard-only use works; phone width works.
- **Snippets:** R and Python snippets run and print the page's value for the default parameters of every distribution (trials-vs-failures shift included).
- Draft gate, offline, text coverage, and style checks as in Units 1 and 2.

## Decided by Delta

- PMF "one bar" / CDF "running total" strip at the top.
- Discrete | Continuous card with the list on the left; panel with chart, parameter sliders, situation, support, PMF, mean, variance, code.
- Discrete: Bernoulli, Binomial, Geometric, Negative Binomial, Poisson, Discrete Uniform.
- Continuous: Uniform, Exponential, Chi-square, Beta, Weibull; shaded area between a and b; same card as discrete.
- Geometric counts trials until the first success.
- Build the special functions ourselves, tested against R (approach A over vendoring jStat).

## Calls made by Claude (flag any to change)

- Normal waits for the CLT unit.
- The casino stories and default parameters in the tables above; slider ranges.
- Negative Binomial counts trials until the r-th success, matching Geometric.
- Mean line plus ±1 SD band on every chart; Simulate 100 with Reset.
- Infinite supports shown up to F(x) ≥ 0.999; exploding densities clipped with a marker.
- R's parameterizations (rate for Exponential; shape, scale for Weibull), with SciPy differences flagged.
- SQL only where the formula is elementary.
