import { analyze, simulate, speedFor, BT } from "../physics/boat.js";
import { G } from "../physics/core.js";
import { COLORS, pen as po, hatch } from "../render/pencil.js";
import {
  sun,
  cloud,
  bird,
  hill,
  duck,
  lifebuoy,
  reeds,
  bunting,
} from "../render/decor.js";
import { fmt, unit, levelT } from "../core/i18n.js";

const ID = "3-2";
const L = levelT(ID);
const WATER = "#9fd0ec";
const WOOD = "#c99a5b";
const solid = (fill) => ({ fill, fillStyle: "solid" });

const speed = (initial, step = 0.5) => ({
  key: "v",
  unit: "ms",
  min: 2,
  max: 8,
  step,
  initial,
});
const boatMass = (initial) => ({
  key: "m2",
  unit: "kg",
  min: 20,
  max: 200,
  step: 10,
  initial,
});
const kidMass = (initial) => ({
  key: "m1",
  unit: "kg",
  min: 20,
  max: 90,
  step: 5,
  initial,
});

// Cute pencil kid, anchor at the feet. squat 0..1 bends the knees.
const kid =
  (pose, squat = 0) =>
  (g, seed, k) => {
    const f = (BT.kidH * k) / 110;
    const P = (x, y) => [x * f, y * f];
    const o = (i, extra = {}) => po(seed + i, { strokeWidth: 2, ...extra });
    const dy = squat * 14;
    const hip = -38 + dy;
    const out = [];
    // legs: thigh to a knee pushed forward when squatting, then to the foot
    const legs =
      pose === "fly"
        ? [
            [-4, -16, -14, -4],
            [5, -14, 2, -2],
          ]
        : [
            [-5 + squat * 6, -19 + dy / 2, -7, 0],
            [5 + squat * 6, -19 + dy / 2, 7, 0],
          ];
    legs.forEach(([kx, ky, fx, fy], i) => {
      out.push(
        g.linearPath(
          [P(i ? 4 : -4, hip), P(kx, ky), P(fx, fy)],
          o(1 + i, { stroke: COLORS.ink }),
        ),
        g.line(...P(fx, fy), ...P(fx + 6, fy), o(3 + i, { strokeWidth: 3 })),
      );
    });
    out.push(
      g.polygon(
        [P(-10, hip - 10), P(10, hip - 10), P(11, hip + 1), P(-11, hip + 1)],
        o(5, solid("#e0823e")),
      ),
      g.polygon(
        [P(-8, -78 + dy), P(8, -78 + dy), P(11, hip - 9), P(-11, hip - 9)],
        o(
          6,
          hatch("#5d9bd8", {
            hachureGap: 2.6 * f + 1.2,
            hachureAngle: 60,
            stroke: "#3b6fa8",
          }),
        ),
      ),
    );
    const sh = -74 + dy;
    const arms = {
      stand: [
        [-15, sh + 14, -15, sh + 26],
        [15, sh + 14, 15, sh + 26],
      ],
      crouch: [
        [-16, sh + 12, -24, sh + 20],
        [14, sh + 12, 8, sh + 24],
      ],
      fly: [
        [-16, sh - 14, -14, sh - 30],
        [16, sh - 8, 30, sh - 18],
      ],
      swim: [
        [-18, sh - 12, -26, sh - 26],
        [18, sh - 12, 26, sh - 26],
      ],
    }[pose === "stand" && squat > 0.3 ? "crouch" : pose];
    arms.forEach(([ex, ey, hx, hy], i) => {
      out.push(
        g.linearPath([P(i ? 7 : -7, sh), P(ex, ey), P(hx, hy)], o(7 + i)),
        g.circle(
          ...P(hx, hy),
          5 * f,
          o(9 + i, { ...solid("#f6d2b0"), strokeWidth: 1.2 }),
        ),
      );
    });
    const hy = -92 + dy;
    out.push(
      g.circle(...P(0, hy), 26 * f, o(11, { ...solid("#f6d2b0"), strokeWidth: 1.8 })),
      g.path(
        `M${-13 * f} ${(hy - 1) * f} Q${-12 * f} ${(hy - 16) * f} ${2 * f} ${(hy - 14) * f} Q${12 * f} ${(hy - 14) * f} ${13 * f} ${(hy - 3) * f} Q${6 * f} ${(hy - 9) * f} ${-2 * f} ${(hy - 8) * f} Q${-9 * f} ${(hy - 7) * f} ${-13 * f} ${(hy - 1) * f} Z`,
        o(12, { ...solid("#8a5a2c"), stroke: "#6b4a2b", strokeWidth: 1.4 }),
      ),
      g.circle(
        ...P(3, hy + 1),
        3.4 * f,
        o(13, { ...solid(COLORS.ink), strokeWidth: 0.5, roughness: 0.4 }),
      ),
      g.circle(
        ...P(9, hy + 1),
        3.4 * f,
        o(14, { ...solid(COLORS.ink), strokeWidth: 0.5, roughness: 0.4 }),
      ),
      g.circle(...P(10, hy + 6), 4.5 * f, { seed, stroke: "none", ...solid("#f3a4a4") }),
      g.arc(
        ...P(5, hy + 5),
        9 * f,
        7 * f,
        0.3,
        Math.PI - 0.5,
        false,
        o(15, { strokeWidth: 1.4 }),
      ),
    );
    return out;
  };

// Rowing boat, anchor at the middle of its waterline.
const boat = () => (g, seed, k) => {
  const L2 = (BT.boatLen * k) / 2;
  const rim = 0.38 * k;
  const bot = 0.16 * k;
  const o = (i, extra = {}) => po(seed + i, extra);
  const hull = [
    [-L2, -rim],
    [L2 + 0.12 * k, -rim - 0.05 * k],
    [L2 - 0.32 * k, bot],
    [-L2 + 0.18 * k, bot],
  ];
  return [
    g.polygon(hull, { seed, stroke: "none", ...solid("#fbe3dc") }),
    g.polygon(
      hull,
      o(0, hatch("#e06358", { hachureGap: 4, stroke: "#a83232", strokeWidth: 2.4 })),
    ),
    g.line(
      -L2 + 0.04 * k,
      -rim + 0.1 * k,
      L2 + 0.02 * k,
      -rim + 0.06 * k,
      o(1, { stroke: "#ffffff", strokeWidth: 3.2, roughness: 0.8 }),
    ),
    g.line(
      -L2 + 0.12 * k,
      -0.04 * k,
      L2 - 0.18 * k,
      -0.06 * k,
      o(2, { stroke: "#ffffff", strokeWidth: 2.2, roughness: 0.8 }),
    ),
    g.line(
      -L2 - 0.05 * k,
      -rim,
      L2 + 0.16 * k,
      -rim - 0.05 * k,
      o(3, { stroke: "#7a2a2a", strokeWidth: 2.6 }),
    ),
  ];
};

// A short strip of water drawn in front of whatever sits in the lake.
const ripple = (wM) => (g, seed, k) => {
  const w = wM * k;
  const n = Math.max(2, Math.round(wM / 0.35));
  let d = `M${-w / 2} 0`;
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + ((i + 0.5) * w) / n;
    d += ` Q${x} ${i % 2 ? 5 : -5} ${-w / 2 + ((i + 1) * w) / n} 0`;
  }
  return [g.path(d, po(seed, { stroke: "#3f8fc4", strokeWidth: 2.2 }))];
};

// Wooden pier from its front edge, `lenM` long, deck at BT.pier.
const pier = (lenM) => (g, seed, k) => {
  const w = lenM * k;
  const top = -BT.pier * k;
  const th = 0.13 * k;
  const out = [];
  for (let x = 0.12 * k, i = 0; x < w; x += 1.25 * k, i++) {
    out.push(
      g.rectangle(
        x - 0.07 * k,
        top + th,
        0.15 * k,
        1.2 * k,
        po(
          seed + 20 + i,
          hatch("#a87a45", { hachureGap: 3.5, hachureAngle: 70, stroke: "#6b4a2b" }),
        ),
      ),
    );
    if (x + 1.25 * k < w)
      out.push(
        g.line(
          x + 0.08 * k,
          top + th + 0.06 * k,
          x + 1.17 * k,
          top + th + 0.5 * k,
          po(seed + 40 + i, { stroke: "#7a5a34", strokeWidth: 1.6 }),
        ),
      );
  }
  out.push(
    g.rectangle(
      0,
      top,
      w,
      th,
      po(seed, hatch(WOOD, { hachureGap: 4, hachureAngle: -30, stroke: "#6b4a2b" })),
    ),
  );
  for (let x = 0.45 * k, i = 0; x < w; x += 0.45 * k, i++)
    out.push(
      g.line(
        x,
        top + 2,
        x,
        top + th - 2,
        po(seed + 60 + i, { stroke: "#6b4a2b", strokeWidth: 1.2 }),
      ),
    );
  return out;
};

const post = () => (g, seed, k) => [
  g.rectangle(
    -0.06 * k,
    -BT.postH * k,
    0.12 * k,
    BT.postH * k,
    po(seed, hatch("#a87a45", { hachureGap: 3, hachureAngle: 70, stroke: "#6b4a2b" })),
  ),
  g.circle(0, -BT.postH * k, 0.07 * k, po(seed + 1, solid("#6b4a2b"))),
];

const lily = (sizeM, flower) => (g, seed, k) => {
  const s = sizeM * k;
  const out = [
    g.path(
      `M${0.06 * s} ${-0.06 * s} L${0.5 * s} ${-0.1 * s} A${0.5 * s} ${0.16 * s} 0 1 1 ${0.12 * s} ${-0.17 * s} Z`,
      po(seed, { ...solid("#7cc46c"), stroke: "#3f7d3a", strokeWidth: 1.6 }),
    ),
  ];
  if (flower)
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i - 2) * 0.55;
      out.push(
        g.ellipse(
          Math.cos(a) * 0.09 * s,
          -0.2 * s + Math.sin(a) * 0.09 * s,
          0.09 * s,
          0.17 * s,
          po(seed + 1 + i, { ...solid("#f6a6c8"), stroke: "#c95f8e", strokeWidth: 1.2 }),
        ),
      );
    }
  if (flower)
    out.push(
      g.circle(
        0,
        -0.18 * s,
        0.07 * s,
        po(seed + 9, { ...solid("#f7cf4a"), strokeWidth: 0.8 }),
      ),
    );
  return out;
};

// Fish caught mid-jump over a little arc of spray, anchor where it left the water.
const fish = (sizeM) => (g, seed, k) => {
  const s = sizeM * k;
  const out = [
    g.path(
      `M0 0 Q${0.45 * s} ${-1.1 * s} ${0.95 * s} 0`,
      po(seed, { stroke: "#5aa6d6", strokeWidth: 1.8, roughness: 0.8 }),
    ),
    g.ellipse(
      0.5 * s,
      -0.68 * s,
      0.42 * s,
      0.2 * s,
      po(seed + 1, { ...solid("#f2924a"), stroke: "#c4602b", strokeWidth: 1.6 }),
    ),
    g.polygon(
      [
        [0.3 * s, -0.68 * s],
        [0.18 * s, -0.8 * s],
        [0.18 * s, -0.56 * s],
      ],
      po(seed + 2, { ...solid("#f2924a"), stroke: "#c4602b", strokeWidth: 1.4 }),
    ),
    g.circle(0.62 * s, -0.71 * s, 0.05 * s, po(seed + 3, solid(COLORS.ink))),
  ];
  [0.1, 0.85, 1.0].forEach((x, i) =>
    out.push(
      g.circle(
        x * s,
        -(0.12 + i * 0.05) * s,
        0.06 * s,
        po(seed + 5 + i, { stroke: "#5aa6d6", strokeWidth: 1.2 }),
      ),
    ),
  );
  return out;
};

// Lake surface with hachured water down to the bottom of the view.
const lake = (x0, x1, depth) => (g, seed, k) => {
  const out = [
    g.rectangle(x0 * k, 0, (x1 - x0) * k, depth * k, {
      seed,
      stroke: "none",
      fill: WATER,
      fillStyle: "hachure",
      hachureGap: 7,
      hachureAngle: -60,
      fillWeight: 1.1,
    }),
  ];
  let d = `M${x0 * k} 0`;
  const step = 0.5 * k;
  for (let x = x0 * k; x < x1 * k; x += step)
    d += ` Q${x + step / 2} ${-6} ${x + step} 0`;
  out.push(
    g.path(d, po(seed + 1, { stroke: "#3f8fc4", strokeWidth: 2.2, roughness: 0.9 })),
  );
  for (let i = 0, x = x0 * k + 0.7 * k; x < x1 * k; x += 1.1 * k, i++) {
    const y = (0.3 + (i % 3) * 0.18) * k;
    out.push(
      g.path(
        `M${x} ${y} q${0.12 * k} ${-0.08 * k} ${0.24 * k} 0`,
        po(seed + 10 + i, { stroke: "#5aa6d6", strokeWidth: 1.4 }),
      ),
    );
  }
  return out;
};

export default {
  id: ID,
  text: {
    ru: {
      title: "Прыжок с лодки",
      task: "Прыгни на пристань и приземлись на зелёную полосу. Лодка уплывёт назад, учти это!",
      taskKids: "Прыгни с лодки прямо на зелёную полосу пристани!",
      card: "Прыгаешь вперёд, а лодка уплывает назад. Почему?",
      params: { v: "скорость прыжка", m2: "масса лодки", m1: "масса мальчика" },
      graph: "импульсы: p₁ = −p₂",
      kid: "мальчик →",
      boatBar: "← лодка",
      boat: "лодка ←",
      zone: "сюда!",
      water: "в воду",
      flyTo: "долетит до {d}",
      fKid: "на мальчика",
      fBoat: "на лодку",
      book: {
        words: "толкнул лодку назад, а она толкнула тебя вперёд",
        jump: "скорость прыжка",
        boatBack: "лодка уплывёт назад",
        reach: "долетишь до",
        zone: "зелёная полоса",
        kid: "мальчик m₁",
        boat: "лодка m₂",
        v1: "мальчик полетит v₁",
        v2: "лодка уйдёт назад v₂",
        land: "приземлится на",
        shore: "с берега долетел бы до",
        share: "доля m₂/(m₁+m₂)",
        note: "лёгкая лодка уплывает из-под ног и забирает часть прыжка",
      },
      report: {
        success: {
          title: "Точно на полосу!",
          why: "Ты оттолкнул лодку назад, а она с той же силой толкнула тебя вперёд. Импульсы вышли равными, и скорости тебе хватило ровно до полосы.",
        },
        splash: {
          title: "Плюх! Не допрыгнул",
          why: "Лодка поехала назад и унесла с собой часть толчка. Тебе досталась скорость меньше, чем при прыжке с берега.",
        },
        far: {
          title: "Перелетел полосу",
          why: "Толчок вышел слишком сильным: даже после того, как лодка забрала свою долю, скорости осталось с запасом.",
        },
        tipSplash:
          "Прыгай сильнее или возьми лодку потяжелее: тяжёлая лодка почти не уплывает, и почти весь толчок достаётся тебе.",
        tipFar: "Прыгай слабее или возьми лодку полегче: она заберёт больше толчка себе.",
        momentum: "импульсы m₁v₁ = m₂v₂",
        v1: "скорость мальчика",
        land: "приземление",
      },
      hint: {
        splashTitle: "Плюх! Чуть-чуть не хватило",
        splash:
          "Когда ты прыгаешь, ноги толкают лодку назад, а лодка толкает тебя вперёд. Только лодка от этого уплывает, и часть твоего толчка уходит в неё. Поэтому с лодки прыжок выходит короче, чем с берега.",
        harder: "Прыгай <b>сильнее</b>: передвинь «скорость прыжка» вправо.",
        harderStep: "Добавь по шажку и смотри, как растёт синий пунктир.",
        farTitle: "Ого, ты перелетел полосу!",
        far: "Ты оттолкнулся так сильно, что пролетел мимо зелёной полосы, хотя лодка и забрала часть толчка.",
        softer: "Прыгай <b>чуть слабее</b>: передвинь «скорость прыжка» немного влево.",
        after:
          "Пунктир до пуска показывает, куда ты прилетишь: пусть он кончается на зелёной полосе.",
      },
    },
    kk: {
      title: "Қайықтан секіру",
      task: "Айлаққа секіріп, жасыл жолаққа қон. Қайық артқа қарай жылжиды, соны ескер!",
      taskKids: "Қайықтан айлақтағы жасыл жолаққа дәл секір!",
      card: "Сен алға секіресің, ал қайық артқа кетеді. Неге?",
      params: { v: "секіру жылдамдығы", m2: "қайықтың массасы", m1: "баланың массасы" },
      graph: "импульстер: p₁ = −p₂",
      kid: "бала →",
      boatBar: "← қайық",
      boat: "қайық ←",
      zone: "осында!",
      water: "суға",
      flyTo: "{d} жерге қонады",
      fKid: "балаға",
      fBoat: "қайыққа",
      book: {
        words: "сен қайықты артқа итердің, ал ол сені алға итерді",
        jump: "секіру жылдамдығы",
        boatBack: "қайық артқа кетеді",
        reach: "қонатын жерің",
        zone: "жасыл жолақ",
        kid: "бала m₁",
        boat: "қайық m₂",
        v1: "баланың жылдамдығы v₁",
        v2: "қайық артқа v₂",
        land: "қонатын жері",
        shore: "жағадан секірсең",
        share: "үлес m₂/(m₁+m₂)",
        note: "жеңіл қайық аяқ астынан сырғып, секірудің бір бөлігін алып кетеді",
      },
      report: {
        success: {
          title: "Дәл жолаққа!",
          why: "Сен қайықты артқа итердің, ал ол сені дәл сондай күшпен алға итерді. Импульстер тең болды, ал жылдамдығың жолаққа дейін дәл жетті.",
        },
        splash: {
          title: "Шалп! Жетпей қалдың",
          why: "Қайық артқа кетіп, итерудің бір бөлігін өзімен ала кетті. Саған жағадан секіргендегіден аз жылдамдық тиді.",
        },
        far: {
          title: "Жолақтан асып кеттің",
          why: "Итеру тым күшті болды: қайық өз үлесін алғаннан кейін де жылдамдық артық қалды.",
        },
        tipSplash:
          "Күштірек секір немесе ауырырақ қайық ал: ауыр қайық орнынан әрең қозғалады, итерудің дерлік бәрі саған тиеді.",
        tipFar:
          "Әлсіздеу секір немесе жеңілірек қайық ал: ол итерудің көбін өзіне алады.",
        momentum: "импульстер m₁v₁ = m₂v₂",
        v1: "баланың жылдамдығы",
        land: "қону",
      },
      hint: {
        splashTitle: "Шалп! Сәл ғана жетпеді",
        splash:
          "Секіргенде аяғың қайықты артқа итереді, ал қайық сені алға итереді. Бірақ қайық бұдан артқа жылжиды, сөйтіп итеруіңнің бір бөлігі соған кетеді. Сондықтан қайықтан секіру жағадан секіргеннен қысқа шығады.",
        harder: "<b>Күштірек</b> секір: «секіру жылдамдығын» оңға жылжыт.",
        harderStep: "Аздап қосып, көк пунктирдің қалай ұзарғанын бақыла.",
        farTitle: "Ойбай, жолақтан асып кеттің!",
        far: "Сен соншалық қатты итерілдің, қайық итерудің бір бөлігін алса да, жасыл жолақтан ұшып өттің.",
        softer: "Сәл <b>әлсіздеу</b> секір: «секіру жылдамдығын» солға аздап жылжыт.",
        after:
          "Іске қоспай тұрып-ақ пунктир қайда қонатыныңды көрсетеді: ол жасыл жолақта бітсін.",
      },
    },
    en: {
      title: "Jump off a boat",
      task: "Jump onto the pier and land on the green strip. The boat will slide back, so allow for it!",
      taskKids: "Jump from the boat right onto the green strip on the pier!",
      card: "You jump forwards and the boat drifts back. Why?",
      params: { v: "jump speed", m2: "boat mass", m1: "boy's mass" },
      graph: "momenta: p₁ = −p₂",
      kid: "boy →",
      boatBar: "← boat",
      boat: "boat ←",
      zone: "here!",
      water: "into the water",
      flyTo: "lands at {d}",
      fKid: "on the boy",
      fBoat: "on the boat",
      book: {
        words: "you pushed the boat back, and it pushed you forwards",
        jump: "jump speed",
        boatBack: "boat drifts back at",
        reach: "you'll land at",
        zone: "green strip",
        kid: "boy m₁",
        boat: "boat m₂",
        v1: "boy flies at v₁",
        v2: "boat moves back v₂",
        land: "lands at",
        shore: "from the shore you'd reach",
        share: "share m₂/(m₁+m₂)",
        note: "a light boat slips away under your feet and takes part of the jump",
      },
      report: {
        success: {
          title: "Right on the strip!",
          why: "You pushed the boat back and it pushed you forwards just as hard. The momenta came out equal, and your speed was just right to reach the strip.",
        },
        splash: {
          title: "Splash! Fell short",
          why: "The boat slid back and carried off part of your push. You got less speed than you would jumping from the shore.",
        },
        far: {
          title: "Flew past the strip",
          why: "The push was too strong: even after the boat took its share, there was speed to spare.",
        },
        tipSplash:
          "Jump harder or take a heavier boat: a heavy boat hardly moves, so nearly all of the push goes to you.",
        tipFar:
          "Jump a bit softer or take a lighter boat: it will take more of the push.",
        momentum: "momenta m₁v₁ = m₂v₂",
        v1: "boy's speed",
        land: "landing",
      },
      hint: {
        splashTitle: "Splash! Just a little short",
        splash:
          "When you jump, your feet push the boat back and the boat pushes you forwards. But the boat slides away, so part of your push goes into it. That's why a jump from a boat is shorter than a jump from the shore.",
        harder: "Jump <b>harder</b>: move the jump speed slider to the right.",
        harderStep: "Add a step at a time and watch the blue dotted line grow.",
        farTitle: "Whoa, you flew past the strip!",
        far: "You pushed off so hard that you flew past the green strip, even though the boat took part of the push.",
        softer:
          "Jump <b>a bit softer</b>: move the jump speed slider a little to the left.",
        after:
          "Before you press start, the dotted line shows where you'll land: make it end on the green strip.",
      },
    },
  },

  profiles: {
    kids: { fixed: { m1: 30, m2: 60, zone: 1.1 }, controls: [speed(3.5)] },
    teens: { fixed: { m1: 40, zone: 0.6 }, controls: [speed(4.5, 0.1), boatMass(40)] },
    adults: {
      fixed: { zone: 0.3 },
      controls: [speed(4.5, 0.1), boatMass(40), kidMass(60)],
    },
  },

  sim: simulate,

  world(p) {
    const post = BT.edge + p.zone + BT.post;
    return {
      x0: -4.4,
      x1: post + 1.1,
      y0: -1.0,
      y1: 3.0,
      keep: { x1: post + 0.4, y1: 2.4 },
    };
  },

  drawStatic(pen, p) {
    const w = this.world(p);
    const lo = BT.edge;
    const hi = BT.edge + p.zone;
    const postX = hi + BT.post;
    pen.layer(`scenery-${p.zone}`, () => {
      pen.put("hill1", hill(6, 0.45), w.x0 + 3.2, 0, 0, { still: true });
      pen.put("hill2", hill(6.5, 0.6, "#bfdca6"), w.x1 - 1.5, 0, 0, { still: true });
      pen.put("sun", sun(1.0), w.x0 + 0.9, 2.3);
      pen.put("cloud1", cloud(1.5), w.x0 + 3.6, 2.55);
      pen.put("cloud2", cloud(1.2), w.x1 - 1.6, 2.0);
      pen.put("gull1", bird(0.3), w.x0 + 5.4, 2.6);
      pen.put("gull2", bird(0.24), w.x0 + 5.85, 2.78);
      pen.put("gull3", bird(0.2), w.x1 - 3.0, 2.85);
      pen.put("lake", lake(w.x0 - 9, w.x1 + 9, 3), 0, 0, 0, { still: true });
      pen.put("reeds1", reeds(1.1), w.x0 + 0.3, 0);
      pen.put("reeds2", reeds(0.85), w.x0 + 0.65, 0);
      pen.put("lily2", lily(0.5, false), w.x0 + 0.75, -0.08);
      pen.put("fish", fish(0.5), w.x0 + 1.0, 0);
      pen.put("lily1", lily(0.7, true), w.x0 + 1.8, -0.12);
      pen.put("duck", duck(0.5), w.x0 + 2.15, 0.02);
      pen.put(`pier${w.x1}`, pier(w.x1 + 2 - lo), lo, 0, 0, { still: true });
      pen.put(`zone${p.zone}`, zoneStrip(p.zone), lo, BT.pier);
      pen.text(L("zone"), (lo + hi) / 2, BT.pier + 0.3, { size: 18, color: COLORS.acc });
      pen.put("post", post(), postX, BT.pier);
      pen.put("buoy", lifebuoy(0.5), postX, BT.pier + BT.postH - 0.3);
      pen.put("bunting", bunting(1.2, 0.18), postX + 0.06, BT.pier + BT.postH - 0.05);
    });
  },

  drawIdle(pen, p, values, time, pred, display) {
    const an = pred?.analysis ?? analyze(p);
    const bob = 0.015 * Math.sin(time * 2.2);
    pen.put("kid-stand", kid("stand"), 0, BT.floor + bob);
    pen.put("boat", boat(), BT.boatX, bob, Math.sin(time * 1.6) * 0.01);
    pen.put("ripple-boat", ripple(BT.boatLen * 0.9), BT.boatX - 0.1, 0);
    boatArrow(pen, BT.boatX, an.v2, 0.7);
    forecast(pen, p, pred, an, display);
  },

  drawFrame(pen, p, st) {
    const inBoat = st.mode === "crouch" || st.mode === "push";
    // while the kid stands in the boat, the hull hides the feet
    if (!inBoat) pen.put("boat", boat(), st.boatX, 0, st.tilt);
    if (inBoat)
      pen.put(
        `kid-stand${Math.round(st.squat * 4)}`,
        kid("stand", Math.round(st.squat * 4) / 4),
        st.x,
        st.y,
      );
    else if (st.mode === "swim") {
      // only what's above the water shows
      const { ctx } = pen;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, pen.view.w, pen.sy(0) + 2);
      ctx.clip();
      pen.put("kid-swim", kid("swim"), st.x, st.y);
      ctx.restore();
      splash(pen, st);
    } else if (st.mode === "land") {
      pen.put(
        `kid-stand${Math.round(st.squat * 4)}`,
        kid("stand", Math.round(st.squat * 4) / 4),
        st.x,
        st.y,
      );
    } else pen.put("kid-fly", kid("fly"), st.x, st.y, -0.12);
    if (inBoat) pen.put("boat", boat(), st.boatX, 0, st.tilt);
    pen.put("ripple-boat", ripple(BT.boatLen * 0.9), st.boatX - 0.1, 0);
    boatArrow(pen, st.boatX, -st.boatV, 0.7);
    if (st.mode === "fly" && st.vx > 0.05) {
      const cy = st.y + BT.kidH * 0.55;
      pen.arrow(st.x + 0.42, cy - 0.1, st.vx * 0.35, 0, COLORS.vel);
      pen.text(
        `v₁ = ${fmt(st.vx)} ${unit("ms")}`,
        st.x + 0.45 + st.vx * 0.18,
        cy + 0.22,
        { size: 18, color: COLORS.vel },
      );
    }
  },

  forces(pen, p, st) {
    // the horizontal pair between the feet and the boat, plus the weight
    const len = 0.75;
    const fy = st.y + 0.45;
    pen.arrow(st.x + 0.2, fy, len, 0, COLORS.force);
    pen.text("F", st.x + 0.36, fy + 0.24, { size: 22, color: COLORS.force });
    pen.text(L("fKid"), st.x + 0.48, fy + 0.2, {
      size: 15,
      color: COLORS.force,
      align: "left",
    });
    const by = 0.5;
    pen.arrow(st.x - 0.2, by, -len, 0, COLORS.force);
    pen.text("−F", st.x - 0.3 - len, by + 0.04, {
      size: 22,
      color: COLORS.force,
      align: "right",
    });
    pen.text(L("fBoat"), st.x - 0.3 - len, by + 0.28, {
      size: 15,
      color: COLORS.force,
      align: "right",
    });
    const top = st.y + BT.kidH * 0.85;
    const mg = 0.3 + 0.004 * p.m1;
    pen.arrow(st.x - 0.3, top, 0, -mg, COLORS.ink);
    pen.text("mg", st.x - 0.42, top - mg * 0.4, { size: 19, align: "right" });
  },

  onStart(run, sound) {
    sound.play("ui-pencil", { volume: 0.3 });
  },
  onEvent(ev, run, fx, sound) {
    if (ev.type === "push") sound.play("push", { volume: 0.8 });
    if (ev.type === "takeoff") sound.play("flight", { volume: 0.35 });
    if (ev.type === "land") {
      sound.play("box-drop", { volume: 0.6 });
      fx.dust(ev.x, BT.pier, 6);
    }
    if (ev.type === "bump" || ev.type === "post") {
      sound.play("wall-crash", { volume: 0.35 });
      fx.chips(
        ev.x + BT.half,
        ev.type === "post" ? BT.pier + 0.6 : BT.pier - 0.1,
        5,
        WOOD,
      );
    }
    if (ev.type === "splash") {
      sound.play("box-drop", { volume: 0.35 });
      fx.chips(ev.x, 0.05, 6, "#8fcbee");
    }
  },
  focus(p, st) {
    return { x: st.x, y: Math.max(0.6, st.y + 0.6) };
  },
  floorAt(p, x) {
    return x >= BT.edge ? BT.pier : -3;
  },

  graph(p, pred, run, simT) {
    const an = pred?.analysis ?? analyze(p);
    const c = 1;
    const s = 0.9 / Math.max(1, an.p1);
    const outline = (x0, x1, y0, y1) => [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
      [x0, y0],
    ];
    const series = [
      { pts: outline(c, c + an.p1 * s, 0.56, 0.8), color: COLORS.vel, dash: true },
      { pts: outline(c - an.p2 * s, c, 0.12, 0.36), color: COLORS.force, dash: true },
      {
        pts: [
          [c, 0.02],
          [c, 0.98],
        ],
        color: COLORS.soft,
        dash: true,
      },
    ];
    const bars = [];
    const k = run ? run.at(simT).push : 0;
    if (k > 0.02) {
      bars.push(
        {
          x0: c,
          x1: c + an.p1 * s * k,
          y0: 0.56,
          y1: 0.8,
          color: COLORS.vel,
          label: L("kid"),
        },
        {
          x0: c - an.p2 * s * k,
          x1: c,
          y0: 0.12,
          y1: 0.36,
          color: COLORS.force,
          label: L("boatBar"),
        },
      );
    }
    return { title: L("graph"), x: "p", y: "", xMax: 2, yMax: 1, series, bars };
  },

  book(p, display) {
    const an = analyze(p);
    const ok = an.outcome === "success";
    const cls = ok ? "c-acc" : "c-force";
    const land = landText(an);
    const zone = `${fmt(an.lo)}–${fmt(an.hi)} ${unit("m")}`;
    if (display === "words") {
      return {
        formula: L("book.words"),
        rows: [
          [L("book.jump"), `${fmt(p.v)} ${unit("ms")}`],
          [L("book.boatBack"), `${fmt(an.v2)} ${unit("ms")}`],
          [L("book.reach"), land, cls],
          [L("book.zone"), zone, "c-acc"],
        ],
        note: L("book.note"),
      };
    }
    const shore = Number.isFinite(an.shoreX)
      ? `${fmt(an.shoreX)} ${unit("m")}`
      : L("water");
    if (display === "numbers") {
      return {
        formula: `<i>m</i>₁·<i class="c-vel">v</i>₁ = <i>m</i>₂·<i class="c-force">v</i>₂`,
        rows: [
          [L("book.kid"), `${fmt(p.m1, 0)} ${unit("kg")}`],
          [L("book.boat"), `${fmt(p.m2, 0)} ${unit("kg")}`],
          [L("book.v1"), `${fmt(an.v1)} ${unit("ms")}`],
          [L("book.v2"), `${fmt(an.v2)} ${unit("ms")}`],
          [L("book.land"), land, cls],
          [L("book.shore"), shore],
        ],
        note: L("book.note"),
      };
    }
    return {
      formula: `<i class="c-vel">v</i>₁ = <i>u</i>·cos α · <i>m</i>₂/(<i>m</i>₁+<i>m</i>₂)`,
      rows: [
        [L("book.share"), fmt(an.share, 2)],
        [L("book.v1"), `${fmt(an.v1, 2)} ${unit("ms")}`],
        [L("book.v2"), `${fmt(an.v2, 2)} ${unit("ms")}`],
        [L("book.land"), land, cls],
        [L("book.zone"), zone],
        [L("book.shore"), shore],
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
        [
          L("report.momentum"),
          `${fmt(p.m1, 0)}·${fmt(an.v1, 2)} = ${fmt(p.m2, 0)}·${fmt(an.v2, 2)} = ${fmt(an.p1, 0)}`,
        ],
        [
          L("report.v1"),
          `${fmt(p.v)}·cos ${BT.angle}°·${fmt(p.m2, 0)}/${fmt(p.m1 + p.m2, 0)} = ${fmt(an.v1, 2)} ${unit("ms")}`,
        ],
        [
          L("report.land"),
          `${landText(an, 2)} (${fmt(an.lo)}–${fmt(an.hi)} ${unit("m")})`,
        ],
      ],
      bar: {
        lo,
        hi,
        you: p.v,
        min: 0,
        max: Math.max(hi * 1.4, p.v * 1.15),
        unit: unit("ms"),
        digits: 1,
      },
      tip: o === "splash" ? L("report.tipSplash") : o === "far" ? L("report.tipFar") : "",
    };
  },

  hint(p, run) {
    if (run.outcome === "far") {
      return {
        title: L("hint.farTitle"),
        text: L("hint.far"),
        tips: [L("hint.softer")],
        after: L("hint.after"),
        targets: ["v"],
      };
    }
    return {
      title: L("hint.splashTitle"),
      text: L("hint.splash"),
      tips: [L("hint.harder"), L("hint.harderStep")],
      after: L("hint.after"),
      targets: ["v"],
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
      rc.rectangle(
        0,
        62,
        160,
        18,
        o(1, { stroke: "none", fill: WATER, fillStyle: "hachure", hachureGap: 4 }),
      ),
      rc.path(
        "M0 62 Q10 58 20 62 T40 62 T60 62 T80 62 T100 62",
        o(2, { stroke: "#3f8fc4", strokeWidth: 1.6 }),
      ),
      rc.polygon(
        [
          [8, 52],
          [62, 50],
          [54, 68],
          [14, 68],
        ],
        o(3, { fill: "#e06358", fillStyle: "hachure", hachureGap: 3, stroke: "#a83232" }),
      ),
      rc.line(4, 46, 22, 46, o(4, { stroke: COLORS.force })),
      rc.line(4, 46, 10, 42, o(5, { stroke: COLORS.force })),
      rc.line(4, 46, 10, 50, o(6, { stroke: COLORS.force })),
      rc.path(
        "M50 50 Q80 4 112 50",
        o(7, { stroke: COLORS.vel, strokeWidth: 1.4, strokeLineDash: [3, 5] }),
      ),
      rc.circle(
        80,
        18,
        10,
        o(8, { fill: "#f6d2b0", fillStyle: "solid", strokeWidth: 1.4 }),
      ),
      rc.line(80, 23, 80, 36, o(9, { stroke: "#3b6fa8", strokeWidth: 3 })),
      rc.line(80, 26, 72, 18, o(10, { strokeWidth: 1.4 })),
      rc.line(80, 26, 90, 22, o(11, { strokeWidth: 1.4 })),
      rc.line(80, 36, 75, 44, o(12, { strokeWidth: 1.4 })),
      rc.line(80, 36, 86, 43, o(13, { strokeWidth: 1.4 })),
      rc.rectangle(
        104,
        50,
        56,
        6,
        o(14, { fill: WOOD, fillStyle: "hachure", hachureGap: 3 }),
      ),
      rc.rectangle(
        106,
        47,
        24,
        3,
        o(15, { stroke: "none", fill: "#4fa35a", fillStyle: "solid" }),
      ),
      rc.line(112, 56, 112, 78, o(16, { strokeWidth: 2.4, stroke: "#6b4a2b" })),
      rc.line(150, 56, 150, 78, o(17, { strokeWidth: 2.4, stroke: "#6b4a2b" })),
    ];
  },
};

const zoneStrip = (wM) => (g, seed, k) => [
  g.rectangle(0, -7, wM * k, 7, {
    seed,
    stroke: "#3a7137",
    strokeWidth: 1,
    fill: "rgba(79,163,90,0.75)",
    fillStyle: "hachure",
    hachureGap: 3,
    hachureAngle: 60,
    fillWeight: 1.4,
  }),
];

function landText(an, digits = 1) {
  return Number.isFinite(an.landX) && an.outcome !== "splash"
    ? `${fmt(an.landX, digits)} ${unit("m")}`
    : L("water");
}

// Red "boat ←" arrow behind the stern while the boat moves back.
function boatArrow(pen, boatX, v2, y) {
  if (v2 < 0.12) return;
  const x = boatX - BT.boatLen / 2 - 0.1;
  const len = Math.min(1.6, 0.25 + v2 * 0.4);
  pen.arrow(x, y, -len, 0, COLORS.force);
  pen.text(L("boat"), x - len / 2, y + 0.24, { size: 18, color: COLORS.force });
}

// Dotted path of the jump, from the pred run, ending where the kid stops.
function forecast(pen, p, pred, an, display) {
  if (!pred) return;
  const col = an.outcome === "success" ? COLORS.vel : COLORS.force;
  const t0 = BT.crouch + BT.push;
  const end =
    pred.events.find((e) => e.type === "splash" || e.type === "land")?.t ?? pred.end;
  const pts = [];
  for (let t = t0; t < end; t += 0.02) {
    const s = pred.at(t);
    pts.push([s.x, s.y]);
  }
  const last = pred.at(end);
  pts.push([last.x, last.y]);
  pen.dashed(pts, col, 2.4, [3, 9]);
  const head = BT.floor + BT.kidH * 0.55;
  pen.arrow(
    0.3,
    head,
    Math.cos(Math.PI / 4) * p.v * 0.16,
    Math.sin(Math.PI / 4) * p.v * 0.16,
    COLORS.vel,
  );
  const tip = 0.3 + Math.cos(Math.PI / 4) * p.v * 0.16;
  pen.text(`v = ${fmt(p.v)} ${unit("ms")}`, tip + 0.1, head + (tip - 0.3) + 0.12, {
    size: 18,
    color: COLORS.vel,
    align: "left",
  });
  if (display !== "full") {
    const txt =
      an.outcome === "splash"
        ? L("water")
        : L("flyTo", { d: `${fmt(an.landX)} ${unit("m")}` });
    const wet = an.outcome === "splash";
    pen.text(txt, wet ? last.x - 0.15 : last.x, wet ? -0.4 : last.y + 0.75, {
      size: 18,
      color: col,
    });
  }
}

// Crown of drops and rings on the water after the splash.
function splash(pen, st) {
  const { ctx } = pen;
  const w = st.wet;
  const X = st.x;
  ctx.save();
  ctx.strokeStyle = "#3f8fc4";
  ctx.fillStyle = "#8fcbee";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 9; i++) {
    const vx = (i - 4) * 0.45;
    const vy = 2.6 + (i % 3) * 0.6;
    const y = vy * w - 0.5 * G * w * w;
    if (y < 0) continue;
    const r = 3 + (i % 2) * 1.5;
    ctx.beginPath();
    ctx.arc(pen.sx(X + vx * w), pen.sy(y), r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  for (let i = 0; i < 2; i++) {
    const age = w - i * 0.35;
    if (age <= 0) continue;
    ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
    ctx.beginPath();
    const r = (0.25 + age * 0.7) * pen.px();
    ctx.ellipse(pen.sx(X), pen.sy(0), r, r * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}
