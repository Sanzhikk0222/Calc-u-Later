import { G, DT, EPS, brake, timeline } from "./core.js";

// Two carts pushed apart by a spring of constant force on a raised rail.
export const L3 = {
  center: 9.6,
  cart: 1.2,
  railH: 0.9,
  push: 0.4, // how far the spring extends while it pushes
};

function side(m, F, mu, tSep) {
  const a = Math.max(0, F / m - mu * G);
  const v = a * tSep;
  const travel = (a * tSep * tSep) / 2 + (mu > 0 ? (v * v) / (2 * mu * G) : Infinity);
  return { a, v, travel };
}

export function plan(p) {
  const { m1, m2, F, mu, push = L3.push, railL, railR, zoneL, zoneR } = p;
  const a1 = F / m1 - mu * G;
  const a2 = F / m2 - mu * G;
  if (a1 <= EPS && a2 <= EPS) {
    return { outcome: "stuck", tSep: 0, carts: [side(m1, 0, mu, 0), side(m2, 0, mu, 0)] };
  }
  const tSep = Math.sqrt((2 * push) / (Math.max(0, a1) + Math.max(0, a2)));
  const left = side(m1, F, mu, tSep);
  const right = side(m2, F, mu, tSep);
  const zone = (c, rail, z) => {
    if (c.travel > rail) return "off";
    if (c.travel < z[0]) return "short";
    if (c.travel > z[1]) return "long";
    return "ok";
  };
  left.zone = zone(left, railL, zoneL);
  right.zone = zone(right, railR, zoneR);
  left.impulse = F * tSep;
  right.impulse = F * tSep;
  let outcome = "success";
  if (left.zone === "off" || right.zone === "off") outcome = "derail";
  else if (left.zone !== "ok" || right.zone !== "ok") outcome = "miss";
  return { outcome, tSep, carts: [left, right] };
}

export function simulate(p) {
  const pl = plan(p);
  const { mu, railL, railR, push = L3.push } = p;
  const g = L3;
  const half = g.cart / 2;
  // positions are cart centers; travel is measured from the start
  const start = [g.center - half - 0.05, g.center + half + 0.05];
  const ends = [start[0] - railL, start[1] + railR];
  const carts = [0, 1].map((i) => ({
    x: start[i],
    y: g.railH,
    v: 0,
    vy: 0,
    rot: 0,
    mode: "rest",
  }));
  const s = { t: 0, phase: "wait", spring: 0, shake: 0 };
  const snap = () => ({
    t: s.t,
    phase: s.phase,
    spring: s.spring,
    shake: s.shake,
    x1: carts[0].x,
    y1: carts[0].y,
    r1: carts[0].rot,
    x2: carts[1].x,
    y2: carts[1].y,
    r2: carts[1].rot,
  });
  const frames = [snap()];
  const events = [];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  let waited = 0;
  let restTimer = 0;
  const acc = [pl.carts[0].a, pl.carts[1].a];
  waited = 0;

  for (let i = 0; i < 240 * 12; i++) {
    s.t += DT;
    if (s.phase === "wait") {
      waited += DT;
      s.spring = Math.min(1, waited / 0.35);
      if (waited > 0.45) {
        s.phase = pl.outcome === "stuck" ? "strain" : "push";
        emit(s.phase === "push" ? "release" : "strain");
      }
    } else if (s.phase === "strain") {
      if (s.t - waited > 1.1) s.phase = "done";
    } else if (s.phase === "push") {
      // exact kinematics while the spring pushes, so the hand-off speed is precise
      const tau = Math.min(s.t - waited, pl.tSep);
      [0, 1].forEach((k) => {
        carts[k].v = acc[k] * tau;
        carts[k].x = start[k] + (k === 0 ? -1 : 1) * 0.5 * acc[k] * tau * tau;
      });
      const sep = carts[1].x - carts[0].x - (start[1] - start[0]);
      s.spring = Math.max(0, 1 - sep / push);
      if (tau >= pl.tSep) {
        s.phase = "coast";
        s.spring = 0;
        emit("separate", { v1: carts[0].v, v2: carts[1].v });
      }
    }
    if (s.phase === "coast" || s.phase === "done") {
      carts.forEach((c, k) => {
        const dir = k === 0 ? -1 : 1;
        if (c.mode === "rest" && c.v > 0) c.mode = "roll";
        if (c.mode === "roll") {
          const st = brake(c.v, mu * G, DT);
          c.v = st.v;
          c.x += dir * st.dx;
          const past = dir < 0 ? c.x < ends[k] : c.x > ends[k];
          if (past) {
            c.mode = "fall";
            c.vy = 0;
            emit("derail", { side: k });
          } else if (c.v <= 0) {
            c.mode = "stop";
            emit("stop", { side: k, travel: Math.abs(c.x - start[k]) });
          }
        } else if (c.mode === "fall") {
          c.x += dir * c.v * DT;
          c.vy -= G * DT;
          c.y += c.vy * DT;
          c.rot -= dir * 3 * DT;
          if (c.y <= 0) {
            c.y = 0;
            c.mode = "wreck";
            s.shake = 1;
            emit("crash", { side: k });
          }
        }
      });
      const busy = carts.some((c) => c.mode === "roll" || c.mode === "fall");
      if (!busy) s.phase = "done";
    }
    s.shake = Math.max(0, s.shake - DT * 1.8);
    frames.push(snap());
    restTimer = s.phase === "done" ? restTimer + DT : 0;
    if (restTimer > 0.9) break;
  }
  emit("end", { outcome: pl.outcome });
  const tl = timeline(frames, events, pl.outcome);
  const key =
    events.find((e) => ["derail", "strain"].includes(e.type)) ||
    events.filter((e) => e.type === "stop").pop();
  tl.keyTime = key ? key.t : tl.end;
  tl.plan = pl;
  tl.start = start;
  tl.ends = ends;
  return tl;
}
