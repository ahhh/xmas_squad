import { ENEMIES, MODS, BOSSES, bossesFor } from '../data/enemies.js';
import { MAPS, mapFor } from '../data/maps.js';
import { Rng, hashSeed } from '../core/rng.js';

export const LANE_W = 2.6;
export const laneCount = (day) => MAPS[mapFor(day)].lanes;
export const laneX = (i, n) => (i - (n - 1) / 2) * LANE_W;
export const laneAt = (x, n) => Math.max(0, Math.min(n - 1, Math.round(x / LANE_W + (n - 1) / 2)));
export const FINAL_DAY = 12; // Satan
export const LAST_DAY = FINAL_DAY + 9; // the ninth Boxing Day ends the game; after that it is endless
export const dayName = (d) => (d <= FINAL_DAY ? `Day ${d}` : d <= LAST_DAY ? `Boxing Day ${d - FINAL_DAY}` : `Endless Day ${d - LAST_DAY}`);

// Boxing Day is overtime: each value is [the jump on the first one, growth per day after, growth per day in Endless].
export const BOXING = { hp: [2.4, 1.17, 1.45], boss: [3.4, 1.22, 1.5], dmg: [2, 1.07, 1.2], crowd: [1.3, 1.02, 1.02], speed: [1.06, 1.01, 1.02] };
const overtime = (day, k) => {
  if (day <= FINAL_DAY) return 1;
  const [jump, daily, endless] = BOXING[k], past = Math.max(0, day - LAST_DAY);
  return jump * Math.pow(daily, day - FINAL_DAY - 1 - past) * Math.pow(endless, past);
};

// Smooth curves by day; index `d` is 1-based and keeps growing in endless.
export function band(day) {
  const d = day - 1;
  return {
    hp: 1.08 * Math.pow(1 + 0.55 * Math.min(d, 11), 1.62) * (1 + 0.05 * Math.max(0, Math.min(d, 11) - 4)) * overtime(day, 'hp'),
    speed: Math.min(1.35, 1 + d * 0.025) * Math.min(1.25, overtime(day, 'speed')),
    budget: 28 + d * 17,
    maxWave: Math.min(170, 44 + d * 14),
    dmg: (1.1 + d * 0.26) * overtime(day, 'dmg'),
    gateBase: 6 + d * 1.2,
    eliteChance: Math.min(0.75, 0.12 + d * 0.06),
  };
}

// The standing crowd. `perLane` is how many people the street is kept stocked with; the rest keeps
// a bigger crowd from also meaning tougher fights or faster levels.
export const CROWD = { perLane: 17, growth: 0.5, narrow: 1.25, hp: 0.32, ramp: 0.6, dmg: 0.12, xp: 0.2, first: 0.8, boss: 0.25, focus: 2.5, wide: 0.7, max: 190 };
export const crowdSize = (day) => Math.min(CROWD.max, overtime(day, 'crowd') * laneCount(day) * (CROWD.perLane + (day - 1) * CROWD.growth) * (day === 1 ? CROWD.first : laneCount(day) < 4 ? CROWD.narrow : 1));

const FANS = 0.45; // how much of the standing crowd follows the day's boss
/** Half the time, only the specials who belong to this map. */
const localFirst = (rng, list, map) => { const own = list.filter(([, e]) => e.map === map); return own.length && rng.chance(0.5) ? own : list; };

/** One block of people, three abreast down a lane: mostly horde, sometimes with someone special at the back. */
export function makeSquadron(rng, day, lane, size, fans = []) {
  const map = mapFor(day), n = laneCount(day);
  const all = Object.entries(ENEMIES).filter(([, e]) => e.from <= day && (!e.map || e.map === map));
  const horde = all.filter(([, e]) => e.threat <= 1.5), special = all.filter(([, e]) => e.threat > 1.5 && e.threat <= 3 + day);
  const locals = horde.filter(([, e]) => e.map), type = fans.length && rng.chance(FANS) ? rng.pick(fans) : rng.pick(locals.length && rng.chance(0.45) ? locals : horde)[0];
  const unit = (t, x, dz) => ({ type: t, lane, x: laneX(lane, n) + x + rng.range(-0.12, 0.12), dz, hpRoll: rng.range(0.85, 1.15), speedRoll: rng.range(0.93, 1.07), crowd: true });
  const units = Array.from({ length: size }, (_, i) => unit(type, [0, -0.78, 0.78][i % 3], Math.floor(i / 3) * 1.15 + rng.range(0, 0.35)));
  if (special.length && rng.chance(0.22)) units.push(unit(rng.pick(localFirst(rng, special, map))[0], 0, Math.ceil(size / 3) * 1.15 + 0.9));
  return units;
}

/**
 * A wave is a horde with specials mixed in. It is laid out as ranks per lane,
 * three abreast, with each lane weighted differently so which one to clear first is a real choice.
 */
export function makeWave(rng, day, budget, { elite = false, fans = [] } = {}) {
  const b = band(day), n = laneCount(day);
  const map = mapFor(day), local = ([, e]) => e.map === map;
  const all = Object.entries(ENEMIES).filter(([, e]) => e.from <= day && (!e.map || e.map === map));
  // Locals always lead the horde on their own map.
  const horde = rng.shuffle(all.filter(([, e]) => e.threat <= 1.5)).sort((p, q) => local(q) - local(p)).slice(0, 2);
  // The boss's followers take half the horde.
  if (fans.length) horde.splice(1, 1, [rng.pick(fans)]);
  for (const h of horde) h[1] = ENEMIES[h[0]];
  const some = rng.shuffle(all.filter(([, e]) => e.threat > 1.5));
  const specials = [rng.pick(localFirst(rng, some, map)), ...some].filter((s, i, l) => s && l.indexOf(s) === i).slice(0, rng.int(1, 3));
  const list = [];
  let left = budget * (specials.length ? rng.range(0.3, 0.45) : 0);
  let bulk = budget - left;
  while (specials.length) {
    const fit = specials.filter(([, e]) => e.threat <= left);
    if (!fit.length) break;
    const [type, e] = rng.pick(fit);
    list.push({ type }); left -= e.threat;
  }
  bulk += Math.max(0, left);
  while (bulk > 0 && list.length < b.maxWave) {
    const [type, e] = rng.pick(horde);
    list.push({ type }); bulk -= e.threat;
  }
  const shape = rng.pick(['flood', 'columns', 'wedge', 'stagger']);
  const main = rng.int(0, n - 1), second = rng.int(0, n - 1);
  const weight = Array.from({ length: n }, (_, l) => (shape === 'columns' ? (l === main || l === second ? 5 : 1) : rng.range(0.7, 1.3)));
  const depth = weight.map((_, l) => (shape === 'wedge' ? Math.abs(l - (n - 1) / 2) * 1.8 : shape === 'stagger' ? (l % 2) * 5 : rng.range(0, 1.5)));
  const slot = weight.map(() => 0);
  for (const s of rng.shuffle(list)) {
    // Next unit goes to whichever lane is emptiest for its weight.
    let lane = 0;
    for (let l = 1; l < n; l++) if ((depth[l] + 0.5) / weight[l] < (depth[lane] + 0.5) / weight[lane]) lane = l;
    const big = ENEMIES[s.type].r > 0.6;
    if (big && slot[lane]) { slot[lane] = 0; depth[lane] += 0.95; }
    const col = big ? 0 : [0, -0.78, 0.78][slot[lane]];
    s.lane = lane;
    s.x = laneX(lane, n) + col + rng.range(-0.12, 0.12);
    s.dz = depth[lane] + rng.range(0, 0.3);
    if (big || slot[lane] === 2) { slot[lane] = 0; depth[lane] += big ? 1.7 : 0.95; } else slot[lane]++;
    s.hpRoll = rng.range(0.85, 1.15);
    s.speedRoll = rng.range(0.93, 1.07);
  }
  if (elite && list.length) {
    const cand = list.reduce((p, s) => (ENEMIES[s.type].threat > ENEMIES[p.type].threat ? s : p));
    cand.elite = true;
    cand.mod = rng.pick(Object.keys(MODS));
    cand.dz += 1.5;
  }
  if (map === 'hell' && !elite) list.push(...makeFlight(rng, day, n));
  return list;
}

/** Flyers strung out behind each other, so the launcher has time to answer. */
function makeFlight(rng, day, n) {
  const count = Math.min(9, 2 + Math.floor((day - 9) * 0.8) + rng.int(0, 1));
  return Array.from({ length: count }, (_, i) => {
    const lane = rng.int(0, n - 1);
    return { type: i % 3 === 2 ? 'vulture' : 'flimp', lane, x: laneX(lane, n), dz: i * 5 + rng.range(0, 2), hpRoll: rng.range(0.85, 1.15), speedRoll: rng.range(0.93, 1.07) };
  });
}

export function makeGates(rng, day, { recovery = false } = {}) {
  const b = band(day);
  const add = (lo, hi) => Math.max(2, Math.round(b.gateBase * rng.range(lo, hi)));
  const good = () => rng.weighted([
    [{ op: 'add', val: add(0.8, 1.5) }, 5],
    [{ op: 'mul', val: rng.weighted([[1.3, 3], [1.5, 2], [2, 0.8]]), cap: Math.round(b.gateBase * 2.2) }, 1.8],
    [{ op: 'dmg', val: 8 }, 1.1],
    [{ op: 'rate', val: 8 }, 1.1],
  ]);
  const bad = () => rng.weighted([
    [{ op: 'sub', val: add(0.4, 0.9) }, 3],
    [{ op: 'div', val: 1.5 }, 1],
    [{ op: 'trade', val: add(0.7, 1.2) }, 1.6],
  ]);
  // At least one gate is always positive. Two lanes means picking one of two; wider streets keep a lane clear.
  // No two gates in a row are ever the same, so there is always something to choose.
  const row = [];
  const fresh = (roll) => { let g = roll(); while (row.some((o) => o.op === g.op && o.val === g.val)) g = roll(); row.push(g); return g; };
  const a = fresh(good);
  const c = fresh(recovery || rng.chance(0.45) ? good : bad);
  const n = laneCount(day);
  const lanes = rng.shuffle(Array.from({ length: n }, (_, i) => i));
  const gates = [{ lane: lanes[0], ...a }, { lane: lanes[1], ...c }];
  // Wider streets get more gates, always leaving at least one lane clear.
  for (let i = 2; i < (n - 1) / 2 + 1; i++) gates.push({ lane: lanes[i], ...fresh(rng.chance(0.4) ? good : bad) });
  for (const g of gates) { g.charge = 0; g.base = g.val; }
  return { gates, freeLane: lanes[n - 1] };
}

function makeCrate(rng, day) {
  const b = band(day);
  const reward = rng.weighted([
    [{ kind: 'elves', val: rng.chance(0.3) ? Math.round(b.gateBase * 2.4) : Math.round(b.gateBase * 1.3) }, 5],
    [{ kind: 'xp', val: 24 + day * 10 }, 2],
    [{ kind: 'boost', val: 6 }, 2],
    [{ kind: 'gear' }, 1.3],
  ]);
  return { reward, hp: 60 * b.hp * rng.range(0.85, 1.15) };
}

/** Builds one day as an ordered event list keyed by distance travelled. */
export function makeDay(seed, day, { adapt = 1, naughty = false } = {}) {
  const rng = new Rng(hashSeed(`${seed}/${day}`));
  const b = band(day), n = laneCount(day), every = Array.from({ length: n }, (_, i) => i);
  const bosses = bossesFor(new Rng(hashSeed(`${seed}/bosses`)), day);
  const fans = bosses.map((id) => BOSSES[id].fan).filter(Boolean);
  const events = [];
  let at = 10;
  const budget = b.budget * adapt * (naughty ? 1.35 : 1);
  const put = (gap, ev) => { events.push({ at, ...ev }); at += gap; };

  const beats = ['gates', 'wave', 'supply', 'gates', 'hazard', 'wave', 'wave', 'gates', 'elite'];
  // Swap interior beats for variety while keeping gates spread out.
  if (rng.chance(0.5)) [beats[1], beats[2]] = [beats[2], beats[1]];
  if (rng.chance(0.5)) [beats[4], beats[5]] = [beats[5], beats[4]];
  if (day >= 4) beats.splice(8, 0, 'wave');

  let k = 0;
  for (const beat of beats) {
    const ramp = 0.75 + 0.5 * (k++ / beats.length);
    if (beat === 'gates') {
      const g = makeGates(rng, day, { recovery: k === 1 });
      const crate = n > 2 && rng.chance(0.4) ? { lane: g.freeLane, ...makeCrate(rng, day) } : null;
      put(17, { kind: 'gates', gates: g.gates, crate });
    } else if (beat === 'wave') {
      put(24, { kind: 'wave', units: makeWave(rng, day, budget * ramp, { fans }) });
    } else if (beat === 'elite') {
      put(28, { kind: 'wave', units: makeWave(rng, day, budget * ramp, { fans, elite: day > 1 && rng.chance(b.eliteChance + 0.35) }) });
    } else if (beat === 'supply') {
      const lanes = rng.shuffle(every);
      const count = rng.int(1, Math.floor((n + 1) / 2));
      for (let i = 0; i < count; i++) events.push({ at: at + i * 5, kind: 'crate', lane: lanes[i], ...makeCrate(rng, day) });
      at += 4;
      put(20, { kind: 'wave', units: makeWave(rng, day, budget * 0.45, { fans }) });
    } else if (beat === 'hazard') {
      const lanes = rng.shuffle(every);
      // At least one lane is always open, and rows are spaced for reaction time.
      const rows = day < 3 ? 1 : rng.int(1, 2);
      for (let i = 0; i < rows; i++) {
        const blocked = n <= 3 ? 1 : rng.int(1, n - 2);
        const order = i ? rng.shuffle(lanes) : lanes;
        for (let j = 0; j < blocked; j++) {
          events.push({ at: at + i * 14, kind: 'hazard', lane: order[j], type: day >= 2 && j === 0 && rng.chance(0.4) ? 'van' : 'barrier' });
        }
      }
      at += rows * 14;
      put(18, { kind: 'wave', units: makeWave(rng, day, budget * 0.4, { fans }) });
    }
  }
  const mods = [];
  if (day >= 5) mods.push(rng.pick(Object.keys(MODS)));
  events.push({ at: at + 8, kind: 'boss', bosses, mods, scale: bossScale(day) * (naughty ? 1.3 : 1) * (bosses.length > 1 ? 0.6 : 1) });
  events.sort((x, y) => x.at - y.at);
  return { day, events, fans, length: at + 8 };
}

export function bossScale(day) {
  return 2.2 * Math.pow(1 + 0.62 * Math.min(day - 1, 11), 2.1) * overtime(day, 'boss');
}
