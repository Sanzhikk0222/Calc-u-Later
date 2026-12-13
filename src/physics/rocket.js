import { G, DT, EPS, brake, timeline } from "./core.js";

// A cart carries a basket of weights and throws them backwards one by one.
// Each throw: the weight gets speed u backwards relative to the cart, the cart
// gains dv = m·u / M_after (momentum conservation). Between throws the cart
// rolls and slows down a little.
export const RK = {
  body: 1.3, // cart body length
  nose: 0.45, // nose cone length
  deckH: 0.62, // top of the body
  cartM: 8, // empty cart
  weights: 5, // weights in the basket
  r: 0.11, // weight radius
  mu: 0.04, // rolling friction
  first: 0.5, // time of the first throw
  gap: 0.5, // time between throws
  vyThrow: 1.2, // throws go a little upwards
  slide: 6, // how quickly a landed weight stops
};

const aRoll = RK.mu * G;

// Places of the weights in the basket, from the cart's rear end and the deck top.
// The top row goes first.
export const SLOTS = [
  [0.14, 0.15],
  [0.3, 0.15],
  [0.46, 0.15],
  [0.22, 0.31],
  [0.38, 0.31],
];
export const rearOf = (x) => x - RK.nose - RK.body;

// Closed form: the cart nose starts at x = 0 and stops at stopX.
export function analyze(p) {
  const n = p.n;
  const steps = [];
  let v = 0;
  let x = 0;
  let massLeft = RK.cartM + RK.weights * p.m;
  for (let k = 0; k < n; k++) {
    if (k > 0) {
      const tStop = v / aRoll;
      const dt = Math.min(RK.gap, tStop);
      x += v * dt - 0.5 * aRoll * dt * dt;
      v = Math.max(0, v - aRoll * RK.gap);
    }
    massLeft -= p.m;
    const dv = (p.m * p.u) / massLeft;
    steps.push({ t: RK.first + k * RK.gap, x, vBefore: v, dv, massAfter: massLeft });
    v += dv;
  }
  const vLast = v;
  const stopX = x + (v * v) / (2 * aRoll);
  const lo = p.Xt - p.tol;
  const hi = p.Xt + p.tol;
  let outcome = "success";
  if (stopX < lo - EPS) outcome = "short";
  else if (stopX > hi + EPS) outcome = "far";
  const pm = p.m * p.u;
  return { steps, vLast, stopX, lo, hi, outcome, aRoll, pm, massAfter: massLeft };
}

// stopX grows with the weight's mass, so bisection finds the mass for a given distance.
export function massFor(p, x, lo = 0.05, hi = 6) {
  let a = lo;
  let b = hi;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (analyze({ ...p, m }).stopX < x) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export function simulate(p, limit = Infinity) {
  const an = analyze(p);
  const s = { t: 0, x: 0, v: 0, left: RK.weights, thrown: 0, shake: 0 };
  const w = [];
  for (let i = 0; i < RK.weights; i++) {
    s[`wx${i}`] = rearOf(0) + SLOTS[i][0];
    s[`wy${i}`] = RK.deckH + SLOTS[i][1];
    s[`ws${i}`] = 0; // 0 in the basket, 1 flying, 2 sliding, 3 resting
    w.push({ vx: 0, vy: 0 });
  }
  const frames = [{ ...s }];
  const events = [];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  const throwStep = (k) => Math.round((RK.first + k * RK.gap) / DT);
  let massLeft = RK.cartM + RK.weights * p.m;
  let rest = 0;

  for (let i = 1; i < 240 * 40; i++) {
    s.t = i * DT;
    // rolling first, so the throw at this instant starts from the braked speed
    const st = brake(s.v, aRoll, DT);
    s.v = st.v;
    s.x += st.dx;
    for (let j = 0; j < RK.weights; j++) {
      if (s[`ws${j}`] !== 0) continue;
      s[`wx${j}`] = rearOf(s.x) + SLOTS[j][0];
      s[`wy${j}`] = RK.deckH + SLOTS[j][1];
    }

    if (s.thrown < p.n && i === throwStep(s.thrown)) {
      const k = s.thrown;
      massLeft -= p.m;
      const dv = (p.m * p.u) / massLeft;
      const wi = RK.weights - 1 - k;
      s[`ws${wi}`] = 1;
      w[wi].vx = s.v - p.u;
      w[wi].vy = RK.vyThrow;
      s.v += dv;
      s.thrown++;
      s.left--;
      emit("throw", { k, x: s.x, wx: s[`wx${wi}`], dv, v: s.v });
    }

    for (let j = 0; j < RK.weights; j++) {
      const mode = s[`ws${j}`];
      if (mode === 1) {
        w[j].vy -= G * DT;
        s[`wx${j}`] += w[j].vx * DT;
        s[`wy${j}`] += w[j].vy * DT;
        if (s[`wy${j}`] <= RK.r) {
          s[`wy${j}`] = RK.r;
          w[j].vx *= 0.35;
          s[`ws${j}`] = 2;
          emit("land", { x: s[`wx${j}`] });
        }
      } else if (mode === 2) {
        const b = brake(Math.abs(w[j].vx), RK.slide, DT);
        s[`wx${j}`] += Math.sign(w[j].vx) * b.dx;
        w[j].vx = Math.sign(w[j].vx) * b.v;
        if (b.v <= 0) s[`ws${j}`] = 3;
      }
    }
    s.shake = Math.max(0, s.shake - DT * 2);

    frames.push({ ...s });
    const settled =
      s.thrown === p.n &&
      s.v <= 0 &&
      w.every((_, j) => s[`ws${j}`] === 0 || s[`ws${j}`] === 3);
    if (settled && !rest) emit("stop", { x: s.x });
    rest = settled ? rest + DT : 0;
    if (rest > 0.8) break;
    // gone past the edge of the picture: nothing more to see
    if (s.x > limit && s.thrown === p.n) break;
  }
  emit("end", { outcome: an.outcome });
  const tl = timeline(frames, events, an.outcome);
  const first = events.find((e) => e.type === "throw");
  const stop = events.find((e) => e.type === "stop");
  if (an.outcome === "far") {
    const t = frames.find((f) => f.x >= an.hi)?.t;
    tl.keyTime = t ?? tl.end;
  } else tl.keyTime = stop ? stop.t : tl.end;
  tl.freezeAt = first ? first.t + 0.03 : null;
  tl.analysis = an;
  return tl;
}
