// The rival teams, weakest first. Each one owns a road. Beat all three drivers, boss last, and the road is yours. Change anything here, save, done.
//   road: the road they own.  car: what they drive (a car from js/cars.js)
//   drivers, easiest first:
//     pace:  how much of the car he uses, 1 is everything the tires have
//     fight: how hard he fights you for the road, 1 is a proper boss. Low ones leave you room
//     power: only The Kansei Runners have more than your car. 1.1 is 10% more, 1.2 is 20%
//     first / again: CR for beating him, the first time and after that
//   livery: made in the game's own livery maker and copied out with "Copy it for a team". null is plain paint
import { cleanArt } from './livery.js';
const vin = (o) => ({ x: 0, y: 0, w: 0.4, h: 0.4, r: 0, k: 0, c: '#ececec', o: 1, ...o });
const runners = () => { const side = (s) => [vin({ s: 'blade', x: -s * 1.35, y: 0.55, w: 1.5, h: 0.62, c: '#d4571c', p: s > 0 ? 1 : 0 }), vin({ s: 'slashes', x: s * 0.72, y: 0.52, w: 0.9, h: 0.74, p: s > 0 ? 0 : 1 }), vin({ t: 'KANSEI', f: 'tall', x: -s * 0.1, y: 0.66, w: 0.78, h: 0.21 }), vin({ t: 'RUNNERS', f: 'tall', x: -s * 0.1, y: 0.43, w: 0.78, h: 0.15, c: '#d4571c' })];
  return { L: side(-1), R: side(1), T: [vin({ s: 'pin', y: 0.45, w: 5.4, h: 0.3, c: '#d4571c' }), vin({ s: 'kansei', x: 1.35, y: -0.1, w: 0.72, h: 0.36, r: -90 }), vin({ t: 'KANSEI RUNNERS', f: 'tall', x: 0.33, w: 1.0, h: 0.12, r: -90, d: 1 }), vin({ t: 'KANSEI RUNNERS', f: 'tall', x: -1.02, w: 0.95, h: 0.11, r: 90, d: 1 })], B: [vin({ t: 'KANSEI RUNNERS', f: 'tall', y: 0.79, w: 0.9, h: 0.1 })] }; };
export const TEAMS = [
  { id: 'night', name: 'Night Shift', road: 'kuromori', car: 'civic', about: 'They clock out at midnight and drive straight here. Old Civics, no money, plenty of heart.',
    look: { paint: '#d9dbd6', rim: 'teardrop', color: 'silver', trim: '#1f3a78', fit: { lip: 'sport' } }, livery: null,
    drivers: [{ name: 'Kenta', say: 'First month in the club. Brakes early, leaves you room.', pace: 0.62, fight: 0.25, first: 1500, again: 400 }, { name: 'Mori', say: 'Knows the road, not the limit.', pace: 0.68, fight: 0.35, first: 2000, again: 500 }, { name: 'Boss Tetsu', say: 'Runs the night shift and this road. He will not just let you by.', pace: 0.74, fight: 0.5, first: 3000, again: 800 }] },
  { id: 'snake', name: 'Snakebite', road: 'hebi', car: 'e30', about: 'Hairpin people. Nine corners in a row and they know every one of them.',
    look: { paint: '#1d4a2c', rim: 'rpf1', color: 'gold', trim: '#d4a843', fit: { lip: 'sport' } }, livery: null,
    drivers: [{ name: 'Aki', say: 'Quick hands. Gives up the inside if you are brave.', pace: 0.78, fight: 0.55, first: 2500, again: 600 }, { name: 'Jun', say: 'Starts looking for a gap the moment he sees your bumper.', pace: 0.82, fight: 0.65, first: 3000, again: 800 }, { name: 'Boss Hebi', say: 'Named after the road. He strikes on the brakes.', pace: 0.87, fight: 0.75, first: 4500, again: 1100 }] },
  { id: 'ghost', name: 'Ghost Line', road: 'kasumi', car: 'e30', about: 'You see their lights in the mist, then they are next to you. Their road is so narrow that getting past is half the fight.',
    look: { paint: '#8f969c', rim: 'watanabe', color: 'gunmetal', trim: '#2c2d31', fit: { lip: 'sport', side: 'sport', wing: 'sport' } }, livery: null,
    drivers: [{ name: 'Yuki', say: 'Smooth and hard to shake.', pace: 0.9, fight: 0.8, first: 4000, again: 1000 }, { name: 'Kage', say: 'Lives in your mirrors. Waits for one mistake.', pace: 0.94, fight: 0.9, first: 5000, again: 1200 }, { name: 'Boss Oni', say: 'Uses everything the car has, and all of the road.', pace: 1, fight: 1, first: 8000, again: 2000 }] },
  { id: 'moon', name: 'Half Moon', road: 'tsukikage', car: 'civic', about: 'Up one side and down the other, every clear night. Calm, until you are in front of them.',
    look: { paint: '#1f2f5c', rim: 'te37', color: 'silver', trim: '#c9ccd1', fit: { lip: 'track', side: 'track', wing: 'sport' } }, livery: null,
    drivers: [{ name: 'Sora', say: 'As good as the last boss, with more room to come at you.', pace: 0.94, fight: 1, first: 6000, again: 1500 }, { name: 'Rei', say: 'Beside you before you see her move.', pace: 0.97, fight: 1.15, first: 7000, again: 1800 }, { name: 'Boss Tsuki', say: 'Dives into gaps that are not there yet.', pace: 1, fight: 1.3, first: 10000, again: 2500 }] },
  { id: 'kansei', name: 'The Kansei Runners', road: 'oboro', car: 'e30', final: true, about: 'The best there is. More power than you, so you win it in the corners: brake late, get on the gas early, and carry it down the straights. Attack Kansei.',
    look: { paint: '#1b1c1f', rim: 'te37', color: 'bronze', trim: '#ececec', tow: '#d4571c', fit: { lip: 'sport', side: 'sport', wing: 'sport' } }, livery: { art: runners() },
    drivers: [{ name: 'Shiro', say: 'Their weakest driver. He would be the boss anywhere else.', pace: 1, fight: 1.25, power: 1.1, first: 9000, again: 2200 }, { name: 'Ren', say: 'You will hear him pull away on the straights. Take it back on the brakes.', pace: 1, fight: 1.4, power: 1.15, first: 12000, again: 3000 }, { name: 'Boss Kansei', say: 'King of the mountain. Take it from him.', pace: 1, fight: 1.5, power: 1.2, first: 25000, again: 5000 }] },
];
export const teamOf = (id) => TEAMS.find((t) => t.id === id), ownerOf = (road) => TEAMS.find((t) => t.road === road);
// what is saved for each team: beat, how many of them you have beaten in order, and pal: true if you made friends, false if you sent them home
export const cleanTeams = (q) => Object.fromEntries(TEAMS.map((t) => { const v = (q && q[t.id]) || {}, beat = Math.max(0, Math.min(t.drivers.length, Math.floor(+v.beat) || 0)); const pal = beat === t.drivers.length && typeof v.pal === 'boolean' ? v.pal : null; return [t.id, { beat, pal, join: pal && [0, 1, 2].includes(v.join) ? v.join : null, lost: beat === t.drivers.length && !pal && v.lost === true, def: Math.max(0, Math.floor(+v.def) || 0) }]; })); // lost: they took the road back. def: how many times you have defended it
// ---- defending. A team you beat, and did not befriend, comes back for its road now and then
export const held = (S, t) => beaten(S, t) && !S[t.id].lost;
export const canCall = (S) => TEAMS.filter((t) => beaten(S, t) && S[t.id].pal !== true);
export const cleanSiege = (S, q) => { const back = TEAMS.find((t) => S[t.id].lost); return back ? back.id : canCall(S).some((t) => t.id === q) ? q : ''; }; // the one team that wants its road back right now, or ''
// who they send: each driver in turn, a bit quicker and pushier than when you beat him, but never with a better car than he had
export function defender(S, t) { const n = S[t.id].def, i = n % t.drivers.length, d = t.drivers[i], up = 1 + Math.min(3, Math.floor(n / 3)); return { i, who: { ...d, pace: Math.max(d.pace, Math.min(1, d.pace + 0.03 * up)), fight: d.fight + 0.1 * up }, pay: Math.round(d.again * 1.5 / 50) * 50 }; } // join: which of them joined the JUNKIES
export const beaten = (S, t) => S[t.id].beat >= t.drivers.length;
export const teamOpen = (S, t) => { const i = TEAMS.indexOf(t); return !i || beaten(S, TEAMS[i - 1]); };
export const driverOpen = (S, t, i) => teamOpen(S, t) && i <= S[t.id].beat;
export const roadsHeld = (S) => TEAMS.filter((t) => held(S, t)).length;
// everything his car wears, the way the paint booth wants it
export function lookOf(t) { const L = t.look, v = t.livery || {}; return { rim: L.rim, color: L.color, paint: v.paint || L.paint, livery: v.livery || [], stripe: v.stripe || '#111111', panel: v.panel || '#111111', lipColor: L.trim, sideColor: L.trim, wingColor: L.trim, towColor: L.tow || L.trim, number: 1, numberW: 0.4, numberH: 0.3, art: cleanArt(v.art) }; }
