import { Rng, hashSeed } from '../core/rng.js';
import { ENEMIES, BOSSES } from '../data/enemies.js';
import { MOVES, drift } from './bossMoves.js';
import { WEAPONS, PER_RANK, ground } from '../data/weapons.js';
import { MAPS, mapFor } from '../data/maps.js';
import { COMMANDERS, BASE_WEAPONS } from '../data/meta.js';
import { LANE_W, FINAL_DAY, LAST_DAY, band, makeDay, laneX, laneAt, CROWD, crowdSize, makeSquadron } from './director.js';
import { computeStats, evolved, hasSynergy, activeCombos, levelOffers, lootOffers, rollItem } from './build.js';

export const TICK = 1 / 60;
const SPAWN_Z = 58;
const SCROLL = 5.6;
const MAX_RANGE = 58; // everything you can see
const MAX_SHOTS = 320;
const ELF_DPS = 0.6; // per point of squad power; main weapons do 3 to 6
const MAX_ENEMIES = 300;
export const LINE_Z = 1.6; // the line to hold: anyone who gets this far, in any lane, goes off
const DROP_TIME = 1.7;
const SURGES = [0.3, 0.72]; // points in the day when the crowd doubles down
const CELLS = 100; // 1-unit depth buckets for hit tests

/** Squad power with soft diminishing returns past 40. Santa counts for 3. */
export function squadPower(n) { return 3 + (n <= 40 ? n : 40 * Math.pow(n / 40, 0.55)); }

/**
 * How many times more shots a crew sends than the 15 elves a run starts with. Total damage follows
 * squadPower alone; this decides how many pieces it is cut into, so bigger crews waste less on overkill.
 */
export function crewFire(n) { return Math.max(0.8, Math.min(4, Math.sqrt(squadPower(n) / 18))); }

export function gateResult(g, troops, gateBonus = 0) {
  switch (g.op) {
    case 'add': return troops + Math.round(g.val * (1 + gateBonus));
    // Multiplier gains are capped per day so armies grow steadily instead of exploding.
    case 'mul': return troops + Math.max(1, Math.min(g.cap ?? Infinity, Math.round(troops * (g.val - 1) * (1 + gateBonus))));
    case 'sub': return Math.max(1, troops - Math.max(0, Math.round(g.val)));
    case 'div': return Math.max(1, Math.round(troops / g.val));
    case 'trade': return troops - g.val;
    default: return troops;
  }
}

/**
 * Fixed-step gameplay with no rendering dependencies. The view reads public
 * state and drains `events`. The run halts while `choice` is set.
 */
export class Sim {
  /** `crowd: false` leaves only the planned waves, for tests that need a quiet street. */
  constructor({ seed, commander = 'santa', unlocks = [], naughty = false, crowd = true }) {
    this.crowd = crowd;
    this.seed = seed;
    this.naughty = naughty;
    this.rng = new Rng(hashSeed(`${seed}/combat`));
    this.offerRng = new Rng(hashSeed(`${seed}/offers`));
    const c = COMMANDERS[commander];
    this.run = {
      commanderId: commander, commander: c, weapons: [{ id: c.weapon, rank: 1 }], skills: { ...c.skills }, gear: {}, level: 1,
      gateStats: { dmg: 0, rate: 0 },
      weaponPool: [...new Set([...BASE_WEAPONS, c.weapon, ...unlocks.filter((u) => u.startsWith('weapon_')).map((u) => u.slice(7))])],
    };
    this.rerolls = 1 + (unlocks.includes('reroll') ? 2 : 0);
    this.troops = c.troops;
    this.peak = c.troops;
    this.map = null; this.lanes = 2; this.lane = 1; this.x = 0; this.px = 0; this.hold = 1;
    this.graceT = 1; this.returnT = 5; this.raised = false;
    this.cells = Array.from({ length: CELLS }, () => []);
    this.time = 0; this.dist = 0;
    this.day = 0;
    this.level = 1; this.xp = 0; this.xpNeed = 22;
    this.defeated = 0; this.cookies = 0;
    this.enemies = []; this.shots = []; this.gateRows = []; this.crates = []; this.hazards = []; this.strikes = []; this.drops = []; this.nick = 0; this.elfT = 1;
    this.nutTimer = 0;
    this.events = [];
    this.choice = null; this.queue = [];
    this.over = false; this.won = false; this.champion = false;
    this.nextId = 1;
    this.dmgLog = 0; this.dps = 0;
    this.boostT = 0; this.regenT = 0; this.shieldT = 0; this.rushT = 0; this.shield = 0;
    this.adapt = 1;
    this.stats = computeStats(this.run);
    this.startDay(1);
    if (unlocks.includes('headStart')) this.queue.push({ kind: 'level' });
  }

  emit(type, data) { this.events.push({ type, ...data }); }
  rank(id) { return this.run.skills[id] || 0; }
  get boss() { return this.enemies.find((e) => e.boss) || null; }
  get bosses() { return this.enemies.filter((e) => e.boss && e.hp > 0); }
  get nutcrackers() { const r = this.rank('nutcracker'); return r ? r + (hasSynergy(this.run, 'parade') ? 1 : 0) : 0; }
  /** Jesus as a companion, plus one when he leads. */
  get grace() { return this.rank('jesus') + (this.run.commanderId === 'jesus' ? 1 : 0); }
  get rushing() { return this.rushT < 0; }
  get dayProgress() { return Math.min(1, this.dayDist / this.plan.length); }

  laneX(i) { return laneX(i, this.lanes); }

  startDay(day) {
    this.day = day;
    this.dayDist = 0;
    this.evIdx = 0;
    this.snowStacks = 0;
    this.lostToday = 0;
    this.dayStart = this.time;
    this.plan = makeDay(this.seed, day, { adapt: this.adapt, naughty: this.naughty });
    this.bossPhase = 'none';
    this.surgeT = 0; this.surges = 0; this.dropT = 0;
    if (mapFor(day) !== this.map) this.travel(mapFor(day));
    this.emit('day', { day });
  }

  /** Arrives somewhere new with a clean street, in the nearest matching lane. */
  travel(map) {
    this.map = map;
    this.lanes = MAPS[map].lanes;
    this.lane = laneAt(this.x, this.lanes);
    this.x = this.px = this.laneX(this.lane);
    for (const k of ['enemies', 'shots', 'gateRows', 'crates', 'hazards', 'strikes', 'drops']) this[k] = [];
    // The street is already busy on arrival.
    if (this.crowd) for (let z = 27; z < SPAWN_Z; z += 7.5) for (let l = 0; l < this.lanes; l++) if (this.rng.chance(0.8)) this.march(l, z + this.rng.range(0, 3), 6);
    this.emit('map', { map });
    if (map === 'hell' && !this.run.weapons.some((w) => w.id === 'topper')) {
      this.run.weapons.push({ id: 'topper', rank: 1 });
      this.emit('armed', { weapon: 'topper' });
    }
  }

  // ---- input -------------------------------------------------------------
  move(dir) {
    const l = Math.max(0, Math.min(this.lanes - 1, this.lane + dir));
    if (l === this.lane || this.over) return false;
    this.lane = l;
    this.emit('move', { dir });
    return true;
  }

  choose(i) {
    const c = this.choice;
    if (!c) return;
    const o = c.offers[i]; // none when the player skips
    const before = activeCombos(this.run);
    if (o) this.take(o);
    this.stats = computeStats(this.run);
    for (const id of activeCombos(this.run)) if (!before.includes(id)) this.emit('combo', { id });
    this.choice = null;
    if (c.kind === 'loot') {
      if (this.day === FINAL_DAY && !this.won) { this.won = true; this.emit('victory', {}); }
      if (this.day === LAST_DAY && !this.champion) { this.champion = true; this.emit('champion', {}); }
      this.startDay(this.day + 1);
    }
  }

  take(o) {
    if (o.kind === 'skill') this.run.skills[o.id] = (this.run.skills[o.id] || 0) + 1;
    else if (o.kind === 'weapon') {
      const w = this.run.weapons.find((x) => x.id === o.id);
      if (w) w.rank++; else this.run.weapons.push({ id: o.id, rank: 1 });
    } else if (o.kind === 'item') this.run.gear[o.item.slot] = o.item;
    else if (o.kind === 'elves') this.addTroops(o.val);
    if (o.id === 'shell') this.shield = 1;
  }

  reroll() {
    if (!this.choice || this.rerolls <= 0) return false;
    this.rerolls--;
    this.choice.offers = this.choice.kind === 'level' ? levelOffers(this.run, this.offerRng) : lootOffers(this.run, this.day, this.offerRng);
    return true;
  }

  openNext() {
    const q = this.queue.shift();
    if (!q) return;
    this.choice = q.kind === 'level'
      ? { kind: 'level', offers: levelOffers(this.run, this.offerRng) }
      : { kind: 'loot', offers: lootOffers(this.run, this.day, this.offerRng) };
    this.emit('choice', { kind: q.kind });
  }

  // ---- main step ---------------------------------------------------------
  step() {
    if (this.over || this.choice) return;
    if (this.queue.length) { this.openNext(); return; }
    const dt = TICK;
    this.time += dt;
    const fighting = this.bossPhase === 'fight';
    // The crew digs in when the crowd is on top of it, so waves have to be cleared, not outrun.
    let close = 0;
    for (const e of this.enemies) if (e.z < 20 && !e.def.fly) close++;
    const busy = close > 6 + crowdSize(this.day) * 0.4;
    this.hold += ((busy ? 0.4 : 1) - this.hold) * Math.min(1, dt * 3);
    this.scroll = fighting ? 0 : SCROLL * this.hold;
    this.dist += this.scroll * dt;
    this.dayDist += this.scroll * dt;

    this.px = this.x;
    const tx = this.laneX(this.lane);
    const dx = tx - this.x;
    // ~150ms eased lane change.
    this.x = Math.abs(dx) < 0.01 ? tx : this.x + dx * (1 - Math.exp(-dt * 17));

    this.spawn();
    this.reinforce(dt);
    this.passives(dt);
    this.bucket();
    this.fire(dt);
    this.stepShots(dt);
    this.stepEnemies(dt);
    this.stepProps(dt);
    this.stepStrikes(dt);

    this.dps += (this.dmgLog / dt - this.dps) * Math.min(1, dt * 0.8);
    this.dmgLog = 0;
    if (this.troops <= 0 && this.grace && !this.raised) this.raise();
    if (this.troops <= 0 && !this.over) { this.over = true; this.troops = 0; this.emit('gameover', {}); }
  }

  /** Once per run: the crew stands back up and everyone close by is sent home. */
  raise() {
    this.raised = true;
    this.troops = Math.max(12, Math.round(this.peak * 0.4));
    this.strikes = this.strikes.filter((s) => !['slam', 'tear', 'bomb'].includes(s.kind));
    this.hazards = this.hazards.filter((h) => h.z > 25);
    for (const e of [...this.enemies]) if (!e.boss && e.z < 25 && e.hp > 0) { e.hp = 0; this.defeat(e); }
    this.emit('raise', { n: this.troops });
  }

  /** Light down the lane every second, and elves lost today find their way back. */
  graceful(dt) {
    const g = this.rank('jesus');
    if (g && (this.graceT -= dt * this.stats.rate) <= 0) {
      this.graceT = 1;
      this.fireBeam({ range: MAX_RANGE, hitsAir: true }, 1.1 * g * squadPower(this.troops) * this.dmgMul(), this.x, true, true);
    }
    if ((this.returnT -= dt) <= 0) {
      this.returnT = 4;
      const n = Math.min(this.lostToday, Math.ceil(this.troops * 0.012 * this.grace));
      if (n > 0) { this.lostToday -= n; this.addTroops(n); }
    }
  }

  spawn() {
    const evs = this.plan.events;
    while (this.evIdx < evs.length && evs[this.evIdx].at <= this.dayDist) {
      const ev = evs[this.evIdx++];
      if (ev.kind === 'wave') for (const u of ev.units) this.addEnemy(u.type, u.x, SPAWN_Z + u.dz, u);
      else if (ev.kind === 'gates') {
        this.gateRows.push({ id: this.nextId++, z: SPAWN_Z, pz: SPAWN_Z, gates: ev.gates.map((g) => ({ ...g })) });
        if (ev.crate) this.addCrate(ev.crate);
      } else if (ev.kind === 'crate') this.addCrate(ev);
      else if (ev.kind === 'hazard') {
        const van = ev.type === 'van';
        this.hazards.push({ id: this.nextId++, type: ev.type, lane: ev.lane, x: this.laneX(ev.lane), z: van ? 85 : SPAWN_Z, pz: van ? 85 : SPAWN_Z, v: van ? 11 : 0 });
        if (van) this.emit('van', { lane: ev.lane });
      } else if (ev.kind === 'boss') this.addBoss(ev);
    }
  }

  /** Keeps the street stocked: some parachute into the middle of it, the rest walk in from the far end. */
  reinforce(dt) {
    for (const d of this.drops) {
      d.t -= dt; d.pz = d.z; d.z -= this.scroll * dt;
      if (d.t <= 0) { for (const u of d.units) this.addEnemy(u.type, u.x, d.z + u.dz, u); this.emit('landed', { x: this.laneX(d.lane), z: d.z + 1.5 }); }
    }
    this.drops = this.drops.filter((d) => d.t > 0);
    if (!this.crowd || this.bossPhase === 'done' || this.bossPhase === 'loot') return;
    const boss = this.bossPhase !== 'none';
    if (this.surgeT > 0) this.surgeT -= dt;
    if (!boss && this.surges < SURGES.length && this.dayProgress > SURGES[this.surges]) { this.surges++; this.surgeT = 9; this.emit('surge', { n: this.surges }); }
    if ((this.dropT -= dt) > 0) return;
    this.dropT = 0.16;
    const per = Array(this.lanes).fill(0);
    let here = 0;
    for (const e of this.enemies) if (!e.boss && !e.def.fly && e.z < 48) { here++; per[laneAt(e.x, this.lanes)]++; }
    for (const d of this.drops) { here += d.units.length * 0.4; per[d.lane] += d.units.length; }
    // Breathes in and out so it comes in waves rather than as a constant drizzle.
    const want = crowdSize(this.day) * (boss ? CROWD.boss : this.surgeT > 0 ? 1.6 : 1 + 0.22 * Math.sin(this.time * 0.45)) * this.adapt * (this.naughty ? 1.2 : 1);
    if (here >= want || this.enemies.length > MAX_ENEMIES - 40) return;
    // Emptiest lane first, with some luck in it. Never in the boss's own lane, so there is always a clear shot.
    const taken = boss ? this.bosses.map((b) => laneAt(b.x, this.lanes)) : [];
    // On wide streets the pressure rolls from side to side, so there is a place worth being.
    const hot = (this.lanes - 1) * (0.5 + 0.5 * Math.sin(this.time * 0.32));
    let lane = -1, low = Infinity;
    per.forEach((c, l) => { const v = c + this.rng.range(0, 6) + Math.abs(l - hot) * CROWD.focus * (this.lanes > 3 ? 1 : 0); if (v < low && (this.lanes < 3 || !taken.includes(l))) { low = v; lane = l; } });
    if (lane < 0) return;
    const size = this.rng.int(2, 4) * 3;
    if (this.rng.chance(boss ? 0.4 : 0.65)) this.airdrop(lane, this.rng.range(boss ? 24 : 27, 42), size);
    else this.march(lane, boss ? 50 : 48, size);
  }

  airdrop(lane, z, size) {
    this.drops.push({ id: this.nextId++, lane, z, pz: z, t: DROP_TIME, dur: DROP_TIME, units: makeSquadron(this.rng, this.day, lane, size, this.plan.fans) });
    this.emit('airdrop', { x: this.laneX(lane), z });
  }
  march(lane, z, size) { for (const u of makeSquadron(this.rng, this.day, lane, size, this.plan.fans)) this.addEnemy(u.type, u.x, z + u.dz, u); }

  addEnemy(type, x, z, u = {}) {
    if (this.enemies.length >= MAX_ENEMIES) return null;
    const def = ENEMIES[type];
    const b = band(this.day);
    const elite = !!u.elite;
    let hp = def.hp * b.hp * (u.hpRoll || 1) * (elite ? 4.5 : 1) * (this.naughty ? 1.25 : 1) * (u.crowd ? CROWD.hp * (1 + CROWD.ramp * Math.min(11, this.day - 1)) : 1);
    const e = {
      id: this.nextId++, type, def, x, z, px: x, pz: z, hp, maxHp: hp, elite, mod: u.mod || null, crowd: !!u.crowd,
      speed: def.speed * b.speed * (u.speedRoll || 1) * (u.mod === 'caffeinated' ? 1.6 : 1),
      dmg: Math.round(def.dmg * b.dmg * (elite ? 2 : 1)), r: def.r * (elite ? 1.4 : 1),
      slow: 0, burn: 0, burnDps: 0, atk: 0, hitT: 1, knock: 0, rush: 0, goalX: x, act: this.rng.range(1, 3), phase: this.rng.next() * 6.28,
      shieldHp: u.mod === 'wrapped' ? hp * 0.5 : 0,
    };
    e.shieldMax = e.shieldHp;
    this.enemies.push(e);
    return e;
  }

  addBoss(ev) {
    const ids = ev.bosses.flatMap((id) => BOSSES[id].duo || [id]), mod = ev.mods[0] || null;
    this.bossMax = 0;
    ids.forEach((id, i) => {
      const x = ids.length > 1 ? (i ? 1 : -1) * 2.6 : 0;
      this.spawnBoss(id, { hp: BOSSES[id].hp * ev.scale, x, z: 46, mod, act: 1.8 + i * 1.6 });
    });
    this.bossName = ev.bosses.map((id) => BOSSES[id].name).join(' and ');
    this.bossPhase = 'enter';
    this.emit('boss', { name: this.bossName, title: ev.bosses.length > 1 ? 'They found each other' : BOSSES[ev.bosses[0]].title });
  }

  spawnBoss(id, { hp, x, z, mod = null, act = 1.8, size = 1 }) {
    const def = BOSSES[id], sh = mod === 'wrapped' ? hp * 0.2 : 0;
    this.bossMax += hp;
    const e = {
      id: this.nextId++, type: id, boss: id, bdef: def, size, def: { name: def.name, xp: (30 + this.day * 12) * size, armor: 0, threat: 20 }, mod,
      x, z, px: x, pz: z, hp, maxHp: hp, speed: 0, dmg: 0, r: 1.5 * size, slow: 0, burn: 0, burnDps: 0, atk: 0, hitT: 1, knock: 0, rush: 0, act, phase: 0,
      shieldHp: sh, shieldMax: sh, move: 0, half: size < 1, age: 0, targetX: x, charge: null,
    };
    this.enemies.push(e);
    return e;
  }

  addCrate(c) {
    this.crates.push({ id: this.nextId++, lane: c.lane, x: this.laneX(c.lane), z: SPAWN_Z, pz: SPAWN_Z, hp: c.hp, maxHp: c.hp, reward: c.reward, hitT: 1, r: 0.8 });
  }

  // ---- squad -------------------------------------------------------------
  addTroops(n) {
    const v = Math.max(1, Math.round(n));
    this.troops += v;
    this.peak = Math.max(this.peak, this.troops);
    this.emit('recruit', { n: v });
  }

  loseTroops(n, x, z, why) {
    if (this.shield > 0) {
      this.shield = 0;
      this.shieldT = 17 - 3 * this.rank('shell');
      this.emit('blocked', {});
      return;
    }
    const v = Math.max(1, Math.round(n * (1 - this.stats.armor)));
    const real = Math.min(v, this.troops);
    this.troops -= real;
    this.lostToday += real;
    this.emit('loss', { n: real, x, z, why });
  }

  /** Flat damage plus a sliver of the squad, so large armies still feel leaks. */
  contactDmg(e) { return (e.dmg + this.troops * 0.005 * e.def.dmg) * (e.crowd ? CROWD.dmg : 1); }

  /**
   * Someone reaches the line. It does not matter which lane they are in: they go off, and it costs elves.
   * Each of the crowd takes only part of an elf, so it is the pile-up that hurts.
   */
  breach(e) {
    const big = e.def.bomb || e.def.heavy || e.elite;
    this.nick += this.contactDmg(e) * (big ? 1.5 : 1) * Math.pow(2 / this.lanes, CROWD.wide) // you can only be in one lane
      * Math.min(1, 0.35 + this.day * 0.15); // and a new crew is easily wiped out
    e.hp = 0;
    this.emit('breach', { x: e.x, z: e.z, lane: laneAt(e.x, this.lanes), big });
    const n = Math.floor(this.nick);
    if (n > 0) { this.nick -= n; this.loseTroops(n, e.x, e.z, 'line'); }
  }

  gainXp(v) {
    this.xp += v * this.stats.xp;
    while (this.xp >= this.xpNeed) {
      this.xp -= this.xpNeed;
      this.level++; this.run.level = this.level;
      this.xpNeed = Math.round(22 + this.level * 13 + Math.pow(this.level, 1.9) * 2.6);
      this.queue.push({ kind: 'level' });
      this.emit('level', { level: this.level });
    }
  }

  passives(dt) {
    if (this.boostT > 0) this.boostT -= dt;
    if (this.grace) this.graceful(dt);
    const br = this.rank('cocoaBreak');
    const regen = br * 0.16 + this.stats.regen * 0.14;
    if (regen > 0) {
      this.regenT += dt * regen * (1 + this.day * 0.18);
      if (this.regenT >= 1) { this.regenT -= 1; this.addTroops(1); }
    }
    if (this.rank('shell') && !this.shield && (this.shieldT -= dt) <= 0) { this.shield = 1; this.emit('shield', {}); }
    const sr = this.rank('sugarRush');
    if (sr) {
      // Positive counts down to a rush; negative counts through it.
      if (this.rushT > 0) { this.rushT -= dt; if (this.rushT <= 0) { this.rushT = -(2 + sr); this.emit('rush', {}); } }
      else { this.rushT += dt; if (this.rushT >= 0) this.rushT = 12; }
    }
  }

  rateMul() {
    let r = this.stats.rate * (this.boostT > 0 ? 1.6 : 1);
    if (this.rushing) r *= evolved(this.run, 'candy') ? 3 : 2;
    return r;
  }

  dmgMul() {
    return this.stats.dmg * (1 + Math.min(0.25 * this.rank('snowEffect'), this.snowStacks * 0.01 * this.rank('snowEffect')));
  }

  /** Nearest thing to shoot in one lane. */
  pickTarget(range, lane = this.lane) {
    const x = this.laneX(lane);
    let best = null, bz = range;
    for (const e of this.enemies) if (e.z < bz && e.z > -0.5 && e.hp > 0 && !e.def.fly && Math.abs(e.x - x) < 1.25 + e.r * 0.25) { bz = e.z; best = e; }
    for (const c of this.crates) if (c.lane === lane && c.z > 0 && c.z < Math.min(bz, 34)) { bz = c.z; best = c; }
    return best;
  }

  fire(dt) {
    const rate = this.rateMul();
    const power = squadPower(this.troops) * this.dmgMul();
    // Extra weapons share the crew, with a bonus for variety.
    const share = [1, 0.66, 0.52][ground(this.run).length - 1];
    const cross = this.rank('crossfire') * 0.3;
    const crew = Math.sqrt(crewFire(this.troops)); // half goes to rate of fire, half to shots per volley
    for (const w of this.run.weapons) {
      const def = WEAPONS[w.id];
      const quick = ['shot', 'lob', 'chain'].includes(def.kind) ? crew : 1;
      w.t = (w.t ?? 0.2) - dt * rate * quick * (def.kind === 'shot' ? 1 + 0.18 * this.rank('piercing') : 1);
      if (w.t > 0) continue;
      const evo = evolved(this.run, w.id);
      if (def.kind === 'air') { this.fireAir(w, def, power, evo); continue; }
      const range = def.kind === 'cone' ? def.range + (evo ? 6 : 0) : def.range || Math.min(MAX_RANGE, def.speed ? def.speed * def.life : MAX_RANGE);
      const target = this.pickTarget(range);
      const row = this.gateRows.find((r) => r.z > 0.5 && r.z < Math.min(range, 40));
      const gate = row && row.gates.find((g) => g.lane === this.lane && (g.op === 'add' || g.op === 'sub'));
      const sides = cross ? [this.lane - 1, this.lane + 1].filter((l) => l >= 0 && l < this.lanes && this.pickTarget(range, l)) : [];
      if (!target && !gate && !(sides.length && (def.kind === 'shot' || def.kind === 'beam'))) { w.t = 0; continue; }
      w.t += def.interval;
      const dmg = def.dps * def.interval * (1 + (w.rank - 1) * (def.perRank ?? PER_RANK)) * (evo ? 1.45 : 1) * share * power / quick;
      if (gate && (!target || target.z > row.z || def.kind !== 'shot')) this.chargeGate(row, gate, def.interval * share / quick);
      this.emit('fire', { weapon: w.id, evo });
      if (def.kind === 'shot') {
        if (target || gate) this.fireShots(w, def, dmg, this.lane, target, evo);
        for (const l of sides) this.fireShots(w, def, dmg * cross, l, this.pickTarget(range, l), evo, 0.5);
      } else if (def.kind === 'beam') {
        this.fireBeam(def, dmg, this.x, evo);
        for (const l of sides) this.fireBeam(def, dmg * (cross + (evo ? 0.35 : 0)), this.laneX(l), evo, true);
        if (evo && !cross) for (const l of [this.lane - 1, this.lane + 1]) if (l >= 0 && l < this.lanes) this.fireBeam(def, dmg * 0.35, this.laneX(l), evo, true);
      } else if (!target) continue;
      else if (def.kind === 'lob') this.fireLob(def, dmg, target, evo);
      else if (def.kind === 'chain') this.fireChain(def, dmg, target, evo);
      else this.fireCone(def, dmg, range, evo);
    }
    // Every crew also lobs its own snowballs: light, but there are more of them the more elves you have.
    if ((this.elfT -= dt * rate * 6 * crewFire(this.troops)) <= 0) {
      const t = this.pickTarget(MAX_RANGE);
      this.elfT = t ? this.elfT + 1 : 0;
      if (t) {
        const lx = this.laneX(this.lane), x = this.x + this.rng.range(-1, 1) * Math.min(1.1, 0.35 + this.troops * 0.02);
        this.addShot({ kind: 'elf', x, tx: Math.max(lx - 1.05, Math.min(lx + 1.05, lx + (t.x - lx) * 0.6 + this.rng.range(-0.5, 0.5))), speed: 46, dmg: ELF_DPS * power / (6 * crewFire(this.troops)), life: 1.25 });
      }
    }
    const nuts = this.nutcrackers;
    if (nuts) {
      this.nutTimer -= dt * (1 + 0.4 * this.rank('assembly')) * this.stats.rate;
      if (this.nutTimer <= 0) {
        let fired = false;
        for (let i = 0; i < nuts; i++) {
          // Each guard watches the lane on their side, and helps in yours when it is clear.
          const side = i % 2 ? 1 : -1, l = this.lane + side, own = l >= 0 && l < this.lanes && this.pickTarget(MAX_RANGE, l);
          const t = own || this.pickTarget(MAX_RANGE);
          if (!t) continue;
          fired = true;
          this.addShot({ kind: 'nut', x: this.x + side * (1.5 + Math.floor(i / 2) * 0.5), tx: t.x, speed: 54, dmg: 0.33 * power, life: 1.1 });
          if (hasSynergy(this.run, 'parade')) this.addShot({ kind: 'nut', x: this.x + side * (1.7 + Math.floor(i / 2) * 0.5), tx: t.x + side * 0.3, speed: 50, dmg: 0.33 * power, life: 1.1 });
        }
        this.nutTimer = fired ? 0.55 : 0;
      }
    }
  }

  /** Homing stars. More ranks, more stars in the air at once. */
  fireAir(w, def, power, evo) {
    const near = this.enemies.filter((e) => e.def.fly && e.hp > 0 && e.z > -1 && e.z < def.range && Math.abs(e.x - this.x) < LANE_W * 1.6).sort((p, q) => p.z - q.z);
    if (!near.length) { w.t = 0; return; }
    w.t += def.interval;
    this.emit('fire', { weapon: w.id, evo });
    const n = 1 + Math.floor(w.rank / 2), dmg = def.dps * def.interval * (1 + (w.rank - 1) * (def.perRank ?? PER_RANK)) * power;
    for (let i = 0; i < n; i++) {
      const e = near[i % near.length], t = 0.22 + e.z * 0.012 + i * 0.05;
      this.strikes.push({ id: this.nextId++, kind: 'star', target: e.id, x: e.x, z: e.z, y: e.def.fly, sx: this.x + (i - (n - 1) / 2) * 0.6, t, dur: t, dmg, evo });
    }
  }

  chargeGate(row, g, secs) {
    g.charge += secs;
    const step = 0.42;
    const cap = Math.max(3, Math.round(g.base * 0.6));
    const cur = g.op === 'add' ? g.val - g.base : g.base - g.val;
    if (g.charge >= step && cur < cap) {
      g.charge = 0;
      const inc = Math.min(cap - cur, Math.max(1, Math.round(g.base * 0.07)));
      const way = g.op === 'add' ? 1 : -1;
      g.val += way * inc;
      while (row.gates.some((o) => o !== g && o.op === g.op && o.val === g.val)) g.val += way; // step past a matching neighbour
      this.emit('gateUp', { row: row.id, lane: g.lane, z: row.z });
    }
  }

  /** Shots fly straight up the street, sliding onto their line `tx` just after leaving the crew. */
  addShot({ kind, x, tx, speed, dmg, bounce = 0, life, evo = false, knock = 0 }) {
    if (this.shots.length >= MAX_SHOTS) return;
    this.shots.push({ id: this.nextId++, kind, x, z: 0.5, px: x, pz: 0.5, tx, vx: 0, vz: speed, dmg, bounce, life, evo, knock, hit: [], big: evo && kind === 'snowball' });
  }

  fireShots(w, def, dmg, lane, target, evo, thin = 1) {
    // Fractions carry over, so every few elves show up as extra shots.
    const want = def.count * Math.sqrt(crewFire(this.troops)) * thin * (this.shots.length > MAX_SHOTS * 0.6 ? 0.5 : 1) + (w.carry || 0);
    const n = Math.max(1, Math.floor(want));
    w.carry = Math.max(0, Math.min(1, want - n));
    const bounce = this.rank('ricochet') + (evo && w.id === 'presents' ? 2 : 0);
    const from = Math.min(1.1, 0.35 + this.troops * 0.02), lx = this.laneX(lane);
    const aim = target ? Math.max(-0.95, Math.min(0.95, target.x - lx)) : 0;
    for (let i = 0; i < n; i++) {
      const f = n === 1 ? this.rng.range(-1, 1) : (i / (n - 1)) * 2 - 1;
      // Half fan across the lane, half lean toward the target; never outside the lane.
      const off = Math.max(-1.05, Math.min(1.05, f * 0.8 * (w.id === 'presents' ? 1.3 : 0.75) + aim * 0.6));
      this.addShot({ kind: w.id, x: this.x + f * from, tx: lx + off, speed: def.speed, dmg: dmg / n, bounce, life: def.life, evo, knock: def.knock || 0 });
    }
  }

  fireBeam(def, dmg, x, evo, side = false) {
    const list = this.enemies.filter((e) => e.hp > 0 && e.z > -0.5 && e.z < def.range && (def.hitsAir || !e.def.fly) && Math.abs(e.x - x) < 0.75 + e.r).sort((p, q) => p.z - q.z);
    for (const c of this.crates) if (Math.abs(c.x - x) < 1 && c.z > 0 && c.z < 34) this.damage(c, dmg, 'beam');
    let k = 1;
    for (const e of list) { this.damage(e, dmg * k, 'beam'); k = Math.max(evo ? 0.6 : 0.2, k * (evo ? 0.95 : 0.84)); if (e.def.blocks && !evo) k *= 0.5; }
    this.emit('beam', { x, evo, side, holy: !!def.hitsAir });
  }

  fireLob(def, dmg, aim, evo) {
    const t = 0.55 + aim.z * 0.011;
    const z = Math.max(1, aim.z - (aim.boss ? 0 : ((this.scroll || 0) * (aim.reward ? 1 : 0.62) + (aim.speed || 0)) * t));
    this.strikes.push({ id: this.nextId++, kind: 'cake', x: aim.x, z, sx: this.x, t, dur: t, dmg, r: def.radius * this.stats.blast * (evo ? 1.4 : 1), evo });
  }

  fireChain(def, dmg, first, evo) {
    if (!first) return;
    const jump = evo || this.rank('tinsel') > 0, lx = this.laneX(this.lane);
    const max = evo ? 18 : def.chain + 2 * this.rank('tinsel');
    const pts = [{ x: this.x, z: 0.4 }];
    const seen = new Set();
    let cur = first, d = dmg * 0.62;
    for (let i = 0; i < max && cur; i++) {
      pts.push({ x: cur.x, z: cur.z, boss: !!cur.boss });
      seen.add(cur.id);
      this.damage(cur, d, 'volt');
      if (!evo) d *= 0.85;
      let nx = null, nd = 5.5;
      for (const e of this.enemies) {
        if (seen.has(e.id) || e.hp <= 0 || e.def.fly || (!jump && Math.abs(e.x - lx) > 1.4)) continue;
        const q = Math.hypot(e.x - cur.x, e.z - cur.z);
        if (q < nd) { nd = q; nx = e; }
      }
      cur = nx;
    }
    this.emit('bolt', { pts, evo });
  }

  fireCone(def, dmg, range, evo) {
    this.emit('spray', { range, evo });
    let hits = 0;
    for (const e of [...this.enemies, ...this.crates]) {
      if (e.def?.fly || e.z < -0.5 || e.z > range || Math.abs(e.x - this.x) > Math.min(1.1, 0.8 + e.z * 0.1) + e.r * 0.4) continue;
      hits++;
      this.damage(e, dmg * (hits > 8 ? 0.3 : 0.7), 'heat');
      if (e.def) this.scald(e, dmg * 0.9, 2 + this.rank('marshmallow'), evo);
    }
  }

  scald(e, dps, secs, spread = false) { e.burn = Math.max(e.burn, secs); e.burnDps = Math.max(e.burnDps, dps); e.burnSpread = e.burnSpread || spread; }

  bucket() {
    for (const c of this.cells) c.length = 0;
    for (const e of this.enemies) if (e.z > -2 && e.z < CELLS - 3 && !e.def.fly) this.cells[Math.floor(e.z) + 2].push(e);
  }

  stepShots(dt) {
    for (const s of this.shots) {
      s.px = s.x; s.pz = s.z;
      if (s.tx !== null) s.x += (s.tx - s.x) * (1 - Math.exp(-dt * 13)); else s.x += s.vx * dt;
      s.z += s.vz * dt; s.life -= dt;
      const dz = s.z - s.pz;
      for (const c of this.crates) {
        if (c.z > Math.min(s.pz, s.z) - 0.9 && c.z < Math.max(s.pz, s.z) + 0.9 && Math.abs(c.x - s.x) < 0.95 && !s.hit.includes(c.id)) { this.damage(c, s.dmg, s.kind); s.life = 0; break; }
      }
      if (s.life <= 0) continue;
      const lo = Math.max(0, Math.floor(Math.min(s.pz, s.z)) + 1), hi = Math.min(CELLS - 1, Math.floor(Math.max(s.pz, s.z)) + 3);
      scan: for (let ci = lo; ci <= hi; ci++) for (const e of this.cells[ci]) {
        const rr = e.r + (s.big ? 0.4 : 0.16);
        // Closest approach along this step, so fast shots can't skip past small targets.
        const near = dz === 0 ? s.z : Math.max(Math.min(s.pz, s.z), Math.min(Math.max(s.pz, s.z), e.z));
        const dx = e.x - s.x, d = e.z - near;
        if (dx * dx + d * d > rr * rr || e.hp <= 0 || s.hit.includes(e.id)) continue;
        s.hit.push(e.id);
        this.damage(e, s.dmg, s.kind, s.kind === 'elf');
        if (s.knock && !e.boss) e.knock = Math.max(e.knock, s.knock * (e.def.heavy ? 0.3 : 1));
        if (s.big) this.blast(e.x, e.z, 1.7 * this.stats.blast, s.dmg * 0.45, 'frost', e.id);
        if (e.def.blocks) { s.life = 0; break scan; } // trees stop everything
        if (s.bounce > 0) {
          s.bounce--;
          let nx = null, nd = 8;
          for (const o of this.enemies) {
            if (o.hp <= 0 || o.def.fly || s.hit.includes(o.id)) continue;
            const q = Math.hypot(o.x - s.x, o.z - s.z);
            if (q < nd) { nd = q; nx = o; }
          }
          if (nx) {
            const sp = Math.hypot(s.vx, s.vz) * 0.7;
            s.tx = null; s.vx = ((nx.x - s.x) / nd) * sp; s.vz = ((nx.z - s.z) / nd) * sp;
            s.life = Math.max(s.life, 0.4); s.dmg *= 0.75;
            break scan;
          }
        }
        s.life = 0;
        break scan;
      }
    }
    this.shots = this.shots.filter((s) => s.life > 0 && s.z < 64);
  }

  blast(x, z, r, dmg, kind, skip = 0) {
    for (const e of [...this.enemies, ...this.crates]) {
      if (e.id === skip || e.hp <= 0 || (e.def?.fly && kind !== 'star')) continue;
      const d = Math.hypot(e.x - x, e.z - z) - e.r;
      if (d < r) this.damage(e, dmg * (d < r * 0.5 ? 1 : 0.7), kind, true);
    }
    this.emit('blast', { x, z, r, kind });
  }

  /** `proc` marks secondary damage, which can never trigger further procs. */
  damage(e, amount, kind, proc = false) {
    if (e.hp <= 0) return;
    if (e.reward) { // crate
      e.hp -= amount; e.hitT = 0; this.dmgLog += amount;
      this.emit('hit', { x: e.x, z: e.z, dmg: amount, crate: true });
      if (e.hp <= 0) this.openCrate(e);
      return;
    }
    let d = amount;
    const crit = kind !== 'burn' && this.rng.chance(this.stats.crit);
    if (crit) d *= 1 + this.stats.critDmg;
    if (e.boss || e.elite) d *= 1 + this.stats.bossDmg;
    if (e.def.armor && kind !== 'volt' && kind !== 'heat') d *= 1 - e.def.armor;
    if (e.mod === 'coupons') d *= 0.72;
    if (e.slow > 0 && hasSynergy(this.run, 'flashFreeze')) d *= 1.25;
    if (e.shieldHp > 0) {
      const a = Math.min(e.shieldHp, d);
      e.shieldHp -= a; d -= a; this.dmgLog += a;
      if (e.shieldHp <= 0) this.emit('shieldBreak', { x: e.x, z: e.z });
    }
    e.hp -= d; this.dmgLog += d;
    if (kind !== 'burn') e.hitT = 0;
    this.emit('hit', { id: e.id, x: e.x, z: e.z, y: e.def.fly, dmg: d, crit, kind, boss: !!e.boss });
    if (!proc && kind !== 'burn') {
      // More, smaller hits should not mean more lucky procs.
      const luck = kind === 'heat' || kind === 'beam' ? 1 : 1 / crewFire(this.troops);
      const fr = this.rank('frostbite');
      if (fr) e.slow = Math.max(e.slow, 0.18 * fr);
      const mm = this.rank('marshmallow');
      if (mm && (this.rng.chance(0.08 * mm * luck) || (crit && hasSynergy(this.run, 'boilOver')))) this.scald(e, amount * 0.6, 2 + mm);
      const ic = this.rank('icicle');
      if (ic && !e.def.fly && this.rng.chance(kind === 'heat' || kind === 'candy' || kind === 'beam' ? 0.015 : 0.05 * luck)) {
        this.strikes.push({ id: this.nextId++, kind: 'icicle', x: e.x, z: e.z - (e.boss ? 0 : 1.5), t: 0.4, dur: 0.4, dmg: 1.1 * ic * squadPower(this.troops) * this.dmgMul(), r: 1.6 * this.stats.blast });
      }
    }
    if (e.hp <= 0) this.defeat(e);
  }

  defeat(e) {
    this.defeated++;
    this.snowStacks += e.crowd ? CROWD.xp : 1;
    this.emit('defeat', { id: e.id, enemy: e.type, x: e.x, z: e.z, elite: e.elite, boss: e.boss, size: e.size, y: e.def.fly || 0, xp: e.def.xp });
    this.gainXp(e.def.xp * (e.elite ? 3 : e.crowd ? CROWD.xp : 1));
    if (e.def.splits) for (const o of [-0.5, 0.5]) this.addEnemy(e.def.splits, e.x + o, e.z + 0.4);
    if (e.burnSpread && e.burn > 0) {
      for (const o of this.enemies) if (o !== e && o.hp > 0 && Math.hypot(o.x - e.x, o.z - e.z) < 2.6) this.scald(o, e.burnDps * 0.8, 2);
    }
    const j = this.rank('jingle');
    if (j && !e.boss && this.rng.chance(0.04 * j * (e.crowd ? CROWD.xp : 1))) this.addTroops(hasSynergy(this.run, 'openHouse') ? 3 : 1);
    if (e.elite) this.cookies += 3;
    if (e.boss) {
      this.strikes = this.strikes.filter((s) => s.by !== e.id);
      this.hazards = this.hazards.filter((h) => h.by !== e.id);
      const left = this.bosses;
      // The survivor of a pair takes it personally.
      if (left.length) for (const o of left) { if (!o.half) { o.half = true; this.emit('bossPhase', { x: o.x, z: o.z }); } } else this.bossDown();
    }
  }

  bossDown() {
    this.bossPhase = 'done';
    this.cookies += 8 + this.day * 4;
    for (const e of this.enemies) if (!e.boss && e.hp > 0) { e.hp = 0; this.emit('defeat', { id: e.id, enemy: e.type, x: e.x, z: e.z, xp: 0 }); }
    this.strikes = this.strikes.filter((s) => s.kind !== 'slam');
    this.addTroops(Math.round(band(this.day).gateBase * 1.2));
    const took = this.time - this.dayStart;
    const rough = this.lostToday > this.troops * 0.5;
    this.adapt = Math.max(0.85, Math.min(1.15, this.adapt + (rough ? -0.07 : took < 72 ? 0.06 : 0)));
    this.lootT = 1.8;
    this.emit('bossDown', { day: this.day });
  }

  openCrate(c) {
    this.emit('crate', { x: c.x, z: c.z, reward: c.reward });
    const r = c.reward;
    if (r.kind === 'elves') this.addTroops(r.val);
    else if (r.kind === 'xp') this.gainXp(r.val);
    else if (r.kind === 'boost') this.boostT = r.val;
    else this.grantGear();
  }

  grantGear() {
    const item = rollItem(this.day, this.offerRng, 1);
    const old = this.run.gear[item.slot];
    const score = (i) => i.stats.reduce((s, [, v]) => s + v, 0);
    const better = !old || score(item) > score(old);
    if (better) { this.run.gear[item.slot] = item; this.stats = computeStats(this.run); } else this.cookies += 5;
    this.emit('gear', { item, equipped: better, replaced: better ? old : null });
  }

  // ---- crowd -------------------------------------------------------------
  stepEnemies(dt) {
    for (const e of this.enemies) {
      e.px = e.x; e.pz = e.z;
      e.hitT += dt;
      if (e.hp <= 0) continue;
      if (e.burn > 0) {
        e.burn -= dt;
        e.burnAcc = (e.burnAcc || 0) + dt;
        if (e.burnAcc >= 0.4) { e.burnAcc -= 0.4; this.damage(e, e.burnDps * 0.4, 'burn', true); if (e.hp <= 0) continue; }
      } else { e.burnDps = 0; e.burnSpread = false; }
      if (e.mod === 'loyal' && e.hp < e.maxHp) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * (e.boss ? 0.006 : 0.035) * dt);
      if (e.slow > 0) e.slow = Math.max(0, e.slow - dt * 0.12);
      if (e.rush > 0) e.rush -= dt;
      if (e.boss) { this.stepBoss(e, dt); continue; }

      const slow = 1 - Math.min(0.6, e.slow);
      if (e.def.fly) { this.stepFlyer(e, dt, slow); continue; }
      let v = this.scroll * 0.62 + e.speed * slow * (e.rush > 0 ? 1.5 : 1);
      // Heavies and ranged units hold their ground for a moment so they can act.
      if (e.def.ranged && e.z < 15 && e.z > 9) v *= 0.55;
      if (e.knock > 0) { v -= e.knock * 14; e.knock = Math.max(0, e.knock - dt * 6); }
      e.z -= v * dt;
      if (e.def.hops && e.z > 9) {
        if ((e.act -= dt) <= 0) { e.act = this.rng.range(1.2, 2.2); const l = laneAt(e.x, this.lanes); e.goalX = this.laneX(l === 0 ? 1 : l === this.lanes - 1 ? l - 1 : l + (this.rng.chance(0.5) ? 1 : -1)); }
        e.x += Math.max(-1, Math.min(1, e.goalX - e.x)) * 4.5 * dt;
      }
      if (e.def.rallies) for (const o of this.enemies) if (o !== e && !o.boss && Math.abs(o.z - e.z) < 5 && Math.abs(o.x - e.x) < 4) o.rush = 0.25;
      if (e.def.heals && e.z < 56 && (e.act -= dt) <= 0) {
        e.act = 2.6;
        let n = 0;
        for (const o of this.enemies) if (o !== e && !o.boss && o.hp > 0 && o.hp < o.maxHp && Math.hypot(o.z - e.z, o.x - e.x) < 4.5) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.25); n++; }
        if (n) this.emit('heal', { x: e.x, z: e.z });
      }
      if (e.def.ranged && e.z < 26 && e.z > 3) {
        e.act -= dt;
        if (e.act <= 0) {
          e.act = 3.6;
          this.strikes.push({ id: this.nextId++, kind: 'tear', x: this.laneX(this.lane), lane: this.lane, sx: e.x, sz: e.z, z: 0, t: 1.25, dur: 1.25, dmg: e.dmg });
          this.emit('cry', { x: e.x, z: e.z });
        }
      }
      if (e.def.summons && e.z < 45 && e.z > 6) {
        e.act -= dt;
        if (e.act <= 0) {
          e.act = 4.2;
          for (const o of [-0.8, 0, 0.8]) this.addEnemy(e.def.summons, e.x + o, e.z - 1);
          this.emit('selfie', { x: e.x, z: e.z });
        }
      }
      if (e.z < LINE_Z + e.r * 0.4) this.breach(e);
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0 && e.z > -12);
    if (this.bossPhase === 'done') {
      this.lootT -= dt;
      if (this.lootT <= 0) { this.bossPhase = 'loot'; this.queue.push({ kind: 'loot' }); }
    }
    this.separate();
  }

  /** Weaves in over the crew's lane, bombing as it comes, then leaves. Dodge the ring on the ground. */
  stepFlyer(e, dt, slow) {
    e.z -= (this.scroll * 0.5 + e.speed * slow) * dt;
    const goal = this.x + Math.sin(this.time * 0.9 + e.phase) * LANE_W * 1.2;
    e.x += Math.max(-1, Math.min(1, goal - e.x)) * (e.z < 34 ? 2.1 : 0.6) * dt * slow;
    if (e.z > 32 || e.z < 2 || (e.act -= dt) > 0) return;
    e.act = e.def.bombs * this.rng.range(0.9, 1.2);
    const t = e.def.anvil ? 1.5 : 1.2;
    this.strikes.push({ id: this.nextId++, kind: 'bomb', anvil: !!e.def.anvil, x: this.laneX(this.lane), lane: this.lane, sx: e.x, sz: e.z, sy: e.def.fly, z: 0, t, dur: t, dmg: e.dmg });
    this.emit('bombs', { x: e.x, z: e.z });
  }

  /** Neighbours nudge apart in x so crowds stay readable. Uses z-sorted order, not all pairs. */
  separate() {
    const a = this.enemies;
    a.sort((p, q) => p.z - q.z);
    for (let i = 0; i < a.length; i++) {
      for (let j = i + 1; j < a.length && a[j].z - a[i].z < 0.9; j++) {
        const p = a[i], q = a[j];
        if (p.boss || q.boss || !p.def.fly !== !q.def.fly) continue;
        const min = (p.r + q.r) * 0.85, dx = q.x - p.x, dz = q.z - p.z;
        if (dx * dx + dz * dz < min * min) {
          const push = (dx >= 0 ? 1 : -1) * 0.02;
          p.x -= push; q.x += push; q.z += 0.012;
        }
      }
      const edge = this.laneX(this.lanes - 1) + 1.1;
      a[i].x = Math.max(-edge, Math.min(edge, a[i].x));
    }
  }

  stepBoss(e, dt) {
    if (this.bossPhase === 'enter') {
      e.z -= 14 * dt;
      if (e.z <= 17) { for (const b of this.bosses) b.z = 17; this.bossPhase = 'fight'; this.emit('bossReady', {}); }
      return;
    }
    e.age += dt;
    const haste = (e.half ? 1.25 : 1) * (e.mod === 'caffeinated' ? 1.2 : 1) * (e.age > 45 ? 1 + (e.age - 45) * 0.04 : 1) / (this.bosses.length > 1 ? 1.35 : 1);
    if (e.charge) this.stepCharge(e, dt);
    else e.x += Math.max(-1, Math.min(1, e.targetX - e.x)) * dt * 2.2;
    if (!e.half && e.hp < e.maxHp / 2) {
      e.half = true; e.act = Math.max(e.act, 1.2);
      this.emit('bossPhase', { x: e.x, z: e.z });
      if (e.bdef.splits) { this.splitBoss(e); return; }
    }
    if ((e.act -= dt * haste) > 0) return;
    const name = e.bdef.moves[e.move++ % e.bdef.moves.length], b = band(this.day);
    // Flat plus a share of the squad, so attacks matter for crews of any size.
    const dmg = 2 * b.dmg + this.troops * 0.16;
    e.act = MOVES[name]({
      boss: e, def: e.bdef, half: e.half, day: this.day, lane: this.lane, lanes: this.lanes, rng: this.rng, laneX: (l) => this.laneX(l),
      warn: Math.max(1, 1.5 - this.day * 0.03), emit: (t, d) => this.emit(t, d), add: (t, x, z) => this.addEnemy(t, x, z),
      hit: (lane, t, o = {}) => this.strikes.push({ id: this.nextId++, kind: 'slam', by: e.id, lane, x: this.laneX(lane), z: 0, sx: e.x, sz: e.z, t, dur: t, dmg, drop: e.bdef.drop, ...o }),
      roll: (lane, type, v, delay) => this.hazards.push({ id: this.nextId++, type, by: e.id, lane, x: this.laneX(lane), z: 17 + v * delay, pz: 17 + v * delay, v, rolls: true }),
    });
    // Shots only reach your own lane, so bosses drift slowly enough to follow.
    if (e.move % 2 === 0 && !e.charge) e.targetX = drift(e, this.lanes, (l) => this.laneX(l), this.rng);
    this.emit('bossMove', { id: e.id, move: name });
  }

  /** Runs or leaps to the crew and back; the damage comes from the strike it is timed to. */
  stepCharge(e, dt) {
    const c = e.charge;
    c.t += dt;
    if (c.t < c.warn) { e.x += (c.x - e.x) * Math.min(1, dt * 5); e.z = 17 + Math.sin((c.t / c.warn) * Math.PI) * 0.8; return; }
    const k = Math.min(1, (c.t - c.warn) / 0.84);
    e.z = 17 - Math.sin(k * Math.PI) * 14.5;
    e.air = c.jump ? Math.abs(Math.sin(k * Math.PI * 2)) * 2.4 : 0;
    if (k >= 1) { e.charge = null; e.air = 0; e.z = 17; e.targetX = this.laneX(laneAt(e.x, this.lanes)); }
  }

  /** The gingerbread man breaks into two smaller, angrier halves. */
  splitBoss(e) {
    const hp = e.hp;
    e.hp = 0; e.split = true;
    this.strikes = this.strikes.filter((s) => s.by !== e.id);
    this.bossMax -= hp;
    for (const d of [-1, 1]) this.spawnBoss(e.type, { hp: hp / 2, x: Math.max(this.laneX(0), Math.min(this.laneX(this.lanes - 1), e.x + d * 2.6)), z: 17, mod: e.mod === 'wrapped' ? null : e.mod, act: 1.6 + (d + 1) * 0.8, size: 0.68 });
    this.emit('snap', { x: e.x, z: 17 });
  }

  stepStrikes(dt) {
    for (const s of this.strikes) {
      if ((s.t -= dt) > 0) continue;
      if (s.kind === 'cake' || s.kind === 'icicle' || s.kind === 'crumb') {
        this.blast(s.x, s.z, s.r, s.dmg, s.kind === 'icicle' ? 'icicle' : 'cake');
        // Crumbs come only from primary blasts, so clusters can't cascade.
        const c = s.kind === 'crumb' ? 0 : this.rank('cluster') * 3 * (s.evo ? 2 : 1);
        for (let i = 0; i < Math.min(12, c); i++) {
          const a = this.rng.range(0, 6.28), d = this.rng.range(1.2, 3);
          this.strikes.push({ id: this.nextId++, kind: 'crumb', x: s.x + Math.cos(a) * d, z: s.z + Math.sin(a) * d, sx: s.x, sz: s.z, t: 0.35, dur: 0.35, dmg: s.dmg * 0.16, r: 1.2 * this.stats.blast });
        }
      } else if (s.kind === 'star') {
        const e = this.enemies.find((o) => o.id === s.target && o.hp > 0);
        if (e) this.damage(e, s.dmg, 'star');
        if (s.evo) this.blast(e ? e.x : s.x, e ? e.z : s.z, 2.6 * this.stats.blast, s.dmg * 0.6, 'star', s.target);
      } else if (s.kind === 'bomb') {
        const hit = Math.abs(this.x - s.x) < 1.1;
        this.emit('bombed', { x: s.x, z: 0, hit, anvil: s.anvil });
        if (hit) this.loseTroops(s.dmg + this.troops * (s.anvil ? 0.05 : 0.025), s.x, 0, 'bomb');
      } else if (s.kind === 'slam') {
        const hit = Math.abs(this.x - s.x) < 1.25;
        this.emit('slam', { lane: s.lane, x: s.x, hit, drop: s.drop });
        const by = hit && s.heal && this.enemies.find((e) => e.id === s.by);
        if (by) { by.hp = Math.min(by.maxHp, by.hp + by.maxHp * s.heal); this.emit('heal', { x: by.x, z: by.z }); }
        if (hit) this.loseTroops(s.dmg, s.x, 0, 'slam');
      } else if (s.kind === 'tear') {
        const hit = Math.abs(this.x - s.x) < 1.1;
        this.emit('splash', { x: s.x, z: 0, hit });
        if (hit) this.loseTroops(s.dmg + this.troops * 0.02, s.x, 0, 'tear');
      }
    }
    this.strikes = this.strikes.filter((s) => s.t > 0);
  }

  stepProps(dt) {
    const mv = this.scroll * dt;
    for (const r of this.gateRows) {
      r.pz = r.z; r.z -= mv;
      if (r.z <= 0 && !r.done) {
        r.done = true;
        const near = laneAt(this.x, this.lanes);
        const g = r.gates.find((q) => q.lane === near);
        if (g) this.applyGate(g, r);
      }
    }
    for (const c of this.crates) {
      c.pz = c.z; c.z -= mv; c.hitT += dt;
      if (c.z < 1 && !c.missed && Math.abs(c.x - this.x) < 1.2) { c.missed = true; this.emit('missed', { x: c.x, z: c.z }); }
    }
    for (const h of this.hazards) {
      h.pz = h.z; h.z -= mv + h.v * dt;
      if (!h.done && h.z < 1.2 && h.z > -1.5 && Math.abs(h.x - this.x) < 1.35) {
        h.done = true;
        this.loseTroops(2 * band(this.day).dmg + this.troops * 0.2, h.x, 0.5, h.type);
        this.emit('crash', { x: h.x, type: h.type });
      }
    }
    this.gateRows = this.gateRows.filter((r) => r.z > -9);
    this.crates = this.crates.filter((c) => c.z > -9 && c.hp > 0);
    this.hazards = this.hazards.filter((h) => h.z > -12);
  }

  applyGate(g, r) {
    g.used = true;
    const before = this.troops;
    if (g.op === 'dmg' || g.op === 'rate') { this.run.gateStats[g.op] += g.val / 100; this.stats = computeStats(this.run); }
    else if (g.op === 'trade') {
      if (this.troops > g.val) { this.troops -= g.val; this.grantGear(); }
    } else {
      this.troops = gateResult(g, this.troops, this.stats.gate);
      this.peak = Math.max(this.peak, this.troops);
    }
    this.emit('gate', { gate: g, row: r.id, delta: this.troops - before, x: this.laneX(g.lane) });
  }
}
