// Every car you can own. To add one: its numbers here, and its body and pictures in cars/ (made from a Car Builder file).
import { E30, STOCK } from './physics.js';
import { OPTIONS, FIT0, stockEngine } from './catalog.js';
import { SIZES } from './numbers.js';
// 1989 Honda Civic SiR (EF9). Front wheel drive, light, and 61% of it sits on the front tires. Published numbers, the same ones Art of Touge uses
export const EF = {
  name: 'Civic SiR', drive: 'fwd', mass: 1040, inertia: [1150, 1400, 380], front: 1.015, rear: -1.585, trackF: 1.37, trackR: 1.365, cgHeight: 0.5, rollCenter: [0.07, 0.1],
  dragArea: 0.62, maxSteer: 0.646, wheelInertia: 0.85, torque: [[0, 65], [800, 90], [1500, 104], [2500, 117], [3500, 125], [4500, 130], [5200, 131], [5500, 138], [6000, 145], [7000, 150], [7600, 148], [8000, 141], [8200, 136], [8600, 116]],
  engineInertia: 0.11, friction: 15, frictionPerRpm: 0.006, idle: 795, redline: 8100, limiter: 8200, resume: 7950, gears: [3.23, 1.9, 1.36, 1.034, 0.787], close: [3.23, 2.11, 1.63, 1.31, 1.09], reverse: 3.153, final: 4.4, efficiency: 0.92, clutch: 240,
  brakeF: 1450, brakeR: 560, bias: 0.72, handbrake: 1500, lsdPreload: 60, lsdLock: 0.3, liters: 1.6, box: { x: 0.79, front: 1.72, rear: -2.26 },
};
// 1985 Toyota Sprinter Trueno GT-Apex (AE86) hatch. Rear wheel drive, a live rear axle, and 53% of it on the front tires. Published numbers
export const AE86 = {
  name: 'Trueno', drive: 'rwd', mass: 1000, inertia: [1180, 1380, 370], front: 1.152, rear: -1.3, trackF: 1.355, trackR: 1.345, cgHeight: 0.49, rollCenter: [0.07, 0.17],
  dragArea: 0.61, maxSteer: 0.66, wheelInertia: 0.85, torque: [[0, 70], [800, 98], [1500, 112], [2500, 124], [3500, 134], [4300, 143], [5200, 149], [6000, 145], [6600, 138], [7000, 131], [7600, 117], [7800, 108], [8200, 90]],
  engineInertia: 0.12, friction: 15, frictionPerRpm: 0.0065, idle: 845, redline: 7600, limiter: 7700, resume: 7450, gears: [3.587, 2.022, 1.384, 1.0, 0.861], close: [3.17, 2.05, 1.52, 1.2, 1.0], reverse: 3.484, final: 4.3, efficiency: 0.9, clutch: 260,
  brakeF: 1440, brakeR: 690, bias: 0.68, handbrake: 1600, lsdPreload: 50, lsdLock: 0.3, liters: 1.6, box: { x: 0.8, front: 1.95, rear: -2.25 },
};
export const CARS = {
  e30: { id: 'e30', name: 'BMW 325i', year: '1987', file: 'e30', kits: 'cars/kits.json', price: 0, about: 'Your first car. Rear wheel drive, 173 hp and a straight six. It slides when you ask it to, and sometimes when you do not.', spec: E30, voice: 'm20', engineKg: 175, rim: ['style5', 'silver'], kit: true, tall: 0.336,
    shift: -0.0135, lamps: { f: [0.63, 0.44, 0.097, 1.77], b: [0.58, 0.15, -2.24] }, pipe: [0.47, -0.27, -2.42], tip: [0.47, 0.235, -2.27], under: [1.36, 3.7, -0.2], board: [0.799, 0.6, -0.12], tow: [1.86, 0.31, -2.27, 0.37], roof: [-1.2, 0.09, 0.62], hood: 0.68, banner: [1.17, 1.34, 0.05, 0.24], swaps: ['s14', 'k20', '1jz', 's50', 's54', 'f129'],
    cage: { L: [0.704, 0.283, 0.9, 0.087], R: [0.704, -0.283, 0.9, 0.087], T: [0.86, -0.043, 1, 0], back: [-1.57, 1.2, 0.9] } /* how the roll cage is stretched to sit in these windows */ },
  civic: { id: 'civic', name: 'Honda Civic SiR', year: '1989', file: 'civic', kits: 'cars/civic-kits.json', stamped: true, opening: [0.402, 0.362, 0.484], chop: { z: -1.7, y: 0.33, to: [0.759, 0.376] }, price: 10000, about: 'The EF you built. Front wheel drive, 158 hp, 2,290 lb, and it screams to 8,100. It pulls itself out of corners instead of sliding out of them.', spec: EF, voice: 'b16', engineKg: 125, rim: ['teardrop', 'silver'], face: 5, kit: true, tall: 0.322,
    shift: -0.19, lamps: { f: [0.64, 0.43, 0.15, 1.66], b: [0.56, 0.235, -2.22] }, pipe: [0.44, -0.2, -2.36], tip: [0.44, 0.31, -2.02], under: [1.3, 3.3, -0.07], board: [0.776, 0.56, -0.1], tow: [1.84, 0.3, -2.0, 0.37], roof: [-1.5, 0.12, 0.5], hood: 0.84, banner: [1.14, 1.28, 0.1, 0.25], swaps: ['k20', 'k24'],
    sizes: { 14: [185, 6, 60], 15: [195, 6.5, 50], 16: [205, 7, 45], 17: [215, 7.5, 40], 18: [225, 8, 35] },
    words: { engine: [['m20', 'B16A', 0, 'The SiR\'s own 1.6. Nothing happens, then VTEC happens.']], gearbox: [['stock', 'Stock manual', 0, 'The SiR 5 speed.']], angle: [['stock', 'Stock', 0, '37 degrees of steering lock.']], wheels: [[0, 'Stock', 0, 'Honda\'s own 14 inch teardrops.']], stickyTires: null },
    lists: { front: [['stock', 'Stock', 0, ''], ['oem', 'OEM bumper', 350, 'One open mouth with no slat across it, side reflectors, a black grill and a badge. Looks only.']],
      lip: [['none', 'None', 0, ''], ['sport', 'Sport lip', 250, 'The low block under the front bumper.'], ['track', 'Track lip', 450, 'The sport lip with a thin block under it, in any color. The lowest one.']],
      side: [['none', 'None', 0, ''], ['sport', 'Sport skirts', 400, 'Hang a bit low between the wheels.'], ['track', 'Track skirts', 650, 'The sport skirts with a thin block along the bottom, in any color.']],
      rear: [['stock', 'Stock', 0, ''], ['chop', 'Chopped', 350, 'The bottom of the rear bumper is cut off, so the muffler hangs out in the open.']],
      wing: [['none', 'None', 0, ''], ['sport', 'Roof wing', 300, 'Sits over the back glass. +50 lb of downforce on the rear at 100 mph.']] },
    diff: [['open', 'Open', 0, 'What it came with. The inside front tire spins on the way out of tight corners.'], ['lsd', 'Limited slip', 900, 'Both front tires pull. It drags you out of corners and tugs at the wheel.'], ['welded', 'Welded', 250, 'Both front tires locked together. It pushes wide on the gas.']] },
  ae86: { id: 'ae86', name: 'Toyota Sprinter Trueno', year: '1985', file: 'ae86', kits: 'cars/ae86-kits.json', price: 8000, about: 'The Hachi-Roku. Rear wheel drive, 128 hp, and 500 lb lighter than the 325i. Slow in a straight line, and always ready to change direction.', spec: AE86, voice: '4age', engineKg: 115, rim: ['watanabe', 'gunmetal'], face: 18, kit: false, tall: 0.335,
    shift: -0.082, lamps: { f: [0.6, 0.54, 0.235, 1.87], b: [0.5, 0.2, -2.22] }, pipe: [0.44, -0.22, -2.3], tip: [0.44, 0.27, -2.06], under: [1.34, 3.6, -0.07], board: [0.806, 0.54, -0.1], tow: [1.98, 0.3, -2.1, 0.33], roof: [-0.9, 0.14, 0.48], hood: 0.74, banner: [1.12, 1.25, 0.12, 0.36],
    pops: 'cars/ae86-pop', heads: [0, -9, 0.1, 0.1], tails: [0.31, 0.66, 0.61, 0.79], swaps: ['4age20', 'sr20', 'k20', 'k24', 's14'],
    sizes: { 14: [185, 5.5, 60], 15: [195, 6.5, 50], 16: [205, 7, 45], 17: [215, 7.5, 40], 18: [225, 8, 35] },
    words: { engine: [['m20', '4A-GE', 0, 'The Hachi-Roku\'s own 1.6 twin cam. Not much torque, but it loves to rev.']], gearbox: [['stock', 'Stock manual', 0, 'The T50 5 speed.']], angle: [['stock', 'Stock', 0, '38 degrees of steering lock.']], diff: [['lsd', 'Limited slip', 0, 'What the GT-Apex came with. Keeps both rears driving.']], wheels: [[0, 'Stock', 0, '14 inch Watanabes, the way it should be.']] } },
};
const first = JSON.parse(JSON.stringify(OPTIONS)), tires = JSON.parse(JSON.stringify(SIZES));
export let CAR = CARS.e30, BASE = E30; // the car you are driving now
// makes the shop, the tire sizes and the stock parts match a car
export function useCar(id) { CAR = CARS[id] || CARS.e30; BASE = CAR.spec; for (const k in first) { let l = JSON.parse(JSON.stringify(first[k])); if (k === 'engine') l = l.filter((o, i) => !i || CAR.swaps.includes(o[0])); for (const w of (CAR.words && CAR.words[k]) || []) { const i = l.findIndex((o) => o[0] === w[0]); if (i >= 0) l[i] = w; } if (k === 'diff' && CAR.diff) l = CAR.diff; if (CAR.lists && CAR.lists[k]) l = CAR.lists[k]; if (!CAR.kit && ['lip', 'side', 'wing'].includes(k)) l = l.slice(0, 1); OPTIONS[k] = l; FIT0[k] = l[0][0]; }
  for (const k in SIZES) delete SIZES[k]; Object.assign(SIZES, CAR.sizes || tires); STOCK.brakeBias = BASE.bias || 0.67; stockEngine.kg = CAR.engineKg; STOCK.tireWidth = SIZES[14][0]; STOCK.rimWidth = SIZES[14][1]; STOCK.sidewall = SIZES[14][2]; return CAR; }
