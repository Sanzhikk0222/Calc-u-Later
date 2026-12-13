import { describe, it, expect } from "vitest";
import { analyze, simulate, massFor, RK } from "../src/physics/rocket.js";
import level from "../src/levels/rocket.js";

const params = (age, values = {}) => {
  const pr = level.profiles[age];
  const init = Object.fromEntries(pr.controls.map((c) => [c.key, c.initial]));
  return level.params(pr.fixed, { ...init, ...values }, age);
};

const grid = (c) => {
  if (c.options) return c.options.map((o) => o.value);
  const out = [];
  for (let v = c.min; v <= c.max + 1e-9; v += c.step) out.push(Number(v.toFixed(4)));
  return out;
};

function* combos(controls, acc = {}) {
  if (!controls.length) return yield acc;
  const [c, ...rest] = controls;
  for (const v of grid(c)) yield* combos(rest, { ...acc, [c.key]: v });
}

describe("rocket cart", () => {
  it("simulation stops where the formula says", () => {
    for (const n of [1, 2, 3, 4, 5])
      for (const [m, u] of [
        [0.5, 3],
        [1, 6],
        [1.6, 8],
      ]) {
        const p = { m, u, n, Xt: 4, tol: 0.3 };
        const run = simulate(p);
        const an = analyze(p);
        expect(run.at(run.end).x).toBeCloseTo(an.stopX, 6);
        expect(run.outcome).toBe(an.outcome);
      }
  });

  it("each throw adds m·u / M_after and keeps momentum", () => {
    const p = { m: 1.2, u: 7, n: 4, Xt: 4, tol: 0.3 };
    const run = simulate(p);
    const throws = run.events.filter((e) => e.type === "throw");
    expect(throws).toHaveLength(4);
    let mass = RK.cartM + RK.weights * p.m;
    for (const ev of throws) {
      const before = run.frames[Math.round(ev.t * 240) - 1].v;
      const vCart = ev.v - ev.dv; // speed right before the throw
      mass -= p.m;
      expect(ev.dv).toBeCloseTo((p.m * p.u) / mass, 10);
      // (M + m)·v = M·v' + m·(v − u)
      expect((mass + p.m) * vCart).toBeCloseTo(mass * ev.v + p.m * (vCart - p.u), 9);
      expect(before).toBeGreaterThanOrEqual(vCart - 1e-9);
    }
  });

  it("thrown weights land behind the cart", () => {
    const run = simulate({ m: 1, u: 6, n: 5, Xt: 4, tol: 0.3 });
    const last = run.at(run.end);
    expect(run.events.filter((e) => e.type === "land")).toHaveLength(5);
    for (let j = 0; j < RK.weights; j++) expect(last[`wx${j}`]).toBeLessThan(0);
  });

  it("names short and far outcomes", () => {
    expect(analyze({ m: 1, u: 6, n: 1, Xt: 4.8, tol: 0.7 }).outcome).toBe("short");
    expect(analyze({ m: 1, u: 6, n: 4, Xt: 4.8, tol: 0.7 }).outcome).toBe("success");
    expect(analyze({ m: 1, u: 6, n: 5, Xt: 4.8, tol: 0.7 }).outcome).toBe("far");
  });

  it("every age can win and does not win with the starting values", () => {
    for (const age of ["kids", "teens", "adults"]) {
      expect(analyze(params(age)).outcome).not.toBe("success");
      let wins = 0;
      for (const values of combos(level.profiles[age].controls)) {
        const an = analyze(params(age, values));
        expect(Number.isFinite(an.stopX)).toBe(true);
        if (an.outcome === "success") wins++;
      }
      expect(wins).toBeGreaterThan(0);
    }
  });

  it("level sim agrees with the formula and has no NaN", () => {
    for (const age of ["kids", "teens", "adults"]) {
      const p = params(age);
      const run = level.sim(p);
      for (const f of run.frames)
        for (const v of Object.values(f)) expect(Number.isNaN(v)).toBe(false);
      expect(run.outcome).toBe(analyze(p).outcome);
      expect(run.freezeAt).toBeGreaterThan(0);
      expect(run.keyTime).toBeLessThanOrEqual(run.end);
    }
  });

  it("success masses bracket the target", () => {
    const p = params("teens", { n: 3 });
    const an = analyze(p);
    const m = (massFor(p, an.lo) + massFor(p, an.hi)) / 2;
    expect(analyze({ ...p, m }).outcome).toBe("success");
  });
});
