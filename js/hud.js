import { letters, span } from './title.js';
import { makeDash, taped } from './dash.js';
// The countdown, the finish screen and the replay words (the driving dash itself is js/dash.js): drawn pixel by pixel on a small canvas (about 240 lines) and blown up, like a 90s console.
const INK = '#08080a', BONE = '#e9ecec', RED = '#f8301c';
const WARM = ['#fff27a', '#ffd23c', '#ffae1e', '#ff8c10'], PINK = ['#ff9cf4', '#ff62e2', '#f03cc8', '#c828b4'], LEMON = ['#fffb9a', '#f8f04a', '#e4dc30', '#c8b820'], GOLD = ['#fffbd8', '#f4eab0', '#d8c878', '#fff4c0', '#c0ac5c', '#a08c40'];
const ORANGE = ['#ffa630', '#ff9410', '#ff8600', '#f27800'];
const TINT = { Bronze: ['#ffe0bc', '#f0b47c', '#dc9050', '#c07038'], Silver: ['#ffffff', '#e4e8f0', '#c0c6d4', '#9aa1b0'], Gold: ['#fff08c', '#ffd848', '#f8b820', '#e09010'], Kansei: ['#ffd070', '#ff9030', '#f04c28', '#d82048'] };
export const clock = (t) => { if (!(t > 0)) return "0'00\"00"; const c = Math.floor(t * 100); return Math.floor(c / 6000) + "'" + String(Math.floor(c / 100) % 60).padStart(2, '0') + '"' + String(c % 100).padStart(2, '0'); };

export const stamp = (t) => { if (!(t > 0)) return '--:--:---'; const c = Math.floor(t * 1000); return Math.floor(c / 60000) + ':' + String(Math.floor(c / 1000) % 60).padStart(2, '0') + ':' + String(c % 1000).padStart(3, '0'); };

export function makeHud(canvas, S, length) {
  const small0 = document.createElement('canvas'), g = small0.getContext('2d'), out = canvas.getContext('2d'); let W = 0, H = 0, wide = false;

  const block = (c, x, y, w = 1, h = 1, q = g) => { q.fillStyle = c; q.fillRect(x | 0, y | 0, w, h); };
  // words are kept in a list and written last, smooth, at the screen's own size. y is the top of the letters, h how tall they are
  let words = []; const word = (s, x, y, h, cols, o = {}) => words.push([s, x, y, h, cols, o]), text = (s, x, y, cols, o) => word(s, x, y, 10, cols, o), gt = (k, s, x, y) => word(s, x, y, 11, ORANGE), loud = (s, x, y, cols) => word(s, x, y, 22, cols, { mid: 1 });
  let res = false; // on the finish screen the words are lettered like the menus. A medal keeps the color of its metal
  const write = ([s, x, y, h, cols, o], n) => { if (res) { const z = 1.7 * h; letters(out, s, o.mid ? x * 2 - span(s, z) / 2 : x * 2, y * 2 + h * 0.2, z, TINT[s[0] + s.slice(1).toLowerCase()]); return; } const z = 2 * h / 0.7, u = Math.min(1, 2 * h / 42), m = 26 * u, font = `700 ${z}px Saira,sans-serif`; out.font = font; const long = out.measureText(s).width, W0 = long + 2 * m, H0 = 2.7 * h + 2 * m; const pic = taped('w' + n, [s, h.toFixed(1), cols.join(), long | 0].join(), W0, H0, u, (q) => { q.font = font; q.textBaseline = 'alphabetic'; const Y = m + 2 * h; let c = cols[0]; if (cols.length > 1) { c = q.createLinearGradient(0, m, 0, Y); cols.forEach((a, i) => c.addColorStop(i / (cols.length - 1), a)); } q.fillStyle = c; q.fillText(s, m, Y); }); out.drawImage(pic, (o.mid ? x * 2 - long / 2 : x * 2) - m, y * 2 - m, W0, H0); };
  let next = ''; // what the button for the next race says
  let L = {}; const dash = makeDash(canvas, S), el = (i) => document.getElementById(i);
  function layout() { const box = canvas.getBoundingClientRect(), k = W / (box.width || innerWidth), c = W >> 1, y = Math.round(H * (wide ? 0.27 : 0.24)) + 137, n = next ? Math.ceil(Math.max(112, span(next, 28 * 2 * 0.42) / 2 + 22)) : 0, side = wide && n, x = Math.round(side ? c + (n - 112) / 2 + 5 : c - 56); L = { film: document.body.classList.contains('replay'), againBtn: [x, y + (n && !wide ? 37 : 0), 112, 28], nextBtn: n ? [Math.round(side ? c - (n + 112) / 2 - 5 : c - n / 2), y, n, 28] : null }; // next to each other on a wide screen, on top of each other on a tall one
    for (const id of ['againBtn', 'nextBtn']) { const q = L[id], b = el(id).style; if (!q) continue; b.left = box.left + (q[0] - 4) / k + 'px'; b.top = box.top + (q[1] - 4) / k + 'px'; b.width = (q[2] + 8) / k + 'px'; b.height = 36 / k + 'px'; } }
  // a picture from tex/ui.png, and the same picture gone dark for while it is held down
  let again = 0; // the Run Again button: a white line round black, and white with black words while it is pressed, like in the menus
  function drawAgain(id, say, on) { const [x, y, w, h] = L[id].map((v) => v * 2), z = h * 0.42, b = 3; out.fillStyle = '#e4e4e4'; out.fillRect(x, y, w, h); if (!on) { out.fillStyle = '#000'; out.fillRect(x + b, y + b, w - 2 * b, h - 2 * b); } letters(out, say, x + (w - span(say, z)) / 2, y + (h - z) / 2, z, on ? ['#000', '#000'] : null); }
  function size(w, h) { small0.width = W = w; small0.height = H = h; canvas.width = w * 2; canvas.height = h * 2; wide = w > h; dash.size(w * 2, h * 2); layout(); }
  function draw(d) {
    if (!W) return; g.imageSmoothingEnabled = false; g.clearRect(0, 0, W, H);
    if (L.film) { if (d.t % 1.2 < 0.8) text('REPLAY', 16, 16, [RED]); gt('m', 'Tap to go back', 16, H - 20); return; }
    if (d.note) text(d.note, W >> 1, H * (wide ? 0.3 : 0.27), [BONE], { mid: 1 });
    if (d.result) finish(d.result);
    if (d.word) pop(d.word[0], W >> 1, H * (wide ? 0.4 : 0.345), d.word[1]); // READY, 3, 2, 1, GO!
  }
  // ACTION! A white disc with a ! cut out of it comes up, the word slams in over it, and both melt away
  const ACT = 1.25; let disc = null, slam = null;
  function shout(a) {
    if (!disc) { const n = 160, q = (disc = document.createElement('canvas')).getContext('2d'); disc.width = disc.height = n; q.fillStyle = '#f4f4f0'; q.beginPath(); q.arc(n / 2, n / 2, n * 0.47, 0, 7); q.fill(); q.globalCompositeOperation = 'destination-out'; q.translate(n / 2, n / 2); q.transform(1, 0, -0.14, 1, 0, 0); q.beginPath(); q.moveTo(-15, -50); q.quadraticCurveTo(-13, -62, 0, -62); q.quadraticCurveTo(13, -62, 15, -50); q.lineTo(7, 18); q.quadraticCurveTo(0, 24, -7, 18); q.closePath(); q.fill(); q.beginPath(); q.ellipse(0, 43, 13, 13, 0, 0, 7); q.fill(); }
    if (!slam) { if (!document.fonts.check('700 60px Saira')) return; const q = (slam = document.createElement('canvas')).getContext('2d'); slam.width = 420; slam.height = 120; const put = (f) => { q.font = '700 70px Saira,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.setTransform(1.36, 0, -0.3, 1, 210, 62); f(); q.setTransform(1, 0, 0, 1, 0, 0); }; put(() => { q.shadowColor = '#000'; q.shadowBlur = 9; q.lineJoin = 'round'; q.lineWidth = 7; q.strokeStyle = 'rgba(20,0,0,.85)'; q.strokeText('ACTION!', 0, 0); q.shadowBlur = 0; }); put(() => { const c = q.createLinearGradient(0, -28, 0, 28); c.addColorStop(0, '#f0281c'); c.addColorStop(1, '#b00808'); q.fillStyle = c; q.strokeStyle = c; q.lineWidth = 3; q.strokeText('ACTION!', 0, 0); q.fillText('ACTION!', 0, 0); }); }
    const X = W, Y = H * 2 * (wide ? 0.4 : 0.36), R = (wide ? 74 : 68), fade = Math.min(1, (ACT - a) / 0.16), z = a < 0.15 ? 0.42 + (a / 0.15) * 1.02 : a < 0.28 ? 1.44 - ((a - 0.15) / 0.13) * 0.44 : 1, u = (wide ? 350 : 310) * z;
    out.globalAlpha = fade * (a < 0.06 ? 0.35 + a * 10 : a < 0.35 ? 0.95 : 0.95 - 0.5 * Math.min(1, (a - 0.35) / 0.65)) * 0.9; out.drawImage(disc, X - R, Y - R, R * 2, R * 2); out.globalAlpha = fade; out.drawImage(slam, X - u / 2, Y - u / 7, u, u * 2 / 7); out.globalAlpha = 1; }
  const pop = (w, x, y, z) => { if (!(z > 0)) return; const h = (w.length === 1 ? 44 : 30) * z; word(w, x, y - h / 2, h, TINT[w[0] + w.slice(1).toLowerCase()] || ['#ffffff', '#f2f2ee', '#c9ccd2'], { mid: 1 }); };
  // the end of a run. age: seconds since the finish line
  function finish(r) {
    const a = r.age, c = W >> 1, y0 = Math.round(H * (wide ? 0.27 : 0.24)), up = (t0, d = 0.16) => Math.max(0, Math.min(1, (a - t0) / d));
    if (a < 1.25) { pop(r.race ? (r.race.won ? 'YOU WIN' : 'YOU LOSE') : 'FINISH', c, H * (wide ? 0.4 : 0.345), Math.min(up(0), (1.25 - a) / 0.13)); return; }
    const w = 210, h = r.medal ? 134 : 112, x = c - (w >> 1); g.fillStyle = 'rgba(8,8,10,' + 0.62 * up(1.25) + ')'; g.fillRect(x, y0 - 4, w, h);
    loud(stamp(r.t), c, y0, r.best ? PINK : ORANGE); if (r.best && a > 1.6) text('New best!', c, y0 + 30, PINK, { mid: 1 });
    if (a > 1.9) { if (r.medal) { pop(r.medal.toUpperCase(), c, y0 + 62, up(1.9)); if (r.fresh && a > 2.2) text('New medal', c, y0 + 82, [BONE], { mid: 1 }); } else text('No medal', c, y0 + 54, [BONE], { mid: 1 }); }
    if (a > 2.5) { const n = Math.round(r.pay * Math.min(1, (a - 2.5) / 1.1)); loud('+' + n + ' CR', c, y0 + (r.medal ? 94 : 72), GOLD.slice(0, 3)); }
    if (r.race && a > 1.6) text(r.race.name + (r.race.won ? ' beaten by ' : ' won by ') + r.race.gap.toFixed(1), c, y0 + (r.medal ? 120 : 98), [BONE], { mid: 1 });
    if (a > 3.2) again = el('againBtn').matches(':active') ? 2 : 1;
  }
  return { size, draw(d) { if (!W) return; const to = (d.result && d.result.race && d.result.race.next && 'Race ' + d.result.race.next.name + ' next?') || ''; if (to !== next) { next = to; layout(); } words = []; again = 0; res = !!d.result && !L.film; draw(d); out.clearRect(0, 0, canvas.width, canvas.height); if (!L.film) dash.draw({ ...d, stamp }); out.imageSmoothingEnabled = true; out.drawImage(small0, 0, 0, canvas.width, canvas.height); words.forEach(write); if (again && !L.film) { drawAgain('againBtn', 'Run again', again > 1); if (L.nextBtn) drawAgain('nextBtn', next, el('nextBtn').matches(':active')); } if (d.action < ACT && !res && !L.film) shout(d.action); }, get wide() { return wide; }, redo() { layout(); dash.size(canvas.width, canvas.height); } }; // stretched softly from its own small size, like an old console on a TV
}
