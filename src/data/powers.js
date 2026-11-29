import { SPECIES } from './creatures/species.js';

const P = (id, icon, label, description, category, brush = false) => ({ id, icon, label, description, category, brush });
const coreCreaturePowers = new Set(['human', 'elf', 'dwarf', 'orc', 'dragon', 'sheep', 'wolf']);
const additionalCreaturePowers = Object.entries(SPECIES)
  .filter(([id]) => !coreCreaturePowers.has(id))
  .map(([id, species]) => P(id, species.icon, species.label, `Spawn ${species.label.toLowerCase()}.`, 'Life'));

export const POWERS = [
  P('inspect', '🔍', 'Inspect', 'Click a creature or settlement.', 'Tools'),
  P('human', '🧍', 'Human', 'Spawn adaptable humans.', 'Life'),
  P('elf', '🧝', 'Elf', 'Spawn forest elves.', 'Life'),
  P('dwarf', '🧔', 'Dwarf', 'Spawn mountain dwarves.', 'Life'),
  P('orc', '👹', 'Orc', 'Spawn warlike orcs.', 'Life'),
  P('dragon', '🐉', 'Create Dragon', 'Create a dragon directly on the map.', 'Life'),
  P('sheep', '🐑', 'Sheep', 'Spawn herbivores.', 'Life'),
  P('wolf', '🐺', 'Wolf', 'Spawn predators.', 'Life'),
  ...additionalCreaturePowers,
  P('berry_bush', '🫐', 'Berry Bush', 'Create food.', 'Food', true),
  P('fish', '🐟', 'Fish', 'Add fish to water.', 'Food', true),
  P('land', '🟫', 'Land', 'Raise grassland.', 'Terrain', true),
  P('water', '🌊', 'Water', 'Flood land.', 'Terrain', true),
  P('forest', '🌳', 'Forest', 'Grow forests.', 'Terrain', true),
  P('mountain', '⛰️', 'Mountain', 'Raise mountains.', 'Terrain', true),
  P('sand', '🏖️', 'Sand', 'Create sand.', 'Terrain', true),
  P('lightning', '⚡', 'Lightning', 'Strike lightning.', 'Disasters'),
  P('meteor', '☄️', 'Meteor', 'Call a meteor.', 'Disasters'),
  P('fire', '🔥', 'Fire', 'Ignite terrain.', 'Disasters', true),
  P('earthquake', '🌋', 'Earthquake', 'Crack land and topple buildings.', 'Disasters'),
  P('plague', '☣️', 'Plague', 'Infect intelligent creatures.', 'Disasters'),
  P('heal', '💚', 'Heal', 'Heal, cleanse and extinguish fire.', 'Divine', true),
  P('bless', '✨', 'Bless', 'Strengthen creatures.', 'Magic', true),
  P('curse', '☠️', 'Curse', 'Weaken creatures.', 'Magic', true),
  P('fireball', '🔥', 'Fireball', 'Magical explosion.', 'Magic'),
  P('freeze', '❄️', 'Freeze', 'Freeze water and creatures.', 'Magic', true),
  P('teleport', '🌀', 'Teleport', 'Scatter creatures.', 'Magic'),
  P('summon_dragon', '🐉', 'Dragon', 'Summon a dragon.', 'Fantasy'),
  P('summon_unicorn', '🦄', 'Unicorn', 'Summon a unicorn.', 'Fantasy'),
  P('boss_dragon', '🐉', 'Elder Dragon', 'Summon a boss dragon with greatly increased health and combat strength.', 'Fantasy'),
  P('boss_hydra', '🐲', 'Crowned Hydra', 'Summon a boss hydra with greatly increased health and combat strength.', 'Fantasy'),
  P('boss_leviathan', '🐋', 'Abyssal Leviathan', 'Summon a boss leviathan with greatly increased health and combat strength.', 'Fantasy'),
  P('legendary_spawn', '✨', 'Legendary', 'Call a rare creature if this place and weather meet its conditions.', 'Fantasy'),
  P('rain', '🌧️', 'Rain', 'Summon rain.', 'Weather'),
  P('storm', '⛈️', 'Storm', 'Summon a storm.', 'Weather'),
  P('snow', '🌨️', 'Snow', 'Summon snow.', 'Weather'),
  P('heatwave', '☀️', 'Heatwave', 'Summon heat.', 'Weather'),
  P('tornado', '🌪️', 'Tornado', 'Summon a tornado.', 'Weather')
];
