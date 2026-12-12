import { getState, setPref } from "./store.js";

const SFX = [
  "ui-hover",
  "ui-click",
  "ui-open",
  "ui-close",
  "ui-tick",
  "ui-page",
  "ui-pencil",
  "cart-roll",
  "brake",
  "box-slide",
  "box-drop",
  "wall-crash",
  "push",
  "block-slide",
  "flight",
  "target-hit",
  "brick-hit",
  "spring-load",
  "spring-release",
  "derail",
  "slowmo",
  "success",
  "fail",
  "star",
  "stamp",
];
// Music is optional: files dropped into public/audio/music/ are picked up, missing ones stay silent.
const MUSIC = ["menu", "level", "results"];
const base = `${import.meta.env.BASE_URL}audio/`;

let ctx = null;
let master = null;
const buffers = new Map();
const loops = new Map();
let rate = 1;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = getState().sound ? 1 : 0;
  master.connect(ctx.destination);
  for (const name of SFX) {
    fetch(`${base}${name}.mp3`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((data) => ctx.decodeAudioData(data))
      .then((buf) => buffers.set(name, buf))
      .catch(() => {});
  }
  return ctx;
}

// Browsers only allow audio after a user gesture.
export function unlock() {
  const c = ensure();
  if (c && c.state === "suspended") c.resume();
  music.resume();
}
addEventListener("pointerdown", unlock, { once: true, capture: true });
addEventListener("keydown", unlock, { once: true, capture: true });

export function play(name, { volume = 1, pitch = 1, pan = 0 } = {}) {
  if (!ctx || !getState().sound) return null;
  const buf = buffers.get(name);
  if (!buf) return null;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = pitch * rate;
  const g = ctx.createGain();
  g.gain.value = volume;
  let node = g;
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    g.connect(p);
    node = p;
  }
  node.connect(master);
  src.connect(g);
  src.start();
  return src;
}

export function loop(name, volume = 0.5) {
  if (!ctx || loops.has(name)) return;
  const buf = buffers.get(name);
  if (!buf) return;
  const src = ctx.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.playbackRate.value = rate;
  const g = ctx.createGain();
  g.gain.value = volume;
  src.connect(g).connect(master);
  src.start();
  loops.set(name, { src, g });
}

export function loopLevel(name, volume, pitch = 1) {
  const l = loops.get(name);
  if (!l || !ctx) return;
  l.g.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
  l.src.playbackRate.setTargetAtTime(pitch * rate, ctx.currentTime, 0.05);
}

export function stopLoop(name) {
  const l = loops.get(name);
  if (!l) return;
  l.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
  l.src.stop(ctx.currentTime + 0.3);
  loops.delete(name);
}

export function stopAllLoops() {
  [...loops.keys()].forEach(stopLoop);
}

// Slow motion bends every sound and the music down.
export function setRate(r) {
  rate = r;
  if (!ctx) return;
  loops.forEach((l) => l.src.playbackRate.setTargetAtTime(r, ctx.currentTime, 0.08));
  music.setRate(r);
}

// Music goes through WebAudio gain nodes: fades stay smooth (iOS ignores audio.volume)
// and a fade-out can never pause a track that has just become current again.
const music = {
  tracks: new Map(),
  current: null,
  get(name) {
    if (!this.tracks.has(name)) {
      const a = new Audio(`${base}music/${name}.mp3`);
      a.loop = true;
      a.preload = name === "menu" ? "auto" : "metadata";
      const track = { name, a, gain: null, timer: 0, missing: false };
      a.addEventListener("error", () => (track.missing = true));
      this.tracks.set(name, track);
    }
    const track = this.tracks.get(name);
    if (!track.gain && ctx) {
      track.gain = ctx.createGain();
      track.gain.gain.value = 0;
      ctx.createMediaElementSource(track.a).connect(track.gain).connect(ctx.destination);
    }
    return track;
  },
  // start buffering a track before it is needed
  warm(name) {
    const { a } = this.get(name);
    if (a.preload !== "auto") {
      a.preload = "auto";
      a.load();
    }
  },
  fade(track, to, ms = 600) {
    clearTimeout(track.timer);
    if (track.gain) {
      const g = track.gain.gain;
      const now = ctx.currentTime;
      g.cancelScheduledValues(now);
      g.setValueAtTime(g.value, now);
      g.linearRampToValueAtTime(to, now + ms / 1000);
    } else {
      track.a.volume = to;
    }
    if (to === 0) {
      track.timer = setTimeout(() => {
        if (this.current !== track) track.a.pause();
      }, ms + 60);
    }
  },
  play(name, { restart = false } = {}) {
    if (!MUSIC.includes(name)) return;
    const next = this.get(name);
    if (this.current && this.current !== next) this.fade(this.current, 0);
    this.current = next;
    if (!getState().music || next.missing) return;
    if (restart) next.a.currentTime = 0;
    clearTimeout(next.timer);
    next.a
      .play()
      .then(() => this.fade(next, 0.45))
      .catch(() => {});
  },
  // the menu asks for its track before the first tap; try again once audio is allowed
  resume() {
    if (this.current) this.play(this.current.name);
  },
  // quieter music while an experiment runs, so the physics sounds stand out
  duck(on) {
    if (this.current && !this.current.a.paused)
      this.fade(this.current, on ? 0.18 : 0.45, 400);
  },
  stop() {
    if (this.current) this.fade(this.current, 0);
    this.current = null;
  },
  setRate(r) {
    this.tracks.forEach(({ a }) => {
      a.playbackRate = Math.max(0.5, r);
      a.preservesPitch = false;
    });
  },
};
export { music };

export function setSound(on) {
  setPref("sound", on);
  if (master) master.gain.value = on ? 1 : 0;
  if (!on) stopAllLoops();
}

export function setMusic(on) {
  setPref("music", on);
  if (!on) music.stop();
}

// Interface sounds on every pencil button.
document.addEventListener(
  "pointerenter",
  (e) => {
    if (e.target instanceof Element && e.target.matches?.("button.pb")) {
      play("ui-hover", { volume: 0.25, pitch: 0.9 + Math.random() * 0.2 });
    }
  },
  true,
);
document.addEventListener(
  "click",
  (e) => {
    const b = e.target instanceof Element && e.target.closest("button");
    if (b && !b.dataset.silent) play("ui-click", { volume: 0.6 });
  },
  true,
);
