import { t, setLang, getLang, onLang } from "../core/i18n.js";
import { getState, setPref, getRun, AGES, LANGS } from "../core/store.js";
import { setSound, setMusic, music, play } from "../core/sound.js";
import { sketchAll, ringSvg, checkboxSvg } from "../ui/sketch.js";
import { icons } from "../ui/icons.js";
import { evaporate, condense, hasModal } from "../ui/modal.js";
import { openLevels } from "../modals/levels.js";
import { openLaws } from "../modals/laws.js";
import { openControls } from "../modals/controls.js";
import { openDevice } from "../modals/device.js";
import { preloaded } from "../core/preload.js";

const base = import.meta.env.BASE_URL;

export function mount(root, { go }) {
  const el = document.createElement("div");
  el.className = "screen menu";
  el.innerHTML = `
    <div class="menu-stage">
      <video class="menu-video" muted loop playsinline autoplay preload="auto" poster="${base}video/menu-poster.jpg" aria-hidden="true" tabindex="-1" disablepictureinpicture>
        <source src="${base}video/menu-loop.webm" type="video/webm" />
        <source src="${base}video/menu-loop.mp4" type="video/mp4" />
      </video>
      <div class="menu-film" aria-hidden="true"><span class="menu-tag hand" data-t="tagline"></span></div>
      <h1 class="sr-only">Calc-u-Later</h1>
      <div class="sticky curl menu-note">
        <div class="tape"></div>
        <div class="note-head hand" data-t="menu.note"></div>
        <button class="pb mbtn play" data-r="14" data-act="play">${icons.play}<span class="marker" data-t="menu.play"></span><span class="kbd">Enter ↵</span></button>
        <button class="pb mbtn" data-act="laws">${icons.book}<span data-t="menu.laws"></span><span class="kbd">L</span></button>
        <button class="pb mbtn" data-act="controls">${icons.keys}<span data-t="menu.controls"></span><span class="kbd">K</span></button>
        <div class="ages" role="radiogroup"></div>
      </div>
      <div class="sticky pink set-note">
        <div class="hand" data-t="menu.settings"></div>
        <div class="set-row langs"></div>
        <div class="set-row">
          <button class="pb small" data-act="sound" data-r="8"></button>
          <button class="pb small" data-act="music" data-r="8"></button>
        </div>
        <button class="pb small" data-act="device" data-r="8"></button>
      </div>
      <div class="sticky mint prog-note"><span class="hand" data-t="menu.progress"></span><span class="laws-done"></span></div>
    </div>`;
  root.append(el);

  const video = el.querySelector("video");
  if (preloaded("video")) {
    video.poster = preloaded("poster") || video.poster;
    video.src = preloaded("video");
  }
  video.play?.().catch(() => {});
  const note = el.querySelector(".menu-note");
  const items = () => [...note.querySelectorAll(".mbtn, .ages, .note-head")];

  function renderText() {
    el.querySelectorAll("[data-t]").forEach((n) => (n.textContent = t(n.dataset.t)));
    const s = getState();
    const ages = el.querySelector(".ages");
    ages.innerHTML = AGES.map(
      (a) =>
        `<button class="pb age" role="radio" data-age="${a}" aria-checked="${a === s.age}" data-r="10">${t(`ages.${a}`)}</button>`,
    ).join("");
    ages.querySelector(`[data-age="${s.age}"]`).append(ringSvg());
    el.querySelector(".langs").innerHTML = LANGS.map(
      (l) =>
        `<button class="pb small lang" data-lang="${l}" aria-pressed="${l === getLang()}" data-r="8">${l.toUpperCase()}</button>`,
    ).join("");
    el.querySelector('[data-act="sound"]').innerHTML =
      `${s.sound ? icons.sound : icons.mute}<span>${t("menu.sound")}: ${t(s.sound ? "menu.on" : "menu.off")}</span>`;
    el.querySelector('[data-act="music"]').innerHTML =
      `<span>♪ ${t("menu.music")}: ${t(s.music ? "menu.on" : "menu.off")}</span>`;
    el.querySelector('[data-act="device"]').innerHTML =
      `${icons[s.device || "desktop"]}<span>${t("menu.device")}: ${t(`device.${s.device || "desktop"}`)}</span>`;
    const done = el.querySelector(".laws-done");
    done.replaceChildren();
    ["I", "II", "III"].forEach((n, i) => {
      const span = document.createElement("span");
      span.className = "law-chk";
      span.append(checkboxSvg(getRun(s.age, i + 1).done));
      span.insertAdjacentHTML(
        "beforeend",
        `<b class="hand">${n}</b>${t("menu.lawShort")[i]}`,
      );
      done.append(span);
    });
    sketchAll(el);
  }

  async function openFromMenu(open) {
    if (hasModal()) return;
    const list = items();
    await evaporate(list);
    open(() => condense(list));
  }

  const actions = {
    play: () => openFromMenu((back) => openLevels({ go, onClose: back })),
    laws: () => openFromMenu((back) => openLaws({ onClose: back })),
    controls: () => openFromMenu((back) => openControls({ onClose: back })),
    sound: () => (setSound(!getState().sound), renderText()),
    music: () => {
      setMusic(!getState().music);
      if (getState().music) music.play("menu");
      renderText();
    },
    device: () => openDevice({ onClose: renderText }),
  };

  el.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.act) actions[b.dataset.act]();
    if (b.dataset.lang) {
      play("ui-page", { volume: 0.7 });
      setLang(b.dataset.lang);
    }
    if (b.dataset.age) {
      play("ui-pencil", { volume: 0.6 });
      setPref("age", b.dataset.age);
      renderText();
    }
  });

  const onKey = (e) => {
    if (hasModal() || e.repeat) return;
    if (e.key === "Enter") actions.play();
    else if (e.key.toLowerCase() === "l") actions.laws();
    else if (e.key.toLowerCase() === "k") actions.controls();
  };
  addEventListener("keydown", onKey);
  const offLang = onLang(renderText);

  renderText();
  music.play("menu");
  if (!getState().device)
    setTimeout(() => openDevice({ first: true, onClose: renderText }), 400);

  return {
    el,
    destroy() {
      removeEventListener("keydown", onKey);
      offLang();
      video.pause();
    },
  };
}
