import { WEAPONS, ground, MAX_WEAPONS, MAX_WEAPON_RANK } from '../data/weapons.js';
import { SKILLS, SYNERGIES } from '../data/skills.js';
import { ITEMS, STAT_INFO, SLOTS } from '../data/items.js';

const RARITY_MULT = [1, 1.4, 1.9, 2.6, 3.5];

export function computeStats(run) {
  const s = { dmg: 1, rate: 1, crit: 0.05, critDmg: 1, xp: 1, gate: 0, armor: 0, bossDmg: 0, blast: 1, regen: 0 };
  const add = (o, k = 1) => { for (const key in o) s[key] += o[key] * k; };
  add(run.commander.stats);
  add(run.gateStats);
  for (const id in run.skills) if (SKILLS[id].stats) add(SKILLS[id].stats, run.skills[id]);
  for (const slot in run.gear) for (const [k, v] of run.gear[slot].stats) s[k] += v;
  s.armor = Math.min(0.6, s.armor);
  s.crit = Math.min(0.75, s.crit);
  return s;
}

export function evolved(run, id) {
  const w = run.weapons.find((x) => x.id === id);
  return !!w && w.rank >= 3 && !!run.skills[WEAPONS[id].evo.skill];
}
export function hasSynergy(run, id) { return SYNERGIES[id].needs.every((s) => run.skills[s]); }

/** Everything currently combined, as stable ids, so callers can diff before/after a pick. */
export function activeCombos(run) {
  return [
    ...run.weapons.filter((w) => evolved(run, w.id)).map((w) => `evo:${w.id}`),
    ...Object.keys(SYNERGIES).filter((id) => hasSynergy(run, id)).map((id) => `syn:${id}`),
  ];
}

export function weaponName(run, id) { return evolved(run, id) ? WEAPONS[id].evo.name : WEAPONS[id].name; }

/** Notes a combo this pick would complete, for the card. */
function comboHint(run, pick) {
  if (pick.kind === 'skill' && !run.skills[pick.id]) {
    for (const w of run.weapons) if (WEAPONS[w.id].evo.skill === pick.id) {
      return w.rank >= 3 ? `Evolves into ${WEAPONS[w.id].evo.name}` : `Evolves ${WEAPONS[w.id].name} at rank 3`;
    }
    for (const id in SYNERGIES) {
      const { needs, name } = SYNERGIES[id];
      if (needs.includes(pick.id) && needs.some((n) => run.skills[n])) return `Completes ${name}`;
    }
  }
  if (pick.kind === 'weapon' && pick.rank === 3 && run.skills[WEAPONS[pick.id].evo.skill]) return `Evolves into ${WEAPONS[pick.id].evo.name}`;
  return null;
}

export function levelOffers(run, rng, n = 3) {
  const pool = [];
  for (const id in SKILLS) {
    const def = SKILLS[id];
    const rank = run.skills[id] || 0;
    if (rank >= def.max) continue;
    if (def.minLevel && (run.level < def.minLevel || run.commanderId === id)) continue;
    if (id === 'assembly' && !run.skills.nutcracker) continue;
    // Weapon-specific skills only appear when something can use them.
    if (id === 'cluster' && !run.weapons.some((w) => w.id === 'fruitcake') && !run.skills.icicle) continue;
    if (id === 'tinsel' && !run.weapons.some((w) => w.id === 'lights')) continue;
    if ((id === 'ricochet' || id === 'piercing') && !run.weapons.some((w) => WEAPONS[w.id].kind === 'shot')) continue;
    if (id === 'crossfire' && !run.weapons.some((w) => ['shot', 'beam'].includes(WEAPONS[w.id].kind))) continue;
    pool.push([{ kind: 'skill', id, rank: rank + 1, rarity: def.rarity }, [10, 7, 4.5, 4, 5][def.rarity]]);
  }
  for (const w of run.weapons) if (w.rank < MAX_WEAPON_RANK) pool.push([{ kind: 'weapon', id: w.id, rank: w.rank + 1, rarity: 1 }, 11]);
  if (ground(run).length < MAX_WEAPONS) {
    for (const id of run.weaponPool) if (!run.weapons.some((w) => w.id === id)) pool.push([{ kind: 'weapon', id, rank: 1, rarity: 2 }, 5]);
  }
  for (const p of pool) p[0].hint = comboHint(run, p[0]);
  const out = [];
  const take = (entries) => {
    if (!entries.length) return;
    const v = rng.weighted(entries);
    out.push(v);
    pool.splice(pool.findIndex((p) => p[0] === v), 1);
  };
  // One slot leans towards a combo without guaranteeing it.
  if (rng.chance(0.55)) take(pool.filter((p) => p[0].hint));
  while (out.length < n && pool.length) take(pool);
  if (!out.length) out.push({ kind: 'elves', val: 20, rarity: 0 });
  return rng.shuffle(out);
}

export function lootRarity(day, rng, bonus = 0) {
  const d = Math.min(day, 16) + bonus;
  return rng.weighted([
    [0, Math.max(0.05, 6 - d * 0.8)], [1, Math.max(0.3, 5 - d * 0.25)], [2, 0.6 + d * 0.38],
    [3, d < 4 ? 0 : (d - 3) * 0.32], [4, d < 7 ? 0 : (d - 6) * 0.16],
  ]);
}

export function rollItem(day, rng, bonus = 0) {
  const rarity = lootRarity(day, rng, bonus);
  const id = rng.pick(Object.keys(ITEMS).filter((k) => ITEMS[k].min <= rarity));
  const def = ITEMS[id];
  const level = Math.max(1, day + rng.int(-1, 1));
  const scale = (1 + Math.min(level, 20) * 0.05) * RARITY_MULT[rarity];
  const stats = [[def.main[0], def.main[1] * scale * rng.range(0.9, 1.1)]];
  const affix = rng.shuffle(Object.keys(STAT_INFO).filter((k) => k !== def.main[0]));
  const base = { dmg: 0.05, rate: 0.05, crit: 0.03, critDmg: 0.1, xp: 0.06, gate: 0.04, armor: 0.03, bossDmg: 0.07, blast: 0.07, regen: 0.15 };
  for (let i = 0; i < Math.max(0, rarity - 1); i++) stats.push([affix[i], base[affix[i]] * scale * 0.6 * rng.range(0.85, 1.15)]);
  return { id, name: def.name, slot: def.slot, rarity, level, stats };
}

export function lootOffers(run, day, rng) {
  const offers = [];
  while (offers.length < 3) {
    const item = rollItem(day, rng, 1.5);
    if (offers.some((o) => o.item.id === item.id)) continue;
    offers.push({ kind: 'item', item, rarity: item.rarity, replaces: run.gear[item.slot] || null });
  }
  return offers;
}

export function describeStats(stats) {
  return stats.map(([k, v]) => `+${Math.max(1, Math.round(v * 100))}% ${STAT_INFO[k][0]}`);
}
export { SLOTS };
