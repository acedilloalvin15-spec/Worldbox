export const SPECIES = {
  human: {
    label: 'Human', icon: '🧍',
    skillTree: 'survivor', routine: { activity: 'diurnal', shelterIn: ['storm', 'snow'], shelterTerrain: 'FOREST' },
    stats: { speed: .16, maxAge: 2600, hungerRate: .045, reproduction: 420, cap: 60, hp: 60, attack: 8, defense: 4 },
    diet: ['berries', 'fish', 'forest'],
    behavior: { threatRange: 6, foodThreshold: 45, huntThreshold: 60, huntRange: 10 }
  },
  elf: {
    label: 'Elf', icon: '🧝',
    skillTree: 'survivor', routine: { activity: 'diurnal', shelterIn: ['storm'], shelterTerrain: 'FOREST', migrateIn: ['heatwave'], migrateTerrain: 'FOREST' },
    stats: { speed: .18, maxAge: 4200, hungerRate: .035, reproduction: 700, cap: 45, hp: 60, attack: 8, defense: 4 },
    diet: ['berries', 'fish', 'forest'],
    behavior: { threatRange: 6, foodThreshold: 45, huntThreshold: 60, huntRange: 10 }
  },
  dwarf: {
    label: 'Dwarf', icon: '🧔',
    skillTree: 'survivor', routine: { activity: 'diurnal', shelterIn: ['storm', 'snow'], shelterTerrain: 'FOREST' },
    stats: { speed: .13, maxAge: 3400, hungerRate: .040, reproduction: 550, cap: 45, hp: 60, attack: 8, defense: 4 },
    diet: ['berries', 'fish', 'forest'],
    behavior: { threatRange: 6, foodThreshold: 45, huntThreshold: 60, huntRange: 10 }
  },
  orc: {
    label: 'Orc', icon: '👹',
    skillTree: 'predator', routine: { activity: 'nocturnal', shelterIn: ['storm', 'snow'], shelterTerrain: 'FOREST' },
    stats: { speed: .15, maxAge: 2200, hungerRate: .050, reproduction: 380, cap: 45, hp: 75, attack: 10, defense: 4 },
    diet: ['berries', 'fish', 'forest'],
    behavior: { threatRange: 6, foodThreshold: 45, huntThreshold: 60, huntRange: 10 }
  },
  sheep: {
    label: 'Sheep', icon: '🐑',
    skillTree: 'survivor', routine: { activity: 'diurnal', shelterIn: ['storm', 'snow'], shelterTerrain: 'FOREST' },
    community: { name: 'herd', minMembers: 2, groupRange: 7, territoryRadius: 5, defend: false },
    stats: { speed: .10, maxAge: 1600, hungerRate: .060, reproduction: 300, cap: 100, hp: 40, attack: 1, defense: 1 },
    diet: ['berries', 'grass'],
    behavior: { threatRange: 6, foodThreshold: 20, huntThreshold: 101, huntRange: 0 }
  },
  wolf: {
    label: 'Wolf', icon: '🐺',
    skillTree: 'predator', routine: { activity: 'nocturnal', shelterIn: ['storm', 'snow'], shelterTerrain: 'FOREST' },
    community: { name: 'pack', minMembers: 2, groupRange: 8, territoryRadius: 8, defend: true },
    evolutions: [{ to: 'werewolf', when: { stage: 'elder', kills: 3 } }],
    stats: { speed: .26, maxAge: 2000, hungerRate: .050, reproduction: 600, cap: 36, hp: 80, attack: 9, defense: 3 },
    diet: ['prey'],
    behavior: { threatRange: 6, foodThreshold: 101, huntThreshold: 30, huntRange: 10 }
  },
  dragon: {
    label: 'Dragon', icon: '🐉',
    skillTree: 'guardian', routine: { activity: 'diurnal' },
    stats: { speed: .34, maxAge: 6000, hungerRate: .020, reproduction: 99999, cap: 3, hp: 250, attack: 40, defense: 20 },
    diet: ['prey'],
    habitat: 'air',
    behavior: { threatRange: 0, foodThreshold: 101, huntThreshold: 15, huntRange: 16 }
  },
  unicorn: {
    stats: { speed: .22, maxAge: 5000, hungerRate: .020, reproduction: 99999, cap: 3, hp: 120, attack: 10, defense: 12 },
    label: 'Unicorn', icon: '🦄',
    skillTree: 'guardian', routine: { activity: 'diurnal', shelterIn: ['storm', 'snow'], shelterTerrain: 'FOREST' },
    community: { name: 'herd', minMembers: 2, groupRange: 8, territoryRadius: 7, defend: false },
    legendary: { weight: 5, cooldown: 16000, terrain: 'FOREST', weather: ['clear', 'rain'] },
    diet: ['grass'],
    behavior: { threatRange: 6, foodThreshold: 20, huntThreshold: 101, huntRange: 0 }
  },
  goblin: extra('Goblin', '👺', 'humanoid', '#68ad3e', { speed: .19, maxAge: 1800, hungerRate: .05, reproduction: 320, cap: 36, hp: 42, attack: 7, defense: 2 }, ['berries', 'forest']),
  troll: extra('Troll', '🧌', 'giant', '#7c91bd', { speed: .11, maxAge: 2300, hungerRate: .06, reproduction: 850, cap: 12, hp: 180, attack: 18, defense: 9 }, ['berries', 'forest']),
  fairy: { ...extra('Fairy', '🧚', 'winged', '#80d4f4', { speed: .24, maxAge: 3800, hungerRate: .025, reproduction: 950, cap: 24, hp: 28, attack: 2, defense: 2 }, ['berries', 'forest'], {}, 'air'), evolutions: [{ to: 'angel', when: { stage: 'elder', level: 3 } }] },
  phoenix: { ...extra('Phoenix', '🔥', 'winged', '#fa772d', { speed: .29, maxAge: 5200, hungerRate: .025, reproduction: 99999, cap: 2, hp: 160, attack: 22, defense: 12 }, ['prey'], { huntThreshold: 50, huntRange: 14 }, 'air'), legendary: { weight: 3, cooldown: 22000, terrain: 'FOREST', weather: ['clear', 'heatwave'] } },
  griffin: extra('Griffin', '🦅', 'beast', '#c18a52', { speed: .27, maxAge: 3600, hungerRate: .045, reproduction: 720, cap: 8, hp: 125, attack: 18, defense: 8 }, ['prey'], { huntThreshold: 50, huntRange: 12 }, 'air'),
  cyclops: extra('Cyclops', '👁️', 'giant', '#d9935d', { speed: .12, maxAge: 2600, hungerRate: .05, reproduction: 950, cap: 8, hp: 170, attack: 20, defense: 9 }, ['berries', 'forest']),
  minotaur: extra('Minotaur', '🐂', 'giant', '#98613c', { speed: .17, maxAge: 3000, hungerRate: .04, reproduction: 760, cap: 12, hp: 130, attack: 17, defense: 8 }, ['berries', 'grass']),
  kraken: extra('Kraken', '🐙', 'aquatic', '#9d62c9', { speed: .18, maxAge: 4200, hungerRate: .035, reproduction: 99999, cap: 3, hp: 230, attack: 30, defense: 16 }, ['prey'], { huntThreshold: 35, huntRange: 12 }, 'aquatic'),
  zombie: extra('Zombie', '🧟', 'undead', '#84a35c', { speed: .09, maxAge: 2500, hungerRate: .025, reproduction: 99999, cap: 30, hp: 60, attack: 8, defense: 3 }, ['prey'], { huntThreshold: 55, huntRange: 6 }),
  skeleton: extra('Skeleton', '💀', 'undead', '#d9d4c3', { speed: .14, maxAge: 4000, hungerRate: 0, reproduction: 99999, cap: 30, hp: 48, attack: 10, defense: 3 }, []),
  vampire: extra('Vampire', '🧛', 'undead', '#ad344c', { speed: .2, maxAge: 5000, hungerRate: .025, reproduction: 99999, cap: 8, hp: 105, attack: 16, defense: 9 }, ['prey'], { huntThreshold: 45, huntRange: 10 }),
  werewolf: extra('Werewolf', '🐺', 'beast', '#858c9d', { speed: .25, maxAge: 2300, hungerRate: .05, reproduction: 620, cap: 18, hp: 105, attack: 15, defense: 6 }, ['prey'], { huntThreshold: 45, huntRange: 12 }),
  demon: extra('Demon', '😈', 'winged', '#cf493d', { speed: .21, maxAge: 5000, hungerRate: .035, reproduction: 99999, cap: 6, hp: 160, attack: 22, defense: 13 }, ['prey'], { huntThreshold: 50, huntRange: 12 }, 'air'),
  giant_spider: extra('Giant Spider', '🕷️', 'spider', '#a84042', { speed: .2, maxAge: 1900, hungerRate: .05, reproduction: 520, cap: 22, hp: 76, attack: 12, defense: 5 }, ['prey'], { huntThreshold: 45, huntRange: 9 }),
  stone_golem: extra('Stone Golem', '🗿', 'giant', '#a18c7b', { speed: .08, maxAge: 99999, hungerRate: 0, reproduction: 99999, cap: 4, hp: 300, attack: 22, defense: 28 }, []),
  ice_giant: extra('Ice Giant', '🧍', 'giant', '#86d7f4', { speed: .1, maxAge: 6500, hungerRate: .02, reproduction: 99999, cap: 3, hp: 260, attack: 26, defense: 18 }, ['prey'], { huntThreshold: 75, huntRange: 10 }),
  hydra: { ...extra('Hydra', '🐲', 'serpent', '#7fb744', { speed: .16, maxAge: 7000, hungerRate: .025, reproduction: 99999, cap: 3, hp: 280, attack: 30, defense: 18 }, ['prey'], { huntThreshold: 40, huntRange: 14 }), legendary: { weight: 2, cooldown: 28000, terrain: 'MOUNTAIN', weather: ['storm', 'snow'] } },
  angel: { ...extra('Angel', '😇', 'winged', '#e3d6af', { speed: .22, maxAge: 7000, hungerRate: .015, reproduction: 99999, cap: 4, hp: 170, attack: 18, defense: 18 }, ['berries', 'forest'], {}, 'air'), legendary: { weight: 1, cooldown: 36000, terrain: 'FOREST', weather: ['clear'] } },
  leviathan: { ...extra('Leviathan', '🐋', 'aquatic', '#3888c4', { speed: .17, maxAge: 9000, hungerRate: .02, reproduction: 99999, cap: 2, hp: 340, attack: 34, defense: 24 }, ['prey'], { huntThreshold: 35, huntRange: 16 }, 'aquatic'), legendary: { weight: 2, cooldown: 30000, terrain: 'WATER', weather: ['rain', 'storm'] } },
  lich: extra('Lich', '🧙', 'undead', '#9460ce', { speed: .12, maxAge: 99999, hungerRate: 0, reproduction: 99999, cap: 3, hp: 130, attack: 24, defense: 12 }, [])
};

function extra(label, icon, sprite, tint, stats, diet, behavior = {}, habitat = 'land') {
  const predatory = diet.includes('prey');
  return {
    label, icon, sprite, tint, habitat,
    stats: { ...stats },
    diet,
    skillTree: predatory ? 'predator' : sprite === 'giant' ? 'guardian' : 'survivor',
    routine: habitat === 'aquatic'
      ? { activity: 'nocturnal' }
      : { activity: predatory ? 'nocturnal' : 'diurnal', shelterIn: ['storm', 'snow'], shelterTerrain: 'FOREST', migrateIn: ['heatwave'], migrateTerrain: 'FOREST' },
    community: { name: `${label.toLowerCase()} group`, minMembers: 2, groupRange: 7, territoryRadius: 6, defend: true },
    mutationRate: .025,
    behavior: { threatRange: 6, foodThreshold: diet.length ? 45 : 101, huntThreshold: 101, huntRange: 0, ...behavior }
  };
}

export const STATS = Object.fromEntries(
  Object.entries(SPECIES).map(([type, definition]) => [type, definition.stats])
);
