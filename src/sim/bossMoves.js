import { laneAt } from './director.js';

/**
 * Boss attacks. Each gets a context and returns seconds until the next move.
 *   lane, lanes   where the crew is, and how many lanes there are
 *   warn          telegraph time for this day
 *   hit(l, t, o)  mark lane l to be struck in t seconds
 *   roll(l, type, v, delay)  send something down lane l
 * tests/bosses.test.js proves each one can be dodged from every lane.
 */
const near = (c, reach = 1) => { // a lane within reach of the crew, never its own
  const opts = [];
  for (let l = Math.max(0, c.lane - reach); l <= Math.min(c.lanes - 1, c.lane + reach); l++) if (l !== c.lane) opts.push(l);
  return c.rng.pick(opts);
};
const all = (c) => Array.from({ length: c.lanes }, (_, i) => i);

export const MOVES = {
  slam(c) { c.hit(c.lane, c.warn); if (c.half) c.hit(near(c), c.warn + (c.lanes === 2 ? 0.7 : 0)); return 2.7; },

  /** Everything around the crew except one gap. */
  barrage(c) {
    const lo = Math.max(0, c.lane - 2), hi = Math.min(c.lanes - 1, c.lane + 2), free = c.rng.int(lo, hi);
    for (let l = lo; l <= hi; l++) if (l !== free) c.hit(l, c.warn + 0.15);
    return 2.6;
  },

  sweep(c) {
    const flip = c.rng.chance(0.5), gap = 1.8 / c.lanes;
    all(c).forEach((i) => c.hit(flip ? c.lanes - 1 - i : i, c.warn + i * gap));
    return 3.6;
  },

  /** Lines up, then runs the length of the lane and back. */
  charge(c) { c.boss.charge = { t: 0, warn: c.warn, x: c.laneX(c.lane) }; c.hit(c.lane, c.warn + 0.42, { drop: null }); if (c.half) c.hit(near(c), c.warn + (c.lanes === 2 ? 1.1 : 0.42)); return 3.4; },

  /** Vanishes, reappears elsewhere, and leaves impostors behind. */
  blink(c) {
    const from = c.boss.x, l = near(c, 2);
    for (let i = 0; i < 3 + c.lanes; i++) c.add('miniSanta', c.laneX(i % c.lanes), c.boss.z + 0.5 + Math.floor(i / c.lanes) * 1.2);
    c.boss.x = c.boss.px = c.boss.targetX = c.laneX(l);
    c.emit('blink', { from, x: c.boss.x, z: c.boss.z });
    return 1.7;
  },

  /** Outer lanes close in on the middle, then the middle goes. */
  pincer(c) {
    const m = (c.lanes - 1) / 2;
    for (const l of all(c)) c.hit(l, l === m ? c.warn + m * 0.42 + 0.95 : c.warn + (m - Math.abs(l - m)) * 0.42);
    return 4.4;
  },

  /** Two fast, low shots down separate lanes. */
  golf(c) {
    c.roll(c.lane, 'golfball', 21, 0.75);
    c.roll(near(c, 2), 'golfball', 21, 1.15);
    if (c.half) c.roll(c.lane, 'golfball', 21, 1.9);
    return 2.9;
  },

  /** A quick patter of coins that follows the crew. */
  coins(c) {
    const n = c.half ? 8 : 6;
    let l = c.lane;
    for (let i = 0; i < n; i++) { c.hit(l, c.warn * 0.85 + i * 0.36); l = Math.max(0, Math.min(c.lanes - 1, l + c.rng.pick([-1, 1]))); }
    return c.warn + n * 0.36 + 0.7;
  },

  /** Past, Present and Yet to Come take a lane each. One lane is always left clear. */
  ghosts(c) {
    const lanes = c.rng.shuffle(all(c).filter((l) => l !== c.lane)).slice(0, Math.min(2, c.lanes - 2));
    [c.lane, ...lanes].forEach((l, i) => c.roll(l, `ghost${i}`, 11, 0.5 + i * 0.6));
    return 3.6;
  },

  /** Reaches for the crew's lane. If it lands, the boss heals. */
  steal(c) { c.hit(c.lane, c.warn, { heal: 0.05 }); if (c.half) c.hit(near(c, 2), c.warn + 0.5, { heal: 0.05 }); return 2.4; },

  /** Jumps on the crew: a wide landing, so one step is not enough. */
  leap(c) {
    c.boss.charge = { t: 0, warn: c.warn + 0.1, x: c.laneX(c.lane), jump: true };
    for (const l of all(c)) if (Math.abs(l - c.lane) <= (c.lanes > 3 ? 1 : 0)) c.hit(l, c.warn + 0.52, { drop: null });
    return 3.5;
  },

  roll(c) {
    c.roll(c.lane, 'snowroll', 13, 0.5);
    c.roll(near(c, 2), 'snowroll', 13, 1.1);
    if (c.half) c.roll(near(c, 1), 'snowroll', 13, 2.1);
    return 3.3;
  },

  /** Every other lane, then the rest. */
  checker(c) {
    const odd = c.lane % 2;
    for (const l of all(c)) c.hit(l, l % 2 === odd ? c.warn : c.warn + 0.85);
    if (c.half) for (const l of all(c)) if (l % 2 === odd) c.hit(l, c.warn + 1.7);
    return c.half ? 4.2 : 3.4;
  },

  /** A chain dragged across the street and straight back. */
  whip(c) {
    const flip = c.rng.chance(0.5), gap = 1.9 / c.lanes, back = c.warn + 1.9 + 0.75;
    all(c).forEach((i) => { const l = flip ? c.lanes - 1 - i : i; c.hit(l, c.warn + i * gap); c.hit(l, back + (c.lanes - 1 - i) * gap); });
    return 6;
  },

  /** Thrust down the middle, then a slash to both sides. */
  sabre(c) {
    c.hit(c.lane, c.warn * 0.9);
    for (const l of [c.lane - 1, c.lane + 1]) if (l >= 0 && l < c.lanes) c.hit(l, c.warn * 0.9 + 0.7);
    return 2.9;
  },

  swarm(c) {
    const lanes = c.rng.shuffle(all(c)).slice(0, Math.ceil(c.lanes / 2)), n = Math.min(54, 18 + c.day * 3);
    for (let i = 0; i < n; i++) { const l = lanes[i % lanes.length], k = Math.floor(i / lanes.length); c.add(c.def.adds, c.laneX(l) + [-0.75, 0, 0.75][k % 3], c.boss.z + 1 + Math.floor(k / 3) * 0.9); }
    return 3;
  },

  /** The whole street, except a gap that then shifts by one. */
  avalanche(c) {
    const a = c.rng.chance(0.4) ? c.lane : near(c, 2), b = a === 0 ? 1 : a === c.lanes - 1 ? a - 1 : a + c.rng.pick([-1, 1]);
    for (const l of all(c)) { if (l !== a) c.hit(l, c.warn + 0.2); if (l !== b) c.hit(l, c.warn + 1.25); }
    return 4.4;
  },

  /** Beams on fixed lanes, stepping sideways. */
  laser(c) {
    const step = c.rng.pick([-1, 1]);
    for (let k = 0; k < (c.half ? 3 : 2); k++) for (const l of all(c)) if ((((l - c.lane - k * step) % 3) + 3) % 3 === 0) c.hit(l, c.warn + k * 0.8, { drop: 'laser' });
    return c.half ? 4.1 : 3.4;
  },

  /** Three prongs, then the gaps between them. */
  trident(c) {
    for (const l of all(c)) { const d = Math.abs(l - c.lane); if (d === 0 || d === 2) c.hit(l, c.warn); else if (d === 1) c.hit(l, c.warn + 0.85); }
    if (c.half) for (const l of all(c)) if (Math.abs(l - c.lane) % 2 === 0) c.hit(l, c.warn + 1.7);
    return c.half ? 4 : 3.2;
  },

  /** Rows of fire down the whole street. The way through moves one lane each time. */
  inferno(c) {
    let gap = near(c, 2);
    for (let r = 0; r < (c.half ? 4 : 3); r++) {
      for (const l of all(c)) if (l !== gap) c.hit(l, c.warn + 0.2 + r * 0.95);
      gap = gap === 0 ? 1 : gap === c.lanes - 1 ? gap - 1 : gap + c.rng.pick([-1, 1]);
    }
    return c.half ? 5.6 : 4.8;
  },

  brimstone(c) {
    const order = c.rng.shuffle(all(c).filter((l) => l !== c.lane));
    [c.lane, ...order].slice(0, Math.min(c.lanes - 1, c.half ? 5 : 4)).forEach((l, i) => c.roll(l, 'brimstone', 15, 0.6 + i * 0.5));
    return 4;
  },

  flyers(c) {
    for (let i = 0; i < (c.half ? 6 : 4); i++) c.add(i % 3 === 2 ? 'vulture' : 'flimp', c.laneX(c.rng.int(0, c.lanes - 1)), c.boss.z + 4 + i * 3.5);
    return 3;
  },

  vans(c) {
    const lanes = c.rng.shuffle(all(c)).slice(0, Math.max(1, Math.floor(c.lanes / 2)));
    lanes.forEach((l, i) => c.roll(l, 'van', 14, 0.7 + i * 0.7));
    return 3.6;
  },

  adds(c) {
    const n = Math.min(40, c.lanes * (2 + Math.floor(c.day / 3)));
    for (let i = 0; i < n; i++) c.add(i % 4 === 3 ? 'runner' : c.def.adds, c.laneX(i % c.lanes) + c.rng.range(-0.5, 0.5), c.boss.z + 1.5 + Math.floor(i / c.lanes) * 1.1);
    return 2.5;
  },
};

/** Where a boss drifts between moves: one lane at a time, so the crew can follow. */
export function drift(boss, lanes, laneX, rng) {
  const l = laneAt(boss.targetX, lanes);
  return laneX(l === 0 ? 1 : l === lanes - 1 ? l - 1 : l + (rng.chance(0.5) ? 1 : -1));
}
