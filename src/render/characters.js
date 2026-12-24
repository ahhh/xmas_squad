import { Geo, ball, capsule, cyl, torus, rbox, lathe, tube, stripedRod, rgb } from './kit.js';

/*
 * Every character is a set of parts, each a merged mesh with a pivot:
 *   { parts: { body, head, armL, armR, legL, legR }, tint: [part names] }
 * Characters face +Z and stand on y=0. "tint" parts use white where the
 * per-instance coat colour should show.
 */
export const C = {
  red: '#d3122f', deep: '#8f0b22', green: '#12834b', pine: '#0b5136', white: '#fbfaf6', gold: '#ffb81c', black: '#17171c',
  skin: '#f6bd94', skin2: '#c98258', skin3: '#8a5434', brown: '#6b3d22', denim: '#2f4f86', steel: '#aab6c4', cream: '#fff1d6',
  blue: '#1d7be0', pink: '#ff5d9e', purple: '#7d3fc8', orange: '#ff7b1f', mint: '#5fe0b4', card: '#c9975b', tape: '#ead4a4',
};

export const part = (pivot, build, glow) => { const g = new Geo(); build(g); let gl = null; if (glow) { gl = new Geo(); glow(gl); } return { pivot, geo: g, glow: gl }; };

export function face(g, { y, z, r = 0.035, gap = 0.09, brow = null, browTilt = 0, blush = null, nose = C.skin, noseR = 0.04, noseY = -0.05 }) {
  for (const s of [-1, 1]) {
    g.add(ball(10), C.black, { p: [s * gap, y, z], s: [r, r * 1.35, r * 0.6] });
    g.add(ball(6), C.white, { p: [s * gap + r * 0.3, y + r * 0.5, z + r * 0.5], s: r * 0.3 });
    if (brow) g.add(capsule(0.018, 0.1, 6), brow, { p: [s * gap, y + r * 2.4, z + 0.005], r: [0, 0, Math.PI / 2 + s * browTilt] });
    if (blush) g.add(ball(8), blush, { p: [s * gap * 1.7, y - r * 1.9, z - 0.035], s: [r, r * 0.7, r * 0.4] });
  }
  if (nose) g.add(ball(10), nose, { p: [0, y + noseY, z + 0.02], s: noseR });
}

export const arm = (len, r, sleeve, hand, extra, cuff) => (g) => {
  g.add(capsule(r, len, 10), sleeve, { p: [0, -len / 2 + r, 0] });
  if (cuff) g.add(torus(r * 0.95, r * 0.42, 12, 6), cuff, { p: [0, -len + r * 1.7, 0] });
  g.add(ball(10), hand, { p: [0, -len + r * 0.5, 0], s: r * 1.18 });
  g.shade(-len, 0, 0.85);
  extra?.(g);
};
export const leg = (len, r, cloth, shoe, extra) => (g) => {
  g.add(capsule(r, len, 10), cloth, { p: [0, -len / 2 + r * 0.4, 0] });
  g.add(rbox(r * 2.3, r * 1.5, r * 3.5, r * 0.7), shoe, { p: [0, -len + r * 0.75, r * 0.6] });
  extra?.(g);
};
export const limbs = (hipX, hipY, shX, shY, legFn, armFnL, armFnR = armFnL) => ({
  legL: part([-hipX, hipY, 0], legFn), legR: part([hipX, hipY, 0], legFn),
  armL: part([-shX, shY, 0], armFnL), armR: part([shX, shY, 0], armFnR),
});

export function clausHat(g, y, r, color = C.red, trim = C.white, droop = 1) {
  g.add(tube([[0, y, 0], [0, y + r * 0.75, -r * 0.1], [r * 0.3 * droop, y + r * 1.35, -r * 0.5], [r * 0.75 * droop, y + r * 1.3, -r * 1.05]], [r * 0.98, r * 0.78, r * 0.42, r * 0.14], 14), color);
  g.add(torus(r * 0.96, r * 0.24, 20, 8), trim, { p: [0, y + r * 0.04, 0] });
  g.add(ball(12), trim, { p: [r * 0.8 * droop, y + r * 1.24, -r * 1.12], s: r * 0.3 });
}

export function gift(g, w, h, d, paper, ribbon, p = [0, 0, 0], r = [0, 0, 0]) {
  const sub = new Geo();
  sub.add(rbox(w, h, d, 0.03 + w * 0.04), paper);
  sub.add(rbox(w * 1.02, h * 1.02, d * 0.2, 0.01, 1), ribbon).add(rbox(w * 0.2, h * 1.02, d * 1.02, 0.01, 1), ribbon);
  for (const s of [-1, 1]) sub.add(torus(w * 0.13, w * 0.045, 12, 6), ribbon, { p: [s * w * 0.13, h * 0.58, 0], r: [Math.PI / 2, 0, s * 0.5] });
  sub.add(ball(8), ribbon, { p: [0, h * 0.54, 0], s: w * 0.07 });
  const cols = sub.col;
  g.add({ pos: sub.pos, nor: sub.nor, idx: sub.idx, col: (i) => cols.slice(i * 4, i * 4 + 3) }, null_, { p, r });
}
const null_ = [1, 1, 1];

export function bag(g, w, h, d, color, handle, p, label = C.white) {
  g.add(rbox(w, h, d, 0.02, 1), color, { p });
  g.add(rbox(w * 0.55, h * 0.3, d * 1.04, 0.01, 1), label, { p });
  g.add(torus(w * 0.22, 0.012, 12, 5), handle, { p: [p[0], p[1] + h * 0.55, p[2]], r: [Math.PI / 2, 0, 0], s: [1, 1, 1.5] });
}

// ---- crew ----------------------------------------------------------------
export function elf({ suit = C.green, trim = C.red, skin = C.skin, shoe = C.pine } = {}) {
  const stocking = (g) => {
    g.add(stripedRod(0.052, 0.2, 5, C.red, C.white, 10), null_, { p: [0, -0.1, 0] });
    g.add(tube([[0, -0.21, -0.05], [0, -0.215, 0.06], [0, -0.2, 0.15], [0, -0.13, 0.19], [0, -0.1, 0.155]], [0.06, 0.065, 0.045, 0.025, 0.018], 8, { smooth: 3 }), shoe);
    g.add(ball(8), C.gold, { p: [0, -0.095, 0.15], s: 0.026 });
  };
  return {
    tint: [], parts: {
      body: part([0, 0.24, 0], (g) => {
        g.add(lathe([[0, -0.03], [0.2, -0.04], [0.215, 0], [0.175, 0.12], [0.13, 0.25], [0.1, 0.32], [0, 0.34]], 16, 3), suit);
        g.add(torus(0.205, 0.028, 18, 6), C.white, { p: [0, -0.02, 0] });
        g.add(cyl(0.183, 0.17, 0.055, 16), C.black, { p: [0, 0.1, 0] });
        g.add(rbox(0.08, 0.07, 0.03, 0.012, 1), C.gold, { p: [0, 0.1, 0.172] });
        for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.add(cyl(0, 0.055, 0.12, 6, 0), trim, { p: [Math.sin(a) * 0.115, 0.25, Math.cos(a) * 0.115], r: [-Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55] }); }
        g.shade(-0.06, 0.12, 0.7);
      }),
      head: part([0, 0.56, 0], (g) => {
        g.add(ball(18), skin, { p: [0, 0.17, 0], s: [0.2, 0.19, 0.19] });
        for (const s of [-1, 1]) g.add(tube([[s * 0.17, 0.16, 0], [s * 0.27, 0.2, -0.02], [s * 0.35, 0.28, -0.04]], [0.055, 0.045, 0.008], 8, { smooth: 2 }), skin);
        face(g, { y: 0.17, z: 0.178, r: 0.03, gap: 0.075, blush: '#ef8a7a', nose: skin, noseR: 0.03, brow: C.brown });
        g.add(tube([[-0.05, 0.085, 0.172], [0, 0.07, 0.18], [0.05, 0.085, 0.172]], 0.009, 5, { smooth: 2 }), C.deep);
        g.add(tube([[0, 0.24, -0.01], [0, 0.42, -0.04], [0, 0.56, -0.13], [0, 0.6, -0.27]], [0.198, 0.13, 0.07, 0.02], 14), suit);
        g.add(torus(0.192, 0.042, 20, 8), trim, { p: [0, 0.255, -0.01], r: [-0.08, 0, 0] });
        g.add(ball(10), C.gold, { p: [0, 0.595, -0.29], s: 0.042 });
      }),
      ...limbs(0.075, 0.25, 0.15, 0.5, stocking, arm(0.25, 0.05, suit, trim, null, C.white)),
    },
  };
}

/** Santa and Mrs. Claus share a silhouette but not a wardrobe. */
export function santa() {
  return {
    tint: [], parts: {
      body: part([0, 0.36, 0], (g) => {
        g.add(lathe([[0, -0.08], [0.36, -0.1], [0.42, 0], [0.43, 0.14], [0.37, 0.36], [0.27, 0.54], [0.15, 0.62], [0, 0.63]], 22, 3), C.red);
        g.add(torus(0.385, 0.062, 24, 8), C.white, { p: [0, -0.08, 0] });
        g.add(cyl(0.442, 0.436, 0.1, 22), C.black, { p: [0, 0.14, 0] });
        g.add(rbox(0.19, 0.16, 0.05, 0.03), C.gold, { p: [0, 0.14, 0.435] }).add(rbox(0.1, 0.075, 0.05, 0.015, 1), C.black, { p: [0, 0.14, 0.446] });
        g.add(tube([[0, 0.19, 0.44], [0, 0.36, 0.375], [0, 0.54, 0.26]], 0.042, 8), C.white);
        // The sack, seen most of the time, gets real shape: a slump, a cinched neck and gifts peeking out.
        g.add(lathe([[0, -0.32], [0.24, -0.3], [0.36, -0.08], [0.32, 0.16], [0.17, 0.33], [0.13, 0.37], [0.2, 0.46], [0.17, 0.47], [0, 0.42]], 18, 3), '#9a5a2c', { p: [0.06, 0.3, -0.46], r: [0.14, 0, -0.1] });
        g.add(torus(0.14, 0.03, 14, 6), C.gold, { p: [0.095, 0.655, -0.41], r: [0.14, 0, -0.1] });
        gift(g, 0.18, 0.18, 0.18, C.blue, C.white, [0.05, 0.8, -0.44], [0.3, 0.4, 0.2]);
        g.add(tube([[0.2, 0.7, -0.4], [0.22, 0.95, -0.42], [0.29, 1.02, -0.42], [0.34, 0.95, -0.42]], 0.03, 8, { smooth: 5, stripes: [C.red, C.white, 5] }), null_);
        g.shade(-0.16, 0.12, 0.68);
      }),
      head: part([0, 0.95, 0], (g) => {
        g.add(ball(20), C.skin, { p: [0, 0.2, 0], s: [0.245, 0.235, 0.23] });
        face(g, { y: 0.23, z: 0.21, r: 0.03, gap: 0.085, brow: C.white, blush: '#ec7a70', nose: '#ee9079', noseR: 0.05, noseY: -0.055 });
        // Layered beard locks.
        g.add(lathe([[0, -0.2], [0.1, -0.16], [0.2, 0], [0.235, 0.14], [0.2, 0.2], [0, 0.2]], 16, 3), C.white, { p: [0, 0.06, 0.07], s: [1, 1, 0.75], r: [-0.12, 0, 0] });
        for (const [x, y, z, r] of [[-0.12, 0.02, 0.2, 0.08], [0.12, 0.02, 0.2, 0.08], [0, -0.04, 0.23, 0.095], [-0.07, -0.13, 0.19, 0.07], [0.07, -0.13, 0.19, 0.07], [0, -0.2, 0.15, 0.06], [-0.2, 0.1, 0.1, 0.075], [0.2, 0.1, 0.1, 0.075]]) g.add(ball(10), C.white, { p: [x, y, z], s: r });
        for (const s of [-1, 1]) g.add(tube([[0, 0.125, 0.245], [s * 0.08, 0.115, 0.25], [s * 0.16, 0.14, 0.19]], [0.045, 0.045, 0.012], 8, { smooth: 3 }), C.white);
        g.add(ball(14), C.white, { p: [0, 0.16, -0.08], s: [0.235, 0.17, 0.18] });
        clausHat(g, 0.31, 0.225);
      }),
      ...limbs(0.17, 0.36, 0.34, 0.85, (g) => {
        g.add(capsule(0.12, 0.3, 12), C.red, { p: [0, -0.06, 0] });
        g.add(cyl(0.125, 0.13, 0.18, 14), C.black, { p: [0, -0.21, 0] }).add(rbox(0.25, 0.14, 0.38, 0.065), C.black, { p: [0, -0.29, 0.06] });
        g.add(torus(0.125, 0.035, 16, 6), C.white, { p: [0, -0.11, 0] });
      }, arm(0.46, 0.1, C.red, C.pine, null, C.white)),
    },
  };
}

export function mrsClaus() {
  const s = santa(); // reuse limbs
  return {
    tint: [], parts: {
      ...s.parts,
      body: part([0, 0.36, 0], (g) => {
        g.add(lathe([[0, -0.24], [0.42, -0.26], [0.44, -0.2], [0.33, 0.1], [0.25, 0.28], [0.27, 0.42], [0.2, 0.56], [0, 0.6]], 22, 3), C.red);
        g.add(torus(0.42, 0.055, 24, 8), C.white, { p: [0, -0.22, 0] });
        g.add(lathe([[0.31, -0.18], [0.27, 0.1], [0.24, 0.26]], 22, 2), C.cream, { s: [1, 1, 1.18] });
        g.add(torus(0.25, 0.03, 20, 6), C.green, { p: [0, 0.27, 0] });
        for (const x of [-1, 1]) g.add(torus(0.09, 0.03, 12, 6), C.green, { p: [x * 0.09, 0.28, -0.27], r: [Math.PI / 2, 0, x * 0.5] });
        g.add(torus(0.2, 0.055, 18, 8), C.white, { p: [0, 0.54, 0] });
        g.shade(-0.28, 0.05, 0.72);
      }),
      head: part([0, 0.95, 0], (g) => {
        g.add(ball(20), C.skin, { p: [0, 0.2, 0], s: [0.235, 0.23, 0.22] });
        face(g, { y: 0.21, z: 0.2, r: 0.03, gap: 0.085, brow: C.white, blush: '#ef7f7f', noseR: 0.035 });
        for (const x of [-1, 1]) g.add(torus(0.062, 0.01, 16, 6), C.gold, { p: [x * 0.085, 0.21, 0.225], r: [Math.PI / 2, 0, 0] });
        g.add(tube([[-0.06, 0.11, 0.2], [0, 0.09, 0.212], [0.06, 0.11, 0.2]], 0.011, 5, { smooth: 2 }), C.deep);
        g.add(ball(18), C.white, { p: [0, 0.27, -0.05], s: [0.255, 0.23, 0.225] });
        g.add(ball(14), C.white, { p: [0, 0.53, -0.08], s: [0.13, 0.12, 0.13] });
        g.add(torus(0.1, 0.03, 14, 6), C.red, { p: [0, 0.45, -0.07] });
      }),
    },
  };
}

// Flannel: crisp woven squares, each its own patch so colours don't bleed into each other.
const PLAID = { sett: [[0.42, 1], [0.24, 0], [0.09, 2], [0.25, 0]], mix: [['#6f7a3e', '#3f4f4a', '#b9b488'], ['#3f4f4a', '#22315f', '#8b94a0'], ['#b9b488', '#8b94a0', '#e6e0c4']] };
/** Woven tube through [radius, y] points, `around` repeats of the pattern about it and `up` along it. */
function plaid(g, pts, around, up, at = [0, 0, 0]) {
  const cuts = (n) => { const o = []; let t = 0; for (let i = 0; i < n; i++) for (const [w, k] of PLAID.sett) { o.push([t / n, (t + w) / n, k]); t += w; } return o; };
  const rad = (v) => { const f = Math.min(0.9999, Math.max(0, v)) * (pts.length - 1), i = Math.floor(f), k = f - i; return [0, 1].map((j) => pts[i][j] + (pts[i + 1][j] - pts[i][j]) * k); };
  for (const [v0, v1, kv] of cuts(up)) for (const [u0, u1, ku] of cuts(around)) {
    const c = rgb(PLAID.mix[ku][kv]), n = Math.max(1, Math.round((u1 - u0) * 26)), base = g.pos.length / 3;
    for (let i = 0; i <= n; i++) for (const v of [v0, v1]) {
      const a = (u0 + ((u1 - u0) * i) / n) * 6.2832, [r, y] = rad(v), [r2, y2] = rad(v + 0.05), sl = (r - r2) / (Math.abs(y2 - y) || 1), l = Math.hypot(1, sl) || 1;
      g.pos.push(at[0] + Math.sin(a) * r, at[1] + y, at[2] + Math.cos(a) * r); g.nor.push(Math.sin(a) / l, (Math.sign(y2 - y) || 1) * sl / l, Math.cos(a) / l); g.col.push(...c, 1);
    }
    for (let i = 0; i < n; i++) { const q = base + i * 2; g.tri(q, q + 1, q + 2); g.tri(q + 1, q + 3, q + 2); }
  }
}

/** Silver Bryce: rust beanie, moustache and beard, green and navy flannel over a grey tee. */
export function bryce() {
  const SKIN = '#f0b18f', BEARD = '#86502c', HAIR = '#5f3920', KNIT = '#b0661f', RIB = '#8d4d14', TEE = '#4b4f58', LINING = '#a79c62', JEAN = '#343a4a';
  return {
    tint: [], parts: {
      body: part([0, 0.38, 0], (g) => {
        plaid(g, [[0.265, -0.1], [0.272, 0.03], [0.27, 0.2], [0.262, 0.34], [0.215, 0.46], [0.12, 0.535]], 3, 2);
        g.add(torus(0.262, 0.022, 24, 6), '#22315f', { p: [0, -0.1, 0] }).add(cyl(0.25, 0.25, 0.05, 18), JEAN, { p: [0, -0.11, 0] });
        // Open collar: tee underneath, fleece lining turned out.
        g.add(ball(14), TEE, { p: [0, 0.43, 0.09], s: [0.12, 0.14, 0.14] });
        for (const k of [-1, 1]) g.add(tube([[k * 0.03, 0.27, 0.27], [k * 0.105, 0.42, 0.225], [k * 0.15, 0.54, 0.08], [k * 0.08, 0.575, -0.1], [0, 0.58, -0.13]], [0.014, 0.042, 0.05, 0.048, 0.046], 8), LINING);
        // Button band and chest pockets.
        g.add(tube([[0, 0.27, 0.285], [0, 0.1, 0.287], [0, -0.09, 0.28]], 0.016, 6), '#22315f');
        for (const y of [0.2, 0.08, -0.04]) g.add(cyl(0.021, 0.021, 0.016, 10), C.white, { p: [0, y, 0.302], r: [Math.PI / 2, 0, 0] });
        for (const k of [-1, 1]) g.add(rbox(0.12, 0.045, 0.025, 0.01, 1), '#3f4f4a', { p: [k * 0.13, 0.27, 0.235], r: [0, k * 0.5, 0] }).add(ball(6), C.white, { p: [k * 0.137, 0.265, 0.252], s: 0.014 });
        // The silver: a star across the back, where players see it.
        for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.add(cyl(0.05, 0, 0.14, 5, 0), '#dfe6f0', { p: [Math.sin(a) * 0.075, 0.24 + Math.cos(a) * 0.075, -0.28], r: [0, 0, -a], s: [1, 1, 0.6] }); }
        g.shade(-0.14, 0.06, 0.78);
      }),
      head: part([0, 0.94, 0], (g) => {
        g.add(ball(20), SKIN, { p: [0, 0.2, 0], s: [0.208, 0.23, 0.2] }).add(cyl(0.085, 0.095, 0.12, 12), SKIN, { p: [0, 0, 0] });
        for (const k of [-1, 1]) {
          g.add(ball(10), SKIN, { p: [k * 0.206, 0.17, 0], s: [0.032, 0.052, 0.042] });
          g.add(ball(10), C.white, { p: [k * 0.076, 0.228, 0.172], s: [0.041, 0.034, 0.024] }).add(ball(8), '#5d8aa8', { p: [k * 0.074, 0.227, 0.189], s: [0.025, 0.027, 0.014] }).add(ball(6), C.black, { p: [k * 0.073, 0.227, 0.2], s: [0.013, 0.014, 0.007] }).add(ball(5), C.white, { p: [k * 0.073 + 0.009, 0.237, 0.205], s: 0.006 });
          g.add(capsule(0.016, 0.1, 7), HAIR, { p: [k * 0.08, 0.283, 0.184], r: [0, 0, Math.PI / 2 - k * 0.07] });
          // Beard along the jaw, moustache sweeping into it.
          g.add(tube([[k * 0.196, 0.17, 0.04], [k * 0.178, 0.07, 0.085], [k * 0.1, -0.005, 0.145], [0, -0.03, 0.165]], [0.02, 0.043, 0.06, 0.068], 9), BEARD);
          g.add(tube([[0, 0.134, 0.208], [k * 0.055, 0.13, 0.203], [k * 0.108, 0.098, 0.17], [k * 0.118, 0.035, 0.145]], [0.024, 0.03, 0.028, 0.026], 8), BEARD);
        }
        g.add(ball(12), BEARD, { p: [0, 0.005, 0.155], s: [0.088, 0.062, 0.058] }).add(tube([[-0.066, 0.1, 0.194], [-0.035, 0.074, 0.209], [0, 0.066, 0.215], [0.035, 0.074, 0.209], [0.066, 0.1, 0.194]], [0.006, 0.014, 0.016, 0.014, 0.006], 7), '#b4584c');
        g.add(tube([[0, 0.225, 0.185], [0, 0.18, 0.222], [0, 0.163, 0.225]], [0.018, 0.028, 0.032], 8), '#eda284');
        // Tuft of hair escaping the beanie, and the back of the neck.
        g.add(tube([[-0.02, 0.35, 0.16], [0.05, 0.325, 0.196], [0.12, 0.3, 0.176]], [0.03, 0.028, 0.008], 7), HAIR).add(tube([[0.03, 0.35, 0.16], [0.1, 0.33, 0.176], [0.16, 0.285, 0.13]], [0.028, 0.024, 0.008], 7), HAIR).add(ball(12), HAIR, { p: [0, 0.14, -0.085], s: [0.165, 0.13, 0.13] });
        // Ribbed beanie: folded cuff, slouching crown.
        g.add(lathe([[0.226, 0], [0.232, 0.08], [0.2, 0.19], [0.115, 0.265], [0, 0.285]], 22, 3), KNIT, { p: [0, 0.31, -0.022], r: [-0.2, 0, 0] });
        g.add(lathe([[0.2, -0.05], [0.24, -0.052], [0.25, 0], [0.244, 0.055], [0.2, 0.06]], 26, 2), KNIT, { p: [0, 0.32, -0.012], r: [-0.2, 0, 0] });
        const ribs = new Geo();
        for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.2832; ribs.add(capsule(0.008, 0.1, 5), RIB, { p: [Math.sin(a) * 0.247, 0.002, Math.cos(a) * 0.247] }); }
        for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.2832, d = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r]; ribs.add(tube([d(0.233, 0.07), d(0.205, 0.175), d(0.12, 0.255), d(0.02, 0.278)], 0.007, 4, { smooth: 2 }), RIB); }
        g.merge(ribs, { p: [0, 0.316, -0.016], r: [-0.2, 0, 0] });
      }),
      ...limbs(0.115, 0.4, 0.285, 0.85, leg(0.4, 0.09, JEAN, '#6b4527'), (g) => {
        g.add(ball(12), '#3f4f4a', { p: [0, -0.012, 0], s: [0.094, 0.085, 0.094] });
        plaid(g, [[0.09, 0.012], [0.094, -0.08], [0.088, -0.2], [0.082, -0.31]], 2, 2);
        g.add(torus(0.074, 0.02, 14, 6), LINING, { p: [0, -0.315, 0] }).add(ball(12), SKIN, { p: [0, -0.375, 0], s: [0.07, 0.078, 0.07] });
      }),
    },
  };
}

// ---- Yampa Dog -----------------------------------------------------------
const FUR = '#bd5c1c', FUR_L = '#dc8a3c', FUR_D = '#9c4516', STRAP = '#1b1c22', PACK = '#3f7a35', PACK_D = '#28552a';
const lock = (g, pts, r, c = FUR_L) => g.add(tube(pts, pts.length > 3 ? [r * 0.6, r, r * 0.75, 0.006] : [r * 0.6, r, 0.006], 9, { smooth: 4 }), c);
function dogHead(g) {
  g.add(ball(20), FUR, { p: [0, 0.1, 0], s: [0.195, 0.19, 0.2] }).add(ball(14), FUR, { p: [0, 0.2, -0.02], s: [0.12, 0.09, 0.13] });
  // Muzzle, paler round the lips.
  g.add(tube([[0, 0.075, 0.1], [0, 0.06, 0.22], [0, 0.045, 0.32]], [0.125, 0.1, 0.075], 12), FUR_L).add(tube([[0, 0.12, 0.1], [0, 0.1, 0.22], [0, 0.082, 0.325]], [0.085, 0.066, 0.05], 10), FUR);
  for (const k of [-1, 1]) {
    g.add(ball(10), FUR_L, { p: [k * 0.045, 0.02, 0.275], s: [0.058, 0.05, 0.07] });
    g.add(ball(12), '#1d100b', { p: [k * 0.09, 0.145, 0.162], s: [0.036, 0.038, 0.024] }).add(ball(6), C.white, { p: [k * 0.09 + 0.01, 0.158, 0.183], s: 0.0105 });
    g.add(ball(8), FUR_L, { p: [k * 0.078, 0.205, 0.148], s: [0.036, 0.018, 0.024], r: [0, 0, -k * 0.35] });
    // Ears: set high, long and feathered.
    g.add(tube([[k * 0.13, 0.225, -0.01], [k * 0.215, 0.175, 0.0], [k * 0.238, 0.03, 0.02], [k * 0.225, -0.09, 0.03]], [0.05, 0.08, 0.088, 0.04], 12), FUR_D);
    for (const [z, y, r] of [[-0.05, -0.12, 0.034], [0.0, -0.17, 0.04], [0.055, -0.15, 0.036], [0.095, -0.09, 0.028]]) lock(g, [[k * 0.235, 0.06, z * 0.8 + 0.01], [k * 0.252, -0.03, z + 0.01], [k * 0.262, y, z + 0.015]], r, z > 0.05 ? FUR : FUR_D);
  }
  g.add(ball(12), '#4a2a27', { p: [0, 0.088, 0.362], s: [0.05, 0.038, 0.032] }).add(ball(6), '#a98580', { p: [0.012, 0.106, 0.382], s: [0.014, 0.007, 0.006] });
  // Open grin: dropped jaw, dark mouth, tongue out.
  g.add(tube([[0, -0.02, 0.1], [0, -0.055, 0.2], [0, -0.075, 0.27]], [0.085, 0.066, 0.045], 10), FUR_L).add(ball(12), '#4a1717', { p: [0, -0.022, 0.225], s: [0.066, 0.04, 0.085] });
  g.add(tube([[0, -0.03, 0.2], [0, -0.032, 0.29], [0, -0.075, 0.325], [0, -0.125, 0.318]], [0.036, 0.042, 0.042, 0.03], 9), '#f27f8b');
  for (const k of [-1, 1]) g.add(tube([[k * 0.05, -0.012, 0.29], [k * 0.095, 0.012, 0.2], [k * 0.128, 0.055, 0.13]], [0.011, 0.012, 0.005], 6), '#4a1717');
  for (const x of [-0.05, 0, 0.05]) lock(g, [[x, 0.26, 0.05], [x * 1.4, 0.295, -0.03], [x * 1.6, 0.27, -0.13]], 0.026, FUR);
}
const bigHead = (g) => { const h = new Geo(); dogHead(h); g.merge(h, { s: 1.16 }); };
const paw = (g, y, z) => { g.add(ball(12), FUR_L, { p: [0, y, z], s: [0.07, 0.045, 0.092] }); for (const x of [-0.034, 0, 0.034]) g.add(ball(7), FUR_L, { p: [x, y - 0.004, z + 0.07], s: [0.024, 0.028, 0.03] }); };
const plume = (g, pts) => { g.add(tube(pts, [0.045, 0.085, 0.1, 0.075, 0.01], 10), FUR); const [, a, b, c, d] = pts; for (const x of [-0.045, 0.045]) lock(g, [[a[0] + x, a[1] - 0.04, a[2]], [b[0] + x * 1.6, b[1] - 0.07, b[2]], [c[0] + x * 1.3, c[1] - 0.05, c[2]], d], 0.055); };
const tag = (g, p) => g.add(torus(0.02, 0.006, 10, 5), '#cfd6e0', { p: [p[0], p[1] + 0.045, p[2]], r: [Math.PI / 2, 0, 0] }).add(cyl(0.034, 0.034, 0.012, 14), '#dfe6f0', { p, r: [Math.PI / 2 - 0.2, 0, 0] });

/** Yampa at a gallop: arms are the front legs. The launcher rides on the harness. */
export function yampa() {
  const hip = (g) => {
    g.add(ball(14), FUR, { p: [0, -0.04, 0.0], s: [0.095, 0.17, 0.15] }).add(tube([[0, -0.12, 0.03], [0, -0.24, -0.06], [0, -0.38, -0.03]], [0.08, 0.052, 0.045], 9), FUR);
    lock(g, [[0, -0.02, -0.12], [0, -0.14, -0.17], [0, -0.25, -0.13]], 0.05); paw(g, -0.415, 0.02);
  };
  const front = (g) => { g.add(tube([[0, 0.04, 0], [0, -0.14, 0.01], [0, -0.4, 0]], [0.09, 0.064, 0.05], 10), FUR); lock(g, [[0, -0.04, -0.06], [0, -0.16, -0.095], [0, -0.3, -0.05]], 0.034); paw(g, -0.435, 0.03); };
  return {
    tint: [], parts: {
      body: part([0, 0.58, 0], (g) => {
        g.add(tube([[0, 0.0, -0.4], [0, 0.02, -0.25], [0, 0.0, 0], [0, 0.0, 0.22], [0, 0.04, 0.38]], [0.11, 0.225, 0.215, 0.245, 0.13], 18), FUR);
        g.add(tube([[0, 0.08, 0.24], [0, 0.24, 0.36], [0, 0.38, 0.42]], [0.19, 0.16, 0.13], 12), FUR);
        // Darker saddle, golden chest and belly feathers.
        g.add(tube([[0, 0.13, -0.36], [0, 0.135, -0.1], [0, 0.14, 0.16]], [0.05, 0.1, 0.11], 10), FUR_D);
        for (const [x, z] of [[-0.09, 0.4], [0, 0.44], [0.09, 0.4], [-0.05, 0.36], [0.05, 0.36]]) lock(g, [[x, 0.2, z], [x * 1.1, 0.04, z + 0.03], [x * 0.7, -0.16, z - 0.06]], 0.06);
        for (let i = 0; i < 6; i++) lock(g, [[(i % 2 ? 0.07 : -0.07), -0.12, 0.18 - i * 0.08], [(i % 2 ? 0.05 : -0.05), -0.22, 0.14 - i * 0.08], [0, -0.28, 0.08 - i * 0.08]], 0.045);
        // Harness: girth strap, back strap with a handle, chest strap, collar and tag.
        g.add(torus(0.226, 0.02, 26, 6), STRAP, { p: [0, 0.0, 0.02], r: [Math.PI / 2, 0, 0], s: [1.04, 1.8, 1.08] }).add(tube([[0.25, 0.06, 0.03], [0.262, 0.07, 0.2], [0.215, 0.07, 0.38], [0, 0.05, 0.53], [-0.215, 0.07, 0.38], [-0.262, 0.07, 0.2], [-0.25, 0.06, 0.03]], 0.022, 7), STRAP);
        // Trail pack, bedroll and all.
        g.add(rbox(0.3, 0.2, 0.32, 0.07), PACK, { p: [0, 0.31, -0.02] }).add(rbox(0.31, 0.07, 0.33, 0.035), PACK_D, { p: [0, 0.4, -0.02] }).add(rbox(0.2, 0.11, 0.05, 0.02), PACK_D, { p: [0, 0.29, -0.19] }).add(rbox(0.04, 0.05, 0.02, 0.006, 1), C.gold, { p: [0, 0.3, -0.22] });
        g.add(capsule(0.06, 0.36, 10), C.red, { p: [0, 0.48, -0.02], r: [0, 0, Math.PI / 2] }); for (const k of [-1, 1]) g.add(torus(0.062, 0.012, 12, 5), STRAP, { p: [k * 0.09, 0.48, -0.02], r: [0, 0, Math.PI / 2] });
        g.add(torus(0.17, 0.018, 20, 6), STRAP, { p: [0, 0.255, 0.37], r: [0.55, 0, 0] });
        for (const k of [-1, 1]) g.add(rbox(0.03, 0.05, 0.05, 0.01, 1), '#cfd6e0', { p: [k * 0.232, 0.06, 0.06] }); tag(g, [0.02, 0.12, 0.555]);
        g.shade(-0.3, 0, 0.75);
      }),
      head: part([0, 0.98, 0.42], bigHead),
      tail: part([0, 0.62, -0.42], (g) => plume(g, [[0, 0, 0], [0, 0.07, -0.13], [0, 0.2, -0.26], [0, 0.36, -0.32], [0, 0.5, -0.28]])),
      armL: part([-0.125, 0.47, 0.25], front), armR: part([0.125, 0.47, 0.25], front),
      legL: part([-0.125, 0.45, -0.27], hip), legR: part([0.125, 0.45, -0.27], hip),
    },
  };
}

/** Yampa sitting tall for the menu: collar and tag only, no harness. */
export function yampaSit() {
  const haunch = (k) => (g) => { g.add(ball(16), FUR, { p: [0, 0.07, -0.02], s: [0.13, 0.2, 0.21], r: [0.25, 0, 0] }).add(tube([[k * 0.02, -0.03, -0.05], [k * 0.05, -0.08, 0.1], [k * 0.05, -0.1, 0.2]], [0.07, 0.055, 0.045], 8), FUR); const q = new Geo(); paw(q, 0, 0); g.merge(q, { p: [k * 0.055, -0.115, 0.23], r: [0, k * 0.25, 0] }); };
  const front = (g) => { g.add(tube([[0, 0.06, -0.02], [0, -0.18, 0.01], [0, -0.5, 0]], [0.1, 0.07, 0.054], 10), FUR); lock(g, [[0, -0.02, -0.07], [0, -0.2, -0.09], [0, -0.38, -0.05]], 0.034); paw(g, -0.525, 0.035); };
  return {
    tint: [], parts: {
      body: part([0, 0.16, -0.12], (g) => {
        g.add(tube([[0, -0.08, -0.12], [0, 0.08, -0.08], [0, 0.3, 0.06], [0, 0.48, 0.14], [0, 0.66, 0.15], [0, 0.78, 0.17]], [0.17, 0.25, 0.24, 0.24, 0.18, 0.15], 18), FUR);
        for (const [x, y] of [[-0.1, 0.62], [0, 0.64], [0.1, 0.62], [-0.13, 0.5], [0.13, 0.5], [-0.06, 0.48], [0.06, 0.48], [0, 0.36]]) lock(g, [[x, y, 0.27 + (0.62 - y) * 0.1], [x * 1.1, y - 0.12, 0.345], [x * 0.6, y - 0.28, 0.27]], 0.062);
        g.add(torus(0.155, 0.018, 20, 6), STRAP, { p: [0, 0.685, 0.165], r: [0.2, 0, 0], s: [1.13, 1, 1.13] });
        tag(g, [-0.02, 0.575, 0.392]); g.shade(-0.2, 0.1, 0.75);
      }),
      head: part([0, 0.97, 0.07], bigHead),
      tail: part([0, 0.12, -0.3], (g) => plume(g, [[0, 0, 0], [0.12, -0.02, -0.12], [0.3, -0.03, -0.14], [0.48, -0.02, -0.06], [0.62, 0.02, 0.02]])),
      armL: part([-0.115, 0.56, 0.14], front), armR: part([0.115, 0.56, 0.14], front),
      legL: part([-0.19, 0.15, -0.06], haunch(-1)), legR: part([0.19, 0.15, -0.06], haunch(1)),
    },
  };
}

/** Unlocked by those who know the code. */
export function rudolf() {
  const fur = '#8a5630', cream = '#e2bd8c', antler = '#d9b382';
  const base = santa().parts;
  const hoof = (g) => { g.add(capsule(0.095, 0.38, 12), fur, { p: [0, -0.1, 0] }).add(cyl(0.115, 0.095, 0.13, 14), C.black, { p: [0, -0.29, 0.02] }); };
  return {
    tint: [], parts: {
      ...base,
      legL: part(base.legL.pivot, hoof), legR: part(base.legR.pivot, hoof),
      armL: part([-0.29, 0.83, 0], arm(0.46, 0.085, fur, C.black)), armR: part([0.29, 0.83, 0], arm(0.46, 0.085, fur, C.black)),
      body: part([0, 0.36, 0], (g) => {
        g.add(lathe([[0, -0.09], [0.25, -0.08], [0.34, 0.06], [0.33, 0.24], [0.25, 0.44], [0.17, 0.58], [0, 0.61]], 22, 3), fur);
        g.add(ball(18), cream, { p: [0, 0.18, 0.12], s: [0.24, 0.29, 0.24] });
        g.add(ball(12), cream, { p: [0, 0.08, -0.35], s: [0.09, 0.13, 0.08], r: [-0.5, 0, 0] });
        // Harness with sleigh bells, readable from behind.
        g.add(torus(0.3, 0.035, 22, 6), C.red, { p: [0, 0.35, 0] }).add(torus(0.2, 0.05, 18, 8), C.green, { p: [0, 0.54, 0.01] });
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; g.add(ball(8), C.gold, { p: [Math.sin(a) * 0.325, 0.33, Math.cos(a) * 0.325], s: 0.048 }); }
        g.add(rbox(0.08, 0.3, 0.05, 0.025), C.green, { p: [0.1, 0.4, -0.25], r: [0.25, 0, -0.15] });
        g.shade(-0.1, 0.14, 0.72);
      }),
      head: part([0, 0.95, 0], (g) => {
        g.add(ball(20), fur, { p: [0, 0.22, 0], s: [0.225, 0.235, 0.22] });
        g.add(ball(16), cream, { p: [0, 0.13, 0.17], s: [0.15, 0.115, 0.15] });
        face(g, { y: 0.28, z: 0.185, r: 0.038, gap: 0.085, brow: '#5b361b', nose: null });
        g.add(tube([[-0.06, 0.07, 0.3], [0, 0.05, 0.315], [0.06, 0.07, 0.3]], 0.011, 5, { smooth: 2 }), C.black);
        for (const s of [-1, 1]) {
          g.add(ball(12), fur, { p: [s * 0.27, 0.32, -0.02], s: [0.13, 0.06, 0.05], r: [0, 0, s * 0.35] }).add(ball(10), '#e9a58c', { p: [s * 0.28, 0.325, 0.015], s: [0.085, 0.035, 0.03], r: [0, 0, s * 0.35] });
          g.add(tube([[s * 0.09, 0.42, -0.02], [s * 0.17, 0.58, -0.04], [s * 0.32, 0.72, -0.03], [s * 0.33, 0.9, 0]], [0.04, 0.036, 0.03, 0.014], 8), antler);
          g.add(tube([[s * 0.2, 0.62, -0.04], [s * 0.14, 0.76, 0], [s * 0.15, 0.86, 0.02]], [0.03, 0.024, 0.012], 7), antler).add(tube([[s * 0.31, 0.72, -0.03], [s * 0.42, 0.78, -0.02], [s * 0.46, 0.87, 0]], [0.027, 0.022, 0.012], 7), antler);
        }
      }, (g) => g.add(ball(16), '#ff2a2a', { p: [0, 0.185, 0.325], s: 0.072, k: 3.2 })),
    },
  };
}

export function nutcracker() {
  return {
    tint: [], parts: {
      body: part([0, 0.4, 0], (g) => {
        g.add(cyl(0.17, 0.2, 0.42, 16, 0.03), C.blue, { p: [0, 0.2, 0] });
        g.add(cyl(0.185, 0.185, 0.05, 16), C.white, { p: [0, 0.05, 0] });
        for (const y of [0.17, 0.26, 0.35]) g.add(capsule(0.016, 0.2, 6), C.gold, { p: [0, y, 0.19], r: [0, 0, Math.PI / 2] });
        for (const s of [-1, 1]) g.add(ball(10), C.gold, { p: [s * 0.21, 0.38, 0], s: [0.08, 0.05, 0.09] });
        g.shade(-0.02, 0.15, 0.75);
      }),
      head: part([0, 0.82, 0], (g) => {
        g.add(rbox(0.27, 0.28, 0.26, 0.08), C.skin, { p: [0, 0.13, 0] });
        face(g, { y: 0.17, z: 0.13, r: 0.024, gap: 0.065, brow: C.black, noseR: 0.026 });
        g.add(rbox(0.13, 0.06, 0.03, 0.01, 1), C.white, { p: [0, 0.06, 0.13] });
        g.add(cyl(0.155, 0.17, 0.3, 16, 0.03), C.black, { p: [0, 0.4, 0] }).add(cyl(0.165, 0.165, 0.04, 16), C.gold, { p: [0, 0.28, 0] });
        g.add(ball(10), C.red, { p: [0, 0.6, 0.02], s: [0.05, 0.11, 0.05] }).add(ball(10), C.gold, { p: [0, 0.42, 0.165], s: 0.04 });
      }),
      ...limbs(0.09, 0.4, 0.24, 0.74, leg(0.4, 0.075, C.white, C.black), arm(0.34, 0.06, C.blue, C.white, null, C.gold)),
    },
  };
}

// ---- the crowd -----------------------------------------------------------
function pufferBody(g, r, h, color, rings = 4) {
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), w = r * (1 - 0.22 * t * t);
    g.add(ball(16), color, { p: [0, (i + 0.5) * (h / rings), 0], s: [w, h / rings * 0.72, w * 0.86] });
  }
}

export function shopper() {
  const bags = (c1, c2) => (g) => { bag(g, 0.24, 0.28, 0.13, c1, C.white, [0.0, -0.62, 0], c2); };
  return {
    tint: ['body', 'armL', 'armR'], parts: {
      body: part([0, 0.42, 0], (g) => { pufferBody(g, 0.29, 0.56, C.white); g.shade(-0.05, 0.25, 0.68); }),
      head: part([0, 0.96, 0], (g) => {
        g.add(torus(0.15, 0.065, 16, 8), C.gold, { p: [0, 0.02, 0] }).add(rbox(0.1, 0.26, 0.05, 0.025), C.gold, { p: [0.09, -0.12, 0.23], r: [0.2, 0, 0.12] });
        g.add(ball(18), C.skin, { p: [0, 0.21, 0], s: [0.2, 0.205, 0.195] });
        face(g, { y: 0.21, z: 0.18, r: 0.036, gap: 0.078, brow: C.brown, browTilt: 0.35, noseR: 0.035, blush: '#ee8d78' });
        g.add(ball(10), '#5b1220', { p: [0, 0.1, 0.175], s: [0.05, 0.038, 0.03] });
        g.add(lathe([[0.212, 0], [0.205, 0.1], [0.13, 0.19], [0, 0.22]], 16, 3), C.blue, { p: [0, 0.26, -0.01] }).add(torus(0.2, 0.04, 18, 8), C.white, { p: [0, 0.275, -0.01] }).add(ball(10), C.white, { p: [0, 0.5, -0.01], s: 0.065 });
      }),
      ...limbs(0.12, 0.42, 0.27, 0.86, leg(0.42, 0.088, C.denim, C.brown), arm(0.42, 0.082, C.white, C.white, bags(C.white, C.red)), arm(0.42, 0.082, C.white, C.white, bags(C.white, C.green))),
    },
  };
}

export function runner() {
  return {
    tint: [], parts: {
      body: part([0, 0.46, 0], (g) => {
        g.add(lathe([[0, -0.04], [0.17, -0.02], [0.19, 0.14], [0.24, 0.36], [0.17, 0.48], [0, 0.52]], 16, 3), C.purple, { s: [1, 1, 0.8] });
        g.add(ball(12), C.gold, { p: [0, 0.3, 0.17], s: [0.12, 0.12, 0.03] });
        g.add(capsule(0.016, 0.13, 6), C.red, { p: [0, 0.3, 0.2], r: [0, 0, -0.6] });
        for (const [x, y] of [[-0.045, 0.335], [0.045, 0.265]]) g.add(ball(8), C.red, { p: [x, y, 0.198], s: 0.022 });
        // Sale-banner cape streaming back.
        g.add(rbox(0.46, 0.05, 0.62, 0.024), C.gold, { p: [0, 0.26, -0.42], r: [-0.5, 0, 0] });
        for (const x of [-0.13, 0, 0.13]) g.add(rbox(0.055, 0.056, 0.6, 0.01, 1), C.red, { p: [x, 0.262, -0.42], r: [-0.5, 0, 0] });
        g.shade(-0.05, 0.2, 0.75);
      }),
      head: part([0, 0.97, 0], (g) => {
        g.add(ball(18), C.skin2, { p: [0, 0.18, 0], s: [0.185, 0.2, 0.185] });
        g.add(ball(14), C.black, { p: [0, 0.24, -0.04], s: [0.195, 0.175, 0.18] });
        g.add(torus(0.18, 0.032, 18, 8), C.red, { p: [0, 0.25, 0.005], r: [0.1, 0, 0] });
        g.add(rbox(0.3, 0.085, 0.07, 0.035), C.orange, { p: [0, 0.185, 0.16] }).add(ball(8), C.skin2, { p: [0, 0.12, 0.185], s: 0.032 });
        g.add(rbox(0.11, 0.035, 0.03, 0.012, 1), C.white, { p: [0, 0.065, 0.16] });
      }),
      ...limbs(0.095, 0.47, 0.22, 0.88, leg(0.47, 0.07, C.purple, C.gold), arm(0.38, 0.06, C.purple, C.skin2, (g) => bag(g, 0.2, 0.24, 0.1, C.red, C.white, [0, -0.54, 0], C.gold))),
    },
  };
}

export function kid() {
  return {
    tint: ['body', 'armL', 'armR'], parts: {
      body: part([0, 0.2, 0], (g) => { pufferBody(g, 0.25, 0.38, C.white, 3); g.shade(-0.05, 0.18, 0.7); }),
      head: part([0, 0.56, 0], (g) => {
        g.add(ball(20), C.skin, { p: [0, 0.23, 0], s: [0.265, 0.25, 0.25] });
        for (const s of [-1, 1]) {
          // Eyes squeezed shut, plus a stream of tears.
          g.add(tube([[s * 0.055, 0.28, 0.24], [s * 0.1, 0.3, 0.238], [s * 0.15, 0.27, 0.218]], 0.014, 6, { smooth: 3 }), C.black);
          g.add(capsule(0.016, 0.1, 6), C.brown, { p: [s * 0.1, 0.36, 0.215], r: [0.2, 0, Math.PI / 2 + s * 0.5] });
          g.add(ball(8), '#f07f74', { p: [s * 0.17, 0.19, 0.175], s: [0.045, 0.035, 0.03] });
        }
        g.add(ball(14), '#5b1220', { p: [0, 0.14, 0.215], s: [0.095, 0.085, 0.05] }).add(ball(10), '#ff7f8c', { p: [0, 0.095, 0.24], s: [0.055, 0.03, 0.025] });
        g.add(ball(8), C.skin, { p: [0, 0.235, 0.255], s: 0.03 });
        g.add(lathe([[0.28, 0], [0.27, 0.12], [0.16, 0.24], [0, 0.27]], 18, 3), C.red, { p: [0, 0.31, -0.01] }).add(torus(0.265, 0.048, 20, 8), C.white, { p: [0, 0.325, -0.01] });
        g.add(ball(12), C.white, { p: [0, 0.62, -0.01], s: 0.09 });
      }, (g) => {
        for (const s of [-1, 1]) { g.add(ball(10), '#7fd6ff', { p: [s * 0.2, 0.2, 0.2], s: [0.03, 0.055, 0.03], k: 1.1 }); g.add(ball(8), '#7fd6ff', { p: [s * 0.29, 0.29, 0.17], s: 0.03, k: 1.1 }); }
      }),
      ...limbs(0.1, 0.2, 0.22, 0.52, leg(0.2, 0.075, C.denim, C.red), arm(0.24, 0.065, C.white, C.red)),
    },
  };
}

function momHead(g, s = 1, hair = '#f2c14e') {
  g.add(ball(20), C.skin, { p: [0, 0.2 * s, 0], s: [0.195 * s, 0.21 * s, 0.19 * s] });
  g.add(ball(20), hair, { p: [0, 0.27 * s, -0.05 * s], s: [0.27 * s, 0.24 * s, 0.24 * s] });
  for (const q of [-1, 1]) {
    g.add(ball(14), hair, { p: [q * 0.19 * s, 0.13 * s, -0.02 * s], s: [0.105 * s, 0.17 * s, 0.14 * s] });
    g.add(cyl(0.085 * s, 0.085 * s, 0.03 * s, 18), C.black, { p: [q * 0.088 * s, 0.215 * s, 0.185 * s], r: [Math.PI / 2, 0, 0] });
    g.add(ball(6), '#8fb8e8', { p: [q * 0.088 * s + 0.03 * s, 0.245 * s, 0.2 * s], s: [0.022 * s, 0.014 * s, 0.008] });
    g.add(ball(8), C.gold, { p: [q * 0.2 * s, 0.04 * s, 0.06 * s], s: 0.03 * s });
  }
  g.add(ball(8), C.skin, { p: [0, 0.155 * s, 0.195 * s], s: 0.027 * s });
  g.add(ball(10), '#c8102e', { p: [0, 0.085 * s, 0.165 * s], s: [0.055 * s, 0.022 * s, 0.03 * s] });
}

export function mom() {
  return {
    tint: [], parts: {
      body: part([0, 0.44, 0], (g) => {
        g.add(lathe([[0, -0.18], [0.31, -0.18], [0.3, -0.12], [0.215, 0.16], [0.25, 0.38], [0.16, 0.5], [0, 0.52]], 18, 3), '#c98a4b');
        g.add(torus(0.17, 0.075, 18, 8), C.cream, { p: [0, 0.46, 0.01] });
        g.add(cyl(0.232, 0.228, 0.05, 18), C.brown, { p: [0, 0.16, 0] }).add(rbox(0.07, 0.06, 0.03, 0.01, 1), C.gold, { p: [0, 0.16, 0.225] });
        for (const y of [0.28, 0.02]) g.add(ball(8), C.brown, { p: [0, y, 0.24 + (y < 0.1 ? 0.03 : 0.0)], s: 0.026 });
        g.shade(-0.2, 0.1, 0.7);
      }),
      head: part([0, 0.95, 0], (g) => momHead(g)),
      ...limbs(0.1, 0.42, 0.25, 0.88, leg(0.42, 0.075, C.black, C.black), (g) => {
        arm(0.4, 0.07, '#c98a4b', C.skin, null, C.cream)(g);
        // The quilted handbag is her shield.
        g.add(rbox(0.52, 0.38, 0.14, 0.06), C.pink, { p: [0.12, -0.5, 0.02] });
        g.add(rbox(0.54, 0.1, 0.16, 0.04), '#d9327a', { p: [0.12, -0.38, 0.02] }).add(ball(10), C.gold, { p: [0.12, -0.44, 0.1], s: 0.045 });
        g.add(torus(0.13, 0.02, 16, 6), C.gold, { p: [0.12, -0.3, 0.02], r: [Math.PI / 2, 0, 0] });
      }, (g) => {
        arm(0.4, 0.07, '#c98a4b', C.skin, null, C.cream)(g);
        g.add(cyl(0.05, 0.068, 0.17, 12), C.white, { p: [0, -0.4, 0.1], r: [Math.PI / 2, 0, 0] }).add(cyl(0.062, 0.066, 0.07, 12), C.green, { p: [0, -0.4, 0.1], r: [Math.PI / 2, 0, 0] });
      }),
    },
  };
}

export function fakeSanta(boss = false) {
  const coat = boss ? '#7b1fa8' : '#f0573d', trim = boss ? '#ffcf4a' : '#e9e2cf';
  return {
    tint: [], parts: {
      body: part([0, 0.44, 0], (g) => {
        g.add(lathe([[0, -0.1], [0.24, -0.11], [0.25, 0.02], [0.2, 0.3], [0.2, 0.44], [0.12, 0.53], [0, 0.55]], 18, 3), coat);
        g.add(torus(0.24, 0.045, 20, 8), trim, { p: [0, -0.09, 0] });
        // Pillow belly, escaping.
        g.add(rbox(0.36, 0.28, 0.2, 0.09), '#f4f1ff', { p: [0.03, 0.09, 0.19], r: [0.12, 0, 0.16] });
        g.add(cyl(0.262, 0.262, 0.06, 18), C.black, { p: [0, 0.22, 0], r: [0.06, 0, -0.1] }).add(rbox(0.12, 0.1, 0.04, 0.015, 1), boss ? C.gold : C.steel, { p: [0.02, 0.215, 0.26] });
        g.add(rbox(0.13, 0.08, 0.02, 0.01, 1), C.white, { p: [-0.1, 0.4, 0.19], r: [-0.1, 0, 0.05] });
        if (boss) for (const r of [0.17, 0.22]) g.add(torus(r, 0.022, 20, 6), C.gold, { p: [0, 0.42 - r * 0.45, 0.07], r: [0.75, 0, 0] });
        g.shade(-0.14, 0.12, 0.7);
      }),
      head: part([0, 0.97, 0], (g) => {
        g.add(ball(18), C.skin, { p: [0, 0.2, 0], s: [0.185, 0.21, 0.185] });
        face(g, { y: 0.24, z: 0.17, r: 0.032, gap: 0.075, brow: C.black, browTilt: 0.4, nose: C.skin, noseR: 0.042 });
        // Slipped beard on an elastic strap.
        g.add(ball(14), trim, { p: [0.04, 0.0, 0.14], s: [0.15, 0.15, 0.08], r: [0, 0, 0.25] });
        for (const [x, y] of [[-0.06, -0.1], [0.05, -0.14], [0.14, -0.08], [-0.1, 0], [0.18, 0.03]]) g.add(ball(10), trim, { p: [x + 0.02, y, 0.17], s: 0.06 });
        g.add(torus(0.2, 0.008, 18, 5), C.black, { p: [0, 0.16, 0], r: [0.35, 0, 0.15] });
        clausHat(g, 0.32, 0.185, coat, trim, -1);
        g.add(rbox(0.11, 0.16, 0.015, 0.007, 1), C.gold, { p: [-0.2, 0.44, 0.04], r: [0, 0.3, -0.3] });
      }),
      ...limbs(0.11, 0.42, 0.23, 0.92, leg(0.42, 0.08, coat, C.black), arm(0.42, 0.068, coat, C.skin, null, trim),
        (g) => { arm(0.42, 0.068, coat, C.skin, null, trim)(g); g.add(lathe([[0.02, 0], [0.05, 0.05], [0.07, 0.13], [0.11, 0.16]], 12, 2), C.gold, { p: [0, -0.62, 0] }).add(ball(8), C.gold, { p: [0, -0.62, 0], s: 0.03 }).add(capsule(0.016, 0.14, 6), C.brown, { p: [0, -0.42, 0] }); }),
    },
  };
}

export function returner() {
  return {
    tint: [], parts: {
      body: part([0, 0.42, 0], (g) => {
        g.add(lathe([[0, -0.05], [0.24, -0.04], [0.27, 0.12], [0.22, 0.38], [0.14, 0.5], [0, 0.52]], 16, 3), '#3c8d8a');
        g.add(torus(0.14, 0.045, 14, 6), '#2c6b69', { p: [0, 0.47, 0] });
        // The teetering return pile.
        g.add(rbox(0.52, 0.3, 0.4, 0.03), C.card, { p: [0, 0.12, 0.44] }).add(rbox(0.1, 0.305, 0.405, 0.01, 1), C.tape, { p: [0, 0.12, 0.44] });
        g.add(rbox(0.42, 0.24, 0.34, 0.03), '#b98549', { p: [0.03, 0.4, 0.43], r: [0, 0.25, 0.04] }).add(rbox(0.08, 0.245, 0.345, 0.01, 1), C.tape, { p: [0.03, 0.4, 0.43], r: [0, 0.25, 0.04] });
        g.add(tube([[0.18, 0.02, 0.62], [0.22, -0.16, 0.68], [0.18, -0.3, 0.72], [0.28, -0.38, 0.8]], 0.035, 4), C.white);
        g.shade(-0.4, 0.1, 0.75);
      }, (g) => { g.add(ball(12), '#ff2a2a', { p: [0.03, 0.56, 0.43], s: 0.07, k: 3 }); }),
      head: part([0, 0.92, 0], (g) => {
        g.add(ball(18), C.skin, { p: [0, 0.2, 0], s: [0.195, 0.21, 0.19] });
        face(g, { y: 0.23, z: 0.175, r: 0.034, gap: 0.078, brow: C.brown, browTilt: 0.5, noseR: 0.04, blush: '#e8584a' });
        g.add(tube([[-0.05, 0.09, 0.175], [0, 0.115, 0.185], [0.05, 0.09, 0.175]], 0.012, 5, { smooth: 2 }), '#5b1220');
        for (let i = 0; i < 9; i++) { const a = 1.2 + (i / 8) * 3.9; g.add(ball(8), C.brown, { p: [Math.sin(a) * 0.17, 0.23 + 0.03 * (i % 2), Math.cos(a) * 0.16], s: 0.07 }); }
      }),
      ...limbs(0.12, 0.42, 0.24, 0.8, leg(0.42, 0.085, '#6b6f7c', C.white), arm(0.38, 0.072, '#3c8d8a', C.skin)),
    },
  };
}

function trolley(g, load = true) {
  const m = C.steel, bar = (a, b, r = 0.016) => g.add(tube([a, b], r, 6, { smooth: 1 }), m);
  const y0 = 0.45, y1 = 0.88, w0 = 0.3, w1 = 0.4, z0 = 0.42, z1 = 1.25;
  for (const t of [0, 0.33, 0.66, 1]) {
    const y = y0 + (y1 - y0) * t, w = w0 + (w1 - w0) * t, zz = z1 + t * 0.1, r = t === 1 ? 0.03 : 0.014;
    bar([-w, y, z0], [-w, y, zz], r); bar([w, y, z0], [w, y, zz], r); bar([-w, y, zz], [w, y, zz], r); bar([-w, y, z0], [w, y, z0], r);
  }
  for (let i = 0; i <= 5; i++) { const z = z0 + (z1 - z0) * (i / 5); for (const s of [-1, 1]) bar([s * w0, y0, z], [s * w1, y1, z + 0.1 * (i / 5)], 0.012); }
  for (let i = -2; i <= 2; i++) bar([i * 0.13, y0, z1], [i * 0.17, y1, z1 + 0.1], 0.012);
  g.add(rbox(w0 * 2, 0.02, z1 - z0, 0.008, 1), m, { p: [0, y0, (z0 + z1) / 2] });
  g.add(capsule(0.036, 0.8, 8), C.red, { p: [0, 0.94, z0 - 0.06], r: [0, 0, Math.PI / 2] });
  for (const x of [-1, 1]) for (const z of [z0 + 0.05, z1 - 0.08]) { bar([x * w0 * 0.9, y0, z], [x * w0 * 0.9, 0.14, z], 0.02); g.add(cyl(0.08, 0.08, 0.05, 14), C.black, { p: [x * w0 * 0.9, 0.08, z], r: [0, 0, Math.PI / 2] }); }
  if (load) {
    g.add(rbox(0.62, 0.46, 0.16, 0.03), C.black, { p: [0, 0.86, 1.05], r: [-0.12, 0.1, 0] }).add(rbox(0.54, 0.36, 0.02, 0.01, 1), '#2a4c86', { p: [0, 0.865, 1.14], r: [-0.12, 0.1, 0] });
    gift(g, 0.32, 0.3, 0.3, C.red, C.gold, [-0.18, 0.95, 0.7], [0, 0.3, 0.05]);
    gift(g, 0.3, 0.24, 0.3, C.green, C.white, [0.17, 0.92, 0.66], [0, -0.2, 0]);
  }
}

export function cart() {
  return {
    tint: [], still: true, parts: {
      body: part([0, 0.45, 0], (g) => {
        const t = new Geo(); trolley(t);
        g.add({ pos: t.pos, nor: t.nor, idx: t.idx, col: (i) => t.col.slice(i * 4, i * 4 + 3) }, null_, { p: [0, -0.45, 0] });
        pufferBody(g, 0.4, 0.68, C.orange, 4);
        g.shade(-0.45, 0.2, 0.75);
      }),
      head: part([0, 1.1, 0], (g) => {
        g.add(ball(18), C.skin, { p: [0, 0.2, 0], s: [0.23, 0.22, 0.215] });
        face(g, { y: 0.23, z: 0.2, r: 0.034, gap: 0.085, brow: C.black, browTilt: 0.45, noseR: 0.05, blush: '#e8725e' });
        g.add(tube([[-0.15, 0.1, 0.17], [0, 0.15, 0.24], [0.15, 0.1, 0.17]], [0.02, 0.055, 0.02], 8), C.brown);
        // Flap hat.
        g.add(lathe([[0.25, 0], [0.24, 0.12], [0.16, 0.2], [0, 0.22]], 18, 3), C.red, { p: [0, 0.28, -0.01] });
        g.add(rbox(0.36, 0.14, 0.09, 0.045), C.brown, { p: [0, 0.35, 0.19], r: [-0.15, 0, 0] });
        for (const s of [-1, 1]) g.add(rbox(0.08, 0.24, 0.2, 0.04), C.brown, { p: [s * 0.24, 0.19, -0.02] });
      }),
      ...limbs(0.16, 0.45, 0.36, 0.95, leg(0.45, 0.11, C.denim, C.brown), arm(0.44, 0.1, C.orange, C.black)),
    },
  };
}

export function influencer() {
  return {
    tint: [], parts: {
      body: part([0, 0.46, 0], (g) => {
        for (let i = 0; i < 22; i++) { const a = i * 2.4, y = 0.02 + (i / 22) * 0.44; g.add(ball(8), i % 2 ? '#ff8fc0' : '#ff7db4', { p: [Math.cos(a) * (0.21 - y * 0.14), y, Math.sin(a) * (0.19 - y * 0.12)], s: 0.1 }); }
        g.shade(-0.08, 0.2, 0.75);
      }),
      head: part([0, 0.95, 0], (g) => {
        g.add(ball(18), C.skin2, { p: [0, 0.2, 0], s: [0.185, 0.205, 0.185] });
        face(g, { y: 0.21, z: 0.172, r: 0.036, gap: 0.076, brow: C.brown, nose: C.skin2, noseR: 0.028, blush: '#e06a72' });
        g.add(ball(10), '#e0245e', { p: [0, 0.095, 0.165], s: [0.045, 0.026, 0.03] });
        g.add(ball(18), '#3a1d14', { p: [0, 0.26, -0.04], s: [0.21, 0.19, 0.19] });
        g.add(tube([[0, 0.36, -0.18], [0, 0.4, -0.36], [0, 0.2, -0.46], [0, -0.04, -0.4]], [0.06, 0.1, 0.09, 0.02], 10), '#3a1d14').add(torus(0.07, 0.03, 12, 6), C.mint, { p: [0, 0.38, -0.22], r: [1.2, 0, 0] });
        g.add(torus(0.215, 0.025, 20, 6), C.white, { p: [0, 0.26, -0.01], r: [0, 0, Math.PI / 2] });
        for (const s of [-1, 1]) g.add(ball(12), C.white, { p: [s * 0.21, 0.2, 0], s: [0.06, 0.09, 0.09] });
      }),
      ...limbs(0.09, 0.46, 0.22, 0.86, leg(0.46, 0.068, C.white, C.pink), arm(0.36, 0.065, '#ff8fc0', C.skin2)),
      armR: part([0.22, 0.86, 0], (g) => {
        arm(0.36, 0.065, '#ff8fc0', C.skin2)(g);
        g.add(tube([[0, -0.3, 0], [0, -0.85, 0]], 0.018, 6, { smooth: 1 }), C.black).add(rbox(0.13, 0.02, 0.22, 0.01, 1), C.black, { p: [0, -0.86, 0] });
      }, (g) => { g.add(torus(0.22, 0.032, 24, 8), '#fff2d8', { p: [0, -0.86, 0], k: 2.6 }); }),
    },
  };
}

export function tot() {
  return {
    tint: ['body', 'armL', 'armR', 'legL', 'legR'], parts: {
      body: part([0, 0.17, 0], (g) => { g.add(ball(14), C.white, { p: [0, 0.14, 0], s: [0.17, 0.2, 0.16] }).add(ball(8), C.white, { p: [0, 0.05, -0.17], s: 0.055 }); g.shade(-0.06, 0.14, 0.72); }),
      head: part([0, 0.44, 0], (g) => {
        // Bear-eared hood.
        g.add(ball(16), '#b9773f', { p: [0, 0.17, -0.02], s: [0.23, 0.215, 0.21] }).add(ball(14), C.skin, { p: [0, 0.155, 0.045], s: [0.185, 0.17, 0.165] });
        for (const s of [-1, 1]) g.add(ball(10), '#b9773f', { p: [s * 0.17, 0.35, -0.02], s: 0.07 });
        face(g, { y: 0.18, z: 0.195, r: 0.034, gap: 0.075, noseR: 0.022, blush: '#ef7a70' });
        g.add(ball(10), '#5b1220', { p: [0, 0.085, 0.19], s: [0.055, 0.04, 0.03] });
      }),
      ...limbs(0.075, 0.17, 0.15, 0.42, leg(0.17, 0.058, C.white, C.white), arm(0.2, 0.048, C.white, C.skin), (g) => {
        arm(0.2, 0.048, C.white, C.skin)(g);
        g.add(capsule(0.012, 0.24, 6), C.white, { p: [0, -0.28, 0] }).add(cyl(0.1, 0.1, 0.035, 14), C.pink, { p: [0, -0.43, 0], r: [Math.PI / 2, 0, 0] }).add(cyl(0.055, 0.055, 0.042, 12), C.white, { p: [0, -0.43, 0], r: [Math.PI / 2, 0, 0] });
      }),
    },
  };
}

export function pirate() {
  return {
    tint: [], parts: {
      body: part([0, 0.44, 0], (g) => {
        for (let i = 0; i < 6; i++) g.add(cyl(0.2 + 0.012 * i, 0.212 + 0.012 * i, 0.09, 16, 0.02), i % 2 ? C.black : C.white, { p: [0, i * 0.085 + 0.02, 0] });
        g.add(torus(0.205, 0.03, 16, 6), C.red, { p: [0, 0.0, 0] });
        // Somebody else's parcel, tucked under one arm.
        g.add(rbox(0.3, 0.26, 0.36, 0.03), C.card, { p: [-0.36, 0.14, 0.1] }).add(rbox(0.07, 0.265, 0.365, 0.01, 1), C.tape, { p: [-0.36, 0.14, 0.1] });
        g.shade(-0.05, 0.2, 0.75);
      }),
      head: part([0, 0.95, 0], (g) => {
        g.add(ball(18), C.skin, { p: [0, 0.19, 0], s: [0.195, 0.2, 0.19] });
        g.add(rbox(0.36, 0.1, 0.1, 0.045), C.black, { p: [0, 0.21, 0.135] });
        for (const s of [-1, 1]) g.add(ball(10), C.white, { p: [s * 0.078, 0.21, 0.18], s: [0.042, 0.036, 0.02] }).add(ball(8), C.black, { p: [s * 0.07, 0.21, 0.198], s: 0.019 });
        g.add(tube([[-0.06, 0.085, 0.17], [0.01, 0.075, 0.185], [0.075, 0.115, 0.17]], 0.013, 5, { smooth: 2 }), '#5b1220');
        g.add(lathe([[0.21, 0], [0.2, 0.1], [0.12, 0.17], [0, 0.19]], 16, 3), C.red, { p: [0, 0.255, -0.01] });
        g.add(tube([[-0.14, 0.27, -0.13], [-0.25, 0.22, -0.22], [-0.33, 0.24, -0.27]], [0.045, 0.04, 0.015], 6), C.red);
      }),
      ...limbs(0.1, 0.44, 0.27, 0.88, leg(0.44, 0.078, '#3a3f55', C.black), arm(0.38, 0.068, C.white, C.black)),
    },
  };
}

export function scooter() {
  return {
    tint: [], parts: {
      body: part([0, 0.3, 0], (g) => {
        // Mobility scooter.
        g.add(rbox(0.56, 0.12, 1.15, 0.055), C.red, { p: [0, -0.04, 0.12] }).add(rbox(0.5, 0.42, 0.14, 0.06), C.red, { p: [0, 0.16, 0.66], r: [-0.18, 0, 0] });
        g.add(rbox(0.5, 0.3, 0.42, 0.1), C.black, { p: [0, 0.14, -0.2] }).add(rbox(0.5, 0.6, 0.13, 0.06), C.black, { p: [0, 0.46, -0.42], r: [-0.12, 0, 0] });
        for (const x of [-1, 1]) for (const z of [-0.3, 0.58]) g.add(cyl(0.15, 0.15, 0.1, 16, 0.03), C.black, { p: [x * 0.29, -0.14, z], r: [0, 0, Math.PI / 2] }).add(cyl(0.07, 0.07, 0.11, 10), C.steel, { p: [x * 0.29, -0.14, z], r: [0, 0, Math.PI / 2] });
        g.add(tube([[0, 0.28, 0.64], [0, 0.52, 0.52]], 0.03, 8, { smooth: 1 }), C.steel).add(capsule(0.028, 0.5, 8), C.black, { p: [0, 0.53, 0.52], r: [0, 0, Math.PI / 2] });
        g.add(rbox(0.46, 0.24, 0.28, 0.05), '#c9975b', { p: [0, 0.3, 0.86] }); gift(g, 0.2, 0.2, 0.2, C.green, C.gold, [-0.09, 0.48, 0.86], [0, 0.3, 0]); gift(g, 0.18, 0.16, 0.18, C.blue, C.white, [0.12, 0.46, 0.87], [0, -0.2, 0]);
        // Gran.
        g.add(lathe([[0, -0.02], [0.23, 0], [0.24, 0.12], [0.2, 0.32], [0.12, 0.44], [0, 0.46]], 16, 3), '#8f7ad6', { p: [0, 0.26, -0.18] });
        for (const x of [-1, 1]) g.add(tube([[x * 0.1, 0.32, -0.05], [x * 0.12, 0.33, 0.2], [x * 0.12, 0.06, 0.28]], 0.07, 8), '#6b6f7c');
        g.shade(-0.3, 0.1, 0.7);
      }, (g) => g.add(ball(10), '#fff1c0', { p: [0, 0.24, 0.75], s: [0.08, 0.08, 0.05], k: 3 })),
      head: part([0, 1.0, -0.18], (g) => {
        g.add(ball(18), C.skin, { p: [0, 0.17, 0], s: [0.185, 0.185, 0.18] });
        face(g, { y: 0.17, z: 0.165, r: 0.026, gap: 0.07, brow: C.white, browTilt: 0.45, noseR: 0.036, blush: '#ee8d88' });
        for (const s of [-1, 1]) g.add(torus(0.052, 0.01, 14, 5), C.gold, { p: [s * 0.072, 0.17, 0.19], r: [Math.PI / 2, 0, 0] });
        for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 0.2 + (i / 12) * 0.2; g.add(ball(8), '#dcd9ea', { p: [Math.cos(a) * (0.2 - i * 0.008), y, -0.03 + Math.sin(a) * (0.16 - i * 0.006) - (Math.sin(a) > 0.3 ? 0.05 : 0)], s: 0.08 }); }
        g.add(ball(12), '#dcd9ea', { p: [0, 0.36, -0.04], s: [0.15, 0.09, 0.14] });
      }),
      armL: part([-0.2, 0.92, -0.16], arm(0.42, 0.06, '#8f7ad6', C.skin)), armR: part([0.2, 0.92, -0.16], arm(0.42, 0.06, '#8f7ad6', C.skin)),
    },
  };
}

export function hauler() {
  return {
    tint: [], parts: {
      body: part([0, 0.48, 0], (g) => {
        g.add(lathe([[0, -0.05], [0.3, -0.04], [0.34, 0.14], [0.33, 0.42], [0.2, 0.62], [0, 0.65]], 18, 3), '#b3262e');
        for (const y of [0.08, 0.26, 0.44]) g.add(torus(0.335 - Math.max(0, y - 0.3) * 0.25, 0.018, 20, 5), C.black, { p: [0, y, 0] });
        // A whole netted tree, carried sideways as a battering ram.
        const t = new Geo();
        t.add(cyl(0.07, 0.07, 0.3, 10), C.brown, { p: [0, -0.95, 0] });
        for (let i = 0; i < 5; i++) t.add(lathe([[0, 0], [0.36 - i * 0.055, 0.02], [0.3 - i * 0.05, 0.16], [0.14, 0.42], [0, 0.46]], 14, 2), i % 2 ? '#1f8a55' : '#167046', { p: [0, -0.85 + i * 0.34, 0] });
        for (let i = 0; i < 6; i++) t.add(torus(0.34 - i * 0.04, 0.013, 18, 5), C.white, { p: [0, -0.72 + i * 0.29, 0] });
        t.add(ball(10), C.gold, { p: [0, 1.0, 0], s: 0.09 });
        g.merge(t, { p: [0, 0.2, 0.5], r: [0, 0, Math.PI / 2 - 0.08] });
        g.shade(-0.1, 0.2, 0.75);
      }),
      head: part([0, 1.1, 0], (g) => {
        g.add(ball(18), C.skin2, { p: [0, 0.18, 0], s: [0.22, 0.21, 0.205] });
        face(g, { y: 0.21, z: 0.19, r: 0.032, gap: 0.08, brow: C.brown, browTilt: 0.35, nose: C.skin2, noseR: 0.045 });
        g.add(ball(16), C.brown, { p: [0, 0.07, 0.06], s: [0.21, 0.16, 0.18] }).add(rbox(0.12, 0.03, 0.03, 0.012, 1), C.white, { p: [0, 0.095, 0.235] });
        g.add(lathe([[0.225, 0], [0.22, 0.14], [0.15, 0.2], [0, 0.21]], 16, 3), C.gold, { p: [0, 0.27, -0.01] }).add(torus(0.215, 0.045, 18, 8), '#d99a14', { p: [0, 0.28, -0.01] });
      }),
      ...limbs(0.15, 0.48, 0.34, 0.98, leg(0.48, 0.105, C.denim, C.brown), arm(0.46, 0.09, '#b3262e', C.brown)),
    },
  };
}

export function manager() {
  return {
    tint: [], parts: {
      body: part([0, 0.46, 0], (g) => {
        g.add(lathe([[0, -0.05], [0.2, -0.04], [0.23, 0.14], [0.23, 0.36], [0.14, 0.5], [0, 0.52]], 16, 3), C.white);
        for (const s of [-1, 1]) g.add(rbox(0.17, 0.42, 0.37, 0.07), C.blue, { p: [s * 0.15, 0.2, 0] });
        g.add(cyl(0.012, 0.045, 0.3, 6, 0), C.red, { p: [0, 0.24, 0.225], r: [0, 0, Math.PI] }).add(rbox(0.12, 0.07, 0.02, 0.01, 1), C.gold, { p: [0.15, 0.32, 0.2] });
        g.shade(-0.06, 0.2, 0.75);
      }),
      head: part([0, 0.95, 0], (g) => {
        g.add(ball(18), C.skin, { p: [0, 0.2, 0], s: [0.185, 0.21, 0.185] });
        face(g, { y: 0.22, z: 0.17, r: 0.032, gap: 0.074, brow: C.black, browTilt: 0.5, noseR: 0.038 });
        g.add(ball(10), '#5b1220', { p: [0, 0.09, 0.165], s: [0.065, 0.045, 0.03] }).add(rbox(0.13, 0.025, 0.03, 0.01, 1), C.black, { p: [0, 0.137, 0.182] });
        g.add(ball(16), C.black, { p: [0, 0.29, -0.03], s: [0.195, 0.155, 0.185] }).add(ball(10), C.black, { p: [0.07, 0.39, 0.06], s: [0.13, 0.06, 0.1] });
        g.add(torus(0.205, 0.018, 18, 6), C.steel, { p: [0, 0.24, 0], r: [0, 0, Math.PI / 2] }).add(tube([[0.2, 0.18, 0], [0.19, 0.09, 0.12], [0.08, 0.06, 0.21]], 0.012, 5), C.black);
      }),
      ...limbs(0.1, 0.46, 0.27, 0.87, leg(0.46, 0.075, '#3a3f55', C.black), arm(0.38, 0.066, C.white, C.skin), (g) => {
        arm(0.38, 0.066, C.white, C.skin)(g);
        g.add(lathe([[0.04, 0], [0.06, 0.12], [0.16, 0.3], [0.18, 0.31]], 14, 2), C.gold, { p: [0, -0.4, 0], r: [Math.PI, 0, 0] }).add(cyl(0.05, 0.05, 0.08, 10), C.red, { p: [0, -0.38, 0] });
      }),
    },
  };
}

export function caroler() {
  return {
    tint: [], parts: {
      body: part([0, 0.4, 0], (g) => {
        g.add(lathe([[0, -0.36], [0.35, -0.37], [0.34, -0.3], [0.2, 0.12], [0.22, 0.36], [0.13, 0.5], [0, 0.52]], 18, 3), '#1d6b4c');
        g.add(torus(0.34, 0.045, 20, 8), C.white, { p: [0, -0.34, 0] }).add(lathe([[0.27, 0.12], [0.22, 0.34], [0.12, 0.5]], 18, 2), C.red, { p: [0, 0.01, 0], s: [1.08, 1, 1.05] }).add(torus(0.28, 0.035, 20, 6), C.white, { p: [0, 0.14, 0] });
        g.shade(-0.4, 0, 0.72);
      }),
      head: part([0, 0.9, 0], (g) => {
        g.add(ball(18), C.skin3, { p: [0, 0.19, 0], s: [0.18, 0.195, 0.175] });
        face(g, { y: 0.215, z: 0.16, r: 0.03, gap: 0.07, brow: C.black, nose: C.skin3, noseR: 0.028 });
        g.add(ball(12), '#5b1220', { p: [0, 0.09, 0.155], s: [0.05, 0.06, 0.03] });
        g.add(ball(16), C.black, { p: [0, 0.23, -0.04], s: [0.19, 0.185, 0.17] });
        g.add(lathe([[0.27, 0.08], [0.24, 0], [0.2, -0.12], [0.1, -0.2], [0, -0.21]], 18, 3), C.red, { p: [0, 0.22, -0.03], r: [Math.PI / 2 - 0.15, 0, 0] }).add(torus(0.265, 0.03, 20, 6), C.white, { p: [0, 0.235, 0.05], r: [Math.PI / 2 - 0.15, 0, 0] });
      }),
      armL: part([-0.2, 0.8, 0], arm(0.36, 0.062, C.red, C.white)),
      armR: part([0.2, 0.8, 0], (g) => { arm(0.36, 0.062, C.red, C.white)(g); for (const s of [-1, 1]) g.add(rbox(0.19, 0.26, 0.025, 0.01, 1), C.cream, { p: [-0.18 + s * 0.09, -0.4, 0.02], r: [0, s * 0.25, 0] }).add(rbox(0.2, 0.27, 0.02, 0.01, 1), C.deep, { p: [-0.18 + s * 0.09, -0.4, 0.0], r: [0, s * 0.25, 0] }); }),
    },
  };
}

// ---- bosses --------------------------------------------------------------
/** First in line since Tuesday: a huge fan of sales with a "#1" foam finger, carrying the shop door he came through. */
export function doorbuster() {
  const coat = '#22345f', trim = C.gold, foam = '#ffc21f';
  // Flat strokes for lettering: [x, y, w, h, tilt]. The scene is left-handed, so x and tilt are flipped to read correctly.
  const strokes = (g, list, x, y, z, k, c) => { for (const [sx, sy, w, h, r = 0] of list) g.add(rbox(w * k, h * k, 0.02, 0.006, 1), c, { p: [-x - sx * k, y + sy * k, z], r: [0, 0, -r] }); };
  const HASH = [[-0.14, 0, 0.09, 0.8, -0.14], [0.14, 0, 0.09, 0.8, -0.14], [0, 0.15, 0.66, 0.09], [0, -0.15, 0.66, 0.09]];
  const ONE = [[0, 0, 0.16, 0.8], [-0.11, 0.27, 0.12, 0.26, -0.8], [0, -0.37, 0.42, 0.12]];
  return {
    tint: [], parts: {
      body: part([0, 0.5, 0], (g) => {
        g.add(lathe([[0, -0.1], [0.38, -0.1], [0.5, 0.06], [0.54, 0.26], [0.53, 0.46], [0.47, 0.66], [0.32, 0.8], [0, 0.84]], 26, 0, true), coat, { s: [1, 1, 0.84] });
        g.add(lathe([[0, -0.16], [0.4, -0.16], [0.45, -0.1], [0.44, 0], [0, 0]], 24, 0, true), trim, { s: [1, 1, 0.84] });
        g.shade(-0.16, 0.25, 0.75);
        // Open bomber jacket over a sale-day T-shirt.
        g.add(ball(18), C.white, { p: [0, 0.35, 0.17], s: [0.36, 0.5, 0.31] });
        g.add(tube([[-0.2, 0.74, 0.27], [-0.27, 0.45, 0.4], [-0.25, 0.08, 0.38]], 0.034, 8), trim).add(tube([[0.2, 0.74, 0.27], [0.27, 0.45, 0.4], [0.25, 0.08, 0.38]], 0.034, 8), trim);
        g.add(torus(0.25, 0.075, 20, 8), trim, { p: [0, 0.79, 0.02] });
        // A burst price tag on the shirt.
        for (let k = 0; k < 8; k++) g.add(rbox(0.2, 0.2, 0.03, 0.01, 1), C.red, { p: [0, 0.36, 0.488], r: [-0.04, 0, k * 0.196] });
        g.add(ball(8), C.white, { p: [0.045, 0.405, 0.505], s: [0.03, 0.03, 0.012] }).add(ball(8), C.white, { p: [-0.045, 0.315, 0.505], s: [0.03, 0.03, 0.012] }).add(rbox(0.026, 0.17, 0.02, 0.008, 1), C.white, { p: [0, 0.36, 0.508], r: [0, 0, 0.65] });
      }),
      head: part([0, 1.33, 0], (g) => {
        g.add(ball(22), C.skin, { p: [0, 0.2, 0.02], s: [0.285, 0.265, 0.26] });
        g.add(ball(18), '#b98468', { p: [0, 0.09, 0.055], s: [0.25, 0.155, 0.232] }); // four days of stubble
        for (const k of [-1, 1]) g.add(ball(10), C.skin, { p: [k * 0.285, 0.19, 0], s: [0.05, 0.07, 0.045] }).add(ball(8), '#b77f86', { p: [k * 0.1, 0.158, 0.255], s: [0.056, 0.034, 0.02] });
        face(g, { y: 0.215, z: 0.262, r: 0.038, gap: 0.1, brow: '#4a2a18', browTilt: 0.5, noseR: 0.062, blush: '#e2705c' });
        g.add(rbox(0.21, 0.07, 0.05, 0.025), '#5b1220', { p: [0, 0.055, 0.268] }).add(rbox(0.18, 0.034, 0.05, 0.012), C.white, { p: [0, 0.066, 0.275] });
        // Bobble hat.
        g.add(lathe([[0.3, 0], [0.295, 0.09], [0.24, 0.2], [0.13, 0.27], [0, 0.29]], 22, 0, true), trim, { p: [0, 0.385, 0] });
        g.add(torus(0.288, 0.058, 24, 8), coat, { p: [0, 0.4, 0] }).add(ball(12), coat, { p: [0, 0.71, 0], s: 0.1 });
      }),
      ...limbs(0.23, 0.5, 0.56, 1.13, leg(0.5, 0.17, '#59616f', C.red), arm(0.6, 0.16, coat, C.skin, null, trim)),
      // The shop door, ripped off with its hinges. Built upright for an arm held forward by DOOR_ARM.
      armL: part([-0.56, 1.13, 0], (g) => {
        arm(0.6, 0.16, coat, C.skin, null, trim)(g);
        const d = new Geo(), w = 0.94, h = 1.5;
        for (const k of [-1, 1]) d.add(rbox(0.13, h, 0.1, 0.03), C.red, { p: [k * (w / 2 - 0.065), 0, 0] });
        d.add(rbox(w, 0.15, 0.1, 0.03), C.red, { p: [0, h / 2 - 0.075, 0] }).add(rbox(w, 0.36, 0.1, 0.03), C.red, { p: [0, -h / 2 + 0.18, 0] });
        d.add(rbox(w - 0.2, 1.06, 0.035, 0.01), '#bfe6f5', { p: [0, 0.1, 0] });
        d.add(rbox(w - 0.3, 0.2, 0.03, 0.02), C.deep, { p: [0, -h / 2 + 0.18, 0.05] });
        d.add(capsule(0.035, w - 0.2, 8), C.gold, { p: [0, -0.2, 0.1], r: [0, 0, Math.PI / 2] });
        // Cracked glass.
        for (const [a, l] of [[0.5, 0.3], [1.5, 0.24], [2.5, 0.3], [3.7, 0.24], [5.2, 0.3]]) d.add(rbox(l, 0.018, 0.012, 0.004, 1), C.white, { p: [0.16 + Math.cos(a) * l / 2, 0.02 + Math.sin(a) * l / 2, 0.024], r: [0, 0, a] });
        // OPEN sign, hanging crooked.
        const o = new Geo(); o.add(rbox(0.6, 0.25, 0.04, 0.02), C.white);
        const V = [-0.4, 0, 0.13, 1], T = (y, x = 0, n = 0.6) => [x, y, n, 0.15];
        const letters = [[V, [0.4, 0, 0.13, 1], T(0.43, 0, 0.9), T(-0.43, 0, 0.9)], [V, [0.33, 0.24, 0.13, 0.6], T(0.43), T(0.02)], [V, T(0.43), T(0, -0.08, 0.5), T(-0.43)], [V, [0.4, 0, 0.13, 1], [0, 0, 0.13, 1.15, 0.7]]];
        letters.forEach((l, n) => strokes(o, l, -0.2 + n * 0.135, 0, 0.024, 0.115, C.green));
        d.merge(o, { p: [-0.02, 0.4, 0.05], r: [0, 0, 0.13] });
        for (const y of [-0.45, 0.45]) d.add(rbox(0.14, 0.13, 0.05, 0.02), C.steel, { p: [-w / 2 - 0.04, y, 0], r: [0, 0, y] });
        g.merge(d, { p: [-0.24, -0.86, -0.02], r: [DOOR_ARM, 0, 0] });
      }),
      // Foam finger, pointing up when the arm is raised.
      armR: part([0.56, 1.13, 0], (g) => {
        arm(0.6, 0.16, coat, C.skin, null, trim)(g);
        const f = new Geo();
        f.add(rbox(0.5, 0.5, 0.2, 0.09), foam, { p: [0, 0.2, 0] }).add(rbox(0.19, 0.66, 0.19, 0.09), foam, { p: [-0.12, 0.66, 0] }).add(rbox(0.17, 0.36, 0.18, 0.08), foam, { p: [0.29, 0.3, 0], r: [0, 0, -0.5] });
        for (const x of [0.03, 0.17]) f.add(rbox(0.135, 0.2, 0.21, 0.06), foam, { p: [x, 0.46, 0.012] });
        for (const k of [-1, 1]) { const q = new Geo(); strokes(q, HASH, -0.09, 0, 0, 0.27, C.red); strokes(q, ONE, 0.11, 0, 0, 0.32, C.red); f.merge(q, { p: [0, 0.18, k * 0.105], r: [0, k < 0 ? Math.PI : 0, 0] }); }
        g.merge(f, { p: [0, -0.64, 0], r: [Math.PI, 0, 0] });
      }),
    },
  };
}
export const DOOR_ARM = 1.15; // how far forward the door arm is held

export function mallmother() {
  const fur = (g, y, r, n, c) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.add(ball(8), c, { p: [Math.cos(a) * r, y, Math.sin(a) * r], s: r * 0.42 }); } };
  return {
    tint: [], parts: {
      body: part([0, 0.5, 0], (g) => {
        g.add(lathe([[0, -0.32], [0.55, -0.32], [0.54, -0.22], [0.34, 0.24], [0.42, 0.56], [0.25, 0.76], [0, 0.78]], 24, 4), '#8e1552');
        fur(g, -0.3, 0.52, 16, '#f7e7d2'); fur(g, 0.68, 0.26, 10, '#f7e7d2');
        g.add(cyl(0.36, 0.355, 0.08, 22), C.black, { p: [0, 0.25, 0] }).add(rbox(0.17, 0.13, 0.05, 0.03), C.gold, { p: [0, 0.25, 0.35] });
        for (let i = 0; i < 11; i++) { const a = -1.1 + (i / 10) * 2.2; g.add(ball(10), C.white, { p: [Math.sin(a) * 0.24, 0.6 - Math.cos(a) * 0.12, 0.24 + Math.cos(a) * 0.18], s: 0.04 }); }
        g.shade(-0.36, 0.1, 0.72);
      }),
      head: part([0, 1.27, 0], (g) => {
        momHead(g, 1.35, '#f5a623');
        g.add(ball(20), '#f5a623', { p: [0, 0.62, -0.1], s: [0.34, 0.3, 0.3] }).add(ball(16), '#ffb93e', { p: [0.04, 0.82, -0.12], s: [0.23, 0.18, 0.21] });
        g.add(torus(0.3, 0.03, 20, 6), C.pink, { p: [0, 0.47, -0.05], r: [-0.15, 0, 0] });
      }),
      ...limbs(0.17, 0.44, 0.42, 1.15, leg(0.44, 0.12, C.black, '#c8102e'), (g) => {
        arm(0.6, 0.115, '#8e1552', C.skin, null, '#f7e7d2')(g);
        bag(g, 0.42, 0.5, 0.2, C.pink, C.gold, [-0.1, -0.92, 0], C.white); bag(g, 0.34, 0.4, 0.18, C.mint, C.white, [0.18, -0.86, 0.12], C.red);
      }, (g) => {
        arm(0.6, 0.115, '#8e1552', C.skin, null, '#f7e7d2')(g);
        bag(g, 0.42, 0.5, 0.2, C.gold, C.white, [0.1, -0.92, 0], C.black); bag(g, 0.34, 0.4, 0.18, C.blue, C.white, [-0.18, -0.86, 0.12], C.white);
      }),
    },
  };
}

/** Shaggy fur: overlapping tufts around a lathe-like outline [radius, y]. */
export function fur(g, rows, colors, { p = [0, 0, 0], size = 0.16, n = 11, flat = 0.9 } = {}) {
  rows.forEach(([r, y], j) => { const m = Math.max(5, Math.round(n * (0.5 + r))); for (let i = 0; i < m; i++) { const a = (i / m) * 6.283 + j * 0.4; g.add(ball(8), colors[(i + j) % colors.length], { p: [p[0] + Math.cos(a) * r, p[1] + y, p[2] + Math.sin(a) * r * flat], s: [size, size * 1.35, size] }); } });
}
export const angryEyes = (g, { y, z, gap, r = 0.05, brow, iris = C.black, white = C.white }) => {
  for (const s of [-1, 1]) {
    g.add(ball(12), white, { p: [s * gap, y, z], s: [r * 1.25, r * 1.2, r * 0.7] }).add(ball(8), iris, { p: [s * gap * 0.88, y - r * 0.1, z + r * 0.55], s: r * 0.5 });
    g.add(capsule(r * 0.42, r * 3.4, 6), brow, { p: [s * gap, y + r * 1.25, z + r * 0.4], r: [0, 0, Math.PI / 2 + s * 0.42] });
  }
};

export function fatherInLaw() {
  return {
    tint: [], parts: {
      body: part([0, 0.44, 0], (g) => {
        g.add(lathe([[0, -0.06], [0.28, -0.06], [0.42, 0.12], [0.4, 0.3], [0.29, 0.54], [0.15, 0.64], [0, 0.65]], 22, 3), '#2f6f57');
        // Argyle sweater vest.
        for (let row = 0; row < 3; row++) for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283 + (row % 2) * 0.35, r = [0.405, 0.4, 0.33][row]; g.add(rbox(0.12, 0.12, 0.03, 0.01, 1), row % 2 ? C.gold : C.red, { p: [Math.sin(a) * r, 0.1 + row * 0.15, Math.cos(a) * r], r: [0, a, 0.785] }); }
        g.add(torus(0.16, 0.05, 16, 6), C.white, { p: [0, 0.6, 0] }).add(cyl(0.29, 0.29, 0.07, 18), C.brown, { p: [0, -0.04, 0] });
        g.shade(-0.1, 0.16, 0.72);
      }),
      head: part([0, 1.06, 0], (g) => {
        g.add(ball(20), C.skin, { p: [0, 0.2, 0], s: [0.24, 0.235, 0.22] });
        face(g, { y: 0.23, z: 0.2, r: 0.032, gap: 0.085, brow: '#c9c6c0', browTilt: 0.4, nose: '#ee9a80', noseR: 0.062, blush: '#ee8872' });
        g.add(tube([[-0.17, 0.09, 0.17], [-0.08, 0.13, 0.225], [0, 0.12, 0.235], [0.08, 0.13, 0.225], [0.17, 0.09, 0.17]], [0.015, 0.05, 0.05, 0.05, 0.015], 8), '#c9c6c0');
        for (const s of [-1, 1]) g.add(ball(10), '#c9c6c0', { p: [s * 0.22, 0.22, -0.05], s: [0.06, 0.09, 0.1] }).add(torus(0.06, 0.01, 14, 5), C.black, { p: [s * 0.085, 0.23, 0.225], r: [Math.PI / 2, 0, 0] });
      }),
      ...limbs(0.16, 0.44, 0.36, 0.92, leg(0.44, 0.1, '#c2a878', C.brown), arm(0.46, 0.09, C.white, C.skin), (g) => {
        arm(0.46, 0.09, C.white, C.skin)(g);
        g.add(cyl(0.018, 0.018, 0.95, 8, 0), C.steel, { p: [0, -0.86, 0] }).add(rbox(0.09, 0.1, 0.24, 0.035), C.steel, { p: [0, -1.33, 0.08] }).add(cyl(0.03, 0.03, 0.22, 8), C.black, { p: [0, -0.46, 0] });
      }),
    },
  };
}

export function motherInLaw() {
  return {
    tint: [], parts: {
      body: part([0, 0.44, 0], (g) => {
        g.add(lathe([[0, -0.3], [0.4, -0.3], [0.38, -0.2], [0.27, 0.16], [0.33, 0.42], [0.2, 0.6], [0, 0.62]], 22, 3), '#3d59a8');
        for (let i = 0; i < 26; i++) { const a = i * 2.4, y = -0.24 + (i / 26) * 0.66, r = y < 0.14 ? 0.39 - (y + 0.24) * 0.3 : 0.28 + (y - 0.14) * 0.16; g.add(ball(6), i % 2 ? C.pink : C.white, { p: [Math.cos(a) * r, y, Math.sin(a) * r], s: 0.035 }); }
        g.add(torus(0.19, 0.055, 18, 8), C.cream, { p: [0, 0.54, 0.01] });
        for (let i = 0; i < 9; i++) { const a = -1 + i * 0.25; g.add(ball(8), C.white, { p: [Math.sin(a) * 0.19, 0.49 - Math.cos(a) * 0.06, 0.12 + Math.cos(a) * 0.17], s: 0.03 }); }
        g.shade(-0.34, 0.04, 0.72);
      }),
      head: part([0, 1.05, 0], (g) => {
        g.add(ball(20), C.skin, { p: [0, 0.2, 0], s: [0.2, 0.215, 0.195] });
        face(g, { y: 0.21, z: 0.182, r: 0.03, gap: 0.078, brow: '#6c5a86', browTilt: 0.55, noseR: 0.034, blush: '#e97a8c' });
        g.add(tube([[-0.06, 0.075, 0.175], [0, 0.1, 0.19], [0.06, 0.075, 0.175]], 0.016, 6, { smooth: 2 }), '#c8102e');
        for (const s of [-1, 1]) { g.add(tube([[s * 0.02, 0.2, 0.2], [s * 0.08, 0.17, 0.215], [s * 0.15, 0.24, 0.19], [s * 0.08, 0.25, 0.21], [s * 0.02, 0.2, 0.2]], 0.01, 5), C.red); }
        fur(g, [[0.2, 0.26], [0.2, 0.36], [0.14, 0.45], [0.04, 0.5]], ['#b9a5df', '#a892d3'], { size: 0.085, n: 14, p: [0, 0, -0.035] });
      }),
      ...limbs(0.13, 0.4, 0.31, 0.92, leg(0.4, 0.085, '#e8c5a6', '#3d59a8'), (g) => {
        arm(0.42, 0.075, '#3d59a8', C.skin, null, C.white)(g);
      }, (g) => {
        arm(0.42, 0.075, '#3d59a8', C.skin, null, C.white)(g);
        // The casserole. Nobody asked.
        g.add(rbox(0.5, 0.15, 0.34, 0.06), C.white, { p: [0, -0.5, 0.05] }).add(rbox(0.43, 0.06, 0.28, 0.025), '#d98f2c', { p: [0, -0.42, 0.05] });
      }),
    },
  };
}

export function scrooge() {
  return {
    tint: [], parts: {
      body: part([0, 0.5, 0], (g) => {
        g.add(lathe([[0, -0.22], [0.3, -0.24], [0.26, 0], [0.2, 0.2], [0.24, 0.46], [0.14, 0.62], [0, 0.64]], 20, 3), '#2b2f45');
        g.add(rbox(0.2, 0.42, 0.1, 0.04), '#7a1f3d', { p: [0, 0.3, 0.17] }).add(tube([[-0.1, 0.18, 0.23], [0, 0.13, 0.25], [0.12, 0.2, 0.23]], 0.012, 5), C.gold);
        for (const y of [0.22, 0.32, 0.42]) g.add(ball(8), C.gold, { p: [0, y, 0.225], s: 0.022 });
        g.add(torus(0.15, 0.065, 16, 8), C.green, { p: [0, 0.6, 0] }).add(rbox(0.12, 0.42, 0.06, 0.03), C.green, { p: [-0.12, 0.38, 0.2], r: [0.05, 0, -0.1] });
        g.shade(-0.28, 0.1, 0.75);
      }),
      head: part([0, 1.16, 0], (g) => {
        g.add(ball(20), '#f0c9a8', { p: [0, 0.2, 0], s: [0.17, 0.23, 0.18] });
        face(g, { y: 0.24, z: 0.162, r: 0.026, gap: 0.066, brow: C.white, browTilt: 0.6, nose: null });
        g.add(tube([[0, 0.24, 0.16], [0, 0.19, 0.27], [0, 0.13, 0.27]], [0.035, 0.042, 0.015], 8), '#eab190');
        g.add(tube([[-0.055, 0.06, 0.155], [0, 0.085, 0.17], [0.055, 0.06, 0.155]], 0.012, 5, { smooth: 2 }), '#5b1220').add(ball(10), '#f0c9a8', { p: [0, 0.0, 0.1], s: [0.06, 0.06, 0.07] });
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) g.add(ball(8), C.white, { p: [s * (0.165 + 0.02 * (i % 2)), 0.27 - i * 0.07, 0.02 + i * 0.015], s: 0.055 });
        g.add(cyl(0.29, 0.29, 0.035, 22), C.black, { p: [0, 0.37, 0] }).add(cyl(0.175, 0.205, 0.46, 20, 0.03), C.black, { p: [0, 0.6, 0] }).add(cyl(0.182, 0.18, 0.08, 20), '#7a1f3d', { p: [0, 0.43, 0] });
      }),
      ...limbs(0.11, 0.5, 0.26, 1.0, leg(0.5, 0.066, '#565c78', C.black), (g) => {
        arm(0.5, 0.07, '#2b2f45', '#f0c9a8', null, C.white)(g);
        g.add(lathe([[0, -0.2], [0.17, -0.17], [0.19, 0], [0.09, 0.14], [0.13, 0.22]], 14, 3), '#9a7a45', { p: [0, -0.68, 0] }).add(torus(0.09, 0.022, 12, 6), C.gold, { p: [0, -0.54, 0] });
      }, (g) => { arm(0.5, 0.07, '#2b2f45', '#f0c9a8', null, C.white)(g); g.add(cyl(0.022, 0.022, 0.95, 8, 0), C.brown, { p: [0, -0.8, 0] }).add(ball(12), C.gold, { p: [0, -0.36, 0.02], s: 0.055 }); }),
    },
  };
}

/** A teal, horned mountain hermit with a grudge and a borrowed sack. */
export function grumbler() {
  const T = ['#2e9c93', '#268a86', '#3aaea0'];
  return {
    tint: [], parts: {
      body: part([0, 0.4, 0], (g) => {
        g.add(ball(18), T[1], { p: [0, 0.26, 0], s: [0.42, 0.46, 0.38] });
        fur(g, [[0.32, -0.1], [0.42, 0.06], [0.44, 0.22], [0.4, 0.38], [0.3, 0.54], [0.18, 0.66]], T, { size: 0.12, n: 15 });
        g.add(ball(16), '#a7dfd0', { p: [0, 0.2, 0.25], s: [0.25, 0.29, 0.2] });
        g.add(lathe([[0, -0.32], [0.26, -0.3], [0.38, -0.06], [0.32, 0.18], [0.14, 0.34], [0.2, 0.46], [0, 0.42]], 16, 3), '#7c3355', { p: [0.1, 0.42, -0.5], r: [0.2, 0, -0.15] });
        gift(g, 0.2, 0.2, 0.2, C.red, C.gold, [0.08, 0.92, -0.44], [0.3, 0.5, 0.2]);
        g.shade(-0.2, 0.12, 0.75);
      }),
      head: part([0, 1.02, 0], (g) => {
        g.add(ball(18), T[0], { p: [0, 0.18, 0], s: [0.29, 0.25, 0.25] });
        fur(g, [[0.25, 0.08], [0.26, 0.22], [0.17, 0.36], [0.06, 0.42]], T, { size: 0.09, n: 14 });
        g.add(ball(14), '#a7dfd0', { p: [0, 0.14, 0.19], s: [0.2, 0.15, 0.1] });
        angryEyes(g, { y: 0.24, z: 0.245, gap: 0.095, r: 0.052, brow: '#15504d', white: '#ffe98a' });
        g.add(ball(12), '#ef6a8a', { p: [0, 0.165, 0.31], s: [0.075, 0.058, 0.06] });
        g.add(tube([[-0.13, 0.04, 0.26], [0, 0.08, 0.3], [0.13, 0.04, 0.26]], 0.017, 6), '#15302f');
        for (const s of [-1, 1]) { g.add(cyl(0.024, 0, 0.09, 7, 0), C.white, { p: [s * 0.07, 0.11, 0.29] }); g.add(tube([[s * 0.16, 0.36, 0], [s * 0.28, 0.46, 0], [s * 0.29, 0.6, 0.03]], [0.055, 0.045, 0.012], 8), '#f0dcae'); }
      }),
      ...limbs(0.19, 0.4, 0.4, 0.94, (g) => { leg(0.4, 0.13, T[1], '#1c6a66')(g); }, (g) => { arm(0.62, 0.11, T[0], '#a7dfd0')(g); for (let i = 0; i < 6; i++) g.add(ball(8), T[i % 3], { p: [Math.cos(i * 2.4) * 0.08, -0.08 - i * 0.07, Math.sin(i * 2.4) * 0.08], s: 0.085 }); }),
    },
  };
}

export function krampus() {
  const F = ['#4a3038', '#3b252d', '#573a40'];
  return {
    tint: [], parts: {
      body: part([0, 0.54, 0], (g) => {
        g.add(lathe([[0, -0.1], [0.27, -0.08], [0.3, 0.14], [0.36, 0.42], [0.22, 0.62], [0, 0.65]], 18, 3), F[1]);
        fur(g, [[0.29, -0.08], [0.3, 0.06], [0.33, 0.52], [0.24, 0.62]], F, { size: 0.1, n: 15 });
        g.add(cyl(0.325, 0.32, 0.09, 18), C.red, { p: [0, 0.18, 0] }).add(rbox(0.14, 0.13, 0.05, 0.03), C.gold, { p: [0, 0.18, 0.32] });
        for (const s of [-1, 1]) for (let i = 0; i < 7; i++) g.add(torus(0.04, 0.014, 10, 5), C.steel, { p: [s * (0.3 - i * 0.09), 0.55 - i * 0.055, 0.2 + Math.sin((i / 6) * 3.1) * 0.12], r: [i % 2 ? 1.57 : 0, 0, 0.6 * s] });
        // Wicker basket of coal.
        g.add(cyl(0.2, 0.27, 0.5, 14), '#8a5a2c', { p: [0, 0.32, -0.46] }).add(torus(0.265, 0.035, 18, 6), '#a8713a', { p: [0, 0.57, -0.46] });
        for (let i = 0; i < 6; i++) g.add(rbox(0.16, 0.14, 0.15, 0.05), C.black, { p: [Math.cos(i * 1.2) * 0.12, 0.62 + (i % 2) * 0.06, -0.46 + Math.sin(i * 1.2) * 0.12], r: [i, i * 2, 0] });
      }),
      head: part([0, 1.2, 0], (g) => {
        g.add(ball(18), '#8c4a42', { p: [0, 0.17, 0], s: [0.21, 0.23, 0.2] }).add(ball(12), '#a25a4e', { p: [0, 0.08, 0.15], s: [0.13, 0.1, 0.11] });
        angryEyes(g, { y: 0.22, z: 0.175, gap: 0.082, r: 0.042, brow: '#1d1014', white: '#ffd84a' });
        fur(g, [[0.2, 0.22], [0.19, 0.34], [0.1, 0.42]], F, { size: 0.085, n: 14, p: [0, 0, -0.06] });
        for (let i = 0; i < 3; i++) g.add(ball(8), F[i], { p: [0, -0.05 - i * 0.06, 0.13 - i * 0.01], s: 0.075 - i * 0.015 });
        g.add(tube([[0, 0.045, 0.23], [0.01, -0.04, 0.32], [0.05, -0.16, 0.33], [0.1, -0.18, 0.3]], [0.03, 0.036, 0.032, 0.012], 8), '#f0304a');
        for (const s of [-1, 1]) { g.add(tube([[s * 0.12, 0.34, 0], [s * 0.26, 0.52, -0.08], [s * 0.3, 0.76, -0.2], [s * 0.2, 0.94, -0.18]], [0.065, 0.058, 0.042, 0.01], 9), '#d9c7a3'); g.add(cyl(0, 0.022, 0.08, 6, 0), C.white, { p: [s * 0.06, 0.035, 0.235] }); }
      }),
      ...limbs(0.16, 0.54, 0.38, 1.08, (g) => { g.add(tube([[0, 0.02, 0], [0, -0.2, 0.08], [0, -0.34, -0.06], [0, -0.48, 0.02]], [0.14, 0.12, 0.065, 0.07], 10), F[0]).add(rbox(0.16, 0.12, 0.2, 0.05), C.black, { p: [0, -0.48, 0.04] }); }, arm(0.56, 0.095, F[0], '#8c4a42'), (g) => {
        arm(0.56, 0.095, F[0], '#8c4a42')(g);
        for (let i = 0; i < 9; i++) g.add(torus(0.055, 0.018, 10, 5), C.steel, { p: [0, -0.6 - i * 0.075, 0], r: [Math.PI / 2, i % 2 ? 1.57 : 0, 0] });
      }),
    },
  };
}

function mouseHead(g, s, fur_, crown) {
  g.add(ball(18), fur_, { p: [0, 0.18 * s, 0], s: [0.21 * s, 0.2 * s, 0.21 * s] }).add(lathe([[0.14, 0], [0.09, 0.14], [0.03, 0.24], [0, 0.25]], 12, 3), fur_, { p: [0, 0.13 * s, 0.1 * s], r: [Math.PI / 2, 0, 0], s });
  g.add(ball(10), C.pink, { p: [0, 0.13 * s, 0.35 * s], s: 0.036 * s });
  for (const q of [-1, 1]) {
    g.add(ball(14), fur_, { p: [q * 0.19 * s, 0.38 * s, -0.04 * s], s: [0.14 * s, 0.14 * s, 0.04 * s] }).add(ball(12), '#f29ab0', { p: [q * 0.19 * s, 0.38 * s, -0.01 * s], s: [0.095 * s, 0.095 * s, 0.03 * s] });
    if (!crown) g.add(ball(8), C.black, { p: [q * 0.08 * s, 0.23 * s, 0.17 * s], s: 0.032 * s });
    for (const k of [-1, 1]) g.add(capsule(0.006 * s, 0.17 * s, 4), C.white, { p: [q * 0.12 * s, (0.13 + k * 0.02) * s, 0.27 * s], r: [0, q * 0.3, Math.PI / 2 + k * 0.2] });
  }
}

export function mouse() {
  return {
    tint: [], parts: {
      body: part([0, 0.18, 0], (g) => { g.add(ball(14), '#8f94a8', { p: [0, 0.13, 0], s: [0.17, 0.2, 0.16] }).add(cyl(0.18, 0.16, 0.13, 14, 0.03), C.red, { p: [0, 0.17, 0] }).add(tube([[0, 0, -0.13], [0, -0.05, -0.32], [0.1, 0.04, -0.46]], [0.026, 0.02, 0.008], 6), '#f29ab0'); g.shade(-0.08, 0.12, 0.75); }),
      head: part([0, 0.42, 0], (g) => mouseHead(g, 0.85, '#9ba0b4', false)),
      ...limbs(0.075, 0.18, 0.15, 0.4, leg(0.18, 0.05, '#8f94a8', '#f29ab0'), arm(0.2, 0.045, C.red, '#f29ab0')),
    },
  };
}

export function mouseking() {
  return {
    tint: [], parts: {
      body: part([0, 0.44, 0], (g) => {
        g.add(lathe([[0, -0.08], [0.31, -0.07], [0.35, 0.12], [0.28, 0.4], [0.15, 0.56], [0, 0.57]], 20, 3), C.red);
        g.add(rbox(0.13, 0.42, 0.06, 0.03), C.white, { p: [0, 0.2, 0.29], r: [-0.18, 0, 0] });
        for (const y of [0.08, 0.2, 0.32]) for (const s of [-1, 1]) g.add(ball(8), C.gold, { p: [s * 0.1, y, 0.33 - y * 0.2], s: 0.03 });
        // Ermine cape.
        g.add(lathe([[0.42, -0.36], [0.36, 0.1], [0.2, 0.5]], 20, 3), '#6a2bb0', { p: [0, 0, -0.1], s: [1, 1, 0.8] });
        for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; g.add(ball(8), i % 4 ? C.white : C.black, { p: [Math.cos(a) * 0.23, 0.5, Math.sin(a) * 0.21], s: 0.075 }); }
        g.add(tube([[0, -0.02, -0.4], [0.1, -0.24, -0.66], [0.4, -0.3, -0.72], [0.55, -0.1, -0.7]], [0.05, 0.045, 0.034, 0.012], 8), '#f29ab0');
        for (const s of [-1, 1]) g.add(ball(12), C.gold, { p: [s * 0.29, 0.44, 0], s: [0.11, 0.05, 0.11] });
        g.shade(-0.36, 0.05, 0.75);
      }),
      head: part([0, 0.98, 0], (g) => {
        mouseHead(g, 1.25, '#7f8499', true);
        angryEyes(g, { y: 0.29, z: 0.215, gap: 0.1, r: 0.05, brow: '#2d3042', white: '#ffd84a' });
        g.add(cyl(0.17, 0.2, 0.1, 18), C.gold, { p: [0, 0.48, -0.01] });
        for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.add(cyl(0.05, 0, 0.17, 6, 0), C.gold, { p: [Math.cos(a) * 0.17, 0.6, Math.sin(a) * 0.17 - 0.01] }).add(ball(8), i % 2 ? C.red : C.blue, { p: [Math.cos(a) * 0.18, 0.69, Math.sin(a) * 0.18 - 0.01], s: 0.03 }); }
      }),
      ...limbs(0.15, 0.44, 0.31, 0.88, leg(0.44, 0.1, C.white, C.black), arm(0.46, 0.085, C.red, C.white, null, C.gold), (g) => {
        arm(0.46, 0.085, C.red, C.white, null, C.gold)(g);
        g.add(tube([[0, -0.48, 0], [0, -0.8, 0.03], [0, -1.12, 0.14], [0, -1.3, 0.27]], [0.035, 0.035, 0.028, 0.006], 6), C.steel).add(torus(0.085, 0.022, 14, 6), C.gold, { p: [0, -0.46, 0] });
      }),
    },
  };
}

export function yeti() {
  const W = ['#f3f8ff', '#dbe9fb', '#e8f2ff'];
  return {
    tint: [], parts: {
      body: part([0, 0.44, 0], (g) => {
        g.add(ball(18), W[1], { p: [0, 0.32, 0], s: [0.46, 0.46, 0.4] });
        fur(g, [[0.32, -0.08], [0.43, 0.1], [0.49, 0.28], [0.46, 0.46], [0.36, 0.62], [0.2, 0.72]], W, { size: 0.135, n: 15 });
        g.add(ball(16), '#8fc4ee', { p: [0, 0.3, 0.3], s: [0.25, 0.26, 0.16] });
        g.add(torus(0.3, 0.06, 20, 8), C.pink, { p: [0, 0.7, 0] }).add(rbox(0.14, 0.4, 0.08, 0.035), C.pink, { p: [0.17, 0.5, 0.38], r: [-0.1, 0, 0.12] });
        g.shade(-0.2, 0.14, 0.78);
      }),
      head: part([0, 1.12, 0], (g) => {
        g.add(ball(18), W[0], { p: [0, 0.2, 0], s: [0.3, 0.28, 0.26] });
        fur(g, [[0.27, 0.1], [0.28, 0.24], [0.2, 0.4], [0.08, 0.48]], W, { size: 0.1, n: 15, p: [0, 0, -0.03] });
        g.add(ball(16), '#6fb0e6', { p: [0, 0.18, 0.15], s: [0.22, 0.19, 0.14] });
        angryEyes(g, { y: 0.24, z: 0.27, gap: 0.09, r: 0.05, brow: '#c4dcf4', iris: '#12306a' });
        g.add(ball(10), '#2f6fb4', { p: [0, 0.16, 0.3], s: [0.05, 0.035, 0.03] }).add(rbox(0.2, 0.07, 0.05, 0.03), '#153a66', { p: [0, 0.075, 0.265] });
        for (const s of [-1, 1]) { g.add(cyl(0.02, 0, 0.09, 6, 0), C.white, { p: [s * 0.075, 0.09, 0.295] }); g.add(tube([[s * 0.2, 0.38, 0], [s * 0.36, 0.44, 0], [s * 0.42, 0.62, 0.05]], [0.07, 0.055, 0.01], 7), '#8fdcff'); }
      }),
      ...limbs(0.22, 0.44, 0.47, 1.0, leg(0.44, 0.16, W[1], '#6fb0e6'), (g) => { arm(0.74, 0.14, W[1], '#6fb0e6')(g); for (let i = 0; i < 8; i++) g.add(ball(8), W[i % 3], { p: [Math.cos(i * 2.4) * 0.11, -0.04 - i * 0.065, Math.sin(i * 2.4) * 0.11], s: 0.105 }); }),
    },
  };
}

export function drone() {
  return {
    tint: [], hover: true, parts: {
      body: part([0, 0.7, 0], (g) => {
        g.add(rbox(0.8, 0.42, 0.7, 0.14), '#f2f4fa', { p: [0, 0, 0] }).add(rbox(0.82, 0.12, 0.72, 0.05), C.orange, { p: [0, -0.02, 0] });
        g.add(cyl(0.2, 0.2, 0.1, 22), C.black, { p: [0, 0.02, 0.35], r: [Math.PI / 2, 0, 0] });
        for (const x of [-1, 1]) for (const z of [-1, 1]) {
          g.add(tube([[x * 0.3, 0.1, z * 0.25], [x * 0.62, 0.22, z * 0.45]], 0.045, 8, { smooth: 1 }), '#3a4260').add(cyl(0.08, 0.08, 0.16, 12), '#3a4260', { p: [x * 0.64, 0.26, z * 0.46] });
          g.add(torus(0.3, 0.028, 22, 6), C.orange, { p: [x * 0.64, 0.34, z * 0.46] });
          for (const r of [0.4, 1.97]) g.add(rbox(0.54, 0.012, 0.05, 0.005, 1), '#9aa3bd', { p: [x * 0.64, 0.36, z * 0.46], r: [0, r + x, 0] });
        }
        // The parcel, on straps.
        for (const s of [-1, 1]) g.add(cyl(0.015, 0.015, 0.3, 6, 0), C.black, { p: [s * 0.2, -0.32, 0] });
        g.add(rbox(0.56, 0.42, 0.5, 0.035), C.card, { p: [0, -0.62, 0] }).add(rbox(0.12, 0.43, 0.51, 0.01, 1), C.tape, { p: [0, -0.62, 0] });
        // A Santa hat somebody taped on.
        g.add(tube([[0, 0.2, 0], [0.02, 0.42, 0], [0.14, 0.56, -0.05], [0.28, 0.5, -0.08]], [0.2, 0.13, 0.07, 0.02], 12), C.red).add(torus(0.2, 0.05, 18, 8), C.white, { p: [0, 0.22, 0] }).add(ball(10), C.white, { p: [0.3, 0.49, -0.08], s: 0.065 });
      }, (g) => {
        g.add(ball(16), '#ff2e3e', { p: [0, 0.02, 0.4], s: [0.12, 0.12, 0.05], k: 3 });
        for (const x of [-1, 1]) g.add(ball(8), x > 0 ? '#3dff8a' : '#ff3d4e', { p: [x * 0.64, 0.26, 0.56], s: 0.035, k: 3 });
      }),
    },
  };
}

export function golem() {
  const G = '#b06a2c', I = '#fff7ee', icing = (g, pts, r = 0.02) => g.add(tube(pts, r, 6), I);
  return {
    tint: [], parts: {
      body: part([0, 0.42, 0], (g) => {
        g.add(rbox(0.62, 0.66, 0.26, 0.12), G, { p: [0, 0.27, 0] });
        icing(g, Array.from({ length: 9 }, (_, i) => [-0.26 + i * 0.065, 0.02 + (i % 2) * 0.045, 0.135]));
        for (const [y, c] of [[0.44, C.red], [0.3, C.green], [0.16, C.purple]]) g.add(ball(12), c, { p: [0, y, 0.14], s: [0.055, 0.055, 0.045] });
        // The crack he will break along.
        g.add(tube([[-0.05, 0.6, 0.131], [0.06, 0.48, 0.134], [-0.09, 0.36, 0.134], [0.09, 0.22, 0.134], [-0.02, -0.04, 0.13]], 0.012, 4, { smooth: 1 }), '#5e3310');
        for (const s of [-1, 1]) g.add(torus(0.085, 0.036, 12, 6), C.red, { p: [s * 0.09, 0.59, 0.15], r: [Math.PI / 2, 0, s * 0.4], s: [1.2, 1, 0.8] });
        g.shade(-0.1, 0.2, 0.78);
      }),
      head: part([0, 1.02, 0], (g) => {
        g.add(cyl(0.34, 0.34, 0.24, 26, 0.09), G, { p: [0, 0.24, 0], r: [Math.PI / 2, 0, 0] });
        // A bite is already missing.
        for (const [x, y] of [[0.24, 0.5], [0.33, 0.4], [0.16, 0.58]]) g.add(ball(10), '#8a4f1c', { p: [x, y, 0], s: [0.075, 0.075, 0.125] });
        for (const s of [-1, 1]) { g.add(ball(12), I, { p: [s * 0.12, 0.29, 0.12], s: [0.062, 0.062, 0.03] }).add(ball(8), C.black, { p: [s * 0.11, 0.285, 0.145], s: 0.028 }); icing(g, [[s * 0.2, 0.41, 0.125], [s * 0.05, 0.35, 0.13]], 0.022); }
        icing(g, [[-0.17, 0.09, 0.125], [-0.1, 0.15, 0.13], [-0.03, 0.09, 0.13], [0.04, 0.15, 0.13], [0.11, 0.09, 0.13], [0.17, 0.14, 0.125]], 0.018);
      }),
      ...limbs(0.17, 0.42, 0.33, 0.86, (g) => { g.add(rbox(0.26, 0.5, 0.25, 0.115), G, { p: [0, -0.18, 0] }); icing(g, [[-0.1, -0.3, 0.128], [-0.03, -0.26, 0.13], [0.03, -0.3, 0.13], [0.1, -0.26, 0.128]]); }, (g) => { g.add(rbox(0.23, 0.56, 0.24, 0.11), G, { p: [0, -0.2, 0] }); icing(g, [[-0.09, -0.36, 0.122], [-0.03, -0.32, 0.124], [0.03, -0.36, 0.124], [0.09, -0.32, 0.122]]); }),
    },
  };
}

/** The mall owner, riding a walking cash register. */
export function mega() {
  return {
    tint: [], parts: {
      body: part([0, 0.5, 0], (g) => {
        g.add(rbox(1.05, 0.6, 0.72, 0.09), '#c21f3a', { p: [0, 0.2, 0] }).add(rbox(1.1, 0.1, 0.77, 0.04), C.gold, { p: [0, 0.5, 0] }).add(rbox(1.1, 0.08, 0.77, 0.035), C.gold, { p: [0, -0.08, 0] });
        g.add(rbox(0.86, 0.17, 0.12, 0.03), '#7d0f24', { p: [0, 0.06, 0.36] }).add(rbox(0.2, 0.05, 0.08, 0.02), C.gold, { p: [0, 0.06, 0.44] });
        for (let i = 0; i < 12; i++) g.add(cyl(0.045, 0.045, 0.05, 10, 0.015), i % 4 === 3 ? C.green : C.cream, { p: [-0.3 + (i % 4) * 0.2, 0.24 + Math.floor(i / 4) * 0.09, 0.37 - Math.floor(i / 4) * 0.012], r: [Math.PI / 2 - 0.2, 0, 0] });
        g.add(rbox(0.5, 0.26, 0.14, 0.04), '#1b2140', { p: [-0.26, 0.68, 0.28] });
        // The man himself, waist up.
        g.add(lathe([[0, 0.5], [0.24, 0.5], [0.26, 0.66], [0.18, 0.86], [0, 0.9]], 18, 3), '#23264a', { p: [0.14, 0, -0.06] }).add(cyl(0.02, 0.05, 0.22, 6, 0), C.gold, { p: [0.14, 0.74, 0.16], r: [-0.15, 0, 0] });
        g.shade(-0.14, 0.2, 0.72);
      }, (g) => { for (let i = 0; i < 3; i++) g.add(rbox(0.1, 0.15, 0.02, 0.01, 1), '#4dff9a', { p: [-0.4 + i * 0.14, 0.68, 0.36], k: 2.2 }); }),
      head: part([0.14, 1.36, -0.06], (g) => {
        g.add(ball(20), C.skin, { p: [0, 0.17, 0], s: [0.215, 0.21, 0.2] });
        face(g, { y: 0.2, z: 0.183, r: 0.03, gap: 0.08, brow: C.black, browTilt: 0.55, noseR: 0.05, blush: '#ea7d6a' });
        g.add(tube([[-0.13, 0.11, 0.17], [0, 0.09, 0.22], [0.13, 0.11, 0.17]], [0.01, 0.034, 0.01], 7), C.black).add(rbox(0.13, 0.04, 0.03, 0.012, 1), C.white, { p: [0, 0.04, 0.185] });
        g.add(torus(0.058, 0.012, 16, 5), C.gold, { p: [0.08, 0.2, 0.205], r: [Math.PI / 2, 0, 0] });
        g.add(cyl(0.29, 0.29, 0.035, 22), C.gold, { p: [0, 0.33, 0] }).add(cyl(0.19, 0.2, 0.32, 20, 0.03), C.gold, { p: [0, 0.5, 0] }).add(cyl(0.205, 0.203, 0.07, 20), C.red, { p: [0, 0.38, 0] });
      }),
      ...limbs(0.32, 0.46, 0.62, 0.94, (g) => { g.add(cyl(0.09, 0.09, 0.34, 12), C.steel, { p: [0, -0.12, 0] }).add(ball(12), C.gold, { p: [0, 0, 0], s: 0.13 }).add(rbox(0.32, 0.15, 0.46, 0.06), '#3a4260', { p: [0, -0.37, 0.05] }); }, (g) => {
        // Claw-machine arms.
        g.add(ball(12), C.gold, { s: 0.14 }).add(cyl(0.075, 0.075, 0.48, 12), C.steel, { p: [0, -0.28, 0] }).add(cyl(0.13, 0.1, 0.1, 14), C.gold, { p: [0, -0.54, 0] });
        for (let i = 0; i < 3; i++) { const a = i * 2.094; g.add(tube([[Math.cos(a) * 0.08, -0.58, Math.sin(a) * 0.08], [Math.cos(a) * 0.24, -0.72, Math.sin(a) * 0.24], [Math.cos(a) * 0.1, -0.92, Math.sin(a) * 0.1]], [0.045, 0.04, 0.015], 7), C.steel); }
      }),
    },
  };
}

// ---- hell, and help ------------------------------------------------------
export const horns = (g, y, w, h, color = C.cream, z = 0) => { for (const s of [-1, 1]) g.add(tube([[s * w * 0.55, y, z], [s * w, y + h * 0.35, z], [s * w * 1.05, y + h * 0.75, z - 0.02], [s * w * 0.8, y + h, z]], [h * 0.17, h * 0.15, h * 0.1, h * 0.02], 9), color); };
const tail = (g, color, y, z, s = 1) => { g.add(tube([[0, y, z], [0.05 * s, y - 0.12 * s, z - 0.2 * s], [0.22 * s, y - 0.02 * s, z - 0.36 * s], [0.3 * s, y + 0.18 * s, z - 0.34 * s]], [0.035 * s, 0.03 * s, 0.022 * s, 0.014 * s], 7), color).add(cyl(0.075 * s, 0, 0.13 * s, 4, 0), color, { p: [0.31 * s, y + 0.25 * s, z - 0.34 * s] }); };
/** A bat wing reaching out along x from its pivot; `s` is the side. */
const wing = (s, len, skin, bone) => (g) => {
  const tip = [s * len, len * 0.28, -0.05], ribs = [[s * len * 0.98, -len * 0.1, -0.08], [s * len * 0.66, -len * 0.34, -0.06], [s * len * 0.34, -len * 0.36, -0.03]], root = [0, -len * 0.16, 0], el = [s * len * 0.42, len * 0.34, 0];
  const tri = (a, b, c) => { for (const f of [1, -1]) { const k = g.pos.length / 3, q = f > 0 ? [a, b, c] : [a, c, b]; for (const v of q) { g.pos.push(...v); g.nor.push(0, 0.25, f * 0.97 * s); g.col.push(...rgb(skin), 1); } g.idx.push(k, k + 1, k + 2); } };
  tri(el, tip, ribs[0]); tri(el, ribs[0], ribs[1]); tri(el, ribs[1], ribs[2]); tri(el, ribs[2], root); tri(el, root, [0, 0, 0]);
  g.add(tube([[0, 0, 0], el, tip], [len * 0.06, len * 0.05, len * 0.02], 7, { smooth: 2 }), bone);
  for (const r of ribs) g.add(tube([el, r], [len * 0.035, len * 0.012], 5, { smooth: 1 }), bone);
};

export function imp() {
  const R = '#d8352b', D = '#9c1c22';
  return {
    tint: [], parts: {
      body: part([0, 0.32, 0], (g) => {
        g.add(lathe([[0, -0.06], [0.2, -0.05], [0.23, 0.1], [0.17, 0.3], [0, 0.36]], 14, 3), R).add(ball(10), '#f0a07a', { p: [0, 0.11, 0.1], s: [0.14, 0.15, 0.13] });
        g.add(torus(0.2, 0.032, 16, 6), C.black, { p: [0, 0.0, 0] }); tail(g, D, 0.05, -0.16, 0.9); g.shade(-0.06, 0.14, 0.75);
      }),
      head: part([0, 0.64, 0], (g) => {
        g.add(ball(16), R, { p: [0, 0.17, 0], s: [0.235, 0.21, 0.205] });
        for (const s of [-1, 1]) { g.add(cyl(0.06, 0, 0.2, 6, 0), R, { p: [s * 0.28, 0.2, 0], r: [0, 0, -s * 1.2] }); g.add(ball(10), '#ffe27a', { p: [s * 0.085, 0.2, 0.17], s: [0.055, 0.06, 0.035] }).add(ball(6), C.black, { p: [s * 0.078, 0.195, 0.2], s: 0.026 }).add(capsule(0.017, 0.12, 6), C.black, { p: [s * 0.09, 0.275, 0.18], r: [0, 0, Math.PI / 2 + s * 0.5] }); }
        g.add(tube([[-0.1, 0.1, 0.18], [0, 0.055, 0.2], [0.1, 0.1, 0.18]], 0.018, 5, { smooth: 2 }), '#4a0a10');
        horns(g, 0.31, 0.13, 0.2);
      }),
      ...limbs(0.1, 0.32, 0.22, 0.6, leg(0.32, 0.062, D, C.black), arm(0.3, 0.055, R, D), (g) => {
        arm(0.3, 0.055, R, D)(g);
        g.add(cyl(0.016, 0.016, 0.72, 6, 0), C.black, { p: [0, -0.28, 0.12], r: [Math.PI / 2, 0, 0] });
        for (const x of [-1, 0, 1]) g.add(cyl(0.02, 0, 0.17, 5, 0), C.gold, { p: [x * 0.07, -0.28, 0.55], r: [Math.PI / 2, 0, 0] });
        g.add(rbox(0.18, 0.03, 0.03, 0.01, 1), C.gold, { p: [0, -0.28, 0.46] });
      }),
    },
  };
}

export function brute() {
  const R = '#7e2f86', D = '#5b1f66';
  return {
    tint: [], parts: {
      body: part([0, 0.5, 0], (g) => {
        g.add(lathe([[0, -0.08], [0.3, -0.07], [0.38, 0.14], [0.45, 0.4], [0.3, 0.64], [0, 0.68]], 18, 3), R);
        // Shirt, tie and a customer-service badge.
        g.add(lathe([[0.39, 0.12], [0.46, 0.4], [0.33, 0.6]], 18, 2), C.white, { s: [1.02, 1, 1.03] }).add(cyl(0.02, 0.07, 0.42, 6, 0), C.red, { p: [0, 0.32, 0.46], r: [-0.1, 0, Math.PI] }).add(rbox(0.18, 0.1, 0.03, 0.015, 1), C.gold, { p: [0.2, 0.46, 0.42], r: [0, 0.4, 0] });
        tail(g, D, 0.05, -0.3, 1.4); g.shade(-0.1, 0.18, 0.75);
      }),
      head: part([0, 1.12, 0], (g) => {
        g.add(ball(16), R, { p: [0, 0.18, 0.04], s: [0.25, 0.22, 0.23] }).add(ball(12), '#9a4aa3', { p: [0, 0.08, 0.17], s: [0.2, 0.12, 0.13] });
        for (const s of [-1, 1]) { g.add(ball(10), '#ffe27a', { p: [s * 0.095, 0.23, 0.225], s: [0.055, 0.045, 0.03] }).add(ball(6), C.black, { p: [s * 0.088, 0.225, 0.25], s: 0.023 }).add(capsule(0.024, 0.15, 6), C.black, { p: [s * 0.1, 0.295, 0.225], r: [0, 0, Math.PI / 2 + s * 0.45] }).add(cyl(0.028, 0, 0.11, 6, 0), C.white, { p: [s * 0.1, 0.12, 0.28] }); }
        horns(g, 0.3, 0.27, 0.42, '#f0dcae');
      }),
      ...limbs(0.18, 0.5, 0.46, 1.02, leg(0.5, 0.12, '#33364f', C.black), arm(0.58, 0.12, C.white, R), (g) => {
        arm(0.58, 0.12, C.white, R)(g);
        // A rubber stamp the size of a hammer: DENIED.
        g.add(cyl(0.05, 0.05, 0.5, 10), C.brown, { p: [0, -0.6, 0.18], r: [Math.PI / 2, 0, 0] }).add(rbox(0.36, 0.28, 0.2, 0.05), C.brown, { p: [0, -0.6, 0.5] }).add(rbox(0.38, 0.3, 0.07, 0.02, 1), C.red, { p: [0, -0.6, 0.62] });
      }),
    },
  };
}

export function flimp() {
  const R = '#ff6a2b', D = '#a3271b';
  return {
    tint: [], parts: {
      body: part([0, 0, 0], (g) => {
        g.add(ball(14), R, { p: [0, 0, 0], s: [0.27, 0.27, 0.24] }).add(ball(10), '#ffd08a', { p: [0, -0.05, 0.11], s: [0.18, 0.18, 0.15] });
        for (const s of [-1, 1]) g.add(capsule(0.045, 0.2, 7), D, { p: [s * 0.1, -0.28, 0] });
        // Something heavy, about to be somebody else's problem.
        gift(g, 0.27, 0.24, 0.27, C.black, C.orange, [0, -0.48, 0], [0, 0.4, 0]); tail(g, D, 0, -0.2, 1);
      }),
      head: part([0, 0.22, 0], (g) => {
        g.add(ball(14), R, { p: [0, 0.13, 0.02], s: [0.23, 0.2, 0.2] });
        for (const s of [-1, 1]) g.add(ball(10), C.white, { p: [s * 0.09, 0.16, 0.17], s: [0.065, 0.075, 0.04] }).add(ball(6), C.black, { p: [s * 0.08, 0.145, 0.205], s: 0.032 }).add(capsule(0.018, 0.13, 6), D, { p: [s * 0.1, 0.25, 0.17], r: [0, 0, Math.PI / 2 + s * 0.45] });
        g.add(tube([[-0.1, 0.05, 0.18], [0, 0.0, 0.2], [0.1, 0.05, 0.18]], 0.02, 5, { smooth: 2 }), '#4a0a10'); horns(g, 0.27, 0.13, 0.2);
      }),
      armL: part([-0.2, 0.08, -0.08], wing(-1, 0.85, '#c23a26', D)), armR: part([0.2, 0.08, -0.08], wing(1, 0.85, '#c23a26', D)),
    },
  };
}

export function vulture() {
  const F = '#4b3a7c', D = '#33265c';
  return {
    tint: [], parts: {
      body: part([0, 0, 0], (g) => {
        g.add(ball(16), F, { p: [0, 0, -0.05], s: [0.36, 0.32, 0.48] }).add(ball(12), '#7a67b8', { p: [0, -0.07, 0.12], s: [0.26, 0.24, 0.3] });
        for (const s of [-1, 0, 1]) g.add(ball(10), D, { p: [s * 0.13, 0.02, -0.55], s: [0.085, 0.035, 0.24], r: [0, -s * 0.3, 0] });
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; g.add(ball(8), C.white, { p: [Math.cos(a) * 0.16, 0.18 + Math.sin(a) * 0.07, 0.34 + Math.sin(a) * 0.1], s: 0.09 }); }
        for (const s of [-1, 1]) g.add(cyl(0.03, 0.03, 0.24, 6, 0), C.orange, { p: [s * 0.13, -0.36, 0.05] });
        // The anvil.
        g.add(rbox(0.6, 0.15, 0.27, 0.04), '#3b4258', { p: [0, -0.5, 0.05] }).add(rbox(0.24, 0.16, 0.2, 0.04), '#3b4258', { p: [0, -0.64, 0.05] }).add(rbox(0.42, 0.09, 0.27, 0.03), '#2c3144', { p: [0, -0.75, 0.05] });
      }),
      head: part([0, 0.22, 0.42], (g) => {
        g.add(tube([[0, -0.06, -0.06], [0, 0.12, 0.06], [0, 0.26, 0.1]], [0.09, 0.075, 0.08], 9), '#ef8f86').add(ball(14), '#ef8f86', { p: [0, 0.34, 0.12], s: [0.15, 0.145, 0.17] });
        g.add(tube([[0, 0.35, 0.24], [0, 0.34, 0.4], [0, 0.2, 0.46]], [0.075, 0.06, 0.012], 8), C.gold);
        for (const s of [-1, 1]) g.add(ball(10), C.white, { p: [s * 0.085, 0.4, 0.22], s: [0.05, 0.055, 0.035] }).add(ball(6), C.black, { p: [s * 0.08, 0.39, 0.25], s: 0.023 }).add(capsule(0.018, 0.12, 6), D, { p: [s * 0.09, 0.46, 0.215], r: [0, 0, Math.PI / 2 + s * 0.5] });
        // Sale tag on a cap.
        g.add(lathe([[0.155, 0], [0.14, 0.08], [0, 0.13]], 14, 2), C.red, { p: [0, 0.43, 0.09] }).add(rbox(0.24, 0.025, 0.17, 0.01, 1), C.red, { p: [0, 0.44, 0.24] });
      }),
      armL: part([-0.28, 0.1, 0], wing(-1, 1.35, F, D)), armR: part([0.28, 0.1, 0], wing(1, 1.35, F, D)),
    },
  };
}

export function satan() {
  const R = '#e0291f', D = '#a3121a', K = '#1c1620';
  return {
    tint: [], parts: {
      body: part([0, 0.52, 0], (g) => {
        // The red suit, trimmed in black where Santa's is white.
        g.add(lathe([[0, -0.1], [0.3, -0.1], [0.29, 0.1], [0.38, 0.42], [0.27, 0.62], [0, 0.66]], 22, 3), '#c4141f').add(torus(0.31, 0.055, 22, 8), K, { p: [0, -0.08, 0] });
        g.add(cyl(0.305, 0.3, 0.09, 20), K, { p: [0, 0.08, 0] }).add(rbox(0.17, 0.14, 0.05, 0.03), C.gold, { p: [0, 0.08, 0.3] });
        g.add(tube([[0, 0.14, 0.31], [0, 0.36, 0.36], [0, 0.56, 0.26]], 0.045, 8), K);
        for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.add(ball(8), K, { p: [Math.cos(a) * 0.24, 0.6, Math.sin(a) * 0.2], s: 0.085 }); }
        // Cape.
        g.add(lathe([[0.52, -0.46], [0.42, 0.1], [0.24, 0.6]], 22, 3), D, { p: [0, 0, -0.17], s: [1, 1, 0.55] });
        tail(g, R, 0.0, -0.42, 1.8); g.shade(-0.45, 0.1, 0.72);
      }),
      head: part([0, 1.17, 0], (g) => {
        g.add(ball(22), R, { p: [0, 0.2, 0], s: [0.235, 0.255, 0.225] }).add(ball(12), R, { p: [0, 0.02, 0.09], s: [0.12, 0.09, 0.11] });
        angryEyes(g, { y: 0.25, z: 0.195, gap: 0.09, r: 0.052, brow: K, white: '#ffe14d', iris: D });
        g.add(ball(10), D, { p: [0, 0.17, 0.235], s: [0.04, 0.05, 0.045] });
        g.add(tube([[-0.14, 0.12, 0.185], [-0.05, 0.075, 0.225], [0.05, 0.075, 0.225], [0.14, 0.12, 0.185]], 0.03, 7), '#3a0509');
        for (const x of [-0.09, -0.045, 0, 0.045, 0.09]) g.add(rbox(0.038, 0.034, 0.02, 0.008, 1), C.white, { p: [x, 0.087 + Math.abs(x) * 0.18, 0.243 - Math.abs(x) * 0.2] });
        for (const s of [-1, 1]) { g.add(cyl(0.065, 0, 0.24, 7, 0), R, { p: [s * 0.3, 0.26, 0], r: [0, 0, -s * 1.15] }).add(tube([[0, 0.135, 0.245], [s * 0.07, 0.14, 0.25], [s * 0.15, 0.19, 0.2]], [0.022, 0.022, 0.006], 6), K); }
        g.add(tube([[0, -0.03, 0.17], [0, -0.13, 0.21], [0.02, -0.22, 0.19]], [0.06, 0.045, 0.008], 8), K);
        horns(g, 0.36, 0.27, 0.62, '#f2e2b8', -0.02);
        // A stolen hat, worn crooked.
        const hat = new Geo(); clausHat(hat, 0, 0.12, C.red, C.white, 1); g.merge(hat, { p: [0.03, 0.43, 0.02], r: [0, 0, -0.15] });
      }),
      ...limbs(0.16, 0.52, 0.42, 1.06, (g) => { g.add(tube([[0, 0.02, 0], [0, -0.18, 0.07], [0, -0.33, -0.05], [0, -0.46, 0.02]], [0.14, 0.115, 0.07, 0.075], 10), D).add(rbox(0.18, 0.12, 0.22, 0.05), K, { p: [0, -0.46, 0.05] }); }, arm(0.56, 0.095, '#c4141f', R, null, K), (g) => {
        arm(0.56, 0.095, '#c4141f', R, null, K)(g);
        g.add(cyl(0.028, 0.028, 1.5, 9, 0), K, { p: [0, -0.52, 0.2], r: [Math.PI / 2, 0, 0] }).add(rbox(0.42, 0.06, 0.06, 0.025), C.gold, { p: [0, -0.52, 0.95] });
        for (const x of [-1, 0, 1]) g.add(cyl(0.035, 0, x ? 0.34 : 0.44, 6, 0), C.gold, { p: [x * 0.18, -0.52, x ? 1.13 : 1.18], r: [Math.PI / 2, 0, 0] });
      }),
    },
  };
}

export function jesus() {
  const W = '#f6f1e6', S = '#b5402f', H = '#4a2c1b', skin = '#b97a50';
  return {
    tint: [], parts: {
      body: part([0, 0.4, 0], (g) => {
        g.add(lathe([[0, -0.35], [0.31, -0.35], [0.28, -0.1], [0.215, 0.18], [0.25, 0.4], [0.14, 0.55], [0, 0.57]], 22, 3), W);
        for (let i = 0; i < 9; i++) { const a = (i / 9) * 6.283; g.add(tube([[Math.sin(a) * 0.3, -0.33, Math.cos(a) * 0.3], [Math.sin(a) * 0.25, -0.05, Math.cos(a) * 0.25], [Math.sin(a) * 0.21, 0.13, Math.cos(a) * 0.21]], [0.022, 0.018, 0.006], 5), '#e4dcc9'); }
        // Sash over one shoulder, and a rope belt.
        g.add(tube([[-0.2, 0.47, -0.05], [-0.12, 0.42, 0.2], [0.06, 0.24, 0.26], [0.21, 0.08, 0.13], [0.16, 0.12, -0.18], [-0.05, 0.36, -0.22], [-0.2, 0.47, -0.05]], 0.062, 8), S).add(rbox(0.13, 0.36, 0.05, 0.025), S, { p: [0.21, -0.1, 0.17], r: [-0.12, 0.5, 0.06] });
        g.add(torus(0.225, 0.022, 20, 6), '#b98a4e', { p: [0, 0.1, 0] }); g.shade(-0.36, 0, 0.78);
      }),
      head: part([0, 0.95, 0], (g) => {
        g.add(ball(20), skin, { p: [0, 0.2, 0], s: [0.185, 0.21, 0.18] });
        face(g, { y: 0.225, z: 0.165, r: 0.028, gap: 0.07, brow: H, browTilt: -0.12, nose: skin, noseR: 0.032 });
        g.add(tube([[-0.05, 0.115, 0.172], [0, 0.1, 0.182], [0.05, 0.115, 0.172]], 0.011, 5, { smooth: 2 }), '#7a3325');
        g.add(ball(14), H, { p: [0, 0.065, 0.075], s: [0.15, 0.115, 0.125] }).add(tube([[-0.09, 0.135, 0.155], [0, 0.148, 0.182], [0.09, 0.135, 0.155]], [0.014, 0.022, 0.014], 6), H);
        // Long hair, parted in the middle.
        g.add(ball(18), H, { p: [0, 0.27, -0.04], s: [0.21, 0.18, 0.195] });
        for (const s of [-1, 1]) g.add(tube([[s * 0.05, 0.42, 0.08], [s * 0.18, 0.32, 0.08], [s * 0.2, 0.12, 0.02], [s * 0.17, -0.06, -0.02]], [0.05, 0.062, 0.062, 0.03], 8), H);
        g.add(tube([[0, 0.34, -0.17], [0, 0.12, -0.18], [0, -0.09, -0.15]], [0.13, 0.13, 0.06], 9), H);
      }, (g) => g.add(torus(0.24, 0.02, 30, 6), '#ffdf7a', { p: [0, 0.56, -0.03], r: [0.25, 0, 0], k: 2.6 })),
      ...limbs(0.1, 0.36, 0.25, 0.86, (g) => { g.add(capsule(0.055, 0.3, 8), skin, { p: [0, -0.14, 0] }).add(rbox(0.12, 0.05, 0.24, 0.02), '#8a5a30', { p: [0, -0.32, 0.04] }); }, (g) => {
        // Wide sleeves.
        g.add(lathe([[0, 0.04], [0.07, 0.03], [0.09, -0.16], [0.13, -0.3], [0.1, -0.3], [0, -0.24]], 14, 2), W).add(capsule(0.05, 0.22, 8), skin, { p: [0, -0.33, 0] }).add(ball(10), skin, { p: [0, -0.43, 0], s: 0.066 });
      }),
    },
  };
}

export const counterfeit = () => fakeSanta(true);

// ---- hand-held gear & props (single part, pivot at grip) -----------------
const single = (build, glow) => ({ tint: [], parts: { body: part([0, 0, 0], build, glow) } });

/** Five-pointed glowing tree star. */
function star(r) {
  const g = new Geo();
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; g.add(cyl(r * 0.36, 0, r, 5, 0), '#ffd85a', { p: [Math.sin(a) * r * 0.55, Math.cos(a) * r * 0.55, 0], r: [0, 0, -a], k: 2.6 }); }
  return g.add(ball(8), '#fff0b0', { s: [r * 0.42, r * 0.42, r * 0.34], k: 2.6 });
}

export const WEAPON_MODELS = {
  snowball: () => single((g) => {
    g.add(cyl(0.05, 0.065, 0.36, 12), C.blue, { p: [0, 0, 0.16], r: [Math.PI / 2, 0, 0] }).add(torus(0.062, 0.018, 14, 6), C.white, { p: [0, 0, 0.34], r: [Math.PI / 2, 0, 0] });
    g.add(ball(14), '#dff2ff', { p: [0, 0.11, 0.06], s: 0.1 }).add(rbox(0.05, 0.12, 0.06, 0.02), C.gold, { p: [0, -0.07, 0.03] });
  }),
  presents: () => single((g) => {
    g.add(lathe([[0.05, 0], [0.055, 0.2], [0.13, 0.36], [0.15, 0.38]], 14, 2), C.red, { r: [Math.PI / 2, 0, 0] }).add(torus(0.145, 0.02, 16, 6), C.gold, { p: [0, 0, 0.38], r: [Math.PI / 2, 0, 0] });
    gift(g, 0.14, 0.14, 0.14, C.green, C.white, [0, 0.12, 0.05]);
  }),
  candy: () => single((g) => {
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 6.283; g.add(stripedRod(0.026, 0.46, 7, C.red, C.white, 8), null_, { p: [Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.24], r: [Math.PI / 2, 0, 0] }); }
    g.add(cyl(0.09, 0.09, 0.1, 14), C.pine, { p: [0, 0, 0.02], r: [Math.PI / 2, 0, 0] }).add(torus(0.085, 0.016, 14, 6), C.gold, { p: [0, 0, 0.3], r: [Math.PI / 2, 0, 0] });
  }),
  fruitcake: () => single((g) => {
    g.add(cyl(0.1, 0.12, 0.36, 14), '#7a4a26', { p: [0, 0.03, 0.14], r: [Math.PI / 2, 0, 0] }).add(torus(0.115, 0.026, 16, 6), C.gold, { p: [0, 0.03, 0.32], r: [Math.PI / 2, 0, 0] });
    g.add(ball(10), C.red, { p: [0, 0.16, 0.16], s: 0.045 }).add(ball(10), C.green, { p: [0.05, 0.15, 0.1], s: 0.035 });
  }),
  lights: () => single((g) => {
    g.add(cyl(0.05, 0.05, 0.34, 12), C.pine, { p: [0, 0, 0.14], r: [Math.PI / 2, 0, 0] });
    for (const z of [0.08, 0.17, 0.26]) g.add(torus(0.075, 0.018, 14, 6), C.gold, { p: [0, 0, z], r: [Math.PI / 2, 0, 0] });
  }, (g) => { g.add(ball(12), '#ffe27a', { p: [0, 0, 0.36], s: 0.07, k: 2.4 }); ['#ff4b4b', '#4bd0ff', '#6dff7a'].forEach((c, i) => g.add(ball(8), c, { p: [0, 0.09, 0.08 + i * 0.09], s: 0.028, k: 2.2 })); }),
  nosebeam: () => single((g) => {
    g.add(cyl(0.05, 0.05, 0.26, 12), C.black, { p: [0, 0, 0.1], r: [Math.PI / 2, 0, 0] }).add(cyl(0.055, 0.1, 0.12, 14), C.red, { p: [0, 0, 0.28], r: [Math.PI / 2, 0, 0] }).add(torus(0.095, 0.015, 16, 6), C.gold, { p: [0, 0, 0.34], r: [Math.PI / 2, 0, 0] });
  }, (g) => g.add(ball(12), '#ff4a3a', { p: [0, 0, 0.34], s: [0.08, 0.08, 0.045], k: 3 })),
  halo: () => single((g) => {
    // A lantern on a short handle.
    g.add(cyl(0.02, 0.02, 0.2, 8, 0), C.brown, { p: [0, 0, 0.02], r: [Math.PI / 2, 0, 0] }).add(cyl(0.085, 0.085, 0.03, 12), C.gold, { p: [0, -0.1, 0.2] }).add(cyl(0.09, 0.03, 0.07, 12), C.gold, { p: [0, 0.12, 0.2] });
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; g.add(cyl(0.009, 0.009, 0.19, 5, 0), C.gold, { p: [Math.cos(a) * 0.075, 0, 0.2 + Math.sin(a) * 0.075] }); }
  }, (g) => g.add(ball(12), '#ffe9a0', { p: [0, 0, 0.2], s: [0.062, 0.085, 0.062], k: 3 })),
  topper: () => single((g) => {
    g.add(cyl(0.075, 0.085, 0.4, 14), C.pine, { p: [0, 0.05, 0.14], r: [Math.PI / 2 - 0.5, 0, 0] }).add(torus(0.088, 0.02, 14, 6), C.gold, { p: [0, 0.145, 0.315], r: [Math.PI / 2 - 0.5, 0, 0] }).add(rbox(0.05, 0.12, 0.06, 0.02), C.red, { p: [0, -0.06, 0.06] });
  }, (g) => g.merge(star(0.1), { p: [0, 0.19, 0.39], r: [-0.5, 0, 0] })),
  cocoa: () => single((g) => {
    g.add(cyl(0.035, 0.05, 0.34, 12), C.steel, { p: [0, 0, 0.2], r: [Math.PI / 2, 0, 0] });
    g.add(cyl(0.11, 0.12, 0.2, 16), C.red, { p: [0, 0.07, -0.02] }).add(cyl(0.1, 0.1, 0.02, 14), '#5a2d17', { p: [0, 0.17, -0.02] });
    for (const [x, z] of [[-0.03, 0.02], [0.04, -0.05], [0.02, 0.03]]) g.add(rbox(0.05, 0.04, 0.05, 0.015, 1), C.white, { p: [x, 0.19, z - 0.02] });
  }),
};

export const PROP_MODELS = {
  shot_snowball: () => single((g) => g.add(ball(12), '#f4fbff', { s: 0.13 })),
  shot_presents: () => single((g) => gift(g, 0.2, 0.2, 0.2, C.red, C.gold)),
  shot_presents2: () => single((g) => gift(g, 0.2, 0.2, 0.2, C.green, C.white)),
  shot_candy: () => single((g) => g.add(stripedRod(0.045, 0.42, 7, C.red, C.white, 8), null_, { r: [Math.PI / 2, 0, 0] })),
  shot_nut: () => single((g) => g.add(ball(10), '#8a5327', { s: [0.09, 0.09, 0.12] }).add(ball(8), '#c79057', { p: [0, 0, -0.05], s: [0.095, 0.095, 0.07] })),
  cake: () => single((g) => {
    g.add(lathe([[0.08, -0.12], [0.26, -0.12], [0.29, 0], [0.24, 0.12], [0.12, 0.14], [0.08, 0.05], [0.08, -0.12]], 18, 2), '#7a4420');
    g.add(lathe([[0.08, 0.08], [0.255, 0.07], [0.235, 0.14], [0.12, 0.165], [0.08, 0.12]], 18, 2), C.white);
    for (let i = 0; i < 6; i++) { const a = i * 1.047; g.add(ball(8), i % 2 ? C.red : C.green, { p: [Math.cos(a) * 0.18, 0.17, Math.sin(a) * 0.18], s: 0.04 }); }
  }),
  crumb: () => single((g) => g.add(rbox(0.15, 0.13, 0.14, 0.04), '#8a5028').add(ball(6), C.red, { p: [0.03, 0.07, 0.02], s: 0.03 })),
  icicle: () => single((g) => g.add(lathe([[0, -0.7], [0.07, -0.3], [0.15, 0.2], [0.1, 0.35], [0, 0.4]], 8, 0), '#bfeaff')),
  tear: () => single((g) => g.add(lathe([[0, -0.16], [0.12, -0.1], [0.15, 0.02], [0.08, 0.17], [0, 0.32]], 14, 3), '#66c8ff')),
  gift: () => single((g) => gift(g, 0.8, 0.8, 0.8, C.purple, C.gold)),
  tv: () => single((g) => g.add(rbox(1.15, 0.75, 0.3, 0.04), C.card).add(rbox(0.95, 0.56, 0.31, 0.02), '#1c2c4c').add(rbox(0.66, 0.2, 0.32, 0.02), C.gold)),
  bag: () => single((g) => bag(g, 0.75, 0.85, 0.4, C.pink, C.white, [0, 0, 0], C.white)),
  shot_star: () => single(() => {}, (g) => g.merge(star(0.3))),
  fireball: () => single((g) => g.add(ball(12), '#3a1518', { s: 0.36 }), (g) => { for (let i = 0; i < 9; i++) { const y = 1 - (i / 8) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; g.add(cyl(0.17, 0, 0.42, 5, 0), i % 2 ? '#ff7a1a' : '#ffc03a', { p: [Math.cos(a) * r * 0.36, y * 0.36, Math.sin(a) * r * 0.36], r: [Math.acos(Math.max(-1, Math.min(1, y))) * Math.sin(a), 0, -Math.acos(Math.max(-1, Math.min(1, y))) * Math.cos(a)], k: 1.9 }); } }),
  bomb: () => single((g) => gift(g, 0.42, 0.38, 0.42, C.black, C.orange), (g) => g.add(cyl(0.09, 0, 0.3, 6, 0), '#ff9a2a', { p: [0, 0.38, 0], k: 2.6 })),
  anvil: () => single((g) => g.add(rbox(1.05, 0.27, 0.48, 0.07), '#4a536e', { p: [0, 0.3, 0] }).add(cyl(0.13, 0.02, 0.4, 8), '#4a536e', { p: [0.68, 0.32, 0], r: [0, 0, -Math.PI / 2] }).add(rbox(0.42, 0.3, 0.36, 0.06), '#3b4258', { p: [0, 0.05, 0] }).add(rbox(0.76, 0.17, 0.48, 0.05), '#2c3144', { p: [0, -0.16, 0] })),
  brimstone: () => single((g) => { g.add(ball(16), '#2c1a20', { p: [0, 1, 0], s: 0.95 }); for (let i = 0; i < 12; i++) { const y = 1 - (i / 11) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; g.add(ball(6), '#46272c', { p: [Math.cos(a) * r * 0.85, 1 + y * 0.85, Math.sin(a) * r * 0.85], s: 0.28 }); } }, (g) => { for (let i = 0; i < 14; i++) { const y = 1 - (i / 13) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4 + 1; g.add(ball(6), '#ff7a1a', { p: [Math.cos(a) * r * 0.93, 1 + y * 0.93, Math.sin(a) * r * 0.93], s: 0.15, k: 2.2 }); } }),
  golfball: () => single((g) => { g.add(ball(18), C.white, { p: [0, 0.55, 0], s: 0.55 }); for (let i = 0; i < 26; i++) { const y = 1 - (i / 25) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; g.add(ball(6), '#cdd6ea', { p: [Math.cos(a) * r * 0.54, 0.55 + y * 0.54, Math.sin(a) * r * 0.54], s: 0.07 }); } }),
  casserole: () => single((g) => g.add(rbox(1.0, 0.34, 0.7, 0.13), C.white).add(rbox(0.86, 0.12, 0.56, 0.05), '#d98f2c', { p: [0, 0.17, 0] }).add(ball(8), C.green, { p: [0.2, 0.24, 0.1], s: 0.07 }).add(ball(8), C.green, { p: [-0.2, 0.24, -0.06], s: 0.07 })),
  coin: () => single((g) => g.add(cyl(0.42, 0.42, 0.14, 24, 0.04), C.gold).add(torus(0.34, 0.035, 22, 6), '#ffd873', { p: [0, 0.07, 0] }).add(rbox(0.1, 0.17, 0.4, 0.03), '#ffd873')),
  sack: () => single((g) => g.add(lathe([[0, -0.45], [0.36, -0.42], [0.5, -0.1], [0.42, 0.22], [0.17, 0.42], [0.26, 0.58], [0, 0.52]], 16, 3), '#7c3355').add(torus(0.18, 0.05, 14, 6), C.gold, { p: [0, 0.42, 0] })),
  coal: () => single((g) => g.add(rbox(0.7, 0.6, 0.64, 0.2), '#26262f').add(rbox(0.4, 0.4, 0.4, 0.12), '#33333f', { p: [0.24, 0.18, 0.1], r: [0.5, 0.6, 0.2] })),
  cheese: () => single((g) => { g.add(cyl(0.6, 0.6, 0.42, 3, 0.05), C.gold); for (const [x, y, z] of [[0.25, 0.05, 0.28], [-0.2, 0.1, 0.32], [0.1, 0.21, 0], [-0.1, 0.21, -0.1]]) g.add(ball(8), '#e0930f', { p: [x, y, z], s: 0.08 }); }),
  ice: () => single((g) => g.add(rbox(0.8, 0.8, 0.8, 0.1), '#9fdcff').add(rbox(0.5, 0.84, 0.5, 0.08), '#c9efff')),
  parcel: () => single((g) => g.add(rbox(0.85, 0.7, 0.75, 0.05), C.card).add(rbox(0.18, 0.71, 0.76, 0.01, 1), C.tape)),
  gumdrop: () => single((g) => g.add(lathe([[0, -0.38], [0.42, -0.36], [0.44, -0.2], [0.34, 0.18], [0.16, 0.4], [0, 0.43]], 18, 3), C.purple)),
  snowroll: () => single((g) => { g.add(ball(20), '#f3f8ff', { p: [0, 1.0, 0], s: 1.0 }); for (let i = 0; i < 18; i++) { const y = 1 - (i / 17) * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; g.add(ball(8), i % 6 ? '#dfeafc' : C.green, { p: [Math.cos(a) * r * 0.92, 1 + y * 0.92, Math.sin(a) * r * 0.92], s: 0.2 }); } }),
  ...Object.fromEntries(['#bfe3ff', '#ffd9a0', '#9a90c8'].map((c, i) => [`ghost${i}`, () => single((g) => {
    g.add(lathe([[0.62, 0.12], [0.5, 0.3], [0.5, 1.1], [0.38, 1.6], [0.2, 1.85], [0, 1.9]], 20, 3), c);
    for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; g.add(ball(10), c, { p: [Math.cos(a) * 0.5, 0.18, Math.sin(a) * 0.5], s: [0.17, 0.2, 0.17] }); }
    for (const s of [-1, 1]) g.add(ball(10), C.black, { p: [s * 0.16, 1.42, 0.4], s: [0.075, 0.11, 0.05] }).add(ball(12), c, { p: [s * 0.56, 0.95, 0.25], s: [0.13, 0.13, 0.26] });
    g.add(ball(10), C.black, { p: [0, 1.14, 0.46], s: [0.09, 0.13, 0.05] });
  })])),
  crate: () => single((g) => {
    g.add(rbox(1.15, 0.95, 0.95, 0.06), '#b5773c', { p: [0, 0.5, 0] });
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(rbox(0.14, 1.0, 0.14, 0.03), '#7d4b22', { p: [x * 0.54, 0.5, z * 0.44] });
    for (const y of [0.06, 0.94]) for (const z of [-1, 1]) g.add(rbox(1.2, 0.13, 0.08, 0.03), '#8f5829', { p: [0, y, z * 0.47] });
    g.add(rbox(0.26, 1.0, 1.0, 0.03), C.red, { p: [0, 0.505, 0] });
    for (const s of [-1, 1]) g.add(torus(0.16, 0.055, 14, 8), C.red, { p: [s * 0.16, 1.1, 0], r: [Math.PI / 2, 0, s * 0.5] });
    g.add(ball(10), C.gold, { p: [0, 1.05, 0], s: 0.09 });
    g.shade(0, 0.5, 0.65);
  }),
  barrier: () => single((g) => {
    for (const x of [-1, 0, 1]) { g.add(cyl(0.2, 0.17, 0.06, 18), C.gold, { p: [x * 1.02, 0.03, 0] }).add(cyl(0.042, 0.042, 0.95, 12), C.gold, { p: [x * 1.02, 0.5, 0] }).add(ball(12), C.gold, { p: [x * 1.02, 1.02, 0], s: 0.085 }); }
    for (const x of [-1, 0]) g.add(tube([[x * 1.02, 0.86, 0], [x * 1.02 + 0.5, 0.62, 0.02], [x * 1.02 + 1.02, 0.86, 0]], 0.05, 8, { smooth: 6 }), C.red);
    g.add(rbox(1.35, 0.5, 0.07, 0.04), C.red, { p: [0, 1.42, 0] }).add(rbox(1.22, 0.38, 0.08, 0.03), C.white, { p: [0, 1.42, 0] });
    for (let i = 0; i < 5; i++) g.add(rbox(0.1, 0.4, 0.085, 0.01, 1), C.red, { p: [-0.44 + i * 0.22, 1.42, 0], r: [0, 0, -0.5], s: [1, 0.85, 1] });
    g.add(cyl(0.035, 0.035, 0.3, 8), C.gold, { p: [0, 1.1, 0] });
    g.shade(0, 0.3, 0.75);
  }),
  van: () => single((g) => {
    // Front faces +Z; it is drawn rotated to drive at the squad.
    g.add(rbox(1.9, 1.5, 2.6, 0.14), C.cream, { p: [0, 1.2, -0.7] }).add(rbox(1.8, 1.0, 1.2, 0.2), C.red, { p: [0, 0.86, 0.95] });
    g.add(rbox(1.93, 0.34, 2.62, 0.05), C.red, { p: [0, 0.75, -0.7] });
    g.add(rbox(1.5, 0.52, 0.16, 0.08), '#20385f', { p: [0, 1.25, 1.16], r: [-0.5, 0, 0] }).add(rbox(1.75, 0.2, 0.2, 0.07), C.steel, { p: [0, 0.42, 1.55] });
    g.add(torus(0.24, 0.07, 18, 8), C.green, { p: [0, 0.8, 1.58], r: [Math.PI / 2, 0, 0] }).add(ball(8), C.red, { p: [0, 0.57, 1.63], s: 0.06 });
    for (const x of [-1, 1]) for (const z of [-1.4, 0.95]) g.add(cyl(0.34, 0.34, 0.24, 18, 0.05), C.black, { p: [x * 0.86, 0.34, z], r: [0, 0, Math.PI / 2] }).add(cyl(0.16, 0.16, 0.26, 12), C.steel, { p: [x * 0.87, 0.34, z], r: [0, 0, Math.PI / 2] });
    g.add(rbox(1.8, 0.16, 2.5, 0.08), C.white, { p: [0, 1.98, -0.7] });
    g.shade(0, 0.8, 0.6);
  }, (g) => { for (const x of [-1, 1]) g.add(ball(12), '#fff3c4', { p: [x * 0.62, 0.72, 1.53], s: [0.17, 0.17, 0.08], k: 4 }); }),
};

export const CHARACTERS = {
  elf, elf2: () => elf({ suit: C.red, trim: C.pine, skin: C.skin3, shoe: C.deep }), elf3: () => elf({ suit: '#1b9c86', trim: C.gold, skin: C.skin2, shoe: C.brown }), santa, mrsClaus, bryce, yampa, yampaSit, rudolf, jesus, imp, brute, flimp, vulture, satan, tot, pirate, scooter, hauler, manager, caroler, nutcracker, shopper, runner, kid, mom, fakeSanta: () => fakeSanta(false),
  returner, cart, influencer, mouse, fatherInLaw, motherInLaw, scrooge, grumbler, krampus, mouseking, yeti, drone, golem, mega, doorbuster, mallmother, counterfeit,
};
export { rgb };
