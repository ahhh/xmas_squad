/** Thin-instanced mesh with a per-frame push API: begin(), push(...), end(). */
export class Batch {
  constructor(meshes, cap) {
    this.meshes = meshes; this.cap = cap; this.n = 0;
    this.m = new Float32Array(cap * 16); this.c = new Float32Array(cap * 4);
    for (const mesh of meshes) {
      mesh.thinInstanceSetBuffer('matrix', this.m, 16, false);
      mesh.thinInstanceSetBuffer('color', this.c, 4, false);
      if (mesh.material.transparencyMode === 2) mesh.hasVertexAlpha = true;
      mesh.alwaysSelectAsActiveMesh = true; mesh.doNotSyncBoundingInfo = true;
      mesh.thinInstanceCount = 1; mesh.setEnabled(false);
    }
  }
  begin() { this.n = 0; }
  /** a: 12 floats, basis X, Y, Z then translation. */
  push(a, r = 1, g = 1, b = 1, al = 1) {
    if (this.n >= this.cap) return;
    const o = this.n * 16, m = this.m, c = this.n * 4;
    m[o] = a[0]; m[o + 1] = a[1]; m[o + 2] = a[2]; m[o + 3] = 0;
    m[o + 4] = a[3]; m[o + 5] = a[4]; m[o + 6] = a[5]; m[o + 7] = 0;
    m[o + 8] = a[6]; m[o + 9] = a[7]; m[o + 10] = a[8]; m[o + 11] = 0;
    m[o + 12] = a[9]; m[o + 13] = a[10]; m[o + 14] = a[11]; m[o + 15] = 1;
    this.c[c] = r; this.c[c + 1] = g; this.c[c + 2] = b; this.c[c + 3] = al;
    this.n++;
  }
  end() {
    for (const mesh of this.meshes) {
      const on = this.n > 0;
      if (mesh.isEnabled() !== on) mesh.setEnabled(on);
      if (!on) continue;
      mesh.thinInstanceCount = this.n;
      // Upload only the live instances.
      mesh.thinInstancePartialBufferUpdate('matrix', this.n, 0); mesh.thinInstancePartialBufferUpdate('color', this.n, 0);
    }
  }
}

/** out = local transform (pos, XYZ rotation, scale) in parent space. Rotation order matches Geo.add. */
export function place(out, parent, px, py, pz, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const cx = Math.cos(rx), sX = Math.sin(rx), cy = Math.cos(ry), sY = Math.sin(ry), cz = Math.cos(rz), sZ = Math.sin(rz);
  // Images of the unit axes under Rx, Ry, Rz.
  const xx = cy * cz, xy = cy * sZ, xz = -sY;
  const yx = sX * sY * cz - cx * sZ, yy = sX * sY * sZ + cx * cz, yz = sX * cy;
  const zx = cx * sY * cz + sX * sZ, zy = cx * sY * sZ - sX * cz, zz = cx * cy;
  if (!parent) {
    out[0] = xx * sx; out[1] = xy * sx; out[2] = xz * sx; out[3] = yx * sy; out[4] = yy * sy; out[5] = yz * sy;
    out[6] = zx * sz; out[7] = zy * sz; out[8] = zz * sz; out[9] = px; out[10] = py; out[11] = pz;
    return out;
  }
  const p = parent;
  for (let k = 0; k < 3; k++) {
    const a = p[k], b = p[k + 3], c = p[k + 6], t = p[k + 9];
    out[k] = (a * xx + b * xy + c * xz) * sx;
    out[k + 3] = (a * yx + b * yy + c * yz) * sy;
    out[k + 6] = (a * zx + b * zy + c * zz) * sz;
    out[k + 9] = a * px + b * py + c * pz + t;
  }
  return out;
}

const root = new Float32Array(12), body = new Float32Array(12), tmp = new Float32Array(12);
export const REST = { lean: 0, sway: 0, twist: 0, bob: 0, headX: 0, headY: 0, headZ: 0, aL: 0, aR: 0, aLz: 0, aRz: 0, lL: 0, lR: 0, tail: 0, sq: 1 };
const pose = { ...REST };
/** Returns the shared scratch pose, reset to rest. */
export function newPose() { return Object.assign(pose, REST); }

/** One character type: a Batch per part (plus glow bits), drawn for any number of instances. */
export class Crowd {
  constructor(name, model, cap, stage, { cast = true } = {}) {
    this.parts = {};
    this.tinted = new Set(model.tint);
    for (const [k, p] of Object.entries(model.parts)) {
      const meshes = [];
      if (!p.geo.empty) { const m = p.geo.mesh(`${name}.${k}`, stage.scene, stage.toy); meshes.push(m); if (cast) stage.casters.push(m); }
      if (p.glow && !p.glow.empty) meshes.push(p.glow.mesh(`${name}.${k}.glow`, stage.scene, stage.glow));
      this.parts[k] = { batch: new Batch(meshes, cap), pivot: p.pivot };
    }
    this.list = Object.values(this.parts);
  }
  begin() { for (const p of this.list) p.batch.begin(); }
  end() { for (const p of this.list) p.batch.end(); }
  put(k, a, tint, f) {
    const b = this.parts[k];
    if (!b) return;
    if (tint && this.tinted.has(k)) b.batch.push(a, tint[0] * f[0], tint[1] * f[1], tint[2] * f[2]);
    else b.batch.push(a, f[0], f[1], f[2]);
  }
  /** Returns the body matrix so callers can attach gear. */
  push(x, y, z, ry, scale, q, tint, f, rx = 0, rz = 0) {
    const w = 1 / Math.sqrt(q.sq);
    place(root, null, x, y, z, rx, ry, rz, scale * w, scale * q.sq, scale * w);
    const P = this.parts, bp = P.body.pivot;
    place(body, root, bp[0], bp[1] + q.bob, bp[2], q.lean, q.twist, q.sway);
    this.put('body', body, tint, f);
    const sub = (k, a, b, c) => { const v = P[k]; if (v) this.put(k, place(tmp, body, v.pivot[0] - bp[0], v.pivot[1] - bp[1], v.pivot[2] - bp[2], a, b, c), tint, f); };
    sub('head', q.headX, q.headY, q.headZ);
    sub('armL', q.aL, 0, q.aLz); sub('armR', q.aR, 0, q.aRz); sub('tail', 0, q.tail, 0);
    if (P.legL) {
      const l = P.legL.pivot, r = P.legR.pivot;
      this.put('legL', place(tmp, root, l[0], l[1] + q.bob * 0.5, l[2], q.lL), tint, f);
      this.put('legR', place(tmp, root, r[0], r[1] + q.bob * 0.5, r[2], q.lR), tint, f);
    }
    return body;
  }
}
