import { openModal } from "../ui/modal.js";
import { lawPicture } from "../ui/pics.js";
import { t } from "../core/i18n.js";
import { play } from "../core/sound.js";
import { ROMAN } from "../levels/index.js";

const base = import.meta.env.BASE_URL;
const COLORS = ["var(--velocity)", "var(--force)", "var(--accel)"];

const PENCIL = `<svg class="cd-pencil" viewBox="0 0 160 40" aria-hidden="true">
  <path d="M2 20 30 9v22z" fill="#e9c89a" stroke="#34313d" stroke-width="2" stroke-linejoin="round"/>
  <path d="M2 20 11 16.5v7z" fill="#34313d"/>
  <rect x="30" y="9" width="96" height="22" fill="#f2c230" stroke="#34313d" stroke-width="2"/>
  <path d="M34 16h90M34 24h90" stroke="#c99a16" stroke-width="1.2"/>
  <rect x="126" y="8" width="13" height="24" fill="#b9b6ae" stroke="#34313d" stroke-width="2"/>
  <rect x="139" y="9" width="18" height="22" rx="4" fill="#f08a9a" stroke="#34313d" stroke-width="2"/>
</svg>`;

// A chapter is complete: Newton thanks the player and writes the law back into his notebook.
export function openChapterDone(chapter, { onClose }) {
  const i = chapter - 1;
  const name = t("chapters.names")[i];
  const m = openModal(
    `<div class="chapter-done">
      <img class="cd-newton" src="${base}img/newton.webp" alt="" />
      <div class="cd-right">
        <div class="sheet pb bubble cd-say" data-r="16">
          <div class="big hand">${t("chapterDone.thanks")}</div>${t("chapterDone.text", { name })}
        </div>
        <div class="cd-book">
          <div class="cd-lines">
            <div class="w cd-title hand">${t("chapters.heading", { n: ROMAN[i], name })}</div>
            <div class="w cd-motto hand">${t("chapters.mottos")[i]}</div>
            <div class="w cd-formula hand" style="color:${COLORS[i]}">${t("chapters.formulas")[i]}</div>
            <div class="w cd-pic"></div>
          </div>
          <div class="cd-stamp hand">${t("chapterDone.saved")} ✓</div>
          ${PENCIL}
        </div>
        <button class="pb cd-next" data-r="12"><span class="marker">${t("chapterDone.next")} ▸</span></button>
      </div>
      <div class="cd-sparks">${"<i>✦</i>".repeat(9)}</div>
    </div>`,
    { className: "chapter-done-box", dismissible: false, onClose },
  );
  m.el.querySelector(".cd-pic").append(lawPicture(chapter));

  const book = m.el.querySelector(".cd-book");
  const pencil = m.el.querySelector(".cd-pencil");
  const lines = [...m.el.querySelectorAll(".w")];
  const stamp = m.el.querySelector(".cd-stamp");
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  // write the lines one after another, the pencil riding along each of them
  lines.forEach((line) => (line.style.clipPath = "inset(0 100% 0 0)"));
  // measured in layout pixels, so the notebook's tilt and pop-in don't skew the numbers
  requestAnimationFrame(() => {
    let at = 1000;
    lines.forEach((line, k) => {
      const full = line.offsetWidth;
      const w = Math.min(full, inkWidth(line));
      const x0 = line.offsetLeft;
      const y = line.offsetTop + line.offsetHeight * 0.78;
      const ms = Math.max(550, Math.min(1500, w * 3.2));
      later(at, () => {
        play("ui-pencil", { volume: 0.5, pitch: 0.9 + k * 0.08 });
        pencil.style.opacity = 1;
        line.animate(
          [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: `inset(0 ${full - w}px 0 0)` }],
          { duration: ms, easing: "linear", fill: "forwards" },
        );
        // a hand never moves in a perfectly straight line
        const frames = [];
        for (let j = 0; j <= 12; j++) {
          const f = j / 12;
          const wob = Math.sin(f * Math.PI * 7) * 4;
          frames.push({
            transform: `translate(${x0 + w * f}px, ${y + wob}px) rotate(-38deg)`,
          });
        }
        pencil.animate(frames, { duration: ms, easing: "linear", fill: "forwards" });
      });
      at += ms + 180;
    });
    later(at + 150, () => {
      stamp.classList.add("on");
      pencil.animate([{ opacity: 1 }, { opacity: 0 }], {
        duration: 450,
        fill: "forwards",
      });
      play("stamp", { volume: 0.8 });
      later(350, () => play("star", { volume: 0.6, pitch: 1.2 }));
    });
  });

  m.el.querySelector(".cd-next").addEventListener("click", () => {
    timers.forEach(clearTimeout);
    m.close();
  });
  return m;
}

// how far the writing on a line actually reaches
function inkWidth(line) {
  const svg = line.querySelector("svg");
  if (svg) return parseFloat(getComputedStyle(svg).width) + 6;
  const span = document.createElement("span");
  span.append(...line.childNodes);
  line.append(span);
  return span.offsetWidth + 4;
}
