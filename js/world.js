// Builds the road, hillsides and trees from a Kansei road modeler file (road.json).
// Everything is cut into chunks, so a 10-mile road only draws the part near the car.
import { addRoadside, walls, WALL } from './roadside.js';
import { addCircuit, barriers } from './circuit.js';
import { addPlace } from './places.js';
import { gloss } from './shine.js';
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t, sm = (t) => t * t * (3 - 2 * t);
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// The same curve math as the road modeler, so the road matches what was drawn.
export function compute(r){
 const P=r.dots,n=P.length,out={S:[],dotS:[],L:0,issues:[]};if(n<2){out.dotS=P.map(()=>0);return out}
 const lp=r.loop&&n>2,segs=lp?n:n-1,at=i=>P[((i%n)+n)%n],D=[];
 for(let i=0;i<segs;i++){
  const p1=at(i),p2=at(i+1);let p0=lp||i>0?at(i-1):{x:2*p1.x-p2.x,z:2*p1.z-p2.z},p3=lp||i<n-2?at(i+2):{x:2*p2.x-p1.x,z:2*p2.z-p1.z};
  const k=(a,b)=>Math.max(1e-3,Math.sqrt(Math.hypot(a.x-b.x,a.z-b.z))),t1=k(p0,p1),t2=t1+k(p1,p2),t3=t2+k(p2,p3);
  const N=Math.max(8,Math.ceil(Math.hypot(p2.x-p1.x,p2.z-p1.z)));
  for(let j=0;j<N+(i===segs-1?1:0);j++){const t=lerp(t1,t2,j/N),q=c=>{const a1=(t1-t)/t1*p0[c]+t/t1*p1[c],a2=(t2-t)/(t2-t1)*p1[c]+(t-t1)/(t2-t1)*p2[c],a3=(t3-t)/(t3-t2)*p2[c]+(t-t2)/(t3-t2)*p3[c],b1=(t2-t)/t2*a1+t/t2*a2,b2=(t3-t)/(t3-t1)*a2+(t-t1)/(t3-t1)*a3;return(t2-t)/(t2-t1)*b1+(t-t1)/(t2-t1)*b2};D.push({x:q('x'),z:q('z'),u:i+j/N})}}
 let L=0;D[0].s=0;for(let i=1;i<D.length;i++){L+=Math.hypot(D[i].x-D[i-1].x,D[i].z-D[i-1].z);D[i].s=L}
 out.L=L;if(L<.5)return out;
 const ks=[];{let j=0;for(let i=0;i<=segs;i++){while(j<D.length-1&&D[j].u<i-1e-9)j++;ks.push(D[j].s)}}
 out.dotS=P.map((_,i)=>ks[i]);
 /* heights: monotone cubic, so the road never dips or humps between dots */
 const H=ks.map((_,i)=>at(i).h),dl=[],m=[];for(let i=0;i<segs;i++)dl.push((H[i+1]-H[i])/Math.max(.01,ks[i+1]-ks[i]));
 for(let i=0;i<=segs;i++){let a=i?dl[i-1]:lp?dl[segs-1]:dl[0],b=i<segs?dl[i]:lp?dl[0]:dl[segs-1];m.push(a*b<=0?0:2*a*b/(a+b))}
 const cnt=Math.max(2,Math.round(L/2)),st=L/cnt;let j=0;
 for(let i=0;i<=cnt;i++){const s=i*st;while(j<D.length-2&&D[j+1].s<s)j++;const a=D[j],b=D[j+1],t=clamp((s-a.s)/Math.max(1e-6,b.s-a.s),0,1),u=lerp(a.u,b.u,t),g=Math.min(segs-1,Math.floor(u+1e-9)),f=clamp(u-g,0,1),e=sm(f),A=at(g),B=at(g+1);
  const hh=Math.max(.01,ks[g+1]-ks[g]),q=clamp((s-ks[g])/hh,0,1),q2=q*q,q3=q2*q;
  out.S.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),s,u,y:(2*q3-3*q2+1)*H[g]+(q3-2*q2+q)*hh*m[g]+(-2*q3+3*q2)*H[g+1]+(q3-q2)*hh*m[g+1],w:lerp(A.w,B.w,e),b:lerp(A.b,B.b,e)*Math.PI/180,l:lerp(A.l,B.l,e),r:lerp(A.r,B.r,e),gl:A.gl,gr:A.gr})}
 const S=out.S,N=S.length;
 for(let i=0;i<N;i++){let a=S[i-1]||(lp?S[N-2]:S[i]),b=S[i+1]||(lp?S[1]:S[i]),x=b.x-a.x,z=b.z-a.z,q=Math.hypot(x,z)||1;S[i].tx=x/q;S[i].tz=z/q}
 for(let i=0;i<N;i++){const a=S[lp?(i-2+N-1)%(N-1):Math.max(0,i-2)],b=S[lp?(i+2)%(N-1):Math.min(N-1,i+2)],k=Math.atan2(a.tx*b.tz-a.tz*b.tx,a.tx*b.tx+a.tz*b.tz);S[i].k=k/(4*st)}
 const add=(type,s)=>{const p=out.issues.find(o=>o.type===type&&Math.abs(o.s-s.s)<40);if(!p)out.issues.push({type,x:s.x,z:s.z,s:s.s,dot:Math.min(n-1,Math.round(s.u)%n)})};
 for(let i=0;i<N;i++){const s=S[i];if(Math.abs(s.k)*(s.w/2+1)>1)add('tight',s);if(i&&Math.abs(s.y-S[i-1].y)/st>.2)add('steep',s)}
 for(let i=0;i<N;i+=3)for(let q=i+3;q<N;q+=3){const a=S[i],b=S[q],ds=b.s-a.s;if(Math.min(ds,lp?L-ds:ds)<40)continue;if(Math.hypot(a.x-b.x,a.z-b.z)<(a.w+b.w)/2+7){add('close',a);break}}
 return out}

// Small bumps in the pavement: felt by the suspension, too small to see.
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
function bump(s, o) {
  let y = 0.0035 * Math.sin(s * 1.7 + o) + 0.005 * Math.sin(s * 0.71 + o * 1.3) + 0.008 * Math.sin(s * 0.27);
  const c = Math.floor(s / 41); if (hash(c) < 0.4) { const d = (s - (c + 0.2 + 0.6 * hash(c + 0.5)) * 41) / 0.8; y += 0.02 * Math.exp(-d * d); }
  return y;
}

// A tint for each texture: red, green, blue. 1 is the texture as it was painted.
const LIGHT = { road: [1.2, 1.2, 1.21], shoulder: [1.22, 1.22, 1.2], ground: [1.3, 1.3, 1.26], rail: [1, 1, 1], tree: [1.3, 1.3, 1.24] }, SUN = [0.35, 0.83, 0.43];
// steep land shows rock. The edge between grass and rock follows the picture's own pixels
function rocky(m, rock) { m.userData.kind = 'land'; m.onBeforeCompile = (s) => { s.uniforms.rockMap = { value: rock }; s.vertexShader = 'attribute float rock;\nvarying float vRock;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vRock = rock;'); s.fragmentShader = 'uniform sampler2D rockMap;\nvarying float vRock;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
    if (vRock > 0.02) { vec2 at = vWarp.xy / vWarp.z * 0.8, gx = dFdx(at) * 128.0, gy = dFdy(at) * 128.0; float lod = floor(max(0.0, log2(max(min(length(gx), length(gy)), max(length(gx), length(gy)) / 2.6)) + 0.5)); float n = 128.0 / exp2(min(lod, 6.0)); vec3 k = textureLod(rockMap, (floor(at * n) + 0.5) / n, lod).rgb; if (vRock + (k.g - 0.34) * 1.3 > 0.5) diffuseColor.rgb = k * vColor * 1.08; }`); }; }
export async function buildWorld(T, road, tex, progress) {
  const C = compute(road), S = C.S, N = S.length, lp = road.loop && road.dots.length > 2, group = new T.Group(), chunks = [];
  const pause = () => new Promise((r) => setTimeout(r)), at = (s, o, dy) => [s.x - s.tz * o, s.y - clamp(o, -s.w / 2, s.w / 2) * Math.tan(s.b) + dy, s.z + s.tx * o]; // o: + is right
  // dark forest roads: patches of tree shade fall across the road, the ground and the car
  const pass = road.style === 'pass', race = road.style === 'circuit', vista = !!road.vista || race, look = road.look || '', wrap = (d) => (lp ? d - Math.round(d / C.L) * C.L : d), bit = (a, b) => hash(a * 157.31 + b * 311.7), patch = (x, z, d) => { x /= d; z /= d; const i = Math.floor(x), j = Math.floor(z), f = sm(x - i), g = sm(z - j); return lerp(lerp(bit(i, j), bit(i + 1, j), f), lerp(bit(i, j + 1), bit(i + 1, j + 1), f), g); };
  const shade = pass && look !== 'tenku' && look !== 'aoi' ? (x, z) => 0.76 + 0.24 * sm(clamp((patch(x, z, 26) * 0.7 + patch(x + 90, z, 7) * 0.3 - 0.4) / 0.16, 0, 1)) : () => 1;
  const mats = {}; for (const [k, o] of Object.entries({ road: {}, shoulder: {}, ground: {}, rail: { side: T.DoubleSide, alphaTest: 0.5 }, tree: { side: T.DoubleSide, alphaTest: 0.5 } })) mats[k] = new T.MeshBasicMaterial({ map: tex[k], vertexColors: true, color: new T.Color(...LIGHT[k]), ...o }); rocky(mats.ground, tex.rock);
  const wl = race ? barriers(S, C.L) : pass ? [[], []] : walls(S), off = pass ? 2.7 : WALL, top = pass ? 2.6 : 1.95, foot = pass ? 4 : 5, climb = pass ? 5 : 8, wo = (k, i) => (race ? wl[k][i].off : off); // wo: how far from the pavement the wall or barrier stands
  const bk = [-1, 1].map((sg) => S.map((s) => (pass ? clamp(((sg < 0 ? s.l : s.r) + 0.15) / 0.6, 0, 1) : 1))); // 1: a grass bank climbs here. 0: the land falls away and the view is open
  // a pass is a deep cut: grass banks climb from both edges. [meters out from the pavement, height]
  const BANK = [[0, 0], [1.3, -0.03], [2.9, 1.4], [5, 3.1], [10, 0]], bankY = (e, m, g, h = 1) => { const k = m / 10, u = e / k; for (let i = 1; i < 4; i++) if (u <= BANK[i][0]) { const a = BANK[i - 1], b = BANK[i]; return lerp(a[1], b[1], (u - a[0]) / (b[0] - a[0])) * k * h; } return lerp(BANK[3][1] * k * h, g, (u - 5) / 5); };
  const V = () => ({ p: [], t: [], c: [], i: [] });
  const mesh = (k, v, reach) => { if (!v.i.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(v.t, 2)); g.setAttribute('color', new T.Float32BufferAttribute(v.c, 3)); if (v.k) g.setAttribute('rock', new T.Float32BufferAttribute(v.k, 1)); g.setIndex(v.i); g.computeBoundingSphere(); const m = new T.Mesh(g, mats[k]); m.matrixAutoUpdate = false; m.visible = false; m.reach = reach || 1e9; group.add(m); chunks.push(m); return m; };

  // room beside the road before the inside of a tight corner folds over itself
  const lim = [-1, 1].map((sg) => S.map((_, i) => { let m = pass ? (road.bridge && S[i].s > road.bridge[0] * C.L + 6 && S[i].s < road.bridge[1] * C.L - 6 ? 1.2 : 10) : race ? 9.5 : 4; for (let j = Math.max(0, i - 4); j <= Math.min(N - 1, i + 4); j++) { const s = S[j]; if (s.k * sg > 1e-4) m = Math.min(m, Math.max(0.05, 1 / Math.abs(s.k) - s.w / 2 - 0.4)); } return m; }));
  const TILE = tex.tile;
  for (let c = 0; c < N - 1; c += 64) {
    const e = Math.min(N - 1, c + 64), strip = (k, cols, tl) => { const v = V(), M = cols(S[c], c).length; for (let i = c; i <= e; i++) cols(S[i], i).forEach(([o, dy, u, q]) => { const w = at(S[i], o, dy), k = q * shade(w[0], w[2]); v.p.push(...w); v.t.push(u, S[i].s / tl); v.c.push(k, k, k); }); for (let i = 0; i < e - c; i++) for (let j = 0; j < M - 1; j++) { const a = i * M + j, b = a + M; v.i.push(a, a + 1, b, b, a + 1, b + 1); } mesh(k, v); };
    strip('road', (s) => [-1, -0.5, 0, 0.5, 1].map((q) => [q * s.w / 2, (1 - Math.abs(q)) * 0.04, (q + 1) / 2, 1.04 - Math.abs(q) * 0.1]), TILE.road);
    if (pass) [-1, 1].forEach((sg, n) => strip('shoulder', (s, i) => { const k = lim[n][i] / 10, a = [0, 1, 2].map((q) => [(s.w / 2 + BANK[q][0] * k) * sg, BANK[q][1] * k * bk[n][i], [0, 0.4, 0.95][q], [1, 0.92, 0.8][q]]); return sg < 0 ? a.reverse() : a; }, TILE.shoulder));
    else if (!race) [-1, 1].forEach((sg, n) => strip('shoulder', (s, i) => { const m = lim[n][i], a = [[s.w / 2, 0, 0, 1], [s.w / 2 + Math.min(1.2, m * 0.4), -0.05, 0.25, 0.95], [s.w / 2 + m, -1.3, 0.9, 0.7]].map((q) => [q[0] * sg, q[1], q[2], q[3]]); return sg < 0 ? a.reverse() : a; }, TILE.shoulder));
    for (const [k, sg] of [['gl', -1], ['gr', 1]]) { const v = V(); for (let i = c; i < e; i++) { if (!S[i][k]) continue; const b = v.p.length / 3; for (const q of [S[i], S[i + 1]]) for (const h of [-0.1, 0.8]) { v.p.push(...at(q, (q.w / 2 + 0.9) * sg, h)); v.t.push(q.s / 4, h < 0 ? 0 : 1); v.c.push(1, 1, 1); } v.i.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); } mesh('rail', v); }
  }
  if (!lp) for (const s of [S[2], S[N - 3]]) { const v = V(); for (const o of [-1, 1]) for (const h of [-0.1, 0.85]) { v.p.push(...at(s, o * (s.w / 2 + 0.9), h)); v.t.push((o + 1), h < 0 ? 0 : 1); v.c.push(1, 1, 1); } v.i.push(0, 2, 1, 1, 2, 3); mesh('rail', v); }
  progress(0.15); await pause();

  // ---- hillsides: a 6 m grid, only near the road
  const cs = 6, far = race ? 190 : 110; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const s of S) { x0 = Math.min(x0, s.x); x1 = Math.max(x1, s.x); z0 = Math.min(z0, s.z); z1 = Math.max(z1, s.z); } x0 -= far; z0 -= far;
  const nx = Math.ceil((x1 + far - x0) / cs) + 1, nz = Math.ceil((z1 + far - z0) / cs) + 1, near = new Uint8Array(nx * nz), rad = Math.ceil(far / cs);
  for (let i = 0; i < N; i += 10) { const a = Math.round((S[i].x - x0) / cs), b = Math.round((S[i].z - z0) / cs); for (let j = -rad; j <= rad; j++) { const w = Math.floor(Math.sqrt(rad * rad - j * j)), zz = b + j; if (zz >= 0 && zz < nz) near.fill(1, zz * nx + Math.max(0, a - w), zz * nx + Math.min(nx - 1, a + w) + 1); } }
  const plain = S.reduce((a, q) => a + q.y, 0) / N - 0.35; // the level of the land round a race track
  const HB = 60, coarse = new Map(), key = (a, b) => a * 100003 + b; for (let i = 0; i < N; i += 3) { const k = key(Math.floor(S[i].x / HB), Math.floor(S[i].z / HB)); (coarse.get(k) || coarse.set(k, []).get(k)).push(i); }
  const span = road.bridge ? S.filter((s) => s.s > road.bridge[0] * C.L + 6 && s.s < road.bridge[1] * C.L - 6) : [], under = (x, z) => { let bd = 1e9; for (const s of span) bd = Math.min(bd, (s.x - x) ** 2 + (s.z - z) ** 2); return bd < 95 * 95 && nearestIsSpan(x, z) ? Math.sqrt(bd) : 0; }, nearestIsSpan = (x, z) => { let bd = 1e18, n = null; for (let i = 0; i < N; i += 3) { const d = (S[i].x - x) ** 2 + (S[i].z - z) ** 2; if (d < bd) { bd = d; n = S[i]; } } return n.s > road.bridge[0] * C.L && n.s < road.bridge[1] * C.L; }; // land under and beside a bridge drops into the water
  const shape = (x, z) => {
    if (race) { let bd = 1e18, n = S[0], W0 = 0, A = 0; const R2 = 3, ca = Math.floor(x / HB), cb = Math.floor(z / HB); for (let a = ca - R2; a <= ca + R2; a++) for (let b = cb - R2; b <= cb + R2; b++) { const l = coarse.get(key(a, b)); if (l) for (const i of l) { const q = S[i], d = (x - q.x) ** 2 + (z - q.z) ** 2, w = 1 / (d * d + 900); W0 += w; A += w * q.y; if (d < bd) { bd = d; n = q; } } } if (!W0) return [plain, 200]; const d = Math.sqrt(bd), e = d - n.w / 2, o = -(x - n.x) * n.tz + (z - n.z) * n.tx, y = lerp(A / W0 - 0.12, plain, sm(clamp((d - 40) / 90, 0, 1))); return [lerp(n.y - clamp(o, -n.w / 2, n.w / 2) * Math.tan(n.b) - 0.65, y, sm(clamp((e - 3) / 5, 0, 1))), e]; }
    if (road.bridge) { const r = under(x, z); if (r) return [road.water - 5, r]; }
    let W0 = 0, A = 0, bd = 1e18, bi = 0; const ca = Math.floor(x / HB), cb = Math.floor(z / HB);
    for (let a = ca - 2; a <= ca + 2; a++) for (let b = cb - 2; b <= cb + 2; b++) { const l = coarse.get(key(a, b)); if (l) for (const i of l) { const s = S[i], dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz; if (d2 < bd) { bd = d2; bi = i; } const d = Math.sqrt(d2), o = -dx * s.tz + dz * s.tx, sl = o < 0 ? s.l : s.r, e = Math.max(0, d - s.w / 2 - foot), side = Math.min(1, Math.abs(o) / (d + 0.01) * 1.6), wt = 1 / ((d2 + 4) * (d2 + 4) * Math.sqrt(d2 + 4)); A += wt * (s.y + sl * side * 30 * (1 - Math.exp(-e * 0.75 / 30))); W0 += wt; } }
    let n = S[bi]; bd = 1e18; for (let i = Math.max(0, bi - 3); i <= Math.min(N - 1, bi + 3); i++) { const s = S[i], d = (x - s.x) ** 2 + (z - s.z) ** 2; if (d < bd) { bd = d; n = s; } }
    const d = Math.sqrt(bd), o = -(x - n.x) * n.tz + (z - n.z) * n.tx, flat = n.y - clamp(o, -n.w / 2, n.w / 2) * Math.tan(n.b) - 0.65, e = d - n.w / 2 - foot, t = sm(clamp(e / climb, 0, 1)), wob = e > 6 ? (Math.sin(x * 0.09 + z * 0.05) + Math.sin(z * 0.13 - x * 0.04)) * Math.min(1.2, (e - 6) * 0.08) : 0;
    return [lerp(flat, W0 ? A / W0 : flat, t) + wob, e];
  };
  const hy = new Float32Array(nx * nz).fill(NaN), he = new Float32Array(nx * nz);
  for (let j = 0; j < nz; j++) { for (let i = 0; i < nx; i++) { const k = j * nx + i; if (near[k]) { const q = shape(x0 + i * cs, z0 + j * cs); hy[k] = q[0]; he[k] = q[1]; } } if (j % 24 === 0) { progress(0.15 + 0.6 * j / nz); await pause(); } }
  const grid = (x, z) => { const gx = (x - x0) / cs, gz = (z - z0) / cs, i = Math.floor(gx), j = Math.floor(gz); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return NaN; const fx = gx - i, fz = gz - j, k = j * nx + i, a = hy[k], r = hy[k + 1], d = hy[k + nx], q = hy[k + nx + 1]; return fx + fz < 1 ? a + fx * (r - a) + fz * (d - a) : q + (1 - fx) * (d - q) + (1 - fz) * (r - q); };
  // on open roads the trees keep back from the valley side, so there is something to look at. On a race track, everything that is built comes first
  const valley = (x, z) => { let bd = 1e18, n = 0; const ca = Math.floor(x / HB), cb = Math.floor(z / HB); for (let a = ca - 1; a <= ca + 1; a++) for (let b = cb - 1; b <= cb + 1; b++) { const l = coarse.get(key(a, b)); if (l) for (const i of l) { const d = (x - S[i].x) ** 2 + (z - S[i].z) ** 2; if (d < bd) { bd = d; n = i; } } } const s = S[n], o = -(x - s.x) * s.tz + (z - s.z) * s.tx, d = Math.sqrt(bd) - s.w / 2; return (o < 0 ? s.l : s.r) < 0 && d < (hash(n >> 5) < 0.1 ? 5 : 60); };
  const keep = [], taken = (x, z) => keep.some((q) => (q[0] - x) ** 2 + (q[1] - z) ** 2 < (q[2] + 3) ** 2);
  // trees, one of three kinds, two crossed cards each
  const rn = rng(4711), want = road.trees / 100, trees = new Map(), TB = 96, treeV = new Map(), ASP = [1.06, 0.98, 0.84], HT = [[6.5, 4], [8, 5], [10, 6]], leafy = new Uint8Array(nx * nz), tk = (x, z) => key(Math.floor(x / 8), Math.floor(z / 8));
  let built = null; if (race) built = addCircuit(T, { S, L: C.L, road, V, mesh, mats, group, wl, keep, plain, land: (x, z) => { const g = grid(x, z); return Number.isNaN(g) ? plain : g; }, height: (x, z) => height(x, z), solid: (x, z) => { const g = tk(x, z); (trees.get(g) || trees.set(g, []).get(g)).push(x, z); } });
  for (let k = 0; k < nx * nz; k++) {
    if (!near[k]) continue; const p = rn(), jx = rn(), jz = rn(), sz = rn(), an = rn() * 3; if (race ? he[k] < 24 || p > (Math.sin(k % nx * 0.13) + Math.sin(Math.floor(k / nx) * 0.17 + 1) > 0.75 ? 0.3 : 0.02) : he[k] < (pass ? 1.2 : 3) || he[k] > 75 || p > want * (pass ? 0.72 : 0.42)) continue; if (road.water !== undefined && hy[k] < road.water + 0.8) continue;
    const x = x0 + (k % nx) * cs + (jx - 0.5) * 3, z = z0 + Math.floor(k / nx) * cs + (jz - 0.5) * 3, y = hy[k] - 0.6; if (!race && vista && valley(x, z)) continue; if (race && taken(x, z)) continue; const kind = Math.floor(hash(k) * 3), h = HT[kind][0] + sz * HT[kind][1], w = h * ASP[kind] / 2, q = (0.78 + jx * 0.27) * (pass ? (vista ? 0.92 : 0.82) : 1), ck = key(Math.floor(x / TB), Math.floor(z / TB)), v = treeV.get(ck) || treeV.set(ck, V()).get(ck);
    for (let c = 0; c < 2; c++) { const a = an + c * 1.571, cx = Math.cos(a) * w, cz = Math.sin(a) * w, b = v.p.length / 3, u0 = (kind * 128 + 2) / 384, u1 = (kind * 128 + 126) / 384; v.p.push(x - cx, y, z - cz, x + cx, y, z + cz, x - cx, y + h, z - cz, x + cx, y + h, z + cz); v.t.push(u0, 0, u1, 0, u0, 1, u1, 1); for (const m of [0.72, 0.72, 1.12, 1.12]) v.c.push(q * m, q * m, q * m); v.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    leafy[k] = 1;
    if (he[k] < 45) { const g = tk(x, z); (trees.get(g) || trees.set(g, []).get(g)).push(x, z); }
  }
  for (const v of treeV.values()) mesh('tree', v);
  progress(0.85); await pause();
  const TC = 16; for (let tj = 0; tj < nz - 1; tj += TC) for (let ti = 0; ti < nx - 1; ti += TC) {
    const v = V(); v.k = []; const H = (i, j, y) => { const k = j * nx + i; return i >= 0 && j >= 0 && i < nx && j < nz && near[k] ? hy[k] : y; }, id = new Map(), vert = (i, j) => { const k = j * nx + i; let n = id.get(k); if (n === undefined) { id.set(k, n = v.p.length / 3); const x = x0 + i * cs, z = z0 + j * cs, y = hy[k], r = i < nx - 1 && near[k + 1] ? hy[k + 1] : y, d = j < nz - 1 && near[k + nx] ? hy[k + nx] : y, gx = (H(i + 1, j, y) - H(i - 1, j, y)) / (2 * cs), gz = (H(i, j + 1, y) - H(i, j - 1, y)) / (2 * cs), l = Math.hypot(gx, 1, gz), sun = (SUN[1] - gx * SUN[0] - gz * SUN[2]) / l, dip = (H(i + 2, j, y) + H(i - 2, j, y) + H(i, j + 2, y) + H(i, j - 2, y)) / 4 - y, q = (0.5 + 0.62 * Math.max(0, sun)) * clamp(1 - dip * 0.06, 0.7, 1.1) * (leafy[k] ? 0.76 : 1) * (0.88 + 0.24 * patch(x + 500, z + 200, 46)) * shade(x, z); /* the light, the hollows and the shade under trees are painted on */ v.k.push(race ? 0 : sm(clamp((Math.hypot(gx, gz) - 0.42) / 0.4, 0, 1)) * 0.95); v.p.push(x, y, z); v.t.push(x / TILE.ground, z / TILE.ground); v.c.push(q, q * 0.98, q * 0.94); } return n; };
    for (let j = tj; j < Math.min(nz - 1, tj + TC); j++) for (let i = ti; i < Math.min(nx - 1, ti + TC); i++) { const k = j * nx + i; if (near[k] && near[k + 1] && near[k + nx] && near[k + nx + 1]) { const a = vert(i, j), r = vert(i + 1, j), d = vert(i, j + 1), q = vert(i + 1, j + 1); v.i.push(a, d, r, r, d, q); } } mesh('ground', v);
  }

  if (pass) for (let c = 0; c < N - 1; c += 64) [-1, 1].forEach((sg, n) => { // the grass part of the banks, out to where they meet the hill
    const v = V(), e = Math.min(N - 1, c + 64); v.k = []; for (let i = c; i <= e; i++) { const s = S[i], k = lim[n][i] / 10, face = 0.62 + 0.5 * Math.max(0, SUN[1] * 0.78 + sg * 0.62 * (s.tz * SUN[0] - s.tx * SUN[2])); for (const q of [2, 3, 3.5, 4]) { const u = q === 3.5 ? 7.5 : BANK[q][0], o = sg * (s.w / 2 + u * k), p = at(s, o, 0), g = grid(p[0], p[2]), h = bk[n][i], b = q < 4 && q !== 3.5 ? s.y + BANK[q][1] * k * h : q === 4 ? g - 0.15 : (s.y + BANK[3][1] * k * h + g) / 2, y = Number.isNaN(g) ? b : Math.max(b, g - 0.15), w = (q === 2 ? 0.84 : 1) * lerp(1, face, bk[n][i]) * shade(p[0], p[2]); v.k.push(q === 4 ? 0 : bk[n][i] * clamp([0.62, 0.78, 0.42][q === 2 ? 0 : q === 3 ? 1 : 2] + (patch(p[0], p[2], 17) - 0.55) * 1.5, 0, 1)); v.p.push(p[0], y, p[2]); v.t.push(p[0] / TILE.ground, (p[2] + y) / TILE.ground); v.c.push(w, w * 0.98, w * 0.94); } }
    for (let i = 0; i < e - c; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; if (sg > 0) v.i.push(a, a + 1, b, b, a + 1, b + 1); else v.i.push(a, b, a + 1, b, b + 1, a + 1); } mesh('ground', v); });

  if (race) for (let c = 0; c < N - 1; c += 64) [-1, 1].forEach((sg, n) => { // mown grass from the edge of the track out to the land
    const v = V(), e = Math.min(N - 1, c + 64), Q = [0, 0.13, 0.5, 1]; for (let i = c; i <= e; i++) { const s = S[i], m = lim[n][i]; for (const q of Q) { const o = sg * (s.w / 2 + q * m), p = at(s, o, 0), g = grid(p[0], p[2]), y = lerp(p[1] - 0.02, Number.isNaN(g) ? p[1] : g + 0.03, sm(q)), k = 0.98 + 0.08 * Math.sin(s.s * 0.35); v.p.push(p[0], y, p[2]); v.t.push(p[0] / TILE.ground, p[2] / TILE.ground); v.c.push(k, k, k * 0.95); } }
    for (let i = 0; i < e - c; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 4; if (sg > 0) v.i.push(a, a + 1, b, b, a + 1, b + 1); else v.i.push(a, b, a + 1, b, b + 1, a + 1); } mesh('ground', v); });
  if (vista) farLand();
  if (road.water !== undefined) lake();
  // the country beyond: hills out to the horizon, so there is never an edge to the world
  function farLand() {
    const inLoop = (x, z) => { let w = false; for (let i = 0; i < N - 1; i += 4) { const a = S[i], b = S[Math.min(N - 1, i + 4)]; if ((a.z > z) !== (b.z > z) && x < (b.x - a.x) * (z - a.z) / (b.z - a.z) + a.x) w = !w; } return w; };
    const c0 = 48, pad = race ? 1500 : 1150, X0 = x0 - pad, Z0 = z0 - pad, w = Math.ceil((x1 - x0 + far + pad * 2) / c0) + 1, h = Math.ceil((z1 - z0 + far + pad * 2) / c0) + 1, Y = new Float32Array(w * h), D = new Float32Array(w * h), P = S.filter((_, i) => i % 9 === 0), wob = (x, z) => patch(x + 3000, z + 3000, 330) * 0.65 + patch(x + 900, z + 5000, 130) * 0.35;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = X0 + i * c0, z = Z0 + j * c0, k = j * w + i; let W0 = 0, A = 0, bd = 1e18, bn = P[0]; for (const s of P) { const dx = x - s.x, dz = z - s.z, d2 = dx * dx + dz * dz; if (d2 > bd * 9) continue; if (d2 < bd) { bd = d2; bn = s; } const d = Math.sqrt(d2), o = -dx * s.tz + dz * s.tx, sl = o < 0 ? s.l : s.r, wt = 1 / (d2 * d2 + 1e5); W0 += wt; A += wt * (s.y + sl * Math.min(1, Math.abs(o) / (d + 0.01) * 1.6) * 30 * (1 - Math.exp(-Math.max(0, d - s.w / 2 - foot) * 0.75 / 30))); }
      const d = Math.sqrt(bd), o = -(x - bn.x) * bn.tz + (z - bn.z) * bn.tx, sl = o < 0 ? bn.l : bn.r; D[k] = d; let y = A / W0;
      if (race) y = plain; else if (road.water !== undefined) { const out = inLoop(x, z) ? 0 : 1; if (out && sl < 0) y = road.water + 4; y += out * sm(clamp((d - 70) / 420, 0, 1)) * (50 + 170 * wob(x, z)); if (!out) y = Math.min(y, road.water - 6); }
      else y += sl < 0 ? -sm(clamp((d - 60) / 260, 0, 1)) * 95 + sm(clamp((d - 420) / 520, 0, 1)) * (40 + 260 * wob(x, z)) : sm(clamp((d - 80) / 420, 0, 1)) * (150 * wob(x, z) - 10);
      Y[k] = y - (d < far - c0 * 0.9 ? 9 : d < far ? 1.5 : 0); }
    const v = V(), sun = [0.35, 0.83, 0.43]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, x = X0 + i * c0, z = Z0 + j * c0, gx = (Y[j * w + Math.min(w - 1, i + 1)] - Y[j * w + Math.max(0, i - 1)]) / 96, gz = (Y[Math.min(h - 1, j + 1) * w + i] - Y[Math.max(0, j - 1) * w + i]) / 96, l = Math.hypot(gx, 1, gz), li = clamp(0.45 + 0.75 * (-gx * sun[0] + sun[1] - gz * sun[2]) / l, 0.4, 1.2) * (0.86 + 0.28 * bit(i, j)); let c = [1.02, 1.02, 1.02]; if (race) { const f = bit(Math.floor((x * 0.93 + z * 0.36) / 104), Math.floor((-x * 0.36 + z * 0.93) / 150)); c = [[0.33, 0.35, 0.21], [0.25, 0.31, 0.18], [0.34, 0.32, 0.23], [0.22, 0.28, 0.17]][Math.floor(f * 4)]; } v.p.push(x, Y[k], z); v.t.push(x / 88, z / 88); v.c.push(c[0] * li, c[1] * li, c[2] * li); if (i < w - 1 && j < h - 1) v.i.push(k, k + w, k + 1, k + 1, k + w, k + w + 1); }
    mats.far = new T.MeshBasicMaterial(race ? { vertexColors: true } : { map: tex.canopy, vertexColors: true }); const m = mesh('far', v); m.always = true;
    // dark tree shapes scattered over those hills
    const tv = new Map(); let n = 0; for (let q = 0; q < 26000 && n < (race ? 500 : 3400); q++) { const x = X0 + hash(q + 0.1) * (w - 1) * c0, z = Z0 + hash(q + 0.7) * (h - 1) * c0, i = Math.floor((x - X0) / c0), j = Math.floor((z - Z0) / c0), k = j * w + i; if (D[k] < far + 25 || D[k + 1] < far + 25 || D[k + w] < far + 25 || D[k] > (race ? 700 : 620) || i > w - 3 || j > h - 3) continue; const fx = (x - X0) / c0 - i, fz = (z - Z0) / c0 - j, y = fx + fz < 1 ? Y[k] + fx * (Y[k + 1] - Y[k]) + fz * (Y[k + w] - Y[k]) : Y[k + w + 1] + (1 - fx) * (Y[k + w] - Y[k + w + 1]) + (1 - fz) * (Y[k + 1] - Y[k + w + 1]); if (road.water !== undefined && y < road.water + 1) continue; n++; const kind = Math.floor(hash(q + 0.3) * 3), H = HT[kind][0] + hash(q + 0.9) * HT[kind][1] + 3, W2 = H * ASP[kind] / 2, a = hash(q + 0.5) * 3, ck = key(Math.floor(x / 300), Math.floor(z / 300)), v = tv.get(ck) || tv.set(ck, V()).get(ck); for (let e = 0; e < 2; e++) { const cx = Math.cos(a + e * 1.571) * W2, cz = Math.sin(a + e * 1.571) * W2, b = v.p.length / 3, u0 = (kind * 128 + 2) / 384, u1 = (kind * 128 + 126) / 384; v.p.push(x - cx, y - 1.5, z - cz, x + cx, y - 1.5, z + cz, x - cx, y + H, z - cz, x + cx, y + H, z + cz); v.t.push(u0, 0, u1, 0, u0, 1, u1, 1); for (const g of [0.66, 0.66, 0.98, 0.98]) v.c.push(g, g, g); v.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } }
    for (const v of tv.values()) mesh('tree', v, 760);
    if (race) { // the two tops of Mt. Tsukuba, far off to the east
      const q = V(), cx = (x0 + x1) / 2 + 1250, cz = (z0 + z1) / 2 - 420, top = (u) => 118 * Math.max(0, 1 - Math.abs(u + 55) / 330) ** 1.35 + 112 * Math.max(0, 1 - Math.abs(u - 75) / 340) ** 1.35 + 34 * Math.max(0, 1 - Math.abs(u) / 620); for (let i = 0; i <= 44; i++) { const u = -640 + i * 29, y = plain + Math.min(135, top(u)) + 3 * Math.sin(i * 1.7); for (const [yy, d] of [[plain - 4, -40], [y, 0]]) { q.p.push(cx + d, yy, cz + u); q.t.push(0, 0); const k = 0.94 + 0.05 * Math.sin(i * 2.3); q.c.push(...(yy < y ? [0.52 * k, 0.62 * k, 0.66 * k] : [0.38 * k, 0.49 * k, 0.6 * k])); } if (i < 44) { const b = i * 2; q.i.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } } mats.haze = new T.MeshBasicMaterial({ vertexColors: true, fog: false, side: T.DoubleSide }); mesh('haze', q).always = true; }
  }
  // flat water with a little glitter that drifts
  function lake() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), rr = rng(8); g.fillStyle = '#3c6474'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 230; i++) { g.fillStyle = ['#466f7e', '#335866', '#5a8391', '#37606e', '#a3bfc7'][Math.floor(rr() * 4.25)]; g.fillRect(Math.floor(rr() * 64), Math.floor(rr() * 64), 2 + Math.floor(rr() * 7), 1); } const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.NearestFilter; t.minFilter = T.LinearMipmapLinearFilter; mats.water = new T.MeshBasicMaterial({ map: t, vertexColors: true }); mats.water.userData.straight = true; gloss(mats.water, { normal: 'vec3(0.0, 1.0, 0.0)', bend: 'fN = normalize(fN + vec3(diffuseColor.r - 0.25, 0.0, diffuseColor.g - 0.55) * 1.1);', power: 'smoothstep(0.42, 0.62, diffuseColor.g) * 0.9' });
    const v = V(), n = 26, X = x0 - 60, Z = z0 - 60, w = x1 - x0 + 230, h = z1 - z0 + 230; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { v.p.push(X + w * i / n, road.water, Z + h * j / n); v.t.push(X / 11 + w * i / n / 11, Z / 11 + h * j / n / 11); v.c.push(1, 1, 1); if (i < n && j < n) { const k = j * (n + 1) + i; v.i.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2); } } mesh('water', v).always = true;
  }

  // ---- what is under a point: used by the physics hundreds of times a second
  const FB = pass && !vista && !look ? 10 : 20, rough = race ? 0.4 : look === 'tenku' ? 0.7 : 1, fine = new Map(); for (let i = 0; i < N; i++) { const k = key(Math.floor(S[i].x / FB), Math.floor(S[i].z / FB)); (fine.get(k) || fine.set(k, []).get(k)).push(i); }
  const out = { i: 0, t: 0, o: 0, s: 0, y: 0, b: 0, w: 0 };
  function nearest(x, z) {
    let bd = 1e9, bi = -1; const ca = Math.floor(x / FB), cb = Math.floor(z / FB); for (let a = ca - 1; a <= ca + 1; a++) for (let b = cb - 1; b <= cb + 1; b++) { const l = fine.get(key(a, b)); if (l) for (const i of l) { const dx = x - S[i].x, dz = z - S[i].z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bi = i; } } }
    if (bi < 0) return null; let best = 1e9; const seam = lp && (bi === 0 || bi === N - 1); // the start and the end of a lap are the same place
    for (let q = 0; q < 2; q++) { const i = seam ? (q ? 0 : N - 2) : bi - 1 + q; if (i < 0 || i > N - 2) continue; const a = S[i], b = S[i + 1], dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1), px = x - a.x - dx * t, pz = z - a.z - dz * t, d = px * px + pz * pz; if (d < best) { best = d; const l = Math.sqrt(l2) || 1; out.i = i; out.t = t; out.o = Math.sign((-px * dz + pz * dx)) * Math.sqrt(d); out.s = lerp(a.s, b.s, t); out.y = lerp(a.y, b.y, t); out.b = lerp(a.b, b.b, t); out.w = lerp(a.w, b.w, t); } }
    return out;
  }
  let surf = 0;
  function height(x, z) {
    const r = nearest(x, z); if (r) { const hw = r.w / 2, a = Math.abs(r.o); if (a <= hw) { surf = 0; return r.y - r.o * Math.tan(r.b) + 0.04 * (1 - a / hw) + bump(r.s, r.o) * rough; }
      const e = a - hw, m = lim[r.o < 0 ? 0 : 1][r.i]; if (race) { const g = grid(x, z), y0 = r.y - Math.sign(r.o) * hw * Math.tan(r.b), y = e < m ? lerp(y0 - 0.02, Number.isNaN(g) ? y0 : g + 0.03, sm(e / m)) : Number.isNaN(g) ? plain : g, f = built.under(r, e); surf = f.surf; return y + f.up; }
      if (pass && e < m) { const g = grid(x, z), y = Math.max(r.y + bankY(e, m, Number.isNaN(g) ? 0 : g - r.y, bk[r.o < 0 ? 0 : 1][r.i]), Number.isNaN(g) ? -1e9 : g - 0.15); surf = e < m * 0.2 ? 1 : 2; return y; } if (e < m) { const m1 = Math.min(1.2, m * 0.4), y = r.y - Math.sign(r.o) * hw * Math.tan(r.b) + (e < m1 ? -0.05 * e / m1 : lerp(-0.05, -1.3, (e - m1) / (m - m1))), g = grid(x, z); if (!(g > y)) { surf = 1; return y; } surf = 2; return g; } }
    surf = 2; const g = grid(x, z); return Number.isNaN(g) ? (race ? plain : -1e4) : g;
  }
  const E = 0.2;
  function ground(x, z) { const y = height(x, z), sf = surf, a = height(x + E, z), b = height(x, z + E); let nx = clamp((y - a) / E, -1.5, 1.5), nz = clamp((y - b) / E, -1.5, 1.5); const l = Math.hypot(nx, 1, nz); return { y, n: [nx / l, 1 / l, nz / l], surf: sf }; }

  // guardrails, trees and the car's own body touching the ground
  const CORN = [[0.8, 1.95], [-0.8, 1.95], [0.8, -2.25], [-0.8, -2.25]];
  function contact(car, push) {
    const R = car.R, p = car.p, v = car.v, w = car.w; let hit = 0;
    const touch = (rx, ry, rz, nx, ny, nz, pen, k, c, mu) => { const vx = v[0] + w[1] * rz - w[2] * ry, vy = v[1] + w[2] * rx - w[0] * rz, vz = v[2] + w[0] * ry - w[1] * rx, vn = vx * nx + vy * ny + vz * nz, f = Math.max(0, Math.min(pen, 0.5) * k - vn * c); let tx = vx - vn * nx, ty = vy - vn * ny, tz = vz - vn * nz; const l = Math.hypot(tx, ty, tz), q = f * mu * Math.min(1, l) / (l || 1); push(rx, ry, rz, nx * f - tx * q, ny * f - ty * q, nz * f - tz * q); if (-vn > hit) hit = -vn; };
    for (const [bx, bz] of CORN) {
      const rx = R[0] * bx + R[6] * bz, ry = R[1] * bx + R[7] * bz, rz = R[2] * bx + R[8] * bz, r = nearest(p[0] + rx, p[2] + rz);
      if (r) { const s = S[r.i], sg = Math.sign(r.o), pen = Math.abs(r.o) - r.w / 2 - 0.85; if (pen > 0 && pen < 2.2 && (sg < 0 ? s.gl : s.gr)) touch(rx, -0.1, rz, s.tz * sg, 0, -s.tx * sg, pen, 110000, 7000, 0.25); const wk = sg < 0 ? 0 : 1, wp = Math.abs(r.o) - r.w / 2 - (wl[wk][r.i] ? wo(wk, r.i) : off) + 0.05; if (wp > 0 && wp < 2 && wl[wk][r.i]) touch(rx, -0.1, rz, s.tz * sg, 0, -s.tx * sg, wp, 110000, 7000, 0.25); if (!lp) { const a = 4 - r.s, b = r.s - C.L + 4; if (a > 0) touch(rx, -0.1, rz, s.tx, 0, s.tz, a, 110000, 7000, 0.25); if (b > 0) touch(rx, -0.1, rz, -s.tx, 0, -s.tz, b, 110000, 7000, 0.25); } }
      for (const by of [-0.28, 0.75]) { const kx = by > 0 ? 0.75 : 1, kz = by > 0 ? 0.35 : 1, ax = R[0] * bx * kx + R[3] * by + R[6] * bz * kz, ay = R[1] * bx * kx + R[4] * by + R[7] * bz * kz, az = R[2] * bx * kx + R[5] * by + R[8] * bz * kz, g = height(p[0] + ax, p[2] + az) - p[1] - ay; if (g > 0) touch(ax, ay, az, 0, 1, 0, g, 70000, 3000, 0.5); }
    }
    for (const bz of [1.25, 0, -1.4]) { const rx = R[6] * bz, rz = R[8] * bz, x = p[0] + rx, z = p[2] + rz; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const l = trees.get(tk(x + a * 8, z + b * 8)); if (l) for (let i = 0; i < l.length; i += 2) { const dx = x - l[i], dz = z - l[i + 1], d = Math.hypot(dx, dz); if (d < 1.1 && d > 0.01) touch(rx, 0, rz, dx / d, 0, dz / d, 1.1 - d, 150000, 6000, 0.3); } } }
    if (hit > 1) car.hit = Math.max(car.hit, hit);
  }
  const people = [], crowd = (x, z) => { let m = 1e9; for (let i = 0; i < people.length; i += 2) m = Math.min(m, (x - people[i]) ** 2 + (z - people[i + 1]) ** 2); return Math.sqrt(m); }; // meters to the nearest person watching
  if (!race) addRoadside(T, { look, loop: lp, bk, off, top, people, pass, tex, shade, S, at, V, mesh, mats, wl, height, solid: (x, z) => { const g = tk(x, z); (trees.get(g) || trees.set(g, []).get(g)).push(x, z); } });
  if (look) built = addPlace(T, { look, S, L: C.L, road, V, mesh, mats, group, height, nearest, at, people, loop: lp, solid: (x, z) => { const g = tk(x, z); (trees.get(g) || trees.set(g, []).get(g)).push(x, z); } });
  // can a camera at a see the point b? Hills and tree trunks get in the way
  const behind = (x, z) => { const r = nearest(x, z); if (!r || !wl[r.o < 0 ? 0 : 1][r.i]) return -1e9; const e = Math.abs(r.o) - r.w / 2 - wo(r.o < 0 ? 0 : 1, r.i), top = race ? 1.1 : pass ? 2.6 : 1.95; return e > -0.25 && e < 5.5 ? S[r.i].y + top + Math.max(0, e) * 0.25 : -1e9; }; // how high the wall and its bank stand here
  const blocked = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(d / 1.3)); for (let i = 0; i < n; i++) { const t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], t), g = height(x, z); if (g > y || (y < behind(x, z))) return true; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const l = trees.get(tk(x + p * 8, z + q * 8)); if (l) for (let k = 0; k < l.length; k += 2) if ((x - l[k]) ** 2 + (z - l[k + 1]) ** 2 < (i ? 2.2 : 9) && y < g + 13) return true; } } return false; };
  const spawn = (s, way = 1) => { // way -1: the other lane, pointed back up the road
     const i = lp ? ((Math.round(s / C.L * (N - 1)) % (N - 1)) + N - 1) % (N - 1) : clamp(Math.round(s / C.L * (N - 1)), 4, N - 6), q = S[i], x = q.x - q.tz * q.w * 0.22 * way, z = q.z + q.tx * q.w * 0.22 * way; return { x, z, y: height(x, z), yaw: Math.atan2(q.tx * way, q.tz * way), s: q.s }; };
  const show = (x, z, d) => { for (const m of chunks) { const b = m.geometry.boundingSphere, r = Math.min(d, m.reach) + b.radius; m.visible = m.always || (b.center.x - x) ** 2 + (b.center.z - z) ** 2 < r * r; } };
  const dispose = () => { group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); for (const k in mats) { if (['card', 'boards', 'fence', 'rubber', 'water'].includes(k) || (k === 'wall' && !pass)) mats[k].map.dispose(); mats[k].dispose(); } };
  for (const k of ['tree', 'lean', 'card']) if (mats[k]) mats[k].userData.straight = true; // flat cards jitter but do not bend: up close they would tear apart
  progress(1); return { far: race ? 1500 : vista ? 1150 : pass ? 460 : 620, reach: race ? 520 : vista ? 560 : pass ? 460 : 620, fog: race ? 150 : vista ? 130 : 90, loop: lp, race, water: road.water, wrap, tick: (t, dt) => { if (mats.water) mats.water.map.offset.set(t * 0.006, t * 0.004); if (built && built.tick) built.tick(t, dt); },  behind, group, shade, dispose, C, S, nearest, height, ground, contact, spawn, show, blocked, crowd, length: C.L,
    // does the sun reach this spot? 1 yes, 0 no: checks painted shade patches, trees and hills on the way up to the sun
    sunny(x, y, z) { const patch = clamp((shade(x, z) - 0.76) / 0.2, 0, 1); if (patch < 0.02) return 0; for (let d = 1.2; d < 60; d += d < 11 ? 1.6 : 8) { const X = x + d * 0.631, Z = z + d * 0.776, Y = y + d * 1.497, g = height(X, Z); if (g > Y) return 0; if (d > 11) continue; for (let p = -1; p < 2; p++) for (let q = -1; q < 2; q++) { const l = trees.get(tk(X + p * 8, Z + q * 8)); if (l) for (let i = 0; i < l.length; i += 2) if (Math.hypot(X - l[i], Z - l[i + 1]) < 2.7 * Math.min(1, (g + 13 - Y) / 9)) return 0; } } return patch; } };
}
