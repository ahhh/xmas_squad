import test from 'node:test';
import assert from 'node:assert/strict';
import { MOVES } from '../src/sim/bossMoves.js';
import { BOSSES, POOLS, bossesFor } from '../src/data/enemies.js';
import { Rng } from '../src/core/rng.js';
import { Sim } from '../src/sim/sim.js';

const STEP = 0.17; // time to change one lane

/** Searches lane-by-lane play for any route that avoids every hit. `react` is dead time at the start. */
function dodgeable(lanes, start, danger, react = 0.4) {
  let alive = new Set([start]);
  for (let t = 0; t < 6; t += STEP) {
    const next = new Set();
    for (const l of alive) for (const d of t < react ? [0] : [-1, 0, 1]) {
      const m = l + d;
      if (m < 0 || m >= lanes) continue;
      // Mid-move the crew can be clipped by either lane.
      if (danger.some((h) => (h.lane === l || h.lane === m) && h.t1 > t && h.t0 < t + STEP)) continue;
      next.add(m);
    }
    alive = next;
    if (!alive.size) return false;
  }
  return true;
}

test('every boss move can be dodged from every lane on every street width', () => {
  // Only the first map has two lanes, so only its bosses' moves need to work there.
  const narrow = new Set(POOLS.side[0].flatMap((id) => BOSSES[id].moves));
  for (const [name, move] of Object.entries(MOVES)) for (const lanes of [2, 3, 5, 7]) if (lanes > 2 || narrow.has(name)) for (const half of [false, true]) for (let lane = 0; lane < lanes; lane++) for (let k = 0; k < 25; k++) {
    const danger = [], def = { adds: 'shopper', drop: 'gift' };
    move({
      boss: { x: 0, z: 17, targetX: 0 }, def, half, day: 12, lane, lanes, rng: new Rng(`${name}${lane}${k}`), laneX: (l) => (l - (lanes - 1) / 2) * 2.6, warn: 1.14, emit() {}, add() {},
      hit: (l, t) => danger.push({ lane: l, t0: t - 0.01, t1: t + 0.01 }),
      roll: (l, type, v, delay) => danger.push({ lane: l, t0: (17 + v * delay - 1.2) / v, t1: (17 + v * delay + 1.5) / v }),
    });
    for (const h of danger) assert.ok(h.lane >= 0 && h.lane < lanes);
    assert.ok(dodgeable(lanes, lane, danger), `${name} from lane ${lane} of ${lanes}, half=${half}`);
  }
});

test('twelve days, twelve different bosses, each with its own move set', () => {
  for (const seed of ['a', 'b', 'c', 'd']) {
    const order = Array.from({ length: 12 }, (_, i) => bossesFor(new Rng(seed), i + 1));
    assert.equal(new Set(order.flat()).size, 12);
    assert.deepEqual(order[8], ['mega']); assert.deepEqual(order[11], ['satan']);
    const [p, q] = bossesFor(new Rng(seed), 13);
    assert.notEqual(p, q);
  }
  const sets = Object.values(BOSSES).filter((b) => b.moves).map((b) => [...new Set(b.moves)].sort().join());
  assert.equal(new Set(sets).size, sets.length);
  for (const b of Object.values(BOSSES)) for (const m of b.moves || []) assert.ok(MOVES[m], m);
});

test('every boss can be fought and beaten; pairs and splits end only when all are down', () => {
  for (const id of Object.keys(BOSSES).filter((k) => !BOSSES[k].part)) {
    const s = new Sim({ seed: id });
    s.startDay(9); s.plan.events = []; s.loseTroops = () => {};
    s.addBoss({ bosses: [id], mods: [], scale: 40 });
    for (let i = 0; i < 60 * 25; i++) s.step(); // long enough for every move
    assert.equal(s.bossPhase, 'fight', id);
    const total = s.bosses.length;
    if (BOSSES[id].duo) assert.equal(total, 2);
    let downs = 0;
    for (let g = 0; g < 8 && s.bosses.length; g++) {
      assert.equal(s.bossPhase, 'fight', `${id} ended early`);
      const b = s.bosses[0];
      if (b.bdef.splits && b.size === 1) { b.hp = b.maxHp * 0.4; s.step(); assert.equal(s.bosses.length, 2, 'splits in two'); continue; }
      b.shieldHp = 0; b.hp = 0.001; s.damage(b, 1, 'x'); downs++;
    }
    assert.equal(s.bossPhase, 'done', id);
    assert.equal(downs, BOSSES[id].duo || BOSSES[id].splits ? 2 : 1);
  }
});
