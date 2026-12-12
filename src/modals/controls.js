import { openModal } from "../ui/modal.js";
import { icons } from "../ui/icons.js";
import { t } from "../core/i18n.js";

export function openControls({ onClose } = {}) {
  const keys = t("controls.keys")
    .map(
      ([k, d]) =>
        `<div class="krow">${k
          .split(" ")
          .map((x) => `<span class="pb" data-r="6">${x}</span>`)
          .join("")}<span>${d}</span></div>`,
    )
    .join("");
  const [drag, fine, run, again, book] = t("controls.touchRows");
  const touch = [
    [`<span class="pb" data-r="6">⟷</span>`, drag],
    [
      `<span class="pb" data-r="20">${icons.minus}</span><span class="pb" data-r="20">${icons.plus}</span>`,
      fine,
    ],
    [
      `<span class="pb" data-r="10"><span class="marker">${t("game.launch")} ▸</span></span>`,
      run,
    ],
    [`<span class="pb" data-r="10">${icons.retry}</span>`, again],
    [`<span class="pb" data-r="10">${icons.book}</span>`, book],
  ]
    .map(([k, d]) => `<div class="krow">${k}<span>${d}</span></div>`)
    .join("");
  return openModal(
    `<div class="sticky blue curl ctl-sheet"><div class="tape"></div>
      <h2 class="win-title">${t("controls.title")}</h2>
      <div class="ctl-cols"><div><h3>${t("controls.keyboard")}</h3>${keys}</div>
      <div><h3>${t("controls.touch")}</h3>${touch}<div class="ctl-tip">${t("controls.tip")}</div></div></div>
      <button class="pb close-x" data-close data-r="20" aria-label="×">${icons.close}</button></div>`,
    { onClose },
  );
}
