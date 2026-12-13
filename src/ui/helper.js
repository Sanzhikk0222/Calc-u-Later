import { openModal } from "./modal.js";
import { ringSvg, sketch } from "./sketch.js";
import { t } from "../core/i18n.js";
import { play } from "../core/sound.js";

const base = import.meta.env.BASE_URL;

// Newton leans in from the side after a kid's first miss and explains what to change.
export function openHelper({ hint, targets, onRetry, onReport }) {
  const tips = (hint.tips ?? []).map((x) => `<li>${x}</li>`).join("");
  const m = openModal(
    `<div class="helper">
      <img class="helper-newton" src="${base}img/newton-bust.webp" alt="" />
      <div class="sheet bubble">
        <div class="who hand">${t("helper.who")}</div>
        <div class="big hand">${hint.title}</div>
        <p>${hint.text}</p>
        ${tips ? `<ul>${tips}</ul>` : ""}
        ${hint.after ? `<p>${hint.after}</p>` : ""}
        <div class="row">
          <button class="pb" data-act="retry" data-r="12"><span class="marker">${t("helper.ok")}</span></button>
          <button class="pb" data-act="report" data-r="12">${t("helper.report")}</button>
        </div>
      </div>
    </div>`,
    { className: "helper-box", dismissible: false },
  );
  m.wrap.classList.add("helper-modal");
  document.body.classList.add("helper-open");
  const bubble = m.el.querySelector(".bubble");
  bubble.classList.add("pb");
  bubble.dataset.r = "18";
  sketch(bubble);
  play("ui-page", { volume: 0.8 });

  // red pencil rings around the controls worth touching
  const marks = [];
  const place = () => {
    marks.forEach((r) => r.remove());
    marks.length = 0;
    for (const el of targets(hint.targets ?? [])) {
      const r = el.getBoundingClientRect();
      if (!r.width) continue;
      const holder = document.createElement("div");
      holder.className = "helper-ring";
      Object.assign(holder.style, {
        left: `${r.left - 6}px`,
        top: `${r.top - 4}px`,
        width: `${r.width + 12}px`,
        height: `${r.height + 8}px`,
      });
      holder.append(ringSvg());
      m.wrap.append(holder);
      marks.push(holder);
    }
  };
  setTimeout(place, 650);
  addEventListener("resize", place);

  m.el.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act) return;
    removeEventListener("resize", place);
    document.body.classList.remove("helper-open");
    m.close();
    (act === "retry" ? onRetry : onReport)?.();
  });
  return m;
}
