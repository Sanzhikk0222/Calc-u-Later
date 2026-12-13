const KEY = "calc-u-later:v2";
const LANGS = ["ru", "kk", "en"];
const AGES = ["kids", "teens", "adults"];
const DEVICES = ["desktop", "tablet", "phone"];

const defaults = () => ({
  lang: "ru",
  age: "teens",
  device: null,
  sound: true,
  music: true,
  // the intro plays by itself only once
  introSeen: false,
  // runs[age][level] = { attempts, time, stars, done }, levels 1..6 (chapter = ceil(level/2))
  runs: {},
  runsVersion: 2,
});

function sanitize(raw) {
  const d = defaults();
  if (!raw || typeof raw !== "object") return d;
  if (LANGS.includes(raw.lang)) d.lang = raw.lang;
  if (AGES.includes(raw.age)) d.age = raw.age;
  if (DEVICES.includes(raw.device)) d.device = raw.device;
  if (typeof raw.sound === "boolean") d.sound = raw.sound;
  if (typeof raw.music === "boolean") d.music = raw.music;
  if (typeof raw.introSeen === "boolean") d.introSeen = raw.introSeen;
  // progress from the three-level version doesn't map onto the chapters
  if (raw.runs && typeof raw.runs === "object" && raw.runsVersion === 2) {
    for (const age of AGES) {
      const src = raw.runs[age];
      if (!src || typeof src !== "object") continue;
      d.runs[age] = {};
      for (const lv of ["1", "2", "3", "4", "5", "6"]) {
        const r = src[lv];
        if (!r || typeof r !== "object") continue;
        const n = (x, max) => (Number.isFinite(x) && x >= 0 && x <= max ? x : 0);
        d.runs[age][lv] = {
          attempts: Math.round(n(r.attempts, 9999)),
          time: n(r.time, 360000),
          stars: Math.round(n(r.stars, 3)),
          done: r.done === true,
          missed: r.missed === true,
        };
      }
    }
  }
  return d;
}

let state = load();
const listeners = new Set();

function load() {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY)));
  } catch {
    return defaults();
  }
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // storage can be full or blocked; the game still works for this session
  }
}

export const getState = () => state;

export function setPref(key, value) {
  state = { ...state, [key]: value };
  save();
  listeners.forEach((fn) => fn(key, value));
}

export const onChange = (fn) => (listeners.add(fn), () => listeners.delete(fn));

export function getRun(age, level) {
  return (
    state.runs[age]?.[level] ?? {
      attempts: 0,
      time: 0,
      stars: 0,
      done: false,
      missed: false,
    }
  );
}

export function recordAttempt(age, level, { success, seconds }) {
  const prev = getRun(age, level);
  const attempts = prev.attempts + 1;
  const time = prev.time + seconds;
  let stars = prev.stars;
  if (success) {
    const earned = attempts <= 2 ? 3 : attempts <= 4 ? 2 : 1;
    stars = Math.max(stars, earned);
  }
  const run = {
    attempts,
    time,
    stars,
    done: prev.done || success,
    missed: prev.missed || !success,
  };
  state = {
    ...state,
    runs: { ...state.runs, [age]: { ...state.runs[age], [level]: run } },
  };
  save();
  return run;
}

export function resetRuns(age) {
  state = { ...state, runs: { ...state.runs, [age]: {} } };
  save();
}

export { LANGS, AGES, DEVICES };
