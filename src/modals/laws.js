import { openModal } from "../ui/modal.js";
import { icons } from "../ui/icons.js";
import { lawPicture } from "../ui/pics.js";
import { t } from "../core/i18n.js";

export function openLaws({ onClose } = {}) {
  const rows = t("laws.items")
    .map(
      (l, i) => `<div class="law"><div class="ln">${["I", "II", "III"][i]}</div>
        <div><div class="lt">${l.name}</div><div class="lx">${l.text}</div>
        <div class="lf">${l.formula}</div><div class="le">${t("laws.example")} ${l.example}</div></div>
        <div class="pic-slot"></div></div>`,
    )
    .join("");
  const m = openModal(
    `<div class="sheet laws-sheet"><div class="holes">${"<i></i>".repeat(6)}</div>
      <h2 class="win-title"><span class="marker">${t("laws.title")}</span></h2>${rows}
      <button class="pb close-x" data-close data-r="20" aria-label="×">${icons.close}</button></div>`,
    { onClose },
  );
  m.el.querySelectorAll(".pic-slot").forEach((s, i) => s.replaceWith(lawPicture(i + 1)));
  return m;
}
