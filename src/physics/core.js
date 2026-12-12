export const G = 9.81;
export const DT = 1 / 240;
export const EPS = 1e-9;

// Velocity step under constant deceleration that never reverses direction.
export function brake(v, decel, dt) {
  if (v <= 0) return { v: 0, dx: 0 };
  const dv = decel * dt;
  if (dv >= v) return { v: 0, dx: (v * v) / (2 * decel) };
  return { v: v - dv, dx: v * dt - 0.5 * decel * dt * dt };
}

// Time to fall a height h starting with vertical speed vy (up is positive).
export function fallTime(h, vy = 0) {
  return (vy + Math.sqrt(vy * vy + 2 * G * h)) / G;
}

export function clamp(x, lo, hi) {
  return Math.min(hi, Math.max(lo, x));
}

// Samples recorded by a simulation, looked up by time with linear interpolation.
export function timeline(frames, events, outcome) {
  const end = frames[frames.length - 1].t;
  function at(t) {
    if (t <= 0) return frames[0];
    if (t >= end) return frames[frames.length - 1];
    const i = Math.min(frames.length - 2, Math.floor(t / (frames[1].t - frames[0].t)));
    const a = frames[i];
    const b = frames[i + 1];
    const k = (t - a.t) / (b.t - a.t || 1);
    const out = {};
    for (const key in a) {
      out[key] = typeof a[key] === "number" ? a[key] + (b[key] - a[key]) * k : a[key];
    }
    return out;
  }
  return { frames, events, outcome, end, at };
}
