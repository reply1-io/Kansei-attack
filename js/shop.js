// The showroom: big painted doors slide open, the camera glides through into the dark, and your car sits alone in a pool of light.
// Looks and sounds only. Parts and prices are in catalog.js, and the screen beside the car is bench.js.
// Everything here is painted on one picture, tex/shop.png. This says where each piece sits in it: x, y, width, height
const ART = {"w":512,"h":512,"doors":[0,0,448,208],"pool":[0,210,256,256],"out":[258,210,128,128],"wall":[258,340,128,96],"pool2":[388,210,128,128],"step":[388,340,32,32]};

import { makePit } from './pit.js';
const T = window.THREE, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const PARK = 0, DOOR = 7.6, WIDE = 7, TALL = 3.25; // meters: where the car sits, how far out the doors are, and how big they are
export const TOP = 4.4, LAMPS = [[-0.75, 1.1], [0.75, 1.1], [-0.75, -1.5], [0.75, -1.5]]; // the lights over the car, for the shine on its paint
export const INTRO = { open: 0.35, wide: 3.1, inside: 4.5, logo: 2.6, menu: 3.5 }; // seconds: doors start, doors done, camera arrives, the panel starts to wipe in, the panel can be used

export async function makeShop(age) {
  const sheet = await new Promise((ok, no) => new T.TextureLoader().load('tex/shop.png', ok, undefined, () => no(new Error('The shop did not load'))));
  const cut = (n) => { const [x, y, w, h] = ART[n], c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(sheet.image, x, y, w, h, 0, 0, w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = n === 'out' ? T.MirroredRepeatWrapping : T.RepeatWrapping; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
  const mat = (n, o = {}) => { const m = new T.MeshBasicMaterial({ map: n ? cut(n) : null, side: T.DoubleSide, ...o }); m.userData.straight = true; return m; };
  const scene = new T.Scene(); scene.background = new T.Color('#000000');
  // a flat piece cut into squares, so old-console corner jitter stays small. u, v: how many times the picture repeats
  const slab = (w, h, m, at, rot, u = 1, v = 1, to = scene) => { const g = new T.PlaneGeometry(w, h, Math.max(1, Math.round(w)), Math.max(1, Math.round(h))), a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * u, a.getY(i) * v); const o = new T.Mesh(g, m); o.position.set(...at); o.rotation.set(...rot); to.add(o); return o; };

  /* ---------- inside: nothing but light on the floor ---------- */
  slab(9, 9, mat('pool'), [PARK, 0, 0], [-Math.PI / 2, 0, 0]);
  /* ---------- outside: the front of the building and its two doors ---------- */
  const out = new T.Group(); scene.add(out); const F = DOOR, wall = mat('wall'), dark = mat(null, { color: '#17181b' }), pale = mat(null, { color: '#d8dadd' }), mid = mat(null, { color: '#55565c' });
  const spill = slab(8, 5, mat('pool2', { transparent: true, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), [0, 0.025, F - 2.5], [-Math.PI / 2, 0, 0]); // light by the door, which fades once you are in
  slab(22, 12, mat('out'), [0, 0, F + 6.55], [-Math.PI / 2, 0, 0], 4.4, 2.4, out); slab(WIDE + 0.5, 0.95, mat('step'), [0, 0.012, F + 0.35], [-Math.PI / 2, 0, 0], 15, 1.9, out);
  for (const s of [-1, 1]) slab(7.5, 4.6, wall, [s * (WIDE / 2 + 3.75), 2.3, F], [0, 0, 0], 2.5, 1, out); slab(WIDE, 4.6 - TALL, wall, [0, (4.6 + TALL) / 2, F], [0, 0, 0], 2.3, 0.3, out);
  for (const s of [-1, 1]) slab(12, 4.6, wall, [s * 8.6, 2.3, F + 6], [0, -s * Math.PI / 2, 0], 4, 1, out); slab(17.2, 12, mat(null, { color: '#4b4a4d' }), [0, 4.6, F + 6], [Math.PI / 2, 0, 0], 1, 1, out);
  for (const z of [1.7, 4.8, 8]) for (const x of [-5.4, -1.85, 1.85, 5.4]) { slab(2.7, 0.62, dark, [x, 4.585, F + z], [Math.PI / 2, 0, 0], 1, 1, out); slab(2.4, 0.4, pale, [x, 4.57, F + z], [Math.PI / 2, 0, 0], 1, 1, out); }
  slab(17, 0.1, dark, [0, TALL + 0.2, F + 0.05], [0, 0, 0], 1, 1, out); slab(17, 0.16, mid, [0, TALL + 0.06, F + 0.09], [0, 0, 0], 1, 1, out);
  const doors = [-1, 1].map((s) => { const g = new T.Group(), m = mat('doors'), half = slab(WIDE / 2, TALL, m, [0, TALL / 2, 0], [0, 0, 0], 0.5, 1, g), uv = half.geometry.attributes.uv; if (s > 0) for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + 0.5); slab(0.16, TALL, dark, [-s * WIDE / 4, TALL / 2, -0.08], [0, Math.PI / 2, 0], 1, 1, g); slab(0.05, TALL, mid, [-s * WIDE / 4, TALL / 2, 0.004], [0, 0, 0], 1, 1, g); out.add(g); return g; });
  const slide = (k) => doors.forEach((g, i) => { const s = i ? 1 : -1; g.position.set(s * (WIDE / 4 + 0.24 + k * (WIDE / 2 - 0.1)), 0, F + 0.13); });

  /* ---------- sounds: all made on the spot ---------- */
  let ctx = null, bus = null;
  const hear = (c, v) => { if (!c) return; if (ctx !== c) { ctx = c; bus = c.createGain(); bus.connect(c.destination); } bus.gain.value = v; };
  const noise = (t, f, q, v, len) => { const n = ctx.createBufferSource(), b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * len), ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2); n.buffer = b; const l = ctx.createBiquadFilter(); l.type = 'bandpass'; l.frequency.value = f; l.Q.value = q; const g = ctx.createGain(); g.gain.value = v; n.connect(l).connect(g).connect(bus); n.start(t); };
  // the mechanic's noises: the impact gun, air as he goes past, the car landing, a breath in (1) or a long sigh out (0), and his steps
  const crew = { gun(off) { if (!ctx) return; const t = ctx.currentTime; for (let i = 0; i < 3; i++) { noise(t + i * 0.025, (off ? 2500 : 2100) + i * 60, 3.5, 0.85, 0.024); noise(t + i * 0.025, 210, 2, 0.9, 0.03); } noise(t, 5200, 1.2, 0.18, 0.08); noise(t + 0.072, off ? 900 : 480, 5, 0.7, 0.06); }, whoosh(len) { if (ctx) noise(ctx.currentTime, 620, 0.9, 0.7, len * 1.2); }, thud() { if (!ctx) return; const t = ctx.currentTime; noise(t, 120, 1.6, 1.6, 0.25); noise(t + 0.02, 3000, 0.8, 0.25, 0.4); }, foot(v) { if (ctx) { noise(ctx.currentTime, 260, 1.5, 0.5 * v, 0.06); noise(ctx.currentTime, 1700, 2, 0.08 * v, 0.03); } },
    breath(into) { if (!ctx) return; const t = ctx.currentTime, len = into ? 0.5 : 1.0, n = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * len | 0, ctx.sampleRate), d = b.getChannelData(0), l = ctx.createBiquadFilter(), g = ctx.createGain(); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; n.buffer = b; l.type = 'bandpass'; l.Q.value = 1.6; l.frequency.setValueAtTime(into ? 900 : 1500, t); l.frequency.linearRampToValueAtTime(into ? 1700 : 480, t + len); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(into ? 0.12 : 0.34, t + len * (into ? 0.7 : 0.18)); g.gain.linearRampToValueAtTime(0.0001, t + len); n.connect(l).connect(g).connect(bus); n.start(t); } };
  function paid() { if (!ctx) return; const t = ctx.currentTime; for (const [s, f] of [[0, 1320], [0.09, 1980]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.12, t + s); g.gain.exponentialRampToValueAtTime(0.001, t + s + 0.25); o.connect(g).connect(bus); o.start(t + s); o.stop(t + s + 0.26); } }

  function rumble() { if (!ctx) return; const t = ctx.currentTime + INTRO.open, len = INTRO.wide - INTRO.open; noise(t, 1800, 3, 0.5, 0.05); noise(t, 90, 1, 2.4, 0.3); for (let i = 0; i < 26; i++) { noise(t + i * len / 26, 70 + (i * 37 % 50), 1.2, 1.5, 0.22); if (i % 2) noise(t + i * len / 26 + 0.03, 520 + (i * 53 % 300), 4, 0.28, 0.05); } noise(t + len, 110, 1.2, 2.6, 0.4); noise(t + len, 1500, 4, 0.5, 0.06); }

  /* ---------- your car, the camera, taps ---------- */
  let view = null, setup = null, clock = 0, work = null, was = 'home', drag = { yaw: 0, pitch: 0, far: 1 }, rolling = 0, turned = 0;
  // target, distance, angle around, angle up
  const LOOK = { pit: [[PARK + 0.1, 0.62, 0], 5.3, 0.74, 0.19], rest: [[PARK + 0.5, 1.02, 0.25], 4.3, 1.0, 0.05], home: [[PARK + 0.05, 0.66, 0.1], 4.1, 0.66, 0.12], car: [[PARK + 0.05, 0.66, 0.1], 4.1, 0.66, 0.12], tires: [[PARK + 0.75, 0.36, 1.22], 2.0, 1.02, 0.12], wheels: [[PARK + 0.75, 0.36, 1.22], 1.7, 1.25, 0.08], coilovers: [[PARK + 0.5, 0.5, 1.0], 2.9, 0.75, 0.05], swayBars: [[PARK, 0.42, 1.6], 2.9, 0.3, 0.02], feel: [[PARK, 0.65, 0.2], 4.6, 0.62, 0.13], gearbox: [[PARK + 0.3, 0.75, 0.0], 2.7, 1.05, 0.3], paint: [[PARK, 0.6, 0.1], 4.9, 0.52, 0.2], spot: [[PARK, 0.65, 0], 2, 0, 0], vL: [[PARK, 0.62, -0.1], 4.6, Math.PI / 2, 0.06], vR: [[PARK, 0.62, -0.1], 4.6, -Math.PI / 2, 0.06], vT: [[PARK, 0.9, -0.1], 4.6, -Math.PI / 2, 1.48], vF: [[PARK, 0.62, 1.6], 2.9, 0, 0.16], vB: [[PARK, 0.62, -1.9], 2.9, Math.PI, 0.16], front: [[PARK, 0.5, 1.7], 3.0, 0.42, 0.1], rear: [[PARK, 0.62, -1.7], 3.3, 2.5, 0.2], side: [[PARK, 0.55, 0], 4.3, 1.3, 0.1], high: [[PARK, 0.7, 0.4], 4.6, 0.5, 0.62], engine: [[PARK, 0.75, 1.2], 2.7, 0.38, 0.5] };
  const cam = new T.PerspectiveCamera(50, 1, 0.1, 60), eye = { t: [0, 1.35, 0], d: 16, y: 0, p: 0 }; let look = 'home', t0 = 99, tall = 1, full = [1, 1], area = [0, 0, 1, 1];
  function aim(w, h, a) { full = [w, h]; area = a; lens(); }
  // the picture fills the screen while the doors open, then makes room for the menu
  function lens() { const [w, h] = full, k = ease((t0 - INTRO.menu + 0.5) / 1.1), [x, y, bw, bh] = [0, 0, w, h].map((v, i) => lerp(v, area[i], k)), up = bw < bh * 1.35, f = up ? 60 : 48; cam.aspect = w / h; cam.fov = 2 * Math.atan(Math.tan(f / 114.592) * h / bh) * 57.2958; cam.setViewOffset(w, h, w / 2 - x - bw / 2, h / 2 - y - bh / 2, w, h); tall = up ? clamp(1.12 * bh / bw, 1, 1.6) : 1; }
  function camera(dt) {
    const all = look === 'home' || look === 'car', L = all && tall > 1 ? [[PARK, 0.42, 0.1], 4.4, 0.62, 0.14] : LOOK[look], D = L[1] * drag.far * (all || look === 'pit' ? tall : look[0] === 'v' ? (tall > 1 ? Math.min(1.3, tall) : 0.98) : tall > 1 ? 1.05 : 0.95), Y = L[2] + drag.yaw, P = L[3] + drag.pitch;
    if (t0 < INTRO.inside) { // the glide in: straight at the doors, through them, then round to the front corner of the car
      t0 += dt; slide(ease((t0 - INTRO.open) / (INTRO.wide - INTRO.open)) * 0.985 + 0.015); const k = clamp(t0 / INTRO.inside, 0, 1), go = k * k * (1.9 - 0.9 * k), turn = ease((k - 0.42) / 0.58); for (let i = 0; i < 3; i++) eye.t[i] = lerp([0, 1.35, 0][i], L[0][i], ease((k - 0.25) / 0.75)); eye.d = lerp(15.6, D, go); eye.y = lerp(0, Y, turn); eye.p = lerp(0.012, P, turn); lens(); if (t0 >= INTRO.inside) t0 = INTRO.inside; }
    else { if (t0 < 99) { t0 += dt; lens(); if (t0 > INTRO.inside + 1.5) t0 = 99; } const k = 1 - Math.exp(-dt * 4.5); for (let i = 0; i < 3; i++) eye.t[i] += (L[0][i] - eye.t[i]) * k; eye.d += (D - eye.d) * k; eye.y += (Y - eye.y) * k; eye.p += (P - eye.p) * k; }
    spill.material.color.setScalar(1 - ease((t0 - 2.9) / 1.4)); spill.visible = t0 < 4.4;
    const c = Math.cos(eye.p), p = [eye.t[0] + Math.sin(eye.y) * c * eye.d, Math.max(0.22, eye.t[1] + Math.sin(eye.p) * eye.d), eye.t[2] + Math.cos(eye.y) * c * eye.d]; cam.position.set(...p); cam.lookAt(...eye.t); out.visible = t0 < INTRO.inside && p[2] > F - 1.2;
  }
  function park(dt) {
    turned += rolling / 60 * 6.283 / 3.6 * dt; pit.step(dt); const lift = pit.up * 0.24; // the mechanic does the work (js/pit.js)
    if (work) { work.t += dt; if (!work.done && work.t > 0.8) { work.done = true; work.mid(); } if (pit.resting) { const e = work.end; work = null; if (look === 'pit') see('rest'); e(); } } else if (pit.leaving && look === 'rest') see(was);
    const s = setup, r = (s.rim * 12.7 + s.tireWidth * s.sidewall / 100) / 1000, hf = s.heightF / 1000, hr = s.heightR / 1000, tilt = Math.atan2(hr - hf, 2.62); view.body.position.set(PARK, 0.5 + (r - 0.305) + (hf + hr) / 2 + lift, -view.shift); view.body.rotation.set(tilt, 0, 0); view.brake.visible = false; view.shade(0.9);
    view.wheels.forEach((o, i) => { const [out, spin] = pit.wheel(i), side = i % 2 ? -1 : 1, front = i < 2; o.position.set(PARK + side * (view.track[front ? 0 : 1] / 2 + (front ? s.offF : s.offR) / 1000 + out * 0.5), r + lift * 0.8, front ? view.axle[0] : view.axle[1]); o.rotation.set(0, 0, -(front ? s.camF : s.camR) * side / 57.3); if (front && !work) o.rotation.y = look === 'home' || look === 'car' || look === 'paint' ? 0.32 : 0; o.spin.rotation.x = 0.4 + spin + (front ? 0 : turned); o.fit(r, s); });
  }
  const ray = new T.Raycaster(), flat = new T.Plane(), at = new T.Vector3(), SKIN = { L: [[1, 0, 0], 0.78], R: [[-1, 0, 0], 0.78], T: [[0, 1, 0], 1], F: [[0, 0, 1], 1.9], B: [[0, 0, -1], 2.2] };
  const onSide = (id, x, y, z) => { y -= view.body.position.y - 0.5; return id === 'L' ? [-z, y] : id === 'R' ? [z, y] : id === 'T' ? [z, x] : id === 'F' ? [x, y] : [-x, y]; };
  // for the livery maker: where a finger is on one side of the car, in meters. spot: on a flat sheet held against that side. touch: on the car itself
  function place(nx, ny, id, touch) { if (!view) return null; ray.setFromCamera({ x: nx, y: ny }, cam); if (touch) { const h = ray.intersectObject(view.body, true)[0]; return h ? onSide(id, h.point.x, h.point.y, h.point.z) : null; } const [n, d] = SKIN[id]; flat.normal.set(...n); flat.constant = -d; return ray.ray.intersectPlane(flat, at) ? onSide(id, at.x, at.y, at.z) : null; }
  // what did the finger land on? The car is checked piece by piece, so the camera can go to the exact place you touched
  function tap(nx, ny) { if (!view) return null; ray.setFromCamera({ x: nx, y: ny }, cam); const h = ray.intersectObjects([view.body, ...view.wheels], true)[0]; if (!h) return null; const n = h.face.normal.clone().transformDirection(h.object.matrixWorld), c = cam.position.clone().sub(h.point).normalize(); if (n.dot(c) < 0) n.negate(); n.multiplyScalar(1.6).add(c).normalize(); const w = view.wheels.some((o) => { let q = h.object; while (q && q !== o) q = q.parent; return !!q; }), L = LOOK.spot; L[0] = h.point.toArray(); L[1] = w ? 1.45 : 1.85; L[2] = Math.atan2(n.x, n.z); L[3] = clamp(Math.asin(clamp(n.y, -1, 1)), -0.08, 0.95); L[2] -= Math.round((L[2] - eye.y) / 6.28318) * 6.28318; return 'spot'; }
  age(T, scene); const pit = await makePit(age, scene, crew);
  function see(n) { if (!LOOK[n]) n = 'home'; look = n; Object.assign(drag, { yaw: 0, pitch: 0, far: 1 }); eye.y -= Math.round((eye.y - LOOK[n][2]) / 6.28318) * 6.28318; }
  return { scene, cam, tap, place, hear, paid, aim, get busy() { return !!work; }, get eye() { return eye; }, get look() { return look; },
    get arriving() { return t0 < INTRO.menu; }, get logo() { return t0 > INTRO.logo; }, skip() { if (t0 < INTRO.inside - 0.05) { t0 = INTRO.inside; Object.assign(eye, { d: LOOK.home[1] * tall * 1.25, y: LOOK.home[2] - 0.2, p: LOOK.home[3], t: [...LOOK.home[0]] }); } },
    enter(v, s) { view = v; setup = s; scene.add(v.body, ...v.wheels); look = 'home'; Object.assign(drag, { yaw: 0, pitch: 0, far: 1 }); t0 = 0; slide(0.015); park(0); lens(); camera(0); rumble(); },
    leave() { work = null; pit.stop(); }, setup(s) { setup = s; },
    see(n) { if (work) was = LOOK[n] && n !== 'spot' ? n : 'home'; else see(n); }, pit, draw(R, w, h) { pit.draw(R, w, h, cam, view); }, drawn() { pit.drawn(); }, hurry() { pit.skip(); },
    // drag to look around. The whole car can be circled; one spot can be seen from about 70 degrees either way
    turn(dx, dy) { const L = LOOK[look], all = ['home', 'car', 'paint', 'feel', 'high', 'side'].includes(look); drag.yaw = all ? drag.yaw - dx : clamp(drag.yaw - dx, -1.25, 1.25); drag.pitch = clamp(drag.pitch + dy, Math.min(0, -0.12 - L[3]), Math.max(1.05, L[3]) - L[3]); },
    zoom(k) { drag.far = clamp(drag.far * k, 0.55, 1.5); }, roll(rpm) { rolling = rpm; }, click() { if (ctx) { noise(ctx.currentTime, 2600, 5, 0.5, 0.02); noise(ctx.currentTime + 0.05, 900, 3, 0.6, 0.04); } },
    build(part, mid, end) { work = { t: 0, part, mid, end, done: false }; if (look !== 'pit' && look !== 'rest') was = look === 'spot' ? 'home' : look; see('pit'); pit.start(view.axle[0], view.axle[1]); }, step(dt) { clock += dt; park(dt); camera(dt); } };
}
