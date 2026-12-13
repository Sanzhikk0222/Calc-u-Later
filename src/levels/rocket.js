import { analyze, simulate, massFor, RK, SLOTS, rearOf } from "../physics/rocket.js";
import { G } from "../physics/core.js";
import { COLORS, pen as po, hatch } from "../render/pencil.js";
import { ground, zoneMark } from "../render/props.js";
import { star, sparkle, flag, saturn, moon } from "../render/decor.js";
import { sample } from "../ui/graph.js";
import { fmt, unit, levelT } from "../core/i18n.js";

const ID = "3-1";
const L = levelT(ID);
const NOSE_RED = "#d9534f";
const WOOD = "#b07a3e";
const STONE = "#8d8a96";

const throws = (initial) => ({
  key: "n",
  options: [1, 2, 3, 4, 5].map((n) => ({ value: n, label: `n${n}` })),
  initial,
});
const mass = (initial) => ({
  key: "m",
  unit: "kg",
  min: 0.5,
  max: 2,
  step: 0.1,
  initial,
});
const speed = (initial) => ({
  key: "u",
  unit: "ms",
  min: 3,
  max: 10,
  step: 0.5,
  initial,
});

const solid = (fill) => ({ fill, fillStyle: "solid" });
const sub = ["₀", "₁", "₂", "₃", "₄", "₅"];
const momentum = () => `${unit("kg")}·${unit("ms")}`;

// Cart dressed as a rocket. Origin at the nose tip on the rails, y down.
const rocketCart = () => (g, seed, k) => {
  const nose = RK.nose * k;
  const body = RK.body * k;
  const top = -RK.deckH * k;
  const floor = -0.34 * k;
  const rear = -nose - body;
  const mid = (top + floor) / 2;
  const r = 0.14 * k;
  const ink = (s, extra = {}) => po(seed + s, extra);
  const wheel = (x, s) => [
    g.circle(x, -r, r * 2, ink(s, { ...solid("#fffdf5"), strokeWidth: 2 })),
    g.circle(x, -r, r * 0.7, ink(s + 1, { ...solid(COLORS.ink), strokeWidth: 1 })),
  ];
  return [
    g.polygon(
      [
        [rear + 0.02 * k, top + 0.1 * k],
        [rear - 0.2 * k, floor + 0.04 * k],
        [rear + 0.02 * k, floor],
      ],
      ink(1, hatch(NOSE_RED, { hachureGap: 4, strokeWidth: 1.8 })),
    ),
    g.rectangle(
      rear + 0.04 * k,
      floor,
      body - 0.06 * k,
      0.12 * k,
      ink(2, { ...solid("#fffdf5"), strokeWidth: 1.8 }),
    ),
    g.rectangle(rear, top, body, floor - top, ink(3, { ...solid("#fffdf5") })),
    g.polygon(
      [
        [-nose, top],
        [0, mid],
        [-nose, floor],
      ],
      ink(4, hatch(NOSE_RED, { hachureGap: 4.5, stroke: "#a8342f" })),
    ),
    g.circle(
      rear + body * 0.52,
      mid,
      0.24 * k,
      ink(5, { ...solid("#dcecfb"), stroke: COLORS.vel, strokeWidth: 2.6 }),
    ),
    g.circle(
      rear + body * 0.52 - 0.035 * k,
      mid - 0.02 * k,
      0.025 * k,
      ink(6, { ...solid(COLORS.ink), strokeWidth: 0.6 }),
    ),
    g.circle(
      rear + body * 0.52 + 0.035 * k,
      mid - 0.02 * k,
      0.025 * k,
      ink(7, { ...solid(COLORS.ink), strokeWidth: 0.6 }),
    ),
    g.arc(
      rear + body * 0.52,
      mid + 0.01 * k,
      0.1 * k,
      0.07 * k,
      0.4,
      Math.PI - 0.4,
      false,
      ink(8, { strokeWidth: 1.4 }),
    ),
    g.line(
      rear + body * 0.82,
      top + 0.08 * k,
      rear + body * 0.82,
      floor - 0.06 * k,
      ink(9, { strokeWidth: 1, roughness: 1.4 }),
    ),
    ...wheel(rear + 0.3 * k, 10),
    ...wheel(-nose - 0.3 * k, 12),
  ];
};

// Basket at the cart's rear: origin at its bottom-left corner on the deck.
const basket = () => (g, seed, k) => {
  const w = 0.58 * k;
  const h = 0.15 * k;
  const out = [
    g.rectangle(
      0,
      -h,
      w,
      h,
      po(seed, hatch(WOOD, { hachureGap: 5, stroke: "#7a5228", strokeWidth: 1.8 })),
    ),
  ];
  for (let x = w / 4; x < w - 2; x += w / 4)
    out.push(
      g.line(
        x,
        -h,
        x,
        0,
        po(seed + x, { stroke: "#7a5228", strokeWidth: 1, roughness: 1.4 }),
      ),
    );
  return out;
};

// Grey weight, centered.
const weight = () => (g, seed, k) => [
  g.circle(
    0,
    0,
    RK.r * 2 * k,
    po(
      seed,
      hatch(STONE, {
        hachureGap: 3,
        stroke: COLORS.ink,
        strokeWidth: 1.8,
        roughness: 0.9,
      }),
    ),
  ),
  g.arc(
    -0.03 * k,
    -0.03 * k,
    RK.r * 1.1 * k,
    RK.r * 1.1 * k,
    Math.PI * 1.1,
    Math.PI * 1.5,
    false,
    po(seed + 1, { stroke: "#ffffff", strokeWidth: 1.6, roughness: 0.6 }),
  ),
];

// Wooden sleepers under the rails, from x0 to x1 meters.
const sleepers = (x0, x1) => (g, seed, k) => {
  const out = [];
  const w = 0.34 * k;
  const h = 0.08 * k;
  for (let x = x0 * k; x < x1 * k; x += 0.62 * k)
    out.push(
      g.rectangle(
        x - w / 2,
        -h / 2,
        w,
        h,
        po(seed + x, {
          ...solid(WOOD),
          stroke: "#7a5228",
          strokeWidth: 1.2,
          roughness: 0.8,
        }),
      ),
    );
  return out;
};

// Comet flying up-right, anchor at its head.
const comet =
  (sizeM = 1.2) =>
  (g, seed, k) => {
    const s = sizeM * k;
    const out = [];
    [-0.06, 0, 0.06].forEach((dy, i) =>
      out.push(
        g.line(
          -0.95 * s,
          (dy + 0.3) * s,
          -0.12 * s,
          dy * s * 0.4,
          po(seed + i, { stroke: "#8fb8ea", strokeWidth: 2.2 - i * 0.4 }),
        ),
      ),
    );
    out.push(
      g.circle(
        0,
        0,
        0.17 * s,
        po(seed + 5, { ...solid("#dcecfb"), stroke: COLORS.vel, strokeWidth: 2.2 }),
      ),
    );
    return out;
  };

// Little planet with craters, anchor at its center.
const planet =
  (sizeM = 0.5, color = "#f4a6b8", line = "#c4607c") =>
  (g, seed, k) => {
    const d = sizeM * k;
    return [
      g.circle(
        0,
        0,
        d,
        po(seed, hatch(color, { hachureGap: 3.5, stroke: line, strokeWidth: 1.8 })),
      ),
      g.circle(
        -0.15 * d,
        -0.1 * d,
        0.22 * d,
        po(seed + 1, { stroke: line, strokeWidth: 1.2 }),
      ),
      g.circle(
        0.2 * d,
        0.16 * d,
        0.14 * d,
        po(seed + 2, { stroke: line, strokeWidth: 1.2 }),
      ),
    ];
  };

const viewEnd = (p) => p.Xt + p.tol + 1.8;

export default {
  id: ID,
  text: {
    ru: {
      title: "Ракета-тележка",
      task: "Бросай грузики назад, чтобы тележка остановилась у финишного флажка.",
      taskKids:
        "Бросай грузики назад, и тележка поедет вперёд! Пусть она остановится у флажка.",
      card: "Бросаешь грузик назад, а едешь вперёд. Как так?",
      params: { n: "бросков", m: "грузик", u: "скорость броска" },
      opts: { n1: "1", n2: "2", n3: "3", n4: "4", n5: "5" },
      graph: "v(t): ступенька на каждый бросок",
      basket: "грузики",
      start: "старт",
      throwN: "бросок {k}",
      finish: "финиш",
      stopAt: "доедет до {d}",
      book: {
        more: "больше бросков: дальше уедет",
        throws: "бросков",
        kick: "прибавка за бросок",
        goes: "докатится до",
        zone: "финиш",
        pm: "импульс грузика m·u",
        cartM: "масса тележки M",
        dv: "прибавка Δv",
        dvLast: "последний Δv",
        after: "после {n} бросков",
        path: "докатится до",
        mu: "трение качения μ",
        note: "толкаешь грузик назад, он толкает тебя вперёд",
      },
      report: {
        success: {
          title: "Точно у флажка!",
          why: "Каждый бросок толкал тележку вперёд ровно с той же силой, с какой она толкала грузик назад. Ты набрал нужную скорость.",
        },
        short: {
          title: "Не докатилась до финиша",
          why: "Грузики толкали тележку вперёд, но вместе их толчков не хватило: трение остановило её раньше флажка.",
        },
        far: {
          title: "Проехала мимо финиша",
          why: "Толчков было слишком много: тележка набрала такую скорость, что трение не успело остановить её у флажка.",
        },
        tipShort:
          "Добавь бросков или сделай грузик тяжелее: каждый бросок прибавляет Δv = m·u / M.",
        tipFar:
          "Брось меньше раз или возьми грузик полегче: путь растёт как квадрат скорости.",
        firstRow: "бросок 1",
        lastRow: "после {n} бросков",
        pathRow: "путь",
      },
      hint: {
        shortTitle: "Тележка не доехала до флажка",
        short:
          "Когда ты бросаешь грузик назад, грузик в ответ толкает тележку вперёд. Это как оттолкнуться от стенки. Толчков было мало, тележка разогналась чуть-чуть и остановилась на {d}, а флажок дальше.",
        more: "Сделай <b>больше бросков</b>: каждый бросок — ещё один толчок вперёд.",
        moreOne:
          "Попробуй на <b>один бросок больше</b> и смотри, где закончится пунктир.",
        farTitle: "Ух, тележка промчалась мимо флажка!",
        far: "Каждый брошенный грузик толкает тележку вперёд. Толчков было так много, что она разогналась и укатилась на {d}, дальше флажка.",
        fewer:
          "Сделай <b>меньше бросков</b>: чем меньше толчков, тем ближе остановится тележка.",
        fewerOne: "Попробуй на <b>один бросок меньше</b>.",
        after:
          "Синий пунктир ещё до пуска показывает, докуда докатится тележка. Пусть он кончается у флажка!",
      },
      forceNote: "|F1| = |F2|",
    },
    kk: {
      title: "Зымыран-арба",
      task: "Жүктерді артқа лақтыр, арба мәре жалаушасының жанында тоқтасын.",
      taskKids:
        "Жүктерді артқа лақтыр, сонда арба алға жүреді! Ол жалаушаның жанында тоқтасын.",
      card: "Жүкті артқа лақтырасың, ал өзің алға жүресің. Бұл қалай?",
      params: { n: "лақтыру саны", m: "жүк", u: "лақтыру жылдамдығы" },
      opts: { n1: "1", n2: "2", n3: "3", n4: "4", n5: "5" },
      graph: "v(t): әр лақтыруға бір баспалдақ",
      basket: "жүктер",
      start: "старт",
      throwN: "{k}-лақтыру",
      finish: "мәре",
      stopAt: "{d} жерге жетеді",
      book: {
        more: "лақтыру көп болса, алысқа барады",
        throws: "лақтыру саны",
        kick: "бір лақтырудан қосылатыны",
        goes: "жететін жері",
        zone: "мәре",
        pm: "жүктің импульсі m·u",
        cartM: "арбаның массасы M",
        dv: "қосымша Δv",
        dvLast: "соңғы Δv",
        after: "{n} лақтырудан кейін",
        path: "жететін жері",
        mu: "домалау үйкелісі μ",
        note: "жүкті артқа итересің, ол сені алға итереді",
      },
      report: {
        success: {
          title: "Дәл жалаушаның жанында!",
          why: "Әр лақтыру кезінде жүк арбаны алға дәл арба оны артқа итерген күшпен итерді. Сен қажетті жылдамдықты жинадың.",
        },
        short: {
          title: "Мәреге жетпеді",
          why: "Жүктер арбаны алға итерді, бірақ олардың итерісі жетпеді: үйкеліс арбаны жалаушаға дейін тоқтатты.",
        },
        far: {
          title: "Мәреден өтіп кетті",
          why: "Итеріс тым көп болды: арба сондай жылдамдық алды, үйкеліс оны жалауша жанында тоқтатып үлгермеді.",
        },
        tipShort:
          "Лақтыруды көбейт немесе жүкті ауырырақ ал: әр лақтыру Δv = m·u / M қосады.",
        tipFar:
          "Азырақ лақтыр немесе жеңілірек жүк ал: жол жылдамдықтың квадратымен өседі.",
        firstRow: "1-лақтыру",
        lastRow: "{n} лақтырудан кейін",
        pathRow: "жол",
      },
      hint: {
        shortTitle: "Арба жалаушаға жетпеді",
        short:
          "Сен жүкті артқа лақтырғанда, жүк те арбаны алға итереді. Қабырғадан итеріліп кеткен сияқты. Итеріс аз болды, арба сәл ғана жылдамдап, {d} жерде тоқтады, ал жалауша әрі қарай.",
        more: "<b>Көбірек лақтыр</b>: әр лақтыру — алға тағы бір итеріс.",
        moreOne:
          "<b>Бір рет көбірек</b> лақтырып көр де, пунктирдің қай жерде біткенін қара.",
        farTitle: "Ой, арба жалаушаның жанынан зулап өтіп кетті!",
        far: "Лақтырылған әр жүк арбаны алға итереді. Итеріс сондай көп болды, арба қатты жылдамдап, жалаушадан әрі, {d} жерге дейін домалады.",
        fewer: "<b>Азырақ лақтыр</b>: итеріс аз болса, арба жақынырақ тоқтайды.",
        fewerOne: "<b>Бір рет азырақ</b> лақтырып көр.",
        after:
          "Көк пунктир іске қоспай тұрып-ақ арбаның қайда дейін жететінін көрсетеді. Ол жалаушаның жанында бітсін!",
      },
      forceNote: "|F1| = |F2|",
    },
    en: {
      title: "Rocket cart",
      task: "Throw the weights backwards so the cart stops at the finish flag.",
      taskKids:
        "Throw the weights backwards and the cart rolls forwards! Make it stop at the flag.",
      card: "You throw a weight backwards and roll forwards. How come?",
      params: { n: "throws", m: "weight", u: "throw speed" },
      opts: { n1: "1", n2: "2", n3: "3", n4: "4", n5: "5" },
      graph: "v(t): one step per throw",
      basket: "weights",
      start: "start",
      throwN: "throw {k}",
      finish: "finish",
      stopAt: "rolls to {d}",
      book: {
        more: "more throws: rolls farther",
        throws: "throws",
        kick: "boost per throw",
        goes: "rolls to",
        zone: "finish",
        pm: "weight's momentum m·u",
        cartM: "cart mass M",
        dv: "boost Δv",
        dvLast: "last Δv",
        after: "after {n} throws",
        path: "rolls to",
        mu: "rolling friction μ",
        note: "you push the weight back, it pushes you forward",
      },
      report: {
        success: {
          title: "Right at the flag!",
          why: "Every throw pushed the cart forwards exactly as hard as the cart pushed the weight backwards. You built up just the right speed.",
        },
        short: {
          title: "It stopped before the finish",
          why: "The weights pushed the cart forwards, but all their pushes together weren't enough: friction stopped it before the flag.",
        },
        far: {
          title: "It rolled past the finish",
          why: "Too many pushes: the cart got so fast that friction couldn't stop it at the flag.",
        },
        tipShort: "Add throws or use a heavier weight: each throw adds Δv = m·u / M.",
        tipFar:
          "Throw fewer times or use a lighter weight: the distance grows with the square of the speed.",
        firstRow: "throw 1",
        lastRow: "after {n} throws",
        pathRow: "distance",
      },
      hint: {
        shortTitle: "The cart didn't reach the flag",
        short:
          "When you throw a weight backwards, the weight pushes the cart forwards in return. It's like pushing off a wall. There weren't enough pushes, so the cart only sped up a little and stopped at {d}, but the flag is farther.",
        more: "Do <b>more throws</b>: every throw is one more push forwards.",
        moreOne: "Try <b>one more throw</b> and watch where the dotted line ends.",
        farTitle: "Whoa, the cart zoomed past the flag!",
        far: "Every weight you throw pushes the cart forwards. There were so many pushes that it sped up a lot and rolled all the way to {d}, past the flag.",
        fewer: "Do <b>fewer throws</b>: fewer pushes means the cart stops sooner.",
        fewerOne: "Try <b>one throw fewer</b>.",
        after:
          "The blue dotted line shows where the cart will stop, before you even press start. Make it end at the flag!",
      },
      forceNote: "|F1| = |F2|",
    },
  },

  profiles: {
    kids: { fixed: { m: 1, u: 6, Xt: 4.8, tol: 0.7 }, controls: [throws(2)] },
    teens: { fixed: { u: 6, Xt: 4, tol: 0.3 }, controls: [mass(1), throws(2)] },
    adults: { fixed: { Xt: 4.5, tol: 0.15 }, controls: [mass(1), speed(4), throws(3)] },
  },

  params(fixed, values, age) {
    return { ...fixed, ...values, age };
  },

  sim(p) {
    return simulate(p, viewEnd(p) + RK.nose + RK.body + 0.4);
  },

  world(p) {
    const x1 = viewEnd(p);
    return { x0: -5, x1, y0: -0.75, y1: 3.6, keep: { x1: p.Xt + p.tol + 0.6, y1: 1.4 } };
  },

  drawStatic(pen, p) {
    const w = this.world(p);
    pen.layer(`scenery-${p.Xt}-${p.tol}`, () => {
      const span = w.x1 - w.x0;
      const at = (f) => w.x0 + span * f;
      pen.put("saturn", saturn(1.5), at(0.11), 2.55);
      pen.put("comet", comet(1.1), at(0.44), 2.95);
      pen.put("planet", planet(0.45), at(0.6), 2.35);
      pen.put("moon", moon(1.0), at(0.74), 1.95);
      const stars = [
        [0.04, 1.45, 0.28, "#f2b632"],
        [0.25, 3.0, 0.3, "#f2b632"],
        [0.22, 1.75, 0.2, "#7fb6e8"],
        [0.35, 2.4, 0.22, "#f28db2"],
        [0.53, 1.6, 0.2, "#f2b632"],
        [0.64, 1.45, 0.26, "#8fd18a"],
        [0.84, 2.75, 0.22, "#b79ce8"],
        [0.92, 1.75, 0.2, "#f2b632"],
      ];
      stars.forEach(([f, y, s, c], i) => pen.put(`star${i}`, star(s, c), at(f), y));
      [
        [0.16, 1.5],
        [0.5, 2.5],
        [0.68, 3.05],
        [0.97, 2.4],
      ].forEach(([f, y], i) =>
        pen.put(`spark${i}`, sparkle(0.18, i % 2 ? "#e9a21a" : "#7fb6e8"), at(f), y),
      );

      pen.put("sleepers", sleepers(w.x0 - 1, w.x1 + 2), 0, 0, 0, { still: true });
      pen.put("ground", ground(w.x0 - 9, w.x1 + 9), 0, 0);
      pen.put(
        `zone${p.tol}`,
        zoneMark(p.tol * 2, "rgba(58,113,55,0.6)"),
        p.Xt - p.tol,
        0,
      );
      pen.put("flag", flag(1.0), p.Xt + p.tol, 0);
    });
    pen.text(L("finish"), p.Xt + p.tol + 0.15, 1.2, { size: 18, color: COLORS.acc });
    pen.text(L("start"), 0, -0.32, { size: 17, color: COLORS.soft });
  },

  drawIdle(pen, p, values, time, pred, display) {
    drawCart(pen, 0, null, RK.weights);
    pen.text(L("basket"), rearOf(0) + 0.3, RK.deckH + 0.62, {
      size: 17,
      color: COLORS.soft,
    });
    forecast(pen, p, pred, display);
  },

  drawFrame(pen, p, st, run, simT, fx, frozen) {
    const done = run.events.filter((e) => e.type === "throw" && e.t <= simT);
    // faded copies of the cart where it stood at earlier throws
    let lastGhost = st.x;
    const ghosts = [
      { x: 0 },
      ...done.map((e) => ({ x: e.x, label: L("throwN", { k: e.k + 1 }) })),
    ];
    for (let i = ghosts.length - 1; i >= 0; i--) {
      const g = ghosts[i];
      if (lastGhost - g.x < RK.body + RK.nose * 0.6) continue;
      pen.put("cart", rocketCart(), g.x, 0, 0, { alpha: 0.16 });
      // the start has its own label under the rails
      if (g.label && g.x > 1)
        pen.text(g.label, g.x, -0.32, {
          size: 16,
          color: COLORS.soft,
        });
      lastGhost = g.x;
    }

    drawCart(pen, st.x, st, Math.round(st.left));
    for (let j = 0; j < RK.weights; j++) {
      if (st[`ws${j}`] < 0.5) continue;
      pen.put("weight", weight(), st[`wx${j}`], st[`wy${j}`]);
    }

    const len = Math.min(1.6, Math.max(0.5, p.m * p.u * 0.13));
    const recent = done[done.length - 1];
    if (frozen) return;
    if (recent && st[`ws${RK.weights - 1 - recent.k}`] < 1.5) {
      const wi = RK.weights - 1 - recent.k;
      const wx = st[`wx${wi}`];
      const wy = st[`wy${wi}`];
      pen.arrow(wx - RK.r - 0.05, wy, -len, 0, COLORS.force);
      pen.text("−p", wx - RK.r - 0.05 - len / 2, wy + 0.25, {
        size: 19,
        color: COLORS.force,
      });
      pen.arrow(st.x + 0.1, 0.48, len, 0, COLORS.vel);
      pen.text("+p", st.x + 0.1 + len / 2, 0.75, { size: 19, color: COLORS.vel });
    } else if (st.v > 0.05) {
      pen.arrow(st.x + 0.1, 0.48, Math.min(1.4, st.v * 0.5), 0, COLORS.vel);
    }
  },

  forces(pen, p, st) {
    const first = RK.weights - 1;
    const wx = st[`wx${first}`];
    const wy = st[`wy${first}`];
    const len = 1.1;
    pen.arrow(wx - RK.r, wy, -len, 0, COLORS.force);
    indexed(pen, "F", "1", wx - RK.r - len - 18 / pen.px(), wy, COLORS.force);
    // the same push acts on the cart through the basket, forwards
    const rear = rearOf(st.x);
    const y = RK.deckH + 0.6;
    pen.arrow(rear + 0.05, y, len, 0, COLORS.vel);
    const m = 1 / pen.px();
    const lx = rear + len + 22 * m;
    indexed(pen, "F", "2", lx, y, COLORS.vel);
    pen.text("= −", lx + 30 * m, y, { size: 22, color: COLORS.vel });
    indexed(pen, "F", "1", lx + 58 * m, y, COLORS.vel);
    pen.text(L("forceNote"), rear + 0.6, y + 0.48, { size: 20, color: COLORS.ink });
  },

  onStart(run, sound) {
    sound.loop("cart-roll", 0.35);
  },
  onStop(sound) {
    sound.stopLoop("cart-roll");
  },
  onEvent(ev, run, fx, sound) {
    if (ev.type === "throw") {
      sound.play("push", { volume: 0.8 });
    }
    if (ev.type === "land") {
      sound.play("box-drop", { volume: 0.45 });
      fx.dust(ev.x, 0, 3, 0.5);
      fx.chips(ev.x, 0.1, 3, STONE);
    }
    if (ev.type === "stop") sound.stopLoop("cart-roll");
  },
  focus(p, st) {
    return { x: st.x - 0.6, y: 0.7 };
  },

  graph(p, pred, run, simT) {
    const ref = run ?? pred;
    const xMax = Math.max(1, ref?.end ?? 1);
    const an = analyze(p);
    const f = (s) => s.v;
    const series = [{ pts: sample(pred, f), color: COLORS.vel, dash: true }];
    if (run) series.push({ pts: sample(run, f, simT), color: COLORS.vel, dot: true });
    return {
      title: L("graph"),
      x: "t",
      y: "v",
      xMax,
      yMax: Math.max(0.3, an.vLast * 1.2),
      series,
    };
  },

  book(p, display) {
    const an = analyze(p);
    const cls = an.outcome === "success" ? "c-acc" : "c-force";
    const m = unit("m");
    const ms = unit("ms");
    const goes = `${fmt(Math.min(an.stopX, 99))} ${m}`;
    const zone = `${fmt(an.lo)}–${fmt(an.hi)} ${m}`;
    if (display === "words") {
      return {
        formula: L("book.more"),
        rows: [
          [L("book.throws"), `${p.n}`],
          [L("book.kick"), `≈ ${fmt(an.steps[0].dv, 2)} ${ms}`],
          [L("book.goes"), goes, cls],
          [L("book.zone"), zone, "c-acc"],
        ],
        note: L("book.note"),
      };
    }
    const s0 = an.steps[0];
    const sn = an.steps[an.steps.length - 1];
    if (display === "full") {
      return {
        formula: `Δ<i class="c-vel">v</i><sub>k</sub> = <i>m</i><i>u</i> / <i>M</i><sub>k</sub>, &nbsp;<i>s</i> = <i class="c-vel">v</i>² / 2μ<i>g</i>`,
        rows: [
          [L("book.pm"), `${fmt(an.pm, 1)} ${momentum()}`],
          [`${L("book.dv")}${sub[1]}`, `${fmt(s0.dv, 2)} ${ms}`],
          [`${L("book.dvLast")}`, `${fmt(sn.dv, 2)} ${ms}`],
          [L("book.after", { n: p.n }), `${fmt(an.vLast, 2)} ${ms}`],
          [L("book.path"), `${fmt(Math.min(an.stopX, 99), 2)} ${m}`, cls],
          [L("book.zone"), zone],
        ],
        note: L("book.note"),
      };
    }
    return {
      formula: `<i>m</i>·<i>u</i> = <i>M</i>·Δ<i class="c-vel">v</i>`,
      rows: [
        [L("book.pm"), `${fmt(an.pm, 1)} ${momentum()}`],
        [L("book.cartM"), `${fmt(s0.massAfter, 1)} ${unit("kg")}`],
        [L("book.dv"), `${fmt(s0.dv, 2)} ${ms}`],
        [L("book.after", { n: p.n }), `${fmt(an.vLast, 2)} ${ms}`],
        [L("book.path"), goes, cls],
        [L("book.zone"), zone],
      ],
      note: L("book.note"),
    };
  },

  report(p, run) {
    const an = analyze(p);
    const o = run.outcome;
    const s0 = an.steps[0];
    const ms = unit("ms");
    const last = an.steps[an.steps.length - 1];
    const tail = an.vLast ** 2 / (2 * an.aRoll);
    const rows = [
      [
        L("report.firstRow"),
        `Δv = ${fmt(p.m, 1)}·${fmt(p.u, 1)} / ${fmt(s0.massAfter, 1)} = ${fmt(s0.dv, 2)} ${ms}`,
      ],
      [L("report.lastRow", { n: p.n }), `v = ${fmt(an.vLast, 2)} ${ms}`],
      [
        L("report.pathRow"),
        `${fmt(last.x, 2)} + ${fmt(an.vLast, 2)}² / (2·${fmt(RK.mu, 2)}·${fmt(G, 2)}) = ${fmt(last.x + tail, 2)} ${unit("m")}`,
      ],
    ];
    return {
      title: L(`report.${o}.title`),
      why: L(`report.${o}.why`),
      rows,
      // kids only choose the number of throws, so their bar shows the distance itself
      bar: p.age === "kids" ? distanceBar(an) : massBar(p, an),
      tip: o === "far" ? L("report.tipFar") : o === "short" ? L("report.tipShort") : "",
    };
  },

  hint(p, run) {
    const an = analyze(p);
    const d = `${fmt(Math.min(an.stopX, 99))} ${unit("m")}`;
    if (run.outcome === "far") {
      return {
        title: L("hint.farTitle"),
        text: L("hint.far", { d }),
        tips: [L("hint.fewer"), L("hint.fewerOne")],
        after: L("hint.after"),
        targets: ["n"],
      };
    }
    return {
      title: L("hint.shortTitle"),
      text: L("hint.short", { d }),
      tips: [L("hint.more"), L("hint.moreOne")],
      after: L("hint.after"),
      targets: ["n"],
    };
  },

  picture(rc) {
    const o = (seed, extra = {}) => ({
      seed,
      stroke: COLORS.ink,
      strokeWidth: 1.8,
      roughness: 1,
      ...extra,
    });
    const out = [rc.line(2, 70, 158, 70, o(1))];
    for (let x = 8; x < 158; x += 14)
      out.push(
        rc.rectangle(
          x,
          68,
          9,
          4,
          o(30 + x, { fill: WOOD, fillStyle: "solid", strokeWidth: 0.8 }),
        ),
      );
    out.push(
      rc.rectangle(60, 46, 40, 16, o(2, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.polygon(
        [
          [100, 46],
          [114, 54],
          [100, 62],
        ],
        o(3, { fill: NOSE_RED, fillStyle: "hachure", hachureGap: 3 }),
      ),
      rc.circle(
        82,
        54,
        8,
        o(4, { stroke: COLORS.vel, fill: "#dcecfb", fillStyle: "solid" }),
      ),
      rc.circle(67, 66, 7, o(5, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.circle(93, 66, 7, o(6, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.rectangle(
        61,
        40,
        14,
        6,
        o(7, { fill: WOOD, fillStyle: "solid", strokeWidth: 1.2 }),
      ),
      rc.circle(42, 40, 9, o(8, { fill: STONE, fillStyle: "hachure", hachureGap: 2.5 })),
      rc.line(34, 40, 18, 40, o(9, { stroke: COLORS.force })),
      rc.line(18, 40, 23, 37, o(10, { stroke: COLORS.force })),
      rc.line(18, 40, 23, 43, o(11, { stroke: COLORS.force })),
      rc.line(118, 54, 132, 54, o(12, { stroke: COLORS.vel })),
      rc.line(132, 54, 127, 51, o(13, { stroke: COLORS.vel })),
      rc.line(132, 54, 127, 57, o(14, { stroke: COLORS.vel })),
      rc.line(148, 70, 148, 42, o(15, { strokeWidth: 1.6 })),
      rc.polygon(
        [
          [148, 42],
          [158, 46],
          [148, 50],
        ],
        o(16, { fill: "#4fa35a", fillStyle: "solid", strokeWidth: 1 }),
      ),
    );
    return out;
  },
};

// Cart with its basket; weights still on board are drawn from the state, or in their slots.
function drawCart(pen, x, st, left) {
  pen.put("cart", rocketCart(), x, 0);
  for (let j = 0; j < left; j++) {
    const wx = st ? st[`wx${j}`] : rearOf(x) + SLOTS[j][0];
    const wy = st ? st[`wy${j}`] : RK.deckH + SLOTS[j][1];
    pen.put("weight", weight(), wx, wy);
  }
  pen.put("basket", basket(), rearOf(x) + 0.02, RK.deckH);
}

// "F" with a small index; Caveat has no subscript digits. Offsets are in screen pixels.
function indexed(pen, base, idx, x, y, color) {
  const m = 1 / pen.px();
  pen.text(base, x - 4 * m, y, { size: 24, color });
  pen.text(idx, x + 6 * m, y - 6 * m, { size: 16, color });
}

// Dotted forecast ahead of the nose: where the cart will stop.
function forecast(pen, p, pred, display) {
  const an = pred?.analysis ?? analyze(p);
  const col = an.outcome === "success" ? COLORS.vel : COLORS.force;
  const y = 0.3;
  const end = Math.min(an.stopX, viewEnd(p) - 0.2);
  if (end > 0.15)
    pen.dashed(
      [
        [0.15, y],
        [end, y],
      ],
      col,
      2.4,
      [3, 9],
    );
  pen.text(an.stopX > viewEnd(p) - 0.2 ? "→" : "|", Math.max(end, 0.15), y, {
    color: col,
    size: 24,
  });
  if (display !== "full") {
    const label = L("stopAt", { d: `${fmt(Math.min(an.stopX, 99))} ${unit("m")}` });
    pen.text(label, Math.min(Math.max(end, 1.2), viewEnd(p) - 1.3), y + 0.42, {
      color: col,
      size: 18,
    });
  }
}

// Where the cart stopped against the finish zone.
function distanceBar(an) {
  const max = Math.max(an.hi * 1.6, Math.min(an.stopX, 99) * 1.1);
  return {
    lo: an.lo,
    hi: an.hi,
    you: Math.min(an.stopX, 99),
    min: 0,
    max,
    unit: unit("m"),
    digits: 1,
  };
}

// Mass range that wins with the other settings kept; when it is out of the slider's reach,
// the distance bar says more.
function massBar(p, an) {
  const lo = massFor(p, an.lo);
  const hi = massFor(p, an.hi);
  const c = mass(1);
  if (hi < c.min || lo > c.max) return distanceBar(an);
  return { lo, hi, you: p.m, min: 0, max: c.max + 0.5, unit: unit("kg"), digits: 1 };
}
