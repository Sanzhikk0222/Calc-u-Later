import { describe, it, expect } from "vitest";
import { analyze, simulate, speedFor, SURFACES } from "../src/physics/braking.js";
import level from "../src/levels/braking.js";

const params = (age, values = {}) => {
  const pr = level.profiles[age];
  const init = Object.fromEntries(pr.controls.map((c) => [c.key, c.initial]));
  return { ...pr.fixed, ...init, ...values };
};

describe("braking distance", () => {
  it("simulation stops where the formula says", () => {
    for (const surface of Object.keys(SURFACES))
      for (const v of [1.5, 3, 5]) {
        const p = { ...params("teens"), v, surface };
        const run = simulate(p);
        const last = run.at(run.end);
        expect(last.crateX).toBeCloseTo(analyze(p).stopX, 1);
        expect(run.outcome).toBe(analyze(p).outcome);
      }
  });

  it("every age can win and does not win with the starting values", () => {
    for (const age of ["kids", "teens", "adults"]) {
      expect(analyze(params(age)).outcome).not.toBe("success");
      const [speed, surface] = level.profiles[age].controls;
      let wins = 0;
      for (let v = speed.min; v <= speed.max + 1e-9; v += speed.step)
        for (const o of surface.options)
          if (analyze(params(age, { v, surface: o.value })).outcome === "success") wins++;
      expect(wins).toBeGreaterThan(0);
    }
  });

  it("success speeds bracket the target", () => {
    const p = params("teens", { surface: "ice" });
    const an = analyze(p);
    const lo = speedFor(p, an.lo);
    const hi = speedFor(p, an.hi);
    expect(analyze({ ...p, v: (lo + hi) / 2 }).outcome).toBe("success");
  });
});
