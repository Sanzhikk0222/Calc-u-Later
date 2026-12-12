import { openModal } from "../ui/modal.js";
import { icons } from "../ui/icons.js";
import { ringSvg } from "../ui/sketch.js";
import { t } from "../core/i18n.js";
import { getState, setPref, DEVICES } from "../core/store.js";
import { applyDevice, guessDevice } from "../core/device.js";
import { play } from "../core/sound.js";

export function openDevice({ first = false, onClose } = {}) {
  const current = getState().device || guessDevice();
  const m = openModal(
    `<div class="device-pick"><h2 class="win-title">${t("device.title")}</h2>
      <div class="sub">${t("device.sub")}</div>
      <div class="devs">${DEVICES.map(
        (d) =>
          `<button class="sticky curl dev" data-device-pick="${d}">${icons[d]}<span>${t(`device.${d}`)}</span></button>`,
      ).join("")}</div></div>`,
    { dismissible: !first, onClose },
  );
  m.el.querySelector(`[data-device-pick="${current}"]`).append(ringSvg());
  m.el.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-device-pick]");
    if (!b) return;
    m.el.querySelectorAll(".ring").forEach((r) => r.remove());
    b.append(ringSvg());
    play("ui-pencil", { volume: 0.6 });
    setPref("device", b.dataset.devicePick);
    applyDevice();
    setTimeout(() => m.close(), 450);
  });
  return m;
}
