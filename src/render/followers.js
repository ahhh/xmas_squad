// Small followers that take after each day's boss, and mall shoppers who use wheelchairs.
import { Geo, ball, capsule, cyl, lathe, rbox, torus, tube } from './kit.js';
import { C, part, face, arm, leg, limbs, clausHat, bag, gift, fur, angryEyes, horns } from './characters.js';

const HIP = 0.28, NECK = 0.66;
/** A small body shared by most followers: an egg-shaped torso with a hem. */
const torso = (g, color, hem, w = 0.21) => {
  g.add(lathe([[0, -0.07], [w * 0.9, -0.07], [w, 0.06], [w * 0.86, 0.24], [w * 0.5, 0.38], [0, 0.4]], 16, 3), color);
  if (hem) g.add(torus(w * 0.93, 0.03, 16, 6), hem, { p: [0, -0.05, 0] });
};
const skull = (g, skin = C.skin, s = 0.2) => g.add(ball(16), skin, { p: [0, 0.17, 0], s: [s, s * 0.97, s * 0.92] });
const mini = (body, head, legFn, armL, armR = armL) => ({
  tint: [], parts: { body: part([0, HIP, 0], body), head: part([0, NECK, 0], head), ...limbs(0.095, HIP, 0.2, 0.58, legFn, armL, armR.build || armR), ...(armR.glow && { armR: part([0.2, 0.58, 0], armR.build, armR.glow) }) },
});
const small = (sleeve, hand, extra, cuff) => arm(0.29, 0.058, sleeve, hand, extra, cuff);

/** The Doorbuster's fans: same bobble hat, smaller foam finger. */
function superfan() {
  return mini(
    (g) => { torso(g, '#22345f', C.gold); g.add(ball(12), C.white, { p: [0, 0.15, 0.1], s: [0.12, 0.17, 0.115] }).add(cyl(0.065, 0.065, 0.02, 12, 0.005), C.red, { p: [0, 0.16, 0.215], r: [Math.PI / 2, 0, 0] }); g.shade(-0.08, 0.12, 0.78); },
    (g) => {
      skull(g); face(g, { y: 0.17, z: 0.178, r: 0.028, gap: 0.07, brow: '#4a2a18', browTilt: 0.45, noseR: 0.034, blush: '#e2705c' });
      g.add(rbox(0.12, 0.045, 0.03, 0.015), '#5b1220', { p: [0, 0.07, 0.182] });
      g.add(lathe([[0.205, 0], [0.19, 0.08], [0.1, 0.17], [0, 0.185]], 16, 3), C.gold, { p: [0, 0.25, 0] }).add(torus(0.198, 0.036, 16, 6), '#22345f', { p: [0, 0.26, 0] }).add(ball(10), '#22345f', { p: [0, 0.47, 0], s: 0.065 });
    },
    leg(HIP, 0.07, '#59616f', C.red), small('#22345f', C.skin, null, C.gold),
    small('#22345f', C.skin, (g) => g.add(rbox(0.25, 0.23, 0.11, 0.045), '#ffc21f', { p: [0, -0.39, 0] }).add(rbox(0.095, 0.32, 0.1, 0.045), '#ffc21f', { p: [0.06, -0.62, 0] }).add(rbox(0.13, 0.1, 0.115, 0.01, 1), C.red, { p: [0, -0.38, 0] }), C.gold),
  );
}

/** The Mallmother's trainees: fur-trimmed coat, huge sunglasses, a bag for each hand. */
function trainee() {
  const coat = '#8e1552', trim = '#f7e7d2', ring = (g, y, r, n) => { for (let i = 0; i < n; i++) { const a = (i / n) * 6.283; g.add(ball(7), trim, { p: [Math.cos(a) * r, y, Math.sin(a) * r], s: 0.062 }); } };
  return mini(
    (g) => { g.add(lathe([[0, -0.14], [0.27, -0.14], [0.2, 0.1], [0.19, 0.26], [0.1, 0.38], [0, 0.4]], 16, 3), coat); ring(g, -0.13, 0.25, 11); ring(g, 0.35, 0.12, 7); g.add(cyl(0.213, 0.217, 0.05, 16), C.black, { p: [0, 0.09, 0] }).add(rbox(0.08, 0.07, 0.03, 0.01), C.gold, { p: [0, 0.09, 0.215] }); g.shade(-0.14, 0.08, 0.75); },
    (g) => {
      skull(g); g.add(ball(10), '#f2c14e', { p: [0, 0.23, -0.055], s: [0.225, 0.2, 0.19] }).add(ball(10), '#f2c14e', { p: [0, 0.46, -0.05], s: [0.12, 0.11, 0.11] }).add(torus(0.085, 0.024, 12, 5), C.pink, { p: [0, 0.38, -0.05] });
      for (const s of [-1, 1]) g.add(cyl(0.078, 0.078, 0.03, 16, 0.01), '#1a1524', { p: [s * 0.083, 0.18, 0.188], r: [Math.PI / 2, 0, 0] }).add(ball(6), C.white, { p: [s * 0.083 - 0.025, 0.205, 0.206], s: [0.018, 0.018, 0.006] }).add(ball(8), C.gold, { p: [s * 0.2, 0.08, 0.02], s: 0.03 });
      g.add(ball(8), C.skin, { p: [0, 0.12, 0.195], s: 0.03 }).add(ball(8), '#d3122f', { p: [0, 0.065, 0.18], s: [0.045, 0.026, 0.02] });
    },
    leg(HIP, 0.06, C.black, C.red),
    small(coat, C.skin, (g) => bag(g, 0.24, 0.27, 0.12, C.pink, C.gold, [0, -0.46, 0.02], C.white), trim),
    small(coat, C.skin, (g) => bag(g, 0.24, 0.27, 0.12, C.mint, C.white, [0, -0.46, 0.02], C.red), trim),
  );
}

/** Counterfeit elves: wrong colours, cardboard ears, cotton-wool beard, price tag still on. */
function knockoff() {
  const suit = '#ff8a2b', trim = '#7d3fc8';
  return mini(
    (g) => { torso(g, suit, trim); g.add(cyl(0.2, 0.2, 0.045, 14), trim, { p: [0, 0.06, 0] }).add(rbox(0.09, 0.075, 0.03, 0.01), C.steel, { p: [0, 0.06, 0.2] }).add(rbox(0.11, 0.15, 0.014, 0.01, 1), C.tape, { p: [0.13, 0.2, 0.2], r: [-0.3, 0.4, -0.3] }); g.shade(-0.08, 0.12, 0.78); },
    (g) => {
      skull(g, C.skin2); face(g, { y: 0.19, z: 0.178, r: 0.028, gap: 0.075, brow: C.black, browTilt: -0.2, nose: '#e05a4a', noseR: 0.036 });
      for (const [x, y, r] of [[-0.12, 0.09, 0.06], [-0.06, 0.04, 0.07], [0.02, 0.02, 0.075], [0.1, 0.05, 0.065], [0.15, 0.1, 0.05]]) g.add(ball(8), C.white, { p: [x, y, 0.145], s: r });
      for (const s of [-1, 1]) g.add(cyl(0.075, 0, 0.2, 3, 0), C.card, { p: [s * 0.25, 0.2, 0], r: [0, 0, -s * 1.35] }).add(rbox(0.09, 0.03, 0.02, 0.005, 1), C.white, { p: [s * 0.19, 0.2, 0.09], r: [0, s * 0.8, 0.5] });
      clausHat(g, 0.27, 0.2, trim, suit, -1);
    },
    leg(HIP, 0.065, trim, C.black), small(suit, C.skin2, null, trim),
  );
}

/** Distant relatives in argyle, each with a dish nobody asked for. */
function cousin() {
  return mini(
    (g) => {
      torso(g, '#2f6f57', C.cream, 0.24);
      for (let row = 0; row < 2; row++) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + row * 0.52, r = [0.232, 0.205][row]; g.add(rbox(0.1, 0.1, 0.02, 0.005, 1), row ? C.gold : C.red, { p: [Math.sin(a) * r, 0.06 + row * 0.14, Math.cos(a) * r], r: [0, a, 0.785] }); }
      g.shade(-0.08, 0.12, 0.78);
    },
    (g) => {
      skull(g, C.skin, 0.205); face(g, { y: 0.18, z: 0.182, r: 0.027, gap: 0.075, brow: '#8a5a2c', browTilt: 0.2, nose: '#ee8a72', noseR: 0.05, blush: '#ee8872' });
      g.add(tube([[-0.06, 0.07, 0.17], [0, 0.045, 0.19], [0.06, 0.07, 0.17]], 0.012, 5, { smooth: 2 }), '#5b1220');
      // Paper cracker crown.
      g.add(cyl(0.19, 0.2, 0.09, 16, 0.01), '#b45be0', { p: [0, 0.31, 0], r: [0, 0, 0.1] });
      for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283; g.add(cyl(0.065, 0, 0.12, 4, 0), '#b45be0', { p: [Math.cos(a) * 0.175 - 0.02, 0.4 + Math.cos(a) * 0.015, Math.sin(a) * 0.175] }); }
    },
    leg(HIP, 0.07, '#c2a878', C.brown), small('#2f6f57', C.skin),
    small('#2f6f57', C.skin, (g) => g.add(rbox(0.36, 0.22, 0.11, 0.04), C.white, { p: [-0.2, -0.36, -0.06] }).add(rbox(0.3, 0.16, 0.05, 0.02), '#d98f2c', { p: [-0.2, -0.36, 0.0] })),
  );
}

/** Scrooge's clerks: threadbare coats, crooked top hats, one candle each. */
function clerk() {
  const coat = '#3a4060';
  return mini(
    (g) => { g.add(lathe([[0, -0.15], [0.21, -0.16], [0.17, 0.08], [0.17, 0.26], [0.09, 0.38], [0, 0.4]], 14, 3), coat).add(torus(0.115, 0.05, 14, 6), C.green, { p: [0, 0.35, 0] }).add(rbox(0.09, 0.26, 0.04, 0.02), C.green, { p: [-0.08, 0.2, 0.16], r: [0.05, 0, -0.1] }).add(rbox(0.09, 0.09, 0.02, 0.005, 1), '#8a7a5a', { p: [0.09, 0.0, 0.18], r: [0, 0.3, 0.2] }); g.shade(-0.16, 0.08, 0.78); },
    (g) => {
      skull(g, '#f0c9a8', 0.18); face(g, { y: 0.17, z: 0.158, r: 0.026, gap: 0.066, brow: '#6b5a4a', browTilt: -0.45, nose: '#eab190', noseR: 0.036 });
      g.add(tube([[-0.045, 0.06, 0.15], [0, 0.08, 0.165], [0.045, 0.06, 0.15]], 0.011, 5, { smooth: 2 }), '#5b1220');
      const hat = new Geo(); hat.add(cyl(0.24, 0.24, 0.028, 18), '#23263a').add(cyl(0.14, 0.16, 0.28, 16, 0.02), '#23263a', { p: [0, 0.15, 0] }).add(cyl(0.162, 0.163, 0.055, 16), '#7a1f3d', { p: [0, 0.05, 0] });
      g.merge(hat, { p: [0.02, 0.31, 0], r: [0, 0, -0.14] });
    },
    leg(HIP, 0.05, '#565c78', C.black), small(coat, '#f0c9a8'),
    { build: small(coat, '#f0c9a8', (g) => g.add(cyl(0.085, 0.085, 0.02, 12), C.gold, { p: [0, -0.28, 0.06], r: [Math.PI / 2, 0, 0] }).add(cyl(0.032, 0.032, 0.17, 10), C.cream, { p: [0, -0.28, 0.15], r: [Math.PI / 2, 0, 0] })), glow: (g) => g.add(ball(8), '#ffc45a', { p: [0, -0.28, 0.28], s: [0.03, 0.03, 0.055], k: 3 }) },
  );
}

/** Pocket-sized Grumblers. */
function grumblet() {
  const T = ['#2e9c93', '#268a86', '#3aaea0'];
  return mini(
    (g) => { g.add(ball(12), T[1], { p: [0, 0.15, 0], s: [0.22, 0.24, 0.2] }); fur(g, [[0.18, -0.02], [0.22, 0.12], [0.17, 0.27]], T, { size: 0.075, n: 11 }); g.add(ball(12), '#a7dfd0', { p: [0, 0.12, 0.15], s: [0.14, 0.16, 0.1] }); g.shade(-0.1, 0.1, 0.78); },
    (g) => {
      g.add(ball(14), T[0], { p: [0, 0.16, 0], s: [0.22, 0.2, 0.19] }); fur(g, [[0.19, 0.08], [0.17, 0.27]], T, { size: 0.062, n: 11, p: [0, 0, -0.03] });
      g.add(ball(10), '#a7dfd0', { p: [0, 0.11, 0.15], s: [0.14, 0.1, 0.07] }); angryEyes(g, { y: 0.21, z: 0.175, gap: 0.075, r: 0.042, brow: '#15504d', white: '#ffe98a' });
      g.add(ball(8), '#ef6a8a', { p: [0, 0.135, 0.225], s: 0.042 }).add(tube([[-0.07, 0.05, 0.2], [0, 0.075, 0.215], [0.07, 0.05, 0.2]], 0.012, 5), '#15302f');
      horns(g, 0.27, 0.15, 0.17, '#f0dcae');
    },
    leg(HIP, 0.08, T[1], '#1c6a66'), small(T[0], '#a7dfd0'),
  );
}

/** Krampus's little helpers, tongues out, birch switches ready. */
function krampling() {
  const F = ['#5d3d46', '#4a3038', '#6b4850'];
  return mini(
    (g) => { torso(g, F[1], null, 0.19); fur(g, [[0.17, -0.04], [0.19, 0.1], [0.14, 0.3]], F, { size: 0.065, n: 11 }); g.add(cyl(0.21, 0.21, 0.05, 14), C.red, { p: [0, 0.03, 0] }).add(ball(10), C.gold, { p: [0, 0.0, 0.225], s: 0.048 }); g.shade(-0.1, 0.1, 0.78); },
    (g) => {
      g.add(ball(14), '#a25a4e', { p: [0, 0.16, 0], s: [0.185, 0.185, 0.17] }); fur(g, [[0.17, 0.22], [0.11, 0.33]], F, { size: 0.065, n: 11, p: [0, 0, -0.045] });
      angryEyes(g, { y: 0.19, z: 0.15, gap: 0.07, r: 0.038, brow: '#1d1014', white: '#ffd84a' });
      g.add(ball(8), '#7a332f', { p: [0, 0.135, 0.17], s: 0.03 }).add(tube([[0, 0.07, 0.16], [0.01, 0.02, 0.23], [0.03, -0.09, 0.24]], [0.028, 0.032, 0.014], 7), '#f0304a');
      for (const s of [-1, 1]) g.add(tube([[s * 0.08, 0.3, 0], [s * 0.19, 0.42, -0.04], [s * 0.2, 0.58, -0.12]], [0.045, 0.036, 0.008], 8), '#d9c7a3');
    },
    leg(HIP, 0.065, F[0], C.black), small(F[0], '#a25a4e'),
    small(F[0], '#a25a4e', (g) => { for (let i = 0; i < 5; i++) g.add(capsule(0.011, 0.4, 5), '#a8713a', { p: [(i - 2) * 0.026, -0.28, 0.2], r: [Math.PI / 2, 0, 0] }); g.add(cyl(0.045, 0.045, 0.05, 8), C.red, { p: [0, -0.28, 0.07], r: [Math.PI / 2, 0, 0] }); }),
  );
}

/** Annie's snow pups, in earmuffs. */
function snowpup() {
  const W = ['#f3f8ff', '#dbe9fb', '#e8f2ff'];
  return mini(
    (g) => { g.add(ball(12), W[1], { p: [0, 0.16, 0], s: [0.24, 0.25, 0.21] }); fur(g, [[0.19, -0.02], [0.24, 0.13], [0.18, 0.29]], W, { size: 0.082, n: 11 }); g.add(ball(12), '#8fc4ee', { p: [0, 0.14, 0.16], s: [0.14, 0.15, 0.09] }); g.shade(-0.1, 0.1, 0.8); },
    (g) => {
      g.add(ball(14), W[0], { p: [0, 0.17, 0], s: [0.23, 0.21, 0.2] }); fur(g, [[0.2, 0.08], [0.18, 0.29], [0.07, 0.36]], W, { size: 0.07, n: 11, p: [0, 0, -0.03] });
      g.add(ball(12), '#6fb0e6', { p: [0, 0.15, 0.115], s: [0.16, 0.135, 0.1] }); face(g, { y: 0.18, z: 0.205, r: 0.03, gap: 0.07, brow: W[1], browTilt: 0.4, nose: '#2f6fb4', noseR: 0.03 });
      for (const s of [-1, 1]) g.add(cyl(0.013, 0, 0.055, 6, 0), C.white, { p: [s * 0.04, 0.065, 0.215], r: [Math.PI, 0, 0] }).add(ball(12), C.pink, { p: [s * 0.24, 0.18, 0], s: [0.055, 0.09, 0.09] });
      g.add(rbox(0.12, 0.035, 0.03, 0.012, 1), '#153a66', { p: [0, 0.08, 0.2] }).add(tube([[-0.24, 0.22, 0], [-0.16, 0.38, 0], [0, 0.44, 0], [0.16, 0.38, 0], [0.24, 0.22, 0]], 0.02, 6), C.red);
    },
    leg(HIP, 0.085, W[1], '#6fb0e6'), small(W[1], '#6fb0e6'),
  );
}

/** A six-wheeled delivery bot that never slows down for ankles. */
function bot() {
  return {
    tint: [], parts: {
      body: part([0, 0.12, 0], (g) => {
        g.add(rbox(0.46, 0.34, 0.6, 0.11), '#f2f4fa', { p: [0, 0.25, 0] }).add(rbox(0.475, 0.07, 0.615, 0.03), C.orange, { p: [0, 0.16, 0] }).add(rbox(0.36, 0.17, 0.04, 0.06), '#161a2c', { p: [0, 0.29, 0.295] });
        for (const s of [-1, 1]) for (const z of [-0.2, 0, 0.2]) g.add(cyl(0.105, 0.105, 0.09, 12, 0.02), C.black, { p: [s * 0.24, 0, z], r: [0, 0, Math.PI / 2] }).add(cyl(0.05, 0.05, 0.1, 8), C.orange, { p: [s * 0.24, 0, z], r: [0, 0, Math.PI / 2] });
        g.add(capsule(0.01, 0.5, 5), C.steel, { p: [0.18, 0.62, -0.22] }).add(rbox(0.16, 0.1, 0.012, 0.004, 1), C.orange, { p: [0.1, 0.81, -0.22] });
        g.shade(-0.1, 0.1, 0.8);
      }, (g) => { for (const s of [-1, 1]) g.add(ball(8), '#5fe6ff', { p: [s * 0.08, 0.3, 0.315], s: [0.035, 0.05, 0.015], k: 2.4 }); }),
      head: part([0, 0.54, 0], (g) => g.add(rbox(0.32, 0.24, 0.3, 0.025), C.card, { p: [0, 0.12, -0.02] }).add(rbox(0.07, 0.245, 0.305, 0.006, 1), C.tape, { p: [0, 0.12, -0.02] }).add(rbox(0.1, 0.07, 0.012, 0.003, 1), C.white, { p: [0.09, 0.13, 0.135] })),
    },
  };
}

/** Fresh off the tray. */
function ginger() {
  const G = '#b06a2c', I = '#fff7ee', limb = (w, h) => (g) => g.add(rbox(w, h, 0.13, 0.055), G, { p: [0, -h / 2 + 0.05, 0] }).add(tube([[-w * 0.38, -h + 0.12, 0.068], [0, -h + 0.15, 0.07], [w * 0.38, -h + 0.12, 0.068]], 0.012, 5), I);
  return {
    tint: [], parts: {
      body: part([0, HIP, 0], (g) => { g.add(rbox(0.35, 0.4, 0.14, 0.06), G, { p: [0, 0.15, 0] }); for (const [y, c] of [[0.24, C.red], [0.11, C.green]]) g.add(ball(8), c, { p: [0, y, 0.075], s: 0.032 }); g.shade(-0.06, 0.12, 0.82); }),
      head: part([0, 0.62, 0], (g) => {
        g.add(cyl(0.21, 0.21, 0.13, 18, 0.05), G, { p: [0, 0.17, 0], r: [Math.PI / 2, 0, 0] });
        for (const s of [-1, 1]) g.add(ball(8), I, { p: [s * 0.075, 0.2, 0.065], s: [0.036, 0.04, 0.018] }).add(ball(6), C.black, { p: [s * 0.07, 0.195, 0.08], s: 0.017 }).add(capsule(0.012, 0.085, 5), I, { p: [s * 0.075, 0.27, 0.066], r: [0, 0, Math.PI / 2 + s * 0.45] });
        g.add(tube([[-0.09, 0.08, 0.066], [-0.045, 0.11, 0.068], [0, 0.08, 0.068], [0.045, 0.11, 0.068], [0.09, 0.08, 0.066]], 0.012, 5), I);
        g.add(ball(8), '#8a4f1c', { p: [0.16, 0.33, 0], s: [0.06, 0.06, 0.07] }); // nibbled
      }),
      ...limbs(0.1, HIP, 0.21, 0.56, limb(0.14, 0.32), limb(0.125, 0.3)),
    },
  };
}

/** Mr. Mega's interns: headset, gold tie, too much coffee. */
function intern() {
  return mini(
    (g) => { torso(g, C.white, '#23264a', 0.2); g.add(rbox(0.055, 0.24, 0.02, 0.01, 1), C.gold, { p: [0, 0.17, 0.182], r: [-0.18, 0, 0] }); for (const s of [-1, 1]) g.add(tube([[s * 0.08, 0.37, 0.08], [s * 0.13, 0.22, 0.155], [s * 0.13, -0.03, 0.165]], 0.034, 6), '#c21f3a'); g.add(rbox(0.07, 0.09, 0.012, 0.004, 1), '#5fe0b4', { p: [0.1, 0.09, 0.205] }); g.shade(-0.08, 0.12, 0.8); },
    (g) => {
      skull(g, C.skin3, 0.195); face(g, { y: 0.18, z: 0.17, r: 0.036, gap: 0.075, brow: C.black, browTilt: -0.3, nose: C.skin3, noseR: 0.034 });
      g.add(ball(12), '#2a1a14', { p: [0, 0.245, -0.035], s: [0.205, 0.155, 0.185] }).add(rbox(0.11, 0.03, 0.02, 0.01), C.white, { p: [0, 0.075, 0.172] });
      g.add(tube([[-0.21, 0.18, 0], [-0.15, 0.37, 0], [0, 0.42, 0], [0.15, 0.37, 0], [0.21, 0.18, 0]], 0.018, 6), C.gold); for (const s of [-1, 1]) g.add(cyl(0.06, 0.06, 0.05, 12, 0.015), '#23264a', { p: [s * 0.205, 0.17, 0], r: [0, 0, Math.PI / 2] });
      g.add(tube([[0.21, 0.14, 0.03], [0.17, 0.07, 0.15], [0.07, 0.05, 0.2]], 0.01, 5), '#23264a').add(ball(6), C.black, { p: [0.065, 0.05, 0.205], s: 0.022 });
    },
    leg(HIP, 0.065, '#23264a', C.black), small(C.white, C.skin3),
    small(C.white, C.skin3, (g) => g.add(cyl(0.05, 0.068, 0.17, 12, 0.01), C.white, { p: [0, -0.27, 0.1], r: [Math.PI / 2, 0, 0] }).add(cyl(0.064, 0.066, 0.06, 12, 0.01), C.brown, { p: [0, -0.27, 0.1], r: [Math.PI / 2, 0, 0] }).add(cyl(0.074, 0.07, 0.025, 12), '#23264a', { p: [0, -0.27, 0.19], r: [Math.PI / 2, 0, 0] })),
  );
}

/** Satan's legal team. */
function advocate() {
  const R = '#d8352b', suit = '#24222e';
  return mini(
    (g) => { torso(g, suit, null, 0.2); g.add(rbox(0.12, 0.2, 0.05, 0.02), C.white, { p: [0, 0.25, 0.145], r: [-0.42, 0, 0] }).add(rbox(0.045, 0.2, 0.02, 0.008, 1), C.gold, { p: [0, 0.24, 0.176], r: [-0.42, 0, 0] }).add(tube([[0, 0.02, -0.16], [0.05, -0.08, -0.32], [0.2, 0.04, -0.42]], [0.03, 0.024, 0.012], 6), '#9c1c22').add(cyl(0.06, 0, 0.1, 4, 0), '#9c1c22', { p: [0.22, 0.09, -0.43], r: [0, 0, -0.4] }); g.shade(-0.08, 0.1, 0.82); },
    (g) => {
      g.add(ball(14), R, { p: [0, 0.17, 0], s: [0.2, 0.19, 0.18] }); face(g, { y: 0.18, z: 0.165, r: 0.026, gap: 0.075, brow: C.black, browTilt: 0.55, nose: R, noseR: 0.032 });
      for (const s of [-1, 1]) g.add(torus(0.055, 0.01, 12, 5), C.gold, { p: [s * 0.075, 0.18, 0.185], r: [Math.PI / 2, 0, 0] }).add(cyl(0.05, 0, 0.15, 6, 0), R, { p: [s * 0.235, 0.19, 0], r: [0, 0, -s * 1.25] });
      g.add(ball(12), '#1a1820', { p: [0, 0.26, -0.05], s: [0.19, 0.11, 0.15] }).add(cyl(0, 0.03, 0.08, 6, 0), '#1a1820', { p: [0, 0.0, 0.15] }).add(tube([[-0.06, 0.08, 0.165], [0, 0.055, 0.18], [0.06, 0.08, 0.165]], 0.012, 5, { smooth: 2 }), '#4a0a10');
      horns(g, 0.29, 0.12, 0.16);
    },
    leg(HIP, 0.062, suit, C.black), small(suit, R, null, C.white),
    small(suit, R, (g) => g.add(rbox(0.1, 0.24, 0.34, 0.03), '#7a4a26', { p: [0, -0.43, 0.02] }).add(rbox(0.105, 0.03, 0.345, 0.01, 1), C.gold, { p: [0, -0.38, 0.02] }), C.white),
  );
}

// ---- mall shoppers who use wheelchairs ----------------------------------
/** A wheel centred on its axle. The spokes make the roll easy to see. */
const wheel = (r, s, w = 0.032, spokes = 8) => (g) => {
  g.add(torus(r, w, 24, 7), C.black, { r: [0, 0, Math.PI / 2] }).add(cyl(0.04, 0.04, 0.08, 10), C.steel, { r: [0, 0, Math.PI / 2] });
  if (spokes > 5) g.add(torus(r * 0.9, 0.013, 22, 5), C.steel, { p: [s * 0.05, 0, 0], r: [0, 0, Math.PI / 2] }); // push rim
  for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 6.283; g.add(rbox(0.014, r * 0.94, 0.016, 0.004, 1), C.steel, { p: [0, Math.cos(a) * r * 0.48, Math.sin(a) * r * 0.48], r: [a, 0, 0] }); }
};
/** Seated from the lap down: thighs, shins and boots on the footrests. */
const seated = (g, trousers, shoe, y = 0.16) => { for (const s of [-1, 1]) g.add(tube([[s * 0.11, y, -0.04], [s * 0.115, y + 0.01, 0.3], [s * 0.11, y - 0.32, 0.39]], [0.095, 0.083, 0.062], 9), trousers).add(rbox(0.12, 0.09, 0.21, 0.04), shoe, { p: [s * 0.11, y - 0.35, 0.45] }); };

/** An everyday manual chair, a warm coat and a lap full of shopping. */
function wheelchair() {
  const R = 0.32;
  return {
    tint: ['body', 'armL', 'armR'], parts: {
      // `tail` is the spare untinted part: the chair and shopping keep their own colours, only the coat varies.
      body: part([0, 0.4, 0], (g) => {
        g.add(lathe([[0, 0.06], [0.22, 0.06], [0.235, 0.2], [0.2, 0.42], [0.11, 0.58], [0, 0.6]], 18, 3), C.white, { s: [1, 1, 0.86] }).add(torus(0.12, 0.05, 16, 7), '#e9e4f2', { p: [0, 0.57, 0.01] });
        for (const y of [0.24, 0.36, 0.47]) g.add(ball(7), C.black, { p: [0, y, 0.205 - (y - 0.24) * 0.22], s: 0.018 });
        g.shade(0, 0.2, 0.85);
      }),
      tail: part([0, 0.4, 0], (g) => {
        g.add(rbox(0.46, 0.08, 0.46, 0.035), C.black, { p: [0, 0.03, 0.02] }).add(rbox(0.44, 0.4, 0.06, 0.028), C.black, { p: [0, 0.25, -0.24], r: [-0.1, 0, 0] });
        for (const s of [-1, 1]) {
          g.add(tube([[s * 0.235, 0.56, -0.38], [s * 0.235, 0.52, -0.28], [s * 0.235, 0.0, -0.2], [s * 0.235, -0.02, 0.24], [s * 0.2, -0.24, 0.4]], 0.02, 6), C.steel).add(capsule(0.028, 0.13, 6), C.black, { p: [s * 0.235, 0.57, -0.41], r: [1.2, 0, 0] });
          g.add(cyl(0.07, 0.07, 0.04, 12), C.black, { p: [s * 0.2, -0.33, 0.3], r: [0, 0, Math.PI / 2] }).add(rbox(0.15, 0.02, 0.2, 0.008), C.steel, { p: [s * 0.11, -0.25, 0.44] });
        }
        seated(g, '#3a4460', C.brown);
        bag(g, 0.27, 0.3, 0.17, '#ffe7f0', C.white, [0.02, 0.32, 0.27], C.white); // on the lap
        g.shade(-0.3, 0.05, 0.8);
      }),
      head: part([0, 0.98, 0], (g) => {
        g.add(ball(18), C.skin2, { p: [0, 0.17, 0], s: [0.195, 0.2, 0.185] }); face(g, { y: 0.18, z: 0.17, r: 0.03, gap: 0.075, brow: '#2c1a12', browTilt: 0.3, nose: C.skin2, noseR: 0.036, blush: '#d06a55' });
        g.add(tube([[-0.05, 0.08, 0.165], [0, 0.065, 0.178], [0.05, 0.08, 0.165]], 0.013, 5, { smooth: 2 }), '#8a1f2c');
        // Long hair under a knitted hat.
        g.add(ball(14), '#2c1a12', { p: [0, 0.18, -0.05], s: [0.22, 0.2, 0.18] }); for (const s of [-1, 1]) g.add(tube([[s * 0.17, 0.22, -0.01], [s * 0.21, 0.05, 0.02], [s * 0.18, -0.14, 0.07]], [0.06, 0.058, 0.02], 8), '#2c1a12');
        g.add(lathe([[0.215, 0], [0.2, 0.09], [0.11, 0.18], [0, 0.2]], 18, 3), C.mint, { p: [0, 0.25, -0.015] }).add(torus(0.218, 0.044, 18, 7), C.white, { p: [0, 0.255, -0.015] }).add(ball(10), C.white, { p: [0, 0.48, -0.015], s: 0.06 });
      }),
      legL: part([-0.3, 0.352, -0.06], wheel(R, -1)), legR: part([0.3, 0.352, -0.06], wheel(R, 1)),
      armL: part([-0.23, 0.9, 0], arm(0.42, 0.075, C.white, C.black)), armR: part([0.23, 0.9, 0], arm(0.42, 0.075, C.white, C.black)),
    },
  };
}

/** A power chair with a joystick and the whole family's presents strapped on the back. */
function powerchair() {
  return {
    tint: [], parts: {
      body: part([0, 0.36, 0], (g) => {
        g.add(rbox(0.5, 0.2, 0.62, 0.07), '#2a3048', { p: [0, -0.1, -0.02] }).add(rbox(0.51, 0.05, 0.63, 0.02), C.blue, { p: [0, -0.06, -0.02] });
        g.add(rbox(0.48, 0.11, 0.48, 0.045), C.black, { p: [0, 0.08, 0.02] }).add(rbox(0.46, 0.56, 0.1, 0.045), C.black, { p: [0, 0.38, -0.25], r: [-0.1, 0, 0] }).add(rbox(0.24, 0.15, 0.08, 0.035), C.black, { p: [0, 0.79, -0.31] });
        for (const s of [-1, 1]) { g.add(rbox(0.09, 0.05, 0.4, 0.022), C.black, { p: [s * 0.29, 0.3, 0.06] }).add(capsule(0.022, 0.26, 6), C.steel, { p: [s * 0.29, 0.17, -0.08] }); for (const z of [-0.33, 0.33]) g.add(cyl(0.085, 0.085, 0.06, 12, 0.02), C.black, { p: [s * 0.22, -0.275, z], r: [0, 0, Math.PI / 2] }); }
        g.add(capsule(0.014, 0.1, 5), C.steel, { p: [0.29, 0.37, 0.24] }).add(ball(8), C.black, { p: [0.29, 0.42, 0.24], s: 0.032 }).add(rbox(0.28, 0.025, 0.24, 0.01), C.steel, { p: [0, -0.2, 0.45] });
        seated(g, '#7a6a52', C.black, 0.22);
        // Cardigan, shirt and tie.
        g.add(lathe([[0, 0.12], [0.25, 0.12], [0.265, 0.26], [0.22, 0.5], [0.12, 0.66], [0, 0.68]], 18, 3), '#b5443c', { s: [1, 1, 0.86] }).add(rbox(0.12, 0.36, 0.05, 0.02), C.cream, { p: [0, 0.45, 0.19], r: [-0.22, 0, 0] }).add(rbox(0.05, 0.3, 0.02, 0.01), C.pine, { p: [0, 0.45, 0.222], r: [-0.22, 0, 0] });
        // Presents on the back.
        gift(g, 0.42, 0.3, 0.22, C.green, C.gold, [0, 0.25, -0.44]); gift(g, 0.3, 0.24, 0.2, C.purple, C.white, [-0.05, 0.52, -0.45], [0, 0.2, 0]); gift(g, 0.18, 0.17, 0.17, C.pink, C.white, [0.13, 0.49, -0.45], [0, -0.3, 0]);
        g.shade(-0.32, 0.02, 0.8);
      }),
      head: part([0, 1.02, 0], (g) => {
        g.add(ball(18), C.skin3, { p: [0, 0.18, 0], s: [0.195, 0.205, 0.185] }); face(g, { y: 0.2, z: 0.17, r: 0.028, gap: 0.078, brow: '#d9d6d0', browTilt: 0.35, nose: C.skin3, noseR: 0.044 });
        for (const s of [-1, 1]) g.add(torus(0.056, 0.01, 14, 5), C.gold, { p: [s * 0.08, 0.2, 0.195], r: [Math.PI / 2, 0, 0] }).add(ball(8), '#d9d6d0', { p: [s * 0.18, 0.2, -0.05], s: [0.045, 0.08, 0.09] });
        g.add(tube([[-0.15, 0.13, 0.1], [-0.1, 0.03, 0.14], [0, -0.0, 0.165], [0.1, 0.03, 0.14], [0.15, 0.13, 0.1]], [0.03, 0.055, 0.065, 0.055, 0.03], 8), '#d9d6d0').add(rbox(0.09, 0.022, 0.02, 0.008, 1), '#5b1220', { p: [0, 0.085, 0.183] });
        // Flat cap.
        g.add(ball(14), '#5a6272', { p: [0, 0.315, -0.01], s: [0.215, 0.085, 0.22] }).add(rbox(0.25, 0.03, 0.15, 0.014), '#4a5160', { p: [0, 0.29, 0.18], r: [0.2, 0, 0] });
      }),
      legL: part([-0.29, 0.21, -0.02], wheel(0.165, -1, 0.05, 5)), legR: part([0.29, 0.21, -0.02], wheel(0.165, 1, 0.05, 5)),
      armL: part([-0.25, 0.92, 0], arm(0.42, 0.075, '#b5443c', C.skin3)), armR: part([0.25, 0.92, 0], arm(0.42, 0.075, '#b5443c', C.skin3)),
    },
  };
}

export const FOLLOWERS = { superfan, trainee, knockoff, cousin, clerk, grumblet, krampling, snowpup, bot, ginger, intern, advocate, wheelchair, powerchair };
