// The Unit 3 distributions. Pure; every density, CDF, mean, and variance is checked against R
// (tests/fixtures/unit3-reference.json). Geometric and negative binomial count TRIALS (support
// starts at 1 and r); exponential uses the rate λ; Weibull uses (shape k, scale λ), as in R.
import { lnGamma, lnBeta, gammaP, betaI } from './special.js';
import { comb } from './counting.js';

const P = {
  p: (def, min = 0) => ({ name: 'p', tex: 'p', default: def, min, max: 1, step: 0.01 }),
  int: (name, def, min, max) => ({ name, tex: name, default: def, min, max, step: 1, integer: true }),
  num: (name, tex, def, min, max, step) => ({ name, tex, default: def, min, max, step }),
};
const isInt = (x) => Number.isInteger(x);
const sumPmf = (D, x, p) => {
  const { lo } = D.support(p);
  const top = Math.min(Math.floor(x), D.support(p).hi);
  let s = 0;
  for (let k = lo; k <= top; k++) s += D.density(k, p);
  return Math.min(1, s);
};

const discrete = {
  bernoulli: {
    params: [P.p(1 / 6)],
    defaultSelection: 1,
    notation: String.raw`\text{Bernoulli}(p)`,
    support: () => ({ lo: 0, hi: 1 }),
    density: (x, { p }) => (x === 1 ? p : x === 0 ? 1 - p : 0),
    cdf: (x, { p }) => (x < 0 ? 0 : x < 1 ? 1 - p : 1),
    mean: ({ p }) => p,
    variance: ({ p }) => p * (1 - p),
    texDensity: String.raw`f(x) = p^x (1-p)^{1-x},\quad x \in \{0, 1\}`,
    texCdf: String.raw`F(0) = 1 - p,\quad F(1) = 1`,
    texMean: 'E[X] = p',
    texVariance: 'V(X) = p(1-p)',
  },
  binomial: {
    params: [P.int('n', 10, 1, 50), P.p(1 / 6)],
    defaultSelection: 2,
    notation: String.raw`\text{Bin}(n, p)`,
    support: ({ n }) => ({ lo: 0, hi: n }),
    density: (x, { n, p }) => (isInt(x) && x >= 0 && x <= n ? comb(n, x) * p ** x * (1 - p) ** (n - x) : 0),
    cdf(x, p) { return x < 0 ? 0 : sumPmf(this, x, p); },
    mean: ({ n, p }) => n * p,
    variance: ({ n, p }) => n * p * (1 - p),
    texDensity: String.raw`f(x) = \binom{n}{x} p^x (1-p)^{n-x},\quad x = 0, 1, \dots, n`,
    texCdf: null,
    texMean: 'E[X] = np',
    texVariance: 'V(X) = np(1-p)',
  },
  geometric: {
    params: [P.p(1 / 6, 0.05)],
    defaultSelection: 3,
    notation: String.raw`\text{Geo}(p)`,
    support: () => ({ lo: 1, hi: Infinity }),
    density: (x, { p }) => (isInt(x) && x >= 1 ? (1 - p) ** (x - 1) * p : 0),
    cdf: (x, { p }) => (x < 1 ? 0 : 1 - (1 - p) ** Math.floor(x)),
    mean: ({ p }) => 1 / p,
    variance: ({ p }) => (1 - p) / p ** 2,
    texDensity: String.raw`f(x) = (1-p)^{x-1} p,\quad x = 1, 2, \dots`,
    texCdf: String.raw`F(x) = 1 - (1-p)^{x}`,
    texMean: String.raw`E[X] = \frac{1}{p}`,
    texVariance: String.raw`V(X) = \frac{1-p}{p^2}`,
  },
  negbinom: {
    params: [P.int('r', 3, 1, 10), P.p(1 / 6, 0.05)],
    defaultSelection: 10,
    notation: String.raw`\text{NB}(r, p)`,
    support: ({ r }) => ({ lo: r, hi: Infinity }),
    density: (x, { r, p }) => (isInt(x) && x >= r ? comb(x - 1, r - 1) * p ** r * (1 - p) ** (x - r) : 0),
    cdf(x, p) { return x < p.r ? 0 : sumPmf(this, x, p); },
    mean: ({ r, p }) => r / p,
    variance: ({ r, p }) => (r * (1 - p)) / p ** 2,
    texDensity: String.raw`f(x) = \binom{x-1}{r-1} p^r (1-p)^{x-r},\quad x = r, r+1, \dots`,
    texCdf: null,
    texMean: String.raw`E[X] = \frac{r}{p}`,
    texVariance: String.raw`V(X) = \frac{r(1-p)}{p^2}`,
  },
  poisson: {
    params: [P.num('lambda', String.raw`\lambda`, 3, 0.1, 20, 0.1)],
    defaultSelection: 3,
    notation: String.raw`\text{Pois}(\lambda)`,
    support: () => ({ lo: 0, hi: Infinity }),
    density: (x, { lambda }) => (isInt(x) && x >= 0 ? Math.exp(x * Math.log(lambda) - lambda - lnGamma(x + 1)) : 0),
    cdf(x, p) { return x < 0 ? 0 : sumPmf(this, x, p); },
    mean: ({ lambda }) => lambda,
    variance: ({ lambda }) => lambda,
    texDensity: String.raw`f(x) = \frac{e^{-\lambda} \lambda^x}{x!},\quad x = 0, 1, 2, \dots`,
    texCdf: null,
    texMean: String.raw`E[X] = \lambda`,
    texVariance: String.raw`V(X) = \lambda`,
  },
  dunif: {
    params: [P.int('a', 1, 0, 20), P.int('b', 6, 0, 20)],
    defaultSelection: 6,
    notation: String.raw`\text{DU}(a, b)`,
    support: ({ a, b }) => ({ lo: a, hi: b }),
    density: (x, { a, b }) => (isInt(x) && x >= a && x <= b ? 1 / (b - a + 1) : 0),
    cdf: (x, { a, b }) => Math.min(1, Math.max(0, (Math.floor(x) - a + 1) / (b - a + 1))),
    mean: ({ a, b }) => (a + b) / 2,
    variance: ({ a, b }) => ((b - a + 1) ** 2 - 1) / 12,
    texDensity: String.raw`f(x) = \frac{1}{b-a+1},\quad x = a, a+1, \dots, b`,
    texCdf: String.raw`F(x) = \frac{x-a+1}{b-a+1}`,
    texMean: String.raw`E[X] = \frac{a+b}{2}`,
    texVariance: String.raw`V(X) = \frac{(b-a+1)^2 - 1}{12}`,
  },
};

const continuous = {
  unif: {
    params: [P.num('a', 'a', 0, -10, 20, 0.5), P.num('b', 'b', 10, -10, 20, 0.5)],
    defaultSelection: [2, 5],
    notation: String.raw`\text{U}(a, b)`,
    support: ({ a, b }) => ({ lo: a, hi: b }),
    density: (x, { a, b }) => (x >= a && x <= b ? 1 / (b - a) : 0),
    cdf: (x, { a, b }) => Math.min(1, Math.max(0, (x - a) / (b - a))),
    mean: ({ a, b }) => (a + b) / 2,
    variance: ({ a, b }) => (b - a) ** 2 / 12,
    edgeInfinite: () => null,
    texDensity: String.raw`f(x) = \frac{1}{b-a},\quad a \le x \le b`,
    texCdf: String.raw`F(x) = \frac{x-a}{b-a}`,
    texMean: String.raw`E[X] = \frac{a+b}{2}`,
    texVariance: String.raw`V(X) = \frac{(b-a)^2}{12}`,
  },
  exp: {
    params: [P.num('lambda', String.raw`\lambda`, 0.5, 0.1, 5, 0.1)],
    defaultSelection: [1, 3],
    notation: String.raw`\text{Exp}(\lambda)`,
    support: () => ({ lo: 0, hi: Infinity }),
    density: (x, { lambda }) => (x >= 0 ? lambda * Math.exp(-lambda * x) : 0),
    cdf: (x, { lambda }) => (x > 0 ? -Math.expm1(-lambda * x) : 0),
    mean: ({ lambda }) => 1 / lambda,
    variance: ({ lambda }) => 1 / lambda ** 2,
    edgeInfinite: () => null,
    texDensity: String.raw`f(x) = \lambda e^{-\lambda x},\quad x \ge 0`,
    texCdf: String.raw`F(x) = 1 - e^{-\lambda x}`,
    texMean: String.raw`E[X] = \frac{1}{\lambda}`,
    texVariance: String.raw`V(X) = \frac{1}{\lambda^2}`,
  },
  chisq: {
    params: [P.int('k', 4, 1, 30)],
    defaultSelection: [2, 6],
    notation: String.raw`\chi^2(k)`,
    support: () => ({ lo: 0, hi: Infinity }),
    density(x, { k }) {
      if (x < 0) return 0;
      if (x === 0) return k < 2 ? Infinity : k === 2 ? 0.5 : 0;
      return Math.exp((k / 2 - 1) * Math.log(x) - x / 2 - (k / 2) * Math.LN2 - lnGamma(k / 2));
    },
    cdf: (x, { k }) => gammaP(k / 2, x / 2),
    mean: ({ k }) => k,
    variance: ({ k }) => 2 * k,
    edgeInfinite: ({ k }) => (k < 2 ? 'lo' : null),
    texDensity: String.raw`f(x) = \frac{x^{k/2-1} e^{-x/2}}{2^{k/2}\,\Gamma(k/2)},\quad x \ge 0`,
    texCdf: null,
    texMean: 'E[X] = k',
    texVariance: 'V(X) = 2k',
  },
  beta: {
    params: [P.num('alpha', String.raw`\alpha`, 2, 0.5, 10, 0.1), P.num('beta', String.raw`\beta`, 5, 0.5, 10, 0.1)],
    defaultSelection: [0.1, 0.3],
    notation: String.raw`\text{Beta}(\alpha, \beta)`,
    support: () => ({ lo: 0, hi: 1 }),
    density(x, { alpha, beta }) {
      if (x < 0 || x > 1) return 0;
      if (x === 0) return alpha < 1 ? Infinity : alpha === 1 ? beta : 0;
      if (x === 1) return beta < 1 ? Infinity : beta === 1 ? alpha : 0;
      return Math.exp((alpha - 1) * Math.log(x) + (beta - 1) * Math.log1p(-x) - lnBeta(alpha, beta));
    },
    cdf: (x, { alpha, beta }) => betaI(x, alpha, beta),
    mean: ({ alpha, beta }) => alpha / (alpha + beta),
    variance: ({ alpha, beta }) => (alpha * beta) / ((alpha + beta) ** 2 * (alpha + beta + 1)),
    edgeInfinite: ({ alpha, beta }) => (alpha < 1 && beta < 1 ? 'both' : alpha < 1 ? 'lo' : beta < 1 ? 'hi' : null),
    texDensity: String.raw`f(x) = \frac{x^{\alpha-1}(1-x)^{\beta-1}}{B(\alpha, \beta)},\quad 0 \le x \le 1`,
    texCdf: null,
    texMean: String.raw`E[X] = \frac{\alpha}{\alpha+\beta}`,
    texVariance: String.raw`V(X) = \frac{\alpha\beta}{(\alpha+\beta)^2(\alpha+\beta+1)}`,
  },
  weibull: {
    params: [P.num('k', 'k', 1.5, 0.5, 5, 0.1), P.num('lambda', String.raw`\lambda`, 10, 1, 50, 1)],
    defaultSelection: [5, 15],
    notation: String.raw`\text{Weibull}(k, \lambda)`,
    support: () => ({ lo: 0, hi: Infinity }),
    density(x, { k, lambda }) {
      if (x < 0) return 0;
      if (x === 0) return k < 1 ? Infinity : k === 1 ? 1 / lambda : 0;
      const z = x / lambda;
      return (k / lambda) * z ** (k - 1) * Math.exp(-(z ** k));
    },
    cdf: (x, { k, lambda }) => (x > 0 ? -Math.expm1(-((x / lambda) ** k)) : 0),
    mean: ({ k, lambda }) => lambda * Math.exp(lnGamma(1 + 1 / k)),
    variance: ({ k, lambda }) => lambda ** 2 * (Math.exp(lnGamma(1 + 2 / k)) - Math.exp(2 * lnGamma(1 + 1 / k))),
    edgeInfinite: ({ k }) => (k < 1 ? 'lo' : null),
    texDensity: String.raw`f(x) = \frac{k}{\lambda}\left(\frac{x}{\lambda}\right)^{k-1} e^{-(x/\lambda)^k},\quad x \ge 0`,
    texCdf: String.raw`F(x) = 1 - e^{-(x/\lambda)^k}`,
    texMean: String.raw`E[X] = \lambda\,\Gamma(1 + 1/k)`,
    texVariance: String.raw`V(X) = \lambda^2\left[\Gamma(1 + 2/k) - \Gamma(1 + 1/k)^2\right]`,
  },
};

export const DISCRETE_IDS = Object.keys(discrete);
export const CONTINUOUS_IDS = Object.keys(continuous);
export const DISTRIBUTIONS = {};
for (const [id, d] of Object.entries(discrete)) DISTRIBUTIONS[id] = { id, kind: 'discrete', edgeInfinite: () => null, ...d };
for (const [id, d] of Object.entries(continuous)) DISTRIBUTIONS[id] = { id, kind: 'continuous', ...d };

export function defaultParams(id) {
  return Object.fromEntries(DISTRIBUTIONS[id].params.map((p) => [p.name, p.default]));
}

/** Clamp to each parameter's range, round integers, and keep a < b (moving the bound not named `moved`). */
export function fixParams(id, params, moved) {
  const defs = DISTRIBUTIONS[id].params;
  const out = {};
  for (const d of defs) {
    let v = Math.min(d.max, Math.max(d.min, Number(params[d.name])));
    if (d.integer) v = Math.round(v);
    out[d.name] = v;
  }
  if ('a' in out && 'b' in out && out.a >= out.b) {
    const { step, min, max } = defs.find((d) => d.name === 'a');
    if (moved === 'a') {
      out.b = out.a + step;
      if (out.b > max) { out.b = max; out.a = max - step; }
    } else {
      out.a = out.b - step;
      if (out.a < min) { out.a = min; out.b = min + step; }
    }
  }
  return out;
}

/** Discrete: smallest x with F(x) ≥ q. Continuous: x with F(x) = q (bisection). */
export function quantile(id, q, p) {
  const D = DISTRIBUTIONS[id];
  const { lo, hi } = D.support(p);
  if (D.kind === 'discrete') {
    let s = 0;
    for (let x = lo; x <= hi; x++) {
      s += D.density(x, p);
      if (s >= q - 1e-12) return x;
    }
    return hi;
  }
  if (q <= 0) return lo;
  let a = lo, b = hi;
  if (b === Infinity) { b = Math.max(1, lo + 1); while (D.cdf(b, p) < q) b *= 2; }
  if (q >= 1) return b;
  for (let i = 0; i < 200 && b - a > 1e-13 * Math.max(1, Math.abs(a)); i++) {
    const m = (a + b) / 2;
    if (D.cdf(m, p) < q) a = m; else b = m;
  }
  return b; // F(b) ≥ q always holds, so the display range reaches its 0.999 promise
}

const MAX_BARS = 150;

/** The x range a chart shows: whole finite supports; unbounded ones to the 0.999 quantile; at most 150 bars. */
export function displayRange(id, p) {
  const D = DISTRIBUTIONS[id];
  const { lo, hi } = D.support(p);
  const top = Number.isFinite(hi) ? hi : quantile(id, 0.999, p);
  if (D.kind === 'discrete' && top - lo + 1 > MAX_BARS) return { lo, hi: lo + MAX_BARS - 1, truncated: true };
  return { lo, hi: top, truncated: false };
}

/** One random draw by the inverse CDF. */
export function sample(id, p, rng = Math.random) {
  return quantile(id, rng(), p);
}
