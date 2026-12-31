// Rounded shading for shapes that were smoothed in the Car Builder. Gives every corner of every triangle the way the surface faces there:
// evened out between neighbors, unless they meet at a real angle. Big flat panels stay flat, so shine does not streak across them.
export function softNormals(P) { // P: loose triangles, nine numbers each
  const n = P.length / 9, N = new Float32Array(P.length), F = new Float32Array(n * 3), L = new Float32Array(n), big = new Uint8Array(n), at = new Map();
  for (let k = 0; k < n; k++) { const o = k * 9, u = [0, 1, 2].map((i) => P[o + 3 + i] - P[o + i]), v = [0, 1, 2].map((i) => P[o + 6 + i] - P[o + i]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1e-12, long = Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), 1e-9);
    F.set(m, k * 3); L[k] = l; big[k] = l / long > (long > 0.3 ? 0.05 : 0.1) ? 1 : 0; for (let j = 0; j < 3; j++) { const q = Math.round(P[o + j * 3] * 1000) + ',' + Math.round(P[o + j * 3 + 1] * 1000) + ',' + Math.round(P[o + j * 3 + 2] * 1000); (at.get(q) || at.set(q, []).get(q)).push(k * 3 + j); } }
  for (const list of at.values()) for (const c of list) { const k = (c / 3) | 0, f = k * 3; let x = F[f], y = F[f + 1], z = F[f + 2]; if (!big[k]) { x = y = z = 0; for (const d of list) { const j = (d / 3) | 0, g = j * 3; if ((F[g] * F[f] + F[g + 1] * F[f + 1] + F[g + 2] * F[f + 2]) / L[j] / L[k] < 0.8) continue; x += F[g]; y += F[g + 1]; z += F[g + 2]; } } const l = Math.hypot(x, y, z) || 1; N[c * 3] = x / l; N[c * 3 + 1] = y / l; N[c * 3 + 2] = z / l; }
  return N;
}
// For the reflections only: the same, but evened out over a hand's width, so tiny triangles do not each catch the light on their own.
export function calmNormals(P, N, reach = 0.055) {
  const D = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], cells = new Map(), out = N.slice(), n = P.length / 9, key = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, c = (v) => Math.round(v / reach);
  for (let k = 0; k < n; k++) {
    const o = k * 9, u = [0, 1, 2].map((i) => P[o + 3 + i] - P[o + i]), v = [0, 1, 2].map((i) => P[o + 6 + i] - P[o + i]);
    const m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], a = Math.hypot(...m); if (a < 1e-9) continue;
    let b = 0, best = -2; D.forEach((d, i) => { const q = (d[0] * m[0] + d[1] * m[1] + d[2] * m[2]) / a; if (q > best) { best = q; b = i; } });
    const w = Math.min(1, 0.003 / a) / 3;
    for (let j = 0; j < 3; j++) { const id = key(c(P[o + j * 3]), c(P[o + j * 3 + 1]), c(P[o + j * 3 + 2])); let e = cells.get(id); if (!e) cells.set(id, e = new Float32Array(18)); for (let i = 0; i < 3; i++) e[b * 3 + i] += m[i] * w; }
  }
  for (let i = 0; i < P.length; i += 3) {
    const X = c(P[i]), Y = c(P[i + 1]), Z = c(P[i + 2]); let x = 0, y = 0, z = 0;
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) {
      const e = cells.get(key(X + a, Y + b, Z + d)); if (!e) continue;
      for (let q = 0; q < 18; q += 3) { const l = Math.hypot(e[q], e[q + 1], e[q + 2]); if (!l || (e[q] * N[i] + e[q + 1] * N[i + 1] + e[q + 2] * N[i + 2]) / l < 0.55) continue; x += e[q]; y += e[q + 1]; z += e[q + 2]; }
    }
    const l = Math.hypot(x, y, z); if (l > 1e-9) { out[i] = x / l; out[i + 1] = y / l; out[i + 2] = z / l; }
  }
  return out;
}
