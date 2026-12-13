import { G, DT, EPS, timeline } from "./core.js";

// A kid jumps from a small boat to a pier. Feet and boat push each other with equal
// and opposite forces, so the horizontal momenta are equal and opposite: m1·v1 = m2·v2.
export const BT = {
  angle: 45, // jump angle to the horizon, degrees
  floor: 0.12, // boat floor above the water, where the kid stands
  pier: 0.42, // pier deck above the water
  edge: 1.0, // pier edge, measured from the kid's feet
  boatLen: 2.2,
  boatX: -0.55, // boat centre at the start
  crouch: 0.35, // wind-up before the push
  push: 0.18, // how long the feet push on the boat
  drag: 1.2, // water drag on the boat, 1/s
  kidH: 1.1,
  post: 0.6, // lifebuoy post, this far past the green zone
  postH: 1.0,
  half: 0.18, // half the kid's body width, arms included
};

const rad = (d) => (d * Math.PI) / 180;

export function analyze(p) {
  const a = rad(p.angle ?? BT.angle);
  const share = p.m2 / (p.m1 + p.m2);
  const ux = p.v * Math.cos(a); // push speed relative to the boat, horizontal part
  const v1 = ux * share;
  const v2 = (ux * p.m1) / (p.m1 + p.m2);
  const vy = p.v * Math.sin(a);
  // the feet travel with the kid during the push, the speed growing evenly
  const x0 = (v1 * BT.push) / 2;
  const rise = BT.pier - BT.floor;
  const d = vy * vy - 2 * G * rise;
  const lo = BT.edge;
  const hi = BT.edge + p.zone;
  const post = hi + BT.post;
  let tUp = Infinity;
  let tDown = Infinity;
  let landX = -Infinity;
  if (d >= 0) {
    tUp = (vy - Math.sqrt(d)) / G;
    tDown = (vy + Math.sqrt(d)) / G;
    landX = x0 + v1 * tDown;
  }
  const faceX = x0 + v1 * tUp; // where the feet climb to deck level
  const apex = BT.floor + (vy * vy) / (2 * G);
  let outcome = "success";
  if (d < 0 || faceX > lo - BT.half + EPS || landX < lo - EPS) outcome = "splash";
  else if (landX > hi + EPS) outcome = "far";
  // the same push from solid ground (an endless boat mass)
  const shoreX = d < 0 ? -Infinity : (ux * BT.push) / 2 + ux * tDown;
  return {
    share,
    ux,
    v1,
    v2,
    vy,
    x0,
    p1: p.m1 * v1,
    p2: p.m2 * v2,
    force: (p.m1 * v1) / BT.push,
    tDown,
    landX,
    shoreX,
    drift: (v2 * BT.push) / 2 + v2 / BT.drag,
    apex,
    lo,
    hi,
    post,
    outcome,
  };
}

// Push speed that lands the kid exactly at x (landX grows with v).
export function speedFor(p, x) {
  let a = 0;
  let b = 30;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (analyze({ ...p, v: m }).landX < x) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export function simulate(p) {
  const an = analyze(p);
  const s = {
    t: 0,
    x: 0, // kid's feet
    y: BT.floor,
    vx: 0,
    vy: 0,
    boatX: BT.boatX,
    boatV: 0,
    tilt: 0,
    push: 0, // share of the jump momentum already passed, 0..1
    squat: 0,
    mode: "crouch",
    wet: 0, // time since the splash
    shake: 0,
  };
  const frames = [{ ...s }];
  const events = [];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  const t1 = BT.crouch;
  const t2 = BT.crouch + BT.push;
  const wall = BT.edge - BT.half;
  let rest = 0;

  for (let i = 0; i < 240 * 20; i++) {
    s.t += DT;
    s.shake = Math.max(0, s.shake - DT * 2);
    const x0 = s.x;
    const y0 = s.y;

    if (s.mode === "crouch") {
      s.squat = Math.min(1, s.t / t1);
      if (s.t >= t1) {
        s.mode = "push";
        emit("push");
      }
    } else if (s.mode === "push") {
      const k = Math.min(1, (s.t - t1) / BT.push);
      s.push = k;
      s.vx = an.v1 * k;
      s.boatV = -an.v2 * k;
      s.squat = 1 - k;
      s.x += s.vx * DT;
      s.tilt = 0.06 * Math.sin(k * Math.PI);
      if (k >= 1) {
        s.x = an.x0;
        s.vy = an.vy;
        s.mode = "fly";
        emit("takeoff");
      }
    } else if (s.mode === "fly" || s.mode === "fall") {
      // exact step of a free flight, so the landing agrees with analyze()
      s.x += s.vx * DT;
      s.y += s.vy * DT - 0.5 * G * DT * DT;
      s.vy -= G * DT;
      if (s.y < BT.pier && y0 < BT.pier && s.x > wall && x0 <= wall + 0.2) {
        // ran into the side of the pier below the deck
        s.x = wall;
        s.vx = 0;
        s.mode = "fall";
        s.shake = 0.3;
        emit("bump", { x: s.x });
      } else if (s.vy < 0 && y0 >= BT.pier && s.y <= BT.pier && s.x >= BT.edge) {
        const k = (y0 - BT.pier) / (y0 - s.y);
        const first = s.mode === "fly";
        s.x = x0 + (s.x - x0) * k;
        s.y = BT.pier;
        s.vx = 0;
        s.vy = 0;
        s.squat = 0.8;
        s.mode = "land";
        s.shake = first ? 0 : 0.2;
        emit("land", { x: s.x, first });
      } else if (
        s.mode === "fly" &&
        s.x + BT.half >= an.post - 0.06 &&
        s.y < BT.pier + BT.postH
      ) {
        s.x = an.post - 0.06 - BT.half - 0.01;
        s.vx = -0.4;
        s.mode = "fall";
        s.shake = 0.5;
        emit("post", { x: s.x });
      } else if (s.y <= 0) {
        s.mode = "swim";
        s.vx *= 0.3;
        emit("splash", { x: s.x });
      }
    } else if (s.mode === "swim") {
      // the water brakes the fall hard; the kid bobs up chest-deep
      s.wet += DT;
      s.vy += (-8 * s.vy - 14 * (s.y + 0.4)) * DT;
      s.y += s.vy * DT;
      s.x = Math.min(s.x + s.vx * DT, wall);
      s.vx *= 1 - 3 * DT;
    } else if (s.mode === "land") {
      s.squat = Math.max(0, s.squat - DT * 3);
    }

    if (s.mode !== "push") {
      s.boatV *= Math.exp(-BT.drag * DT);
      s.tilt *= 1 - 4 * DT;
    }
    s.boatX += s.boatV * DT;
    frames.push({ ...s });
    const still = s.mode === "land" || (s.mode === "swim" && s.wet > 0.6);
    rest = still ? rest + DT : 0;
    if (rest > 0.7) break;
  }
  emit("end", { outcome: an.outcome });
  const tl = timeline(frames, events, an.outcome);
  const key = events.find((e) => ["land", "splash", "bump", "post"].includes(e.type));
  tl.keyTime = key ? key.t : tl.end;
  // stop-frame in the middle of the push, while feet and boat press on each other
  tl.freezeAt = t1 + BT.push * 0.6;
  tl.analysis = an;
  return tl;
}
