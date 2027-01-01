// The player's own livery: lists of vinyls for each side of the car, and the two sheets they are painted on (one for the paint, one for the windows).
// A livery is { L, R, T, F, B }: left, right, top, front, back. Each is a list of vinyls, bottom one first. Nothing in a list is ever changed in place: a new list means "repaint this side".
// One vinyl: s (which shape) or t (words) and f (font); x, y: meters from the middle of that side, as you look at it; w, h: size in meters; r: turn in degrees; k: slant in degrees;
// c: color; o: how solid, 0 to 1; m: 1 cuts a hole in what is under it; d: 1 sticks to the windows instead of the paint; p: 1 is flipped; g: group number
import { ALL, FONTS, stamp, ready } from './vinyls.js';
export const SIDES = { L: 'Left side', R: 'Right side', T: 'Top', F: 'Front', B: 'Back' }, MOST = 100;
const S = 150, W = 900, H = 1458, AT = { L: [0, 0, 6, 2.4], R: [0, 366, 6, 2.4], T: [0, 732, 6, 2.4], F: [0, 1098, 2.4, 2.4], B: [366, 1098, 2.4, 2.4] };
const UP = { L: 2.2, R: 2.2, T: 1.2, F: 2.2, B: 2.2 }, FLIP = { L: -1, R: 1, T: 1, F: 1, B: -1 }; // the sheets for the left and the back are kept mirrored, so words are drawn flipped there and read right on the car
const num = (v, a, b, d) => (Number.isFinite(v) ? Math.max(a, Math.min(b, Math.round(v * 1000) / 1000)) : d);
const clean = (v) => { if (!v || typeof v !== 'object') return null; const q = { x: num(v.x, -3, 3, 0), y: num(v.y, -1.3, 2.3, 0), w: num(v.w, 0.01, 8, 0.4), h: num(v.h, 0.01, 8, 0.4), r: num(v.r, -360, 360, 0), k: num(v.k, -70, 70, 0), c: /^#[0-9a-f]{6}$/i.test(v.c) ? v.c : '#111111', o: num(v.o, 0.05, 1, 1) }; if (typeof v.t === 'string' && v.t) { q.t = v.t.slice(0, 24); q.f = FONTS[v.f] ? v.f : 'tall'; } else if (ALL[v.s]) q.s = v.s; else return null; for (const k of ['m', 'd', 'p']) if (v[k]) q[k] = 1; if (Number.isInteger(v.g) && v.g > 0) q.g = v.g; return q; };
export const cleanList = (l) => (Array.isArray(l) ? l.map(clean).filter(Boolean).slice(0, MOST) : []);
export const cleanArt = (a) => { const q = {}; for (const k in SIDES) { const l = cleanList(a && a[k]); if (l.length) q[k] = l; } return q; };
export const count = (a) => Object.keys(SIDES).reduce((n, k) => n + ((a && a[k]) || []).length, 0);
// put the pen where a vinyl sits. Used for painting it, for its outline, and for finding what you touched
const place = (g, v) => { g.translate(v.x, -v.y); g.rotate(v.r * Math.PI / 180); if (v.k) g.transform(1, 0, Math.tan(v.k * Math.PI / 180), 1, 0, 0); g.scale(v.w * (v.p ? -1 : 1), v.h); };
export const inside = (v, x, y) => { const a = -v.r * Math.PI / 180, dx = x - v.x, dy = v.y - y, X = dx * Math.cos(a) - dy * Math.sin(a), Y = dx * Math.sin(a) + dy * Math.cos(a), q = X - Math.tan((v.k || 0) * Math.PI / 180) * Y; return Math.abs(q) <= Math.max(0.03, v.w / 2) && Math.abs(Y) <= Math.max(0.03, v.h / 2); };
export function drawOne(g, v) { g.save(); place(g, v); g.globalAlpha = v.o; if (v.m) g.globalCompositeOperation = 'destination-out'; stamp(g, v); g.restore(); }

export function makeSheets(T) {
  const make = (k) => { const c = document.createElement('canvas'); c.width = W * k; c.height = H * k; const t = new T.CanvasTexture(c); Object.assign(t, { flipY: false, premultiplyAlpha: true, magFilter: T.NearestFilter, minFilter: T.NearestMipmapNearestFilter, generateMipmaps: true }); return { c, g: c.getContext('2d'), t, k, used: false }; };
  const paint = make(1), glass = make(0.5), on = { value: 0 }, onGlass = { value: 0 }; let seen = {}, marked = null, loaded = false; ready().then(() => { loaded = true; seen = {}; });
  const spare = document.createElement('canvas'), lay = spare.getContext('2d'); // one part at a time (js/extras.js) is drawn here, holes and all, before it goes on the car
  function side(q, id, list, picks, vents) { const g = q.g, [x, y, w, h] = AT[id]; g.save(); g.setTransform(q.k, 0, 0, q.k, 0, 0); g.beginPath(); g.rect(x, y, w * S, h * S); g.clip(); g.clearRect(x, y, w * S, h * S); g.translate(x + w * S / 2, y + UP[id] * S); g.scale(S * FLIP[id], S);
    const over = (one) => { const cw = Math.round(w * S * q.k), ch = Math.round(h * S * q.k); spare.width = cw; spare.height = ch; lay.setTransform(S * FLIP[id] * q.k, 0, 0, S * q.k, w * S / 2 * q.k, UP[id] * S * q.k); for (const v of one.list) drawOne(lay, v); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(spare, Math.round(x * q.k), Math.round(y * q.k)); g.restore(); };
    if (vents && q === glass) for (const one of vents) if (one.glass) over(one);
    for (const v of list) if (!!v.d === (q === glass)) drawOne(g, v);
    if (vents && q === paint) for (const one of vents) if (!one.glass) over(one);
    if (picks) for (const i of picks) { const v = list[i]; if (!v) continue; const m = Math.max(0.018, 0.018 / q.k * 0.7); g.save(); place(g, v); const c = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => new DOMPoint(a, b).matrixTransform(g.getTransform())); g.restore(); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); c.forEach((p, n) => g[n ? 'lineTo' : 'moveTo'](p.x, p.y)); g.closePath(); g.lineWidth = m * S * q.k * 1.5; g.strokeStyle = '#000'; g.stroke(); g.lineWidth = m * S * q.k * 0.8; g.strokeStyle = '#ff5a1f'; g.stroke(); g.restore(); }
    g.restore(); }
  return { paint: paint.t, glass: glass.t, on, onGlass,
    // looks for lists that are new since last time and repaints only those sides
    show(art, mark, kit) { if (!loaded) return; let any = false; for (const id in SIDES) { const l = (art && art[id]) || null, p = mark && mark.side === id ? mark.picks : null, e = (kit && kit[id]) || null, was = seen[id]; if (was && was.l === l && was.p === p && was.e === e) continue; seen[id] = { l, p, e }; const list = l || []; any = true; side(paint, id, list, p, e); paint.dirty = true; const win = list.some((v) => v.d) || !!p || (!!e && e.some((q) => q.glass)); if (win || (was && was.g)) { side(glass, id, list, p, e); glass.dirty = true; } seen[id].g = win; }
      if (!any) return; const n = count(art) + (kit ? 1 : 0); on.value = n ? 1 : 0; onGlass.value = Object.values(seen).some((q) => q.g) ? 1 : 0; for (const q of [paint, glass]) if (q.dirty && (n || q.used)) { q.t.needsUpdate = true; q.dirty = false; q.used = true; } } };
}
