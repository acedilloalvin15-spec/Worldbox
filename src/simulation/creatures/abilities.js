import { SKILL_TREES } from '../../data/creatures/abilities.js';

export function gainExperience(creature, species, amount) {
  creature.experience = (creature.experience || 0) + amount;
  creature.level = 1 + Math.floor(creature.experience / 20);
  creature.abilities ||= [];
  const tree = SKILL_TREES[species.skillTree] || SKILL_TREES.survivor;
  const unlocked = [];
  for (const skill of tree) {
    if (creature.experience >= skill.experience && !creature.abilities.includes(skill.id)) {
      creature.abilities.push(skill.id);
      unlocked.push(skill);
    }
  }
  return unlocked;
}

export function combatBonuses(creature, nearbyAllies = 0) {
  let attack = 0, defense = 0;
  const unlocked = new Set(creature.abilities || []);
  for (const skill of Object.values(SKILL_TREES).flat()) {
    if (!unlocked.has(skill.id)) continue;
    attack += skill.attack || 0;
    defense += skill.defense || 0;
    if (nearbyAllies > 0) attack += skill.packAttack || 0;
  }
  return { attack, defense };
}

export function applyPassiveAbilities(creature) {
  if (creature.hp > 0) {
    const regeneration = (creature.abilities?.includes('regeneration') ? .08 : 0) +
      (creature.traits?.includes('resilient') ? .03 : 0);
    if (regeneration) creature.hp = Math.min(creature.maxHp, creature.hp + regeneration);
  }
}
