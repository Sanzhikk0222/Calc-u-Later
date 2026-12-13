import { describe, it, expect } from "vitest";
import { analyze, simulate, speedFor, BT } from "../src/physics/boat.js";
import level from "../src/levels/boat.js";

const AGES = ["kids", "teens", "adults"];
const params = (age, values = {}) => {
  const pr = level.profiles[age];
  const init = Object.fromEntries(pr.controls.map((c) => [c.key, c.initial]));
  return { ...pr.fixed, ...init, ...values };
};

// every combination of slider positions for an age
function grid(age) {
  let out = [{}];
  for (const c of level.profiles[age].controls) {
    const next = [];
    for (let v = c.min; v <= c.max + 1e-9; v += c.step)
      for (const o of out) next.push({ ...o, [c.key]: Math.round(v * 100) / 100 });
    out = next;
  }
  return out;
}

describe("jump off a boat", () => {
  it("momentum is shared: m1·v1 = m2·v2", () => {
    const an = analyze({ v: 5, m1: 40, m2: 80, zone: 0.6 });
    expect(an.p1).toBeCloseTo(an.p2, 9);
    expect(an.v1 + an.v2).toBeCloseTo(5 * Math.cos(Math.PI / 4), 9);
    expect(an.v1 / an.v2).toBeCloseTo(2, 9);
  });

  it("a heavier boat gives a longer jump, never longer than from the shore", () => {
    const light = analyze({ v: 5, m1: 40, m2: 30, zone: 0.6 });
    const heavy = analyze({ v: 5, m1: 40, m2: 200, zone: 0.6 });
    expect(heavy.landX).toBeGreaterThan(light.landX);
    expect(heavy.shoreX).toBeGreaterThan(heavy.landX);
  });

  it("the simulation lands where the formula says", () => {
    for (const v of [4.6, 5, 5.5, 6.5])
      for (const m2 of [60, 120, 200]) {
        const p = { v, m1: 40, m2, zone: 3 };
        const an = analyze(p);
        const run = simulate(p);
        const land = run.events.find((e) => e.type === "land");
        expect(run.outcome).toBe(an.outcome);
        if (an.outcome === "success") expect(land.x).toBeCloseTo(an.landX, 2);
        const boat = run.at(run.end).boatX - BT.boatX;
        expect(boat).toBeLessThan(0);
        expect(-boat).toBeLessThanOrEqual(an.drift + 1e-6);
      }
  });

  it("outcomes: splash, success, far", () => {
    const base = { m1: 30, m2: 60, zone: 1.1 };
    const kinds = [3, 3.5, 5, 7.5].map((v) => {
      const run = simulate({ ...base, v });
      const ev = run.events.map((e) => e.type);
      if (run.outcome === "splash") expect(ev).toContain("splash");
      if (run.outcome === "success") expect(ev).toContain("land");
      return run.outcome;
    });
    expect(kinds).toEqual(["splash", "splash", "success", "far"]);
  });

  it("every age can win and does not win with the starting values", () => {
    for (const age of AGES) {
      expect(analyze(params(age)).outcome).not.toBe("success");
      expect(simulate(params(age)).outcome).not.toBe("success");
      const wins = grid(age).filter((v) => analyze(params(age, v)).outcome === "success");
      expect(wins.length).toBeGreaterThan(0);
      const one = params(age, wins[Math.floor(wins.length / 2)]);
      expect(simulate(one).outcome).toBe("success");
    }
  });

  it("the success speeds bracket the zone", () => {
    for (const age of AGES) {
      const p = params(age);
      const an = analyze(p);
      const lo = speedFor(p, an.lo);
      const hi = speedFor(p, an.hi);
      expect(analyze({ ...p, v: (lo + hi) / 2 }).outcome).toBe("success");
    }
  });

  it("no NaN in frames, report or book", () => {
    for (const age of AGES)
      for (const v of grid(age).filter((_, i) => i % 7 === 0)) {
        const p = params(age, v);
        const run = simulate(p);
        for (const f of run.frames.filter((_, i) => i % 20 === 0))
          for (const key of ["x", "y", "boatX", "push"])
            expect(Number.isFinite(f[key])).toBe(true);
        expect(run.freezeAt).toBeLessThan(run.keyTime);
        const rep = level.report(p, run);
        expect(JSON.stringify(rep)).not.toMatch(/NaN/);
        for (const d of ["words", "numbers", "full"])
          expect(JSON.stringify(level.book(p, d))).not.toMatch(/NaN/);
        expect(level.hint(p, run).targets).toEqual(["v"]);
      }
  });
});
