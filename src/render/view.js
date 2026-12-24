import { COMMANDERS } from '../data/meta.js';
import { Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { Camera } from '@babylonjs/core/Cameras/camera.js';
import { Batch, Crowd, newPose, place } from './crowd.js';
import { CHARACTERS as PEOPLE, DOOR_ARM, WEAPON_MODELS, PROP_MODELS } from './characters.js';
import { FOLLOWERS } from './followers.js';
import { Geo, rbox, ball, rgb, setDetail, torus, tube } from './kit.js';
import { Street } from './street.js';
import { Gates } from './gates.js';
import { Fx } from './fx.js';
import { PALETTES } from './scene.js';
import { WEAPONS } from '../data/weapons.js';
import { ENEMIES, MODS, BOSSES } from '../data/enemies.js';
import { MAPS } from '../data/maps.js';
import { LANE_W } from '../sim/director.js';
import { LINE_Z } from '../sim/sim.js';

const CHARACTERS = { ...PEOPLE, ...FOLLOWERS };

const M = new Float32Array(12), M2 = new Float32Array(12);
const ONE = [1, 1, 1];
const COATS = ['#d8344f', '#2f7fd8', '#22a06b', '#f08a24', '#8a56d8', '#1fa5a8', '#e35d9a', '#d9b02c'].map((c) => rgb(c));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const SHOT = { snowball: 'shot_snowball', candy: 'shot_candy', nut: 'shot_nut', elf: 'shot_snowball' };
const TRAIL = { snowball: rgb('#9fd4ff', 1.1), presents: rgb('#ffb14a', 0.8), candy: rgb('#ff6a80', 1.1), nut: rgb('#d9a066', 0.7) };
const FAR = 22; // beyond this, crowds use a lighter model

/** Formation slots: Santa up front, elves flanking then filling in rows behind. */
const SLOTS = [[-0.68, 0.1], [0.68, 0.1], [-1.15, -0.22], [1.15, -0.22]];
for (let r = 0; SLOTS.length < 60; r++) { const n = r % 2 ? 4 : 5; for (let i = 0; i < n; i++) SLOTS.push([(i - (n - 1) / 2) * 0.52, -0.55 - r * 0.44]); }

export function visibleElves(n, cap) { return Math.min(cap, n <= 18 ? n : Math.round(18 + Math.pow(n - 18, 0.62))); }

export class View {
  constructor(stage, overlay, settings) {
    this.stage = stage; this.overlay = overlay; this.settings = settings;
    this.street = new Street(stage);
    const low = stage.level === 0 || Math.min(screen.width, screen.height) < 700;
    this.cap = low ? 34 : 46;
    setDetail(low ? 0.7 : 0.85);
    this.crowds = {};
    const caps = { shopper: 240, tot: 240, mouse: 240, runner: 240, kid: 90, mom: 90, fakeSanta: 120, returner: 60, cart: 40, influencer: 40, pirate: 90, scooter: 50, hauler: 40, manager: 50, caroler: 50, imp: 240, brute: 50, flimp: 50, vulture: 40, wheelchair: 50, powerchair: 50 };
    for (const id in FOLLOWERS) caps[id] ??= 240;
    for (const id of ['elf', 'elf2', 'elf3', 'nutcracker']) this.crowds[id] = new Crowd(id, CHARACTERS[id](), 50, stage);
    // Hordes use cheap contact shadows, and a lighter model at a distance.
    setDetail(low ? 0.55 : 0.7);
    for (const id in caps) this.crowds[id] = new Crowd(id, CHARACTERS[id](), caps[id], stage, { cast: false });
    setDetail(0.34);
    for (const id in caps) this.crowds[`${id}.far`] = new Crowd(`${id}.far`, CHARACTERS[id](), caps[id], stage, { cast: false });
    setDetail(1);
    for (const id of ['santa', 'bryce', 'mrsClaus', 'yampa', 'yampaSit', 'rudolf', 'jesus', ...Object.keys(BOSSES).filter((k) => !BOSSES[k].duo)]) this.crowds[id] = new Crowd(id, CHARACTERS[id](), 5, stage);
    this.props = {};
    for (const [id, make] of Object.entries(PROP_MODELS)) this.props[id] = this.prop(id, make(), id.startsWith('shot') ? 260 : 60, !id.startsWith('shot'));
    this.guns = {};
    for (const [id, make] of Object.entries(WEAPON_MODELS)) this.guns[id] = this.prop(`gun_${id}`, make(), 50, false);
    this.gates = new Gates(stage);
    this.fx = new Fx(stage);
    this.bubble = new Batch([new Geo().add(ball(22), [1, 1, 1]).mesh('bubble', stage.scene, stage.tint)], 24);
    this.aura = new Batch([new Geo().add(torus(1, 0.06, 28, 6), [1, 1, 1]).mesh('aura', stage.scene, stage.glow)], 60);
    this.warn = new Batch([this.stripGeo().mesh('warn', stage.scene, stage.tint)], 24);
    this.lineHit = [];
    this.lineB = new Batch([this.lineGeo().mesh('line', stage.scene, stage.toy)], 7);
    this.lightB = new Batch([this.blobGeo('#ffe08a').mesh('light', stage.scene, stage.tint)], 4);
    this.blob = new Batch([this.blobGeo().mesh('blob', stage.scene, stage.tint)], 460);
    this.chutes = [['#e0203c', '#fff6ee'], ['#ff7a1f', '#2a1420']].map((c, i) => new Batch([this.chuteGeo(...c).mesh(`chute${i}`, stage.scene, stage.toy)], 150));
    this.elves = []; this.recoil = 0; this.santaKick = 0;
    this.t = 0; this.menu = 1; this.shakeAmt = 0; this.dist = 0; this.scroll = 0; this.kick = 0;
    this.ghosts = []; this.bossAnims = new Map(); this.hitstop = 0; this.lean = 0; this.rate = 1; this.lanes = 2; this.beamsOn = [];
    this.cam = { p: new Vector3(0, 1.6, -6), t: new Vector3(0, 1.2, 0) };
    this.setSnow();
    stage.onResize = () => { this.frameCamera(); overlay.resize(); };
    this.frameCamera();
  }

  prop(id, model, cap, cast) {
    const p = model.parts.body, meshes = p.geo.empty ? [] : [p.geo.mesh(id, this.stage.scene, this.stage.toy)];
    if (cast) this.stage.casters.push(meshes[0]);
    if (p.glow && !p.glow.empty) meshes.push(p.glow.mesh(`${id}.g`, this.stage.scene, this.stage.glow));
    return new Batch(meshes, cap);
  }
  /** Lane warning: chevrons that march toward the squad. */
  stripGeo() {
    const g = new Geo(), W = 1.18;
    const quad = (pts, c) => { const b = g.pos.length / 3; for (const [x, z] of pts) { g.pos.push(x, 0, z); g.nor.push(0, 1, 0); g.col.push(c[0], c[1], c[2], c[3]); } g.tri(b, b + 1, b + 2); g.tri(b + 1, b + 3, b + 2); };
    quad([[-W, -5], [W, -5], [-W, 16], [W, 16]], [...rgb('#ff1236'), 0.62]);
    for (let i = 0; i < 9; i++) { const z = -4 + i * 2.2; for (const s of [-1, 1]) quad([[0, z], [s * W * 0.8, z + 0.8], [0, z + 0.6], [s * W * 0.8, z + 1.4]], [...rgb('#ffe9d2'), 0.85]); }
    for (const s of [-1, 1]) quad([[s * W, -5], [s * (W - 0.07), -5], [s * W, 16], [s * (W - 0.07), 16]], [...rgb('#ffffff', 1.2), 1]);
    return g;
  }
  blobGeo(color = '#3a4a8c') {
    const g = new Geo(), n = 18;
    g.pos.push(0, 0, 0); g.nor.push(0, 1, 0); const c = rgb(color); g.col.push(...c, 0.62);
    for (const [r, k] of [[0.6, 0.45], [1, 0]]) for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832; g.pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); g.nor.push(0, 1, 0); g.col.push(...c, k); }
    for (let i = 0; i < n; i++) { const a = 1 + i, b = a + n + 1; g.tri(0, a, a + 1); g.tri(a, b, a + 1); g.tri(a + 1, b, b + 1); }
    return g;
  }

  setSnow() {
    this.flakes = Array.from({ length: 170 }, () => ({ x: (Math.random() - 0.5) * 26, y: Math.random() * 15, z: Math.random() * 46 - 9, s: 0.02 + Math.random() * 0.035, v: 1 + Math.random() * 1.2, p: Math.random() * 6 }));
    this.snowB = new Batch([new Geo().add(ball(6), [1.1, 1.12, 1.2]).mesh('snow', this.stage.scene, this.stage.glow)], 170);
  }

  frameCamera() {
    // Portrait locks horizontal framing to the three lanes; landscape locks vertical.
    const a = this.stage.aspect, cam = this.stage.camera;
    this.portrait = a < 0.8;
    cam.fovMode = this.portrait ? Camera.FOVMODE_HORIZONTAL_FIXED : Camera.FOVMODE_VERTICAL_FIXED;
    this.fov = this.portrait ? 0.57 + Math.max(0, a - 0.46) * 0.5 : 0.82;
    this.fovMenu = this.portrait ? 0.6 : 0.62;
  }

  /** One lane's worth of the line: a candy-striped ribbon with slanted bars. */
  lineGeo() {
    const g = new Geo(), n = 8, w = LANE_W / n, d = 0.17, k = 0.12;
    for (let i = 0; i < n; i++) { const x = -LANE_W / 2 + i * w, c = rgb(i % 2 ? '#e0203c' : '#fffaf2'), b = g.pos.length / 3; for (const [px, pz] of [[x - k, -d], [x + w - k, -d], [x + k, d], [x + w + k, d]]) { g.pos.push(px, 0, pz); g.nor.push(0, 1, 0); g.col.push(...c, 1); } g.tri(b, b + 1, b + 2); g.tri(b + 1, b + 3, b + 2); }
    return g;
  }

  /** Striped parachute: eight gores and four cords, hanging from y = 0 at the passenger's shoulders. */
  chuteGeo(a, b) {
    const g = new Geo(), n = 8, rows = 3, R = 0.72;
    for (let i = 0; i < n; i++) {
      const c = rgb(i % 2 ? a : b);
      for (const f of [1, -1]) { // outside, then the shaded inside
        const k = g.pos.length / 3;
        for (let r = 0; r <= rows; r++) for (let s = 0; s <= 1; s++) {
          const u = (r / rows) * 1.45, v = ((i + s) / n) * 6.2832, q = Math.sin(u);
          g.pos.push(Math.cos(v) * q * R, 0.95 + Math.cos(u) * 0.52, Math.sin(v) * q * R); g.nor.push(f * Math.cos(v) * q, f * Math.cos(u), f * Math.sin(v) * q); g.col.push(...c.map((x) => x * (f > 0 ? 1 : 0.55)), 1);
        }
        for (let r = 0; r < rows; r++) { const p = k + r * 2; if (f > 0) { g.tri(p, p + 1, p + 2); g.tri(p + 1, p + 3, p + 2); } else { g.tri(p, p + 2, p + 1); g.tri(p + 1, p + 2, p + 3); } }
      }
    }
    for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) g.add(tube([[x * 0.1, 0, z * 0.06], [x * 0.49, 1.0, z * 0.49]], 0.012, 4, { smooth: 1 }), '#3a3550');
    return g;
  }

  /** Reinforcements floating in, with shadows that gather where they will land. */
  airdrops(sim, alpha) {
    const t = this.t, chute = this.chutes[this.map === 'hell' ? 1 : 0];
    for (const d of sim.drops) {
      const z0 = lerp(d.pz, d.z, alpha), left = Math.max(0, d.t - alpha / 60) / d.dur;
      d.units.forEach((u, i) => {
        const id = d.id * 31 + i, y = left * (11 + (id % 5) * 0.7), sway = Math.sin(t * 2.6 + id) * 0.16 * Math.min(1, left * 3), z = z0 + u.dz, x = u.x + sway;
        const far = this.crowds[`${u.type}.far`], q = newPose(), e = ENEMIES[u.type];
        q.aL = -2.7; q.aR = -2.7; q.aLz = 0.25; q.aRz = -0.25; q.lL = Math.sin(t * 7 + id) * 0.35; q.lR = -q.lL; q.sway = -sway * 0.8;
        this.shadow(u.x, z, e.r * (1.5 - left * 0.9), true);
        (z > FAR && far ? far : this.crowds[u.type]).push(x, y, z, Math.PI, 1, q, COATS[id % COATS.length], ONE);
        const s = (e.r > 0.6 ? 1.5 : 1) * Math.min(1, left * 9);
        if (s > 0.05) chute.push(place(M, null, x, y + e.r * 1.7, z, 0, id, -sway * 0.8, s));
      });
    }
  }

  /** Instant change of scenery; main.js hides it behind the travel card. */
  setMap(id) {
    const m = MAPS[id];
    this.map = id; this.lanes = m.lanes;
    this.street.show(m.look); this.stage.setPalette(m.sky);
    this.ghosts.length = 0; this.beamsOn.length = 0; this.cx = undefined; this.prevX = undefined;
    const spark = { mall: [1.5, 1.15, 0.6], hell: [3, 1.0, 0.25] }[id];
    this.air = { color: spark || ONE, rise: id === 'hell', count: id === 'mall' ? 50 : 170 };
  }

  // ---- events ------------------------------------------------------------
  shake(v) { if (!this.settings.reduced) this.shakeAmt = Math.min(0.5, this.shakeAmt + v); }

  event(e, sim) {
    const { fx, overlay } = this;
    switch (e.type) {
      case 'fire': {
        this.recoil = 1; if (sim.run.weapons[0].id === e.weapon) this.santaKick = 1;
        if (e.weapon !== 'lights' && e.weapon !== 'cocoa') {
          // Bigger crews: more of them seen firing at once.
          for (let i = 0; i < Math.min(3, 1 + this.elves.length / 16 | 0); i++) { const el = this.elves[(Math.random() * this.elves.length) | 0];
          if (el) { el.kick = 1; fx.flash(el.wx, 0.62, el.wz + 0.42, 0.13, rgb('#ffe3a0', 3)); } }
        }
        break;
      }
      case 'hit':
        overlay.hit(e);
        if (Math.random() < 0.5) {
          if (e.kind === 'snowball') fx.puff(e.x, 0.85, e.z - 0.4, 2, 0.12, 1.8);
          else if (e.y) fx.spark(e.x, e.y, e.z - 0.3, 4, rgb('#ffe08a', 3)); else if (e.kind === 'volt') fx.spark(e.x, 0.9, e.z - 0.3, 2, rgb('#9fdcff', 3));
          else if (e.kind === 'heat') fx.puff(e.x, 0.9, e.z - 0.3, 1, 0.12, 1, rgb('#8a5230'));
          else if (e.kind !== 'burn') fx.confetti(e.x, 0.9, e.z - 0.4, 2, 2.4);
        }
        break;
      case 'defeat': {
        if (e.boss) {
          this.hitstop = this.settings.reduced ? 0 : 0.9; this.shake(0.5);
          for (let i = 0; i < 4; i++) fx.confetti(e.x, 1.5 + i * 0.5, e.z, 34, 10);
          fx.puff(e.x, 1, e.z, 26, 0.5, 6); fx.ring(e.x, e.z, 7, rgb('#ffd36a', 2), 0.8); fx.spark(e.x, 1.8, e.z, 40, rgb('#ffd36a', 3), { speed: 10, size: 0.13, life: 0.9 });
          this.ghosts.push({ type: e.enemy, x: e.x, z: e.z, t: 0, life: 1.1, s: BOSSES[e.boss].scale * e.size, boss: true });
          break;
        }
        if (e.y) { fx.confetti(e.x, e.y, e.z, 14, 5); fx.puff(e.x, e.y, e.z, 6, 0.26, 2.6, rgb('#6a4a58')); this.ghosts.push({ type: e.enemy, x: e.x, z: e.z, y: e.y, t: 0, life: 0.6, s: 1, id: e.id }); break; }
        fx.puff(e.x, 0.5, e.z, e.elite ? 12 : 4, 0.22, 2.4); fx.confetti(e.x, 0.9, e.z, e.elite ? 26 : 8, e.elite ? 7 : 4.6);
        this.ghosts.push({ type: e.enemy, x: e.x, z: e.z, t: 0, life: 0.5, s: e.elite ? 1.5 : 1, id: e.id });
        if (this.ghosts.length > 50) this.ghosts.shift();
        for (let i = 0; i < Math.min(3, Math.round(e.xp)) && this.orbs.length < 50; i++) this.orbs.push({ x: e.x, y: 1, z: e.z, vx: (Math.random() - 0.5) * 5, vy: 3 + Math.random() * 2, t: -Math.random() * 0.12 });
        if (e.elite) { this.shake(0.12); fx.ring(e.x, e.z, 3, rgb('#ffd36a', 1.6)); }
        break;
      }
      case 'blast':
        if (e.kind === 'returns') { fx.confetti(e.x, 0.8, e.z, 16, 6, [rgb('#c9975b'), rgb('#ead4a4'), rgb('#fbfaf6')]); fx.ring(e.x, e.z, 2.4, rgb('#ff5a3c', 2)); fx.flash(e.x, 0.8, e.z, 0.9, rgb('#ffb14a', 2), 0.14); this.shake(0.16); }
        else if (e.kind === 'icicle' || e.kind === 'frost') { fx.puff(e.x, 0.3, e.z, 6, 0.2, 3, rgb('#cfeeff')); fx.ring(e.x, e.z, e.r, rgb('#8fdcff', 1.4), 0.35); }
        else { const big = e.r > 1.5; fx.ring(e.x, e.z, e.r, rgb('#ffb14a', 1.8), 0.35); fx.flash(e.x, 0.5, e.z, big ? 0.85 : 0.35, rgb('#ffcf7a', 2.4), 0.12); fx.puff(e.x, 0.3, e.z, big ? 9 : 3, big ? 0.28 : 0.15, big ? 4 : 2, rgb('#a4683a')); if (big) { fx.confetti(e.x, 0.5, e.z, 7, 5, [rgb('#d3122f'), rgb('#17a35a')]); this.shake(0.07); } }
        break;
      case 'bolt': {
        const pts = e.pts.map((p, i) => ({ x: p.x, y: i ? (p.boss ? 1.8 : 0.9) : 0.8, z: p.z }));
        for (let i = 1; i < pts.length; i++) fx.bolt(pts[i - 1], pts[i], e.evo);
        break;
      }
      case 'beam': { const b = this.beamsOn.find((q) => q.holy === e.holy && !!q.side === !!e.side && (!e.side || Math.abs(q.x - e.x) < 0.1)); if (b) { b.t = 0; b.x = e.x; } else this.beamsOn.push({ ...e, t: 0 }); break; }
      case 'heal': fx.ring(e.x, e.z, 4.2, rgb('#57e08a', 1.2), 0.6); for (let i = 0; i < 5; i++) fx.sparks.add({ x: e.x + (Math.random() - 0.5) * 3, y: 0.6, z: e.z + (Math.random() - 0.5) * 3, vy: 2.2, size: 0.08, life: 0.7, c: rgb('#7dffb5', 2) }); break;
      case 'breach':
        this.lineHit[e.lane] = 1;
        fx.flash(e.x, 0.6, LINE_Z, e.big ? 0.8 : 0.42, rgb('#ffb14a', 2.4), 0.12); fx.ring(e.x, LINE_Z, e.big ? 2 : 1.1, rgb('#ff5a3a', 1.8), 0.3);
        fx.puff(e.x, 0.5, LINE_Z, e.big ? 9 : 4, 0.24, 3, rgb('#5a4650')); fx.confetti(e.x, 0.8, LINE_Z, e.big ? 12 : 5, 4);
        if (e.big) this.shake(0.12); break;
      case 'landed': fx.puff(e.x, 0.15, e.z, 7, 0.2, 2.4, this.map === 'hell' ? rgb('#6a4a48') : undefined); break;
      case 'map': this.setMap(e.map); break;
      case 'bombs': fx.puff(e.x, 2.6, e.z, 3, 0.16, 1.6, rgb('#4a3038')); break;
      case 'bombed':
        fx.ring(e.x, 0, e.anvil ? 2.4 : 1.7, rgb('#ff7a2a', 1.8), 0.4); fx.flash(e.x, 0.5, 0, e.anvil ? 0.9 : 0.6, rgb('#ffb14a', 2.2), 0.12); fx.puff(e.x, 0.3, 0, e.anvil ? 12 : 7, 0.26, 4, rgb('#5a4048')); fx.spark(e.x, 0.4, 0, 8, rgb('#ff9a3a', 3), { speed: 5 });
        this.shake(e.anvil ? 0.2 : 0.08); break;
      case 'raise':
        for (let i = 0; i < 3; i++) fx.ring(sim.x, 0, 5 + i * 4, rgb('#ffe08a', 2.4), 0.8 + i * 0.25);
        fx.spark(sim.x, 1, 0, 60, rgb('#ffe9a8', 3), { speed: 10, life: 1.3, size: 0.12, up: 1.6 }); this.raiseT = 1.4; break;
      case 'spray':
        for (let i = 0; i < (this.settings.reduced ? 2 : 4); i++) {
          const a = (Math.random() - 0.5) * 0.34, v = e.range * (1.5 + Math.random() * 0.5);
          fx.puffs.add({ x: this.x + (Math.random() - 0.5) * 1.1, y: 0.7, z: 0.8, vx: Math.sin(a) * v, vy: 1.3, vz: Math.cos(a) * v, g: 3, drag: 0.8, size: 0.13, grow: 2.2, life: 0.55, c: rgb(e.evo ? ['#ff7a2a', '#ffb03a'][i % 2] : ['#6d3a1c', '#8f5630', '#f7ead8'][i % 3]) });
        }
        break;
      case 'recruit':
        fx.spark(sim.x, 0.8, -0.8, Math.min(14, 4 + e.n), rgb('#7dffb5', 2.4), { speed: 3.4, up: 1.5 });
        overlay.text(`+${e.n}`, sim.x, 1.9, 0, { color: '#8dffc0', size: 26, life: 1.0 });
        break;
      case 'loss':
        this.shake(Math.min(0.12, 0.02 + e.n * 0.004));
        this.lost = (this.lost || 0) + e.n;
        fx.puff(sim.x, 0.5, 0, Math.min(12, 4 + e.n), 0.2, 3); fx.confetti(sim.x, 0.7, 0, Math.min(12, 3 + e.n), 4.5, [rgb('#12834b'), rgb('#d3122f')]);
        break;
      case 'gate': {
        const good = e.delta >= 0 && e.gate.op !== 'trade', c = good ? rgb('#5dffa8', 2) : e.gate.op === 'trade' ? rgb('#c79bff', 2) : rgb('#ff5a72', 2);
        fx.ring(e.x, 0.3, 2.6, c, 0.5); fx.spark(e.x, 1.2, 0.3, 18, c, { speed: 6, life: 0.6 });
        if (good) fx.confetti(e.x, 1.4, 0.4, 16, 5.5);
        if (e.delta) overlay.text(e.delta > 0 ? `+${e.delta}` : `−${-e.delta}`, e.x, 2.2, 0.4, { color: e.delta > 0 ? '#8dffc0' : '#ff6b7f', size: 34, life: 1.1 });
        break;
      }
      case 'gateUp': this.gates.bump(e.row, e.lane); fx.spark(sim.laneX(e.lane), 1.4, e.z - 0.2, 3, rgb('#d9fff0', 2), { speed: 2.5 }); break;
      case 'crate':
        fx.confetti(e.x, 0.8, e.z, 22, 7); fx.puff(e.x, 0.4, e.z, 8, 0.24, 3.4, rgb('#b5773c')); fx.ring(e.x, e.z, 2.6, rgb('#ffd36a', 1.8)); this.shake(0.08);
        this.beamsUp.push({ x: e.x, z: e.z, t: 0, c: { elves: '#5dffa8', xp: '#6fd2ff', boost: '#ffc53d', gear: '#c79bff' }[e.reward.kind] });
        break;
      case 'slam': if (e.drop === 'laser') { fx.beam({ x: e.x, y: 0.4, z: 20 }, { x: e.x, y: 0.3, z: -6 }, 0.55, rgb('#ff3a4a', 3), 0.3); fx.spark(e.x, 0.4, 0, 14, rgb('#ff8a7a', 3), { speed: 6 }); this.shake(e.hit ? 0.25 : 0.06); break; }
        fx.ring(e.x, 0.5, 2.6, rgb('#ff6a4a', 2), 0.5); fx.puff(e.x, 0.2, 0, 16, 0.34, 5); this.shake(e.hit ? 0.34 : 0.16); break;
      case 'splash': fx.spark(e.x, 0.3, 0, 12, rgb('#7fd6ff', 1.3), { speed: 4, size: 0.1 }); fx.ring(e.x, 0, 1.4, rgb('#7fd6ff', 1.2), 0.35); break;
      case 'crash': fx.confetti(e.x, 0.8, 0.5, 14, 6, [rgb('#ffb81c'), rgb('#d3122f')]); fx.puff(e.x, 0.4, 0.5, 14, 0.3, 4.5); this.shake(0.35); break;
      case 'blocked': fx.ring(sim.x, 0, 2.6, rgb('#ff9fc0', 2), 0.5, 0.6); fx.spark(sim.x, 1, 0, 20, rgb('#ffc0d4', 2), { speed: 6 }); break;
      case 'shieldBreak': fx.spark(e.x, 1, e.z, 14, rgb('#9fe6ff', 2), { speed: 6 }); fx.ring(e.x, e.z, 2, rgb('#9fe6ff', 1.6)); break;
      case 'bossMove': this.bossAnims.set(e.id, 1); break;
      case 'blink': for (const x of [e.from, e.x]) { fx.puff(x, 0.8, e.z, 16, 0.4, 4, rgb('#b98cf0')); fx.ring(x, e.z, 3, rgb('#c58bff', 1.6)); } break;
      case 'snap': fx.puff(e.x, 1, e.z, 24, 0.4, 6, rgb('#b06a2c')); fx.ring(e.x, e.z, 5, rgb('#ffd36a', 2)); this.shake(0.4); break;
      case 'bossReady': this.shake(0.3); break;
      case 'bossPhase': fx.ring(e.x, e.z, 5, rgb('#ff5a4a', 2), 0.7); fx.puff(e.x, 0.4, e.z, 18, 0.36, 5); this.shake(0.3); break;
            case 'combo': fx.ring(sim.x, 0, 4.5, rgb('#ffd36a', 2.4), 0.9); fx.spark(sim.x, 1, 0, 36, rgb('#ffd36a', 3), { speed: 9, life: 0.9, size: 0.1 }); fx.confetti(sim.x, 1.2, 0, 34, 8); break;
      case 'rush': fx.ring(sim.x, 0, 2.6, rgb('#ff8fb8', 2), 0.5); break;
      case 'grab': fx.confetti(e.x, 0.8, e.z, 8, 4); break;
      default:
    }
  }

  reset(menu) {
    if (menu || !this.map) this.setMap('side');
    this.beamsOn.length = 0; this.raiseT = 0;
    this.elves.length = 0; this.ghosts.length = 0; this.orbs = []; this.beamsUp = []; this.targetMenu = menu ? 1 : 0; this.overlay.clear();
  }

  // ---- per frame ---------------------------------------------------------
  /** `running` drives leg motion; `alpha` interpolates between sim ticks. */
  render(sim, alpha, dt, { paused, commander }) {
    const st = this.stage, { fx } = this;
    const gdt = paused ? 0 : this.slowDt(dt) * this.rate;
    this.t += paused ? dt : gdt;
    this.menu = damp(this.menu, this.targetMenu, 4.2, dt);
    if (Math.abs(this.menu - this.targetMenu) < 0.002) this.menu = this.targetMenu;
    const scroll = paused || !sim || sim.over ? 0 : sim.scroll || 0;
    this.scroll = damp(this.scroll, scroll, 8, dt);
    if (sim) this.dist = sim.dist - (1 - alpha) * (scroll / 60);
    fx.scale = this.settings.reduced ? 0.35 : st.level === 0 ? 0.55 : 1;
    this.x = sim ? lerp(sim.px, sim.x, alpha) : 0;
    this.street.update(this.dist, ((this.lanes - 3) / 2) * LANE_W, this.lanes);
    fx.begin();
    for (const k in this.crowds) this.crowds[k].begin();
    for (const k in this.props) this.props[k].begin();
    for (const k in this.guns) this.guns[k].begin();
    this.bubble.begin(); this.aura.begin(); this.warn.begin(); this.blob.begin(); this.lightB.begin();
    for (const c of this.chutes) c.begin();

    this.lineB.begin();
    if (sim) for (let l = 0; l < sim.lanes; l++) { const k = 1 + (this.lineHit[l] = Math.max(0, (this.lineHit[l] || 0) - gdt * 3)) * 2; this.lineB.push(place(M, null, sim.laneX(l), 0.03, LINE_Z), k, k, k); }
    this.lineB.end();
    this.squad(sim, gdt, commander);
    if (sim) {
      this.enemies(sim, alpha, gdt);
      this.airdrops(sim, alpha);
      this.shots(sim, alpha);
      this.strikes(sim);
      this.objects(sim, alpha, gdt);
    }
    this.gates.update(sim ? sim.gateRows : [], alpha, sim || { troops: 0, stats: { gate: 0 }, laneX: () => 0 }, gdt);
    this.snow(gdt || dt, this.scroll);

    for (const k in this.crowds) this.crowds[k].end();
    for (const k in this.props) this.props[k].end();
    for (const k in this.guns) this.guns[k].end();
    this.bubble.end(); this.aura.end(); this.warn.end(); this.blob.end(); this.lightB.end();
    for (const c of this.chutes) c.end();
    fx.update(gdt, this.scroll);
    this.moveCamera(dt);
    this.flushLoss(gdt);
    if (sim && this.targetMenu === 0) this.overlay.draw(sim, alpha, gdt, this.scroll);
  }

  /** Rapid hits merge into one loss number. */
  flushLoss(dt) {
    this.lossT = (this.lossT || 0) - dt;
    if (this.lost && this.lossT <= 0) { this.overlay.text(`−${this.lost}`, this.x, 1.7, 0, { color: '#ff6b7f', size: 28, life: 1.0 }); this.lost = 0; this.lossT = 0.35; }
  }

  slowDt(dt) { return this.hitstop > 0 ? dt * 0.3 : dt; }
  /** Simulation speed: brief slow motion when a boss falls. */
  timeScale(dt) { if (this.hitstop > 0) { this.hitstop -= dt; return 0.3; } return 1; }

  shadow(x, z, r, always = false) { if (always || !this.stage.shadow) this.blob.push(place(M2, null, x, 0.025, z, 0, 0, 0, r)); }

  squad(sim, dt, commander) {
    const t = this.t, m = this.menu, run = sim ? this.scroll / 5.6 : 0;
    const weapons = sim ? sim.run.weapons.map((w) => w.id) : [COMMANDERS[commander]?.weapon || 'snowball', 'presents', 'candy'];
    const want = sim ? visibleElves(sim.troops, this.cap) : 11;
    while (this.elves.length < want) this.elves.push({ x: (Math.random() - 0.5) * 2, z: -5 - Math.random(), age: 0, kick: 0, ph: Math.random() * 6.28, s: 0.94 + Math.random() * 0.12, wx: 0, wz: 0 });
    if (this.elves.length > want) this.elves.length = want;
    const vx = sim ? (sim.laneX(sim.lane) - this.x) : 0;
    this.lean = damp(this.lean, Math.max(-1, Math.min(1, vx * 0.5)), 14, dt || 0.016);
    this.recoil = Math.max(0, this.recoil - dt * 9); this.santaKick = Math.max(0, this.santaKick - dt * 8);
    const turn = m * Math.PI, tint = null, f = sim && sim.boostT > 0 ? [1.25, 1.15, 0.9] : sim && sim.rushing && sim.rank('sugarRush') ? [1.3, 1.05, 1.15] : ONE;
    const kinds = [this.crowds.elf, this.crowds.elf2, this.crowds.elf, this.crowds.elf3, this.crowds.elf];
    this.elves.forEach((e, i) => {
      const [sx, sz] = SLOTS[i % SLOTS.length];
      // In the menu the crew turns to face the player and fans out behind Santa.
      const mi = i % 11, tx = lerp(sx, [-0.72, 0.72, -1.2, 1.2, -0.42, 0.42, -0.95, 0.95, 0, -1.45, 1.45][mi], m), tz = lerp(sz, [0.1, 0.1, 0.45, 0.45, 0.75, 0.75, 1.0, 1.0, 1.1, 0.95, 0.95][mi], m);
      e.age += dt || 0.016;
      e.x = damp(e.x, tx, 7, dt || 0.016); e.z = damp(e.z, tz, 6, dt || 0.016); e.kick = Math.max(0, e.kick - dt * 9);
      const ph = t * 13 + e.ph, q = newPose(), idle = 1 - run;
      const pop = Math.min(1, e.age * 4), s = e.s * (pop < 1 ? 1.25 * Math.sin(pop * 1.9) : 1);
      q.lL = Math.sin(ph) * 0.95 * run; q.lR = -q.lL;
      q.bob = Math.abs(Math.cos(ph)) * 0.05 * run + idle * Math.max(0, Math.sin(t * 5 + e.ph)) * 0.035 * (1 + m);
      q.lean = 0.12 * run - e.kick * 0.14; q.sway = Math.sin(ph) * 0.05 * run - this.lean * 0.22;
      q.headX = -0.1 * run; q.headZ = Math.sin(t * 2.2 + e.ph) * 0.09 * (idle + 0.3);
      q.aR = -1.35 + e.kick * 0.35; q.aL = -1.25 + e.kick * 0.25; q.aLz = 0.45; q.aRz = -0.15;
      const cheer = sim?.won && sim.choice === null && this.cheer > 0;
      if ((m > 0.5 && i % 3 === 1) || cheer) { q.aL = -2.9; q.aLz = 0.3 + Math.sin(t * 9 + e.ph) * 0.3; }
      const lag = this.x + (this.prevX - this.x) * Math.min(1, -Math.min(0, sz) * 0.25);
      e.wx = lag + e.x; e.wz = e.z;
      this.shadow(e.wx, e.wz, 0.26);
      const b = kinds[i % 5].push(e.wx, 0, e.wz, turn * (e.x > 0 ? 1 : -1) - this.lean * -0.35 * (1 - m), s, q, tint, f);
      this.guns[weapons[(i >> 1) % weapons.length]].push(place(M, b, 0.1, 0.2, 0.26 - e.kick * 0.07, 0.02, 0, 0, 0.95), ...f);
    });
    this.prevX = damp(this.prevX ?? this.x, this.x, 9, dt || 0.016);
    // Commander
    const id = sim ? sim.run.commanderId : commander, c = this.crowds[id], ph = t * 10.5, q = newPose();
    q.lL = Math.sin(ph) * 0.8 * run; q.lR = -q.lL; q.bob = Math.abs(Math.cos(ph)) * 0.06 * run + (1 - run) * Math.sin(t * 2.4) * 0.012;
    q.lean = 0.07 * run - this.santaKick * 0.05; q.sway = Math.sin(ph) * 0.05 * run - this.lean * 0.16;
    q.headX = -0.05; q.headZ = Math.sin(t * 1.7) * 0.05;
    q.aR = lerp(-1.4 + this.santaKick * 0.25, -1.25, m); q.aRz = -0.12;
    q.aL = lerp(-1.25, -2.75, m); q.aLz = lerp(0.42, 0.5 + Math.sin(t * 6) * 0.25, m);
    const dog = id === 'yampa', sit = dog && m > 0.5;
    if (dog) this.poseDog(q, sit, run);
    this.shadow(this.x, 0.55, 0.5);
    const z0 = lerp(0.62, -0.35, m);
    const b = (sit ? this.crowds.yampaSit : c).push(this.x, 0, z0, turn + this.lean * 0.3 * (1 - m), dog ? (sit ? 1.12 : 1.2) : 1, q, null, f);
    if (id === 'jesus') this.halo(this.x, z0, dt);
    if (!sit) this.guns[weapons[0]].push(place(M, b, 0.33, dog ? 0.27 : 0.38, (dog ? 0.0 : 0.52) - this.santaKick * 0.1, 0.02, 0, 0, dog ? 1.1 : 1.55), ...f);
    if (sim) {
      for (let i = 0; i < sim.nutcrackers; i++) {
        const side = i % 2 ? 1 : -1, q2 = newPose(), p2 = t * 9 + i;
        q2.lL = Math.sin(p2) * 0.7 * run; q2.lR = -q2.lL; q2.aL = q2.aR = -1.45; q2.bob = Math.abs(Math.cos(p2)) * 0.04 * run;
        const X = this.x + side * (1.5 + Math.floor(i / 2) * 0.5), Z = 0.3 - Math.floor(i / 2) * 0.6;
        this.shadow(X, Z, 0.3); this.crowds.nutcracker.push(X, 0, Z, 0, 0.95, q2, null, ONE);
      }
      if (sim.rank('jesus')) {
        const q3 = newPose(), p3 = t * 9, X = this.x + 1.15, Z = 1.5;
        q3.lL = Math.sin(p3) * 0.5 * run; q3.lR = -q3.lL; q3.bob = Math.abs(Math.cos(p3)) * 0.03 * run; q3.aL = -0.55; q3.aR = -0.55; q3.aLz = -0.75 + Math.sin(t * 1.6) * 0.06; q3.aRz = 0.75 - Math.sin(t * 1.6) * 0.06; q3.headZ = Math.sin(t * 1.3) * 0.04;
        this.shadow(X, Z, 0.34); this.crowds.jesus.push(X, 0, Z, -this.lean * -0.2, 1.08, q3, null, ONE); this.halo(X, Z, dt);
      }
      if ((this.raiseT = Math.max(0, (this.raiseT || 0) - dt)) > 0) { const k = this.raiseT / 1.4; this.fx.streakB.push(place(M, null, this.x, 5, 0, 0, 0, 0, 2.6 * k, 7, 2.6 * k), 2.6, 2.1, 1.0, 0.5 * k); }
      if (sim.shield) this.bubble.push(place(M, null, this.x, 0.7, -0.6, 0, t, 0, 1.75, 1.35, 2.1), 1, 0.35, 0.6, 0.26);
    }
  }

  /** Four legs: a gallop in play; on the menu, a wag, a head tilt and now and then a paw. */
  poseDog(q, sit, run) {
    const t = this.t, p = t * 13;
    q.aLz = q.aRz = 0; q.twist = 0;
    if (sit) {
      const tilt = Math.sin(t * 0.8), wave = Math.max(0, Math.sin(t * 0.55 + 1) - 0.55) / 0.45;
      q.tail = Math.sin(t * 10) * 0.35; q.headZ = Math.sign(tilt) * Math.min(1, Math.abs(tilt) * 2) * 0.2; q.headX = 0.02; q.lean = q.sway = q.bob = q.lL = q.lR = 0;
      q.aR = -1.1 * wave - Math.sin(t * 9) * 0.12 * wave; q.aL = 0;
      return;
    }
    const s = Math.sin(p), c = Math.cos(p);
    q.aL = -s * 0.85 * run; q.aR = -Math.sin(p - 0.55) * 0.85 * run; q.lL = s * 0.8 * run; q.lR = Math.sin(p + 0.45) * 0.8 * run;
    q.bob = Math.max(0, c) * 0.1 * run; q.lean = s * 0.1 * run - this.santaKick * 0.05; q.sway = -this.lean * 0.14;
    q.headX = -q.lean * 0.8; q.tail = Math.sin(t * (run > 0.3 ? 15 : 9)) * 0.5;
  }

  /** Soft light on the ground and a few drifting motes. */
  halo(x, z, dt) {
    const r = 0.78 + Math.sin(this.t * 2) * 0.04;
    this.lightB.push(place(M, null, x, 0.05, z, 0, 0, 0, r * 1.5));
    if (Math.random() < dt * 5) this.fx.sparks.add({ x: x + (Math.random() - 0.5) * 0.8, y: 0.3, z: z + (Math.random() - 0.5) * 0.8, vy: 0.9, size: 0.04, life: 1.1, c: rgb('#ffe9a8', 2.6) });
  }

  /** Shared run/attack animation per enemy type. */
  poseEnemy(type, ph, t, e) {
    const q = newPose(), s = Math.sin(ph);
    q.lL = s * 0.8; q.lR = -q.lL; q.bob = Math.abs(Math.cos(ph)) * 0.05; q.sway = s * 0.06; q.headZ = -s * 0.06; q.lean = 0.12;
    const near = e.z < 8 ? 1 : 0;
    switch (type) {
      case 'shopper': q.aL = -1.25 + Math.sin(ph * 0.5) * 0.35 - near * 0.5; q.aR = -1.25 - Math.sin(ph * 0.5) * 0.35 - near * 0.5; break;
      case 'runner': q.lL = s * 1.15; q.lR = -q.lL; q.lean = 0.42; q.headX = -0.32; q.aL = 0.9 + s * 0.3; q.aR = 0.9 - s * 0.3; q.aLz = -0.35; q.aRz = 0.35; q.bob *= 1.8; break;
      case 'kid': q.aL = -2.5 + s * 0.2; q.aR = -2.5 - s * 0.2; q.aLz = -0.4; q.aRz = 0.4; q.headX = -0.2 + Math.sin(t * 14) * 0.05; q.headZ = Math.sin(t * 5 + ph) * 0.14; break;
      case 'mom': q.aL = -1.05; q.aLz = 0.35; q.aR = -0.8 + s * 0.3; q.twist = s * 0.08; q.lean = 0.05; break;
      case 'fakeSanta': case 'miniSanta': q.aR = -2.5 + Math.sin(t * 22 + ph) * 0.35; q.aL = s * 0.5; q.sway = s * 0.12; break;
      case 'returner': q.aL = q.aR = -1.35; q.aLz = 0.12; q.aRz = -0.12; q.sway = s * 0.1; q.lean = 0.02; q.headZ = 0.12; break;
      case 'cart': q.aL = q.aR = -1.35; q.sway = s * 0.02; q.bob *= 0.4; q.lean = 0; break;
      case 'influencer': q.aR = -1.75; q.aRz = -0.1; q.aL = -0.3 + s * 0.3; q.headZ = 0.16; q.twist = 0.25; break;
      case 'mouse': case 'tot': q.aL = -2.7 + s * 0.4; q.aR = -2.7 - s * 0.4; q.aLz = 0.3; q.aRz = -0.3; q.bob *= 2; q.sway = s * 0.16; break;
      case 'imp': q.lL = s * 1.0; q.lR = -q.lL; q.aR = -1.35 + s * 0.25; q.aL = -0.6 + s * 0.6; q.bob *= 1.7; q.lean = 0.2; break;
      case 'brute': q.aR = -1.1 - Math.max(0, s) * 0.7 - near * 0.6; q.aL = 0.3 - s * 0.4; q.sway = s * 0.1; q.lean = 0.1; break;
      case 'flimp': case 'vulture': {
        const f = Math.sin(t * (type === 'flimp' ? 15 : 8) + ph * 0.05);
        q.aLz = -0.15 - f * 0.6; q.aRz = 0.15 + f * 0.6; q.bob = -f * 0.07 + Math.sin(t * 2 + ph * 0.1) * 0.12; q.sway = Math.sin(t * 1.7 + ph * 0.05) * 0.16; q.lean = 0.16; q.headX = 0.2; q.headZ = 0; break;
      }
      case 'pirate': q.lean = 0.24; q.lL = s * 1.05; q.lR = -q.lL; q.aL = -0.5; q.aR = -0.9 - s * 0.5; q.headY = Math.sin(t * 5 + ph * 0.1) * 0.4; break;
      case 'scooter': q.aL = q.aR = -1.15; q.aLz = 0.1; q.aRz = -0.1; q.bob = Math.abs(Math.sin(ph * 2)) * 0.015; q.sway = s * 0.02; q.lean = 0; break;
      case 'hauler': q.aL = q.aR = -1.25; q.sway = s * 0.05; q.lean = 0.02; break;
      // Wheels are the leg parts, so they roll. One pushes the rims, the other has a hand on the joystick.
      case 'wheelchair': { const p = Math.sin(ph * 0.7); q.lL = q.lR = t * e.speed * 3 + ph; q.aL = q.aR = -0.2 + p * 0.55; q.aLz = -0.16; q.aRz = 0.16; q.bob = q.sway = q.headZ = 0; q.lean = 0.03 + p * 0.04; break; }
      case 'powerchair': q.lL = q.lR = t * e.speed * 5 + ph; q.aR = -1.0; q.aRz = 0.08; q.aL = -2.3 + Math.sin(t * 8 + ph) * 0.3; q.aLz = 0.38; q.bob = Math.abs(Math.sin(ph * 2)) * 0.01; q.sway = q.lean = 0; q.headZ = Math.sin(t * 2.5 + ph) * 0.07; break; // shaking a fist
      case 'superfan': q.aR = Math.PI - 0.2; q.aRz = -0.25 + Math.sin(t * 7 + ph) * 0.3; q.aL = s * 0.7; q.bob *= 2; break;
      case 'trainee': q.aL = -0.35 + s * 0.35; q.aR = -0.35 - s * 0.35; q.aLz = -0.3; q.aRz = 0.3; q.sway = s * 0.13; q.headX = -0.1; break;
      case 'knockoff': q.aL = s * 0.9; q.aR = -s * 0.9; q.headY = Math.sin(t * 4 + ph * 0.1) * 0.5; q.bob *= 1.6; break;
      case 'cousin': q.aL = q.aR = -1.3; q.aLz = 0.18; q.aRz = -0.1; q.sway = s * 0.12; break;
      case 'clerk': q.aR = -1.35 + s * 0.08; q.aL = -0.3 + s * 0.25; q.lean = 0.22; q.headX = -0.12; break;
      case 'grumblet': q.aL = -0.8 + s * 0.7; q.aR = -0.8 - s * 0.7; q.lean = 0.25; q.headX = -0.15; q.sway = s * 0.14; break;
      case 'krampling': q.aR = -1.2 - Math.max(0, s) * 1.1; q.aL = -0.5 + s * 0.5; q.bob *= 2.2; q.lean = 0.18; break;
      case 'snowpup': q.aL = -0.5 - s * 0.9; q.aR = -0.5 + s * 0.9; q.aLz = -0.3; q.aRz = 0.3; q.sway = s * 0.18; break;
      case 'bot': q.lean = 0; q.bob = Math.abs(Math.sin(ph * 2.5)) * 0.012; q.sway = Math.sin(ph) * 0.02; q.headZ = 0; break;
      case 'ginger': q.lL = s * 0.7; q.lR = -q.lL; q.aL = -s * 0.8; q.aR = s * 0.8; q.aLz = -0.5; q.aRz = 0.5; q.sway = s * 0.2; q.bob *= 2; q.lean = 0.05; break;
      case 'intern': q.lL = s * 1.05; q.lR = -q.lL; q.aR = -1.3 + Math.sin(ph * 2) * 0.12; q.aL = -0.9 + s * 0.6; q.lean = 0.25; q.headX = -0.15; break;
      case 'advocate': q.aL = -1.5 + Math.sin(t * 6 + ph) * 0.35; q.aR = s * 0.35; q.lean = 0.06; break;
      case 'manager': q.aR = -1.75 + Math.sin(t * 9) * 0.1; q.aL = -0.3 - Math.max(0, Math.sin(t * 6)) * 1.5; break;
      case 'caroler': q.aL = -1.1; q.aR = -1.2; q.aLz = 0.45; q.aRz = -0.2; q.headX = -0.15 + Math.sin(t * 5) * 0.08; q.sway = Math.sin(t * 2.5 + ph * 0.1) * 0.1; q.lean = 0; break;
      default:
    }
    return q;
  }

  enemies(sim, alpha, dt) {
    const t = this.t;
    for (const e of sim.enemies) {
      const x = lerp(e.px, e.x, alpha), z = lerp(e.pz, e.z, alpha);
      const hit = Math.max(0, 1 - e.hitT / 0.13);
      const k = 1 + hit * 1.5, f = e.slow > 0.02 ? [0.55 * k, 0.85 * k, 1.35 * k] : e.burn > 0 ? [1.3 * k, 0.85 * k, 0.65 * k] : [k, k, k];
      if (e.boss) { this.boss(sim, e, x, z, f, hit, dt); continue; }
      const mini = e.type === 'miniSanta', c = this.crowds[(mini ? 'fakeSanta' : e.type) + (z > FAR && !e.elite ? '.far' : '')];
      const s = (mini ? 0.66 : 1) * (e.elite ? 1.5 : 1), ph = t * (5.5 + e.speed * 2.1) * (1 - Math.min(0.6, e.slow)) + e.phase;
      const q = this.poseEnemy(e.type, ph, t, e);
      q.sq = 1 - hit * 0.13; q.lean -= hit * 0.22;
      const y = e.def.fly || 0;
      this.shadow(x + 0.1, z + 0.12, e.r * (y ? 0.8 : 1.05), true);
      if (e.rush > 0 && Math.random() < dt * 3) this.fx.puff(x, 0.1, z + 0.3, 1, 0.12, 0.8);
      c.push(x, y, z, Math.PI + Math.max(-0.4, Math.min(0.4, (this.x - x) * -0.1)), s, q, COATS[e.id % COATS.length], f);
      if (e.type === 'returner' && Math.sin(t * (e.z < 12 ? 26 : 9)) > 0.7) this.fx.flash(x, 0.98, z - 0.45, 0.11, rgb('#ff3030', 3), 0.07);
      if (e.type === 'kid' && z < 26 && Math.random() < dt * 5) this.fx.sparks.add({ x: x + (Math.random() - 0.5) * 0.3, y: 0.85, z: z - 0.2, vx: (Math.random() - 0.5) * 2, vy: 1.6, vz: -0.4, g: 8, size: 0.045, life: 0.5, c: rgb('#7fd6ff', 1.2) });
      if (e.elite) {
        const col = rgb(MODS[e.mod]?.color || '#ffc53d', 1.7), r = e.r * (1.35 + Math.sin(t * 5) * 0.08);
        this.aura.push(place(M, null, x, 0.09, z, 0, t, 0, r, r * 0.6, r), ...col);
        if (e.shieldHp > 0) this.bubble.push(place(M, null, x, 0.95 * s, z, 0, 0, 0, 0.75 * s, 1.0 * s, 0.75 * s), 0.3, 0.75, 1.1, 0.34);
      }
    }
    // Happy customers hop away and shrink out.
    this.ghosts = this.ghosts.filter((g) => (g.t += dt) < g.life);
    for (const g of this.ghosts) {
      g.z -= this.scroll * dt * 0.4;
      const k = g.t / g.life, q = newPose(), mini = g.type === 'miniSanta';
      q.aL = -2.9; q.aR = -2.9; q.aLz = 0.35; q.aRz = -0.35; q.lL = 0.5; q.lR = -0.5;
      const s = (mini ? 0.66 : 1) * g.s * (k > 0.4 ? 1 - ((k - 0.4) / 0.6) ** 2 : 1);
      if (s > 0.02) this.crowds[mini ? 'fakeSanta' : g.type]?.push(g.x, (g.y ? g.y * (1 - k * k) : 0) + Math.sin(k * 2.6) * (g.boss ? 1.6 : 0.9), g.z, Math.PI + k * (g.boss ? 14 : 7), s, q, COATS[(g.id || 0) % COATS.length], [1.25, 1.25, 1.25]);
    }
  }

  boss(sim, e, x, z, f, hit, dt) {
    const t = this.t, q = newPose(), run = !!e.charge && e.charge.t > e.charge.warn;
    const walk = sim.bossPhase === 'enter' || run ? 1 : Math.min(1, Math.abs(e.targetX - e.x) * 1.2), ph = t * (run ? 16 : 7) + e.id;
    const a = Math.max(0, (this.bossAnims.get(e.id) || 0) - dt * 0.75);
    this.bossAnims.set(e.id, a);
    const wind = a > 0.45 ? Math.min(1, (1 - a) / 0.25) : Math.max(0, a / 0.45), thr = a < 0.45 ? Math.sin(Math.min(1, a / 0.45) * Math.PI) : 0;
    q.lL = Math.sin(ph) * 0.6 * walk; q.lR = -q.lL; q.bob = Math.abs(Math.cos(ph)) * 0.05 * walk + Math.sin(t * 2.5 + e.id) * 0.015; q.sway = Math.sin(ph) * 0.05 * walk;
    q.sq = 1 - hit * 0.035; q.headZ = Math.sin(t * 2 + e.id) * 0.06; q.lean = -0.1 * wind + thr * 0.3 + (run ? 0.25 : 0);
    q.aL = -0.4 - wind * 2 + thr; q.aR = -0.4 - wind * 2 + thr; q.aLz = -0.25; q.aRz = 0.25;
    let y = e.air || 0, ry = 0;
    switch (e.type) {
      case 'doorbuster': q.aR = Math.PI - 0.1 - thr * 1.5; q.aRz = -0.32 + Math.sin(this.t * 4) * 0.12; q.aL = -DOOR_ARM - wind * 0.9 + thr * 0.35; break; // the door stays up as a shield, and swings
      case 'counterfeit': q.aR = -2.4 + Math.sin(t * 20) * 0.3; q.twist = Math.sin(t * 1.4) * 0.12; break;
      case 'fatherInLaw': q.aL = q.aR = -0.75; q.aLz = 0.4; q.aRz = -0.4; q.twist = wind * 1.1 - thr * 1.9; q.lean = 0.12; break; // golf swing
      case 'motherInLaw': q.aR = -1.35 - wind * 0.6; q.aL = -0.3 - Math.max(0, Math.sin(t * 5)) * 1.3; q.headZ = Math.sin(t * 5) * 0.12; break; // scolding
      case 'scrooge': q.lean += 0.12; q.aR = -0.35 - wind * 2.3; q.aRz = 0; q.aL = -0.5 - thr * 1.4; break;
      case 'grumbler': q.lean += 0.14; q.sway += Math.sin(t * 2.2) * 0.07; q.headX = -0.12; break;
      case 'krampus': q.lean += 0.08; q.aR = -1.2 - wind * 1.7 + Math.sin(t * 7) * 0.15; q.headX = Math.sin(t * 3) * 0.1; break;
      case 'mouseking': q.aR = -1.5 - wind * 1.3 + thr * 1.1; q.aRz = 0.1; q.aL = 0.3; break;
      case 'yeti': q.aL = -0.25 - wind * 2.6; q.aR = -0.25 - wind * 2.6; q.sway += Math.sin(t * 1.9) * 0.08; break;
      case 'drone': y += 0.85 + Math.sin(t * 2.6) * 0.16; q.sway = Math.sin(t * 1.7) * 0.09 - (e.targetX - e.x) * 0.06; q.lean = 0.08 + wind * 0.22; q.bob = 0; break;
      case 'golem': q.sway = Math.sin(t * 3.2 + e.id) * 0.1; q.aL = -0.6 - wind * 2.2; q.aR = -0.6 - wind * 2.2; q.aLz = -0.5; q.aRz = 0.5; break;
      case 'satan': q.aR = -1.15 - wind * 1.6 + thr * 0.9; q.aRz = 0.12; q.aL = -0.5 - wind * 2.2; q.aLz = -0.4; q.sway += Math.sin(t * 1.6) * 0.05; q.headX = -0.06; if (Math.random() < dt * 14) this.fx.sparks.add({ x: x + (Math.random() - 0.5) * 3, y: 0.2, z: z + (Math.random() - 0.5) * 2, vy: 3, size: 0.09, life: 0.9, c: rgb('#ff8a2a', 3) }); break;
      case 'mega': q.aL = -0.7 - wind * 1.6 + Math.sin(t * 2) * 0.15; q.aR = -0.7 - wind * 1.6 - Math.sin(t * 2) * 0.15; q.lean *= 0.3; q.headY = Math.sin(t * 1.2) * 0.3; break;
      default: q.aL = -0.35 - wind * 2.2 + thr; q.aR = q.aL; q.aLz = -0.35; q.aRz = 0.35;
    }
    if (e.half) f = [f[0] * 1.25, f[1] * 0.88, f[2] * 0.88];
    const s = e.bdef.scale * e.size;
    this.shadow(x, z, 1.2 * e.size);
    this.crowds[e.type].push(x, y, z, Math.PI + ry + (this.x - x) * -0.05, s, q, null, f);
    const col = rgb(e.mod ? MODS[e.mod].color : '#ff4a55', 1.6), r = (2.1 + Math.sin(t * 4) * 0.08) * e.size;
    this.aura.push(place(M, null, x, 0.1, z, 0, t * 0.7, 0, r, 1, r), ...col);
    if (e.shieldHp > 0) this.bubble.push(place(M, null, x, 2.3, z, 0, 0, 0, 2.2, 2.9, 2), 0.3, 0.75, 1.1, 0.17);
  }

  shots(sim, alpha) {
    for (const s of sim.shots) {
      const x = lerp(s.px, s.x, alpha), z = lerp(s.pz, s.z, alpha), id = s.kind === 'presents' ? (s.id % 2 ? 'shot_presents' : 'shot_presents2') : SHOT[s.kind];
      const spin = s.id + this.t * 16, y = 0.78, a = Math.atan2(s.vx, s.vz);
      const [rx, ry, rz] = s.kind === 'candy' ? [0, a, spin] : s.kind === 'presents' ? [spin * 0.6, spin * 0.4, 0] : [0, a, 0];
      this.props[id].push(place(M, null, x, y, z, rx, ry, rz, s.big ? 2.3 : s.kind === 'elf' ? 0.6 : 1), ...(s.big ? [0.85, 1.05, 1.35] : ONE));
      if (s.kind === 'elf') continue; // too many and too small for trails
      const c = TRAIL[s.kind];
      this.fx.streak(x, y, z, s.vx, s.vz, s.kind === 'candy' ? 1.9 : s.big ? 2.4 : 1.5, s.big ? 0.24 : 0.085, c);
    }
  }

  strikes(sim) {
    const t = this.t;
    this.beamsOn = this.beamsOn.filter((b) => (b.t += 1 / 60) < 0.22);
    for (const b of this.beamsOn) this.fx.shaft(b.side ? b.x : this.x, 0.9, 57, (b.evo ? 0.62 : 0.4) * (b.side ? 0.7 : 1) * (1 + Math.sin(t * 40) * 0.08), (1 - b.t / 0.22) * (b.side ? 0.6 : 1), b.holy);
    const lanes = new Map();
    for (const s of sim.strikes) {
      const k = 1 - s.t / s.dur, arc = Math.sin(k * Math.PI);
      if (s.kind === 'cake' || s.kind === 'crumb') {
        const z0 = s.kind === 'cake' ? 0.6 : s.sz, id = s.kind === 'cake' ? 'cake' : 'crumb', h = s.kind === 'cake' ? 3.4 : 1.1;
        this.props[id].push(place(M, null, lerp(s.sx, s.x, k), 0.5 + arc * h * (1 - k * 0.2), lerp(z0, s.z, k), t * 7, s.id, t * 5, s.evo ? 1.5 : 1));
      } else if (s.kind === 'star') {
        const e = sim.enemies.find((o) => o.id === s.target), tx = e ? e.x : s.x, tz = e ? e.z : s.z, x = lerp(s.sx, tx, k), y = lerp(0.9, s.y, k) + arc * 0.9, z = lerp(0.6, tz, k);
        this.props.shot_star.push(place(M, null, x, y, z, 0, 0, t * 9 + s.id, s.evo ? 1.4 : 1));
        if (Math.random() < 0.7) this.fx.sparks.add({ x, y, z, size: 0.07, life: 0.3, c: rgb('#ffd85a', 3) });
      } else if (s.kind === 'bomb') {
        this.props[s.anvil ? 'anvil' : 'bomb'].push(place(M, null, lerp(s.sx, s.x, k), lerp(s.sy - 0.5, 0.3, k * k), lerp(s.sz, 0, k), s.anvil ? 0 : t * 5, s.id, s.anvil ? Math.sin(t * 4) * 0.2 : t * 3));
        // The crew hides the ground under it, so the target is painted on the lane just ahead and floats above their hats.
        const p = 0.55 + 0.35 * k + 0.15 * Math.sin(t * 22), r = s.anvil ? 1.2 : 1;
        this.warn.push(place(M, null, s.x, 0.06, 2.2, 0, 0, 0, 1, 1, 0.42), 1, 0.85, 0.7, p);
        for (const q of [r, r * (1 - k)]) this.aura.push(place(M, null, s.x, 1.55, 0, 0, 0, 0, q, 0.8, q), 2.8, 1.0, 0.25);
      } else if (s.kind === 'icicle') this.props.icicle.push(place(M, null, s.x, 7 * (1 - k * k) + 0.5, s.z, 0, 0, 0, 1.15));
      else if (s.kind === 'tear') {
        this.props.tear.push(place(M, null, lerp(s.sx, s.x, k), 1 + arc * 3 - k * 0.8, lerp(s.sz, 0, k), 0, 0, 0, 1.3), 1.2, 1.2, 1.2);
        const r = 0.95, p = 0.5 + k;
        this.aura.push(place(M, null, s.x, 0.07, 0, 0, 0, 0, r, 0.5, r), 0.35 * p, 1.1 * p, 2 * p);
      } else if (s.kind === 'slam') {
        const c = lanes.get(s.lane); if (!c || s.t < c.t) lanes.set(s.lane, s);
        // Goods rain into the lane, landing exactly when the hit lands.
        const kk = Math.max(0, (k - 0.25) / 0.75);
        if (this.props[s.drop]) for (let i = 0; i < 3; i++) this.props[s.drop].push(place(M, null, lerp(s.sx, s.x + (i - 1) * 0.35, kk), 2.4 + Math.sin(kk * Math.PI) * 4.6 - kk * 1.9, lerp(s.sz, (i - 1) * 1.5, kk), t * 5 + i, t * 3 + i * 2, 0, k < 0.25 ? k * 4 * 0.95 : 0.95));
      }
    }
    for (const [lane, s] of lanes) { const p = 0.45 + 0.4 * (1 - s.t / s.dur) + 0.18 * Math.sin(t * 24); this.warn.push(place(M, null, sim.laneX(lane), 0.06, 0), 1, 1, 1, Math.min(1, p + 0.1)); }
    for (const h of sim.hazards) if (h.v > 0 && h.z > 3) { const p = 0.4 + 0.22 * Math.sin(t * 16); this.warn.push(place(M, null, h.x, 0.05, 4, 0, 0, 0, 1, 1, 1.5), 1, 1, 1, p + 0.15); }
  }

  objects(sim, alpha, dt) {
    const t = this.t, { fx } = this;
    for (const c of sim.crates) {
      const z = lerp(c.pz, c.z, alpha), hit = Math.max(0, 1 - c.hitT / 0.14), k = 1 + hit * 0.9, s = 1 + Math.sin(t * 4 + c.id) * 0.02;
      this.shadow(c.x, z, 0.8);
      this.props.crate.push(place(M, null, c.x + Math.sin(t * 60) * hit * 0.04, 0, z, 0, Math.sin(t * 1.3 + c.id) * 0.1, 0, s, s * (1 - hit * 0.1), s), k, k, k);
      const col = rgb({ elves: '#5dffa8', xp: '#6fd2ff', boost: '#ffc53d', gear: '#c79bff' }[c.reward.kind], 1.4);
      this.aura.push(place(M, null, c.x, 0.08, z, 0, 0, 0, 0.98, 0.5, 0.98), ...col);
    }
    for (const h of sim.hazards) {
      const z = lerp(h.pz, h.z, alpha), van = h.type === 'van';
      if (h.rolls && !van) {
        const ghost = h.type.startsWith('ghost'), r = h.type === 'golfball' ? 0.55 : 1;
        if (z > 24) continue; // still winding up behind the boss
        this.shadow(h.x, z, ghost ? 0.6 : r);
        if (ghost) this.props[h.type].push(place(M, null, h.x + Math.sin(t * 3 + h.id) * 0.15, 0.2 + Math.sin(t * 4 + h.id) * 0.15, z, 0, Math.PI, Math.sin(t * 3) * 0.08));
        else { // roll about the ball's centre, not its base
          const a = z / r, c = Math.cos(a), q = Math.sin(a);
          this.props[h.type].push(place(M, null, h.x, r - c * r, z - q * r, a, 0, 0));
          if (Math.random() < dt * 20) { if (h.type === 'brimstone') fx.spark(h.x, 0.5, z + r, 1, rgb('#ff8a2a', 3)); else fx.puff(h.x, 0.15, z + r, 1, 0.22, 1.8); }
        }
      } else if (van) { this.shadow(h.x, z + 0.6, 1.4); this.props.van.push(place(M, null, h.x, Math.abs(Math.sin(t * 18)) * 0.03, z + 1.4, 0, Math.PI, Math.sin(t * 9) * 0.012)); if (Math.random() < dt * 24) fx.puff(h.x + (Math.random() < 0.5 ? -0.9 : 0.9), 0.15, z + 1.5, 1, 0.24, 1.6); }
      else { this.shadow(h.x, z, 1); this.props.barrier.push(place(M, null, h.x, 0, z)); }
    }
    this.orbs = this.orbs.filter((o) => {
      o.t += dt;
      if (o.t < 0) return true;
      if (o.t < 0.28) { o.x += o.vx * dt; o.y += o.vy * dt; o.vy -= 9 * dt; }
      else { const k = Math.min(1, dt * (5 + o.t * 14)); o.x += (this.x - o.x) * k; o.y += (0.9 - o.y) * k; o.z += (0.3 - o.z) * k; if (Math.hypot(o.x - this.x, o.z - 0.3) < 0.5) { fx.flash(o.x, o.y, o.z, 0.16, rgb('#8fe3ff', 2.4), 0.12); return false; } }
      this.orbFlash(o);
      return o.t < 2.5;
    });
    this.beamsUp = this.beamsUp.filter((b) => {
      b.t += dt; b.z -= this.scroll * dt;
      const k = b.t / 0.9; if (k >= 1) return false;
      fx.streakB.push(place(M, null, b.x, 2.6, b.z, 0, 0, 0, 0.5 * (1 - k), 3.2, 0.5 * (1 - k)), ...rgb(b.c, 1.4), 0.7 * (1 - k));
      return true;
    });
  }
  orbFlash(o) { this.fx.streakB.push(place(M, null, o.x, o.y, o.z, 0, 0, 0, 0.13), 0.2, 1.0, 1.9, 1); }

  snow(dt, scroll) {
    this.snowB.begin();
    const { color, rise, count } = this.air, n = Math.min(count, this.settings.reduced ? 60 : 170);
    for (let i = 0; i < n; i++) {
      const f = this.flakes[i];
      f.y += (rise ? f.v * 0.9 : -f.v) * dt; if (f.y > 15) f.y -= 15; f.z -= scroll * dt * 0.9; f.x += Math.sin(this.t * 0.9 + f.p) * dt * 0.45;
      if (f.y < 0) f.y += 15; if (f.z < -9) f.z += 46;
      this.snowB.push(place(M, null, f.x, f.y, f.z, 0, 0, 0, f.s), ...color);
    }
    this.snowB.end();
  }

  moveCamera(dt) {
    const cam = this.stage.camera, m = this.menu, e = m * m * (3 - 2 * m), p = this.portrait;
    this.kick = damp(this.kick, 0, 7, dt);
    this.cx = damp(this.cx ?? 0, this.x, 6, dt);
    // Wider streets pull the camera back and make it follow the crew more closely.
    const w = (this.lanes - 3) / 2, z = p ? 1 + w * 0.24 : 1 + w * 0.13;
    const px = this.cx * (p ? 0.2 + w * 0.2 : 0.3 + w * 0.08), sway = Math.sin(this.t * 0.35) * 0.25;
    const g = p ? [px, 10 * z, -12 * z, px, 0, 9.2 * z] : [px, 7.6 * z, -10.6 * z, px, 0.4, 8.6 * z];
    const n = p ? [sway, 1.55, -5.9, 0, 0.72, 0.4] : [sway + 1.5, 1.6, -5.2, 1.5, 0.95, 0.3];
    this.stage.scene.fogStart = 42 + w * 6; this.stage.scene.fogEnd = 98 + w * 8;
    this.stage.sun.position.x = -10 + this.cx;
    this.shakeAmt = damp(this.shakeAmt, 0, 6.5, dt);
    const s = this.shakeAmt, j = () => (Math.random() - 0.5) * s;
    cam.position.set(lerp(g[0], n[0], e) + j(), lerp(g[1], n[1], e) + j(), lerp(g[2], n[2], e) + j() * 0.5);
    this.cam.t.set(lerp(g[3], n[3], e) + j() * 0.4, lerp(g[4], n[4], e), lerp(g[5], n[5], e));
    cam.setTarget(this.cam.t);
    cam.fov = lerp(this.fov, this.fovMenu, e);
  }
}
export { WEAPONS, PALETTES };
