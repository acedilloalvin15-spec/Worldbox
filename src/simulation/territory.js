import { TERRAIN as T } from './world.js';

// A kingdom claims the land around its capital; the radius grows with its stage.
const RADIUS = { camp: 6, shelters: 8, settlement: 11, town: 15, city: 20 };
export const territoryRadius = civ => RADIUS[civ.stage] || 6;

const cache = { tick: -99, world: null, key: '', own: null };

// Returns an Int16Array of kingdom ids per tile (0 = unclaimed). Where borders overlap the
// kingdom whose capital is proportionally closer wins. Cached for a few ticks.
export function getTerritory(world, civs, maxAge = 15) {
  const key = civs.map(c => c.id + c.stage + (c.kingdom ?? c.id)).join(',');
  if (cache.own && cache.world === world && cache.key === key && Math.abs(world.tick - cache.tick) < maxAge) return cache.own;
  const W = world.width, H = world.height, own = new Int16Array(W * H), best = new Float32Array(W * H).fill(9);
  for (const civ of civs) {
    const r = territoryRadius(civ);
    for (let y = Math.max(0, civ.y - r); y <= Math.min(H - 1, civ.y + r); y++) for (let x = Math.max(0, civ.x - r); x <= Math.min(W - 1, civ.x + r); x++) {
      const t = world.tiles[y * W + x];
      if (t === T.DEEP_WATER || t === T.WATER || t === T.FISH) continue;
      const d = Math.hypot(x - civ.x, y - civ.y) / r, i = y * W + x;
      if (d < 1 && d < best[i]) { best[i] = d; own[i] = civ.kingdom ?? civ.id; }
    }
  }
  cache.tick = world.tick; cache.world = world; cache.key = key; cache.own = own;
  return own;
}
