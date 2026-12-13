import { analyze, simulate, forceFor, massFrom, MY } from "../physics/mystery.js";
import { G } from "../physics/core.js";
import { COLORS, pen as po, hatch } from "../render/pencil.js";
import { cart, ground } from "../render/props.js";
import { sparkle, flag, plant } from "../render/decor.js";
import { sample } from "../ui/graph.js";
import { fmt, unit, levelT } from "../core/i18n.js";

const ID = "2-1";
const L = levelT(ID);
const BOX = "#d9a35f";
const CARPET = "#e8836f";
const half = MY.cartLen / 2;
const boxY = MY.deckH + MY.box / 2;
const boxTop = MY.deckH + MY.box;

// Labels shrink together with the drawing on small screens.
function label(pen, str, x, y, o = {}) {
  const px = pen.px();
  const own = Math.min(1, Math.max(0.6, px / 45));
  const want = Math.min(1, Math.max(0.5, px / 110));
  pen.text(str, x, y, { ...o, size: ((o.size ?? 22) * want) / own });
}

const force = (initial, min, max, step) => ({
  key: "F",
  unit: "N",
  min,
  max,
  step,
  initial,
});
const guess = (initial, max, step) => ({
  key: "guess",
  unit: "kg",
  min: 1,
  max,
  step,
  initial,
});

// Last push the player has seen; the slope of its v(t) is the clue to the mass.
let trial = null;
const trialFor = (p) => (trial && trial.m === p.m ? trial : null);

// Teens and adults only know their own guess, so the forecast is built from it.
const shownMass = (p) => p.guess ?? p.m;
const guessed = (p) => ({ ...p, m: shownMass(p) });

const runs = new Map();
function forecastRun(p, pred) {
  if (p.guess == null && pred) return pred;
  const key = JSON.stringify(guessed(p));
  if (!runs.has(key)) {
    if (runs.size > 40) runs.clear();
    runs.set(key, simulate(guessed(p)));
  }
  return runs.get(key);
}

const forceDigits = (p) => (p.mu0 ? 1 : 0);

export default {
  id: ID,
  text: {
    ru: {
      title: "Неизвестная масса",
      task: "Сделай пробный толчок, найди массу по графику (m = F/a) и докати ящик до цели.",
      taskKids:
        "Толкни тележку с загадочным ящиком так, чтобы она остановилась у флажка!",
      card: "Сколько весит ящик «?»? Узнай по графику разгона.",
      params: { F: "сила толчка", guess: "масса (догадка)" },
      graph: "v(t) пробного толчка",
      scene: {
        goal: "цель",
        carpet: "ковёр",
        by: "Ньютон, 1687",
        reach: "докатится сюда",
        ifMass: "если m = {m}",
      },
      book: {
        kidsRule: "тяжёлый ящик — толкай сильнее",
        force: "сила толчка",
        mass: "масса ящика",
        goes: "докатится до",
        goal: "цель",
        trialF: "сила толчка F",
        slope: "по графику a = Δv/Δt",
        massCalc: "масса m = F/a",
        massFull: "масса m = F/(a + μ₀g)",
        need: "нужный толчок до цели",
        mu0: "трение пола μ₀",
        note: "тяжёлое тело разгоняется неохотно",
        noteKids: "лёгкий ящик — толкай слабее",
        noteTrial: "сначала пробный толчок: наклон графика и есть a",
      },
      report: {
        success: {
          title: "Точно у цели!",
          why: "Ты узнал, насколько тяжёлый ящик, и толкнул его ровно с нужной силой.",
        },
        short: {
          title: "Не докатился до цели",
          why: "Для такой массы толчок оказался слабым: ускорение a = F/m вышло маленьким, и ковёр остановил тележку раньше.",
        },
        far: {
          title: "Проехал мимо цели",
          why: "Для такой массы толчок оказался слишком сильным: тележка разогналась быстрее, чем нужно.",
        },
        secret: "Секрет раскрыт: масса ящика {m}.",
        accRow: "разгон a = F/m",
        accRowFull: "разгон a = F/m − μ₀g",
        speedRow: "скорость v = a·t",
        carpetRow: "по ковру s = v²/2μg",
        tipShort: "Толкай сильнее: нужная сила F = m·a растёт вместе с массой.",
        tipFar: "Толкай слабее: лёгкому ящику хватит толчка поменьше.",
        tipGuess: "И проверь догадку: m = F/a, где a — наклон графика разгона.",
      },
      hint: {
        shortTitle: "Ящик не докатился!",
        short:
          "Этот ящик тяжелее, чем кажется! Тяжёлый ящик трудно разогнать: от слабого толчка он едет медленно, и ковёр быстро его останавливает.",
        farTitle: "Ого, ящик укатился дальше флажка!",
        far: "Ящик легче, чем ты думал! Лёгкий ящик от сильного толчка разгоняется очень быстро и проскакивает флажок.",
        farBump:
          "Ящик лёгкий, а толчок был сильный: тележка разогналась так, что доехала до самых подушек!",
        rule: "Запомни: чтобы проехать столько же, тяжёлому ящику нужен толчок сильнее, а лёгкому — слабее.",
        stronger: "Передвинь ползунок «сила толчка» <b>вправо</b>: толкнём сильнее.",
        weaker: "Передвинь ползунок «сила толчка» <b>влево</b>: толкнём слабее.",
        more: "Прибавь примерно <b>{n}</b>, и ящик доедет до флажка.",
        less: "Убавь примерно <b>{n}</b>, и ящик остановится у флажка.",
        after: "Синий пунктир заранее показывает, где остановится тележка.",
      },
    },
    kk: {
      title: "Белгісіз масса",
      task: "Алдымен сынап итер, графиктен массаны тап (m = F/a), сосын жәшікті мақсатқа дейін жеткіз.",
      taskKids: "Жұмбақ жәшігі бар арбаны жалаушаның жанында тоқтайтындай етіп итер!",
      card: "«?» жәшігі қанша тартады? Үдеу графигінен біл.",
      params: { F: "итеру күші", guess: "масса (болжам)" },
      graph: "сынақ итерудің v(t)",
      scene: {
        goal: "мақсат",
        carpet: "кілем",
        by: "Ньютон, 1687",
        reach: "осы жерге дейін барады",
        ifMass: "m = {m} болса",
      },
      book: {
        kidsRule: "ауыр жәшік — қаттырақ итер",
        force: "итеру күші",
        mass: "жәшіктің массасы",
        goes: "барып тоқтайды",
        goal: "мақсат",
        trialF: "итеру күші F",
        slope: "графиктен a = Δv/Δt",
        massCalc: "масса m = F/a",
        massFull: "масса m = F/(a + μ₀g)",
        need: "мақсатқа керек күш",
        mu0: "еденнің үйкелісі μ₀",
        note: "ауыр дене баяу үдейді",
        noteKids: "жеңіл жәшік — ақырын итер",
        noteTrial: "алдымен сынап итер: графиктің көлбеулігі — сол a",
      },
      report: {
        success: {
          title: "Дәл мақсатта!",
          why: "Жәшіктің қаншалықты ауыр екенін анықтап, оны дәл керек күшпен итердің.",
        },
        short: {
          title: "Мақсатқа жетпеді",
          why: "Мұндай масса үшін итеру әлсіз болды: a = F/m үдеуі аз шықты да, кілем арбаны ертерек тоқтатты.",
        },
        far: {
          title: "Мақсаттан асып кетті",
          why: "Мұндай масса үшін итеру тым күшті болды: арба керегінен жылдам үдеді.",
        },
        secret: "Құпия ашылды: жәшіктің массасы {m}.",
        accRow: "үдеу a = F/m",
        accRowFull: "үдеу a = F/m − μ₀g",
        speedRow: "жылдамдық v = a·t",
        carpetRow: "кілеммен s = v²/2μg",
        tipShort: "Қаттырақ итер: керек күш F = m·a массамен бірге өседі.",
        tipFar: "Ақырынырақ итер: жеңіл жәшікке әлсізірек итеру де жетеді.",
        tipGuess:
          "Болжамыңды да тексер: m = F/a, мұндағы a — үдеу графигінің көлбеулігі.",
      },
      hint: {
        shortTitle: "Жәшік жетпей қалды!",
        short:
          "Бұл жәшік көрінгенінен ауыр! Ауыр жәшікті үдету қиын: әлсіз итерсең, ол баяу жүреді де, кілем оны тез тоқтатады.",
        farTitle: "Ой, жәшік жалаушадан асып кетті!",
        far: "Жәшік сен ойлағаннан жеңіл! Жеңіл жәшік күшті итергенде қатты үдейді де, жалаушаның жанынан зулап өтеді.",
        farBump: "Жәшік жеңіл, ал итеру күшті болды: арба жастықтарға дейін жетіп барды!",
        rule: "Есіңде болсын: бірдей жерге жету үшін ауыр жәшікті қаттырақ, ал жеңіл жәшікті ақырынырақ итеру керек.",
        stronger: "«Итеру күші» жүгірткісін <b>оңға</b> жылжыт: қаттырақ итереміз.",
        weaker: "«Итеру күші» жүгірткісін <b>солға</b> жылжыт: ақырынырақ итереміз.",
        more: "Шамамен <b>{n}</b> қос, сонда жәшік жалаушаға жетеді.",
        less: "Шамамен <b>{n}</b> азайт, сонда жәшік жалаушаның жанында тоқтайды.",
        after: "Көк пунктир арбаның қай жерде тоқтайтынын алдын ала көрсетеді.",
      },
    },
    en: {
      title: "Mystery mass",
      task: "Do a test push, read the mass off the graph (m = F/a) and roll the box to the target.",
      taskKids: "Push the cart with the mystery box so that it stops by the flag!",
      card: "How heavy is the “?” box? The speed-up graph will tell you.",
      params: { F: "push force", guess: "mass (your guess)" },
      graph: "v(t) of the test push",
      scene: {
        goal: "target",
        carpet: "carpet",
        by: "Newton, 1687",
        reach: "it'll stop here",
        ifMass: "if m = {m}",
      },
      book: {
        kidsRule: "heavy box — push harder",
        force: "push force",
        mass: "box mass",
        goes: "will roll to",
        goal: "target",
        trialF: "push force F",
        slope: "from the graph a = Δv/Δt",
        massCalc: "mass m = F/a",
        massFull: "mass m = F/(a + μ₀g)",
        need: "push needed for the target",
        mu0: "floor friction μ₀",
        note: "a heavy body is slow to speed up",
        noteKids: "light box — push gently",
        noteTrial: "do a test push first: the slope of the graph is a",
      },
      report: {
        success: {
          title: "Right on target!",
          why: "You worked out how heavy the box was and pushed it with exactly the right force.",
        },
        short: {
          title: "Didn't reach the target",
          why: "The push was too weak for that mass: the acceleration a = F/m came out small, and the carpet stopped the cart early.",
        },
        far: {
          title: "Rolled past the target",
          why: "The push was too strong for that mass: the cart picked up more speed than it needed.",
        },
        secret: "Secret revealed: the box has a mass of {m}.",
        accRow: "acceleration a = F/m",
        accRowFull: "acceleration a = F/m − μ₀g",
        speedRow: "speed v = a·t",
        carpetRow: "on the carpet s = v²/2μg",
        tipShort: "Push harder: the force you need, F = m·a, grows with the mass.",
        tipFar: "Push more gently: a light box needs a smaller push.",
        tipGuess:
          "And check your guess: m = F/a, where a is the slope of the speed-up graph.",
      },
      hint: {
        shortTitle: "The box didn't make it!",
        short:
          "This box is heavier than it looks! A heavy box is hard to speed up: after a weak push it rolls slowly, and the carpet soon stops it.",
        farTitle: "Whoa, the box rolled past the flag!",
        far: "The box is lighter than you thought! A light box speeds up a lot from a strong push and zooms past the flag.",
        farBump:
          "The box is light and the push was strong: the cart went all the way to the pillows!",
        rule: "Remember: to roll the same distance, a heavy box needs a harder push and a light one a gentler push.",
        stronger: "Move the “push force” slider to the <b>right</b>: we'll push harder.",
        weaker:
          "Move the “push force” slider to the <b>left</b>: we'll push more gently.",
        more: "Add about <b>{n}</b> and the box will reach the flag.",
        less: "Take away about <b>{n}</b> and the box will stop by the flag.",
        after: "The blue dotted line shows in advance where the cart will stop.",
      },
    },
  },

  profiles: {
    kids: { fixed: { m: 4, Xt: 3.2, tol: 0.4 }, controls: [force(8, 4, 30, 1)] },
    teens: {
      fixed: { m: 6.5, Xt: 3.4, tol: 0.25 },
      controls: [force(12, 5, 50, 1), guess(3, 12, 0.5)],
    },
    adults: {
      fixed: { m: 7.3, Xt: 3.6, tol: 0.12, mu0: 0.02 },
      controls: [force(15, 5, 60, 0.5), guess(4, 15, 0.1)],
    },
  },

  sim: simulate,

  world() {
    return {
      x0: MY.wall - 0.55,
      x1: MY.end + 0.6,
      y0: -0.75,
      y1: 2.8,
      keep: { x1: MY.end + 0.3, y1: 1.5 },
    };
  },

  drawStatic(pen, p) {
    pen.layer(`scenery-${p.Xt}-${p.tol}`, () => {
      pen.put("shelf", shelf(2.1), -0.95, 1.62, 0, { still: true });
      pen.put("flaskRound", roundFlask(0.62, "#b98ad8"), -1.65, 1.62);
      pen.put("flaskCone", coneFlask(0.6, "#7cc47a"), -0.98, 1.62);
      pen.put("tubes", tubes(0.55, ["#f2c94c", "#e86a6a", "#6aa3e0"]), -0.3, 1.62);
      pen.put("spark0", sparkle(0.2, "#a77be0"), -1.32, 2.4);
      pen.put("spark1", sparkle(0.16, "#e9a21a"), 0.25, 2.3);
      pen.put("bulb", bulb(0.55), 1.2, 2.2);
      pen.put("poster", poster(1.25, 0.85), 3.3, 2.15, 0.03, { still: true });
      pen.put("wall", pusherWall(), MY.wall, 0, 0, { still: true });
      pen.put("ground", ground(MY.wall - 9, MY.end + 9), 0, 0);
      pen.put("carpet", carpet(MY.end - MY.carpet), MY.carpet, 0, 0, { still: true });
      pen.put("ruler", ruler(MY.end - 0.4), 0, 0, 0, { still: true });
      pen.put(`zone${p.tol}`, goalZone(p.tol * 2), p.Xt - p.tol, 0, 0, { still: true });
      pen.put("peg", peg(), p.Xt - p.tol, 0);
      pen.put("flag", flag(0.85), p.Xt + p.tol, 0);
      pen.put("pillows", pillows(), MY.end, 0, 0, { still: true });
      pen.put("plant", plant(0.75), MY.end + 0.8, 0);
    });
    // labels stay out of the cached layer so they pick up the web font once it loads
    label(pen, "m = F / a!", 2.0, 2.15, { size: 24, color: COLORS.gold });
    label(pen, "F = m·a", 3.29, 2.25, { size: 30, color: COLORS.force });
    label(pen, L("scene.by"), 3.31, 1.92, { size: 17, color: COLORS.soft });
    const soft = { size: 15, color: COLORS.soft };
    for (let i = 0; i * 0.5 <= MY.end - 0.4 + 1e-9; i++)
      label(pen, fmt(i * 0.5, i % 2), i * 0.5, -0.42, soft);
    label(pen, unit("m"), MY.end - 0.05, -0.42, soft);
    label(pen, L("scene.carpet"), MY.carpet + 0.32, 0.16, { size: 15, color: "#a8473a" });
    label(pen, L("scene.goal"), p.Xt + p.tol + 0.12, 1.02, {
      size: 18,
      color: COLORS.acc,
    });
  },

  drawIdle(pen, p, values, time, pred, display) {
    drawPusher(pen, -half);
    drawCart(pen, 0);
    label(pen, `F = ${fmt(p.F, forceDigits(p))} ${unit("N")}`, MY.wall + 0.55, 0.92, {
      size: 20,
      color: COLORS.force,
    });
    label(pen, "m = ?", 0, boxTop + 0.32, { size: 22, color: COLORS.force });
    const tw = Math.sin(time * 3) * 0.04;
    pen.put("sparkA", sparkle(0.2), -0.52, boxTop + 0.32 + tw);
    pen.put("sparkB", sparkle(0.16, "#e86a6a"), 0.5, boxTop + 0.4 - tw);
    pen.put("sparkC", sparkle(0.12, "#6aa3e0"), 0.42, boxTop + 0.05 + tw);
    forecast(pen, p, pred, display);
  },

  drawFrame(pen, p, st, run, simT, fx, frozen) {
    drawPusher(pen, st.plate);
    // strobe: where the cart was every half second
    let lastX = -Infinity;
    for (let t = 0; t < simT - 0.05; t += 0.5) {
      const x = run.at(t).x;
      if (x - lastX < 0.92 || st.x - x < 0.92) continue;
      lastX = x;
      pen.put("cart", cart(MY.cartLen, MY.deckH), x, 0, 0, { alpha: 0.2 });
      pen.put("box", mysteryBox(MY.box), x, boxY, 0, { alpha: 0.2 });
      label(pen, `${t ? fmt(t, 1) : 0} ${unit("s")}`, x, boxTop + 0.18, {
        size: 16,
        color: COLORS.soft,
      });
    }
    drawCart(pen, st.x);
    if (st.v > 0.05 && !frozen)
      pen.arrow(st.x + half + 0.12, boxY, Math.min(1.4, st.v * 0.35), 0, COLORS.vel);
    if (st.phase === "push" && !frozen)
      label(pen, `F = ${fmt(p.F, forceDigits(p))} ${unit("N")}`, MY.wall + 0.55, 0.92, {
        size: 20,
        color: COLORS.force,
      });
  },

  forces(pen, p, st) {
    const x = st.x;
    const cy = boxY;
    const fLen = Math.min(1.5, Math.max(0.45, p.F / 30));
    const fx0 = x + MY.box / 2 + 0.04;
    pen.arrow(fx0, cy, fLen, 0, COLORS.force);
    label(pen, "F", fx0 + fLen + 0.16, cy + 0.04, { size: 22, color: COLORS.force });
    // mg reaches below the floor so its label clears the wheels
    pen.arrow(x, cy, 0, -0.8, COLORS.ink);
    label(pen, "mg", x + 0.24, -0.15, { size: 20 });
    pen.arrow(x, cy, 0, 0.8, COLORS.acc);
    label(pen, "N", x + 0.2, cy + 0.74, { size: 20, color: COLORS.acc });
    if (p.mu0) {
      const y = cy + 0.1;
      pen.arrow(x - MY.box / 2 - 0.04, y, -0.4, 0, COLORS.force);
      label(pen, "Fтр", x - MY.box / 2 - 0.3, y + 0.24, {
        size: 18,
        color: COLORS.force,
      });
    }
  },

  onStart(run, sound) {
    trial = {
      m: run.analysis.m,
      F: run.analysis.F,
      a: run.analysis.a,
      mu0: run.analysis.mu0,
      run,
    };
    sound.play("spring-release", { volume: 0.8 });
    sound.loop("cart-roll", 0.4);
  },
  onStop(sound) {
    sound.stopLoop("cart-roll");
  },
  onEvent(ev, run, fx, sound) {
    if (ev.type === "carpet") sound.play("brake", { volume: 0.35 });
    if (ev.type === "bump") {
      sound.play("wall-crash", { volume: 0.35 });
      fx.dust(MY.end - 0.1, 0.3, 8);
    }
    if (ev.type === "stop") {
      sound.stopLoop("cart-roll");
      if (run.outcome === "success") fx.chips(ev.x, 1.1, 8, COLORS.acc);
    }
  },
  focus(p, st) {
    return { x: st.x, y: 0.7 };
  },

  graph(p, pred, run, simT) {
    const fc = forecastRun(p, pred);
    const shown = run ?? (trialFor(p) && trialFor(p).run);
    const f = (s) => s.v;
    const col = fc.outcome === "success" ? COLORS.vel : COLORS.force;
    const series = [{ pts: sample(fc, f), color: col, dash: true }];
    let vMax = fc.analysis.v1;
    let xMax = fc.end;
    if (shown) {
      series.push({
        pts: sample(shown, f, run ? simT : Infinity),
        color: run ? COLORS.vel : COLORS.soft,
        dot: !!run,
      });
      vMax = Math.max(vMax, shown.analysis.v1);
      xMax = Math.max(xMax, shown.end);
      if (!run || simT >= MY.T) {
        const a = shown.analysis.a;
        const t0 = MY.T * 0.15;
        series.push(
          {
            pts: [
              [t0, a * t0],
              [MY.T, a * t0],
            ],
            color: COLORS.acc,
            label: "Δt",
          },
          {
            pts: [
              [MY.T, a * t0],
              [MY.T, a * MY.T],
            ],
            color: COLORS.acc,
            label: "Δv",
          },
        );
      }
    }
    return {
      title: L("graph"),
      x: "t",
      y: "v",
      xMax: Math.max(1, xMax),
      yMax: Math.max(0.5, vMax * 1.25),
      series,
    };
  },

  book(p, display) {
    const tr = trialFor(p);
    const N = unit("N");
    if (display === "words") {
      const an = analyze(p);
      return {
        formula: L("book.kidsRule"),
        rows: [
          [L("book.force"), `${fmt(p.F, 0)} ${N}`],
          [L("book.mass"), "?"],
          [
            L("book.goes"),
            `${fmt(an.stopX)} ${unit("m")}`,
            an.outcome === "success" ? "c-acc" : "c-force",
          ],
          [L("book.goal"), `${fmt(an.lo)}–${fmt(an.hi)} ${unit("m")}`, "c-acc"],
        ],
        note: L("book.noteKids"),
      };
    }
    const full = display === "full";
    const d = forceDigits(p);
    const m = tr ? massFrom(tr.F, tr.a, tr.mu0) : null;
    const need = tr ? forceFor({ ...p, m }, p.Xt) : null;
    const rows = [
      [L("book.trialF"), `${fmt(tr ? tr.F : p.F, d)} ${N}`],
      [L("book.slope"), tr ? `${fmt(tr.a, 2)} ${unit("ms2")}` : "?"],
    ];
    if (full) rows.push([L("book.mu0"), fmt(p.mu0, 2)]);
    rows.push(
      [
        L(full ? "book.massFull" : "book.massCalc"),
        tr ? `${fmt(m, 1)} ${unit("kg")}` : "?",
      ],
      [L("book.need"), tr ? `≈ ${fmt(need, d)} ${N}` : "?", tr ? "c-acc" : ""],
    );
    return {
      formula: full
        ? `<i>m</i> = <i class="c-force">F</i> / (<i class="c-acc">a</i> + μ₀<i>g</i>)`
        : `<i>m</i> = <i class="c-force">F</i> / <i class="c-acc">a</i>`,
      rows,
      note: tr ? L("book.note") : L("book.noteTrial"),
    };
  },

  report(p, run) {
    const an = analyze(p);
    const o = run.outcome;
    const d = forceDigits(p);
    const lo = forceFor(p, an.lo);
    const hi = forceFor(p, an.hi);
    const N = unit("N");
    const acc = an.mu0
      ? `${fmt(p.F, d)}/${fmt(p.m, 1)} − ${fmt(an.mu0, 2)}·${fmt(G, 2)} = ${fmt(an.a, 2)} ${unit("ms2")}`
      : `${fmt(p.F, d)} / ${fmt(p.m, 1)} = ${fmt(an.a, 2)} ${unit("ms2")}`;
    const tips = [];
    if (o === "short") tips.push(L("report.tipShort"));
    if (o === "far") tips.push(L("report.tipFar"));
    if (o !== "success" && p.guess != null && Math.abs(p.guess - p.m) > 0.05)
      tips.push(L("report.tipGuess"));
    return {
      title: L(`report.${o}.title`),
      why: `${L(`report.${o}.why`)} ${L("report.secret", { m: `${fmt(p.m, 1)} ${unit("kg")}` })}`,
      rows: [
        [L(an.mu0 ? "report.accRowFull" : "report.accRow"), acc],
        [
          L("report.speedRow"),
          `${fmt(an.a, 2)} · ${fmt(MY.T, 1)} = ${fmt(an.v1, 2)} ${unit("ms")}`,
        ],
        [
          L("report.carpetRow"),
          `${fmt(an.vC, 2)}² / (2·${fmt(MY.muC, 2)}·${fmt(G, 2)}) = ${fmt(Math.max(0, an.stopX - MY.carpet), 2)} ${unit("m")}`,
        ],
      ],
      bar: {
        lo,
        hi,
        you: p.F,
        min: 0,
        max: Math.max(hi * 1.6, p.F * 1.15),
        unit: N,
        digits: d,
      },
      tip: tips.join(" "),
    };
  },

  hint(p, run) {
    const an = analyze(p);
    const step = Math.max(1, Math.round(Math.abs(forceFor(p, p.Xt) - p.F)));
    const n = `${step} ${unit("N")}`;
    if (run.outcome === "short") {
      return {
        title: L("hint.shortTitle"),
        text: `${L("hint.short")} ${L("hint.rule")}`,
        tips: [L("hint.stronger"), L("hint.more", { n })],
        after: L("hint.after"),
        targets: ["F"],
      };
    }
    return {
      title: L("hint.farTitle"),
      text: `${L(an.bumped ? "hint.farBump" : "hint.far")} ${L("hint.rule")}`,
      tips: [L("hint.weaker"), L("hint.less", { n })],
      after: L("hint.after"),
      targets: ["F"],
    };
  },

  picture(rc) {
    const o = (seed, extra = {}) => ({
      seed,
      stroke: COLORS.ink,
      strokeWidth: 1.8,
      roughness: 1.1,
      ...extra,
    });
    const spring = [[12, 54]];
    for (let i = 1; i <= 7; i++) spring.push([12 + i * 3.4, i % 2 ? 48 : 60]);
    spring.push([38, 54]);
    return [
      rc.line(2, 72, 158, 72, o(1)),
      rc.rectangle(
        4,
        36,
        8,
        36,
        o(2, { fill: COLORS.brick, fillStyle: "hachure", hachureGap: 3 }),
      ),
      rc.linearPath(spring, o(3, { strokeWidth: 1.4 })),
      rc.line(39, 44, 39, 64, o(4, { strokeWidth: 2.4 })),
      rc.rectangle(42, 58, 40, 9, o(5, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.circle(50, 68, 8, o(6, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.circle(74, 68, 8, o(7, { fill: "#fffdf5", fillStyle: "solid" })),
      rc.rectangle(
        49,
        32,
        26,
        26,
        o(8, { fill: BOX, fillStyle: "hachure", hachureGap: 3 }),
      ),
      rc.path(
        "M56 41 Q56 35 62 35 Q68 35 68 40 Q68 44 62 46 L62 49",
        o(9, { strokeWidth: 2 }),
      ),
      rc.circle(
        62,
        53,
        2.4,
        o(10, { fill: COLORS.ink, fillStyle: "solid", strokeWidth: 1 }),
      ),
      rc.line(88, 50, 104, 50, o(11, { stroke: COLORS.vel })),
      rc.line(110, 50, 118, 50, o(12, { stroke: COLORS.vel })),
      rc.rectangle(
        122,
        69,
        26,
        3,
        o(13, { stroke: "none", fill: COLORS.acc, fillStyle: "solid" }),
      ),
      rc.line(148, 72, 148, 42, o(14, { strokeWidth: 1.6 })),
      rc.polygon(
        [
          [148, 42],
          [159, 46],
          [148, 50],
        ],
        o(15, { fill: "#4fa35a", fillStyle: "solid", strokeWidth: 1 }),
      ),
    ];
  },
};

function drawCart(pen, x) {
  pen.put("cart", cart(MY.cartLen, MY.deckH), x, 0);
  pen.put("box", mysteryBox(MY.box), x, boxY);
  label(pen, "?", x + 0.01, boxY - 0.01, { size: 34, color: COLORS.ink });
}

// Spring from the wall to the pusher plate; redrawn every frame as it stretches.
function drawPusher(pen, plateX) {
  const y = 0.34;
  const x0 = MY.wall;
  const x1 = plateX - 0.05;
  const coils = 6;
  const amp = 0.13;
  const pts = [[pen.sx(x0), pen.sy(y)]];
  for (let i = 1; i <= coils * 2; i++) {
    const x = x0 + ((x1 - x0) * i) / (coils * 2 + 1);
    pts.push([pen.sx(x), pen.sy(y + (i % 2 ? amp : -amp))]);
  }
  pts.push([pen.sx(x1), pen.sy(y)]);
  pen.rc.linearPath(pts, {
    stroke: COLORS.ink,
    strokeWidth: 2.2,
    roughness: 0.6,
    seed: 7,
  });
  pen.put("plate", plate(), plateX - 0.04, 0.1);
}

// Dashed forecast along the floor to where the cart would stop (with the guessed mass).
function forecast(pen, p, pred, display) {
  const an = p.guess == null && pred ? pred.analysis : analyze(guessed(p));
  const col = an.outcome === "success" ? COLORS.vel : COLORS.force;
  const y = boxY;
  const x0 = half + 0.15;
  const end = Math.max(x0 + 0.2, an.stopX + half);
  pen.dashed(
    [
      [x0, y],
      [end, y],
    ],
    col,
    2.4,
    [3, 9],
  );
  label(pen, "|", end, y, { color: col, size: 26 });
  const note =
    display === "words"
      ? L("scene.reach")
      : `${L("scene.ifMass", { m: `${fmt(p.guess, 1)} ${unit("kg")}` })} → ${fmt(an.stopX)} ${unit("m")}`;
  label(pen, note, Math.max(x0 + 1.1, Math.min(end - 0.9, MY.end - 1.4)), y + 0.32, {
    color: col,
    size: 18,
  });
}

const mysteryBox = (sizeM) => (g, seed, k) => {
  const s = sizeM * k;
  return [
    g.rectangle(-s / 2, -s / 2, s, s, po(seed, hatch(BOX, { hachureGap: 5 }))),
    g.line(
      -s / 2 + 3,
      -s / 2 + 6,
      s / 2 - 3,
      -s / 2 + 6,
      po(seed + 1, { strokeWidth: 1, roughness: 1.4 }),
    ),
  ];
};

const plate = () => (g, seed, k) => [
  g.rectangle(
    -0.035 * k,
    -0.52 * k,
    0.07 * k,
    0.5 * k,
    po(seed, { fill: "#c9ccd6", fillStyle: "solid", strokeWidth: 1.8 }),
  ),
];

const pusherWall = () => (g, seed, k) => [
  g.rectangle(
    -0.2 * k,
    -1.0 * k,
    0.2 * k,
    1.0 * k,
    po(seed, hatch(COLORS.brick, { hachureGap: 4 })),
  ),
];

const carpet = (lenM) => (g, seed, k) => {
  const w = lenM * k;
  const h = 0.1 * k;
  const out = [
    g.rectangle(
      0,
      0,
      w,
      h,
      po(seed, { fill: CARPET, fillStyle: "solid", stroke: "#a8473a", strokeWidth: 1.2 }),
    ),
  ];
  for (let x = 0.18 * k; x < w - 4; x += 0.36 * k)
    out.push(
      g.line(
        x,
        2,
        x - 0.08 * k,
        h - 2,
        po(seed + x, { stroke: "#f7cf4a", strokeWidth: 1.6, roughness: 0.8 }),
      ),
    );
  return out;
};

const goalZone = (wM) => (g, seed, k) => [
  g.rectangle(0, -0.07 * k, wM * k, 0.07 * k, {
    seed,
    stroke: COLORS.acc,
    strokeWidth: 1.4,
    fill: "rgba(79,163,90,0.75)",
    fillStyle: "hachure",
    hachureGap: 3.5,
    hachureAngle: 60,
    fillWeight: 1.5,
    roughness: 0.8,
  }),
];

const peg = () => (g, seed, k) => [
  g.line(0, 0, 0, -0.3 * k, po(seed, { stroke: COLORS.acc, strokeWidth: 2.2 })),
];

// Meter marks along the floor every 0.5 m.
const ruler = (lenM) => (g, seed, k) => {
  const out = [];
  for (let i = 0; i * 0.5 <= lenM + 1e-9; i++) {
    const x = i * 0.5 * k;
    const h = i % 2 ? 0.12 * k : 0.2 * k;
    out.push(
      g.line(
        x,
        0.1 * k,
        x,
        0.1 * k + h,
        po(seed + i, { strokeWidth: 1.4, roughness: 0.7 }),
      ),
    );
  }
  return out;
};

// Plank with two brackets, anchor at the plank's top center.
const shelf = (wM) => (g, seed, k) => {
  const w = wM * k;
  const t = 0.08 * k;
  return [
    g.rectangle(
      -w / 2,
      0,
      w,
      t,
      po(seed, { fill: "#a9733f", fillStyle: "solid", strokeWidth: 2 }),
    ),
    g.line(-w * 0.3, t, -w * 0.36, t + 0.26 * k, po(seed + 1, { strokeWidth: 2.4 })),
    g.line(w * 0.3, t, w * 0.36, t + 0.26 * k, po(seed + 2, { strokeWidth: 2.4 })),
  ];
};

const roundFlask = (hM, color) => (g, seed, k) => {
  const h = hM * k;
  const r = h * 0.34;
  return [
    g.rectangle(
      -h * 0.08,
      -h,
      h * 0.16,
      h * 0.36,
      po(seed, { fill: "#ffffff", fillStyle: "solid", strokeWidth: 1.8 }),
    ),
    g.circle(
      0,
      -r,
      r * 2,
      po(
        seed + 1,
        hatch(color, { hachureGap: 3.5, stroke: "#7a52a8", strokeWidth: 1.8 }),
      ),
    ),
  ];
};

const coneFlask = (hM, color) => (g, seed, k) => {
  const h = hM * k;
  return [
    g.polygon(
      [
        [-h * 0.07, -h],
        [h * 0.07, -h],
        [h * 0.07, -h * 0.62],
        [h * 0.32, 0],
        [-h * 0.32, 0],
        [-h * 0.07, -h * 0.62],
      ],
      po(seed, hatch(color, { hachureGap: 3.5, stroke: "#3f8a3d", strokeWidth: 1.8 })),
    ),
  ];
};

const tubes = (hM, colors) => (g, seed, k) => {
  const h = hM * k;
  const w = h * 0.2;
  const out = [];
  colors.forEach((c, i) => {
    const x = (i - 1) * w * 1.45 - w / 2;
    out.push(
      g.rectangle(
        x,
        -h * 0.5,
        w,
        h * 0.5,
        po(seed + i * 2, { fill: c, fillStyle: "solid", stroke: "none" }),
      ),
      g.rectangle(x, -h, w, h, po(seed + i * 2 + 1, { strokeWidth: 1.6 })),
    );
  });
  return out;
};

// Light bulb with rays, anchor at the glass center.
const bulb = (sizeM) => (g, seed, k) => {
  const s = sizeM * k;
  const r = s * 0.36;
  const out = [
    g.circle(
      0,
      0,
      r * 2,
      po(seed, {
        fill: "#fbe57a",
        fillStyle: "solid",
        stroke: "#d9a21e",
        strokeWidth: 2,
      }),
    ),
    g.rectangle(
      -r * 0.42,
      r * 0.92,
      r * 0.84,
      r * 0.5,
      po(seed + 1, { fill: "#9a97a3", fillStyle: "solid", strokeWidth: 1.6 }),
    ),
  ];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.62;
    out.push(
      g.line(
        Math.cos(a) * r * 1.35,
        Math.sin(a) * r * 1.35,
        Math.cos(a) * r * 1.8,
        Math.sin(a) * r * 1.8,
        po(seed + 2 + i, { stroke: "#e3a422", strokeWidth: 2 }),
      ),
    );
  }
  return out;
};

// Pinned paper sheet, anchor at its center, with a strip of tape on top.
const poster = (wM, hM) => (g, seed, k) => {
  const w = wM * k;
  const h = hM * k;
  return [
    g.rectangle(
      -w / 2,
      -h / 2,
      w,
      h,
      po(seed, { fill: "#fffdf7", fillStyle: "solid", strokeWidth: 2 }),
    ),
    g.rectangle(-w * 0.18, -h / 2 - 0.07 * k, w * 0.36, 0.14 * k, {
      seed: seed + 1,
      stroke: "none",
      fill: "rgba(233,224,190,0.85)",
      fillStyle: "solid",
    }),
  ];
};

// Soft bumper at the end of the room: two pillows against a little wall.
const pillows = () => (g, seed, k) => [
  g.rectangle(
    0.22 * k,
    -0.95 * k,
    0.16 * k,
    0.95 * k,
    po(seed, hatch("#9a97a3", { hachureGap: 5 })),
  ),
  g.ellipse(
    0.11 * k,
    -0.2 * k,
    0.24 * k,
    0.4 * k,
    po(seed + 1, hatch("#7fb2e0", { hachureGap: 3.5 })),
  ),
  g.ellipse(
    0.11 * k,
    -0.6 * k,
    0.24 * k,
    0.4 * k,
    po(seed + 2, hatch("#f2a5c0", { hachureGap: 3.5 })),
  ),
];
