// The rival's brain. He drives a real car with the same physics, tires and engine as yours: everything here only presses the wheel, gas and brake.
// He learns the road first (the fastest line, and how fast each corner can be taken in this car), then follows it, and fights you for the road.
const G = 9.81, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
// how he drives, found by letting him practice thousands of runs: a brush with every number changed a little, keeping what was faster and never crashed
export const SKILL = { look: 5.2889, far: 0.4181, far2: 0.0029, damp: 0.115, calm: 0.6076, late: 0.1071, fast: 0.1356, trail: 1.0447, bite: 1.6473, sense: 0.0406, tail: 0.2635, wash: 1.2478, room: 1.1596, up: 1, down: 0.8296, early: 0.1441, slack: 0.0387, soft: 0.2657, ease: 0.0953, calmShift: 0.0696, wide: 0.0534, strike: 9, dive: 0.06 };
// room: meters he keeps between the middle of his car and the edge of the road. His car is 1.6 m wide
// the fastest way down a road: cut each corner so the whole line bends as little as it can. One number per road point: meters left (+) of the middle... kept as o, + is right, like the road itself
export function racingLine(world) {
  const S = world.S, N = S.length, o = new Float32Array(N), lim = S.map((s) => Math.max(0.2, s.w / 2 - SKILL.room)), X = (i) => S[i].x - S[i].tz * o[i], Z = (i) => S[i].z + S[i].tx * o[i];
  for (const [k, n] of [[12, 60], [8, 60], [5, 80], [3, 100], [2, 120], [1, 160]]) for (let q = 0; q < n; q++) for (let i = 2 * k; i < N - 2 * k; i++) { const s = S[i], x = (4 * (X(i - k) + X(i + k)) - X(i - 2 * k) - X(i + 2 * k)) / 6, z = (4 * (Z(i - k) + Z(i + k)) - Z(i - 2 * k) - Z(i + 2 * k)) / 6; o[i] = clamp(o[i] + 1.1 * (-(x - X(i)) * s.tz + (z - Z(i)) * s.tx), -lim[i], lim[i]); }
  const P = []; for (let i = 0; i < N; i++) P.push({ x: X(i), z: Z(i), o: o[i], lim: lim[i], k: 0, d: 0 });
  for (let i = 0; i < N; i++) { const a = P[Math.max(0, i - 2)], b = P[i], c = P[Math.min(N - 1, i + 2)], x1 = b.x - a.x, z1 = b.z - a.z, x2 = c.x - b.x, z2 = c.z - b.z, l = (Math.hypot(x1, z1) + Math.hypot(x2, z2)) / 2 || 1; b.k = Math.atan2(z1 * x2 - x1 * z2, x1 * x2 + z1 * z2) / l; b.d = i ? Math.hypot(b.x - P[i - 1].x, b.z - P[i - 1].z) : 0; b.up = (S[Math.min(N - 1, i + 2)].y - S[Math.max(0, i - 2)].y) / (S[Math.min(N - 1, i + 2)].s - S[Math.max(0, i - 2)].s || 1); } // k: + bends left
  return P;
}
// how fast this car can be at every point: what the tires hold in the corners, then what the brakes can do before them. push: how much of that he dares to use
export function speeds(line, car, push) {
  const c = car.spec, t = car.tire, N = line.length, load = c.mass * G / 4, grip = t.mu * (t.ends[0][0] + t.ends[1][0]) / 2 * clamp(1 - 0.13 * (load / t.loadRef - 1), 0.55, 1.18), aero = 0.6 * ((car.setup.aeroF || 0) + (car.setup.aeroR || 0)) / c.mass, stop = Math.min(grip * 0.92 * G, (c.brakeF + c.brakeR) * 2 * Math.max(1, t.mu / 1.08) / t.radius / c.mass * 0.95);
  const v = new Float32Array(N), side = (i, u) => Math.max(0.1, grip * (G + aero * u * u)); for (let i = 0; i < N; i++) { const k = Math.max(1e-4, Math.abs(line[i].k)); const u = Math.min(75, Math.sqrt(push * grip * G / Math.max(1e-5, k - push * grip * aero))); v[i] = u * (1 - SKILL.fast * clamp((u - 20) / 20, 0, 1) * clamp(k * 150, 0, 1)); }
  for (let i = N - 2; i >= 0; i--) { const u = v[i + 1], used = Math.min(1, SKILL.trail * u * u * Math.abs(line[i].k) / (push * side(i, u))), a = Math.max(0.8, stop * push * Math.sqrt(1 - used * used) + G * line[i].up); v[i] = Math.min(v[i], Math.sqrt(u * u + 2 * a * line[i + 1].d)); }
  return v;
}
export class Driver {
  constructor(world, car, line, push = 0.9) { this.world = world; this.car = car; this.line = line; this.push = push; this.v = speeds(line, car, push); this.input = { steer: 0, gas: 0, brake: 0, hand: 0 }; this.n = 0; this.i = 0; this.s = 0; this.o = 0; this.shiftO = 0; this.spin = 0; this.t = 0; this.fighting = ''; this.rest = 0; }
  // ---- the fight. foe: { s, o, v } how far along the road you are, where across it, and how fast. Gives back where across the road he wants to be, and the fastest he will go
  fight(foe, i, step) {
    const L = this.line, c = this.car, v = c.forward, gap = foe.s - this.s, hw = (this.w || 6.6) / 2, edge = hw - 0.95, now = L[i], ahead = L[Math.min(L.length - 1, i + Math.round((12 + v * 0.9) / step))], inside = Math.abs(ahead.k) > 0.006 ? -Math.sign(ahead.k) : 0, room = (side) => hw - side * foe.o; // inside: which side of the road the next corner is on. room: how much road is left beside you on that side
    if (gap > 4.6 && gap < 40) { // you are in front. He picks a side early, commits to it, and brakes later than you to get there. If there is only half a gap he puts his nose in it anyway
      const inNow = Math.abs(ahead.k) > 0.006; this.hold = (this.hold || 0) - 1 / 60; if (!this.side || this.hold <= 0) { const score = (q) => room(q) + (inNow && q === inside ? 1.1 : 0) + (q === this.side ? 0.5 : 0) + (Math.sign(this.o - foe.o) === q ? 0.3 : 0); const pick = score(-1) > score(1) ? -1 : 1; if (pick !== this.side) { this.side = pick; this.hold = 1.1; } }
      const side = this.side, shut = (Math.abs(now.k) > 0.012 || inNow) && side !== inside ? 0.3 : 1, near = clamp((SKILL.strike - gap) / 4, 0, 1) * shut, to = clamp(foe.o + side * 1.72, -edge, edge), /* strike: on your bumper first, then out to the side. Round the outside of a corner he only shows his nose */ apart = Math.abs(this.o - foe.o), lined = apart < 1.5, free = gap - 4.45, slowIn = v < 27; this.fighting = 'attack';
      return { o: lerp(now.o, to, near), top: lined ? foe.v + Math.sqrt(2 * 7 * Math.max(0, free)) + (slowIn ? 3.4 : 2) : 99, dive: !slowIn ? 1 : gap < 14 ? 1 + SKILL.dive : 1.015, rush: 1 }; }
    if (gap > -4.6 && gap <= 4.6) { const side = Math.sign(this.o - foe.o) || 1; this.side = side; this.fighting = 'beside'; return { o: clamp(foe.o + side * 1.5, -edge, edge), top: 99, dive: v > 27 ? 1 : gap > 0 ? 1.07 : 1.03, rush: 1 }; } // door to door: he leaves you your car's width and nothing more
    this.side = 0; if (gap <= -4.6 && gap > -16) { const near = clamp((16 + gap) / 8, 0, 1) * clamp((foe.v - v + 3) / 4, 0, 1), straight = clamp(1 - Math.abs(now.k) / 0.02, 0, 1); this.fighting = 'block'; return { o: clamp(lerp(now.o, inside ? lerp(foe.o, inside * edge, 0.35) : foe.o, near * (0.25 + 0.5 * straight)), -edge, edge), top: 99 }; } // you are behind him: he moves to where you want to go
    this.fighting = ''; return null;
  }
  // dt between thoughts is 1/60 s
  think(foe) {
    const c = this.car, S = this.world.S, L = this.line, N = L.length, R = c.R, r = this.world.nearest(c.p[0], c.p[2]); if (r) { this.i = r.i; this.s = r.s; this.o = r.o; this.w = r.w; } else return;
    const v = Math.max(2, c.forward), i = this.i, K = SKILL, look = K.look + v * K.far + v * v * K.far2, step = this.world.length / (N - 1), j = Math.min(N - 1, Math.round(i + look / step)), plan = foe ? this.fight(foe, i, step) : null, drift = clamp((plan ? plan.o - L[i].o : 0) - this.shiftO, -(plan && plan.rush ? 4.6 : 3) / 60, (plan && plan.rush ? 4.6 : 3) / 60); this.shiftO += drift; const q = L[j], s = S[j], o = clamp(q.o + this.shiftO, -q.lim - 0.12, q.lim + 0.12), x = s.x - s.tz * o - c.p[0], z = s.z + s.tx * o - c.p[2], d = Math.hypot(x, z) || 1, left = (x * R[0] + z * R[2]) / d;
    const beta = c.slide, yaw = c.w[1], bend = 2 * left / d; // what the road asks for: a turn of this much per meter
    const want = bend * v, err = want - yaw, spec = c.spec, wb = spec.front - spec.rear, T = c.tire, best = Math.min(spec.maxSteer, Math.atan(wb * T.mu * T.ends[0][0] * 0.92 * G / (v * v + 0.1)) + T.peakAngle * 0.62);
    let angle = Math.atan(wb * bend) * (1 + v * v * 0.0022) + err * K.damp; if (Math.abs(beta) > 0.1) angle += (Math.abs(beta) - 0.1) * Math.sign(beta) * K.calm;
    const h = clamp(angle / best, -1, 1); this.input.steer = Math.sign(h) * Math.pow(Math.abs(h), 1 / 1.12);
    const V = this.v; let go = Math.min(plan ? plan.top : 99, (1 - 0.02 * Math.abs(this.shiftO)) * ((plan && plan.dive) || 1) * Math.min(V[Math.min(N - 1, i + 1)], V[Math.min(N - 1, i + 1 + Math.round(v * K.late / step))])), now = c.speed, W = c.wheels, spin = now < 7 ? Math.max(0, W[c.driven].slipX, W[c.driven + 1].slipX) * 0.45 : Math.max(W[c.driven].slip, W[c.driven + 1].slip), /* leaving the line: a little wheelspin is fine */ wash = Math.max(W[0].slip, W[1].slip);
    const lost = Math.max(0, Math.abs(this.o - clamp(L[i].o + this.shiftO, -L[i].lim, L[i].lim)) - 0.5); go *= 1 - Math.min(0.2, K.wide * lost); const over = now - go, out = Math.max(go, Math.min(plan ? plan.top : 99, V[Math.min(N - 1, i + 1 + Math.round(v * K.early / step))] >= V[Math.min(N - 1, i + 1)] ? V[Math.min(N - 1, i + 1 + Math.round(v * K.early / step))] : 0)); this.input.brake = over > K.soft && now > out ? clamp(0.25 + over * 0.55, 0, 1) : 0; this.input.gas = now < out + K.slack && /* out: once the road opens up he is already on the gas */ spin + (spin - this.spin) * 60 * K.sense < K.bite && (now < 7 || wash < K.wash) && Math.abs(beta) < K.tail ? 1 : 0; this.spin = spin; this.gears(go); if (this.input.brake) this.input.brake *= clamp(1 - (Math.abs(beta) - K.ease) / 0.1, 0.1, 1); // the back is coming round: off the brake, in time
  }
  // his own right hand: the lowest gear that will not run out of revs, and never a shift in the middle of braking for nothing
  gears(go) {
    const c = this.car; if (c.auto || c.shiftT > 0 || c.gear < 1) { if (c.gear < 1 && c.shiftT <= 0) c.shift(1); return; } this.rest -= 1 / 60; const K = SKILL, road = c.forward / c.tire.radius * 9.5493, at = (g) => road * c.ratio(g), top = c.spec.limiter;
    if (c.gear < 5 && (at(c.gear) > top * K.up || c.rpm > top * 1.0 && at(c.gear) > top * 0.9) && !this.input.brake) { c.shift(1); this.rest = 0.35; return; }
    if (c.gear > 1 && this.rest <= 0 && Math.abs(c.slide) < K.calmShift && Math.max(c.wheels[2].slip, c.wheels[3].slip) < 1.15) { const slow = Math.min(c.speed, this.input.brake ? Math.max(go, c.speed - 2.5) : c.speed) / Math.max(1, c.speed); if (at(c.gear - 1) < top * (this.input.brake ? 1.0 : K.down) && at(c.gear - 1) * slow < top * K.down) { c.shift(-1); this.rest = 0.12; } } }
  step(foe) { if (this.n++ % 4 === 0) this.think(foe); return this.input; }
}
