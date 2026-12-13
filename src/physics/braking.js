import { G, DT, EPS, brake, timeline } from "./core.js";

// A cart hits a low bumper and stops; the crate on it keeps going (inertia),
// flies off the deck, lands and slides until friction stops it.
export const BR = {
  cartLen: 1.5,
  deckH: 0.55,
  crate: 0.6,
  run: 3.2, // how far the cart rolls before the bumper
  keep: 0.85, // share of speed left after the crate lands
};

export const SURFACES = {
  ice: 0.05,
  asphalt: 0.6,
  sand: 0.9,
};

export function analyze(p) {
  const mu = SURFACES[p.surface] ?? p.mu;
  const tFly = Math.sqrt((2 * BR.deckH) / G);
  const fly = p.v * tFly;
  const vLand = p.v * BR.keep;
  const slide = (vLand * vLand) / (2 * mu * G);
  const stopX = fly + slide;
  const lo = p.Xt - p.tol;
  const hi = p.Xt + p.tol;
  let outcome = "success";
  if (stopX < lo - EPS) outcome = "short";
  else if (stopX > hi + EPS) outcome = "far";
  return { mu, tFly, fly, vLand, slide, stopX, lo, hi, outcome, aBrake: mu * G };
}

// Speeds that land the crate exactly at x (stopX grows with v, so bisection is enough).
export function speedFor(p, x) {
  let a = 0;
  let b = 40;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (analyze({ ...p, v: m }).stopX < x) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export function simulate(p) {
  const an = analyze(p);
  const half = BR.crate / 2;
  const s = {
    t: 0,
    cartX: -BR.run, // cart front
    cartV: p.v,
    crateX: -BR.run - half - 0.08, // crate center
    crateY: BR.deckH, // crate bottom
    crateV: p.v,
    crateVy: 0,
    rot: 0,
    mode: "ride",
    shake: 0,
  };
  const frames = [{ ...s }];
  const events = [];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  let rest = 0;

  for (let i = 0; i < 240 * 30; i++) {
    s.t += DT;
    if (s.cartV > 0) {
      s.cartX += s.cartV * DT;
      if (s.cartX >= 0) {
        s.cartX = 0;
        s.cartV = 0;
        s.shake = 0.7;
        emit("bump", { v: p.v });
      }
    }
    s.shake = Math.max(0, s.shake - DT * 2);

    if (s.mode === "ride") {
      s.crateX += s.crateV * DT;
      // the deck ends at the bumper: once the crate's middle is past it, it falls
      if (s.cartV === 0 && s.crateX >= 0) {
        s.mode = "fly";
        emit("launch");
      }
    } else if (s.mode === "fly") {
      s.crateX += s.crateV * DT;
      s.crateVy -= G * DT;
      s.crateY += s.crateVy * DT;
      s.rot -= 1.2 * DT;
      if (s.crateY <= 0) {
        s.crateY = 0;
        s.crateVy = 0;
        s.crateV *= BR.keep;
        s.mode = "slide";
        s.shake = 0.35;
        emit("land", { x: s.crateX });
      }
    } else if (s.mode === "slide") {
      const st = brake(s.crateV, an.mu * G, DT);
      s.crateV = st.v;
      s.crateX += st.dx;
      s.rot += (0 - s.rot) * Math.min(1, DT * 12);
      if (s.crateV <= 0) {
        s.mode = "rest";
        s.rot = 0;
        emit("stop", { x: s.crateX });
      }
    }
    frames.push({ ...s });
    rest = s.mode === "rest" ? rest + DT : 0;
    if (rest > 0.8) break;
  }
  emit("end", { outcome: an.outcome });
  const tl = timeline(frames, events, an.outcome);
  const land = events.find((e) => e.type === "land");
  const stop = events.find((e) => e.type === "stop");
  // overshoot: slow down as the crate passes the far flag, not at the end of a long slide
  const past = an.outcome === "far" ? frames.find((f) => f.crateX >= p.Xt + p.tol) : null;
  tl.keyTime = past ? past.t : stop ? stop.t : tl.end;
  // stop-frame shortly after landing, while friction is braking the crate
  tl.freezeAt = land ? Math.min(land.t + 0.25, stop ? stop.t - 0.05 : tl.end) : null;
  tl.analysis = an;
  return tl;
}
