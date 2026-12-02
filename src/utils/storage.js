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
