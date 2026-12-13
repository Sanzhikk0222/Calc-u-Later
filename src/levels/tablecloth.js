import {
  analyze,
  simulate,
  tauFor,
  slipTau,
  TC,
  FABRICS,
} from "../physics/tablecloth.js";
import { G } from "../physics/core.js";
import { COLORS, pen as po, hatch } from "../render/pencil.js";
import { ground } from "../render/props.js";
import { sun, cloud, plant, cat, star } from "../render/decor.js";
import { sample } from "../ui/graph.js";
import { fmt, unit, levelT } from "../core/i18n.js";

const ID = "1-1";
const L = levelT(ID);
const H = TC.tableH;
const GW = TC.glassW;
const GH = TC.glassH;
const CLOTH = { silk: "#e7a1c4", cotton: "#d9534f", burlap: "#c99a52" };
const PULL = { cos: Math.cos(TC.pullAngle), sin: Math.sin(TC.pullAngle) };
const DROP = H / -PULL.sin; // length of the slope from the table edge to the floor

const yank = (initial, min = 0.05, max = 0.8, step = 0.05) => ({
  key: "tau",
  unit: "s",
  min,
  max,
  step,
  initial,
});
const mass = (initial) => ({
  key: "m",
  unit: "kg",
  min: 0.1,
  max: 1,
  step: 0.1,
  initial,
});
const fabric = (initial) => ({
  key: "cloth",
  options: [
    { value: "silk", label: "silk" },
    { value: "cotton", label: "cotton" },
    { value: "burlap", label: "burlap" },
  ],
  initial,
});

const cm = (m, digits = 1) => `${fmt(m * 100, digits)} ${L("cm")}`;

export default {
  id: ID,
  text: {
    ru: {
      title: "Скатерть и стакан",
      task: "Сдёрни скатерть так, чтобы стакан почти не сдвинулся и остался в зелёной зоне.",
      taskKids: "Дёрни скатерть так, чтобы стакан остался на столе, в зелёной зоне!",
      card: "Можно ли выдернуть скатерть из-под стакана?",
      params: { tau: "время рывка", m: "масса стакана", cloth: "скатерть" },
      opts: { silk: "шёлк", cotton: "хлопок", burlap: "мешковина" },
      cm: "см",
      graph: "x(t)",
      clothLine: "скатерть",
      glassLine: "стакан",
      together: "едут вместе",
      pull: "рывок!",
      moves: "стакан сдвинется на {d}",
      falls: "стакан упадёт!",
      book: {
        quick: "быстрый рывок: стакан на месте",
        slowWords: "медленно: стакан уедет",
        time: "время рывка",
        goes: "стакан сдвинется",
        fall: "упадёт!",
        allowed: "можно",
        upTo: "до {d}",
        accel: "стакан разгоняется a = μg",
        force: "сила трения Fтр = μmg",
        onCloth: "скатерть под стаканом",
        speed: "скорость стакана v = aT",
        shift: "сдвиг стакана",
        mu: "трение о скатерть μ",
        clothAcc: "скатерть a = 2D/t²",
        rides: "едет со скатертью",
        noteKids: "стакан хочет остаться на месте: это инерция",
        noteTeens: "масса не влияет: Fтр = μmg, но и разгонять надо m, так что a = μg",
        noteAdults: "чем резче рывок, тем меньше стакан успевает сдвинуться",
      },
      report: {
        success: {
          title: "Скатерть в руке, стакан на столе!",
          why: "Рывок был таким быстрым, что трение почти не успело сдвинуть стакан. Он остался на месте по инерции.",
        },
        slid: {
          title: "Стакан уехал слишком далеко",
          why: "Скатерть выезжала из-под стакана долго, и всё это время трение тянуло его за собой.",
        },
        fell: {
          title: "Стакан упал со стола",
          why: "Трение успело разогнать стакан, и он доехал до края стола.",
        },
        fellStuck: {
          why: "Ты тянул так медленно, что трение покоя удержало стакан на скатерти, и он поехал вместе с ней.",
        },
        tipSlid:
          "Дёрни быстрее: сдвиг растёт как квадрат времени рывка, вдвое быстрее значит примерно вчетверо меньше.",
        tipFell:
          "Сократи время рывка: стакан должен проскользнуть, а не поехать со скатертью.",
        tipStuck:
          "Скатерть должна разгоняться быстрее, чем μg: только тогда она начнёт выскальзывать из-под стакана.",
        accRow: "ускорение стакана a = μg",
        timeRow: "под стаканом T, скорость v = aT",
        shiftRow: "сдвиг s = aT²/2 + v²/2μстол·g",
        clothRow: "скатерть a = 2D/t²",
        holdRow: "трение покоя держит до",
      },
      hint: {
        stuckTitle: "Стакан уехал вместе со скатертью!",
        stuck:
          "Ты тянул скатерть слишком медленно. Трение крепко держало стакан, и он поехал на скатерти, как пассажир в автобусе, прямо к краю стола.",
        fellTitle: "Ой, стакан доехал до края!",
        fell: "Скатерть выскальзывала слишком долго, и трение успело хорошенько разогнать стакан.",
        slidTitle: "Почти! Стакан сдвинулся слишком сильно",
        slid: "Стакан хочет стоять на месте, это инерция. Но пока скатерть ползёт под ним, трение тянет его за собой. Чем дольше рывок, тем дальше уедет стакан.",
        faster:
          "Передвинь «время рывка» <b>влево</b>, к маленьким числам: дёрни быстро и резко.",
        try: "Попробуй около <b>0,1 с</b>: это как щёлкнуть пальцами.",
        littleLess: "Сделай время рывка <b>ещё чуть меньше</b>, на пару шагов влево.",
        after:
          "Пунктир ещё до пуска показывает, куда поедет стакан: синий значит получится.",
      },
    },
    kk: {
      title: "Дастархан мен стақан",
      task: "Дастарханды стақан орнынан жылжымай, жасыл аймақта қалатындай етіп жұлып ал.",
      taskKids: "Дастарханды стақан үстелде, жасыл аймақта қалатындай етіп жұлқы!",
      card: "Дастарханды стақанның астынан суырып алуға бола ма?",
      params: { tau: "жұлқу уақыты", m: "стақанның массасы", cloth: "дастархан" },
      opts: { silk: "жібек", cotton: "мақта", burlap: "қап мата" },
      cm: "см",
      graph: "x(t)",
      clothLine: "дастархан",
      glassLine: "стақан",
      together: "бірге кетті",
      pull: "жұлқу!",
      moves: "стақан {d} жылжиды",
      falls: "стақан құлайды!",
      book: {
        quick: "жылдам жұлқу: стақан орнында",
        slowWords: "баяу: стақан кетіп қалады",
        time: "жұлқу уақыты",
        goes: "стақан жылжиды",
        fall: "құлайды!",
        allowed: "рұқсат",
        upTo: "{d} дейін",
        accel: "стақанның үдеуі a = μg",
        force: "үйкеліс күші Fүйк = μmg",
        onCloth: "дастархан стақан астында",
        speed: "стақанның жылдамдығы v = aT",
        shift: "стақанның жылжуы",
        mu: "дастарханмен үйкеліс μ",
        clothAcc: "дастархан a = 2D/t²",
        rides: "дастарханмен бірге кетеді",
        noteKids: "стақан орнында қалғысы келеді: бұл инерция",
        noteTeens:
          "масса әсер етпейді: Fүйк = μmg, бірақ m-ді де үдету керек, сондықтан a = μg",
        noteAdults: "жұлқу неғұрлым күрт болса, стақан соғұрлым аз жылжиды",
      },
      report: {
        success: {
          title: "Дастархан қолда, стақан үстелде!",
          why: "Жұлқу соншалық жылдам болды, үйкеліс стақанды жылжытып үлгермеді. Ол инерциямен орнында қалды.",
        },
        slid: {
          title: "Стақан тым алысқа кетті",
          why: "Дастархан стақанның астынан ұзақ шықты, осы уақыт бойы үйкеліс оны өзімен бірге сүйреді.",
        },
        fell: {
          title: "Стақан үстелден құлады",
          why: "Үйкеліс стақанды үдетіп үлгерді, ол үстелдің шетіне дейін жетті.",
        },
        fellStuck: {
          why: "Сен тым баяу тарттың: тыныштық үйкелісі стақанды дастарханда ұстап тұрды, ол дастарханмен бірге кетті.",
        },
        tipSlid:
          "Жылдамырақ жұлқы: жылжу жұлқу уақытының квадратымен өседі, екі есе жылдам болса, шамамен төрт есе аз.",
        tipFell:
          "Жұлқу уақытын қысқарт: стақан дастарханмен бірге кетпей, сырғанап қалуы керек.",
        tipStuck:
          "Дастархан μg-ден жылдамырақ үдеуі керек: сонда ғана ол стақанның астынан сырғып шығады.",
        accRow: "стақанның үдеуі a = μg",
        timeRow: "астында T, жылдамдық v = aT",
        shiftRow: "жылжу s = aT²/2 + v²/2μүст·g",
        clothRow: "дастархан a = 2D/t²",
        holdRow: "тыныштық үйкелісі ұстайды",
      },
      hint: {
        stuckTitle: "Стақан дастарханмен бірге кетті!",
        stuck:
          "Сен дастарханды тым баяу тарттың. Үйкеліс стақанды мықтап ұстап тұрды, ол автобустағы жолаушыдай дастарханмен бірге тура үстелдің шетіне кетті.",
        fellTitle: "Ой, стақан шетке жетіп қалды!",
        fell: "Дастархан тым ұзақ сырғып шықты, үйкеліс стақанды жақсылап үдетіп үлгерді.",
        slidTitle: "Сәл қалды! Стақан тым көп жылжыды",
        slid: "Стақан орнында тұрғысы келеді, бұл инерция. Бірақ дастархан астынан жылжып жатқанда, үйкеліс оны өзімен бірге тартады. Жұлқу неғұрлым ұзақ болса, стақан соғұрлым алысқа кетеді.",
        faster:
          "«Жұлқу уақытын» <b>солға</b>, кіші сандарға жылжыт: жылдам әрі күрт жұлқы.",
        try: "Шамамен <b>0,1 с</b> байқап көр: саусақпен шертіп қалғандай.",
        littleLess: "Жұлқу уақытын <b>тағы аздап азайт</b>, солға бір-екі қадам.",
        after:
          "Пунктир іске қоспай тұрып-ақ стақанның қайда баратынын көрсетеді: көк болса, шығады.",
      },
    },
    en: {
      title: "Tablecloth and glass",
      task: "Yank the tablecloth so that the glass barely moves and stays in the green zone.",
      taskKids:
        "Pull the tablecloth so that the glass stays on the table, in the green zone!",
      card: "Can you pull a tablecloth out from under a glass?",
      params: { tau: "yank time", m: "glass mass", cloth: "tablecloth" },
      opts: { silk: "silk", cotton: "cotton", burlap: "burlap" },
      cm: "cm",
      graph: "x(t)",
      clothLine: "cloth",
      glassLine: "glass",
      together: "moving together",
      pull: "yank!",
      moves: "the glass moves {d}",
      falls: "the glass falls!",
      book: {
        quick: "quick yank: the glass stays put",
        slowWords: "too slow: the glass rides away",
        time: "yank time",
        goes: "the glass moves",
        fall: "falls!",
        allowed: "allowed",
        upTo: "up to {d}",
        accel: "glass speeds up at a = μg",
        force: "friction force F = μmg",
        onCloth: "cloth under the glass",
        speed: "glass speed v = aT",
        shift: "glass shift",
        mu: "friction with the cloth μ",
        clothAcc: "cloth a = 2D/t²",
        rides: "rides with the cloth",
        noteKids: "the glass wants to stay where it is: that's inertia",
        noteTeens: "mass doesn't matter: F = μmg, but it has to move m too, so a = μg",
        noteAdults: "the sharper the yank, the less time the glass has to move",
      },
      report: {
        success: {
          title: "Cloth in hand, glass on the table!",
          why: "The yank was so quick that friction barely had time to move the glass. It stayed put by inertia.",
        },
        slid: {
          title: "The glass slid too far",
          why: "The cloth took too long to come out, and all that time friction was dragging the glass along.",
        },
        fell: {
          title: "The glass fell off the table",
          why: "Friction had time to speed the glass up, and it reached the edge of the table.",
        },
        fellStuck: {
          why: "You pulled so slowly that static friction held the glass on the cloth, and it simply rode along.",
        },
        tipSlid:
          "Yank faster: the shift grows with the square of the yank time, so twice as fast means about a quarter of the shift.",
        tipFell:
          "Shorten the yank time: the glass has to slip, not ride along with the cloth.",
        tipStuck:
          "The cloth must speed up faster than μg: only then does it start slipping out from under the glass.",
        accRow: "glass acceleration a = μg",
        timeRow: "under the glass T, speed v = aT",
        shiftRow: "shift s = aT²/2 + v²/2μtable·g",
        clothRow: "cloth a = 2D/t²",
        holdRow: "static friction holds up to",
      },
      hint: {
        stuckTitle: "The glass rode away with the cloth!",
        stuck:
          "You pulled the cloth too slowly. Friction held the glass tight, so it rode on the cloth like a passenger on a bus, right to the edge of the table.",
        fellTitle: "Oops, the glass reached the edge!",
        fell: "The cloth took too long to slip out, and friction had time to get the glass moving fast.",
        slidTitle: "Almost! The glass moved too much",
        slid: "The glass wants to stay where it is: that's inertia. But while the cloth slides beneath it, friction pulls it along. The longer the yank, the farther the glass goes.",
        faster:
          "Move the “yank time” slider to the <b>left</b>, to small numbers: pull fast and sharp.",
        try: "Try about <b>0.1 s</b>: as quick as a finger snap.",
        littleLess:
          "Make the yank time <b>a little shorter</b>, a couple of steps to the left.",
        after:
          "The dotted line shows where the glass will go before you press start: blue means it'll work.",
      },
    },
  },

  profiles: {
    kids: { fixed: { tol: 0.1, cloth: "cotton", m: 0.3 }, controls: [yank(0.6)] },
    teens: {
      fixed: { tol: 0.05, cloth: "cotton" },
      controls: [yank(0.3, 0.05, 0.8, 0.01), mass(0.3)],
    },
    adults: {
      fixed: { tol: 0.02, m: 0.3 },
      controls: [yank(0.25, 0.05, 0.6, 0.01), fabric("burlap")],
    },
  },

  sim: simulate,

  world() {
    return {
      x0: -1.95,
      x1: 2.0,
      y0: -0.22,
      y1: 1.45,
      keep: { x0: -1.1, x1: 1.1, y0: 0, y1: 1.1 },
    };
  },

  drawStatic(pen, p) {
    pen.layer(`scenery-${p.tol}`, () => {
      pen.put("rug", rug(1.9), -0.15, 0, 0, { still: true });
      pen.put("ground", ground(-4, 4), 0, 0);
      pen.put("sky", windowSky(0.8, 0.6), -1.38, 0.85, 0, { still: true });
      pen.put("cloud", cloud(0.32), -1.55, 1.31);
      pen.put("sun", sun(0.34), -1.15, 1.17);
      pen.put("window", windowFrame(0.8, 0.6), -1.38, 0.85);
      pen.put("plant", plant(0.34), -1.63, 0.86);
      pen.put("garlandL", garland(0.8, 0.06), -0.86, 1.5);
      pen.put("garlandR", garland(0.8, 0.06), 0.28, 1.5);
      pen.put("clock", clock(0.36), 1.52, 1.1);
      pen.put("star1", star(0.12), 1.12, 0.98);
      pen.put("star2", star(0.09, "#f29ac0"), 1.88, 1.36);
      pen.put("table", table(), TC.left, H);
      pen.put(`zone${p.tol}`, zone(p.tol + GW), -GW / 2, H);
      pen.put("plate", plateApple(), -0.72, H);
      pen.put("cat", cat(0.32), 0.1, 0);
    });
  },

  drawIdle(pen, p, values, time, pred, display) {
    drawCloth(pen, p, 0);
    pen.put("glass", glass(), 0, H + 0.02);
    const end = clothPoint(TC.edge + TC.hang);
    const len = 0.45;
    pen.arrow(end[0] + 0.04, end[1] - 0.02, len * PULL.cos, len * PULL.sin, COLORS.force);
    pen.text(L("pull"), end[0] + 0.52, end[1] + 0.02, { color: COLORS.force, size: 22 });
    pen.text(`t = ${fmt(p.tau, 2)} ${unit("s")}`, end[0] + 0.62, end[1] - 0.14, {
      color: COLORS.force,
      size: 18,
    });
    forecast(pen, p, pred, display);
  },

  drawFrame(pen, p, st, run, simT, fx) {
    drawCloth(pen, p, st.c);
    if (st.cv > 3 && st.c < TC.edge + TC.under) clothStreaks(pen, st);
    if (st.mode === "broken") {
      pen.put("shards", shards(), st.x, 0);
      pen.text("?!", 0.33, 0.5, { size: 26, color: COLORS.force });
      return;
    }
    const onCloth = st.c - TC.under < st.x && st.mode !== "fall";
    const y = st.y + (onCloth ? 0.02 : 0);
    const speed = Math.hypot(st.v, st.vy);
    const ghosts = fx.trail(
      "glass",
      st.x,
      y,
      st.rot,
      st.mode === "fall" ? speed : 0,
      simT,
    );
    ghosts.forEach((g, i) =>
      pen.put("glass", glass(), g.x, g.y, g.rot, { alpha: 0.12 + i * 0.05 }),
    );
    pen.put("glass", glass(), st.x, y, st.rot);
    if (st.mode === "table" && st.v > 0.05)
      pen.arrow(st.x + GW / 2 + 0.06, y + GH * 0.5, 0.15 + st.v * 0.25, 0, COLORS.vel);
  },

  forces(pen, p, st) {
    const cx = st.x;
    const cy = st.y + 0.02 + GH / 2;
    const len = 0.27 + 0.05 * (p.m ?? 0.3);
    pen.arrow(cx, cy, 0, -len, COLORS.ink);
    pen.text("mg", cx + 0.13, cy - len + 0.03, { size: 20 });
    pen.arrow(cx, st.y + GH + 0.04, 0, len, COLORS.acc);
    pen.text("N", cx + 0.1, st.y + GH + 0.04 + len, { size: 20, color: COLORS.acc });
    const fr = 0.12 + 0.45 * analyze(p).mu;
    pen.arrow(cx + GW / 2, st.y + 0.04, fr, 0, COLORS.force);
    pen.text("Fтр", cx + GW / 2 + fr / 2 + 0.02, st.y + 0.15, {
      size: 19,
      color: COLORS.force,
    });
  },

  onEvent(ev, run, fx, sound) {
    if (ev.type === "yank") sound.play("push", { volume: 0.8, pitch: 1.2 });
    if (ev.type === "release" && ev.v > 0.15)
      sound.play("block-slide", { volume: 0.5, pitch: 1.4 });
    if (ev.type === "edge") sound.play("flight", { volume: 0.4 });
    if (ev.type === "shatter") {
      sound.play("brick-hit", { volume: 0.7, pitch: 1.7 });
      fx.chips(ev.x, 0.05, 14, "#bfe3f5");
      fx.chips(ev.x, 0.05, 6, "#7fb2e0");
      fx.dust(ev.x, 0, 6);
    }
  },
  focus(p, st) {
    return { x: Math.min(st.x, 1.2), y: 0.6 };
  },

  graph(p, pred, run, simT) {
    const ref = run ?? pred;
    const an = ref?.analysis ?? analyze(p);
    const xMax = Math.max(0.2, (ref?.glassEnd ?? 0.5) * 1.15);
    const top =
      an.outcome === "fell" ? TC.edge + 0.3 : Math.max(p.tol * 1.6, an.shift * 1.3, 0.03);
    const cloth = (s) => Math.min(top, s.c);
    const glassX = (s) => Math.min(top, s.x);
    const step = xMax / 60;
    const series = [
      {
        pts: sample(pred, cloth, xMax, step),
        color: COLORS.force,
        dash: true,
        label: an.stuck ? null : L("clothLine"),
      },
      {
        pts: sample(pred, glassX, xMax, step),
        color: COLORS.vel,
        dash: true,
        label: an.stuck ? L("together") : L("glassLine"),
      },
    ];
    if (run) {
      const until = Math.min(simT, xMax);
      series.push(
        { pts: sample(run, cloth, until, step), color: COLORS.force, dot: true },
        { pts: sample(run, glassX, until, step), color: COLORS.vel, dot: true },
      );
    }
    return { title: L("graph"), x: "t", y: "x", xMax, yMax: top * 1.05, series };
  },

  book(p, display) {
    const an = analyze(p);
    const ok = an.outcome === "success";
    const cls = ok ? "c-acc" : "c-force";
    const shift = an.outcome === "fell" ? L("book.fall") : cm(an.shift);
    if (display === "words") {
      return {
        formula:
          an.stuck || an.outcome === "fell" ? L("book.slowWords") : L("book.quick"),
        rows: [
          [L("book.time"), `${fmt(p.tau, 2)} ${unit("s")}`],
          [L("book.goes"), shift, cls],
          [L("book.allowed"), L("book.upTo", { d: cm(p.tol, 0) }), "c-acc"],
        ],
        note: L("book.noteKids"),
      };
    }
    if (display === "numbers") {
      return {
        formula: `<i>a</i> = μ<i>g</i>`,
        rows: [
          [L("book.force"), `${fmt(an.mu * p.m * G, 2)} ${unit("N")}`],
          [L("book.accel"), `${fmt(an.aG, 2)} ${unit("ms2")}`],
          [
            L("book.onCloth"),
            an.stuck ? L("book.rides") : `${fmt(an.T, 3)} ${unit("s")}`,
          ],
          [L("book.shift"), shift, cls],
        ],
        note: L("book.noteTeens"),
      };
    }
    return {
      formula: `<i>s</i> = ½μ<i>g</i><i>T</i>² + (μ<i>g</i><i>T</i>)² / 2μ<sub>т</sub><i>g</i>`,
      rows: [
        [L("book.mu"), `${fmt(an.mu, 2)}`],
        [L("book.clothAcc"), `${fmt(an.A, 1)} ${unit("ms2")}`],
        [L("book.onCloth"), an.stuck ? L("book.rides") : `${fmt(an.T, 3)} ${unit("s")}`],
        [L("book.shift"), shift, cls],
        [L("book.allowed"), L("book.upTo", { d: cm(p.tol, 0) })],
      ],
      note: L("book.noteAdults"),
    };
  },

  report(p, run) {
    const an = analyze(p);
    const o = run.outcome;
    const hi = tauFor(p, p.tol);
    const rows = an.stuck
      ? [
          [
            L("report.clothRow"),
            `2·${fmt(TC.under, 1)} / ${fmt(p.tau, 2)}² = ${fmt(an.A, 2)} ${unit("ms2")}`,
          ],
          [
            L("report.holdRow"),
            `μ₀g = ${fmt(an.mus, 2)}·${fmt(G, 2)} = ${fmt(an.hold, 2)} ${unit("ms2")}`,
          ],
        ]
      : [
          [
            L("report.accRow"),
            `${fmt(an.mu, 2)}·${fmt(G, 2)} = ${fmt(an.aG, 2)} ${unit("ms2")}`,
          ],
          [
            L("report.timeRow"),
            `${fmt(an.T, 3)} ${unit("s")}, ${fmt(an.v, 2)} ${unit("ms")}`,
          ],
          [
            L("report.shiftRow"),
            o === "fell"
              ? `> ${cm(TC.edge, 0)}`
              : `${cm(an.onCloth)} + ${cm(an.slide)} = ${cm(an.shift)}`,
          ],
        ];
    let tip = "";
    if (o === "slid") tip = L("report.tipSlid");
    if (o === "fell") tip = an.stuck ? L("report.tipStuck") : L("report.tipFell");
    return {
      title: L(`report.${o}.title`),
      why: o === "fell" && an.stuck ? L("report.fellStuck.why") : L(`report.${o}.why`),
      rows,
      bar: {
        lo: 0,
        hi,
        you: p.tau,
        min: 0,
        max: Math.max(slipTau(p) * 1.25, p.tau * 1.1),
        unit: unit("s"),
        digits: 2,
      },
      tip,
    };
  },

  hint(p, run) {
    const an = analyze(p);
    const close = run.outcome === "slid" && an.shift < p.tol * 2.5;
    if (run.outcome === "slid") {
      return {
        title: L("hint.slidTitle"),
        text: L("hint.slid"),
        tips: [
          close ? L("hint.littleLess") : L("hint.faster"),
          close ? null : L("hint.try"),
        ].filter(Boolean),
        after: L("hint.after"),
        targets: ["tau"],
      };
    }
    return {
      title: an.stuck ? L("hint.stuckTitle") : L("hint.fellTitle"),
      text: an.stuck ? L("hint.stuck") : L("hint.fell"),
      tips: [L("hint.faster"), L("hint.try")],
      after: L("hint.after"),
      targets: ["tau"],
    };
  },

  picture(rc) {
    const o = (seed, extra = {}) => ({
      seed,
      stroke: COLORS.ink,
      strokeWidth: 1.8,
      roughness: 1.1,
      ...extra,
    });
    return [
      rc.line(2, 74, 158, 74, o(1)),
      rc.rectangle(
        18,
        44,
        100,
        6,
        o(2, { fill: "#c8955a", fillStyle: "hachure", hachureGap: 3 }),
      ),
      rc.line(26, 50, 26, 74, o(3, { strokeWidth: 2.4 })),
      rc.line(110, 50, 110, 74, o(4, { strokeWidth: 2.4 })),
      rc.polygon(
        [
          [72, 41],
          [118, 41],
          [146, 66],
          [138, 70],
          [114, 46],
          [72, 45],
        ],
        o(5, {
          fill: CLOTH.cotton,
          fillStyle: "cross-hatch",
          hachureGap: 3,
          stroke: COLORS.force,
          strokeWidth: 1.2,
        }),
      ),
      rc.polygon(
        [
          [48, 18],
          [64, 18],
          [62, 43],
          [50, 43],
        ],
        o(6, { fill: "#fffdf5", fillStyle: "solid" }),
      ),
      rc.polygon(
        [
          [49, 28],
          [63, 28],
          [62, 42],
          [50, 42],
        ],
        o(7, { fill: "#7fb2e0", fillStyle: "hachure", hachureGap: 2.5, stroke: "none" }),
      ),
      rc.line(82, 30, 96, 30, o(8, { stroke: COLORS.vel })),
      rc.line(100, 30, 108, 30, o(9, { stroke: COLORS.vel })),
      rc.line(132, 52, 152, 70, o(10, { stroke: COLORS.force })),
      rc.line(152, 70, 144, 69, o(11, { stroke: COLORS.force })),
      rc.line(152, 70, 151, 62, o(12, { stroke: COLORS.force })),
    ];
  },
};

// Point of the cloth at path position u: along the table top, down the slope, then along the floor.
function clothPoint(u) {
  const E = TC.edge;
  if (u <= E) return [u, H];
  if (u <= E + DROP) return [E + (u - E) * PULL.cos, H + (u - E) * PULL.sin];
  return [E + DROP * PULL.cos + (u - E - DROP), 0.015];
}

// The cloth changes shape every frame, so it is drawn straight onto the canvas.
function drawCloth(pen, p, c) {
  const u0 = c - TC.under;
  const u1 = u0 + TC.clothLen;
  if (u0 > 9) return;
  const fill = CLOTH[p.cloth] ?? CLOTH.cotton;
  const opts = (seed) => ({
    seed,
    stroke: COLORS.force,
    strokeWidth: 1.6,
    roughness: 0.8,
    fill,
    fillStyle: p.cloth === "silk" ? "hachure" : "cross-hatch",
    hachureGap: 6,
    fillWeight: 1.1,
  });
  const S = ([x, y]) => [pen.sx(x), pen.sy(y)];
  const band = (a, b, thick, seed) => {
    if (b - a < 0.005) return;
    const n = Math.max(1, Math.ceil((b - a) / 0.25));
    const top = [];
    const bottom = [];
    for (let i = 0; i <= n; i++) {
      const [x, y] = clothPoint(a + ((b - a) * i) / n);
      top.push(S([x, y + thick / 2]));
      bottom.push(S([x, y - thick / 2]));
    }
    pen.rc.polygon([...top, ...bottom.reverse()], opts(seed));
  };
  const E = TC.edge;
  band(u0, Math.min(u1, E), 0.03, 11);
  band(Math.max(u0, E), Math.min(u1, E + DROP), 0.07, 12);
  band(Math.max(u0, E + DROP), u1, 0.03, 13);
}

function clothStreaks(pen, st) {
  const { ctx } = pen;
  ctx.save();
  ctx.strokeStyle = COLORS.soft;
  ctx.globalAlpha = Math.min(0.6, st.cv / 20);
  ctx.lineWidth = 1.4;
  ctx.lineCap = "round";
  const x0 = Math.max(st.c - TC.under, TC.left) - 0.05;
  for (let i = 0; i < 3; i++) {
    const y = H + 0.06 + i * 0.05;
    ctx.beginPath();
    ctx.moveTo(pen.sx(x0 - i * 0.06), pen.sy(y));
    ctx.lineTo(pen.sx(x0 - 0.3 + i * 0.04), pen.sy(y));
    ctx.stroke();
  }
  ctx.restore();
}

// Dashed forecast of the glass: a short slide along the table, or off the edge to the floor.
function forecast(pen, p, pred, display) {
  const an = pred?.analysis ?? analyze(p);
  const ok = an.outcome === "success";
  const col = ok ? COLORS.vel : COLORS.force;
  const y = H + 0.02 + GH * 0.45;
  if (an.outcome === "fell") {
    const E = TC.edge;
    const vEdge = an.stuck
      ? an.v
      : an.onCloth >= E
        ? Math.sqrt(2 * an.aG * E)
        : Math.sqrt(Math.max(0, an.v * an.v - 2 * TC.muTable * G * (E - an.onCloth)));
    const pts = [
      [GW / 2 + 0.02, y],
      [E, y],
    ];
    for (let i = 1; i <= 14; i++) {
      const t = (i / 14) * Math.sqrt((2 * y) / G);
      pts.push([E + vEdge * t, Math.max(0.03, y - 0.5 * G * t * t)]);
    }
    pen.dashed(pts, col, 2.4, [3, 9]);
    pen.text("✕", pts[pts.length - 1][0], 0.07, { color: col, size: 22 });
    if (display !== "full")
      pen.text(L("falls"), 0.35, H + GH + 0.13, { color: col, size: 19 });
    return;
  }
  const end = an.shift;
  pen.dashed(
    [
      [GW / 2 + 0.03, y],
      [GW / 2 + 0.03 + Math.max(end, 0.04), y],
    ],
    col,
    2.4,
    [3, 7],
  );
  pen.text("|", GW / 2 + 0.03 + Math.max(end, 0.04), y, { color: col, size: 22 });
  if (display !== "full")
    pen.text(L("moves", { d: cm(end) }), 0.3, H + GH + 0.13, { color: col, size: 19 });
}

// Scenery builders: local pixels, y down.

const table = () => (g, seed, k) => {
  const W = (TC.edge - TC.left) * k;
  const top = 0.06 * k;
  const legW = 0.07 * k;
  const legH = H * k;
  const wood = (s, extra = {}) =>
    po(seed + s, hatch("#c8955a", { hachureGap: 5, stroke: "#7a4e25", ...extra }));
  return [
    g.rectangle(0.1 * k, 0, legW, legH, wood(1, { hachureAngle: 70 })),
    g.rectangle(W - 0.17 * k, 0, legW, legH, wood(2, { hachureAngle: 70 })),
    g.rectangle(0, 0, W, top, wood(3)),
    g.line(
      0.06 * k,
      top + 0.05 * k,
      W - 0.06 * k,
      top + 0.05 * k,
      po(seed + 4, { stroke: "#7a4e25", strokeWidth: 1.2 }),
    ),
  ];
};

const glass = () => (g, seed, k) => {
  const w = GW * k;
  const h = GH * k;
  const b = w * 0.82;
  const water = 0.62;
  return [
    g.polygon(
      [
        [-w / 2, -h],
        [w / 2, -h],
        [b / 2, 0],
        [-b / 2, 0],
      ],
      po(seed, { fill: "rgba(255,255,255,0.85)", fillStyle: "solid", strokeWidth: 2 }),
    ),
    g.polygon(
      [
        [-(b + (w - b) * water) / 2 + 2, -h * water],
        [(b + (w - b) * water) / 2 - 2, -h * water],
        [b / 2 - 2, -3],
        [-b / 2 + 2, -3],
      ],
      po(
        seed + 1,
        hatch("#7fb2e0", { hachureGap: 3.5, stroke: "#4f86c0", strokeWidth: 1.2 }),
      ),
    ),
    g.line(
      -w * 0.28,
      -h * 0.85,
      -b * 0.3,
      -h * 0.15,
      po(seed + 2, { stroke: "#ffffff", strokeWidth: 2.4, roughness: 0.6 }),
    ),
    g.line(
      -b / 2 + 1,
      -h * 0.06,
      b / 2 - 1,
      -h * 0.06,
      po(seed + 3, { strokeWidth: 1.4 }),
    ),
  ];
};

const shards = () => (g, seed, k) => {
  const s = 0.04 * k;
  const piece = (x, i, flip) =>
    g.polygon(
      [
        [x - s, 0],
        [x + s * 0.6, 0],
        [x + (flip ? -0.2 : 0.3) * s, -s * 0.9],
      ],
      po(seed + i, {
        fill: "#d6ecfb",
        fillStyle: "solid",
        stroke: "#4f86c0",
        strokeWidth: 1.3,
      }),
    );
  return [
    piece(-0.12 * k, 1, false),
    piece(-0.02 * k, 2, true),
    piece(0.09 * k, 3, false),
    piece(0.18 * k, 4, true),
  ];
};

const plateApple = () => (g, seed, k) => {
  const r = 0.065 * k;
  return [
    g.ellipse(
      0,
      -0.012 * k,
      0.32 * k,
      0.045 * k,
      po(seed, { fill: "#ffffff", fillStyle: "solid", strokeWidth: 1.8 }),
    ),
    g.circle(
      0,
      -0.02 * k - r,
      r * 2,
      po(
        seed + 1,
        hatch("#e05a4f", { hachureGap: 3, stroke: "#a8322b", strokeWidth: 1.6 }),
      ),
    ),
    g.line(
      0,
      -0.02 * k - r * 1.9,
      0.01 * k,
      -0.02 * k - r * 2.5,
      po(seed + 2, { stroke: "#6b4a2b", strokeWidth: 2 }),
    ),
    g.ellipse(
      0.04 * k,
      -0.02 * k - r * 2.3,
      0.06 * k,
      0.025 * k,
      po(seed + 3, {
        fill: "#7fae62",
        fillStyle: "solid",
        stroke: "#4f7d3e",
        strokeWidth: 1.2,
      }),
    ),
  ];
};

const windowSky = (wM, hM) => (g, seed, k) => [
  g.rectangle((-wM * k) / 2, -hM * k, wM * k, hM * k, {
    seed,
    stroke: "none",
    fill: "#d6ecfb",
    fillStyle: "solid",
  }),
];

const windowFrame = (wM, hM) => (g, seed, k) => {
  const w = wM * k;
  const h = hM * k;
  const frame = (s, extra = {}) => po(seed + s, { strokeWidth: 2.4, ...extra });
  const curtain = (x0, x1, s) =>
    g.polygon(
      [
        [x0, -h - 0.07 * k],
        [x1, -h - 0.07 * k],
        [x1 + (x0 < 0 ? -0.06 : 0.06) * k, 0.02 * k],
        [x0, 0.02 * k],
      ],
      po(
        seed + s,
        hatch("#ef8fa5", { hachureGap: 5, stroke: "#c4566e", strokeWidth: 1.6 }),
      ),
    );
  return [
    g.rectangle(-w / 2, -h, w, h, frame(1)),
    g.line(0, -h, 0, 0, frame(2, { strokeWidth: 2 })),
    g.line(-w / 2, -h / 2, w / 2, -h / 2, frame(3, { strokeWidth: 2 })),
    g.rectangle(
      -w / 2 - 0.06 * k,
      0,
      w + 0.12 * k,
      0.04 * k,
      frame(4, { fill: "#fffdf5", fillStyle: "solid" }),
    ),
    curtain(-w / 2 - 0.08 * k, -w / 2 + 0.1 * k, 5),
    curtain(w / 2 + 0.08 * k, w / 2 - 0.1 * k, 6),
    g.line(
      -w / 2 - 0.14 * k,
      -h - 0.08 * k,
      w / 2 + 0.14 * k,
      -h - 0.08 * k,
      frame(7, { strokeWidth: 3 }),
    ),
  ];
};

// Wall clock, anchor at its centre.
const clock = (dM) => (g, seed, k) => {
  const r = (dM * k) / 2;
  const out = [
    g.circle(
      0,
      0,
      r * 2,
      po(seed, { fill: "#fffdf5", fillStyle: "solid", strokeWidth: 2.6 }),
    ),
  ];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const r0 = i % 3 ? r * 0.8 : r * 0.7;
    out.push(
      g.line(
        Math.cos(a) * r0,
        Math.sin(a) * r0,
        Math.cos(a) * r * 0.88,
        Math.sin(a) * r * 0.88,
        po(seed + i + 1, { strokeWidth: 1.4 }),
      ),
    );
  }
  out.push(
    g.line(0, 0, 0, -r * 0.62, po(seed + 20, { strokeWidth: 2.4 })),
    g.line(0, 0, r * 0.4, r * 0.24, po(seed + 21, { strokeWidth: 2.6 })),
    g.circle(
      0,
      0,
      r * 0.12,
      po(seed + 22, { fill: COLORS.ink, fillStyle: "solid", strokeWidth: 1 }),
    ),
  );
  return out;
};

// Paper flags on a string, sized for a room rather than a street.
const garland = (wM, sagM) => (g, seed, k) => {
  const w = wM * k;
  const sag = sagM * k;
  const colors = ["#e57373", "#f7cf4a", "#7fb2e0", "#8fcf8a", "#c79ae0"];
  const out = [
    g.path(`M0 0 Q${w / 2} ${sag * 2} ${w} 0`, po(seed, { strokeWidth: 1.4 })),
  ];
  const n = Math.max(4, Math.round(wM * 7));
  const fl = 0.05 * k;
  for (let i = 1; i < n; i++) {
    const t = i / n;
    const x = w * t;
    const y = sag * 4 * t * (1 - t);
    out.push(
      g.polygon(
        [
          [x - fl, y],
          [x + fl, y],
          [x, y + fl * 2.1],
        ],
        po(seed + i, {
          fill: colors[i % colors.length],
          fillStyle: "solid",
          strokeWidth: 1.3,
        }),
      ),
    );
  }
  return out;
};

// Where the glass may end up: a green band on the table's front edge with end posts.
const zone = (wM) => (g, seed, k) => {
  const w = wM * k;
  const h = 0.06 * k;
  const green = (s, extra = {}) =>
    po(seed + s, { stroke: COLORS.acc, strokeWidth: 2, ...extra });
  return [
    g.rectangle(
      0,
      0,
      w,
      h,
      green(0, hatch("rgba(120,190,110,0.8)", { hachureGap: 4, hachureAngle: 60 })),
    ),
    g.line(0, -0.05 * k, 0, h, green(1, { strokeWidth: 2.6 })),
    g.line(w, -0.05 * k, w, h, green(2, { strokeWidth: 2.6 })),
  ];
};

// Striped rug on the floor, anchor at its middle.
const rug = (wM) => (g, seed, k) => {
  const w = wM * k;
  const h = 0.05 * k;
  const out = [
    g.rectangle(
      -w / 2,
      -h,
      w,
      h,
      po(seed, {
        fill: "#f7cf4a",
        fillStyle: "solid",
        stroke: "#c98a12",
        strokeWidth: 1.4,
      }),
    ),
  ];
  const colors = ["#7fb2e0", "#e57373", "#8fcf8a"];
  for (let i = 1; i < 12; i++) {
    const x = -w / 2 + (w * i) / 12;
    out.push(
      g.line(
        x,
        -h + 2,
        x,
        -2,
        po(seed + i, { stroke: colors[i % 3], strokeWidth: 3, roughness: 0.6 }),
      ),
    );
  }
  return out;
};
