// `stats` are added once per rank to the run's stat block. Behavioural skills are read by the sim via `rank(id)`.
export const SKILLS = {
  cookieFuel:  { name: 'Cookie Fuel',        icon: 'cookie',  max: 5, rarity: 0, tags: [],         desc: '+15% damage', stats: { dmg: 0.15 } },
  overtime:    { name: 'Overtime Shift',     icon: 'clock',   max: 5, rarity: 0, tags: [],         desc: '+12% fire rate', stats: { rate: 0.12 } },
  niceList:    { name: 'Nice List',          icon: 'scroll',  max: 5, rarity: 0, tags: ['crit'],   desc: '+8% chance to crit', stats: { crit: 0.08 } },
  bigBow:      { name: 'Big Bow',            icon: 'bow',     max: 3, rarity: 1, tags: ['crit'],   desc: '+45% crit damage', stats: { critDmg: 0.45 } },
  mittens:     { name: 'Magnetic Mittens',   icon: 'mitten',  max: 3, rarity: 0, tags: [],         desc: '+20% cheer (XP)', stats: { xp: 0.2 } },
  naughtyList: { name: 'Naughty List',       icon: 'coal',    max: 3, rarity: 1, tags: [],         desc: '+22% damage to elites and bosses', stats: { bossDmg: 0.22 } },
  stocking:    { name: 'Stocking Stuffer',   icon: 'stocking', max: 3, rarity: 1, tags: ['recruit'], desc: 'Gates add 15% more elves', stats: { gate: 0.15 } },
  puffer:      { name: 'Puffer Jackets',     icon: 'jacket',  max: 3, rarity: 1, tags: ['guard'],  desc: 'Lose 12% fewer elves when hit', stats: { armor: 0.12 } },
  frostbite:   { name: 'Frostbite',          icon: 'flake',   max: 3, rarity: 1, tags: ['frost'],  desc: 'Hits chill, slowing by 18%' },
  ricochet:    { name: 'Ricochet Ribbon',    icon: 'ribbon',  max: 3, rarity: 1, tags: ['shot'],   desc: 'Shots bounce to 1 more target, in any lane' },
  crossfire:   { name: 'Crossfire',          icon: 'cross',   max: 3, rarity: 2, tags: ['lane'],   desc: 'Also fire into the lanes beside you at 30% strength' },
  piercing:    { name: 'Wrapping Speed',     icon: 'tape',    max: 3, rarity: 1, tags: ['shot'],   desc: 'Throw 18% more shots' },
  cluster:     { name: 'Cluster Crumbs',     icon: 'crumbs',  max: 3, rarity: 1, tags: ['blast'],  desc: 'Blasts throw off 3 extra crumbs' },
  tinsel:      { name: 'Conductive Tinsel',  icon: 'bolt',    max: 3, rarity: 1, tags: ['volt'],   desc: 'Light strings chain 2 more times and can jump lanes' },
  marshmallow: { name: 'Extra Marshmallows', icon: 'mug',     max: 3, rarity: 1, tags: ['heat'],   desc: 'Hits can scald for damage over time' },
  sugarRush:   { name: 'Sugar Rush',         icon: 'candy',   max: 3, rarity: 2, tags: ['shot'],   desc: 'Every 12s, fire twice as fast for a while' },
  jingle:      { name: 'Recruitment Jingle', icon: 'bell',    max: 3, rarity: 2, tags: ['recruit'], desc: '4% chance to recruit an elf per happy customer' },
  shell:       { name: 'Candy Shell',        icon: 'shield',  max: 3, rarity: 2, tags: ['guard'],  desc: 'Blocks one hit, then recharges' },
  nutcracker:  { name: 'Nutcracker Guard',   icon: 'soldier', max: 3, rarity: 2, tags: ['drone'],  desc: 'A nutcracker joins and covers the lane beside you' },
  assembly:    { name: 'Assembly Line',      icon: 'gear',    max: 2, rarity: 2, tags: ['drone'],  desc: 'Nutcrackers fire 40% faster' },
  cocoaBreak:  { name: 'Cocoa Break',        icon: 'heart',   max: 3, rarity: 1, tags: ['guard'],  desc: 'An elf returns to work every few seconds' },
  snowEffect:  { name: 'Snowball Effect',    icon: 'snowball', max: 3, rarity: 2, tags: ['frost'], desc: 'Each happy customer adds 1% damage today (up to 25%)' },
  jesus:       { name: 'Jesus Walks With You', icon: 'dove', max: 3, rarity: 4, minLevel: 14, tags: ['guard'], desc: 'His light reaches your whole lane and the air above it, lost elves return, and once per run he raises a fallen crew' },
  icicle:      { name: 'Falling Icicles',    icon: 'icicle',  max: 3, rarity: 2, tags: ['frost', 'blast'], desc: 'Hits have a 5% chance to drop an icicle' },
};

// Non-weapon combos. Weapon evolutions live in weapons.js.
export const SYNERGIES = {
  parade:     { name: 'Nutcracker Parade', needs: ['nutcracker', 'assembly'], desc: 'One more nutcracker, and they all fire in pairs.' },
  flashFreeze:{ name: 'Flash Freeze',      needs: ['frostbite', 'icicle'],    desc: 'Chilled targets take 25% more damage.' },
  boilOver:   { name: 'Boil Over',         needs: ['marshmallow', 'niceList'], desc: 'Crits always scald.' },
  openHouse:  { name: 'Open Enrollment',   needs: ['jingle', 'stocking'],     desc: 'Recruits arrive in threes.' },
};

export const RARITY = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
