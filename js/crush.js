// Mild soft bodywork. A hit squashes the body in around the spot, it springs back part of the way, and the rest stays as a dent. Nothing ever falls off,
// and it is only for the eye: the car drives exactly the same. Every dent is a place, a direction and a depth, and the graphics chip bends
// each corner of the body by all of them, so bumpers, lips and the livery bend together.
const SLOTS = 10, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DEEP = { end: 0.27, side: 0.13, roof: 0.12 }, WIDE = { end: 0.78, side: 0.62, roof: 0.8 }, SOFT = 9, START = 1.6; // meters a part can go in, and how far around it bends. SOFT: bigger needs a harder hit. START: hits slower than this, in m/s, leave nothing
const SMALL = { end: 0.07, side: 0.045, roof: 0.04 }; // after a run a big hit is pulled back out to this. That much stays until you pay to have it fixed
const SPRING = 40, LOOSE = 0.26; // how fast the metal moves, and how much it wobbles (1 is not at all)
const VERT = `uniform vec4 uDent[${SLOTS}]; uniform vec3 uPush[${SLOTS}]; uniform float uBent; varying vec3 vDented; varying float vHurt;
  vec3 dented(vec3 p) { if (uBent < 0.5) return vec3(0.0); vec3 o = vec3(0.0); float rough = 0.84 + 0.3 * sin(p.x * 19.0 + p.z * 11.0) * sin(p.y * 23.0 + p.z * 17.0 + 1.0);
    for (int i = 0; i < ${SLOTS}; i++) { float w = uDent[i].w, d = length(uPush[i]); if (w < 0.01 || d < 0.0005) continue; vec3 q = p - uDent[i].xyz, n = uPush[i] / d; float s = dot(q, n), r = length(q - n * s); o += uPush[i] * (1.0 - smoothstep(0.1, 1.0, r / w)) * (1.0 - smoothstep(0.0, 1.0, s / (w * 1.25))) * rough; }
    float l = length(o); return l > 0.34 ? o * 0.34 / l : o; }
`;
// cut long triangles into shorter ones, so a big flat door has enough corners to bend. lists: [[numbers, how many per corner]...], the first one is where the corners are
export function fine(lists, max = 0.27) { let L = lists.map(([a]) => Array.from(a)); const size = lists.map((q) => q[1]);
  for (let round = 0; round < 6; round++) { const out = L.map(() => []), P = L[0], n = P.length / 9; let cut = 0; const far = (a, b) => Math.hypot(P[a] - P[b], P[a + 1] - P[b + 1], P[a + 2] - P[b + 2]) > max;
    for (let t = 0; t < n; t++) { const c = [t * 3, t * 3 + 1, t * 3 + 2], m = [0, 1, 2].map((k) => far(c[k] * 3, c[(k + 1) % 3] * 3)), many = m[0] + m[1] + m[2], put = (...pts) => pts.forEach(([a, b]) => L.forEach((q, j) => { const z = size[j]; for (let k = 0; k < z; k++) out[j].push(b === undefined ? q[a * z + k] : (q[a * z + k] + q[b * z + k]) / 2); }));
      if (!many) { put([c[0]], [c[1]], [c[2]]); continue; } cut++; const [a, b, d] = many === 3 ? c : many === 1 ? [0, 1, 2].map((k) => c[(k + m.indexOf(true)) % 3]) : [0, 1, 2].map((k) => c[(k + m.indexOf(false) + 1) % 3]); // one long side: a-b. Two: a-b and b-d
      if (many === 3) put([a], [a, b], [a, d], [a, b], [b], [b, d], [a, d], [b, d], [d], [a, b], [b, d], [a, d]); else if (many === 1) put([a], [a, b], [d], [a, b], [b], [d]); else put([a, b], [b], [b, d], [a], [a, b], [b, d], [a], [b, d], [d]); }
    L = out; if (!cut) break; }
  return L.map((q) => new Float32Array(q)); }
// what the painted body's shader needs to shade a dent: how the surface has turned there
export const DENT_FRAG = 'uniform float uBent; varying vec3 vDented; varying float vHurt; vec3 kink = vec3(0.0);\n';
export const DENT_TURN = 'if (uBent > 0.5 && vHurt > 0.0015) { vec3 k0 = cross(dFdx(vP), dFdy(vP)), k1 = cross(dFdx(vDented), dFdy(vDented)); float l0 = length(k0), l1 = length(k1); if (l0 > 1e-12 && l1 > 1e-12) { k0 /= l0; k1 /= l1; if (dot(k0, nn) < 0.0) { k0 = -k0; k1 = -k1; } kink = (k1 - k0) * smoothstep(0.0015, 0.02, vHurt); } }';
// dents from a save, checked. What fixing them costs, in CR: 250 for a small one, 1,000 for a car that is beat up all over
export const cleanDents = (r) => (Array.isArray(r) ? r : []).filter((q) => q && SMALL[q.kind] && [q.p, q.n].every((v) => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)) && Number.isFinite(q.to) && Number.isFinite(q.w)).slice(0, SLOTS).map((q) => ({ p: q.p, n: q.n, kind: q.kind, w: clamp(q.w, 0.2, 1), to: clamp(q.to, 0, SMALL[q.kind]) }));
export const fixPrice = (list) => (list.length ? Math.round((250 + 750 * clamp((list.reduce((a, q) => a + q.to / SMALL[q.kind], 0) - 1) / 5, 0, 1)) / 10) * 10 : 0);
export function makeCrush(T, origin, box) { // origin: where the body sits on the car. box: { x, front, rear } of its outside
  const dent = { value: Array.from({ length: SLOTS }, () => new T.Vector4()) }, push = { value: Array.from({ length: SLOTS }, () => new T.Vector3()) }, bent = { value: 0 }, all = Array.from({ length: SLOTS }, () => ({ on: 0 })); let time = 0, mended = 0, due = false;
  return { all, get worst() { return all.reduce((a, q) => Math.max(a, q.on ? q.to : 0), 0); },
    // lets a material bend
    wear(m) { const inner = m.hasOwnProperty('onBeforeCompile') ? m.onBeforeCompile : null; m.userData.kind = (m.userData.kind || '') + 'dent'; m.customProgramCacheKey = () => m.userData.kind; m.onBeforeCompile = (s, r) => { if (inner) inner(s, r); s.uniforms.uDent = dent; s.uniforms.uPush = push; s.uniforms.uBent = bent; s.vertexShader = VERT + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{ vec3 o = dented(position); transformed += o; vDented = transformed; vHurt = length(o); }'); }; return m; },
    // at: where, from the middle of the car, in its own directions. way: which way the metal is pushed. tree: the spot is on the car's middle line, so move it out to the skin
    hit(at, way, speed, tree) { if (speed < START) return; const all3 = Math.hypot(...way) || 1; way = way.map((q) => q / all3); const l = Math.hypot(way[0], way[2]); let p = [at[0] - origin.x, at[1] - origin.y, at[2] - origin.z], n, kind;
      if (way[1] < -0.6) { n = [0, -1, 0]; kind = 'roof'; p[1] = 1.3; } else { if (l < 0.3) return; n = [way[0] / l, 0, way[2] / l]; if (tree) { const a = -n[0], b = -n[2], t = Math.min(Math.abs(a) > 0.02 ? (Math.sign(a) * box.x - p[0]) / a : 9, Math.abs(b) > 0.02 ? ((b > 0 ? box.front : box.rear) - p[2]) / b : 9); p[0] += a * t; p[2] += b * t; if (Math.abs(p[0]) > box.x - 0.02 && p[2] < box.front - 0.35 && p[2] > box.rear + 0.35) n = [-Math.sign(p[0]), 0, 0]; } /* a trunk against the door pushes the door in */ p[0] = clamp(p[0], -box.x, box.x); p[2] = clamp(p[2], box.rear, box.front); p[1] = tree ? 0.55 : 0.5; kind = Math.abs(n[2]) > 0.55 ? 'end' : 'side'; }
      const deep = DEEP[kind] * (1 - Math.exp(-(speed - START) / SOFT)); let s = all.find((q) => q.on && q.kind === kind && Math.hypot(q.p[0] - p[0], q.p[1] - p[1], q.p[2] - p[2]) < 0.42 && q.n[0] * n[0] + q.n[1] * n[1] + q.n[2] * n[2] > 0.6);
      if (s) { if (time - s.at > 0.35) { s.base = s.to * 0.75; s.vel += deep * SPRING * 0.5; } s.at = time; s.to = Math.min(DEEP[kind], Math.max(s.to, s.base + deep)); return; } // the same spot again goes in a bit further, up to its limit
      s = all.find((q) => !q.on) || all.reduce((a, q) => (q.to < a.to ? q : a)); if (s.on && s.to > deep) return; Object.assign(s, { on: 1, p, n, kind, w: WIDE[kind] * (tree ? 0.72 : 1), to: deep, base: 0, x: 0, vel: 0, at: time }); },
    clear() { for (const s of all) s.on = 0; due = false; mended = 0; this.step(0); },
    // what stays on the car between runs, and putting it back on
    settle() { for (const s of all) if (s.on) { s.to = s.x = Math.min(s.to, SMALL[s.kind]); s.base = s.to * 0.75; s.vel = 0; if (s.to < 0.006) s.on = 0; } this.step(0); },
    list() { return due ? [] : all.filter((s) => s.on).map((s) => ({ p: s.p.map((v) => +v.toFixed(3)), n: s.n.map((v) => +v.toFixed(3)), kind: s.kind, w: +s.w.toFixed(3), to: +Math.min(s.to, SMALL[s.kind]).toFixed(4) })); },
    load(list) { this.clear(); (list || []).slice(0, SLOTS).forEach((q, i) => Object.assign(all[i], { on: 1, p: [...q.p], n: [...q.n], kind: q.kind, w: q.w, to: q.to, base: q.to * 0.75, x: q.to, vel: 0, at: -9 })); this.step(0); },
    // the shop: paid, then the metal pops back out
    pay() { due = true; }, mend() { if (mended) return; mended = time + 1; for (const s of all) s.to = 0; },
    step(dt, hide) { time += dt; if (mended && time > mended) { mended = 0; due = false; for (const s of all) s.on = 0; } let any = 0; const n = 4, h = Math.min(dt, 0.05) / n; all.forEach((s, i) => { if (!s.on) { dent.value[i].w = 0; push.value[i].set(0, 0, 0); return; } any = 1; for (let k = 0; k < n && h; k++) { s.vel += (-(s.x - s.to) * SPRING * SPRING - 2 * LOOSE * SPRING * s.vel) * h; s.x += s.vel * h; } const d = Math.max(0, s.x); dent.value[i].set(s.p[0], s.p[1], s.p[2], s.w); push.value[i].set(s.n[0] * d, s.n[1] * d, s.n[2] * d); }); bent.value = any && !hide ? 1 : 0; } };
}
