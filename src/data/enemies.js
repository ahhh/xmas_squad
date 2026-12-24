// Threat costs feed the encounter director's budget. hp/dmg are day-1 values.
// Types with threat <= 1.5 are "horde" units: they make up the bulk of every wave.
export const ENEMIES = {
  shopper:    { name: 'Bargain Hunter',  threat: 1,  hp: 15,  speed: 1.5, dmg: 1, xp: 1,  r: 0.5,  from: 1 },
  runner:     { name: 'Super Shopper',   threat: 1.5, hp: 12, speed: 4.2, dmg: 1, xp: 1,  r: 0.5,  from: 1 },
  kid:        { name: 'Crying Kid',      threat: 3,  hp: 28,  speed: 1.2, dmg: 1, xp: 2,  r: 0.45, from: 2, ranged: true },
  mom:        { name: 'Mall Mom',        threat: 4,  hp: 58,  speed: 1.3, dmg: 2, xp: 3,  r: 0.6,  from: 2, armor: 0.3 },
  fakeSanta:  { name: 'Fake Santa',      threat: 5,  hp: 52,  speed: 1.4, dmg: 2, xp: 3,  r: 0.65, from: 3, splits: 'miniSanta' },
  tot:        { name: 'Sugar-Rush Tot',  threat: 0.6, hp: 7,  speed: 3.0, dmg: 1, xp: 0.6, r: 0.36, from: 2 },
  pirate:     { name: 'Porch Pirate',    threat: 3,  hp: 34,  speed: 2.2, dmg: 2, xp: 3,  r: 0.5,  from: 3, hops: true },
  scooter:    { name: 'Scooter Gran',    threat: 6,  hp: 110, speed: 3.4, dmg: 3, xp: 5,  r: 0.7,  from: 4, heavy: true },
  caroler:    { name: 'Pushy Caroler',   threat: 6,  hp: 60,  speed: 1.3, dmg: 1, xp: 5,  r: 0.5,  from: 5, heals: true },
  hauler:     { name: 'Tree Hauler',     threat: 9,  hp: 150, speed: 1.1, dmg: 3, xp: 7,  r: 0.85, from: 6, armor: 0.35, blocks: true, heavy: true },
  manager:    { name: 'Floor Manager',   threat: 7,  hp: 80,  speed: 1.4, dmg: 1, xp: 6,  r: 0.5,  from: 7, rallies: true },
  // Hell only. `fly` units pass overhead: only weapons marked `hitsAir` can touch them, and they bomb the crew.
  imp:        { name: 'Overtime Imp',    threat: 1,  hp: 15,  speed: 2.3, dmg: 1, xp: 1,  r: 0.45, from: 10, map: 'hell' },
  brute:      { name: 'Returns Demon',   threat: 9,  hp: 170, speed: 1.3, dmg: 4, xp: 7,  r: 0.85, from: 10, map: 'hell', heavy: true, armor: 0.2 },
  flimp:      { name: 'Winged Imp',      threat: 4,  hp: 26,  speed: 3.0, dmg: 1, xp: 4,  r: 0.6,  from: 99, fly: 3.0, bombs: 2.6 },
  vulture:    { name: 'Bargain Vulture', threat: 8,  hp: 70,  speed: 2.0, dmg: 2, xp: 8,  r: 0.9,  from: 99, fly: 3.6, bombs: 3.6, anvil: true },
  mouse:      { name: 'Royal Mouse',     threat: 0.6, hp: 6, speed: 3.4, dmg: 1, xp: 0.5, r: 0.36, from: 99 },
  miniSanta:  { name: 'Faker Santa',     threat: 1,  hp: 14,  speed: 2.6, dmg: 1, xp: 1,  r: 0.4,  from: 99 },
  // Mall regulars, and two of its tougher ones: a quick shopper in a manual chair and a sturdy one in a power chair.
  wheelchair: { name: 'Weekend Shopper', threat: 6,  hp: 115, speed: 2.9, dmg: 3, xp: 5,  r: 0.65, from: 7, map: 'mall', heavy: true },
  powerchair: { name: 'Gift-List Grandpa', threat: 9, hp: 210, speed: 1.8, dmg: 4, xp: 7,  r: 0.7,  from: 7, map: 'mall', heavy: true, armor: 0.25 },
  // Followers: each day's boss brings their own, and they make up much of that day's crowd (see `fan` in BOSSES).
  superfan:   { name: 'Doorbuster Superfan', threat: 1, hp: 14, speed: 2.0, dmg: 1, xp: 1, r: 0.42, from: 99 },
  trainee:    { name: 'Mall Mom in Training', threat: 1, hp: 16, speed: 1.6, dmg: 1, xp: 1, r: 0.42, from: 99 },
  knockoff:   { name: 'Knockoff Elf',    threat: 1,  hp: 13,  speed: 2.2, dmg: 1, xp: 1,  r: 0.42, from: 99 },
  cousin:     { name: 'Distant Cousin',  threat: 1,  hp: 17,  speed: 1.4, dmg: 1, xp: 1,  r: 0.44, from: 99 },
  clerk:      { name: 'Unpaid Clerk',    threat: 1,  hp: 14,  speed: 1.7, dmg: 1, xp: 1,  r: 0.42, from: 99 },
  grumblet:   { name: 'Grumblet',        threat: 1,  hp: 15,  speed: 2.1, dmg: 1, xp: 1,  r: 0.42, from: 99 },
  snowpup:    { name: 'Snow Pup',        threat: 1,  hp: 17,  speed: 1.8, dmg: 1, xp: 1,  r: 0.44, from: 99 },
  bot:        { name: 'Delivery Bot',    threat: 1,  hp: 14,  speed: 2.6, dmg: 1, xp: 1,  r: 0.42, from: 99 },
  intern:     { name: 'Mega Intern',     threat: 1,  hp: 14,  speed: 2.4, dmg: 1, xp: 1,  r: 0.42, from: 99 },
  krampling:  { name: 'Krampling',       threat: 1,  hp: 15,  speed: 2.2, dmg: 1, xp: 1,  r: 0.42, from: 99 },
  ginger:     { name: 'Gingerbrat',      threat: 1,  hp: 14,  speed: 2.3, dmg: 1, xp: 1,  r: 0.42, from: 99 },
  advocate:   { name: 'Devil’s Advocate', threat: 1, hp: 16,  speed: 2.0, dmg: 1, xp: 1,  r: 0.42, from: 99 },
  returner:   { name: 'No-Receipt Guy',  threat: 5,  hp: 44,  speed: 2.4, dmg: 4, xp: 3,  r: 0.55, from: 4, bomb: true },
  cart:       { name: 'Cart Captain',    threat: 10, hp: 190, speed: 1.0, dmg: 4, xp: 7,  r: 0.95, from: 3, heavy: true },
  influencer: { name: 'Haul Influencer', threat: 8,  hp: 80,  speed: 0.9, dmg: 1, xp: 6,  r: 0.5,  from: 5, summons: 'shopper' },
};

// Elite modifiers. Each has an aura colour so it reads at a glance.
export const MODS = {
  wrapped:     { name: 'Gift-Wrapped',  color: '#58c7ff', desc: 'extra shield' },
  loyal:       { name: 'Loyalty Member', color: '#57e08a', desc: 'regenerates' },
  caffeinated: { name: 'Caffeinated',   color: '#ff9a3d', desc: 'faster' },
  coupons:     { name: 'Coupon-Stacked', color: '#d58bff', desc: 'resists damage' },
};

// One boss per day, none repeated. `moves` are defined in sim/bossMoves.js; `drop` is what rains down,
// and `fan` is the follower who fills the street that day.
export const BOSSES = {
  doorbuster:  { name: 'The Doorbuster', title: 'First in line since Tuesday', hp: 1500, scale: 2.25, moves: ['charge', 'slam', 'charge', 'adds'], fan: 'superfan', adds: 'superfan', drop: 'tv' },
  mallmother:  { name: 'The Mallmother', title: 'She would like to speak with Santa', hp: 1600, scale: 2.25, moves: ['barrage', 'adds', 'slam', 'barrage'], fan: 'trainee', adds: 'trainee', drop: 'bag' },
  counterfeit: { name: 'Counterfeit Claus', title: 'That beard is glued on', hp: 1500, scale: 2.8, moves: ['blink', 'sweep', 'blink', 'slam'], fan: 'knockoff', adds: 'miniSanta', drop: 'gift' },
  inlaws:      { name: 'The In-Laws', title: 'They’re staying until January', duo: ['fatherInLaw', 'motherInLaw'], fan: 'cousin' },
  fatherInLaw: { name: 'Father-in-Law', part: true, hp: 850, scale: 2.2, moves: ['golf', 'slam', 'golf'], adds: 'cousin', drop: 'golfball' },
  motherInLaw: { name: 'Mother-in-Law', part: true, hp: 850, scale: 2.2, moves: ['pincer', 'adds', 'pincer'], adds: 'cousin', drop: 'casserole' },
  scrooge:     { name: 'Ebenezer Scrooge', title: 'He brought all three ghosts', hp: 1500, scale: 2.2, moves: ['coins', 'ghosts', 'coins', 'adds'], fan: 'clerk', adds: 'clerk', drop: 'coin' },
  grumbler:    { name: 'The Grumbler', title: 'Came down the mountain to take it all back', hp: 1700, scale: 2.3, moves: ['steal', 'leap', 'steal', 'roll'], fan: 'grumblet', adds: 'grumblet', drop: 'sack' },
  krampus:     { name: 'Krampus', title: 'He has the other list', hp: 1600, scale: 2.2, moves: ['checker', 'whip', 'checker', 'adds'], fan: 'krampling', adds: 'krampling', drop: 'coal' },
  mouseking:   { name: 'The Mouse King', title: 'Still sore about the slipper', hp: 1500, scale: 2.4, moves: ['swarm', 'sabre', 'sabre'], fan: 'mouse', adds: 'mouse', drop: 'cheese' },
  yeti:        { name: 'Avalanche Annie', title: 'She heard there was a sale on ice', hp: 1750, scale: 2.4, moves: ['avalanche', 'roll', 'leap'], fan: 'snowpup', adds: 'snowpup', drop: 'ice' },
  drone:       { name: 'Same-Day Prime Mover', title: 'Your parcel has arrived. Repeatedly', hp: 1500, scale: 2.3, hover: 1.1, moves: ['laser', 'vans', 'laser', 'adds'], fan: 'bot', adds: 'bot', drop: 'parcel' },
  golem:       { name: 'The Ginger Dread Man', title: 'Back in the oven, and not happy about it', hp: 1600, scale: 2.5, splits: true, moves: ['leap', 'sweep', 'slam'], fan: 'ginger', adds: 'ginger', drop: 'gumdrop' },
  mega:        { name: 'Mr. Mega', title: 'He owns the mall. He does not do refunds', hp: 2100, scale: 2.6, moves: ['laser', 'coins', 'avalanche', 'swarm', 'checker', 'charge'], fan: 'intern', adds: 'intern', drop: 'coin' },
  satan:       { name: 'Satan', title: 'Not Santa. Check the spelling', hp: 2500, scale: 2.7, moves: ['trident', 'flyers', 'inferno', 'brimstone', 'trident', 'adds', 'inferno'], fan: 'advocate', adds: 'imp', drop: 'fireball' },
};
// Each map draws its bosses from its own pool, in random order. Mr. Mega closes the mall, Satan closes the year.
export const POOLS = {
  side: [['doorbuster', 'mallmother', 'counterfeit'], 3],
  main: [['inlaws', 'scrooge', 'grumbler', 'yeti'], 3],
  mall: [['mouseking', 'drone'], 2, 'mega'],
  hell: [['krampus', 'golem'], 2, 'satan'],
};

/** Seeded running order for the twelve days. After that, Boxing Day pairs up old faces. */
export function bossesFor(rng, day) {
  const order = Object.values(POOLS).flatMap(([ids, n, last]) => [...rng.shuffle(ids).slice(0, n), ...(last ? [last] : [])]);
  if (day <= order.length) return [order[day - 1]];
  const solo = order.filter((id) => !BOSSES[id].duo);
  for (let i = order.length + 1; i < day; i++) rng.next();
  const a = rng.pick(solo);
  return [a, rng.pick(solo.filter((id) => id !== a))];
}
