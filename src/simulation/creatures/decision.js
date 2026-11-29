import { isPredatorOf } from '../../data/creatures/relationships.js';

const score = (type, priority, target = null) => ({ type, priority, target });

export function chooseAction(creature, species, { threat, prey, food, companion, sleeping, shelter, migrate, defend }) {
  const actions = [score('wander', 0)];
  const hunger = creature.hunger || 0;
  const energy = creature.needs?.energy ?? 100;
  const social = creature.needs?.social ?? 0;

  if (threat && isPredatorOf(threat.type, creature.type)) {
    const health = creature.hp / Math.max(1, creature.maxHp);
    actions.push(score('flee', 100 + (1 - health) * 50, threat));
  }
  if (prey && isPredatorOf(creature.type, prey.type) && hunger >= species.behavior.huntThreshold) {
    actions.push(score('hunt', hunger + 20, prey));
  }
  if (food && hunger >= species.behavior.foodThreshold) {
    actions.push(score('forage', hunger, food));
  }
  if (companion && social > 25) {
    actions.push(score('socialize', social * .55, companion));
  }
  if (sleeping) actions.push(score('rest', 36));
  if (shelter) actions.push(score('shelter', 86, shelter));
  if (migrate) actions.push(score('migrate', 58, migrate));
  if (defend && threat && creature.hp > creature.maxHp * .45) {
    actions.push(score('defend', 105, threat));
  }
  if (energy < 20) {
    actions.push(score('rest', (20 - energy) * 2));
  }

  return actions.reduce((best, action) => action.priority > best.priority ? action : best);
}
