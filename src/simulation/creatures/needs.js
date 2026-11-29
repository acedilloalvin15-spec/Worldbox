const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createNeeds() {
  return { energy: 100, safety: 0 };
}

export function updateNeeds(creature, species, wasMoving) {
  creature.needs ||= createNeeds();
  creature.hunger += species.stats.hungerRate * (creature.traits?.includes('glutton') ? 1.3 : 1);
  creature.needs.energy = clamp(creature.needs.energy + (wasMoving ? -.08 : .12), 0, 100);
}

export function updateSafetyNeed(creature, threat) {
  creature.needs ||= createNeeds();
  creature.needs.safety = threat
    ? clamp(100 - Math.hypot(threat.x - creature.x, threat.y - creature.y) * 12, 0, 100)
    : Math.max(0, creature.needs.safety - 2);
}
