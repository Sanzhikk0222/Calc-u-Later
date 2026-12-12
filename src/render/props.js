import { COLORS, pen, hatch } from "./pencil.js";

// Builders return rough drawables in local pixels: origin at the object's anchor, y down.
// Anchor is bottom-center unless noted.

export const cart =
  (lenM, deckM, wheelM = 0.18) =>
  (g, seed, k) => {
    const L = lenM * k;
    const H = deckM * k;
    const r = wheelM * k;
    const bodyH = H - r * 1.2;
    return [
      g.rectangle(
        -L / 2,
        -H,
        L,
        bodyH,
        pen(seed, hatch("rgba(255,253,245,0.9)", { fillStyle: "solid" })),
      ),
      g.line(
        -L / 2 + 6,
        -H + bodyH * 0.24,
        L / 2 - 6,
        -H + bodyH * 0.24,
        pen(seed + 1, { strokeWidth: 1, roughness: 1.6 }),
      ),
      g.circle(
        -L / 2 + r * 1.6,
        -r,
        r * 2,
        pen(seed + 2, hatch("#fffdf5", { fillStyle: "solid" })),
      ),
      g.circle(
        L / 2 - r * 1.6,
        -r,
        r * 2,
        pen(seed + 3, hatch("#fffdf5", { fillStyle: "solid" })),
      ),
      g.circle(
        -L / 2 + r * 1.6,
        -r,
        r * 0.4,
        pen(seed + 4, { fill: COLORS.ink, fillStyle: "solid" }),
      ),
      g.circle(
        L / 2 - r * 1.6,
        -r,
        r * 0.4,
        pen(seed + 5, { fill: COLORS.ink, fillStyle: "solid" }),
      ),
    ];
  };

// Centered crate (origin at its center).
export const crate =
  (sizeM, color = COLORS.gold) =>
  (g, seed, k) => {
    const s = sizeM * k;
    return [
      g.rectangle(-s / 2, -s / 2, s, s, pen(seed, hatch(color, { hachureGap: 5 }))),
      g.line(
        -s / 2,
        -s / 2,
        s / 2,
        s / 2,
        pen(seed + 1, { strokeWidth: 1, roughness: 1.4 }),
      ),
      g.line(
        s / 2,
        -s / 2,
        -s / 2,
        s / 2,
        pen(seed + 2, { strokeWidth: 1, roughness: 1.4 }),
      ),
    ];
  };

export const label = () => () => [];

// Ground line with hatching below, from x0 to x1 meters (origin at x=0,y=0).
export const ground = (x0, x1) => (g, seed, k) => {
  const out = [
    g.line(x0 * k, 0, x1 * k, 0, pen(seed, { strokeWidth: 2.4 })),
    g.line(x0 * k, 5, x1 * k, 5, pen(seed + 1, { strokeWidth: 0.9, roughness: 2 })),
  ];
  const gap = Math.max(14, 0.5 * k);
  for (let x = x0 * k + 8; x < x1 * k; x += gap) {
    out.push(
      g.line(
        x,
        8,
        x - 12,
        24,
        pen(seed + x, { strokeWidth: 1, roughness: 1.5, stroke: "#5b5766" }),
      ),
    );
  }
  return out;
};

// Brick wall, origin bottom-left. Missing bricks (knocked out) are skipped.
export function brickLayout(wM, hM, brickH = 0.25) {
  const rows = Math.round(hM / brickH);
  const bricks = [];
  for (let r = 0; r < rows; r++) {
    const off = r % 2 ? 0.5 : 0;
    const n = 2;
    for (let c = -off; c < n; c += 1) {
      const a = Math.max(0, c);
      const b = Math.min(n, c + 1);
      if (b - a < 0.2) continue;
      bricks.push({
        x: (a / n) * wM,
        y: r * brickH,
        w: ((b - a) / n) * wM,
        h: brickH,
        id: `${r}:${c}`,
      });
    }
  }
  return bricks;
}

export const wall = (bricks, gone) => (g, seed, k) =>
  bricks
    .filter((b) => !gone.has(b.id))
    .map((b, i) =>
      g.rectangle(
        b.x * k,
        -(b.y + b.h) * k,
        b.w * k,
        b.h * k,
        pen(
          seed + i,
          hatch("rgba(196,105,79,0.35)", { hachureGap: 7, strokeWidth: 1.8 }),
        ),
      ),
    );

export const brick = (wM, hM) => (g, seed, k) => [
  g.rectangle(
    (-wM * k) / 2,
    (-hM * k) / 2,
    wM * k,
    hM * k,
    pen(seed, hatch("rgba(196,105,79,0.5)", { hachureGap: 5, strokeWidth: 1.6 })),
  ),
];

// Ledge block: a box from ground up to height h, open on the left. Origin at the edge top.
export const ledge = (wM, hM) => (g, seed, k) => {
  const out = [
    g.linearPath(
      [
        [-wM * k, 0],
        [0, 0],
        [0, hM * k],
      ],
      pen(seed, { strokeWidth: 2.4 }),
    ),
  ];
  const gap = Math.max(14, 0.5 * k);
  for (let x = -wM * k + 8; x < 0; x += gap) {
    out.push(
      g.line(
        x,
        8,
        x - 12,
        24,
        pen(seed + x, { strokeWidth: 1, roughness: 1.5, stroke: "#5b5766" }),
      ),
    );
  }
  return out;
};

// Target rings lying on the ground, origin at center.
export const target = (halfM) => (g, seed, k) => {
  const w = halfM * 2 * k;
  return [
    g.ellipse(0, 0, w, w * 0.16, pen(seed, { stroke: COLORS.acc, strokeWidth: 2.2 })),
    g.ellipse(
      0,
      0,
      w * 0.55,
      w * 0.09,
      pen(seed + 1, { stroke: COLORS.acc, strokeWidth: 2 }),
    ),
    g.ellipse(
      0,
      0,
      w * 0.15,
      w * 0.03,
      pen(seed + 2, { stroke: COLORS.acc, fill: COLORS.acc, fillStyle: "solid" }),
    ),
  ];
};

// Coil spring between x=0 and x=len, compressed or relaxed; drawn fresh as it changes length.
export function springPoints(lenPx, hPx, coils = 7) {
  const pts = [[0, 0]];
  for (let i = 1; i <= coils * 2; i++) {
    pts.push([(i / (coils * 2 + 1)) * lenPx, i % 2 ? -hPx / 2 : hPx / 2]);
  }
  pts.push([lenPx, 0]);
  return pts;
}

// Raised rail with legs; origin at the rail's left end (top surface).
export const rail = (lenM, hM) => (g, seed, k) => {
  const L = lenM * k;
  const H = hM * k;
  const out = [
    g.line(0, 0, L, 0, pen(seed, { strokeWidth: 2.6 })),
    g.line(0, 7, L, 7, pen(seed + 1, { strokeWidth: 1.2 })),
  ];
  const legs = Math.max(2, Math.round(lenM / 3) + 1);
  for (let i = 0; i < legs; i++) {
    const x = 12 + (i / (legs - 1)) * (L - 24);
    out.push(g.line(x, 7, x, H, pen(seed + 10 + i, { strokeWidth: 2 })));
  }
  return out;
};

export const zoneMark = (wM, color) => (g, seed, k) => [
  g.rectangle(0, -10, wM * k, 10, {
    seed,
    stroke: "none",
    fill: color,
    fillStyle: "hachure",
    hachureGap: 4,
    fillWeight: 1.4,
    hachureAngle: 60,
  }),
];

export const flag = (color) => (g, seed, k) => {
  const h = 0.9 * k;
  return [
    g.line(0, 0, 0, -h, pen(seed, { strokeWidth: 2 })),
    g.polygon(
      [
        [0, -h],
        [0.45 * k, -h + 0.14 * k],
        [0, -h + 0.28 * k],
      ],
      pen(seed + 1, { fill: color, fillStyle: "solid", strokeWidth: 1.6 }),
    ),
  ];
};
