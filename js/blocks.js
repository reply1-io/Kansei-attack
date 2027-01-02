// Plain colored blocks, and the things built from them: people, cars, trucks, tents, houses, workshops.
// From Art of Touge. Light is painted in, and each 80 m square is one mesh.
const THREE = window.THREE;
const mod = (a, n) => ((a % n) + n) % n;
const hash = (a, b) => {
  const v = Math.sin(a * 91.7 + b * 233.3) * 43758.5453;
  return v - Math.floor(v);
};
const SHIRTS = [0xc8c4b8, 0x2c4f8a, 0xa8322a, 0x2d2f33, 0xd9a13a, 0x4d6b4a, 0x7d8892, 0xe6e2d6];
const PAINTS = [0xe4e2da, 0xb02a22, 0x23262b, 0x2f5b9a, 0xd8b02c, 0x8e979d, 0x3f6f4c, 0xe4e2da, 0x5b3f77, 0xd96a24];
const FLAGS = [0xc23a2c, 0xe9e5d8, 0x2f62a8, 0xe2b32f, 0x2f8a56];
const SQUARE = 100;
const FACES = [
  [[1, 0, 0], [1, -1, 1], [1, -1, -1], [1, 1, 1], [1, 1, -1]],
  [[-1, 0, 0], [-1, -1, -1], [-1, -1, 1], [-1, 1, -1], [-1, 1, 1]],
  [[0, 1, 0], [-1, 1, 1], [1, 1, 1], [-1, 1, -1], [1, 1, -1]],
  [[0, 0, 1], [-1, -1, 1], [1, -1, 1], [-1, 1, 1], [1, 1, 1]],
  [[0, 0, -1], [1, -1, -1], [-1, -1, -1], [1, 1, -1], [-1, 1, -1]],
  [[0, -1, 0], [-1, -1, -1], [1, -1, -1], [-1, -1, 1], [1, -1, 1]],
];

// Collects blocks, then makes them into a mesh a square.
class Blocks {
  constructor() {
    this.squares = new Map();
    this.c = new THREE.Color();
  }

  // A frame at (x, y, z) turned by yaw: box(w, h, d, colour, x, y, z, { tip, top, lit, under }).
  //   tip: leaned about its long axis; top: how much narrower the top is (1: a point); lit: glows at night
  at(x, y, z, yaw = 0) {
    const spot = `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`;
    const of = (small, lit) => { const key = spot + (small ? ' small' : '') + (lit ? ' lit' : ''); let q = this.squares.get(key); if (!q) this.squares.set(key, q = { p: [], t: [], c: [], i: [], small, lit }); return q; };
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    return (w, h, d, colour, bx, by, bz, { tip = 0, topX = 1, topZ = 1, lit = false, under = false } = {}) => {
      const o = of(Math.max(w, h, d) < 2.6, lit);
      this.c.setHex(colour);
      const [st, ct] = [Math.sin(tip), Math.cos(tip)];
      for (let f = 0; f < (under ? 6 : 5); f++) {
        const [nn, ...q] = FACES[f];
        const base = o.p.length / 3;
        for (const [ax, ay, az] of q) {
          const lx = (ax * w * (ay > 0 ? topX : 1)) / 2;
          const ly = (ay * h) / 2;
          const lz = (az * d * (ay > 0 ? topZ : 1)) / 2;
          const X = bx + lx;
          const Y = by + ly * ct - lz * st;
          const Z = bz + ly * st + lz * ct;
          o.p.push(x + X * c + Z * s, y + Y, z - X * s + Z * c);
          const ny = nn[1] + (nn[0] ? (1 - topX) * 0.7 : 0) + (nn[2] ? (1 - topZ) * 0.7 : 0);
          const N = [nn[0], ny * ct - nn[2] * st, ny * st + nn[2] * ct];
          const nx = N[0] * c + N[2] * s, nz = -N[0] * s + N[2] * c, l = Math.hypot(nx, N[1], nz) || 1, k = lit ? 1.1 : 0.66 + 0.44 * Math.max(0, (nx * 0.35 + N[1] * 0.83 + nz * 0.43) / l) + 0.06 * (N[1] / l);
          o.t.push(0, 0);
          o.c.push(this.c.r * k, this.c.g * k, this.c.b * k);
        }
        o.i.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }
    };
  }

  // hand every square to the world as a chunk that is only drawn when it is near
  build(mesh, reach, glow = 'plain') { for (const v of this.squares.values()) mesh(v.lit ? glow : 'plain', v, v.small ? Math.min(reach, 170) : reach); }
}

// ---- Things, drawn in a frame `b` (x along, z out) ----
const person = (b, x, y, z, k, sit = false) => {
  b(0.42, sit ? 0.6 : 0.62, 0.28, SHIRTS[Math.floor(hash(k, 1) * 8)], x, y + (sit ? 0.32 : 1.12), z);
  if (!sit) b(0.36, 0.82, 0.24, hash(k, 2) < 0.5 ? 0x2b3038 : 0x5a5348, x, y + 0.41, z);
  b(0.22, 0.24, 0.22, 0xc99a74, x, y + (sit ? 0.75 : 1.56), z);
};
const car = (b, x, z, k, along = false) => {
  const c = PAINTS[Math.floor(hash(k, 5) * PAINTS.length)];
  const s = (w, h, l, col, y, o, e) => (along ? b(l, h, w, col, x + o, y, z, e) : b(w, h, l, col, x, y, z + o, e));
  s(1.68, 0.5, 4.2, c, 0.55, 0);
  s(1.72, 0.3, 3.4, 0x141414, 0.2, 0);
  const van = hash(k, 6) < 0.16;
  if (van) {
    s(1.6, 0.95, 3.5, c, 1.25, -0.2);
    s(1.64, 0.42, 3.1, 0x1c2430, 1.32, -0.2);
  } else {
    s(1.52, 0.5, 2.3, 0x1c2430, 1.04, -0.2, along ? { topX: 0.68, topZ: 0.85 } : { topX: 0.85, topZ: 0.68 });
    s(1.24, 0.06, 1.5, c, 1.31, -0.2);
  }
};
const truck = (b, x, z, k) => {
  const c = [0xe8e6de, 0x2f5b9a, 0xb23428, 0x2d3238, 0xe8e6de][k % 5];
  b(2.4, 2.6, 7.4, c, x, 2.15, z - 0.6);
  b(2.42, 0.5, 7.42, [0xc23a2c, 0xe9e5d8, 0xe2b32f, 0xd96a24, 0x2f62a8][k % 5], x, 1.7, z - 0.6);
  b(2.3, 2, 1.7, 0xe9e7df, x, 1.6, z + 4.1);
  b(2.1, 0.75, 0.1, 0x1c2430, x, 2, z + 4.96);
  b(2.3, 0.5, 9, 0x17181a, x, 0.5, z);
};
const tent = (b, x, z, c, w = 3.4) => {
  for (const px of [-1, 1]) for (const pz of [-1, 1]) b(0.07, 2.4, 0.07, 0xc8c8c4, x + (px * w) / 2, 1.2, z + (pz * w) / 2);
  b(w + 0.3, 0.3, w + 0.3, c, x, 2.5, z, { under: true });
  b(w + 0.3, 0.8, w + 0.3, c, x, 3.05, z, { topX: 0.05, topZ: 0.05 });
};
const banner = (b, x, z, c, h = 3.4) => {
  b(0.06, h + 0.3, 0.06, 0x9a9da0, x, h / 2 + 0.15, z);
  b(0.62, h - 0.9, 0.04, c, x + 0.34, h / 2 + 0.6, z);
};
const vending = (b, x, z) => {
  [0xc23a2c, 0x2f62a8, 0xe9e7df].forEach((c, k) => {
    b(1, 1.85, 0.75, c, x + k * 1.08, 0.93, z);
    b(0.76, 0.8, 0.04, 0xf4f1dc, x + k * 1.08, 1.25, z - 0.39, { lit: true });
  });
};
const pole = (b, h = 9) => {
  b(0.26, h, 0.26, 0x8b8a84, 0, h / 2, 0);
  b(1.8, 0.12, 0.12, 0x6e6d68, 0, h - 0.7, 0);
  b(1.5, 0.12, 0.12, 0x6e6d68, 0, h - 1.4, 0);
  b(0.5, 0.8, 0.5, 0xa3a5a3, 0.35, h - 2.4, 0);
};
// A country house: white walls, dark timber, a deep tiled roof.
const house = (b, k) => {
  const [w, d] = [9 + hash(k, 3) * 5, 7 + hash(k, 4) * 2];
  const tiles = [0x3e444a, 0x4b5560, 0x5e4038, 0x39424e][k % 4];
  b(w, 4, d, k % 3 ? 0xd9d4c4 : 0xb9a688, 0, 1.6, 0);
  b(w + 1.6, 0.25, d + 1.6, tiles, 0, 3.1, 0, { under: true });
  b(w + 1.6, 1.8, d + 1.6, tiles, 0, 4.1, 0, { topX: 0.62, topZ: 0.1 });
  if (k % 2) {
    b(w * 0.6, 2.6, d * 0.75, 0xd9d4c4, 0, 4.9, 0);
    b(w * 0.6 + 1.4, 1.6, d * 0.75 + 1.4, tiles, 0, 6.9, 0, { topX: 0.6, topZ: 0.1, under: true });
    b(w * 0.4, 0.8, 0.06, 0xf0d9a0, 0, 5.1, -d * 0.375 - 0.03, { lit: true });
  }
  b(w * 0.5, 1.5, 0.06, 0xf0d9a0, -w * 0.12, 1.5, -d / 2 - 0.03, { lit: true });
  b(1.1, 2, 0.06, 0x4b3a2c, w * 0.32, 1, -d / 2 - 0.03);
};
// A tuning workshop: a tin shed, shutters half up, cars outside.
const workshop = (b, k) => {
  const w = 13 + hash(k, 8) * 6;
  const c = [0x9fb0b8, 0xc9c4b4, 0x7f8f7c, 0xb6bcc0, 0xb98f6a][k % 5];
  b(w, 5.4, 9, c, 0, 2.4, 5);
  b(w + 0.6, 1.3, 9.6, 0x6b7479, 0, 5.7, 5, { topZ: 0.15 });
  const n = Math.floor(w / 4.6);
  for (let q = 0; q < n; q++) {
    const x = (q - (n - 1) / 2) * 4.5;
    const open = hash(k, q + 20) < 0.6;
    b(3.7, 3, 0.08, open ? 0x23262a : 0x8a969c, x, 1.5, 0.48);
    if (open) b(2.6, 0.12, 0.06, 0xfff3d0, x, 2.7, 0.42, { lit: true });
  }
  b(w * 0.8, 1, 0.16, [0xc23a2c, 0xe2b32f, 0x2f62a8, 0xe9e5d8][k % 4], 0, 4.4, 0.42);
  b(w * 0.5, 0.36, 0.05, 0x23262a, 0, 4.4, 0.32);
  for (let q = 0; q < n + 1; q++) if (hash(k, q + 40) < 0.75) car(b, (q - n / 2) * 3.4, -4.4, k * 9 + q);
  for (let q = 0; q < 5; q++) b(0.62, 0.24, 0.62, 0x1b1b1d, w / 2 - 0.7, 0.12 + q * 0.24, -0.3);
};
const greenhouse = (b, L) => {
  b(L, 1.8, 6, 0xd9dfda, 0, 0.8, 0);
  b(L, 1.3, 6, 0xe6ebe6, 0, 2.35, 0, { topZ: 0.35 });
  for (let x = -L / 2; x <= L / 2 + 0.1; x += 3) b(0.12, 1.9, 6.1, 0x9aa39c, x, 0.8, 0);
};
const pylon = (b, h = 30) => {
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    b(0.35, h * 0.55, 0.35, 0x9aa1a6, x * 2.1, h * 0.27, z * 2.1);
    b(0.28, h * 0.5, 0.28, 0x9aa1a6, x * 0.9, h * 0.75, z * 0.9);
  }
  for (const y of [0.2, 0.4, 0.55]) b(4.6, 0.25, 4.6, 0x9aa1a6, 0, h * y, 0, { under: true });
  for (const y of [0.68, 0.81, 0.94]) b(11 - y * 3, 0.35, 0.8, 0x9aa1a6, 0, h * y, 0, { under: true, topX: 0.85 });
};

export { mod, hash, SHIRTS, PAINTS, FLAGS, Blocks, person, car, truck, tent, banner, vending, pole, house, workshop, greenhouse, pylon };
