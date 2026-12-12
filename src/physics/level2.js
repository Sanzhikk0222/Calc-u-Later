import { G, DT, EPS, brake, fallTime, timeline } from "./core.js";

// A block is pushed along a ledge and flies off the edge toward a target.
export const L2 = {
  edgeX: 4.2,
  block: 0.6,
  wallGap: 0.5, // between the far edge of the target and the wall
  wallH: 3.2,
};

function rangeFrom(v, h, angle) {
  const vx = v * Math.cos(angle);
  const vy = v * Math.sin(angle);
  const t = fallTime(h, vy);
  return { t, range: vx * t, vx, vy };
}

export function plan(p) {
  const { m, F, mu, d, h, Xt, tol, angle = 0 } = p;
  const a = F / m - mu * G;
  const wallX = Xt + tol + L2.wallGap;
  if (a <= EPS) {
    return { a: Math.max(0, a), speed: 0, tFlight: 0, range: 0, wallX, outcome: "stuck" };
  }
  const speed = Math.sqrt(2 * a * d);
  const tPush = speed / a;
  const fl = rangeFrom(speed, h, angle);
  const hitsWall = fl.range > wallX - L2.block / 2;
  let outcome = "success";
  if (hitsWall) outcome = "wall";
  else if (fl.range < Xt - tol) outcome = "short";
  else if (fl.range > Xt + tol) outcome = "long";
  return { a, speed, tPush, tFlight: fl.t, range: fl.range, wallX, hitsWall, outcome };
}

// Force range that lands the block inside the target zone.
export function requirements(p) {
  const { m, mu, d, h, Xt, tol, angle = 0 } = p;
  const forceFor = (R) => {
    let lo = 0;
    let hi = 60;
    for (let i = 0; i < 60; i++) {
      const mid = (lo + hi) / 2;
      if (rangeFrom(mid, h, angle).range < R) lo = mid;
      else hi = mid;
    }
    const v = (lo + hi) / 2;
    return m * ((v * v) / (2 * d) + mu * G);
  };
  return { near: forceFor(Xt - tol), center: forceFor(Xt), far: forceFor(Xt + tol) };
}

export function simulate(p) {
  const pl = plan(p);
  const { mu, d, h, angle = 0 } = p;
  const g = L2;
  const startX = g.edgeX - d;
  const s = {
    t: 0,
    x: startX,
    y: h,
    v: 0,
    vy: 0,
    rot: 0,
    phase: "wait",
    shake: 0,
    strain: 0,
  };
  const frames = [{ ...s }];
  const events = [];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  let waited = 0;
  let restTimer = 0;
  let spin = 0;

  for (let i = 0; i < 240 * 12; i++) {
    s.t += DT;
    if (s.phase === "wait") {
      waited += DT;
      if (waited > 0.35) {
        if (pl.outcome === "stuck") {
          s.phase = "strain";
          emit("strain");
        } else {
          s.phase = "push";
          emit("push");
        }
      }
    } else if (s.phase === "strain") {
      s.strain = Math.sin((s.t - waited) * 30) * 0.03;
      if (s.t - waited > 1.2) {
        s.strain = 0;
        s.phase = "done";
      }
    } else if (s.phase === "push") {
      s.v += pl.a * DT;
      s.x += s.v * DT;
      if (s.x >= g.edgeX) {
        s.x = g.edgeX;
        s.v = pl.speed;
        s.vy = pl.speed * Math.sin(angle);
        s.v = pl.speed * Math.cos(angle);
        s.phase = "fly";
        spin = 1.5 + s.v * 0.25;
        emit("launch", { v: pl.speed });
      }
    } else if (s.phase === "fly") {
      s.x += s.v * DT;
      s.vy -= G * DT;
      s.y += s.vy * DT;
      s.rot += spin * DT;
      if (s.x + g.block / 2 >= g.edgeX + pl.wallX && s.y < g.wallH) {
        s.x = g.edgeX + pl.wallX - g.block / 2;
        s.v = -1.2;
        s.vy = Math.max(s.vy, 1);
        s.phase = "bounce";
        s.shake = 1;
        emit("crash");
      } else if (s.y <= 0) {
        s.y = 0;
        // the hit with the ground eats most of the horizontal speed
        s.v *= 0.15;
        s.phase = "slide";
        s.shake = 0.35;
        emit("land", { x: s.x - g.edgeX });
      }
    } else if (s.phase === "bounce") {
      s.x += s.v * DT;
      s.vy -= G * DT;
      s.y += s.vy * DT;
      s.rot -= 4 * DT;
      if (s.y <= 0) {
        s.y = 0;
        s.phase = "slide";
        emit("land", { x: s.x - g.edgeX });
      }
    } else if (s.phase === "slide") {
      const dir = Math.sign(s.v);
      const st = brake(Math.abs(s.v), mu * 2 * G, DT);
      s.x += dir * st.dx;
      s.v = dir * st.v;
      const wallFace = g.edgeX + pl.wallX - g.block / 2;
      if (s.x > wallFace) {
        s.x = wallFace;
        s.v = 0;
      }
      const target = Math.round(s.rot / (Math.PI / 2)) * (Math.PI / 2);
      s.rot += (target - s.rot) * Math.min(1, DT * 12);
      if (st.v <= 0) s.phase = "done";
    }
    s.shake = Math.max(0, s.shake - DT * 1.8);
    frames.push({ ...s });
    restTimer = s.phase === "done" ? restTimer + DT : 0;
    if (restTimer > 0.8) break;
  }
  emit("end", { outcome: pl.outcome });
  const tl = timeline(frames, events, pl.outcome);
  const key = events.find((e) => ["crash", "land", "strain"].includes(e.type));
  tl.keyTime = key ? key.t : tl.end;
  tl.plan = pl;
  return tl;
}
