import rough from "roughjs";

export const INK = "#34313d";
export const COLORS = {
  ink: INK,
  soft: "#5b5766",
  force: "#b0344f",
  vel: "#3556a8",
  acc: "#3a7137",
  gold: "#e9b949",
  paper: "#f6f0df",
  brick: "#c4694f",
};
const BOIL_FPS = 7;
const VARIANTS = 3;

// Hand-drawn canvas renderer. World units are meters, y points up.
export function createPencil(canvas) {
  let ctx = canvas.getContext("2d");
  let rc = rough.canvas(canvas);
  const gen = rc.generator;
  const cache = new Map();
  const view = {
    w: 1,
    h: 1,
    dpr: 1,
    scale: 50,
    cx: 0,
    cy: 0,
    zoom: 1,
    shakeX: 0,
    shakeY: 0,
  };
  let boil = 0;

  function resize(w, h, dpr = Math.min(2, devicePixelRatio || 1)) {
    Object.assign(view, { w, h, dpr });
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    cache.clear();
  }

  // Fit a world rectangle [x0..x1] x [y0..y1] into the canvas.
  function fit(x0, x1, y0, y1, pad = { l: 0, r: 0, t: 0, b: 0 }) {
    const aw = view.w - pad.l - pad.r;
    const ah = view.h - pad.t - pad.b;
    const scale = Math.min(aw / (x1 - x0), ah / (y1 - y0));
    if (Math.abs(scale - view.scale) > 0.01) cache.clear();
    view.scale = scale;
    view.cx = (x0 + x1) / 2 - (pad.l - pad.r) / 2 / scale;
    view.cy = (y0 + y1) / 2 + (pad.t - pad.b) / 2 / scale;
  }

  const px = () => view.scale * view.zoom;
  const sx = (x) => (x - view.cx) * px() + view.w / 2 + view.shakeX;
  const sy = (y) => view.h / 2 - (y - view.cy) * px() + view.shakeY;
  const toWorld = (X, Y) => ({
    x: (X - view.w / 2) / px() + view.cx,
    y: (view.h / 2 - Y) / px() + view.cy,
  });

  function begin(time) {
    boil = Math.floor(time * BOIL_FPS) % VARIANTS;
    ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    ctx.clearRect(0, 0, view.w, view.h);
  }

  // Shapes are generated once per variant in local pixels and then moved with the transform,
  // which keeps the wobble steady while the object travels.
  function shape(key, build, { still = false } = {}) {
    const v = still ? 0 : boil;
    const k = `${key}|${v}`;
    let d = cache.get(k);
    if (!d) {
      d = build(gen, 1 + v * 17 + hash(key), view.scale);
      cache.set(k, d);
    }
    return d;
  }

  function put(key, build, x, y, rot = 0, opts = {}) {
    const list = shape(key, build, opts);
    ctx.save();
    ctx.translate(sx(x), sy(y));
    if (view.zoom !== 1) ctx.scale(view.zoom, view.zoom);
    if (rot) ctx.rotate(-rot);
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    for (const d of list) rc.draw(d);
    ctx.restore();
  }

  function text(
    str,
    x,
    y,
    { size = 22, color = INK, align = "center", font = "Caveat", weight = 700 } = {},
  ) {
    ctx.save();
    // labels shrink a little on tiny scenes so they don't pile on top of each other
    const k = Math.min(1, Math.max(0.6, px() / 45));
    ctx.font = `${weight} ${Math.round(size * k)}px "${font}", cursive`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillText(str, sx(x), sy(y));
    ctx.restore();
  }

  // Force/velocity arrow, length in meters; drawn fresh because it changes every frame.
  function arrow(x, y, dx, dy, color, width = 3) {
    const len = Math.hypot(dx, dy);
    if (len * px() < 6) return;
    const X0 = sx(x);
    const Y0 = sy(y);
    const X1 = sx(x + dx);
    const Y1 = sy(y + dy);
    const ang = Math.atan2(Y1 - Y0, X1 - X0);
    const head = Math.min(16, 0.4 * len * px());
    const o = { stroke: color, strokeWidth: width, roughness: 0.9, seed: 3 + boil * 5 };
    rc.line(X0, Y0, X1, Y1, o);
    rc.line(
      X1,
      Y1,
      X1 - head * Math.cos(ang - 0.45),
      Y1 - head * Math.sin(ang - 0.45),
      o,
    );
    rc.line(
      X1,
      Y1,
      X1 - head * Math.cos(ang + 0.45),
      Y1 - head * Math.sin(ang + 0.45),
      o,
    );
  }

  function dashed(points, color, width = 2, dash = [9, 8]) {
    if (points.length < 2) return;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.lineCap = "round";
    ctx.beginPath();
    points.forEach(([x, y], i) =>
      i ? ctx.lineTo(sx(x), sy(y)) : ctx.moveTo(sx(x), sy(y)),
    );
    ctx.stroke();
    ctx.restore();
  }

  // Scenery that doesn't move is drawn once per wobble variant into its own canvas
  // and then copied each frame; while the camera zooms it is drawn directly.
  const layers = new Map();
  // a font that arrives later (e.g. Kazakh letters) must not stay baked in as a fallback
  document.fonts?.addEventListener?.("loadingdone", () => layers.clear());
  function layer(key, draw) {
    if (view.zoom !== 1 || view.shakeX || view.shakeY) return draw();
    const sig = [view.w, view.h, view.dpr, view.scale, view.cx, view.cy].join("|");
    const id = `${key}|${boil}`;
    let l = layers.get(id);
    if (!l || l.sig !== sig) {
      const c = l?.canvas ?? document.createElement("canvas");
      c.width = canvas.width;
      c.height = canvas.height;
      const keep = [ctx, rc];
      ctx = c.getContext("2d");
      rc = rough.canvas(c);
      ctx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
      ctx.clearRect(0, 0, view.w, view.h);
      draw();
      [ctx, rc] = keep;
      l = { canvas: c, sig };
      layers.set(id, l);
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(l.canvas, 0, 0);
    ctx.restore();
  }

  function vignette(strength) {
    if (strength <= 0) return;
    const g = ctx.createRadialGradient(
      view.w / 2,
      view.h / 2,
      Math.min(view.w, view.h) * 0.3,
      view.w / 2,
      view.h / 2,
      Math.max(view.w, view.h) * 0.75,
    );
    g.addColorStop(0, "rgba(52,49,61,0)");
    g.addColorStop(1, `rgba(52,49,61,${0.35 * strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, view.w, view.h);
  }

  return {
    get ctx() {
      return ctx;
    },
    get rc() {
      return rc;
    },
    gen,
    view,
    resize,
    fit,
    begin,
    shape,
    put,
    text,
    arrow,
    dashed,
    layer,
    vignette,
    sx,
    sy,
    toWorld,
    px,
  };
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h) % 1000;
}

// Common rough options.
export const pen = (seed, extra = {}) => ({
  seed,
  stroke: INK,
  strokeWidth: 2.2,
  roughness: 1.2,
  bowing: 1,
  ...extra,
});
export const hatch = (color, extra = {}) => ({
  fill: color,
  fillStyle: "hachure",
  hachureGap: 6,
  hachureAngle: -50,
  fillWeight: 1.2,
  ...extra,
});
