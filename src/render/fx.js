import { COLORS } from "./pencil.js";
import { brick } from "./props.js";

const MAX = 160;

// Pooled particles: bricks, dust puffs, wood chips, speed lines.
export function createFx(pencil) {
  const pool = Array.from({ length: MAX }, () => ({ alive: false }));
  const trails = new Map();

  function spawn(p) {
    const slot = pool.find((q) => !q.alive);
    if (!slot) return;
    Object.assign(
      slot,
      { alive: true, rot: 0, vr: 0, life: 1, age: 0, g: 9.81, w: 0.2, h: 0.12 },
      p,
    );
  }

  function burstBricks(x, y, dir = 1, n = 14) {
    for (let i = 0; i < n; i++) {
      spawn({
        kind: "brick",
        x: x + (Math.random() - 0.5) * 0.3,
        y: y + Math.random() * 1.6,
        vx: dir * (1.5 + Math.random() * 4),
        vy: 1 + Math.random() * 4,
        vr: (Math.random() - 0.5) * 14,
        life: 2.6,
        w: 0.22 + Math.random() * 0.12,
        h: 0.12,
      });
    }
    dust(x, y + 0.6, 10);
  }

  function dust(x, y, n = 6, spread = 1) {
    for (let i = 0; i < n; i++) {
      spawn({
        kind: "dust",
        x: x + (Math.random() - 0.5) * 0.4 * spread,
        y: y + Math.random() * 0.3,
        vx: (Math.random() - 0.5) * 2.4 * spread,
        vy: 0.4 + Math.random() * 1.2,
        g: -0.2,
        life: 0.9 + Math.random() * 0.6,
        r: 0.06 + Math.random() * 0.1,
      });
    }
  }

  function chips(x, y, n = 6, color = COLORS.gold) {
    for (let i = 0; i < n; i++) {
      spawn({
        kind: "chip",
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: 1 + Math.random() * 3,
        vr: (Math.random() - 0.5) * 20,
        life: 1.2,
        color,
      });
    }
  }

  function step(dt, floor = () => 0) {
    for (const p of pool) {
      if (!p.alive) continue;
      p.age += dt;
      if (p.age > p.life) {
        p.alive = false;
        continue;
      }
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      const f = floor(p.x);
      if (p.kind !== "dust" && p.y < f + p.h / 2) {
        p.y = f + p.h / 2;
        p.vy *= -0.3;
        p.vx *= 0.6;
        p.vr *= 0.5;
      }
      if (p.kind === "dust") p.r += dt * 0.35;
    }
  }

  function draw() {
    const { ctx } = pencil;
    for (const p of pool) {
      if (!p.alive) continue;
      const fade = Math.min(1, (p.life - p.age) / 0.4);
      if (p.kind === "brick") {
        pencil.put(`brick${p.w.toFixed(2)}`, brick(p.w, p.h), p.x, p.y, p.rot, {
          alpha: fade,
        });
      } else if (p.kind === "dust") {
        ctx.save();
        ctx.globalAlpha = 0.25 * fade;
        ctx.strokeStyle = COLORS.soft;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(pencil.sx(p.x), pencil.sy(p.y), p.r * pencil.px(), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.kind === "chip") {
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(pencil.sx(p.x), pencil.sy(p.y));
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.strokeStyle = COLORS.ink;
        ctx.fillRect(-4, -2, 8, 4);
        ctx.strokeRect(-4, -2, 8, 4);
        ctx.restore();
      }
    }
  }

  // Ghost copies behind fast objects, like a flip-book smear.
  function trail(id, x, y, rot, speed, t) {
    let tr = trails.get(id);
    if (!tr) trails.set(id, (tr = { pts: [], last: -1 }));
    if (speed > 2.5 && t - tr.last > 0.035) {
      tr.pts.push({ x, y, rot, t });
      tr.last = t;
    }
    while (tr.pts.length && (t - tr.pts[0].t > 0.22 || tr.pts.length > 6)) tr.pts.shift();
    if (speed <= 2.5 && tr.pts.length) tr.pts.shift();
    return tr.pts;
  }

  function speedLines(x, y, vx, len = 0.8) {
    const { ctx } = pencil;
    if (Math.abs(vx) < 3) return;
    ctx.save();
    ctx.strokeStyle = COLORS.soft;
    ctx.globalAlpha = Math.min(0.6, Math.abs(vx) / 20);
    ctx.lineWidth = 1.4;
    ctx.lineCap = "round";
    const dir = -Math.sign(vx);
    for (let i = 0; i < 3; i++) {
      const yy = y + (i - 1) * 0.18;
      const x0 = x + dir * (0.5 + i * 0.12);
      ctx.beginPath();
      ctx.moveTo(pencil.sx(x0), pencil.sy(yy));
      ctx.lineTo(pencil.sx(x0 + dir * len * (1 - i * 0.2)), pencil.sy(yy));
      ctx.stroke();
    }
    ctx.restore();
  }

  function clear() {
    pool.forEach((p) => (p.alive = false));
    trails.clear();
  }

  return { burstBricks, dust, chips, step, draw, trail, speedLines, clear };
}
