// The girl on the start line. She stands between the lanes in front of the cars and counts it down with her arms: straight up on 3, a quarter
// of the way down on 2, halfway on 1, and on GO! she flings them down and bends with it. She is only there when a run starts at the start banner.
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
export async function makeCrowd(age, scene) {
  await ready(); const c = document.createElement('canvas'); c.width = c.height = 32; { const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 2, 16, 16, 15); q.addColorStop(0, 'rgba(0,0,0,.7)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); } const dark = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const make = (kind) => { const q = person(T, kind), b = new T.Mesh(new T.PlaneGeometry(0.95, 0.8), dark); b.rotation.x = -Math.PI / 2; b.position.y = 0.03; q.root.traverse((o) => { if (o.isMesh) { o.material.userData.bright = true; o.material.color.setRGB(...GLOW); } }); age(T, q.root); q.root.add(b); q.root.visible = false; scene.add(q.root); return q; };
  const girl = make('girl'); let on = false, t = 0, from = null;
  return { girl, get on() { return on; }, hide() { on = false; girl.root.visible = false; },
    // car: yours, standing on the line
    place(w, car) { const r = w.nearest(car.p[0], car.p[2]); if (!r) { this.hide(); return; } const S = w.S, N = S.length - 1, i = r.i + Math.round(AHEAD / (w.length / N)), s = S[w.loop ? (i + N) % N : clamp(i, 1, N - 1)];
      girl.root.position.set(s.x, w.height(s.x, s.z), s.z); girl.root.rotation.y = Math.atan2(-s.tx, -s.tz); from = [car.p[0], car.p[2]]; on = true; t = 0; girl.root.visible = true; this.step(0, 0, car); },
    // now: where the countdown is, or null when it is over
    step(now, dt, car) { if (!on) return; t = now === null ? t + dt : now; if (t > 12 || Math.hypot(car.p[0] - from[0], car.p[2] - from[1]) > 60) { this.hide(); return; }
      let P = WAIT; for (const [at, len, pose] of STEPS) if (t > at) { const k = (t - at) / len; P = k >= 1 ? pose : mixed(P, pose, pose === GO ? k * (2 - k) : ease(k)); } girl.pose(P, t); } };
}
