import { TERRAIN as T, tileAt, setTile, isLand, isFlammable } from './world.js';
import { chance, randomInt } from '../utils/random.js';
import { castSpell } from './magic.js';
import { createCreature } from './creatures.js';
import { formSettlements, updateCivilizations, resolveWars, destroyStructures } from './civilizations.js';
import { createWeather, updateWeather } from './weather.js';
import { pushEffect, logEvent } from './events.js';
import { POWERS } from '../data/powers.js';
import { SPECIES } from '../data/creatures/species.js';
import { findCreatureSpawn } from './creatures.js';
import { spawnBoss, spawnLegendaryAt } from './creatures/encounters.js';
import { BOSS_ARCHETYPES } from '../data/creatures/encounters.js';

const SPELLS = new Set(['heal', 'bless', 'curse', 'fireball', 'freeze', 'teleport', 'summon_dragon', 'summon_unicorn']);
const WEATHER = new Set(['rain', 'storm', 'snow', 'heatwave', 'tornado']);
const TERRAIN_POWERS = new Set(['land', 'water', 'forest', 'mountain', 'sand', 'berry_bush', 'fish', 'fire']);
const SPAWNS = new Set(Object.keys(SPECIES));
const PLURAL = {
  human: 'humans', elf: 'elves', dwarf: 'dwarves', orc: 'orcs', sheep: 'sheep', wolf: 'wolves',
  unicorn: 'unicorns', goblin: 'goblins', troll: 'trolls', fairy: 'fairies', phoenix: 'phoenixes',
  griffin: 'griffins', cyclops: 'cyclopes', minotaur: 'minotaurs', kraken: 'krakens',
  zombie: 'zombies', skeleton: 'skeletons', vampire: 'vampires', werewolf: 'werewolves',
  demon: 'demons', giant_spider: 'giant spiders', stone_golem: 'stone golems', ice_giant: 'ice giants',
  hydra: 'hydras', angel: 'angels', leviathan: 'leviathans', lich: 'liches'
};

function paintTerrain(w, power, cx, cy, r) {
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (Math.hypot(x - cx, y - cy) > r) continue;
    const t = tileAt(w, x, y), key = `${x},${y}`;
    switch (power) {
      case 'land': if (!isLand(t) || t === T.BURNT) setTile(w, x, y, T.GRASS); break;
      case 'water': if (isLand(t) || t === T.ICE) { setTile(w, x, y, T.WATER); w.fire.delete(key); } break;
      case 'forest': if ((t === T.GRASS || t === T.SAND || t === T.BURNT) && chance(.85)) setTile(w, x, y, T.FOREST); break;
      case 'mountain': if (isLand(t)) { setTile(w, x, y, T.MOUNTAIN); w.fire.delete(key); } break;
      case 'sand': if (isLand(t) && t !== T.MOUNTAIN) setTile(w, x, y, T.SAND); break;
      case 'berry_bush': if ((t === T.GRASS || t === T.SAND || t === T.BURNT) && chance(.35)) setTile(w, x, y, T.BERRY); break;
      case 'fish': if ((t === T.WATER || t === T.DEEP_WATER) && chance(.3)) setTile(w, x, y, T.FISH); break;
      case 'fire': if (isFlammable(t) && chance(.6)) w.fire.add(key); break;
    }
  }
}

export function applyPower(w, cs, effects, power, cx, cy, brush, civs = [], weather = null, h = [], quiet = false) {
  if (cx < 0 || cy < 0 || cx >= w.width || cy >= w.height) return;
  const log = (text, tone = 'warn') => { if (!quiet) logEvent(h, w, text, tone); };

  if (SPELLS.has(power)) {
    castSpell(w, cs, effects, power, cx, cy, brush);
    if (power === 'fireball') destroyStructures(civs, cx, cy, brush, w, h);
    log(`Divine magic: ${POWERS.find(p => p.id === power)?.label ?? power}.`);
    return;
  }
  if (WEATHER.has(power)) {
    if (!weather) return;
    weather.type = power; weather.intensity = 2; weather.ticksLeft = 180; weather.tx = null;
    pushEffect(effects, 'weather', cx, cy, 16, { weather: power });
    log(`You summoned ${power}.`);
    return;
  }
  if (TERRAIN_POWERS.has(power)) { paintTerrain(w, power, cx, cy, brush); return; }

  if (BOSS_ARCHETYPES[power]) {
    spawnBoss(w, cs, effects, h, power, cx, cy);
    return;
  }
  if (power === 'legendary_spawn') {
    spawnLegendaryAt(w, cs, effects, h, weather, cx, cy);
    return;
  }

  if (SPAWNS.has(power)) {
    const n = 1 + Math.floor((brush - 1) / 4);          // bigger brush, bigger group
    let made = 0;
    for (let i = 0; i < n; i++) {
      const x = cx + (i ? randomInt(-2, 2) : 0), y = cy + (i ? randomInt(-2, 2) : 0);
      const p = findCreatureSpawn(w, power, x, y);
      if (p) { cs.push(createCreature(power, p.x, p.y)); made++; }
    }
    if (made) {
      pushEffect(effects, 'spawn', cx, cy, 14);
      const name = SPECIES[power].label.toLowerCase();
      const plural = PLURAL[power] || `${name}s`;
      log(made > 1 ? `You created ${made} ${plural}.` : `You created a ${name}.`, 'good');
    } else {
      log(`There is no suitable habitat nearby for ${SPECIES[power].label.toLowerCase()}.`);
    }
    return;
  }

  switch (power) {
    case 'lightning':
      if (isFlammable(tileAt(w, cx, cy))) w.fire.add(`${cx},${cy}`);
      for (const c of cs) if (Math.hypot(c.x - cx, c.y - cy) < 3) c.hp -= 65;
      destroyStructures(civs, cx, cy, 1.5, w, h);
      pushEffect(effects, 'lightning', cx, cy, 12);
      log('Lightning struck.', 'bad');
      break;
    case 'meteor': {
      const r = 8;
      for (const c of cs) if (Math.hypot(c.x - cx, c.y - cy) < r) c.hp -= 220;
      for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
        if (Math.hypot(x - cx, y - cy) <= r && isLand(tileAt(w, x, y))) { setTile(w, x, y, T.BURNT); w.fire.add(`${x},${y}`); }
      }
      destroyStructures(civs, cx, cy, r, w, h);
      pushEffect(effects, 'meteor', cx, cy, 26, { r });
      log('A meteor devastated the land.', 'bad');
      break;
    }
    case 'earthquake': {
      const r = brush + 3;
      for (const c of cs) if (Math.hypot(c.x - cx, c.y - cy) < r + 3 && chance(.7)) c.hp -= 70;
      for (let i = 0; i < r * 6; i++) {
        const x = cx + randomInt(-r, r), y = cy + randomInt(-r, r);
        if (isLand(tileAt(w, x, y))) setTile(w, x, y, T.BURNT);
      }
      destroyStructures(civs, cx, cy, r, w, h);
      pushEffect(effects, 'earthquake', cx, cy, 24, { r });
      log('An earthquake struck.', 'bad');
      break;
    }
    case 'plague': {
      let n = 0;
      for (const c of cs) if (c.race && !c.plague && Math.hypot(c.x - cx, c.y - cy) < brush + 2) { c.plague = true; n++; }
      pushEffect(effects, 'plague', cx, cy, 22, { r: brush + 2 });
      log(n ? `Plague spread among ${n} creatures.` : 'The plague found no one to infect.', 'bad');
      break;
    }
  }
}

export function updateEffects(w, cs, effects, civs = [], weather = null, h = []) {
  if (weather) updateWeather(w, cs, effects, weather, h, civs);
  formSettlements(civs, cs, w, h);
  updateCivilizations(w, civs, cs, effects, h);
  resolveWars(w, civs, cs, effects, h);

  for (const key of [...w.fire]) {
    const [x, y] = key.split(',').map(Number), t = tileAt(w, x, y);
    if (!isLand(t)) { w.fire.delete(key); continue; }          // flooded / frozen
    if (chance(.08)) {
      w.fire.delete(key);
      if (isFlammable(t)) setTile(w, x, y, T.BURNT);
    } else if (chance(.12)) {
      const nx = x + randomInt(-1, 1), ny = y + randomInt(-1, 1);
      if (isFlammable(tileAt(w, nx, ny))) w.fire.add(`${nx},${ny}`);
    }
  }
  // ice melts back to water over time (slower during snow)
  const meltChance = weather?.type === 'snow' ? .01 : .06;
  for (let i = 0; i < 50; i++) {
    const x = randomInt(0, w.width - 1), y = randomInt(0, w.height - 1);
    if (tileAt(w, x, y) === T.ICE && chance(meltChance)) setTile(w, x, y, T.WATER);
  }
  for (const e of effects) e.life--;
  for (let i = effects.length - 1; i >= 0; i--) if (effects[i].life <= 0) effects.splice(i, 1);
}
