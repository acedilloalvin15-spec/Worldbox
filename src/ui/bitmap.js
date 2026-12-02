// Pixel-art engine. Sprites are grids of palette characters ('.' = transparent) that are
// written straight into image data. No arcs, paths or rectangles are involved, so what you
// author is exactly what appears on screen, the way classic sprite sheets work.
export const hexRgb = s => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export const rgbHex = ([r, g, b]) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const shade = (hex, f) => rgbHex(hexRgb(hex).map(v => f < 1 ? v * f : v + (255 - v) * (f - 1)));

export const newRaster = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });

// Paint a character grid into a raster at (ox, oy). Rows shorter than the widest are padded.
export function blit(r, rows, pal, ox = 0, oy = 0) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = pal[ch];
      if (!col) throw new Error(`Unknown palette key "${ch}" (row ${y}: ${row})`);
      const px = ox + x, py = oy + y;
      if (px < 0 || py < 0 || px >= r.w || py >= r.h) continue;
      const [cr, cg, cb] = hexRgb(col), i = (py * r.w + px) * 4;
      r.d[i] = cr; r.d[i + 1] = cg; r.d[i + 2] = cb; r.d[i + 3] = 255;
    }
  });
  return r;
}

// 1px dark outline around every opaque pixel (a pixel filter, not a drawn shape).
export function outline(r, color = '#1b1420', frameW = r.w) {
  const [cr, cg, cb] = hexRgb(color), solid = new Uint8Array(r.w * r.h);
  for (let i = 0; i < r.w * r.h; i++) solid[i] = r.d[i * 4 + 3] > 0 ? 1 : 0;
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) {
    const i = y * r.w + x; if (solid[i]) continue;
    const fx = x % frameW;                                   // never bleed across frame borders
    if ((fx > 0 && solid[i - 1]) || (fx < frameW - 1 && solid[i + 1]) || (y > 0 && solid[i - r.w]) || (y < r.h - 1 && solid[i + r.w])) {
      const o = i * 4; r.d[o] = cr; r.d[o + 1] = cg; r.d[o + 2] = cb; r.d[o + 3] = 255;
    }
  }
  return r;
}

// Build a horizontal sheet from frames; each frame is a list of layers: [rows, palette, ox, oy].
export function buildSheet(w, h, frames, outlineColor = '#1b1420') {
  const r = newRaster(w * frames.length, h);
  frames.forEach((layers, f) => { for (const [rows, pal, ox, oy] of layers) blit(r, rows, pal, f * w + ox, oy); });
  return outlineColor ? outline(r, outlineColor, w) : r;
}

export function rasterToCanvas(r, mk) {
  const c = mk(r.w, r.h), g = c.getContext('2d'), img = g.createImageData(r.w, r.h);
  img.data.set(r.d); g.putImageData(img, 0, 0);
  return c;
}
