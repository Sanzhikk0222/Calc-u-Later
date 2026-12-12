import rough from "roughjs";

const NS = "http://www.w3.org/2000/svg";
const INK = "#34313d";

function roundedRect(w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  return `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;
}

let seedCounter = 1;
const observed = new WeakMap();
const ro = new ResizeObserver((entries) => {
  for (const e of entries) draw(e.target);
});

function draw(el, reseed = false) {
  const svg = el.querySelector(":scope > svg.outline");
  if (!svg) return;
  const w = el.offsetWidth;
  const h = el.offsetHeight;
  if (!w || !h) return;
  const state = observed.get(el);
  if (reseed) state.seed = seedCounter++;
  if (state.w === w && state.h === h && state.drawnSeed === state.seed) return;
  Object.assign(state, { w, h, drawnSeed: state.seed });
  svg.setAttribute("viewBox", `-4 -4 ${w + 8} ${h + 8}`);
  svg.replaceChildren();
  const rc = rough.svg(svg);
  const radius = Number(el.dataset.r ?? 12);
  const stroke = el.dataset.ink || INK;
  const opts = {
    seed: state.seed,
    stroke,
    strokeWidth: Number(el.dataset.sw ?? 1.8),
    roughness: Number(el.dataset.rough ?? 1.1),
    bowing: 1.4,
    disableMultiStroke: false,
  };
  svg.append(rc.path(roundedRect(w, h, radius), opts));
}

// Gives an element a hand-drawn pencil outline that follows its size.
export function sketch(el) {
  if (!el.querySelector(":scope > svg.outline")) {
    const svg = document.createElementNS(NS, "svg");
    svg.classList.add("outline");
    svg.setAttribute("aria-hidden", "true");
    el.append(svg);
  }
  if (!observed.has(el)) {
    observed.set(el, { seed: seedCounter++ });
    ro.observe(el);
    if (el.tagName === "BUTTON")
      el.addEventListener("pointerenter", () => draw(el, true));
  } else {
    observed.get(el).drawnSeed = -1;
  }
  requestAnimationFrame(() => draw(el));
  return el;
}

export function sketchAll(root) {
  root.querySelectorAll(".pb").forEach(sketch);
}

// A red-pen ellipse drawn around the chosen option.
export function ringSvg(color = "#b0344f") {
  const svg = document.createElementNS(NS, "svg");
  svg.classList.add("ring");
  svg.setAttribute("viewBox", "0 0 200 100");
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");
  const rc = rough.svg(svg);
  const g = rc.ellipse(100, 50, 192, 88, {
    stroke: color,
    strokeWidth: 2.4,
    roughness: 1.6,
    seed: seedCounter++,
  });
  g.querySelectorAll("path").forEach((p) => {
    p.setAttribute("vector-effect", "non-scaling-stroke");
    p.classList.add("ring-path");
  });
  svg.append(g);
  return svg;
}

export function checkboxSvg(checked) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.classList.add("check");
  const rc = rough.svg(svg);
  svg.append(
    rc.rectangle(3, 3, 18, 18, { stroke: INK, strokeWidth: 1.6, seed: seedCounter++ }),
  );
  if (checked) {
    svg.append(
      rc.linearPath(
        [
          [6, 12],
          [10, 17],
          [20, 4],
        ],
        { stroke: "#3a7137", strokeWidth: 2.6, roughness: 0.8, seed: seedCounter++ },
      ),
    );
  }
  return svg;
}
