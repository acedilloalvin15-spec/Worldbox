# Godbox v1.0 — 2D Character Sandbox God Sim

Humans, elves, dwarves, animals, dragons and unicorns with animated pixel-art sprites, living settlements, weather,
a day/night cycle and a full set of god powers. All art is generated at runtime; there are no image files.

    npm install
    npm run dev
    npm run build

## Controls
- Pick a power on the left. Brush powers (terrain, food, fire, heal, bless, curse, freeze) paint while you drag.
- Pan: right-drag, middle-drag, Space+drag, WASD or arrows. Zoom: scroll. Minimap: click to jump.
- Keys: P pause, 1-4 speed, [ ] brush size, M mute, Esc back to Inspect.

## What changed in v1.0
- **Pixel-art effects.** Lightning, meteors, fireballs, earthquakes, tornadoes, spells, battles and weather no longer use
  anti-aliased shapes or gradients. `src/ui/pixfx.js` draws integer-pixel lines and circles, dithered glows and stamped
  pixel grids, so effects match the sprites. The selection ring, brush cursor, ally lines and campfire glow use the same helpers.

## What changed in v0.8 and v0.9 (WorldBox-style pass)
- **Real sprites, not drawn shapes.** Every creature, building, tree, mountain, bush, flame and ground tile is a hand-placed
  pixel grid (`src/ui/spritedata.js`, one character per pixel, `.` = transparent) written straight into image data by
  `src/ui/bitmap.js`. No arcs, paths or rectangles are used to make sprites. Edit the grids to change the art.
- **Kingdoms.** Each settlement is a kingdom with its own banner colour and a ruler. Its land is tinted and outlined on the
  map and the minimap (toggle with B / Borders). Territory grows as the kingdom advances; wars only start when borders almost touch.
- **Orcs** join humans, elves and dwarves: stronger, hungrier for war, own buildings and sprites.
- **Diplomacy.** Neighbouring kingdoms can swear alliances (dotted lines on the map); allies are dragged into each other's wars;
  a kingdom that loses badly can be conquered and absorbed into the winner's realm (borders and colours merge); conquered
  settlements can later rebel and declare independence.
- Roofs and flags take the kingdom colour; per-race architecture (human, elf, dwarf, orc).
- Deserts now creep outward from sand instead of speckling random tiles.

## What changed in v0.7

### Bugs fixed
- **Continue crashed**: the fire `Set` was saved as `{}`. Saves are now versioned (v2) and packed/unpacked properly.
- **Dragons crashed the sim**: `isLand` was used but never imported in `creatures.js`.
- **HUD buttons dropped clicks**: the HUD was rebuilt every frame. HUD and sidebar are built once and updated in place.
- **Camera**: mixed pixel and tile units broke culling after panning and limited panning to ~150px. Rewritten in world pixels with correct clamping, zoom-to-cursor and minimap viewport.
- **New World doubled game speed** (second `requestAnimationFrame` loop) and stacked window listeners.
- **Backgrounded tab froze the sim** on return (unbounded time accumulator). Frame time and steps per frame are capped.
- **History log showed the oldest events** and trimmed the newest. It is now newest-first.
- **Slow creatures never chased anything**: positions were rounded each step, so speeds under 0.5 never moved. Movement is float-based and interpolated.
- **Fish could not be eaten** (they sit on water). Creatures now fish from the shore.
- **Lightning on the ocean created burnt land**; fire now only starts on flammable land.
- **Help dialog deleted the start menu**; it now opens on top, closes with Esc/backdrop.
- **Wars** resolved every tick from both sides and their casualties were overwritten the next tick. Wars are now rare, resolved once per pair, kill real soldiers, and can end in peace.
- **Bless/Curse stacked forever** with drag-painting; now applied once. Heal now actually extinguishes fire and cleanses land.
- Weather summoning ignored the live weather object; tornado teleported creatures into water; teleport could drop creatures into the sea.
- Flooded creatures were stuck forever; they now swim to shore or drown.
- Duplicate settlements spawning on top of each other; uncapped population explosions; plural names ("dwarfs").
- IDs could collide after loading; start-menu buttons were unstyled.

### Polish
- Smooth noise terrain with clustered forests, mountain ranges, lakes; textured tile variants, 3D-style trees/peaks/bushes, animated water with shoreline foam, swimming fish, ice.
- Redrawn sprites with outlines, shading and walk cycles: three humanoid races with distinct looks, visible weapon/armor tiers, sheep, wolves, a flapping dragon and a unicorn with a rainbow mane. Shadows, status auras, health bars, depth sorting.
- Three building styles per race (tents, homes, stone halls, towers) with chimney smoke; settlements have campfires, flags and name labels.
- Effects: lightning bolts and screen flash, falling meteors, shockwaves and screen shake, fireballs, tornado funnel, heal/bless/curse/freeze/teleport visuals, battles, dragon breath.
- Weather overlays (rain, storm, snow, heatwave) and a day/night cycle with glowing fires.
- Brush preview, drag painting, selection ring, minimap with cached terrain, inspector portraits, toast messages, autosave.

### Gameplay
- Creatures seek food, flee predators, fight back, need a mate to breed, and have population caps.
- Food regrows with density limits; settlements build more structures over time and can lose them to fire or disasters.

### Creature AI foundation
- Species stats, diets, and behavior thresholds are configured in `src/data/creatures/species.js`.
- Directional species relationships are configured in `src/data/creatures/relationships.js`; unspecified pairs are neutral.
- `src/simulation/creatures/` separates needs from action scoring. Hunting requires both a configured predator relationship and sufficient hunger; nearby predators raise the safety priority.
- The Life tool category exposes the configured fantasy roster for spawning, with generated pixel-art sprites and inspectable AI intent/needs.

### Living ecosystem
- Creatures age through juvenile, adult, and elder stages; species can define condition-based evolution paths, inherited traits, and mutation rates.
- Species can define skill trees, social group rules, territories, activity schedules, shelter needs, and migration conditions. Group territories report local food, wood, and stone.
- Weather and day/night affect routines. Creatures consider hunger, energy, safety, and social needs; relationships remain neutral unless a predator/prey or other relationship is configured.
- The Fantasy tools include scaled boss encounters and a place/weather-gated legendary call. Rare legendary species also have weighted, cooldown-based natural spawn rules.
- Inspect creatures to see lifecycle stage, level, abilities, group territory, and boss/legendary status. Older v2 saves initialize new fields as creatures continue simulating.
- Run focused checks with `node --test src/simulation/creatures/*.test.js`.
