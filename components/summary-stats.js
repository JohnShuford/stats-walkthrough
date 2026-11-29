// Parsing and summary statistics for a list of numbers. Pure: no window, no DOM.
// Definitions follow the Unit 1 spec: n - 1 variance, R type-7 quartiles, 1.5 IQR fences.

const NUMBER = /^-?(\d+\.?\d*|\.\d+)$/;

/** Split on commas and/or whitespace; keep tokens that are plain numbers, report the rest. */
export function parseNumbers(raw) {
  const tokens = String(raw).split(/[\s,]+/).filter((t) => t.length);
  return {
    values: tokens.filter((t) => NUMBER.test(t)).map(Number),
    bad: tokens.filter((t) => !NUMBER.test(t)),
  };
}

/** R's default (type 7) quantile, with every intermediate value, using 1-based positions. */
export function quartileSteps(sorted, p) {
  const n = sorted.length;
  const h = 1 + (n - 1) * p;
  const lo = Math.floor(h), hi = Math.ceil(h), frac = h - lo;
  const xlo = sorted[lo - 1], xhi = sorted[hi - 1];
  return { h, lo, hi, frac, xlo, xhi, value: xlo + frac * (xhi - xlo) };
}

export function quantile7(sorted, p) {
  return sorted.length ? quartileSteps(sorted, p).value : NaN;
}

const sum = (xs) => xs.reduce((a, v) => a + v, 0);

export function summarize(values) {
  const x = [...values], n = x.length;
  const sorted = [...x].sort((a, b) => a - b);
  const total = sum(x);
  const mean = n ? total / n : NaN;
  const dev = x.map((v) => v - mean);
  const sq = dev.map((d) => d * d);
  const ss = sum(sq);
  const enough = n >= 2;
  const variance = enough ? ss / (n - 1) : NaN;
  const sd = Math.sqrt(variance);
  const median = n ? quantile7(sorted, 0.5) : NaN;
  const q1 = enough ? quantile7(sorted, 0.25) : NaN;
  const q3 = enough ? quantile7(sorted, 0.75) : NaN;
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr, upperFence = q3 + 1.5 * iqr;
  const inside = enough ? sorted.filter((v) => v >= lowerFence && v <= upperFence) : [];
  return {
    x, n, sorted, sum: total, mean, dev, sq, ss, variance, sd, q1, median, q3, iqr, lowerFence, upperFence,
    whiskerLow: inside.length ? inside[0] : NaN,
    whiskerHigh: inside.length ? inside[inside.length - 1] : NaN,
    outliers: enough ? sorted.filter((v) => v < lowerFence || v > upperFence) : [],
  };
}
