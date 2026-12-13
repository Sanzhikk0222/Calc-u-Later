import ru from "../i18n/ru.js";
import kk from "../i18n/kk.js";
import en from "../i18n/en.js";
import { getState, setPref, LANGS } from "./store.js";

const dicts = { ru, kk, en };
const listeners = new Set();

export const getLang = () => getState().lang;

function lookup(dict, key) {
  return key.split(".").reduce((o, k) => (o == null ? o : o[k]), dict);
}

// Each level brings its own texts; they live under lv.<id> in every language.
export function addLevelTexts(id, text) {
  for (const lang of Object.keys(dicts)) {
    dicts[lang].lv ??= {};
    dicts[lang].lv[id] = text[lang] ?? text.ru;
  }
}

// Shorthand for one level's keys: const L = levelT("1-1"); L("task").
export const levelT = (id) => (key, vars) => t(`lv.${id}.${key}`, vars);

// t("a.b", { x: 1 }) with {x} placeholders; falls back to Russian.
export function t(key, vars) {
  let s = lookup(dicts[getLang()], key) ?? lookup(dicts.ru, key) ?? key;
  if (typeof s === "string" && vars) {
    s = s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? vars[k] : `{${k}}`));
  }
  return s;
}

export function setLang(lang) {
  if (!LANGS.includes(lang)) return;
  setPref("lang", lang);
  document.documentElement.lang = lang;
  listeners.forEach((fn) => fn(lang));
}

export const onLang = (fn) => (listeners.add(fn), () => listeners.delete(fn));

// Decimal comma for ru/kk.
export function fmt(x, digits = 1) {
  if (!Number.isFinite(x)) return "∞";
  const s = x.toFixed(digits);
  return getLang() === "en" ? s : s.replace(".", ",");
}

export function unit(u) {
  return t(`units.${u}`);
}
