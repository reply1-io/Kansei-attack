// The tuning shop's catalog, the way Art of Touge lays it out. Every part, what it costs in CR, and what it says on the card.
// To change a price or a description, change it here. The first choice in each list is what the car comes with, and is free.
// [name on the save, words on the button, price, description]
export const OPTIONS = {
  // ---- wheels and tires
  stickyTires: [[0, 'Stock', 0, 'Everyday tires. They fade when you push too hard.'], [1, 'Sticky tires', 2000, 'More grip everywhere. Opens treadwear (lower grips more), widths, sidewall and stretch.']],
  wheels: [[0, 'Stock', 0, 'The factory 14 inch basket weaves.'], [1, 'Aftermarket', 2000, 'All the rims below, sizes from 14 to 20 inch, and offset.']],
  // ---- suspension
  coilovers: [[0, 'Stock', 0, 'Stock struts and springs. Nothing to adjust.'], [1, 'Coilovers', 4000, 'With camber plates. Opens height, camber, springs and damping at each end.']],
  swayBars: [[0, 'Stock', 0, ''], [1, 'Adjustable', 1000, 'Less lean, and a way to choose which end slides first.']],
  strutF: [[0, 'None', 0, ''], [1, 'Fitted', 250, '']], strutR: [[0, 'None', 0, ''], [1, 'Fitted', 250, '']],
  cage: [[0, 'None', 0, ''], [1, 'Roll cage', 1500, 'Stiffens the whole car by 30%: less lean, less dive, quicker to react. You can see it through the windows. Pick its color in Paint.']],
  // ---- brakes and steering
  brakes: [['stock', 'Stock', 0, 'Fine for the road.'], ['bbk', 'Big brake kit', 2400, '4-pot calipers and bigger discs. About 30% more bite.']],
  handbrake: [['stock', 'Stock', 0, 'Cable handbrake. Good enough to tuck the tail in.'], ['hydro', 'Hydraulic', 300, 'Locks the rears instantly and hard. Made for drift entries.']],
  angle: [['stock', 'Stock', 0, '36 degrees of steering lock.'], ['kit', 'Angle kit', 650, 'Modified knuckles. 48 degrees, to hold bigger angles.'], ['full', 'Full lock', 1300, '58 degrees. Huge angle, twitchy at speed.']],
  // ---- engine
  engine: [['m20', 'M20B25', 0, 'The 325i\'s own straight six.'], ['s14', 'S14B23', 8000, 'From the BMW M3 (E30). Four cylinders that love to rev.'], ['k20', 'K20A', 9000, 'From the Honda Integra Type R. Light, and screams to 8,400.'], ['k24', 'K24A2', 7000, 'From the Acura TSX. Less scream than the K20, a lot more shove everywhere.'], ['1jz', '1JZ-GTE', 14000, 'From the Toyota Chaser. Factory turbo, huge torque in the middle.'], ['s50', 'S50B32', 16000, 'From the BMW E36 M3 Evolution. Torque everywhere.'], ['s54', 'S54B32', 20000, 'From the BMW E46 M3. A throttle body per cylinder and an 8,000 redline.'], ['4age20', '4A-GE 20V', 6000, 'The Black Top, from a later Corolla Levin. Five valves and a throttle body per cylinder, to 8,200.'], ['sr20', 'SR20DET', 11000, 'From the Nissan Silvia. A 2.0 with a factory turbo and torque the Trueno never had.'], ['f129', 'Tipo F129', 30000, 'From the Ferrari F355. A flat-plane V8. Yes, really.']],
  intake: [['stock', 'Stock airbox', 0, 'Quiet factory airbox and paper filter.'], ['pod', 'Pod filter', 120, 'Open cone filter. A little more up top and an audible gulp of air.'], ['itb', 'ITBs', 2800, 'Individual throttle bodies. About 15 more hp and a deep howl.']],
  cams: [['stock', 'Stock cams', 0, 'A smooth idle and torque from low down.'], ['street', 'Street cams', 900, 'About 8% more power up top for a little torque lost low down.'], ['track', 'Track cams', 1900, 'About 16% more power up top. Soft low down, and a lumpy idle.']],
  internals: [['stock', 'Stock internals', 0, 'Fine as it comes, but boost would break it.'], ['forged', 'Forged internals', 2500, 'Forged pistons and rods. You need these before a turbo.']],
  turbo: [['none', 'None', 0, 'Smooth and predictable.'], ['small', 'Small turbo', 3500, 'Spools early. About 45% more torque, with gentle lag.'], ['big', 'Big turbo', 5500, 'Nothing below 4,000 rpm, then it doubles the torque.'], ['super', 'Supercharger', 4800, 'No lag. About 35% more torque all the way round.']],
  bov: [['flutter', 'Flutter', 0, ''], ['bov', 'Blow-off valve', 220, '']],
  ecu: [['stock', 'Stock ECU', 0, 'The factory map.'], ['tuned', 'Tuned ECU', 1800, 'Raise the rev limit, set how the limiter bounces, and set the pops and flames.']],
  exhaust: [['stock', 'Stock', 0, 'Quiet, with the odd pop when you lift off.'], ['street', 'Street', 650, 'Deeper tone, crackles on shifts and lift-off.'], ['race', 'Race', 1100, 'Straight-through race pipe. The loudest one.']],
  diff: [['lsd', 'Limited slip', 0, 'What the 325i came with. Keeps both rears driving.'], ['open', 'Open', 150, 'The inside rear spins up out of tight corners.'], ['welded', 'Welded', 250, 'Both rears locked together. Snaps into slides and holds them.']],
  gearbox: [['stock', 'Stock manual', 0, 'Getrag 5 speed.'], ['close', 'Close ratio', 1600, 'Gears packed together. Stays in the power, runs out of speed sooner.'], ['seq', 'Sequential', 5000, 'Every shift takes about a third of the time.']],
  // ---- the outside
  booth: [[0, 'Factory white', 0, ''], [1, 'Custom paint', 1000, '']],
  // the sport kit: your own lip, skirts and spoiler
  lip: [['none', 'None', 0, ''], ['sport', 'Sport lip', 250, 'Wraps around the bottom of the front bumper.']],
  side: [['none', 'None', 0, ''], ['sport', 'Sport skirts', 550, 'Run along the bottom of the doors, from wheel to wheel.']],
  wing: [['none', 'None', 0, ''], ['sport', 'Sport spoiler', 300, 'Grows out of the trunk lid. +50 lb of downforce on the rear at 100 mph.']],
  rear: [['stock', 'Stock', 0, '']],
  front: [['stock', 'Stock', 0, '']],
  fvent: [[0, 'None', 0, ''], [1, 'Fender vents', 200, 'Two slots behind each front wheel. Looks only. Your paint and livery show through.']],
  hvent: [[0, 'None', 0, ''], [1, 'Hood vent', 300, 'A wide vent in the middle of the hood. Looks only. Your paint and livery show through.']],
  tow: [['none', 'None', 0, ''], ['front', 'Front', 40, ''], ['both', 'Front and rear', 70, '']],
  pins: [[0, 'None', 0, ''], [1, 'Fitted', 60, '']],
  numbers: [[0, 'None', 0, ''], [1, 'Fitted', 40, '']],
  banner: [['none', 'None', 0, ''], ['dark', 'Dark', 0, ''], ['white', 'White', 0, '']],
};
// What each group is called on your parts list
export const KIND = { stickyTires: 'Tires', wheels: 'Wheels', coilovers: 'Suspension', swayBars: 'Sway bars', strutF: 'Front strut bar', strutR: 'Rear strut bar', cage: 'Roll cage', brakes: 'Brakes', handbrake: 'Handbrake', angle: 'Steering angle', engine: 'Engine swap', intake: 'Intake', cams: 'Cams', internals: 'Internals', turbo: 'Boost', bov: 'Lift-off', exhaust: 'Exhaust', diff: 'Differential', gearbox: 'Gearbox', ecu: 'ECU', booth: 'Paint', lip: 'Front lip', side: 'Side skirts', wing: 'Spoiler', rear: 'Rear bumper', front: 'Front bumper', fvent: 'Fender vents', hvent: 'Hood vent', tow: 'Tow hook', pins: 'Hood pins', numbers: 'Number boards', banner: 'Screen banner' };
// Downforce in pounds at 100 mph, and how much lift you get for each bit of drag. Same numbers as Art of Touge.
export const AERO = { sport: { lb: 50, end: 'rear', ld: 6 } };
// The engines you can swap in: torque in Nm at each rpm, how quickly it revs (lower is quicker), weight, and its voice
export const ENGINES = {
  s14: { hp: 195, voice: 's14', kg: 145, inertia: 0.15, idle: 945, limiter: 7300, torque: [[0, 100], [800, 150], [1500, 175], [2500, 200], [3500, 220], [4000, 230], [4750, 240], [5500, 233], [6000, 224], [6750, 206], [7250, 190], [7500, 178], [8000, 150]], liters: 2.3 },
  k20: { hp: 217, voice: 'k20', kg: 140, inertia: 0.13, idle: 845, limiter: 8600, torque: [[0, 95], [800, 130], [1500, 148], [2500, 163], [3500, 173], [4500, 178], [5500, 179], [5800, 186], [6500, 199], [7000, 206], [7600, 202], [8000, 194], [8400, 182], [8600, 174], [9000, 150]], liters: 2 },
  '1jz': { hp: 276, voice: 'jz1', kg: 200, inertia: 0.2, idle: 745, limiter: 7100, torque: [[0, 160], [800, 210], [1500, 290], [2400, 378], [3500, 378], [4500, 372], [5500, 345], [6200, 317], [6800, 285], [7000, 272], [7500, 230]], liters: 2.5 },
  s50: { hp: 317, voice: 's50', kg: 200, inertia: 0.17, idle: 895, limiter: 7650, torque: [[0, 150], [800, 220], [1500, 280], [2500, 330], [3250, 350], [4500, 345], [5500, 335], [6500, 318], [7400, 305], [7650, 290], [8000, 250]], liters: 3.2 },
  s54: { hp: 333, voice: 's54', kg: 215, inertia: 0.11, idle: 895, limiter: 8050, torque: [[0, 150], [800, 215], [1500, 270], [2500, 315], [3500, 340], [4900, 365], [6000, 355], [7000, 335], [7900, 302], [8050, 290], [8500, 240]], liters: 3.2 },
  f129: { hp: 375, voice: 'f129', kg: 170, inertia: 0.14, idle: 1045, limiter: 8600, torque: [[0, 140], [1000, 200], [2000, 250], [3000, 290], [4000, 320], [5000, 345], [6000, 363], [7000, 355], [7500, 345], [8250, 323], [8600, 305], [9000, 270]], liters: 3.5 },
  '4age20': { hp: 160, voice: '4age20', kg: 120, inertia: 0.1, idle: 895, limiter: 8300, torque: [[0, 75], [800, 102], [1500, 120], [2500, 136], [3500, 147], [4500, 156], [5600, 162], [6500, 158], [7200, 153], [7800, 146], [8200, 136], [8300, 132], [8800, 108]], liters: 1.6 },
  sr20: { hp: 205, voice: 'sr20', kg: 160, inertia: 0.16, idle: 845, limiter: 7300, torque: [[0, 110], [800, 150], [1500, 185], [2500, 245], [3200, 270], [4000, 274], [5000, 262], [6000, 243], [6500, 222], [7000, 195], [7300, 178], [7800, 140]], liters: 2 },
  k24: { hp: 200, voice: 'k24a', kg: 155, inertia: 0.15, idle: 795, limiter: 7300, torque: [[0, 110], [800, 150], [1500, 178], [2500, 205], [3500, 218], [4500, 232], [5500, 224], [6000, 220], [6800, 209], [7100, 198], [7300, 190], [7800, 160]], liters: 2.4 },
};
export const REV_MAX = 1750; // the most a tuned ECU can add to the rev limit
export const stockEngine = { kg: 175 }; // what the engine your car came with weighs
export const STRIPES = [['twin', 'Twin stripes'], ['center', 'Center stripe'], ['side', 'Side stripe']], PANELS = [['roof', 'Roof'], ['hood', 'Hood'], ['lower', 'Lower body']];

export const FIT0 = Object.fromEntries(Object.entries(OPTIONS).map(([k, l]) => [k, l[0][0]]));
export const option = (k, v) => OPTIONS[k].find((o) => String(o[0]) === String(v));
export const price = (k, v) => { const o = option(k, v); return o ? o[2] : 0; };
export const owns = (save, k, v) => price(k, v) === 0 || !!save.own[k + '_' + v];
export const cart = (save) => Object.keys(OPTIONS).filter((k) => !owns(save, k, save.fit[k])).map((k) => ({ key: k, value: save.fit[k], price: price(k, save.fit[k]) }));
// Parts the shop no longer sells. Anyone who had bought one gets this much CR back when their save loads
export const REFUND = { bore_big: 4500, front_late: 450, front_euro: 400, front_front: 520, lip_1: 250, side_sportSide: 550, side_side: 380, rear_euroRear: 400, rear_rear: 480, flares_1: 1800, wing_sportWing: 300, wing_mtech2Wing: 650, wing_track: 900 };
