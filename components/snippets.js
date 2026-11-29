// Copy-and-paste R / SQL / Python snippets for the summary statistics. Pure.
// Data are embedded exactly (String(v)), so each snippet prints the same number the page shows.

export function statSnippets(values) {
  const list = values.map(String).join(', ');
  const rows = values.map((v) => `(${v})`).join(', ');
  const r = `x <- c(${list})\n`;
  const py = `import statistics as st\n\ndata = [${list}]\n`;
  const sql = `-- PostgreSQL\nWITH data(x) AS (VALUES ${rows})\n`;
  return {
    mean: { R: `${r}mean(x)`, SQL: `${sql}SELECT AVG(x) AS mean FROM data;`, Python: `${py}print(st.mean(data))` },
    median: { R: `${r}median(x)`, SQL: `${sql}SELECT PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY x) AS median FROM data;`, Python: `${py}print(st.median(data))` },
    variance: { R: `${r}var(x)`, SQL: `${sql}SELECT VAR_SAMP(x) AS sample_variance FROM data;`, Python: `${py}print(st.variance(data))` },
    sd: { R: `${r}sd(x)`, SQL: `${sql}SELECT STDDEV_SAMP(x) AS sd FROM data;`, Python: `${py}print(st.stdev(data))` },
  };
}
