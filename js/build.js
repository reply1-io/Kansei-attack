// What the parts do to the car: turns the list of fitted parts into the numbers the physics uses. With everything stock it hands back the stock car untouched.
import { ENGINES, STOCK_ENGINE_KG, AERO, FLARE_DRAG } from './catalog.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const GAPS = [700, 520, 400, 310, 250, 190, 140, 100, 70, 45]; // limiter speed 1 to 10: how far the revs fall before it fires again
export const BOOST = { small: { gain: 0.45, spool: 2700, range: 1500, lag: 0.35 }, big: { gain: 1, spool: 3900, range: 1600, lag: 0.85 }, super: { gain: 0.35, belt: true, spool: 0, range: 5200, lag: 0.06 } };
export const boostAt = (b, rpm) => { const k = clamp((rpm - b.spool) / b.range, 0, 1); return b.belt ? 0.45 + 0.55 * k : k * k * (3 - 2 * k); };
const read = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) { const [a, p] = t[i - 1], [b, q] = t[i]; return p + (q - p) * (x - a) / (b - a); } const [a, p] = t[t.length - 2], [b, q] = t[t.length - 1]; return Math.max(q * 0.35, q + Math.min(0, q - p) * (x - b) / (b - a)); };
export function aeroOf(fit) { const w = AERO[fit.wing]; let f = 0, r = 0, drag = fit.flares ? FLARE_DRAG : 0; if (w) { const a = w.lb * 4.448 / (0.6 * 44.7 ** 2); if (w.end === 'front') f += a; else r += a; drag += a / w.ld; } return { f, r, drag }; }
export const kgOf = (fit) => (ENGINES[fit.engine] ? ENGINES[fit.engine].kg - STOCK_ENGINE_KG : 0);
export function specOf(base, s) {
  const m = s.mods, bias = s.brakeBias ?? 0.67; if (!m) return base; const plain = (k, v) => m[k] === v;
  if (plain('engine', 'm20') && plain('intake', 'stock') && plain('bore', 'stock') && plain('cams', 'stock') && plain('turbo', 'none') && plain('ecu', 'stock') && plain('gearbox', 'stock') && plain('diff', 'lsd') && plain('brakes', 'stock') && plain('handbrake', 'stock') && plain('angle', 'stock') && bias === 0.67 && !s.drag) return base;
  const e = ENGINES[m.engine], T = e ? e.torque : base.torque, stockLimit = e ? e.limiter : base.limiter, red = stockLimit - 100, extra = m.ecu === 'tuned' ? s.revLimit : 0, limiter = stockLimit + extra;
  const grow = m.bore === 'big' ? 1 / (e ? e.liters : 2.5) : 0, low = m.cams === 'track' ? 0.14 : m.cams === 'street' ? 0.04 : 0, top = m.cams === 'track' ? 0.16 : m.cams === 'street' ? 0.08 : 0, torque = []; let peak = 0;
  for (let r = 0; r <= limiter + 500; r += 100) { let n = read(T, r); const x = r / red; n *= (1 + grow * (0.95 - 0.35 * ease(0.45, 1, x))) * (1 - low * (1 - ease(0.28, 0.58, x)) + top * ease(0.55, 0.92, x)); if (m.intake === 'itb') n += 20 * ease(1500, 3200, r) - 3 * ease(5000, 6500, r); else if (m.intake === 'pod') n += 6 * ease(3500, 6800, r); torque.push([r, n]); peak = Math.max(peak, n); }
  const boost = BOOST[m.turbo] || null, k = m.brakes === 'bbk' ? 1.3 : 1, total = base.brakeF + base.brakeR;
  return { ...base, torque, limiter, redline: limiter - 100, resume: limiter - (m.ecu === 'tuned' ? GAPS[clamp(Math.round(s.limiterSpeed), 1, 10) - 1] : 250), idle: (e ? e.idle : base.idle) + (m.cams === 'track' ? 180 : m.cams === 'street' ? 60 : 0), engineInertia: e ? e.inertia : base.engineInertia, boost, clutch: Math.max(base.clutch, peak * (boost ? 1 + boost.gain : 1) * 1.6),
    gears: m.gearbox === 'close' ? [3.35, 2.17, 1.58, 1.24, 1] : base.gears, lsdPreload: m.diff === 'open' ? 0 : m.diff === 'welded' ? 1e5 : base.lsdPreload, lsdLock: m.diff === 'open' ? 0 : base.lsdLock, maxSteer: base.maxSteer * (m.angle === 'full' ? 58 / 36 : m.angle === 'kit' ? 48 / 36 : 1),
    brakeF: (bias === 0.67 ? base.brakeF : total * bias) * k, brakeR: (bias === 0.67 ? base.brakeR : total * (1 - bias)) * k, handbrake: m.handbrake === 'hydro' ? 3400 : base.handbrake, dragArea: base.dragArea + (s.drag || 0) };
}
// a full-throttle pull with the turbo at full song: power and torque at every hundred revs
export function dyno(spec) { const pts = []; let hp = { v: 0, rpm: 0 }, nm = { v: 0, rpm: 0 }; for (let r = 1000; r <= spec.limiter; r += 100) { let n = read(spec.torque, r); if (spec.boost) n *= 1 + spec.boost.gain * boostAt(spec.boost, r); const h = n * r / 9549 * 1.341; pts.push([r, n, h]); if (h > hp.v) hp = { v: h, rpm: r }; if (n > nm.v) nm = { v: n, rpm: r }; } return { pts, hp, nm }; }
