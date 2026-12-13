import rough from "roughjs";

const INK = "#34313d";

// Small hand-drawn chart in the margin. draw(spec) takes the level's graph():
// { x, y, xMax, yMin, yMax, series: [{ pts: [[x, y]], color, dash, label }], bars }
export function createGraph(canvas) {
  const ctx = canvas.getContext("2d");
  let w = 0;
  let h = 0;
  let axes = null;

  function resize() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    if (!r.width || !r.height) return false;
    if (Math.round(r.width) === w && Math.round(r.height) === h) return true;
    w = Math.round(r.width);
    h = Math.round(r.height);
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const gen = rough.generator();
    const o = { stroke: INK, strokeWidth: 1.4, roughness: 0.9, seed: 5 };
    axes = [
      gen.line(22, h - 14, w - 6, h - 14, o),
      gen.line(22, h - 14, 22, 4, { ...o, seed: 6 }),
      gen.line(w - 6, h - 14, w - 13, h - 18, o),
      gen.line(w - 6, h - 14, w - 13, h - 10, o),
      gen.line(22, 4, 18, 11, o),
      gen.line(22, 4, 26, 11, o),
    ];
    return true;
  }

  function draw(spec) {
    if (!spec || !resize()) return;
    ctx.clearRect(0, 0, w, h);
    const rc = rough.canvas(canvas);
    axes.forEach((d) => rc.draw(d));
    ctx.font = `700 13px Caveat, cursive`;
    ctx.fillStyle = INK;
    ctx.textAlign = "right";
    ctx.fillText(spec.x ?? "t", w - 6, h - 2);
    ctx.textAlign = "left";
    ctx.fillText(spec.y ?? "", 28, 12);

    const yMin = spec.yMin ?? 0;
    const X = (x) => 22 + (x / (spec.xMax || 1)) * (w - 34);
    const Y = (y) => h - 14 - ((y - yMin) / ((spec.yMax || 1) - yMin)) * (h - 24);
    if (yMin < 0) {
      ctx.strokeStyle = "rgba(52,49,61,.35)";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(22, Y(0));
      ctx.lineTo(w - 8, Y(0));
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (const b of spec.bars ?? []) {
      const x0 = X(b.x0);
      const x1 = X(b.x1);
      const y0 = Y(b.y0 ?? 0);
      const y1 = Y(b.y1);
      rc.rectangle(
        Math.min(x0, x1),
        Math.min(y0, y1),
        Math.abs(x1 - x0),
        Math.abs(y1 - y0),
        {
          stroke: b.color,
          fill: b.color,
          fillStyle: "hachure",
          hachureGap: 3.5,
          strokeWidth: 1.4,
          seed: 9,
        },
      );
      if (b.label) label(b.label, (x0 + x1) / 2, Math.min(y0, y1) - 4, b.color, "center");
    }

    for (const s of spec.series ?? []) {
      if (!s.pts || s.pts.length < 2) continue;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = s.dash ? 1.8 : 2.4;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.setLineDash(s.dash ? [2, 6] : []);
      ctx.beginPath();
      s.pts.forEach(([x, y], i) => {
        // a hint of hand wobble, stable from frame to frame
        const j = s.dash ? 0 : Math.sin(i * 12.9898) * 0.6;
        const px = X(x);
        const py = Y(y) + j;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      });
      ctx.stroke();
      ctx.setLineDash([]);
      if (s.label) {
        const [lx, ly] = s.pts[s.pts.length - 1];
        label(s.label, Math.min(X(lx), w - 8), Math.max(12, Y(ly) - 5), s.color, "right");
      }
      if (s.dot) {
        const [dx, dy] = s.pts[s.pts.length - 1];
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(X(dx), Y(dy), 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function label(text, x, y, color, align) {
    ctx.font = `700 13px Caveat, cursive`;
    ctx.textAlign = align;
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fffdf7";
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  return { draw, invalidate: () => (w = 0) };
}

// Samples a timeline into graph points: f(state) -> y, up to time `until`.
export function sample(run, f, until = Infinity, step = 1 / 30) {
  if (!run) return [];
  const end = Math.min(run.end, until);
  const pts = [];
  for (let t = 0; t < end; t += step) pts.push([t, f(run.at(t))]);
  pts.push([end, f(run.at(end))]);
  return pts;
}
