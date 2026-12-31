// The player's own E30 ("E30 low poly stock", made in the Art of Touge Car Builder) on Style 5 basketweaves.
// Looks only: nothing in here touches the handling. Paint color and reflections are added on top of his painted pictures.
import { gloss } from './shine.js';
import { makeDressup } from './dressup.js';
//   cars/e30.json  the body: corners (half millimetres) and triangles
//   cars/e30.jpg   its paint: five flat pictures of the car (left, right, top, front, back) in one image
//   cars/e30-mask.png  what is what on that picture. Red: painted metal, which takes the color from the paint booth. Green: glass. Black: trim, lamps, rubber
//   tex/wheels.png, tex/sidewall.png, tex/tread.png  the wheels and tires
// The body is in car space: x left, y up from the road, z forward.
const S = 200, W = 1200, H = 1944, R = [[-1.2, 1.2], [-0.2, 2.2], [-3, 3]], AX = 'xyz';
const VIEWS = [{ n: [1, 0, 0], x: 0, y: 0, u: 2, v: 1 }, { n: [-1, 0, 0], x: 0, y: 488, u: 2, v: 1 }, { n: [0, 1, 0], x: 0, y: 976, u: 2, v: 0 }, { n: [0, 0, 1], x: 0, y: 1464, u: 0, v: 1 }, { n: [0, 0, -1], x: 488, y: 1464, u: 0, v: 1 }];
const RIDE = 0.5, SHIFT = -0.0135; // center of mass above the road; slides the body so its arches sit evenly over the game's axles
const picture = (T, url, o) => new Promise((ok, no) => new T.TextureLoader().load(url, (t) => { Object.assign(t, o); t.needsUpdate = true; ok(t); }, undefined, () => no(new Error('The car did not load'))));

export async function loadE30(T) {
  const [d, paint, marks] = await Promise.all([fetch('cars/e30.json').then((r) => { if (!r.ok) throw new Error('The car did not load'); return r.json(); }),
    picture(T, 'cars/e30.jpg', { flipY: false, magFilter: T.NearestFilter, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }), picture(T, 'cars/e30-mask.png', { flipY: false, magFilter: T.NearestFilter, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 })]);
  for (let i = 0; i < d.v.length; i += 3) if (Math.abs(d.v[i] * d.unit) < 0.0061) d.v[i] = 0; // and close the hairline gap between the halves
  // the two halves have hidden walls where they meet in the middle: leave them out, they flicker through the hood
  { const X = (i) => d.v[i * 3] * d.unit, Y = (i) => d.v[i * 3 + 1], Z = (i) => d.v[i * 3 + 2], keep = []; for (let i = 0; i < d.f.length; i += 3) { const [a, b, c] = [d.f[i], d.f[i + 1], d.f[i + 2]], y1 = Y(b) - Y(a), z1 = Z(b) - Z(a), y2 = Y(c) - Y(a), z2 = Z(c) - Z(a), x1 = (X(b) - X(a)) / d.unit, x2 = (X(c) - X(a)) / d.unit, nx = y1 * z2 - z1 * y2, l = Math.hypot(nx, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) || 1; if (Math.max(Math.abs(X(a)), Math.abs(X(b)), Math.abs(X(c))) < 0.06 && Math.abs(nx) / l > 0.7) continue; keep.push(a, b, c); } d.f = keep; }
  // flat-shaded: every triangle gets its own corners, its facing, and light painted in
  const n3 = d.f.length, pos = new Float32Array(n3 * 3), nor = new Float32Array(n3 * 3), col = new Float32Array(n3 * 3), sun = [0.35, 0.83, 0.43];
  for (let i = 0; i < n3; i += 3) {
    const q = [0, 1, 2].map((k) => { const j = d.f[i + k] * 3; return [d.v[j] * d.unit, d.v[j + 1] * d.unit, d.v[j + 2] * d.unit]; }), u = q[1].map((v, k) => v - q[0][k]), v = q[2].map((w, k) => w - q[0][k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; n.forEach((_, k) => (n[k] /= l));
    const s = 0.6 + 0.4 * Math.max(0, n[0] * sun[0] + n[1] * sun[1] + n[2] * sun[2]) + 0.05 * n[1];
    for (let k = 0; k < 3; k++) { pos.set(q[k], (i + k) * 3); nor.set(n, (i + k) * 3); col.set([s, s, s * 1.01], (i + k) * 3); }
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
  // rounded facings for the reflections: neighbors that nearly line up share one, so the shine rolls over the body instead of breaking on every triangle
  { const at = new Map(), key = (i) => [0, 1, 2].map((k) => Math.round(pos[i * 3 + k] * 250)).join(), rn = new Float32Array(n3 * 3); for (let i = 0; i < n3; i++) { const k = key(i); (at.get(k) || at.set(k, []).get(k)).push(i); } for (const l of at.values()) for (const i of l) { let x = 0, y = 0, z = 0; for (const j of l) if (nor[i * 3] * nor[j * 3] + nor[i * 3 + 1] * nor[j * 3 + 1] + nor[i * 3 + 2] * nor[j * 3 + 2] > 0.72) { x += nor[j * 3]; y += nor[j * 3 + 1]; z += nor[j * 3 + 2]; } const q = Math.hypot(x, y, z) || 1; rn.set([x / q, y / q, z / q], i * 3); } for (let i = 0; i < n3; i++) { if (Math.abs(pos[i * 3]) < 0.45 && Math.abs(nor[i * 3]) > 0.3) rn.set([0, 1, 0], i * 3); else if (pos[i * 3 + 1] > 0.6 && rn[i * 3 + 1] < -0.4) for (const k of [0, 1, 2]) rn[i * 3 + k] *= -1; } /* slivers in the middle of the car shine like the panel around them */ g.setAttribute('rn', new T.BufferAttribute(rn, 3)); }
  const tint = { value: new T.Vector3(1, 1, 1) }, glow = { value: 0 }, dim = { value: 1 }, mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), calm = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); calm.userData.old = true; // calm: never jitters
  calm.onBeforeCompile = mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPaint = { value: paint }; sh.uniforms.uMask = { value: marks }; sh.uniforms.uLiv = { value: extra.sheet }; sh.uniforms.uHas = extra.has; sh.uniforms.uCut = extra.cut; sh.uniforms.uBrake = glow; sh.uniforms.uShade = dim; sh.uniforms.uTint = tint;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\nvarying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;\nvN = normal;');
    const at = (q, t) => `texture2D(${t}, vec2((${q.x.toFixed(1)} + (vP.${AX[q.u]} - (${R[q.u][0].toFixed(2)})) * ${S}.0) / ${W}.0, (${q.y.toFixed(1)} + (${R[q.v][1].toFixed(2)} - vP.${AX[q.v]}) * ${S}.0) / ${H}.0)).rgb`;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPaint;\nuniform sampler2D uMask;\nuniform sampler2D uLiv;\nuniform float uHas;\nuniform vec2 uCut;\nuniform float uBrake;\nuniform float uShade;\nuniform vec3 uTint;\nfloat glass = 0.0, body = 0.0;\nvarying vec3 vP;\nvarying vec3 vN;').replace('#include <color_fragment>', `
      if ((uCut.x > 0.5 && vP.z > 1.57 && vP.y < 0.472) || (uCut.y > 0.5 && vP.z < -1.68 && vP.y < 0.5)) discard; // a kit bumper takes the place of this one
      vec3 nn = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); // doubled faces that point inward get the same paint and light as the outside
      if (abs(vP.x) < 0.45 && abs(nn.x) > 0.5) nn = vec3(0.0, 1.0, 0.0); // slivers in the middle of the car that face sideways: treat them as part of the top
      float lit = 0.6 + 0.4 * max(0.0, dot(nn, vec3(0.35, 0.83, 0.43))) + 0.05 * nn.y;
      ${VIEWS.map((q, i) => `float w${i} = pow(max(0.0, dot(nn, vec3(${q.n.map((k) => k.toFixed(1)).join(', ')}))), 5.0);`).join('\n')}
      float ws = w0 + w1 + w2 + w3 + w4;
      vec3 pc = vec3(0.0), raw = vec3(0.0); { vec3 c, m, k; ${VIEWS.map((q, i) => `if (w${i} > 0.004) { c = ${at(q, 'uPaint')}; m = ${at(q, 'uMask')}; raw += w${i} * c; k = mix(c, c * uTint, m.r); if (uHas > 0.5) { vec4 l = ${at(q, 'uLiv').replace(/\.rgb$/, '')}; if (l.a > 0.8) k = mix(k, c * l.rgb * 1.08, m.r); else if (l.a > 0.3) k = mix(k, l.rgb * 0.9, m.g); } pc += w${i} * k; body += w${i} * m.r; glass += w${i} * m.g; }`).join('\n')} }
      if (ws > 1e-4) { pc /= ws; raw /= ws; body /= ws; glass /= ws; } else pc = raw = vec3(0.06);
      float red = (1.0 - body) * smoothstep(1.7, 2.6, raw.r / max(raw.g, 0.02)) * smoothstep(0.22, 0.4, raw.r) * step(0.5, w4) * step(0.62, vP.y); // the red of the tail lamps
      float well = step(abs(vP.x), 0.70) * step(min(distance(vP.yz, vec2(0.3, ${d.wheels.fz.toFixed(3)})), distance(vP.yz, vec2(0.3, ${d.wheels.rz.toFixed(3)}))), 0.42); // inside the wheel wells is dark
      diffuseColor.rgb = well < 0.5 ? mix(pc * lit * uShade, vec3(1.0, 0.16, 0.08) * (0.55 + pc.r), red * uBrake) : vec3(0.045);`);
  };
  const bulge = 'rn + abs(rn.x) * vec3(0.0, (position.y - 0.62) * 0.95, position.z * 0.2) + abs(rn.y) * vec3(position.x * 0.95, 0.0, position.z * 0.24) + abs(rn.z) * vec3(position.x * 0.55, (position.y - 0.62) * 0.8, 0.0)';
  for (const m of [mat, calm]) gloss(m, { attr: 'attribute vec3 rn;', normal: bulge, power: 'mix(mix(0.22, 1.0, body), 0.85, glass)', glass: 'glass', along: 'spot.z' });
  const shell = new T.Mesh(g, mat); let extra = null; shell.position.set(0, -RIDE, SHIFT); const body = new T.Group(); body.add(shell); extra = await makeDressup(T, shell, [d.wheels.fz, d.wheels.rz]); body.add(extra.root);
  { const back = pos.slice(); for (let i = 0; i < back.length; i++) back[i] -= nor[i] * 0.014; const h = g.clone(); h.setAttribute('position', new T.BufferAttribute(back, 3)); const m = new T.Mesh(h, calm); m.position.copy(shell.position); body.add(m); } // the same paint just under the skin, so hairline cracks do not show as black dots
  const under = new T.Mesh(new T.PlaneGeometry(1.36, 3.7), new T.MeshBasicMaterial({ color: '#0b0b0c' })); under.rotation.x = Math.PI / 2; under.position.set(0, 0.235 - RIDE, -0.2); body.add(under); // closes the floor

  // tires: a sidewall that wraps round the wheel and a tread, each in two kinds (street, and semi-slick for low treadwear)
  const strip = (img, x, y, w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
  const [wallPic, treadPic, sheet] = await Promise.all(['tex/sidewall.png', 'tex/tread.png', 'tex/wheels.png'].map((u) => picture(T, u, {})));
  const walls = [0, 1].map((i) => strip(wallPic.image, 0, i * 64, 1024, 64)), treads = [0, 1].map((i) => strip(treadPic.image, i * 96, 0, 96, 128)), faces = [];
  const faceOf = (n) => faces[n] || (faces[n] = strip(sheet.image, n % 8 * 48, (n >> 3) * 48, 48, 48));
  const rubber = new T.MeshBasicMaterial({ map: walls[0], side: T.DoubleSide }), tread = new T.MeshBasicMaterial({ map: treads[0], side: T.DoubleSide }), plain = new T.MeshBasicMaterial({ color: '#1c1d1f', side: T.DoubleSide }), rim = new T.MeshBasicMaterial({ map: faceOf(0) }), lip = new T.MeshBasicMaterial({ color: '#b9bec8', side: T.DoubleSide }), hub = new T.MeshBasicMaterial({ color: '#0d0e0f', side: T.DoubleSide }); gloss(rim, { normal: 'normalize(vec3(position.xy * 4.5, 0.8))', power: 'smoothstep(0.3, 0.75, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)))' }); gloss(lip, { normal: 'normalize(vec3(sign(position.x) * 0.4, position.yz * 3.0))' }); for (const m of [rubber, rim]) m.userData.straight = true; // lettering and spokes stay readable
  const wheels = [0, 1, 2, 3].map((i) => {
    const o = new T.Group(), spin = new T.Group(), side = i % 2 ? -1 : 1, front = i < 2; o.add(spin); o.spin = spin; let key = '';
    // Rebuilt when the tire or rim size changes, so a narrow tire on a wide rim really stretches.
    o.fit = (radius, s) => {
      const width = s.tireWidth + ((front ? s.addF : s.addR) || 0), k = [radius, width, s.rim, s.rimWidth].join(); if (k === key) return; key = k;
      while (spin.children.length) { const m = spin.children[0]; spin.remove(m); m.geometry.dispose(); }
      const rr = s.rim * 0.0127 + 0.012, tw = width / 2000, rw = s.rimWidth * 0.0127, e = 0.012, N = 22, put = (g, m) => { const q = new T.Mesh(g, m); spin.add(q); return q; };
      const mid = lerp(rr, radius, 0.55), bulge = Math.max(rw, tw) * 0.5 + tw * 0.5 + (tw > rw ? 0.004 : 0);
      // a skin turned round the axle. ring: [radius, how far out, picture height]; laps: times the picture goes round
      const skin = (ring, laps, across, flip) => { const P = [], U = [], I = [], M = ring.length; for (let a = 0; a <= N; a++) { const q = a / N * 6.28319, c = Math.cos(q), n = Math.sin(q); for (const [r, x, v] of ring) { P.push(x, r * c, r * n); U.push(...(across ? [v, a / N * laps] : [a / N * laps * flip, v])); } } for (let a = 0; a < N; a++) for (let j = 0; j < M - 1; j++) { const p = a * M + j, q = p + M; I.push(p, q, p + 1, p + 1, q, q + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; };
      put(skin([[rr, rw, 0.02], [mid, bulge, 0.5], [radius - e, tw * 0.93, 0.93], [radius, tw * 0.86, 1]].map(([r, x, v]) => [r, x * side, v]), 1, 0, side), rubber); put(skin([[rr, rw, 0], [mid, bulge, 0.5], [radius, tw * 0.86, 1]].map(([r, x, v]) => [r, -x * side, v]), 1, 0, 1), plain); put(skin([[radius, -tw * 0.86, 0], [radius, tw * 0.86, 1]], 7, 1, 1), tread);
      const f = put(new T.CircleGeometry(rr, 20), rim); f.rotation.y = side * Math.PI / 2; f.position.x = side * (rw - 0.004); const b = put(new T.CircleGeometry(rr, 12), hub); b.position.x = -side * (rw - 0.03); b.rotation.y = Math.PI / 2;
      if (rw > tw * 1.02) put(skin([[rr - 0.002, (rw + 0.006) * side, 0], [rr + 0.009, (rw + 0.002) * side, 1]], 1, 0, 1), lip); // stretched: the metal edge of the rim shows past the tire
    };
    return o;
  });
  let dress = '', coat = '';
  return { body, wheels, extra, shade(v) { dim.value += (Math.max(0.62, v) - dim.value) * 0.15; const k = dim.value; for (const m of [rim, rubber, tread]) m.color.setRGB(k, k, k); extra.shade(k); }, wear(face, grip) { const k = face + ',' + grip; if (k === dress) return; dress = k; rim.map = faceOf(face); rubber.map = walls[grip]; tread.map = treads[grip]; }, color(hex) { if (hex === coat) return; coat = hex; if (!hex) { tint.value.set(1, 1, 1); return; } const c = new T.Color(hex), w = new T.Color(d.paint); tint.value.set(c.r / w.r, c.g / w.g, c.b / w.b); }, track: [d.wheels.ft, d.wheels.rt], brake: { set visible(v) { glow.value += ((v ? 1 : 0) - glow.value) * 0.45; } } };
}
const lerp = (a, b, t) => a + (b - a) * t;
