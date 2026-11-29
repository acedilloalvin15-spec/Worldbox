const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function createNeeds() {
  return { energy: 100, safety: 0, social: 0 };
}

export function updateNeeds(creature, species, wasMoving) {
  creature.needs ||= createNeeds();
  if (!Number.isFinite(creature.needs.energy)) creature.needs.energy = 100;
  if (!Number.isFinite(creature.needs.safety)) creature.needs.safety = 0;
  if (!Number.isFinite(creature.needs.social)) creature.needs.social = 0;
  creature.hunger += species.stats.hungerRate * (creature.traits?.includes('glutton') ? 1.3 : 1);
  creature.needs.energy = clamp(creature.needs.energy + (wasMoving ? -.08 : .12), 0, 100);
}

export function updateSocialNeed(creature, companion) {
  creature.needs ||= createNeeds();
  if (!Number.isFinite(creature.needs.social)) creature.needs.social = 0;
  const close = companion && Math.hypot(companion.x - creature.x, companion.y - creature.y) < 5;
  creature.needs.social = clamp(creature.needs.social + (close ? -4 : .04), 0, 100);
}

export function updateSafetyNeed(creature, threat) {
  creature.needs ||= createNeeds();
  if (!Number.isFinite(creature.needs.safety)) creature.needs.safety = 0;
  creature.needs.safety = threat
    ? clamp(100 - Math.hypot(threat.x - creature.x, threat.y - creature.y) * 12, 0, 100)
    : Math.max(0, creature.needs.safety - 2);
}
