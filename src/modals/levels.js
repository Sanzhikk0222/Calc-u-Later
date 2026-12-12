import { openModal } from "../ui/modal.js";
import { goImmersive } from "../core/device.js";
import { icons } from "../ui/icons.js";
import { lawPicture } from "../ui/pics.js";
import { t } from "../core/i18n.js";
import { getState, getRun } from "../core/store.js";

const ROMAN = ["I", "II", "III"];
const FORMULA_CLASS = ["c-vel", "c-force", "c-acc"];

export function openLevels({ go, onClose }) {
  const age = getState().age;
  const runs = [1, 2, 3].map((n) => getRun(age, n));
  const done = runs.filter((r) => r.done).length;
  const cards = t("levels.cards")
    .map((c, i) => {
      const r = runs[i];
      const stars = [0, 1, 2].map((k) => icons.star(k < r.stars)).join("");
      return `<div class="sticky curl lcard" data-level="${i + 1}">
        <div class="tape"></div>
        <div class="n">${ROMAN[i]}</div><div class="stars">${stars}</div>
        <div class="t">${c.title}</div><div class="pic-slot"></div>
        <div class="f ${FORMULA_CLASS[i]}">${c.formula}</div><div class="d">${c.task}</div>
        <button class="pb go" data-level="${i + 1}" data-r="12"><span class="marker">${t(r.done ? "levels.again" : "levels.start")} ▸</span></button>
      </div>`;
    })
    .join("");
  const m = openModal(
    `<div class="levels">
      <button class="pb back" data-close>${icons.back}<span>${t("levels.back")}</span></button>
      <h2 class="win-title">${t("levels.title")}</h2>
      <div class="sub">${t("levels.sub", { age: t(`ages.${age}`), n: done })}</div>
      <div class="cards">${cards}</div>
    </div>`,
    { onClose: (level) => (level ? null : onClose?.()) },
  );
  m.el
    .querySelectorAll(".pic-slot")
    .forEach((slot, i) => slot.replaceWith(lawPicture(i + 1)));
  m.el.addEventListener("click", (e) => {
    const b = e.target.closest("[data-level]");
    if (!b) return;
    const level = Number(b.dataset.level);
    goImmersive();
    m.close(level);
    go("game", { level });
  });
  return m;
}
