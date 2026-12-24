// 25 pieces of gear over four slots. `main` is the day-1 common value; rolls and rarity scale it.
export const STAT_INFO = {
  dmg: ['damage', '%'], rate: ['fire rate', '%'], crit: ['crit chance', '%'], critDmg: ['crit damage', '%'],
  xp: ['cheer', '%'], gate: ['gate elves', '%'], armor: ['fewer elves lost', '%'], bossDmg: ['boss damage', '%'],
  blast: ['blast size', '%'], regen: ['elves returning', '%'],
};
export const SLOTS = { hat: 'Hat', mitts: 'Mittens', boots: 'Boots', charm: 'Charm' };

export const ITEMS = {
  pomHat:      { name: 'Pom-Pom Hat',        slot: 'hat',   main: ['dmg', 0.08], min: 0 },
  earmuffs:    { name: 'Earmuffs',           slot: 'hat',   main: ['armor', 0.05], min: 0 },
  partyCrown:  { name: 'Paper Party Crown',  slot: 'hat',   main: ['xp', 0.12], min: 0 },
  minersLamp:  { name: 'Coal Miner’s Lamp',  slot: 'hat',   main: ['crit', 0.05], min: 1 },
  antlers:     { name: 'Felt Antlers',       slot: 'hat',   main: ['rate', 0.08], min: 1 },
  starTopper:  { name: 'Star Topper',        slot: 'hat',   main: ['dmg', 0.13], min: 3 },
  woolMitts:   { name: 'Wool Mittens',       slot: 'mitts', main: ['rate', 0.07], min: 0 },
  ovenMitts:   { name: 'Oven Mitts',         slot: 'mitts', main: ['blast', 0.12], min: 0 },
  tapeCuffs:   { name: 'Tape Cuffs',         slot: 'mitts', main: ['dmg', 0.08], min: 0 },
  toyGloves:   { name: 'Toymaker’s Gloves',  slot: 'mitts', main: ['critDmg', 0.18], min: 1 },
  ribbonGrips: { name: 'Ribbon Grips',       slot: 'mitts', main: ['crit', 0.05], min: 1 },
  goldThimble: { name: 'Golden Thimble',     slot: 'mitts', main: ['rate', 0.13], min: 3 },
  curlyShoes:  { name: 'Curly-Toe Shoes',    slot: 'boots', main: ['gate', 0.06], min: 0 },
  snowBoots:   { name: 'Snow Boots',         slot: 'boots', main: ['armor', 0.06], min: 0 },
  slippers:    { name: 'Reindeer Slippers',  slot: 'boots', main: ['regen', 0.3], min: 0 },
  skates:      { name: 'Silver Skates',      slot: 'boots', main: ['rate', 0.08], min: 1 },
  sleighShoes: { name: 'Sleigh-Runner Boots', slot: 'boots', main: ['bossDmg', 0.14], min: 2 },
  bellSpats:   { name: 'Bell Spats',         slot: 'boots', main: ['gate', 0.11], min: 3 },
  jingleBell:  { name: 'Lucky Jingle Bell',  slot: 'charm', main: ['crit', 0.05], min: 0 },
  gingerbread: { name: 'Gingerbread Charm',  slot: 'charm', main: ['regen', 0.35], min: 0 },
  snowGlobe:   { name: 'Snow Globe',         slot: 'charm', main: ['blast', 0.14], min: 1 },
  coalLump:    { name: 'Polished Coal',      slot: 'charm', main: ['bossDmg', 0.14], min: 1 },
  wishList:    { name: 'Laminated Wish List', slot: 'charm', main: ['xp', 0.16], min: 1 },
  glassStar:   { name: 'Blown-Glass Star',   slot: 'charm', main: ['critDmg', 0.26], min: 2 },
  northLight:  { name: 'Bottled Aurora',     slot: 'charm', main: ['dmg', 0.15], min: 4 },
};
