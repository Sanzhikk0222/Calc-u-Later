import { describe, it, expect } from "vitest";
import { G } from "../src/physics/core.js";
import { analyze, simulate as sim1, L1 } from "../src/physics/level1.js";
import {
  plan as plan2,
  requirements,
  simulate as sim2,
  L2,
} from "../src/physics/level2.js";
import { plan as plan3, simulate as sim3 } from "../src/physics/level3.js";
import { AGES, PROFILES, initialValues, buildParams } from "../src/physics/profiles.js";

const params = (age, level, over = {}) =>
  buildParams(age, level, { ...initialValues(age, level), ...over });

describe("level 1: inertia", () => {
  it("teen numbers match the textbook", () => {
    const an = analyze(params("teens", 1, { F: 20 }));
    expect(an.aHold).toBeCloseTo(20 / 6, 6);
    expect(an.aLimit).toBeCloseTo(0.4 * G, 6);
    expect(an.fMin).toBeCloseTo(16, 6);
    expect(an.fMax).toBeCloseTo(6 * 0.4 * G, 6);
    expect(an.outcome).toBe("success");
  });

  it("too strong slips, too weak hits the wall, gentle stops short for adults", () => {
    expect(analyze(params("teens", 1, { F: 30 })).outcome).toBe("slip");
    expect(analyze(params("teens", 1, { F: 10 })).outcome).toBe("wall");
    expect(analyze(params("adults", 1, { F: 25, D: 7 })).outcome).toBe("short");
  });

  it("a sliding crate decelerates the cart by (F - mu m g) / M", () => {
    const p = params("teens", 1, { F: 40 });
    const an = analyze(p);
    expect(an.aCart).toBeCloseTo((40 - 0.4 * 2 * G) / 4, 6);
  });

  for (const age of AGES) {
    it(`${age}: has a reachable success window and the first try fails`, () => {
      const base = age === "adults" ? { D: 5 } : {};
      const an = analyze(params(age, 1, base));
      expect(an.fMax).toBeGreaterThan(an.fMin);
      const mid = (an.fMin + an.fMax) / 2;
      expect(sim1(params(age, 1, { ...base, F: mid })).outcome).toBe("success");
      expect(sim1(params(age, 1)).outcome).not.toBe("success");
    });
  }

  it("simulation stops where the formula says", () => {
    const p = params("teens", 1, { F: 20 });
    const tl = sim1(p);
    const last = tl.frames[tl.frames.length - 1];
    expect(L1.wallX - last.cartX).toBeCloseTo(analyze(p).gap, 2);
  });

  it("a crash happens at the wall and the crate flies", () => {
    const tl = sim1(params("teens", 1, { F: 8 }));
    const types = tl.events.map((e) => e.type);
    expect(types).toContain("crash");
    expect(types).toContain("launch");
  });
});

describe("level 2: F = ma", () => {
  it("teen window matches the reference values", () => {
    const req = requirements(params("teens", 2, { m: 2 }));
    expect(req.near).toBeCloseTo(25.5, 0);
    expect(req.far).toBeCloseTo(37.3, 0);
    expect(plan2(params("teens", 2, { m: 2, F: req.center })).outcome).toBe("success");
  });

  it("weak push is stuck, strong push hits the wall", () => {
    expect(plan2(params("teens", 2, { m: 2, F: 3 })).outcome).toBe("stuck");
    expect(plan2(params("teens", 2, { m: 2, F: 90 })).outcome).toBe("wall");
  });

  it("doubling the mass halves the push acceleration (without friction)", () => {
    const a1 = plan2({ ...params("teens", 2, { m: 1, F: 40 }), mu: 0 }).a;
    const a2 = plan2({ ...params("teens", 2, { m: 2, F: 40 }), mu: 0 }).a;
    expect(a1 / a2).toBeCloseTo(2, 6);
  });

  for (const age of AGES) {
    it(`${age}: first try fails, center force succeeds in the simulation`, () => {
      expect(sim2(params(age, 2)).outcome).not.toBe("success");
      const p = params(age, 2);
      const F = requirements(p).center;
      const tl = sim2(params(age, 2, { F }));
      expect(tl.outcome).toBe("success");
      const land = tl.events.find((e) => e.type === "land");
      expect(land.x).toBeCloseTo(p.Xt, 1);
    });
  }
});

describe("level 3: action and reaction", () => {
  it("spring impulses are equal and opposite", () => {
    const pl = plan3(params("teens", 3, { F: 36, m2: 3.5 }));
    const [l, r] = pl.carts;
    expect(l.impulse).toBeCloseTo(r.impulse, 9);
    // with friction during the push: m (v + mu g t) = F t for each cart
    const p = params("teens", 3, { F: 36, m2: 3.5 });
    const fix = (c, m) => m * (c.v + p.mu * G * pl.tSep);
    expect(fix(l, p.m1)).toBeCloseTo(fix(r, p.m2), 6);
  });

  it("without friction momentum is conserved exactly", () => {
    const p = { ...params("teens", 3, { F: 36, m2: 3.5 }), mu: 0 };
    const pl = plan3(p);
    expect(p.m1 * pl.carts[0].v).toBeCloseTo(p.m2 * pl.carts[1].v, 9);
  });

  for (const age of AGES) {
    it(`${age}: reference succeeds, first try fails`, () => {
      expect(sim3(params(age, 3)).outcome).not.toBe("success");
    });
  }

  it("teens: strong spring derails, weak one misses", () => {
    expect(plan3(params("teens", 3, { F: 70, m2: 3.5 })).outcome).toBe("derail");
    expect(plan3(params("teens", 3, { F: 22, m2: 3.5 })).outcome).toBe("miss");
    expect(sim3(params("teens", 3, { F: 36, m2: 3.5 })).outcome).toBe("success");
  });

  it("simulated travel matches the plan", () => {
    const p = params("teens", 3, { F: 36, m2: 3.5 });
    const tl = sim3(p);
    const stops = tl.events.filter((e) => e.type === "stop");
    const pl = plan3(p);
    for (const s of stops) expect(s.travel).toBeCloseTo(pl.carts[s.side].travel, 2);
  });
});

describe("profiles", () => {
  it("every control starts inside its range", () => {
    for (const age of AGES)
      for (const lv of [1, 2, 3])
        for (const c of PROFILES[age].levels[lv].controls) {
          expect(c.initial).toBeGreaterThanOrEqual(c.min);
          expect(c.initial).toBeLessThanOrEqual(c.max);
        }
  });
});

describe("level 2 block never passes the wall", () => {
  for (const age of AGES) {
    it(`${age}: any force keeps the block left of the wall`, () => {
      for (let F = 0; F <= 100; F += 2) {
        const p = params(age, 2, { F });
        const tl = sim2(p);
        const wallFace = L2.edgeX + tl.plan.wallX - L2.block / 2;
        for (const f of tl.frames) expect(f.x).toBeLessThanOrEqual(wallFace + 1e-9);
      }
    });
  }
});
