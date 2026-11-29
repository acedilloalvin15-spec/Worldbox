import { BOSS_ARCHETYPES, LEGENDARY_NAMES } from '../../data/creatures/encounters.js';
import { SPECIES } from '../../data/creatures/species.js';
import { chance, randomInt } from '../../utils/random.js';
import { createCreature, findCreatureSpawn } from '../creatures.js';
import { pushEffect, logEvent } from '../events.js';
import { TERRAIN as T, isWater, tileAt } from '../world.js';
import { gainExperience } from './abilities.js';

function eligibleLegendary(world, creatures, weather, type, preferred = null) {
  const species = SPECIES[type], rule = species.legendary;
  if (!rule || creatures.some(creature => creature.type === type && creature.legendary)) return null;
  if (rule.weather?.length && !rule.weather.includes(weather?.type || 'clear')) return null;
  const terrain = T[rule.terrain];
  const validTerrain = (x, y) => terrain === undefined ||
    (terrain === T.WATER ? isWater(tileAt(world, x, y)) : tileAt(world, x, y) === terrain);
  if (preferred) {
    if (!validTerrain(preferred.x, preferred.y)) return null;
    return findCreatureSpawn(world, type, preferred.x, preferred.y);
  }
  for (let attempt = 0; attempt < 800; attempt++) {
    const x = randomInt(0, world.width - 1), y = randomInt(0, world.height - 1);
    if (!validTerrain(x, y)) continue;
    const position = findCreatureSpawn(world, type, x, y);
    if (position) return position;
  }
  return null;
}

function weightedLegendary(entries) {
  const total = entries.reduce((sum, entry) => sum + entry.rule.weight, 0);
  let roll = Math.random() * total;
  return entries.find(entry => (roll -= entry.rule.weight) <= 0) || entries.at(-1);
}

function createLegendary(world, creatures, effects, history, weather, type, preferred) {
  const position = eligibleLegendary(world, creatures, weather, type, preferred);
  if (!position) return false;
  const creature = createCreature(type, position.x, position.y, Math.ceil(SPECIES[type].stats.maxAge * .1));
  creature.legendary = true;
  creature.name = LEGENDARY_NAMES[type] || `The ${SPECIES[type].label}`;
  creature.maxHp = Math.round(creature.maxHp * 1.8);
  creature.hp = creature.maxHp;
  creature.attack = Math.round(creature.attack * 1.35);
  creature.defense = Math.round(creature.defense * 1.25);
  creature.baseStats = { hp: creature.maxHp, attack: creature.attack, defense: creature.defense };
  gainExperience(creature, SPECIES[type], 60);
  creatures.push(creature);
  world.legendaryNextTick = world.tick + SPECIES[type].legendary.cooldown;
  pushEffect(effects, 'spawn', creature.x, creature.y, 22);
  logEvent(history, world, `Legendary ${SPECIES[type].label} ${creature.name} appeared.`, 'good');
  return true;
}

export function spawnBoss(world, creatures, effects, history, power, x, y) {
  const archetype = BOSS_ARCHETYPES[power];
  if (!archetype) return false;
  if (creatures.some(creature => creature.isBoss && creature.bossType === power)) {
    logEvent(history, world, `${archetype.name} already walks this world.`, 'warn');
    return false;
  }
  const position = findCreatureSpawn(world, archetype.species, x, y);
  if (!position) {
    logEvent(history, world, `There is no suitable habitat nearby for ${archetype.name}.`, 'warn');
    return false;
  }
  const creature = createCreature(archetype.species, position.x, position.y,
    Math.ceil(SPECIES[archetype.species].stats.maxAge * .1));
  creature.isBoss = true;
  creature.bossType = power;
  creature.bossTier = archetype.tier;
  creature.name = archetype.name;
  creature.maxHp = Math.round(creature.maxHp * archetype.health);
  creature.hp = creature.maxHp;
  creature.attack = Math.round(creature.attack * archetype.attack);
  creature.defense = Math.round(creature.defense * archetype.defense);
  creature.baseStats = { hp: creature.maxHp, attack: creature.attack, defense: creature.defense };
  gainExperience(creature, SPECIES[archetype.species], archetype.experience);
  creatures.push(creature);
  pushEffect(effects, 'spawn', creature.x, creature.y, 24);
  logEvent(history, world, `Boss encounter: ${archetype.name} has emerged.`, 'bad');
  return true;
}

export function spawnLegendaryAt(world, creatures, effects, history, weather, x, y) {
  const candidates = Object.entries(SPECIES)
    .filter(([type]) => eligibleLegendary(world, creatures, weather, type, { x, y }))
    .map(([type, species]) => ({ type, rule: species.legendary }));
  if (!candidates.length) {
    logEvent(history, world, 'No legendary creature can answer this place and weather.', 'warn');
    return false;
  }
  return createLegendary(world, creatures, effects, history, weather, weightedLegendary(candidates).type, { x, y });
}

export function updateLegendarySpawner(world, creatures, effects, history, weather) {
  if (world.tick % 250 !== 0 || world.tick < (world.legendaryNextTick || 0) || !chance(.015)) return false;
  const candidates = Object.entries(SPECIES)
    .filter(([type]) => eligibleLegendary(world, creatures, weather, type))
    .map(([type, species]) => ({ type, rule: species.legendary }));
  if (!candidates.length) return false;
  return createLegendary(world, creatures, effects, history, weather, weightedLegendary(candidates).type);
}
