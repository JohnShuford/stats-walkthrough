// Total probability and Bayes' theorem for the dealer's pouch of coins. Pure.
export function normalize(weights) {
  const s = weights.reduce((a, w) => a + w, 0);
  return weights.map((w) => w / s);
}

/** P(heads on the next flip) = Σ P(heads | coin i) P(coin i). */
export const totalHeads = (priors, pHeads) => priors.reduce((a, p, i) => a + p * pHeads[i], 0);

/** Posterior over coins after a sequence of flips; null when no coin could have produced it. */
export function posterior(priors, pHeads, flips) {
  let w = [...priors];
  for (const f of flips) {
    w = w.map((wi, i) => wi * (f === 'H' ? pHeads[i] : 1 - pHeads[i]));
    const s = w.reduce((a, x) => a + x, 0);
    if (s === 0) return { probs: null };
    w = w.map((x) => x / s);
  }
  return { probs: w };
}
