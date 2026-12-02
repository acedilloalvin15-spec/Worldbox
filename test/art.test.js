import assert from 'node:assert/strict';
import test from 'node:test';
import { ART } from '../src/ui/artdata.js';
import { SIZES, creatureRenderScale } from '../src/ui/spritebuild.js';

test('creatures with PNG art use the art size and a sensible on-screen height', () => {
  for (const [type, a] of Object.entries(ART)) {
    assert.deepEqual(SIZES[type], [a.w, a.h, a.h]);
    const height = a.h * creatureRenderScale(type);
    assert.ok(height >= 6 && height <= 30, `${type} renders ${height}px tall`);
  }
});
