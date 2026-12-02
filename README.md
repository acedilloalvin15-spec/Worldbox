# Worldforge — Mobile World Builder

A phone-only world-building sandbox with animated pixel-art creatures, living settlements, weather, a day/night cycle,
and a full set of god powers. All art is generated at runtime; there are no image files.

    npm install
    npm run dev
    npm run build

## Controls
- Choose a tab and power from the bottom dock. Brush powers paint while you drag across the world.
- Tap the `Brush N` map control to cycle brush sizes from 1 to 14.
- On a phone, drag while Inspect is selected to pan and pinch to zoom. The Speed button cycles simulation speeds and Brush cycles sizes.
- Phone worlds start at 0.5x to keep the simulation responsive; change speed any time from the map controls.
- New worlds are 200 × 140 tiles; older saves expand around their existing terrain and settlements.
- Creature sprites are scaled to fit within shelter dimensions, while forest trees render 1.5× larger.
- New worlds begin with wildlife only: two small bees and animals, with no intelligent races until the player spawns them. Resuming a save also reduces its bee population to two.
- Creatures react to hunger, danger, injury, and illness; inspect one to see its current mood and action.
- Settlers take jobs, gather and deliver food, timber, and stone, build only when workers and supplies are available, and craft equipment at workshops. Prosperous, advanced kingdoms can grow from wooden homes into cement and masonry cities.
- Kingdom labels display each settlement's current population; inspect a kingdom for its population and worker breakdown.
- All creature spawn tools are in Life. In Kingdoms, inspect a settlement, choose Befriend, Alliance, or Spread Rumors, then tap another kingdom. Rumors raise tension; wars pull every linked ally into the conflict.
- Wildlife includes bees that forage for berries, herd-following sheep and rabbits, flocking chickens, and foxes that stalk rabbits and chickens while avoiding larger predators.

## What changed in v1.1 (PNG art pack)
- **Creatures use PNG sprites** from `src/assets/creatures/` (human, elf, dwarf, orc, sheep, chicken, rabbit, fox, wolf, bear, unicorn, dragon). Sizes and scale live in `src/ui/artdata.js`; set `faceLeft` there if a sprite faces the wrong way.
- **Bees keep the generated sprite** (the pack has no bee). Weapon/armor overlays are not drawn on PNG creatures; the inspector still lists gear.
- **Traits have icons** (`src/assets/icons/trait_*.png`, mapped in `src/ui/icons.js`) and show in the inspector chips.
- **Power buttons** for lightning, fire, fireball, meteor, heal, bless, curse, freeze, plague and berry bush use pack icons. Terrain, buildings, trees and mountains are still generated (the pack has none).
- To swap a sprite, replace its PNG and update its `w`/`h` in `artdata.js`.

## What changed in v1.0
- **Real thunder audio.** Lightning uses a short playback of a recorded thunderstorm sound.
- Audio credit: ["Booming Thunder 2023-10-09 2-07-34 am"](https://commons.wikimedia.org/wiki/File:Booming_Thunder_2023-10-09_2-07-34_am.ogg) by KTerPalmers, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
- **Pixel-art effects.** Lightning, meteors, fireballs, earthquakes, tornadoes, spells, battles and weather no longer use
  anti-aliased shapes or gradients. `src/ui/pixfx.js` draws integer-pixel lines and circles, dithered glows and stamped
  pixel grids, so effects match the sprites. The selection ring, brush cursor, ally lines and campfire glow use the same helpers.

## What changed in v0.8 and v0.9 (WorldBox-style pass)
- **Real sprites, not drawn shapes.** Every creature, building, tree, mountain, bush, flame and ground tile is a hand-placed
  pixel grid (`src/ui/spritedata.js`, one character per pixel, `.` = transparent) written straight into image data by
  `src/ui/bitmap.js`. No arcs, paths or rectangles are used to make sprites. Edit the grids to change the art.
- **Kingdoms.** Each settlement is a kingdom with its own banner colour and a ruler. Its land is tinted and outlined on the
  map (toggle with B / Borders). Territory grows as the kingdom advances; wars only start when borders almost touch.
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
- **Camera**: mixed pixel and tile units broke culling after panning and limited panning to ~150px. Rewritten in world pixels with correct clamping and zoom-to-cursor.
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
- Smooth noise terrain with clustered forests, broader mountain ranges and lakes; oversized layered peaks, textured tile variants, 3D-style trees/bushes, animated water with shoreline foam, swimming fish, ice.
- Redrawn sprites with outlines, shading and walk cycles: three humanoid races with distinct looks, visible weapon/armor tiers, sheep, rabbits, chickens, wolves, bears, a flapping dragon and a unicorn with a rainbow mane. Shadows, status auras, health bars, depth sorting.
- Three building styles per race (tents, homes, stone halls, towers) with chimney smoke; settlements have campfires, flags and name labels.
- Effects: lightning bolts and screen flash, falling meteors, shockwaves and screen shake, fireballs, tornado funnel, heal/bless/curse/freeze/teleport visuals, battles, dragon breath.
- Weather overlays (rain, storm, snow, heatwave) and a day/night cycle with glowing fires.
- Brush preview, drag painting, selection ring, cached kingdom borders, inspector portraits, toast messages, autosave.

### Gameplay
- Creatures seek food, flee predators, fight back, need a mate to breed, and have population caps.
- Food regrows with density limits; settlements build more structures over time and can lose them to fire or disasters.
