import { sketch } from "./sketch.js";
import { play } from "../core/sound.js";

const base = import.meta.env.BASE_URL;

// Newton at the edge of every level: cheers, comments and gives the next useful tip.
// He stays put; his speech bubble comes and goes.
export function createCoach(parent) {
  const el = document.createElement("div");
  el.className = "coach";
  el.innerHTML = `<button class="coach-face" type="button" aria-label="Isaac Newton">
      <img src="${base}img/newton-bust.webp" alt="" draggable="false" /></button>
    <div class="sheet coach-say" data-r="14" role="status" aria-live="polite"><div class="coach-text"></div></div>`;
  parent.append(el);
  const say = el.querySelector(".coach-say");
  const text = el.querySelector(".coach-text");
  say.classList.add("pb");
  sketch(say);

  let timer = 0;
  let last = "";

  function show(html, { ms = 4200, sound = true } = {}) {
    if (!html) return;
    clearTimeout(timer);
    last = html;
    text.innerHTML = html;
    // restart the pop even if a bubble is already up
    el.classList.remove("talking");
    void say.offsetWidth;
    sketch(say);
    el.classList.add("talking");
    if (sound) play("ui-page", { volume: 0.35, pitch: 1.25 });
    timer = setTimeout(hide, ms);
  }

  function hide() {
    clearTimeout(timer);
    el.classList.remove("talking");
  }

  // a tap on Newton repeats what he said last
  el.querySelector(".coach-face").addEventListener("click", () =>
    el.classList.contains("talking") ? hide() : show(last, { ms: 6000 }),
  );

  return {
    el,
    say: show,
    hide,
    destroy() {
      clearTimeout(timer);
      el.remove();
    },
  };
}

export const pick = (list) =>
  Array.isArray(list) ? list[Math.floor(Math.random() * list.length)] : list;
