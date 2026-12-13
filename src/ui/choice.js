import { sketch, ringSvg } from "./sketch.js";
import { play } from "../core/sound.js";

// A row of pencil buttons where one option is circled (surface, projectile...).
// Same interface as the slider so the game screen treats them alike.
export function createChoice(ctl, label, optionText, value, onInput) {
  const el = document.createElement("div");
  el.className = "ctl choice";
  el.innerHTML = `<div class="ctl-body"><span class="ctl-head"><span class="ctl-name"></span></span>
    <div class="chips" role="radiogroup">${ctl.options
      .map(
        (o, i) =>
          `<button class="pb chip" role="radio" data-r="10" data-i="${i}">${optionText(o)}</button>`,
      )
      .join("")}</div></div>`;
  const chips = [...el.querySelectorAll(".chip")];
  chips.forEach(sketch);
  let current = value;

  function render() {
    chips.forEach((c, i) => {
      const on = ctl.options[i].value === current;
      c.setAttribute("aria-checked", on);
      c.classList.toggle("on", on);
      c.querySelector(".ring")?.remove();
      if (on) c.append(ringSvg());
    });
  }

  function set(v, silent = false) {
    if (v === current) return;
    current = v;
    render();
    if (!silent) {
      play("ui-pencil", { volume: 0.55 });
      onInput(current);
    }
  }

  el.addEventListener("click", (e) => {
    const c = e.target.closest(".chip");
    if (c) set(ctl.options[Number(c.dataset.i)].value);
  });

  const setLabel = (text) => (el.querySelector(".ctl-name").textContent = text);
  setLabel(label);
  render();
  return {
    el,
    set,
    step(dir) {
      const i = ctl.options.findIndex((o) => o.value === current);
      const next = ctl.options[(i + dir + ctl.options.length) % ctl.options.length];
      set(next.value);
    },
    get value() {
      return current;
    },
    setLabel,
    setOptions(text) {
      chips.forEach((c, i) => {
        const ring = c.querySelector(".ring");
        c.textContent = text(ctl.options[i]);
        if (ring) c.append(ring);
        sketch(c);
      });
    },
    disable: (d) => el.classList.toggle("disabled", d),
  };
}
