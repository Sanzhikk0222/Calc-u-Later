import rough from "roughjs";
import { openModal } from "../ui/modal.js";
import { goImmersive } from "../core/device.js";
import { icons } from "../ui/icons.js";
import { lawPicture } from "../ui/pics.js";
import { t } from "../core/i18n.js";
import { getState, getRun } from "../core/store.js";
import { CHAPTERS, ROMAN } from "../levels/index.js";

const NS = "http://www.w3.org/2000/svg";
const base = import.meta.env.BASE_URL;
const FORMULA_CLASS = ["c-vel", "c-force", "c-acc"];
const stars = (n) => [0, 1, 2].map((k) => icons.star(k < n)).join("");

function newton(kind, say) {
  const src = kind === "full" ? "img/newton.webp" : "img/newton-bust.webp";
  return `<div class="side-newton ${kind}"><img src="${base}${src}" alt="" />
    <div class="sheet pb bubble say" data-r="16"><div class="big hand">${say.title}</div>${say.text}</div></div>`;
}

// Window 1: three chapters, one per law.
export function openChapters({ go, onClose }) {
  const age = getState().age;
  const total = CHAPTERS.flat().filter((lv) => getRun(age, lv.n).done).length;
  const cards = CHAPTERS.map((levels, i) => {
    const done = levels.map((lv) => getRun(age, lv.n));
    const got = done.reduce((s, r) => s + r.stars, 0);
    const started = done.some((r) => r.attempts > 0);
    const dots = done
      .map(
        (r, j) =>
          `<span class="dot ${r.done ? "done" : ""}">${r.done ? "✓" : j + 1}</span>`,
      )
      .join("");
    return `<div class="sticky curl lcard chap" data-chapter="${i + 1}">
      <div class="tape"></div>
      <div class="n">${ROMAN[i]}</div><div class="stars">${stars(Math.round(got / levels.length))}</div>
      <div class="t">${t("chapters.names")[i]}</div><div class="pic-slot"></div>
      <div class="f ${FORMULA_CLASS[i]}">${t("chapters.formulas")[i]}</div>
      <div class="prog"><span>${t("chapters.levels")}</span><span class="dots">${dots}<span class="dot soon">…</span></span></div>
      <button class="pb go" data-chapter="${i + 1}" data-r="12"><span class="marker">${t(started ? "chapters.continue" : "chapters.open")} ▸</span></button>
    </div>`;
  }).join("");
  const m = openModal(
    `<div class="levels chapters">
      <button class="pb back" data-close>${icons.back}<span>${t("levels.back")}</span></button>
      <h2 class="win-title">${t("chapters.title")}</h2>
      <div class="sub">${t("chapters.sub", { age: t(`ages.${age}`), n: total, all: CHAPTERS.flat().length })}</div>
      <div class="cards">${cards}</div>
    </div>${newton("full", t("chapters.newton"))}`,
    {
      className: "with-newton right",
      onClose: (picked) => (picked ? null : onClose?.()),
    },
  );
  m.el
    .querySelectorAll(".pic-slot")
    .forEach((slot, i) => slot.replaceWith(lawPicture(i + 1)));
  m.el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-chapter]");
    if (!b) return;
    const c = Number(b.dataset.chapter);
    m.close(c);
    setTimeout(() => openChapter(c, { go, onClose }), 260);
  });
  return m;
}

// Window 2: the levels of one chapter plus a card for what's coming next.
export function openChapter(c, { go, onClose }) {
  const age = getState().age;
  const levels = CHAPTERS[c - 1];
  const done = levels.filter((lv) => getRun(age, lv.n).done).length;
  const cards = levels
    .map((lv) => {
      const r = getRun(age, lv.n);
      const L = (k) => t(`lv.${lv.id}.${k}`);
      return `<div class="sticky curl lcard lvl" data-level="${lv.n}">
        <div class="tape"></div>
        <div class="n">${lv.index}</div><div class="stars">${stars(r.stars)}</div>
        <div class="t">${L("title")}</div><div class="pic-slot" data-pic="${lv.n}"></div>
        <div class="d">${L("card")}</div>
        <button class="pb go" data-level="${lv.n}" data-r="12"><span class="marker">${t(r.done ? "levels.again" : "levels.start")} ▸</span></button>
      </div>`;
    })
    .join("");
  const m = openModal(
    `<div class="levels chapter">
      <button class="pb back" data-back>${icons.back}<span>${t("chapters.back")}</span></button>
      <h2 class="win-title">${t("chapters.heading", { n: ROMAN[c - 1], name: t("chapters.names")[c - 1] })}</h2>
      <div class="chap-sub hand">${t("chapters.mottos")[c - 1]} · ${t("chapters.done", { n: done, all: levels.length })}</div>
      <div class="cards">${cards}
        <div class="lcard soon" aria-disabled="true"><div class="soon-pic"></div>
          <div class="t hand">${t("chapters.soon")}</div><div class="d">${t("chapters.soonText")}</div></div>
      </div>
    </div>${newton("bust", t(`chapters.say`)[c - 1])}`,
    {
      className: "with-newton right wide",
      onClose: (picked) => (picked ? null : onClose?.()),
    },
  );
  m.el.querySelectorAll("[data-pic]").forEach((slot) => {
    const lv = levels.find((x) => x.n === Number(slot.dataset.pic));
    slot.replaceWith(levelPicture(lv));
  });
  m.el.querySelector(".soon-pic").replaceWith(soonPicture());
  m.el.addEventListener("click", (e) => {
    if (e.target.closest("[data-back]")) {
      m.close(-1);
      setTimeout(() => openChapters({ go, onClose }), 260);
      return;
    }
    const b = e.target.closest("[data-level]");
    if (!b) return;
    const n = Number(b.dataset.level);
    goImmersive();
    m.close(n);
    go("game", { level: n });
  });
  return m;
}

function levelPicture(lv) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 160 80");
  svg.classList.add("pic");
  svg.setAttribute("aria-hidden", "true");
  const rc = rough.svg(svg);
  for (const node of lv.picture?.(rc) ?? []) svg.append(node);
  return svg;
}

// A question mark in a pencil circle and a sharpened pencil next to it.
function soonPicture() {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 160 80");
  svg.classList.add("pic");
  svg.setAttribute("aria-hidden", "true");
  const rc = rough.svg(svg);
  const grey = { stroke: "#8f8a99", strokeWidth: 2, roughness: 0.9 };
  svg.append(rc.circle(62, 40, 58, { ...grey, seed: 3 }));
  const q = document.createElementNS(NS, "text");
  Object.entries({
    x: 62,
    y: 41,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "font-family": "Caveat, cursive",
    "font-weight": 700,
    "font-size": 46,
    fill: "#8f8a99",
  }).forEach(([k, v]) => q.setAttribute(k, v));
  q.textContent = "?";
  svg.append(q);

  // pencil, drawn along its own axis and then tilted
  const g = document.createElementNS(NS, "g");
  g.setAttribute("transform", "translate(122 62) rotate(-58)");
  const o = (seed, extra) => ({
    seed,
    stroke: "#4a4654",
    strokeWidth: 1.3,
    roughness: 0.6,
    ...extra,
  });
  g.append(
    rc.polygon(
      [
        [0, -5],
        [44, -5],
        [44, 5],
        [0, 5],
      ],
      o(11, { fill: "#f2c84b", fillStyle: "solid" }),
    ),
    rc.line(2, -1.6, 43, -1.6, o(12, { stroke: "#c99a1e", strokeWidth: 0.9 })),
    rc.line(2, 1.6, 43, 1.6, o(13, { stroke: "#c99a1e", strokeWidth: 0.9 })),
    rc.polygon(
      [
        [44, -5],
        [51, -5],
        [51, 5],
        [44, 5],
      ],
      o(14, { fill: "#c9ccd3", fillStyle: "solid" }),
    ),
    rc.line(46.5, -5, 46.5, 5, o(15, { strokeWidth: 0.8 })),
    rc.line(48.8, -5, 48.8, 5, o(16, { strokeWidth: 0.8 })),
    rc.polygon(
      [
        [51, -5],
        [57, -5],
        [58, -3],
        [58, 3],
        [57, 5],
        [51, 5],
      ],
      o(17, { fill: "#f29bb0", fillStyle: "solid" }),
    ),
    rc.polygon(
      [
        [0, -5],
        [0, 5],
        [-12, 0],
      ],
      o(18, { fill: "#f3d9b1", fillStyle: "solid" }),
    ),
    rc.polygon(
      [
        [-8, -1.7],
        [-8, 1.7],
        [-12, 0],
      ],
      o(19, { fill: "#4a4654", fillStyle: "solid" }),
    ),
  );
  svg.append(g);
  // the line it just drew
  svg.append(
    rc.path("M80 76 q9 -3 18 -1 t17 -3", {
      stroke: "#8f8a99",
      strokeWidth: 1.2,
      roughness: 0.8,
      seed: 21,
    }),
  );
  return svg;
}
