import { Mesh } from '@babylonjs/core/Meshes/mesh.js';
import { VertexData } from '@babylonjs/core/Meshes/mesh.vertexData.js';

/** sRGB hex to linear floats; `k` > 1 pushes into bloom range for glow parts. */
export function rgb(hex, k = 1) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => { v /= 255; return (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * k; };
  return [f(n >> 16), f((n >> 8) & 255), f(n & 255)];
}

/**
 * Accumulates vertex-coloured primitives into one mesh, so a whole character
 * part is a single draw call. Options: p position, r rotation (XYZ rad), s scale.
 */
export class Geo {
  constructor() { this.pos = []; this.nor = []; this.col = []; this.idx = []; this.uv = null; }

  add(prim, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, k = 1 } = {}) {
    const S = typeof s === 'number' ? [s, s, s] : s;
    const [cx, cy, cz] = r.map(Math.cos), [sx, sy, sz] = r.map(Math.sin);
    const rot = (x, y, z) => { // Rx, then Ry, then Rz
      let a = y * cx - z * sx, b = y * sx + z * cx; y = a; z = b;
      a = x * cy + z * sy; b = -x * sy + z * cy; x = a; z = b;
      return [x * cz - y * sz, x * sz + y * cz, z];
    };
    const base = this.pos.length / 3;
    const c = typeof color === 'string' ? rgb(color, k) : color;
    for (let i = 0; i < prim.pos.length; i += 3) {
      const v = rot(prim.pos[i] * S[0], prim.pos[i + 1] * S[1], prim.pos[i + 2] * S[2]);
      this.pos.push(v[0] + p[0], v[1] + p[1], v[2] + p[2]);
      const n = rot(prim.nor[i] / S[0], prim.nor[i + 1] / S[1], prim.nor[i + 2] / S[2]);
      const l = Math.hypot(...n) || 1;
      this.nor.push(n[0] / l, n[1] / l, n[2] / l);
      const vc = prim.col ? prim.col(i / 3) : c;
      this.col.push(vc[0], vc[1], vc[2], 1);
    }
    for (let i = 0; i < prim.idx.length; i += 3) this.tri(base + prim.idx[i], base + prim.idx[i + 1], base + prim.idx[i + 2]);
    return this;
  }

  /** Merges another Geo, keeping its colours. */
  merge(o, opts) { const c = o.col; return this.add({ pos: o.pos, nor: o.nor, idx: o.idx, col: (i) => [c[i * 4], c[i * 4 + 1], c[i * 4 + 2]] }, [1, 1, 1], opts); }

  /** Orients each triangle to agree with its normals, so primitives needn't track winding. */
  tri(a, b, c) {
    const P = this.pos, N = this.nor;
    const ux = P[b * 3] - P[a * 3], uy = P[b * 3 + 1] - P[a * 3 + 1], uz = P[b * 3 + 2] - P[a * 3 + 2];
    const vx = P[c * 3] - P[a * 3], vy = P[c * 3 + 1] - P[a * 3 + 1], vz = P[c * 3 + 2] - P[a * 3 + 2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-16) return;
    const m = (k) => N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k];
    if (nx * m(0) + ny * m(1) + nz * m(2) < 0) this.idx.push(a, b, c); else this.idx.push(a, c, b);
  }

  /** Soft baked occlusion: darkens verts near y0 so parts seat together. */
  shade(y0, y1, min = 0.72) {
    for (let i = 0; i < this.pos.length / 3; i++) {
      const t = Math.max(0, Math.min(1, (this.pos[i * 3 + 1] - y0) / (y1 - y0)));
      const f = min + (1 - min) * t * t * (3 - 2 * t);
      for (let j = 0; j < 3; j++) this.col[i * 4 + j] *= f;
    }
    return this;
  }

  get empty() { return !this.idx.length; }

  mesh(name, scene, material) {
    const m = new Mesh(name, scene);
    const vd = new VertexData();
    vd.positions = new Float32Array(this.pos); vd.normals = new Float32Array(this.nor);
    vd.colors = new Float32Array(this.col); vd.indices = this.idx;
    if (this.uv) vd.uvs = new Float32Array(this.uv);
    vd.applyToMesh(m);
    m.material = material;
    m.isPickable = false;
    m.hasVertexAlpha = false;
    return m;
  }
}

// ---- primitives ----------------------------------------------------------
let detail = 1;
/** Scales segment counts for everything built afterwards (crowd LOD). */
export function setDetail(d) { detail = d; }
const seg_ = (n, min = 5) => Math.max(Math.min(n, min), Math.round(n * detail));

const cache = new Map();
const memo = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

/** Surface of revolution from [radius, y] points. A repeated point makes a hard edge. */
export function lathe(points, seg = 16, smooth = 0, raw = false) {
  if (!raw) { seg = seg_(seg, 6); if (smooth > 2 && detail < 0.8) smooth = 2; }
  let pts = points;
  if (smooth) {
    pts = [];
    for (let i = 0; i < points.length - 1; i++) {
      const P = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
      for (let j = 0; j < smooth; j++) {
        const t = j / smooth;
        pts.push([0, 1].map((k) => 0.5 * (2 * P[1][k] + (P[2][k] - P[0][k]) * t + (2 * P[0][k] - 5 * P[1][k] + 4 * P[2][k] - P[3][k]) * t * t + (3 * P[1][k] - P[0][k] - 3 * P[2][k] + P[3][k]) * t ** 3)));
      }
    }
    pts.push(points[points.length - 1]);
    pts.forEach((q) => { q[0] = Math.max(0, q[0]); });
  }
  const pos = [], nor = [], idx = [];
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
  pts.forEach((q, i) => {
    const a = same(q, pts[i - 1]) || i === 0 ? q : pts[i - 1];
    const b = same(q, pts[i + 1]) || i === pts.length - 1 ? q : pts[i + 1];
    let nr = b[1] - a[1], ny = -(b[0] - a[0]);
    const l = Math.hypot(nr, ny) || 1; nr /= l; ny /= l;
    if (q[0] < 1e-5) { nr = 0; ny = i === 0 ? -1 : i === pts.length - 1 ? 1 : ny; }
    for (let j = 0; j <= seg; j++) {
      const t = (j / seg) * Math.PI * 2;
      pos.push(Math.cos(t) * q[0], q[1], Math.sin(t) * q[0]);
      nor.push(Math.cos(t) * nr, ny, Math.sin(t) * nr);
    }
  });
  for (let i = 0; i < pts.length - 1; i++) {
    if (same(pts[i], pts[i + 1])) continue;
    for (let j = 0; j < seg; j++) {
      const a = i * (seg + 1) + j, b = a + seg + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return { pos, nor, idx };
}

export const ball = (sg = 14, seg = seg_(sg, 6)) => memo(`ball${seg}`, () => {
  const n = Math.max(6, Math.round(seg * 0.7)), pts = [];
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI; pts.push([i === 0 || i === n ? 0 : Math.sin(a), -Math.cos(a)]); }
  return lathe(pts, seg, 0, true);
});

/** Capsule along Y, centred, total height h. */
export const capsule = (r, h, sg = 10, seg = seg_(sg, 6)) => memo(`cap${r},${h},${seg}`, () => {
  const pts = [], c = h / 2 - r, n = detail < 0.8 ? 3 : 4;
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push([i ? Math.sin(a) * r : 0, -c - Math.cos(a) * r]); }
  for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push([i === n ? 0 : Math.cos(a) * r, c + Math.sin(a) * r]); }
  return lathe(pts, seg, 0, true);
});

/** Cylinder or cone along Y, centred, with a small bevel. */
export const cyl = (r0, r1, h, seg = 14, bevel = 0.02) => memo(`cyl${r0},${r1},${h},${seg},${bevel}`, () => {
  const b0 = Math.min(bevel, r0 * 0.5), b1 = Math.min(bevel, r1 * 0.5), y = h / 2;
  const pts = [[0, -y]];
  if (r0 > 0) pts.push([r0 - b0, -y], [r0 - b0, -y], [r0, -y + b0], [r0, -y + b0]);
  if (r1 > 0) pts.push([r1, y - b1], [r1, y - b1], [r1 - b1, y], [r1 - b1, y]);
  pts.push([0, y]);
  return lathe(pts, seg);
});

export const torus = (R, r, sg = 18, sd = 8, seg = seg_(sg, 8), sides = seg_(sd, 5)) => memo(`tor${R},${r},${seg},${sides}`, () => {
  const pos = [], nor = [], idx = [];
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) {
    const a = (i / seg) * Math.PI * 2, b = (j / sides) * Math.PI * 2;
    pos.push(Math.cos(a) * (R + Math.cos(b) * r), Math.sin(b) * r, Math.sin(a) * (R + Math.cos(b) * r));
    nor.push(Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b));
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < sides; j++) {
    const a = i * (sides + 1) + j, b = a + sides + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return { pos, nor, idx };
});

/** Box with rounded edges and smooth normals. */
export const rbox = (w, h, d, r = 0.05, kk = 2, k = detail < 0.8 && Math.max(w, h, d) < 0.45 ? 1 : kk) => memo(`rb${w},${h},${d},${r},${k}`, () => {
  const H = [w / 2, h / 2, d / 2];
  r = Math.min(r, ...H);
  const steps = k === 1 ? [0, 1] : [0, 0.414, 1];
  const line = (e) => { const i = e - r; return [...steps.map((s) => -(i + s * r)).reverse(), ...steps.map((s) => i + s * r)]; };
  const pos = [], nor = [], idx = [];
  for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, U = line(H[u]), V = line(H[v]), base = pos.length / 3;
    for (const a of U) for (const b of V) {
      const q = []; q[ax] = sg * H[ax]; q[u] = a; q[v] = b;
      const inn = q.map((c, i) => Math.max(-(H[i] - r), Math.min(H[i] - r, c)));
      const n = q.map((c, i) => c - inn[i]);
      const l = Math.hypot(...n) || 1;
      for (let i = 0; i < 3; i++) { nor.push(n[i] / l); pos.push(inn[i] + (n[i] / l) * r); }
    }
    const nv = V.length;
    for (let i = 0; i < U.length - 1; i++) for (let j = 0; j < nv - 1; j++) {
      const a = base + i * nv + j, b = a + nv;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  return { pos, nor, idx };
});

/** Tapered tube through points with per-point radii. `stripes` alternates two colours along it. */
export function tube(path, radii, seg = 10, { smooth = 4, stripes = null } = {}) {
  seg = seg_(seg, 5);
  if (detail < 0.8 && smooth > 2) smooth = Math.ceil(smooth * 0.6);
  const at = (i) => path[Math.max(0, Math.min(path.length - 1, i))];
  const rad = (i) => (typeof radii === 'number' ? radii : radii[Math.max(0, Math.min(radii.length - 1, i))]);
  const pts = [], rs = [];
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < smooth; j++) {
    const t = j / smooth, P = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    pts.push([0, 1, 2].map((k) => 0.5 * (2 * P[1][k] + (P[2][k] - P[0][k]) * t + (2 * P[0][k] - 5 * P[1][k] + 4 * P[2][k] - P[3][k]) * t * t + (3 * P[1][k] - P[0][k] - 3 * P[2][k] + P[3][k]) * t ** 3)));
    rs.push(rad(i) + (rad(i + 1) - rad(i)) * t);
  }
  pts.push(path[path.length - 1]); rs.push(rad(path.length - 1));
  const pos = [], nor = [], idx = [], n = pts.length;
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
  let ref = null;
  const ring = (c, r, T, tilt, U, V) => {
    for (let j = 0; j <= seg; j++) {
      const a = (j / seg) * Math.PI * 2, d = [0, 1, 2].map((k) => Math.cos(a) * U[k] + Math.sin(a) * V[k]);
      for (let k = 0; k < 3; k++) { pos.push(c[k] + d[k] * r); nor.push(d[k] * (1 - Math.abs(tilt)) + T[k] * tilt); }
    }
  };
  for (let i = 0; i < n; i++) {
    const T = norm([0, 1, 2].map((k) => pts[Math.min(n - 1, i + 1)][k] - pts[Math.max(0, i - 1)][k]));
    if (!ref) ref = Math.abs(T[0]) < 0.8 ? [1, 0, 0] : [0, 0, 1];
    const V = norm(cross(T, ref)), U = norm(cross(V, T));
    ref = U;
    if (i === 0) ring(pts[0], 0, T, -1, U, V), ring(pts[0], rs[0], T, -0.7, U, V);
    ring(pts[i], rs[i], T, 0, U, V);
    if (i === n - 1) ring(pts[i], rs[i], T, 0.7, U, V), ring(pts[i], 0, T, 1, U, V);
  }
  const rings = pos.length / 3 / (seg + 1);
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const out = { pos, nor, idx };
  if (stripes) {
    const [c1, c2, turns] = [rgb(stripes[0]), rgb(stripes[1]), stripes[2]];
    // Diagonal candy-cane spiral.
    out.col = (i) => { const rr = Math.floor(i / (seg + 1)), jj = i % (seg + 1); return ((rr / rings) * turns + jj / seg) % 1 < 0.5 ? c1 : c2; };
  }
  return out;
}

/** Straight candy-cane striped rod along Y with crisp bands. */
export function stripedRod(r, h, bands, c1, c2, seg = 10) {
  const pts = [], cols = [];
  for (let i = 0; i < bands; i++) {
    const y0 = -h / 2 + (h * i) / bands, y1 = y0 + h / bands, c = rgb(i % 2 ? c1 : c2);
    pts.push([r, y0], [r, y1], [r, y1]); cols.push(c, c, c);
  }
  pts.unshift([0, -h / 2], [r, -h / 2], [r, -h / 2]); cols.unshift(cols[0], cols[0], cols[0]);
  pts.push([0, h / 2]); cols.push(cols[cols.length - 1]);
  seg = seg_(seg, 6);
  const out = lathe(pts, seg, 0, true);
  // Each band owns its two rings, so colours never blend across the edge.
  out.col = (i) => cols[Math.min(cols.length - 1, Math.floor(i / (seg + 1)))];
  return out;
}
