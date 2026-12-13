import { openModal } from "../ui/modal.js";
import { icons } from "../ui/icons.js";
import { t } from "../core/i18n.js";
import { getState, getRun, resetRuns } from "../core/store.js";
import { play, music } from "../core/sound.js";
import { LEVELS, ROMAN } from "../levels/index.js";
const clock = (s) =>
  `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

export function openResults({ onMenu, onAgain }) {
  const age = getState().age;
  const runs = LEVELS.map((lv) => getRun(age, lv.n));
  const name = (i) =>
    `${ROMAN[LEVELS[i].chapter - 1]}.${LEVELS[i].index} ${t(`lv.${LEVELS[i].id}.title`)}`;
  const score = (r) => r.attempts + r.time / 60;
  const order = runs
    .map((_, i) => i)
    .filter((i) => runs[i].done)
    .sort((a, b) => score(runs[a]) - score(runs[b]));
  const easy = order[0];
  const hard = order[order.length - 1];
  const rows = runs
    .map(
      (r, i) => `<tr><td>${name(i)}</td><td>${r.attempts}</td>
        <td class="num">${clock(r.time)}</td><td>${[0, 1, 2].map((k) => icons.star(k < r.stars)).join("")}</td></tr>`,
    )
    .join("");
  const notes =
    order.length > 1
      ? `<div class="notes"><div class="sticky">${t("results.easiest")}<br><b>${name(easy)}</b></div>
         <div class="sticky">${t("results.hardest")}<br><b>${name(hard)}</b></div></div>`
      : "";
  const passed = runs.every((r) => r.done);
  const left = runs.filter((r) => !r.done).length;
  music.play("results", { restart: true });
  const m = openModal(
    `<div class="sheet results"><h2 class="win-title">${t("results.title")}</h2>
      ${passed ? `<div class="stamp">${t("results.stamp")}</div>` : `<div class="hand stamp-hint">${t("results.left", { n: left })}</div>`}
      <table><tr><th></th><th>${t("results.attempts")}</th><th>${t("results.time")}</th><th>${t("results.grade")}</th></tr>${rows}</table>
      ${notes}
      <div class="row">
        <button class="pb" data-act="reset">${icons.retry}<span>${t("results.reset")}</span></button>
        <button class="pb" data-act="menu">${t("results.menu")}</button>
        <button class="pb" data-act="again" data-r="12"><span class="marker">${t("results.again")} ▸</span></button>
      </div></div>`,
    { dismissible: false },
  );
  if (passed) setTimeout(() => play("stamp"), 950);
  m.el.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    if (act === "reset") resetRuns(age);
    m.close();
    (act === "again" ? onAgain : onMenu)?.();
  });
  return m;
}
