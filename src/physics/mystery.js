import { G, DT, EPS, brake, timeline } from "./core.js";

// A spring pushes a cart with a box of unknown mass for a fixed time (a = F/m),
// then the cart rolls onto a carpet that brakes it to a stop.
export const MY = {
  T: 0.5, // how long the spring pushes, s
  cartLen: 0.9,
  deckH: 0.36,
  box: 0.55,
  carpet: 1.5, // the carpet starts here (cart middle), m
  muC: 0.15, // carpet rolling resistance
  end: 5.3, // soft bumper at the far end of the room
  wall: -1.45, // wall the spring is fixed to
};

const half = MY.cartLen / 2;
const maxStop = MY.end - half;

export function analyze(p) {
  const m = p.m;
  const mu0 = p.mu0 ?? 0;
  const dFloor = mu0 * G;
  const dCarpet = MY.muC * G;
  const fFloor = mu0 * m * G;
  const a = Math.max(0, p.F / m - dFloor);
  const v1 = a * MY.T;
  const x1 = 0.5 * a * MY.T * MY.T;
  let vC = v1;
  let stop;
  if (dFloor > 0) vC = Math.sqrt(Math.max(0, v1 * v1 - 2 * dFloor * (MY.carpet - x1)));
  if (vC <= 0) stop = dFloor > 0 ? x1 + (v1 * v1) / (2 * dFloor) : x1;
  else stop = MY.carpet + (vC * vC) / (2 * dCarpet);
  const stopX = Math.min(stop, maxStop);
  const lo = p.Xt - p.tol;
  const hi = p.Xt + p.tol;
  let outcome = "success";
  if (stopX < lo - EPS) outcome = "short";
  else if (stopX > hi + EPS) outcome = "far";
  return {
    F: p.F,
    m,
    mu0,
    a,
    v1,
    x1,
    vC,
    fFloor,
    carpetRun: Math.max(0, stop - MY.carpet),
    stop,
    stopX,
    bumped: stop > maxStop,
    lo,
    hi,
    outcome,
  };
}

// Push force that stops the cart exactly at x (stop grows with F).
export function forceFor(p, x) {
  let a = 0;
  let b = 400;
  for (let i = 0; i < 60; i++) {
    const F = (a + b) / 2;
    if (analyze({ ...p, F }).stop < x) a = F;
    else b = F;
  }
  return (a + b) / 2;
}

// Mass from the slope of the push on the v(t) graph.
export const massFrom = (F, a, mu0 = 0) => F / (a + mu0 * G);

export function simulate(p) {
  const an = analyze(p);
  const dFloor = an.mu0 * G;
  const dCarpet = MY.muC * G;
  const plate0 = -half;
  const s = { t: 0, x: 0, v: 0, plate: plate0, shake: 0, phase: "push" };
  const frames = [{ ...s }];
  const events = [{ type: "push", t: 0, F: p.F }];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  let rest = 0;

  for (let i = 1; i <= 240 * 30; i++) {
    s.t = i * DT;
    if (s.phase === "push") {
      s.x += s.v * DT + 0.5 * an.a * DT * DT;
      s.v += an.a * DT;
      s.plate = s.x - half;
      if (i * DT >= MY.T - EPS) {
        s.phase = s.v > 0 ? "roll" : "rest";
        emit("release", { v: s.v });
      }
    } else if (s.phase === "roll" || s.phase === "carpet") {
      const carpet = s.phase === "carpet";
      const st = brake(s.v, carpet ? dCarpet : dFloor, DT);
      if (!carpet && s.x + st.dx >= MY.carpet) {
        // land exactly on the carpet edge so the braking starts where analyze() says
        s.v = Math.sqrt(Math.max(0, s.v * s.v - 2 * dFloor * (MY.carpet - s.x)));
        s.x = MY.carpet;
        s.phase = "carpet";
        emit("carpet", { x: s.x, v: s.v });
      } else {
        s.v = st.v;
        s.x += st.dx;
      }
      if (s.x >= maxStop) {
        s.x = maxStop;
        s.v = 0;
        s.shake = 0.6;
        emit("bump", { x: MY.end });
      }
      if (s.v <= 0) {
        s.phase = "rest";
        emit("stop", { x: s.x });
      }
    }
    if (s.phase !== "push") s.plate += (plate0 - s.plate) * Math.min(1, DT * 6);
    s.shake = Math.max(0, s.shake - DT * 2);
    frames.push({ ...s });
    rest = s.phase === "rest" ? rest + DT : 0;
    if (rest > 0.7) break;
  }
  emit("end", { outcome: an.outcome });
  const tl = timeline(frames, events, an.outcome);
  const stop = events.find((e) => e.type === "stop" || e.type === "bump");
  tl.keyTime = stop ? stop.t : tl.end;
  tl.freezeAt = MY.T * 0.5;
  tl.analysis = an;
  return tl;
}
