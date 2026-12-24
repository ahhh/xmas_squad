// Seeded RNG (mulberry32). Gameplay uses these streams only; cosmetics use Math.random.
export function hashSeed(str) {
  let h = 2166136261;
  for (const c of String(str)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

export class Rng {
  constructor(seed) { this.s = (typeof seed === 'number' ? seed : hashSeed(seed)) >>> 0; }
  next() {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a, b) { return a + (b - a) * this.next(); }
  int(a, b) { return Math.floor(this.range(a, b + 1)); }
  chance(p) { return this.next() < p; }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.next() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  weighted(entries) { // [[value, weight], ...]
    let r = this.next() * entries.reduce((s, e) => s + e[1], 0);
    for (const [v, w] of entries) if ((r -= w) <= 0) return v;
    return entries[entries.length - 1][0];
  }
}

const WORDS = ['holly', 'cocoa', 'tinsel', 'sleigh', 'mitten', 'nutmeg', 'pine', 'jingle', 'frost', 'ginger', 'plum', 'candle'];
export function randomSeed() {
  const w = () => WORDS[Math.floor(Math.random() * WORDS.length)];
  return `${w()}-${w()}-${Math.floor(Math.random() * 900 + 100)}`;
}
export function dailySeed(d = new Date()) {
  return `daily-${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
