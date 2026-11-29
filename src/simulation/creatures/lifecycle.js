const STAGES = [
  { name: 'juvenile', at: 0, health: .7, attack: .65, defense: .8 },
  { name: 'adult', at: .08, health: 1, attack: 1, defense: 1 },
  { name: 'elder', at: .78, health: .9, attack: .85, defense: .9 }
];

export function lifecycleStage(age, maxAge) {
  const fraction = age / Math.max(1, maxAge);
  return STAGES.slice().reverse().find(stage => fraction >= stage.at)?.name || 'juvenile';
}

function evolutionMatches(creature, path) {
  const when = path.when || {};
  return (!when.stage || creature.stage === when.stage) &&
    (!when.kills || creature.kills >= when.kills) &&
    (!when.level || creature.level >= when.level) &&
    (!when.trait || creature.traits?.includes(when.trait));
}

export function updateLifecycle(creature, species, targetSpecies) {
  creature.baseStats ||= { hp: creature.maxHp, attack: creature.attack, defense: creature.defense };
  const priorStage = creature.stage;
  creature.stage = lifecycleStage(creature.age, species.stats.maxAge);
  const modifier = STAGES.find(stage => stage.name === creature.stage);
  creature.maxHp = Math.max(1, Math.round(creature.baseStats.hp * modifier.health));
  creature.hp = Math.min(creature.hp, creature.maxHp);
  creature.attack = Math.max(1, Math.round(creature.baseStats.attack * modifier.attack));
  creature.defense = Math.max(0, Math.round(creature.baseStats.defense * modifier.defense));

  const evolution = (species.evolutions || []).find(path =>
    !creature.evolutions?.includes(path.to) && targetSpecies[path.to] && evolutionMatches(creature, path)
  );
  if (!evolution) return { priorStage, stage: creature.stage, evolution: null };

  const next = targetSpecies[evolution.to], healthRatio = creature.hp / creature.maxHp;
  creature.evolvedFrom = creature.type;
  creature.evolutions = [...(creature.evolutions || []), evolution.to];
  creature.type = evolution.to;
  creature.race = null;
  creature.baseStats = { hp: next.stats.hp, attack: next.stats.attack, defense: next.stats.defense };
  creature.maxHp = next.stats.hp;
  creature.hp = Math.max(1, Math.round(healthRatio * creature.maxHp));
  creature.attack = next.stats.attack;
  creature.defense = next.stats.defense;
  return { priorStage, stage: creature.stage, evolution: evolution.to };
}
