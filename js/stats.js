// Renders the stats dialog: summary tiles, WPM trend chart, recent list.

function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

export function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" }) +
    " · " +
    d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export function drawWpmChart(canvas, results) {
  const data = results.slice(-30);
  if (!data.length) return;

  const rect = canvas.getBoundingClientRect();
  const width = Math.max(260, rect.width || canvas.parentElement?.clientWidth || 560);
  const height = 200;
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const accent = cssVar("--accent") || "#8b7bff";
  const border = cssVar("--border") || "#232a3a";
  const muted = cssVar("--muted") || "#6c7486";

  const pad = { l: 34, r: 12, t: 16, b: 22 };
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;

  const maxWpm = Math.max(10, ...data.map((r) => r.wpm));
  const rawMax = maxWpm * 1.15;
  const step = Math.max(10, Math.ceil(rawMax / 40) * 10);
  const yMax = Math.max(step, Math.ceil(rawMax / step) * step);

  const x = (i) => pad.l + (data.length === 1 ? plotW / 2 : (i / (data.length - 1)) * plotW);
  const y = (v) => pad.t + plotH - (v / yMax) * plotH;

  // horizontal grid + labels
  ctx.font = "10px ui-monospace, monospace";
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (let i = 0; i <= 4; i++) {
    const value = (yMax / 4) * i;
    const gy = y(value);
    ctx.strokeStyle = border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.l, gy);
    ctx.lineTo(width - pad.r, gy);
    ctx.stroke();

    ctx.fillStyle = muted;
    ctx.fillText(String(Math.round(value)), pad.l - 8, gy);
  }

  // filled area
  const gradient = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
  gradient.addColorStop(0, hexToRgba(accent, 0.28));
  gradient.addColorStop(1, hexToRgba(accent, 0));

  ctx.beginPath();
  data.forEach((r, i) => {
    const px = x(i);
    const py = y(r.wpm);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.lineTo(x(data.length - 1), pad.t + plotH);
  ctx.lineTo(x(0), pad.t + plotH);
  ctx.closePath();
  ctx.fillStyle = gradient;
  ctx.fill();

  // line
  ctx.beginPath();
  data.forEach((r, i) => {
    const px = x(i);
    const py = y(r.wpm);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.stroke();

  // points
  data.forEach((r, i) => {
    ctx.beginPath();
    ctx.arc(x(i), y(r.wpm), data.length > 20 ? 2 : 3, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();
  });
}

function hexToRgba(color, alpha) {
  let hex = color.replace("#", "");
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  const num = parseInt(hex, 16);
  if (Number.isNaN(num)) return `rgba(139, 123, 255, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function buildStatsView(results, { summary, canvas, empty, list }) {
  const count = results.length;

  if (count) {
    const best = Math.max(...results.map((r) => r.wpm));
    const avgWpm = Math.round(results.reduce((a, r) => a + r.wpm, 0) / count);
    const avgAcc = (results.reduce((a, r) => a + r.accuracy, 0) / count).toFixed(1);

    summary.textContent = "";
    const tiles = [
      [String(count), count === 1 ? "test" : "tests"],
      [String(best), "best wpm"],
      [String(avgWpm), "avg wpm"],
      [`${avgAcc}%`, "avg accuracy"],
    ];
    for (const [value, label] of tiles) {
      const tile = document.createElement("div");
      tile.className = "sum";
      const v = document.createElement("span");
      v.className = "sum__v";
      v.textContent = value;
      const l = document.createElement("span");
      l.className = "sum__l";
      l.textContent = label;
      tile.append(v, l);
      summary.appendChild(tile);
    }
  } else {
    summary.textContent = "";
    const p = document.createElement("p");
    p.className = "muted";
    p.textContent = "No tests yet — finish a test to start tracking progress.";
    summary.appendChild(p);
  }

  empty.hidden = count > 0;
  canvas.hidden = count === 0;

  list.textContent = "";
  if (count) {
    const recent = [...results].reverse().slice(0, 12);
    for (const r of recent) {
      const row = document.createElement("div");
      row.className = "history__row";

      const date = document.createElement("span");
      date.className = "history__date";
      date.textContent = formatDate(r.timestamp);

      const wpm = document.createElement("span");
      wpm.className = "history__wpm";
      wpm.textContent = `${r.wpm} `;
      const unit = document.createElement("small");
      unit.textContent = "wpm";
      wpm.appendChild(unit);

      const acc = document.createElement("span");
      acc.className = "history__acc";
      acc.textContent = `${r.accuracy}%`;

      const dur = document.createElement("span");
      dur.className = "history__dur";
      dur.textContent = `${r.duration}s`;

      row.append(date, wpm, acc, dur);
      list.appendChild(row);
    }
  }
}
