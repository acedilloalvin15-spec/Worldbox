import { dayInfo } from '../clock.js';
import { TERRAIN as T, tileAt } from '../world.js';

function nearestTerrain(world, creature, terrain, radius = 12) {
  if (terrain == null) return null;
  let best = null, bestDistance = radius * radius;
  const cx = Math.round(creature.x), cy = Math.round(creature.y);
  for (let y = cy - radius; y <= cy + radius; y++) for (let x = cx - radius; x <= cx + radius; x++) {
    if (tileAt(world, x, y) !== terrain) continue;
    const distance = (x - creature.x) ** 2 + (y - creature.y) ** 2;
    if (distance < bestDistance) { best = { x, y }; bestDistance = distance; }
  }
  return best;
}

export function environmentSignals(world, creature, species, weather) {
  const routine = species.routine || {}, light = dayInfo(world.tick).light;
  const sleeping = routine.activity === 'nocturnal' ? light > .65 : routine.activity === 'diurnal' && light < .15;
  const weatherType = weather?.type || 'clear';
  const shelterTerrain = routine.shelterTerrain ? T[routine.shelterTerrain] : null;
  const migrateTerrain = routine.migrateTerrain ? T[routine.migrateTerrain] : null;
  const sheltered = shelterTerrain != null && tileAt(world, Math.round(creature.x), Math.round(creature.y)) === shelterTerrain;
  const shelter = !sheltered && routine.shelterIn?.includes(weatherType)
    ? nearestTerrain(world, creature, shelterTerrain)
    : null;
  const alreadyMigrated = migrateTerrain != null && tileAt(world, Math.round(creature.x), Math.round(creature.y)) === migrateTerrain;
  const migrate = !alreadyMigrated && routine.migrateIn?.includes(weatherType)
    ? nearestTerrain(world, creature, migrateTerrain)
    : null;
  return { sleeping, shelter, migrate };
}
