/* EviBound demo charts: small SVG charts for the results tab.
 *
 * Every chart is drawn from numbers the page read out of the repository's result records; nothing here
 * computes a statistic. Conventions: one axis per chart, marks carry the series colour and text stays in
 * the text inks, two series always come with a legend, every value is also in the table under the chart,
 * and a hover or keyboard focus on a mark shows its numbers.
 *
 * API (window.EviCharts): bars(spec), forest(spec), lines(spec) -> HTML string; wire(container) attaches tooltips.
 */
(function (root) {
  "use strict";
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const SERIES = ["var(--viz-1)", "var(--viz-2)"];
  const tip = (lines) => esc(JSON.stringify(lines));
  const fmt = (v, digits) => (Math.round(v * 10 ** (digits == null ? 1 : digits)) / 10 ** (digits == null ? 1 : digits)).toFixed(digits == null ? 1 : digits);
  const signed = (v) => (v > 0 ? "+" : v < 0 ? "−" : "") + fmt(Math.abs(v));
  /* Round tick values that cover [lo, hi]. */
  function ticks(lo, hi, want) {
    const span = hi - lo || 1, raw = span / (want || 5);
    const mag = 10 ** Math.floor(Math.log10(raw)), norm = raw / mag;
    const step = (norm >= 5 ? 10 : norm >= 2 ? 5 : norm >= 1 ? 2 : 1) * mag;
    const out = [];
    for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
    return out;
  }
  function table(spec) {
    if (!spec || !spec.rows || !spec.rows.length) return "";
    return `<details class="viz-table"><summary>${esc(spec.summary || "Table")}</summary><div class="table-wrap"><table><thead><tr>${spec.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>
      <tbody>${spec.rows.map((r) => `<tr>${r.map((c, i) => `<td class="${i ? "num" : ""}">${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div></details>`;
  }
  const legend = (items) => (items && items.length > 1
    ? `<div class="viz-legend">${items.map((it, i) => `<span><i class="${it.shape || "dot"}" style="--c:${it.color || SERIES[i]}"></i>${esc(it.name)}</span>`).join("")}</div>` : "");
  const frame = (spec, body) => `<figure class="viz"><figcaption><b>${esc(spec.title)}</b>${spec.subtitle ? `<span>${esc(spec.subtitle)}</span>` : ""}</figcaption>${legend(spec.legend)}${body}${table(spec.table)}</figure>`;

  /* Horizontal bars, one series. rows: [{label, sub, value, shown, tip:[...], gapBefore}], max, axisLabel. */
  function bars(spec) {
    const rows = spec.rows, left = spec.left || 150, right = 64, top = 8, rowH = 28, gap = 14, Wd = 520;
    const offsets = [];
    let y = top;
    for (const r of rows) { if (r.gapBefore) y += gap; offsets.push(y); y += rowH; }
    const H = y + 26, plotW = Wd - left - right;
    const max = spec.max || Math.max(...rows.map((r) => r.value)) * 1.1;
    const x = (v) => left + (v / max) * plotW;
    const tk = ticks(0, max, 4);
    const body = `<svg class="chart" viewBox="0 0 ${Wd} ${H}" style="max-width:${Math.round(Wd * 1.2)}px" role="img" aria-label="${esc(spec.title)}">
      ${tk.map((t) => `<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="${top}" y2="${H - 24}"/><text class="tick" x="${x(t)}" y="${H - 8}" text-anchor="middle">${t}${esc(spec.unit || "")}</text>`).join("")}
      ${rows.map((r, i) => {
        const w = Math.max(1, x(r.value) - left), by = offsets[i] + 6, bh = 14;
        // square at the baseline, 4px rounded at the data end
        const d = `M${left} ${by} h${Math.max(0, w - 4)} a4 4 0 0 1 4 4 v${bh - 8} a4 4 0 0 1 -4 4 h${-Math.max(0, w - 4)} z`;
        return `<g class="mark ${r.dim ? "dim" : ""}" tabindex="0" data-tip="${tip(r.tip || [r.label, r.shown])}">
          <rect class="hit" x="0" y="${offsets[i]}" width="${Wd}" height="${rowH}"/>
          <text class="lbl" x="${left - 10}" y="${by + 11}" text-anchor="end">${esc(r.label)}</text>
          ${r.sub ? `<text class="code" x="8" y="${by + 11}">${esc(r.sub)}</text>` : ""}
          <path class="bar" d="${d}" style="fill:${r.color || spec.color || SERIES[0]}"/>
          <text class="val" x="${x(r.value) + 6}" y="${by + 11}">${esc(r.shown)}</text></g>`;
      }).join("")}
    </svg>`;
    return frame(spec, body);
  }

  /* Estimates with intervals on one shared axis. rows: [{label, sub, note, series:[{est, lo, hi, tip:[...]}|null]}],
     marks: [{value, label}] vertical reference lines, range: [lo, hi]. */
  function forest(spec) {
    const rows = spec.rows, left = spec.left || 330, right = 128, top = 22, rowH = 30, Wd = 900;
    const H = top + rows.length * rowH + 30, plotW = Wd - left - right;
    const all = rows.flatMap((r) => r.series.filter(Boolean).flatMap((s) => [s.lo, s.hi]));
    const lo = spec.range ? spec.range[0] : Math.min(0, ...all), hi = spec.range ? spec.range[1] : Math.max(0, ...all);
    const x = (v) => left + ((v - lo) / (hi - lo)) * plotW;
    const tk = ticks(lo, hi, 6);
    const n = Math.max(...rows.map((r) => r.series.length));
    const body = `<svg class="chart" viewBox="0 0 ${Wd} ${H}" style="max-width:${Math.round(Wd * 1.12)}px" role="img" aria-label="${esc(spec.title)}">
      ${tk.map((t) => `<line class="grid" x1="${x(t)}" x2="${x(t)}" y1="${top - 6}" y2="${H - 26}"/><text class="tick" x="${x(t)}" y="${H - 10}" text-anchor="middle">${t > 0 ? "+" : ""}${t}</text>`).join("")}
      ${(spec.marks || []).map((m) => `<line class="${m.value === 0 ? "zero" : "refline"}" x1="${x(m.value)}" x2="${x(m.value)}" y1="${top - 6}" y2="${H - 26}"/>${m.label ? `<text class="tick" x="${x(m.value)}" y="${top - 10}" text-anchor="middle">${esc(m.label)}</text>` : ""}`).join("")}
      <text class="tick" x="${Wd - right + 8}" y="${top - 10}">${esc(spec.valueHead || "")}</text>
      ${rows.map((r, i) => {
        const cy = top + i * rowH + rowH / 2;
        const marks = r.series.map((s, k) => {
          if (!s) return "";
          const yy = cy + (n > 1 ? (k - (n - 1) / 2) * 9 : 0), c = SERIES[k];
          return `<g class="mark" tabindex="0" data-tip="${tip(s.tip || [r.label])}"><rect class="hit" x="${Math.min(x(s.lo), x(s.est) - 12)}" y="${yy - 7}" width="${Math.max(24, x(s.hi) - x(s.lo))}" height="14"/>
            <line class="ci" x1="${x(s.lo)}" x2="${x(s.hi)}" y1="${yy}" y2="${yy}" style="stroke:${c}"/>
            <circle class="pt" cx="${x(s.est)}" cy="${yy}" r="4.5" style="fill:${c}"/></g>`;
        }).join("");
        const first = r.series[0];
        return `${i % 2 ? "" : `<rect class="band" x="0" y="${cy - rowH / 2}" width="${Wd}" height="${rowH}"/>`}
          <text class="code" x="10" y="${cy + 4}">${esc(r.sub || "")}</text>
          <text class="lbl" x="${left - 10}" y="${cy + 4}" text-anchor="end">${esc(r.label)}</text>${marks}
          ${first ? `<text class="val" x="${Wd - right + 8}" y="${cy + 4}">${signed(first.est)} <tspan class="tick">[${signed(first.lo)}, ${signed(first.hi)}]</tspan></text>` : ""}`;
      }).join("")}
      <text class="tick" x="${left + plotW / 2}" y="${H}" text-anchor="middle" dy="-0.2em"></text>
    </svg>`;
    return frame(spec, body);
  }

  /* Small multiples that share one y axis. panels: [{title, series:[[{x, est, lo, hi, tip}]]}], xTicks: [{value,label}], range. */
  function lines(spec) {
    const Wp = 250, Hp = 210, left = 40, right = 14, top = 30, bottom = 32;
    const [lo, hi] = spec.range;
    const xs = spec.xTicks.map((t) => t.value), x0 = Math.min(...xs), x1 = Math.max(...xs);
    const x = (v) => left + 16 + ((v - x0) / (x1 - x0)) * (Wp - left - right - 32);
    const y = (v) => top + (1 - (v - lo) / (hi - lo)) * (Hp - top - bottom);
    const tk = ticks(lo, hi, 5);
    const panel = (p) => `<svg class="chart" viewBox="0 0 ${Wp} ${Hp}" style="max-width:${Math.round(Wp * 1.3)}px" role="img" aria-label="${esc(p.title)}">
      <text class="lbl" x="${left}" y="14">${esc(p.title)}</text>
      ${tk.map((t) => `<line class="${t === 0 ? "zero" : "grid"}" x1="${left}" x2="${Wp - right}" y1="${y(t)}" y2="${y(t)}"/><text class="tick" x="${left - 6}" y="${y(t) + 4}" text-anchor="end">${t > 0 ? "+" : ""}${t}</text>`).join("")}
      ${spec.xTicks.map((t) => `<text class="tick" x="${x(t.value)}" y="${Hp - 12}" text-anchor="middle">${esc(t.label)}</text>`).join("")}
      ${p.series.map((pts, k) => {
        const c = SERIES[k], dx = (k - (p.series.length - 1) / 2) * 5;
        return `<polyline class="line" points="${pts.map((q) => `${x(q.x) + dx},${y(q.est)}`).join(" ")}" style="stroke:${c}"/>
          ${pts.map((q) => `<g class="mark" tabindex="0" data-tip="${tip(q.tip || [])}"><rect class="hit" x="${x(q.x) + dx - 12}" y="${y(q.hi) - 4}" width="24" height="${Math.max(24, y(q.lo) - y(q.hi) + 8)}"/>
            <line class="ci" x1="${x(q.x) + dx}" x2="${x(q.x) + dx}" y1="${y(q.lo)}" y2="${y(q.hi)}" style="stroke:${c}"/>
            <circle class="pt" cx="${x(q.x) + dx}" cy="${y(q.est)}" r="4.5" style="fill:${c}"/></g>`).join("")}`;
      }).join("")}
    </svg>`;
    return frame(spec, `<div class="viz-multiples">${spec.panels.map(panel).join("")}</div>${spec.axisNote ? `<p class="viz-note">${esc(spec.axisNote)}</p>` : ""}`);
  }

  /* One tooltip for every chart inside the container; the same content on hover and on keyboard focus. */
  function wire(container) {
    const box = document.getElementById("vizTip");
    if (!box || !container) return;
    const show = (mark, px, py) => {
      let rows;
      try { rows = JSON.parse(mark.getAttribute("data-tip")); } catch (e) { return; }
      box.textContent = "";
      rows.forEach((line, i) => { const el = document.createElement(i === 0 ? "b" : "span"); el.textContent = line; box.appendChild(el); });
      box.hidden = false;
      const w = box.offsetWidth, h = box.offsetHeight;
      box.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, px + 14)) + "px";
      box.style.top = Math.max(8, py - h - 12 < 8 ? py + 18 : py - h - 12) + "px";
    };
    const hide = () => { box.hidden = true; };
    container.querySelectorAll(".mark[data-tip]").forEach((mark) => {
      mark.addEventListener("pointermove", (e) => show(mark, e.clientX, e.clientY));
      mark.addEventListener("pointerleave", hide);
      mark.addEventListener("focus", () => { const r = mark.getBoundingClientRect(); show(mark, r.left + r.width / 2, r.top); });
      mark.addEventListener("blur", hide);
    });
  }

  root.EviCharts = { bars, forest, lines, wire, signed, fmt };
})(window);
