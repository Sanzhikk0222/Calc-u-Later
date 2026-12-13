import "@fontsource/neucha/400.css";
import "@fontsource/pangolin/400.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";
import "@fontsource/golos-text/500.css";
import "@fontsource/golos-text/600.css";
import "./styles/base.css";
import "./styles/sticky.css";
import "./styles/menu.css";
import "./styles/modal.css";
import "./styles/game.css";
import { applyDevice } from "./core/device.js";
import { getState, setPref } from "./core/store.js";
import { go } from "./app.js";
import { preloadMenu } from "./core/preload.js";

if (import.meta.env.DEV) {
  const q = new URLSearchParams(location.search);
  if (q.get("age")) setPref("age", q.get("age"));
  if (q.get("lang")) setPref("lang", q.get("lang"));
}
document.documentElement.lang = getState().lang;
applyDevice();
const boot = document.getElementById("boot");
const bar = boot?.querySelector("i");
// canvas text needs the fonts in place before the first frame, Kazakh letters included
const fonts = document.fonts
  ? Promise.all([
      document.fonts.load('700 20px "Caveat"', "Аәғқңөұүһі"),
      document.fonts.load('400 20px "Neucha"', "Аа"),
    ])
      .catch(() => {})
      .then(() => document.fonts.ready)
  : Promise.resolve();
const media = preloadMenu((k) => bar && (bar.style.transform = `scaleX(${k})`));

// dev shortcut: ?level=3&age=kids opens a level straight away
const dev = import.meta.env.DEV ? new URLSearchParams(location.search) : null;

Promise.all([fonts, media]).finally(() => {
  if (dev?.get("level")) go("game", { level: Number(dev.get("level")) });
  else {
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    go("menu", { intro: !getState().introSeen && !calm });
  }
  // let the menu paint once under the loader, then lift it
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      boot?.classList.add("gone");
      setTimeout(() => boot?.remove(), 700);
    }),
  );
});
