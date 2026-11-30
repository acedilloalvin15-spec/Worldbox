import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createWorld, isWalkable, tileAt } from '../src/simulation/world.js';
import { createCreature, updateCreatures, STATS } from '../src/simulation/creatures.js';
import { createSettlement, formSettlements, resolveWars, updateCivilizations, STAGES } from '../src/simulation/civilizations.js';
import { applyPower } from '../src/simulation/effects.js';
import { buildCreatureSheets, buildStructure, SIZES } from '../src/ui/spritebuild.js';

assert.ok(STAGES.includes('city'), 'city civilization stage should be available');
assert.ok(buildStructure('farm', 'human', '#e5484d').w > 0, 'farm sprite should be buildable');
assert.ok(buildStructure('market', 'elf', '#3e8ef7').w > 0, 'market sprite should be buildable');
assert.ok(buildStructure('castle', 'human', '#e5484d').w > 0, 'castle sprite should be buildable');
const world = createWorld({ seed: 24680, shape: 'islands' });
// Regression guard: civilization modules must be advanced by the live game loop.
const mainSource = await readFile(new URL('../src/main.js', import.meta.url), 'utf8');
for (const system of ['formSettlements(civs, creatures, world, history)', 'updateCivilizations(world, civs, creatures, effects, history)', 'resolveWars(world, civs, creatures, effects, history)']) {
  assert.ok(mainSource.includes(system), `main game loop must call ${system}`);
}
const settlementWorld = createWorld({ seed: 24680, shape: 'islands' });
let settlementSpot = null;
for (let y = 10; y < settlementWorld.height - 10 && !settlementSpot; y++) for (let x = 10; x < settlementWorld.width - 10; x++) {
  if (isWalkable(tileAt(settlementWorld, x, y))) { settlementSpot = { x, y }; break; }
}
assert.ok(settlementSpot, 'test world should contain walkable land');
settlementWorld.tick = 10;
const founders = [0, 1, 2].map(i => createCreature('human', settlementSpot.x + i, settlementSpot.y));
const founded = [];
formSettlements(founded, founders, settlementWorld, []);
assert.equal(founded.length, 1, 'nearby groups should be able to found a settlement');
const creatures = ['human', 'sheep', 'wolf', 'fox', 'bear', 'turtle'].map((type, i) => createCreature(type, 70 + i, 55));
const effects = [], history = [];
for (let tick = 0; tick < 180; tick++) updateCreatures(world, creatures, effects, history);
for (const type of ['fox', 'bear', 'turtle']) applyPower(world, creatures, effects, type, 80, 55, 1, [], null, history);
for (const type of Object.keys(STATS)) {
  assert.ok(Number.isFinite(STATS[type].hp), `stats missing for ${type}`);
  assert.ok(SIZES[type], `sprite dimensions missing for ${type}`);
  assert.ok(buildCreatureSheets().sheets[type], `sprite sheet missing for ${type}`);
}
const farmTest = createSettlement('human', 70, 55, []), plainTest = createSettlement('elf', 70, 55, []);
farmTest.structures.push({ type: 'farm', x: 71, y: 55 });
const beforeFarm = farmTest.food;
updateCivilizations(world, [farmTest, plainTest], [], effects, history);
assert.ok(farmTest.food > plainTest.food, 'farms should produce additional food');
assert.ok(farmTest.food > beforeFarm, 'farm settlement food should increase');

// A settlement must not jump multiple stages in a single simulation tick.
const staged = createSettlement('human', settlementSpot.x, settlementSpot.y, []);
staged.wood = 100; staged.stone = 100;
const residents = [0, 1, 2, 3, 4, 5].map(i => createCreature('human', settlementSpot.x + (i % 3), settlementSpot.y + Math.floor(i / 3)));
settlementWorld.tick = 20;
updateCivilizations(settlementWorld, [staged], residents, effects, history);
assert.equal(staged.stage, 'shelters', 'stage advancement must be gated to one stage per tick');
assert.ok(staged.structures.filter(x => x.type === 'shelter').length >= 2, 'camp should construct shelters before advancing');
assert.ok(residents.every(c => typeof c.profession === 'string'), 'citizens should receive working professions');

const a = createSettlement('human', 70, 55, []), b = createSettlement('elf', 76, 55, []);
a.allies = [b.id]; b.allies = [a.id]; a.food = 140; b.food = 10; a.wood = 60; b.wood = 5;
world.tick = 30;
resolveWars(world, [a, b], creatures, effects, history);
assert.ok(b.food > 10 || b.wood > 5, 'allied trade should transfer surplus resources');
console.log('WorldForge creature and diplomacy smoke tests passed.');
