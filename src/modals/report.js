import rough from "roughjs";
import { openModal } from "../ui/modal.js";
import { icons } from "../ui/icons.js";
import { t, fmt } from "../core/i18n.js";
import { play } from "../core/sound.js";

const NS = "http://www.w3.org/2000/svg";

// Ruler with the success zone and a red mark where the player's value was.
function zoneBar({ lo, hi, you, min, max, unit, digits = 0 }) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", "0 0 400 64");
  const rc = rough.svg(svg);
  const X = (v) => 10 + ((Math.min(max, Math.max(min, v)) - min) / (max - min)) * 380;
  svg.append(rc.line(10, 44, 390, 44, { stroke: "#34313d", strokeWidth: 2, seed: 4 }));
  for (let i = 0; i <= 10; i++) {
    const x = 10 + i * 38;
    svg.append(
      rc.line(x, 38, x, 50, { stroke: "#34313d", strokeWidth: 1.2, seed: 10 + i }),
    );
  }
  if (hi > lo) {
    svg.append(
      rc.rectangle(X(lo), 38, Math.max(4, X(hi) - X(lo)), 12, {
        stroke: "none",
        fill: "rgba(58,113,55,.7)",
        fillStyle: "hachure",
        hachureGap: 3,
        seed: 30,
      }),
    );
  }
  svg.append(
    rc.line(X(you), 24, X(you), 58, { stroke: "#b0344f", strokeWidth: 3, seed: 40 }),
  );
  const label = (x, y, text, color, anchor = "middle") => {
    const el = document.createElementNS(NS, "text");
    Object.entries({
      x,
      y,
      fill: color,
      "text-anchor": anchor,
      "font-family": "Caveat",
      "font-size": 17,
      "font-weight": 700,
    }).forEach(([k, v]) => el.setAttribute(k, v));
    el.textContent = text;
    svg.append(el);
  };
  if (hi > lo) {
    label(
      (X(lo) + X(hi)) / 2,
      18,
      `${t("report.zone")} ${fmt(lo, digits)}–${fmt(hi, digits)} ${unit}`,
      "#3a7137",
    );
  }
  label(X(you), 62 + 2, `${t("report.you")}: ${fmt(you, digits)} ${unit}`, "#b0344f");
  return svg;
}

export function openReport({ data, outcome, first, stars, onAgain, onReplay, onNext }) {
  const win = outcome === "success";
  const rows = data.rows
    .map(([k, v]) => `<div class="nrow"><span>${k}</span><b>${v}</b></div>`)
    .join("");
  const starRow = win
    ? `<div class="stars-big">${[0, 1, 2].map((i) => icons.star(i < stars)).join("")}</div>`
    : "";
  const m = openModal(
    `<div class="sticky curl report ${win ? "win" : ""}"><div class="tape l"></div><div class="tape r"></div>
      <h2>${data.title}</h2>${starRow}
      ${first && !win ? `<div class="first">${t("report.first")}</div>` : ""}
      <div class="why">${data.why}</div>${rows}
      ${data.bar && !win ? '<div class="bar"></div>' : ""}
      ${data.tip && !win ? `<div class="tip">${data.tip}</div>` : ""}
      <div class="row">
        <button class="pb" data-act="replay">${icons.retry}<span>${t("report.replay")}</span></button>
        ${
          win
            ? `<button class="pb" data-act="next" data-r="12"><span class="marker">${t("report.next")} ▸</span></button>`
            : `<button class="pb" data-act="again" data-r="12"><span class="marker">${t("report.again")} ▸</span></button>`
        }
      </div></div>`,
    { dismissible: false },
  );
  if (data.bar && !win) m.el.querySelector(".bar").append(zoneBar(data.bar));
  if (win)
    [0, 1, 2]
      .slice(0, stars)
      .forEach((i) =>
        setTimeout(() => play("star", { pitch: 1 + i * 0.12 }), 300 + i * 250),
      );
  m.el.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    m.close();
    ({ replay: onReplay, again: onAgain, next: onNext })[act]?.();
  });
  return m;
}
