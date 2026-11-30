import { randomInt } from '../utils/random.js';

export const WORLD_WIDTH = 160, WORLD_HEIGHT = 110, TILE_SIZE = 16;
export const TERRAIN = { DEEP_WATER: 0, WATER: 1, SAND: 2, GRASS: 3, FOREST: 4, MOUNTAIN: 5, BURNT: 6, BERRY: 7, FISH: 8, ICE: 9 };
const T = TERRAIN;

// Used by the minimap (the main view uses the tile atlas in ui/tiles.js).
const COLORS = {
  0: '#286b7b', 1: '#55ae9f', 2: '#dfc36c', 3: '#c79a32', 4: '#5d7130',
  5: '#77736b', 6: '#51402b', 7: '#c79a32', 8: '#55ae9f', 9: '#cfeefa'
};
export const colorFor = t => COLORS[t] ?? COLORS[3];

// ---- smooth value noise (fixes the speckled terrain from per-tile random()) ----
function hash(x, y, s) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
const smooth = t => t * t * (3 - 2 * t);
function noise(x, y, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = smooth(x - x0), fy = smooth(y - y0);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(x, y, s, octaves = 4) {
  let v = 0, amp = .5, f = 1, sum = 0;
  for (let i = 0; i < octaves; i++) { v += noise(x * f, y * f, s + i * 17) * amp; sum += amp; amp *= .5; f *= 2; }
  return v / sum;
}

export function createWorld(options = {}) {
  const W = WORLD_WIDTH, H = WORLD_HEIGHT, tiles = new Array(W * H).fill(T.DEEP_WATER);
  const seed = Number.isFinite(Number(options.seed)) && Number(options.seed) > 0 ? Number(options.seed) : randomInt(1, 99999);
  const shape = options.shape || 'islands', cx = W / 2, cy = H / 2;
  let rngState = seed >>> 0;
  const rand = () => { rngState = (Math.imul(rngState, 1664525) + 1013904223) >>> 0; return rngState / 4294967296; };
  const randInt = (a, b) => Math.floor(rand() * (b - a + 1)) + a;
  const roll = p => rand() < p;
  const ponds = Array.from({ length: 4 }, () => ({
    x: cx + randInt(-26, 26), y: cy + randInt(-18, 18), r: randInt(4, 8)
  }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = (x - cx) / (W * .5), ny = (y - cy) / (H * .5);
    const d = Math.hypot(nx, ny), n = fbm(x * .05, y * .05, seed) * .5;
    let land = 1 - Math.pow(d / .94, 1.7);
    if (shape === 'continents') land = Math.max(1 - Math.pow(Math.hypot((nx + .32) * 1.05, (ny - .05) * 1.12) / .72, 1.7), 1 - Math.pow(Math.hypot((nx - .38) * 1.18, (ny + .18) * 1.08) / .54, 1.7));
    if (shape === 'archipelago') {
      land = 0;
      for (const [ix, iy, r] of [[-.65,-.48,.34],[-.18,-.38,.31],[.42,-.48,.38],[.64,.2,.34],[.12,.42,.42],[-.55,.4,.3],[0,-.02,.28]]) land = Math.max(land, 1 - Math.pow(Math.hypot((nx-ix)*1.1, (ny-iy)*1.35) / r, 1.7));
    }
    if (shape === 'supercontinent') land = 1 - Math.pow(Math.hypot(nx * .88, ny * 1.03) / 1.02, 1.55);
    const e = n + land * .8 - .2;
    let t = T.DEEP_WATER;
    if (e >= .18) t = T.WATER;
    if (e >= .30) t = T.SAND;
    if (e >= .35) {
      const moisture = fbm(x * .08, y * .08, seed + 900);
      const ridge = fbm(x * .07, y * .07, seed + 500);
      t = T.GRASS;
      if (moisture > .53 && (moisture > .6 || roll(.5))) t = T.FOREST;
      if ((e > .55 && ridge > .61) || e > .86) t = T.MOUNTAIN;
    }
    tiles[y * W + x] = t;
  }
  for (const pond of ponds) {
    const r2 = pond.r * pond.r, shore2 = (pond.r + 1.25) ** 2;
    for (let y = Math.max(0, pond.y - pond.r - 1); y <= Math.min(H - 1, pond.y + pond.r + 1); y++) {
      for (let x = Math.max(0, pond.x - pond.r - 1); x <= Math.min(W - 1, pond.x + pond.r + 1); x++) {
        const i = y * W + x;
        if (tiles[i] !== T.GRASS && tiles[i] !== T.FOREST) continue;
        const d2 = (x - pond.x) ** 2 + (y - pond.y) ** 2;
        if (d2 <= r2) tiles[i] = T.WATER;
        else if (d2 < shore2) tiles[i] = T.SAND;
      }
    }
  }
  // berries grow in clumps, fish in the shallows
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (tiles[i] === T.GRASS && fbm(x * .2, y * .2, seed + 1300) > .62 && roll(.5)) tiles[i] = T.BERRY;
    else if (tiles[i] === T.WATER && roll(.05)) tiles[i] = T.FISH;
  }
  return { width: W, height: H, tiles, fire: new Set(), terrainDirty: [], tick: 0, seed, shape, name: options.name || 'Evergreen Isles' };
}

export const tileAt = (w, x, y) => x < 0 || y < 0 || x >= w.width || y >= w.height ? T.DEEP_WATER : w.tiles[y * w.width + x];
export function setTile(w, x, y, t) {
  if (x < 0 || y < 0 || x >= w.width || y >= w.height) return;
  const i = y * w.width + x;
  if (w.tiles[i] === t) return;
  w.tiles[i] = t;
  if (!Array.isArray(w.terrainDirty)) w.terrainDirty = [];
  w.terrainDirty.push(i);
  if (x > 0) w.terrainDirty.push(i - 1);
  if (x < w.width - 1) w.terrainDirty.push(i + 1);
  if (y > 0) w.terrainDirty.push(i - w.width);
  if (y < w.height - 1) w.terrainDirty.push(i + w.width);
}
export const isWater = t => t === T.DEEP_WATER || t === T.WATER || t === T.FISH;
export const isLand = t => !isWater(t) && t !== T.ICE;
export const isWalkable = t => t === T.GRASS || t === T.FOREST || t === T.SAND || t === T.BURNT || t === T.BERRY || t === T.ICE;
export const isFlammable = t => t === T.GRASS || t === T.FOREST || t === T.SAND || t === T.BERRY;

export function countNear(w, x, y, r, type) {
  let n = 0;
  for (let j = y - r; j <= y + r; j++) for (let i = x - r; i <= x + r; i++) if (tileAt(w, i, j) === type) n++;
  return n;
}

export function randomLandTile(w) {
  for (let i = 0; i < 800; i++) {
    const x = randomInt(0, w.width - 1), y = randomInt(0, w.height - 1);
    if (isWalkable(tileAt(w, x, y))) return { x, y };
  }
  for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) if (isWalkable(tileAt(w, x, y))) return { x, y };
  return { x: w.width >> 1, y: w.height >> 1 };
}

// Find a walkable tile that satisfies `test` (e.g. "mountain within 4 tiles").
export function findSpot(w, test, tries = 1500) {
  for (let i = 0; i < tries; i++) {
    const x = randomInt(2, w.width - 3), y = randomInt(2, w.height - 3);
    if (isWalkable(tileAt(w, x, y)) && test(x, y)) return { x, y };
  }
  return randomLandTile(w);
}
