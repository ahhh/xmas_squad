// Permanent progression: variety first, modest numbers.
export const COMMANDERS = {
  santa:   { name: 'Santa', cost: 0, weapon: 'snowball', desc: 'Steady hands. Starts with the Snowball Blaster and 15 elves.', troops: 15, stats: {} },
  // `starter` leaders are free from the first launch; `skills` are upgrades the run begins with.
  bryce:   { name: 'Silver Bryce', cost: 0, starter: true, weapon: 'lights', desc: 'Brings the Twinkle-Light Coil and his own Nutcracker Guard. Only 12 elves, but they hit 25% harder.', troops: 12, stats: { dmg: 0.25 }, skills: { nutcracker: 1 } },
  mrsClaus:{ name: 'Mrs. Claus', cost: 250, weapon: 'cocoa', desc: 'Brings the Cocoa Thrower. Elves return to work on their own.', troops: 15, stats: { armor: 0.1, dmg: 0.15, regen: 1.5 } },
  yampa:   { name: 'Yampa Dog', cost: 400, weapon: 'fruitcake', desc: 'A very good dog with a Fruitcake Launcher. Gates add 20% more elves, and some customers just follow along.', troops: 12, stats: { gate: 0.2, dmg: 0.2 }, skills: { jingle: 1 } },
};
// Not listed anywhere until found.
COMMANDERS.rudolf = { name: 'Rudolf', cost: 0, hidden: true, weapon: 'nosebeam', desc: 'You found him. His nose lights up the whole lane, straight through the crowd.', troops: 15, stats: { rate: 0.05 } };
// Earned, not hired.
COMMANDERS.jesus = { name: 'Jesus', cost: 0, earn: 'Defeat Satan to unlock', weapon: 'halo', desc: 'Brings the Guiding Light. Lost elves return, and once per run he raises a fallen crew.', troops: 12, stats: { armor: 0.05 } };

export const STARTERS = Object.keys(COMMANDERS).filter((k) => k === 'santa' || COMMANDERS[k].starter);

export const UNLOCKS = {
  weapon_lights:    { name: 'Twinkle-Light Coil', cost: 80,  desc: 'Adds the light strings to the gift pool.' },
  weapon_fruitcake: { name: 'Fruitcake Launcher', cost: 120, desc: 'Adds the launcher to the gift pool.' },
  weapon_cocoa:     { name: 'Cocoa Thrower',      cost: 160, desc: 'Adds the thrower to the gift pool.' },
  reroll:           { name: 'Gift Receipts',      cost: 150, desc: 'Start each run with 2 extra rerolls.' },
  headStart:        { name: 'Early Bird Shift',   cost: 200, desc: 'Start each run with a free upgrade.' },
  naughty:          { name: 'Naughty Mode',       cost: 300, desc: 'Tougher crowds, 75% more cookies. Switch it on before a run.' },
};
export const BASE_WEAPONS = ['snowball', 'presents', 'candy'];
