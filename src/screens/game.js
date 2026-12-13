import { t, unit, onLang } from "../core/i18n.js";
import { getState, getRun, recordAttempt } from "../core/store.js";
import { music, play, setSound } from "../core/sound.js";
import { buzz } from "../core/device.js";
import { createStage } from "../render/stage.js";
import { createSlider } from "../ui/slider.js";
import { createChoice } from "../ui/choice.js";
import { createGraph } from "../ui/graph.js";
import { openHelper } from "../ui/helper.js";
import { createCoach, pick } from "../ui/coach.js";
import { openChapterDone } from "../modals/chapterDone.js";
import { sketchAll } from "../ui/sketch.js";
import { icons } from "../ui/icons.js";
import { openModal, hasModal } from "../ui/modal.js";
import { openReport } from "../modals/report.js";
import { openResults } from "../modals/results.js";
import {
  LEVELS,
  ROMAN,
  level as levelAt,
  initialValues,
  buildParams,
  DISPLAY,
} from "../levels/index.js";

export function mount(root, { go, level: n = 1 }) {
  const age = getState().age;
  const level = levelAt(n);
  const display = DISPLAY[age];
  const L = (key, vars) => t(`lv.${level.id}.${key}`, vars);
  const controlsDef = level.profiles[age].controls;
  let values = initialValues(level, age);
  let params = buildParams(level, age, values);
  let pred = null;
  let busy = false;
  let since = performance.now();
  let pausedAt = 0;
  let chapterJustDone = false;

  const el = document.createElement("div");
  el.className = "screen game";
  el.innerHTML = `
    <canvas class="scene" aria-label="${L("title")}"></canvas>
    <div class="hud-top">
      <button class="pb icon-btn" data-act="pause" data-r="10" aria-label="${t("game.paused")}">${icons.pause}</button>
      <div class="sticky task"><div class="tape"></div><div class="task-chap"></div><div class="task-law hand"></div><div class="task-text"></div></div>
    </div>
    <div class="counters"><span><span data-t="game.attempt"></span> <b class="hand att"></b></span><span><span data-t="game.time"></span> <b class="hand clock"></b></span></div>
    <div class="sheet book" data-r="4"><div class="book-head hand"></div><div class="formula"></div><div class="rows"></div><div class="book-note hand"></div></div>
    <div class="sheet graph" data-r="4"><div class="g-head hand"><span class="g-title"></span><span class="live">● live</span></div><canvas></canvas></div>
    <div class="slow-badge hand" data-t="game.slow"></div>
    <div class="freeze-badge hand"><span class="bars"></span><span data-t="game.freeze"></span></div>
    <div class="sticky blue curl panel"><div class="tape"></div>
      <div class="sliders"></div>
      <div class="actions">
        <button class="pb icon-btn book-toggle" data-act="book" data-r="10" aria-label="${t("game.book")}">${icons.book}</button>
        <button class="pb retry" data-act="retry" data-r="10">${icons.retry}<span data-t="game.retry"></span></button>
        <button class="pb launch" data-act="launch" data-r="14"><span class="marker"><span data-t="game.launch"></span> ▸</span></button>
      </div>
    </div>
    <div class="rotate-hint">
      <div class="sticky rotate-note"><div class="tape"></div>
        <div class="rotate-phone">${icons.phone}</div>
        <div class="hand rotate-title" data-t="game.rotate"></div>
        <div class="rotate-sub" data-t="game.rotateSub"></div>
        <button class="pb" data-act="portrait" data-r="10"><span data-t="game.rotateOk"></span></button>
      </div>
    </div>`;
  root.append(el);
  el.querySelector(".book").classList.add("pb");
  el.querySelector(".graph").classList.add("pb");
  if (sessionStorage.getItem("portrait-ok")) el.classList.add("portrait-ok");
  const coach = createCoach(el);
  let coachTip = "";
  let froze = false;
  let idle = 0;
  const nudgeLater = () => {
    clearTimeout(idle);
    idle = setTimeout(() => {
      if (!busy && !hasModal()) coach.say(t("coach.idle"), { ms: 6000 });
    }, 25000);
  };

  const canvas = el.querySelector("canvas");
  const stage = createStage(canvas, level, display);
  const graph = createGraph(el.querySelector(".graph canvas"));
  const optionText = (o) => L(`opts.${o.label}`);
  const sliders = controlsDef.map((c) => {
    const onInput = (v) => {
      values = { ...values, [c.key]: v };
      nudgeLater();
      refresh();
    };
    const s = c.options
      ? createChoice(c, L(`params.${c.key}`), optionText, values[c.key], onInput)
      : createSlider(c, L(`params.${c.key}`), unit(c.unit), values[c.key], onInput);
    s.key = c.key;
    s.el.dataset.key = c.key;
    s.def = c;
    el.querySelector(".sliders").append(s.el);
    return s;
  });
  el.classList.add(`ctl-count-${sliders.length}`);

  function refresh() {
    params = buildParams(level, age, values);
    pred = level.sim(params);
    if (!busy) {
      stage.setup(params, values, pred);
      drawGraph(null, 0);
    }
    renderBook();
  }

  function drawGraph(run, simT) {
    const spec = level.graph(params, pred, run, simT);
    el.querySelector(".g-title").textContent = spec.title ?? "";
    graph.draw(spec);
  }

  function renderBook() {
    const b = level.book(params, display);
    el.querySelector(".book-head").textContent = t("game.textbook");
    el.querySelector(".formula").innerHTML = b.formula;
    el.querySelector(".rows").innerHTML = b.rows
      .map(
        ([k, v, cls = ""]) =>
          `<div class="brow ${cls}"><span>${k}</span><b class="num">${v}</b></div>`,
      )
      .join("");
    el.querySelector(".book-note").textContent = b.note;
  }

  function renderText() {
    el.querySelectorAll("[data-t]").forEach((x) => (x.textContent = t(x.dataset.t)));
    el.querySelector(".task-chap").textContent = t("game.chapterLevel", {
      c: ROMAN[level.chapter - 1],
      l: level.index,
    });
    el.querySelector(".task-law").textContent = L("title");
    el.querySelector(".task-text").textContent = L(
      display === "words" ? "taskKids" : "task",
    );
    sliders.forEach((s) => {
      s.setLabel(L(`params.${s.key}`));
      s.setUnit?.(unit(s.def.unit));
      s.setOptions?.(optionText);
    });
    graph.invalidate();
    drawGraph(stage.run, 0);
    renderBook();
    renderCounters();
  }

  function renderCounters() {
    el.querySelector(".att").textContent = getRun(age, n).attempts + 1;
  }

  const clockEl = el.querySelector(".clock");
  const tick = setInterval(() => {
    if (pausedAt) return;
    const s = (getRun(age, n).time || 0) + (performance.now() - since) / 1000;
    clockEl.textContent = `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  }, 250);

  function layout() {
    const r = el.getBoundingClientRect();
    const top = el.querySelector(".hud-top").getBoundingClientRect();
    const panel = el.querySelector(".panel").getBoundingClientRect();
    const portrait = r.height > r.width;
    el.style.setProperty("--hud-b", `${Math.round(top.bottom - r.top)}px`);
    el.style.setProperty("--panel-h", `${Math.round(r.bottom - panel.top)}px`);
    const counters = el.querySelector(".counters").getBoundingClientRect();
    const hudBottom = portrait ? Math.max(top.bottom, counters.bottom) : top.bottom;
    let pad = {
      l: 16,
      r: 16,
      t: portrait ? hudBottom + 12 : Math.min(hudBottom + 8, r.height * 0.22),
      b: r.bottom - panel.top + 12,
    };
    // keep the scene clear of Newton standing at the left edge
    const face = coach.el.querySelector(".coach-face").getBoundingClientRect();
    if (!portrait && face.width) pad.l = Math.max(pad.l, face.right - r.left + 4);
    // The textbook sheet sits over the scene's top-right corner. Step around it
    // (below or to the left), whichever keeps the scene bigger.
    const book = el.querySelector(".book").getBoundingClientRect();
    const w = level.world(params);
    if (w.keep && book.width > 0 && book.top < r.height / 2) {
      const scale = (q) =>
        Math.min(
          (r.width - q.l - q.r) / (w.x1 - w.x0),
          (r.height - q.t - q.b) / (w.y1 - w.y0),
        );
      // where the protected part would land with the plain fit
      const s0 = scale(pad);
      const cx = (w.x0 + w.x1) / 2 - (pad.l - pad.r) / 2 / s0;
      const cy = (w.y0 + w.y1) / 2 + (pad.t - pad.b) / 2 / s0;
      const right = r.left + (w.keep.x1 - cx) * s0 + r.width / 2;
      const top = r.top + r.height / 2 - (w.keep.y1 - cy) * s0;
      if (right > book.left && top < book.bottom) {
        const below = { ...pad, t: Math.max(pad.t, book.bottom - r.top + 8) };
        const beside = { ...pad, r: Math.max(pad.r, r.right - book.left + 8) };
        pad = scale(below) >= scale(beside) ? below : beside;
      }
    }
    stage.layout(r.width, r.height, pad);
    graph.invalidate();
    drawGraph(busy ? stage.run : null, busy ? 1e9 : 0);
  }

  function setBusy(b) {
    busy = b;
    el.classList.toggle("busy", b);
    sliders.forEach((s) => s.disable(b));
  }

  function launch() {
    if (busy || hasModal()) return;
    setBusy(true);
    music.duck(true);
    clearTimeout(idle);
    coach.say(pick(t("coach.launch")), { ms: 1800 });
    const firstTry = getRun(age, n).attempts === 0;
    stage.launch((run) => finish(run, firstTry));
  }

  function finish(run, firstTry) {
    const seconds = (performance.now() - since) / 1000;
    since = performance.now();
    const success = run.outcome === "success";
    el.classList.remove("slow", "frozen");
    const firstMiss = !success && !getRun(age, n).missed;
    const chapterBefore = LEVELS.filter((lv) => lv.chapter === level.chapter).every(
      (lv) => getRun(age, lv.n).done,
    );
    const rec = recordAttempt(age, n, { success, seconds });
    play(success ? "success" : "fail", { volume: 0.9 });
    buzz(success ? [18, 60, 18] : 70);
    music.duck(false);
    renderCounters();
    const chapterLevels = LEVELS.filter((lv) => lv.chapter === level.chapter);
    const chapterNow = chapterLevels.every((lv) => getRun(age, lv.n).done);
    chapterJustDone = success && chapterNow && !chapterBefore;
    if (success) coach.say(pick(t("coach.win")), { ms: 3000 });
    else {
      const hint = level.hint?.(params, run);
      coachTip = `${pick(t("coach.miss"))} ${hint?.tips?.[0] ?? hint?.text ?? ""}`;
    }
    // kids get Newton himself after the first miss on a level
    if (firstMiss && age === "kids" && level.hint) {
      coachTip = "";
      setTimeout(() => showHelper(run, firstTry, rec.stars), 450);
      return;
    }
    setTimeout(() => showReport(run, firstTry, rec.stars), success ? 500 : 250);
  }

  function showHelper(run, firstTry, stars) {
    openHelper({
      hint: level.hint(params, run),
      targets: (keys) =>
        sliders
          .filter((s) => keys.includes(s.key))
          .map((s) => s.el.querySelector(".chips") ?? s.el),
      onRetry: () => {
        setBusy(false);
        stage.setup(params, values, pred);
        drawGraph(null, 0);
        renderBook();
      },
      onReport: () => showReport(run, firstTry, stars),
    });
  }

  function showReport(run, firstTry, stars) {
    // only kids get a hint of where the answer lies, and only from the second miss on
    const { attempts, done } = getRun(age, n);
    const zone = age === "kids" && !done && attempts >= 2 ? "rough" : "hide";
    openReport({
      data: level.report(params, run),
      outcome: run.outcome,
      first: firstTry,
      stars,
      zone,
      onAgain: () => {
        setBusy(false);
        stage.setup(params, values, pred);
        drawGraph(null, 0);
        renderBook();
        if (coachTip) setTimeout(() => coach.say(coachTip, { ms: 9000 }), 350);
        nudgeLater();
      },
      onReplay: () => stage.replay(() => showReport(run, false, stars)),
      onNext: () => {
        const onward = () => {
          if (n < LEVELS.length) go("game", { level: n + 1 });
          else
            openResults({
              onMenu: () => go("menu"),
              onAgain: () => go("game", { level: 1 }),
            });
        };
        // finishing a chapter: Newton writes the law back into his notebook first
        if (chapterJustDone) {
          chapterJustDone = false;
          openChapterDone(level.chapter, { onClose: onward });
        } else onward();
      },
    });
  }

  function retry() {
    if (hasModal()) return;
    values = initialValues(level, age);
    sliders.forEach((s) => s.set(values[s.key], true));
    setBusy(false);
    refresh();
  }

  function pause() {
    if (hasModal()) return;
    stage.setPaused(true);
    pausedAt = performance.now();
    const m = openModal(
      `<div class="sticky pause-box"><div class="tape"></div><h2 class="win-title">${t("game.paused")}</h2>
        <button class="pb" data-p="resume">${icons.play}<span>${t("game.resume")}</span></button>
        <button class="pb" data-p="restart">${icons.retry}<span>${t("game.restart")}</span></button>
        <button class="pb" data-p="levels">${icons.book}<span>${t("game.levels")}</span></button>
        <button class="pb" data-p="menu">${icons.back}<span>${t("game.toMenu")}</span></button></div>`,
      {
        onClose: () => {
          stage.setPaused(false);
          since += performance.now() - pausedAt;
          pausedAt = 0;
        },
      },
    );
    m.el.addEventListener("click", (e) => {
      const a = e.target.closest("[data-p]")?.dataset.p;
      if (!a) return;
      m.close();
      if (a === "restart") go("game", { level: n });
      if (a === "menu") go("menu");
      if (a === "levels") go("menu", { openChapter: level.chapter });
    });
  }

  el.addEventListener("click", (e) => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    // the textbook slides over the scene on small screens: a tap on it or the scene puts it away
    if (
      !act &&
      el.classList.contains("book-open") &&
      e.target.closest(".book, .graph, canvas")
    ) {
      el.classList.remove("book-open");
      return;
    }
    if (act === "launch") launch();
    if (act === "retry") retry();
    if (act === "pause") pause();
    if (act === "book") el.classList.toggle("book-open");
    if (act === "portrait") {
      sessionStorage.setItem("portrait-ok", "1");
      el.classList.add("portrait-ok");
    }
  });

  function onKey(e) {
    if (hasModal()) return;
    const k = e.key;
    if (k === "Escape") return pause();
    if (busy) return;
    if (k === " " || k === "Spacebar") {
      e.preventDefault();
      launch();
    } else if (k === "ArrowRight" || k === "ArrowLeft") {
      e.preventDefault();
      sliders[0]?.step(k === "ArrowRight" ? 1 : -1, e.shiftKey);
    } else if ((k === "ArrowUp" || k === "ArrowDown") && sliders[1]) {
      e.preventDefault();
      sliders[1].step(k === "ArrowUp" ? 1 : -1, e.shiftKey);
    } else if (k.toLowerCase() === "r") retry();
    else if (k.toLowerCase() === "m") setSound(!getState().sound);
  }
  addEventListener("keydown", onKey);

  const ro = new ResizeObserver(() => layout());
  ro.observe(el);
  const offLang = onLang(renderText);
  const onVis = () => {
    if (document.hidden && !hasModal()) pause();
  };
  document.addEventListener("visibilitychange", onVis);

  stage.onSlow((on) => {
    el.classList.toggle("slow", on);
    if (on) buzz(25);
  });
  stage.onFreeze((on) => {
    el.classList.toggle("frozen", on);
    if (on && !froze) {
      froze = true;
      coach.say(t("coach.freeze"), { ms: 3400 });
    }
  });
  let graphTick = 0;
  stage.onFrame((mode, simT, run) => {
    if (mode === "setup" || ++graphTick % 3) return;
    drawGraph(run, simT);
  });
  renderText();
  sketchAll(el);
  refresh();
  layout();
  stage.start();
  music.play("level");
  const greet = setTimeout(() => {
    if (!hasModal())
      coach.say(pick(t(getRun(age, n).attempts ? "coach.back" : "coach.hello")), {
        ms: 6500,
      });
  }, 900);
  nudgeLater();

  return {
    el,
    destroy() {
      clearTimeout(idle);
      clearTimeout(greet);
      coach.destroy();
      stage.destroy();
      ro.disconnect();
      clearInterval(tick);
      offLang();
      removeEventListener("keydown", onKey);
      document.removeEventListener("visibilitychange", onVis);
    },
  };
}
