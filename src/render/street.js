import { Color3 } from '@babylonjs/core/Maths/math.color.js';
import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { RawTexture } from '@babylonjs/core/Materials/Textures/rawTexture.js';
import { DynamicTexture } from '@babylonjs/core/Materials/Textures/dynamicTexture.js';
import { Texture } from '@babylonjs/core/Materials/Textures/texture.js';
import { Geo, ball, cyl, torus, rbox, lathe, tube, capsule, stripedRod, setDetail } from './kit.js';
import { C, gift, rgb } from './characters.js';

const LEN = 24, COUNT = 7, BACK = -20;
// Sections recycle only once their far end is behind the camera, even zoomed out.
const FIRST = -LEN * 1.9;
const SNOW = '#f1f5ff', BULBS = ['#ff4a4a', '#ffd34a', '#4ade80', '#4ab8ff', '#ff7de0'];
const SIGNS = [
  ['Toys & Trouble', '#c8102e', '#fff4dc'], ['SALE SALE SALE', '#ffcf3a', '#a30d24'], ['Last Chance Mart', '#0b5136', '#fff4dc'], ['Gift Cards', '#1f5fc0', '#ffffff'],
  ['The Mitten Bar', '#7d3fc8', '#ffe6a8'], ['Hot Cocoa', '#5a2d17', '#ffd9a0'], ['80% Off (Maybe)', '#ff6a1f', '#ffffff'], ['Socks for Dad', '#12766f', '#fff4dc'],
  ['MEGA MALL', '#e5173a', '#ffffff'], ['Wrap Shack', '#d9327a', '#ffffff'],
  ['Food Court', '#e2542a', '#fff4dc'], ['Returns: 4 hr wait', '#2b2f55', '#ffd34a'], ['Perfume Cloud', '#a63fb8', '#ffffff'], ['Going Down', '#7a0f1c', '#ffd34a'],
  ['Abandon All Carts', '#2a0c12', '#ff8a2a'], ['Eternal Returns', '#4a0f18', '#ffc03a'], ['Line Starts Here', '#1f0b12', '#ff5a3a'], ['WELCOME, SHOPPERS', '#8a1018', '#ffd34a'],
];

function valueNoise(size, cells, rnd) {
  const g = Array.from({ length: cells * cells }, rnd);
  const s = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const fx = (x / size) * cells, fy = (y / size) * cells, ix = Math.floor(fx), iy = Math.floor(fy), tx = s(fx - ix), ty = s(fy - iy);
    const at = (i, j) => g[(((j % cells) + cells) % cells) * cells + (((i % cells) + cells) % cells)];
    return (at(ix, iy) * (1 - tx) + at(ix + 1, iy) * tx) * (1 - ty) + (at(ix, iy + 1) * (1 - tx) + at(ix + 1, iy + 1) * tx) * ty;
  };
}

export class Street {
  constructor(stage) {
    this.stage = stage;
    let s = 99; this.rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    this.signTexture();
    this.skyDome();
    this.looks = {};
    this.show('side');
  }

  /** Swaps the scenery. Each look is built the first time it is needed, then kept. */
  show(look) {
    if (this.look === this.looks[look] && this.look) return;
    if (this.look) this.toggle(this.look, false);
    if (!this.looks[look]) {
      setDetail(0.6);
      const chunks = Array.from({ length: COUNT }, (_, i) => this.chunk(i, look));
      this.looks[look] = { chunks, far: this.backdrop(look), road: this.road(look) };
      setDetail(1);
    }
    this.look = this.looks[look];
    this.toggle(this.look, true);
  }
  toggle(l, on) { for (const m of [...l.chunks, l.far, l.road]) m.setEnabled(on); }

  signTexture() {
    const { scene } = this.stage;
    const t = this.signTex = new DynamicTexture('signs', { width: 512, height: SIGNS.length * 128 }, scene, true);
    const c = t.getContext();
    SIGNS.forEach(([txt, bg, fg], i) => {
      const y = i * 128;
      c.fillStyle = bg; c.fillRect(0, y, 512, 128);
      c.strokeStyle = fg; c.lineWidth = 5; c.strokeRect(12, y + 12, 488, 104);
      let px = 74; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg;
      do { c.font = `800 ${px}px "Sansita Swashed Variable", Sansita, serif`; px -= 3; } while (c.measureText(txt).width > 440);
      c.fillText(txt, 256, y + 68);
    });
    t.update(); t.anisotropicFilteringLevel = 8;
    const m = this.signMat = this.stage.pbr('signs', {});
    m.unlit = true; m.albedoTexture = t;
  }

  /** Packed-snow road with tyre ruts and peppermint lane dashes, plus a matching normal map. */
  road(look) {
    const mall = look === 'mall', hell = look === 'hell';
    // The texture tiles every two lanes, so the same road serves 3, 5 or 7.
    const { scene } = this.stage, N = 512, W = 5.2, L = 12;
    const n1 = valueNoise(N, 8, this.rnd), n2 = valueNoise(N, 32, this.rnd), n3 = valueNoise(N, 128, this.rnd);
    const H = new Float32Array(N * N), col = new Uint8Array(N * N * 4), nrm = new Uint8Array(N * N * 4), lit = hell && new Uint8Array(N * N * 4);
    const lanes = [-2.6, 0, 2.6];
    const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const wx = (x / N - 0.5) * W, wz = (y / N) * L;
      const wob = (n1(x * 0.001, y) - 0.5) * 0.12;
      let rut = 0;
      for (const l of lanes) for (const o of [-0.62, 0.62]) { const d = Math.abs(wx - l - o - wob) / 0.21; if (d < 1) rut = Math.max(rut, 1 - d * d); }
      const tread = rut * (Math.sin(wz * 21 + Math.abs(wx * 9)) * 0.5 + 0.5);
      const big = n1(x, y), mid = n2(x, y), fine = n3(x, y);
      const i = y * N + x;
      H[i] = big * 0.6 + mid * 0.34 + fine * 0.12 - rut * 0.5 + tread * 0.1;
      let c = mix([214, 224, 246], [180, 196, 230], Math.min(1, big * 0.55 + mid * 0.25));
      c = mix(c, [140, 158, 206], rut * 0.62);
      c = mix(c, [255, 255, 255], Math.max(0, fine - 0.78) * 2);
      if (mall) {
        // Checkerboard tiles, 1.3 square, with thin grout.
        const tx = wx + W / 2, gx = Math.min(tx % 1.3, 1.3 - (tx % 1.3)), gz = Math.min(wz % 1.2, 1.2 - (wz % 1.2)), g = Math.min(gx, gz) < 0.022;
        c = mix((Math.floor(tx / 1.3) + Math.floor(wz / 1.2)) % 2 ? [236, 222, 206] : [205, 176, 168], [255, 246, 236], big * 0.35);
        c = mix(c, [150, 130, 134], g ? 0.7 : mid > 0.82 ? 0.12 : 0);
        H[i] = g ? -0.25 : fine * 0.015;
      } else if (hell) {
        // Cracks follow the contour lines of the noise.
        const v = Math.abs(n1(x, y) * 0.86 + n2(x, y) * 0.14 - 0.5), crack = Math.max(0, 1 - v / 0.013), warm = Math.max(0, 1 - v / 0.06);
        c = mix(mix([128, 98, 106], [96, 72, 86], mid), [150, 120, 122], fine * 0.4);
        c = mix(c, [150, 48, 26], warm * 0.55);
        H[i] = mid * 0.5 + fine * 0.3 - crack * 0.7;
        lit[i * 4] = Math.min(255, crack * 255 + warm * 50); lit[i * 4 + 1] = Math.min(255, crack * 116 + warm * 9); lit[i * 4 + 2] = crack * 22; lit[i * 4 + 3] = 255;
      }
      // Dashes: 1.7 long every 3, softly dusted with snow.
      const dz = (wz % 3) - 0.65, dx = Math.min(Math.abs(wx - 1.3), Math.abs(wx + 1.3));
      if (dx < 0.085 && dz > 0 && dz < 1.7) {
        const e = Math.min(1, (0.085 - dx) / 0.02) * Math.min(1, dz / 0.04, (1.7 - dz) / 0.04) * (0.72 + 0.28 * (1 - mid));
        c = mix(c, (dz * 3.2 + wx * 2) % 1 < 0.5 ? (hell ? [255, 170, 60] : mall ? [196, 28, 52] : [216, 32, 58]) : hell ? [250, 226, 190] : [255, 250, 250], e);
        H[i] += 0.12 * e;
      }
      for (let k = 0; k < 3; k++) col[i * 4 + k] = c[k];
      col[i * 4 + 3] = 255;
    }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const at = (a, b) => H[((b + N) % N) * N + ((a + N) % N)];
      const dx = (at(x - 1, y) - at(x + 1, y)) * 2.4, dy = (at(x, y - 1) - at(x, y + 1)) * 2.4, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 4;
      nrm[i] = (dx / l * 0.5 + 0.5) * 255; nrm[i + 1] = (dy / l * 0.5 + 0.5) * 255; nrm[i + 2] = (1 / l * 0.5 + 0.5) * 255; nrm[i + 3] = 255;
    }
    const tex = (d) => { const t = RawTexture.CreateRGBATexture(d, N, N, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8; return t; };
    const m = this.stage.pbr(`road.${look}`, { rough: mall ? 0.24 : hell ? 0.8 : 0.62 });
    if (hell) { m.emissiveTexture = tex(lit); m.emissiveColor = new Color3(0.85, 0.85, 0.85); }
    m.albedoTexture = tex(col); m.bumpTexture = tex(nrm); m.bumpTexture.level = 0.8;
    const g = new Geo(); g.uv = [];
    const z0 = BACK - 6, z1 = 118;
    for (const [x, z] of [[-10.2, z0], [10.2, z0], [-10.2, z1], [10.2, z1]]) { g.pos.push(x, 0, z); g.nor.push(0, 1, 0); g.col.push(1, 1, 1, 1); g.uv.push(x / W + 0.5, z / L); }
    g.tri(0, 1, 2); g.tri(1, 3, 2);
    const mesh = g.mesh('road', scene, m);
    mesh.receiveShadows = true; mesh.alwaysSelectAsActiveMesh = true;
    mesh.scroll = [m.albedoTexture, m.bumpTexture, ...(hell ? [m.emissiveTexture] : [])];
    this.roadLen = L; this.roadW = W;
    return mesh;
  }

  shop(g, glow, signs, { side, z, w, h, wall, trim, awn, sign }) {
    const o = new Geo(), l = new Geo();
    const D = 4, f = D / 2; // front face at +z locally
    o.add(rbox(w, h, D, 0.08, 1), wall, { p: [0, h / 2, 0] });
    o.add(rbox(w + 0.12, 0.5, 0.2, 0.05, 1), trim, { p: [0, 0.25, f] });
    const win = w * 0.52, dx = w * 0.17;
    // Display window and door, framed and lit.
    o.add(rbox(win + 0.24, 1.72, 0.16, 0.05, 1), trim, { p: [-dx, 1.42, f] }); l.add(rbox(win, 1.48, 0.17, 0.03, 1), '#ffbd62', { p: [-dx, 1.42, f + 0.02], k: 1.5 });
    for (const q of [-0.17, 0.17]) o.add(rbox(0.06, 1.5, 0.08, 0.02, 1), trim, { p: [-dx + q * win, 1.42, f + 0.1] });
    const d2 = w / 2 - 0.68;
    o.add(rbox(1.02, 2.25, 0.16, 0.05, 1), trim, { p: [d2, 1.12, f] }).add(rbox(0.84, 2.02, 0.18, 0.04, 1), C.deep, { p: [d2, 1.03, f + 0.02] }); l.add(rbox(0.52, 0.8, 0.2, 0.03, 1), '#ffcf86', { p: [d2, 1.5, f + 0.03], k: 1.4 });
    o.add(torus(0.17, 0.055, 14, 6), C.green, { p: [d2, 1.5, f + 0.17], r: [Math.PI / 2, 0, 0] }).add(ball(8), C.red, { p: [d2, 1.34, f + 0.2], s: 0.05 });
    // Window shoppers' bait.
    for (const [gx, gy, s, c, r] of [[-dx - win * 0.28, 0.92, 0.42, C.red, C.gold], [-dx + win * 0.02, 0.86, 0.32, C.green, C.white]]) {
      o.add(rbox(s, s, 0.3, 0.03, 1), c, { p: [gx, gy, f + 0.14] }).add(rbox(0.07, s + 0.01, 0.31, 0.01, 1), r, { p: [gx, gy, f + 0.14] });
      for (const q of [-1, 1]) o.add(ball(6), r, { p: [gx + q * 0.06, gy + s / 2 + 0.03, f + 0.14], s: [0.07, 0.045, 0.045], r: [0, 0, q * 0.4] });
    }
    o.add(cyl(0.26, 0, 0.7, 10, 0), C.pine, { p: [-dx + win * 0.31, 1.06, f + 0.14] });
    // Awning in alternating stripes with scalloped edge.
    const n = Math.round(w / 0.55), sw = (w - 0.1) / n;
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.05 + sw * (i + 0.5), c = i % 2 ? C.white : awn;
      o.add(rbox(sw, 0.07, 1.15, 0.02, 1), c, { p: [x, 2.62, f + 0.5], r: [0.42, 0, 0] }); o.add(cyl(sw / 2, sw / 2, 0.06, 10, 0.01), c, { p: [x, 2.36, f + 1.03], r: [Math.PI / 2, 0, 0] });
    }
    o.add(rbox(w * 0.98, 0.13, 0.7, 0.06), SNOW, { p: [0, 2.8, f + 0.27], r: [0.42, 0, 0] });
    // Upper windows.
    const cols = w > 5.4 ? 3 : 2;
    for (let fl = 0; fl < (h > 6.4 ? 2 : 1); fl++) for (let i = 0; i < cols; i++) {
      const x = (i - (cols - 1) / 2) * (w / cols) * 0.86, y = 4.72 + fl * 1.75, lit = this.rnd() > 0.22;
      o.add(rbox(1.0, 1.2, 0.14, 0.05, 1), trim, { p: [x, y, f] });
      if (lit) l.add(rbox(0.78, 0.98, 0.15, 0.03, 1), '#ffb552', { p: [x, y, f + 0.02], k: 1.3 }); else o.add(rbox(0.78, 0.98, 0.15, 0.03, 1), '#24365f', { p: [x, y, f + 0.02] });
      o.add(rbox(0.05, 1.0, 0.18, 0.01, 1), trim, { p: [x, y, f + 0.03] }).add(rbox(0.8, 0.05, 0.18, 0.01, 1), trim, { p: [x, y + 0.06, f + 0.03] });
      o.add(rbox(1.14, 0.13, 0.32, 0.06, 1), SNOW, { p: [x, y - 0.62, f + 0.1] });
    }
    // Roof: cornice, snow cap, icicles, bulbs.
    o.add(rbox(w + 0.3, 0.26, D + 0.4, 0.06, 1), trim, { p: [0, h, 0] }).add(rbox(w + 0.36, 0.42, D + 0.5, 0.2, 1), SNOW, { p: [0, h + 0.28, 0] });
    for (let i = 0; i < w * 1.6; i++) { const x = -w / 2 + this.rnd() * w, q = 0.18 + this.rnd() * 0.34; o.add(cyl(0, 0.05, q, 6, 0), '#cfe6ff', { p: [x, h - 0.12 - q / 2, f + 0.18] }); }
    for (let i = 0; i <= w * 2; i++) l.add(ball(6), BULBS[i % 5], { p: [-w / 2 + i * 0.5, 2.3 - Math.abs(Math.sin(i * 0.8)) * 0.1, f + 1.1], s: 0.065, k: 2.4 });
    const r = [0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0], X = side * (7.4 + D / 2);
    g.merge(o, { p: [X, 0, z], r }); glow.merge(l, { p: [X, 0, z], r });
    this.signQuad(signs, sign, side * (7.4 - 0.12), 3.42, z, Math.min(w * 0.82, 4.2), side);
  }

  /** Quad facing the road; text reads left to right for the approaching squad. */
  signQuad(g, row, x, y, z, w, side) {
    const h = w / 4, b = g.pos.length / 3, v1 = 1 - row / SIGNS.length - 0.002, v0 = 1 - (row + 1) / SIGNS.length + 0.002;
    for (const [q, t] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) {
      // side 0 faces the camera down the street.
      if (side) g.pos.push(x, y + (t - 0.5) * h, z + q * (w / 2)); else g.pos.push(x + q * (w / 2), y + (t - 0.5) * h, z);
      g.nor.push(side ? -side : 0, 0, side ? 0 : -1); g.col.push(1.15, 1.15, 1.15, 1);
      g.uv.push(side > 0 ? (1 - q) / 2 : (q + 1) / 2, t ? v1 : v0);
    }
    g.tri(b, b + 1, b + 2); g.tri(b + 1, b + 3, b + 2);
  }

  tree(g, glow, x, z, s) {
    const o = new Geo(), l = new Geo();
    o.add(cyl(0.12, 0.15, 0.5, 10), C.brown, { p: [0, 0.25, 0] });
    for (let i = 0; i < 4; i++) {
      const r = 0.95 - i * 0.2, y = 0.42 + i * 0.52;
      o.add(lathe([[0, 0.02], [r * 0.7, 0], [r, -0.06], [r * 0.93, 0.06], [r * 0.45, 0.5], [r * 0.16, 0.74], [0, 0.78]], 14, 2), i % 2 ? '#1a7a4a' : '#146b40', { p: [0, y, 0] });
      o.add(lathe([[r * 0.9, 0.1], [r * 0.7, 0.33], [r * 0.4, 0.58], [r * 0.14, 0.78], [0, 0.82]], 14, 2), SNOW, { p: [0, y + 0.015, 0], s: [0.9, 1, 0.9] });
      for (let j = 0; j < 6 - i; j++) { const a = j * (6.283 / (6 - i)) + i * 0.7; l.add(ball(8), BULBS[(i + j) % 5], { p: [Math.cos(a) * r * 0.97, y + 0.0, Math.sin(a) * r * 0.97], s: 0.075, k: 2.2 }); }
    }
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; l.add(cyl(0.075, 0, 0.24, 4, 0), '#ffd85a', { p: [Math.sin(a) * 0.1, 2.86 + Math.cos(a) * 0.1, 0], r: [0, 0, -a], k: 3 }); }
    o.shade(0.2, 1.2, 0.72);
    g.merge(o, { p: [x, 0.1, z], s }); glow.merge(l, { p: [x, 0.1, z], s });
  }

  lamp(g, glow, x, z) {
    const s = Math.sign(x);
    g.add(cyl(0.16, 0.2, 0.3, 14), C.pine, { p: [x, 0.25, z] }).add(stripedRod(0.075, 3.5, 13, C.red, C.white, 10), [1, 1, 1], { p: [x, 2.1, z] });
    g.add(tube([[x, 3.8, z], [x - s * 0.05, 4.2, z], [x - s * 0.42, 4.36, z], [x - s * 0.78, 4.16, z]], 0.05, 8), C.pine).add(lathe([[0.3, 0], [0.24, 0.12], [0.06, 0.24], [0, 0.26]], 14, 2), C.pine, { p: [x - s * 0.8, 3.96, z] });
    g.add(ball(10), SNOW, { p: [x - s * 0.8, 4.18, z], s: [0.2, 0.09, 0.2] });
    glow.add(ball(14), '#ffd58a', { p: [x - s * 0.8, 3.86, z], s: 0.2, k: 3.2 });
    g.add(torus(0.3, 0.09, 16, 6), C.green, { p: [x, 2.7, z - 0.1], r: [Math.PI / 2, 0, 0] }).add(ball(8), C.red, { p: [x, 2.4, z - 0.2], s: 0.1 });
    for (const q of [-1, 1]) g.add(ball(8), C.red, { p: [x + q * 0.13, 2.4, z - 0.18], s: [0.12, 0.07, 0.05], r: [0, 0, q * 0.3] });
  }

  snowman(g, x, z, r) {
    const o = new Geo();
    o.add(ball(16), SNOW, { p: [0, 0.4, 0], s: 0.46 }).add(ball(16), SNOW, { p: [0, 0.98, 0], s: 0.33 }).add(ball(16), SNOW, { p: [0, 1.42, 0], s: 0.24 });
    o.add(cyl(0.045, 0.004, 0.3, 8, 0), C.orange, { p: [0, 1.41, 0.34], r: [Math.PI / 2, 0, 0] });
    for (const s of [-1, 1]) o.add(ball(8), C.black, { p: [s * 0.08, 1.49, 0.21], s: 0.032 }).add(tube([[s * 0.28, 1.05, 0], [s * 0.6, 1.25, 0.05], [s * 0.78, 1.45, 0.05]], [0.03, 0.022, 0.012], 6), C.brown);
    for (const y of [0.85, 1.0, 1.14]) o.add(ball(6), C.black, { p: [0, y, 0.31], s: 0.034 });
    o.add(torus(0.23, 0.065, 16, 6), C.red, { p: [0, 1.22, 0] }).add(cyl(0.3, 0.3, 0.035, 16), C.black, { p: [0, 1.6, 0] }).add(cyl(0.19, 0.18, 0.32, 16), C.black, { p: [0, 1.77, 0] }).add(cyl(0.195, 0.193, 0.06, 16), C.red, { p: [0, 1.66, 0] });
    g.merge(o, { p: [x, 0.12, z], r: [0, r, 0] });
  }

  car(g, x, z, color) {
    const o = new Geo();
    o.add(rbox(1.5, 0.62, 3.0, 0.22), color, { p: [0, 0.6, 0] }).add(rbox(1.28, 0.56, 1.6, 0.24), '#2b4470', { p: [0, 1.06, -0.1] }).add(rbox(1.36, 0.3, 1.66, 0.14), SNOW, { p: [0, 1.38, -0.1] }).add(rbox(1.3, 0.14, 0.9, 0.07), SNOW, { p: [0, 0.94, 1.0] });
    for (const a of [-1, 1]) for (const b of [-1, 1]) o.add(cyl(0.3, 0.3, 0.2, 14), C.black, { p: [a * 0.68, 0.32, b * 0.95], r: [0, 0, Math.PI / 2] });
    for (const a of [-1, 1]) o.add(ball(8), '#ff5a4a', { p: [a * 0.52, 0.66, -1.48], s: [0.12, 0.09, 0.04] });
    o.add(torus(0.22, 0.07, 12, 6), C.green, { p: [0, 0.68, -1.53], r: [Math.PI / 2, 0, 0] });
    g.merge(o, { p: [x, 0.05, z] });
  }

  chunk(i, look) {
    const { scene } = this.stage;
    const { toy, matte, glow: gm } = this.stage;
    const root = new Mesh(`chunk${i}`, scene);
    root.halves = [-1, 1].map((side) => {
      const half = { side: () => this.cottages(i, side), main: () => this.half(i, side), mall: () => this.arcade(i, side), hell: () => this.pit(i, side) }[look](), node = new Mesh(`half${i}`, scene);
      for (const [q, m] of [[half.snow, matte], [half.g, toy], [half.glow, gm], [half.signs, this.signMat]]) if (!q.empty) q.mesh('c', scene, m).parent = node;
      node.parent = root; node.side = side;
      return node;
    });
    return root;
  }

  parts() { const p = { g: new Geo(), glow: new Geo(), signs: new Geo(), snow: new Geo() }; p.signs.uv = []; return p; }

  /** Sugarplum Lane: gingerbread cottages behind candy fences. */
  cottages(i, side) {
    const R = this.rnd, p = this.parts(), { g, glow, snow } = p;
    this.banks(snow, side);
    const walls = ['#b9713a', '#c98247', '#a65f30', '#c4774a'], roofs = [C.red, '#2f8f6b', '#5b6fc4', '#c94f86'], ICE = '#fff6ea';
    for (let k = 0; k < 3; k++) {
      const o = new Geo(), l = new Geo(), id = i * 3 + k + (side > 0 ? 5 : 0), w = 5.4, h = 2.9 + R() * 0.7, f = 1.9, pitch = 0.82;
      o.add(rbox(w, h, f * 2, 0.16, 1), walls[id % 4], { p: [0, h / 2, 0] });
      // Gable wall facing the street, and two roof slabs with icing drips.
      const rise = (w / 2) * Math.tan(pitch * 0.9);
      for (const z of [f, -f]) { const b = o.pos.length / 3; for (const [x, y] of [[-w / 2, h - 0.05], [w / 2, h - 0.05], [0, h + rise]]) { o.pos.push(x, y, z); o.nor.push(0, 0, Math.sign(z)); o.col.push(...rgb(walls[id % 4]), 1); } if (z > 0) o.idx.push(b, b + 1, b + 2); else o.idx.push(b, b + 2, b + 1); }
      const sl = w / 2 / Math.cos(pitch * 0.9) + 0.45;
      for (const s of [-1, 1]) {
        const at = (t, up) => [s * (t * Math.cos(pitch * 0.9)) + s * up * Math.sin(pitch * 0.9), h + rise - t * Math.sin(pitch * 0.9) + up * Math.cos(pitch * 0.9), 0];
        o.add(rbox(sl, 0.2, f * 2 + 0.7, 0.07, 1), roofs[id % 4], { p: at(sl / 2 - 0.05, 0.08), r: [0, 0, -s * pitch * 0.9] }).add(rbox(sl * 0.94, 0.2, f * 2 + 0.6, 0.1, 1), SNOW, { p: at(sl / 2 - 0.12, 0.24), r: [0, 0, -s * pitch * 0.9] });
        o.add(tube([at(0, 0.02), at(sl * 0.5, 0.02), at(sl, 0.02)].map((q) => [q[0], q[1], f + 0.36]), 0.1, 6, { smooth: 1 }), ICE);
        for (let j = 0; j < 5; j++) { const q = at((j + 0.6) * sl / 5, -0.03); l.add(ball(8), BULBS[(j + id) % 5], { p: [q[0], q[1], f + 0.45], s: 0.13, k: 1.9 }); }
        // Round window either side of the door.
        o.add(torus(0.5, 0.1, 18, 6), ICE, { p: [s * 1.65, 1.6, f + 0.03], r: [Math.PI / 2, 0, 0] }).add(rbox(0.07, 1, 0.06, 0.02, 1), ICE, { p: [s * 1.65, 1.6, f + 0.07] }).add(rbox(1, 0.07, 0.06, 0.02, 1), ICE, { p: [s * 1.65, 1.6, f + 0.07] }); l.add(cyl(0.48, 0.48, 0.04, 16), '#ffc062', { p: [s * 1.65, 1.6, f + 0.02], r: [Math.PI / 2, 0, 0], k: 1.45 });
        o.add(stripedRod(0.11, 2.2, 9, C.red, C.white, 8), [1, 1, 1], { p: [s * 0.78, 1.1, f + 0.22] });
      }
      o.add(rbox(1.15, 2.0, 0.12, 0.05, 1), roofs[(id + 1) % 4], { p: [0, 1.0, f + 0.04] }).add(torus(0.24, 0.075, 14, 6), C.green, { p: [0, 1.4, f + 0.14], r: [Math.PI / 2, 0, 0] }).add(ball(8), C.gold, { p: [0.4, 0.95, f + 0.13], s: 0.06 });
      o.add(rbox(1.9, 0.22, 0.9, 0.09, 1), SNOW, { p: [0, 2.28, f + 0.35] }).add(rbox(0.75, 1.5, 0.75, 0.05, 1), '#a4432f', { p: [1.3, h + rise * 0.62 + 0.5, -0.7] }).add(rbox(0.95, 0.24, 0.95, 0.1, 1), SNOW, { p: [1.3, h + rise * 0.62 + 1.3, -0.7] });
      l.add(cyl(0.34, 0.34, 0.04, 14), '#ffd58a', { p: [0, h + rise * 0.42, f + 0.03], r: [Math.PI / 2, 0, 0], k: 1.45 }); o.add(torus(0.36, 0.08, 16, 6), ICE, { p: [0, h + rise * 0.42, f + 0.05], r: [Math.PI / 2, 0, 0] });
      const at = { p: [side * 10.2, 0.25, 4 + k * 8], r: [0, side < 0 ? Math.PI / 2 : -Math.PI / 2, 0] };
      g.merge(o, at); glow.merge(l, at);
      // Candy-cane fence, open at the path.
      for (let j = 0; j < 8; j++) { const z = 0.5 + k * 8 + j; if (Math.abs(z - (4 + k * 8)) < 0.9) continue; g.add(stripedRod(0.07, 0.9, 5, C.red, C.white, 7), [1, 1, 1], { p: [side * 6.1, 0.62, z] }).add(ball(7), C.white, { p: [side * 6.1, 1.1, z], s: 0.1 }); }
    }
    this.lamp(g, glow, side * 5.35, 4 + (side > 0 ? 0 : 12));
    this.tree(g, glow, side * 7.2, 8 + (side > 0 ? 8 : 0), 1.0 + R() * 0.3);
    if ((i + (side > 0 ? 1 : 0)) % 2) this.snowman(g, side * 7.0, side > 0 ? 7.6 : 15.8, side > 0 ? -2.0 : 2.0);
    this.smooth(snow);
    return p;
  }

  /** The mall concourse: two floors of shopfronts, a glass balcony, planters and hanging baubles. */
  arcade(i, side) {
    const R = this.rnd, p = this.parts(), { g, glow, signs } = p;
    const X = 6.6, walls = ['#f0d9c4', '#d9c3dd', '#c9dbe6', '#f2cfc4'], accent = [C.red, C.pine, C.purple, C.blue];
    g.add(rbox(3.2, 0.16, LEN, 0.03, 1), '#f5e8da', { p: [side * (4.05 + 1.6), 0.03, LEN / 2] }).add(rbox(0.16, 0.26, LEN, 0.04, 1), C.gold, { p: [side * 4.1, 0.1, LEN / 2] });
    for (let k = 0; k < 3; k++) {
      const z = 4 + k * 8, id = (i * 3 + k + (side > 0 ? 2 : 0)), c = accent[id % 4], q = (x, y, dz) => [side * x, y, z + dz];
      const bx = (a, h, d, col, x, y, dz, G = g, k2 = 1) => G.add(rbox(a, h, d, Math.min(a, h, d) * 0.22, 1), col, { p: q(x, y, dz), k: k2 });
      bx(3, 9.6, 7.9, walls[id % 4], X + 1.7, 4.8, 0);
      // Lit window, framed, with a door and things to want.
      bx(0.14, 2.7, 4.5, c, X + 0.18, 1.6, -1.2); bx(0.16, 2.3, 4.1, '#ffcf86', X + 0.14, 1.6, -1.2, glow, 1.35); bx(0.18, 2.3, 0.09, c, X + 0.1, 1.6, -1.2);
      bx(0.14, 2.7, 1.8, c, X + 0.18, 1.45, 2.45); bx(0.16, 2.4, 1.45, '#ffdf9f', X + 0.14, 1.4, 2.45, glow, 1.2);
      for (let j = 0; j < 3; j++) { const w = 0.5 + R() * 0.4; bx(0.4, w, w, [C.red, C.green, C.gold, C.blue][(id + j) % 4], X - 0.12, 0.15 + w / 2, -2.6 + j * 1.3); bx(0.42, w + 0.02, 0.1, C.white, X - 0.12, 0.15 + w / 2, -2.6 + j * 1.3); }
      this.signQuad(signs, [10, 11, 12, 1, 6, 3, 0, 13, 4][id % 9], side * (X - 0.02), 3.55, z - 0.4, 4.6, side);
      // Balcony, rail and garland, with the upper shops glowing behind.
      bx(1.7, 0.34, 8, '#fff6ea', X - 0.35, 4.75, 0); bx(0.12, 0.1, 8, C.gold, X - 1.1, 5.75, 0); g.add(rbox(0.05, 0.8, 7.9, 0.02, 1), '#bfe0ee', { p: q(X - 1.1, 5.3, 0) });
      for (let j = 0; j < 4; j++) { g.add(tube([[side * (X - 1.18), 5.7, z - 4 + j * 2], [side * (X - 1.22), 5.3, z - 3 + j * 2], [side * (X - 1.18), 5.7, z - 2 + j * 2]], 0.12, 6), C.green); glow.add(ball(7), BULBS[(j + id) % 5], { p: q(X - 1.32, 5.3, -3 + j * 2), s: 0.11, k: 2.2 }); g.add(ball(7), C.red, { p: q(X - 1.24, 5.74, -4 + j * 2), s: 0.15 }); }
      bx(0.14, 2.6, 5.8, '#ffd79a', X + 0.14, 6.9, 0, glow, 1.15); for (const dz of [-2, 0, 2]) bx(0.18, 2.7, 0.14, '#fff6ea', X + 0.12, 6.9, dz);
      bx(0.6, 0.6, 8, c, X + 0.1, 9.3, 0);
      // Column.
      g.add(cyl(0.3, 0.3, 4.6, 14), '#fff6ea', { p: q(X - 0.9, 2.3, -4) }).add(cyl(0.42, 0.42, 0.3, 14), C.gold, { p: q(X - 0.9, 0.2, -4) }).add(cyl(0.42, 0.42, 0.24, 14), C.gold, { p: q(X - 0.9, 4.5, -4) });
    }
    // Planter tree, kiosk or gift pile, and baubles hung from above.
    g.add(cyl(0.62, 0.72, 0.6, 14, 0.06), C.gold, { p: [side * 5.1, 0.35, side > 0 ? 8 : 16] }); this.tree(g, glow, side * 5.1, side > 0 ? 8 : 16, 0.75);
    const pz = side > 0 ? 18.5 : 5.5; [[0, 0, 0.75, C.red, C.gold], [-0.2, 0.72, 0.55, C.green, C.white], [0.25, 0.9, 0.62, C.purple, C.gold]].forEach(([y0, dz, s, a, b], j) => gift(g, s, s, s, a, b, [side * 5.2, 0.12 + s / 2 + (j === 2 ? 0.72 : 0), pz + dz - (j === 2 ? 0.55 : 0)], [0, y0 + 0.3, 0]));
    for (let j = 0; j < 4; j++) { const y = 7.2 + (j % 2) * 1.1, z = 3 + j * 6, c = [C.red, C.gold, C.green, C.purple][(i + j) % 4]; g.add(cyl(0.015, 0.015, 9, 4, 0), C.gold, { p: [side * 5.0, y + 4.9, z] }).add(ball(16), c, { p: [side * 5.0, y, z], s: 0.42 }).add(cyl(0.1, 0.1, 0.12, 10), C.gold, { p: [side * 5.0, y + 0.44, z] }).add(torus(0.42, 0.03, 20, 5), C.gold, { p: [side * 5.0, y, z] }); }
    return p;
  }

  /** Hell: basalt banks, a lava river, and all the shopping nobody could give up. */
  pit(i, side) {
    const R = this.rnd, p = this.parts(), { g, glow, signs, snow } = p, ROCK = ['#3d2832', '#4d323a', '#2f1f29'];
    // Bank up from the road, the lava channel, then the far cliff.
    const X = [4.2, 4.5, 4.9, 5.5, 5.9, 8.6, 9.0, 10.2, 13, 22], Y = [-0.05, 0.25, 0.62, 0.5, -0.5, -0.5, 0.9, 2.2, 3.4, 5.5], nz = 24;
    for (let a = 0; a <= nz; a++) X.forEach((x, k) => { const t = (a / nz) * 6.283, n = Math.sin(t * 3 + k * 1.7) * 0.16 + Math.sin(t * 8 + k) * 0.1; snow.pos.push(side * (x + (k ? n : 0)), Y[k] + (k > 5 ? n * 4 : k > 1 && k < 4 ? n : 0), (a / nz) * LEN); snow.nor.push(0, 1, 0); const c = k > 3 && k < 7 ? [0.34, 0.07, 0.03] : k > 6 ? [0.075, 0.028, 0.035] : [0.1, 0.045, 0.052]; snow.col.push(...c, 1); });
    for (let a = 0; a < nz; a++) for (let k = 0; k < X.length - 1; k++) { const q = a * X.length + k, u = q + X.length; snow.tri(q, u, q + 1); snow.tri(q + 1, u, u + 1); }
    g.add(rbox(3.6, 0.1, LEN, 0.02, 1), '#ff5a14', { p: [side * 7.25, -9, LEN / 2] }); // keeps the batch bounds stable
    glow.add(rbox(3.3, 0.1, LEN, 0.02, 1), '#ff5a14', { p: [side * 7.25, 0.02, LEN / 2], k: 1.7 });
    for (let j = 0; j < 12; j++) { const z = R() * LEN, w = 0.3 + R() * 0.7; if (j % 2) glow.add(ball(8), '#ffb02e', { p: [side * (6.3 + R() * 1.9), 0.05, z], s: [w, 0.05, w * 1.6], k: 2 }); else g.add(ball(8), ROCK[j % 3], { p: [side * (6.3 + R() * 1.9), 0.04, z], s: [w * 0.8, 0.12, w] }); }
    const spike = (x, z, h, w) => { g.add(cyl(w, w * 0.12, h, 7, 0), ROCK[Math.floor(R() * 3)], { p: [side * x, h / 2 - 0.2, z], r: [(R() - 0.5) * 0.2, R() * 3, (R() - 0.5) * 0.24] }); };
    for (let j = 0; j < 7; j++) spike(9.6 + R() * 4, 1.5 + j * 3.3, 4 + R() * 5.5, 0.9 + R() * 0.7);
    for (let j = 0; j < 4; j++) spike(5.15, 2 + j * 6 + R() * 2, 0.9 + R() * 0.9, 0.3);
    const fire = (x, y, z, s) => { for (const [dx, dz, h, c] of [[0, 0, 1, '#ff7a1a'], [0.18, 0.1, 0.65, '#ffb02e'], [-0.17, -0.06, 0.72, '#ff4a14'], [0.02, 0.16, 0.5, '#ffe27a']]) glow.add(cyl(0.2 * s, 0, h * s, 6, 0), c, { p: [side * x + dx * s, y + h * s / 2, z + dz * s], k: 1.9 }); };
    // Braziers instead of street lamps.
    for (const z of [5, 17]) { g.add(cyl(0.09, 0.12, 2.3, 8), '#241820', { p: [side * 5.05, 1.4, z] }).add(lathe([[0.1, 0], [0.42, 0.2], [0.46, 0.38], [0.36, 0.34], [0, 0.2]], 12, 2), '#3a2731', { p: [side * 5.05, 2.5, z] }); fire(5.05, 2.75, z, 1.05); }
    // Burning presents, a stranded trolley, candy-cane ribs.
    const gz = side > 0 ? 10.5 : 21.5; gift(g, 1.1, 0.95, 1.1, '#5a1a2a', C.gold, [side * 5.5, 0.85, gz], [0.1, 0.5, 0.12]); fire(5.5, 1.35, gz, 0.8);
    for (let j = 0; j < 3; j++) { const z = (side > 0 ? 13 : 7.5) + j * 1.25; g.add(tube([[side * 5.6, 0.1, z], [side * 5.9, 1.8, z], [side * 5.4, 2.9, z], [side * 4.6, 3.0, z]], [0.16, 0.14, 0.11, 0.05], 8, { smooth: 5, stripes: ['#e9dcc4', '#8e1c26', 7] }), [1, 1, 1]); }
    if ((i + (side > 0 ? 1 : 0)) % 2 === 0) {
      const z = 13.5; for (const d of [-1.7, 1.7]) g.add(cyl(0.1, 0.13, 3.4, 8), '#241820', { p: [side * 9.0, 2.5, z + d] });
      g.add(rbox(0.16, 1.35, 4.4, 0.05, 1), '#241820', { p: [side * 8.96, 3.8, z] }); this.signQuad(signs, 14 + (i >> 1) % 3, side * 8.84, 3.8, z, 4.2, side);
    } else { const o = new Geo(); o.add(rbox(1.5, 2.6, 0.5, 0.35, 1), '#5a4650', { p: [0, 1.2, 0] }).add(rbox(0.9, 0.1, 0.06, 0.02, 1), '#2c1f28', { p: [0, 1.7, 0.27] }).add(rbox(0.6, 0.1, 0.06, 0.02, 1), '#2c1f28', { p: [0, 1.4, 0.27] }); g.merge(o, { p: [side * 9.1, 0.6, 14], r: [0, side < 0 ? 1.4 : -1.4, 0.1 * side] }); }
    this.smooth(snow);
    return p;
  }

  /** One side of a section, on its own node so the street can widen. */
  half(i, side) {
    const R = this.rnd, g = new Geo(), glow = new Geo(), signs = new Geo(), snow = new Geo();
    signs.uv = [];
    this.banks(snow, side);
    const walls = ['#b8433f', '#d98a4e', '#4a7fa8', '#7b5ea8', '#3f8f7d', '#c65f7c', '#dba63f', '#5a6fb5'];
    {
      let z = 0.2, k = 0;
      while (z < LEN - 4.4) {
        const w = Math.min(LEN - 0.2 - z, [5.6, 6.2, 5.0, 6.6][Math.floor(R() * 4)]);
        const w2 = LEN - 0.2 - z - w < 4.4 ? LEN - 0.2 - z : w;
        const id = i * 3 + k * 2 + (side > 0 ? 1 : 0);
        this.shop(g, glow, signs, { side, z: z + w2 / 2, w: w2 - 0.25, h: 6 + R() * 2.2, wall: walls[(id * 3 + i) % 8], trim: id % 3 ? '#fff3df' : '#2c3c5c', awn: [C.red, C.green, C.blue, C.purple][id % 4], sign: [0, 1, 2, 3, 4, 5, 6, 7, 9][id % 9] });
        z += w2; k++;
      }
      this.lamp(g, glow, side * 5.35, 4 + (side > 0 ? 0 : 12));
      this.tree(g, glow, side * 6.15, 9 + (side > 0 ? 9 : 0), 0.95 + R() * 0.3);
    }
    if (i % 2 && side > 0) this.snowman(g, 5.9, 10.5, -2.2); else if (i % 2 === 0 && side < 0) this.snowman(g, -6.0, 20, 2.3);
    if (i % 3 === 0 && side < 0) this.car(g, -5.95, 4.2, C.mint); else if (i % 3 === 1 && side > 0) this.car(g, 5.95, 21.5, C.gold);
    // Bulb strings zig-zag above the pavement, clear of the play lanes.
    for (let q = 0; q < 2; q++) {
      const a = [side * 5.35, 4.0, q * 12], n = 13;
      for (let j = 0; j < n; j++) { const t = j / n, x = a[0] + side * Math.sin(t * Math.PI) * 1.5; glow.add(ball(6), BULBS[j % 5], { p: [x, 4.0 - Math.sin(t * Math.PI) * 0.6, a[2] + t * 12], s: 0.09, k: 2.6 }); }
    }
    this.smooth(snow);
    return { g, glow, signs, snow };
  }

  banks(snow, side) {
    // Snowbanks and pavement: a rolling height strip that tiles along z.
    {
      const X = [4.25, 4.5, 4.75, 5.05, 5.4, 5.9, 7.5, 9.5, 16], nz = 24, b = snow.pos.length / 3;
      for (let a = 0; a <= nz; a++) X.forEach((x, k) => {
        const z = (a / nz) * LEN, t = (z / LEN) * 6.283;
        const bump = 0.4 + 0.12 * Math.sin(t * 3 + side) + 0.09 * Math.sin(t * 7 + side * 2);
        const y = [-0.05, 0.18, 1, 0.92, 0.5, 0.36, 0.34, 0.34, 0.4][k] * (k > 0 && k < 5 ? bump : 0.4);
        snow.pos.push(side * (x + (k < 5 ? 0.08 * Math.sin(t * 5 + k) : 0)), y, z); snow.nor.push(0, 1, 0);
        const c = k < 2 ? 0.62 : 0.76; snow.col.push(c, c * 1.02, c * 1.08, 1);
      });
      for (let a = 0; a < nz; a++) for (let k = 0; k < X.length - 1; k++) { const p = b + a * X.length + k, q = p + X.length; snow.tri(p, q, p + 1); snow.tri(p + 1, q, q + 1); }
    }
  }

  smooth(g) {
    const n = g.nor.fill(0), p = g.pos;
    for (let i = 0; i < g.idx.length; i += 3) {
      const [a, b, c] = [g.idx[i] * 3, g.idx[i + 1] * 3, g.idx[i + 2] * 3];
      const u = [0, 1, 2].map((k) => p[b + k] - p[a + k]), v = [0, 1, 2].map((k) => p[c + k] - p[a + k]);
      let q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (q[1] < 0) q = q.map((e) => -e);
      for (const o of [a, b, c]) for (let k = 0; k < 3; k++) n[o + k] += q[k];
    }
    for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1; n[i] /= l; n[i + 1] /= l; n[i + 2] /= l; }
  }

  skyDome() {
    const { scene, skyTex } = this.stage;
    const sky = new Geo(); sky.uv = [];
    const A = 40, B = 20, R = 190;
    for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) {
      const a = (i / A) * Math.PI * 2, b = (j / B) * Math.PI, y = Math.cos(b);
      sky.pos.push(Math.sin(a) * Math.sin(b) * R, y * R, Math.cos(a) * Math.sin(b) * R); sky.nor.push(-Math.sin(a) * Math.sin(b), -y, -Math.cos(a) * Math.sin(b)); sky.col.push(1, 1, 1, 1); sky.uv.push((i / A) * 2, 1 - j / B);
    }
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; sky.tri(a, b, a + 1); sky.tri(a + 1, b, b + 1); }
    const m = this.stage.pbr('sky', {}); m.unlit = true; m.albedoTexture = skyTex; skyTex.wrapU = Texture.WRAP_ADDRESSMODE; m.fogEnabled = false; m.disableDepthWrite = true;
    this.sky = sky.mesh('sky', scene, m); this.sky.applyFog = false; this.sky.alwaysSelectAsActiveMesh = true; this.sky.renderingGroupId = 0;

  }

  /** What stands at the far end: the mall and its hills, the great tree, or the gates below. */
  backdrop(look) {
    const { scene } = this.stage, g = new Geo(), gl = new Geo(), si = new Geo(); si.uv = [];
    const done = () => {
      const root = new Mesh(`far.${look}`, scene);
      for (const [q, mat] of [[g, this.stage.toy], [gl, this.stage.glow], [si, this.signMat]]) if (!q.empty) { const me = q.mesh('far', scene, mat); me.applyFog = false; me.alwaysSelectAsActiveMesh = true; me.parent = root; }
      return root;
    };
    if (look === 'mall') {
      // Atrium wall with a rose window, a giant tree, and lifts that only go one way.
      g.add(rbox(120, 46, 4, 0.4, 1), '#e9cdb8', { p: [0, 20, 112] }).add(rbox(44, 1, 6, 0.3, 1), '#fff6ea', { p: [0, 9, 108] });
      gl.add(cyl(13, 13, 0.6, 40), '#ffe0a0', { p: [0, 27, 109.6], r: [Math.PI / 2, 0, 0], k: 1.3 }); g.add(torus(13, 0.9, 40, 8), C.gold, { p: [0, 27, 109.2], r: [Math.PI / 2, 0, 0] });
      for (let i = 0; i < 6; i++) g.add(rbox(0.5, 26, 0.5, 0.1, 1), C.gold, { p: [0, 27, 109], r: [0, 0, (i / 6) * Math.PI] });
      for (let i = 0; i < 6; i++) { const r = 8.4 - i * 1.35; g.add(lathe([[0, 0], [r, -0.5], [r * 0.93, 0.5], [r * 0.4, 4], [0, 5]], 26, 3), i % 2 ? '#1a7a4a' : '#146b40', { p: [0, 2 + i * 3.1, 100] }); for (let j = 0; j < 14 - i * 2; j++) { const a = Math.PI + (j / (13 - i * 2)) * Math.PI; gl.add(ball(8), BULBS[(i + j) % 5], { p: [Math.cos(a) * r * 0.96, 2 + i * 3.1, 100 + Math.sin(a) * r * 0.96], s: 0.42, k: 2 }); } }
      gl.add(ball(12), '#ffe27a', { p: [0, 22.6, 99], s: 1.3, k: 2.6 });
      for (const x of [-15, 15]) { g.add(rbox(9, 9, 1.4, 0.3, 1), '#7a5a4a', { p: [x, 4.5, 107] }); gl.add(rbox(6.4, 7, 0.4, 0.2, 1), '#ff6a3a', { p: [x, 3.8, 106.2], k: 1.4 }); g.add(rbox(0.3, 7, 0.3, 0.1, 1), '#5a2a22', { p: [x, 3.8, 105.9] }); this.signQuad(si, 13, x, 9.7, 106, 8.5, 0); }
      this.signQuad(si, 8, 0, 41, 109, 24, 0);
      return done();
    }
    if (look === 'hell') {
      for (let i = 0; i < 11; i++) { const h = 22 + ((i * 7) % 5) * 7; g.add(cyl(13, 1.6, h, 9, 0), i % 2 ? '#2f1620' : '#3f1c25', { p: [-90 + i * 18, h / 2 - 3, 128 + (i % 3) * 9] }); }
      // Volcano, then the department store of the damned: a horned gate with a furnace for a door.
      g.add(lathe([[46, -4], [28, 14], [13, 34], [9, 42], [6, 38], [0, 36]], 26, 3), '#40202a', { p: [0, 0, 150] }); gl.add(cyl(8.6, 8.6, 1, 20), '#ff8a2a', { p: [0, 40, 150], k: 2 });
      for (const [x, w] of [[-5, 1], [2, 1.5], [6, 0.8]]) gl.add(tube([[x * 0.8, 41, 142], [x * 1.4, 30, 133], [x * 2.3, 16, 125]], [w, w * 1.2, w * 1.7], 7), '#ff6a1a', { k: 1.8 });
      g.add(rbox(38, 13, 8, 0.6, 1), '#4a2029', { p: [0, 6.5, 104] }).add(rbox(19, 19, 9, 0.8, 1), '#5a262e', { p: [0, 9.5, 102] });
      gl.add(rbox(11, 8, 0.4, 0.3), '#ff7a1f', { p: [0, 4, 97.2], k: 1.7 }).add(rbox(6, 5, 0.5, 0.3), '#ffc24a', { p: [0, 2.6, 97.1], k: 1.8 });
      for (const x of [-4, -2, 0, 2, 4]) g.add(cyl(0.85, 0, 2.2, 5, 0), '#f0dcb8', { p: [x, 6.9, 96.8], r: [Math.PI, 0, 0] }).add(cyl(0.85, 0, 1.7, 5, 0), '#f0dcb8', { p: [x, 0.8, 96.8] });
      for (const s of [-1, 1]) { g.add(tube([[s * 8, 18, 101], [s * 14, 22, 101], [s * 15.5, 29, 100], [s * 11.5, 35, 99]], [2.2, 1.9, 1.3, 0.15], 12), '#f0dcb8'); gl.add(rbox(3.6, 2, 0.4, 0.4), '#ffd23a', { p: [s * 5, 15.8, 97.2], r: [0, 0, s * 0.35], k: 2 }); for (let i = 0; i < 3; i++) gl.add(rbox(2.6, 4.4, 0.4, 0.2, 1), '#ff5a1a', { p: [s * (12 + i * 3.2), 5, 99.8], k: 1.3 }); }
      this.signQuad(si, 17, 0, 11.4, 97, 17, 0);
      return done();
    }
    for (let i = 0; i < 9; i++) g.add(ball(16), i % 2 ? '#c9d2f2' : '#dbe2fb', { p: [-88 + i * 22, -6, 130 + (i % 3) * 8], s: [20, 15 + (i * 7) % 9, 10] });
    g.add(rbox(40, 11, 10, 0.6), '#d9d3ea', { p: [0, 5.5, 104] }).add(rbox(18, 17, 10, 0.8), '#efe9f7', { p: [0, 8.5, 102] }).add(rbox(41, 1.2, 11, 0.5), SNOW, { p: [0, 11.4, 104] }).add(rbox(19, 1.4, 11, 0.6), SNOW, { p: [0, 17.4, 102] });
    for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) gl.add(rbox(4.6, 5.4, 0.4, 0.2), '#ffc069', { p: [-16.5 + i * 6.6, 4, 98.8], k: 1.3 });
    gl.add(rbox(12, 7, 0.4, 0.3), '#ffc877', { p: [0, 3.9, 96.9], k: 1.35 });
    for (const x of [-6, -3, 0, 3, 6]) g.add(rbox(0.45, 7.2, 0.5, 0.12), '#fff6e6', { p: [x, 3.8, 96.7] });
    g.add(rbox(12.6, 0.4, 0.5, 0.12), '#fff6e6', { p: [0, 4.9, 96.7] }).add(rbox(14.5, 0.7, 2.6, 0.25), C.red, { p: [0, 7.7, 96] }).add(rbox(14.7, 0.5, 2.7, 0.24), SNOW, { p: [0, 8.2, 96] });
    for (const x of [-4.5, -1.5, 1.5, 4.5]) g.add(torus(0.8, 0.24, 18, 8), C.green, { p: [x, 3.2, 96.5], r: [Math.PI / 2, 0, 0] }).add(ball(8), C.red, { p: [x, 2.4, 96.3], s: 0.28 });
    for (let i = 0; i < 20; i++) gl.add(ball(8), BULBS[i % 5], { p: [-8.7 + i * 0.916, 16.5 - Math.abs(Math.sin(i * 0.7)) * 0.6, 96.5], s: 0.24, k: 2.4 });
    this.signQuad(si, 8, 0, 12.6, 96.7, 15, 0);
    gl.add(ball(24), '#fff6dc', { p: [-34, 62, 165], s: 7, k: 1.5 });
    return done();
  }

  /** `extra` is how far each side has slid out from the three-lane layout. */
  update(dist, extra = 0, lanes = 3) {
    // With an even number of lanes the dashes sit half a tile over.
    for (const t of this.look.road.scroll) { t.vOffset = (dist / this.roadLen) % 1; t.uOffset = lanes % 2 ? 0 : 0.25; }
    const total = LEN * COUNT;
    this.look.chunks.forEach((c, i) => {
      let z = (i * LEN - dist) % total; if (z < 0) z += total;
      c.position.z = z + FIRST;
      for (const h of c.halves) h.position.x = h.side * extra;
    });
  }
}
