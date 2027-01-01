import { write, wide, coarse } from './type.js';
// The title screen, and the lettering it shares with the other menus. The player drew it: the KA logo and the blurred characters are lifted straight from the drawing (tex/ka-*).
// The real game runs in the window: the page has a hole there, and js/main.js aims the picture at it
// words on a canvas, for the finish screen and the money. x: left, y: the top of a capital. z: how tall a capital is. tint: colors from top to bottom, for the medals
export const span = (s, z) => wide(s, z / 0.69);
export function letters(g, s, x, y, z, tint = null) { const Y = y + z; let c = '#f0f0f0'; if (tint) { c = g.createLinearGradient(0, y, 0, Y); tint.forEach((q, i) => c.addColorStop(i / (tint.length - 1), q)); } g.save(); g.shadowColor = '#000'; g.shadowBlur = z * 0.2; const w = write(g, s, x, Y, z / 0.69, c); g.restore(); return w; }
export function makeMoney(canvas) { let v = 0; const draw = () => { const g = canvas.getContext('2d'), t = 'CR ' + Math.min(99999999, Math.floor(v)).toLocaleString('en-US'); canvas.height = 28; canvas.width = Math.ceil(span(t, 19) + 6); letters(g, t, 3, 4, 19); }; document.fonts.load('400 20px Anton').then(draw, () => {}); return (n) => { v = n; canvas.setAttribute('aria-label', Math.floor(n).toLocaleString('en-US') + ' CR'); draw(); }; }
// the KA logo on any canvas
const KA = new Image(), MARK = new Image(), both = Promise.all([KA, MARK].map((q, i) => { q.src = ['tex/ka-logo.webp', 'tex/ka-mark.webp'][i]; return q.decode().catch(() => {}); }));
export const stamp = (canvas) => both.then(() => coarse(KA, canvas));

export function makeTitle(box) { // box: #title
  const $ = (i) => document.getElementById(i), back = $('cloth'), win = $('win'), load = $('wait'), state = $('state'), [fill, edge] = $('logo').children, mark = $('goSet').firstElementChild, dark = $('dim'), name = $('road').children; let css = null, last = '';
  function size() { if (box.hidden) return; const f = win.getBoundingClientRect(), b = parseFloat(getComputedStyle(win).borderLeftWidth), x0 = f.left + b - 1, y0 = f.top + b - 1, x1 = f.right - b + 1, y1 = f.bottom - b + 1; css = [x0, y0, x1 - x0, y1 - y0]; const W = innerWidth, H = innerHeight;
    back.style.clipPath = `polygon(evenodd,0 0,${W}px 0,${W}px ${H}px,0 ${H}px,0 0,${x0}px ${y0}px,${x1}px ${y0}px,${x1}px ${y1}px,${x0}px ${y1}px,${x0}px ${y0}px)`; last = ''; both.then(() => { coarse(KA, fill); coarse(KA, edge, { line: true }); coarse(MARK, mark, { hard: false, lines: 330 }); }); }
  let ready = false; function draw(d) { const now = d.live ? 'l' + Math.min(1, d.fade).toFixed(2) : 'w' + Math.round(d.loaded * 60); if (now === last) return; last = now; load.hidden = !!d.live; if (!!d.live !== ready) { ready = !!d.live; state.textContent = ready ? 'Ready' : 'Wait'; } dark.style.opacity = d.live ? 1 - Math.min(1, d.fade) : 1; if (!d.live) load.firstElementChild.style.width = Math.min(1, d.loaded) * 100 + '%'; }
  return { size, draw, road(a, b) { name[0].textContent = a; name[1].textContent = b; }, get css() { return css; } };
}
