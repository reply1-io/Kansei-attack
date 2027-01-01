// The title screen, and the lettering it shares with the other menus. The player drew it: the KA logo and the blurred characters are lifted straight from the drawing (tex/ka-*).
// The real game runs in the window: the page has a hole there, and js/main.js aims the picture at it
export const FACE = 'Helvetica,"Helvetica Neue",Arimo,Arial,sans-serif';
// white bold Helvetica, smeared sideways a hair like in the drawing. x: left, y: the top of a capital. z: the size of the type. tint: colors from top to bottom, for the medals
export function letters(g, s, x, y, z, tint = null) { g.font = `700 ${z}px ${FACE}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const Y = y + z * 0.72; let c = '#fff'; if (tint) { c = g.createLinearGradient(0, y, 0, Y); tint.forEach((q, i) => c.addColorStop(i / (tint.length - 1), q)); }
  g.save(); g.fillStyle = c; g.shadowColor = '#000'; g.shadowBlur = z * 0.2; g.fillText(s, x, Y); g.shadowBlur = 0; g.globalAlpha = 0.45; g.fillText(s, x - z * 0.018, Y); g.fillText(s, x + z * 0.018, Y); g.globalAlpha = 1; g.fillText(s, x, Y); const w = g.measureText(s).width; g.restore(); return w; }
// for the tuning shop and the Play page: makeMoney draws CR and the number on a canvas just wide enough to hold them
export function makeMoney(canvas) { let v = 0; const draw = () => { const g = canvas.getContext('2d'), t = 'CR ' + Math.min(99999999, Math.floor(v)).toLocaleString('en-US'); canvas.height = 66; g.font = '700 64px ' + FACE; canvas.width = Math.ceil(g.measureText(t).width + 16); letters(g, t, 7, 10, 64); }; document.fonts.load('700 20px Arimo').then(draw, () => {}); return (n) => { v = n; canvas.setAttribute('aria-label', Math.floor(n).toLocaleString('en-US') + ' CR'); draw(); }; }

export function makeTitle(box) { // box: #title
  const $ = (i) => document.getElementById(i), back = $('cloth'), win = $('win'), load = $('wait'), dark = $('dim'), name = $('road').children; let css = null, last = '';
  function size() { if (box.hidden) return; const f = win.getBoundingClientRect(), b = parseFloat(getComputedStyle(win).borderLeftWidth), x0 = f.left + b - 1, y0 = f.top + b - 1, x1 = f.right - b + 1, y1 = f.bottom - b + 1; css = [x0, y0, x1 - x0, y1 - y0]; const W = innerWidth, H = innerHeight;
    back.style.clipPath = `polygon(evenodd,0 0,${W}px 0,${W}px ${H}px,0 ${H}px,0 0,${x0}px ${y0}px,${x1}px ${y0}px,${x1}px ${y1}px,${x0}px ${y1}px,${x0}px ${y0}px)`; last = ''; }
  function draw(d) { const now = d.live ? 'l' + Math.min(1, d.fade).toFixed(2) : 'w' + Math.round(d.loaded * 60); if (now === last) return; last = now; load.hidden = !!d.live; dark.style.opacity = d.live ? 1 - Math.min(1, d.fade) : 1; if (!d.live) load.firstElementChild.style.width = Math.min(1, d.loaded) * 100 + '%'; }
  return { size, draw, road(a, b) { name[0].textContent = a; name[1].textContent = b; }, get css() { return css; } };
}
