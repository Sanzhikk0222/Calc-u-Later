import { plan as plan3, L3 } from "./level3.js";

const round = (x, step = 0.05) => Number((Math.round(x / step) * step).toFixed(2));

// Zones on the rails are placed around a reference solution, so they are always reachable.
function railSetup(fixed, ref, tol, margin) {
  const pr = plan3({
    ...fixed,
    ...ref,
    railL: 99,
    railR: 99,
    zoneL: [0, 99],
    zoneR: [0, 99],
  });
  const [l, r] = pr.carts.map((c) => c.travel);
  const zoneL = [round(l - tol), round(l + tol)];
  const zoneR = [round(r - tol), round(r + tol)];
  return {
    ...fixed,
    zoneL,
    zoneR,
    railL: round(zoneL[1] + margin),
    railR: round(zoneR[1] + margin),
  };
}

const force = (initial, max = 100) => ({
  key: "F",
  unit: "N",
  min: 0,
  max,
  step: 1,
  initial,
});

export const PROFILES = {
  kids: {
    display: "words",
    preview: "path",
    levels: {
      1: {
        fixed: { M: 4, m: 2, mu: 0.5, v0: 3, D: 3, tol: 2.5 },
        controls: [force(40, 50)],
      },
      2: {
        fixed: { m: 2, mu: 0.2, d: 2, h: 1.5, Xt: 4, tol: 0.8 },
        controls: [force(50)],
      },
      3: {
        fixed: railSetup({ m1: 2, m2: 3, mu: 0.15, push: 0.4 }, { F: 40 }, 0.6, 1),
        controls: [force(48, 80)],
      },
    },
  },
  teens: {
    display: "numbers",
    preview: "values",
    levels: {
      1: {
        fixed: { M: 4, m: 2, mu: 0.4, v0: 4, D: 3, tol: 1.2 },
        controls: [force(30, 60)],
      },
      2: {
        fixed: { mu: 0.25, d: 2, h: 1.5, Xt: 4, tol: 0.45 },
        controls: [
          force(50),
          { key: "m", unit: "kg", min: 0.5, max: 5, step: 0.1, initial: 1.5 },
        ],
      },
      3: {
        fixed: railSetup({ m1: 2, mu: 0.12, push: 0.4 }, { F: 36, m2: 3.5 }, 0.35, 0.7),
        controls: [
          force(50, 80),
          { key: "m1", unit: "kg", min: 1, max: 8, step: 0.5, initial: 2 },
          { key: "m2", unit: "kg", min: 1, max: 8, step: 0.5, initial: 3 },
        ],
      },
    },
  },
  adults: {
    display: "full",
    preview: "none",
    levels: {
      1: {
        fixed: { M: 5, m: 3, mu: 0.35, v0: 5, tol: 0.5 },
        controls: [
          force(26, 60),
          { key: "D", unit: "m", min: 2.5, max: 7, step: 0.1, initial: 3 },
        ],
      },
      2: {
        fixed: { mu: 0.3, d: 2.2, h: 1.5, Xt: 7, tol: 0.3 },
        controls: [
          force(50),
          { key: "m", unit: "kg", min: 0.5, max: 5, step: 0.1, initial: 1 },
          { key: "angle", unit: "deg", min: 0, max: 40, step: 1, initial: 0 },
        ],
      },
      3: {
        fixed: railSetup({ mu: 0.1, push: 0.5 }, { F: 36, m1: 2.5, m2: 4 }, 0.2, 0.5),
        controls: [
          force(50, 80),
          { key: "m1", unit: "kg", min: 1, max: 8, step: 0.5, initial: 2.5 },
          { key: "m2", unit: "kg", min: 1, max: 8, step: 0.5, initial: 2 },
        ],
      },
    },
  },
};

export const AGES = Object.keys(PROFILES);

export function initialValues(age, level) {
  const out = {};
  for (const c of PROFILES[age].levels[level].controls) out[c.key] = c.initial;
  return out;
}

// Physics parameters for a run: fixed values plus what the player chose.
export function buildParams(age, level, values) {
  const lv = PROFILES[age].levels[level];
  const p = { ...lv.fixed, ...values };
  if ("angle" in p) p.angle = (p.angle * Math.PI) / 180;
  if (level === 3 && !("push" in p)) p.push = L3.push;
  return p;
}
