import assert from 'node:assert/strict';
import test from 'node:test';
import { SPECIES } from '../../data/creatures/species.js';
import { SKILL_TREES } from '../../data/creatures/abilities.js';
import { applyPower } from '../effects.js';
import { TERRAIN as T } from '../world.js';
import { createCreature } from '../creatures.js';
import { updateCreatureCommunities, groupForCreature } from './communities.js';
import { environmentSignals } from './environment.js';
import { inheritTraits } from './genetics.js';
import { lifecycleStage, updateLifecycle } from './lifecycle.js';

function makeWorld(tile = T.GRASS, width = 24, height = 24) {
  return {
    width, height, tiles: Array(width * height).fill(tile),
    fire: new Set(), tick: 0
  };
}

test('creatures progress through life stages and evolve when configured conditions are met', () => {
  const wolf = createCreature('wolf', 4, 4, SPECIES.wolf.stats.maxAge * .8);
  wolf.kills = 3;
  assert.equal(lifecycleStage(wolf.age, SPECIES.wolf.stats.maxAge), 'elder');

  const result = updateLifecycle(wolf, SPECIES.wolf, SPECIES);
  assert.equal(result.evolution, 'werewolf');
  assert.equal(wolf.type, 'werewolf');
  assert.ok(wolf.maxHp > 0);
});

test('offspring inherit parent traits and configured mutation rolls add a trait', () => {
  const child = inheritTraits(
    { traits: ['swift'] }, { traits: ['tough'] }, { mutationRate: 1 }, () => 0
  );
  assert.deepEqual(new Set(child.traits), new Set(['swift', 'tough']));
  assert.equal(child.mutation, 'swift');
});

test('creature communities assign leaders and count resources inside group territory', () => {
  const world = makeWorld(T.FOREST);
  const pack = [createCreature('wolf', 4, 4), createCreature('wolf', 5, 4)];

  const groups = updateCreatureCommunities(world, pack, true);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].memberIds.length, 2);
  assert.ok(groups[0].resources.wood > 0);
  assert.ok(['leader', 'member'].includes(pack[0].socialRole));
  assert.equal(groupForCreature(world, pack[1]).id, groups[0].id);
});

test('weather routines seek shelter and legendary spawns require local prerequisites', () => {
  const world = makeWorld(T.GRASS);
  for (let y = 8; y <= 12; y++) for (let x = 8; x <= 12; x++) {
    world.tiles[y * world.width + x] = T.FOREST;
  }
  const human = createCreature('human', 7, 10);
  const shelter = environmentSignals(world, human, SPECIES.human, { type: 'storm' });
  assert.ok(shelter.shelter);

  const creatures = [];
  applyPower(world, creatures, [], 'legendary_spawn', 2, 2, 1, [], { type: 'clear' }, [], true);
  assert.equal(creatures.length, 0);

  applyPower(world, creatures, [], 'legendary_spawn', 10, 10, 1, [], { type: 'clear' }, [], true);
  assert.equal(creatures.length, 1);
  assert.equal(creatures[0].legendary, true);
  assert.ok(creatures[0].name);
});

test('boss spawn powers create a single scaled boss encounter per archetype', () => {
  const world = makeWorld();
  const creatures = [];
  applyPower(world, creatures, [], 'boss_dragon', 12, 12, 1, [], null, [], true);

  assert.equal(creatures.length, 1);
  assert.equal(creatures[0].isBoss, true);
  assert.ok(creatures[0].maxHp >= SPECIES.dragon.stats.hp * 6);
  assert.ok(creatures[0].abilities.length > 0);
  assert.equal(Object.values(SKILL_TREES).flat().some(skill => creatures[0].abilities.includes(skill.id)), true);
});
