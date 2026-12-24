// dps is per point of squad power. `evo` names the skill that evolves the weapon at rank 3+.
// Each rank adds `perRank` of base damage, or PER_RANK when a weapon doesn't say.
export const PER_RANK = 0.3;
export const WEAPONS = {
  snowball: {
    name: 'Snowball Blaster', kind: 'shot', dps: 4.0, interval: 0.3, speed: 54, count: 3, life: 1.1,
    desc: 'Fast, accurate snowballs.', tags: ['shot', 'frost'],
    evo: { skill: 'frostbite', name: 'Blizzard Cannon', desc: 'Giant snowballs burst and freeze whole groups.' },
  },
  presents: {
    name: 'Present Scattergun', kind: 'shot', dps: 5.4, interval: 0.8, speed: 46, count: 7, life: 0.95, knock: 0.9,
    desc: 'A lane-wide blast of gifts that shoves people back.', tags: ['shot'],
    evo: { skill: 'ricochet', name: 'Secret Santa', desc: 'Every gift bounces to two more people.' },
  },
  candy: {
    name: 'Candy Cane Minigun', kind: 'shot', dps: 4.6, interval: 0.1, speed: 64, count: 1, life: 0.92,
    desc: 'A rapid stream of peppermint. One cane, one customer.', tags: ['shot'],
    evo: { skill: 'sugarRush', name: 'Peppermint Storm', desc: 'Never slows down. Sugar Rush triples fire rate.' },
  },
  fruitcake: {
    name: 'Fruitcake Launcher', kind: 'lob', dps: 4.1, perRank: 0.2, interval: 0.6, radius: 2.5,
    desc: 'Dense cake, big splash.', tags: ['blast'],
    evo: { skill: 'cluster', name: 'Grandma’s Revenge', desc: 'A bigger blast that throws off twice the crumbs.' },
  },
  lights: {
    name: 'Twinkle-Light Coil', kind: 'chain', dps: 3.3, interval: 0.65, chain: 4, range: 52,
    desc: 'Light strings that zap along your lane, target to target.', tags: ['volt'],
    evo: { skill: 'tinsel', name: 'The Whole Block', desc: 'Chains to the entire crowd and never loses charge.' },
  },
  cocoa: {
    name: 'Cocoa Thrower', kind: 'cone', dps: 5.5, perRank: 0.2, interval: 0.14, range: 24,
    desc: 'The one short-range weapon: a spray that hits everyone near you in the lane.', tags: ['heat'],
    evo: { skill: 'marshmallow', name: 'Volcano Cocoa', desc: 'Longer reach, and the heat spreads.' },
  },
  nosebeam: {
    name: 'Red-Nose Beam', kind: 'beam', dps: 3.0, interval: 0.12, range: 58, exclusive: true,
    desc: 'A beam that lights up the whole lane at once.', tags: ['volt'],
    evo: { skill: 'niceList', name: 'Lighthouse Nose', desc: 'The beam no longer fades with distance and shines into the next lanes.' },
  },
  halo: {
    name: 'Guiding Light', kind: 'beam', dps: 2.8, interval: 0.12, range: 58, exclusive: true, hitsAir: true,
    desc: 'A steady light down the whole lane. Reaches flyers too.', tags: ['volt'],
    evo: { skill: 'cocoaBreak', name: 'Light of the World', desc: 'Never fades with distance and shines into the next lanes.' },
  },
  // Handed out on arrival in hell. Sits beside the other weapons without using up a slot.
  topper: {
    name: 'Tree-Topper Launcher', kind: 'air', dps: 3.4, interval: 0.6, range: 46, exclusive: true, hitsAir: true,
    desc: 'Homing stars for anything with wings, in your lane or one beside it.', tags: ['blast'],
    evo: { skill: 'bigBow', name: 'Star of Wonder', desc: 'Stars burst on impact, catching flyers and the crowd below.' },
  },
};
/** Weapons that count towards the limit and share the crew's fire. */
export const ground = (run) => run.weapons.filter((w) => WEAPONS[w.id].kind !== 'air');
export const MAX_WEAPONS = 3;
export const MAX_WEAPON_RANK = 5;
