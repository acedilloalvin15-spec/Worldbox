import { TILE_SIZE as TS, TERRAIN as T, tileAt } from '../simulation/world.js';
import { mk, hash2 } from './pixel.js';
import { rasterToCanvas } from './bitmap.js';
import * as B from './spritebuild.js';

const toCanvas = r => rasterToCanvas(r, mk);
const VARIANTS = 4, base = {};
for (const t of Object.values(T)) { base[t] = []; for (let v = 0; v < VARIANTS; v++) base[t].push(toCanvas(B.buildTile(t, v))); }
const trees = B.buildTrees().map(toCanvas), peaks = B.buildPeaks().map(toCanvas), bushes = B.buildBushes().map(toCanvas);
const flames = B.buildFlames().map(toCanvas), fish = toCanvas(B.buildFish());
const terrainCache = { canvas: null, world: null, frame: -1 };

export function drawFlame(ctx, x, y, time, seed = 0) {
  const f = flames[(Math.floor(time / 90) + seed) % flames.length];
  ctx.drawImage(f, Math.round(x), Math.round(y));
}

const landish = t => t !== T.DEEP_WATER && t !== T.WATER && t !== T.FISH;

export function drawTerrain(ctx, w, x0, y0, x1, y1, time) {
  const frame = Math.floor(time / 100);
  if (!terrainCache.canvas || terrainCache.world !== w || terrainCache.frame !== frame) {
    if (!terrainCache.canvas || terrainCache.world !== w || terrainCache.canvas.width !== w.width * TS || terrainCache.canvas.height !== w.height * TS) {
      terrainCache.canvas = document.createElement('canvas');
      terrainCache.canvas.width = w.width * TS;
      terrainCache.canvas.height = w.height * TS;
      terrainCache.world = w;
    }

    const layer = terrainCache.canvas.getContext('2d');
    layer.imageSmoothingEnabled = false;
    layer.clearRect(0, 0, terrainCache.canvas.width, terrainCache.canvas.height);
    for (let y = 0; y < w.height; y++) for (let x = 0; x < w.width; x++) {
      const t = w.tiles[y * w.width + x], v = hash2(x, y) & 3, px = x * TS, py = y * TS;
      layer.drawImage((base[t] || base[T.GRASS])[v], px, py);
      if (t === T.DEEP_WATER || t === T.WATER || t === T.FISH) {
        const h = hash2(x * 3 + 1, y * 5 + 2);
        if ((h & 3) === 0) {
          layer.globalAlpha = .2 + .18 * Math.sin(time * .002 + (h >>> 8) % 7);
          layer.fillStyle = '#fff'; layer.fillRect(px + (h >>> 4) % 11, py + (h >>> 10) % 13, 3, 1); layer.globalAlpha = 1;
        }
        if (t !== T.DEEP_WATER) {
          const m = (landish(tileAt(w, x, y - 1)) ? 1 : 0) | (landish(tileAt(w, x + 1, y)) ? 2 : 0) | (landish(tileAt(w, x, y + 1)) ? 4 : 0) | (landish(tileAt(w, x - 1, y)) ? 8 : 0);
          if (m) {
            layer.globalAlpha = .45 + .2 * Math.sin(time * .003 + x + y); layer.fillStyle = '#eaf8ff';
            if (m & 1) layer.fillRect(px, py, TS, 1);
            if (m & 2) layer.fillRect(px + TS - 1, py, 1, TS);
            if (m & 4) layer.fillRect(px, py + TS - 1, TS, 1);
            if (m & 8) layer.fillRect(px, py, 1, TS);
            layer.globalAlpha = 1;
          }
        }
      }
    }
    terrainCache.frame = frame;
  }
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(terrainCache.canvas, 0, 0);
}

// Tall tiles are drawn row by row so creatures can walk in front of / behind them.
export function drawObjectsRow(ctx, w, y, x0, x1, time) {
  for (let x = x0; x < x1; x++) {
    const t = w.tiles[y * w.width + x];
    if (t !== T.FOREST && t !== T.MOUNTAIN && t !== T.BERRY && t !== T.FISH) continue;
    const h = hash2(x, y), px = x * TS, py = y * TS;
    if (t === T.FOREST) {
      const a = trees[h & 1], bsp = trees[(h >> 1) & 1];
      if ((h >> 3) & 1) ctx.drawImage(bsp, px - 3, py + TS - bsp.height - 4);
      ctx.drawImage(a, px + 2, py + TS - a.height);
    } else if (t === T.MOUNTAIN) {
      const p = peaks[h % peaks.length]; ctx.drawImage(p, px, py + TS - p.height);
    } else if (t === T.BERRY) {
      const b = bushes[h % bushes.length]; ctx.drawImage(b, px + 3, py + TS - b.height - 3);
    } else {                                                   // a fish circling in the water, with ripples
      const a = time * .0018 + (h & 255), fx = Math.round(px + 5 + Math.cos(a) * 3), fy = Math.round(py + 6 + Math.sin(a) * 2), dir = Math.sin(a) > 0;
      const r = 4 + Math.round(Math.sin(time * .004 + h));
      ctx.globalAlpha = .4; ctx.fillStyle = '#fff';
      ctx.fillRect(px + 8 - r, py + 8, 1, 1); ctx.fillRect(px + 8 + r, py + 8, 1, 1); ctx.fillRect(px + 8, py + 8 - (r >> 1), 1, 1); ctx.fillRect(px + 8, py + 8 + (r >> 1), 1, 1);
      ctx.globalAlpha = 1;
      if (dir) { ctx.save(); ctx.translate(fx + fish.width, fy); ctx.scale(-1, 1); ctx.drawImage(fish, 0, 0); ctx.restore(); } else ctx.drawImage(fish, fx, fy);
    }
  }
}

export function drawFire(ctx, w, x0, y0, x1, y1, time) {
  for (const key of w.fire) {
    const i = key.indexOf(','), x = +key.slice(0, i), y = +key.slice(i + 1);
    if (x < x0 - 1 || x > x1 || y < y0 - 1 || y > y1 + 1) continue;
    ctx.fillStyle = 'rgba(255,90,20,.2)'; ctx.fillRect(x * TS, y * TS, TS, TS);
    const f = flames[0]; drawFlame(ctx, x * TS + (TS - f.width) / 2, y * TS + TS - f.height, time, (x * 7 + y * 3) & 3);
  }
}
