import { Batch, place } from './crowd.js';
import { Geo, ball, rbox, cyl, rgb } from './kit.js';

const M = new Float32Array(12);
const rnd = (a, b) => a + Math.random() * (b - a);

/** Pooled chunky 3D particles: snow puffs, paper confetti, sparks and light beams. */
class Bits {
  constructor(mesh, cap) { this.batch = new Batch([mesh], cap); this.cap = cap; this.live = []; }
  add(o) {
    if (this.live.length >= this.cap) this.live.shift();
    this.live.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 0, t: 0, rx: 0, ry: 0, rz: 0, spin: 0, grow: 0, ...o });
  }
  update(dt, scroll) {
    this.batch.begin();
    let w = 0;
    for (const p of this.live) {
      p.t += dt;
      if (p.t >= p.life) continue;
      this.live[w++] = p;
      const d = Math.exp(-p.drag * dt);
      p.vx *= d; p.vy = p.vy * d - p.g * dt; p.vz *= d;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += (p.vz - scroll) * dt;
      if (p.floor !== undefined && p.y < p.floor) { p.y = p.floor; p.vy *= -0.35; p.vx *= 0.7; p.vz *= 0.7; p.spin *= 0.5; }
      p.rx += p.spin * dt; p.rz += p.spin * 0.7 * dt;
      const k = p.t / p.life, s = p.size * (1 + p.grow * k) * (k > 0.55 ? 1 - ((k - 0.55) / 0.45) ** 2 : 1) * Math.min(1, p.t / 0.04 + 0.3);
      this.batch.push(place(M, null, p.x, p.y, p.z, p.rx, p.ry, p.rz, s * (p.sx || 1), s * (p.sy || 1), s * (p.sz || 1)), p.c[0], p.c[1], p.c[2]);
    }
    this.live.length = w;
    this.batch.end();
  }
}

const WHITE = rgb('#f4f9ff');
const PAPER = ['#e5173a', '#ffb81c', '#17a35a', '#2b8cff', '#ff5d9e', '#fbfaf6'].map((c) => rgb(c));

export class Fx {
  constructor(stage) {
    this.stage = stage;
    const { scene, matte, toy, glow, tint } = stage;
    this.puffs = new Bits(new Geo().add(ball(9), [1, 1, 1]).mesh('puff', scene, matte), 260);
    this.paper = new Bits(new Geo().add(rbox(1, 0.12, 0.6, 0.03, 1), [1, 1, 1]).mesh('paper', scene, toy), 260);
    this.sparks = new Bits(new Geo().add(ball(6), [1, 1, 1]).mesh('spark', scene, glow), 260);
    this.beamB = new Batch([new Geo().add(cyl(1, 1, 1, 6, 0), [1, 1, 1], { r: [Math.PI / 2, 0, 0] }).mesh('beam', scene, glow)], 160);
    this.streakB = new Batch([new Geo().add(ball(8), [1, 1, 1]).mesh('streak', scene, tint)], 420);
    this.ringB = new Batch([this.ringGeo().mesh('ring', scene, tint)], 40);
    this.beams = []; this.rings = [];
    this.scale = 1;
  }

  ringGeo() {
    const g = new Geo(), n = 40;
    for (let i = 0; i <= n; i++) { const a = (i / n) * 6.2832; for (const [r, k] of [[0.72, 0], [0.93, 1], [1, 0]]) { g.pos.push(Math.cos(a) * r, 0, Math.sin(a) * r); g.nor.push(0, 1, 0); g.col.push(1, 1, 1, k); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const a = i * 3 + j; g.tri(a, a + 3, a + 1); g.tri(a + 1, a + 3, a + 4); }
    return g;
  }

  n(k) { return Math.max(1, Math.round(k * this.scale)); }

  puff(x, y, z, count = 5, size = 0.18, speed = 2, color = WHITE) {
    for (let i = 0; i < this.n(count); i++) {
      const a = rnd(0, 6.28), v = speed * rnd(0.4, 1);
      this.puffs.add({ x, y, z, vx: Math.cos(a) * v, vy: rnd(0.4, 1.3) * speed * 0.7, vz: Math.sin(a) * v, g: 3.5, drag: 2.5, size: size * rnd(0.6, 1.2), life: rnd(0.35, 0.65), c: color, floor: 0.05 });
    }
  }
  confetti(x, y, z, count = 14, power = 5, colors = PAPER) {
    for (let i = 0; i < this.n(count); i++) {
      const a = rnd(0, 6.28), v = power * rnd(0.2, 0.75);
      this.paper.add({ x, y, z, vx: Math.cos(a) * v, vy: power * rnd(0.6, 1.25), vz: Math.sin(a) * v, g: 11, drag: 1.2, size: rnd(0.1, 0.19), life: rnd(0.7, 1.25), c: colors[(Math.random() * colors.length) | 0], spin: rnd(-14, 14), rx: rnd(0, 6), ry: rnd(0, 6), floor: 0.04 });
    }
  }
  spark(x, y, z, count, color, { speed = 5, size = 0.07, life = 0.4, up = 1, g = 6 } = {}) {
    for (let i = 0; i < this.n(count); i++) {
      const a = rnd(0, 6.28), v = speed * rnd(0.3, 1);
      this.sparks.add({ x, y, z, vx: Math.cos(a) * v, vy: rnd(0.2, 1) * speed * up, vz: Math.sin(a) * v, g, drag: 2, size: size * rnd(0.6, 1.3), life: life * rnd(0.6, 1.2), c: color });
    }
  }
  flash(x, y, z, size, color, life = 0.09) { this.sparks.add({ x, y, z, size, life, c: color, grow: 0.6 }); }
  ring(x, z, r, color, life = 0.45, y = 0.08) { this.rings.push({ x, y, z, r, c: color, life, t: 0 }); }
  beam(a, b, w, color, life) { this.beams.push({ a, b, w, c: color, life, t: 0 }); }

  /** Jagged light-string arc with coloured bulbs along it. */
  bolt(p, q, evo) {
    const n = Math.max(3, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 1.3)), cols = ['#ff4b4b', '#4bd0ff', '#6dff7a', '#ffe04b'];
    let prev = p;
    for (let i = 1; i <= n; i++) {
      const t = i / n, j = i === n ? 0 : 0.42;
      const c = { x: p.x + (q.x - p.x) * t + rnd(-j, j), y: p.y + (q.y - p.y) * t + rnd(-j, j) * 0.7 + Math.sin(t * Math.PI) * 0.4, z: p.z + (q.z - p.z) * t + rnd(-j, j) };
      this.beam(prev, c, evo ? 0.055 : 0.036, rgb(evo ? '#c9a6ff' : '#9fdcff', 4), 0.16);
      this.flash(c.x, c.y, c.z, 0.1, rgb(cols[i % 4], 3), 0.22);
      prev = c;
    }
  }

  streak(x, y, z, vx, vz, len, w, color) {
    const v = Math.hypot(vx, vz) || 1;
    this.streakB.push(place(M, null, x - (vx / v) * len * 0.5, y, z - (vz / v) * len * 0.5, 0, Math.atan2(vx, vz), 0, w, w, len * 0.5), color[0], color[1], color[2], 0.6);
  }

  /** Soft-edged light shaft along the street, with a hot core. */
  shaft(x, z0, z1, w, a, holy = false) {
    const l = (z1 - z0) / 2, m = (z0 + z1) / 2;
    if (holy) { // a tall golden curtain, so it plainly reaches the air too
      this.streakB.push(place(M, null, x, 1.9, m, 0, 0, 0, w * 0.8, 2.2, l), 1.9, 1.35, 0.5, 0.26 * a);
      this.streakB.push(place(M, null, x, 1.2, m, 0, 0, 0, w * 0.35, 0.5, l), 3.2, 2.7, 1.5, 0.8 * a);
      return;
    }
    this.streakB.push(place(M, null, x, 0.95, m, 0, 0, 0, w, w * 0.4, l), 2.2, 0.12, 0.1, 0.42 * a);
    this.streakB.push(place(M, null, x, 0.95, m, 0, 0, 0, w * 0.35, w * 0.22, l), 3.4, 1.3, 1.0, 0.85 * a);
  }

  begin() { this.streakB.begin(); }

  update(dt, scroll) {
    this.puffs.update(dt, scroll); this.paper.update(dt, scroll); this.sparks.update(dt, scroll);
    this.beamB.begin();
    this.beams = this.beams.filter((b) => (b.t += dt) < b.life);
    for (const { a, b, w, c, t, life } of this.beams) {
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz) || 0.01, f = w * (1 - t / life);
      this.beamB.push(place(M, null, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, -Math.asin(dy / L), Math.atan2(dx, dz), 0, f, f, L), c[0], c[1], c[2]);
    }
    this.beamB.end();
    this.ringB.begin();
    this.rings = this.rings.filter((r) => (r.t += dt) < r.life);
    for (const r of this.rings) {
      r.z -= scroll * dt;
      const k = r.t / r.life, s = r.r * (0.25 + 0.75 * (1 - (1 - k) ** 3)), f = 1 - k;
      this.ringB.push(place(M, null, r.x, r.y, r.z, 0, 0, 0, s), r.c[0], r.c[1], r.c[2], f * 0.85);
    }
    this.ringB.end();
    this.streakB.end();
  }
}
