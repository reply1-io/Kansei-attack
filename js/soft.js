// Rounded shading for shapes that were smoothed in the Car Builder. Gives every corner of every triangle the way the surface faces there:
// evened out between neighbors, unless they meet at a real angle. Big flat panels stay flat, so shine does not streak across them.
export function softNormals(P) { // P: loose triangles, nine numbers each
  const n = P.length / 9, N = new Float32Array(P.length), F = new Float32Array(n * 3), L = new Float32Array(n), big = new Uint8Array(n), at = new Map();
  for (let k = 0; k < n; k++) { const o = k * 9, u = [0, 1, 2].map((i) => P[o + 3 + i] - P[o + i]), v = [0, 1, 2].map((i) => P[o + 6 + i] - P[o + i]), m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...m) || 1e-12, long = Math.max(Math.hypot(...u), Math.hypot(...v), Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]), 1e-9);
    F.set(m, k * 3); L[k] = l; big[k] = l / long > (long > 0.3 ? 0.05 : 0.1) ? 1 : 0; for (let j = 0; j < 3; j++) { const q = Math.round(P[o + j * 3] * 1000) + ',' + Math.round(P[o + j * 3 + 1] * 1000) + ',' + Math.round(P[o + j * 3 + 2] * 1000); (at.get(q) || at.set(q, []).get(q)).push(k * 3 + j); } }
  for (const list of at.values()) for (const c of list) { const k = (c / 3) | 0, f = k * 3; let x = F[f], y = F[f + 1], z = F[f + 2]; if (!big[k]) { x = y = z = 0; for (const d of list) { const j = (d / 3) | 0, g = j * 3; if ((F[g] * F[f] + F[g + 1] * F[f + 1] + F[g + 2] * F[f + 2]) / L[j] / L[k] < 0.8) continue; x += F[g]; y += F[g + 1]; z += F[g + 2]; } } const l = Math.hypot(x, y, z) || 1; N[c * 3] = x / l; N[c * 3 + 1] = y / l; N[c * 3 + 2] = z / l; }
  return N;
}
