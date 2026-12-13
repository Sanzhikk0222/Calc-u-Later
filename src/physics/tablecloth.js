import { G, DT, EPS, brake, timeline } from "./core.js";

// A tablecloth is yanked from under a glass. While the cloth slides beneath it, kinetic
// friction drags the glass along with a = μg; after that the glass slides on the bare
// table until it stops. A slow pull lets static friction hold on, and the glass rides away.
export const TC = {
  tableH: 0.75,
  left: -1.05, // table ends
  edge: 0.6,
  under: 0.5, // cloth under the glass, behind its centre
  hang: 0.5, // cloth hanging over the edge
  glassW: 0.15,
  glassH: 0.24,
  muTable: 0.4, // glass on bare wood
  pullAngle: -0.66, // direction the hanging part is pulled
};
TC.clothLen = TC.edge + TC.under + TC.hang;

export const FABRICS = {
  silk: { mu: 0.15, mus: 0.2 },
  cotton: { mu: 0.3, mus: 0.4 },
  burlap: { mu: 0.55, mus: 0.7 },
};

export function analyze(p) {
  const { mu, mus } = FABRICS[p.cloth] ?? FABRICS.cotton;
  const D = TC.under;
  const E = TC.edge;
  const A = (2 * D) / (p.tau * p.tau); // the cloth covers D in the yank time
  const aG = mu * G;
  const hold = mus * G;
  const stuck = A <= hold + EPS;
  let T;
  let v;
  let onCloth;
  let slide;
  let shift;
  if (stuck) {
    // the glass rides with the cloth until it reaches the edge
    T = Math.sqrt((2 * E) / A);
    v = A * T;
    onCloth = E;
    slide = 0;
    shift = Infinity;
  } else {
    // the cloth's back edge passes under the glass when ½(A − μg)T² = D
    T = Math.sqrt((2 * D) / (A - aG));
    v = aG * T;
    onCloth = 0.5 * aG * T * T;
    slide = (v * v) / (2 * TC.muTable * G);
    shift = onCloth + slide;
  }
  let outcome = "success";
  if (shift > E - EPS) outcome = "fell";
  else if (shift > p.tol + EPS) outcome = "slid";
  return { mu, mus, A, aG, hold, stuck, T, v, onCloth, slide, shift, outcome };
}

// Slowest yank that still slips (shorter times only).
export const slipTau = (p) => {
  const { mus } = FABRICS[p.cloth] ?? FABRICS.cotton;
  return Math.sqrt((2 * TC.under) / (mus * G));
};

// Yank time that moves the glass exactly s (the shift grows with the yank time).
export function tauFor(p, s) {
  let a = 0.005;
  let b = slipTau(p) - 1e-6;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (analyze({ ...p, tau: m }).shift < s) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export function simulate(p) {
  const an = analyze(p);
  const E = TC.edge;
  const s = {
    t: 0,
    c: 0, // how far the cloth has moved
    cv: 0,
    x: 0, // glass centre
    v: 0,
    y: TC.tableH, // glass bottom
    vy: 0,
    rot: 0,
    mode: an.stuck ? "ride" : "slip",
    shake: 0,
  };
  const frames = [{ ...s }];
  const events = [{ type: "yank", t: 0 }];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  const clothGone = E + TC.under + 2.4;
  let rest = 0;

  const toEdge = () => {
    s.mode = "fall";
    emit("edge", { x: s.x, v: s.v });
  };

  for (let i = 0; i < 240 * 20; i++) {
    s.t += DT;
    s.cv = an.A * s.t;
    s.c = 0.5 * an.A * s.t * s.t;
    s.shake = Math.max(0, s.shake - DT * 2);

    if (s.mode === "ride") {
      s.x = s.c;
      s.v = s.cv;
      if (s.x >= E) toEdge();
    } else if (s.mode === "slip") {
      if (s.t >= an.T) {
        s.x = an.onCloth;
        s.v = an.v;
        s.mode = "table";
        emit("release", { v: s.v });
      } else {
        s.x = 0.5 * an.aG * s.t * s.t;
        s.v = an.aG * s.t;
      }
      if (s.x >= E) toEdge();
    } else if (s.mode === "table") {
      const st = brake(s.v, TC.muTable * G, DT);
      s.v = st.v;
      s.x += st.dx;
      if (s.x >= E) toEdge();
      else if (s.v <= 0) {
        s.mode = "rest";
        emit("stop", { x: s.x });
      }
    } else if (s.mode === "fall") {
      s.x += s.v * DT;
      s.vy -= G * DT;
      s.y += s.vy * DT;
      s.rot = Math.max(-1.7, s.rot - 4.5 * DT);
      if (s.y <= 0) {
        s.y = 0;
        s.mode = "broken";
        s.shake = 0.4;
        emit("shatter", { x: s.x });
      }
    }
    frames.push({ ...s });
    const still = s.mode === "rest" || s.mode === "broken";
    rest = still ? rest + DT : 0;
    if (rest > 0.9 && s.c > clothGone) break;
  }
  emit("end", { outcome: an.outcome });
  const tl = timeline(frames, events, an.outcome);
  const at = (type) => events.find((e) => e.type === type);
  const done = at("stop") ?? at("shatter");
  tl.glassEnd = done ? done.t : tl.end;
  tl.keyTime = an.outcome === "fell" ? (at("edge")?.t ?? tl.end) : tl.glassEnd;
  // stop-frame in the middle of the yank, while friction drags the glass
  tl.freezeAt = an.stuck ? Math.min(0.3, an.T * 0.5) : an.T * 0.55;
  tl.analysis = an;
  return tl;
}
