import rough from "roughjs";

// The animated menu background: Newton under an apple tree. An apple falls into his
// palm, the Moon goes round the Earth. Everything repeats every LOOP seconds.
const NS = "http://www.w3.org/2000/svg";
const LOOP = 8;
const TAU = Math.PI * 2;
const INK = "#34313d";
const RED = "#b0344f";
const BLUE = "#3556a8";

// Newton sprite: where he stands and where his open palm is (fractions of the image)
const SPRITE = {
  src: "img/newton.webp",
  w: 683,
  h: 1259,
  x: 455,
  foot: 990,
  height: 650,
};
const PALM = { fx: 0.904, fy: 0.3128 };
const APPLE_R = 20;

const el = (tag, attrs = {}, parent) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.append(n);
  return n;
};

const pen = (seed, o = {}) => ({
  seed,
  roughness: 1.3,
  bowing: 1.2,
  stroke: INK,
  strokeWidth: 2.2,
  ...o,
});

// a few pre-drawn copies of a sketch, shown in turn so the lines "boil"
function boiling(parent, build, n = 3) {
  const g = el("g", {}, parent);
  const copies = [];
  for (let i = 0; i < n; i++) {
    const c = el("g", { opacity: i ? 0 : 1 }, g);
    build(c, i * 97 + 11);
    copies.push(c);
  }
  let shown = 0;
  return {
    g,
    show(k) {
      if (k === shown) return;
      copies[shown].setAttribute("opacity", 0);
      copies[k].setAttribute("opacity", 1);
      shown = k;
    },
  };
}

function text(parent, str, x, y, size, color, rot = 0) {
  const t = el(
    "text",
    {
      x,
      y,
      fill: color,
      "font-family": "Caveat, cursive",
      "font-weight": 700,
      "font-size": size,
      transform: `rotate(${rot} ${x} ${y})`,
    },
    parent,
  );
  t.textContent = str;
  return t;
}

function drawTree(g, s, rc) {
  const trunk =
    "M300 990 C310 820 300 700 330 560 C345 480 360 430 352 360 L404 380 C380 440 362 500 370 560 C392 700 380 840 392 990 Z";
  g.append(
    rc.path(trunk, { seed: s, stroke: "none", fill: "#9b7653", fillStyle: "solid" }),
  );
  g.append(
    rc.path(trunk, {
      seed: s + 1,
      stroke: "none",
      fill: "rgba(70,45,30,0.55)",
      fillStyle: "hachure",
      hachureGap: 6,
      hachureAngle: 80,
      fillWeight: 1.3,
    }),
  );
  g.append(
    rc.path(
      "M300 990 C310 820 300 700 330 560 C345 480 360 430 352 360",
      pen(s + 2, { strokeWidth: 3 }),
    ),
  );
  g.append(
    rc.path(
      "M392 990 C380 840 392 700 370 560 C362 500 380 440 404 380",
      pen(s + 3, { strokeWidth: 3 }),
    ),
  );
  const bark = [
    [322, 900, 330, 780],
    [352, 860, 346, 720],
    [372, 960, 366, 820],
    [340, 680, 350, 560],
  ];
  bark.forEach(([a, b, c, d], i) =>
    g.append(
      rc.line(a, b, c, d, pen(s + 50 + i, { strokeWidth: 1.3, stroke: "#4a3424" })),
    ),
  );
  const wood = { strokeWidth: 7, stroke: "#7d5c40", roughness: 1 };
  g.append(rc.path("M380 470 C450 420 560 330 790 236", pen(s + 5, wood)));
  g.append(
    rc.path("M352 470 C300 420 230 380 150 360", pen(s + 6, { ...wood, strokeWidth: 6 })),
  );

  const leaves = [
    [250, 330, 190, 0],
    [420, 340, 210, 0],
    [600, 320, 190, 0],
    [740, 270, 140, 0],
    [170, 250, 170, 1],
    [330, 230, 220, 1],
    [520, 210, 230, 1],
    [690, 200, 170, 1],
    [260, 130, 190, 2],
    [430, 100, 220, 2],
    [600, 120, 190, 2],
    [360, 30, 160, 2],
    [520, 20, 150, 2],
  ];
  const shade = ["#6f9a5a", "#86ae6a", "#9cc27b"];
  leaves.forEach(([x, y, d, layer], i) => {
    g.append(
      rc.ellipse(x, y, d * 1.2, d * 0.95, {
        seed: s + 10 + i,
        roughness: 2.6,
        stroke: "#4f6e44",
        strokeWidth: 1.6,
        fill: shade[layer],
        fillStyle: "solid",
      }),
    );
    g.append(
      rc.ellipse(x + 8, y + 10, d, d * 0.75, {
        seed: s + 60 + i,
        roughness: 2.4,
        stroke: "none",
        fill: "rgba(60,95,50,0.45)",
        fillStyle: "hachure",
        hachureGap: 7,
        hachureAngle: -35 + i * 9,
        fillWeight: 1.1,
      }),
    );
  });
  const apples = [
    [300, 300],
    [470, 230],
    [610, 290],
    [210, 260],
    [420, 360],
    [560, 130],
    [350, 150],
  ];
  apples.forEach(([x, y], i) =>
    g.append(
      rc.circle(
        x,
        y,
        30,
        pen(s + 30 + i, { fill: "#c8323f", fillStyle: "solid", strokeWidth: 1.6 }),
      ),
    ),
  );

  g.append(
    rc.path(
      "M80 992 C400 985 900 996 1100 990",
      pen(s + 40, { strokeWidth: 1.6, roughness: 2 }),
    ),
  );
  for (let x = 90; x < 1080; x += 46)
    g.append(rc.line(x, 995, x - 14, 1018, pen(s + x, { strokeWidth: 1.1 })));
  g.append(
    rc.ellipse(SPRITE.x + 150, 992, 320, 34, {
      seed: s + 90,
      stroke: "none",
      fill: "rgba(52,49,61,0.18)",
      fillStyle: "solid",
    }),
  );
}

function drawApple(g, s, rc) {
  g.append(
    rc.circle(
      0,
      0,
      APPLE_R * 2,
      pen(s, { fill: "#c8323f", fillStyle: "solid", strokeWidth: 2 }),
    ),
  );
  g.append(
    rc.path(
      "M0 -18 C2 -28 6 -32 10 -36",
      pen(s + 1, { strokeWidth: 2.2, stroke: "#5b4030" }),
    ),
  );
  g.append(
    rc.ellipse(
      12,
      -30,
      18,
      9,
      pen(s + 2, { fill: "#5f8f4e", fillStyle: "solid", strokeWidth: 1.2 }),
    ),
  );
  el("ellipse", { cx: -8, cy: -6, rx: 6, ry: 4, fill: "rgba(255,255,255,0.55)" }, g);
}

export function createNewtonScene(base, tagline) {
  const svg = el("svg", {
    class: "menu-video menu-scene",
    viewBox: "0 0 1920 1080",
    preserveAspectRatio: "xMidYMid slice",
    "aria-hidden": "true",
  });
  const rc = rough.svg(svg);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

  const back = el("g", {}, svg);
  const tree = boiling(back, (g, s) => drawTree(g, s, rc));

  const title = el("g", {}, back);
  text(title, "Calc-u-Later", 1040, 215, 170, INK, -2);
  title.append(
    rc.path(
      "M1050 245 C1250 232 1500 236 1700 226",
      pen(31, { strokeWidth: 2.4, roughness: 1.6 }),
    ),
  );
  const tag = text(title, tagline, 1690, 300, 64, INK, -2);
  tag.setAttribute("text-anchor", "end");

  back.append(
    rc.ellipse(
      900,
      880,
      230,
      120,
      pen(5, { strokeWidth: 1.4, strokeLineDash: [8, 9], roughness: 0.8 }),
    ),
  );
  back.append(
    rc.circle(
      900,
      880,
      46,
      pen(6, {
        fill: "rgba(53,86,168,0.35)",
        fillStyle: "hachure",
        hachureGap: 4,
        fillWeight: 1,
      }),
    ),
  );
  const moon = el("g", {}, back);
  moon.append(
    rc.circle(
      0,
      0,
      22,
      pen(7, { fill: "#d9d4c4", fillStyle: "solid", strokeWidth: 1.6 }),
    ),
  );
  const moonNote = text(back, "", 830, 970, 30, BLUE, -3);

  // the apple sits under Newton's layer, so his thumb closes over it in the palm
  const trail = el("g", {}, svg);
  const apple = el("g", {}, svg);
  const appleShape = boiling(apple, (g, s) => drawApple(g, s, rc));

  const H = SPRITE.height;
  const W = (H * SPRITE.w) / SPRITE.h;
  const top = SPRITE.foot - H;
  const newton = el(
    "image",
    { href: base + SPRITE.src, x: SPRITE.x, y: top, width: W, height: H },
    svg,
  );

  const front = el("g", {}, svg);
  const vArrow = el("g", {}, front);
  const caption = el("g", { opacity: 0 }, front);
  caption.append(
    rc.path("M835 300 C870 330 880 380 868 450", pen(9, { stroke: RED, strokeWidth: 2 })),
  );
  caption.append(
    rc.path("M856 436 L868 452 L878 434", pen(10, { stroke: RED, strokeWidth: 2 })),
  );
  text(caption, "g = 9,81", 850, 285, 40, RED, -4);
  const spark = el("g", { opacity: 0 }, front);
  [
    [-34, -22, -50, -36],
    [0, -34, 0, -56],
    [34, -22, 50, -36],
  ].forEach(([a, b, c, d], i) =>
    spark.append(rc.line(a, b, c, d, pen(20 + i, { strokeWidth: 2.4 }))),
  );

  const hang = { x: 788, y: 262 };
  const palm = { x: SPRITE.x + W * PALM.fx, y: top + H * PALM.fy - APPLE_R + 4 };
  const lerp = (a, b, k) => a + (b - a) * k;
  const footX = SPRITE.x + W / 2;

  let raf = 0;
  let lastBoil = -1;
  function frame(now) {
    const T = still ? 3 : now / 1000;
    const t = T % LOOP;
    const phase = (t / LOOP) * TAU; // everything periodic in LOOP, so the scene loops cleanly
    const boil = Math.floor(T * 7) % 3;
    if (boil !== lastBoil) {
      tree.show(boil);
      appleShape.show(boil);
      lastBoil = boil;
    }

    const breath = Math.sin(phase * 2);
    const dip = t > 2.05 && t < 2.6 ? Math.sin(((t - 2.05) / 0.55) * Math.PI) : 0;
    const sy = 1 + breath * 0.012 - dip * 0.012;
    const sx = 1 + breath * 0.006;
    newton.setAttribute(
      "transform",
      `translate(${footX} ${SPRITE.foot}) rotate(${Math.sin(phase) * 0.4}) scale(${sx} ${sy}) translate(${-footX} ${-SPRITE.foot})`,
    );
    // the palm moves with him as he breathes
    const hold = {
      x: footX + (palm.x - footX) * sx,
      y: SPRITE.foot + (palm.y - SPRITE.foot) * sy,
    };

    let x = hang.x;
    let y = hang.y;
    let rot = Math.sin(phase * 4) * 8;
    let scale = 1;
    let alpha = 1;
    trail.replaceChildren();
    vArrow.replaceChildren();
    if (t < 1.5) {
      x += Math.sin(phase * 4) * 3;
      if (t > 1.1) rot += Math.sin(t * 60) * 25 * (t - 1.1);
    } else if (t < 2.05) {
      const k = (t - 1.5) / 0.55;
      x = lerp(hang.x, hold.x, k);
      y = lerp(hang.y, hold.y, k * k);
      rot = Math.sin(k * Math.PI) * 25;
      for (let i = 1; i <= 4; i++) {
        const kk = Math.max(0, k - i * 0.07);
        const ghost = el("g", { opacity: 0.18 - i * 0.035 }, trail);
        ghost.setAttribute(
          "transform",
          `translate(${lerp(hang.x, hold.x, kk)} ${lerp(hang.y, hold.y, kk * kk)})`,
        );
        ghost.append(appleShape.g.cloneNode(true));
      }
      const v = k * 120;
      const arrow = pen(3, { stroke: BLUE, strokeWidth: 2.6, roughness: 0.6 });
      vArrow.append(rc.line(x + 46, y - v / 2, x + 46, y + v / 2, arrow));
      vArrow.append(
        rc.path(
          `M${x + 38} ${y + v / 2 - 12} L${x + 46} ${y + v / 2} L${x + 54} ${y + v / 2 - 12}`,
          arrow,
        ),
      );
    } else if (t < 7) {
      x = hold.x;
      y = hold.y;
      rot = dip * 6;
      if (t > 6.4) alpha = 1 - (t - 6.4) / 0.6;
    } else {
      scale = Math.min(1, (t - 7) / 0.8);
    }
    apple.setAttribute(
      "transform",
      `translate(${x} ${y}) rotate(${rot}) scale(${scale})`,
    );
    apple.setAttribute("opacity", alpha);
    spark.setAttribute("transform", `translate(${hold.x - 170} ${hold.y - 290})`);
    spark.setAttribute("opacity", t > 2.05 && t < 2.9 ? 1 - (t - 2.05) / 0.85 : 0);
    caption.setAttribute(
      "opacity",
      t > 1.5 && t < 6.6 ? Math.min(1, (t - 1.5) / 0.4, (6.6 - t) / 0.4) : 0,
    );
    moon.setAttribute(
      "transform",
      `translate(${900 + Math.cos(phase) * 115} ${880 + Math.sin(phase) * 60})`,
    );

    if (!still) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);

  return {
    el: svg,
    setText(tagText, moonText) {
      tag.textContent = tagText;
      moonNote.textContent = moonText;
    },
    destroy() {
      cancelAnimationFrame(raf);
    },
  };
}
