import { MAPS, mapFor } from '../data/maps.js';
import { SKILLS, RARITY, SYNERGIES } from '../data/skills.js';
import { PER_RANK, WEAPONS } from '../data/weapons.js';
import { MODS } from '../data/enemies.js';
import { COMMANDERS, UNLOCKS } from '../data/meta.js';
import { describeStats, SLOTS, weaponName, evolved } from '../sim/build.js';
import { FINAL_DAY, LAST_DAY, dayName } from '../sim/director.js';
import { icon, WEAPON_ICON, SLOT_ICON } from './icons.js';
import { fmt } from '../render/overlay.js';

const $ = (s, r = document) => r.querySelector(s);
const el = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

export class UI {
  constructor(root, game) {
    this.g = game; this.root = root;
    root.innerHTML = `
      <div id="hud" hidden>
        <div id="top">
          <svg id="lights" viewBox="0 0 360 40" preserveAspectRatio="none" aria-hidden="true"></svg>
          <div id="bulbs" aria-hidden="true"></div>
          <div id="row"><span id="day"></span><span id="cookies"></span><button id="speed" aria-label="Game speed, 1 times" title="Shift">1×</button><button id="pause" aria-label="Pause">${icon('pause')}</button></div>
          <div id="boss" hidden><div class="names"><b></b><span></span></div><div class="bar"><i class="lag"></i><i class="fill"></i><em></em></div></div>
        </div>
        <div id="status"></div>
        <div id="bottom"><div id="gear"></div><div id="xp"><i></i><b></b></div></div>
      </div>
      <div id="count" hidden aria-live="off"></div>
      <div id="hurt"></div>
      <div id="banner" role="status" aria-live="polite"></div>
      <div id="travel" hidden></div>
      <div id="screen"></div>`;
    this.hud = $('#hud'); this.screen = $('#screen'); this.banner = $('#banner'); this.countEl = $('#count');
    const pts = Array.from({ length: FINAL_DAY }, (_, i) => [15 + i * 30, 14 + Math.sin(((i % 4) + 0.5) / 4 * Math.PI) * 9]);
    $('#lights').innerHTML = `<path d="M0 8 ${[45, 135, 225, 315].map((x) => `Q${x} 30 ${x + 45} 8`).join(' ')}" fill="none" stroke="#0c2f2b" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`;
    $('#bulbs').innerHTML = pts.map(([x, y], i) => `<i style="left:${x / 3.6}%;top:${y + 3}px;--c:${['#ff4d5e', '#ffc93c', '#3ddc84', '#4ab8ff'][i % 4]}"></i>`).join('');
    this.bulbs = [...$('#bulbs').children];
    $('#pause').onclick = () => game.pause();
    $('#speed').onclick = () => game.cycleSpeed();
    this.cache = {};
  }

  set(key, val, fn) { if (this.cache[key] !== val) { this.cache[key] = val; fn(val); } }

  // ---- HUD ---------------------------------------------------------------
  hudUpdate(sim, pos) {
    this.set('day', sim.day, (d) => { $('#day').textContent = dayName(d) + (d <= FINAL_DAY ? ` of ${FINAL_DAY}` : d <= LAST_DAY ? ` of ${LAST_DAY - FINAL_DAY}` : ''); });
    this.bulbs.forEach((b, i) => this.set(`b${i}`, sim.day > i + 1 ? 1 : sim.day === i + 1 ? Math.round(sim.dayProgress * 20) / 20 : 0, (v) => { b.style.setProperty('--on', v); b.classList.toggle('lit', v === 1); b.classList.toggle('now', sim.day === i + 1); }));
    this.set('cookies', sim.cookies, (c) => { $('#cookies').innerHTML = `${icon('cookie')}${c}`; });
    this.set('xp', Math.round((sim.xp / sim.xpNeed) * 100), (v) => { $('#xp i').style.transform = `scaleX(${v / 100})`; });
    this.set('lvl', sim.level, (v) => { $('#xp b').textContent = `Cheer level ${v}`; });
    const bs = sim.bosses, b = bs[0];
    this.set('bossOn', b ? sim.bossName : '', (on) => {
      $('#boss').hidden = !on;
      if (on) { $('#boss b').textContent = sim.bossName; $('#boss span').textContent = b.mod ? MODS[b.mod].name : ''; $('#boss span').style.color = b.mod ? MODS[b.mod].color : ''; }
    });
    if (b) { // pairs share one bar
      const hp = bs.reduce((n, e) => n + e.hp, 0), sh = bs.reduce((n, e) => n + e.shieldHp, 0);
      this.set('bossHp', fmt(hp + sh), (v) => { $('#boss em').textContent = v; $('#boss .fill').style.transform = $('#boss .lag').style.transform = `scaleX(${Math.max(0, Math.min(1, hp / sim.bossMax))})`; });
    }
    const r = sim.run;
    this.set('gear', JSON.stringify([r.weapons.map((w) => [w.id, w.rank, evolved(r, w.id)]), r.skills]), () => {
      $('#gear').innerHTML = r.weapons.map((w) => `<span class="w ${evolved(r, w.id) ? 'evo' : ''}">${icon(WEAPON_ICON[w.id])}<b>${w.rank}</b></span>`).join('')
        + Object.entries(r.skills).map(([id, n]) => `<span>${icon(SKILLS[id].icon)}<b>${n}</b></span>`).join('');
    });
    const st = sim.boostT > 0 ? `Speed up ${Math.ceil(sim.boostT)}` : sim.rank('sugarRush') && sim.rushing ? 'Sugar Rush' : '';
    this.set('st', st, (v) => { $('#status').textContent = v; });
    this.countEl.style.transform = `translate(${pos.x}px,${pos.y}px) translate(-50%,-50%)`;
    this.set('n', sim.troops, (v) => {
      this.countEl.innerHTML = `${icon('hat')}<b>${v}</b>`;
      const up = v > (this.lastN ?? v); this.lastN = v;
      this.countEl.animate?.([{ scale: up ? 1.35 : 0.8, color: up ? '#8dffc0' : '#ff8a99' }, { scale: 1, color: '#fff' }], { duration: 260, easing: 'ease-out' });
    });
  }
  showHud(on) { document.body.classList.toggle('menu', !on); this.hud.hidden = !on; this.countEl.hidden = !on; if (on) { this.cache = {}; this.lastN = undefined; } }

  speed(v) { const b = $('#speed'); b.textContent = `${v}×`; b.classList.toggle('on', v > 1); b.setAttribute('aria-label', `Game speed, ${v} times`); }
  /** Only for elves actually lost, and never strobing. */
  hurt() {
    const now = performance.now();
    if (this.g.save.settings.reduced || now - (this.hurtAt || 0) < 900) return;
    this.hurtAt = now;
    $('#hurt').animate?.([{ opacity: 0.45 }, { opacity: 0 }], { duration: 320 });
  }

  say(title, sub = '', kind = '', ms = 1700) {
    this.banner.replaceChildren(el(`<div class="say ${kind}"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>`));
    clearTimeout(this.sayT);
    this.sayT = setTimeout(() => this.banner.replaceChildren(), ms);
  }

  /** Full-screen card between maps. Goes up at once, so the change of scenery is never seen. */
  travel(day, done) {
    const id = mapFor(day), m = MAPS[id], t = $('#travel');
    t.className = id; t.hidden = false;
    t.innerHTML = `<div><p>${dayName(day)}</p><h2>${m.name}</h2></div>`;
    clearTimeout(this.travelT);
    this.travelT = setTimeout(() => {
      done();
      const a = t.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: 450, easing: 'ease-in' });
      if (a) a.onfinish = () => { t.hidden = true; }; else t.hidden = true;
    }, 1900);
  }

  // ---- screens -----------------------------------------------------------
  open(html, cls = '') {
    this.screen.className = cls; this.screen.replaceChildren(...[el(`<div class="wrap">${html}</div>`)]);
    this.screen.hidden = false; this.countEl.hidden = true;
    this.openedAt = performance.now();
  }
  close() { this.screen.hidden = true; this.screen.replaceChildren(); this.countEl.hidden = this.hud.hidden; }
  on(sel, fn) { this.screen.querySelectorAll(sel).forEach((b, i) => { b.onclick = (e) => { this.g.sound.unlock(); this.g.sound.play('ui'); fn(b, i, e); }; }); }

  menu() {
    this.at = 'menu'; document.body.classList.add('menu');
    const { save } = this.g, c = COMMANDERS[save.commander], ids = Object.keys(COMMANDERS).filter((k) => !COMMANDERS[k].hidden || save.commanders.includes(k)), owned = save.commanders.includes(save.commander);
    this.open(`
      <h1><span>Ho Ho Hold</span> <span>the Line</span></h1>
      <div class="foot">
        <div class="who"><button class="arrow" data-d="-1" aria-label="Previous leader">${chev(-1)}</button><div><b>${c.name}</b><p>${c.desc}</p></div><button class="arrow" data-d="1" aria-label="Next leader">${chev(1)}</button></div>
        ${owned ? '<button class="go" id="play">Start the shift</button>' : c.earn ? `<button class="go" disabled>${c.earn}</button>` : `<button class="go" id="hire" ${save.cookies < c.cost ? 'disabled' : ''}>Hire for ${c.cost} cookies</button>`}
        <div class="links"><button id="shop">Workshop</button><button id="opts">Settings</button><button id="how">How to play</button></div>
        <p class="stats"><span class="ck">${icon('cookie')}${save.cookies}</span>${save.best.day ? `<span>Best: day ${save.best.day}</span>` : ''}${save.unlocks.includes('naughty') ? `<label class="switch"><input type="checkbox" id="naughty" ${save.naughty ? 'checked' : ''}><i></i>Naughty Mode</label>` : ''}</p>
      </div>`, 'menu');
    this.on('.arrow', (b) => { save.commander = ids[(ids.indexOf(save.commander) + +b.dataset.d + ids.length) % ids.length]; this.g.persist(); this.menu(); });
    this.on('#play', () => this.g.start());
    this.on('#hire', () => { if (save.cookies >= c.cost) { save.cookies -= c.cost; save.commanders.push(save.commander); this.g.persist(); this.g.sound.play('combo'); this.menu(); } });
    this.on('#shop', () => this.workshop()); this.on('#opts', () => this.settings(() => this.menu())); this.on('#how', () => this.how());
    const n = $('#naughty'); if (n) n.onchange = () => { save.naughty = n.checked; this.g.persist(); };
  }

  how() {
    this.at = 'how';
    this.open(`<div class="sheet"><h2>How to play</h2><div class="scroll">
      <ul class="how">
        <li><b>Move</b>Tap the left or right side of the screen, or swipe. On a keyboard, use A and D or the arrow keys.</li>
        <li><b>Shoot</b>Your crew fires on its own, straight up the lane you are in. More elves means more shots, fired faster. Clear one lane, then move to the next.</li>
        <li><b>Ho-Ho-Hold the line!</b>Anyone who reaches the striped line goes off and costs you elves, whichever lane they are in. Go where the crowd is closest.</li>
        <li><b>Airdrops</b>More shoppers parachute into the street all day long. You can’t hit them until they land, so watch where their shadows gather.</li>
        <li><b>Maps</b>Every three days you move somewhere new, with more lanes: 2, 3, 5, then 7.</li>
        <li><b>Flyers</b>In the last map, some enemies fly over and drop things. Normal weapons can’t reach them, so you get a Tree-Topper Launcher when you arrive. Leave the lane when an orange ring closes around your crew.</li>
        <li><b>Speed</b>Press Shift, or tap 1× at the top, to run at 2× or 3×.</li>
        <li><b>Gates</b>Run through one to change your crew. Shoot a plus or minus gate to improve its number.</li>
        <li><b>Crates</b>Stay in a crate’s lane to break it open before it passes.</li>
        <li><b>Red lanes</b>Something is about to land there. Move.</li>
        <li><b>Cheer</b>Happy customers fill the bar at the bottom. Each level lets you pick an upgrade.</li>
        <li><b>Combos</b>A weapon at rank 3 evolves when you own its matching upgrade. The card tells you.</li>
      </ul></div><button class="go" id="back">Back</button></div>`, 'dim');
    this.on('#back', () => this.menu());
  }

  workshop() {
    this.at = 'shop';
    const { save } = this.g;
    this.open(`<div class="sheet"><h2>Workshop</h2><p class="ck">${icon('cookie')}${save.cookies} cookies</p><div class="scroll list">
      ${Object.entries(UNLOCKS).map(([id, u]) => { const own = save.unlocks.includes(id); return `<div class="item"><div><b>${u.name}</b><p>${u.desc}</p></div><button data-id="${id}" ${own || save.cookies < u.cost ? 'disabled' : ''}>${own ? 'Unlocked' : `${u.cost} ${icon('cookie')}`}</button></div>`; }).join('')}
      </div><button class="go" id="back">Back</button></div>`, 'dim');
    this.on('[data-id]', (b) => { const u = UNLOCKS[b.dataset.id]; if (save.cookies < u.cost) return; save.cookies -= u.cost; save.unlocks.push(b.dataset.id); this.g.persist(); this.g.sound.play('level'); this.workshop(); });
    this.on('#back', () => this.menu());
  }

  settings(back) {
    this.at = 'settings';
    const s = this.g.save.settings, sw = (k, name, note = '') => `<label class="switch row"><span>${name}${note && `<small>${note}</small>`}</span><input type="checkbox" data-k="${k}" ${s[k] ? 'checked' : ''}><i></i></label>`;
    this.open(`<div class="sheet"><h2>Settings</h2>
      ${sw('music', 'Music')}${sw('sfx', 'Sound effects')}${sw('reduced', 'Reduced effects', 'Less shake, snow and confetti')}
      <fieldset><legend>Graphics</legend>${['auto', 'low', 'medium', 'high'].map((q) => `<label><input type="radio" name="q" value="${q}" ${s.quality === q ? 'checked' : ''}><span>${q[0].toUpperCase() + q.slice(1)}</span></label>`).join('')}</fieldset>
      <div class="backup"><b>Saved progress</b><p>Cookies, leaders and unlocks are kept in this browser. Copy a code to move them to another device.</p><div class="links"><button id="copy">Copy code</button><button id="paste">Enter a code</button></div><p id="note" role="status"></p></div>
      <button class="go" id="back">Done</button></div>`, 'dim');
    this.on('#copy', async () => { const c = this.g.exportSave(); try { await navigator.clipboard.writeText(c); $('#note').textContent = 'Copied. Paste it somewhere safe.'; } catch { prompt('Copy this code:', c); } });
    this.on('#paste', () => { const c = prompt('Paste your code. This replaces the progress in this browser.'); if (c) $('#note').textContent = this.g.importSave(c) ? 'Progress restored.' : 'That code isn’t complete. Copy it again and retry.'; });
    this.screen.querySelectorAll('[data-k]').forEach((i) => { i.onchange = () => { s[i.dataset.k] = i.checked; this.g.persist(); this.g.applySettings(); }; });
    this.screen.querySelectorAll('[name=q]').forEach((i) => { i.onchange = () => { s.quality = i.value; this.g.persist(); this.g.applySettings(); }; });
    this.on('#back', back);
  }

  buildList(run) {
    const w = run.weapons.map((x) => `<li>${icon(WEAPON_ICON[x.id])}<span><b>${weaponName(run, x.id)}</b> rank ${x.rank}</span></li>`);
    const s = Object.entries(run.skills).map(([id, n]) => `<li>${icon(SKILLS[id].icon)}<span><b>${SKILLS[id].name}</b> rank ${n}</span></li>`);
    const g = Object.values(run.gear).map((i) => `<li class="r${i.rarity}">${icon(SLOT_ICON[i.slot])}<span><b>${i.name}</b> ${describeStats(i.stats).join(', ')}</span></li>`);
    return `<ul class="build">${[...w, ...g, ...s].join('')}</ul>`;
  }

  paused(sim) {
    this.open(`<div class="sheet"><h2>On a break</h2><div class="scroll">${this.buildList(sim.run)}</div><button class="go" id="resume">Keep going</button><div class="links"><button id="opts">Settings</button><button id="quit">End the shift</button></div><p class="seed">Seed: ${sim.seed}</p></div>`, 'dim');
    this.on('#resume', () => this.g.resume()); this.on('#opts', () => this.settings(() => this.paused(sim))); this.on('#quit', () => this.g.quit());
  }

  offer(sim) {
    if (!sim.choice) return;
    this.banner.replaceChildren(); // never cover the cards
    const { kind, offers } = sim.choice, run = sim.run;
    const card = (o, i) => {
      let name, desc, ic, rank = '', hint = o.hint;
      if (o.kind === 'skill') { const d = SKILLS[o.id]; name = d.name; desc = d.desc; ic = d.icon; rank = pips(o.rank, d.max); }
      else if (o.kind === 'weapon') { const d = WEAPONS[o.id]; name = weaponName(run, o.id); desc = o.rank === 1 ? d.desc : `+${Math.round((d.perRank ?? PER_RANK) * 100)}% base damage`; ic = WEAPON_ICON[o.id]; rank = o.rank === 1 ? '<em class="new">New weapon</em>' : pips(o.rank, 5); }
      else if (o.kind === 'item') { name = o.item.name; desc = describeStats(o.item.stats).join('<br>'); ic = SLOT_ICON[o.item.slot]; rank = `<em>${RARITY[o.rarity]} ${SLOTS[o.item.slot].toLowerCase()}</em>`; hint = o.replaces ? `Replaces your <em class="was r${o.replaces.rarity}">${RARITY[o.replaces.rarity]} ${o.replaces.name}</em> ${describeStats(o.replaces.stats).join(', ')}` : null; }
      else { name = 'Overtime Crew'; desc = `+${o.val} elves`; ic = 'hat'; }
      return `<button class="tag r${o.rarity}" style="--i:${i}"><span class="paper"><span class="ic">${icon(ic)}</span></span><span class="txt"><b>${name}</b><span>${desc}</span>${rank}${hint ? `<span class="hint">${hint}</span>` : ''}</span></button>`;
    };
    this.open(`<div class="offer"><h2>${kind === 'level' ? 'Pick an upgrade' : `${dayName(sim.day)} is done. Pick a present`}</h2>${offers.map(card).join('')}
      <div class="links">${sim.rerolls ? `<button id="reroll">Swap these (${sim.rerolls} left)</button>` : ''}<button id="skip">Skip</button></div></div>`, 'dim');
    this.on('.tag', (b, i) => this.pick(i));
    this.on('#skip', () => this.skip());
    this.on('#reroll', () => { if (!this.picking && performance.now() - this.openedAt >= 320 && sim.reroll()) this.offer(sim); });
  }
  pick(i) {
    // Ignore taps that were meant for steering.
    if (performance.now() - this.openedAt < 320) return;
    const b = this.screen.querySelectorAll('.tag')[i];
    if (!b || this.picking) return;
    this.picking = true; b.classList.add('chosen'); this.g.sound.play('pick');
    setTimeout(() => { this.picking = false; this.g.choose(i); }, 170);
  }

  /** Take nothing and carry on. */
  skip() {
    if (this.picking || performance.now() - this.openedAt < 320) return;
    this.g.choose(-1);
  }

  /** Back to work after a win: announce the day the screen was covering. */
  next(sim) { this.g.resume(); this.say(dayName(sim.day), '', '', 1500); }

  summary(sim, { won, earned, record, unlocked }) {
    this.banner.replaceChildren();
    this.open(`<div class="sheet end"><h2>${won ? 'Christmas is saved' : 'The line broke'}</h2>
      <p class="lead">${won ? 'Satan has been returned without a receipt. Nine Boxing Days are next, and they are much worse.' + (unlocked ? ' Jesus can now lead your crew.' : '') : sim.day <= 1 ? 'They got past you on day 1. Stay out of the red lanes and aim for the green gates.' : `You held until ${sim.day <= FINAL_DAY ? `day ${sim.day}` : dayName(sim.day)}.`}${record ? ' That’s your best yet.' : ''}</p>
      <dl><div><dt>Happy customers</dt><dd>${sim.defeated}</dd></div><div><dt>Biggest crew</dt><dd>${sim.peak}</dd></div><div><dt>Time</dt><dd>${Math.floor(sim.time / 60)}:${String(Math.floor(sim.time % 60)).padStart(2, '0')}</dd></div><div><dt>Cookies</dt><dd>+${earned}</dd></div></dl>
      ${won ? '<button class="go" id="more">Work Boxing Day</button><div class="links"><button id="home">Finish here</button></div>' : '<button class="go" id="again">Try again</button><div class="links"><button id="same">Replay this seed</button><button id="home">Main menu</button></div>'}</div>`, 'dim');
    this.on('#more', () => this.next(sim)); this.on('#again', () => this.g.start()); this.on('#same', () => this.g.start(sim.seed)); this.on('#home', () => (won ? this.g.quit() : this.g.toMenu()));
  }
  /** The end of the game: nine Boxing Days cleared. */
  champion(sim, earned) {
    this.banner.replaceChildren();
    this.open(`<div class="champ"><img src="./victory.webp" alt="Santa in a steaming hot tub under the northern lights, raising a glass to you"><div class="toast">
      <h2>Congratulations!</h2><p>Twelve days of Christmas, nine Boxing Days, and the line held. Santa is off the clock.</p>
      <dl><div><dt>Happy customers</dt><dd>${sim.defeated.toLocaleString()}</dd></div><div><dt>Biggest crew</dt><dd>${sim.peak.toLocaleString()}</dd></div><div><dt>Cookies</dt><dd>+${earned.toLocaleString()}</dd></div></dl>
      <button class="go" id="home">Finish the game</button><div class="links"><button id="endless">Keep going in Endless</button></div></div></div>`, 'finale');
    this.on('#home', () => this.g.quit()); this.on('#endless', () => this.next(sim));
  }

  combo(id, run) {
    const [t, k] = id.split(':');
    if (t === 'evo') this.say(WEAPONS[k].evo.name, WEAPONS[k].evo.desc, 'gold', 2600); else this.say(SYNERGIES[k].name, SYNERGIES[k].desc, 'gold', 2400);
  }
}
const pips = (n, max) => `<span class="pips" aria-label="Rank ${n} of ${max}">${Array.from({ length: max }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
const chev = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 4 7 12l8 8' : 'M9 4l8 8-8 8'}" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
