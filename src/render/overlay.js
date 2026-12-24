import { Matrix, Vector3 } from '@babylonjs/core/Maths/math.vector.js';
import { MODS } from '../data/enemies.js';

const FONT = 'Sansita, sans-serif';
export const fmt = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${(n / 1e3).toFixed(0)}K` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : `${Math.max(1, Math.round(n))}`);

/** Crisp 2D layer above the 3D view: health bars, elite labels, damage numbers. */
export class Overlay {
  constructor(canvas, stage) {
    this.cv = canvas; this.c = canvas.getContext('2d'); this.stage = stage;
    this.nums = []; this.acc = new Map(); this.v = new Vector3(); this.o = new Vector3();
    this.resize();
  }
  resize() {
    this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.w = innerWidth; this.h = innerHeight;
    this.cv.width = Math.round(this.w * this.dpr); this.cv.height = Math.round(this.h * this.dpr);
  }
  project(x, y, z) {
    this.v.set(x, y, z);
    Vector3.TransformCoordinatesToRef(this.v, this.vp, this.o);
    return { x: (this.o.x * 0.5 + 0.5) * this.w, y: (0.5 - this.o.y * 0.5) * this.h, vis: this.o.z > 0 && this.o.z < 1 };
  }
  /** Hits on one target are pooled for a beat, so numbers stay legible. */
  hit(e) {
    if (e.kind === 'elf') return; // the elves' snowballs are too many to number
    const k = e.id || `c${e.x}`;
    const a = this.acc.get(k);
    if (a) { a.dmg += e.dmg; a.crit ||= e.crit; a.x = e.x; a.z = e.z; } else this.acc.set(k, { ...e, t: 0 });
  }
  text(str, x, y, z, { color = '#fff', size = 18, life = 0.8, rise = 1.3 } = {}) {
    if (this.nums.length > 46) this.nums.shift();
    this.nums.push({ str, x: x + (Math.random() - 0.5) * 0.5, y, z, color, size, life, rise, t: 0 });
  }
  clear() { this.nums.length = 0; this.acc.clear(); this.c.setTransform(1, 0, 0, 1, 0, 0); this.c.clearRect(0, 0, this.cv.width, this.cv.height); }

  bar(p, w, h, f, color, back = 'rgba(16,20,52,.72)') {
    const { c } = this;
    c.fillStyle = back; c.beginPath(); c.roundRect(p.x - w / 2 - 1.5, p.y - 1.5, w + 3, h + 3, h); c.fill();
    if (f > 0) { c.fillStyle = color; c.beginPath(); c.roundRect(p.x - w / 2, p.y, Math.max(h, w * Math.min(1, f)), h, h / 2); c.fill(); }
  }
  label(str, x, y, size, color) {
    const { c } = this;
    c.font = `800 ${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(16,18,52,.85)'; c.lineWidth = size * 0.24; c.strokeText(str, x, y); c.fillStyle = color; c.fillText(str, x, y);
  }

  draw(sim, alpha, dt, scroll) {
    const { c } = this;
    this.vp = this.stage.camera.getViewMatrix().multiply(this.stage.camera.getProjectionMatrix(true));
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    for (const [k, a] of this.acc) {
      if ((a.t += dt) < 0.13) continue;
      this.acc.delete(k);
      const small = a.kind === 'burn';
      // In a crush, only the hits that matter get a number.
      if (!a.boss && !a.crate && this.nums.length > (a.crit ? 14 : 8)) continue;
      this.text(fmt(a.dmg), a.x, a.boss ? 3.6 : 1.6 + (a.y || 0), a.z, { color: a.crit ? '#ffd83d' : small ? '#ffab6b' : a.crate ? '#ffe9c4' : '#fff', size: a.crit ? 25 : small ? 14 : a.boss ? 21 : 17 });
    }
    for (const e of sim.enemies) {
      // Horde units go down fast; only tougher targets earn a bar.
      if (e.boss || e.hp <= 0 || e.z > 46 || (!e.elite && e.def.threat < 3)) continue;
      const full = e.hp >= e.maxHp && e.shieldHp <= 0;
      if (full && !e.elite) continue;
      const p = this.project(e.px + (e.x - e.px) * alpha, (e.type === 'kid' ? 1.45 : e.def.fly ? e.def.fly + 0.8 : 1.75) * (e.elite ? 1.45 : 1), e.pz + (e.z - e.pz) * alpha);
      if (!p.vis) continue;
      if (e.elite) {
        this.bar(p, 62, 7, e.hp / e.maxHp, MODS[e.mod]?.color || '#ffc53d');
        if (e.shieldHp > 0) this.bar({ x: p.x, y: p.y - 7 }, 62, 4, e.shieldHp / e.shieldMax, '#9fe6ff');
        this.label(fmt(e.hp), p.x, p.y - 15, 14, '#fff');
        this.label(MODS[e.mod]?.name || '', p.x, p.y - 30, 11, MODS[e.mod]?.color || '#fff');
      } else this.bar(p, 26, 4, e.hp / e.maxHp, '#ff4d63');
    }
    for (const k of sim.crates) {
      if (k.z > 40 || k.z < 0) continue;
      const p = this.project(k.x, 1.75, k.pz + (k.z - k.pz) * alpha);
      const r = k.reward, t = { elves: `+${r.val} elves`, xp: 'Cheer', boost: 'Speed up', gear: 'New gear' }[r.kind];
      this.label(t, p.x, p.y - 13, 14, { elves: '#8dffc0', xp: '#9fe1ff', boost: '#ffd76a', gear: '#e2b8ff' }[r.kind]);
      this.bar(p, 46, 5, k.hp / k.maxHp, '#ffbf3c');
    }
    this.nums = this.nums.filter((n) => (n.t += dt) < n.life);
    for (const n of this.nums) {
      n.z -= scroll * dt;
      const k = n.t / n.life, p = this.project(n.x, n.y + n.rise * (1 - (1 - k) ** 2), n.z);
      if (!p.vis) continue;
      c.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
      this.label(n.str, p.x, p.y, n.size * (k < 0.12 ? 0.6 + (k / 0.12) * 0.6 : 1.2 - Math.min(0.2, (k - 0.12) * 2)), n.color);
    }
    c.globalAlpha = 1;
  }
}
