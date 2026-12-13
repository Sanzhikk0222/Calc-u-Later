import { describe, it, expect } from "vitest";
import {
  analyze,
  simulate,
  tauFor,
  slipTau,
  FABRICS,
  TC,
} from "../src/physics/tablecloth.js";
import level from "../src/levels/tablecloth.js";

const params = (age, values = {}) => {
  const pr = level.profiles[age];
  const init = Object.fromEntries(pr.controls.map((c) => [c.key, c.initial]));
  return { ...pr.fixed, ...init, ...values };
};

const grid = (c) => {
  if (c.options) return c.options.map((o) => o.value);
  const out = [];
  for (let i = 0; c.min + i * c.step <= c.max + 1e-9; i++)
    out.push(Number((c.min + i * c.step).toFixed(4)));
  return out;
};

describe("tablecloth and glass", () => {
  it("the glass stops where the formula says", () => {
    for (const cloth of Object.keys(FABRICS))
      for (const tau of [0.05, 0.1, 0.15, 0.2]) {
        const p = { ...params("adults"), tau, cloth };
        const an = analyze(p);
        const run = simulate(p);
        expect(run.outcome).toBe(an.outcome);
        if (an.outcome !== "fell") expect(run.at(run.end).x).toBeCloseTo(an.shift, 3);
      }
  });

  it("a slow pull drags the glass along and drops it", () => {
    const p = params("kids", { tau: 0.8 });
    const an = analyze(p);
    expect(an.stuck).toBe(true);
    const run = simulate(p);
    expect(run.outcome).toBe("fell");
    expect(run.events.some((e) => e.type === "shatter")).toBe(true);
    expect(run.at(run.end).mode).toBe("broken");
  });

  it("a slipping glass that reaches the edge falls too", () => {
    const p = params("teens", { tau: 0.45 });
    expect(analyze(p).stuck).toBe(false);
    expect(simulate(p).outcome).toBe("fell");
  });

  it("mass does not change the result", () => {
    const a = analyze(params("teens", { m: 0.1 }));
    const b = analyze(params("teens", { m: 1 }));
    expect(a.shift).toBe(b.shift);
  });

  it("faster yanks move the glass less", () => {
    const p = params("teens");
    let prev = 0;
    for (let tau = 0.05; tau < slipTau(p); tau += 0.02) {
      const s = analyze({ ...p, tau }).shift;
      expect(s).toBeGreaterThan(prev);
      prev = s;
    }
    const hi = tauFor(p, p.tol);
    expect(analyze({ ...p, tau: hi * 0.98 }).outcome).toBe("success");
    expect(analyze({ ...p, tau: hi * 1.02 }).outcome).toBe("slid");
  });

  it("every age can win and does not win with the starting values", () => {
    for (const age of ["kids", "teens", "adults"]) {
      expect(analyze(params(age)).outcome).not.toBe("success");
      const controls = level.profiles[age].controls;
      let combos = [{}];
      for (const c of controls)
        combos = combos.flatMap((v) => grid(c).map((x) => ({ ...v, [c.key]: x })));
      const wins = combos.filter(
        (v) => analyze(params(age, v)).outcome === "success",
      ).length;
      expect(wins).toBeGreaterThan(0);
      expect(wins).toBeLessThan(combos.length);
    }
  });

  it("frames, texts and charts have no NaN", () => {
    for (const age of ["kids", "teens", "adults"]) {
      for (const tau of [0.05, 0.3, 0.8]) {
        const p = params(age, { tau });
        const run = simulate(p);
        for (const f of run.frames)
          for (const k of ["c", "x", "y", "v", "rot"])
            expect(Number.isFinite(f[k])).toBe(true);
        expect(run.freezeAt).toBeGreaterThan(0);
        expect(run.freezeAt).toBeLessThan(run.end);
        const rep = level.report(p, run);
        expect(rep.rows.flat().join(" ")).not.toMatch(/NaN|undefined/);
        expect(Number.isFinite(rep.bar.hi)).toBe(true);
        const hint = level.hint(p, run);
        expect(hint.tips.length).toBeGreaterThan(0);
        const g = level.graph(p, run, run, run.end);
        for (const s of g.series)
          for (const [x, y] of s.pts)
            expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
        for (const d of ["words", "numbers", "full"])
          expect(JSON.stringify(level.book(p, d))).not.toMatch(/NaN|undefined|∞/);
      }
    }
    expect(TC.clothLen).toBeGreaterThan(TC.edge + TC.under);
  });
});
