// How full is the street? Samples the enemies within sight (z < 45) twice a second, outside boss fights.
import { play } from './bot.js';
const N = +process.argv[2] || 12, skill = +(process.argv[3] || 0.8), per = {};
for (let i = 0; i < N; i++) play({ seed: `den-${i}` }, { skill, onTick: (s) => {
  if (s.boss || Math.round(s.time * 60) % 30) return;
  const near = s.enemies.filter((e) => e.z < 45 && e.z > -2);
  (per[s.day] ??= []).push([near.length, near.filter((e) => e.z < 22).length]);
} });
for (const d in per) { const a = per[d], q = (k, p) => a.map((x) => x[k]).sort((x, y) => x - y)[a.length * p | 0]; console.log(`day ${d}: in sight p10 ${q(0, .1)} median ${q(0, .5)} p90 ${q(0, .9)} | close (<22) median ${q(1, .5)} | street under 10 enemies ${(a.filter((x) => x[0] < 10).length / a.length * 100).toFixed(0)}% of the time`); }
