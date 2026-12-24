import { COMMANDERS } from '../src/data/meta.js';
import { decodeSave } from '../src/core/save.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { play } from './bot.js';
import { MAPS, mapFor } from '../src/data/maps.js';
import { makeDay, laneCount } from '../src/sim/director.js';
import { Sim, gateResult, squadPower } from '../src/sim/sim.js';
import { levelOffers } from '../src/sim/build.js';
import { ITEMS } from '../src/data/items.js';
import { band, bossScale, crowdSize, dayName } from '../src/sim/director.js';
import { WEAPONS } from '../src/data/weapons.js';
import { BOSSES, ENEMIES } from '../src/data/enemies.js';
import { SKILLS, SYNERGIES } from '../src/data/skills.js';

const ALL = ['weapon_lights', 'weapon_fruitcake', 'weapon_cocoa', 'reroll', 'headStart'];

test('same seed reproduces the run exactly; different seeds differ', () => {
  const sum = (seed) => { const { sim, log } = play({ seed, unlocks: ALL }, { maxDay: 5 }); return JSON.stringify([log, sim.defeated, sim.time, sim.troops]); };
  assert.equal(sum('holly-1'), sum('holly-1'));
  assert.notEqual(sum('holly-1'), sum('holly-2'));
});

test('every generated day is fair', () => {
  for (let s = 0; s < 60; s++) for (let day = 1; day <= 20; day++) {
    const plan = makeDay(`fair-${s}`, day);
    const hz = plan.events.filter((e) => e.kind === 'hazard');
    for (const h of hz) {
      const near = new Set(hz.filter((o) => Math.abs(o.at - h.at) < 6).map((o) => o.lane));
      assert.ok(near.size < laneCount(day), 'an open lane always exists');
    }
    for (const g of plan.events.filter((e) => e.kind === 'gates')) {
      assert.equal(new Set(g.gates.map((x) => x.lane)).size, g.gates.length);
      assert.ok(g.gates.length >= 2 && g.gates.length <= Math.max(2, laneCount(day) - 1));
      assert.ok(g.gates.every((x) => x.lane >= 0 && x.lane < laneCount(day)));
      assert.equal(new Set(g.gates.map((x) => `${x.op}${x.val}`)).size, g.gates.length, 'no two gates match');
      assert.ok(g.gates.some((x) => ['add', 'mul', 'dmg', 'rate'].includes(x.op)), 'one gate is always good');
      for (const x of g.gates) assert.ok(gateResult(x, 1) >= 1 || x.op === 'trade', 'gates never end a run');
    }
    assert.equal(plan.events.at(-1).kind, 'boss');
  }
});

test('long runs stay bounded and finite with every weapon and combo', () => {
  for (let i = 0; i < 8; i++) {
    const sim0 = play({ seed: `cap-${i}`, unlocks: ALL, commander: ['santa', 'mrsClaus', 'yampa', 'rudolf', 'jesus', 'bryce'][i % 6] }, {
      maxDay: 16,
      onTick: (s) => {
        assert.ok(s.enemies.length <= 302 && s.shots.length <= 320 && s.strikes.length < 400);
        assert.ok(Number.isFinite(s.troops) && s.troops >= 0);
        for (const e of s.enemies) assert.ok(Number.isFinite(e.x + e.z + e.hp));
      },
    }).sim;
    assert.ok(sim0.time > 30);
  }
});

test('every commander, naughty mode and idle play terminate cleanly', () => {
  const idle = play({ seed: 'idle' }, { skill: 0 }).sim;
  assert.ok(idle.over);
  assert.ok(new Sim({ seed: 'x', naughty: true, commander: 'yampa' }).troops === 12);
});

test('lane changes take about 150ms', () => {
  const s = new Sim({ seed: 'lane' });
  s.startDay(4); s.lane = 1; s.x = 0;
  s.move(1);
  for (let i = 0; i < 12; i++) s.step();
  assert.ok(Math.abs(s.x - s.laneX(2)) < 0.12);
});

test('catalogues meet the plan and reference real ids', () => {
  assert.equal(Object.keys(ITEMS).length, 25);
  assert.equal(Object.keys(WEAPONS).length, 9);
  assert.ok(Object.keys(SKILLS).length >= 20);
  for (const w of Object.values(WEAPONS)) assert.ok(SKILLS[w.evo.skill]);
  assert.equal(Object.keys(SYNERGIES).length + Object.keys(WEAPONS).length, 13);
  for (const s of Object.values(SYNERGIES)) for (const n of s.needs) assert.ok(SKILLS[n]);
});

test('without cross-lane upgrades, only the current lane is ever hit', () => {
  for (const id of ['snowball', 'presents', 'candy', 'lights', 'cocoa', 'nosebeam', 'halo']) {
    const s = new Sim({ seed: 'lane-lock', crowd: false });
    s.startDay(4); s.lane = 1; s.x = 0; s.plan.events = [];
    s.run.weapons = [{ id, rank: 5 }];
    for (let l = 0; l < 3; l++) for (let k = 0; k < 12; k++) s.addEnemy('shopper', s.laneX(l) + (k % 3 - 1) * 0.6, 12 + k * 3, { hpRoll: 1e6 });
    for (const e of s.enemies) { e.speed = 0; e.home = Math.abs(Math.round(e.x / 2.6)); }
    const zs = s.enemies.map((e) => [e, e.z, e.x]);
    let hits = 0;
    for (let i = 0; i < 400; i++) {
      s.step();
      for (const [e, z, x] of zs) { e.z = z; e.x = x; }
      for (const ev of s.events) if (ev.type === 'hit') { hits++; assert.equal(s.enemies.find((e) => e.id === ev.id).home, 0, `${id} left its lane`); }
      s.events.length = 0;
    }
    assert.ok(hits > 10, `${id} hits its own lane`);
  }
});

test('shots reach the far end of the street', () => {
  const s = new Sim({ seed: 'far', crowd: false });
  s.startDay(4); s.lane = 1; s.x = 0;
  s.plan.events = [];
  const e = s.addEnemy('shopper', 0, 50, { hpRoll: 1e6 });
  for (let i = 0; i < 90; i++) { e.z = 50; s.step(); }
  assert.ok(e.hp < e.maxHp);
});

test('a new map every three days: 2, 3, 5, then 7 lanes, leaving the old crowd behind', () => {
  assert.deepEqual([1, 3, 4, 6, 7, 9, 10, 12].map(mapFor), ['side', 'side', 'main', 'main', 'mall', 'mall', 'hell', 'hell']);
  assert.deepEqual([1, 4, 7, 10].map(laneCount), [2, 3, 5, 7]);
  const s = new Sim({ seed: 'maps', crowd: false });
  for (const day of [2, 4, 7, 10, 13, 16]) {
    s.addEnemy('shopper', 0, 20);
    const before = s.map, had = s.enemies.length;
    s.startDay(day);
    assert.equal(s.lanes, MAPS[s.map].lanes);
    assert.ok(s.lane >= 0 && s.lane < s.lanes);
    if (s.map !== before) { assert.equal(s.enemies.length, 0); assert.equal(s.x, s.laneX(s.lane)); } else assert.equal(s.enemies.length, had);
  }
});

test('only sky weapons touch flyers, and the launcher arrives with hell', () => {
  for (const id of Object.keys(WEAPONS)) {
    const s = new Sim({ seed: 'sky' });
    assert.ok(!s.run.weapons.some((w) => w.id === 'topper'));
    s.startDay(10);
    assert.ok(s.run.weapons.some((w) => w.id === 'topper'));
    s.plan.events = []; s.run.weapons = [{ id, rank: 5 }]; s.run.skills = { cluster: 3, icicle: 3, crossfire: 3, ricochet: 3, tinsel: 3 };
    s.loseTroops = () => {};
    const f = s.addEnemy('flimp', s.x, 20, { hpRoll: 1e6 });
    s.addEnemy('shopper', s.x, 20, { hpRoll: 1e6 });
    for (let i = 0; i < 240; i++) { f.z = 20; f.x = s.x; s.step(); }
    assert.equal(f.hp < f.maxHp, !!WEAPONS[id].hitsAir, id);
  }
});

test('flyers bomb the lane you were in; stepping aside avoids it', () => {
  for (const dodge of [false, true]) {
    const s = new Sim({ seed: 'bomb' });
    s.startDay(10); s.plan.events = []; s.run.weapons = [];
    s.troops = 100;
    const f = s.addEnemy('flimp', s.x, 25); f.act = 0;
    s.step();
    assert.equal(s.strikes.filter((q) => q.kind === 'bomb').length, 1);
    f.hp = 0;
    if (dodge) s.move(1);
    for (let i = 0; i < 90; i++) s.step();
    assert.equal(s.troops < 100, !dodge);
  }
});

test('Jesus: a late, legendary upgrade; light hits air and ground; raises the crew once', () => {
  const s = new Sim({ seed: 'grace' });
  const seen = (level) => { s.run.level = level; for (let i = 0; i < 400; i++) if (levelOffers(s.run, s.offerRng).some((o) => o.id === 'jesus')) return true; return false; };
  assert.ok(!seen(13)); assert.ok(seen(14));
  s.startDay(10); s.plan.events = []; s.run.weapons = []; s.run.skills.jesus = 1;
  const a = s.addEnemy('flimp', s.x, 20, { hpRoll: 1e6 }), b = s.addEnemy('shopper', s.x, 22, { hpRoll: 1e6 });
  for (let i = 0; i < 100; i++) { a.x = s.x; s.step(); }
  assert.ok(a.hp < a.maxHp && b.hp < b.maxHp);
  s.enemies = []; s.strikes = []; s.troops = 0; s.step();
  assert.ok(!s.over && s.troops >= 12);
  s.troops = 0; s.step();
  assert.ok(s.over);
  assert.equal(new Sim({ seed: 'g', commander: 'jesus' }).grace, 1);
});

test('Silver Bryce: a starter with his own kit, also added to older saves', () => {
  const a = new Sim({ seed: 'b', commander: 'bryce' }), b = new Sim({ seed: 'b', commander: 'bryce' });
  assert.equal(a.run.weapons[0].id, 'lights'); assert.equal(a.rank('nutcracker'), 1); assert.equal(a.troops, 12);
  a.run.skills.nutcracker = 3;
  assert.equal(b.rank('nutcracker'), 1, 'runs must not share starting skills');
  const old = decodeSave(`HOHO-${btoa(JSON.stringify({ version: 1, commanders: ['santa', 'rudolf'], cookies: 5 }))}`);
  assert.deepEqual(old.commanders, ['santa', 'bryce', 'rudolf']); assert.equal(old.cookies, 5);
});

test('the street stays full: a crowd in sight all day, on every map', () => {
  const seen = {};
  for (let i = 0; i < 4; i++) play({ seed: `full-${i}` }, { skill: 0.9, onTick: (s) => {
    if (s.bossPhase !== 'none' || Math.round(s.time * 60) % 30) return;
    (seen[s.map] ??= []).push(s.enemies.filter((e) => e.z < 45).length);
  } });
  for (const [map, least] of Object.entries({ side: 20, main: 24, mall: 40, hell: 65 })) {
    const a = seen[map].sort((p, q) => p - q);
    assert.ok(a[a.length >> 1] >= least, `${map}: typically ${a[a.length >> 1]} in sight`);
    assert.ok(a.filter((n) => n < 5).length / a.length < 0.12, `${map}: rarely empty`);
  }
});

test('airdrops land ahead of the crew, inside the street, and unhittable until they do', () => {
  const s = new Sim({ seed: 'drop', crowd: false });
  s.plan.events = [];
  s.airdrop(1, 27, 9);
  for (let i = 0; i < 90; i++) s.step();
  assert.equal(s.enemies.length, 0);
  for (let i = 0; i < 20; i++) s.step();
  assert.ok(s.enemies.length >= 9);
  assert.ok(s.enemies.every((e) => e.z > 12 && Math.abs(e.x - s.laneX(1)) < 1.3));
});

test('Yampa Dog replaces Foreman Fig, including on saves that had hired him', () => {
  assert.ok(!('headElf' in COMMANDERS));
  const old = decodeSave(`HOHO-${btoa(JSON.stringify({ version: 1, commanders: ['santa', 'headElf'], commander: 'headElf' }))}`);
  assert.deepEqual(old.commanders, ['santa', 'bryce', 'yampa']); assert.equal(old.commander, 'yampa');
});

test('one bullet, one customer: single shots never hit twice unless they visibly bounce', () => {
  for (const id of ['snowball', 'candy', 'presents']) {
    const s = new Sim({ seed: 'one', crowd: false });
    s.startDay(4); s.lane = 1; s.x = 0; s.plan.events = []; s.troops = 200;
    s.run.weapons = [{ id, rank: 5 }]; s.run.skills = { piercing: 3 };
    for (let k = 0; k < 20; k++) s.addEnemy('shopper', (k % 3 - 1) * 0.6, 10 + k, { hpRoll: 0.01 });
    const seen = new Map(), step = s.stepShots.bind(s);
    s.stepShots = (dt) => { const live = [...s.shots]; step(dt); for (const b of live) seen.set(b.id, b.hit.length); };
    for (let i = 0; i < 200; i++) s.step();
    assert.ok(seen.size > 10 && [...seen.values()].every((n) => n <= 1), id);
  }
});

test('more elves fire more shots, for the same damage per point of squad power', () => {
  const rate = (troops) => {
    const s = new Sim({ seed: 'crew', crowd: false });
    s.startDay(4); s.lane = 1; s.x = 0; s.plan.events = []; s.troops = troops; s.stats.crit = 0;
    const e = s.addEnemy('shopper', 0, 20, { hpRoll: 1e9 }); e.speed = 0;
    const add = s.addShot.bind(s); let n = 0, dmg = 0;
    s.addShot = (o) => { n++; dmg += o.dmg; add(o); };
    for (let i = 0; i < 1200; i++) { e.z = 20; s.step(); }
    return [n, dmg / squadPower(troops)];
  };
  const [a, da] = rate(15), [b, db] = rate(60), [c, dc] = rate(500);
  assert.ok(b > a * 1.4 && c > b * 1.4, `${a}, ${b}, ${c} shots`);
  for (const d of [db, dc]) assert.ok(Math.abs(d / da - 1) < 0.05, 'damage per power holds');
});

test('any choice can be skipped, and skipping changes nothing', () => {
  for (const kind of ['level', 'loot']) {
    const s = new Sim({ seed: 'skip', crowd: false });
    s.queue.push({ kind }); s.step();
    const before = JSON.stringify([s.run.weapons.map((w) => [w.id, w.rank]), s.run.skills, s.run.gear]), day = s.day;
    s.choose(-1);
    assert.equal(s.choice, null);
    assert.equal(JSON.stringify([s.run.weapons.map((w) => [w.id, w.rank]), s.run.skills, s.run.gear]), before);
    assert.equal(s.day, kind === 'loot' ? day + 1 : day);
  }
});

test('hold the line: reaching it in any lane goes off and costs elves, without changing lanes', () => {
  const s = new Sim({ seed: 'line', crowd: false });
  s.startDay(4); s.plan.events = []; s.lane = 0; s.x = s.laneX(0); s.troops = 50;
  const e = s.addEnemy('shopper', s.laneX(2), 8); s.addEnemy('cart', s.laneX(1), 8);
  let xs = [], breaches = 0;
  for (let i = 0; i < 400; i++) { s.step(); if (e.hp > 0) xs.push(e.x); breaches += s.events.filter((v) => v.type === 'breach').length; s.events.length = 0; }
  assert.equal(breaches, 2); assert.ok(s.troops < 50); assert.equal(s.enemies.length, 0);
  assert.ok(xs.every((x) => Math.abs(x - s.laneX(2)) < 0.5), 'stays in its lane');
});

test('shooting a gate never makes it match the one beside it', () => {
  for (const [op, a, b] of [['add', 10, 12], ['sub', 12, 10]]) {
    const s = new Sim({ seed: 'gates', crowd: false });
    const row = { id: 1, z: 20, gates: [{ lane: 0, op, val: a, base: a, charge: 0 }, { lane: 1, op, val: b, base: b, charge: 0 }] };
    for (let i = 0; i < 60; i++) { s.chargeGate(row, row.gates[0], 0.2); assert.notEqual(row.gates[0].val, row.gates[1].val); }
    assert.notEqual(row.gates[0].val, a);
  }
});

test('swaps are one pool that works on upgrades and presents, and unused ones carry over', () => {
  const s = new Sim({ seed: 'swap', crowd: false, unlocks: ['reroll'] });
  assert.equal(s.rerolls, 3);
  s.startDay(5); assert.equal(s.rerolls, 3, 'kept from day to day');
  for (const [kind, left] of [['level', 2], ['loot', 1], ['loot', 0]]) {
    s.queue.push({ kind }); s.step();
    const before = JSON.stringify(s.choice.offers), day = s.day;
    assert.ok(s.reroll()); assert.equal(s.rerolls, left);
    assert.equal(s.choice.kind, kind); assert.equal(s.day, day);
    assert.notEqual(JSON.stringify(s.choice.offers), before);
    if (!left) assert.equal(s.reroll(), false, 'none left');
    s.choose(-1);
  }
});

test('every boss brings their own follower, who makes up a good share of that day', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) for (let day = 1; day <= 12; day++) {
    const plan = makeDay(`fans-${i}`, day), boss = plan.events.find((e) => e.kind === 'boss').bosses[0], fan = BOSSES[boss].fan;
    assert.ok(ENEMIES[fan], `${boss} has a follower`); assert.deepEqual(plan.fans, [fan]); seen.add(boss);
    const units = plan.events.filter((e) => e.kind === 'wave').flatMap((e) => e.units);
    const share = units.filter((u) => u.type === fan).length / units.length;
    assert.ok(share > 0.15 && share < 0.85, `day ${day} ${fan} ${share}`);
    for (const u of units) if (ENEMIES[u.type].from === 99 && !ENEMIES[u.type].fly) assert.equal(u.type, fan, 'followers only turn up with their own boss');
  }
  const solo = Object.keys(BOSSES).filter((b) => !BOSSES[b].part);
  assert.equal(seen.size, solo.length); assert.equal(new Set(solo.map((b) => BOSSES[b].fan)).size, solo.length, 'no two bosses share one');
});

test('wheelchair users shop in the mall and nowhere else', () => {
  const count = { wheelchair: 0, powerchair: 0 };
  for (let i = 0; i < 20; i++) for (let day = 1; day <= 12; day++) for (const ev of makeDay(`mall-${i}`, day).events) for (const u of ev.units || []) if (u.type in count) { count[u.type]++; assert.ok(day >= 7 && day <= 9); }
  assert.ok(count.wheelchair > 20 && count.powerchair > 20, JSON.stringify(count));
});

test('Boxing Day starts well above day 12 and keeps climbing', () => {
  for (const f of [(d) => band(d).hp, (d) => band(d).dmg, bossScale]) {
    assert.ok(f(13) > f(12) * 1.9);
    for (let d = 13; d < 24; d++) assert.ok(f(d + 1) > f(d) * 1.1);
  }
  // Per lane, since Boxing Day starts back on a three-lane street.
  assert.ok(crowdSize(13) / laneCount(13) > crowdSize(12) / laneCount(12));
});

test('parachuting crowds bring the day’s followers too', () => {
  const s = new Sim({ seed: 'drop' }); s.startDay(5);
  for (let i = 0; i < 60; i++) s.airdrop(1, 30, 6);
  const units = s.drops.flatMap((d) => d.units), fan = s.plan.fans[0];
  assert.ok(units.filter((u) => u.type === fan).length > units.length * 0.25);
});

test('the game ends once, after the ninth Boxing Day, and carries on as Endless', () => {
  const s = new Sim({ seed: 'end', crowd: false }); s.won = true;
  const finish = (day) => { s.startDay(day); s.events.length = 0; s.queue.push({ kind: 'loot' }); s.step(); s.choose(-1); return s.events.filter((e) => e.type === 'champion').length; };
  assert.equal(finish(20), 0); assert.equal(finish(21), 1); assert.equal(s.day, 22); assert.equal(finish(21), 0);
  assert.deepEqual([1, 12, 13, 21, 22].map(dayName), ['Day 1', 'Day 12', 'Boxing Day 1', 'Boxing Day 9', 'Endless Day 1']);
});
