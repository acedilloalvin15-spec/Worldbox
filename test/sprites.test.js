import assert from 'node:assert/strict';
import test from 'node:test';
import { buildCreatureSheets, creatureRenderScale, SIZES } from '../src/ui/spritebuild.js';

test('bees render smaller than every other creature type', () => {
  const beeWidth = SIZES.bee[0] * creatureRenderScale('bee');
  const beeHeight = SIZES.bee[1] * creatureRenderScale('bee');
  for (const [type, [width, height]] of Object.entries(SIZES)) {
    if (type === 'bee') continue;
    assert.ok(beeWidth < width * creatureRenderScale(type), `bee should be narrower than ${type}`);
    assert.ok(beeHeight < height * creatureRenderScale(type), `bee should be shorter than ${type}`);
  }
});

test('fox has a generated pixel sprite sized for the creature renderer', () => {
  assert.ok(buildCreatureSheets().sheets.fox);
  assert.ok(creatureRenderScale('fox') > 0);
  assert.ok(SIZES.fox[0] > 0 && SIZES.fox[1] > 0);
});
