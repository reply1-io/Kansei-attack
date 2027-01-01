// Every number for money, medals and prices, in one place. Change a number, save, done.

// Medals for each road, easiest first. These are the times for a stock car: in the game the Kansei time is what the Kansei Runners' driver can do in YOUR car,
// and the other three move by the same amount, so a fast car has to go faster for every medal and a slow car can still earn them all.
//   time:  beat this, in minutes:seconds. On a loop it is one lap
//   first: CR the first time you earn it
//   again: CR every time after that
export const MEDALS = {
  kuromori: [
    { name: 'Bronze', time: '3:30', first: 1500, again: 400 },
    { name: 'Silver', time: '3:05', first: 3000, again: 700 },
    { name: 'Gold', time: '2:45', first: 6000, again: 1100 },
    { name: 'Kansei', time: '2:30', first: 12000, again: 1800 },
  ],
  hebi: [
    { name: 'Bronze', time: '2:36', first: 1200, again: 300 },
    { name: 'Silver', time: '2:18', first: 2500, again: 550 },
    { name: 'Gold', time: '2:03', first: 5000, again: 900 },
    { name: 'Kansei', time: '1:52', first: 10000, again: 1500 },
  ],
  kasumi: [
    { name: 'Bronze', time: '4:12', first: 1500, again: 400 },
    { name: 'Silver', time: '3:42', first: 3000, again: 700 },
    { name: 'Gold', time: '3:18', first: 6000, again: 1100 },
    { name: 'Kansei', time: '3:00', first: 12000, again: 1800 },
  ],
  tsukikage: [
    { name: 'Bronze', time: '4:26', first: 1700, again: 450 },
    { name: 'Silver', time: '3:54', first: 3400, again: 800 },
    { name: 'Gold', time: '3:30', first: 6800, again: 1250 },
    { name: 'Kansei', time: '3:10', first: 13500, again: 2000 },
  ],
  oboro: [
    { name: 'Bronze', time: '4:06', first: 1700, again: 450 },
    { name: 'Silver', time: '3:36', first: 3400, again: 800 },
    { name: 'Gold', time: '3:14', first: 6800, again: 1250 },
    { name: 'Kansei', time: '2:55', first: 13500, again: 2000 },
  ],
};
export const NO_MEDAL = 200;  // CR for finishing without a medal
export const NEW_BEST = 300;  // extra CR for beating your own best time

// What parts cost in the tuning shop, in CR.
export const PRICES = { stickyTires: 2000, wheels: 2000, coilovers: 4000, swayBars: 1000, strutBars: 500, gearbox: 5000, paint: 1000 };
// What the shop says about each part, and which sliders it opens up.
export const PARTS = {
  stickyTires: { name: 'Sticky tires', tab: 'Tires', view: 'tires', about: 'More grip everywhere. Lower treadwear grips more. Opens treadwear, front and rear width, sidewall and stretch.', opens: ['treadwear', 'addF', 'addR', 'sidewall', 'stretch'] },
  wheels: { name: 'Wheels', view: 'wheels', about: 'New rims, colors, sizes from 14 to 20 inch, and offset. Bigger rims take wider tires.', opens: ['rim', 'offF', 'offR'] },
  coilovers: { name: 'Coilovers', view: 'coilovers', about: 'Lower and firmer, with camber plates. Opens height, camber, springs and damping, front and rear.', opens: ['heightF', 'heightR', 'camF', 'camR', 'springF', 'springR', 'dampF', 'dampR'] },
  swayBars: { name: 'Sway bars', view: 'swayBars', about: 'Less lean, and a way to choose which end slides first. Opens the front and rear bars.', opens: ['barF', 'barR'] },
  strutBars: { name: 'Strut bars', tab: 'Struts', view: 'strutBars', about: 'Ties the tops of the shocks together so that end of the car flexes less. A small, sharper feel at whichever end you fit.', opens: ['strutF', 'strutR'], fit: { strutF: 1, strutR: 1 } },
  gearbox: { name: 'Sequential', tab: 'Gearbox', view: 'gearbox', about: 'A sequential swap for the stock manual. Every shift takes about a third of the time.', opens: ['gearbox'], fit: { gearbox: 1 } },
  paint: { name: 'Paint', view: 'paint', about: 'The paint booth. Pay once, then respray whenever you like.', opens: [] },
};

// Rims, the way Art of Touge does them. Each color is a picture's place on tex/wheels.png. Free to change once you own the Wheels part.
export const RIMS = {
  style5: { name: 'Style 5', colors: { silver: 0, gold: 1, bronze: 2, black: 3 } },
  bottlecap: { name: 'Bottle caps', colors: { silver: 4 } },
  e88: { name: 'BBS E88', colors: { silver: 6, gold: 7, bronze: 8, black: 9 } },
  rpf1: { name: 'RPF1', colors: { silver: 10, gunmetal: 11, gold: 12, bronze: 13 } },
  te37: { name: 'TE37', colors: { bronze: 14, gold: 15, gunmetal: 16, silver: 17 } },
  watanabe: { name: 'Watanabe', colors: { gunmetal: 18, silver: 19, gold: 20, bronze: 21 } },
  teardrop: { name: 'Teardrop', colors: { silver: 5 } },
  nsx: { name: 'NSX five spoke', colors: { silver: 22 } },
};
export const PAINTS = { silver: '#c9ccd1', gunmetal: '#5c5f63', black: '#2c2d31', gold: '#d4a843', bronze: '#8c6a3c' };
// Rim size in inches: [tire width that comes with it in mm, rim width in inches, sidewall % that keeps the wheel about stock height]
export const SIZES = { 14: [195, 6.5, 65], 15: [205, 7, 60], 16: [215, 7.5, 50], 17: [225, 8, 45], 18: [235, 8.5, 40], 19: [245, 9, 35], 20: [255, 9.5, 30] };
export const STRETCHED = 30;   // mm narrower than normal when the tire is stretched
export const SEMI = 200;       // treadwear at or under this is a semi-slick: no stretching, and it wears the semi-slick tread

// Paint booth colors. Any other color works too, with the color picker.
export const COLORS = { 'Alpine white': '#efeee6', 'Jet black': '#1b1c1f', 'Dolphin gray': '#6f757a', 'Sterling silver': '#b4b9bd', 'Brilliant red': '#c4201c', 'Cinnabar red': '#8c1d1f', 'Royal blue': '#1f3a78', 'Lagoon green': '#1d4a44', 'Bronzit beige': '#a48f6c', 'Dakar yellow': '#e3b52a', 'Midnight purple': '#3a2352', 'Burnt orange': '#c65a1e' };
// What things weigh, in pounds. Rims are for one 14 inch wheel; bigger ones weigh more. Tires get heavier with width, height and size.
export const RIM_LB = { style5: 17, bottlecap: 14.5, e88: 14, rpf1: 11, te37: 11.5, watanabe: 12.5, teardrop: 16, nsx: 13 }, PART_LB = { coilovers: -9, swayBars: 6, strutBars: 8, gearbox: -7 };
export function poundsAdded(rim, q, parts) { const tire = (w) => 17 * (w / 195) * (0.55 + 0.45 * w * q.sidewall / 100 / 126.75) * (q.rim / 14); let lb = 4 * (RIM_LB[rim] * (q.rim / 14) ** 1.7 - 17) + 2 * tire(q.tireWidth + q.addF) + 2 * tire(q.tireWidth + q.addR) - 68; for (const [k, v] of Object.entries(PART_LB)) if (parts[k]) lb += v; return Math.round(lb * 10) / 10; }
// the numbers in the corner of the shop. Downforce is at 100 mph
export function stats(car, q, torque) { let hp = 0, tq = 0; for (let r = 1000; r <= car.limiter; r += 50) { const t = torque(car.torque, r); tq = Math.max(tq, t); hp = Math.max(hp, t * r / 9549 * 1.341); } const lb = (car.mass + q.kg) * 2.2046; return { hp: Math.round(hp), tq: Math.round(tq * 0.7376), nm: Math.round(tq), lb: Math.round(lb), kg: Math.round(car.mass + q.kg), ratio: lb / hp, down: Math.round((q.aeroF + q.aeroR) * 0.6 * 44.7 ** 2 / 4.448) }; }

// ---- the math below uses the numbers above
export const seconds = (t) => { const [m, s] = t.split(':'); return +m * 60 + +s; };
// a finished run: had = how many medals you own on this road (0 to 4), old = your best time before this run (0 if none)
export const par = {}; // the Kansei time on each road for the car you have now, in seconds. Filled in by js/main.js
export function goal(road, i) { const l = MEDALS[road], k = l.length - 1, top = par[road] || seconds(l[k].time); return i === k ? top : Math.round(top * seconds(l[i].time) / seconds(l[k].time)); }
export function payout(road, t, had, old) {
  const list = MEDALS[road] || []; let got = 0; list.forEach((m, i) => { if (t < goal(road, i)) got = i + 1; });
  let pay = got === 0 ? NO_MEDAL : got <= had ? list[got - 1].again : 0; for (let i = had; i < got; i++) pay += list[i].first; // new medals pay their first-time prize, skipped ones included
  const best = old > 0 && t < old; return { got, fresh: got > had, best, pay: pay + (best ? NEW_BEST : 0) };
}
// the medal to chase right now: the next one you do not have, or the best one still possible
export function chase(road, t, had) { const list = MEDALS[road] || []; let i = Math.min(had, list.length - 1); while (i >= 0 && t >= goal(road, i)) i--; return i < 0 ? null : { name: list[i].name, t: goal(road, i), i }; }

// Your car's class in the tuning shop. The score is pounds per horsepower (lower is faster), and good parts lower it a little more.
//   under: the car is in this class when its score is under this number. The first one that fits wins
export const CLASSES = [
  { name: 'S', under: 5.5, color: '#e04a3a' },
  { name: 'A', under: 8, color: '#f08a24' },
  { name: 'B', under: 10.5, color: '#3f6df0' },
  { name: 'C', under: 13.5, color: '#3fae5a' },
  { name: 'D', under: Infinity, color: '#a9b0b8' },
];
// How much each part takes off the score. 0.08 is 8 percent
export const CLASS_PARTS = { stickyTires: 0.08, semiSlicks: 0.07, coilovers: 0.04, swayBars: 0.01, brakes: 0.02 };
