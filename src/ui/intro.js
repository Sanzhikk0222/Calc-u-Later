import { sketch } from "./sketch.js";
import { t } from "../core/i18n.js";
import { getState } from "../core/store.js";
import { unlock, music } from "../core/sound.js";

const base = import.meta.env.BASE_URL;
const FADE = 650;

// The opening film. On the very first launch it waits for a tap, so the browser lets it
// play with sound. Ends (or is skipped) with a fade to dark, then the menu comes up.
export function playIntro({ waitForTap = false } = {}) {
  const s = getState();
  const root = document.createElement("div");
  root.className = "intro";
  root.innerHTML = `
    <video class="intro-film" playsinline preload="auto" poster="${base}video/intro.jpg"
      src="${base}video/intro.mp4"></video>
    ${waitForTap ? `<button class="intro-tap" type="button"><span class="intro-play"></span><span class="hand">${t("intro.tap")}</span></button>` : ""}
    <button class="pb intro-skip" data-r="12" type="button">${t("intro.skip")} ▸</button>
    <div class="intro-dim"></div>`;
  document.body.append(root);
  sketch(root.querySelector(".intro-skip"));
  const film = root.querySelector("video");
  film.muted = !s.sound && !s.music;
  music.stop();

  let done = false;
  let finish;
  const finished = new Promise((r) => (finish = r));

  function start() {
    unlock();
    root.querySelector(".intro-tap")?.remove();
    root.classList.add("playing");
    film.play().catch(() => {
      // autoplay with sound refused: play silently rather than not at all
      film.muted = true;
      film.play().catch(end);
    });
  }

  function end() {
    if (done) return;
    done = true;
    removeEventListener("keydown", onKey, true);
    root.classList.add("dark");
    setTimeout(() => {
      film.pause();
      finish();
      // the menu is ready underneath: lift the dark veil off it
      root.classList.add("lift");
      setTimeout(() => root.remove(), 900);
    }, FADE);
  }

  function onKey(e) {
    if (["Escape", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.key === "Escape" || root.classList.contains("playing")) end();
      else start();
    }
  }

  addEventListener("keydown", onKey, true);
  film.addEventListener("ended", end);
  film.addEventListener("error", end);
  root.querySelector(".intro-tap")?.addEventListener("click", start);
  root.querySelector(".intro-skip").addEventListener("click", end);
  if (!waitForTap) start();
  return { finished, skip: end };
}
