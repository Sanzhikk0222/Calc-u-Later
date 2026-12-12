import { wait } from "./ui/modal.js";

const screens = {
  menu: () => import("./screens/menu.js"),
  game: () => import("./screens/game.js"),
};

let current = null;
let busy = false;

export async function go(name, props = {}) {
  if (busy) return;
  busy = true;
  const root = document.getElementById("app");
  const mod = await screens[name]();
  // close any windows left open
  document.querySelectorAll("#overlay .modal").forEach((m) => m.remove());
  if (current) {
    current.el.classList.add("leaving");
    await wait(260);
    current.destroy?.();
    current.el.remove();
  }
  current = mod.mount(root, { go, ...props });
  busy = false;
  if (name === "menu" && props.openLevels) {
    current.el.querySelector('[data-act="play"]')?.click();
  }
}
