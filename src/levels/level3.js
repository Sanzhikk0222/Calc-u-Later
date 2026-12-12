import { plan, simulate, L3 } from "../physics/level3.js";
import { COLORS, pen as penOpts } from "../render/pencil.js";
import { cart, ground, rail, zoneMark, flag, springPoints } from "../render/props.js";
import { t, fmt, unit } from "../core/i18n.js";

const H = L3.railH;
const startPos = () => [L3.center - L3.cart / 2 - 0.05, L3.center + L3.cart / 2 + 0.05];
const cartLen = (m) => Math.min(1.7, 0.85 + m * 0.11);

export default {
  id: 3,
  sim: (p) => simulate(p),
  world(p) {
    const [a, b] = startPos();
    return { x0: a - p.railL - 1.6, x1: b + p.railR + 1.6, y0: -0.6, y1: 3.6 };
  },
  paramKey: { F: "F3" },
  floorAt: () => 0,

  drawStatic(pen, p) {
    const w = this.world(p);
    const [a, b] = startPos();
    const l0 = a - p.railL;
    pen.put("ground3", ground(w.x0 - 9, w.x1 + 9), 0, 0);
    pen.put(`rail${p.railL + p.railR}`, rail(b + p.railR - l0, H), l0, H);
    const z = (x0, x1, key) =>
      pen.put(`z${key}${x1 - x0}`, zoneMark(x1 - x0, "rgba(58,113,55,0.6)"), x0, H);
    z(a - p.zoneL[1], a - p.zoneL[0], "L");
    z(b + p.zoneR[0], b + p.zoneR[1], "R");
    pen.put("flagL", flag(COLORS.acc), a - (p.zoneL[0] + p.zoneL[1]) / 2, H);
    pen.put("flagR", flag(COLORS.acc), b + (p.zoneR[0] + p.zoneR[1]) / 2, H);
  },

  drawIdle(pen, p, values, time) {
    const [a, b] = startPos();
    const squeeze = 0.5 + Math.sin(time * 4) * 0.02;
    drawPair(pen, p, a, b, H, H, 0, 0, squeeze);
    const fl = Math.min(2, p.F * 0.035);
    const l1 = cartLen(p.m1);
    const l2 = cartLen(p.m2);
    pen.arrow(a - l1 / 2 - 0.1, H + 0.45, -fl, 0, COLORS.force);
    pen.arrow(b + l2 / 2 + 0.1, H + 0.45, fl, 0, COLORS.force);
    pen.text("−F", a - l1 / 2 - 0.35, H + 0.75, { color: COLORS.force, size: 20 });
    pen.text("+F", b + l2 / 2 + 0.35, H + 0.75, { color: COLORS.force, size: 20 });
    if (this.preview === "path" || this.preview === "values") {
      const pl = plan(p);
      pl.carts.forEach((c, i) => {
        if (!Number.isFinite(c.travel)) return;
        const dir = i ? 1 : -1;
        const x0 = i ? b : a;
        const col = c.zone === "ok" ? COLORS.acc : COLORS.force;
        const end = x0 + dir * Math.min(c.travel, (i ? p.railR : p.railL) + 0.6);
        pen.dashed(
          [
            [x0, H - 0.3],
            [end, H - 0.3],
          ],
          col,
          2.2,
        );
        if (this.preview === "values")
          pen.text(`${fmt(c.travel)} ${unit("m")}`, (x0 + end) / 2, H - 0.55, {
            color: col,
            size: 17,
          });
      });
    }
  },

  drawFrame(pen, p, st, run, simT, fx) {
    drawPair(pen, p, st.x1, st.x2, st.y1, st.y2, st.r1, st.r2, st.spring * 0.5);
    if (st.phase === "push") {
      const fl = Math.min(2, p.F * 0.035);
      pen.arrow(st.x1 - cartLen(p.m1) / 2 - 0.1, H + 0.45, -fl, 0, COLORS.force);
      pen.arrow(st.x2 + cartLen(p.m2) / 2 + 0.1, H + 0.45, fl, 0, COLORS.force);
    }
    const f = run.frames;
    const i = Math.max(1, Math.min(f.length - 1, Math.round(simT * 240)));
    const v1 = (f[i].x1 - f[i - 1].x1) * 240;
    const v2 = (f[i].x2 - f[i - 1].x2) * 240;
    if (st.phase !== "wait") {
      if (Math.abs(v1) > 0.2)
        pen.arrow(st.x1, st.y1 + 1.15, v1 * 0.3, 0, COLORS.vel, 2.5);
      if (Math.abs(v2) > 0.2)
        pen.arrow(st.x2, st.y2 + 1.15, v2 * 0.3, 0, COLORS.vel, 2.5);
    }
    fx.speedLines(st.x1, st.y1 + 0.3, v1, 0.5);
    fx.speedLines(st.x2, st.y2 + 0.3, v2, 0.5);
  },

  onEvent(ev, run, fx, sound) {
    if (ev.type === "release") {
      sound.play("spring-load", { volume: 0.6 });
      setTimeout(() => sound.play("spring-release"), 60);
    }
    if (ev.type === "strain") sound.play("spring-load", { volume: 0.5, pitch: 0.7 });
    if (ev.type === "separate") sound.loop("cart-roll", 0.35);
    if (ev.type === "stop") {
      if (
        !run.events.some((e) => (e.type === "stop" || e.type === "crash") && e.t > ev.t)
      )
        sound.stopLoop("cart-roll");
    }
    if (ev.type === "derail") sound.play("brake", { volume: 0.35, pitch: 1.3 });
    if (ev.type === "crash") {
      sound.stopLoop("cart-roll");
      sound.play("derail");
      const x = run.at(ev.t)[ev.side ? "x2" : "x1"];
      fx.dust(x, 0.1, 12, 1.6);
      fx.chips(x, 0.3, 10, "#fffdf5");
    }
  },
  onStop(sound) {
    sound.stopLoop("cart-roll");
  },
  focus(p, st, run) {
    const ev = run.events.find((e) => e.type === "derail");
    if (ev) return { x: ev.side ? st.x2 : st.x1, y: 1 };
    return { x: (st.x1 + st.x2) / 2, y: 1.2 };
  },

  book(p, display) {
    const pl = plan(p);
    const [l, r] = pl.carts;
    const off = l.zone === "off" || r.zone === "off";
    if (display === "words") {
      const note =
        pl.outcome === "success"
          ? t("l3.book.kidsOk")
          : off
            ? t("l3.book.kidsStrong")
            : t("l3.book.kidsWeak");
      return {
        formula: `<span class="c-force">F₁</span> = − <span class="c-force">F₂</span>`,
        rows: [
          [t("game.params.F3"), `${fmt(p.F, 0)} ${unit("N")}`],
          [off ? t("l3.book.off") : t("l3.book.equal"), "", off ? "c-force" : "c-acc"],
        ],
        note,
      };
    }
    const zc = (c) => (c.zone === "ok" ? "c-acc" : "c-force");
    return {
      formula: `<i class="c-force">F₁</i> = − <i class="c-force">F₂</i>`,
      rows: [
        [`${t("l3.book.a1")} F/m₁ − μg`, `${fmt(l.a)} ${unit("ms2")}`],
        [`${t("l3.book.a2")} F/m₂ − μg`, `${fmt(r.a)} ${unit("ms2")}`],
        [`${t("l3.book.impulse")} F·t`, t("l3.book.equal")],
        [
          t("l3.book.travel1"),
          l.zone === "off" ? t("l3.book.off") : `${fmt(l.travel)} ${unit("m")}`,
          zc(l),
        ],
        [
          t("l3.book.travel2"),
          r.zone === "off" ? t("l3.book.off") : `${fmt(r.travel)} ${unit("m")}`,
          zc(r),
        ],
      ],
      note: t("l3.book.rule"),
    };
  },

  report(p, run) {
    const pl = run.plan;
    const r = t(`l3.report.${pl.outcome}`);
    const [l, rr] = pl.carts;
    const rows = [
      [
        `a₁ = F/m₁ − μg`,
        `${fmt(p.F, 0)}/${fmt(p.m1)} − ${fmt(p.mu, 2)}·9,81 = ${fmt(l.a)} ${unit("ms2")}`,
      ],
      [
        `a₂ = F/m₂ − μg`,
        `${fmt(p.F, 0)}/${fmt(p.m2)} − ${fmt(p.mu, 2)}·9,81 = ${fmt(rr.a)} ${unit("ms2")}`,
      ],
      [
        t("l3.book.travel1"),
        `${fmt(l.travel)} ${unit("m")} (${fmt(p.zoneL[0])}–${fmt(p.zoneL[1])})`,
      ],
      [
        t("l3.book.travel2"),
        `${fmt(rr.travel)} ${unit("m")} (${fmt(p.zoneR[0])}–${fmt(p.zoneR[1])})`,
      ],
    ];
    const strong = pl.outcome === "derail" || l.zone === "long" || rr.zone === "long";
    return {
      title: r.title,
      why: r.why,
      rows,
      tip:
        pl.outcome === "success"
          ? ""
          : t(strong ? "l3.report.tipStrong" : "l3.report.tipWeak"),
    };
  },
};

function drawPair(pen, p, x1, x2, y1, y2, r1, r2, squeeze) {
  const l1 = cartLen(p.m1);
  const l2 = cartLen(p.m2);
  pen.put(`c3a${l1}`, cart(l1, 0.55), x1, y1, r1);
  pen.put(`c3b${l2}`, cart(l2, 0.62), x2, y2, r2);
  pen.text(`${fmt(p.m1)} ${unit("kg")}`, x1, y1 + 0.76, { size: 18 });
  pen.text(`${fmt(p.m2)} ${unit("kg")}`, x2, y2 + 0.83, { size: 18 });
  // spring between the carts while they touch
  const sx0 = x1 + l1 / 2;
  const sx1 = x2 - l2 / 2;
  if (sx1 - sx0 < 0.9 && Math.abs(y1 - H) < 0.01) {
    const k = pen.px();
    const len = Math.max(0.12, sx1 - sx0) * k;
    const pts = springPoints(len, (0.16 + squeeze * 0.08) * k);
    pen.rc.linearPath(
      pts.map(([x, y]) => [pen.sx(sx0) + x, pen.sy(y1 + 0.32) + y]),
      penOpts(7, { strokeWidth: 1.8, roughness: 0.8 }),
    );
  }
}
