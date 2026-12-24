import './ui/style.css';
import { Sim, TICK } from './sim/sim.js';
import { Stage } from './render/scene.js';
import { View } from './render/view.js';
import { Overlay } from './render/overlay.js';
import { Sound } from './audio.js';
import { UI } from './ui/ui.js';
import { bindInput } from './core/input.js';
import { loadSave, writeSave, encodeSave, decodeSave } from './core/save.js';
import { watchCode } from './core/secret.js';
import { randomSeed } from './core/rng.js';
import { RARITY } from './data/skills.js';
import { LAST_DAY, dayName } from './sim/director.js';

const GOOD_OPS = ['add', 'mul', 'dmg', 'rate'];

class Game {
  constructor() {
    this.save = loadSave();
    this.sound = new Sound(this.save.settings);
    this.stage = new Stage(document.getElementById('game'), this.save.settings);
    this.overlay = new Overlay(document.getElementById('overlay'), this.stage);
    this.view = new View(this.stage, this.overlay, this.save.settings);
    this.view.reset(true);
    this.ui = new UI(document.getElementById('ui'), this);
    this.sim = null; this.state = 'menu'; this.acc = 0;
    bindInput(document.getElementById('game'), { onMove: (d) => this.move(d), onKey: (k) => this.key(k) });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.state === 'play') this.pause(); this.sound.suspend(true); } else this.sound.suspend(false); });
    addEventListener('pagehide', () => this.bank());
    // iOS only counts the end of a touch as a gesture that may start audio.
    for (const ev of ['pointerdown', 'pointerup']) addEventListener(ev, () => this.sound.unlock(), true);
    this.speed = 1;
    watchCode(() => this.state === 'menu' && this.ui.at === 'menu', () => this.findRudolf());
    // Ask the browser not to clear progress when it runs low on space.
    navigator.storage?.persist?.().catch(() => {});
    this.ui.menu(); this.sound.music('menu');
    this.last = performance.now();
    this.stage.engine.runRenderLoop(() => this.frame());
  }

  persist() { writeSave(this.save); }
  applySettings() { this.sound.apply(); this.stage.setQuality(this.save.settings.quality); }

  exportSave() { return encodeSave(this.save); }
  importSave(code) {
    const s = decodeSave(code);
    if (!s) return false;
    // Keep the same objects: other modules hold references to settings.
    const settings = Object.assign(this.save.settings, s.settings);
    Object.assign(this.save, s, { settings });
    this.persist(); this.applySettings();
    return true;
  }
  findRudolf() {
    const { save } = this, found = !save.commanders.includes('rudolf');
    if (found) save.commanders.push('rudolf');
    save.commander = 'rudolf'; this.persist();
    this.sound.unlock(); this.sound.play('combo');
    this.view.fx.confetti(0, 1.6, -0.6, 60, 6);
    this.ui.menu();
    this.ui.say(found ? 'Rudolf joined the crew' : 'Rudolf is ready', found ? 'He goes down in history' : '', 'gold', 2600);
  }
  briefing() { this.ui.say('Tree-Topper Launcher', 'Shoots down anything with wings', 'gold', 3000); }
  /** Shift or the on-screen button: 1x, 2x, 3x, back to 1x. */
  cycleSpeed() {
    if (this.state !== 'play') return;
    this.speed = (this.speed % 3) + 1; this.ui.speed(this.speed); this.sound.play('tick', this.speed * 3);
  }

  // ---- run lifecycle -----------------------------------------------------
  start(seed) {
    seed ||= new URLSearchParams(location.search).get('seed') || randomSeed();
    this.sim = new Sim({ seed, commander: this.save.commander, unlocks: this.save.unlocks, naughty: this.save.naughty && this.save.unlocks.includes('naughty') });
    this.banked = 0; this.acc = 0;
    this.view.reset(false);
    this.ui.close(); this.ui.showHud(true); this.speed = 1; this.ui.speed(1);
    this.state = 'play';
    this.save.runs++; this.persist();
    this.sound.unlock(); this.sound.music('battle');
    if (!this.save.tutorial) setTimeout(() => { if (this.state === 'play') this.ui.say('Tap left or right', 'to change lanes', '', 3200); }, 2200);
  }
  pause() { if (this.state !== 'play' || this.sim.choice) return; this.state = 'pause'; this.ui.paused(this.sim); }
  resume() { this.ui.close(); this.state = 'play'; this.last = performance.now(); }
  /** Moves cookies earned so far into the save. Safe to call repeatedly. */
  bank() {
    const s = this.sim;
    if (!s) return 0;
    const total = Math.round((s.cookies + Math.floor(s.defeated / 12)) * (s.naughty ? 1.75 : 1));
    this.save.cookies += total - this.banked; this.banked = total;
    const b = this.save.best;
    this.record = s.day > 1 && (s.day > b.day || (this.record && s.day === b.day));
    if (s.day > b.day) { b.day = s.day; b.seed = s.seed; }
    b.defeated = Math.max(b.defeated, s.defeated);
    this.persist();
    return total;
  }
  quit() { this.bank(); this.toMenu(); }
  toMenu() { this.sim = null; this.record = false; this.state = 'menu'; this.sound.dark = false; this.view.reset(true); this.ui.showHud(false); this.ui.menu(); this.sound.music('menu'); }
  choose(i) { this.sim.choose(i); this.ui.close(); this.state = 'play'; this.last = performance.now(); }

  move(d) {
    if (this.state !== 'play' || !this.sim || this.sim.choice) return;
    if (this.sim.move(d)) this.sound.play('move');
    if (!this.save.tutorial) { this.save.tutorial = true; this.persist(); }
  }
  key(k) {
    if (this.sim?.choice && '123'.includes(k)) this.ui.pick(+k - 1);
    else if (k === 'shift') this.cycleSpeed();
    else if (k === 'escape' || k === 'p') { if (this.state === 'play') this.pause(); else if (this.state === 'pause') this.resume(); }
  }

  // ---- events ------------------------------------------------------------
  handle(e) {
    const { sound: s, ui, sim } = this;
    this.view.event(e, sim);
    switch (e.type) {
      case 'fire': s.play(e.weapon); break;
      case 'hit': s.play('hit'); break;
      case 'defeat': s.play(e.boss ? 'win' : 'pop'); break;
      case 'blast': s.play('boom'); break;
      case 'loss': s.play('loss'); if (e.n >= Math.max(2, sim.troops * 0.04)) ui.hurt(); break; // nibbles from the crowd don't flash
      case 'gate': s.play(GOOD_OPS.includes(e.gate.op) || e.gate.op === 'trade' ? 'chime' : 'bad'); break;
      case 'gateUp': s.play('tick'); break;
      case 'crate': s.play('crate'); break;
      case 'slam': s.play('boom'); break;
      case 'crash': s.play('boom'); break;
      case 'bossMove': if (e.move !== 'adds' && e.move !== 'swarm') s.play('warn'); break;
      case 'airdrop': s.play('airdrop'); break;
      case 'surge': s.play('horn'); ui.say('Rush hour', 'Ho-Ho-Hold the line!', 'warn', 1400); break;
      case 'van': s.play('horn'); ui.say('Delivery van', 'Clear that lane', 'warn', 1500); break;
      case 'boss': s.play('boss'); s.music('boss'); ui.say(e.name, e.title, '', 2600); break;
      case 'bossDown': s.music('battle'); this.bank(); break;
      case 'map':
        s.dark = e.map === 'hell';
        // No card at the very start, or behind the victory screen.
        if (sim.time > 0.5 && this.state === 'play') {
          this.state = 'travel'; s.play('travel');
          ui.travel(sim.day, () => { if (this.sim === sim && this.state === 'travel') { this.state = 'play'; this.last = performance.now(); if (document.hidden) this.pause(); else if (sim.day === 10) this.briefing(); } });
        }
        break;
      case 'raise': s.play('combo'); ui.say('Rise', 'Your crew is back on its feet', 'gold', 2400); break;
      case 'breach': s.play(e.big ? 'boom' : 'breach'); break;
      case 'bombed': s.play('boom'); break;
      case 'gear': ui.say(`${RARITY[e.item.rarity]} ${e.item.name}`, e.replaced ? `Replaces your ${RARITY[e.replaced.rarity]} ${e.replaced.name}` : e.equipped ? 'Equipped' : 'Traded for 5 cookies', 'gold', 1500); break;
      case 'day': if (this.state !== 'travel') ui.say(dayName(e.day), '', '', 1500); if (e.day === LAST_DAY) new Image().src = './victory.webp'; break; // ready for the finale
      case 'combo': s.play('combo'); ui.combo(e.id, sim.run); break;
      case 'choice': s.play('level'); ui.offer(sim); break;
      case 'victory': {
        const unlocked = !this.save.commanders.includes('jesus');
        if (unlocked) this.save.commanders.push('jesus');
        this.save.best.wins++; this.state = 'pause'; this.view.cheer = 1; s.play('win'); this.endT = setTimeout(() => ui.summary(sim, { won: true, earned: this.bank(), record: this.record, unlocked }), 60); break;
      }
      case 'champion': this.state = 'pause'; this.view.cheer = 1; s.play('win'); this.endT = setTimeout(() => ui.champion(sim, this.bank()), 60); break;
      case 'gameover': this.state = 'over'; s.play('lose'); s.music(null); setTimeout(() => { if (this.state === 'over') ui.summary(sim, { won: false, earned: this.bank(), record: this.record }); }, 1300); break;
      default:
    }
  }

  frame() {
    const now = performance.now(), ms = now - this.last;
    this.last = now;
    const dt = Math.min(0.05, ms / 1000), { sim } = this;
    this.stage.watch(ms);
    const live = this.state === 'play' && sim && !sim.choice;
    if (live) {
      this.view.rate = this.speed;
      this.acc += dt * this.speed * this.view.timeScale(dt);
      while (this.acc >= TICK) { this.acc -= TICK; sim.step(); if (sim.choice || sim.over) { this.acc = 0; break; } }
    }
    // Drained even when paused: choices emit events of their own.
    if (sim && sim.events.length) { const ev = sim.events; sim.events = []; for (const e of ev) this.handle(e); }
    this.view.render(this.sim, live ? this.acc / TICK : 1, dt, { paused: this.sim && !live && this.state !== 'over', commander: this.save.commander });
    if (this.sim) {
      const p = this.overlay.vp ? this.overlay.project(this.view.x, 2.35, 0.6) : { x: -99, y: -99 };
      this.ui.hudUpdate(this.sim, p);
    }
    this.stage.scene.render();
    if (!this.ready) { this.ready = true; document.getElementById('load').classList.add('off'); }
  }
}

async function boot() {
  // Canvas-drawn signs and gates need the fonts before first paint.
  await Promise.race([Promise.all([document.fonts.load('800 40px "Sansita Swashed Variable"'), document.fonts.load('800 20px Sansita')]), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
  try { const g = new Game(); if (import.meta.env.DEV || location.hash === '#debug') window.game = g; } catch (e) {
    console.error(e);
    document.getElementById('load').textContent = 'This game needs WebGL 2. Try updating your browser, or turn on hardware acceleration.';
  }
}
boot();
