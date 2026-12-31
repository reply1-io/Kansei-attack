// Tsukuba, race day: barriers, curbs, gravel, the start line, pits, grandstands and everything round the outside.
// The shape of the track is a real survey of Course 2000 (Christopher Dewan, MIT licence, made from aerial photographs by the
// Geospatial Information Authority of Japan). Survey: Copyright (c) 2025 Christopher Dewan. Permission is granted, free of charge, to use,
// copy, change and share it without restriction, provided this notice is included. It comes as is, without warranty. The buildings and scenery come from Art of Touge. No real firms' names.
import { mod, hash, SHIRTS, FLAGS, Blocks, person, car, truck, tent, banner, vending, pole, house, workshop, greenhouse, pylon } from './blocks.js';
const THREE = window.THREE;

// What stands beside the track. Meters round the lap from the start line; off: meters past the edge; side 1 is left
const RUNOFF = 9.5, WALLS = [
  { side: 1, from: -170, to: 150, off: 7, kind: 'concrete', h: 0.9, fence: true }, { side: -1, from: -125, to: 95, off: 1.6, kind: 'concrete', h: 0.9 },
  { side: -1, from: 345, to: 600, off: 7.5, kind: 'armco' }, { side: -1, from: 730, to: 780, off: 7.5, kind: 'armco' }, { side: -1, from: 850, to: 985, off: 8, kind: 'armco' },
  { side: -1, from: 1045, to: 1170, off: 6, kind: 'tyres' }, { side: -1, from: 1590, to: 1790, off: 7.5, kind: 'armco' },
], GRAVEL = [[205, 300], [628, 700], [838, 880], [1232, 1305], [1800, 1985]], PITLANE = [-170, 140];
const inside = (s, a, b, L) => { const q = mod(s - a, L); return q <= mod(b - a, L); };
export function barriers(S, L) {
  const N = S.length; return [1, -1].map((side) => S.map((s, i) => {
    let w = WALLS.find((q) => q.side === side && inside(s.s, q.from, q.to, L)); if (!w && side === 1) w = { off: RUNOFF, kind: 'armco' }; if (!w) return null;
    const half = s.w / 2 + w.off; if (s.k * -side > 1 / (half + 2.5)) return null; const x = s.x + s.tz * side * half, z = s.z - s.tx * side * half;
    for (let j = 0; j < N; j += 2) { const q = S[j]; if ((q.x - x) ** 2 + (q.z - z) ** 2 < (q.w / 2 + Math.min(w.off, 5) - 0.4) ** 2 && Math.abs(mod(j - i + N / 2, N) - N / 2) > 12) return null; } return w; }));
}

// Boards with writing: our own name, the corner boards. One texture for all.
function boardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const g = c.getContext('2d');
  const cell = (k, bg, fg, text, size, stripe) => {
    const [x, y] = [(k % 2) * 256, Math.floor(k / 2) * 64];
    g.fillStyle = bg;
    g.fillRect(x, y, 256, 64);
    if (stripe) {
      g.fillStyle = stripe;
      g.fillRect(x, y + 50, 256, 7);
    }
    g.fillStyle = fg;
    g.font = `bold ${size}px monospace`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, x + 128, y + 30, 244);
  };
  cell(0, '#12151b', '#ffb300', 'KANSEI ATTACK', 34, '#b02a22');
  cell(1, '#e9e5d8', '#1b2a44', 'TSUKUBA 2000', 34, '#2f62a8');
  cell(2, '#b02a22', '#f4f1e6', 'KANSEI ATTACK', 34, '#f4f1e6');
  cell(3, '#23487c', '#f4f1e6', 'TIME ATTACK', 34, '#e2b32f');
  ['150', '100', '50', 'P'].forEach((t, k) => {
    g.fillStyle = k === 3 ? '#23487c' : '#f1eee4';
    g.fillRect(k * 128, 128, 128, 128);
    g.fillStyle = k === 3 ? '#fff' : '#b02a22';
    g.font = 'bold 66px monospace';
    g.fillText(t, k * 128 + 64, 196, 118);
  });
  const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter;
  t.anisotropy = 4;
  return t;
}


export function addCircuit(T, { S, L, road: def, V, mesh, mats, group, wl, keep, plain, land, solid: post }) {
  const N = S.length, runoff = RUNOFF; mats.plain = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); mats.boards = new T.MeshBasicMaterial({ map: boardTexture(), vertexColors: true, side: T.DoubleSide }); mats.boards.userData.straight = true;
  const heading = S.map((s) => Math.atan2(s.tx, s.tz)), half = S.map((s) => s.w / 2);
  const road = { lapLength: L, heading, l: half, r: half, base: { x: S.map((s) => s.x), z: S.map((s) => s.z) }, at: (m) => Math.round(mod(m, L) / L * (N - 1)) % (N - 1), half: (i) => half[i], pointAt: (i, l, dy = 0) => { const s = S[i]; return [s.x + s.tz * l, s.y + l * Math.tan(s.b) + dy, s.z - s.tx * l]; } };
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const s of S) { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); z0 = Math.min(z0, s.z); z1 = Math.max(z1, s.z); } x0 -= 170; z0 -= 170; x1 += 170; z1 += 170;
  const terrain = { heightAt: land, x0, z0, nx: x1 - x0 + 1, nz: z1 - z0 + 1, cell: 1, pastEdge: (x, z) => { let d = 1e9; for (let i = 0; i < N; i += 2) d = Math.min(d, Math.hypot(S[i].x - x, S[i].z - z) - half[i]); return { d }; } };
  const solid = (x, y, z, yaw, hx, hy, hz) => { if (terrain.pastEdge(x, z).d > 14) return; for (let a = -hx; a <= hx + 0.01; a += Math.max(0.5, hx)) for (let b = -hz; b <= hz + 0.01; b += Math.max(0.5, hz)) post(x + a * Math.cos(yaw) + b * Math.sin(yaw), z - a * Math.sin(yaw) + b * Math.cos(yaw)); }, stand = () => {};
  const B = new Blocks();
  const lap = road.lapLength;
  // A frame beside the track, `past` metres off its edge: x along the track, z out from it.
  const spot = (side, m, past) => {
    const i = road.at(mod(m, lap));
    const p = road.pointAt(i, side * (road.half(i, side) + past));
    const h = road.heading[i];
    return { x: p[0], y: terrain.heightAt(p[0], p[2]), z: p[2], yaw: Math.atan2(Math.cos(h) * side, -Math.sin(h) * side), i };
  };
  const frame = (s) => B.at(s.x, s.y, s.z, s.yaw);
  const clear = (x, z, r) => {
    keep.push([x, z, r]);
  };
  const free = (x, z, d, r) => terrain.pastEdge(x, z).d > d && !keep.some((k) => Math.hypot(k[0] - x, k[1] - z) < k[2] + r);
  const boards = { p: [], n: [], uv: [], i: [] };
  // A board w by h, its foot at height y, facing the way -z does in the frame. cell: [u0, v0, u1, v1].
  const board = (s, x, y, z, w, h, cell) => {
    const [sn, cs] = [Math.sin(s.yaw), Math.cos(s.yaw)];
    const at = (lx, ly) => [s.x + lx * cs + z * sn, s.y + ly, s.z - lx * sn + z * cs];
    const base = boards.p.length / 3;
    boards.p.push(...at(x + w / 2, y), ...at(x - w / 2, y), ...at(x + w / 2, y + h), ...at(x - w / 2, y + h));
    for (let k = 0; k < 4; k++) boards.n.push(-sn, 0.25, -cs);
    const [u0, v0, u1, v1] = cell;
    boards.uv.push(u0, v0, u1, v0, u0, v1, u1, v1);
    boards.i.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
  };
  // Spots every `step` metres measured where they stand, so nothing overlaps inside a bend.
  const along = (side, from, to, past, step) => {
    const out = [];
    for (let m = from; m < to; m += 2) {
      const s = spot(side, m, past);
      const l = out[out.length - 1];
      if (!l || Math.hypot(s.x - l.x, s.z - l.z) >= step) out.push(s);
    }
    return out;
  };
  const NAME = [0, 1, 2, 3].map((k) => [(k % 2) * 0.5, 1 - (Math.floor(k / 2) + 1) * 0.25, (k % 2) * 0.5 + 0.5, 1 - Math.floor(k / 2) * 0.25]);
  const NUM = [0, 1, 2, 3].map((k) => [k * 0.25, 0, k * 0.25 + 0.25, 0.5]);

  // ---- Over the track ----
  // The start gantry, with its lights.
  {
    const i = road.at(3);
    const h = road.heading[i];
    const p = road.pointAt(i, 0);
    const yaw = h + Math.PI; // -z looks up the track; the drivers see the +z... the back of it
    const b = B.at(p[0], p[1], p[2], yaw);
    const [l, r] = [road.l[i] + 7.8, road.r[i] + 2.4];
    // (in this frame +x is the track's left... flipped by the half turn)
    for (const x of [-l, r]) {
      b(0.5, 6.6, 0.5, 0xd6d8d8, x, 3.3, 0);
      b(0.9, 0.5, 0.9, 0x5f6468, x, 0.2, 0);
    }
    b(l + r + 0.5, 1.3, 0.7, 0x1d2227, (r - l) / 2, 6.3, 0, { under: true });
    b(l + r + 0.5, 0.14, 0.8, 0xc23a2c, (r - l) / 2, 5.6, 0, { under: true });
    for (let k = 0; k < 5; k++) b(0.5, 0.5, 0.12, 0xff3a22, (k - 2) * 0.8, 5.15, 0.32, { lit: true, under: true });
    const s = { x: p[0], y: p[1], z: p[2], yaw: h };
    board(s, 0, 5.75, -0.38, 8, 1.1, NAME[1]);
    for (const k of [-1, 1]) board(s, k * 5.4 + (l - r) / 2, 5.75, -0.38, 2.2, 1.1, NAME[k < 0 ? 0 : 2]);
  }
  // The footbridge: a stepped arch over the short straight before the fast left.
  {
    const i = road.at(802);
    const p = road.pointAt(i, 0);
    const yaw = road.heading[i];
    const b = B.at(p[0], p[1], p[2], yaw);
    const W = 9.2; // from the middle to the feet
    for (const sx of [-1, 1]) {
      b(2.6, 6.2, 3.2, 0xe3e0d6, sx * (W + 1), 2.7, 0);
      b(2.7, 0.7, 3.3, 0xc23a2c, sx * (W + 1), 1.2, 0);
      const f = road.pointAt(i, sx * (W + 1));
      solid(f[0], f[1], f[2], yaw, 1.4, 3, 1.7);
      clear(f[0], f[2], 6);
      // The stairs, going up away from the track.
      for (let k = 0; k < 8; k++) b(0.9, 0.7, 1.8, k % 2 ? 0xb9bab6 : 0xa9aaa6, sx * (W + 2.7 + k * 0.85), 5.1 - k * 0.68, 0, { under: true });
      const e = road.pointAt(i, sx * (W + 5.6));
      solid(e[0], e[1], e[2], yaw, 3.4, 2.4, 1);
      // Tyres round the feet, facing the traffic.
      for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) b(0.66, 0.24, 0.66, q % 2 ? 0xd8d6cc : 0x1b1b1d, sx * (W + 1) + (k - 1.5) * 0.7, 0.14 + q * 0.24, -2.1);
    }
    b(W * 2 + 0.6, 0.4, 2.4, 0x5f6468, 0, 5.6, 0, { under: true });
    for (let k = -8; k <= 8; k++) {
      const t = k / 8;
      const y = 6.6 + 2.1 * Math.sqrt(Math.max(0, 1 - t * t * 0.9));
      for (const z of [-1.35, 1.35]) b(1.24, y - 5.6, 0.24, k % 2 ? 0xc23a2c : 0xefece2, k * 1.15, (y + 5.6) / 2, z, { under: true });
    }
    board({ x: p[0], y: p[1], z: p[2], yaw }, 0, 6, -1.5, 9, 1.4, NAME[0]);
    for (let k = 0; k < 5; k++) person(b, k * 1.7 - 3.6, 6.9, 0, k + 700);
  }

  // ---- Round the outside, past the barrier ----
  const OUT = runoff + 2.6;
  // Grass banks, in steps, with people sitting on them.
  const bank = (from, to, rows, full) => {
    for (let m = from; m < to; m += 9.4) {
      const s = spot(1, m + 4.7, OUT);
      if (terrain.pastEdge(s.x, s.z).d < runoff) continue;
      const b = frame(s);
      for (let r = 0; r < rows; r++) {
        const g = 0.92 + hash(m, r) * 0.16;
        const c = new THREE.Color(0.2 * g, 0.31 * g, 0.1 * g).getHex();
        b(10.6 + r * 0.4, 0.62 * (r + 1) + 1, 2.2, c, 0, (0.62 * (r + 1) - 1) / 2, 1 + r * 2.1);
        for (let k = 0; k < 9; k++) {
          const id = m * 7 + r * 31 + k;
          if (hash(id, 11) > full) continue;
          const [x, z, y] = [(k - 4) * 1.05 + hash(id, 12) * 0.5, 0.7 + r * 2.1 + hash(id, 13) * 0.8, 0.62 * (r + 1)];
          person(b, x, y, z, id, hash(id, 14) < 0.72);
          if (hash(id, 15) < 0.07) {
            b(0.05, 1.9, 0.05, 0xdedcd2, x + 0.6, y + 0.95, z);
            b(2, 0.5, 2, FLAGS[id % 5 | 0] ?? 0xc23a2c, x + 0.6, y + 2, z, { topX: 0.05, topZ: 0.05, under: true });
          } else if (hash(id, 15) < 0.13) b(1.6, 0.03, 1.3, 0x3f6db0, x, y + 0.02, z);
        }
      }
      banner(b, -4.6, -0.6, FLAGS[Math.round(m) % 5]);
      if (hash(m, 9) < 0.4) {
        const f = spot(1, m + 4.7, OUT + rows * 2.1 + 3.2);
        if (terrain.pastEdge(f.x, f.z).d > runoff + 5) tent(frame(f), 0, 0, FLAGS[Math.round(m * 3) % 5]);
      }
      stand(s.x, s.z);
      const mid = spot(1, m + 4.7, OUT + rows);
      clear(mid.x, mid.z, rows + 5);
    }
  };
  bank(302, 372, 4, 0.45);
  bank(560, 628, 4, 0.5);
  bank(880, 985, 4, 0.45);
  bank(1000, 1060, 3, 0.25);
  bank(1130, 1230, 3, 0.4);
  bank(1304, 1370, 4, 0.5);
  bank(1700, 1915, 5, 0.55);
  bank(1998, 2060, 4, 0.5);

  // Boards along the barrier, in the corners you look straight at.
  for (const [a, z] of [[176, 330], [590, 720], [835, 930], [1185, 1330], [1745, 1990]])
    for (const [k, s] of along(1, a, z, runoff + 0.55, 7).entries()) {
      if (terrain.pastEdge(s.x, s.z).d < runoff - 0.6) continue;
      const b = frame(s);
      b(6.6, 1.15, 0.1, [0x12151b, 0xe9e5d8, 0xb02a22, 0x23487c][k % 4], 0, 0.95, 0.06);
      board(s, 0, 0.42, -0.02, 6.6, 1.1, NAME[k % 4]);
    }
  // Round the infield barrier too, with a clipped hedge behind, photographers and flags.
  for (const [a, z] of [[350, 596], [734, 778], [852, 983], [1594, 1786]])
    for (const [k, s] of along(-1, a, z, 8.1, 7).entries()) {
      const m = a + k * 7;
      const b = frame(s);
      if (k % 5 < 3) {
        b(6.6, 1.15, 0.1, [0x23487c, 0x12151b, 0xe9e5d8, 0xb02a22][k % 4], 0, 0.95, 0.06);
        board(s, 0, 0.42, -0.02, 6.6, 1.1, NAME[(k + 3) % 4]);
      } else {
        b(6.8, 1.3, 1.1, 0x2c4a22, 0, 0.45, 1);
        for (let q = 0; q < 2; q++) if (hash(m, q + 5) < 0.6) person(b, q * 1.6 - 1, 0, 2.2, m + q);
      }
      if (k % 5 === 4) banner(b, 3, 0.9, FLAGS[k % 5], 4.2);
    }
  // Tall flags down the back straight and behind the main stand.
  for (let m = 1390; m < 1690; m += 12) banner(frame(spot(1, m, runoff + 1.4)), 0, 0, FLAGS[Math.floor(m / 12) % 5], 4.4);
  for (let m = -165; m < 215; m += 9) banner(frame(spot(1, m, m > -122 && m < 92 ? 21 : 10)), 0, 0, FLAGS[Math.abs(Math.floor(m / 9)) % 5], m > -122 && m < 92 ? 7.5 : 4.4);
  // How far to the corner.
  for (const turn of [228, 636, 1238, 1790])
    [150, 100, 50].forEach((d, k) => {
      const s = spot(1, turn - d, 5.5);
      const b = frame(s);
      // (turned to face the traffic)
      const f = { ...s, yaw: road.heading[s.i] };
      b(0.08, 1.2, 0.08, 0x6d7175, 0, 0.5, 0);
      B.at(s.x, s.y, s.z, f.yaw)(1.3, 1, 0.06, 0xf1eee4, 0, 1.55, 0.04);
      board(f, 0, 1.05, -0.02, 1.3, 1, NUM[k]);
    });
  // Marshals' posts, with a flag out.
  [170, 372, 560, 735, 860, 990, 1110, 1200, 1345, 1500, 1640, 1755, 1930].forEach((m, k) => {
    const s = spot(1, m, runoff + 2);
    if (terrain.pastEdge(s.x, s.z).d < runoff) return;
    const b = frame(s);
    for (const x of [-1, 1]) for (const z of [0, 2]) b(0.12, 3.6, 0.12, 0xd9d9d3, x, 1.6, z);
    b(2.3, 0.14, 2.3, 0xb9bab6, 0, 1.1, 1, { under: true });
    b(2.2, 0.8, 0.08, 0xd96a24, 0, 1.6, -0.05);
    b(2.7, 0.16, 2.8, 0xefece2, 0, 3.45, 1, { under: true });
    b(0.42, 0.66, 0.28, 0xe8761c, -0.3, 2.3, 0.6);
    b(0.24, 0.26, 0.24, 0xf2f0e8, -0.3, 2.78, 0.6);
    b(0.04, 1.3, 0.04, 0xcfcfca, 0.4, 2.6, 0.1);
    b(0.8, 0.55, 0.03, [0xe2b32f, 0x2f8a56, 0x2f62a8][k % 3], 0.8, 3, 0.1);
    clear(s.x, s.z, 4);
  });

  // ---- The paddock, behind the pits ----
  for (let m = -175; m < 150; m += 12) {
    const s = spot(-1, m, 24);
    clear(s.x, s.z, 22);
  }
  for (let k = 0; k < 13; k++) {
    const s = spot(-1, -122 + k * 13, 36);
    if (k === 6 || k === 7) continue; // (the canteen)
    truck(frame(s), 0, 0, k);
    solid(s.x, s.y, s.z, s.yaw, 1.3, 2, 4.6);
    const t = spot(-1, -122 + k * 13 + 5, 35);
    tent(frame(t), 0, 0, [0xe9e7de, 0x2f5f8f, 0xb03a2c, 0xe2b32f][k % 4]);
    car(frame(t), 0, 0, k + 300);
    solid(t.x, t.y, t.z, t.yaw, 1.8, 1.4, 2);
  }
  for (let k = 0; k < 34; k++) {
    if (hash(k, 71) < 0.2) continue;
    const s = spot(-1, -124 + k * 5, 27);
    car(frame(s), 0, 0, k + 400);
    solid(s.x, s.y, s.z, s.yaw, 0.85, 0.7, 2.1);
  }
  {
    // The canteen, with its curtain and drinks machines.
    const s = spot(-1, -38, 36.5);
    const b = frame(s);
    b(13, 4.2, 7, 0xe2ddcb, 0, 1.6, 0);
    b(14, 0.4, 8.4, 0x8a3a2e, 0, 3.9, 0, { under: true });
    for (let k = 0; k < 6; k++) b(0.8, 0.8, 0.05, 0x23487c, -3 + k * 0.85, 2.5, -3.6);
    b(5, 1.2, 0.05, 0xf0d9a0, -0.8, 1.6, -3.55, { lit: true });
    vending(b, 3.4, -4);
    solid(s.x, s.y, s.z, s.yaw, 6.6, 2, 4.2);
  }
  // Tyres and crews in front of the garages.
  for (let k = 0; k < 15; k++) {
    const s = spot(-1, -108 + k * 10.4, 12.6);
    const b = frame(s);
    for (let q = 0; q < 4; q++) b(0.64, 0.24, 0.64, 0x1b1b1d, 0, 0.14 + q * 0.24, 0);
    if (hash(k, 81) < 0.5) b(1.1, 0.95, 0.6, 0xb02a22, 1.4, 0.5, 0.3);
    if (hash(k, 82) < 0.6) car(b, 3.6, 3.2, k + 500);
  }

  // ---- Next door ----
  const tarmac = [];
  // A flat strip following the ground: pts are [x, z].
  const strip = (pts, w, closed, colour, up = 0.07) => {
    const p = [];
    const idx = [];
    const C = 5;
    const n = pts.length;
    for (let k = 0; k < n; k++) {
      const a = pts[closed ? mod(k - 1, n) : Math.max(0, k - 1)];
      const b = pts[closed ? (k + 1) % n : Math.min(n - 1, k + 1)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [nx, nz] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
      for (let c = 0; c < C; c++) {
        const o = (c / (C - 1) - 0.5) * w;
        const [x, z] = [pts[k][0] + nx * o, pts[k][1] + nz * o];
        p.push(x, terrain.heightAt(x, z) + up, z);
      }
      if (k < n - 1 || closed) for (let c = 0; c < C - 1; c++) {
        const i = k * C + c;
        const j = ((k + 1) % n) * C + c;
        idx.push(i, i + 1, j, i + 1, j + 1, j);
      }
    }
    tarmac.push({ p, idx, colour });
  };
  const line = (a, b, step = 2.5) => {
    const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    return Array.from({ length: n + 1 }, (_, k) => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
  };
  // The little course: a kilometre-ish of bends in the big gap outside the infield, cars going round.
  const mini = [[-92, -250], [-40, -262], [20, -256], [62, -238], [66, -206], [36, -196], [4, -212], [-26, -206], [-24, -178], [14, -166], [38, -146], [18, -122], [-22, -112], [-48, -128], [-54, -164], [-72, -190], [-102, -206]];
  const M = [];
  mini.forEach((_, k) => {
    const [a, b, c, d] = [-1, 0, 1, 2].map((q) => mini[mod(k + q, mini.length)]);
    for (let q = 0; q < 14; q++) {
      const t = q / 14;
      M.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)));
    }
  });
  strip(M, 8.6, true, 0xc9c9c2, 0.05);
  strip(M, 8, true, 0x55565a, 0.08);
  M.forEach(([x, z], k) => {
    const [a, b] = [M[mod(k - 4, M.length)], M[(k + 4) % M.length]];
    const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
    clear(x, z, 9);
    const [c, d] = [Math.cos(yaw), -Math.sin(yaw)];
    const m = M[(k + 1) % M.length];
    const p = M[mod(k - 1, M.length)];
    const turn = (m[0] - x) * (z - p[1]) - (m[1] - z) * (x - p[0]);
    const y = terrain.heightAt(x, z);
    if (Math.abs(turn) > 0.55) {
      const side = Math.sign(turn);
      B.at(x + c * 4.4 * side, y, z + d * 4.4 * side, yaw)(0.8, 0.3, 2.6, k % 2 ? 0xb02a22 : 0xe6e3da, 0, 0.05, 0);
      if (k % 2) {
        const f = B.at(x - c * 10 * side, terrain.heightAt(x - c * 10 * side, z - d * 10 * side), z - d * 10 * side, yaw);
        for (let q = 0; q < 3; q++) f(0.7, 0.8, 2.6, q % 2 ? 0xd8d6cc : 0x1b1b1d, 0, 0.4, 0);
      }
    }
    if (k % 34 === 7) car(B.at(x, y + 0.08, z, yaw), 0, 0, k + 900);
  });
  // The gymkhana square, outside the end of the back straight: cones, and cars waiting their turn.
  {
    const s = spot(1, 1668, 56);
    const yaw = s.yaw;
    const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
    const at = (x, z) => [s.x + x * c + z * n, s.z - x * n + z * c];
    strip(line(at(-42, 0), at(42, 0), 3), 46, false, 0x5d5e60, 0.09);
    for (let x = -36; x <= 36; x += 9) for (let z = -16; z <= 16; z += 8) {
      if (hash(x, z) < 0.35) continue;
      const [px, pz] = at(x + hash(z, x) * 2, z);
      const b = B.at(px, terrain.heightAt(px, pz) + 0.09, pz);
      b(0.5, 0.06, 0.5, 0xd9541c, 0, 0.03, 0);
      b(0.36, 0.7, 0.36, 0xe8661f, 0, 0.4, 0, { topX: 0.2, topZ: 0.2 });
    }
    [[-20, -4, 1], [12, 8, 2.4], [34, -14, 0.2]].forEach(([x, z, r], k) => {
      const [px, pz] = at(x, z);
      car(B.at(px, terrain.heightAt(px, pz) + 0.09, pz, yaw + r), 0, 0, k + 1300);
    });
    for (let k = 0; k < 9; k++) {
      const [px, pz] = at(-38 + k * 4, 26);
      const b = B.at(px, terrain.heightAt(px, pz), pz, yaw);
      if (k % 3 === 2) tent(b, 0, 0, FLAGS[k % 5]);
      car(b, 0, 0, k + 1350);
    }
    clear(s.x, s.z, 46);
  }
  // Car parks, packed: behind the main stand, and out beyond the back straight.
  const parking = (m, off, cols, rows) => {
    const s = spot(1, m, off);
    const [c, n] = [Math.cos(s.yaw), Math.sin(s.yaw)];
    const at = (x, z) => [s.x + x * c + z * n, s.z - x * n + z * c];
    const [W, D] = [cols * 2.9 + 4, rows * 8.6 + 2];
    strip(line(at(-W / 2, D / 2 - 5), at(W / 2, D / 2 - 5), 3), D, false, 0x77756f, 0.06);
    for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      if (hash(m + q, r + 60) < 0.14) continue;
      const [x, z] = at((q - (cols - 1) / 2) * 2.9, r * 8.6);
      car(B.at(x, terrain.heightAt(x, z) + 0.06, z, s.yaw + (hash(q, r + m) < 0.25 ? Math.PI : 0)), 0, 0, m * 3 + r * 57 + q);
    }
    for (let q = -1; q <= 1; q++) {
      const [x, z] = at((q * W) / 2.4, D / 2 - 5);
      clear(x, z, Math.max(D / 2, W / 4.5) + 3);
    }
  };
  parking(-74, 36, 28, 3);
  parking(30, 36, 28, 3);
  parking(1450, 34, 26, 3);
  parking(1850, 42, 24, 2);

  // ---- The country round about ----
  // The lane past the gates, behind the car park, with the tuning shops along it.
  const lane = [];
  for (let m = -150; m <= 150; m += 4) {
    const s = spot(1, m, 74);
    lane.push([s.x, s.z]);
  }
  strip(lane, 6.5, false, 0x6a6a6a, 0.07);
  for (let k = 2; k < lane.length; k += 4) clear(lane[k][0], lane[k][1], 7);
  for (let k = 0; k < 11; k++) {
    const s = spot(1, -146 + k * 28, 90);
    if (k % 4 === 2) house(frame(s), k);
    else workshop(frame(s), k);
    clear(s.x, s.z + 2, 14);
    if (k % 3 === 1) vending(frame(spot(1, -146 + k * 28 + 12, 80)), 0, 0);
  }
  // Poles along the lane and behind the back straight, with their wires.
  const wires = [];
  const poles = (list, h, make, arms) => {
    let last = null;
    list.forEach((s, k) => {
      const next = list[Math.min(k + 1, list.length - 1)];
      const prev = list[Math.max(k - 1, 0)];
      const yaw = Math.atan2(next.x - prev.x, next.z - prev.z);
      const y = terrain.heightAt(s.x, s.z);
      make(B.at(s.x, y, s.z, yaw), h);
      clear(s.x, s.z, 4);
      const ends = arms.map(([o, e]) => [s.x + Math.cos(yaw) * o, y + h * e, s.z - Math.sin(yaw) * o]);
      if (last) ends.forEach((p, q) => {
        const a = last[q];
        for (let t = 0; t < 6; t++) for (const u of [t / 6, (t + 1) / 6]) wires.push(a[0] + (p[0] - a[0]) * u, a[1] + (p[1] - a[1]) * u - 4 * h * 0.05 * u * (1 - u), a[2] + (p[2] - a[2]) * u);
      });
      last = ends;
    });
  };
  poles(Array.from({ length: 9 }, (_, k) => spot(1, -148 + k * 36, 69.5)), 9, pole, [[-0.8, 0.93], [0.8, 0.93], [0.6, 0.85]]);
  poles(Array.from({ length: 11 }, (_, k) => spot(1, 1345 + k * 38, 25)), 9, pole, [[-0.8, 0.93], [0.8, 0.93]]);
  poles([[-330, -390], [-190, -352], [-40, -322], [110, -340], [250, -300], [318, -180], [326, -40]].map(([x, z]) => ({ x, z })), 32, pylon, [[-4.4, 0.68], [4.4, 0.68], [0, 0.98]]);
  // Farmhouses in their hedges, and rows of greenhouses, wherever there's room.
  const { nx, nz, cell } = terrain;
  const [W, D] = [(nx - 1) * cell, (nz - 1) * cell];
  for (let k = 0, n = 0; k < 260 && n < 34; k++) {
    const [x, z] = [x0 + 20 + hash(k, 101) * (W - 40), z0 + 20 + hash(k, 102) * (D - 40)];
    if (!free(x, z, 44, 13)) continue;
    n++;
    const y = terrain.heightAt(x, z);
    const yaw = 0.37 + (Math.floor(hash(k, 103) * 4) * Math.PI) / 2;
    const b = B.at(x, y, z, yaw);
    if (n % 3 === 0) for (let q = 0; q < 3; q++) greenhouseAt(q);
    else {
      house(b, k);
      b(17, 1.7, 1.1, 0x2c4a22, 0, 0.7, -8.5);
      b(1.1, 1.7, 15, 0x2c4a22, -9, 0.7, -0.5);
      if (k % 2) car(b, 8.6, -2, k + 2000);
      if (k % 5 === 0) b(5, 3.4, 4, 0xa8a294, 10, 1.4, 5);
    }
    clear(x, z, 15);
    function greenhouseAt(q) {
      const o = (q - 1) * 8;
      greenhouse(B.at(x + Math.sin(yaw) * o, y, z + Math.cos(yaw) * o, yaw), 22);
    }
  }
  // The infield: the recovery yard, by the back straight.
  {
    const i = road.at(1640);
    const p = road.pointAt(i, -46);
    const yaw = road.heading[i];
    const b = B.at(p[0], terrain.heightAt(p[0], p[2]), p[2], yaw);
    b(9, 4, 14, 0xc9cac6, 0, 1.6, 0);
    b(9.8, 0.3, 15, 0x8a3a2e, 0, 3.8, 0, { under: true });
    for (const z of [-4, 0, 4]) b(0.06, 2.8, 3, 0x23262a, 4.53, 1.4, z);
    b(2, 1.9, 4.8, 0xefece2, 8, 1.2, -5);
    b(2.04, 0.3, 4.84, 0xb02a22, 8, 1.2, -5);
    b(1, 0.2, 0.4, 0xff3a22, 8, 2.25, -6.4, { lit: true });
    b(2, 1.2, 5.4, 0xd96a24, 8, 0.9, 3);
    b(1.9, 1.1, 1.6, 0xd96a24, 8, 1.9, 4.8);
    solid(p[0], p[1], p[2], yaw, 9.5, 2, 8);
    clear(p[0], p[2], 15);
  }


  // ---- Grandstands, in blocks 10 m long, so they step round the bends with the track ----
  let seed = 0; for (const s of [{ from: -120, to: 90, off: 12, rows: 8, roof: 1 }, { from: 225, to: 298, off: 12.5, rows: 6, roof: 1 }, { from: 632, to: 700, off: 12.5, rows: 6 }, { from: 1236, to: 1300, off: 12.5, rows: 6, roof: 1 }, { from: 1920, to: 1994, off: 12.5, rows: 6, roof: 1 }]) for (let m = s.from; s.to - m >= 9; m += 10.4) {
    const q = spot(1, m + 5, s.off), b = frame(q), D = s.rows * 0.85, top = 0.5 + s.rows * 0.42; for (let r = 0; r < s.rows; r++) { const y = 0.5 + r * 0.42; b(10, y + 1.5, 0.85, r % 2 ? 0x9b9d9c : 0xa9aba8, 0, (y - 1.5) / 2, 0.4 + r * 0.85); b(9.7, 0.06, 0.34, 0x2f5f8f, 0, y + 0.3, 0.55 + r * 0.85); for (let k = 0; k < 14; k++) if (hash(seed++, 3) < 0.42) { const px = (k - 6.5) * 0.7 + hash(seed, 4) * 0.2, pz = 0.5 + r * 0.85; b(0.42, 0.62, 0.3, SHIRTS[Math.floor(hash(seed, 9) * SHIRTS.length)], px, y + 0.62, pz); b(0.22, 0.24, 0.22, 0xc99a74, px, y + 1.05, pz); } }
    b(10, top + 2.4, 0.15, 0x7f8a92, 0, (top + 0.4) / 2, D + 0.1); if (s.roof) { b(10.4, 0.14, D + 1.6, 0xd4d7d8, 0, top + 2.6, D / 2 + 0.2, { tip: -0.1, under: true }); for (const px of [-4.7, 4.7]) for (const pz of [0.3, D]) b(0.14, top + 3.2, 0.14, 0x8d9498, px, (top + 2.2) / 2, pz); } clear(q.x, q.z, 13); }
  // ---- The pits: a row of open shutters under a floor of windows, and the control tower ----
  { const Lp = 160, n = 32, D = 9, H = 3.6, b = frame(spot(-1, -32, 14)); b(Lp, H + 1, D - 0.5, 0xc9cac6, 0, H / 2 - 0.5, D / 2 + 0.3); for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 5, open = hash(k, 21) < 0.55; b(4.1, 2.9, 0.1, open ? 0x1d1f22 : 0x8fa0a8, x, 1.45, 0.02); b(0.5, 0.36, 0.06, 0xf0efe8, x, 3.25, 0); if (open && hash(k, 22) < 0.5) car(b, x, 0.6, k + 60); }
    b(Lp, 0.25, D + 2.6, 0xe4e4df, 0, H + 0.1, D / 2 - 1, { under: true }); b(Lp - 6, 2.7, D - 1.5, 0xb9bdbd, 0, H + 1.5, D / 2 + 0.6); b(Lp - 7, 1.3, 0.08, 0x26323c, 0, H + 1.65, 1.3); b(Lp, 0.2, D + 1.4, 0x6d747a, 0, H + 2.95, D / 2, { under: true }); for (let k = 0; k <= n; k++) b(0.06, 1, 0.06, 0xd8d8d2, (k - n / 2) * 5, H + 0.7, -2.2); b(Lp, 0.05, 0.06, 0xd8d8d2, 0, H + 1.2, -2.2);
    const t = frame(spot(-1, 78, 17)); t(5.4, 10, 5, 0xd3d3cd, 0, 4, 2.6); for (const k of [1, 2]) t(3.6, 1, 0.06, 0x2a3640, 0, k * 3 - 1.3, 0.09); t(6, 1.5, 5.6, 0x24303a, 0, 9.85, 2.6); t(6.5, 0.22, 6.1, 0xe2e2dc, 0, 10.7, 2.6, { under: true }); t(6.2, 0.35, 5.8, 0xc8c8c2, 0, 9.05, 2.6, { under: true }); for (let m = -110; m < 60; m += 12) { const c = spot(-1, m, 18); clear(c.x, c.z, 10); } }

  // ---- Barriers, following the track ----
  mats.fence = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'); g.strokeStyle = '#b4babe'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(32, 32); g.moveTo(32, 0); g.lineTo(0, 32); g.stroke(); const d = g.getImageData(0, 0, 32, 32); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 90 ? 255 : 0; g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; return new T.MeshBasicMaterial({ map: t, vertexColors: true, alphaTest: 0.5, side: T.DoubleSide }); })();
  const quad = (v, P, c, U) => { const n = v.p.length / 3; for (let i = 0; i < 4; i++) { v.p.push(...P[i]); v.t.push(...(U ? U[i] : [0, 0])); v.c.push(...c); } v.i.push(n, n + 1, n + 2, n + 2, n + 1, n + 3); }, gray = (k) => [k, k * 1.005, k * 1.01];
  const foot = (i, side, o) => { const s = S[i], x = s.x + s.tz * side * (half[i] + o), z = s.z - s.tx * side * (half[i] + o), t = Math.min(1, o / RUNOFF), e = s.y + side * half[i] * Math.tan(s.b); return [x, e + (land(x, z) - e) * t * t * (3 - 2 * t), z]; }, up = (p, h) => [p[0], p[1] + h, p[2]];
  for (let c = 0; c < N - 1; c += 48) { const v = V(), f = V(), e = Math.min(N - 1, c + 48);
    for (const [k, side] of [[0, 1], [1, -1]]) for (let i = c; i < e; i++) { const w = wl[k][i], w2 = wl[k][i + 1]; if (!w || !w2) continue; const a = foot(i, side, w.off), b = foot(i + 1, side, w2.off), a2 = foot(i, side, w.off + 0.28), b2 = foot(i + 1, side, w2.off + 0.28), h = hash(i >> 1, 3) * 0.08;
      if (w.kind === 'concrete') { quad(v, [up(a, -0.4), up(b, -0.4), up(a, 0.28), up(b, 0.28)], gray(0.55 + h)); quad(v, [up(a, 0.28), up(b, 0.28), up(a, 0.9), up(b, 0.9)], gray(0.8 + h)); quad(v, [up(a, 0.9), up(b, 0.9), up(a2, 0.9), up(b2, 0.9)], gray(0.95)); quad(v, [up(a2, -0.4), up(b2, -0.4), up(a2, 0.9), up(b2, 0.9)], gray(0.6)); if (w.fence) quad(f, [up(a2, 0.9), up(b2, 0.9), up(a2, 3.4), up(b2, 3.4)], [1, 1, 1], [[i * 1.4, 0], [i * 1.4 + 1.4, 0], [i * 1.4, 1.8], [i * 1.4 + 1.4, 1.8]]); }
      else if (w.kind === 'armco') { for (const [y0, y1, g] of [[0.36, 0.45, 0.62], [0.45, 0.52, 0.86], [0.52, 0.6, 0.6], [0.6, 0.7, 0.82]]) quad(v, [up(a, y0), up(b, y0), up(a, y1), up(b, y1)], gray(g)); if (i % 2 === 0) quad(v, [up(a2, -0.3), up([a2[0] + 0.1, a2[1], a2[2] + 0.1], -0.3), up(a2, 0.66), up([a2[0] + 0.1, a2[1], a2[2] + 0.1], 0.66)], gray(0.5)); }
      else for (let q = 0; q < 4; q++) { const m = (i + q) % 6 < 3, y = q * 0.24; quad(v, [up(a, y), up(b, y), up(a, y + 0.22), up(b, y + 0.22)], m ? [0.12, 0.12, 0.13] : [0.84, 0.83, 0.8]); if (q === 3) quad(v, [up(a, y + 0.22), up(b, y + 0.22), up(a2, y + 0.22), up(b2, y + 0.22)], [0.2, 0.2, 0.21]); } }
    mesh('plain', v, 620); mesh('fence', f, 400); }

  // ---- On the tarmac: curbs, edge lines, the dark line everyone drives, the start line and grid ----
  const kerb = [def.kerbL, def.kerbR].map((l) => S.map((s) => l.some(([a, b]) => inside(s.s, a, b, L)))); mats.paint = new T.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: T.DoubleSide }); mats.gravel = new T.MeshBasicMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, side: T.DoubleSide });
  let o = new Float64Array(N); for (const [k, times] of [[16, 80], [8, 80], [4, 80]]) for (let t = 0; t < times; t++) for (let i = 0; i < N - 1; i++) { const a = mod(i - k, N - 1), b = mod(i + k, N - 1), P = (j) => [S[j].x + S[j].tz * o[j], S[j].z - S[j].tx * o[j]], [ax, az] = P(a), [bx, bz] = P(b), want = ((ax + bx) / 2 - S[i].x) * S[i].tz - ((az + bz) / 2 - S[i].z) * S[i].tx; o[i] = Math.max(1.4 - half[i], Math.min(half[i] - 1.4, o[i] + (want - o[i]) * 0.6)); } o[N - 1] = o[0];
  { const c = document.createElement('canvas'); c.width = 32; c.height = 1; const g = c.getContext('2d'); for (let i = 0; i < 32; i++) { const u = Math.abs(i - 15.5) / 15.5; g.fillStyle = `rgba(16,16,18,${(u < 0.2 ? 0.5 : u < 0.55 ? 0.85 : u < 0.9 ? 0.5 : 0).toFixed(2)})`; g.fillRect(i, 0, 1, 1); } const t = new T.CanvasTexture(c); t.magFilter = T.NearestFilter; mats.rubber = new T.MeshBasicMaterial({ map: t, vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -1.5, side: T.DoubleSide }); mats.rubber.userData.straight = true; }
  for (let c = 0; c < N - 1; c += 48) { const v = V(), r = V(), g = V(), e = Math.min(N - 1, c + 48); for (let i = c; i < e; i++) { const P = (j, l, y) => road.pointAt(j, l, y), j = i + 1;
      for (const s of [1, -1]) { quad(v, [P(i, s * (half[i] - 0.1), 0.034), P(j, s * (half[j] - 0.1), 0.034), P(i, s * (half[i] - 0.28), 0.04), P(j, s * (half[j] - 0.28), 0.04)], [0.9, 0.9, 0.88]); const k = s > 0 ? 0 : 1; if (kerb[k][i] && kerb[k][j]) { const q = i % 2 ? [0.8, 0.12, 0.08] : [0.93, 0.93, 0.9], w = (y) => q.map((z) => z * y); quad(v, [P(i, s * half[i], 0.03), P(j, s * half[j], 0.03), P(i, s * (half[i] + 0.5), 0.07), P(j, s * (half[j] + 0.5), 0.07)], w(1)); quad(v, [P(i, s * (half[i] + 0.5), 0.07), P(j, s * (half[j] + 0.5), 0.07), P(i, s * (half[i] + 1.15), 0.0), P(j, s * (half[j] + 1.15), 0.0)], w(0.86)); } }
      const dark = Math.min(1, 0.45 + Math.abs(S[i].k) * 22); void dark; quad(r, [P(i, o[i] + 1.55, 0.045), P(j, o[j] + 1.55, 0.045), P(i, o[i] - 1.55, 0.045), P(j, o[j] - 1.55, 0.045)], [1, 1, 1], [[0, 0], [0, 1], [1, 0], [1, 1]]);
      if (GRAVEL.some(([a, b]) => inside(S[i].s, a, b, L))) for (let q = 0; q < 3; q++) { const a = 4.4 + q * 1.5, w = [0.72, 0.65, 0.5].map((z) => z * (0.9 + hash(i, q) * 0.2)); quad(g, [up(foot(i, 1, a), 0.05), up(foot(j, 1, a), 0.05), up(foot(i, 1, a + 1.5), 0.05), up(foot(j, 1, a + 1.5), 0.05)], w); }
      if (inside(S[i].s, ...PITLANE, L)) for (let q = 0; q < 11; q++) { const a = 0.2 + q * 3.9, k = 0.36 + hash(i >> 2, q) * 0.05; quad(g, [up(foot(i, -1, a), 0.085), up(foot(j, -1, a), 0.085), up(foot(i, -1, a + 3.9), 0.085), up(foot(j, -1, a + 3.9), 0.085)], gray(k)); } }
    mesh('paint', v); mesh('rubber', r, 200); mesh('gravel', g); }
  { const v = V(), band = (i, a, b, h, c) => { const s = S[i], f = [s.tx * h, s.tz * h], P = road.pointAt(i, a, 0.05), Q = road.pointAt(i, b, 0.05); quad(v, [[P[0] - f[0], P[1], P[2] - f[1]], [Q[0] - f[0], Q[1], Q[2] - f[1]], [P[0] + f[0], P[1], P[2] + f[1]], [Q[0] + f[0], Q[1], Q[2] + f[1]]], c); }, w = half[0] - 0.3, n = 18; for (let q = 0; q < n; q++) { const a = w - q * 2 * w / n, b = a - 2 * w / n; quad(v, [[-0.55, a], [-0.55, b], [0, a], [0, b]].map(([d, l]) => { const p = road.pointAt(0, l, 0.05); return [p[0] + S[0].tx * d, p[1], p[2] + S[0].tz * d]; }), q % 2 ? gray(0.08) : gray(0.92)); quad(v, [[0, a], [0, b], [0.55, a], [0.55, b]].map(([d, l]) => { const p = road.pointAt(0, l, 0.05); return [p[0] + S[0].tx * d, p[1], p[2] + S[0].tz * d]; }), q % 2 ? gray(0.92) : gray(0.08)); }
    for (let k = 0; k < 10; k++) { const j = mod(-5 - k * 4, N - 1), l = k % 2 ? -2.6 : 2.6; band(j, l + 1.2, l - 1.2, 0.08, gray(0.9)); } mesh('paint', v); }

  // ---- Make it ----
  B.build(mesh, 480);
  for (const t of tarmac) { const q = new THREE.Color(t.colour); mesh('gravel', { p: t.p, t: new Array(t.p.length / 3 * 2).fill(0), c: Array.from({ length: t.p.length / 3 }, () => [q.r, q.g, q.b]).flat(), i: t.idx }, 620); }
  mesh('boards', { p: boards.p, t: boards.uv, c: new Array(boards.p.length).fill(0.95), i: boards.i });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(wires, 3)); group.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#4a5058' })));
  // for the physics: what the wheels are on, past the edge of the track
  const on = { surf: 2, up: 0 }; return { under(r, e) { const k = r.o < 0 ? 0 : 1; on.surf = 2; on.up = 0; if (kerb[k][r.i] && e < 1.15) { on.surf = 0; on.up = e < 0.5 ? 0.03 + e * 0.08 : Math.max(0, 0.07 * (1.15 - e) / 0.65); } else if (k && inside(r.s, ...PITLANE, L) && e < 43) on.surf = 0; return on; } };
}
