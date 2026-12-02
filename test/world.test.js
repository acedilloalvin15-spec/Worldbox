import assert from 'node:assert/strict';
import test from 'node:test';
import { createWorld, expandWorld, TERRAIN as T, WORLD_HEIGHT, WORLD_WIDTH } from '../src/simulation/world.js';

test('expanding a saved world preserves its map, fire, and simulation tick', () => {
  const oldWorld = {
    width: 4, height: 3, tiles: Array(12).fill(T.GRASS),
    fire: new Set(['2,1']), terrainDirty: [], tick: 123
  };
  const { world, offsetX, offsetY } = expandWorld(oldWorld);

  assert.equal(world.width, WORLD_WIDTH);
  assert.equal(world.height, WORLD_HEIGHT);
  assert.equal(world.tiles[(1 + offsetY) * world.width + 2 + offsetX], T.GRASS);
  assert.deepEqual([...world.fire], [`${2 + offsetX},${1 + offsetY}`]);
  assert.equal(world.tick, 123);
});

test('expanding an already full-size world leaves it unchanged', () => {
  const world = {
    width: WORLD_WIDTH, height: WORLD_HEIGHT, tiles: [],
    fire: new Set(), terrainDirty: [], tick: 0
  };
  assert.deepEqual(expandWorld(world), { world, offsetX: 0, offsetY: 0 });
});

test('new worlds generate several larger, connected mountain ranges', () => {
  const originalRandom = Math.random;
  let mountainCount = 0, largestRange = 0, largeRanges = 0;
  try {
    Math.random = () => .5;
    const world = createWorld(), visited = new Uint8Array(world.tiles.length), ranges = [];
    for (let i = 0; i < world.tiles.length; i++) {
      if (world.tiles[i] !== T.MOUNTAIN || visited[i]) continue;
      const queue = [i];
      visited[i] = 1;
      for (let j = 0; j < queue.length; j++) {
        const index = queue[j], x = index % world.width, y = Math.floor(index / world.width);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy, next = ny * world.width + nx;
          if (nx >= 0 && ny >= 0 && nx < world.width && ny < world.height && !visited[next] && world.tiles[next] === T.MOUNTAIN) {
            visited[next] = 1;
            queue.push(next);
          }
        }
      }
      ranges.push(queue.length);
    }
    mountainCount = ranges.reduce((sum, size) => sum + size, 0);
    largestRange = Math.max(...ranges);
    largeRanges = ranges.filter(size => size >= 50).length;
  } finally {
    Math.random = originalRandom;
  }
  assert.ok(mountainCount > 1850, `expected broad mountain coverage, got ${mountainCount} tiles`);
  assert.ok(largestRange > 800, `expected a substantial mountain range, got ${largestRange} tiles`);
  assert.ok(largeRanges >= 4, `expected several mountain ranges, got ${largeRanges}`);
});
