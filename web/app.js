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
      (1 +
        Math.sin(i * 13.17 + session * 9) * 0.074 +
        Math.sin(i * 4.4 + batch) * 0.068),
    used_mib: 6000 + batch * 410 + (i % 4) * 8,
  })),
}));
let runs = demos,
  metric = "speed";
const current = () => runs[Number(el("runs").value)];
function hourly() {
  const v = el("rate");
  return v.validity.valid && v.valueAsNumber > 0 ? v.valueAsNumber : null;
}
let zh = false,
  active = null;
const tr = (en, cn) => (zh ? cn : en);
const batchName = (b) => tr("Batch " + b, "批量 " + b);
const colors = ["#ad98ff", "#56dccc", "#ffaa68"];
const NS = "http://www.w3.org/2000/svg";
function vector(parent, tag, attrs) {
  const node = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  parent.append(node);
  return node;
}
function gradient(svg, id, color) {
  const g = vector(svg, "linearGradient", { id, x1: 0, x2: 0, y1: 0, y2: 1 });
  vector(g, "stop", { offset: 0, "stop-color": color, "stop-opacity": 0.23 });
  vector(g, "stop", { offset: 1, "stop-color": color, "stop-opacity": 0 });
}
function spark(i, values, description) {
  const wrap = document.querySelectorAll(".spark")[i];
  wrap.replaceChildren();
  wrap.title = description;
  const svg = vector(wrap, "svg", {
    viewBox: "0 0 120 52",
    preserveAspectRatio: "none",
    "aria-hidden": true,
  });
  const color = colors[i],
    lo = Math.min(...values),
    hi = Math.max(...values);
  if (i === 2) {
    for (let j = 0; j < 3; j++) {
      const h = hi ? (36 * values[j]) / hi : 0;
      for (let k = 0; k < 4; k++)
        vector(svg, "rect", {
          x: 4 + j * 42 + k * 8,
          y: 49 - (h || 4),
          width: 5,
          height: h || 4,
          rx: 1.5,
          fill: color,
          opacity: h ? 0.58 + k * 0.13 : 0.15,
        });
    }
    return;
  }
  gradient(svg, "shade" + i, color);
  const points = values.map((v, j) => [
    2 + j * 12.7,
    hi === lo ? 24 : 41 - ((v - lo) * 36) / (hi - lo),
  ]);
  const d = "M" + points.join(" L");
  vector(svg, "path", { d: d + " V52 H2 Z", fill: "url(#shade" + i + ")" });
  vector(svg, "path", {
    d,
    stroke: color,
    "stroke-width": 2,
    fill: "none",
    "vector-effect": "non-scaling-stroke",
  });
  vector(svg, "circle", {
    cx: points.at(-1)[0],
    cy: points.at(-1)[1],
    r: 3,
    fill: color,
  });
}
function drawWave() {
  const canvas = el("wave"),
    w = canvas.clientWidth,
    h = canvas.clientHeight;
  const d = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = w * d;
  canvas.height = h * d;
  const c = canvas.getContext("2d");
  if (!c) return;
  c.scale(d, d);
  const gradient = c.createLinearGradient(0.36 * w, 0, w, 0);
  for (const [p, col] of [
    [0, "#5767e9"],
    [0.32, "#8766ff"],
    [0.51, "#d9abff"],
    [0.69, "#997aff"],
    [0.89, "#59dcff"],
    [1, "#86a1ff"],
  ])
    gradient.addColorStop(p, col);
  const glow = c.createRadialGradient(
    0.74 * w,
    0.5 * h,
    3,
    0.74 * w,
    0.5 * h,
    0.25 * w,
  );
  glow.addColorStop(0, "#7046fc38");
  glow.addColorStop(1, "#805dff00");
  c.fillStyle = glow;
  c.fillRect(0, 0, w, h);
  for (let x = 0.4 * w; x < w; x += 20)
    for (let y = 10; y < h; y += 20) {
      c.fillStyle = "#b5abff35";
      c.fillRect(x, y, 1, 1);
    }
  c.globalCompositeOperation = "lighter";
  for (let j = 0; j < 60; j++) {
    const s = j / 59;
    c.beginPath();
    c.moveTo(0.28 * w, (0.3 + 0.53 * s) * h);
    c.bezierCurveTo(
      0.48 * w,
      (1.02 - 0.78 * s) * h,
      0.52 * w,
      (-0.37 + 1.8 * s) * h,
      0.67 * w,
      (0.45 + 0.04 * s) * h,
    );
    c.bezierCurveTo(
      0.815 * w,
      (1.27 - 1.84 * s) * h,
      0.85 * w,
      (-0.5 + 2 * s) * h,
      1.06 * w,
      (0.52 - 0.1 * s) * h,
    );
    c.strokeStyle = gradient;
    c.lineWidth = j % 10 === 0 ? 1.2 : 0.68;
    c.globalAlpha = 0.24 + 0.36 * (1 - s);
    c.stroke();
    if (j % 8 === 0) {
      c.globalAlpha = 0.8;
      c.setLineDash([1, 88 + j]);
      c.lineWidth = 2.25;
      c.stroke();
      c.setLineDash([]);
    }
  }
}
function chart() {
  const svg = el("graph"),
    w = svg.clientWidth,
    h = svg.clientHeight;
  if (!w || !h) return;
  el("tip").hidden = true;
  svg.replaceChildren();
  const { series, unit } = active;
  const largest = Math.max(...series.flat());
  const scale = 10 ** Math.floor(Math.log10(largest / 4));
  const step =
    [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(
      (n) => n * scale * 4 >= largest,
    ) * scale;
  const left = step >= 2500 ? 53 : 45,
    right = w - 13,
    base = h - 27,
    top = 10;
  const x = (i) => left + (i * (right - left)) / 9,
    y = (n) => base - (n / (step * 4)) * (base - top);
  for (let j = 0; j <= 4; j++) {
    const yy = y(j * step);
    vector(svg, "path", {
      d: "M" + left + " " + yy + "H" + right,
      stroke: "#313241",
      "stroke-dasharray": j ? "3 5" : "none",
    });
    vector(svg, "text", {
      x: left - 10,
      y: yy + 4,
      "text-anchor": "end",
    }).textContent = Number((step * j).toPrecision(3)).toString();
  }
  for (let i = 0; i < 10; i++)
    vector(svg, "text", {
      x: x(i),
      y: h - 5,
      "text-anchor": "middle",
    }).textContent = i + 1;
  series.forEach((values, j) => {
    const pts = values.map((v, i) => [x(i), y(v)]);
    const d = "M" + pts.join(" L");
    gradient(svg, "area" + j, colors[j]);
    vector(svg, "path", {
      d: d + " V" + base + " H" + left + "Z",
      fill: "url(#area" + j + ")",
      opacity: 0.52,
    });
    vector(svg, "path", { d, stroke: colors[j], "stroke-width": 2.25 });
    for (const [cx, cy] of pts)
      vector(svg, "circle", {
        cx,
        cy,
        r: 3.1,
        fill: colors[j],
        stroke: "#12131d",
        "stroke-width": 1.2,
      });
  });
  const marker = vector(svg, "line", {
    y1: top,
    y2: base,
    stroke: "#a8abbc",
    "stroke-dasharray": "3 4",
    opacity: 0,
  });
  const plot = el("plot"),
    tip = el("tip");
  let index = -1;
  function hide() {
    marker.setAttribute("opacity", 0);
    tip.hidden = true;
    index = -1;
  }
  function show(i) {
    index = Math.max(0, Math.min(9, i));
    marker.setAttribute("x1", x(index));
    marker.setAttribute("x2", x(index));
    marker.setAttribute("opacity", 1);
    tip.hidden = false;
    tip.replaceChildren();
    add(
      tip,
      "b",
      tr("Round ", "第 ") + (index + 1) + tr("", " 轮") + " · " + unit,
    );
    series.forEach((v, j) => {
      const row = add(tip, "div", "", "row");
      add(row, "span", batchName([1, 4, 8][j]), "label c" + j);
      add(row, "span", fmt(v[index], metric === "memory" ? 0 : 2));
    });
    tip.style.left =
      Math.max(
        0,
        Math.min(
          w - tip.offsetWidth,
          x(index) + (index < 5 ? 10 : -tip.offsetWidth - 10),
        ),
      ) + "px";
  }
  plot.onpointermove = plot.onpointerdown = (e) =>
    show(
      Math.round(
        ((e.clientX - plot.getBoundingClientRect().left - left) * 9) /
          (right - left),
      ),
    );
  plot.onpointerleave = plot.onblur = hide;
  plot.onkeydown = (e) => {
    if (e.key === "Escape") hide();
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      show(index + (e.key === "ArrowLeft" ? -1 : 1));
    }
  };
}
function render() {
  const run = current(),
    m = run.meta,
    demo = demos.includes(run);
  const data = stats(run.rows, hourly()),
    ratio = data[2].speed / data[0].speed,
    latency = data[2].p50 - data[0].p50;
  const group = runs
    .filter((r) => r.meta.gpu === m.gpu && r.meta.model === m.model)
    .sort((a, b) => a.meta.session - b.meta.session);
  const paired = pairedMedian(runs, run);
  el("ratio").textContent = fmt(ratio) + "×";
  el("delta").textContent = (latency > 0 ? "+" : "") + fmt(latency, 0);
  add(el("delta"), "em", " ms");
  el("paired").textContent = paired === null ? "—" : fmt(paired) + "×";
  el("replicas").textContent = tr(
    group.length + " of 3 matched sessions",
    "已匹配 " + group.length + " / 3 次会话",
  );
  el("status").textContent = demo
    ? tr("Synthetic demo", "模拟演示")
    : tr("Local import", "本地数据");
  const seconds = [1, 4, 8].map((b) =>
    run.rows.filter((r) => r.batch === b).map((r) => r.seconds),
  );
  spark(
    0,
    seconds[0].map((v, i) => (8 * v) / seconds[2][i]),
    tr("Throughput ratios by round", "每轮吞吐量倍率"),
  );
  spark(
    1,
    seconds[2].map((v, i) => v - seconds[0][i]),
    tr("Latency differences by round", "每轮延迟差值"),
  );
  spark(
    2,
    [1, 2, 3].map((k) => {
      const r = group.find((g) => g.meta.session === k);
      if (!r) return 0;
      const s = stats(r.rows);
      return s[2].speed / s[0].speed;
    }),
    tr("Throughput ratio by session", "各次会话的吞吐量倍率"),
  );
  const series = [1, 4, 8].map((b) =>
    run.rows
      .filter((r) => r.batch === b)
      .map((r) =>
        metric === "speed"
          ? r.output_tokens / r.seconds
          : metric === "p50"
            ? r.seconds * 1000
            : r.used_mib,
      ),
  );
  const [title, unit] = {
    speed: [tr("Throughput", "每轮吞吐量"), "tokens/s"],
    p50: [tr("Batch latency", "每轮批次延迟"), "ms"],
    memory: [tr("Device memory", "每轮显存采样"), "MiB"],
  }[metric];
  el("chartTitle").textContent = title;
  el("units").textContent = unit + tr("  /  10 rounds", "  /  10 轮");
  el("graph").setAttribute("aria-label", title + " · " + unit);
  active = { series, unit };
  for (const id of ["prices", "key", "data"]) el(id).replaceChildren();
  data.forEach((s, i) => {
    add(el("key"), "span", batchName(s.batch), "label c" + i);
    const entry = add(el("prices"), "div", "", "c" + i),
      price = add(entry, "div", "", "row");
    add(price, "span", batchName(s.batch), "label");
    add(price, "span", "", "value");
    add(add(entry, "div", "", "track"), "div", "", "fill");
    const row = add(el("data"), "tr");
    add(add(row, "td"), "span", batchName(s.batch), "label c" + i);
    for (const value of [
      10,
      fmt(s.speed),
      fmt(s.p50),
      fmt(s.p95),
      fmt(s.memory, 0),
    ])
      add(row, "td", value);
  });
  chart();
  el("message").textContent =
    metric === "memory"
      ? tr(
          "Post-batch samples include device reservations. Peak usage may be higher.",
          "图中为每轮结束时的显存采样，包含预留空间，实际峰值可能更高。",
        )
      : tr(
          "Batch 8 delivers " +
            fmt(ratio) +
            "× the throughput of batch 1. Median batch time changes from " +
            fmt(data[0].p50 / 1000) +
            " s to " +
            fmt(data[2].p50 / 1000) +
            " s.",
          "批量 8 的吞吐量为批量 1 的 " +
            fmt(ratio) +
            " 倍，整批延迟中位数从 " +
            fmt(data[0].p50 / 1000) +
            " 秒变为 " +
            fmt(data[2].p50 / 1000) +
            " 秒。",
        );
  updatePrices();
  el("meta").textContent = demo
    ? tr(
        "Illustrative data generated locally. No GPU was used.",
        "本机生成的模拟示例，未使用 GPU。",
      )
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
function updatePrices() {
  const run = current(),
    rate = hourly(),
    data = stats(run.rows, rate);
  el("disclaimer").textContent =
    (rate === null
      ? tr("Enter a positive GPU rate. ", "请填写正数时价。")
      : demos.includes(run)
        ? tr("Illustrative pricing. ", "单价仅作演示。")
        : "") +
    tr(
      "Warm inference only. Excludes setup, CPU and storage.",
      "仅计算预热后的推理成本，不含启动、CPU 和存储。",
    );
  data.forEach((s, i) => {
    const node = el("prices").children[i];
    node.querySelector(".value").textContent =
      s.cost === null ? "—" : "$" + fmt(s.cost, 3);
    node.querySelector(".fill").style.width =
      s.cost === null
        ? "0%"
        : (100 * s.cost) / Math.max(...data.map((d) => d.cost)) + "%";
  });
}
function options() {
  const old = el("runs").selectedIndex;
  el("runs").replaceChildren();
  runs.forEach(({ meta: m }, i) => {
    const name =
      runs === demos
        ? tr("Simulated GPU  /  Example model", "模拟 GPU  /  示例模型")
        : m.gpu + "  /  " + m.model;
    add(
      el("runs"),
      "option",
      name + "  /  " + tr("Session ", "会话 ") + m.session,
    ).value = i;
  });
  el("runs").selectedIndex = Math.max(0, Math.min(old, runs.length - 1));
}
function load(next) {
  runs = next;
  options();
  el("runs").selectedIndex = 0;
  const demo = runs === demos;
  el("rate").value = demo ? "2.00" : "";
  el("reset").hidden = demo;
  el("status").className = demo ? "" : "real";
  el("error").hidden = true;
  render();
}
el("language").onclick = () => {
  zh = !zh;
  document.documentElement.lang = zh ? "zh-CN" : "en";
  document.title = tr(
    "AgentBench GPU · Inference Explorer",
    "AgentBench GPU · 推理性能分析",
  );
  el("runs").setAttribute("aria-label", tr("Choose session", "选择会话"));
  el("plot").setAttribute(
    "aria-label",
    tr(
      "Use the arrow keys to inspect each round",
      "使用左右方向键逐轮查看数据",
    ),
  );
  el("rate").setAttribute(
    "aria-label",
    tr("GPU hourly rate in USD", "GPU 单价，美元每小时"),
  );
  document.querySelectorAll("[data-zh]").forEach((e) => {
    e.dataset.en ??= e.textContent;
    e.textContent = zh ? e.dataset.zh : e.dataset.en;
  });
  options();
  render();
  drawWave();
};
window.addEventListener("resize", () => {
  drawWave();
  chart();
});
new ResizeObserver(() => {
  if (active) chart();
}).observe(el("plot"));
drawWave();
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
    if (zh) {
      const messages = [
        ["Duplicate", "会话重复，请为每次测试只选择一个文件。"],
        ["Hardware", "同组实验的硬件或软件配置不同，请分开导入。"],
        ["Select up", "最多选择 100 个 JSON 文件，每个文件不超过 512 KiB。"],
        ["Expected", "需要完整的协议 1 数据，包含 30 个批次。"],
        ["Missing", "缺少有效的硬件、模型版本或运行环境信息。"],
        ["Invalid measurement", "测试顺序或数值异常，请检查数据。"],
      ];
      const reason = messages.find(([key]) => err.message.startsWith(key));
      el("error").textContent =
        "未导入。" +
        (reason ? reason[1] : "请检查 JSON 文件格式。") +
        "已保留原来的数据。";
    }
    el("error").hidden = false;
  }
};
el("runs").onchange = () => {
  el("rate").value = "";
  render();
};
el("rate").oninput = updatePrices;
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

if (
  location.hash === "#zh" ||
  (location.hash !== "#en" && navigator.language.startsWith("zh"))
)
  el("language").click();
