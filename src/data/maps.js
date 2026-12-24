// A new place every three days. `look` names the scenery in render/street.js, `sky` a palette in render/scene.js.
export const MAPS = {
  side: { name: 'Sugarplum Lane', lanes: 2, look: 'side', sky: 'dusk' },
  main: { name: 'Main Street', lanes: 3, look: 'main', sky: 'night' },
  mall: { name: 'Inside the Mega Mall', lanes: 5, look: 'mall', sky: 'mall' },
  hell: { name: 'Hell', lanes: 7, look: 'hell', sky: 'hell' },
};
export const DAYS_PER_MAP = 3;
const ORDER = ['side', 'main', 'mall', 'hell'];

/** After day 12 the tour repeats, skipping the two-lane street. */
export function mapFor(day) {
  const k = Math.floor((day - 1) / DAYS_PER_MAP);
  return k < ORDER.length ? ORDER[k] : ORDER[1 + ((k - ORDER.length) % 3)];
}
