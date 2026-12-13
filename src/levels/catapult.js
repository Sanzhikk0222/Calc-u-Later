import {
  analyze,
  simulate,
  compressionFor,
  launchPoint,
  CP,
  MASS,
} from "../physics/catapult.js";
import { G } from "../physics/core.js";
import { COLORS, pen as po, hatch } from "../render/pencil.js";
import { ground } from "../render/props.js";
import { star, sparkle } from "../render/decor.js";
import { fmt, unit, levelT } from "../core/i18n.js";

const ID = "2-2";
const L = levelT(ID);
const BOOKS = ["#7cc47a", "#e8786b", "#79aee0"];
const PENCILS = ["#e05a5a", "#f2c33c", "#5fb560", "#9b7fd4", "#4e9ad8"];
const LOOK = {
  eraser: { w: 0.15, h: 0.075, color: "#f29bb2" },
  sharpener: { w: 0.11, h: 0.08, color: "#8fb7e8" },
  weight: { w: 0.15, h: 0.1, color: "#6d6a78" },
};

const cm = (x) => `${fmt(x * 100, 0)} ${L("cm")}`;
const grams = (m) =>
  m < 1 ? `${fmt(m * 1000, 0)} ${L("g")}` : `${fmt(m, 0)} ${unit("kg")}`;

const squeeze = (initial) => ({
  key: "x",
  unit: "cm",
  show: 100,
  min: 0.02,
  max: 0.12,
  step: 0.01,
  initial,
});
const projectile = (initial) => ({
  key: "proj",
  options: [
    { value: "eraser", label: "eraser" },
    { value: "sharpener", label: "sharpener" },
    { value: "weight", label: "weight" },
  ],
  initial,
});
const tilt = (initial) => ({
  key: "angle",
  unit: "deg",
  min: 20,
  max: 60,
  step: 1,
  initial,
});

// Wooden base with the hinge at its left end, the rail is drawn separately.
const base = () => (g, seed, k) => {
  const w = 0.62 * k;
  const h = 0.07 * k;
  return [
    g.rectangle(-0.12 * k, -h, w, h, po(seed, hatch("#c98f55", { hachureGap: 4 }))),
    g.circle(
      0,
      -CP.pivotY * k,
      0.05 * k,
      po(seed + 1, { fill: COLORS.ink, fillStyle: "solid", strokeWidth: 1 }),
    ),
    g.line(0, -h, 0, -CP.pivotY * k, po(seed + 2, { strokeWidth: 3 })),
  ];
};

// Rail plank from the hinge along the launch direction, with a stop block at the spring end.
const rail = () => (g, seed, k) => {
  const len = (CP.rail + 0.06) * k;
  const top = CP.half * k;
  const t = 0.05 * k;
  return [
    g.rectangle(
      -0.04 * k,
      top,
      len,
      t,
      po(seed, hatch("#d8a467", { hachureGap: 4, hachureAngle: 30 })),
    ),
    g.rectangle(
      -0.04 * k,
      -0.05 * k,
      0.05 * k,
      top + 0.05 * k,
      po(seed + 1, hatch("#a8703d", { fillStyle: "solid" })),
    ),
  ];
};

// Prop under the rail, from the base up to the plank; anchor on the base top.
const strut = (hM) => (g, seed, k) => [
  g.line(0, 0, 0, -hM * k, po(seed, { strokeWidth: 4, stroke: "#8a5a2b" })),
  g.line(-0.05 * k, 0, 0.05 * k, 0, po(seed + 1, { strokeWidth: 2 })),
];

const springPts = (len, h, coils = 6) => {
  const pts = [[0, 0]];
  for (let i = 1; i <= coils * 2; i++)
    pts.push([(i / (coils * 2 + 1)) * len, i % 2 ? -h / 2 : h / 2]);
  pts.push([len, 0]);
  return pts;
};
const spring = (lenM) => (g, seed, k) => [
  g.linearPath(
    springPts(lenM * k, 0.07 * k),
    po(seed, { stroke: COLORS.force, strokeWidth: 2.4, roughness: 0.7 }),
  ),
];

const eraser = () => (g, seed, k) => {
  const { w, h, color } = LOOK.eraser;
  const W = w * k;
  const H = h * k;
  return [
    g.rectangle(
      -W / 2,
      -H / 2,
      W,
      H,
      po(seed, hatch(color, { hachureGap: 3.5, strokeWidth: 1.8 })),
    ),
    g.rectangle(
      W * 0.12,
      -H / 2,
      W * 0.38,
      H,
      po(seed + 1, hatch("#6fa3e0", { hachureGap: 3, strokeWidth: 1.4 })),
    ),
  ];
};
const sharpener = () => (g, seed, k) => {
  const { w, h, color } = LOOK.sharpener;
  const W = w * k;
  const H = h * k;
  return [
    g.rectangle(
      -W / 2,
      -H / 2,
      W,
      H,
      po(seed, hatch(color, { hachureGap: 3.5, strokeWidth: 1.8 })),
    ),
    g.circle(
      -W * 0.1,
      0,
      H * 0.5,
      po(seed + 1, { fill: "#fffdf5", fillStyle: "solid", strokeWidth: 1.4 }),
    ),
    g.line(
      W * 0.12,
      -H * 0.32,
      W * 0.4,
      -H * 0.32,
      po(seed + 2, { strokeWidth: 1.2, stroke: "#9aa0ad" }),
    ),
  ];
};
const weight = () => (g, seed, k) => {
  const { w, h, color } = LOOK.weight;
  const W = w * k;
  const H = h * k;
  return [
    g.arc(
      0,
      -H * 0.42,
      W * 0.6,
      H * 0.9,
      Math.PI,
      Math.PI * 2,
      false,
      po(seed, { strokeWidth: 3.2 }),
    ),
    g.polygon(
      [
        [-W * 0.36, -H / 2],
        [W * 0.36, -H / 2],
        [W / 2, H / 2],
        [-W / 2, H / 2],
      ],
      po(seed + 1, hatch(color, { hachureGap: 3, strokeWidth: 1.8 })),
    ),
  ];
};
const SHAPES = { eraser, sharpener, weight };

// Bullseye on a stem, anchor at the stem foot on the books.
const bullseye = () => (g, seed, k) => {
  const r = CP.disc * k;
  const cy = -(CP.Hc - CP.booksH) * k;
  const ring = (f, fill, s) =>
    g.circle(
      0,
      cy,
      r * 2 * f,
      po(seed + s, { fill, fillStyle: "solid", strokeWidth: 1.8, roughness: 0.6 }),
    );
  return [
    g.line(0, 0, 0, cy + r, po(seed, { strokeWidth: 3.4 })),
    g.line(-0.07 * k, 0, 0.07 * k, 0, po(seed + 1, { strokeWidth: 2.6 })),
    ring(1, "#e05555", 2),
    ring(0.74, "#fffdf5", 3),
    ring(0.5, "#e05555", 4),
    ring(0.28, "#fffdf5", 5),
    ring(0.1, COLORS.ink, 6),
  ];
};

const books = () => (g, seed, k) => {
  const h = (CP.booksH / 3) * k;
  const W = CP.booksW * k;
  const shift = [0, -0.06, 0.03];
  const out = [];
  BOOKS.forEach((c, i) => {
    const w = W * (1 - i * 0.06);
    const x = -w / 2 + shift[i] * k;
    const y = -(i + 1) * h;
    out.push(
      g.rectangle(
        x,
        y,
        w,
        h,
        po(seed + i, hatch(c, { hachureGap: 4, hachureAngle: -40 + i * 35 })),
      ),
      g.line(
        x + w - 0.06 * k,
        y + 3,
        x + w - 0.06 * k,
        y + h - 3,
        po(seed + 10 + i, { strokeWidth: 1, stroke: "#fffdf5" }),
      ),
    );
  });
  return out;
};

const pencilCup = () => (g, seed, k) => {
  const w = 0.24 * k;
  const h = 0.34 * k;
  const out = [];
  PENCILS.forEach((c, i) => {
    const x = -w / 2 + ((i + 0.6) / PENCILS.length) * w * 0.9;
    const top = -h - (0.12 + ((i * 7) % 5) * 0.035) * k;
    const pw = 0.035 * k;
    out.push(
      g.rectangle(
        x - pw / 2,
        top,
        pw,
        -h - top + 6,
        po(seed + i, { fill: c, fillStyle: "solid", strokeWidth: 1.4 }),
      ),
      g.polygon(
        [
          [x - pw / 2, top],
          [x + pw / 2, top],
          [x, top - 0.06 * k],
        ],
        po(seed + 10 + i, { fill: "#f3d7a8", fillStyle: "solid", strokeWidth: 1.2 }),
      ),
      g.line(
        x - 2,
        top - 0.04 * k,
        x + 2,
        top - 0.04 * k,
        po(seed + 20 + i, { stroke: c, strokeWidth: 3 }),
      ),
    );
  });
  out.push(
    g.rectangle(
      -w / 2,
      -h,
      w,
      h,
      po(seed + 30, hatch("#79aee0", { hachureGap: 4, hachureAngle: 60 })),
    ),
  );
  return out;
};

const ruler = (lenM) => (g, seed, k) => {
  const L0 = lenM * k;
  const h = 0.04 * k;
  const out = [
    g.rectangle(
      0,
      -h,
      L0,
      h,
      po(seed, { fill: "#f5d36b", fillStyle: "solid", strokeWidth: 1.6 }),
    ),
  ];
  const n = Math.floor(lenM / 0.05);
  for (let i = 1; i < n; i++)
    out.push(
      g.line(
        i * 0.05 * k,
        -h,
        i * 0.05 * k,
        -h + (i % 2 ? 0.3 : 0.55) * h,
        po(seed + i, { strokeWidth: 0.9, roughness: 0.6 }),
      ),
    );
  return out;
};

const plane = (sizeM) => (g, seed, k) => {
  const s = sizeM * k;
  const o = (n, fill) =>
    po(seed + n, { fill, fillStyle: "solid", strokeWidth: 1.6, roughness: 0.8 });
  return [
    g.polygon(
      [
        [-s / 2, -s * 0.12],
        [s / 2, 0],
        [-s * 0.3, s * 0.18],
      ],
      o(0, "#fffdf5"),
    ),
    g.polygon(
      [
        [-s * 0.3, s * 0.18],
        [s / 2, 0],
        [-s * 0.18, s * 0.02],
      ],
      o(1, "#dfe8f6"),
    ),
  ];
};

export default {
  id: ID,
  text: {
    ru: {
      title: "Пружинная катапульта",
      task: "Выбери снаряд и сжатие пружины, чтобы попасть в мишень.",
      taskKids: "Выбери, чем стрелять, и сожми пружину. Попади в мишень!",
      card: "Ластик, точилка или гиря: кого пружина забросит дальше?",
      params: { x: "сжатие пружины", proj: "снаряд", angle: "угол" },
      opts: { eraser: "ластик 20 г", sharpener: "точилка 50 г", weight: "гиря 1 кг" },
      names: { eraser: "ластик", sharpener: "точилка", weight: "гиря" },
      graph: "полёт y(x)",
      cm: "см",
      g: "г",
      Nm: "Н/м",
      J: "Дж",
      here: "сюда!",
      book: {
        same: "пружина одна: лёгкое летит быстрее",
        squeeze: "сжатие",
        proj: "снаряд",
        speed: "скорость",
        result: "попадёт?",
        yes: "да!",
        short: "не долетит",
        over: "перелетит",
        k: "жёсткость k",
        x: "сжатие x",
        m: "масса m",
        v: "скорость v₀",
        angle: "угол α",
        atTarget: "высота у мишени",
        need: "нужно",
        note: "пружина одна, а лёгкое летит дальше",
      },
      report: {
        success: {
          title: "В яблочко!",
          why: "Пружина отдала снаряду свою энергию, и он полетел по параболе прямо в мишень.",
        },
        short: {
          title: "Не долетел",
          why: "Скорости не хватило: тяжесть опустила снаряд раньше мишени.",
        },
        over: {
          title: "Перелетел мишень",
          why: "Снаряд вылетел слишком быстро и пронёсся выше мишени.",
        },
        energyRow: "энергия пружины",
        speedRow: "скорость вылета",
        heightRow: "высота у мишени",
        tipShort:
          "Сожми пружину сильнее или возьми снаряд полегче: у лёгкого скорость больше.",
        tipWeight:
          "Гиря слишком тяжёлая: та же пружина разгоняет её в 7 раз слабее ластика. Возьми снаряд полегче.",
        tipOver: "Сожми пружину чуть меньше или возьми снаряд потяжелее.",
      },
      hint: {
        shortTitle: "Не долетел до мишени!",
        short: "Пружина толкнула снаряд слабовато, и он упал раньше времени.",
        weightTitle: "Гиря почти не полетела!",
        weight:
          "Пружина одна и та же, а гиря очень тяжёлая. Тяжёлую вещь пружина разгоняет еле-еле, а лёгкую — очень быстро.",
        more: "Сожми пружину <b>сильнее</b>: она толкнёт мощнее.",
        lighter: "Или выбери снаряд <b>полегче</b>: ластик полетит быстрее всех.",
        lighterW: "Выбери снаряд <b>полегче</b>: ластик или точилку.",
        overTitle: "Ого, перелетел!",
        over: "Снаряд вылетел слишком быстро и пронёсся над мишенью.",
        less: "Сожми пружину <b>чуть меньше</b>.",
        heavier:
          "Или выбери снаряд <b>потяжелее</b>: точилку пружина разгонит медленнее.",
        after: "Пунктир ещё до пуска показывает, куда полетит снаряд.",
      },
    },
    kk: {
      title: "Серіппелі катапульта",
      task: "Нысанаға тигізу үшін снаряд пен серіппенің қысылуын таңда.",
      taskKids: "Немен ататыныңды таңдап, серіппені қыс. Нысанаға тигіз!",
      card: "Өшіргіш, ұштағыш әлде гір тасы: серіппе қайсысын алысқа лақтырады?",
      params: { x: "серіппенің қысылуы", proj: "снаряд", angle: "бұрыш" },
      opts: { eraser: "өшіргіш 20 г", sharpener: "ұштағыш 50 г", weight: "гір 1 кг" },
      names: { eraser: "өшіргіш", sharpener: "ұштағыш", weight: "гір" },
      graph: "ұшу y(x)",
      cm: "см",
      g: "г",
      Nm: "Н/м",
      J: "Дж",
      here: "осында!",
      book: {
        same: "серіппе біреу: жеңіл зат жылдамырақ ұшады",
        squeeze: "қысылуы",
        proj: "снаряд",
        speed: "жылдамдық",
        result: "тие ме?",
        yes: "иә!",
        short: "жетпейді",
        over: "асып кетеді",
        k: "қатаңдық k",
        x: "қысылу x",
        m: "масса m",
        v: "жылдамдық v₀",
        angle: "бұрыш α",
        atTarget: "нысана тұсындағы биіктік",
        need: "керегі",
        note: "серіппе біреу, ал жеңіл зат алысқа ұшады",
      },
      report: {
        success: {
          title: "Дәл ортасына!",
          why: "Серіппе энергиясын снарядқа берді, ол парабола бойымен тура нысанаға ұшты.",
        },
        short: {
          title: "Жетпей қалды",
          why: "Жылдамдық жетпеді: ауырлық күші снарядты нысанаға дейін жерге түсірді.",
        },
        over: {
          title: "Нысанадан асып кетті",
          why: "Снаряд тым жылдам ұшып шығып, нысананың үстінен өтіп кетті.",
        },
        energyRow: "серіппенің энергиясы",
        speedRow: "ұшып шығу жылдамдығы",
        heightRow: "нысана тұсындағы биіктік",
        tipShort:
          "Серіппені қаттырақ қыс немесе жеңілірек снаряд ал: жеңілдің жылдамдығы көп.",
        tipWeight:
          "Гір тым ауыр: сол серіппе оны өшіргіштен 7 есе баяу үдетеді. Жеңілірек снаряд ал.",
        tipOver: "Серіппені сәл азырақ қыс немесе ауырырақ снаряд ал.",
      },
      hint: {
        shortTitle: "Нысанаға жетпеді!",
        short: "Серіппе снарядты әлсіз итерді, сондықтан ол ерте құлады.",
        weightTitle: "Гір ұшпай қалды десе де болады!",
        weight:
          "Серіппе сол біреу, ал гір өте ауыр. Ауыр затты серіппе әзер қозғайды, ал жеңіл затты қатты жылдамдатады.",
        more: "Серіппені <b>қаттырақ</b> қыс: ол күштірек итереді.",
        lighter: "Немесе <b>жеңілірек</b> снаряд таңда: өшіргіш бәрінен жылдам ұшады.",
        lighterW: "<b>Жеңілірек</b> снаряд таңда: өшіргіш не ұштағыш.",
        overTitle: "Ой, асып кетті!",
        over: "Снаряд тым жылдам ұшып шығып, нысананың үстінен өтіп кетті.",
        less: "Серіппені <b>сәл азырақ</b> қыс.",
        heavier:
          "Немесе <b>ауырырақ</b> снаряд таңда: ұштағышты серіппе баяуырақ үдетеді.",
        after: "Пунктир іске қоспай тұрып-ақ снарядтың қайда ұшатынын көрсетеді.",
      },
    },
    en: {
      title: "Spring catapult",
      task: "Pick a projectile and how far to squeeze the spring to hit the target.",
      taskKids: "Pick what to shoot and squeeze the spring. Hit the target!",
      card: "Eraser, sharpener or a weight: which one does the spring throw farther?",
      params: { x: "spring squeeze", proj: "projectile", angle: "angle" },
      opts: { eraser: "eraser 20 g", sharpener: "sharpener 50 g", weight: "weight 1 kg" },
      names: { eraser: "eraser", sharpener: "sharpener", weight: "weight" },
      graph: "flight y(x)",
      cm: "cm",
      g: "g",
      Nm: "N/m",
      J: "J",
      here: "here!",
      book: {
        same: "one spring: light things fly faster",
        squeeze: "squeeze",
        proj: "projectile",
        speed: "speed",
        result: "will it hit?",
        yes: "yes!",
        short: "falls short",
        over: "flies over",
        k: "stiffness k",
        x: "squeeze x",
        m: "mass m",
        v: "speed v₀",
        angle: "angle α",
        atTarget: "height at the target",
        need: "needed",
        note: "same spring, but the light one flies farther",
      },
      report: {
        success: {
          title: "Bullseye!",
          why: "The spring gave its energy to the projectile, and it flew along a parabola right into the target.",
        },
        short: {
          title: "Fell short",
          why: "Not enough speed: gravity brought the projectile down before the target.",
        },
        over: {
          title: "Flew over the target",
          why: "The projectile left too fast and sailed above the target.",
        },
        energyRow: "spring energy",
        speedRow: "launch speed",
        heightRow: "height at the target",
        tipShort:
          "Squeeze the spring harder or pick a lighter projectile: the lighter one gets more speed.",
        tipWeight:
          "The weight is far too heavy: the same spring gives it 7 times less speed than the eraser. Pick something lighter.",
        tipOver: "Squeeze the spring a bit less or pick a heavier projectile.",
      },
      hint: {
        shortTitle: "It didn't reach the target!",
        short: "The spring gave it too weak a push, so it came down too early.",
        weightTitle: "The weight hardly flew at all!",
        weight:
          "It's the same spring, but the weight is really heavy. A spring can barely speed up a heavy thing, but it makes a light one go very fast.",
        more: "Squeeze the spring <b>harder</b>: it will push with more force.",
        lighter: "Or pick a <b>lighter</b> projectile: the eraser flies fastest of all.",
        lighterW: "Pick a <b>lighter</b> projectile: the eraser or the sharpener.",
        overTitle: "Whoa, it flew over!",
        over: "The projectile left too fast and sailed over the target.",
        less: "Squeeze the spring <b>a little less</b>.",
        heavier:
          "Or pick a <b>heavier</b> projectile: the spring speeds up the sharpener less.",
        after:
          "The dotted line shows where the projectile will fly, before you even press start.",
      },
    },
  },

  profiles: {
    kids: {
      fixed: { D: 2.4, R: 0.3, angle: 40 },
      controls: [squeeze(0.05), projectile("sharpener")],
    },
    teens: {
      fixed: { D: 2.4, R: 0.18, angle: 40 },
      controls: [squeeze(0.08), projectile("eraser")],
    },
    adults: {
      fixed: { D: 2.7, R: 0.1 },
      controls: [squeeze(0.06), projectile("sharpener"), tilt(40)],
    },
  },

  sim: simulate,

  world(p) {
    return {
      x0: -0.92,
      x1: p.D + 0.85,
      y0: -0.3,
      y1: 1.45,
      keep: { x1: p.D + CP.disc + 0.25, y1: CP.Hc + CP.disc + 0.2 },
    };
  },

  drawStatic(pen, p, st) {
    const w = this.world(p);
    const angle = p.angle ?? CP.angle;
    pen.layer(`scenery-${p.D}-${angle}`, () => {
      pen.put("star1", star(0.17), 0.45, 1.18);
      pen.put("star2", star(0.12, "#ef7f5f"), 1.15, 1.32);
      pen.put("star3", star(0.1, "#7cc47a"), -0.3, 1.08);
      pen.put("star4", star(0.15, "#79aee0"), p.D - 0.75, 1.22);
      pen.put("spark1", sparkle(0.14, "#e9a21a"), 1.75, 1.05);
      pen.put("spark2", sparkle(0.12, "#d46a9a"), -0.75, 0.9);
      pen.dashed(
        [
          [0.85, 1.12],
          [1.0, 1.04],
          [1.18, 1.06],
          [1.32, 1.16],
          [1.5, 1.22],
          [1.66, 1.24],
        ],
        "#7e9cc0",
        1.6,
        [4, 7],
      );
      pen.put("plane", plane(0.32), 1.86, 1.28, 0.12);
      pen.put("ground", ground(w.x0 - 9, w.x1 + 9), 0, 0);
      pen.put("ruler", ruler(p.D - 1.4), 0.75, 0, 0, { still: true });
      pen.put("cup", pencilCup(), -0.62, 0);
      pen.put("books", books(), p.D, 0);
      pen.put("base", base(), 0, 0);
      const a = (angle * Math.PI) / 180;
      const sx = 0.36 * Math.cos(a);
      pen.put(
        `strut${angle}`,
        strut(CP.pivotY - 0.07 + sx * Math.tan(a) - (CP.half + 0.05) / Math.cos(a)),
        sx,
        0.07,
      );
      pen.put("rail", rail(), 0, CP.pivotY, a);
      pen.text(L("here"), p.D + CP.disc + 0.22, CP.Hc + CP.disc + 0.02, {
        color: COLORS.force,
        size: 22,
      });
      pen.text("↙", p.D + CP.disc + 0.08, CP.Hc + CP.disc - 0.1, {
        color: COLORS.force,
        size: 22,
      });
      pen.text(`${fmt(angle, 0)}°`, 0.5, CP.pivotY + 0.02, {
        size: 17,
        color: COLORS.soft,
      });
    });
    const wob = st?.wobble ? Math.sin(st.t * 38) * 0.07 * st.wobble : 0;
    pen.put("target", bullseye(), p.D, CP.booksH, wob);
  },

  drawIdle(pen, p, values, time, pred, display) {
    const an = pred?.analysis ?? analyze(p);
    const a = (an.angle * Math.PI) / 180;
    const pos = CP.rail - p.x;
    drawLoaded(pen, p, pos, a);
    const px = pos * Math.cos(a);
    const py = CP.pivotY + pos * Math.sin(a);
    // on narrow screens the small captions would pile onto each other
    if (pen.px() > 110) {
      pen.text(L(`names.${p.proj}`), px - 0.12, py + 0.1, {
        color: "#c2507a",
        size: 18,
        align: "right",
      });
      pen.text(`x = ${cm(p.x)}`, -0.2, 0.3, { color: COLORS.force, size: 19 });
    }
    forecast(pen, p, an, display);
  },

  drawFrame(pen, p, st, run, simT, fx) {
    const a = (run.analysis.angle * Math.PI) / 180;
    drawSpring(pen, p.proj, st.mode === "push" ? st.pos : CP.rail, a);
    const shape = SHAPES[p.proj]();
    const speed = Math.hypot(st.vx, st.vy);
    const ghosts = fx.trail(
      "proj",
      st.x,
      st.y,
      st.rot,
      st.mode === "fly" ? speed : 0,
      simT,
    );
    ghosts.forEach((g, i) =>
      pen.put(p.proj, shape, g.x, g.y, g.rot, { alpha: 0.12 + i * 0.05 }),
    );
    pen.put(p.proj, shape, st.x, st.y + restLift(p, st), st.rot);
    if (st.mode === "fly" && speed > 0.3) {
      const k = Math.min(0.5, speed * 0.06) / speed;
      pen.arrow(st.x, st.y + 0.12, st.vx * k, st.vy * k, COLORS.vel);
    }
  },

  forces(pen, p, st) {
    const an = analyze(p);
    const a = (an.angle * Math.PI) / 180;
    const F = CP.k * (CP.rail - st.pos);
    const mg = an.m * G;
    const scale = 0.5 / Math.max(F, mg);
    const len = (f) => Math.max(0.12, f * scale);
    const [cx, cy] = [st.x, st.y];
    const fl = len(F);
    pen.arrow(cx, cy, fl * Math.cos(a), fl * Math.sin(a), COLORS.force);
    pen.text(
      `F = kx = ${fmt(F, 0)} ${unit("N")}`,
      cx + fl * Math.cos(a) + 0.08,
      cy + fl * Math.sin(a) + 0.1,
      {
        size: 19,
        color: COLORS.force,
        align: "left",
      },
    );
    const gl = len(mg);
    pen.arrow(cx, cy, 0, -gl, COLORS.ink);
    pen.text(`mg = ${fmt(mg, mg < 1 ? 1 : 0)} ${unit("N")}`, cx + 0.12, cy - gl - 0.06, {
      size: 19,
      align: "left",
    });
    const nl = len(mg * Math.cos(a));
    pen.arrow(cx, cy, -nl * Math.sin(a), nl * Math.cos(a), COLORS.acc);
    pen.text("N", cx - nl * Math.sin(a) - 0.08, cy + nl * Math.cos(a) + 0.06, {
      size: 19,
      color: COLORS.acc,
    });
  },

  onStart(run, sound) {
    sound.play("spring-load", { volume: 0.6 });
  },
  onEvent(ev, run, fx, sound, p) {
    if (ev.type === "release") {
      sound.play("spring-release");
      if (ev.v > 3) sound.play("flight", { volume: 0.4 });
    }
    if (ev.type === "hit") {
      sound.play("target-hit");
      fx.chips(p.D, ev.y, 10, COLORS.gold);
    }
    if (ev.type === "bounce") sound.play("brick-hit", { volume: 0.45 });
    if (ev.type === "land") {
      const heavy = MASS[p.proj] > 0.5;
      sound.play("box-drop", { volume: heavy ? 1 : 0.45, pitch: heavy ? 0.8 : 1.4 });
      fx.dust(ev.x, ev.y, heavy ? 10 : 4, heavy ? 1 : 0.5);
    }
  },
  focus(p, st) {
    return { x: st.x, y: Math.max(0.5, st.y) };
  },
  floorAt(p, x) {
    return Math.abs(x - p.D) <= CP.booksW / 2 ? CP.booksH : 0;
  },

  graph(p, pred, run, simT) {
    const an = pred?.analysis ?? analyze(p);
    const xMax = p.D + 0.8;
    const yMax = Math.min(2.4, Math.max(CP.Hc + CP.disc + 0.2, an.apex + 0.1));
    const path = (tl, until) => {
      const pts = [];
      for (const f of tl?.frames ?? []) {
        if (f.t > until || f.x > xMax) break;
        if (f.mode !== "push") pts.push([f.x, Math.min(f.y, yMax)]);
      }
      return pts.filter((_, i, arr) => i % 6 === 0 || i === arr.length - 1);
    };
    const series = [{ pts: path(pred, Infinity), color: COLORS.vel, dash: true }];
    if (run) series.push({ pts: path(run, simT), color: COLORS.vel, dot: true });
    return {
      title: L("graph"),
      x: "x",
      y: "y",
      xMax,
      yMax,
      bars: [
        {
          x0: p.D - CP.booksW / 2,
          x1: p.D + CP.booksW / 2,
          y1: CP.booksH,
          color: "#c4694f",
        },
        { x0: p.D - 0.05, x1: p.D + 0.05, y0: an.lo, y1: an.hi, color: COLORS.acc },
      ],
      series,
    };
  },

  book(p, display) {
    const an = analyze(p);
    const ok = an.outcome === "success";
    const cls = ok ? "c-acc" : "c-force";
    if (display === "words") {
      return {
        formula: L("book.same"),
        rows: [
          [L("book.squeeze"), cm(p.x)],
          [L("book.proj"), L(`opts.${p.proj}`)],
          [L("book.speed"), `${fmt(an.v0)} ${unit("ms")}`],
          [L("book.result"), L(`book.${ok ? "yes" : an.outcome}`), cls],
        ],
        note: L("book.note"),
      };
    }
    const rows = [
      [L("book.k"), `${CP.k} ${L("Nm")}`],
      [L("book.x"), cm(p.x)],
      [L("book.m"), grams(an.m)],
      [`${L("book.v")} = x·√(k/m)`, `${fmt(an.v0)} ${unit("ms")}`],
    ];
    if (display === "full") rows.push([L("book.angle"), `${fmt(an.angle, 0)}°`]);
    rows.push(
      [
        L("book.atTarget"),
        an.yD < 0 ? L("book.short") : `${fmt(an.yD, 2)} ${unit("m")}`,
        cls,
      ],
      [L("book.need"), `${fmt(an.lo, 2)}–${fmt(an.hi, 2)} ${unit("m")}`],
    );
    return {
      formula:
        display === "full"
          ? `<i class="c-vel">v</i>₀ = <i>x</i>·√(<i>k</i>/<i>m</i>)`
          : `<i>k</i>·<i>x</i>² / 2 = <i>m</i>·<i class="c-vel">v</i>² / 2`,
      rows,
      note: L("book.note"),
    };
  },

  report(p, run) {
    const an = analyze(p);
    const o = run.outcome;
    const lo = compressionFor(p, an.lo) * 100;
    const hi = compressionFor(p, an.hi) * 100;
    const you = p.x * 100;
    const s = p.D - an.x0;
    let tip = "";
    if (o === "short")
      tip = p.proj === "weight" ? L("report.tipWeight") : L("report.tipShort");
    if (o === "over") tip = L("report.tipOver");
    return {
      title: L(`report.${o}.title`),
      why: L(`report.${o}.why`),
      rows: [
        [
          L("report.energyRow"),
          `k·x²/2 = ${CP.k}·${fmt(p.x, 2)}²/2 = ${fmt(an.energy, 2)} ${L("J")}`,
        ],
        [
          L("report.speedRow"),
          `x·√(k/m) = ${fmt(p.x, 2)}·√(${CP.k}/${fmt(an.m, 2)}) = ${fmt(an.v0)} ${unit("ms")}`,
        ],
        [
          L("report.heightRow"),
          an.yD < -1
            ? L("book.short")
            : `${fmt(an.y0, 2)} + ${fmt(s, 2)}·tg ${fmt(an.angle, 0)}° − ${fmt(G, 2)}·${fmt(s, 2)}²/(2·${fmt(an.v0)}²·cos² ${fmt(an.angle, 0)}°) = ${fmt(an.yD, 2)} ${unit("m")}`,
        ],
      ],
      bar: {
        lo,
        hi,
        you,
        min: 0,
        max: Math.max(hi * 1.3, you * 1.15, 14),
        unit: L("cm"),
        digits: 1,
      },
      tip,
    };
  },

  hint(p, run) {
    const ctl = this.profiles.kids.controls.map((c) => c.key);
    if (run.outcome === "over") {
      const heavier = p.proj === "eraser";
      return {
        title: L("hint.overTitle"),
        text: L("hint.over"),
        tips: [L("hint.less"), heavier ? L("hint.heavier") : null].filter(Boolean),
        after: L("hint.after"),
        targets: heavier ? ctl : ["x"],
      };
    }
    if (p.proj === "weight") {
      return {
        title: L("hint.weightTitle"),
        text: L("hint.weight"),
        tips: [L("hint.lighterW")],
        after: L("hint.after"),
        targets: ["proj"],
      };
    }
    const lighter = p.proj === "sharpener";
    return {
      title: L("hint.shortTitle"),
      text: L("hint.short"),
      tips: [L("hint.more"), lighter ? L("hint.lighter") : null].filter(Boolean),
      after: L("hint.after"),
      targets: lighter ? ctl : ["x"],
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
      rc.line(2, 72, 158, 72, o(1)),
      rc.rectangle(
        8,
        66,
        34,
        6,
        o(2, { fill: "#c98f55", fillStyle: "solid", strokeWidth: 1.2 }),
      ),
      rc.line(12, 62, 40, 42, o(3, { strokeWidth: 4, stroke: "#a8703d" })),
      rc.rectangle(
        34,
        36,
        10,
        6,
        o(4, { fill: "#f29bb2", fillStyle: "solid", strokeWidth: 1.2 }),
      ),
      rc.path(
        "M48 34 Q86 0 122 30",
        o(5, { stroke: COLORS.vel, strokeWidth: 1.6, strokeLineDash: [4, 5] }),
      ),
      rc.rectangle(
        112,
        62,
        38,
        10,
        o(6, { fill: BOOKS[2], fillStyle: "hachure", hachureGap: 3 }),
      ),
      rc.rectangle(
        115,
        53,
        34,
        9,
        o(7, { fill: BOOKS[1], fillStyle: "hachure", hachureGap: 3 }),
      ),
      rc.line(131, 53, 131, 46, o(8)),
      rc.circle(131, 32, 28, o(9, { fill: "#e05555", fillStyle: "solid" })),
      rc.circle(
        131,
        32,
        16,
        o(10, { fill: "#fffdf5", fillStyle: "solid", strokeWidth: 1.2 }),
      ),
      rc.circle(
        131,
        32,
        5,
        o(11, { fill: COLORS.ink, fillStyle: "solid", strokeWidth: 1 }),
      ),
    ];
  },
};

// The weight is taller than the others: lift it so it sits on whatever it landed on.
const restLift = (p, st) =>
  p.proj === "weight" && st.mode === "rest" ? LOOK.weight.h / 2 - CP.half : 0;

function drawSpring(pen, proj, pos, a) {
  const back = 0.01;
  const len = Math.max(0.03, pos - LOOK[proj].w / 2 - back);
  const key = Math.round(len * 200);
  pen.put(
    `spring${key}`,
    spring(key / 200),
    back * Math.cos(a),
    CP.pivotY + back * Math.sin(a),
    a,
  );
}

function drawLoaded(pen, p, pos, a) {
  drawSpring(pen, p.proj, pos, a);
  pen.put(p.proj, SHAPES[p.proj](), pos * Math.cos(a), CP.pivotY + pos * Math.sin(a), a);
}

// Dotted parabola from the release point to wherever the projectile ends up.
function forecast(pen, p, an, display) {
  const ok = an.outcome === "success";
  const col = ok ? COLORS.vel : COLORS.force;
  const top = CP.booksH + CP.half;
  const down = (h) =>
    an.x0 + an.vx * ((an.vy + Math.sqrt(an.vy * an.vy + 2 * G * (an.y0 - h))) / G);
  const side = p.D - CP.booksW / 2 - CP.half;
  const ends = {
    desk: an.landX,
    books: side,
    top: down(top),
    hit: p.D,
    target: p.D,
    past: down(top) <= p.D + CP.booksW / 2 + CP.half ? down(top) : an.landX,
  };
  const end = Math.min(ends[an.end], p.D + 1.2);
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const x = an.x0 + ((end - an.x0) * i) / 40;
    pts.push([x, an.yAt(x)]);
  }
  pen.dashed(pts, col, 2.4, [3, 9]);
  const vl = Math.min(0.5, an.v0 * 0.06);
  if (vl * pen.px() > 8) {
    const a = (an.angle * Math.PI) / 180;
    pen.arrow(an.x0 + 0.05, an.y0 + 0.12, vl * Math.cos(a), vl * Math.sin(a), COLORS.vel);
  }
  if (display !== "full")
    pen.text(`v₀ = ${fmt(an.v0)} ${unit("ms")}`, an.x0 - 0.08, an.y0 + 0.36, {
      color: COLORS.vel,
      size: 19,
      align: "right",
    });
}
