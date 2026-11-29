import assert from 'node:assert/strict';
import test from 'node:test';
import { SPECIES } from '../../data/creatures/species.js';
import { relationshipBetween } from '../../data/creatures/relationships.js';
import { chooseAction } from './decision.js';
import { createNeeds, updateNeeds } from './needs.js';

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
});
