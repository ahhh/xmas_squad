import { Sim, gateResult } from '../src/sim/sim.js';
import { laneAt } from '../src/sim/director.js';

/** A reasonable-but-imperfect player: reacts every 0.35s, dodges most threats, picks good gates. */
export function play(opts, { maxDay = 13, skill = 0.85, onTick, maxTime = 3600 } = {}) {
  const sim = new Sim(opts);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const log = [];
  let t = 0, dayStart = 0, bossAt = 0, maxE = 0, kills = 0;
  while (!sim.over && sim.day < maxDay && sim.time < maxTime) {
    if (sim.choice) {
      const o = sim.choice.offers;
      let best = 0, bs = -1;
      o.forEach((x, i) => { const s = (x.hint ? 3 : 0) + (x.kind === 'weapon' ? 2 : 0) + (x.rarity || 0) * 0.5 + rnd(); if (s > bs) { bs = s; best = i; } });
      const d = sim.day;
      sim.choose(best);
      if (sim.day !== d) { log.push({ day: d, secs: Math.round(sim.time - dayStart), troops: sim.troops, lvl: sim.level, bossSecs: Math.round(sim.time - bossAt), lost: sim._lost, maxE, kills: sim.defeated - kills }); maxE = 0; kills = sim.defeated; dayStart = sim.time; }
      continue;
    }
    if (++t % 21 === 0 && rnd() < skill) {
      const score = Array(sim.lanes).fill(0);
      for (const s of sim.strikes) if (['slam', 'tear', 'bomb'].includes(s.kind) && s.t < 1.1) score[s.lane] -= 60 / (s.t + 0.2);
      for (const h of sim.hazards) if (h.z > -1 && h.z < 14 + h.v * 0.6) score[h.lane] -= 200;
      const row = sim.gateRows.find((r) => r.z > 0.3 && r.z < 24);
      if (row) for (const g of row.gates) {
        const d = gateResult(g, sim.troops, sim.stats.gate) - sim.troops;
        score[g.lane] += g.op === 'dmg' || g.op === 'rate' ? 9 : g.op === 'trade' ? -3 : Math.max(-40, Math.min(40, d));
      }
      for (const c of sim.crates) if (c.z > 2 && c.z < 28) score[c.lane] += 7;
      // Shoot where the pressure is: near, heavy lanes first.
      for (const e of sim.enemies) if (e.z < 45 && !e.def.fly) score[laneAt(e.x, sim.lanes)] += e.boss ? 20 : Math.min(6, e.def.threat) * 14 / (e.z + 6);
      score.forEach((_, i) => { score[i] -= Math.abs(i - sim.lane) * 1.5; });
      const want = score.indexOf(Math.max(...score));
      if (score[want] > score[sim.lane] + 2) sim.move(Math.sign(want - sim.lane));
    }
    sim.step();
    onTick?.(sim);
    sim._lost = sim.lostToday;
    for (const e of sim.events) if (e.type === 'bossReady') bossAt = sim.time;
    maxE = Math.max(maxE, sim.enemies.length); 
    sim.events.length = 0;
  }
  return { sim, log };
}
