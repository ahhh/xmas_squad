import { play } from './bot.js';
// How far winning runs get into Boxing Day. Usage: node tests/boxing.js N skill leader
const N = +process.argv[2] || 12, per = {}, got = [];
for (let i = 0; i < N; i++) {
  const { sim, log } = play({ seed: `bal-${i}`, commander: process.argv[4] || 'santa' }, { skill: +process.argv[3] || 0.95, maxDay: 22, maxTime: 2400 });
  if (sim.day > 12) got.push(sim.over ? sim.day - 12 : 'cleared');
  for (const l of log) if (l.day >= 11) (per[l.day] ??= []).push(l);
}
console.log(`${process.argv[4] || 'santa'}: ${got.length}/${N} won; ended on Boxing Day ${got.join(' ')}`);
for (const d in per) { const a = per[d], m = (k) => Math.round(a.reduce((q, l) => q + l[k], 0) / a.length); console.log(`  day ${d}: n=${a.length} secs ${m('secs')} boss ${m('bossSecs')}s troops ${m('troops')} lost ${m('lost')} lvl ${m('lvl')}`); }
