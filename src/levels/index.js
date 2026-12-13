import { addLevelTexts } from "../core/i18n.js";
import tablecloth from "./tablecloth.js";
import braking from "./braking.js";
import mystery from "./mystery.js";
import catapult from "./catapult.js";
import rocket from "./rocket.js";
import boat from "./boat.js";

/*
  A level is one file with everything it needs:

  id, text: { ru, kk, en }         texts, read with levelT(id): title, task, card, params.*, opts.*,
                                   book.*, report.<outcome>.{title, why}, hint.*
  profiles: { kids, teens, adults } -> { fixed, controls }
      slider control: { key, unit, min, max, step, initial }
      choice control: { key, options: [{ value, label }], initial }   (label -> opts.<label>)
  params?(fixed, values)           physics parameters for a run (default: merged objects)
  sim(p)                           timeline from physics/core.js with outcome, keyTime,
                                   optional freezeAt (time of the stop-frame with forces)
  world(p)                         { x0, x1, y0, y1, keep? } in meters, y up
  drawStatic(pen, p, st, run)      ground, scenery, target
  drawIdle(pen, p, values, time, pred, display)    before launch; pred = sim(p) for the dashed forecast
  drawFrame(pen, p, st, run, simT, fx, frozen)     playback
  forces?(pen, p, st)              vectors for the stop-frame
  onStart?, onStop?, onEvent?(ev, run, fx, sound, p), focus?(p, st, run), floorAt?(p, x)
  graph(p, pred, run, simT)        { x, y, xMax, yMin, yMax, series: [{ pts, color, dash, label }] }
  book(p, display)                 { formula, rows: [[label, value, cls]], note }
  report(p, run)                   { title, why, rows, bar?, tip }
  hint(p, run)                     kids' helper after the first miss: { title, text, tips, targets }
*/
export const LEVELS = [tablecloth, braking, mystery, catapult, rocket, boat];
LEVELS.forEach((lv, i) => {
  lv.n = i + 1;
  lv.chapter = Math.floor(i / 2) + 1;
  lv.index = (i % 2) + 1;
  addLevelTexts(lv.id, lv.text);
});

export const CHAPTERS = [1, 2, 3].map((c) => LEVELS.filter((lv) => lv.chapter === c));
export const ROMAN = ["I", "II", "III"];
export const level = (n) => LEVELS[n - 1];

export function initialValues(lv, age) {
  const out = {};
  for (const c of lv.profiles[age].controls) out[c.key] = c.initial;
  return out;
}

export function buildParams(lv, age, values) {
  const pr = lv.profiles[age];
  return lv.params ? lv.params(pr.fixed, values, age) : { ...pr.fixed, ...values };
}

export const DISPLAY = { kids: "words", teens: "numbers", adults: "full" };
