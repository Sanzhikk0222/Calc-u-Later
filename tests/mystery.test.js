import { describe, it, expect } from "vitest";
import { analyze, simulate, forceFor, massFrom, MY } from "../src/physics/mystery.js";
import level from "../src/levels/mystery.js";
import { addLevelTexts } from "../src/core/i18n.js";

addLevelTexts(level.id, level.text);

const AGES = ["kids", "teens", "adults"];

const params = (age, values = {}) => {
  const pr = level.profiles[age];
  const init = Object.fromEntries(pr.controls.map((c) => [c.key, c.initial]));
  return { ...pr.fixed, ...init, ...values };
};

const grid = (c) => {
  const out = [];
  for (let v = c.min; v <= c.max + 1e-9; v += c.step) out.push(+v.toFixed(4));
  return out;
};

describe("mystery mass", () => {
  it("simulation stops where the formula says", () => {
    for (const age of AGES)
      for (const F of [8, 15, 25, 40]) {
        const p = params(age, { F });
        const run = simulate(p);
        const an = analyze(p);
        expect(run.at(run.end).x).toBeCloseTo(an.stopX, 1);
        expect(run.at(MY.T).v).toBeCloseTo(an.v1, 2);
        expect(run.outcome).toBe(an.outcome);
      }
  });

  it("the push slope gives the hidden mass back", () => {
    for (const age of AGES) {
      const p = params(age, { F: 20 });
      const run = simulate(p);
      const a = (run.at(0.4).v - run.at(0.1).v) / 0.3;
      expect(massFrom(p.F, a, p.mu0 ?? 0)).toBeCloseTo(p.m, 2);
    }
  });

  it("the push always ends before the carpet", () => {
    for (const age of AGES) {
      const F = level.profiles[age].controls[0].max;
      expect(analyze(params(age, { F })).x1).toBeLessThan(MY.carpet);
    }
  });

  it("every age can win and does not win with the starting values", () => {
    for (const age of AGES) {
      expect(analyze(params(age)).outcome).not.toBe("success");
      const wins = grid(level.profiles[age].controls[0]).filter(
        (F) => analyze(params(age, { F })).outcome === "success",
      );
      expect(wins.length).toBeGreaterThan(0);
    }
  });

  it("the right guess makes the forecast come true", () => {
    for (const age of ["teens", "adults"]) {
      const g = level.profiles[age].controls[1];
      expect(grid(g)).toContain(params(age).m);
      expect(params(age).guess).not.toBe(params(age).m);
    }
  });

  it("weak pushes fall short, strong ones overshoot or hit the pillows", () => {
    for (const age of AGES) {
      const c = level.profiles[age].controls[0];
      expect(analyze(params(age, { F: c.min })).outcome).toBe("short");
      const strong = analyze(params(age, { F: c.max }));
      expect(strong.outcome).toBe("far");
      const run = simulate(params(age, { F: c.max }));
      expect(run.at(run.end).x).toBeLessThanOrEqual(MY.end - MY.cartLen / 2 + 1e-9);
    }
  });

  it("the success force range brackets the target", () => {
    for (const age of AGES) {
      const p = params(age);
      const an = analyze(p);
      const F = (forceFor(p, an.lo) + forceFor(p, an.hi)) / 2;
      expect(analyze({ ...p, F }).outcome).toBe("success");
    }
  });

  it("no NaN anywhere on the control grid", () => {
    for (const age of AGES)
      for (const F of grid(level.profiles[age].controls[0])) {
        const an = analyze(params(age, { F }));
        for (const v of Object.values(an))
          if (typeof v === "number") expect(Number.isFinite(v)).toBe(true);
      }
  });

  it("report and hint have texts for every outcome", () => {
    for (const age of AGES)
      for (const F of [5, 60]) {
        const p = params(age, { F });
        const run = simulate(p);
        const r = level.report(p, run);
        expect(r.title).not.toMatch(/^lv\./);
        expect(r.rows.length).toBe(3);
        const h = level.hint(p, run);
        expect(h.targets).toEqual(["F"]);
        expect(h.tips.length).toBe(2);
      }
  });
});
