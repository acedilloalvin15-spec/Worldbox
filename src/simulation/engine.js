import { TERRAIN as T, countNear } from './world.js';
import { randomInt, chance } from '../utils/random.js';

// Slow ecosystem: food regrows, burnt land heals, forests drift. Random sampling keeps
// it cheap (40 tiles/tick) and density limits stop anything from running away.
export function updateWorld(w) {
  w.tick++;
  const { width: W, height: H, tiles } = w;
  for (let n = 0; n < 40; n++) {
    const x = randomInt(0, W - 1), y = randomInt(0, H - 1), i = y * W + x, t = tiles[i];
    if (t === T.BURNT) { if (chance(.5)) tiles[i] = T.GRASS; }
    else if (t === T.GRASS) {
      if (chance(.12) && countNear(w, x, y, 2, T.BERRY) > 0 && countNear(w, x, y, 2, T.BERRY) < 4) tiles[i] = T.BERRY;
      else if (chance(.004) && countNear(w, x, y, 1, T.FOREST) >= 2) tiles[i] = T.FOREST;
      else if (chance(.0008)) tiles[i] = T.BERRY;
    }
    else if (t === T.FOREST) { if (chance(.004)) tiles[i] = T.GRASS; }
    else if (t === T.BERRY) { if (chance(.006)) tiles[i] = T.GRASS; }
    else if (t === T.WATER) {
      if (chance(.03) && countNear(w, x, y, 2, T.FISH) > 0 && countNear(w, x, y, 2, T.FISH) < 3) tiles[i] = T.FISH;
      else if (chance(.001)) tiles[i] = T.FISH;
    }
    else if (t === T.FISH) { if (chance(.012)) tiles[i] = T.WATER; }
  }
}
