/** All sound is synthesised: no files to load. Tunes are public-domain carols. */
const NOTE = (n) => 440 * 2 ** ((n - 69) / 12);

// Carol of the Bells (Leontovych, 1916 melody), G minor, in eighths of 3/4.
const OST = [[70, 0, 2], [69, 2, 1], [70, 3, 1], [67, 4, 2]];
const BASS = [55, 53, 51, 50];
const HIGH = [[74, 0, 2], [72, 2, 1], [74, 3, 1], [70, 4, 2]];
const RUN = [[79, 0, 1], [79, 1, 1], [79, 2, 1], [77, 3, 1], [75, 4, 1], [74, 5, 1]], RUN2 = [[74, 0, 1], [74, 1, 1], [74, 2, 1], [72, 3, 1], [70, 4, 1], [69, 5, 1]];
// Jingle Bells (Pierpont, 1857), chorus, in eighths of 4/4.
const JB = [[64, 0, 2], [64, 2, 2], [64, 4, 4], [64, 8, 2], [64, 10, 2], [64, 12, 4], [64, 16, 2], [67, 18, 2], [60, 20, 3], [62, 23, 1], [64, 24, 8], [65, 32, 2], [65, 34, 2], [65, 36, 3], [65, 39, 1], [65, 40, 2], [64, 42, 2], [64, 44, 3], [64, 47, 1], [64, 48, 2], [62, 50, 2], [62, 52, 2], [64, 54, 2], [62, 56, 4], [67, 60, 4]];
const JBB = [48, 48, 48, 48, 53, 48, 50, 55];

const N = NOTE;
export class Sound {
  constructor(settings) { this.s = settings; this.last = {}; this.mode = null; }

  /** Must be called from a user gesture (iOS). */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const c = this.ctx = new AC();
      this.master = c.createDynamicsCompressor(); this.master.connect(c.destination);
      this.fx = c.createGain(); this.fx.connect(this.master);
      this.mus = c.createGain(); this.mus.connect(this.master);
      const len = c.sampleRate; this.noise = c.createBuffer(1, len, len);
      const d = this.noise.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.apply();
      setInterval(() => this.schedule(), 90);
    }
    if (this.ctx.state !== 'running') this.ctx.resume();
  }
  apply() { if (!this.ctx) return; this.fx.gain.value = this.s.sfx ? 0.55 : 0; this.mus.gain.value = this.s.music ? 0.3 : 0; }
  suspend(on) { if (this.ctx) on ? this.ctx.suspend() : this.ctx.resume(); }

  tone(f, t, len, { type = 'sine', v = 0.2, to = null, out = this.fx, a = 0.004 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
  }
  hiss(t, len, { v = 0.2, f = 2000, q = 0.8, type = 'bandpass', to = null, out = this.fx } = {}) {
    const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q;
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b).connect(g).connect(out); s.start(t, Math.random() * 0.8, len + 0.02);
  }
  bell(n, t, v = 0.16, len = 0.9, out = this.fx) { const f = NOTE(n - (this.dark && out === this.mus ? 5 : 0)); this.tone(f, t, len, { v, out }); this.tone(f * 2.756, t, len * 0.45, { v: v * 0.35, out }); this.tone(f * 5.4, t, len * 0.18, { v: v * 0.18, out }); }

  play(name, a = 0) {
    if (!this.ctx || this.ctx.state !== 'running' || !this.s.sfx) return;
    const t = this.ctx.currentTime, gap = { snowball: 0.07, candy: 0.06, hit: 0.05, pop: 0.05, cocoa: 0.12, nosebeam: 0.11, halo: 0.14, airdrop: 0.6, breach: 0.09, topper: 0.1, lights: 0.09, chime: 0.05 }[name] || 0.03;
    if (t - (this.last[name] || 0) < gap) return;
    this.last[name] = t;
    const r = 0.92 + Math.random() * 0.16;
    switch (name) {
      case 'snowball': this.hiss(t, 0.07, { v: 0.13, f: 1500 * r, to: 500 }); this.tone(330 * r, t, 0.06, { v: 0.06, to: 160 }); break;
      case 'presents': this.hiss(t, 0.14, { v: 0.3, f: 900 * r, to: 260 }); this.tone(190 * r, t, 0.12, { v: 0.18, to: 70, type: 'triangle' }); break;
      case 'candy': this.tone(900 * r, t, 0.035, { v: 0.05, to: 480, type: 'square' }); break;
      case 'fruitcake': this.tone(150, t, 0.17, { v: 0.32, to: 55 }); this.hiss(t, 0.09, { v: 0.14, f: 600 }); break;
      case 'lights': this.hiss(t, 0.12, { v: 0.12, f: 5200 * r, q: 3 }); this.tone(1400 * r, t, 0.1, { v: 0.05, to: 300, type: 'sawtooth' }); break;
      case 'cocoa': this.hiss(t, 0.16, { v: 0.07, f: 1100 * r, q: 0.5 }); break;
      case 'nosebeam': this.tone(1150 * r, t, 0.12, { v: 0.035, to: 900, type: 'sawtooth' }); this.tone(310, t, 0.12, { v: 0.05 }); break;
      case 'breach': this.tone(170 * r, t, 0.14, { v: 0.16, to: 60 }); this.hiss(t, 0.12, { v: 0.12, f: 700, to: 200, type: 'lowpass' }); break;
      case 'airdrop': this.hiss(t, 0.5, { v: 0.05, f: 500 * r, to: 1500, q: 0.8 }); break;
      case 'halo': this.tone(1320 * r, t, 0.16, { v: 0.03, a: 0.03 }); this.tone(660, t, 0.16, { v: 0.04, a: 0.03 }); break;
      case 'topper': this.tone(520 * r, t, 0.22, { v: 0.08, to: 1900 }); this.bell(91, t + 0.05, 0.05, 0.4); break;
      case 'travel': if (this.dark) { this.tone(110, t, 1.6, { v: 0.3, to: 30, type: 'sawtooth', a: 0.1 }); this.hiss(t, 1.5, { v: 0.25, f: 900, to: 90, type: 'lowpass' }); } else [60, 67, 72, 76, 79, 84].forEach((n, i) => this.bell(n, t + i * 0.09, 0.16, 1.2)); break;
      case 'nut': this.tone(700 * r, t, 0.03, { v: 0.05, type: 'square' }); break;
      case 'hit': this.hiss(t, 0.035, { v: 0.05, f: 2600 * r }); break;
      case 'pop': this.tone(420 * r, t, 0.09, { v: 0.12, to: 900 * r }); this.hiss(t, 0.06, { v: 0.05, f: 3800 }); break;
      case 'boom': this.tone(95, t, 0.3, { v: 0.36, to: 38 }); this.hiss(t, 0.24, { v: 0.2, f: 700, to: 150, type: 'lowpass' }); break;
      case 'move': this.hiss(t, 0.09, { v: 0.05, f: 1300, to: 2400 }); break;
      case 'loss': this.tone(300, t, 0.2, { v: 0.2, to: 110, type: 'triangle' }); this.hiss(t, 0.12, { v: 0.12, f: 800 }); break;
      case 'chime': [79, 83, 86].forEach((n, i) => this.bell(n, t + i * 0.05, 0.13, 0.5)); break;
      case 'bad': [62, 58].forEach((n, i) => this.tone(N(n), t + i * 0.1, 0.2, { v: 0.14, type: 'triangle' })); break;
      case 'tick': this.tone(1300 + a * 60, t, 0.04, { v: 0.07 }); break;
      case 'crate': this.hiss(t, 0.16, { v: 0.3, f: 1200, to: 300 }); [72, 76, 79, 84].forEach((n, i) => this.bell(n, t + 0.05 + i * 0.055, 0.12, 0.6)); break;
      case 'level': [67, 72, 76, 79, 84].forEach((n, i) => this.bell(n, t + i * 0.065, 0.16, 0.9)); break;
      case 'pick': this.bell(84, t, 0.16, 0.7); this.bell(88, t + 0.07, 0.14, 0.8); break;
      case 'combo': [60, 64, 67, 72, 76, 79, 84, 88].forEach((n, i) => this.bell(n, t + i * 0.05, 0.16, 1.3)); break;
      case 'warn': [0, 0.17].forEach((d) => this.tone(620, t + d, 0.11, { v: 0.12, type: 'square' })); break;
      case 'horn': for (const f of [311, 392]) this.tone(f, t, 0.5, { v: 0.09, type: 'sawtooth' }); break;
      case 'boss': [43, 46, 50].forEach((n) => this.tone(N(n), t, 1.4, { v: 0.16, type: 'sawtooth', a: 0.08 })); this.tone(60, t, 1.1, { v: 0.4, to: 32 }); break;
      case 'win': [67, 71, 74, 79, 74, 79, 83, 86].forEach((n, i) => this.bell(n, t + i * 0.11, 0.2, 1.4)); break;
      case 'lose': [67, 63, 60, 55].forEach((n, i) => this.tone(N(n), t + i * 0.24, 0.5, { v: 0.17, type: 'triangle' })); break;
      case 'ui': this.tone(740, t, 0.05, { v: 0.09, to: 980 }); break;
      default:
    }
  }

  music(mode) { if (mode === this.mode) return; this.mode = mode; this.pos = 0; this.next = this.ctx ? this.ctx.currentTime + 0.15 : 0; }

  schedule() {
    const c = this.ctx, o = this.mus;
    if (!this.mode || c.state !== 'running') return;
    if (!this.next || this.next < c.currentTime - 0.5) this.next = c.currentTime + 0.05;
    while (this.next < c.currentTime + 0.35) {
      const t0 = this.next, bar = this.pos++, N = this.dark && this.mode !== 'menu' ? (n) => NOTE(n - 5) : NOTE; // lower in hell
      if (this.mode === 'menu') {
        const e = 0.16, half = bar % 16, step = half * 4;
        for (const [n, at, l] of JB) if (at >= step && at < step + 4) this.bell(n + 12, t0 + (at - step) * e, 0.2, 0.35 + l * 0.12, o);
        if (half % 2 === 0) { const b = JBB[(half / 2) % 8]; this.tone(N(b), t0, 0.5, { v: 0.22, type: 'triangle', out: o }); }
        for (const x of [0, 2]) this.hiss(t0 + x * e, 0.05, { v: 0.05, f: 7600, q: 2, out: o });
        this.next += e * 4;
      } else {
        const boss = this.mode === 'boss', e = boss ? 0.142 : 0.165, sec = Math.floor(bar / 8) % 4, k = bar % 4;
        const part = sec === 2 ? (k % 2 ? RUN2 : RUN) : OST;
        for (const [n, at, l] of part) this.bell(n + 12, t0 + at * e, 0.17, 0.25 + l * 0.12, o);
        if (sec === 1 || sec === 3) for (const [n, at, l] of HIGH) this.bell(n + 12, t0 + at * e, 0.1, 0.25 + l * 0.1, o);
        this.tone(N(BASS[k] - 12), t0, e * 5.5, { v: 0.24, type: 'triangle', out: o });
        if (sec) this.tone(N(BASS[k]), t0, e * 5, { v: 0.05, type: 'sawtooth', out: o, a: 0.05 });
        this.tone(120, t0, 0.13, { v: boss ? 0.4 : 0.26, to: 42, out: o });
        if (boss) this.tone(110, t0 + e * 3, 0.12, { v: 0.3, to: 42, out: o });
        for (let i = 0; i < 6; i++) this.hiss(t0 + i * e, 0.04, { v: i % 2 ? 0.035 : 0.065, f: 7800, q: 2, out: o });
        this.next += e * 6;
      }
    }
  }
}
