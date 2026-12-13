const assert = require("node:assert/strict");
const { checkCollection, stats, pairedMedian, csvCell } = require("./core.js");
const { runs, plan, expected } = JSON.parse(
  require("node:fs").readFileSync(0, "utf8"),
);
checkCollection(runs, plan);
for (const [i, run] of runs.entries()) {
  const actual = stats(run.rows, 2);
  for (const [j, s] of actual.entries()) {
    const e = expected[i][j];
    for (const [key, value] of Object.entries({
      speed: e.output_tokens_s,
      p50: e.median_ms,
      p95: e.p95_ms,
      memory: e.max_sampled_mib,
      cost: e.usd_per_million_warm,
    })) {
      assert.ok(Math.abs(s[key] - value) < 0.000501, key);
    }
  }
}
assert.equal(pairedMedian(runs.slice(0, 2), runs[0]), null);
const ratios = runs.map((r) => {
  const s = stats(r.rows);
  return s[2].speed / s[0].speed;
});
assert.equal(pairedMedian(runs, runs[0]), ratios.sort((a, b) => a - b)[1]);
assert.throws(() => checkCollection([runs[0], runs[0]], plan), /Duplicate/);
const mixed = structuredClone(runs);
mixed[1].meta.driver = "different";
assert.throws(() => checkCollection(mixed, plan), /differs/);
for (const change of [
  { seconds: -1 },
  { prompts: [] },
  { output_tokens: 0 },
  { used_mib: 1e9 },
]) {
  const bad = structuredClone(runs);
  Object.assign(bad[0].rows[0], change);
  assert.throws(() => checkCollection(bad, plan), /schedule/);
}
assert.ok(csvCell("=A1").includes("'="));
