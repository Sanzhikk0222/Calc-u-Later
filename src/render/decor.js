import { COLORS, pen, hatch } from "./pencil.js";

// Friendly scenery for the levels. Each builder is drawn at a size in meters; inside, shapes
// are laid out on a small design grid and scaled. Anchor: bottom-center unless noted.

const solid = (fill) => ({ fill, fillStyle: "solid" });
const scaled = (sizeM, design) => (k) => (sizeM * k) / design;

// Sun with rays and a smile, anchor at its center.
export const sun =
  (sizeM = 1) =>
  (g, seed, k) => {
    const f = scaled(sizeM, 100)(k);
    const r = 34 * f;
    const out = [
      g.circle(
        0,
        0,
        r * 2,
        pen(seed, hatch("#f7cf4a", { hachureGap: 4 * f + 1, stroke: "#d99a1e" })),
      ),
    ];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.2;
      out.push(
        g.line(
          Math.cos(a) * (r + 8 * f),
          Math.sin(a) * (r + 8 * f),
          Math.cos(a) * (r + 22 * f),
          Math.sin(a) * (r + 22 * f),
          pen(seed + i + 1, { stroke: "#e3a422", strokeWidth: 2 }),
        ),
      );
    }
    const eye = (x) =>
      g.circle(
        x,
        -r * 0.15,
        5 * f,
        pen(seed + 20, { ...solid(COLORS.ink), strokeWidth: 1 }),
      );
    out.push(
      eye(-r * 0.33),
      eye(r * 0.33),
      g.arc(
        0,
        r * 0.1,
        r * 0.8,
        r * 0.6,
        0.3,
        Math.PI - 0.3,
        false,
        pen(seed + 21, { strokeWidth: 1.6 }),
      ),
    );
    return out;
  };

// Cloud, anchor at its middle.
export const cloud =
  (sizeM = 1.6, tint = "#ffffff") =>
  (g, seed, k) => {
    const f = scaled(sizeM, 160)(k);
    const o = (s) =>
      pen(seed + s, { ...solid(tint), stroke: "#7e9cc0", strokeWidth: 1.8 });
    return [
      g.ellipse(-40 * f, 0, 70 * f, 40 * f, o(0)),
      g.ellipse(-6 * f, -14 * f, 64 * f, 48 * f, o(1)),
      g.ellipse(30 * f, 0, 70 * f, 38 * f, o(2)),
      g.rectangle(-50 * f, -4 * f, 90 * f, 18 * f, {
        ...solid(tint),
        stroke: "none",
        seed,
      }),
      g.line(
        -70 * f,
        14 * f,
        60 * f,
        14 * f,
        pen(seed + 3, { stroke: "#7e9cc0", strokeWidth: 1.6 }),
      ),
    ];
  };

export const bird =
  (sizeM = 0.3) =>
  (g, seed, k) => {
    const s = (sizeM * k) / 2;
    return [
      g.path(
        `M${-s} 0 Q${-s / 2} ${-s * 0.66} 0 0 Q${s / 2} ${-s * 0.66} ${s} 0`,
        pen(seed, { strokeWidth: 1.8 }),
      ),
    ];
  };

export const star =
  (sizeM = 0.25, color = "#f2b632") =>
  (g, seed, k) => {
    const r = (sizeM * k) / 2;
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
    return [
      g.polygon(
        pts,
        pen(seed, {
          ...solid(color),
          stroke: "#c98a12",
          strokeWidth: 1.4,
          roughness: 0.8,
        }),
      ),
    ];
  };

export const sparkle =
  (sizeM = 0.2, color = "#e9a21a") =>
  (g, seed, k) => {
    const r = (sizeM * k) / 2;
    const o = (s, w) => pen(seed + s, { stroke: color, strokeWidth: w });
    return [
      g.line(-r, 0, r, 0, o(0, 2)),
      g.line(0, -r, 0, r, o(1, 2)),
      g.line(-r / 2, -r / 2, r / 2, r / 2, o(2, 1.4)),
      g.line(r / 2, -r / 2, -r / 2, r / 2, o(3, 1.4)),
    ];
  };

// Rolling hill, anchor bottom-center, width/height in meters.
export const hill =
  (wM, hM, color = "#cfe6b9") =>
  (g, seed, k) => {
    const w = (wM * k) / 2;
    const h = hM * k;
    return [
      g.path(
        `M${-w} 0 Q0 ${-h * 2} ${w} 0`,
        pen(seed, hatch(color, { hachureGap: 8, stroke: "#7fae62", strokeWidth: 1.6 })),
      ),
    ];
  };

export const pine =
  (hM = 2, snow = false) =>
  (g, seed, k) => {
    const h = hM * k;
    const out = [
      g.rectangle(-0.05 * h, -0.18 * h, 0.1 * h, 0.18 * h, pen(seed, solid("#a8743f"))),
      g.polygon(
        [
          [-0.3 * h, -0.18 * h],
          [0.3 * h, -0.18 * h],
          [0, -h],
        ],
        pen(seed + 1, hatch("#5f9a57", { hachureGap: 4, stroke: "#3f6e3a" })),
      ),
    ];
    if (snow)
      out.push(
        g.polygon(
          [
            [-0.12 * h, -0.76 * h],
            [0.12 * h, -0.76 * h],
            [0, -h],
          ],
          pen(seed + 2, solid("#ffffff")),
        ),
      );
    return out;
  };

// Leafy tree, anchor bottom-center.
export const tree =
  (hM = 2.4) =>
  (g, seed, k) => {
    const h = hM * k;
    const leaf = (x, y, d, s, c) =>
      g.circle(
        x * h,
        y * h,
        d * h,
        pen(seed + s, hatch(c, { hachureGap: 5, stroke: "#4f7d3e" })),
      );
    return [
      g.rectangle(
        -0.06 * h,
        -0.45 * h,
        0.12 * h,
        0.45 * h,
        pen(seed, hatch("#a8743f", { hachureGap: 4 })),
      ),
      leaf(-0.2, -0.62, 0.42, 1, "#86ae6a"),
      leaf(0.2, -0.62, 0.42, 2, "#9cc27b"),
      leaf(0, -0.8, 0.46, 3, "#7fae62"),
      g.circle(-0.12 * h, -0.7 * h, 0.07 * h, pen(seed + 4, solid("#d94b4b"))),
      g.circle(0.16 * h, -0.86 * h, 0.07 * h, pen(seed + 5, solid("#d94b4b"))),
    ];
  };

export const snowman =
  (hM = 1.2) =>
  (g, seed, k) => {
    const h = hM * k;
    const w = solid("#ffffff");
    return [
      g.circle(0, -0.26 * h, 0.52 * h, pen(seed, w)),
      g.circle(0, -0.68 * h, 0.36 * h, pen(seed + 1, w)),
      g.polygon(
        [
          [0, -0.68 * h],
          [0.2 * h, -0.65 * h],
          [0, -0.62 * h],
        ],
        pen(seed + 2, { ...solid("#f08a2c"), stroke: "#c86a14" }),
      ),
      g.circle(-0.06 * h, -0.74 * h, 0.04 * h, pen(seed + 3, solid(COLORS.ink))),
      g.circle(0.06 * h, -0.74 * h, 0.04 * h, pen(seed + 4, solid(COLORS.ink))),
      g.rectangle(
        -0.13 * h,
        -0.98 * h,
        0.26 * h,
        0.13 * h,
        pen(seed + 5, solid("#d94b4b")),
      ),
    ];
  };

export const plant =
  (hM = 0.7) =>
  (g, seed, k) => {
    const s = hM * k;
    const leaf = (x, y, rot, i) => {
      const c = Math.cos(rot);
      const sn = Math.sin(rot);
      const pts = [];
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        const lx = Math.cos(a) * 0.1 * s;
        const ly = Math.sin(a) * 0.26 * s - 0.24 * s;
        pts.push([x + lx * c - ly * sn, y + lx * sn + ly * c]);
      }
      return g.polygon(
        pts,
        pen(seed + i, hatch("#7fae62", { hachureGap: 3.5, stroke: "#4f7d3e" })),
      );
    };
    return [
      leaf(-0.06 * s, -0.42 * s, -0.5, 1),
      leaf(0, -0.45 * s, 0, 2),
      leaf(0.06 * s, -0.42 * s, 0.55, 3),
      g.polygon(
        [
          [-0.26 * s, -0.42 * s],
          [0.26 * s, -0.42 * s],
          [0.18 * s, 0],
          [-0.18 * s, 0],
        ],
        pen(seed, hatch(COLORS.brick, { hachureGap: 4 })),
      ),
    ];
  };

// Garland of paper flags between two points (relative to the anchor, meters).
export const bunting =
  (wM, sagM = 0.3, colors = ["#e57373", "#f7cf4a", "#7fb2e0", "#8fcf8a", "#c79ae0"]) =>
  (g, seed, k) => {
    const w = wM * k;
    const sag = sagM * k;
    const out = [
      g.path(`M0 0 Q${w / 2} ${sag * 2} ${w} 0`, pen(seed, { strokeWidth: 1.4 })),
    ];
    const n = Math.max(3, Math.round(w / (0.5 * k)));
    const fl = 0.16 * k;
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = w * t;
      const y = sag * 2 * 2 * t * (1 - t);
      out.push(
        g.polygon(
          [
            [x - fl, y],
            [x + fl, y],
            [x, y + fl * 2],
          ],
          pen(seed + i, { ...solid(colors[i % colors.length]), strokeWidth: 1.3 }),
        ),
      );
    }
    return out;
  };

export const flag =
  (hM = 0.9, color = "#4fa35a") =>
  (g, seed, k) => {
    const h = hM * k;
    return [
      g.line(0, 0, 0, -h, pen(seed, { strokeWidth: 2.2 })),
      g.polygon(
        [
          [0, -h],
          [0.42 * h, -h + 0.13 * h],
          [0, -h + 0.26 * h],
        ],
        pen(seed + 1, { ...solid(color), strokeWidth: 1.5 }),
      ),
    ];
  };

export const duck =
  (sizeM = 0.5) =>
  (g, seed, k) => {
    const s = sizeM * k;
    const y = solid("#f7d34a");
    return [
      g.ellipse(0, -0.25 * s, s, 0.5 * s, pen(seed, { ...y, stroke: "#c9a227" })),
      g.circle(0.42 * s, -0.62 * s, 0.42 * s, pen(seed + 1, { ...y, stroke: "#c9a227" })),
      g.polygon(
        [
          [0.6 * s, -0.62 * s],
          [0.86 * s, -0.55 * s],
          [0.6 * s, -0.5 * s],
        ],
        pen(seed + 2, { ...solid("#f08a2c"), stroke: "#c86a14" }),
      ),
      g.circle(0.48 * s, -0.7 * s, 0.07 * s, pen(seed + 3, solid(COLORS.ink))),
    ];
  };

export const cat =
  (sizeM = 0.6) =>
  (g, seed, k) => {
    const s = sizeM * k;
    const o = (i, extra = {}) => pen(seed + i, { stroke: "#b06a1c", ...extra });
    return [
      g.path(
        `M${-0.5 * s} ${-0.1 * s} Q${-0.9 * s} ${-0.2 * s} ${-0.75 * s} ${-0.6 * s}`,
        o(0, { strokeWidth: 3 }),
      ),
      g.ellipse(0, -0.3 * s, s, 0.6 * s, o(1, hatch("#f0a64a", { hachureGap: 4 }))),
      g.circle(0.38 * s, -0.75 * s, 0.5 * s, o(2, solid("#f0a64a"))),
      g.polygon(
        [
          [0.2 * s, -0.9 * s],
          [0.26 * s, -1.15 * s],
          [0.36 * s, -0.96 * s],
        ],
        o(3, solid("#f0a64a")),
      ),
      g.polygon(
        [
          [0.42 * s, -0.96 * s],
          [0.52 * s, -1.15 * s],
          [0.58 * s, -0.9 * s],
        ],
        o(4, solid("#f0a64a")),
      ),
      g.circle(0.3 * s, -0.78 * s, 0.06 * s, pen(seed + 5, solid(COLORS.ink))),
      g.circle(0.48 * s, -0.8 * s, 0.06 * s, pen(seed + 6, solid(COLORS.ink))),
    ];
  };

export const saturn =
  (sizeM = 1.4) =>
  (g, seed, k) => {
    const s = sizeM * k;
    return [
      g.circle(
        0,
        0,
        s * 0.55,
        pen(seed, hatch("#f2c27a", { hachureGap: 4, stroke: "#b5762a" })),
      ),
      g.ellipse(0, 0, s, s * 0.2, pen(seed + 1, { stroke: "#b5762a", strokeWidth: 2.2 })),
    ];
  };

export const moon =
  (sizeM = 0.8) =>
  (g, seed, k) => {
    const r = (sizeM * k) / 2;
    return [
      g.path(
        `M0 ${-r} A${r} ${r} 0 1 0 ${r * 0.9} ${r * 0.5} A${r * 0.78} ${r * 0.78} 0 1 1 0 ${-r} Z`,
        pen(seed, { ...solid("#f7e08a"), stroke: "#c9a227" }),
      ),
    ];
  };

export const lifebuoy =
  (sizeM = 0.6) =>
  (g, seed, k) => {
    const d = sizeM * k;
    const out = [
      g.circle(
        0,
        0,
        d,
        pen(seed, { ...solid("#ffffff"), stroke: "#c4302b", strokeWidth: 2.2 }),
      ),
      g.circle(0, 0, d * 0.45, pen(seed + 1, { ...solid("#f6f0df"), stroke: "#c4302b" })),
    ];
    for (let i = 0; i < 4; i++) {
      const a = i * (Math.PI / 2) + 0.4;
      out.push(
        g.arc(
          0,
          0,
          d * 0.72,
          d * 0.72,
          a,
          a + 0.7,
          false,
          pen(seed + 2 + i, { stroke: "#e05a5a", strokeWidth: 0.2 * d, roughness: 0.6 }),
        ),
      );
    }
    return out;
  };

export const reeds =
  (hM = 1.2) =>
  (g, seed, k) => {
    const h = hM * k;
    const out = [];
    [-0.12, 0, 0.12].forEach((dx, i) => {
      const top = -h * (0.85 + (i % 2) * 0.15);
      out.push(
        g.line(
          dx * h,
          0,
          dx * h * 1.4,
          top,
          pen(seed + i, { stroke: "#4f8d4a", strokeWidth: 2 }),
        ),
        g.ellipse(
          dx * h * 1.4,
          top + 0.12 * h,
          0.07 * h,
          0.24 * h,
          pen(seed + 5 + i, { ...solid("#8a5a2c"), stroke: "#6b4a2b" }),
        ),
      );
    });
    return out;
  };
