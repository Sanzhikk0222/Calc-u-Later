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

document.documentElement.lang = getState().lang;
applyDevice();
document.fonts?.ready.finally(() => go("menu"));
