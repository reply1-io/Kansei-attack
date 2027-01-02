// The two of them on the start line. She holds the board up in front of the cars, runs to the side of the road on 1, and swings it down on GO!
// He stands on the other side with his arms crossed. They are only there when a run starts at the start banner.
import { person, ready } from './people.js';
import { mixed } from './pit.js';
import { START } from './show.js';
const T = window.THREE, lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const AHEAD = 7.6, RUN = [3.2, 4.3], GLOW = [0.74, 0.69, 0.6]; // meters in front of your car; when she runs, in seconds; how the headlights light them
const UP = { hip: [0, 0, 0], tilt: 0, twist: 0, bend: 0, low: 0, rise: 0, hand: [[0.27, 1.79, 0.05], [-0.27, 1.79, 0.05]], dir: [[0, 1, 0.1], [0, 1, 0.1]], palm: [0, 0, 1], elbow: [[1, 0, 0.2], [-1, 0, 0.2]], foot: [[0.05, 0, -0.02], [-0.085, 0, 0.1]], toe: [0, 0], turn: [0.25, -0.1], head: [0, 0.06], board: [0, 1.955, 0.125] };
const DOWN = { ...UP, bend: 0.2, low: 0.07, hand: [[0.27, 0.93, 0.36], [-0.27, 0.93, 0.36]], dir: [[0, 0.3, 1], [0, 0.3, 1]], elbow: [[1, 0.1, -0.6], [-1, 0.1, -0.6]], foot: [[0.13, 0, -0.12], [-0.13, 0, 0.16]], head: [0, 0.05], board: [0, 1.06, 0.44] }, REST = { ...DOWN, bend: 0, low: 0.01, hand: [[0.27, 0.86, 0.26], [-0.27, 0.86, 0.26]], board: [0, 0.99, 0.34] };
const run = (f) => { const s = Math.sin(f), c = Math.cos(f); return { ...UP, still: 1, bend: 0.14, low: 0.06, twist: -0.1 * s, hand: [[0.27, 1.7, 0.16], [-0.27, 1.7, 0.16]], board: [0, 1.865, 0.235], foot: [[0.07, 0.02 + 0.26 * Math.max(0, -c), 0.38 * s - 0.04], [-0.07, 0.02 + 0.26 * Math.max(0, c), -0.38 * s - 0.04]], toe: [Math.max(0, -s) * 0.9, Math.max(0, s) * 0.9], turn: [0.05, -0.05] }; };
export async function makeCrowd(age, scene) {
  await ready(); const c = document.createElement('canvas'); c.width = c.height = 32; { const g = c.getContext('2d'), q = g.createRadialGradient(16, 16, 2, 16, 16, 15); q.addColorStop(0, 'rgba(0,0,0,.7)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, 32, 32); } const dark = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const make = (kind) => { const q = person(T, kind), b = new T.Mesh(new T.PlaneGeometry(0.95, 0.8), dark); b.rotation.x = -Math.PI / 2; b.position.y = 0.03; q.root.traverse((o) => { if (o.isMesh) { o.material.userData.bright = true; o.material.color.setRGB(...GLOW); } }); age(T, q.root); q.root.add(b); q.root.visible = false; scene.add(q.root); return q; };
  const girl = make('girl'), guy = make('guy'); let on = false, world = null, spot = null, t = 0, n = 0, from = null;
  const put = (q, s, o, yaw) => { const x = s.x - s.tz * o, z = s.z + s.tx * o; q.root.position.set(x, world.height(x, z), z); q.root.rotation.y = yaw; };
  return { girl, guy, get on() { return on; }, hide() { on = false; girl.root.visible = guy.root.visible = false; },
    // car: yours, standing on the line
    place(w, car) { world = w; const r = w.nearest(car.p[0], car.p[2]); if (!r) { this.hide(); return; } const S = w.S, step = w.length / (S.length - 1), N = S.length - 1, at = (m) => { const i = r.i + Math.round(m / step); return S[w.loop ? (i + N) % N : clamp(i, 1, N - 1)]; }, edge = (s, sg) => sg * (s.w / 2 + ((sg < 0 ? s.gl : s.gr) ? 0.45 : 0.7)); // on the side of the rail where the road is
      const a = at(AHEAD), b = at(innerWidth < innerHeight ? AHEAD + 8 : AHEAD - 1.2); /* held upright, the picture is narrow, so he stands farther up the road to be in it */ spot = { a, b, side: edge(a, 1), his: edge(b, -1), yaw: Math.atan2(-a.tx, -a.tz) }; from = [car.p[0], car.p[2]]; on = true; t = 0; n = 0; girl.root.visible = guy.root.visible = true; put(guy, b, spot.his, Math.atan2(-b.tx, -b.tz) - 0.45); guy.pose('arms', 0); this.step(0, 0, car); },
    // now: where the countdown is, or null when it is over
    step(now, dt, car) { if (!on) return; t = now === null ? t + dt : now; if (t > 12 || Math.hypot(car.p[0] - from[0], car.p[2] - from[1]) > 60) { this.hide(); return; }
      const k = clamp((t - RUN[0]) / (RUN[1] - RUN[0])), go = t - START.go, moving = k > 0 && k < 1, d = Math.abs(spot.side) * k, q = ease(Math.min(k / 0.12, (1 - k) / 0.14)); // q: how much she is turned to run
      const edge = spot.yaw + 0.35 * (k >= 1 ? 1 : 0) * ease((t - RUN[1]) / 0.15), way = spot.yaw + Math.PI / 2; /* toward the right side of the road, seen from the cars */ put(girl, spot.a, spot.side * k, moving ? lerp(spot.yaw, way, q * 0.85) : edge);
      girl.pose(moving ? mixed(UP, run(d / 2.3 * 6.283), q) : go < 0 ? UP : go < 0.16 ? mixed(UP, DOWN, ease(go / 0.16)) : go < 0.7 ? DOWN : go < 1.1 ? mixed(DOWN, REST, ease((go - 0.7) / 0.4)) : REST, t); if (n++ % 3 === 0) guy.pose('arms', t); } };
}
