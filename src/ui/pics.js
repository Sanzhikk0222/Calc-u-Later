import rough from "roughjs";

const NS = "http://www.w3.org/2000/svg";
const INK = "#34313d";
const o = (seed, extra = {}) => ({
  seed,
  stroke: INK,
  strokeWidth: 2,
  roughness: 1.3,
  ...extra,
});

// Small hand-drawn pictures of each experiment for cards and the laws sheet.
export function lawPicture(n) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 160 80");
  svg.classList.add("pic");
  svg.setAttribute("aria-hidden", "true");
  const rc = rough.svg(svg);
  const add = (...els) => els.forEach((e) => svg.append(e));
  const s = n * 100;
  if (n === 1) {
    add(
      rc.line(2, 66, 158, 66, o(s)),
      rc.rectangle(22, 40, 54, 18, o(s + 1, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.circle(34, 62, 9, o(s + 2)),
      rc.circle(64, 62, 9, o(s + 3)),
      rc.rectangle(
        36,
        20,
        24,
        20,
        o(s + 4, { fill: "#e9b949", fillStyle: "hachure", hachureGap: 4 }),
      ),
      rc.rectangle(
        134,
        14,
        16,
        52,
        o(s + 5, { fill: "rgba(196,105,79,.4)", fillStyle: "hachure", hachureGap: 5 }),
      ),
      rc.line(82, 46, 116, 46, o(s + 6, { stroke: "#3556a8", strokeWidth: 3 })),
      rc.linearPath(
        [
          [108, 41],
          [116, 46],
          [108, 51],
        ],
        o(s + 7, { stroke: "#3556a8", strokeWidth: 3 }),
      ),
    );
  } else if (n === 2) {
    add(
      rc.linearPath(
        [
          [2, 52],
          [70, 52],
          [70, 78],
        ],
        o(s),
      ),
      rc.rectangle(
        34,
        32,
        20,
        20,
        o(s + 1, { fill: "#e9b949", fillStyle: "hachure", hachureGap: 4 }),
      ),
      rc.ellipse(124, 72, 40, 10, o(s + 2, { stroke: "#3a7137" })),
      rc.rectangle(
        148,
        30,
        10,
        46,
        o(s + 3, { fill: "rgba(196,105,79,.4)", fillStyle: "hachure", hachureGap: 5 }),
      ),
      rc.line(6, 42, 30, 42, o(s + 4, { stroke: "#b0344f", strokeWidth: 3 })),
      rc.linearPath(
        [
          [23, 37],
          [30, 42],
          [23, 47],
        ],
        o(s + 5, { stroke: "#b0344f", strokeWidth: 3 }),
      ),
      rc.curve(
        [
          [56, 34],
          [90, 10],
          [112, 34],
          [124, 68],
        ],
        o(s + 6, { stroke: "#3a7137", strokeWidth: 1.6 }),
      ),
    );
  } else {
    add(
      rc.line(10, 62, 150, 62, o(s)),
      rc.rectangle(28, 40, 40, 18, o(s + 1, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.rectangle(
        92,
        34,
        46,
        24,
        o(s + 2, { fill: "#e9b949", fillStyle: "hachure", hachureGap: 5 }),
      ),
      rc.linearPath(
        [
          [68, 48],
          [71, 43],
          [75, 53],
          [79, 43],
          [83, 53],
          [87, 43],
          [90, 48],
          [92, 48],
        ],
        o(s + 3, { strokeWidth: 1.5 }),
      ),
      rc.line(24, 48, 6, 48, o(s + 4, { stroke: "#b0344f", strokeWidth: 3 })),
      rc.linearPath(
        [
          [13, 43],
          [6, 48],
          [13, 53],
        ],
        o(s + 5, { stroke: "#b0344f", strokeWidth: 3 }),
      ),
      rc.line(142, 46, 156, 46, o(s + 6, { stroke: "#b0344f", strokeWidth: 3 })),
      rc.linearPath(
        [
          [149, 41],
          [156, 46],
          [149, 51],
        ],
        o(s + 7, { stroke: "#b0344f", strokeWidth: 3 }),
      ),
    );
  }
  return svg;
}
