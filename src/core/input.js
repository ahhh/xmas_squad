/**
 * Lane input. A tap picks a side of the screen; a swipe picks a direction.
 * The decision waits at most 90ms, so swipes that start on the "wrong" half still work.
 */
export function bindInput(el, { onMove, onKey }) {
  let p = null;
  const fire = (dir) => { onMove(dir); };
  const settle = () => { if (p && !p.done) { p.done = true; fire(p.x0 < innerWidth / 2 ? -1 : 1); } };
  el.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    settle();
    const q = p = { id: e.pointerId, x0: e.clientX, y0: e.clientY, done: false };
    setTimeout(() => { if (p === q && !q.moved) settle(); }, 90);
  });
  el.addEventListener('pointermove', (e) => {
    if (!p || e.pointerId !== p.id) return;
    const dx = e.clientX - p.x0;
    if (Math.abs(dx) > 7) p.moved = true;
    if (Math.abs(dx) > 22) { // each further swipe segment can shift another lane
      if (!p.done || p.swiped) fire(Math.sign(dx));
      p.done = p.swiped = true; p.x0 = e.clientX + Math.sign(dx) * 26;
    }
  });
  const up = (e) => { if (p && e.pointerId === p.id) { settle(); p = null; } };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', () => { p = null; });
  // iOS Safari: no scroll, rubber-banding, pinch or double-tap zoom over the game.
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (!e.target.closest?.('.scroll')) e.preventDefault(); }, { passive: false });
  for (const g of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(g, (e) => e.preventDefault());
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'a' || k === 'arrowleft') fire(-1);
    else if (k === 'd' || k === 'arrowright') fire(1);
    else onKey(k, e);
  });
}
