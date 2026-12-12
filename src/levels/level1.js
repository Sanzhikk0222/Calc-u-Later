import { analyze, simulate, L1 } from "../physics/level1.js";
import { G } from "../physics/core.js";
import { COLORS } from "../render/pencil.js";
import { cart, crate, ground, brickLayout, wall, zoneMark } from "../render/props.js";
import { t, fmt, unit } from "../core/i18n.js";

const WALL_W = 0.5;
const WALL_H = 3.4;
const bricks = brickLayout(WALL_W, WALL_H);
let gone = new Set();

const startX = (p) => L1.wallX - p.D - L1.run;

export default {
  id: 1,
  sim(p) {
    gone = new Set();
    return simulate(p);
  },
  world(p) {
    return {
      x0: startX(p) - L1.cartLen - 0.6,
      x1: L1.wallX + WALL_W + 1.2,
      y0: -0.7,
      y1: 4.2,
      // the wall must never hide under the textbook
      keep: { x0: L1.wallX, x1: L1.wallX + WALL_W, y1: WALL_H },
    };
  },
  paramKey: { F: "F1", D: "D" },

  drawStatic(pen, p) {
    const w = this.world(p);
    pen.put("ground1", ground(w.x0 - 9, w.x1 + 9), 0, 0, 0, { still: false });
    pen.put(`zone${p.tol}`, zoneMark(p.tol, "rgba(58,113,55,0.55)"), L1.wallX - p.tol, 0);
    pen.put(`wall${gone.size}`, wall(bricks, gone), L1.wallX, 0);
    const bx = L1.wallX - p.D;
    pen.dashed(
      [
        [bx, 0],
        [bx, 2.2],
      ],
      COLORS.soft,
      1.5,
      [6, 7],
    );
    pen.text("▼", bx, 2.35, { size: 16, color: COLORS.soft });
  },

  drawIdle(pen, p, values, time) {
    const x = startX(p);
    const bob = Math.sin(time * 2) * 0.01;
    drawCart(pen, p, x, L1.deckH, 0, x - L1.margin - L1.crate / 2, bob);
    pen.arrow(x + 0.2, L1.deckH + 0.55, p.v0 * 0.4, 0, COLORS.vel);
    pen.text(`v = ${fmt(p.v0)} ${unit("ms")}`, x + 0.2 + p.v0 * 0.2, L1.deckH + 0.95, {
      color: COLORS.vel,
      size: 20,
    });
    const an = analyze(p);
    const mode = this.preview;
    if (mode === "path" || mode === "values") {
      const bx = L1.wallX - p.D;
      const end = Math.min(L1.wallX, bx + an.stopDist);
      const col = an.outcome === "success" ? COLORS.acc : COLORS.force;
      pen.dashed(
        [
          [bx, -0.35],
          [end, -0.35],
        ],
        col,
        2.4,
      );
      pen.text(an.hitsWall ? "✕" : "|", end, -0.35, { color: col, size: 22 });
      if (mode === "values") {
        pen.text(
          `${fmt(Math.min(an.stopDist, 99))} ${unit("m")}`,
          (bx + end) / 2,
          -0.62,
          { color: col, size: 18 },
        );
      }
    }
  },

  drawFrame(pen, p, st, run, simT, fx) {
    const cx = st.cartX - L1.cartLen / 2;
    pen.put(
      "cart1",
      cart(L1.cartLen, L1.deckH),
      cx,
      0,
      st.phase === "crashed" ? 0.03 : 0,
    );
    const cy = st.crateY + L1.crate / 2;
    const ghosts = fx.trail("crate", st.crateX, cy, st.crateA, Math.abs(st.crateV), simT);
    ghosts.forEach((g, i) =>
      pen.put("crate1", crate(L1.crate), g.x, g.y, g.rot, { alpha: 0.12 + i * 0.05 }),
    );
    pen.put("crate1", crate(L1.crate), st.crateX, cy, st.crateA);
    fx.speedLines(cx, 0.45, st.cartV);
    if (st.phase === "cruise" || st.phase === "brake") {
      pen.arrow(st.cartX + 0.15, L1.deckH + 0.55, st.cartV * 0.4, 0, COLORS.vel);
    }
    if (st.phase === "brake") {
      const len = Math.min(2.4, p.F * 0.05);
      pen.arrow(cx - L1.cartLen / 2 - 0.1, 0.3, -len, 0, COLORS.force);
    }
  },

  onStart(run, sound) {
    sound.loop("cart-roll", 0.45);
  },
  onStop(sound) {
    sound.stopLoop("cart-roll");
  },
  onEvent(ev, run, fx, sound) {
    if (ev.type === "brake") sound.play("brake", { volume: 0.55 });
    if (ev.type === "slip") sound.play("box-slide", { volume: 0.8 });
    if (ev.type === "stop" || ev.type === "crash") sound.stopLoop("cart-roll");
    if (ev.type === "crash") {
      sound.play("wall-crash");
      for (const b of bricks)
        if (b.y > 0.4 && b.y < 2.2 && Math.random() < 0.75) gone.add(b.id);
      fx.burstBricks(L1.wallX + 0.25, 0.6, 1, 16);
      fx.chips(L1.wallX - 0.2, 0.9, 8);
    }
    if (ev.type === "land") {
      sound.play("box-drop");
      fx.dust(ev.x, 0, 8);
    }
  },
  focus(p, st) {
    return { x: (st.cartX + L1.wallX) / 2, y: 1.2 };
  },

  book(p, display) {
    const an = analyze(p);
    const ok = (b) => (b ? "c-acc" : "c-force");
    if (display === "words") {
      const note = an.slips
        ? t("l1.book.kidsHard")
        : an.hitsWall
          ? t("l1.book.kidsFar")
          : t("l1.book.kidsOk");
      return {
        formula: `<span class="c-force">${t("game.params.F1")}</span> → <span class="c-acc">${t("l1.book.aCart")}</span>`,
        rows: [
          [t("game.params.F1"), `${fmt(p.F, 0)} ${unit("N")}`],
          [an.slips ? t("l1.book.slips") : t("l1.book.holds"), "", ok(!an.slips)],
          [an.hitsWall ? t("l1.book.crash") : t("l1.book.fits"), "", ok(!an.hitsWall)],
        ],
        note,
      };
    }
    const rows = [
      [`${t("l1.book.aCart")} a = F/(M+m)`, `${fmt(an.aHold)} ${unit("ms2")}`],
      [`${t("l1.book.aLimit")} μg`, `${fmt(an.aLimit)} ${unit("ms2")}`],
      [
        an.slips ? t("l1.book.slips") : t("l1.book.holds"),
        an.slips ? "a > μg" : "a ≤ μg",
        ok(!an.slips),
      ],
      [`${t("l1.book.stop")} v²/2a`, `${fmt(Math.min(an.stopDist, 99))} ${unit("m")}`],
      [t("l1.book.room"), `${fmt(p.D)} ${unit("m")}`, ok(!an.hitsWall)],
    ];
    return {
      formula:
        display === "full"
          ? `<i class="c-acc">a</i> = <i class="c-force">F</i> / (<i>M</i> + <i>m</i>) ≤ μ<i>g</i>`
          : `<i class="c-force">F</i> = (<i>M</i> + <i>m</i>) · <i class="c-acc">a</i>`,
      rows,
      note: t("l1.book.rule"),
    };
  },

  report(p, run) {
    const an = analyze(p);
    const o = run.outcome;
    const r = t(`l1.report.${o}`);
    const rows = [
      [
        t("l1.book.aCart"),
        `a = ${fmt(p.F, 0)}/${fmt(p.M + p.m, 0)} = ${fmt(an.aHold)} ${unit("ms2")}`,
      ],
      [
        t("l1.book.aLimit"),
        `μg = ${fmt(p.mu, 2)}·${fmt(G, 2)} = ${fmt(an.aLimit)} ${unit("ms2")}`,
      ],
      [
        t("l1.book.stop"),
        `${fmt(Math.min(an.stopDist, 99))} ${unit("m")} / ${fmt(p.D)} ${unit("m")}`,
      ],
    ];
    const tip = { slip: "tipSlip", wall: "tipWall", short: "tipShort" }[o];
    return {
      title: r.title,
      why: r.why,
      rows,
      bar: {
        lo: an.fMin,
        hi: an.fMax,
        you: p.F,
        min: 0,
        max: Math.max(an.fMax * 1.6, p.F * 1.15, 10),
        unit: unit("N"),
      },
      tip: tip ? t(`l1.report.${tip}`) : "",
    };
  },
};

function drawCart(pen, p, frontX, deckY, rot, crateX) {
  pen.put("cart1", cart(L1.cartLen, L1.deckH), frontX - L1.cartLen / 2, 0, rot);
  pen.put("crate1", crate(L1.crate), crateX, deckY + L1.crate / 2, 0);
}
