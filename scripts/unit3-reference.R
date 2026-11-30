# Regenerates tests/fixtures/unit3-reference.json: R's own values for Unit 3's special
# functions and distributions. Run with `npm run reference:unit3` (needs R + jsonlite).
# Means and variances are computed numerically (sums / integrate), not from closed forms,
# so they check the site's formulas independently.
library(jsonlite)

special <- list(
  lgamma = lapply(c(0.1, 0.5, 1, 1.5, 2.5, 5, 10, 30, 100), function(x) list(x = x, v = lgamma(x))),
  pgamma = unlist(lapply(c(0.5, 1, 2, 4.5, 15), function(a) lapply(c(0.01, 0.5, 1, 2, 5, 10, 30), function(x) list(a = a, x = x, v = pgamma(x, a)))), recursive = FALSE),
  pbeta = unlist(lapply(list(c(0.5, 0.5), c(2, 5), c(5, 2), c(1, 1), c(10, 0.5)), function(ab) lapply(c(0.001, 0.1, 0.3, 0.5, 0.9, 0.999), function(x) list(x = x, a = ab[1], b = ab[2], v = pbeta(x, ab[1], ab[2])))), recursive = FALSE)
)

# Discrete: d(x), p(x), and a q(prob) used to find the display range and the summation limit.
disc <- list(
  bernoulli = list(d = function(x, p) dbinom(x, 1, p$p), p = function(x, p) pbinom(x, 1, p$p), lo = function(p) 0, q = function(u, p) qbinom(u, 1, p$p)),
  binomial = list(d = function(x, p) dbinom(x, p$n, p$p), p = function(x, p) pbinom(x, p$n, p$p), lo = function(p) 0, q = function(u, p) qbinom(u, p$n, p$p)),
  geometric = list(d = function(x, p) dgeom(x - 1, p$p), p = function(x, p) pgeom(x - 1, p$p), lo = function(p) 1, q = function(u, p) qgeom(u, p$p) + 1),
  negbinom = list(d = function(x, p) dnbinom(x - p$r, p$r, p$p), p = function(x, p) pnbinom(x - p$r, p$r, p$p), lo = function(p) p$r, q = function(u, p) qnbinom(u, p$r, p$p) + p$r),
  poisson = list(d = function(x, p) dpois(x, p$lambda), p = function(x, p) ppois(x, p$lambda), lo = function(p) 0, q = function(u, p) qpois(u, p$lambda)),
  dunif = list(d = function(x, p) ifelse(p$a <= x & x <= p$b, 1 / (p$b - p$a + 1), 0), p = function(x, p) pmin(1, pmax(0, (floor(x) - p$a + 1) / (p$b - p$a + 1))), lo = function(p) p$a, q = function(u, p) p$b)
)
cont <- list(
  unif = list(d = function(x, p) dunif(x, p$a, p$b), p = function(x, p) punif(x, p$a, p$b), lo = function(p) p$a, hi = function(p) p$b),
  exp = list(d = function(x, p) dexp(x, p$lambda), p = function(x, p) pexp(x, p$lambda), lo = function(p) 0, hi = function(p) qexp(0.999, p$lambda)),
  chisq = list(d = function(x, p) dchisq(x, p$k), p = function(x, p) pchisq(x, p$k), lo = function(p) 0, hi = function(p) qchisq(0.999, p$k)),
  beta = list(d = function(x, p) dbeta(x, p$alpha, p$beta), p = function(x, p) pbeta(x, p$alpha, p$beta), lo = function(p) 0, hi = function(p) 1),
  weibull = list(d = function(x, p) dweibull(x, shape = p$k, scale = p$lambda), p = function(x, p) pweibull(x, shape = p$k, scale = p$lambda), lo = function(p) 0, hi = function(p) qweibull(0.999, shape = p$k, scale = p$lambda))
)

cases <- list(
  list("bernoulli", list(p = 1/6)), list("bernoulli", list(p = 0.7)),
  list("binomial", list(n = 10, p = 1/6)), list("binomial", list(n = 25, p = 0.4)), list("binomial", list(n = 10, p = 0)), list("binomial", list(n = 10, p = 1)),
  list("geometric", list(p = 1/6)), list("geometric", list(p = 0.3)),
  list("negbinom", list(r = 3, p = 1/6)), list("negbinom", list(r = 5, p = 0.5)), list("negbinom", list(r = 10, p = 0.05)),
  list("poisson", list(lambda = 3)), list("poisson", list(lambda = 12.5)), list("poisson", list(lambda = 0.1)),
  list("dunif", list(a = 1, b = 6)), list("dunif", list(a = 3, b = 17)),
  list("unif", list(a = 0, b = 10)), list("unif", list(a = -5, b = 15)),
  list("exp", list(lambda = 0.5)), list("exp", list(lambda = 3)),
  list("chisq", list(k = 4)), list("chisq", list(k = 15)), list("chisq", list(k = 1)),
  list("beta", list(alpha = 2, beta = 5)), list("beta", list(alpha = 5, beta = 2)), list("beta", list(alpha = 0.5, beta = 0.5)),
  list("weibull", list(k = 1.5, lambda = 10)), list("weibull", list(k = 3, lambda = 40)), list("weibull", list(k = 0.5, lambda = 10))
)

dists <- lapply(cases, function(cs) {
  id <- cs[[1]]; p <- cs[[2]]
  if (!is.null(disc[[id]])) {
    D <- disc[[id]]
    lo <- D$lo(p)
    x <- lo:min(lo + 59, D$q(0.999, p))
    all <- lo:D$q(1 - 1e-15, p)
    d <- D$d(all, p)
    m <- sum(all * d); v <- sum((all - m)^2 * d)
  } else {
    D <- cont[[id]]
    lo <- D$lo(p); hi <- D$hi(p)
    x <- lo + (hi - lo) * (1:25) / 26
    lo2 <- D$lo(p); hi2 <- if (id %in% c("unif", "beta")) D$hi(p) else Inf
    m <- integrate(function(t) t * D$d(t, p), lo2, hi2, rel.tol = 1e-12)$value
    v <- integrate(function(t) (t - m)^2 * D$d(t, p), lo2, hi2, rel.tol = 1e-12)$value
  }
  list(id = id, params = p, x = I(x), d = I(D$d(x, p)), p = I(D$p(x, p)), mean = m, variance = v)
})

writeLines(toJSON(list(special = special, dists = dists), auto_unbox = TRUE, digits = NA), "tests/fixtures/unit3-reference.json")
cat("wrote tests/fixtures/unit3-reference.json:", length(dists), "distribution cases\n")
