import assert from 'node:assert/strict';
import test from 'node:test';
import { createCreature, updateCreatures } from '../src/simulation/creatures.js';
import { applyPower } from '../src/simulation/effects.js';
import { befriendKingdoms, createSettlement, formAlliance, formSettlements, resolveWars, spreadRumors, updateCivilizations } from '../src/simulation/civilizations.js';
import { TERRAIN as T } from '../src/simulation/world.js';
import { buildStructure } from '../src/ui/spritebuild.js';

function makeWorld(width = 32, height = 32) {
  return {
    width, height, tiles: Array(width * height).fill(T.GRASS),
    fire: new Set(), terrainDirty: [], tick: 0
  };
}

function withRandom(value, run) {
  const original = Math.random;
  Math.random = typeof value === 'function' ? value : () => value;
  try { run(); } finally { Math.random = original; }
}

test('unsettled humans travel to a shared founding site before forming a kingdom', () => {
  withRandom(.99, () => {
    const world = makeWorld(), founders = [
      createCreature('human', 10, 10),
      createCreature('human', 12, 10),
      createCreature('human', 11, 12)
    ], civs = [];
    world.tick = 10;
    formSettlements(civs, founders, world, []);
    const target = founders[0].settlementTarget;
    assert.ok(target);
    assert.ok(founders.every(founder => founder.settlementTarget?.x === target.x && founder.settlementTarget?.y === target.y));

    const startingDistance = Math.hypot(founders[1].x - target.x, founders[1].y - target.y);
    for (let i = 0; i < 30; i++) updateCreatures(world, founders, [], [], civs);
    assert.ok(Math.hypot(founders[1].x - target.x, founders[1].y - target.y) < startingDistance);

    world.tick = 20;
    formSettlements(civs, founders, world, []);
    assert.equal(civs.length, 1);
    assert.ok(founders.every(founder => founder.homeId === civs[0].id && founder.settlementTarget === null));
  });
});

test('wildlife forms social groups and foxes hunt while avoiding larger threats', async t => {
  await t.test('sheep follow a nearby herd instead of wandering alone', () => {
    const world = makeWorld(), sheep = createCreature('sheep', 10, 10), mate = createCreature('sheep', 15, 10);
    withRandom(.99, () => updateCreatures(world, [sheep, mate], [], [], []));
    assert.equal(sheep.action, 'following herd');
    assert.ok(sheep.x > 10);
  });

  await t.test('foxes stalk rabbits when hungry and flee bears', () => {
    const world = makeWorld(), fox = createCreature('fox', 10, 10), rabbit = createCreature('rabbit', 12, 10);
    fox.hunger = 30;
    withRandom(.99, () => updateCreatures(world, [fox, rabbit], [], [], []));
    assert.equal(fox.action, 'stalking');
    assert.ok(fox.x > 10);

    const waryFox = createCreature('fox', 10, 10), bear = createCreature('bear', 10, 12);
    withRandom(.99, () => updateCreatures(world, [waryFox, bear], [], [], []));
    assert.equal(waryFox.action, 'fleeing');
    assert.ok(waryFox.y < 10);
  });

  await t.test('the Fox life power spawns foxes', () => {
    const world = makeWorld(), creatures = [];
    applyPower(world, creatures, [], 'fox', 10, 10, 3);
    assert.equal(creatures.length, 1);
    assert.equal(creatures[0].type, 'fox');
  });
});

test('settlers gather and deliver food, advance housing, and fight as an allied bloc', async t => {
  await t.test('foragers harvest a berry tile and return the food to their settlement', () => {
    const world = makeWorld(), civ = createSettlement('human', 10, 10), villager = createCreature('human', 10, 10);
    world.tiles[10 * world.width + 11] = T.BERRY;
    villager.homeId = civ.id; villager.job = 'forager';
    const people = [villager];
    withRandom(.99, () => {
      for (let i = 0; i < 40; i++) updateCreatures(world, people, [], [], [civ]);
    });
    assert.equal(world.tiles[10 * world.width + 11], T.GRASS);
    assert.equal(civ.food, 62);
    assert.equal(villager.carried.food, 0);
    assert.equal(villager.homeId, civ.id);
  });

  await t.test('wealthy, advanced towns construct masonry housing through a builder project', () => {
    const world = makeWorld(), civ = createSettlement('human', 10, 10);
    civ.stage = 'town'; civ.population = 16; civ.technology = 3;
    civ.food = 300; civ.wood = 28; civ.stone = 55; civ.wealth = 80;
    const people = Array.from({ length: 16 }, () => {
      const person = createCreature('human', 10, 10);
      person.homeId = civ.id;
      return person;
    });

    withRandom(.99, () => {
      for (let i = 0; i < 130; i++) updateCivilizations(world, [civ], people, [], []);
    });
    assert.equal(civ.stage, 'city');
    assert.equal(civ.structures.filter(s => s.type === 'masonry_home').length, 1);
  });

  await t.test('new civic building art is available as pixel sprites', () => {
    for (const type of ['masonry_home', 'workshop']) {
      const sprite = buildStructure(type, 'human', '#e5484d');
      assert.ok(sprite.w > 0 && sprite.h > 0);
    }
  });

  await t.test('rumors can start a war and every allied kingdom is enrolled', () => {
    const world = makeWorld();
    const attacker = createSettlement('human', 10, 10);
    const ally = createSettlement('elf', 11, 10);
    const defender = createSettlement('orc', 12, 10);
    const defenderAlly = createSettlement('orc', 13, 10);
    const kingdoms = [attacker, ally, defender, defenderAlly];
    for (const kingdom of kingdoms) { kingdom.military = 3; kingdom.population = 6; }
    const history = [];
    assert.equal(befriendKingdoms(kingdoms, attacker.id, ally.id, world, history), true);
    assert.equal(attacker.relations[ally.id].trust, 50);
    assert.equal(attacker.allies.includes(ally.id), false);
    assert.equal(formAlliance(kingdoms, attacker.id, ally.id, world, history), true);
    assert.equal(formAlliance(kingdoms, defender.id, defenderAlly.id, world, history), true);
    for (let i = 0; i < 4; i++) spreadRumors(kingdoms, attacker.id, defender.id, world, history);
    assert.equal(attacker.relations[defender.id].tension, 100);
    world.tick = 5;
    let calls = 0;
    withRandom(() => (++calls === 3 ? 0 : .99), () => resolveWars(world, kingdoms, [], [], history));
    for (const side of [attacker, ally]) for (const enemy of [defender, defenderAlly]) {
      assert.ok(side.atWarWith.includes(enemy.id));
      assert.ok(enemy.atWarWith.includes(side.id));
    }
  });
});
