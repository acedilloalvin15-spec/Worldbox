# WorldForge — Offline 2D Sandbox God Simulator

WorldForge is an original browser-based pixel-art sandbox inspired by the broad genre and touch-first presentation of god simulators. It includes a living world simulation, creatures, settlements, weather, disasters, magic powers, kingdom borders, a minimap, and local save data.

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
npm run preview
```

## Mobile and offline use

- The interface adapts to portrait and landscape screens and supports touch input.
- On touch screens, drag with one finger to pan in Inspect mode and pinch with two fingers to zoom around the midpoint.
- The simulation pauses and autosaves when the app is sent to the background.
- On a supported browser, use **Install app** / **Add to Home Screen** to install WorldForge.
- The service worker caches the app shell and same-origin files as they are first loaded. Open the app online once before relying on offline launch.
- Local saves remain in the browser on that device. Clearing site data or changing browsers can remove access to them, so export a backup regularly from the in-game menu.

## World creation

Choose one of four map shapes: Islands, Continents, Archipelago, or Supercontinent. A numeric seed reproduces the same terrain layout; leave the seed blank for a random map. The world name and seed are shown in the game header and are saved with the world.

## Controls

- Tap a power in the bottom dock, then tap or drag on the map.
- Inspect mode selects creatures and settlements.
- Drag with one finger to pan; pinch to zoom. On desktop, right-drag or middle-drag to pan and use the mouse wheel to zoom.
- Tap the minimap to move the camera to that region.
- Pause and simulation-speed controls are in the HUD. Keyboard shortcuts: P pause, 1–4 speed, B borders, M mute, [ / ] brush size, WASD or arrow keys pan, Space+drag pan, Esc return to inspect.
- Use the top-right menu to save, create a new world, pause/resume, or open help.

## Project structure

- `src/simulation/` — world generation, creatures, civilizations, weather, events, powers and simulation updates.
- `src/ui/` — canvas renderer, pixel sprites, HUD, inspector, history and modals.
- `src/data/` — tool and power definitions.
- `public/` — app icon, web manifest, service worker and launch preview.

## Asset notes

The pixel-art world preview is an AI-generated original asset created for this project. Runtime sprites and tiles are generated from the project's own pixel-grid definitions. The application does not include WorldBox's proprietary code, logo, artwork, sound, or game files.

## Current limitations

- This is a browser PWA, not a signed Android APK or Play Store release.
- Offline support takes effect after the first successful online load and cache population.
- Save data is local to the browser by default. Use the in-game menu to export a portable `.worldforge.json` backup or import one later; cloud sync is not included.
- Map dimensions are currently fixed; the world generator offers four landmass shapes rather than size presets.
- A production Vite build and real-device touch test still need to be run in an environment where npm dependencies can be installed.

## Wildlife and diplomacy update

- Added foxes, bears and turtles as independently simulated wildlife, with original runtime-generated pixel sprites.
- Foxes are quick hunters that can also forage; bears are durable omnivores that hunt and forage; turtles are slow, long-lived grazers with high defense.
- The Life toolbar can directly spawn each new species, and the HUD reports their populations.
- Allied neighbouring settlements now exchange surplus food and wood periodically, making alliances provide a practical economic benefit.
- Run the dependency-free simulation smoke test with `node tests/simulation-smoke.mjs`.

## Latest simulation expansion

- Civilizations can now progress from towns into cities when population, technology, and food/wood/stone reserves are sufficient.
- City-stage settlements have a higher population ceiling and expanded housing/defense building targets.
- Wars now consume food and accumulate war weariness; prolonged campaigns can trigger peace negotiations instead of continuing indefinitely.
- Existing settlement and save fields remain backward-compatible: older saves simply initialize war weariness when a conflict first occurs.

The browser production build requires installing the project's Vite dev dependency with `npm install` before `npm run build`.

### Visible war parties
Active wars now display two small animated troop formations moving from their settlements toward the contested midpoint, with kingdom-colored uniforms and a flashing clash marker. This is a map-level visual representation of the existing campaign system; battle outcomes and casualties are still resolved by the civilization simulation rather than individual unit combat.


## Farms and markets

Towns can develop farms that provide steady food production, reducing dependence on nearby berry and fish tiles. Cities can build markets, which provide small recurring wood and stone income. Both buildings use kingdom-tinted pixel-art sprites and are listed in the settlement inspector.


## Live civilization simulation wiring

The main simulation tick now advances settlement founding, civilization economy and growth, and diplomacy/war resolution. These systems were present as simulation modules but were not previously called from the live game loop, so kingdoms could appear visually without progressing through their intended economy and political lifecycle. Regression coverage checks the live-loop integration and verifies that a nearby group can found a settlement.

## Latest simulation improvements

- Civilization formation, development, and diplomacy are advanced by the live simulation tick.
- Kingdom stages now require population, resources, technology, and completed buildings; only one stage can be gained per tick.
- Added a final Kingdom stage with a castle requirement and a dedicated castle sprite.
- Citizens receive persistent professions and travel toward relevant workplaces; guards and soldiers move toward enemy settlements during wars.
- Battle casualties prioritize actual assigned soldiers instead of selecting only random nearby civilians.
- Regression tests cover live-loop integration, stage progression gating, citizen professions, farms, diplomacy, and castle sprite generation.


### Historical references and simulation accuracy
The in-game **World menu → References & historical context** panel lists further reading and explains which mechanics are historical inspiration versus fictional balancing rules. The progression ladder is intentionally an abstraction: real societies did not all follow a single linear path.

Civilization stage changes now use transactional building placement. A stage transition only commits when every required structure for that transition can be placed on valid walkable tiles; resource costs are charged only after placement succeeds. This prevents a settlement from receiving a new stage while the required buildings are absent.
