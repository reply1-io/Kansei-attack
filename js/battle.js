// Racing another driver (who they all are: js/teams.js). He (js/driver.js) gets a real car, built exactly like yours, and the same road at the same time.
// Also here: the two cars touching, and the time he sets on his own, which is what the Kansei medal is worth in your car.
import { Car, STEP } from './physics.js';
import { BASE } from './cars.js';
import { Driver, racingLine } from './driver.js';
export const PUSH = 0.85, CUSHION = 0.9; // PUSH: how much of the grip he dares to use. CUSHION: seconds added to his own time for the medal, so he always earns it
export const NERVE = { kuromori: 0.95, hebi: 0.96, oboro: 0.88, kasumi: 0.87, tsukikage: 0.85 }; // how hard he dares to go on each road. If your car is a handful there, he backs off a little until he can finish clean
export const EASE = { kuromori: 1.04, hebi: 1.035, oboro: 1.013, kasumi: 1.01, tsukikage: 1.014 }; // the Kansei medal is his own time, made this much longer, so he always earns it with a little in hand
export const medalTime = (world, t) => Math.ceil(t * (EASE[world.id] || 1.01) + CUSHION);
export const LINE = { from: 52, end: 26 }; // the start line, and how far before the end of the road the finish is
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), sizeOf = (c) => { const b = c.spec.box; return b ? { x: b.x, z: (b.front - b.rear) / 2, mid: (b.front + b.rear) / 2 } : { x: 0.82, z: 2.12, mid: -0.12 }; };
// two cars touching: both are boxes seen from above. A shove and a scrape, and both cars feel all of it
export function touch(a, b) {
  const dx = b.p[0] - a.p[0], dz = b.p[2] - a.p[2]; if (dx * dx + dz * dz > 25 || Math.abs(a.p[1] - b.p[1]) > 1.4) return 0;
  const BOX = sizeOf(a), box = (c) => { const R = c.R, l = Math.hypot(R[6], R[8]) || 1, f = [R[6] / l, R[8] / l]; return { c: [c.p[0] + f[0] * BOX.mid, c.p[2] + f[1] * BOX.mid], f, s: [f[1], -f[0]] }; }, A = box(a), B = box(b), D = [B.c[0] - A.c[0], B.c[1] - A.c[1]], dot = (p, q) => p[0] * q[0] + p[1] * q[1];
  let pen = 1e9, n = null; for (const ax of [A.f, A.s, B.f, B.s]) { const r = (q) => Math.abs(dot(q.f, ax)) * BOX.z + Math.abs(dot(q.s, ax)) * BOX.x, d = dot(D, ax), e = r(A) + r(B) - Math.abs(d); if (e <= 0) return 0; if (e < pen) { pen = e; n = d < 0 ? [-ax[0], -ax[1]] : ax; } } // n points from a to b
  let px = 0, pz = 0, m = 0; for (const [p, q] of [[A, B], [B, A]]) for (const i of [-1, 1]) for (const j of [-1, 1]) { const x = p.c[0] + p.f[0] * j * BOX.z + p.s[0] * i * BOX.x, z = p.c[1] + p.f[1] * j * BOX.z + p.s[1] * i * BOX.x, e = [x - q.c[0], z - q.c[1]]; if (Math.abs(dot(e, q.f)) <= BOX.z + 0.01 && Math.abs(dot(e, q.s)) <= BOX.x + 0.01) { px += x; pz += z; m++; } } if (m) { px /= m; pz /= m; } else { px = (A.c[0] + B.c[0]) / 2; pz = (A.c[1] + B.c[1]) / 2; }
  const ra = [px - a.p[0], pz - a.p[2]], rb = [px - b.p[0], pz - b.p[2]], Ia = a.spec.inertia[1], Ib = b.spec.inertia[1], ma = a.spec.mass, mb = b.spec.mass, at = (c, r) => [c.v[0] + c.w[1] * r[1], c.v[2] - c.w[1] * r[0]]; // how fast each car is moving at the spot where they touch
  const hitOn = (d, want) => { const ca = ra[1] * d[0] - ra[0] * d[1], cb = rb[1] * d[0] - rb[0] * d[1], k = 1 / ma + 1 / mb + ca * ca / Ia + cb * cb / Ib, u = at(a, ra), v = at(b, rb), rel = (v[0] - u[0]) * d[0] + (v[1] - u[1]) * d[1]; const j = want(rel, k); a.v[0] -= j * d[0] / ma; a.v[2] -= j * d[1] / ma; a.w[1] -= j * ca / Ia; b.v[0] += j * d[0] / mb; b.v[2] += j * d[1] / mb; b.w[1] += j * cb / Ib; return j; };
  let hard = 0; const j = hitOn(n, (rel, k) => { hard = Math.max(0, -rel); return rel < 0 ? -rel * 1.12 / k : 0; }); if (j > 0) hitOn([n[1], -n[0]], (rel, k) => clamp(-rel / k, -j * 0.22, j * 0.22)); // then the scrape
  const fix = Math.min(0.03, pen * 0.25), q = mb / (ma + mb); a.p[0] -= n[0] * fix * q; a.p[2] -= n[1] * fix * q; b.p[0] += n[0] * fix * (1 - q); b.p[2] += n[1] * fix * (1 - q); if (hard > 1.6) { if (a.blow) a.blow(ra[0], 0, ra[1], -n[0], 0, -n[1], hard); if (b.blow) b.blow(rb[0], 0, rb[1], n[0], 0, n[1], hard); } if (hard > 0.7) { a.hit = Math.max(a.hit, hard * 1.4); b.hit = Math.max(b.hit, hard); } return hard; }
const grid = (world, side) => { const q = world.spawn(12), s = world.S[world.nearest(q.x, q.z).i], o = s.w * 0.22 * side, x = s.x - s.tz * o, z = s.z + s.tx * o; return { x, z, y: world.height(x, z), yaw: q.yaw }; };
const LINES = new WeakMap(), lineOf = (world) => { if (!LINES.has(world)) LINES.set(world, racingLine(world)); return LINES.get(world); };
export class Rival {
  constructor(world, setup, push = NERVE[world.id] || PUSH, who = {}) { this.world = world; const c = this.car = new Car(BASE, setup, world.ground), k = who.power || 1; c.extra = world.contact; if (k !== 1) c.spec = { ...c.spec, torque: c.spec.torque.map(([r, n]) => [r, n * k]), clutch: c.spec.clutch * k };
    this.brain = new Driver(world, c, lineOf(world), push * (who.pace || 1), who.fight); this.reset(); }
  drop(s, speed) { const c = this.car, q = this.world.spawn(s); c.place(q.x, q.y, q.z, q.yaw); this.time = this.t = this.stuck = 0; this.done = false; this.brain.shiftO = 0; this.brain.lane = null; this.brain.park = false; c.v = [Math.sin(q.yaw) * speed, 0, Math.cos(q.yaw) * speed]; for (const w of c.wheels) w.om = speed / c.tire.radius; c.gear = 3; this.brain.think(); } // already rolling, somewhere down the road
  reset() { const q = grid(this.world, -1); this.car.place(q.x, q.y, q.z, q.yaw); this.t = 0; this.time = 0; this.stuck = 0; this.done = false; this.back = 0; this.brain.think(); this.brain.lane = { o: this.brain.o, to: this.brain.s + 11, fresh: true }; }
  get s() { return this.brain.s; }
  step(foe) { // one step of the physics
    const c = this.car, b = this.brain, L = this.world.length; if (c.hold) { c.step({ steer: 0, gas: (this.t += STEP) % 0.9 < 0.5 ? 1 : 0, brake: 0, hand: 1 }); c.v[0] = c.v[2] = 0; return; } // on the line he blips the gas at you
    let input = b.step(this.done ? null : foe); if (this.done) input = c.speed > 1.2 ? { steer: input.steer, gas: 0, brake: 1, hand: 0 } : { steer: 0, gas: 0, brake: 0, hand: 1 }; c.step(input);
    if (this.done) return; if (b.s >= LINE.from) this.time += STEP; if (b.s >= L - LINE.end) { this.done = true; return; }
    const r = c.R[4], q = this.world.S[b.i], ahead = c.R[6] * q.tx + c.R[8] * q.tz; this.stuck = r < 0.3 || (c.speed < 1.2 && this.time > 2) || ahead < -0.2 || Math.abs(b.o) > b.w / 2 + 1.6 ? this.stuck + STEP : 0; if (this.stuck > 1.5) { this.stuck = 0; this.back++; const z = this.world.spawn(Math.max(12, b.s)), g = this.world.S[b.i]; c.place(z.x, z.y, z.z, z.yaw); b.shiftO = 0; void g; } // in the trees or facing the wrong way: back on the road from a standstill, same as you
  }
}
// his time alone on the road in this exact car, driven for real but without drawing it. It works in small bites so the menus never stutter
export class Trial {
  constructor(world, setup, push = NERVE[world.id] || PUSH, who) { this.world = world; this.setup = setup; this.push = push; this.who = who; this.r = new Rival(world, setup, push, who); this.tries = 0; this.result = null; }
  work(ms) { const end = performance.now() + ms; while (!this.result) { for (let i = 0; i < 120 && !this.r.done; i++) this.r.step(null); if (this.r.done && !this.r.back) this.result = { t: this.r.time, push: this.push }; else if (this.r.back || this.r.time > 900) { if (++this.tries > 4) { if (this.r.done || this.r.time > 900) this.result = { t: this.r.time, push: this.push }; else this.r.back = -99; } else { this.push *= 0.93; this.r = new Rival(this.world, this.setup, this.push, this.who); } } if (performance.now() > end) break; } return this.result; } // if a car is too wild to finish clean, he takes it a little easier and goes again
}

// A friend out for a drive on his road. He rolls along, and when you get close he pushes, just for fun. Nobody wins anything
export const EASY = 0.5, CATCH = 15; // how much of the car he uses while he rolls along, and how close (meters) you have to get
// a member of your club. He waits in front of you, then leads the way at your pace, or follows if you go past
export class Member {
  constructor(world, setup, push, who, s) { this.world = world; this.who = who; this.foe = new Rival(world, setup, push, who); const b = this.foe.brain; this.fast = b.v; this.v = b.v = Float32Array.from(b.v); this.hot = false; this.wait = 0; this.out = false; this.place(Math.min(s + 10, world.length - 160), 0); }
  place(s, v) { const f = this.foe; f.drop(s, v); if (!v) { f.car.gear = 1; f.car.hold = true; for (let i = 0; i < 200; i++) { f.car.step({ steer: 0, gas: 0, brake: 0, hand: 1 }); f.car.v[0] = f.car.v[2] = 0; } f.car.hold = false; } this.out = true; }
  think(dt, you, way) { const L = this.world.length, f = this.foe; if (!this.out) { if (way > 0 && you.v > 3) this.wait -= dt; if (this.wait <= 0 && way > 0 && you.s + 70 < L - 200) { this.place(you.s + 70, Math.max(9, you.v * 0.8)); return 'here'; } return ''; }
    const gap = f.s - you.s; f.brain.park = f.s > L - 150; if (gap > 260 || gap < -110 || (f.done && Math.abs(gap) > 45)) { this.out = false; this.wait = 3; return 'gone'; }
    const keep = gap > 0 ? 15 : -13, top = Math.max(0, you.v + Math.max(-7, Math.min(9, (keep - gap) * 0.4))); for (let i = 0; i < this.v.length; i++) this.v[i] = Math.min(this.fast[i], top); return ''; }
  step() { if (this.out) this.foe.step(null); }
}
export class Friend {
  constructor(world, setup, push, who) { this.world = world; this.make = [setup, push]; this.hot = false; this.take(who); this.wait = 2.5; this.out = false; this.age = 0; this.far = 0; }
  take(who) { this.who = who; this.foe = new Rival(this.world, ...this.make, who); this.fast = this.foe.brain.v; this.slow = Float32Array.from(this.fast, (v) => Math.min(19, v * Math.sqrt(EASY))); this.cool(); } // whose turn it is to drive
  // you: { s, o, v }, way: 1 if you are going his way. Called once a picture
  think(dt, you, way) { const L = this.world.length, f = this.foe; if (!this.out) { if (way > 0 && you.v > 3) this.wait -= dt; const s = you.s + 90; if (this.wait <= 0 && way > 0 && s < L - 260) { f.drop(s, 13); this.out = true; this.cool(); return 'here'; } return ''; }
    const gap = f.s - you.s; f.brain.park = f.s > L - 150; if (gap > 420 || gap < -130 || (f.done && Math.abs(gap) > 45)) { this.out = false; this.cool(); this.wait = 12 + Math.random() * 18; return 'gone'; }
    if (f.done) return ''; if (!this.hot && way > 0 && Math.abs(gap) < CATCH) { this.hot = true; f.brain.v = this.fast; this.far = 0; return 'push'; } if (this.hot) { this.far = Math.abs(gap) > 70 ? this.far + dt : 0; if (this.far > 4) { this.cool(); return 'ease'; } } return ''; }
  cool() { this.hot = false; this.foe.brain.v = this.slow; }
  step(you) { if (this.out) this.foe.step(this.hot ? you : null); }
}
