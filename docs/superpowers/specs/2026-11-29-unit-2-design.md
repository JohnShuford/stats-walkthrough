# Unit 2 — Probability ("the casino"): Design

**Date:** 2026-11-29
**Status:** Draft, awaiting Delta's approval
**Parent spec:** `docs/superpowers/specs/2026-11-25-stats-walkthrough-site-design.md`
**Builds on:** Unit 1 design (`2026-11-27-unit-1-design.md`): style guide, components, `units/NN-*-text.yml` for component text, draft-text gate.
**Source:** Delta's sketch (2026-11-29): Venn diagram with clickable regions and an accessible expression list; Rules card with Probability | Counting tabs and an n selector for Total Probability and Bayes; a "casino" of dice, cards, and a casino coin where rolls get recorded.

## Intent

Probability was born at the gambling table, so Unit 2 is a casino. One casino table at the top of the page drives everything below it (Delta: "casino powers the whole page, everything connected"). The reader picks a game and two events, rolls or draws, and every diagram, formula, and rule on the page uses those same events with real counts. A reader should leave able to translate between words, set notation, and shaded regions; apply the complement, union, conditional, multiplication, De Morgan, Total Probability, and Bayes rules; tell disjoint from independent; and count outcomes with permutations and combinations.

## Goals

- `units/02-probability.html` with the casino table, Venn diagram, Rules card, and casino-coin Bayes demo, all connected to one shared state.
- Every probability shown as a fraction of counted outcomes first, then a decimal, so "probability = favorable / total" is visible everywhere (for equally likely outcomes).
- New reusable components for later units (dice, cards, coin, shared casino state, Venn).

## Non-goals

- Betting, chips, bankrolls, or payouts.
- Events defined by typed expressions (menus and click-to-build only).
- Continuous probability (Unit 3).

## Anti-goals

- Gambling glamour. The casino is a teaching device: same textbook style, simple line-drawn dice and cards, no neon, no slot-machine effects.
- Any number on the page disagreeing with the casino table's current game and events.

## The casino table (top of page; drives everything)

```
┌ Casino table ─────────────────────────────────────────────┐
│ Game:  [ One die ]  Two dice   Draw a card   Casino coin  │
│ Event A: [ Even ▾ ]      Event B: [ Greater than 3 ▾ ]    │
│ ⚀⚁⚂⚃⚄⚅   [Roll 1] [Roll 10] [Roll 100]                    │
│ Tally:  A 51%   B 48%   A∩B 34%   (theory: 50%, 50%, 33%) │
└───────────────────────────────────────────────────────────┘
```

- **Games:** One die (6 outcomes), Two dice (36), Draw a card (52), Casino coin (feeds the Bayes section).
- **Events A and B: menus plus build-your-own** (Delta's decision).
  - One die menu: even, greater than 3, prime, a six, at most 2. Build-your-own: click faces to toggle them into A or B.
  - Two dice menu: sum is 7, doubles, sum at least 10, first die is 6, at least one 6.
  - Cards menu: heart, face card, king, red, ace.
  - Menus only for two dice and cards (too many outcomes to click).
- **Rolling / drawing:** Roll 1, Roll 10, Roll 100 (Draw for cards, with replacement so the long run is fair). Every outcome is recorded; a tally shows observed percentages for A, B, and A∩B next to the theoretical ones, so readers watch the long run settle toward the true probability. A Reset clears the tally.
- Changing the game or an event updates everything below immediately.

## Venn diagram (Delta's sketch, part 1)

- A box (sample space S) with overlapping circles A and B. Outcomes sit in their regions: die faces as small dice; for two dice and cards, each region shows its count, with the full list one click away.
- **Click a region** to select it; the formula appears below with real counts, e.g. P(A∩B′) = |A∩B′| / |S| = 1/6 ≈ 0.1667.
- **Accessible list** to the right: A, B, A∩B, ∅, A′, B′, A∪B, A∩B′, A′∩B, A∪B′, A′∪B, A′∩B′, A′∪B′. Choosing one shades its regions (keyboard and screen-reader friendly).
- When an expression has a common name, the title shows it: "A∪B: Union", "A∩B: Intersection", "A′: Complement", "∅: Empty set", "A′∩B′: Neither (= (A∪B)′ by De Morgan)".
- Shading uses ink blue plus a hatch pattern, so selection isn't color alone.

## Rules card (Delta's sketch, part 2)

Tabs across the top: **Probability | Counting**. Vertical list on the left (Unit 1's concept card); right panel shows the general formula, then the formula worked with the casino's current A and B, then R / Python / SQL.

**Probability tab**

| Rule | Worked with current A, B | Page tie-in |
|---|---|---|
| Complement | P(A′) = 1 − P(A) | A′ shades on the Venn |
| Union | P(A∪B) = P(A) + P(B) − P(A∩B) | pink trap: don't double-count the overlap |
| Conditional probability | P(A\|B) = P(A∩B) / P(B) | Venn dims everything outside B ("shrink the world to B") |
| Multiplication | P(A∩B) = P(A\|B)·P(B) | **independence check:** compares P(A∩B) with P(A)·P(B), says independent or not; pink trap: disjoint is not independent |
| De Morgan | (A∪B)′ = A′∩B′ and (A∩B)′ = A′∪B′ | both sides shade the same region |
| Law of Total Probability ★ | general form, then **n selector** | casino coin |
| Bayes' Theorem ★ | general form, then **n selector** | casino coin |

**★ n selector (Delta's sketch):** after the general formula, choosing n (2–5) displays the fully written-out equation for n partitions, e.g. n = 3: P(H) = P(H\|C₁)P(C₁) + P(H\|C₂)P(C₂) + P(H\|C₃)P(C₃). The n is the number of coins in the dealer's pouch (below), so the expanded equation always matches the coin demo.

**Counting tab (cards and dice)**

- Multiplication principle (dice sequences: 6 × 6 = 36).
- Permutations: orderings, nPk (e.g. ways to deal 3 cards in order).
- Combinations: nCk (e.g. number of 5-card hands = 2,598,960).
- With vs. without replacement (drawing cards back into the deck or not).
- Each with n and k inputs, the formula worked with those values, and R / Python snippets (`choose`, `factorial`; `math.comb`, `math.perm`). SQL noted as not suited.

## Casino coin: Total Probability and Bayes

- The dealer has a pouch of n coins (2–5, the same n as the Rules card selector). Each coin has its own chance of heads (slider) and chance of being picked (sliders that always sum to 1). Default: two coins, one fair (0.5), one loaded (0.8), picked equally often.
- The dealer secretly picks a coin. The reader flips it (Flip 1 / Flip 10). After each flip, Bayes' theorem updates the probability that each coin is the one in play; a bar per coin shows prior → posterior, with the worked Bayes formula using the current numbers.
- Total Probability shows P(heads) for the next flip as the weighted sum over coins.
- A "Reveal" button shows which coin it really was, then starts a new round.

## Components (new, in `components/`)

| Module | Purpose | Reused later for |
|---|---|---|
| `casino-state.js` | shared game, events A/B, outcomes, tally; everything subscribes to it | Unit 3 (distributions of dice sums), Unit 5 (sampling) |
| `dice.js`, `cards.js`, `coin.js` | line-drawn SVG die faces, cards, coin; roll/draw/flip animations (instant with reduced motion) | Units 3, 5 |
| `venn.js` | two-set Venn with clickable regions, expression list, names, hatch shading | — |

Reuses Unit 1's concept card, code tabs, format helpers, text YAML, and style tokens.

## Style

Unit 1's approved "Textbook, color-coded" guide, unchanged. Dice, cards, and coin are drawn in ink on card white; hearts and diamonds in a muted red that passes contrast; yellow means selected; ink blue plus hatching for Venn shading. Highlighter use: green for each term's first appearance (sample space, event, complement, union, intersection, conditional probability, independent, disjoint); pink for the traps (double-counting the overlap; disjoint ≠ independent; P(A|B) ≠ P(B|A)); yellow for one big idea per section.

## Testing

- **Exact probabilities:** for each game and each menu event pair, page values for P(A), P(B), P(A∩B), P(A∪B), P(A|B), and the independence verdict equal values computed independently in the test (e.g. one die, even and >3: 3/6, 3/6, 2/6, 4/6, 2/3, not independent; two dice, sum 7 and first die 6: 6/36, 6/36, 1/36, independent).
- **Venn:** every list expression shades exactly the right regions and shows the right count; clicking each region selects the matching atomic expression.
- **Build-your-own:** clicking faces updates A/B and every downstream number.
- **Tally:** after Roll 100, counts sum to 100 and percentages match the counts.
- **Bayes:** posteriors match a hand-computed sequence for a fixed flip sequence; priors always sum to 1; the expanded n-term formula shows n terms.
- **Counting:** nCk and nPk match `math.comb` / `math.perm` for a grid of inputs; 52C5 = 2,598,960.
- Draft gate, offline, and style checks as in Unit 1.

## Decided by Delta

- Casino theme with dice, cards, and a coin; rolls get recorded.
- The casino powers the whole page; everything connected.
- Clickable Venn regions show the formula; an accessible list of all expressions; special names in the title.
- Rules card with Probability | Counting tabs; Complement, Union, Conditional, Multiplication, De Morgan, Total Probability, Bayes; R/Python/SQL; n selector with the expanded equation for Total Probability and Bayes.
- Events: menus plus build-your-own.

## Calls made by Claude (flag any to change)

- Games: one die, two dice, one card, casino coin; cards drawn with replacement for the tally.
- The menu events listed above.
- The n selector doubles as the number of coins in the dealer's pouch.
- Counting tab contents (multiplication principle, permutations, combinations, with/without replacement).
- Venn shading uses ink blue plus hatching.
- No betting or chips.
