import { UI } from './uiart.js';
// The dashboard: drawn pixel by pixel on a small canvas (about 240 lines) and blown up, like a 90s console.
const TYPE = {"s":{"h":14,"g":{"0":[205,0,8],"1":[8,0,6],"2":[15,0,6],"3":[22,0,6],"4":[29,0,8],"5":[38,0,6],"6":[45,0,6],"7":[52,0,6],"8":[59,0,6],"9":[66,0,6],":":[73,0,2],"'":[76,0,2],"\"":[79,0,5],".":[85,0,2],"-":[88,0,4],"/":[93,0,6],"A":[100,0,8],"B":[109,0,7],"C":[117,0,8],"D":[126,0,6],"E":[133,0,7],"F":[141,0,6],"G":[148,0,7],"H":[156,0,6],"I":[163,0,6],"J":[170,0,6],"K":[177,0,7],"L":[185,0,6],"M":[192,0,5],"N":[198,0,6],"O":[205,0,8],"P":[214,0,6],"Q":[221,0,8],"R":[230,0,7],"S":[238,0,8],"T":[247,0,7],"U":[255,0,6],"V":[262,0,8],"W":[271,0,7],"X":[279,0,8],"Y":[288,0,7],"Z":[296,0,7],"a":[304,0,7],"b":[312,0,6],"c":[319,0,6],"d":[326,0,6],"e":[333,0,6],"f":[340,0,6],"g":[347,0,6],"h":[354,0,6],"i":[361,0,6],"j":[368,0,5],"k":[374,0,6],"l":[381,0,6],"m":[388,0,7],"n":[396,0,6],"o":[403,0,6],"p":[410,0,6],"q":[417,0,6],"r":[424,0,6],"s":[431,0,6],"t":[438,0,6],"u":[445,0,6],"v":[452,0,8],"w":[461,0,7],"x":[469,0,6],"y":[476,0,7],"z":[484,0,6],"+":[491,0,6],"!":[498,0,2]}},"b":{"h":30,"g":{"0":[1,14,14],"1":[16,14,10],"2":[27,14,14],"3":[42,14,14],"4":[57,14,14],"5":[72,14,13],"6":[86,14,14],"7":[101,14,13],"8":[115,14,15],"9":[131,14,14],"R":[146,14,17],"N":[164,14,22]}}};
const INK = '#08080a', BONE = '#e9ecec', RED = '#f8301c';
const WARM = ['#fff27a', '#ffd23c', '#ffae1e', '#ff8c10'], PINK = ['#ff9cf4', '#ff62e2', '#f03cc8', '#c828b4'], LEMON = ['#fffb9a', '#f8f04a', '#e4dc30', '#c8b820'], GOLD = ['#fffbd8', '#f4eab0', '#d8c878', '#fff4c0', '#c0ac5c', '#a08c40'];
const WORDS = {"READY":[0,171,41],"3":[172,39,39],"2":[212,37,39],"1":[250,27,38],"GO!":[278,113,44],"FINISH":[392,141,38],"BRONZE":[534,153,35],"SILVER":[688,127,35],"GOLD":[816,123,38],"KANSEI":[940,139,35]};
const TINT = { Bronze: ['#ffe0bc', '#f0b47c', '#dc9050', '#c07038'], Silver: ['#ffffff', '#e4e8f0', '#c0c6d4', '#9aa1b0'], Gold: ['#fff08c', '#ffd848', '#f8b820', '#e09010'], Kansei: ['#ffd070', '#ff9030', '#f04c28', '#d82048'] };
export const clock = (t) => { if (!(t > 0)) return "0'00\"00"; const c = Math.floor(t * 100); return Math.floor(c / 6000) + "'" + String(Math.floor(c / 100) % 60).padStart(2, '0') + '"' + String(c % 100).padStart(2, '0'); };

export function makeHud(canvas, S, length) {
  const small0 = document.createElement('canvas'), g = small0.getContext('2d'), out = canvas.getContext('2d'), img = new Image(); let W = 0, H = 0, wide = false, still = null, ready = false; const ink = new Map();
  const art = new Image(); art.onload = () => { still = null; }; art.src = 'tex/ui.png'; img.onload = () => { ready = true; still = null; }; img.src = 'tex/type.png'; const big = new Image(); big.src = 'tex/words.png';
  const block = (c, x, y, w = 1, h = 1, q = g) => { q.fillStyle = c; q.fillRect(x | 0, y | 0, w, h); };
  // letters in a run of colors from top to bottom
  const sheet = (k, cols) => { const id = k + cols.join(); let c = ink.get(id); if (!c) { c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const q = c.getContext('2d'), f = TYPE[k], y0 = f.g['1'][1]; q.drawImage(img, 0, 0); q.globalCompositeOperation = 'source-in'; q.imageSmoothingEnabled = false; const p = document.createElement('canvas'); p.width = c.width; p.height = c.height; const r = p.getContext('2d'); for (let y = 0; y < c.height; y++) { const t = ((y - y0) % f.h + f.h) % f.h / f.h; r.fillStyle = cols[Math.max(0, Math.min(cols.length - 1, Math.floor((t - 0.18) / 0.62 * cols.length)))]; r.fillRect(0, y, c.width, 1); } q.drawImage(p, 0, 0); ink.set(id, c); } return c; };
  const width = (k, s, gap = 1) => [...s].reduce((a, c) => a + (c === ' ' ? 4 : (TYPE[k].g[c] || [0, 0, 0])[2] + gap), 0);
  const put = (q, k, s, x, y, cols, gap) => { const c = sheet(k, cols), f = TYPE[k]; for (const h of s) { if (h === ' ') { x += 4; continue; } const l = f.g[h]; if (!l) continue; q.drawImage(c, l[0], l[1], l[2], f.h, x, y, l[2], f.h); x += l[2] + gap; } };
  const text = (s, x, y, cols, o = {}) => { const q = o.on || g, k = o.k || 's', gap = o.gap ?? 1; x = Math.round(o.right ? x - width(k, s, gap) : o.mid ? x - width(k, s, gap) / 2 : x); y = Math.round(y); if (o.deep) for (let i = o.deep; i > 0; i--) put(q, k, s, x + i, y + i, [i === o.deep ? INK : '#6c5c24'], gap); else if (!o.k) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) put(q, k, s, x + a, y + b, [INK], gap); else put(q, k, s, x + 1, y + 1, [INK], gap); put(q, k, s, x, y, cols, gap); };
  const line = (x0, y0, x1, y1, w, c, q = g) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; q.fillStyle = c; for (let i = 0; i <= n; i++) q.fillRect(Math.round(x0 + (x1 - x0) * i / n - w / 2), Math.round(y0 + (y1 - y0) * i / n - w / 2), w, w); };
  const plate = (x, y, w, h, q) => { block(INK, x, y, w, h, q); block('#7c8290', x + 2, y + 2, w - 4, h - 4, q); block('#dfe3f0', x + 3, y + 3, w - 6, h - 6, q); };

  // the road seen from above, turned so it fills its box best
  const map = (() => { let best = null; for (let k = 0; k < 24; k++) { const a = k * Math.PI / 24, c = Math.cos(a), s = Math.sin(a); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < S.length; i += 20) { const x = -S[i].x * c - S[i].z * s, y = S[i].x * s - S[i].z * c; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const f = Math.max((x1 - x0) / 82, (y1 - y0) / 64); if (!best || f < best.f) best = { f, c, s, x0, y0, w: x1 - x0, h: y1 - y0 }; } return best; })();
  let L = {};
  const spot = (x, z) => [L.map[0] + (-x * map.c - z * map.s - map.x0) / map.f, L.map[1] + (x * map.s - z * map.c - map.y0) / map.f];
  let face = 7000, red = 6400; const A = (r) => 2.44 + r / face * 3.2; // the gauge's last number and where the red starts. They follow the engine
  const TOPS = ['menuBtn', 'respawnBtn', 'againBtn'], PADS = ['left', 'right', 'hand', 'brk', 'gas', 'down', 'up'], el = (i) => document.getElementById(i);
  function layout() { // places are in game pixels. Top middle: gear and speed, with Menu and Respawn beside it. Left: times and map. Right: sections, miles, handbrake.
    const box = canvas.getBoundingClientRect(), k = W / (box.width || innerWidth), film = document.body.classList.contains('replay'), keys = film || document.body.classList.contains('keys');
    const m = !wide ? 6 : keys ? 16 : 10, y = wide ? (keys ? 10 : 6) : 40, roomy = wide && W >= 480; L = { pads: {}, film, mid: [W >> 1, wide ? (keys ? 6 : 2) : 4], top: [m, y], split: [W - m, y], map: [m + 3, y + 45] };
    el('hand').style.top = box.top + (y + 59) / k + 'px'; for (const i of PADS) { const b = el(i).getBoundingClientRect(); if (b.width) L.pads[i] = [Math.round((b.left - box.left) * k), Math.round((b.top - box.top) * k), Math.round(b.width * k), Math.round(b.height * k)]; }
    const c = W >> 1; L.menuBtn = !wide ? [5, 6, 54, 24] : roomy ? [c - 104, 4, 54, 24] : [c - 74, 36, 54, 24]; L.respawnBtn = !wide ? [W - 101, 6, 100, 24] : roomy ? [c + 47, 4, 100, 24] : [c - 16, 36, 100, 24];
    L.done = document.body.classList.contains('done'); L.againBtn = [c - 56, Math.round(H * (wide ? 0.27 : 0.24)) + 137, 112, 28]; const p = L.pads.right; if (!wide) Object.assign(L, { r: 36, tach: [m + 40, (p ? p[1] : H) - 32] }); else if (keys || !p) Object.assign(L, { r: 42, tach: [m + 46, H - 44] }); else Object.assign(L, { r: 30, tach: [p[0] + p[2] + 38, H - 32] });
    for (const i of TOPS) { const b = el(i).style, [x, y, w, h] = L[i]; b.left = box.left + (x - 4) / k + 'px'; b.top = box.top + (y - 5) / k + 'px'; b.width = (w + 8) / k + 'px'; b.height = (h + 11) / k + 'px'; }
  }
  // a picture from tex/ui.png, and the same picture gone dark for while it is held down
  const dim = {}, held = (n) => { if (!dim[n]) { const [x, y, w, h] = UI[n], c = document.createElement('canvas'); c.width = w; c.height = h; const k = c.getContext('2d'); k.drawImage(art, x, y, w, h, 0, 0, w, h); k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(16,17,22,.55)'; k.fillRect(0, 0, w, h); dim[n] = c; } return dim[n]; };
  function small(i, on, q) { if (!art.naturalWidth) return; const [x, y] = L[i], a = UI[i]; if (on) { q.clearRect(x, y, a[2], a[3]); q.drawImage(held(i), x, y); } else q.drawImage(art, ...a, x, y, a[2], a[3]); } // Menu, Respawn, Run again
  // a pedal: rows of pixels with rounded corners, slightly narrower at the foot; grip(x, y) says where the rubber is raised
  function pedal(x, y, w, h, taper, on, grip, q) {
    const R = 4, C = on ? ['#0c0d10', '#2a2d35', '#50555f', '#7d838f'] : ['#1a1c22', '#4a4f5b', '#9aa1b0', '#eef1f8'];
    for (let j = 0; j < h; j++) { const t = Math.round(taper * j / h), e = Math.min(j, h - 1 - j), c = e < R ? R - Math.round(Math.sqrt(R * R - (R - e) * (R - e))) : 0, a = t + c, b = w - t - c;
      for (let i = a; i < b; i++) { const m = Math.min(i - a, b - 1 - i, e); let k = INK; if (m >= 1) { const up = i - a <= 3 && m < 3 || j < 3, low = b - 1 - i < 3 || h - 1 - j < 3; k = m < 3 ? (up ? C[3] : low ? C[1] : C[2]) : m === 3 ? C[0] : C[grip(i, j)]; } block(k, x + i, y + j, 1, 1, q); } }
  }
  function drawPedal(i, x, y, w, h, on, q) {
    const d = on ? 2 : 0; // pressed pedals sink a little
    if (i === 'brk') { const ph = Math.min(h - 6, 42), py = y + ((h - ph) >> 1); block(INK, x + (w >> 1) - 3, y, 7, py - y + 3, q); block('#9aa1b0', x + (w >> 1) - 1, y, 3, py - y + 2, q); // the arm, then the wide pad with diamond grip
      pedal(x, py + d, w, ph, 3, on, (a, b) => { const p = (a + b) % 8, n = (a - b + 800) % 8; return p < 2 || n < 2 ? 0 : p === 2 || n === 7 ? 3 : 2; }, q); }
    else { const pw = Math.min(w, 28), px = x + ((w - pw) >> 1); pedal(px, y + d, pw, h - d, 0, on, (a) => [0, 3, 2, 1][(a - 4) % 4], q); } // tall and narrow with ribs
  }
  // the handbrake from the side, no box: rubber boot, steel lever, grip and its button. Pressed, it goes darker and pulls up.
  function lever(x, y, w, h, on, q) {
    const ox = x + (w >> 1) - 43, oy = y + h - 1, a = on ? -0.36 : -0.2, c = Math.cos(a), s = Math.sin(a), p = (d, o = 0) => [ox + 14 + c * d - s * o, oy - 9 + s * d + c * o];
    const [deep, low, mid, high] = on ? ['#0c0d10', '#2a2d35', '#50555f', '#7d838f'] : ['#1a1c22', '#4a4f5b', '#9aa1b0', '#eef1f8'];
    const dot = (X, Y, r, k) => { const n = Math.ceil(r); for (let v = -n; v <= n; v++) for (let u = -n; u <= n; u++) if (u * u + v * v <= r * r) block(k, Math.round(X + u), Math.round(Y + v), 1, 1, q); };
    const bar = (d0, d1, o, r, k) => { for (let d = d0; d <= d1; d += 0.5) dot(...p(d, o), typeof r === 'function' ? r(d) : r, k); }, R = (d) => 5.6 + 0.8 * Math.sin((d - 30) / 38 * Math.PI);
    bar(0, 32, 0, 3.6, INK); bar(66, 75, 0, 3.4, INK); bar(30, 68, 0, (d) => R(d) + 1, INK); // black edge
    bar(0, 32, 0, 2.3, mid); bar(0, 32, -1.4, 0.7, high); bar(69, 75, 0, 2.1, on ? '#8c1a10' : RED); // steel, then the button
    bar(30, 68, 0, R, low); bar(31, 67, -1.2, 3.6, mid); bar(33, 65, -3.4, 0.8, high); for (let n = 0; n < 6; n++) line(...p(36 + n * 5.4, 0), ...p(36 + n * 5.4, 4), 1, deep, q); // grip with finger lines
    for (let n = 0; n < 14; n++) { const e = Math.round(n * 0.75), l = ox + 9 - e, m = 12 + e * 2; block(INK, l - 1, oy - 14 + n, m + 2, 1, q); if (n) { const k = n % 4 === 0 ? deep : low; block(k, l, oy - 14 + n, m, 1, q); block(n % 4 === 1 ? high : mid, l + 1, oy - 14 + n, n % 4 === 1 ? m - 5 : 2, 1, q); } } block(INK, ox - 3, oy - 1, 36, 2, q); // folded boot
  }
  function pad(i, on, q) {
    const p = L.pads[i]; if (!p) return; const [x, y, w, h] = p, face = on ? '#6d727ee6' : '#dfe3f0c4';
    q.clearRect(x, y, w, h + 1); if (i === 'brk' || i === 'gas') { drawPedal(i, x, y, w, h, on, q); return; } if (i === 'hand') { lever(x, y, w, h, on, q); return; } block(INK, x + 1, y, w - 2, 2, q); block(INK, x + 1, y + h - 2, w - 2, 2, q); block(INK, x, y + 1, 2, h - 2, q); block(INK, x + w - 2, y + 1, 2, h - 2, q); block(face, x + 2, y + 2, w - 4, h - 4, q);
    const a = on ? '#3c4049' : '#ffffff', b = on ? '#9aa1b0' : '#7c8290'; block(a, x + 2, y + 2, w - 4, 1, q); block(a, x + 2, y + 2, 1, h - 4, q); block(b, x + 2, y + h - 3, w - 4, 1, q); block(b, x + w - 3, y + 2, 1, h - 4, q);
    const cx = x + (w >> 1), cy = y + (h >> 1);
    for (let n = 0; n < 9; n++) { const c = '#15161a'; if (i === 'left') block(c, cx - 5 + n, cy - n, 1, n * 2 + 1, q); if (i === 'right') block(c, cx + 4 - n, cy - n, 1, n * 2 + 1, q); if (i === 'up') block(c, cx - n, cy - 5 + n, n * 2 + 1, 1, q); if (i === 'down') block(c, cx - n, cy + 4 - n, n * 2 + 1, 1, q); }
    q.save(); q.beginPath(); q.rect(x, y, w, h + 1); q.clip(); q.globalCompositeOperation = 'destination-in'; q.fillStyle = `rgba(0,0,0,${on ? 0.6 : 0.4})`; q.fillRect(x, y, w, h + 1); q.restore(); // the arrow buttons are see-through, a little less so while held
  }
  function base() { // everything that does not move
    layout(); still = document.createElement('canvas'); still.width = W; still.height = H; const q = still.getContext('2d'), n = Math.max(1, Math.floor(S.length / 900));
    if (!L.film) for (const [o, w, c] of [[1, 4, INK], [0, 4, INK], [0, 2, null]]) for (let i = 0; i + n < S.length; i += n) { const a = spot(S[i].x, S[i].z), b = spot(S[i + n].x, S[i + n].z), t = i / S.length; line(a[0] + o, a[1] + o, b[0] + o, b[1] + o, w, c || (t < 0.33 ? '#f2a22c' : t < 0.66 ? '#ffd070' : '#f8b040'), q); }
    const [cx, cy] = L.tach, r = L.r, pt = (a, d) => [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
    for (const pass of [0, 1]) for (let i = 0; i <= face / 200; i++) { const a = A(i * 200), big = i % 5 === 0, p = pt(a, r), e = pt(a, r - (big ? 5 : 2)); line(...p, ...e, pass ? 1 : 3, pass ? BONE : INK, q); }
    for (const pass of [0, 1]) for (let a = A(red); a <= A(face) + 0.01; a += 0.02) { const p = pt(a, r); block(pass ? RED : INK, Math.round(p[0]) - (pass ? 1 : 2), Math.round(p[1]) - (pass ? 1 : 2), pass ? 3 : 5, pass ? 3 : 5, q); }
    for (let i = r < 32 ? 1 : 0; i <= face / 1000; i += r < 32 || face > 8000 ? 2 : 1) { const p = pt(A(i * 1000), r - 11); text(String(i), p[0], p[1] - 7, [BONE], { on: q, mid: 1, ring: 1 }); }
    L.gear = [L.mid[0] - 34, L.mid[1]]; plate(...L.gear, 25, 28, q); for (const i of PADS) pad(i, false, q); if (!L.film) for (const i of TOPS) if (i !== 'againBtn') small(i, false, q);
  }
  function size(w, h) { small0.width = W = w; small0.height = H = h; canvas.width = w * 2; canvas.height = h * 2; wide = w > h; still = null; }
  function draw(d) { if (d.limit && d.limit - 200 !== red) { red = d.limit - 200; face = Math.max(7000, Math.ceil((d.limit - 50) / 1000) * 1000); still = null; } // d: rpm, gear, auto, speed, unit run {on, armed, t, split}, best, s, x, z, yaw
    if (!ready || !W) return; if (!still) base(); g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H); g.drawImage(still, 0, 0);
    if (L.film) { if (d.t % 1.2 < 0.8) text('REPLAY', L.top[0], L.mid[1] + 6, [RED]); text('Tap to go back', W - L.top[0], H - 18, [BONE], { right: 1 }); } else {
    const [x, y] = L.top; text('Best Time:', x, y, PINK); text(clock(d.best), x + 78, y, PINK); text('Total Time:', x, y + 11, WARM); text(clock(d.run.t), x + 78, y + 11, WARM);
    const left = Math.max(0, (length - d.s) / (d.unit === 'km/h' ? 1000 : 1609.344)).toFixed(1) + (d.unit === 'km/h' ? ' km' : ' mi'); text(left, L.split[0], L.split[1] + 35, GOLD.slice(0, 3), { right: 1 });
    for (const i of PADS) if (el(i).classList.contains('on')) pad(i, true, g); for (const i of TOPS) if (i !== 'againBtn' && el(i).matches(':active')) small(i, true, g);
    if (d.chase) { const c = TINT[d.chase.name] || GOLD; text(d.chase.name + ':', x, y + 22, c); text(clock(d.chase.t), x + 78, y + 22, c); } // the time to beat
    for (let i = 0; i < 3; i++) { const now = d.run.on && i === d.run.at, c = [now ? RED : BONE], t = d.run.split[i]; text(String(i + 1), L.split[0] - 66, L.split[1] + i * 11, c); text(clock(t), L.split[0], L.split[1] + i * 11, c, { right: 1 }); }
    { const [px, py] = spot(d.x, d.z), hx = -Math.sin(d.yaw), hz = Math.cos(d.yaw), fx = hx * map.c - hz * map.s, fy = -(hx * map.s) - hz * map.c, m = Math.hypot(fx, fy) || 1, a = [fx / m, fy / m]; for (const [q, c] of [[1, INK], [0, RED]]) for (let i = -4 - q; i <= 5 + q; i++) { const w = (5 + q - i) * 0.42 + q * 0.7; line(px + a[0] * i - a[1] * w, py + a[1] * i + a[0] * w, px + a[0] * i + a[1] * w, py + a[1] * i - a[0] * w, 1, c); } }
    }
    const [cx, cy] = L.tach, a = A(Math.max(0, Math.min(face, d.rpm))); line(cx, cy, cx + Math.cos(a) * (L.r - 3), cy + Math.sin(a) * (L.r - 3), 3, RED);
    const n = d.gear < 0 ? 'R' : d.gear === 0 ? 'N' : String(d.gear), f = TYPE.b, [gx, gy] = L.gear; put(g, 'b', n, Math.round(gx + 12 - f.g[n][2] / 2), gy - 1, ['#15161a'], 0); // the gear you are in
    text(String(Math.round(d.speed)), gx + 30, gy - 1, GOLD, { k: 'b', deep: 3, gap: 2 }); // and how fast
    if (d.gap !== null && d.gap !== undefined) text((d.gap < 0 ? '-' : '+') + Math.min(99.99, Math.abs(d.gap)).toFixed(2), W >> 1, H * (wide ? 0.17 : 0.2), d.gap < 0 ? ['#82ff8c'] : ['#ff826e'], { mid: 1 }); // ahead of or behind the ghost
    if (d.note) text(d.note, W >> 1, H * (wide ? 0.3 : 0.27), [BONE], { mid: 1 });
    if (d.result) finish(d.result);
    if (d.word && big.width) { const [x0, w, h] = WORDS[d.word[0]], z = d.word[1], ww = Math.max(1, Math.round(w * z)), hh = Math.max(1, Math.round(h * z)); g.drawImage(big, x0, 0, w, h, Math.round((W - ww) / 2), Math.round(H * (wide ? 0.4 : 0.345) - hh / 2), ww, hh); } // READY, 3, 2, 1, GO!
  }
  // twice the size, for the finish screen
  const loud = (s, x, y, cols, z = 2) => { const c = document.createElement('canvas'); c.width = Math.ceil(width('s', s)) + 4; c.height = TYPE.s.h + 4; text(s, 2, 2, cols, { on: c.getContext('2d') }); g.imageSmoothingEnabled = false; g.drawImage(c, Math.round(x - c.width * z / 2), Math.round(y), c.width * z, c.height * z); };
  const pop = (w, x, y, z) => { const a = WORDS[w]; if (!a || !big.width || z <= 0) return; const ww = Math.max(1, Math.round(a[1] * z)), hh = Math.max(1, Math.round(a[2] * z)); g.drawImage(big, a[0], 0, a[1], a[2], Math.round(x - ww / 2), Math.round(y - hh / 2), ww, hh); };
  // the end of a run. age: seconds since the finish line
  function finish(r) {
    const a = r.age, c = W >> 1, y0 = Math.round(H * (wide ? 0.27 : 0.24)), up = (t0, d = 0.16) => Math.max(0, Math.min(1, (a - t0) / d));
    if (a < 1.25) { pop('FINISH', c, H * (wide ? 0.4 : 0.345), Math.min(up(0), (1.25 - a) / 0.13)); return; }
    const w = 210, h = r.medal ? 134 : 112, x = c - (w >> 1); g.fillStyle = 'rgba(8,8,10,' + 0.62 * up(1.25) + ')'; g.fillRect(x, y0 - 4, w, h);
    loud(clock(r.t), c, y0, r.best ? PINK : WARM); if (r.best && a > 1.6) text('New best!', c, y0 + 30, PINK, { mid: 1 });
    if (a > 1.9) { if (r.medal) { pop(r.medal.toUpperCase(), c, y0 + 62, up(1.9)); if (r.fresh && a > 2.2) text('New medal', c, y0 + 82, [BONE], { mid: 1 }); } else text('No medal', c, y0 + 54, [BONE], { mid: 1 }); }
    if (a > 2.5) { const n = Math.round(r.pay * Math.min(1, (a - 2.5) / 1.1)); loud('+' + n + ' CR', c, y0 + (r.medal ? 94 : 72), GOLD.slice(0, 3)); }
    if (a > 3.2) small('againBtn', el('againBtn').matches(':active'), g);
  }
  return { size, draw(d) { draw(d); if (!W) return; out.imageSmoothingEnabled = false; out.clearRect(0, 0, W * 2, H * 2); out.drawImage(small0, 0, 0, W * 2, H * 2); }, /* doubled with hard pixels, then stretched softly to match the picture behind it */ get wide() { return wide; }, redo() { still = null; } };
}
