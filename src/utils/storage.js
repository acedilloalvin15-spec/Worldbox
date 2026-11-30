// Save format v2. A JSON round-trip turns a Set into {} and a long tile array into
// a huge blob, so both are packed on save and rebuilt on load.
const KEY = 'godbox-save-v2';

export function saveGame(d) {
  try {
    const packed = {
      ...d,
      effects: [],
      world: { ...d.world, tiles: d.world.tiles.join(''), fire: [...d.world.fire] }
    };
    localStorage.setItem(KEY, JSON.stringify(packed));
    return true;
  } catch (e) { return false; }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const d = JSON.parse(raw), w = d.world;
    w.tiles = Array.from(w.tiles, Number);
    if (w.tiles.length !== w.width * w.height || !Array.isArray(d.creatures)) return null;
    w.fire = new Set(w.fire || []);
    return d;
  } catch (e) { return null; }
}

export const clearSave = () => { try { localStorage.removeItem(KEY); } catch (e) {} };
export const hasSave = () => { try { return localStorage.getItem(KEY) !== null; } catch (e) { return false; } };


// Portable, versioned world files. Export uses the same packed representation as local saves.
export function exportGame(d) {
  const packed = {
    format: 'worldforge-save', version: 1,
    ...d, effects: [],
    world: { ...d.world, tiles: d.world.tiles.join(''), fire: [...(d.world.fire || [])] }
  };
  return JSON.stringify(packed);
}

export function importGame(raw) {
  try {
    const d = JSON.parse(raw);
    if (!d || d.format !== 'worldforge-save' || d.version !== 1 || !d.world) throw new Error('Unsupported save file');
    const w = d.world;
    if (!Number.isInteger(w.width) || !Number.isInteger(w.height) || w.width < 8 || w.height < 8 || w.width * w.height > 2_000_000) throw new Error('Invalid world dimensions');
    const tiles = typeof w.tiles === 'string' ? Array.from(w.tiles, Number) : Array.from(w.tiles || [], Number);
    if (tiles.length !== w.width * w.height || tiles.some(n => !Number.isInteger(n) || n < 0 || n > 255)) throw new Error('Invalid terrain data');
    if (!Array.isArray(d.creatures) || !Array.isArray(d.civilizations || [])) throw new Error('Invalid simulation data');
    w.tiles = tiles; w.fire = new Set(Array.isArray(w.fire) ? w.fire : []);
    d.effects = []; d.civilizations ||= []; d.history ||= [];
    return d;
  } catch (error) { throw new Error(error?.message || 'Could not read this world file'); }
}
