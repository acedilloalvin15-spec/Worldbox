import assert from 'node:assert/strict';
import test from 'node:test';
import { SPECIES } from '../../data/creatures/species.js';
import { relationshipBetween } from '../../data/creatures/relationships.js';
import { POWERS } from '../../data/powers.js';
import { chooseAction } from './decision.js';
import { createNeeds, updateNeeds } from './needs.js';
import { SIZES, buildCreatureSheets } from '../../ui/spritebuild.js';
import { applyPower } from '../effects.js';
import { TERRAIN as T, tileAt } from '../world.js';

const creature = (type, hunger = 0, hp = 100) => ({
  type, hunger, hp, maxHp: 100, needs: createNeeds()
});

test('unlisted species relationships remain neutral and do not trigger aggression', () => {
  const c = creature('human', 100);
  assert.equal(relationshipBetween('human', 'unicorn'), 'neutral');
  assert.equal(relationshipBetween('sheep', 'wolf'), 'prey');
  assert.equal(chooseAction(c, SPECIES.human, {
    threat: { type: 'unicorn' },
    prey: { type: 'unicorn' },
    food: null
  }).type, 'wander');
});

test('predators hunt only configured prey when hunger crosses their threshold', () => {
  const hungryWolf = creature('wolf', 35);
  const satisfiedWolf = creature('wolf', 10);
  const signals = { threat: null, prey: { type: 'sheep' }, food: null };
  assert.equal(chooseAction(hungryWolf, SPECIES.wolf, signals).type, 'hunt');
  assert.equal(chooseAction(satisfiedWolf, SPECIES.wolf, signals).type, 'wander');
  assert.equal(chooseAction(hungryWolf, SPECIES.wolf, {
    ...signals, prey: { type: 'unicorn' }
  }).type, 'wander');
});

test('safety overrides feeding and low energy selects rest', () => {
  const hungryHuman = creature('human', 90, 20);
  const action = chooseAction(hungryHuman, SPECIES.human, {
    threat: { type: 'wolf', x: 1, y: 1 },
    prey: null,
    food: { x: 2, y: 2 }
  });
  assert.equal(action.type, 'flee');

  const tiredSheep = creature('sheep', 0);
  tiredSheep.needs.energy = 5;
  assert.equal(chooseAction(tiredSheep, SPECIES.sheep, {
    threat: null, prey: null, food: null
  }).type, 'rest');
});

test('needs retain hunger compatibility while tracking energy', () => {
  const c = creature('human');
  updateNeeds(c, SPECIES.human, true);
  assert.equal(c.hunger, SPECIES.human.stats.hungerRate);
  assert.equal(c.needs.energy, 99.92);

  const savedCreature = { hunger: 0, needs: { safety: 10 } };
  updateNeeds(savedCreature, SPECIES.human, false);
  assert.equal(savedCreature.needs.energy, 100);
  assert.equal(savedCreature.needs.social, 0);
});

test('configured fantasy creatures have spawn controls and renderable sprite sheets', () => {
  const sheets = buildCreatureSheets().sheets;
  for (const [type, species] of Object.entries(SPECIES)) {
    assert.ok(POWERS.some(power => power.id === type), `${type} has a spawn control`);
    assert.ok(SIZES[type], `${type} has sprite dimensions`);
    assert.ok(sheets[type], `${type} has a sprite sheet`);
    assert.ok(species.label && species.icon, `${type} has visible display metadata`);
  }
});

test('land and aquatic creatures spawn in matching terrain', () => {
  const world = { width: 8, height: 8, tiles: Array(64).fill(T.GRASS), fire: new Set(), tick: 0 };
  world.tiles[4 * world.width + 4] = T.WATER;
  const creatures = [];
  applyPower(world, creatures, [], 'goblin', 2, 2, 1, [], null, [], true);
  applyPower(world, creatures, [], 'kraken', 4, 4, 1, [], null, [], true);

  assert.equal(creatures[0].type, 'goblin');
  assert.equal(tileAt(world, Math.round(creatures[1].x), Math.round(creatures[1].y)), T.WATER);
});
