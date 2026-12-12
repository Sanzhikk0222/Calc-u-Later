import { getState } from "./store.js";

export function guessDevice() {
  const coarse = matchMedia("(pointer: coarse)").matches;
  const short = Math.min(innerWidth, innerHeight);
  if (!coarse) return "desktop";
  return short < 600 ? "phone" : "tablet";
}

export const currentDevice = () => getState().device || guessDevice();

export function applyDevice(device = currentDevice()) {
  const root = document.documentElement;
  root.dataset.device = device;
  root.dataset.orient = innerWidth >= innerHeight ? "land" : "port";
}

let timer = 0;
addEventListener("resize", () => {
  clearTimeout(timer);
  timer = setTimeout(() => applyDevice(), 120);
});

// On phones go fullscreen and hold landscape where the browser allows it.
// Must run inside a tap handler; iOS Safari ignores both, the rotate hint covers it.
export function goImmersive() {
  if (currentDevice() !== "phone" || document.fullscreenElement) return;
  const root = document.documentElement;
  const req = root.requestFullscreen || root.webkitRequestFullscreen;
  if (!req) return;
  Promise.resolve(req.call(root, { navigationUI: "hide" }))
    .then(() => screen.orientation?.lock?.("landscape"))
    .catch(() => {});
}

export function buzz(pattern) {
  if (currentDevice() === "desktop" || !getState().sound) return;
  navigator.vibrate?.(pattern);
}
