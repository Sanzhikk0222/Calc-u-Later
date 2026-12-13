import { sketch } from "./sketch.js";
import { icons } from "./icons.js";
import { play } from "../core/sound.js";
import { fmt } from "../core/i18n.js";

// Pencil slider with − / + buttons. Calls onInput(value) on every step.
export function createSlider(ctl, label, unitText, value, onInput) {
  // `show` scales the label only, e.g. meters stored, centimeters shown
  const show = ctl.show ?? 1;
  const shownStep = ctl.step * show;
  const digits = shownStep < 1 - 1e-9 ? (shownStep < 0.1 - 1e-9 ? 2 : 1) : 0;
  const el = document.createElement("div");
  el.className = "ctl";
  el.innerHTML = `
    <button class="pb pm" data-r="20" data-act="dec" aria-label="−">${icons.minus}</button>
    <label class="ctl-body">
      <span class="ctl-head"><span class="ctl-name"></span><b class="num ctl-val"></b></span>
      <span class="track"><span class="fill"></span><span class="knob pb" data-r="6"></span>
      <input type="range" min="${ctl.min}" max="${ctl.max}" step="${ctl.step}" /></span>
    </label>
    <button class="pb pm" data-r="20" data-act="inc" aria-label="+">${icons.plus}</button>`;
  const input = el.querySelector("input");
  const fill = el.querySelector(".fill");
  const knob = el.querySelector(".knob");
  const val = el.querySelector(".ctl-val");
  el.querySelectorAll(".pb").forEach(sketch);
  let current = value;

  const render = () => {
    const k = (current - ctl.min) / (ctl.max - ctl.min);
    fill.style.width = `${k * 100}%`;
    knob.style.left = `${k * 100}%`;
    val.textContent = `${fmt(current * show, digits)} ${unitText}`;
    input.value = current;
  };

  function set(v, silent = false) {
    const snapped = Math.round((v - ctl.min) / ctl.step) * ctl.step + ctl.min;
    const next = Math.min(ctl.max, Math.max(ctl.min, Number(snapped.toFixed(4))));
    if (next === current) return;
    current = next;
    render();
    if (!silent) {
      play("ui-tick", {
        volume: 0.35,
        pitch: 0.8 + ((current - ctl.min) / (ctl.max - ctl.min)) * 0.6,
      });
      onInput(current);
    }
  }

  input.addEventListener("input", () => set(Number(input.value)));

  // Drag anywhere on the track, not only on the tiny native thumb (matters on phones).
  const track = el.querySelector(".track");
  const fromPointer = (e) => {
    const r = track.getBoundingClientRect();
    const k = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    set(ctl.min + k * (ctl.max - ctl.min));
  };
  track.addEventListener("pointerdown", (e) => {
    if (el.classList.contains("disabled")) return;
    e.preventDefault();
    track.setPointerCapture(e.pointerId);
    track.classList.add("grab");
    fromPointer(e);
  });
  track.addEventListener("pointermove", (e) => {
    if (track.hasPointerCapture(e.pointerId)) fromPointer(e);
  });
  const release = () => track.classList.remove("grab");
  track.addEventListener("pointerup", release);
  track.addEventListener("pointercancel", release);
  el.addEventListener("contextmenu", (e) => e.preventDefault());
  el.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (act) set(current + (act === "inc" ? ctl.step : -ctl.step));
  });
  let hold = 0;
  el.querySelectorAll(".pm").forEach((b) => {
    b.addEventListener("pointerdown", () => {
      const dir = b.dataset.act === "inc" ? 1 : -1;
      clearInterval(hold);
      const t0 = setTimeout(
        () => (hold = setInterval(() => set(current + dir * ctl.step), 70)),
        380,
      );
      const stop = () => (clearTimeout(t0), clearInterval(hold));
      addEventListener("pointerup", stop, { once: true });
      addEventListener("pointercancel", stop, { once: true });
    });
  });

  const setLabel = (text) => (el.querySelector(".ctl-name").textContent = text);
  setLabel(label);
  render();
  return {
    el,
    set,
    step: (dir, big) => set(current + dir * ctl.step * (big ? 10 : 1)),
    get value() {
      return current;
    },
    setLabel,
    setUnit: (u) => ((unitText = u), render()),
    disable: (d) => el.classList.toggle("disabled", d),
  };
}
