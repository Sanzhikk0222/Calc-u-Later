import { createPencil } from "./pencil.js";
import { createFx } from "./fx.js";
import * as sound from "../core/sound.js";

const SLOW = 0.16;

// Runs one level scene: idle preview while the player tunes values, then playback of a
// precomputed simulation with slow motion and camera push-in around the key moment.
export function createStage(canvas, level) {
  const pencil = createPencil(canvas);
  const fx = createFx(pencil);
  let params = null;
  let values = null;
  let run = null;
  let simT = 0;
  let wall = 0;
  let rate = 1;
  let zoom = 1;
  let focus = null;
  let mode = "setup";
  let onEnd = null;
  let nextEvent = 0;
  let raf = 0;
  let last = 0;
  let paused = false;
  let pad = { l: 20, r: 20, t: 20, b: 20 };
  let slowShown = false;
  const listeners = { slow: null };

  function layout(w, h, padding) {
    pad = padding;
    pencil.resize(w, h);
    refit();
  }

  function refit() {
    if (!params) return;
    const b = level.world(params);
    pencil.fit(b.x0, b.x1, b.y0, b.y1, pad);
    base = { cx: pencil.view.cx, cy: pencil.view.cy };
  }
  let base = { cx: 0, cy: 0 };

  function setup(p, v) {
    params = p;
    values = v;
    mode = "setup";
    run = null;
    fx.clear();
    zoom = 1;
    focus = null;
    rate = 1;
    sound.setRate(1);
    refit();
  }

  function launch(done) {
    run = level.sim(params);
    simT = 0;
    nextEvent = 0;
    mode = "run";
    onEnd = done;
    slowShown = false;
    fx.clear();
    level.onStart?.(run, sound);
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (paused) return;
    wall += dt;
    update(dt);
    draw();
  }

  function update(dt) {
    if (mode === "run" || mode === "end") {
      const bad = run.outcome !== "success";
      const nearKey = bad && simT > run.keyTime - 0.3 && simT < run.keyTime + 0.7;
      const target = nearKey ? SLOW : 1;
      rate += (target - rate) * Math.min(1, dt * (target < rate ? 10 : 3));
      if (nearKey && !slowShown) {
        slowShown = true;
        sound.play("slowmo", { volume: 0.7 });
        listeners.slow?.(true);
      }
      if (!nearKey && slowShown && simT > run.keyTime + 0.7) listeners.slow?.(false);
      sound.setRate(Math.max(0.5, rate));
      const sdt = dt * rate;
      simT = Math.min(run.end, simT + sdt);
      while (nextEvent < run.events.length && run.events[nextEvent].t <= simT) {
        level.onEvent(run.events[nextEvent], run, fx, sound, params);
        nextEvent++;
      }
      fx.step(sdt, (x) => level.floorAt?.(params, x) ?? 0);
      const st = run.at(simT);
      const f = level.focus?.(params, st, run);
      const wantZoom = nearKey && f ? 1.4 : 1;
      zoom += (wantZoom - zoom) * Math.min(1, dt * 4);
      if (f) focus = f;
      if (mode === "run" && simT >= run.end) {
        mode = "end";
        level.onStop?.(sound);
        setTimeout(() => onEnd?.(run), 350);
      }
    } else {
      zoom += (1 - zoom) * Math.min(1, dt * 4);
    }
  }

  function draw() {
    pencil.begin(wall);
    const v = pencil.view;
    v.zoom = zoom;
    const k = (zoom - 1) / 0.4;
    v.cx = base.cx + (focus ? (focus.x - base.cx) * k : 0);
    v.cy = base.cy + (focus ? (focus.y - base.cy) * k * 0.6 : 0);
    const st = run ? run.at(simT) : null;
    const shake = st?.shake ?? 0;
    v.shakeX = shake ? (Math.random() - 0.5) * 14 * shake : 0;
    v.shakeY = shake ? (Math.random() - 0.5) * 10 * shake : 0;
    if (!params) return;
    level.drawStatic(pencil, params, st, run);
    if (mode === "setup") level.drawIdle(pencil, params, values, wall);
    else level.drawFrame(pencil, params, st, run, simT, fx);
    fx.draw();
    pencil.vignette(Math.max(0, (1 - rate) / (1 - SLOW)));
  }

  function start() {
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function setPaused(p) {
    paused = p;
    if (!p) last = 0;
  }

  function replay(done) {
    if (!run) return;
    simT = 0;
    nextEvent = 0;
    mode = "run";
    onEnd = done;
    slowShown = false;
    fx.clear();
    level.onStart?.(run, sound);
  }

  function destroy() {
    cancelAnimationFrame(raf);
    sound.stopAllLoops();
    sound.setRate(1);
  }

  return {
    layout,
    setup,
    launch,
    replay,
    start,
    destroy,
    setPaused,
    onSlow: (fn) => (listeners.slow = fn),
    get mode() {
      return mode;
    },
    get run() {
      return run;
    },
    pencil,
  };
}
