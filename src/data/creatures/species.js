export const SPECIES = {
  human: {
    stats: { speed: .16, maxAge: 2600, hungerRate: .045, reproduction: 420, cap: 60, hp: 60, attack: 8, defense: 4 },
    diet: ['berries', 'fish', 'forest'],
    behavior: { threatRange: 6, foodThreshold: 45, huntThreshold: 60, huntRange: 10 }
  },
  elf: {
    stats: { speed: .18, maxAge: 4200, hungerRate: .035, reproduction: 700, cap: 45, hp: 60, attack: 8, defense: 4 },
    diet: ['berries', 'fish', 'forest'],
    behavior: { threatRange: 6, foodThreshold: 45, huntThreshold: 60, huntRange: 10 }
  },
  dwarf: {
    stats: { speed: .13, maxAge: 3400, hungerRate: .040, reproduction: 550, cap: 45, hp: 60, attack: 8, defense: 4 },
    diet: ['berries', 'fish', 'forest'],
    behavior: { threatRange: 6, foodThreshold: 45, huntThreshold: 60, huntRange: 10 }
  },
  orc: {
    stats: { speed: .15, maxAge: 2200, hungerRate: .050, reproduction: 380, cap: 45, hp: 75, attack: 10, defense: 4 },
    diet: ['berries', 'fish', 'forest'],
    behavior: { threatRange: 6, foodThreshold: 45, huntThreshold: 60, huntRange: 10 }
  },
  sheep: {
    stats: { speed: .10, maxAge: 1600, hungerRate: .060, reproduction: 300, cap: 100, hp: 40, attack: 1, defense: 1 },
    diet: ['berries', 'grass'],
    behavior: { threatRange: 6, foodThreshold: 20, huntThreshold: 101, huntRange: 0 }
  },
  wolf: {
    stats: { speed: .26, maxAge: 2000, hungerRate: .050, reproduction: 600, cap: 36, hp: 80, attack: 9, defense: 3 },
    diet: ['prey'],
    behavior: { threatRange: 6, foodThreshold: 101, huntThreshold: 30, huntRange: 10 }
  },
  dragon: {
    stats: { speed: .34, maxAge: 6000, hungerRate: .020, reproduction: 99999, cap: 3, hp: 250, attack: 40, defense: 20 },
    diet: ['prey'],
    behavior: { threatRange: 0, foodThreshold: 101, huntThreshold: 15, huntRange: 16 }
  },
  unicorn: {
    stats: { speed: .22, maxAge: 5000, hungerRate: .020, reproduction: 99999, cap: 3, hp: 120, attack: 10, defense: 12 },
    diet: ['grass'],
    behavior: { threatRange: 6, foodThreshold: 20, huntThreshold: 101, huntRange: 0 }
  }
};

export const STATS = Object.fromEntries(
  Object.entries(SPECIES).map(([type, definition]) => [type, definition.stats])
);
