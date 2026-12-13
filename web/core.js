function validateRun({ meta: m, rows }, plan) {
  if (
    !m ||
    !plan.models.includes(m.model) ||
    ![1, 2, 3].includes(m.session) ||
    !Array.isArray(rows) ||
    rows.length !== 30
  )
    throw Error("Expected a complete Protocol 1 session with 30 batches.");
  if (
    !["gpu", "driver", "vllm", "torch", "cuda", "dtype"].every(
      (k) => typeof m[k] === "string" && m[k].trim() && m[k].length <= 160,
    ) ||
    typeof m.revision !== "string" ||
    typeof m.worker_sha256 !== "string" ||
    !/^[a-f0-9]{40}$/.test(m.revision) ||
    !/^[a-f0-9]{64}$/.test(m.worker_sha256) ||
    !Number.isSafeInteger(m.total_mib) ||
    m.total_mib <= 0
  )
    throw Error("Missing hardware, revision or runtime metadata.");
  rows.forEach((r, i) => {
    const rep = Math.floor(i / 3),
      b = plan.orders[m.session][i];
    if (
      r.repeat !== rep ||
      r.batch !== b ||
      !Array.isArray(r.prompts) ||
      r.prompts.length !== b ||
      r.prompts.some((p, j) => p !== (rep + j) % 8) ||
      r.output_tokens !== 128 * b ||
      !Number.isSafeInteger(r.input_tokens) ||
      r.input_tokens <= 0 ||
      !Number.isFinite(r.seconds) ||
      r.seconds <= 0 ||
      !Number.isSafeInteger(r.used_mib) ||
      r.used_mib <= 0 ||
      r.used_mib > m.total_mib
    )
      throw Error("Invalid measurement or schedule at row " + (i + 1) + ".");
  });
}

function checkCollection(runs, plan) {
  const seen = new Set(),
    versions = new Map();
  for (const run of runs) {
    validateRun(run, plan);
    const m = run.meta,
      key = JSON.stringify([m.gpu, m.model]);
    const stack = JSON.stringify([
      m.revision,
      m.worker_sha256,
      m.driver,
      m.total_mib,
      m.vllm,
      m.torch,
      m.cuda,
      m.dtype,
    ]);
    if (versions.has(key) && versions.get(key) !== stack)
      throw Error(
        "Hardware or software differs within one model and GPU. Import each configuration separately.",
      );
    if (seen.has(key + m.session))
      throw Error("Duplicate session. Select only one copy of each run.");
    versions.set(key, stack);
    seen.add(key + m.session);
  }
}

function stats(rows, rate) {
  return [1, 4, 8].map((batch) => {
    const sample = rows.filter((r) => r.batch === batch);
    const times = sample.map((r) => r.seconds * 1000).sort((a, b) => a - b);
    const speed =
      sample.reduce((s, r) => s + r.output_tokens, 0) /
      sample.reduce((s, r) => s + r.seconds, 0);
    return {
      batch,
      speed,
      p50: (times[4] + times[5]) / 2,
      p95: times[9],
      memory: Math.max(...sample.map((r) => r.used_mib)),
      cost: rate > 0 ? (rate * 1e6) / (3600 * speed) : null,
      times,
    };
  });
}

function pairedMedian(runs, current) {
  const group = runs.filter(
    (r) =>
      r.meta.model === current.meta.model && r.meta.gpu === current.meta.gpu,
  );
  const ratios = group
    .map((r) => {
      const s = stats(r.rows);
      return s[2].speed / s[0].speed;
    })
    .sort((a, b) => a - b);
  return ratios.length === 3 ? ratios[1] : null;
}

function csvCell(v) {
  let s = String(v ?? "");
  if (/^\s*[=+@-]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
if (typeof module !== "undefined")
  module.exports = { stats, checkCollection, pairedMedian, csvCell };
