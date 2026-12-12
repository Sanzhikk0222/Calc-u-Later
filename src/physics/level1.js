import { G, DT, EPS, brake, timeline } from "./core.js";

// Cart with a crate rolls toward a wall; the player sets the braking force.
export const L1 = {
  cartLen: 1.6,
  deckH: 0.55,
  crate: 0.7,
  margin: 0.1, // gap between crate front and cart front
  wallX: 16,
  run: 3.5,
};

export function analyze(p) {
  const { M, m, mu, v0, D, F, tol } = p;
  const aHold = F / (M + m);
  const aLimit = mu * G;
  const slips = aHold > aLimit + EPS;
  const aCart = slips ? Math.max(0, (F - mu * m * G) / M) : aHold;
  const stopDist = aCart > 0 ? (v0 * v0) / (2 * aCart) : Infinity;
  const hitsWall = stopDist > D + EPS;
  const gap = hitsWall ? 0 : D - stopDist;
  const fMin = ((M + m) * v0 * v0) / (2 * D);
  const fMaxStop = D > tol ? ((M + m) * v0 * v0) / (2 * (D - tol)) : Infinity;
  const fMax = Math.min(fMaxStop, (M + m) * aLimit);
  let outcome = "success";
  if (hitsWall) outcome = "wall";
  else if (slips) outcome = "slip";
  else if (gap > tol + EPS) outcome = "short";
  return { aHold, aLimit, slips, aCart, stopDist, hitsWall, gap, fMin, fMax, outcome };
}

export function simulate(p) {
  const an = analyze(p);
  const { mu, v0, D } = p;
  const g = L1;
  const brakeX = g.wallX - D;
  const relRest = -(g.margin + g.crate / 2);
  const relFall = 0; // once the crate center passes the cart front it tips over
  const s = {
    t: 0,
    cartX: brakeX - g.run,
    cartV: v0,
    crateX: brakeX - g.run + relRest,
    crateY: g.deckH,
    crateV: v0,
    crateVy: 0,
    crateA: 0,
    mode: "ride",
    phase: "cruise",
    shake: 0,
  };
  const frames = [{ ...s }];
  const events = [];
  const emit = (type, extra = {}) => events.push({ type, t: s.t, ...extra });
  let crateSpin = 0;
  let restTimer = 0;

  for (let i = 0; i < 240 * 14; i++) {
    s.t += DT;

    if (s.phase === "cruise") {
      s.cartX += s.cartV * DT;
      if (s.cartX >= brakeX) {
        s.phase = "brake";
        emit("brake");
      }
    } else if (s.phase === "brake") {
      const st = brake(s.cartV, an.aCart, DT);
      s.cartV = st.v;
      s.cartX += st.dx;
      if (s.cartX >= g.wallX) {
        s.cartX = g.wallX;
        emit("crash", { v: s.cartV });
        s.cartV = -0.6;
        s.phase = "crashed";
        s.shake = 1;
      } else if (s.cartV <= 0) {
        s.phase = "stopped";
        emit("stop", { gap: g.wallX - s.cartX });
      }
    } else if (s.phase === "crashed") {
      s.cartX += s.cartV * DT;
      s.cartV = Math.min(0, s.cartV + 4 * DT);
    }
    s.shake = Math.max(0, s.shake - DT * 1.8);

    const cartMoving = s.phase === "cruise" || s.phase === "brake";
    if (s.mode === "ride") {
      const cartDecel = s.phase === "brake" ? an.aCart : 0;
      if (s.phase === "crashed") {
        s.mode = "fly";
        s.crateVy = 1.6;
        crateSpin = 5;
        emit("launch");
      } else if (an.slips && cartDecel > 0) {
        s.mode = "slide";
        emit("slip");
      } else {
        s.crateX = s.cartX + relRest;
        s.crateV = s.cartV;
      }
    }
    if (s.mode === "slide") {
      const st = brake(s.crateV, mu * G, DT);
      s.crateV = st.v;
      s.crateX += st.dx;
      if (s.crateX - s.cartX > relFall) {
        s.mode = "fly";
        s.crateVy = 0;
        crateSpin = 2.5;
        emit("tip");
      } else if (s.crateV <= s.cartV + 1e-6 && !cartMoving) {
        s.crateV = 0;
        s.mode = "rest";
      } else if (s.crateV <= s.cartV && cartMoving) {
        s.crateV = s.cartV;
      }
      if (s.phase === "crashed" && s.mode === "slide") {
        s.mode = "fly";
        s.crateVy = 1.4;
        crateSpin = 5;
        emit("launch");
      }
    } else if (s.mode === "fly") {
      s.crateX += s.crateV * DT;
      s.crateVy -= G * DT;
      s.crateY += s.crateVy * DT;
      s.crateA += crateSpin * DT;
      if (s.crateY <= 0) {
        s.crateY = 0;
        s.mode = "ground";
        s.crateVy = 0;
        emit("land", { x: s.crateX });
        s.shake = Math.max(s.shake, 0.4);
      }
    } else if (s.mode === "ground") {
      const st = brake(s.crateV, mu * 1.6 * G, DT);
      s.crateV = st.v;
      s.crateX += st.dx;
      const target = Math.round(s.crateA / (Math.PI / 2)) * (Math.PI / 2);
      s.crateA += (target - s.crateA) * Math.min(1, DT * 10);
      if (s.crateV <= 0) s.mode = "rest";
    }

    frames.push({ ...s });
    const settled =
      s.phase !== "cruise" && s.phase !== "brake" && Math.abs(s.cartV) < 1e-3;
    const crateDone = s.mode === "rest" || s.mode === "ride";
    restTimer = settled && crateDone ? restTimer + DT : 0;
    if (restTimer > 0.9) break;
  }
  emit("end", { outcome: an.outcome });
  const tl = timeline(frames, events, an.outcome);
  const pick = (type) => events.find((e) => e.type === type);
  const key = pick("crash") || pick("tip") || pick("slip") || pick("stop");
  tl.keyTime = key ? key.t : tl.end;
  tl.analysis = an;
  tl.brakeX = brakeX;
  return tl;
}
