import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
import { Geo, ball, torus, stripedRod, tube, cyl } from './kit.js';
import { C, WEAPON_MODELS } from './characters.js';
import { Batch, place } from './crowd.js';
import { gateResult } from '../sim/sim.js';

const GOOD = ['#19c777', '#0b7f55'], BAD = ['#f0344f', '#9a1034'], STAT = ['#ffbe2e', '#d9731a'], TRADE = ['#a565f2', '#5b2bb0'];
const M = new Float32Array(12);
const W = 384, H = 320;

export function gateText(g, troops, bonus) {
  const after = gateResult(g, troops, bonus);
  switch (g.op) {
    case 'add': return [`+${Math.round(g.val * (1 + bonus))}`, `${after} elves`, GOOD];
    case 'mul': return [`×${g.val}`, `${after} elves`, GOOD];
    case 'sub': return g.val <= 0 ? ['±0', `${after} elves`, STAT] : [`−${g.val}`, `${after} elves`, BAD];
    case 'div': return [`÷${g.val}`, `${after} elves`, BAD];
    case 'dmg': return [`+${g.val}%`, 'damage', STAT];
    case 'rate': return [`+${g.val}%`, 'fire rate', STAT];
    default: return [`−${g.val} elves`, troops > g.val ? 'for new gear' : 'not enough elves', TRADE];
  }
}

export class Gates {
  constructor(stage) {
    this.stage = stage;
    const f = new Geo(), l = new Geo();
    for (const s of [-1, 1]) {
      f.add(stripedRod(0.095, 2.7, 11, C.red, C.white, 12), [1, 1, 1], { p: [s * 1.2, 1.35, 0] }).add(ball(12), C.gold, { p: [s * 1.2, 2.78, 0], s: 0.15 }).add(cyl(0.2, 0.26, 0.14, 14), C.white, { p: [s * 1.2, 0.07, 0] });
    }
    f.add(tube([[-1.2, 2.62, 0], [-0.6, 2.4, 0], [0, 2.52, 0], [0.6, 2.4, 0], [1.2, 2.62, 0]], 0.11, 8), C.green);
    for (let i = 0; i < 15; i++) { const x = -1.1 + i * 0.157, y = 2.62 - 0.2 * Math.abs(Math.sin((x / 1.2) * Math.PI)); f.add(cyl(0, 0.09, 0.26, 5, 0), i % 2 ? '#17a058' : C.pine, { p: [x, y - 0.02, i % 2 ? 0.08 : -0.08], r: [i % 2 ? 1.2 : -1.2, 0, (i % 3) - 1] }); }
    for (const s of [-1, 1]) f.add(torus(0.16, 0.06, 14, 8), C.red, { p: [s * 0.17, 2.66, -0.06], r: [Math.PI / 2, 0, s * 0.45], s: [1.25, 1, 1] }).add(tube([[s * 0.04, 2.6, -0.1], [s * 0.14, 2.38, -0.13], [s * 0.2, 2.2, -0.1]], [0.05, 0.05, 0.03], 6), C.red);
    f.add(ball(10), C.gold, { p: [0, 2.65, -0.12], s: 0.09 });
    ['#ff5a5a', '#ffe04b', '#5ac8ff', '#6dff8a'].forEach((c, i) => { for (const s of [-1, 1]) l.add(ball(8), c, { p: [s * (0.35 + i * 0.22), 2.4 + Math.abs(i - 1.2) * 0.05, -0.13], s: 0.055, k: 2.4 }); });
    const fm = f.mesh('gate', stage.scene, stage.toy);
    stage.casters.push(fm);
    this.frame = new Batch([fm, l.mesh('gateGlow', stage.scene, stage.glow)], 24);
    this.pool = Array.from({ length: 16 }, (_, i) => this.panel(i));
    this.used = new Map();
  }

  panel(i) {
    const { scene } = this.stage;
    const tex = new DynamicTexture(`gt${i}`, { width: W, height: H }, scene, true);
    tex.hasAlpha = true; tex.anisotropicFilteringLevel = 4;
    const m = this.stage.pbr(`gm${i}`, {});
    m.unlit = true; m.albedoTexture = tex; m.useAlphaFromAlbedoTexture = true; m.transparencyMode = 2; m.backFaceCulling = false;
    const g = new Geo(); g.uv = [];
    for (const [x, y] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { g.pos.push(x * 1.1, 0.16 + y * 2.16, 0); g.nor.push(0, 0, -1); g.col.push(1.15, 1.15, 1.15, 1); g.uv.push((x + 1) / 2, y); }
    g.tri(0, 1, 2); g.tri(1, 3, 2);
    const mesh = g.mesh(`gp${i}`, scene, m);
    mesh.setEnabled(false);
    return { mesh, tex, key: '', pop: 0, free: true };
  }

  draw(p, [big, small, cols]) {
    const c = p.tex.getContext();
    c.clearRect(0, 0, W, H);
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, cols[0] + 'd8'); g.addColorStop(1, cols[1] + 'ea');
    c.fillStyle = g; c.beginPath(); c.roundRect(6, 6, W - 12, H - 12, 30); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 9; c.stroke();
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const put = (t, px, y) => {
      do { c.font = `800 ${px}px "Sansita Swashed Variable", Sansita, serif`; px -= 4; } while (c.measureText(t).width > W - 50);
      c.strokeStyle = cols[1]; c.lineWidth = px * 0.2; c.strokeText(t, W / 2, y); c.fillStyle = '#fff'; c.fillText(t, W / 2, y);
    };
    put(big, 142, 132); put(small, 54, 248);
    p.tex.update();
  }

  bump(row, lane) { const p = this.used.get(`${row}/${lane}`); if (p) p.pop = 1; }

  update(rows, alpha, sim, dt) {
    this.frame.begin();
    const seen = new Set();
    for (const r of rows) for (const g of r.gates) {
      const z = r.pz + (r.z - r.pz) * alpha, id = `${r.id}/${g.lane}`;
      let p = this.used.get(id);
      if (!p) { p = this.pool.find((q) => q.free); if (!p) continue; p.free = false; p.key = ''; p.pop = 0; this.used.set(id, p); }
      seen.add(id);
      p.pop = Math.max(0, p.pop - dt * 5);
      const s = 1 + Math.sin(p.pop * Math.PI) * 0.09, x = sim.laneX(g.lane);
      this.frame.push(place(M, null, x, 0, z, 0, 0, 0, s));
      const show = !g.used;
      p.mesh.setEnabled(show);
      if (!show) continue;
      p.mesh.position.set(x, 0, z); p.mesh.scaling.set(s, s, s);
      if (z > 0) {
        const t = gateText(g, sim.troops, sim.stats.gate), key = t[0] + t[1];
        if (key !== p.key) { p.key = key; this.draw(p, t); }
      }
    }
    for (const [id, p] of this.used) if (!seen.has(id)) { p.free = true; p.mesh.setEnabled(false); this.used.delete(id); }
    this.frame.end();
  }
}
export { WEAPON_MODELS };
