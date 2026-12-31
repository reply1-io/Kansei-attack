// The ghost: a see-through car that drives your fastest recorded run on this road, on the same clock as you.
// Looks and timing only. You cannot hit it, and it never touches the handling.
const RATE = 10, NEAR = 2.2, CLEAR = 7, SEE = 0.68; // moments kept per second; meters away where it is nearly gone, and where it is fully there; how solid it is
const SCALE = [1000, 10, 100, 100, 100, 1000, 1000, 1000, 1000], W = SCALE.length; // time, meters along the road, place, and which way it points
const key = (road) => 'kansei-ghost-' + road, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// kept as whole-number steps from one moment to the next, so a run is small enough to save
const pack = (t, rows) => { const d = []; let was = new Array(W).fill(0); for (const r of rows) { const q = r.map((v, i) => Math.round(v * SCALE[i])); for (let i = 0; i < W; i++) d.push(q[i] - was[i]); was = q; } return { v: 1, t, d }; };
const unpack = (o) => { if (!o || o.v !== 1 || !Number.isFinite(o.t) || !Array.isArray(o.d) || o.d.length < W * 4 || o.d.length % W) return null; const rows = [], at = new Array(W).fill(0); for (let i = 0; i < o.d.length; i += W) { for (let j = 0; j < W; j++) at[j] += o.d[i + j]; const r = at.map((v, j) => v / SCALE[j]); if (!r.every(Number.isFinite)) return null; rows.push(r); } return { t: o.t, rows }; };

export function makeGhost(T, view, E30) {
  const car = new T.Group(), hide = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide }), glass = new T.MeshBasicMaterial({ vertexColors: true, color: '#a8e6ff', transparent: true, opacity: SEE, depthWrite: false, depthFunc: T.LessEqualDepth, side: T.DoubleSide }), dark = new T.MeshBasicMaterial({ color: '#2f6f9a', transparent: true, opacity: SEE, depthWrite: false, side: T.DoubleSide });
  for (const m of [hide, glass, dark]) m.userData.old = true; // no jitter: its two layers have to line up exactly
  // two layers of the same body: the first only fills in depth, so you see one clean shell and not the insides
  view.body.updateMatrixWorld(true); const back = view.body.matrixWorld.clone().invert(), parts = []; view.body.traverse((o) => { if (o.isMesh && o.geometry.attributes.color) parts.push(o); });
  for (const o of parts) { const at = back.clone().multiply(o.matrixWorld); for (const [m, n] of [[hide, 5], [glass, 6]]) { const q = new T.Mesh(o.geometry, m); q.matrixAutoUpdate = false; q.matrix.copy(at); q.renderOrder = n; q.frustumCulled = false; car.add(q); } }
  const tire = new T.CylinderGeometry(0.3, 0.3, 0.19, 14); tire.rotateZ(Math.PI / 2); for (const [x, z] of [[E30.trackF / 2, E30.front], [-E30.trackF / 2, E30.front], [E30.trackR / 2, E30.rear], [-E30.trackR / 2, E30.rear]]) { const q = new T.Mesh(tire, dark); q.position.set(x, -0.2, z); q.renderOrder = 6; car.add(q); }
  car.visible = false;

  let road = '', best = null, rec = [], last = 0, k = 0, j = 0, db = null; const qa = new T.Quaternion(), qb = new T.Quaternion();
  const read = (id) => { try { return unpack(JSON.parse(localStorage.getItem(key(id)))); } catch (e) { return null; } };
  const cloud = async (id) => { if (!db) return; try { const q = await db.doc('saves/ghost-' + id).get(), g = q.exists ? unpack(q.data()) : null; if (id !== road) return; if (g && (!best || g.t < best.t)) { best = g; k = j = 0; try { localStorage.setItem(key(id), JSON.stringify(pack(g.t, g.rows))); } catch (e) {} } else if (best && (!g || best.t < g.t)) await db.doc('saves/ghost-' + id).set(pack(best.t, best.rows)); } catch (e) {} };
  const pose = (t) => { const R = best.rows, n = R.length - 1; while (k > 0 && R[k][0] > t) k--; while (k < n - 1 && R[k + 1][0] <= t) k++; const A = R[k], B = R[k + 1], far = Math.hypot(B[2] - A[2], B[4] - A[4]) > 14, f = far ? 0 : clamp((t - A[0]) / Math.max(1e-3, B[0] - A[0]), 0, 1); car.position.set(A[2] + (B[2] - A[2]) * f, A[3] + (B[3] - A[3]) * f, A[4] + (B[4] - A[4]) * f); car.quaternion.copy(qa.set(A[5], A[6], A[7], A[8]).normalize().slerp(qb.set(B[5], B[6], B[7], B[8]).normalize(), f)); };
  return {
    car, get best() { return best; }, get moments() { return rec.length; },
    open(id) { road = id; best = read(id); rec = []; last = 0; k = j = 0; car.visible = false; cloud(id); },
    online(d) { db = d; if (road) cloud(road); },
    // called every frame of a drive: writes this run down
    note(run, s, c, q) { if (!run.on) { rec = []; last = 0; return; } if (run.t < last) { rec = []; j = k = 0; } last = run.t; if (rec.length < RATE * 600 && (!rec.length || run.t - rec[rec.length - 1][0] >= 1 / RATE - 0.004)) rec.push([run.t, s, ...c.p, q.x, q.y, q.z, q.w]); },
    // a run that counted. The ghost only changes if this one was faster. true: this run is the new ghost
    done(t, s, c, q) { if (rec.length < 20 || (best && t >= best.t)) return false; const rows = rec.slice(); if (t > rows[rows.length - 1][0] + 0.02) rows.push([t, s, ...c.p, q.x, q.y, q.z, q.w]); const o = pack(t, rows); best = unpack(o); k = j = 0; try { localStorage.setItem(key(road), JSON.stringify(o)); } catch (e) {} if (db) db.doc('saves/ghost-' + road).set(o).catch(() => {}); return true; },
    show(on, run, waiting, p) { car.visible = !!(on && best && ((run.on && run.t <= best.t) || waiting)); if (!car.visible) return; pose(run.on ? run.t : 0); const d = Math.hypot(car.position.x - p[0], car.position.z - p[2]); glass.opacity = dark.opacity = SEE * (0.12 + 0.88 * clamp((d - NEAR) / (CLEAR - NEAR), 0, 1)); },
    // seconds behind the ghost at this same place on the road. Below zero: you are ahead
    gap(run, s) { if (!best || !run.on || run.t < 1) return null; const R = best.rows, n = R.length - 1; while (j > 0 && R[j][1] > s) j--; while (j < n - 1 && R[j + 1][1] <= s) j++; const A = R[j], B = R[j + 1], d = B[1] - A[1]; return run.t - (A[0] + (d > 0.01 ? clamp((s - A[1]) / d, 0, 1) : 0) * (B[0] - A[0])); },
  };
}
