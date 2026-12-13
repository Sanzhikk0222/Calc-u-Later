import { t, setLang, getLang, onLang } from "../core/i18n.js";
import { getState, setPref, getRun, AGES, LANGS } from "../core/store.js";
import { setSound, setMusic, music, play } from "../core/sound.js";
import { sketchAll, ringSvg, checkboxSvg } from "../ui/sketch.js";
import { icons } from "../ui/icons.js";
import { evaporate, condense, hasModal } from "../ui/modal.js";
import { openChapters, openChapter } from "../modals/chapters.js";
import { openLaws } from "../modals/laws.js";
import { openControls } from "../modals/controls.js";
import { openDevice } from "../modals/device.js";
import { createNewtonScene } from "../ui/newtonScene.js";
import { playIntro } from "../ui/intro.js";

const base = import.meta.env.BASE_URL;

export function mount(root, { go, intro = false }) {
  const el = document.createElement("div");
  el.className = "screen menu";
  el.innerHTML = `
    <div class="menu-stage">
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
        <div class="set-row">
          <button class="pb small" data-act="device" data-r="8"></button>
          <button class="pb small" data-act="intro" data-r="8"></button>
        </div>
      </div>
      <div class="sticky mint prog-note"><span class="hand" data-t="menu.progress"></span><span class="laws-done"></span></div>
    </div>`;
  root.append(el);

  const scene = createNewtonScene(base, t("tagline"));
  el.querySelector(".menu-stage").prepend(scene.el);
  const note = el.querySelector(".menu-note");
  const items = () => [...note.querySelectorAll(".mbtn, .ages, .note-head")];

  function renderText() {
    el.querySelectorAll("[data-t]").forEach((n) => (n.textContent = t(n.dataset.t)));
    scene.setText(t("tagline"), t("menu.sameForce"));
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
    el.querySelector('[data-act="intro"]').innerHTML =
      `${icons.play}<span>${t("intro.replay")}</span>`;
    const done = el.querySelector(".laws-done");
    done.replaceChildren();
    ["I", "II", "III"].forEach((n, i) => {
      const span = document.createElement("span");
      span.className = "law-chk";
      // a chapter is ticked once both of its levels are passed
      const chapterDone = [2 * i + 1, 2 * i + 2].every((lv) => getRun(s.age, lv).done);
      span.append(checkboxSvg(chapterDone));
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
    play: () => openFromMenu((back) => openChapters({ go, onClose: back })),
    laws: () => openFromMenu((back) => openLaws({ onClose: back })),
    controls: () => openFromMenu((back) => openControls({ onClose: back })),
    sound: () => (setSound(!getState().sound), renderText()),
    music: () => {
      setMusic(!getState().music);
      if (getState().music) music.play("menu");
      renderText();
    },
    device: () => openDevice({ onClose: renderText }),
    intro: () => runIntro(false),
  };

  // the opening scene plays over the menu's own stage; the stickies wait underneath
  let introOn = false;
  async function runIntro(waitForTap) {
    if (introOn || hasModal()) return;
    introOn = true;
    el.classList.add("intro-on");
    const { finished } = playIntro({
      stage: el.querySelector(".menu-stage"),
      base,
      waitForTap,
    });
    await finished;
    setPref("introSeen", true);
    el.classList.remove("intro-on");
    introOn = false;
    music.play("menu");
    if (!getState().device)
      setTimeout(() => openDevice({ first: true, onClose: renderText }), 900);
  }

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
    if (introOn || hasModal() || e.repeat) return;
    if (e.key === "Enter") actions.play();
    else if (e.key.toLowerCase() === "l") actions.laws();
    else if (e.key.toLowerCase() === "k") actions.controls();
  };
  addEventListener("keydown", onKey);
  const offLang = onLang(renderText);

  renderText();
  if (!intro) music.play("menu");
  setTimeout(() => music.warm("level"), 4000);
  if (intro) runIntro(true);
  else if (!getState().device)
    setTimeout(() => openDevice({ first: true, onClose: renderText }), 400);

  return {
    el,
    openChapter: (c) => openFromMenu((back) => openChapter(c, { go, onClose: back })),
    destroy() {
      removeEventListener("keydown", onKey);
      offLang();
      scene.destroy();
    },
  };
}
