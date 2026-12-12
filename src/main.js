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
import { getState } from "./core/store.js";
import { go } from "./app.js";
import { preloadMenu } from "./core/preload.js";

document.documentElement.lang = getState().lang;
applyDevice();
const boot = document.getElementById("boot");
const bar = boot?.querySelector("i");
const fonts = document.fonts ? document.fonts.ready : Promise.resolve();
const media = preloadMenu((k) => bar && (bar.style.transform = `scaleX(${k})`));

Promise.all([fonts, media]).finally(() => {
  go("menu");
  // let the menu paint once under the loader, then lift it
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      boot?.classList.add("gone");
      setTimeout(() => boot?.remove(), 700);
    }),
  );
});
