import { analyze, simulate, speedFor, BR, SURFACES } from "../physics/braking.js";
import { G } from "../physics/core.js";
import { COLORS, pen as po, hatch } from "../render/pencil.js";
import { cart, crate, ground, zoneMark } from "../render/props.js";
import { sun, cloud, bird, hill, pine, snowman, flag, sparkle } from "../render/decor.js";
import { sample } from "../ui/graph.js";
import { fmt, unit, levelT } from "../core/i18n.js";

const ID = "1-2";
const L = levelT(ID);
const ROAD = { ice: "#bfe3f5", asphalt: "#9b98a3", sand: "#ecd08a" };

const speed = (initial, max = 6, step = 0.5) => ({
  key: "v",
  unit: "ms",
  min: 1,
  max,
  step,
  initial,
});
const surface = (initial) => ({
  key: "surface",
  options: [
    { value: "ice", label: "ice" },
    { value: "asphalt", label: "asphalt" },
    { value: "sand", label: "sand" },
  ],
  initial,
});

// Road strip in the chosen material, from the bumper onwards.
const road = (kind, lenM) => (g, seed, k) => {
  const w = lenM * k;
  const h = 0.09 * k;
  const out = [
    g.rectangle(
      0,
      -h,
      w,
      h,
      po(seed, {
        fill: ROAD[kind],
        fillStyle: kind === "asphalt" ? "cross-hatch" : "solid",
        hachureGap: 6,
        stroke: "none",
      }),
    ),
    g.line(
      0,
      -h,
      w,
      -h,
      po(seed + 1, { strokeWidth: 1.2, stroke: kind === "ice" ? "#6aa9cf" : "#7d7987" }),
    ),
  ];
  if (kind === "sand")
    for (let x = 8; x < w; x += 0.32 * k)
      out.push(
        g.circle(
          x,
          -h / 2 + ((x * 7) % 5) - 2,
          2.4,
          po(seed + x, { fill: "#b8913a", fillStyle: "solid", strokeWidth: 0.6 }),
        ),
      );
  return out;
};

const bumper = () => (g, seed, k) => [
  g.rectangle(
    0,
    -0.45 * k,
    0.22 * k,
    0.45 * k,
    po(seed, hatch(COLORS.brick, { hachureGap: 4 })),
  ),
];

export default {
  id: ID,
  text: {
    ru: {
      title: "Тормозной путь",
      task: "Тележка врежется в бортик, а ящик поедет дальше. Пусть он остановится между флажками.",
      taskKids: "Тележка врежется в бортик. Пусть ящик остановится между флажками!",
      card: "Лёд, асфальт или песок: где ящик остановится?",
      params: { v: "скорость тележки", surface: "дорога" },
      opts: { ice: "лёд ❄", asphalt: "асфальт", sand: "песок" },
      graph: "v(t) ящика",
      stopAt: "остановится через {d}",
      book: {
        slippy: "скользко: едет далеко",
        grippy: "шершаво: тормозит быстро",
        speed: "скорость",
        road: "дорога",
        goes: "проедет",
        flags: "до флажков",
        fly: "пролетит с тележки",
        slide: "проскользит s = v²/2μg",
        total: "всего",
        mu: "трение μ",
        note: "тележка стоит, а ящик едет дальше: это инерция",
      },
      report: {
        success: {
          title: "Точно между флажками!",
          why: "Ящик ехал сам, пока трение не погасило его скорость. Ты верно подобрал скорость под дорогу.",
        },
        far: {
          title: "Ящик проскочил флажки",
          why: "Тележка остановилась, а ящик по инерции поехал дальше. Трения не хватило, чтобы погасить такую скорость.",
        },
        short: {
          title: "Не доехал до флажков",
          why: "Трение погасило скорость ящика раньше, чем он добрался до флажков.",
        },
        tipFar:
          "Уменьши скорость: путь растёт как квадрат скорости, вдвое медленнее значит вчетверо короче. Или выбери дорогу с трением побольше.",
        tipShort: "Добавь скорости или выбери дорогу поскользче.",
        speedRow: "скорость тележки",
        flyRow: "полёт с тележки",
        slideRow: "скольжение",
      },
      hint: {
        farTitle: "Ого, ящик проскочил флажки!",
        farIce:
          "На льду почти нет трения, поэтому ящику нечем тормозить, и он долго едет сам. Это и есть инерция.",
        far: "Ящик ехал слишком быстро: трение не успело его остановить.",
        slower: "Сделай тележку <b>медленнее</b>: ящик проедет намного меньше.",
        rougher: "Или выбери <b>асфальт</b>: там трение сильнее.",
        shortTitle: "Ящик остановился раньше флажков",
        short:
          "Трение затормозило его слишком быстро: ему не хватило скорости, чтобы доехать.",
        faster: "Разгони тележку <b>быстрее</b>: чем быстрее едет, тем дальше уедет.",
        smoother: "Или выбери дорогу <b>поскользче</b>: на льду трения меньше всего.",
        after: "Синий пунктир ещё до пуска показывает, где ящик остановится.",
      },
    },
    kk: {
      title: "Тежелу жолы",
      task: "Арба тосқауылға соғылады, ал жәшік әрі қарай жүреді. Ол жалаушалардың арасында тоқтасын.",
      taskKids: "Арба тосқауылға соғылады. Жәшік жалаушалардың арасында тоқтасын!",
      card: "Мұз, асфальт әлде құм: жәшік қай жерде тоқтайды?",
      params: { v: "арбаның жылдамдығы", surface: "жол" },
      opts: { ice: "мұз ❄", asphalt: "асфальт", sand: "құм" },
      graph: "жәшіктің v(t)",
      stopAt: "{d} жүріп тоқтайды",
      book: {
        slippy: "тайғақ: алысқа кетеді",
        grippy: "кедір-бұдыр: тез тежеледі",
        speed: "жылдамдық",
        road: "жол",
        goes: "жүріп өтеді",
        flags: "жалаушаларға дейін",
        fly: "арбадан ұшып өтеді",
        slide: "сырғанайды s = v²/2μg",
        total: "барлығы",
        mu: "үйкеліс μ",
        note: "арба тоқтады, ал жәшік әрі қарай жүреді: бұл инерция",
      },
      report: {
        success: {
          title: "Дәл жалаушалардың арасында!",
          why: "Жәшік үйкеліс жылдамдығын сөндіргенше өзі жүрді. Жолға сай жылдамдықты дұрыс таңдадың.",
        },
        far: {
          title: "Жәшік жалаушалардан асып кетті",
          why: "Арба тоқтады, ал жәшік инерциямен әрі қарай жүрді. Мұндай жылдамдықты сөндіруге үйкеліс жетпеді.",
        },
        short: {
          title: "Жалаушаларға жетпеді",
          why: "Үйкеліс жәшіктің жылдамдығын жалаушаларға жеткенше сөндіріп тастады.",
        },
        tipFar:
          "Жылдамдықты азайт: жол жылдамдықтың квадратымен өседі, екі есе баяу болса, төрт есе қысқа. Немесе үйкелісі көбірек жолды таңда.",
        tipShort: "Жылдамдық қос немесе тайғағырақ жолды таңда.",
        speedRow: "арбаның жылдамдығы",
        flyRow: "арбадан ұшу",
        slideRow: "сырғанау",
      },
      hint: {
        farTitle: "Ой, жәшік жалаушалардан асып кетті!",
        farIce:
          "Мұзда үйкеліс жоқтың қасы, сондықтан жәшікті ештеңе тежемейді, ол ұзақ өзі жүреді. Бұл инерция.",
        far: "Жәшік тым жылдам жүрді: үйкеліс оны тоқтатып үлгермеді.",
        slower: "Арбаны <b>баяулат</b>: жәшік әлдеқайда аз жүреді.",
        rougher: "Немесе <b>асфальтты</b> таңда: онда үйкеліс күштірек.",
        shortTitle: "Жәшік жалаушаларға жетпей тоқтады",
        short: "Үйкеліс оны тым тез тежеді: жетуге жылдамдығы жетпеді.",
        faster:
          "Арбаны <b>жылдамырақ</b> жүргіз: неғұрлым жылдам болса, соғұрлым алысқа барады.",
        smoother: "Немесе <b>тайғағырақ</b> жолды таңда: мұзда үйкеліс ең аз.",
        after:
          "Көк пунктир іске қоспай тұрып-ақ жәшіктің қай жерде тоқтайтынын көрсетеді.",
      },
    },
    en: {
      title: "Stopping distance",
      task: "The cart hits the bumper and the crate keeps going. Make it stop between the flags.",
      taskKids: "The cart will hit the bumper. Make the crate stop between the flags!",
      card: "Ice, asphalt or sand: where will the crate stop?",
      params: { v: "cart speed", surface: "road" },
      opts: { ice: "ice ❄", asphalt: "asphalt", sand: "sand" },
      graph: "crate v(t)",
      stopAt: "stops after {d}",
      book: {
        slippy: "slippery: goes far",
        grippy: "rough: stops quickly",
        speed: "speed",
        road: "road",
        goes: "will travel",
        flags: "to the flags",
        fly: "flight off the cart",
        slide: "slide s = v²/2μg",
        total: "total",
        mu: "friction μ",
        note: "the cart has stopped, the crate keeps going: that's inertia",
      },
      report: {
        success: {
          title: "Right between the flags!",
          why: "The crate kept going on its own until friction used up its speed. You matched the speed to the road.",
        },
        far: {
          title: "The crate overshot the flags",
          why: "The cart stopped, but the crate kept moving by inertia. Friction wasn't enough to kill that much speed.",
        },
        short: {
          title: "It stopped short of the flags",
          why: "Friction killed the crate's speed before it reached the flags.",
        },
        tipFar:
          "Go slower: the distance grows with the square of speed, so half the speed means a quarter of the distance. Or pick a road with more grip.",
        tipShort: "Add some speed or pick a more slippery road.",
        speedRow: "cart speed",
        flyRow: "flight off the cart",
        slideRow: "slide",
      },
      hint: {
        farTitle: "Whoa, the crate overshot the flags!",
        farIce:
          "There's almost no friction on ice, so nothing slows the crate down and it keeps going for a long time. That's inertia.",
        far: "The crate was going too fast: friction didn't have time to stop it.",
        slower: "Make the cart <b>slower</b>: the crate will travel much less.",
        rougher: "Or pick <b>asphalt</b>: it has more friction.",
        shortTitle: "The crate stopped before the flags",
        short:
          "Friction slowed it down too fast: it didn't have enough speed to get there.",
        faster: "Make the cart <b>faster</b>: the faster it goes, the farther it slides.",
        smoother: "Or pick a <b>more slippery</b> road: ice has the least friction.",
        after:
          "The blue dotted line shows where the crate will stop, before you even press start.",
      },
    },
  },

  profiles: {
    kids: { fixed: { Xt: 4.5, tol: 0.6 }, controls: [speed(3), surface("ice")] },
    teens: {
      fixed: { Xt: 4.5, tol: 0.35 },
      controls: [speed(2.5, 7, 0.1), surface("asphalt")],
    },
    adults: {
      fixed: { Xt: 5.2, tol: 0.2 },
      controls: [speed(3, 8, 0.1), surface("asphalt")],
    },
  },

  sim: simulate,

  world(p) {
    return { x0: -BR.run - BR.cartLen - 0.8, x1: p.Xt + p.tol + 2.2, y0: -0.75, y1: 3.4 };
  },

  drawStatic(pen, p) {
    const w = this.world(p);
    const snowy = p.surface === "ice";
    pen.layer(`scenery-${p.surface}-${p.Xt}`, () => {
      pen.put("hill1", hill(7, 1.3), w.x0 + 2.4, 0, 0, { still: true });
      pen.put("hill2", hill(8, 1.7, "#bfdca6"), w.x0 + 7.6, 0, 0, { still: true });
      pen.put("sun", sun(1.1), w.x0 + 1.2, 2.55);
      pen.put("cloud1", cloud(1.6), w.x0 + 4.4, 2.75);
      pen.put("cloud2", cloud(1.3), w.x1 - 2.6, 2.3);
      pen.put("bird1", bird(0.32), w.x0 + 6.6, 2.85);
      pen.put("bird2", bird(0.26), w.x0 + 7.1, 3.0);
      [0.6, 1.3, 2.0].forEach((dx, i) =>
        pen.put(`pine${i}`, pine(1.5 + (i % 2) * 0.5, snowy), p.Xt + p.tol + dx + 0.3, 0),
      );
      if (snowy) {
        pen.put("snowman", snowman(1.1), Math.max(1.3, p.Xt - p.tol - 1.4), 0);
        for (let i = 0; i < 6; i++)
          pen.put(
            `flake${i}`,
            sparkle(0.16, "#8cc4e8"),
            w.x0 + 1.5 + i * 1.6,
            1.4 + ((i * 37) % 10) / 8,
          );
      }
      pen.put(`road-${p.surface}`, road(p.surface, w.x1 + 9), 0.2, 0, 0, { still: true });
      pen.put("ground", ground(w.x0 - 9, w.x1 + 9), 0, 0);
      pen.put(`zone${p.tol}`, zoneMark(p.tol, "rgba(58,113,55,0.55)"), p.Xt, 0);
      pen.put("flagL", flag(0.9), p.Xt - p.tol, 0);
      pen.put("flagR", flag(0.9), p.Xt + p.tol, 0);
      pen.put("bumper", bumper(), 0, 0);
      pen.text(L(`opts.${p.surface}`), 1.6, -0.42, { size: 17, color: COLORS.soft });
    });
  },

  drawIdle(pen, p, values, time, pred, display) {
    const x = -BR.run;
    drawCart(pen, x, -BR.run - BR.crate / 2 - 0.08, BR.deckH, 0);
    pen.arrow(x + 0.15, BR.deckH + 0.9, p.v * 0.3, 0, COLORS.vel);
    pen.text(`v = ${fmt(p.v)} ${unit("ms")}`, x + 0.2 + p.v * 0.15, BR.deckH + 1.2, {
      color: COLORS.vel,
      size: 19,
    });
    forecast(pen, p, pred, display);
  },

  drawFrame(pen, p, st, run, simT, fx) {
    pen.put(
      "cart",
      cart(BR.cartLen, BR.deckH),
      st.cartX - BR.cartLen / 2,
      0,
      st.cartV === 0 ? 0.02 : 0,
    );
    const cy = st.crateY + BR.crate / 2;
    const ghosts = fx.trail("crate", st.crateX, cy, st.rot, Math.abs(st.crateV), simT);
    ghosts.forEach((g, i) =>
      pen.put("crate", crate(BR.crate), g.x, g.y, g.rot, { alpha: 0.12 + i * 0.05 }),
    );
    pen.put("crate", crate(BR.crate), st.crateX, cy, st.rot);
    if (st.crateV > 0.05) {
      fx.speedLines(st.crateX - BR.crate / 2, cy - 0.1, st.crateV);
      pen.arrow(st.crateX + BR.crate / 2 + 0.1, cy, st.crateV * 0.3, 0, COLORS.vel);
    }
  },

  forces(pen, p, st) {
    const cy = st.crateY + BR.crate / 2;
    const mgLen = 0.9;
    pen.arrow(st.crateX, cy, 0, -mgLen, COLORS.ink);
    pen.text("mg", st.crateX + 0.28, cy - mgLen + 0.1, { size: 20 });
    pen.arrow(st.crateX, cy, 0, mgLen, COLORS.acc);
    pen.text("N", st.crateX + 0.22, cy + mgLen - 0.05, { size: 20, color: COLORS.acc });
    const fr = Math.max(0.3, mgLen * analyze(p).mu * 2.2);
    pen.arrow(st.crateX - BR.crate / 2, 0.08, -fr, 0, COLORS.force);
    pen.text("Fтр", st.crateX - BR.crate / 2 - fr / 2, 0.36, {
      size: 19,
      color: COLORS.force,
    });
  },

  onStart(run, sound) {
    sound.loop("cart-roll", 0.45);
  },
  onStop(sound) {
    sound.stopLoop("cart-roll");
  },
  onEvent(ev, run, fx, sound) {
    if (ev.type === "bump") {
      sound.stopLoop("cart-roll");
      sound.play("wall-crash", { volume: 0.5 });
      fx.chips(0.1, 0.4, 6);
    }
    if (ev.type === "land") {
      sound.play("box-drop");
      sound.play("box-slide", { volume: 0.7 });
      fx.dust(ev.x, 0, 8);
    }
  },
  focus(p, st) {
    return { x: st.crateX, y: 0.8 };
  },

  graph(p, pred, run, simT) {
    const ref = run ?? pred;
    const xMax = Math.max(1, ref?.end ?? 1);
    const f = (s) => s.crateV;
    const series = [{ pts: sample(pred, f), color: COLORS.vel, dash: true }];
    if (run) series.push({ pts: sample(run, f, simT), color: COLORS.vel, dot: true });
    return { title: L("graph"), x: "t", y: "v", xMax, yMax: p.v * 1.15, series };
  },

  book(p, display) {
    const an = analyze(p);
    const ok = an.outcome === "success";
    const cls = ok ? "c-acc" : "c-force";
    if (display === "words") {
      return {
        formula: an.mu < 0.3 ? L("book.slippy") : L("book.grippy"),
        rows: [
          [L("book.speed"), `${fmt(p.v)} ${unit("ms")}`],
          [L("book.road"), L(`opts.${p.surface}`)],
          [L("book.goes"), `${fmt(Math.min(an.stopX, 99))} ${unit("m")}`, cls],
          [L("book.flags"), `${fmt(an.lo)}–${fmt(an.hi)} ${unit("m")}`, "c-acc"],
        ],
        note: L("book.note"),
      };
    }
    return {
      formula:
        display === "full"
          ? `<i>s</i> = <i class="c-vel">v</i>√(2h/g) + (0,85<i class="c-vel">v</i>)² / 2μ<i>g</i>`
          : `<i>s</i> = <i class="c-vel">v</i>² / 2μ<i>g</i>`,
      rows: [
        [L("book.mu"), fmt(an.mu, 2)],
        [L("book.fly"), `${fmt(an.fly, 2)} ${unit("m")}`],
        [L("book.slide"), `${fmt(Math.min(an.slide, 99), 2)} ${unit("m")}`],
        [L("book.total"), `${fmt(Math.min(an.stopX, 99), 2)} ${unit("m")}`, cls],
        [L("book.flags"), `${fmt(an.lo)}–${fmt(an.hi)} ${unit("m")}`],
      ],
      note: L("book.note"),
    };
  },

  report(p, run) {
    const an = analyze(p);
    const o = run.outcome;
    const lo = speedFor(p, an.lo);
    const hi = speedFor(p, an.hi);
    return {
      title: L(`report.${o}.title`),
      why: L(`report.${o}.why`),
      rows: [
        [L("report.speedRow"), `${fmt(p.v)} ${unit("ms")}`],
        [
          L("report.flyRow"),
          `${fmt(p.v)} · √(2·${fmt(BR.deckH, 2)}/${fmt(G, 2)}) = ${fmt(an.fly, 2)} ${unit("m")}`,
        ],
        [
          L("report.slideRow"),
          `${fmt(an.vLand, 2)}² / (2·${fmt(an.mu, 2)}·${fmt(G, 2)}) = ${fmt(Math.min(an.slide, 99), 2)} ${unit("m")}`,
        ],
      ],
      bar: {
        lo,
        hi,
        you: p.v,
        min: 0,
        max: Math.max(hi * 1.6, p.v * 1.15, 3),
        unit: unit("ms"),
        digits: 1,
      },
      tip: o === "far" ? L("report.tipFar") : o === "short" ? L("report.tipShort") : "",
    };
  },

  hint(p, run) {
    if (run.outcome === "short") {
      return {
        title: L("hint.shortTitle"),
        text: L("hint.short"),
        tips: [L("hint.faster"), p.surface !== "ice" ? L("hint.smoother") : null].filter(
          Boolean,
        ),
        after: L("hint.after"),
        targets: p.surface !== "ice" ? ["v", "surface"] : ["v"],
      };
    }
    return {
      title: L("hint.farTitle"),
      text: p.surface === "ice" ? L("hint.farIce") : L("hint.far"),
      tips: [L("hint.slower"), p.surface === "ice" ? L("hint.rougher") : null].filter(
        Boolean,
      ),
      after: L("hint.after"),
      targets: p.surface === "ice" ? ["v", "surface"] : ["v"],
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
      rc.line(2, 70, 158, 70, o(1)),
      rc.rectangle(
        60,
        64,
        98,
        6,
        o(2, { fill: ROAD.ice, fillStyle: "solid", strokeWidth: 1 }),
      ),
      rc.rectangle(36, 46, 8, 24, o(3, { fill: COLORS.brick, fillStyle: "solid" })),
      rc.rectangle(4, 50, 30, 11, o(4, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.circle(10, 64, 8, o(5)),
      rc.circle(28, 64, 8, o(6)),
      rc.rectangle(
        76,
        42,
        22,
        22,
        o(7, { fill: COLORS.gold, fillStyle: "hachure", hachureGap: 3 }),
      ),
      rc.line(104, 52, 112, 52, o(8, { stroke: COLORS.vel })),
      rc.line(118, 52, 126, 52, o(9, { stroke: COLORS.vel })),
      rc.line(132, 52, 138, 52, o(10, { stroke: COLORS.vel })),
      rc.line(146, 70, 146, 42, o(11, { strokeWidth: 1.6 })),
      rc.polygon(
        [
          [146, 42],
          [158, 46],
          [146, 50],
        ],
        o(12, { fill: "#4fa35a", fillStyle: "solid", strokeWidth: 1 }),
      ),
    ];
  },
};

function drawCart(pen, frontX, crateX, deckY, rot) {
  pen.put("cart", cart(BR.cartLen, BR.deckH), frontX - BR.cartLen / 2, 0, rot);
  pen.put("crate", crate(BR.crate), crateX, deckY + BR.crate / 2, 0);
}

// Dotted forecast of the crate's path: off the deck, then along the road.
function forecast(pen, p, pred, display) {
  const an = pred?.analysis ?? analyze(p);
  const col = an.outcome === "success" ? COLORS.vel : COLORS.force;
  const pts = [];
  const tF = an.tFly;
  for (let i = 0; i <= 12; i++) {
    const tt = (tF * i) / 12;
    pts.push([p.v * tt, BR.deckH + BR.crate / 2 - 0.5 * G * tt * tt]);
  }
  const end = Math.min(an.stopX, viewEnd(p));
  pts.push([end, BR.crate / 2]);
  pen.dashed(pts, col, 2.4, [3, 9]);
  pen.text(an.stopX > viewEnd(p) ? "→" : "|", end, BR.crate / 2, {
    color: col,
    size: 24,
  });
  if (display !== "full") {
    pen.text(
      L("stopAt", { d: `${fmt(Math.min(an.stopX, 99))} ${unit("m")}` }),
      Math.min(end, viewEnd(p) - 1.2) - 0.6,
      BR.crate + 0.55,
      { color: col, size: 18 },
    );
  }
}
const viewEnd = (p) => p.Xt + p.tol + 2;
