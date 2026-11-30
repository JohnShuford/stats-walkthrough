// Copy-paste R / Python / SQL for each Unit 3 distribution, with the reader's current parameters.
// Discrete snippets print P(X = x) then P(X ≤ x); continuous ones print P(lo ≤ X ≤ hi).
// R prints with print(v, digits = 10); Python uses scipy.stats; SQL targets PostgreSQL.
// Values embed with String(v), so p = 1/6 is copied exactly.

const S = String;
const R_PRINT = (a, b) => (b === undefined ? `print(${a}, digits = 10)` : `print(${a}, digits = 10)\nprint(${b}, digits = 10)`);
const PY_HEAD = 'from scipy import stats\n';
const PY_PRINT = (a, b) => (b === undefined ? `print(f"{${a}:.10f}")` : `print(f"{${a}:.10f}")\nprint(f"{${b}:.10f}")`);
const NO_SQL = (name) => `-- PostgreSQL has no built-in ${name} CDF; use R or Python.`;

const discrete = {
  bernoulli: ({ p }, x) => ({
    R: `p <- ${S(p)}\nx <- ${S(x)}\n${R_PRINT('dbinom(x, 1, p)', 'pbinom(x, 1, p)')}`,
    Python: `${PY_HEAD}p, x = ${S(p)}, ${S(x)}\nX = stats.bernoulli(p)\n${PY_PRINT('X.pmf(x)', 'X.cdf(x)')}`,
    SQL: `WITH params AS (SELECT ${S(p)}::float8 AS p, ${S(x)} AS x)\nSELECT CASE WHEN x = 1 THEN p ELSE 1 - p END AS prob_eq,\n       CASE WHEN x >= 1 THEN 1 ELSE 1 - p END AS prob_le\nFROM params;`,
  }),
  binomial: ({ n, p }, x) => ({
    R: `n <- ${S(n)}\np <- ${S(p)}\nx <- ${S(x)}\n${R_PRINT('dbinom(x, n, p)', 'pbinom(x, n, p)')}`,
    Python: `${PY_HEAD}n, p, x = ${S(n)}, ${S(p)}, ${S(x)}\nX = stats.binom(n, p)\n${PY_PRINT('X.pmf(x)', 'X.cdf(x)')}`,
    SQL: `WITH params AS (SELECT ${S(n)} AS n, ${S(p)}::float8 AS p, ${S(x)} AS x),\nterms AS (\n  SELECT k, (factorial(n) / (factorial(k) * factorial(n - k)))::float8 * power(p, k) * power(1 - p, n - k) AS f\n  FROM params, generate_series(0, x) AS k\n)\nSELECT (SELECT f FROM terms, params WHERE k = x) AS prob_eq, SUM(f) AS prob_le FROM terms;`,
  }),
  geometric: ({ p }, x) => ({
    R: `p <- ${S(p)}\nx <- ${S(x)}  # trials until the first success\n# R's dgeom counts FAILURES before the first success, so shift by one.\n${R_PRINT('dgeom(x - 1, p)', 'pgeom(x - 1, p)')}`,
    Python: `${PY_HEAD}p, x = ${S(p)}, ${S(x)}  # trials until the first success\nX = stats.geom(p)  # SciPy's geom counts trials, like this page\n${PY_PRINT('X.pmf(x)', 'X.cdf(x)')}`,
    SQL: `WITH params AS (SELECT ${S(p)}::float8 AS p, ${S(x)} AS x)\nSELECT power(1 - p, x - 1) * p AS prob_eq, 1 - power(1 - p, x) AS prob_le FROM params;`,
  }),
  negbinom: ({ r, p }, x) => ({
    R: `r <- ${S(r)}\np <- ${S(p)}\nx <- ${S(x)}  # trials until the r-th success\n# R's dnbinom counts FAILURES before the r-th success, so shift by r.\n${R_PRINT('dnbinom(x - r, r, p)', 'pnbinom(x - r, r, p)')}`,
    Python: `${PY_HEAD}r, p, x = ${S(r)}, ${S(p)}, ${S(x)}  # trials until the r-th success\n# SciPy's nbinom counts FAILURES, so shift by r.\n${PY_PRINT('stats.nbinom(r, p).pmf(x - r)', 'stats.nbinom(r, p).cdf(x - r)')}`,
    SQL: `WITH params AS (SELECT ${S(r)} AS r, ${S(p)}::float8 AS p, ${S(x)} AS x),\nterms AS (\n  SELECT k, (factorial(k - 1) / (factorial(r - 1) * factorial(k - r)))::float8 * power(p, r) * power(1 - p, k - r) AS f\n  FROM params, generate_series(r, x) AS k\n)\nSELECT (SELECT f FROM terms, params WHERE k = x) AS prob_eq, SUM(f) AS prob_le FROM terms;`,
  }),
  poisson: ({ lambda }, x) => ({
    R: `lambda <- ${S(lambda)}\nx <- ${S(x)}\n${R_PRINT('dpois(x, lambda)', 'ppois(x, lambda)')}`,
    Python: `${PY_HEAD}lam, x = ${S(lambda)}, ${S(x)}  # lambda is a Python keyword\nX = stats.poisson(lam)\n${PY_PRINT('X.pmf(x)', 'X.cdf(x)')}`,
    SQL: `WITH params AS (SELECT ${S(lambda)}::float8 AS lambda, ${S(x)} AS x),\nterms AS (\n  SELECT k, exp(-lambda) * power(lambda, k) / factorial(k)::float8 AS f\n  FROM params, generate_series(0, x) AS k\n)\nSELECT (SELECT f FROM terms, params WHERE k = x) AS prob_eq, SUM(f) AS prob_le FROM terms;`,
  }),
  dunif: ({ a, b }, x) => ({
    R: `a <- ${S(a)}\nb <- ${S(b)}\nx <- ${S(x)}\n# No built-in discrete uniform in R; the formulas are short.\n${R_PRINT('ifelse(x >= a & x <= b, 1 / (b - a + 1), 0)', 'min(max(x - a + 1, 0), b - a + 1) / (b - a + 1)')}`,
    Python: `${PY_HEAD}a, b, x = ${S(a)}, ${S(b)}, ${S(x)}\nX = stats.randint(a, b + 1)  # SciPy's upper end is exclusive\n${PY_PRINT('X.pmf(x)', 'X.cdf(x)')}`,
    SQL: `WITH params AS (SELECT ${S(a)} AS a, ${S(b)} AS b, ${S(x)} AS x)\nSELECT CASE WHEN x BETWEEN a AND b THEN 1.0 / (b - a + 1) ELSE 0 END AS prob_eq,\n       LEAST(GREATEST(x - a + 1, 0), b - a + 1)::float8 / (b - a + 1) AS prob_le\nFROM params;`,
  }),
};

const continuous = {
  unif: ({ a, b }, lo, hi) => ({
    R: `a <- ${S(a)}\nb <- ${S(b)}\nlo <- ${S(lo)}\nhi <- ${S(hi)}\n${R_PRINT('punif(hi, a, b) - punif(lo, a, b)')}`,
    Python: `${PY_HEAD}a, b, lo, hi = ${S(a)}, ${S(b)}, ${S(lo)}, ${S(hi)}\nX = stats.uniform(loc=a, scale=b - a)  # SciPy uses loc and width\n${PY_PRINT('X.cdf(hi) - X.cdf(lo)')}`,
    SQL: `WITH params AS (SELECT ${S(a)}::float8 AS a, ${S(b)}::float8 AS b, ${S(lo)}::float8 AS lo, ${S(hi)}::float8 AS hi)\nSELECT (LEAST(GREATEST(hi, a), b) - LEAST(GREATEST(lo, a), b)) / (b - a) AS prob FROM params;`,
  }),
  exp: ({ lambda }, lo, hi) => ({
    R: `lambda <- ${S(lambda)}  # rate\nlo <- ${S(lo)}\nhi <- ${S(hi)}\n${R_PRINT('pexp(hi, rate = lambda) - pexp(lo, rate = lambda)')}`,
    Python: `${PY_HEAD}lam, lo, hi = ${S(lambda)}, ${S(lo)}, ${S(hi)}\nX = stats.expon(scale=1 / lam)  # SciPy uses the scale 1/λ, not the rate λ\n${PY_PRINT('X.cdf(hi) - X.cdf(lo)')}`,
    SQL: `WITH params AS (SELECT ${S(lambda)}::float8 AS lambda, ${S(lo)}::float8 AS lo, ${S(hi)}::float8 AS hi)\nSELECT exp(-lambda * GREATEST(lo, 0)) - exp(-lambda * GREATEST(hi, 0)) AS prob FROM params;`,
  }),
  chisq: ({ k }, lo, hi) => ({
    R: `k <- ${S(k)}  # degrees of freedom\nlo <- ${S(lo)}\nhi <- ${S(hi)}\n${R_PRINT('pchisq(hi, df = k) - pchisq(lo, df = k)')}`,
    Python: `${PY_HEAD}k, lo, hi = ${S(k)}, ${S(lo)}, ${S(hi)}\nX = stats.chi2(k)\n${PY_PRINT('X.cdf(hi) - X.cdf(lo)')}`,
    SQL: `${NO_SQL('chi-square')}\n-- k = ${S(k)}, lo = ${S(lo)}, hi = ${S(hi)}`,
  }),
  beta: ({ alpha, beta }, lo, hi) => ({
    R: `alpha <- ${S(alpha)}\nbeta_ <- ${S(beta)}  # beta() is a base R function, so use another name\nlo <- ${S(lo)}\nhi <- ${S(hi)}\n${R_PRINT('pbeta(hi, alpha, beta_) - pbeta(lo, alpha, beta_)')}`,
    Python: `${PY_HEAD}alpha, beta, lo, hi = ${S(alpha)}, ${S(beta)}, ${S(lo)}, ${S(hi)}\nX = stats.beta(alpha, beta)\n${PY_PRINT('X.cdf(hi) - X.cdf(lo)')}`,
    SQL: `${NO_SQL('beta')}\n-- alpha = ${S(alpha)}, beta = ${S(beta)}, lo = ${S(lo)}, hi = ${S(hi)}`,
  }),
  weibull: ({ k, lambda }, lo, hi) => ({
    R: `k <- ${S(k)}       # shape\nlambda <- ${S(lambda)}  # scale\nlo <- ${S(lo)}\nhi <- ${S(hi)}\n${R_PRINT('pweibull(hi, shape = k, scale = lambda) - pweibull(lo, shape = k, scale = lambda)')}`,
    Python: `${PY_HEAD}k, lam, lo, hi = ${S(k)}, ${S(lambda)}, ${S(lo)}, ${S(hi)}\nX = stats.weibull_min(c=k, scale=lam)\n${PY_PRINT('X.cdf(hi) - X.cdf(lo)')}`,
    SQL: `-- The Weibull CDF is 1 - exp(-(x/lambda)^k), so plain SQL can do it.\nWITH params AS (SELECT ${S(k)}::float8 AS k, ${S(lambda)}::float8 AS lambda, ${S(lo)}::float8 AS lo, ${S(hi)}::float8 AS hi)\nSELECT exp(-power(GREATEST(lo, 0) / lambda, k)) - exp(-power(GREATEST(hi, 0) / lambda, k)) AS prob FROM params;`,
  }),
};

/** sel is x for a discrete distribution, [lo, hi] for a continuous one. */
export function distSnippets(id, params, sel) {
  if (discrete[id]) return discrete[id](params, sel);
  return continuous[id](params, sel[0], sel[1]);
}
