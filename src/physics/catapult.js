import { G, DT, timeline } from "./core.js";

// A spring launcher on a desk throws a small thing at a bullseye standing on books.
// The same spring stores k·x²/2 whatever it throws, so v0 = x·√(k/m).
export const CP = {
  k: 200, // spring stiffness, N/m
  pivotY: 0.12, // rail hinge above the desk
  rail: 0.55, // from the hinge to the release point
  angle: 40,
  half: 0.04, // half height of a projectile
  Hc: 0.75, // bullseye centre
  disc: 0.3, // drawn bullseye radius
  booksW: 0.8,
  booksH: 0.36,
};

export const MASS = { eraser: 0.02, sharpener: 0.05, weight: 1 };

const rad = (deg) => (deg * Math.PI) / 180;

export function launchPoint(angle = CP.angle) {
  const a = rad(angle);
  return { x: CP.rail * Math.cos(a), y: CP.pivotY + CP.rail * Math.sin(a) };
}

export function speedOf(p) {
  return p.x * Math.sqrt(CP.k / MASS[p.proj]);
}

export function analyze(p) {
  const m = MASS[p.proj];
  const angle = p.angle ?? CP.angle;
  const th = rad(angle);
  const v0 = speedOf(p);
  const { x: x0, y: y0 } = launchPoint(angle);
  const vx = v0 * Math.cos(th);
  const vy = v0 * Math.sin(th);
  const yAt = (X) => {
    const t = (X - x0) / vx;
    return y0 + vy * t - (G * t * t) / 2;
  };
  // time until the projectile comes down to height h
  const downTo = (h) => (vy + Math.sqrt(vy * vy + 2 * G * (y0 - h))) / G;
  const landX = x0 + vx * downTo(CP.half);
  const side = p.D - CP.booksW / 2 - CP.half;
  const top = CP.booksH + CP.half;
  const yD = yAt(p.D);

  let outcome;
  let end;
  if (landX < side) [outcome, end] = ["short", "desk"];
  else if (yAt(side) < top) [outcome, end] = ["short", "books"];
  else if (yD < top) [outcome, end] = ["short", "top"];
  else if (Math.abs(yD - CP.Hc) <= p.R) [outcome, end] = ["success", "hit"];
  else if (yD < CP.Hc) [outcome, end] = ["short", "target"];
  else [outcome, end] = ["over", yD <= CP.Hc + CP.disc ? "target" : "past"];

  return {
    m,
    angle,
    v0,
    x0,
    y0,
    vx,
    vy,
    yD,
    landX,
    range: landX - x0,
    apex: y0 + (vy * vy) / (2 * G),
    tD: (p.D - x0) / vx,
    energy: (CP.k * p.x * p.x) / 2,
    force: CP.k * p.x,
    acc: (CP.k * p.x) / m,
    tPush: (Math.PI / 2) * Math.sqrt(m / CP.k),
    lo: CP.Hc - p.R,
    hi: CP.Hc + p.R,
    outcome,
    end,
    yAt,
  };
}

// Compression that brings the projectile to height y at the target (y at the target grows with x).
export function compressionFor(p, y) {
  let a = 0.001;
  let b = 2;
  for (let i = 0; i < 60; i++) {
    const m = (a + b) / 2;
    if (analyze({ ...p, x: m }).yD < y) a = m;
    else b = m;
  }
  return (a + b) / 2;
}

export function simulate(p) {
  const an = analyze(p);
  const th = rad(an.angle);
  const w = Math.sqrt(CP.k / an.m);
  const s0 = CP.rail - p.x;
  const side = p.D - CP.booksW / 2 - CP.half;
  const right = p.D + CP.booksW / 2 + CP.half;
  const top = CP.booksH + CP.half;
  const s = {
    t: 0,
    pos: s0, // distance along the rail while the spring pushes
    x: s0 * Math.cos(th),
    y: CP.pivotY + s0 * Math.sin(th),
    vx: 0,
    vy: 0,
    rot: th,
    mode: "push",
    shake: 0,
    wobble: 0,
  };
  const frames = [{ ...s }];
  const events = [];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  let passed = false;
  let rest = 0;

  for (let i = 0; i < 240 * 12; i++) {
    s.t += DT;
    s.shake = Math.max(0, s.shake - DT * 2);
    s.wobble = Math.max(0, s.wobble - DT * 1.4);

    if (s.mode === "push") {
      if (s.t >= an.tPush) {
        // the spring is relaxed again: the projectile leaves the rail with v0
        const tf = s.t - an.tPush;
        s.mode = "fly";
        s.pos = CP.rail;
        s.vx = an.vx;
        s.vy = an.vy - G * tf;
        s.x = an.x0 + an.vx * tf;
        s.y = an.y0 + an.vy * tf - (G * tf * tf) / 2;
        emit("release", { v: an.v0 });
      } else {
        s.pos = s0 + p.x * (1 - Math.cos(w * s.t));
        s.x = s.pos * Math.cos(th);
        s.y = CP.pivotY + s.pos * Math.sin(th);
      }
    } else if (s.mode === "fly") {
      const px = s.x;
      const py = s.y;
      s.x += s.vx * DT;
      s.y += s.vy * DT - (G * DT * DT) / 2;
      s.vy -= G * DT;
      s.rot -= Math.sign(s.vx) * Math.min(14, Math.hypot(s.vx, s.vy) * 1.6) * DT;

      if (!passed && px < p.D && s.x >= p.D) {
        const yc = py + ((s.y - py) * (p.D - px)) / (s.x - px);
        if (Math.abs(yc - CP.Hc) <= p.R && yc >= top) {
          s.mode = "stuck";
          s.x = p.D;
          s.y = yc;
          s.wobble = 1;
          emit("hit", { y: yc });
        } else if (yc <= CP.Hc + CP.disc && yc >= top) {
          s.x = p.D - 0.001;
          s.y = yc;
          s.vx *= -0.25;
          s.vy = Math.min(0, s.vy) * 0.3;
          s.wobble = 0.5;
          emit("bounce", { x: p.D, y: yc, what: "target" });
        } else passed = true;
      } else if (px < side && s.x >= side && s.y < top && s.y > CP.half) {
        s.x = side;
        s.vx *= -0.3;
        emit("bounce", { x: side, y: s.y, what: "books" });
      }

      if (s.mode === "fly") {
        const overBooks = s.x >= side && s.x <= right;
        if (overBooks && py >= top && s.y <= top && s.vy < 0) land(top);
        else if (s.y <= CP.half) land(CP.half);
        else if (s.x > p.D + 5 || s.y > 12) {
          s.mode = "gone";
          emit("gone");
        }
      }
    }

    frames.push({ ...s });
    if (s.mode === "gone") break;
    rest = s.mode === "rest" || s.mode === "stuck" ? rest + DT : 0;
    if (rest > 0.9) break;
  }

  function land(h) {
    s.y = h;
    s.vx = 0;
    s.vy = 0;
    s.mode = "rest";
    s.rot = 0;
    s.shake = MASS[p.proj] > 0.5 ? 0.5 : 0.15;
    emit("land", { x: s.x, y: h });
  }

  emit("end", { outcome: an.outcome });
  const tl = timeline(frames, events, an.outcome);
  const key = events.find((e) => ["hit", "bounce", "land", "gone"].includes(e.type));
  tl.keyTime = an.end === "past" ? an.tPush + an.tD : key ? key.t : tl.end;
  // stop-frame at the start of the push, while the spring is still squeezed
  tl.freezeAt = an.tPush * 0.15;
  tl.analysis = an;
  return tl;
}
