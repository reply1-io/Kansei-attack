// The player's own E30 (the rounded low poly 325i, made in the Art of Touge Car Builder) on Style 5 basketweaves.
// Looks only: nothing in here touches the handling. Paint color and reflections are added on top of his painted pictures.
import { gloss } from './shine.js';
import { makeDressup } from './dressup.js';
import { night } from './night.js';
import { softNormals, calmNormals } from './soft.js';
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
  const [d, paint, marks, lamp] = await Promise.all([fetch('cars/e30.json').then((r) => { if (!r.ok) throw new Error('The car did not load'); return r.json(); }),
    picture(T, 'cars/e30.jpg', { flipY: false, magFilter: T.NearestFilter, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }), picture(T, 'cars/e30-mask.png', { flipY: false, magFilter: T.NearestFilter, minFilter: T.LinearMipmapLinearFilter, anisotropy: 4 }), picture(T, 'cars/lamp.png', { magFilter: T.NearestFilter, minFilter: T.NearestMipmapNearestFilter, wrapS: T.ClampToEdgeWrapping, wrapT: T.ClampToEdgeWrapping })]);
  for (let i = 0; i < d.v.length; i += 3) if (Math.abs(d.v[i] * d.unit) < 0.0061) d.v[i] = 0; // and close the hairline gap between the halves
  // the two halves have hidden walls where they meet in the middle: leave them out, they flicker through the hood
  { const X = (i) => d.v[i * 3] * d.unit, Y = (i) => d.v[i * 3 + 1], Z = (i) => d.v[i * 3 + 2], keep = []; for (let i = 0; i < d.f.length; i += 3) { const [a, b, c] = [d.f[i], d.f[i + 1], d.f[i + 2]], y1 = Y(b) - Y(a), z1 = Z(b) - Z(a), y2 = Y(c) - Y(a), z2 = Z(c) - Z(a), x1 = (X(b) - X(a)) / d.unit, x2 = (X(c) - X(a)) / d.unit, nx = y1 * z2 - z1 * y2, l = Math.hypot(nx, z1 * x2 - x1 * z2, x1 * y2 - y1 * x2) || 1; if (Math.max(Math.abs(X(a)), Math.abs(X(b)), Math.abs(X(c))) < 0.06 && Math.abs(nx) / l > 0.7) continue; keep.push(a, b, c); } d.f = keep; }
  // every triangle gets its own corners. Rounded edges are shaded smooth and big panels flat (js/soft.js), with the light painted in
  const n3 = d.f.length, pos = new Float32Array(n3 * 3), col = new Float32Array(n3 * 3), sun = [0.35, 0.83, 0.43];
  for (let i = 0; i < n3; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = d.v[d.f[i] * 3 + k] * d.unit;
  const nor = softNormals(pos); for (let i = 0; i < n3; i++) { const o = i * 3, s = 0.6 + 0.4 * Math.max(0, nor[o] * sun[0] + nor[o + 1] * sun[1] + nor[o + 2] * sun[2]) + 0.05 * nor[o + 1]; col.set([s, s, s * 1.01], o); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
  // which way each spot faces for the reflections: the same, except slivers in the middle of the car, which shine like the panel around them
  { const rn = calmNormals(pos, nor); for (let i = 0; i < n3; i++) { if (Math.abs(pos[i * 3]) < 0.45 && Math.abs(nor[i * 3]) > 0.5) rn.set([0, 1, 0], i * 3); else if (pos[i * 3 + 1] > 0.6 && rn[i * 3 + 1] < -0.4) for (const k of [0, 1, 2]) rn[i * 3 + k] *= -1; } for (const way of [1, -1]) { const on = [], m = [0, 0, 0]; for (let i = 0; i < n3; i++) if (pos[i * 3 + 1] > 0.86 && nor[i * 3 + 2] * way > 0.3 && nor[i * 3 + 1] > 0.3 && Math.abs(nor[i * 3]) < 0.4) { on.push(i); for (const k of [0, 1, 2]) m[k] += nor[i * 3 + k]; } const l = Math.hypot(...m) || 1; for (const i of on) rn.set([0, m[1] / l, m[2] / l], i * 3); } // windshield and rear window: one clean sheet each
    g.setAttribute('rn', new T.BufferAttribute(rn, 3)); }
  const tint = { value: new T.Vector3(1, 1, 1) }, glow = { value: 0 }, dim = { value: 1 }, mat = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), calm = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); calm.userData.old = true; mat.userData.bright = true; // calm: never jitters
  calm.onBeforeCompile = mat.onBeforeCompile = (sh) => {
    sh.uniforms.uPaint = { value: paint }; sh.uniforms.uMask = { value: marks }; sh.uniforms.uLamp = { value: lamp }; sh.uniforms.uLiv = { value: extra.sheet }; sh.uniforms.uHas = extra.has; sh.uniforms.uArt = { value: extra.art.paint }; sh.uniforms.uArtG = { value: extra.art.glass }; sh.uniforms.uOn = extra.art.on; sh.uniforms.uOnG = extra.art.onGlass; sh.uniforms.uBrake = glow; sh.uniforms.uNt = night.on; sh.uniforms.uShade = dim; sh.uniforms.uTint = tint;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;\nvarying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position;\nvN = normal;');
    const at = (q, t) => `dot_(${t}, vec2((${q.x.toFixed(1)} + (vP.${AX[q.u]} - (${R[q.u][0].toFixed(2)})) * ${S}.0) / ${W}.0, (${q.y.toFixed(1)} + (${R[q.v][1].toFixed(2)} - vP.${AX[q.v]}) * ${S}.0) / ${H}.0), ${t === 'uArt' ? 'vec2(900.0, 1458.0), artLod' : t === 'uArtG' ? 'vec2(450.0, 729.0), max(0.0, artLod - 1.0)' : t === 'uLiv' ? 'vec2(600.0, 972.0), 0.0' : 'vec2(400.0, 648.0), lod'}).rgb`; // the paint is 400 x 648, shown as hard square pixels
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uPaint;\nuniform sampler2D uMask;\nuniform sampler2D uLamp;\nuniform sampler2D uLiv;\nuniform float uHas;\nuniform sampler2D uArt;\nuniform sampler2D uArtG;\nuniform float uOn;\nuniform float uOnG;\nuniform float uBrake;\nuniform float uNt;\nuniform float uShade;\nuniform vec3 uTint;\nfloat glass = 0.0, body = 0.0;\nvarying vec3 vP;\nvarying vec3 vN;\nvec4 dot_(sampler2D t, vec2 u, vec2 full, float lod) { vec2 n = floor(full / exp2(lod)); return textureLod(t, (floor(u * n) + 0.5) / n, lod); }').replace('#include <color_fragment>', `
      float lod = floor(max(0.0, log2(max(length(dFdx(vP)), length(dFdy(vP))) * 67.0) + 0.3)), artLod = floor(max(0.0, log2(max(length(dFdx(vP)), length(dFdy(vP))) * 150.0) + 0.3));
      vec3 nn = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); // doubled faces that point inward get the same paint and light as the outside
      if (abs(vP.x) < 0.45 && abs(nn.x) > 0.5) nn = vec3(0.0, 1.0, 0.0); // slivers in the middle of the car that face sideways: treat them as part of the top
      float lit = 0.6 + 0.4 * max(0.0, dot(nn, vec3(0.35, 0.83, 0.43))) + 0.05 * nn.y;
      ${VIEWS.map((q, i) => `float w${i} = pow(max(0.0, dot(nn, vec3(${q.n.map((k) => k.toFixed(1)).join(', ')}))), 10.0);`).join('\n')}
      float ws = w0 + w1 + w2 + w3 + w4;
      float tailOn = 0.0, headOn = w3 > 0.3 ? smoothstep(0.095, 0.06, min(distance(vec2(abs(vP.x), vP.y), vec2(0.63, 0.595)), distance(vec2(abs(vP.x), vP.y), vec2(0.44, 0.595)))) : 0.0; vec3 pc = vec3(0.0), raw = vec3(0.0); { vec3 c, m, k; ${VIEWS.map((q, i) => `if (w${i} > 0.004) { c = ${at(q, 'uPaint')}; m = ${at(q, 'uMask')}; ${i === 4 ? 'vec2 lq = vec2((0.775 - abs(vP.x)) / 0.44, (vP.y - 0.55) / 0.195); if (lq.x > 0.0 && lq.x < 1.0 && lq.y > 0.0 && lq.y < 1.0) { vec4 lp = dot_(uLamp, lq, vec2(88.0, 39.0), max(0.0, lod - 1.0)); if (lp.a > 0.5) { c = lp.rgb; m = vec3(0.0); tailOn = 1.0; } }' : ''} raw += w${i} * c; k = mix(c, c * uTint, m.r); if (uHas > 0.5) { vec4 l = ${at(q, 'uLiv').replace(/\.rgb$/, '')}; if (l.a > 0.8) k = mix(k, c * l.rgb * 1.08, m.r); else if (l.a > 0.3) k = mix(k, l.rgb * 0.9, m.g); } if (uOn > 0.5) { vec4 l = ${at(q, 'uArt').replace(/\.rgb$/, '')}; k = mix(k, k * (1.0 - l.a) + c * l.rgb * 1.08, m.r); } if (uOnG > 0.5) { vec4 l = ${at(q, 'uArtG').replace(/\.rgb$/, '')}; k = mix(k, k * (1.0 - l.a) + l.rgb * 0.9, m.g); } pc += w${i} * k; body += w${i} * m.r; glass += w${i} * m.g; }`).join('\n')} }
      if (ws > 1e-4) { pc /= ws; raw /= ws; body /= ws; glass /= ws; } else pc = raw = vec3(0.06);
      float red = (1.0 - body) * smoothstep(1.7, 2.6, raw.r / max(raw.g, 0.02)) * smoothstep(0.22, 0.4, raw.r) * step(0.5, w4) * step(0.62, vP.y); // the red of the tail lamps
      float well = step(abs(vP.x), 0.70) * step(min(distance(vP.yz, vec2(0.3, ${d.wheels.fz.toFixed(3)})), distance(vP.yz, vec2(0.3, ${d.wheels.rz.toFixed(3)}))), 0.42); // inside the wheel wells is dark
      diffuseColor.rgb = well < 0.5 ? mix(pc * lit * uShade, min(vec3(1.0), pc * vec3(1.5, 1.1, 1.0) + vec3(0.42, 0.03, 0.02)), red * uBrake * (1.0 - uNt)) : vec3(0.045); if (uNt > 0.5) { diffuseColor.rgb *= mix(vec3(0.94, 0.92, 1.16), vec3(6.4), smoothstep(0.35, 2.0, vP.z)); vec2 ld = vec2(max(0.0, abs(abs(vP.x) - 0.56) - 0.2), vP.y - 0.64); diffuseColor.rgb += pc * vec3(0.2, 0.012, 0.012) * w4 * mix(0.15, 0.6, uBrake) * exp(-dot(ld, ld) * 14.0); diffuseColor.rgb = max(diffuseColor.rgb, pc * tailOn * vec3(0.95, 0.6, 0.55) * mix(0.4, 1.0, uBrake) * (pc.r > pc.g * 1.6 ? 1.0 : 0.35)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.0, 0.97, 0.88), headOn); if (well > 0.5) diffuseColor.rgb = vec3(0.008); }`);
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
  return { body, wheels, extra, shade(v, dark) { dim.value += (Math.max(dark ? 0 : 0.62, v) - dim.value) * 0.15; const k = dim.value; for (const m of [rim, rubber, tread]) m.color.setRGB(k, k, k); extra.shade(k); }, wear(face, grip) { const k = face + ',' + grip; if (k === dress) return; dress = k; rim.map = faceOf(face); rubber.map = walls[grip]; tread.map = treads[grip]; }, color(hex) { if (hex === coat) return; coat = hex; if (!hex) { tint.value.set(1, 1, 1); return; } const c = new T.Color(hex), w = new T.Color(d.paint); tint.value.set(c.r / w.r, c.g / w.g, c.b / w.b); }, track: [d.wheels.ft, d.wheels.rt], brake: { set visible(v) { glow.value += ((v ? 1 : 0) - glow.value) * 0.45; } } };
}
const lerp = (a, b, t) => a + (b - a) * t;
