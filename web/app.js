const el = (id) => document.getElementById(id);
const fmt = (v, d = 2) =>
  v.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
function add(parent, tag, text = "", cls = "") {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = text;
  parent.append(node);
  return node;
}
const demos = [1, 2, 3].map((session) => ({
  meta: { model: "Example model", gpu: "Simulated GPU", session },
  rows: plan.orders[session].map((batch, i) => ({
    batch,
    output_tokens: 128 * batch,
    seconds:
      { 1: 1.1, 4: 1.8, 8: 2.5 }[batch] *
      (1 + (((i * 7 + session * 3) % 13) - 6) * 0.009),
    used_mib: 6000 + batch * 410 + (i % 4) * 8,
  })),
}));
let runs = demos,
  metric = "speed";
const definitions = {
  speed: ["Throughput", "Output tokens per second · Higher is faster", 2],
  p50: ["Batch latency", "Median milliseconds per batch · Lower is faster", 1],
  memory: [
    "Device memory",
    "Maximum post-batch sample in MiB · Includes reservations",
    0,
  ],
};
const current = () => runs[Number(el("runs").value)];
function hourly() {
  const v = el("rate");
  return v.validity.valid && v.valueAsNumber > 0 ? v.valueAsNumber : null;
}
function render() {
  const run = current(),
    m = run.meta,
    demo = demos.includes(run);
  const rate = hourly(),
    data = stats(run.rows, rate);
  const ratio = data[2].speed / data[0].speed,
    latency = data[2].p50 - data[0].p50;
  el("ratio").textContent = fmt(ratio) + "×";
  el("delta").textContent = (latency > 0 ? "+" : "") + fmt(latency, 0) + " ms";
  const paired = pairedMedian(runs, run);
  el("paired").textContent = paired === null ? "—" : fmt(paired) + "×";
  const count = runs.filter(
    (r) => r.meta.gpu === m.gpu && r.meta.model === m.model,
  ).length;
  el("replicas").textContent = count + " of 3 matched sessions";
  const [title, units, digits] = definitions[metric];
  el("chartTitle").textContent = title;
  el("units").textContent = units;
  for (const id of ["bars", "prices", "data"]) el(id).replaceChildren();
  for (const s of data) {
    const row = add(el("bars"), "div", "", "bar");
    add(row, "span", "Batch " + s.batch);
    const track = add(row, "div", "", "track");
    add(track, "div", "", "fill").style.width =
      (100 * s[metric]) / Math.max(...data.map((d) => d[metric])) + "%";
    add(row, "span", fmt(s[metric], digits), "value");
    const price = add(el("prices"), "div", "", "row");
    add(price, "span", "Batch " + s.batch);
    add(price, "span", s.cost === null ? "—" : "$" + fmt(s.cost, 3), "value");
    const tr = add(el("data"), "tr");
    for (const v of [
      s.batch,
      10,
      fmt(s.speed),
      fmt(s.p50),
      fmt(s.p95),
      fmt(s.memory, 0),
    ])
      add(tr, "td", v);
  }
  el("disclaimer").textContent =
    (rate === null
      ? "Enter a positive rate to estimate cost. "
      : demo
        ? "Illustrative rate. "
        : "") + "Warm GPU time only. Excludes startup, CPU and storage.";
  el("message").textContent =
    (demo ? "Simulated example. " : "") +
    "Batch 8 delivers " +
    fmt(ratio) +
    "× the throughput of batch 1. Its median batch time is " +
    fmt(data[2].p50 / 1000) +
    " s versus " +
    fmt(data[0].p50 / 1000) +
    " s.";
  el("meta").textContent = demo
    ? "Illustrative data generated locally. No GPU was used."
    : [
        "gpu",
        "model",
        "revision",
        "worker_sha256",
        "driver",
        "torch",
        "vllm",
        "cuda",
        "dtype",
        "session",
      ]
        .map((k) => k + "  " + m[k])
        .join("\n");
}
function load(next) {
  runs = next;
  const demo = runs === demos;
  el("runs").replaceChildren();
  runs.forEach(({ meta: m }, i) => {
    const item = add(
      el("runs"),
      "option",
      m.gpu + "  /  " + m.model + "  /  Session " + m.session,
    );
    item.value = i;
  });
  el("rate").value = demo ? "2.00" : "";
  el("reset").hidden = demo;
  el("status").className = demo ? "" : "real";
  el("status").textContent = demo ? "Synthetic demo" : "Local import";
  el("error").hidden = true;
  render();
}
el("upload").onclick = () => el("files").click();
el("files").onchange = async function () {
  const files = Array.from(this.files);
  this.value = "";
  if (!files.length) return;
  try {
    if (files.length > 100 || files.some((f) => f.size > 512 * 1024))
      throw Error("Select up to 100 JSON files, each under 512 KiB.");
    const next = await Promise.all(
      files.map(async (f) => JSON.parse(await f.text())),
    );
    checkCollection(next, plan);
    load(next);
  } catch (err) {
    el("error").textContent =
      "Import cancelled. " +
      (err instanceof SyntaxError ? "Invalid JSON." : err.message) +
      " The previous selection is unchanged.";
    el("error").hidden = false;
  }
};
el("runs").onchange = () => {
  el("rate").value = "";
  render();
};
el("rate").oninput = render;
el("reset").onclick = () => load(demos);
for (const b of el("tabs").children)
  b.onclick = () => {
    metric = b.dataset.k;
    for (const other of el("tabs").children)
      other.setAttribute("aria-pressed", String(other === b));
    render();
  };
el("export").onclick = () => {
  const run = current(),
    m = run.meta,
    demo = demos.includes(run);
  const lines = [
    [
      "source",
      "gpu",
      "model",
      "revision",
      "session",
      "batch",
      "n",
      "output_tokens_s",
      "p50_ms",
      "p95_ms",
      "max_sampled_mib",
      "hourly_usd",
      "usd_per_million_warm",
    ],
  ];
  for (const s of stats(run.rows, hourly()))
    lines.push([
      demo ? "SYNTHETIC" : "IMPORTED",
      m.gpu,
      m.model,
      m.revision,
      m.session,
      s.batch,
      10,
      s.speed,
      s.p50,
      s.p95,
      s.memory,
      hourly(),
      s.cost,
    ]);
  const csv = lines.map((l) => l.map(csvCell).join(",")).join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = demo ? "SYNTHETIC-demo.csv" : "session-" + m.session + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
load(demos);
