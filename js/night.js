// Midnight. Everything is black until something lights it: two weak old headlights, the odd street lamp, and the red behind the tail lamps.
export const night = { on: { value: 0 }, head: { value: null }, fwd: { value: null }, side: { value: null }, up: { value: null }, lamps: { value: null }, tail: { value: null }, red: { value: 0 }, head2: { value: null }, fwd2: { value: null }, side2: { value: null }, up2: { value: null }, two: { value: 0 } }; // the ones with a 2 are the rival's
export const isNight = true;
export function nightSetup(T) { for (const k of ['head', 'fwd', 'side', 'up', 'tail', 'head2', 'fwd2', 'side2', 'up2']) night[k].value = new T.Vector3(); night.lamps.value = [0, 1, 2, 3].map(() => new T.Vector4(0, -1e4, 0, 0)); }
const NAMES = [['uNt', 'on'], ['uHp', 'head'], ['uHf', 'fwd'], ['uHs', 'side'], ['uHu', 'up'], ['uSl', 'lamps'], ['uTp', 'tail'], ['uRd', 'red'], ['uHp2', 'head2'], ['uHf2', 'fwd2'], ['uHs2', 'side2'], ['uHu2', 'up2'], ['uTwo', 'two']];
// added to everything in the world by js/retro.js
export function darken(s) {
  for (const [a, b] of NAMES) s.uniforms[a] = night[b];
  s.vertexShader = 'varying vec3 vWp;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
  s.fragmentShader = `varying vec3 vWp; uniform float uNt, uRd, uTwo; uniform vec3 uHp, uHf, uHs, uHu, uTp, uHp2, uHf2, uHs2, uHu2; uniform vec4 uSl[4];
  float lamp(vec3 q, vec3 f, vec3 s, vec3 u, vec3 n) { float d = length(q), a = dot(q, f), x = abs(dot(q, s)) / (max(a, 0.0) + 2.6), y = dot(q, u) / max(a, 0.6);
    return exp(-x * x * 3.4) * (smoothstep(0.1, -0.03, y) + 0.13 * smoothstep(0.55, 0.05, y)) * smoothstep(-2.2, 3.2, a) / (1.0 + d * d / 900.0) * mix(0.5, 1.0, abs(dot(n, q / max(d, 0.1)))); }
  vec3 midnight(vec3 c, vec3 p) {
    vec3 n = normalize(cross(dFdx(p), dFdy(p)) + 1e-6);
    float gray = dot(c, vec3(0.3, 0.59, 0.11)), white = smoothstep(0.5, 0.78, min(c.r, min(c.g, c.b)));
    // low beams: wide and short, cut off just above the nose, with a little stray light into the trees
    float beam = lamp(p - uHp, uHf, uHs, uHu, n); if (uTwo > 0.01) beam += uTwo * lamp(p - uHp2, uHf2, uHs2, uHu2, n);
    vec3 light = vec3(0.034, 0.04, 0.056) + vec3(1.0, 0.9, 0.7) * beam * (1.45 + 1.3 * white);
    for (int i = 0; i < 4; i++) { vec3 l = uSl[i].xyz - p; float r = dot(l, l); light += vec3(0.78, 0.88, 1.0) * uSl[i].w * (0.25 + 0.75 * max(0.0, l.y) / sqrt(r + 0.1)) * (1.0 + 0.5 * white) / (1.0 + r / 42.0) * smoothstep(1500.0, 300.0, r); }
    vec3 t = p - uTp; light += vec3(1.0, 0.07, 0.04) * uRd * smoothstep(0.3, -0.9, dot(t, uHf)) / (1.0 + dot(t, t) / 2.2);
    return mix(vec3(gray), c, 0.62) * light;
  }\n` + s.fragmentShader.replace('#include <fog_fragment>', 'if (uNt > 0.5) gl_FragColor.rgb = midnight(gl_FragColor.rgb, vWp);\n#include <fog_fragment>');
}
// light that lands on a car's body: the street lamps, and the other car's headlights. Its own beams never touch it. theirs: 1 on the rival's car
export function nightOnCar(s, theirs) { for (const [a, b] of NAMES) if (!s.uniforms[a]) s.uniforms[a] = night[b]; s.uniforms.uTheirs = theirs; }
export const CAR_LIGHT = `uniform float uTwo, uTheirs; uniform vec3 uHp, uHf, uHs, uHu, uHp2, uHf2, uHs2, uHu2; uniform vec4 uSl[4];
  float beamOn(vec3 q, vec3 f, vec3 s, vec3 u, vec3 n) { float d = length(q), a = dot(q, f), x = abs(dot(q, s)) / (max(a, 0.0) + 2.6), y = dot(q, u) / max(a, 1.6);
    return exp(-x * x * 3.4) * mix(0.16, 1.0, smoothstep(0.34, 0.02, y)) * smoothstep(-0.2, 1.4, a) / (1.0 + d * d / 260.0) * (0.12 + 0.88 * max(0.0, dot(n, -q / max(d, 0.1)))); }
  vec3 onCar(vec3 p, vec3 m) { vec3 n = uTheirs > 0.5 ? uHs2 * m.x + uHu2 * m.y + uHf2 * m.z : uHs * m.x + uHu * m.y + uHf * m.z, sum = vec3(0.0);
    for (int i = 0; i < 4; i++) { vec3 l = uSl[i].xyz - p; float r = dot(l, l); sum += vec3(0.8, 0.89, 1.0) * uSl[i].w * (0.55 + 1.35 * max(0.0, dot(n, l) / sqrt(r + 0.1))) / (1.0 + r / 42.0) * smoothstep(1500.0, 300.0, r); }
    if (uTheirs > 0.5) sum += vec3(1.0, 0.91, 0.74) * 1.5 * beamOn(p - uHp, uHf, uHs, uHu, n); else if (uTwo > 0.01) sum += vec3(1.0, 0.91, 0.74) * 1.5 * uTwo * beamOn(p - uHp2, uHf2, uHs2, uHu2, n);
    return min(sum, vec3(1.25)); }
`.replace(/\n/g, ' ');
// how an old camcorder sees a light: a burnt-out middle, a small halo, and a star of thin points
export function glowTex(T) { const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n), ARMS = [[0.09, 1, 0.017], [1.66, 0.94, 0.017], [0.87, 0.6, 0.013], [2.44, 0.55, 0.013]]; // angle, length, width
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = (i - n / 2 + 0.5) / (n / 2), b = (j - n / 2 + 0.5) / (n / 2), r = Math.hypot(a, b); let v = Math.max(0, 1 - r / 0.55) ** 3 * 0.4 + Math.min(1, Math.max(0, 1 - (r - 0.075) / 0.07)); for (const [t, l, w] of ARMS) { const u = Math.abs(a * Math.cos(t) + b * Math.sin(t)), q = Math.abs(b * Math.cos(t) - a * Math.sin(t)), f = Math.max(0, 1 - u / l); v += Math.max(0, 1 - q / (w * (0.35 + 2.4 * f * f))) * f ** 1.3 * 0.95; } d.data.set([255, 255, 255, Math.min(1, v) * 255], (j * n + i) * 4); } x.putImageData(d, 0, 0); return new T.CanvasTexture(c); }
export class Lights { // the glows themselves, and which street lamps are near enough to matter
  constructor(T, scene) { this.T = T; this.map = glowTex(T); this.v = new T.Vector3(); const s = (color, n) => Array.from({ length: n }, () => { const o = new T.Sprite(new T.SpriteMaterial({ map: this.map, color, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); o.renderOrder = 4; o.visible = false; scene.add(o); return o; }); this.front = s('#fff3d6', 4); this.back = s('#ff2a18', 2); this.street = s('#dfeaff', 14); this.near = 0; this.spots = { f: [0.63, 0.44, 0.097, 1.77], b: [0.58, 0.15, -2.24] }; /* where the lamps sit on the car you are in */ this.front2 = s('#fff3d6', 4); this.back2 = s('#ff2a18', 2); }
  // p, M: where the car is and how it is turned. cam: the camera
  step(p, M, brake, lamps, cam, shine, off) { // off: pop-ups that are still down
    const at = (x, y, z, o) => o.set(p[0] + M[0] * x + M[3] * y + M[6] * z, p[1] + M[1] * x + M[4] * y + M[7] * z, p[2] + M[2] * x + M[5] * y + M[8] * z), n = night; n.fwd.value.set(M[6], M[7], M[8]); n.side.value.set(M[0], M[1], M[2]); n.up.value.set(M[3], M[4], M[5]); at(0, off ? -5e3 : 0.12, 1.8, n.head.value); at(0, 0.1, -2.1, n.tail.value); n.red.value = brake ? 0.4 : 0.12; const near = (o, m) => { this.v.copy(cam.position).sub(o.position); const l = this.v.length(); o.position.addScaledVector(this.v, Math.min(0.5, m / Math.max(l, 0.1))); }; // a little toward you, so the points are not cut off by what the light sits on
    const face = (o, way) => { this.v.copy(cam.position).sub(o.position).normalize(); return Math.max(0, (this.v.x * M[6] + this.v.y * M[7] + this.v.z * M[8]) * way); };
    this.front.forEach((o, i) => { const q = this.spots.f; at([-q[0], -q[1], q[1], q[0]][i], q[2], q[3], o.position); const f = off ? 0 : face(o, 1); o.visible = f > 0.05; o.scale.setScalar(0.6 + 2.9 * f * f); o.material.opacity = Math.min(1, f * 1.5); near(o, 0.5); });
    this.back.forEach((o, i) => { const q = this.spots.b; at(i ? q[0] : -q[0], q[1], q[2], o.position); const f = face(o, -1); o.visible = f > 0.05; o.scale.setScalar(brake ? 1.7 : 0.75); o.material.opacity = f * (brake ? 0.62 : 0.16); near(o, 0.35); });
    const c = cam.position, L = lamps.map((l) => [(l[0] - p[0]) ** 2 + (l[2] - p[2]) ** 2, l, (l[0] - c.x) ** 2 + (l[2] - c.z) ** 2]); L.sort((a, b) => a[0] - b[0]); let sum = 0;
    for (let i = 0; i < 4; i++) { const q = L[i], o = n.lamps.value[i]; if (!q) { o.w = 0; continue; } o.set(...q[1].slice(0, 3), 1.5); sum += 1.5 / (1 + (q[0] + (q[1][1] - p[1]) ** 2) / 42); } this.near = sum;
    L.sort((a, b) => a[2] - b[2]); this.street.forEach((o, i) => { const q = L[i]; o.visible = !!q && q[2] < 400 * 400; if (!o.visible) return; o.position.set(...q[1]); o.scale.setScalar((5.2 + Math.sqrt(q[2]) * 0.07) * (q[1][4] || 1)); o.material.color.set(q[1][3] || '#dfeaff'); near(o, 1.2); o.material.opacity = Math.min(1, 1.3 - Math.sqrt(q[2]) / 420); });
  }
  // the rival's lights: the same glows on his car, and his beams on the road. Call with nothing when he is not there
  rival(p, M, brake, cam, spots = this.spots, off = false) { const n = night, all = [...this.front2, ...this.back2]; n.two.value = p && !off ? 1 : 0; if (!p) { for (const o of all) o.visible = false; return; }
    const at = (x, y, z, o) => o.set(p[0] + M[0] * x + M[3] * y + M[6] * z, p[1] + M[1] * x + M[4] * y + M[7] * z, p[2] + M[2] * x + M[5] * y + M[8] * z); n.fwd2.value.set(M[6], M[7], M[8]); n.side2.value.set(M[0], M[1], M[2]); n.up2.value.set(M[3], M[4], M[5]); at(0, 0.12, 1.8, n.head2.value);
    all.forEach((o, i) => { const f = i < 4, F = spots.f, B = spots.b; at(f ? [-F[0], -F[1], F[1], F[0]][i] : i === 4 ? -B[0] : B[0], f ? F[2] : B[1], f ? F[3] : B[2], o.position); this.v.copy(cam.position).sub(o.position); const l = this.v.length(), k = Math.max(0, (this.v.x * M[6] + this.v.y * M[7] + this.v.z * M[8]) / Math.max(l, 0.1) * (f ? (off ? 0 : 1) : -1)); o.visible = k > 0.05 && l < 260; o.scale.setScalar(f ? 0.6 + 2.9 * k * k : brake ? 1.7 : 0.85); o.material.opacity = f ? Math.min(1, k * 1.5) : k * (brake ? 0.7 : 0.3); o.position.addScaledVector(this.v, Math.min(0.5, (f ? 0.5 : 0.35) / Math.max(l, 0.1))); }); }
  hide() { for (const o of [...this.front, ...this.back, ...this.street, ...this.front2, ...this.back2]) o.visible = false; night.two.value = 0; }
}
