// The girl on the start line. She stands between the lanes in front of the cars and counts it down with her arms: straight up on 3, a quarter
// of the way down on 2, halfway on 1, and on GO! she flings them down and bends with it. She is only there when a run starts at the start banner.
// If a car is about to hit her she dives into the grass, on whichever side is clear.
import { person, ready } from './people.js';
import { mixed } from './pit.js';
import { START } from './show.js';
const T = window.THREE, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const AHEAD = 7.6, GLOW = [0.74, 0.69, 0.6], SNAP = 0.2, FLING = 0.13; // meters in front of your car; how the headlights light her; seconds to move to each number, and to throw her arms down
const ON = (n) => START.words.find((w) => w[0] === n)[1], ARM = 0.53, SHOULDER = [0.165, 1.37];
// both arms straight, a: 0 is straight up, 0.5 is out to the sides, 1 is down. back: how far they swing behind her
const arms = (a, back = 0) => { const q = 0.1 + a * 2.75, x = Math.sin(q), y = Math.cos(q), one = (sg) => [sg * (SHOULDER[0] + x * ARM), SHOULDER[1] + y * ARM, 0.03 - back]; return { hand: [one(1), one(-1)], dir: [[x, y, 0.05 - back], [-x, y, 0.05 - back]] }; };
const BODY = { hip: [0, 0, 0], tilt: 0, twist: 0, bend: 0, low: 0, rise: 0, palm: [0, 0, 1], elbow: [[0.3, 0, -1], [-0.3, 0, -1]], foot: [[0.14, 0, 0], [-0.14, 0, 0.04]], toe: [0, 0], turn: [0.25, -0.25], head: [0, 0.04] };
const WAIT = { ...BODY, ...arms(0.97) }, UP = { ...BODY, ...arms(0) }, TWO = { ...BODY, ...arms(0.25) }, ONE = { ...BODY, ...arms(0.5) };
const GO = { ...BODY, bend: 0.62, low: 0.15, hip: [0, 0, -0.06], hand: [[0.36, 0.62, 0.12], [-0.36, 0.62, 0.12]], dir: [[0.3, -1, -0.25], [-0.3, -1, -0.25]], foot: [[0.17, 0, 0.04], [-0.17, 0, 0]], head: [0, -0.3] };
// what she is doing at each moment: [when she starts to move, how long it takes, the pose]
const STEPS = [[ON('3') - SNAP, SNAP * 1.2, UP], [ON('2') - 0.03, SNAP, TWO], [ON('1') - 0.03, SNAP, ONE], [START.go, FLING, GO], [START.go + 0.95, 0.5, WAIT]];
// the dive: gather, fly, land on her front and slide. All in seconds from the moment she jumps
const LEAP = 0.07, LAND = 0.56, SLID = 0.95, TOO_CLOSE = 1.08, NOTICE = 0.62; // TOO_CLOSE: meters from the middle of a car to her. NOTICE: how long before it reaches her she goes
const CROUCH = { ...BODY, bend: 0.5, low: 0.2, hand: [[0.25, 0.95, 0.4], [-0.25, 0.95, 0.4]], dir: [[0, 0.3, 1], [0, 0.3, 1]], foot: [[0.1, 0, 0.18], [-0.1, 0.05, -0.28]], toe: [0, 0.8], head: [0, -0.2] };
const FLY = { ...BODY, still: 1, bend: -0.12, hand: [[0.2, 1.86, 0.16], [-0.24, 1.8, 0.22]], dir: [[0.1, 1, 0.1], [-0.1, 1, 0.1]], foot: [[0.1, 0.06, -0.2], [-0.12, 0.24, -0.42]], toe: [1.1, 1.3], head: [0, -0.45] };
const FLAT = { ...BODY, bend: -0.1, hand: [[0.3, 1.66, 0.1], [-0.36, 1.5, 0.1]], dir: [[0.1, 1, 0.05], [-0.1, 1, 0.05]], elbow: [[1, 0, 0.1], [-1, 0, 0.1]], foot: [[0.13, 0.04, -0.03], [-0.15, 0.06, -0.05]], toe: [1.3, 1.3], head: [0.15, -0.55] };
const crawl = (f) => { const q = Math.sin(f); return { ...FLAT, hand: [[0.26, 1.55 + 0.25 * q, 0.1], [-0.26, 1.55 - 0.25 * q, 0.1]], foot: [[0.15, 0.17 - 0.17 * q, -0.03], [-0.15, 0.17 + 0.17 * q, -0.03]], knee: [[1, 0, 0.3], [-1, 0, 0.3]], hip: [0.04 * q, 0, 0] }; };
const across = (u) => (u < LAND ? 0.86 * (u / LAND) ** 0.92 : 0.86 + 0.14 * (1 - (1 - clamp((u - LAND) / (SLID - LAND))) ** 2)); // how much of the way she has gone
// where a car will be in t seconds if it keeps turning like it is now
const soon = (c, t) => { const a = c.w[1] * t * 0.5, x = c.v[0], z = c.v[2], q = Math.cos(a), w = Math.sin(a); return [c.p[0] + (x * q + z * w) * t, c.p[2] + (z * q - x * w) * t, Math.atan2(c.R[6], c.R[8]) + a * 2]; };
const miss = (c, t, x, z) => { const [a, b, y] = soon(c, t), dx = x - a, dz = z - b, f = Math.sin(y), g = Math.cos(y); return Math.hypot(Math.max(0, Math.abs(dx * f + dz * g) - 2.2), dx * g - dz * f); }; // meters from a car's middle line to a spot

export async function makeCrowd(age, scene) {
  await ready(); const c = document.createElement('canvas'); c.width = c.height = 32; { const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 2, 16, 16, 15); q.addColorStop(0, 'rgba(0,0,0,.7)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); } const dark = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const make = (kind) => { const q = person(T, kind), b = new T.Mesh(new T.PlaneGeometry(0.95, 0.8), dark); b.rotation.x = -Math.PI / 2; b.visible = false; scene.add(b); q.blob = b; q.root.traverse((o) => { if (o.isMesh) { o.material.userData.bright = true; o.material.color.setRGB(...GLOW); } }); age(T, q.root); q.root.rotation.order = 'YXZ'; q.root.visible = false; scene.add(q.root); return q; };
  const girl = make('girl'); let on = false, t = 0, from = null, world = null, line = null, dive = null, last = WAIT;
  return { girl, get on() { return on; }, hide() { on = false; girl.root.visible = girl.blob.visible = false; }, get diving() { return dive; },
    // car: yours, standing on the line
    place(w, car) { const r = w.nearest(car.p[0], car.p[2]); if (!r) { this.hide(); return; } const S = w.S, N = S.length - 1, i = r.i + Math.round(AHEAD / (w.length / N)), s = S[w.loop ? (i + N) % N : clamp(i, 1, N - 1)];
      world = w; line = s; dive = null; const y = w.height(s.x, s.z); girl.root.position.set(s.x, y, s.z); girl.root.rotation.set(0, Math.atan2(-s.tx, -s.tz), 0); girl.blob.position.set(s.x, y + 0.03, s.z); from = [car.p[0], car.p[2]]; on = true; t = 0; girl.root.visible = girl.blob.visible = true; this.step(0, 0, car); },
    // now: where the countdown is, or null when it is over
    step(now, dt, car, foe) { if (!on) return; t = now === null ? t + dt : now; if (t > 12 || Math.hypot(car.p[0] - from[0], car.p[2] - from[1]) > 60) { this.hide(); return; }
      const cars = foe ? [car, foe] : [car], s = line, away = (sg) => sg * (s.w / 2 + 0.4); if (!dive && t > START.go) for (const c of cars) { if (Math.hypot(c.v[0], c.v[2]) < 2 || Math.hypot(c.p[0] - s.x, c.p[2] - s.z) > 40) continue; let hit = false; for (let u = 0; u <= NOTICE && !hit; u += 0.05) hit = miss(c, u, s.x, s.z) < TOO_CLOSE; if (!hit) continue;
        const room = (sg) => { let m = 9; for (let u = 0.05; u < SLID; u += 0.05) { const o = away(sg) * across(u); for (const q of cars) m = Math.min(m, miss(q, u, s.x - s.tz * o, s.z + s.tx * o)); } return m; }; // the closest any car comes while she is in the air
        const end = soon(c, 1.4), to = (end[0] - c.p[0]) * -s.tz + (end[1] - c.p[2]) * s.tx, best = to > 0 ? -1 : 1, l = room(-1), r = room(1), side = (best > 0 ? r : l) > 1 ? best : r > l ? 1 : -1; dive = { t: 0, side, pose: null }; break; } // to the side the car is turning away from, if she can make it across, or else the side with the most room
      if (dive) { const u = dive.t += dt; if (u > LAND && !dive.up) { const o = away(dive.side), bx = s.x - s.tz * (o + dive.side * 0.7), bz = s.z + s.tx * (o + dive.side * 0.7); for (const c of cars) for (let q = 0; q <= 0.9; q += 0.1) if (Math.hypot(c.v[0], c.v[2]) > 0.8 && miss(c, q, bx, bz) < 1.9) dive.up = u; } // still coming? Up the bank, on her hands and knees, past where a car can go
        const climb = dive.up ? ease((u - dive.up) / 0.6) : 0, moving = climb > 0 && climb < 1, o = away(dive.side) * across(u) + dive.side * 2.6 * climb, x = s.x - s.tz * o, z = s.z + s.tx * o, fx = -s.tz * dive.side, fz = s.tx * dive.side, y = world.height(x, z), far = away(dive.side) + dive.side * 2.6 * climb, ex = s.x - s.tz * far, ez = s.z + s.tx * far, slope = Math.atan2(world.height(ex + fx * 1.45, ez + fz * 1.45) - world.height(ex, ez), 1.45), flat = Math.PI / 2 - Math.max(-0.1, slope) - 0.04; // flat: lying along the ground where she ends up, even if it climbs
        const k = clamp((u - LEAP) / (LAND - LEAP)), hop = Math.sin(Math.PI * k) * 0.5 + 0.1 * ease(k) + (u > LAND ? 0.05 * Math.sin(Math.PI * clamp((u - LAND) / 0.2)) : 0), yaw = Math.atan2(fx, fz), face = Math.atan2(-s.tx, -s.tz); girl.root.position.set(x, y + hop, z); girl.root.rotation.set(flat * ease(k * 1.25), face + Math.atan2(Math.sin(yaw - face), Math.cos(yaw - face)) * ease(u / 0.14), 0);
        girl.blob.position.set(x + fx * 0.7 * k, world.height(x + fx * 0.7 * k, z + fz * 0.7 * k) + 0.03, z + fz * 0.7 * k); girl.blob.visible = u < LAND; if (!dive.pose) dive.pose = last; girl.pose(u < LEAP ? mixed(dive.pose, CROUCH, ease(u / LEAP)) : u < LAND ? mixed(CROUCH, FLY, ease((u - LEAP) / 0.14)) : moving ? crawl(u * 26) : mixed(FLY, FLAT, ease((u - LAND) / 0.15)), t); return; }
      let P = WAIT; for (const [at, len, pose] of STEPS) if (t > at) { const k = (t - at) / len; P = k >= 1 ? pose : mixed(P, pose, pose === GO ? k * (2 - k) : ease(k)); } last = P; girl.pose(P, t); } };
}
