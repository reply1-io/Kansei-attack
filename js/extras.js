// Parts that are painted on, not built: the owner drew every one of them in the game's own livery maker, on the Civic.
// Vents and the bumper go over the livery. The roll cage is inside the car, so it goes on the windows, under any window vinyls.
// What he painted in the car's own color is a hole (m: 1), so the real paint and the livery show through
const bar = (x, y, w, h, r, c, o = 1, s = 'square') => ({ s, x, y, w, h, r, k: 0, c, o }), hole = (x, y, w, h, r = 0) => ({ ...bar(x, y, w, h, r, '#000000'), m: 1 });
const both = (l) => ({ L: l.map((v) => ({ ...v, x: -v.x, r: -v.r, k: -v.k, p: v.p ? 0 : 1 })), R: l }); // right side, and its mirror image on the left
const DARK = '#1b1c1f', AMBER = '#c65a1e';
const FENDER = both([{ ...bar(0.64, 0.56, 0.45, 0.29, -180, '#160403', 0.6, 'fade'), k: -22 }, hole(0.64, 0.58, 0.63, 0.05)]);
const HOOD = { T: [bar(1.145, -0.005, 0.36, 0.82, -180, '#160403', 0.6, 'fade'), bar(1.345, 0, 0.03, 0.83, 0, '#efeee6', 0.75), hole(1.125, -0.71, 0.663, 0.663, -9), hole(1.125, 0.7, 0.663, 0.663, 9), bar(1.16, -0.385, 0.4, 0.04, -9, '#efeee6', 0.65), bar(1.16, 0.385, 0.4, 0.04, 9, '#efeee6', 0.65), bar(1.16, 0, 0.34, 0.04, 0, '#290605', 0.45), hole(1.16, 0, 0.34, 0.03)] };
// the OEM front bumper: reflectors, the grill and the badge. The opening in the middle is filled in js/e30.js (uFill), so nothing hangs out of it
const BUMPER = { ...both([bar(1.89, 0.48, 0.28, 0.06, 0, DARK), bar(1.89, 0.48, 0.25, 0.04, 0, AMBER)]),
  F: [bar(0.655, 0.48, 0.28, 0.06, 0, AMBER), bar(0.75, 0.48, 0.28, 0.06, 0, DARK), bar(0.75, 0.48, 0.25, 0.04, 0, AMBER), bar(-0.705, 0.48, 0.28, 0.06, 0, DARK), bar(-0.705, 0.48, 0.25, 0.04, 0, AMBER), bar(-0.06, 0.6825, 0.97, 0.045, 0, DARK), bar(0, 0.62, 0.121, 0.07, 0, DARK), bar(0, 0.62, 0.096, 0.043, 0, '#b4b9bd'), bar(0, 0.64, 0.05, 0.02, 0, DARK), bar(0, 0.605, 0.05, 0.02, 0, DARK)] };
// the roll cage. [x, y, thick, long, turn]
const CAGE = { ...both([[-0.865, 1.035, 0.07, 0.63, 0], [-1.295, 1.03, 0.04, 1, 65], [-0.355, 1.245, 0.04, 2.4, 90], [0.36, 0.95, 0.04, 1, -54], [-0.05, 1.035, 0.07, 0.63, 0], [-1.02, 0.975, 0.04, 1, -54]].map((v) => bar(...v, ''))),
  T: [[0.355, 0.48, 0.04, 1, 71], [0.355, -0.51, 0.04, 1, -71], [0.175, 0, 0.04, 0.9, 0]].map((v) => bar(...v, '')),
  B: [[-0.07, 1.03, 0.04, 1.31, 71], [-0.515, 1.15, 0.04, 1.31, 25], [0.515, 1.15, 0.04, 1.31, -25], [-0.015, 0.885, 0.04, 1.2, 90], [0.01, 1.195, 0.03, 1.03, 90], [0.065, 1.03, 0.04, 1.31, -71]].map((v) => bar(...v, '')) };
// the same bar when the windows are another size: both ends move, and it is drawn between them. m: [stretch, slide] along, then up
const move = (v, [ax, bx, ay, by]) => { const a = v.r * Math.PI / 180, X = -Math.sin(a) * v.h / 2 * ax, Y = Math.cos(a) * v.h / 2 * ay; return { ...v, x: v.x * ax + bx, y: v.y * ay + by, h: Math.hypot(X, Y) * 2, r: Math.atan2(-X, Y) * 180 / Math.PI }; };
export const CAGE_GRAY = '#6f757a';
// everything drawn on a car with these parts: { side: [{ list, glass }] }, or null. Hand it back unchanged while nothing changed: a new one means "paint it again"
export function extrasOf(car, fit, look) { if (!fit) return null; const on = [fit.cage && CAGE, fit.front === 'oem' && BUMPER, fit.fvent && FENDER, fit.hvent && HOOD].filter(Boolean); if (!on.length) return null; const out = {}, c = (look && look.cageColor) || CAGE_GRAY, fits = car.cage || {};
  // glass that leans back a lot is painted from above, not from behind: there the bars of the back window go on the top picture
  const lean = (v, [z0, k, y0]) => { const a = v.r * Math.PI / 180, X = -Math.sin(a) * v.h / 2, Y = Math.cos(a) * v.h / 2 * k; return { ...v, x: z0 + (v.y - y0) * k, y: -v.x, h: Math.hypot(X, Y) * 2, r: Math.atan2(-Y, -X) * 180 / Math.PI }; };
  if (fit.cage && fits.back) out.T = [{ glass: true, list: CAGE.B.map((v) => ({ ...lean(v, fits.back), c })) }];
  for (const k of on) for (const s in k) (out[s] = out[s] || []).push({ glass: k === CAGE, list: k === CAGE ? k[s].map((v) => ({ ...(fits[s] ? move(v, fits[s]) : v), c })) : k[s] }); return out; }
export const extrasKey = (fit, look) => (fit ? [fit.cage, fit.front, fit.fvent, fit.hvent, fit.cage && look && look.cageColor].join() : '');
