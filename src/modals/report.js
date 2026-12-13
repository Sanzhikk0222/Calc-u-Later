import rough from "roughjs";
import { openModal } from "../ui/modal.js";
import { icons } from "../ui/icons.js";
import { t, fmt } from "../core/i18n.js";
import { play } from "../core/sound.js";

const NS = "http://www.w3.org/2000/svg";

// A loose version of the success zone for kids: wider than the real one, on round numbers,
// and not centred on the answer, so it points the way without giving it away.
function roughZone(bar) {
  const span = bar.max - bar.min;
  const raw = span / 10;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((k) => k * mag).find((k) => k >= raw);
  const w = Math.max(bar.hi - bar.lo, span * 0.08);
  let lo = Math.max(bar.min, Math.floor((bar.lo - w * 1.6) / step) * step);
  let hi = Math.min(bar.max, Math.ceil((bar.hi + w * 0.6) / step) * step);
  // never let the hint cover the value that just missed
  if (bar.you > bar.hi && bar.you <= hi)
    hi = Math.max(bar.hi, Math.floor((bar.you - step * 0.01) / step) * step);
  if (bar.you < bar.lo && bar.you >= lo)
    lo = Math.min(bar.lo, Math.ceil((bar.you + step * 0.01) / step) * step);
  const digits = step >= 1 ? 0 : step >= 0.1 ? 1 : 2;
  return { ...bar, lo, hi, loose: true, digits: Math.max(digits, bar.digits ?? 0) };
}

// Ruler with the success zone and a red mark where the player's value was.
function zoneBar({ lo, hi, you, min, max, unit, digits = 0, loose = false }) {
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
      `${t("report.zone")}${loose ? `: ${t("report.roughly")}` : ""} ${fmt(lo, digits)}–${fmt(hi, digits)} ${unit}`,
      "#3a7137",
    );
  }
  label(X(you), 62 + 2, `${t("report.you")}: ${fmt(you, digits)} ${unit}`, "#b0344f");
  return svg;
}

// zone: "hide" keeps the answer to the player, "rough" shows a loose hint, "exact" the real range
export function openReport({
  data,
  outcome,
  first,
  stars,
  zone = "hide",
  onAgain,
  onReplay,
  onNext,
}) {
  const win = outcome === "success";
  const bar = data.bar && !win && zone !== "hide" ? data.bar : null;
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
      ${bar ? '<div class="bar"></div>' : ""}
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
  if (bar)
    m.el.querySelector(".bar").append(zoneBar(zone === "rough" ? roughZone(bar) : bar));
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
