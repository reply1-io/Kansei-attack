// Kansei Attack car physics. A full rigid body on four sprung wheels, stepped 240 times a second.
// No canned drifting: oversteer, understeer, roll, dive and squat all come from load on the tires.
// Body axes: +x left, +y up, +z forward. Units: meters, kilograms, seconds, newtons.

import { specOf, boostAt } from './build.js';
export const STEP = 1 / 240;
const ALIGN = 0.75, SQZ = 1.4, HELP = 2.8, CALM = 1.5, REAR = 0.96; // how much the wheel self-steers in a slide, and how fast the last third of the gas goes on
const G = 9.81, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
export const RPM = 60 / (2 * Math.PI);

// 1980s BMW 325i two-door, stock. Same published numbers Art of Touge uses.
export const E30 = {
  name: 'E30 325i', drive: 'rwd', mass: 1230, inertia: [1650, 1950, 470], // pitch, yaw, roll
  front: 1.18, rear: -1.39, trackF: 1.407, trackR: 1.415, cgHeight: 0.5, rollCenter: [0.07, 0.1],
  dragArea: 0.66, maxSteer: 0.63, wheelInertia: 1.0,
  torque: [[0, 110], [800, 160], [1500, 182], [2500, 200], [3500, 214], [4300, 222], [5000, 218], [5800, 208], [6300, 196], [6600, 186], [7000, 165]],
  engineInertia: 0.22, friction: 22, frictionPerRpm: 0.008, idle: 900, redline: 6500, limiter: 6600, resume: 6350,
  gears: [3.83, 2.2, 1.4, 1.0, 0.81], reverse: 3.46, final: 3.73, efficiency: 0.9, clutch: 340,
  brakeF: 1800, brakeR: 900, handbrake: 1900, lsdPreload: 60, lsdLock: 0.3,
};

// Everything the V2 shop will change lives here as plain numbers.
export const STOCK = {
  springF: 22, springR: 23,       // N/mm at the wheel
  dampF: 10, dampR: 10,           // clicks, 1 to 30
  barF: 11, barR: 4.5,              // sway bars, N/mm at the wheel
  strutF: 0, strutR: 0,           // strut bars, 0 or 1
  heightF: 0, heightR: 0,         // mm, below zero is lower
  tireWidth: 195, sidewall: 65, rim: 14, rimWidth: 6.5, treadwear: 300,
  addF: 0, addR: 0,               // mm of extra tire width, front and rear, on top of tireWidth
  offF: 0, offR: 0,               // wheel offset: mm each wheel sits further out than stock
  camF: 0, camR: 0,               // camber in degrees. Below zero: the top of the wheel leans in
  kg: 0,                          // weight added or saved by parts
  gearbox: 0,                     // 1: sequential, shifts in about a third of the time
  stretch: 0,                     // 1: a narrower tire pulled over the rim
  aeroF: 0, aeroR: 0,             // downforce area
  brakeBias: 0.67,                // how much of the braking the front does
  revLimit: 0, limiterSpeed: 5, popAmount: 4, popSpeed: 5, flames: 0, // a tuned ECU opens these
  steerSpeed: 1, assist: 1,       // feel settings, not parts
};

export function tireModel(s) {
  const radius = (s.rim * 25.4 / 2 + s.tireWidth * s.sidewall / 100) / 1000;
  const stretch = Math.max(0, s.rimWidth * 25.4 / s.tireWidth - 0.92);           // rim much wider than the tread
  const wall = clamp(s.sidewall, 25, 75);
  // each end's own width: grip and load it can carry, compared with the base tire. Exactly 1 when nothing is added
  const muOf = (w) => (1 + (w - 195) * 0.0007) * (1 - Math.max(0, s.rimWidth * 25.4 / w - 0.92) * 0.6), end = (a) => (a ? [muOf(s.tireWidth + a) / muOf(s.tireWidth), (s.tireWidth + a) / s.tireWidth] : [1, 1]);
  return {
    ends: [end(s.addF), end(s.addR)],
    radius,
    mu: 0.99 * Math.pow(300 / s.treadwear, 0.26) * (1 + (s.tireWidth - 195) * 0.0007) * (1 - stretch * 0.6),
    loadRef: 3017 * s.tireWidth / 195,
    peakAngle: lerp(0.115, 0.165, (wall - 25) / 50),                              // tall sidewalls lean further before they let go
    peakSlip: 0.09, slide: 0.77, relax: lerp(0.22, 0.42, (wall - 25) / 50),
  };
}
const flat = (deg) => { const u = (deg + 3) / 4; return 1 - 0.07 * u * u / (1 + 0.45 * u * u); }; // how much sideways grip a leaning tire has. Best with the top about 3 degrees in
// How hard the front tires still pull into the corner while you hold the button, by slide angle (radians). A driver unwinds the wheel as the
// back steps out. So small slides settle around 11 degrees, and a flick past 20 settles again as a real drift. Past 35 degrees you are on your own.
const WIND = [[0.14, 1], [0.22, 0.35], [0.3, 0], [0.33, 0], [0.38, 0.6], [0.5, 0.5], [0.58, 0], [0.75, -0.9]];
const bite = (a) => { const t = WIND; if (a <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (a <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (a - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1]; };
const curve = (s, slide) => (s < 1 ? s * (2 - s) : slide + (1 - slide) / (1 + (s - 1) * (s - 1) * 0.1));
export function torqueAt(t, rpm) { for (let i = 1; i < t.length; i++) if (rpm <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (rpm - t[i - 1][0]) / (t[i][0] - t[i - 1][0])); return t[t.length - 1][1] * 0.8; }

export class Car {
  constructor(spec, setup, ground) {
    this.spec = spec; this.ground = ground;
    this.p = [0, 0, 0]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [0, 0, 0, 1];
    this.wheels = [0, 1, 2, 3].map((i) => ({ front: i < 2, side: i % 2 ? -1 : 1, om: 0, spin: 0, dx: 0, dy: 0, load: 0, comp: 0, drop: 0.5, slip: 0, slipX: 0, slipY: 0, surf: 0, steer: 0, y: 0 }));
    this.auto = false; this.gear = 1; this.want = 1; this.shiftT = 0; this.eng = spec.idle / RPM; this.cut = false; this.load = 0;
    this.gas = 0; this.brake = 0; this.steer = 0; this.hands = 0; this.holdT = 0; this.hit = 0; this.autoT = 0; this.acc = [0, 0, 0]; this.drive = 0; this.boost = 0;
    this.beta0 = this.betaV = 0; this.setSetup(setup); this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  }
  setSetup(s) {
    const base = specOf(this.base || (this.base = this.spec), s); this.spec = s.offF || s.offR || s.kg ? { ...base, mass: base.mass + (s.kg || 0), trackF: base.trackF + s.offF / 500, trackR: base.trackR + s.offR / 500 } : base; // wheels further out make the track wider
    const c = this.spec, t = this.tire = tireModel(s); this.setup = s;
    const L = c.front - c.rear, wf = c.mass * G * -c.rear / L / 2, wr = c.mass * G * c.front / L / 2;
    this.ax = [true, false].map((f) => {
      const k = (f ? s.springF : s.springR) * 1000, load = f ? wf : wr, click = f ? s.dampF : s.dampR, m = load / G;
      return { k, c: 2 * (0.14 + click * 0.028) * Math.sqrt(k * m) * 1, bar: (f ? s.barF : s.barR) * 1000 * ((f ? s.strutF : s.strutR) ? 1.08 : 1), settle: load / k,
        free: c.cgHeight + (t.radius - 0.305) + (f ? s.heightF : s.heightR) / 1000 + load / k, stop: load / k + Math.max(0.03, 0.1 + (f ? s.heightF : s.heightR) / 1000) };
    });
  }
  place(x, y, z, yaw) {
    this.p = [x, y + this.ax[0].free - this.ax[0].settle + 0.02, z]; this.v = [0, 0, 0]; this.w = [0, 0, 0]; this.q = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)];
    for (const w of this.wheels) w.om = w.dx = w.dy = 0;
    this.gear = this.want = 1; this.shiftT = 0; this.steer = this.gas = this.brake = this.hands = 0; this.eng = this.spec.idle / RPM; this.rot();
  }
  rot() { const [x, y, z, w] = this.q, R = this.R; R[0] = 1 - 2 * (y * y + z * z); R[1] = 2 * (x * y + z * w); R[2] = 2 * (x * z - y * w); R[3] = 2 * (x * y - z * w); R[4] = 1 - 2 * (x * x + z * z); R[5] = 2 * (y * z + x * w); R[6] = 2 * (x * z + y * w); R[7] = 2 * (y * z - x * w); R[8] = 1 - 2 * (x * x + y * y); }
  get forward() { const R = this.R, v = this.v; return v[0] * R[6] + v[1] * R[7] + v[2] * R[8]; }
  get sideways() { const R = this.R, v = this.v; return v[0] * R[0] + v[1] * R[1] + v[2] * R[2]; }
  get speed() { return Math.hypot(this.v[0], this.v[1], this.v[2]); }
  get slide() { const f = this.forward; return Math.abs(f) < 3 ? 0 : Math.atan2(this.sideways, Math.abs(f)); } // + = sliding left
  get rpm() { return this.eng * RPM; }
  ratio(g) { return g === 0 ? 0 : (g < 0 ? -this.spec.reverse : this.spec.gears[g - 1]) * this.spec.final; }
  shift(d) { if (this.shiftT > 0) return false; const g = clamp(this.gear + d, -1, 5); if (g === this.gear) return false;
    if (g > 0 && d < 0 && Math.abs(this.axle()) * this.ratio(g) * RPM > this.spec.limiter + 250) return false;
    if (g < 0 && this.forward > 2) return false; if (g > 0 && this.forward < -2) return false;
    this.want = g; this.shiftT = (d > 0 ? 0.24 : 0.2) * (this.setup.gearbox ? 0.35 : 1); return true; }
  axle() { return (this.wheels[2].om + this.wheels[3].om) / 2; }

  step(input) {
    const dt = STEP, c = this.spec, S = this.setup, T = this.tire, W = this.wheels, R = this.R, v = this.v, w = this.w, p = this.p, fwd = this.forward, spd = Math.abs(fwd);
    // ---- automatic gearbox: picks gears, and brake becomes reverse from a stop
    let gasIn = input.gas, brakeIn = input.brake;
    if (this.auto) {
      if (this.gear < 0) { [gasIn, brakeIn] = [brakeIn, gasIn]; if (fwd > -0.6 && input.gas && !input.brake) { this.gear = this.want = 1; this.shiftT = 0; } }
      else {
        this.holdT = spd < 0.5 && input.brake && !input.gas ? this.holdT + dt : 0;
        if (this.holdT > 0.35) { this.gear = this.want = -1; this.holdT = 0; }
        if (this.gear === 0) this.gear = this.want = 1;
        this.autoT -= dt; const r = Math.max(this.rpm, 0), road = fwd / T.radius;
        if (this.shiftT <= 0 && this.autoT <= 0 && this.gear > 0) {
          const up = lerp(3000, c.limiter - 250, this.gas), rr = road * this.ratio(this.gear) * RPM;
          if (this.gear < 5 && r > up && rr > up * 0.86) { if (this.shift(1)) this.autoT = 0.7; }
          else if (this.gear > 1 && rr < lerp(1500, 3300, this.gas) && road * this.ratio(this.gear - 1) * RPM < c.limiter - 900) { if (this.shift(-1)) this.autoT = 0.5; }
        }
      }
    }
    const catching = this.slide * input.steer > 0 ? clamp((Math.abs(this.slide) - 0.12) / 0.25, 0, 1) * 0.42 * Math.min(1, S.assist) : 0; // countersteering: the foot feathers the gas, which is what makes a drift holdable with a button
    const ang = Math.abs(this.slide), over = clamp((Math.hypot(W[2].slip, W[3].slip) / 1.414 - 1.6) / 2, 0, 1) * clamp((ang - 0.07) / 0.1, 0, 1) * clamp((0.42 - ang) / 0.1, 0, 1) * 0.35; /* in a small slide the foot eases off a little, so the back does not run away. In a big drift it stays flat */
     this.gas += clamp((gasIn ? 1 - Math.max(catching, over) : 0) - this.gas, -9 * dt, (this.gas < 0.65 ? 5 : SQZ) * dt); this.brake += clamp((brakeIn ? brakeIn : 0) - this.brake, -10 * dt, 5 * dt);

    // ---- steering: buttons ask for what the front tires can use at this speed; let go and the wheels follow the slide
    const yawR = w[0] * R[3] + w[1] * R[4] + w[2] * R[5], lat = this.sideways + yawR * c.front, travel = spd > 2 ? clamp(Math.atan2(lat, spd), -c.maxSteer, c.maxSteer) * Math.sign(fwd) : 0;
    const loose = clamp((Math.max(W[2].slip, W[3].slip) - 0.8) / 0.5, 0, 1), beta = this.slide, slid = clamp((Math.abs(beta) - 0.09) / 0.2, 0, 1), st = clamp(input.steer, -1, 1); // + = left
    // "hands" is how far the wheel has been turned, 0 to 1. A tap is a nudge; holding the button winds on the rest.
    const counter = slid > 0 && st * beta > 0, L = c.front - c.rear, wind = (lerp(5.0, 1.9, clamp((spd - 6) / 26, 0, 1)) + (counter ? 3.5 * slid : 0)) * S.steerSpeed;
    if (st === 0 || st * this.hands < 0) this.hands -= clamp(this.hands, -5.5 * dt * S.steerSpeed, 5.5 * dt * S.steerSpeed);
    if (st !== 0 && st * this.hands >= 0) this.hands += clamp(st - this.hands, -wind * dt, wind * dt);
    this.betaV += ((beta - this.beta0) / dt - this.betaV) * Math.min(1, dt * 25); this.beta0 = beta; const H = this.hands, best = Math.min(c.maxSteer, Math.atan(L * T.mu * T.ends[0][0] * 0.92 * G / (fwd * fwd + 0.1)) + T.peakAngle * 0.62), h1 = Math.sign(H) * Math.pow(Math.abs(H), 1.12);
    // In a slide the front wheels follow where the car is really going (travel). Countersteer adds bite on top of that,
    // so the wheel unwinds by itself as the car straightens and does not whip it round the other way.
    const follow = travel * clamp((spd - 2) / 4, 0, 1), ease = clamp((Math.abs(beta) - 0.035) / 0.1, 0, 1), lead = -Math.sign(H || 1) * (beta + this.betaV * 0.2 * (1 - clamp((Math.abs(beta) - 0.28) / 0.1, 0, 0.2))), target = clamp(counter ? lerp(h1 * best, follow + H * T.peakAngle * 0.95, slid) : lerp(h1 * best, follow * lerp(0.8, 1, Math.abs(H)) + h1 * T.peakAngle * bite(lead), ease), -c.maxSteer, c.maxSteer);
    const rate = (counter ? 7 : 4.6) * dt; this.steer += clamp(target - this.steer, -rate, rate);
    for (let i = 0; i < 2; i++) { const t = Math.tan(this.steer); W[i].steer = Math.atan(t / (1 - W[i].side * (c.trackF / 2) * t / (c.front - c.rear))); }

    // ---- wheels on the ground: springs, dampers, sway bars
    let Fx = 0, Fy = -c.mass * G, Fz = 0, Tx = 0, Ty = 0, Tz = 0;
    const push = (rx, ry, rz, fx, fy, fz) => { Fx += fx; Fy += fy; Fz += fz; Tx += ry * fz - rz * fy; Ty += rz * fx - rx * fz; Tz += rx * fy - ry * fx; };
    const C = this._c || (this._c = [{}, {}, {}, {}]);
    for (let i = 0; i < 4; i++) {
      const h = W[i], a = this.ax[h.front ? 0 : 1], k = C[i], bx = h.side * (h.front ? c.trackF : c.trackR) / 2, bz = h.front ? c.front : c.rear;
      const mx = R[0] * bx + R[6] * bz, my = R[1] * bx + R[7] * bz, mz = R[2] * bx + R[8] * bz, D0 = h.drop;
      const g = this.ground(p[0] + mx - R[3] * D0, p[2] + mz - R[5] * D0, p[1] + my); k.n = g.n; h.surf = g.surf;
      const D = clamp((p[1] + my - g.y) / Math.max(0.25, R[4]), 0.05, a.free); h.drop = D; h.comp = a.free - D; k.on = h.comp > 0 && R[4] > 0.2;
      const n = k.n, rx = k.rx = mx - R[3] * D, ry = k.ry = my - R[4] * D, rz = k.rz = mz - R[5] * D;
      k.vx = v[0] + w[1] * rz - w[2] * ry; k.vy = v[1] + w[2] * rx - w[0] * rz; k.vz = v[2] + w[0] * ry - w[1] * rx;
      const cv = -(k.vx * n[0] + k.vy * n[1] + k.vz * n[2]); let f = 0;
      if (k.on) { f = a.k * h.comp + clamp(cv * a.c * (cv > 0 ? 0.8 : 1.2), -5000, 7000); if (h.comp > a.stop) f += (h.comp - a.stop) * 160000 + Math.max(0, cv) * 3000; }
      k.f = f;
    }
    for (let i = 0; i < 4; i += 2) { const b = this.ax[i / 2].bar * (W[i].comp - W[i + 1].comp); if (C[i].on) C[i].f += b; if (C[i + 1].on) C[i + 1].f -= b; }

    // ---- tires
    const hold = !gasIn && !brakeIn && spd < 0.7 && this.shiftT <= 0;
    for (let i = 0; i < 4; i++) {
      const h = W[i], k = C[i], N = h.load = Math.max(0, k.f), n = k.n;
      if (!k.on || N <= 0) { h.dx *= 0.98; h.dy *= 0.98; h.slip = 0; k.tq = 0; continue; }
      const cs = Math.cos(h.steer), sn = Math.sin(h.steer); let fx = R[6] * cs + R[0] * sn, fy = R[7] * cs + R[1] * sn, fz = R[8] * cs + R[2] * sn;
      const d = fx * n[0] + fy * n[1] + fz * n[2]; fx -= d * n[0]; fy -= d * n[1]; fz -= d * n[2]; const l = Math.hypot(fx, fy, fz) || 1; fx /= l; fy /= l; fz /= l;
      const lx = n[1] * fz - n[2] * fy, ly = n[2] * fx - n[0] * fz, lz = n[0] * fy - n[1] * fx;
      const vf = k.vx * fx + k.vy * fy + k.vz * fz, vl = k.vx * lx + k.vy * ly + k.vz * lz, vs = h.om * T.radius - vf, roll = Math.abs(vf) / T.relax;
      h.dx = (h.dx + dt * vs) / (1 + dt * roll); h.dy = (h.dy + dt * vl) / (1 + dt * roll);
      let sx = h.dx / T.relax / T.peakSlip, sy = h.dy / T.relax / T.peakAngle, s = Math.hypot(sx, sy); if (s > 9) { const q = 9 / s; sx *= q; sy *= q; h.dx *= q; h.dy *= q; s = 9; }
      const dirt = h.surf === 2 ? 0.55 : h.surf === 1 ? 0.72 : 1, end = h.front ? S.strutF : S.strutR;
      const own = T.ends[h.front ? 0 : 1], mu = (h.front ? 1 : REAR) * T.mu * own[0] * dirt * clamp(1 - 0.13 * (N / (T.loadRef * own[1]) - 1), 0.55, 1.18) * (1 + (end ? 0.008 : 0)), F = mu * N * curve(s, T.slide), q = s > 1e-6 ? F / s : 0, slow = clamp(1 - Math.abs(vf) / 3, 0, 1);
      let ff = q * sx + clamp(vs * 900 * slow, -mu * N * 0.3, mu * N * 0.3), fl = -q * sy - clamp(vl * 2500 * slow, -mu * N * 0.4, mu * N * 0.4);
      // camber: leaning the wheel in keeps the outside tire flat in a corner, but there is less rubber down for braking and power
      const cam = h.front ? S.camF : S.camR; if (cam) { const roll = Math.asin(clamp(R[0] * n[0] + R[1] * n[1] + R[2] * n[2], -1, 1)) * 57.3 * 0.8 * (h.side < 0 ? 1 : -1); fl *= flat(cam + roll) / flat(roll); ff *= Math.max(0.5, 1 - 0.0035 * cam * cam); }
      h.slip = s; h.slipX = vs; h.slipY = vl; k.tq = -ff * T.radius - Math.sign(h.om) * Math.min(1, Math.abs(h.om)) * N * T.radius * (h.surf === 2 ? 0.07 : 0.013);
      const up = c.rollCenter[h.front ? 0 : 1];
      push(k.rx, k.ry, k.rz, n[0] * N, n[1] * N, n[2] * N); push(k.rx + n[0] * up, k.ry + n[1] * up, k.rz + n[2] * up, fx * ff + lx * fl, fy * ff + ly * fl, fz * ff + lz * fl);
    }

    // ---- brakes, engine, clutch and limited-slip diff. Solved as impulses so nothing can blow up
    const I = c.wheelInertia, abs = (h) => (spd > 3 && h.slipX * Math.sign(fwd) < -0.13 * spd ? 0.15 : 1);
    for (let i = 0; i < 4; i++) { const h = W[i]; h.om += (C[i].tq || 0) * dt / I; }
    if (this.shiftT > 0) { this.shiftT -= dt; if (this.shiftT < (S.gearbox ? 0.042 : 0.12)) this.gear = this.want; }
    const gr = this.hold ? 0 : this.ratio(this.gear), rpm = this.rpm; /* hold: clutch in on the start line, so the engine revs freely */ if (rpm > c.limiter) this.cut = true; else if (rpm < c.resume) this.cut = false;
    const shifting = this.shiftT > 0; let thr = this.cut || shifting ? 0 : this.gas; thr = Math.max(thr, clamp((c.idle - rpm) / 150, 0, 1) * 0.5); this.load = thr;
    const fr = c.friction + c.frictionPerRpm * rpm; let tq = torqueAt(c.torque, rpm); if (c.boost) { const want = (this.cut ? 0.6 : thr) * boostAt(c.boost, rpm); this.boost += (want - this.boost) * Math.min(1, dt / (want > this.boost ? c.boost.lag : 0.12)); tq *= 1 + c.boost.gain * this.boost; } else this.boost = 0; this.eng += (thr * tq - (1 - thr) * fr) * dt / c.engineInertia;
    if (gr && !shifting) {
      const ax = this.axle(), side = ax * gr * RPM, bite = side > 1300 ? 1 : clamp((rpm - 1000) / 2100, 0, 1), cap = c.clutch * bite, ie = c.engineInertia;
      const t = clamp((this.eng - ax * gr) / dt / (1 / ie + gr * gr / (2 * I)), -cap, cap); this.drive = t * gr; this.eng -= t * dt / ie;
      const half = t * gr * (t > 0 === gr > 0 ? c.efficiency : 1) / 2 * dt / I; W[2].om += half; W[3].om += half;
    } else { this.drive = 0; if (shifting && gr) { const tg = clamp(this.axle() * this.ratio(this.want) * RPM, c.idle, c.limiter) / RPM; this.eng += (tg - this.eng) * Math.min(1, dt * 16); } }
    if (this.eng < 700 / RPM) this.eng = 700 / RPM;
    { const lk = c.lsdPreload + c.lsdLock * Math.abs(this.drive), t = clamp((W[2].om - W[3].om) / dt * I / 2, -lk, lk) * dt / I; W[2].om -= t; W[3].om += t; }
    for (let i = 0; i < 4; i++) { const h = W[i]; let b = this.brake * (h.front ? c.brakeF : c.brakeR) * Math.max(1, T.mu / 1.08) * abs(h); if (!h.front && input.hand) b += c.handbrake; if (hold) b += 900; const j = b * dt / I; h.om = Math.abs(h.om) <= j ? 0 : h.om - Math.sign(h.om) * j; h.spin += h.om * dt; }

    // ---- air, plus a very light hand on big slides. It will not save you: hold the gas and it spins
    const sp = this.speed, drag = 0.6 * c.dragArea * sp; push(0, 0.05, 0, -v[0] * drag, -v[1] * drag, -v[2] * drag);
    if (S.aeroF || S.aeroR) { const q = 0.6 * fwd * fwd; for (const [a, z] of [[S.aeroF, c.front], [S.aeroR, c.rear]]) push(R[6] * z, R[7] * z, R[8] * z, -R[3] * q * a, -R[4] * q * a, -R[5] * q * a); }
    // The only help: a light hand while you countersteer or let go. Steer into it, or let it get too far round, and you are on your own
    const grounded = C.some((k) => k.on), saving = st * beta > 0 ? 1 : st === 0 ? 0.6 : 0; if (grounded && spd > 4 && saving && !input.hand) { const a = Math.abs(beta), d = clamp((a - 0.12) / 0.35, 0, 1) * clamp((1.05 - a) / 0.3, 0, 1) * HELP * saving * S.assist * c.inertia[1] * yawR * (beta * yawR < 0 ? 1 : 0.2); Tx -= R[3] * d; Ty -= R[4] * d; Tz -= R[5] * d; }
    if (grounded && !input.hand && spd > 5) { const ref = clamp(fwd * Math.tan(this.steer) / (L * (1 + fwd * fwd * 0.0016)), -T.mu * G / spd, T.mu * G / spd), d = clamp((yawR - ref) * CALM, -2.2, 2.2) * c.inertia[1] * S.assist * (1 - slid) * clamp((spd - 5) / 8, 0, 1) * (1 - loose); Tx -= R[3] * d; Ty -= R[4] * d; Tz -= R[5] * d; }
    if (this.extra) this.extra(this, push);

    // ---- move the body
    const m = c.mass, In = c.inertia; this.acc[0] = Fx / m; this.acc[1] = Fy / m; this.acc[2] = Fz / m;
    v[0] += Fx / m * dt; v[1] += Fy / m * dt; v[2] += Fz / m * dt; p[0] += v[0] * dt; p[1] += v[1] * dt; p[2] += v[2] * dt;
    const loc = (x, y, z, j) => x * R[j * 3] + y * R[j * 3 + 1] + z * R[j * 3 + 2], wx = loc(w[0], w[1], w[2], 0), wy = loc(w[0], w[1], w[2], 1), wz = loc(w[0], w[1], w[2], 2);
    const ax = (loc(Tx, Ty, Tz, 0) - (In[2] - In[1]) * wy * wz) / In[0], ay = (loc(Tx, Ty, Tz, 1) - (In[0] - In[2]) * wz * wx) / In[1], az = (loc(Tx, Ty, Tz, 2) - (In[1] - In[0]) * wx * wy) / In[2];
    const nx = wx + ax * dt, ny = wy + ay * dt, nz = wz + az * dt; for (let j = 0; j < 3; j++) w[j] = clamp(R[j] * nx + R[3 + j] * ny + R[6 + j] * nz, -12, 12);
    const [qx, qy, qz, qw] = this.q, h = dt / 2; let a = qx + h * (w[0] * qw + w[1] * qz - w[2] * qy), b = qy + h * (w[1] * qw + w[2] * qx - w[0] * qz), e = qz + h * (w[2] * qw + w[0] * qy - w[1] * qx), f = qw - h * (w[0] * qx + w[1] * qy + w[2] * qz); const l = Math.hypot(a, b, e, f); this.q[0] = a / l; this.q[1] = b / l; this.q[2] = e / l; this.q[3] = f / l; this.rot();
  }
}
