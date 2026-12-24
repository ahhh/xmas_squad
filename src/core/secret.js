/**
 * Up Up Down Down Left Right Left Right B A. On a touchscreen: swipe the
 * directions, then tap twice for B and A.
 */
const CODE = ['up', 'up', 'down', 'down', 'left', 'right', 'left', 'right', 'b', 'a'];
const KEYS = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right', b: 'b', a: 'a' };

export function watchCode(active, onUnlock) {
  let at = 0;
  const feed = (k) => {
    // On a miss, keep the longest tail that could still be a fresh start.
    if (k === CODE[at]) at++;
    else if (at === 2 && k === 'up') at = 2;
    else at = k === 'up' ? 1 : 0;
    if (at === CODE.length) { at = 0; onUnlock(); }
  };
  addEventListener('keydown', (e) => { if (active() && !e.repeat) { const k = KEYS[e.key.toLowerCase()]; if (k) feed(k); else if (e.key.length === 1) at = 0; } });
  let p = null;
  addEventListener('pointerdown', (e) => { p = active() ? { x: e.clientX, y: e.clientY } : null; });
  addEventListener('pointerup', (e) => {
    if (!p || !active()) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) > 30) feed(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down');
    else if (at >= 8) feed(CODE[at]);
  });
}
