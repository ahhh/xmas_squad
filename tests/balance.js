import { play } from './bot.js';
const N = +process.argv[2] || 40;
// Pass a skill level to run just that one, e.g. to run several in parallel.
for (const skill of process.argv[3] ? [+process.argv[3]] : [0.95, 0.8, 0.5, 0]) {
  const days = [], times = [], per = {};
  for (let i = 0; i < N; i++) {
    const { sim, log } = play({ seed: `bal-${i}`, commander: process.argv[4] || 'santa' }, { skill });
    days.push(sim.day); times.push(sim.time / 60);
    for (const l of log) (per[l.day] ??= []).push(l);
  }
  const s = days.slice().sort((a, b) => a - b);
  console.log(`skill ${skill}: median day ${s[N >> 1]}, wins ${(s.filter((d) => d > 12).length / N * 100).toFixed(0)}%, p10 ${s[N * 0.1 | 0]}, mean ${(times.reduce((a, b) => a + b) / N).toFixed(1)} min`);
  if (skill === 0.95) for (const d in per) { const a = per[d], m = (k) => (a.reduce((q, l) => q + l[k], 0) / a.length).toFixed(0); console.log(`  day ${d}: n=${a.length} secs ${m('secs')} troops ${m('troops')} lvl ${m('lvl')} boss ${m('bossSecs')}s lost ${m('lost')} peakCrowd ${m('maxE')} kills ${m('kills')}`); }
}
