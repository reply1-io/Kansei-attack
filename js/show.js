// The start countdown and the replay. Looks only: both just watch the car.
import { Car } from './physics.js';
import { BASE } from './cars.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);

/* ---------- start: seconds since Drive was pressed ---------- */
// pop-up headlights: down on the line, then up one just behind the other. t: seconds into the start, or nothing when the race is already running. Gives how far up each one is
export const popUp = (t) => [0, 0.07].map((lag) => { if (t === null || t === undefined) return 1; const u = Math.max(0, Math.min(1, (t - 0.45 - lag) / 0.3)); return u * u * (3 - 2 * u); });
export const START = { swing: [1.15, 1.85], go: 4.45, end: 5.4, words: [['READY', 0.62, 2.05], ['3', 2.1, 2.85], ['2', 2.88, 3.62], ['1', 3.66, 4.4]] };
// which word to show and how big: they pop up from nothing, hold, and shrink away; GO! dips, then flies past the camera
export function word(t) {
  for (const [w, a, b] of START.words) if (t >= a && t < b) return [w, Math.min(1, (t - a) / (w === 'READY' ? 0.26 : 0.12), (b - t) / 0.13)];
  const g = t - START.go; if (g < 0 || t > START.end) return null; if (g < 0.6) return ['GO!', Math.min(1, g / 0.12)]; if (g < 0.7) return ['GO!', 1 - (g - 0.6) * 4]; return g < 0.92 ? ['GO!', 0.6 + ((g - 0.7) / 0.22) ** 1.6 * 11] : null;
}
// side view of the car, then a quick swing around to the driving view. chase: the normal camera's place and aim
export function introCamera(cam, t, p, yaw, side, chase, tall) {
  const k = ease(clamp((t - START.swing[0]) / (START.swing[1] - START.swing[0]), 0, 1)); if (k >= 1) return;
  const dx = chase.at[0] - p[0], dz = chase.at[2] - p[2], a1 = Math.atan2(dx, dz), a0 = yaw + side * Math.PI / 2; let d = a1 - a0; d -= Math.round(d / 6.28318) * 6.28318;
  const a = a0 + d * k, r = lerp(tall ? 6.6 : 5, Math.hypot(dx, dz), k); cam.position.set(p[0] + Math.sin(a) * r, lerp(p[1] + 0.35, chase.at[1], k), p[2] + Math.cos(a) * r); cam.lookAt(lerp(p[0], chase.look[0], k), lerp(p[1] + 0.25, chase.look[1], k), lerp(p[2], chase.look[2], k));
}

/* ---------- replay ---------- */
const F = 50, KEEP = 480; // numbers per moment; seconds kept: eight minutes, longer than any full run
const ORDER = ['road', 'road', 'road', 'high', 'front', 'rear', 'heli', 'road', 'road', 'high', 'road', 'rear', 'heli'], LAST = { road: 4.2, high: 4.6, front: 1.9, rear: 2.2, heli: 5.5 };
export class Replay {
  constructor(world, setup, film) { this.world = world; this.max = film ? film.length / F : KEEP * 32; this.buf = film || new Float32Array(F * this.max); this.n = film ? this.max : 0; this.head = 0; this.clock = 0; this.due = 0; this.jump = 1; this.on = false; this.ghost = new Car(BASE, setup, world.ground); this.look = [0, 0, 0]; }
  // a run stored in a file, for the title screen
  load(d) { d.rows.forEach((q, i) => { const o = this.buf.subarray(i * F, i * F + F); q.forEach((v, j) => { o[j] = v / (j < 18 ? d.head[j] : d.wheel[(j - 18) % 8]); }); }); this.n = d.rows.length; this.head = this.n % this.max; return this; }
  // everything so far, oldest first, to keep
  film() { const o = new Float32Array(this.n * F); for (let i = 0; i < this.n; i++) o.set(this.row(i), i * F); return o; }
  clear() { this.n = this.head = 0; this.jump = 1; }
  cut() { this.jump = 1; }
  get seconds() { return this.n > 1 ? this.row(this.n - 1)[0] - this.row(0)[0] : 0; }
  row(i) { const k = (this.head - this.n + i + this.max * 2) % this.max; return this.buf.subarray(k * F, k * F + F); }
  record(car, dt) {
    if (this.clock > 3000) { this.clock = 0; this.clear(); } this.clock += dt; if (this.clock < this.due && this.clock > this.due - 1) return; this.due = this.clock + 1 / 31;
    const o = this.buf, k = this.head * F; let j = k; o[j++] = this.clock; for (const a of [car.p, car.q, car.v]) for (const x of a) o[j++] = x; for (const x of [car.eng, car.gear, car.brake, car.load, car.cut ? 1 : 0, car.shiftT, this.jump]) o[j++] = x; this.jump = 0;
    for (const w of car.wheels) for (const x of [w.drop, w.steer, w.spin, w.slip, w.slipX, w.slipY, w.load, w.surf]) o[j++] = x; this.head = (this.head + 1) % this.max; this.n = Math.min(this.max, this.n + 1);
    while (this.n > 2 && this.clock - this.row(0)[0] > KEEP) this.n--;
  }
  // put the ghost car where the real one was, t seconds into the recording
  pose(t) {
    t += this.row(0)[0]; let a = 0, b = this.n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (this.row(m)[0] <= t) a = m; else b = m; } const A = this.row(a), B = this.row(b), f = B[18 - 1] ? 0 : clamp((t - A[0]) / Math.max(1e-4, B[0] - A[0]), 0, 1), g = this.ghost, m = (i) => A[i] + (B[i] - A[i]) * f;
    for (let i = 0; i < 3; i++) { g.p[i] = m(1 + i); g.v[i] = m(8 + i); } const s = A[4] * B[4] + A[5] * B[5] + A[6] * B[6] + A[7] * B[7] < 0 ? -1 : 1; let l = 0; for (let i = 0; i < 4; i++) { g.q[i] = A[4 + i] * (1 - f) + B[4 + i] * s * f; l += g.q[i] ** 2; } l = Math.sqrt(l) || 1; for (let i = 0; i < 4; i++) g.q[i] /= l; g.rot();
    g.eng = m(11); g.gear = g.want = A[12]; g.brake = m(13); g.load = m(14); g.cut = A[15] > 0; g.shiftT = A[16];
    g.wheels.forEach((w, i) => { const o = 18 + i * 8; w.drop = m(o); w.steer = m(o + 1); w.spin = Math.abs(B[o + 2] - A[o + 2]) > 6 ? B[o + 2] : m(o + 2); w.slip = m(o + 3); w.slipX = m(o + 4); w.slipY = m(o + 5); w.load = m(o + 6); w.surf = A[o + 7]; }); return g;
  }
  start(setup) { this.ghost.setSetup(setup); this.len = this.seconds; this.t = 0; this.on = true; this.shots = []; this.plan = { t: 0, i: 0, flip: 1 }; this.direct(8); this.shot = null; this.pose(0); }
  stop() { this.on = false; }
  spot(t) { const g = this.pose(clamp(t, 0, this.len)); return [g.p[0], g.p[1] + 0.2, g.p[2], Math.atan2(g.R[6], g.R[8])]; }
  // plan the shots a little before they play: each roadside camera is tried in many places and the one that sees the car longest wins
  direct(until) {
    const W = this.world, S = W.S; let { t, i, flip } = this.plan;
    while (t < this.len - 0.05 && t < until) {
      let kind = ORDER[i++ % ORDER.length], d = LAST[kind]; if (this.len - t - d < 2) d = this.len - t; const path = Array.from({ length: 11 }, (_, k) => this.spot(t + d * k / 10)), far = Math.hypot(path[10][0] - path[0][0], path[10][2] - path[0][2]); let best = null;
      const seen = (c, move) => path.reduce((n, q) => n + (W.blocked(move ? c(q) : c, q) ? 0 : 1), 0) / 11;
      if ((kind === 'road' || kind === 'high') && far > 14) {
        for (const at of [0.5, 0.62, 0.75]) { const q = path[Math.round(at * 10)], r = W.nearest(q[0], q[2]); if (!r) continue; const s = S[r.i]; for (const sg of [flip, -flip]) for (const [off, h] of kind === 'high' ? [[3, 5.5], [2.2, 4.2], [3.4, 7]] : [[1.5, 1.3], [0.7, 0.75], [2.4, 1.9]]) {
          const o = sg * (s.w / 2 + off), x = s.x - s.tz * o, z = s.z + s.tx * o, y = Math.max(W.height(x, z), s.y - 0.4) + h, c = [x, y, z], near = Math.min(...path.map((p) => Math.hypot(p[0] - x, p[1] - y, p[2] - z))); if (near < 1.9 || W.height(x, z) > s.y + 3) continue;
          const v = seen(c) - (sg === flip ? 0 : 0.06) - Math.abs(at - 0.62) * 0.2 - (near > 7 ? 0.1 : 0) - (W.crowd(x, z) < 7 && kind === 'road' ? 0.3 : 0); if (!best || v > best.v) best = { kind, v, c }; } }
        if (!best || best.v < 0.55) { best = null; kind = 'heli'; }
      } else if (kind === 'road' || kind === 'high') kind = far > 3 ? 'rear' : 'heli';
      if (kind === 'heli') { for (let k = 0; k < 10; k++) { const a = path[0][3] + 2.2 + k * 0.628, c = (q) => [q[0] + Math.sin(a) * 13, q[1] + 6.8, q[2] + Math.cos(a) * 13], v = seen(c, 1) - k * 0.01; if (!best || v > best.v) best = { kind, v, a }; } }
      if (!best) best = { kind }; flip = -flip; this.shots.push({ ...best, kind, from: t, to: t + d }); t += d;
    }
    this.plan = { t, i, flip };
  }
  step(dt) { this.t += dt; if (this.t >= this.len) this.t = 0; if (this.plan.t < this.len - 0.05 && this.plan.t < this.t + 5) this.direct(this.plan.t + 0.1); return this.pose(this.t); }
  get fade() { return clamp(Math.min(this.t / 0.4, (this.len - this.t) / 0.7), 0, 1); }
  camera(cam, dt, tall) {
    const g = this.ghost, p = g.p, W = this.world, s = this.shots.find((q) => this.t < q.to) || this.shots[0], fresh = s !== this.shot || this.t < 0.02, k = fresh ? 1 : 1 - Math.exp(-dt * 9), yaw = Math.atan2(g.R[6], g.R[8]); this.shot = s; let fov = tall ? 62 : 46, c;
    const aim = [p[0], p[1] + 0.15, p[2]]; if (fresh || Math.hypot(aim[0] - this.look[0], aim[2] - this.look[2]) > 12) this.look = aim; else for (let i = 0; i < 3; i++) this.look[i] += (aim[i] - this.look[i]) * k; // the camera pans a touch late, like someone holding it
    if (s.kind === 'front' || s.kind === 'rear') { let d = yaw - (fresh ? yaw : this.yaw); d -= Math.round(d / 6.28318) * 6.28318; if (fresh) { const n = W.nearest(p[0], p[2]), q = n && W.S[n.i]; this.sgn = q && n.o * (q.tx * Math.sin(yaw) + q.tz * Math.cos(yaw)) < 0 ? -1 : 1; } this.yaw = fresh ? yaw : this.yaw + d * (1 - Math.exp(-dt * 6)); const u = (this.t - s.from) / (s.to - s.from), a = this.yaw + (s.kind === 'front' ? this.sgn * (0.62 - u * 0.3) : Math.PI - this.sgn * (0.5 - u * 0.25)), r = tall ? 5.2 : 4.1; c = [p[0] + Math.sin(a) * r, p[1] + 0.75, p[2] + Math.cos(a) * r]; c[1] = Math.max(c[1], W.height(c[0], c[2]) + 0.5); this.look = aim; }
    else if (s.kind === 'heli') { const a = s.a + (this.t - s.from) * 0.05; c = [this.look[0] + Math.sin(a) * 13, this.look[1] + 6.8, this.look[2] + Math.cos(a) * 13]; c[1] = Math.max(c[1], W.height(c[0], c[2]) + 2.5); }
    else { c = s.c; const d = Math.hypot(c[0] - p[0], c[2] - p[2]); fov = clamp(2 * Math.atan(5.2 / d) * 57.3, tall ? 34 : 24, tall ? 72 : 56); }
    cam.fov = fov; cam.position.set(...c); cam.lookAt(...this.look); cam.updateProjectionMatrix();
  }
}
