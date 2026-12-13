import { sketchAll } from "./sketch.js";
import { play } from "../core/sound.js";

const overlay = () => document.getElementById("overlay");
// Move focus into a window only for keyboard players, so taps don't leave a focus frame.
let keyboardUser = false;
addEventListener("keydown", (e) =>
  e.key === "Tab" || e.key === "Enter" ? (keyboardUser = true) : null,
);
addEventListener("pointerdown", () => (keyboardUser = false));
const stack = [];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
export const wait = (ms) => new Promise((r) => setTimeout(r, reduce.matches ? 0 : ms));

// Opens a sticky-note window over a blurred backdrop. Returns { el, close }.
export function openModal(html, { className = "", onClose, dismissible = true } = {}) {
  const wrap = document.createElement("div");
  wrap.className = "modal";
  wrap.innerHTML = `<div class="veil"></div><div class="modal-box ${className}" role="dialog" aria-modal="true">${html}</div>`;
  overlay().append(wrap);
  document.body.classList.add("modal-open");
  const box = wrap.querySelector(".modal-box");
  sketchAll(box);
  play("ui-open", { volume: 0.7 });
  const prevFocus = document.activeElement;
  if (keyboardUser)
    requestAnimationFrame(() =>
      box.querySelector("button")?.focus({ preventScroll: true }),
    );

  let closing = false;
  async function close(result) {
    if (closing) return;
    closing = true;
    play("ui-close", { volume: 0.6 });
    wrap.classList.add("out");
    const i = stack.indexOf(api);
    if (i >= 0) stack.splice(i, 1);
    await wait(320);
    wrap.remove();
    if (!stack.length) document.body.classList.remove("modal-open");
    prevFocus?.focus?.({ preventScroll: true });
    onClose?.(result);
  }
  if (dismissible) {
    wrap.querySelector(".veil").addEventListener("click", () => close());
    box
      .querySelectorAll("[data-close]")
      .forEach((b) => b.addEventListener("click", () => close()));
  }
  const api = { el: box, wrap, close, dismissible };
  stack.push(api);
  return api;
}

export const topModal = () => stack[stack.length - 1];
export const hasModal = () => stack.length > 0;

addEventListener(
  "keydown",
  (e) => {
    const top = topModal();
    if (e.key === "Escape" && top?.dismissible) {
      e.stopImmediatePropagation();
      top.close();
    }
  },
  true,
);

// Menu buttons dissolve one by one like pencil being erased.
export async function evaporate(elements) {
  elements.forEach((el, i) => {
    el.style.animationDelay = `${i * 45}ms`;
    el.classList.add("evaporate");
  });
  await wait(260 + elements.length * 45);
}

export function condense(elements) {
  elements.forEach((el, i) => {
    el.classList.remove("evaporate");
    el.style.animationDelay = `${i * 40}ms`;
    el.classList.add("condense");
    el.addEventListener("animationend", () => el.classList.remove("condense"), {
      once: true,
    });
  });
}
