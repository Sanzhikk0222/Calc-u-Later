import { describe, it, expect } from "vitest";
import {
  analyze,
  simulate,
  compressionFor,
  speedOf,
  MASS,
  CP,
} from "../src/physics/catapult.js";
import level from "../src/levels/catapult.js";

const params = (age, values = {}) => {
  const pr = level.profiles[age];
  const init = Object.fromEntries(pr.controls.map((c) => [c.key, c.initial]));
  return { ...pr.fixed, ...init, ...values };
};

const grid = (c) => {
  if (c.options) return c.options.map((o) => o.value);
  const out = [];
  for (let v = c.min; v <= c.max + 1e-9; v += c.step) out.push(Number(v.toFixed(4)));
  return out;
};

function* combos(age) {
  const ctls = level.profiles[age].controls;
  const walk = function* (i, acc) {
    if (i === ctls.length) return yield acc;
    for (const v of grid(ctls[i])) yield* walk(i + 1, { ...acc, [ctls[i].key]: v });
  };
  yield* walk(0, {});
}

describe("spring catapult", () => {
  it("the same spring gives the lighter projectile more speed", () => {
    const v = (proj) => speedOf({ x: 0.06, proj });
    expect(v("eraser")).toBeGreaterThan(v("sharpener"));
    expect(v("sharpener")).toBeGreaterThan(v("weight"));
    expect(v("eraser") / v("weight")).toBeCloseTo(
      Math.sqrt(MASS.weight / MASS.eraser),
      6,
    );
  });

  it("simulation leaves the rail with v0 and follows the parabola", () => {
    for (const proj of Object.keys(MASS)) {
      const p = params("adults", { proj, x: 0.09, angle: 35 });
      const an = analyze(p);
      const run = simulate(p);
      const t = an.tPush + 0.1;
      const st = run.at(t);
      expect(st.x).toBeCloseTo(an.x0 + an.vx * 0.1, 2);
      expect(st.y).toBeCloseTo(an.yAt(st.x), 2);
      const rel = run.events.find((e) => e.type === "release");
      expect(rel.v).toBeCloseTo(an.v0, 9);
    }
  });

  it("simulation and formula agree on the outcome", () => {
    for (const age of ["kids", "teens", "adults"])
      for (const values of combos(age)) {
        const p = params(age, values);
        const an = analyze(p);
        // skip shots that graze a boundary within a millimetre
        const edges = [an.lo, an.hi, CP.booksH + CP.half].map((e) => Math.abs(an.yD - e));
        if (Math.min(...edges) < 1e-3) continue;
        expect(simulate(p).outcome).toBe(an.outcome);
      }
  });

  it("a hit sticks to the target where the formula says", () => {
    const p = params("teens", { x: 0.05, proj: "eraser" });
    const run = simulate(p);
    const hit = run.events.find((e) => e.type === "hit");
    expect(hit.y).toBeCloseTo(analyze(p).yD, 2);
    expect(run.at(run.end).x).toBeCloseTo(p.D, 6);
  });

  it("every age can win and does not win with the starting values", () => {
    for (const age of ["kids", "teens", "adults"]) {
      expect(analyze(params(age)).outcome).not.toBe("success");
      let wins = 0;
      for (const values of combos(age))
        if (analyze(params(age, values)).outcome === "success") wins++;
      expect(wins).toBeGreaterThan(0);
    }
  });

  it("covers all outcomes and stays finite", () => {
    const seen = new Set();
    for (const values of combos("kids")) {
      const p = params("kids", values);
      const run = simulate(p);
      seen.add(run.outcome);
      for (const f of run.frames)
        for (const k of ["x", "y", "vx", "vy", "rot"])
          expect(Number.isFinite(f[k])).toBe(true);
      expect(run.freezeAt).toBeLessThan(run.end);
      expect(Number.isFinite(run.keyTime)).toBe(true);
    }
    expect([...seen].sort()).toEqual(["over", "short", "success"]);
  });

  it("success compressions bracket the hit", () => {
    const p = params("adults", { proj: "eraser", angle: 45 });
    const an = analyze(p);
    const x = (compressionFor(p, an.lo) + compressionFor(p, an.hi)) / 2;
    expect(analyze({ ...p, x }).outcome).toBe("success");
  });
});
