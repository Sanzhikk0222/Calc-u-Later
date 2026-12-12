import { plan, requirements, simulate, L2 } from "../physics/level2.js";
import { G, fallTime } from "../physics/core.js";
import { COLORS } from "../render/pencil.js";
import { crate, ground, ledge, brickLayout, wall, target } from "../render/props.js";
import { t, fmt, unit } from "../core/i18n.js";

const WALL_W = 0.5;
const bricks = brickLayout(WALL_W, L2.wallH);
let gone = new Set();
const E = L2.edgeX;

function path(p, steps = 40) {
  const pl = plan(p);
  if (pl.outcome === "stuck") return [];
  const ang = p.angle || 0;
  const vx = pl.speed * Math.cos(ang);
  const vy = pl.speed * Math.sin(ang);
  const T = fallTime(p.h, vy);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const tt = (i / steps) * T;
    const x = E + vx * tt;
    if (x > E + pl.wallX - L2.block / 2) break;
    pts.push([x, p.h + vy * tt - 0.5 * G * tt * tt + L2.block / 2]);
  }
  return pts;
}

export default {
  id: 2,
  sim(p) {
    gone = new Set();
    return simulate(p);
  },
  world(p) {
    const wallX = E + p.Xt + p.tol + L2.wallGap;
    return {
      x0: E - p.d - 2.1,
      x1: wallX + WALL_W + 1,
      y0: -0.7,
      y1: Math.max(3.9, p.h + 2.6),
      keep: { x0: wallX, x1: wallX + WALL_W, y1: L2.wallH },
    };
  },
  paramKey: { F: "F2" },
  floorAt: (p, x) => (x < E ? p.h : 0),

  drawStatic(pen, p) {
    const w = this.world(p);
    const wallX = E + p.Xt + p.tol + L2.wallGap;
    pen.put(`ledge${p.h}`, ledge(E - w.x0 + 9, p.h), E, p.h);
    pen.put("ground2", ground(0, w.x1 - E + 9), E, 0);
    pen.put(`target${p.tol}`, target(p.tol), E + p.Xt, 0.02);
    pen.put(`wall2-${gone.size}`, wall(bricks, gone), wallX, 0);
    pen.dashed(
      [
        [E, -0.35],
        [E + p.Xt, -0.35],
      ],
      COLORS.soft,
      1.4,
      [5, 6],
    );
    pen.text(`${fmt(p.Xt)} ${unit("m")}`, E + p.Xt / 2, -0.58, {
      size: 17,
      color: COLORS.soft,
    });
  },

  drawIdle(pen, p, values, time) {
    const x0 = E - p.d;
    const s = 1 + Math.sin(time * 3) * 0.01;
    pen.put(`block${p.m}`, crate(blockSize(p)), x0, p.h + (blockSize(p) / 2) * s, 0);
    pen.text(`${fmt(p.m)} ${unit("kg")}`, x0, p.h + blockSize(p) + 0.3, { size: 18 });
    const len = Math.min(2.2, p.F * 0.035);
    pen.arrow(
      x0 - blockSize(p) / 2 - len - 0.08,
      p.h + blockSize(p) / 2,
      len,
      0,
      COLORS.force,
    );
    pen.text("F", x0 - blockSize(p) / 2 - len / 2, p.h + blockSize(p) / 2 + 0.3, {
      color: COLORS.force,
      size: 22,
    });
    if (this.preview === "path" || this.preview === "values") {
      const pl = plan(p);
      const col = pl.outcome === "success" ? COLORS.acc : COLORS.force;
      const pts = path(p);
      pen.dashed(
        pts.slice(0, this.preview === "path" ? pts.length : Math.ceil(pts.length * 0.35)),
        col,
        2.2,
      );
      if (this.preview === "values" && pl.outcome !== "stuck") {
        pen.text(`a = ${fmt(pl.a)} ${unit("ms2")}`, E - p.d / 2, p.h + 1.6, {
          color: COLORS.acc,
          size: 19,
        });
      }
    }
  },

  drawFrame(pen, p, st, run, simT, fx) {
    const b = blockSize(p);
    const speed = Math.hypot(st.v, st.vy);
    const ghosts = fx.trail("block", st.x, st.y + b / 2, st.rot, speed, simT);
    ghosts.forEach((g, i) =>
      pen.put(`block${p.m}`, crate(b), g.x, g.y, g.rot, { alpha: 0.12 + i * 0.05 }),
    );
    pen.put(`block${p.m}`, crate(b), st.x + st.strain, st.y + b / 2, st.rot);
    if (st.phase === "push" || st.phase === "strain") {
      const len = Math.min(2.2, p.F * 0.035);
      pen.arrow(st.x - b / 2 - len - 0.08, st.y + b / 2, len, 0, COLORS.force);
    }
    if (st.phase === "push" && run.plan.a > 0) {
      pen.arrow(st.x, st.y + b + 0.35, Math.min(2, run.plan.a * 0.06), 0, COLORS.acc);
    }
    if (st.phase === "fly") {
      pen.arrow(st.x, st.y + b / 2, st.v * 0.15, st.vy * 0.15, COLORS.vel, 2.5);
      fx.speedLines(st.x, st.y + b / 2, st.v, 0.6);
    }
  },

  onStart(run, sound) {
    if (run.plan.outcome !== "stuck") setTimeout(() => sound.play("push"), 0);
  },
  onEvent(ev, run, fx, sound, p) {
    if (ev.type === "push") sound.play("block-slide", { volume: 0.7 });
    if (ev.type === "strain") sound.play("block-slide", { volume: 0.5, pitch: 0.6 });
    if (ev.type === "launch") sound.play("flight", { volume: 0.7 });
    if (ev.type === "crash") {
      sound.play("brick-hit");
      const wallX = E + run.plan.wallX;
      for (const b of bricks) if (b.y < 2 && Math.random() < 0.55) gone.add(b.id);
      fx.burstBricks(wallX + 0.25, 0.3, 1, 18);
    }
    if (ev.type === "land") {
      const hit = Math.abs(ev.x - p.Xt) <= p.tol;
      sound.play(hit ? "target-hit" : "box-drop");
      fx.dust(E + ev.x, 0, hit ? 10 : 6);
      if (hit) fx.chips(E + ev.x, 0.2, 10, COLORS.acc);
    }
  },
  focus(p, st) {
    return { x: Math.max(E, st.x), y: Math.max(1, st.y) };
  },

  book(p, display) {
    const pl = plan(p);
    const verdict = {
      stuck: [t("l2.book.stuck"), "c-force"],
      short: [t("l2.book.short"), "c-force"],
      long: [t("l2.book.long"), "c-force"],
      wall: [t("l2.book.wall"), "c-force"],
      success: [t("l2.book.ok"), "c-acc"],
    }[pl.outcome];
    if (display === "words") {
      const note =
        pl.outcome === "success"
          ? t("l2.book.kidsOk")
          : pl.outcome === "wall" || pl.outcome === "long"
            ? t("l2.book.kidsStrong")
            : t("l2.book.kidsWeak");
      return {
        formula: `<span class="c-force">${t("game.params.F2")}</span> → <span class="c-acc">${t("l2.book.accel")}</span> → ${t("l2.book.range")}`,
        rows: [
          [t("game.params.F2"), `${fmt(p.F, 0)} ${unit("N")}`],
          [verdict[0], "", verdict[1]],
        ],
        note,
      };
    }
    return {
      formula: `<i class="c-acc">a</i> = <i class="c-force">F</i> / <i>m</i> − μ<i>g</i>`,
      rows: [
        [t("l2.book.accel"), `${fmt(pl.a)} ${unit("ms2")}`],
        [`${t("l2.book.speed")} √(2ad)`, `${fmt(pl.speed)} ${unit("ms")}`],
        [t("l2.book.flight"), `${fmt(pl.tFlight || 0, 2)} ${unit("s")}`],
        [t("l2.book.range"), `${fmt(pl.range)} ${unit("m")}`],
        [verdict[0], `${t("l2.book.target")} ${fmt(p.Xt)} ${unit("m")}`, verdict[1]],
      ],
      note: t("l2.book.rule"),
    };
  },

  report(p, run) {
    const pl = run.plan;
    const req = requirements(p);
    const r = t(`l2.report.${pl.outcome}`);
    const rows = [
      [
        t("l2.book.accel"),
        `a = ${fmt(p.F, 0)}/${fmt(p.m)} − ${fmt(p.mu, 2)}·${fmt(G, 2)} = ${fmt(pl.a)} ${unit("ms2")}`,
      ],
      [
        t("l2.book.speed"),
        `v = √(2·${fmt(pl.a)}·${fmt(p.d)}) = ${fmt(pl.speed)} ${unit("ms")}`,
      ],
      [
        t("l2.book.range"),
        `${fmt(pl.range)} ${unit("m")} / ${fmt(p.Xt)} ± ${fmt(p.tol, 2)} ${unit("m")}`,
      ],
    ];
    const more = pl.outcome === "short" || pl.outcome === "stuck";
    return {
      title: r.title,
      why: r.why,
      rows,
      bar: {
        lo: req.near,
        hi: req.far,
        you: p.F,
        min: 0,
        max: Math.max(req.far * 1.6, p.F * 1.15),
        unit: unit("N"),
      },
      tip:
        pl.outcome === "success"
          ? ""
          : t(more ? "l2.report.tipMore" : "l2.report.tipLess"),
    };
  },
};

function blockSize(p) {
  return Math.min(0.9, 0.42 + p.m * 0.1);
}
