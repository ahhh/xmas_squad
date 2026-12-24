import { COMMANDERS, STARTERS, UNLOCKS } from '../data/meta.js';

const KEY = 'hohohold.save';
const VERSION = 1;
const fresh = () => ({
  version: VERSION, cookies: 0, unlocks: [], commanders: [...STARTERS], commander: 'santa', naughty: false,
  best: { day: 0, defeated: 0, seed: null, wins: 0 }, runs: 0, tutorial: false,
  settings: { music: true, sfx: true, reduced: false, quality: 'auto' },
});

/** Accepts only well-formed saves, so a bad or tampered code can't break the game. */
function restore(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== VERSION) return null;
  const f = fresh(), s = { ...f, ...raw, best: { ...f.best, ...raw.best }, settings: { ...f.settings, ...raw.settings } };
  // Yampa Dog took over from Foreman Fig; anyone who hired Fig keeps their leader.
  const renamed = (c) => (c === 'headElf' ? 'yampa' : c);
  if (Array.isArray(s.commanders)) s.commanders = s.commanders.map(renamed);
  s.commander = renamed(s.commander);
  s.cookies = Math.max(0, Math.floor(Number(s.cookies)) || 0);
  s.unlocks = Array.isArray(s.unlocks) ? [...new Set(s.unlocks.filter((u) => UNLOCKS[u]))] : [];
  s.commanders = Array.isArray(s.commanders) ? [...new Set([...STARTERS, ...s.commanders.filter((c) => COMMANDERS[c])])] : [...STARTERS];
  if (!COMMANDERS[s.commander]) s.commander = 'santa';
  for (const k of ['day', 'defeated', 'wins']) s.best[k] = Math.max(0, Math.floor(Number(s.best[k])) || 0);
  if (!['auto', 'low', 'medium', 'high'].includes(s.settings.quality)) s.settings.quality = 'auto';
  return s;
}

export const encodeSave = (s) => `HOHO-${btoa(JSON.stringify(s))}`;
export function decodeSave(code) {
  try { return restore(JSON.parse(atob(code.trim().replace(/^HOHO-/, '')))); } catch { return null; }
}

export function loadSave() {
  try {
    const s = restore(JSON.parse(localStorage.getItem(KEY)));
    if (s) return s;
  } catch { /* private mode or corrupt data: start fresh */ }
  const f = fresh();
  if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) f.settings.reduced = true;
  return f;
}
export function writeSave(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ }
}
