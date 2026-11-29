import { TERRAIN as T, tileAt } from '../world.js';
import { SPECIES } from '../../data/creatures/species.js';

export function updateCreatureCommunities(world, creatures, force = false) {
  if (!force && world.tick % 25 !== 0 && Array.isArray(world.creatureGroups)) return world.creatureGroups;
  for (const creature of creatures) {
    creature.groupId = null;
    creature.groupSize = 1;
    creature.socialRole = null;
  }
  const visited = new Set(), groups = [];
  for (const creature of creatures) {
    const society = SPECIES[creature.type]?.community;
    if (!society || creature.race || visited.has(creature.id)) continue;
    const members = [], frontier = [creature];
    visited.add(creature.id);
    while (frontier.length) {
      const current = frontier.pop();
      members.push(current);
      for (const other of creatures) {
        if (visited.has(other.id) || other.type !== creature.type) continue;
        if (Math.hypot(other.x - current.x, other.y - current.y) <= society.groupRange) {
          visited.add(other.id);
          frontier.push(other);
        }
      }
    }
    if (members.length < society.minMembers) {
      continue;
    }
    const leader = members.slice().sort((a, b) => (b.level || 1) - (a.level || 1) || b.age - a.age)[0];
    const x = members.reduce((sum, member) => sum + member.x, 0) / members.length;
    const y = members.reduce((sum, member) => sum + member.y, 0) / members.length;
    const radius = society.territoryRadius;
    const resources = { food: 0, wood: 0, stone: 0 };
    for (let ty = Math.floor(y - radius); ty <= Math.ceil(y + radius); ty++) {
      for (let tx = Math.floor(x - radius); tx <= Math.ceil(x + radius); tx++) {
        if (Math.hypot(tx - x, ty - y) > radius) continue;
        const terrain = tileAt(world, tx, ty);
        if (terrain === T.BERRY || terrain === T.FISH) resources.food++;
        if (terrain === T.FOREST) resources.wood++;
        if (terrain === T.MOUNTAIN) resources.stone++;
      }
    }
    const group = {
      id: leader.id, species: creature.type, name: society.name, x, y, radius,
      leaderId: leader.id, memberIds: members.map(member => member.id), resources
    };
    for (const member of members) {
      member.groupId = group.id;
      member.groupSize = members.length;
      member.socialRole = member === leader ? 'leader' : 'member';
    }
    groups.push(group);
  }
  world.creatureGroups = groups;
  return groups;
}

export function groupForCreature(world, creature) {
  return world.creatureGroups?.find(group => group.id === creature.groupId) || null;
}
