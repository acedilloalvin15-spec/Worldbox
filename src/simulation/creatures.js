import { TERRAIN as T, tileAt, setTile, isWalkable, isLand, randomLandTile, findSpot } from './world.js';
import { randomInt, chance, pickRandom } from '../utils/random.js';
import { pushEffect } from './events.js';

export const RACES = ['human', 'elf', 'dwarf', 'orc'];
// speed is in tiles per tick. Positions are floats now: the old code rounded every
// step, so anything slower than 0.5 tiles/tick could never actually move toward a target.
export const STATS = {
  human:   { speed: .16, maxAge: 2600, hungerRate: .045, reproduction: 420, cap: 60,  hp: 60,  attack: 8,  defense: 4 },
  elf:     { speed: .18, maxAge: 4200, hungerRate: .035, reproduction: 700, cap: 45,  hp: 60,  attack: 8,  defense: 4 },
  dwarf:   { speed: .13, maxAge: 3400, hungerRate: .040, reproduction: 550, cap: 45,  hp: 60,  attack: 8,  defense: 4 },
  orc:     { speed: .15, maxAge: 2200, hungerRate: .050, reproduction: 380, cap: 45,  hp: 75,  attack: 10, defense: 4 },
  sheep:   { speed: .10, maxAge: 1600, hungerRate: .060, reproduction: 300, cap: 100, hp: 40,  attack: 1,  defense: 1 },
  rabbit:  { speed: .30, maxAge: 1000, hungerRate: .055, reproduction: 160, cap: 160, hp: 25,  attack: 1,  defense: 1 },
  chicken: { speed: .16, maxAge: 900, hungerRate: .045, reproduction: 180, cap: 120, hp: 30,  attack: 1,  defense: 1 },
  fox:     { speed: .28, maxAge: 1900, hungerRate: .048, reproduction: 420, cap: 28,  hp: 45,  attack: 6,  defense: 2 },
  wolf:    { speed: .26, maxAge: 2000, hungerRate: .050, reproduction: 600, cap: 36,  hp: 80,  attack: 9,  defense: 3 },
  bear:    { speed: .15, maxAge: 2800, hungerRate: .045, reproduction: 700, cap: 14,  hp: 160, attack: 18, defense: 10 },
  bee:     { speed: .32, maxAge: 1800, hungerRate: .020, reproduction: 320, cap: 100, hp: 8, attack: 0, defense: 0 },
  dragon:  { speed: .34, maxAge: 6000, hungerRate: .020, reproduction: 99999, cap: 3, hp: 250, attack: 40, defense: 20 },
  unicorn: { speed: .22, maxAge: 5000, hungerRate: .020, reproduction: 99999, cap: 3, hp: 120, attack: 10, defense: 12 }
};
const FLYERS = new Set(['bee', 'dragon']);
const PREDATORS = new Set(['fox', 'wolf', 'bear', 'dragon']);
const HERBIVORES = new Set(['sheep', 'rabbit', 'chicken', 'unicorn']);
const PREY = new Set(['sheep', 'rabbit', 'chicken']);

const NAMES = {
  human: ['Alda', 'Bram', 'Cora', 'Dunstan', 'Edda', 'Garrick', 'Hale', 'Isolde', 'Jory', 'Maren', 'Osric', 'Tamsin'],
  elf: ['Aelwen', 'Caladrel', 'Elowen', 'Faelar', 'Ilyria', 'Laurel', 'Mirael', 'Nimriel', 'Silvan', 'Thalia', 'Vaelin'],
  dwarf: ['Bruni', 'Dagna', 'Fargrim', 'Gimra', 'Hakon', 'Kili', 'Orsik', 'Rurik', 'Thora', 'Ulfgar', 'Vistra'],
  orc: ['Brug', 'Dorgha', 'Gashnak', 'Hukk', 'Kazra', 'Lurtz', 'Mugra', 'Nargul', 'Ruk', 'Snaga', 'Yazgash']
};
// Personality traits for the intelligent races. Stat traits apply once at birth; the rest are checked in the sim loop.
export const TRAITS = {
  brave: 'Brave', tough: 'Tough', frail: 'Frail', swift: 'Swift', glutton: 'Glutton', wise: 'Long-lived'
};
export const hasTrait = (c, t) => !!c.traits && c.traits.includes(t);
export const isFlyer = c => FLYERS.has(c.type);

let nextId = 1;
export const syncCreatureIds = cs => { nextId = cs.reduce((m, c) => Math.max(m, c.id | 0), 0) + 1; };

export function createCreature(type, x, y, age = 0) {
  const s = STATS[type], race = RACES.includes(type) ? type : null;
  const c = {
    id: nextId++, type, race, x, y, px: x, py: y,
    hp: s.hp, maxHp: s.hp, age, hunger: 0,
    plague: false, blessed: false, curse: false, frozen: 0, fear: 0, mood: 'calm', action: 'idle',
    attack: s.attack, defense: s.defense, weapons: 0, armor: 0,
    anim: Math.random() * 10, facing: 1, moving: false,
    homeId: null, job: null, settlementTarget: null, carried: { food: 0, wood: 0, stone: 0 }, workTarget: null, workTicks: 0,
    cd: 0, cool: 0, wait: 0, stuck: 0, tx: null, ty: null, food: null, foodCd: 0, kills: 0
  };
  if (race) {
    c.name = pickRandom(NAMES[race]);
    c.traits = [];
    const keys = Object.keys(TRAITS);
    for (let i = 0; i < 2; i++) if (chance(i ? .25 : .55)) { const t = pickRandom(keys); if (!c.traits.includes(t)) c.traits.push(t); }
    if (c.traits.includes('brave')) c.attack += 2;
    if (c.traits.includes('tough')) { c.maxHp += 20; c.hp += 20; }
    if (c.traits.includes('frail')) { c.maxHp -= 15; c.hp -= 15; }
  }
  return c;
}

export const spawnCreature = (cs, w, type) => { const p = randomLandTile(w); cs.push(createCreature(type, p.x, p.y, randomInt(0, 200))); };

// Spawn a small cluster so settlements actually form early in a new world.
export function spawnGroup(cs, w, type, count, test = () => true) {
  const c = findSpot(w, test);
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 12; k++) {
      const x = c.x + randomInt(-3, 3), y = c.y + randomInt(-3, 3);
      if (isWalkable(tileAt(w, x, y))) { cs.push(createCreature(type, x, y, randomInt(60, 400))); break; }
    }
  }
}

export const countTypes = cs => { const o = {}; for (const c of cs) o[c.type] = (o[c.type] || 0) + 1; return o; };
export const creatureCount = (cs, t) => cs.filter(c => c.type === t).length;

// Teleport/tornado/flood helper: put a creature on a walkable tile near (nx, ny).
export function safeMove(c, w, nx, ny) {
  nx = Math.max(1, Math.min(w.width - 2, nx)); ny = Math.max(1, Math.min(w.height - 2, ny));
  const place = (x, y) => { c.x = x; c.y = y; c.px = x; c.py = y; c.tx = null; c.food = null; return true; };
  if (isFlyer(c) || isWalkable(tileAt(w, Math.round(nx), Math.round(ny)))) return place(nx, ny);
  for (let r = 1; r <= 6; r++) for (let i = 0; i < 10; i++) {
    const x = Math.round(nx) + randomInt(-r, r), y = Math.round(ny) + randomInt(-r, r);
    if (isWalkable(tileAt(w, x, y))) return place(x, y);
  }
  return false;
}

// ---- spatial grid so neighbour queries stay cheap with hundreds of creatures ----
const CELL = 8;
function buildGrid(cs) {
  const g = new Map();
  for (const c of cs) {
    const k = Math.floor(c.x / CELL) * 512 + Math.floor(c.y / CELL);
    const l = g.get(k); if (l) l.push(c); else g.set(k, [c]);
  }
  return g;
}
function nearest(g, c, r, test) {
  let best = null, bd = r * r;
  const x0 = Math.max(0, Math.floor((c.x - r) / CELL)), x1 = Math.floor((c.x + r) / CELL);
  const y0 = Math.max(0, Math.floor((c.y - r) / CELL)), y1 = Math.floor((c.y + r) / CELL);
  for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
    const l = g.get(gx * 512 + gy); if (!l) continue;
    for (const o of l) {
      if (o === c || o.hp <= 0 || !test(o)) continue;
      const d = (o.x - c.x) ** 2 + (o.y - c.y) ** 2;
      if (d < bd) { bd = d; best = o; }
    }
  }
  return best;
}

const ARRIVED = 0, MOVED = 1, BLOCKED = 2;
function stepTo(c, tx, ty, w, mult = 1) {
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d < .35) return ARRIVED;
  const sp = Math.min(d, STATS[c.type].speed * mult * (hasTrait(c, 'swift') ? 1.25 : 1)), ux = dx / d * sp, uy = dy / d * sp;
  const ok = (x, y) => isFlyer(c) || isWalkable(tileAt(w, Math.round(x), Math.round(y)));
  let moved = false;
  if (ok(c.x + ux, c.y + uy)) { c.x += ux; c.y += uy; moved = true; }
  else if (Math.abs(ux) > .01 && ok(c.x + ux, c.y)) { c.x += ux; moved = true; }   // slide along obstacles
  else if (Math.abs(uy) > .01 && ok(c.x, c.y + uy)) { c.y += uy; moved = true; }
  if (!moved) return BLOCKED;
  if (Math.abs(ux) > .01) c.facing = ux > 0 ? 1 : -1;
  c.moving = true;
  return MOVED;
}

function wander(c, w) {
  if (c.wait > 0) { c.wait--; c.action = 'resting'; return; }
  if (c.tx == null || c.stuck > 5) {
    const r = c.race ? 3 : 5;
    c.tx = null; c.stuck = 0;
    for (let i = 0; i < 8; i++) {
      const x = c.x + randomInt(-r, r), y = c.y + randomInt(-r, r);
      if (isFlyer(c) || isWalkable(tileAt(w, Math.round(x), Math.round(y)))) { c.tx = x; c.ty = y; break; }
    }
    if (c.tx == null) { c.wait = 10; c.action = 'resting'; return; }
  }
  c.action = 'exploring';
  const r = stepTo(c, c.tx, c.ty, w, .8);
  if (r === ARRIVED) { c.tx = null; c.wait = randomInt(6, 36); }
  else if (r === BLOCKED) c.stuck++;
  else c.stuck = 0;
}

function strike(a, t, effects) {
  if (a.cd > 0) return;
  a.cd = a.type === 'dragon' ? 7 : 4;
  a.action = 'fighting'; a.mood = 'angry';
  t.fear = Math.min(100, (t.fear || 0) + (hasTrait(t, 'brave') ? 5 : 12));
  t.action = 'fleeing'; t.mood = 'afraid';
  t.hp -= Math.max(1, a.attack + a.weapons * 2 - t.defense * .5);
  if (t.hp <= 0) a.kills = (a.kills || 0) + 1;
  pushEffect(effects, 'hit', t.x, t.y, 6);
  if (PREY.has(t.type)) a.hunger = Math.max(0, a.hunger - 14);
  else if (PREDATORS.has(a.type)) a.hunger = Math.max(0, a.hunger - 8);
}

function chase(c, prey, w, effects, mult = 1.15, action = PREDATORS.has(c.type) ? 'hunting' : 'defending') {
  c.action = action;
  if (c.mood === 'calm') c.mood = 'focused';
  if (Math.hypot(prey.x - c.x, prey.y - c.y) < 1.4) { strike(c, prey, effects); c.facing = prey.x >= c.x ? 1 : -1; }
  else stepTo(c, prey.x, prey.y, w, mult);
}

const isFoodTile = (c, t) => t === T.BERRY || (HERBIVORES.has(c.type) && t === T.GRASS) || (c.race && (t === T.FISH || t === T.FOREST));
function findFood(c, w) {
  const cx = Math.round(c.x), cy = Math.round(c.y);
  let best = null, bd = 1e9;
  for (let y = cy - 8; y <= cy + 8; y++) for (let x = cx - 8; x <= cx + 8; x++) {
    const t = tileAt(w, x, y);
    if (!isFoodTile(c, t)) continue;
    const d = Math.hypot(x - c.x, y - c.y) + (t === T.FOREST ? 6 : 0); // prefer berries/fish over foraging
    if (d < bd) { bd = d; best = { x, y }; }
  }
  return best;
}

function eat(c, w) {
  const hunger = c.hunger;
  const x = Math.round(c.x), y = Math.round(c.y), t = tileAt(w, x, y);
  if (t === T.BERRY && c.type !== 'wolf' && c.type !== 'dragon' && c.hunger > 10) {
    c.hunger = Math.max(0, c.hunger - 20);
    if (chance(.2)) setTile(w, x, y, T.GRASS);
  } else if (HERBIVORES.has(c.type) && t === T.GRASS && c.hunger > 20) {
    c.hunger = Math.max(0, c.hunger - .35);
  } else if (t === T.FOREST && c.race && c.hunger > 40 && chance(.05)) {
    c.hunger = Math.max(0, c.hunger - 4);                         // foraging
  }
  if (c.race && c.hunger > 30) {                                   // fishing: fish sit on water, so eat from the shore
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (tileAt(w, x + dx, y + dy) === T.FISH) {
        c.hunger = Math.max(0, c.hunger - 22);
        if (chance(.15)) setTile(w, x + dx, y + dy, T.WATER);
        return c.hunger < hunger;
      }
    }
  }
  return c.hunger < hunger;
}

function findJobTarget(c, civ, w) {
  let best = null, bestDistance = Infinity;
  const radius = 14;
  for (let y = Math.max(0, civ.y - radius); y <= Math.min(w.height - 1, civ.y + radius); y++) {
    for (let x = Math.max(0, civ.x - radius); x <= Math.min(w.width - 1, civ.x + radius); x++) {
      const tile = tileAt(w, x, y);
      let target = null;
      if (c.job === 'forager' && tile === T.BERRY) target = { x, y, rx: x, ry: y, resource: 'food' };
      else if (c.job === 'forager' && tile === T.FISH) {
        for (let dy = -1; dy <= 1 && !target; dy++) for (let dx = -1; dx <= 1 && !target; dx++) {
          if (isWalkable(tileAt(w, x + dx, y + dy))) target = { x: x + dx, y: y + dy, rx: x, ry: y, resource: 'food' };
        }
      } else if (c.job === 'woodcutter' && tile === T.FOREST) target = { x, y, rx: x, ry: y, resource: 'wood' };
      else if (c.job === 'miner' && tile === T.MOUNTAIN) target = { x, y, rx: x, ry: y, resource: 'stone' };
      if (!target) continue;
      const distance = Math.hypot(target.x - c.x, target.y - c.y);
      if (distance < bestDistance) { best = target; bestDistance = distance; }
    }
  }
  return best;
}

function jobTargetValid(c, target, w) {
  if (!target) return false;
  const tile = tileAt(w, target.rx, target.ry);
  return c.job === 'forager' ? tile === T.BERRY || tile === T.FISH
    : c.job === 'woodcutter' ? tile === T.FOREST
      : c.job === 'miner' ? tile === T.MOUNTAIN : false;
}

function workForSettlement(c, civ, w) {
  c.carried ||= { food: 0, wood: 0, stone: 0 };
  const cargo = c.carried;
  const load = cargo.food + cargo.wood + cargo.stone;
  const distanceHome = Math.hypot(c.x - civ.x, c.y - civ.y);
  const gathers = ['forager', 'woodcutter', 'miner'].includes(c.job);
  const deliver = () => {
    c.action = 'delivering supplies';
    if (distanceHome > 1.5) stepTo(c, civ.x, civ.y, w, 1.35);
    else {
      civ.food = Math.min(300, civ.food + cargo.food);
      civ.wood = Math.min(200, civ.wood + cargo.wood);
      civ.stone = Math.min(200, civ.stone + cargo.stone);
      c.carried = { food: 0, wood: 0, stone: 0 };
      c.workTarget = null;
      c.action = 'unloading supplies';
    }
  };
  if (load >= 4 || (load > 0 && !gathers)) { deliver(); return; }

  if (c.job === 'builder' || c.job === 'crafter') {
    const worksite = c.job === 'crafter'
      ? civ.structures.find(s => s.type === 'workshop')
      : civ.project ? civ : null;
    if (!worksite) {
      c.action = c.job === 'crafter' ? 'waiting for a workshop' : 'planning';
      if (distanceHome > 2) stepTo(c, civ.x, civ.y, w, 1);
      return;
    }
    const x = worksite.x, y = worksite.y;
    c.action = c.job === 'crafter' ? 'crafting' : 'building';
    if (Math.hypot(c.x - x, c.y - y) > 2) stepTo(c, x, y, w, 1);
    return;
  }

  if (c.job !== 'forager' && c.job !== 'woodcutter' && c.job !== 'miner') {
    c.action = 'guarding the settlement';
    if (distanceHome > 3) stepTo(c, civ.x, civ.y, w, .9);
    return;
  }

  if (load > 0) {
    deliver();
    return;
  }

  if (!jobTargetValid(c, c.workTarget, w)) c.workTarget = findJobTarget(c, civ, w);
  if (!c.workTarget) {
    c.action = c.job === 'forager' ? 'searching for food' : c.job === 'woodcutter' ? 'searching for timber' : 'searching for stone';
    if (distanceHome > 3) stepTo(c, civ.x, civ.y, w, .9);
    return;
  }

  c.action = c.job === 'forager' ? 'gathering food' : c.job === 'woodcutter' ? 'chopping wood' : 'mining stone';
  const result = stepTo(c, c.workTarget.x, c.workTarget.y, w, 1.35);
  if (result === ARRIVED) {
    c.workTicks++;
    if (c.workTicks >= 24) {
      cargo[c.workTarget.resource] += c.workTarget.resource === 'food' ? 2 : 3;
      if (c.workTarget.resource === 'food' && tileAt(w, c.workTarget.rx, c.workTarget.ry) === T.BERRY) {
        setTile(w, c.workTarget.rx, c.workTarget.ry, T.GRASS);
      } else if (c.workTarget.resource === 'food') {
        setTile(w, c.workTarget.rx, c.workTarget.ry, T.WATER);
      } else if (c.workTarget.resource === 'wood' && chance(.12)) {
        setTile(w, c.workTarget.rx, c.workTarget.ry, T.GRASS);
      }
      c.workTicks = 0;
      if (cargo.food + cargo.wood + cargo.stone >= 4 || !jobTargetValid(c, c.workTarget, w)) c.workTarget = null;
    }
  } else if (result === BLOCKED) c.workTarget = null;
}

function brain(c, w, grid, effects, civs) {
  c.mood = c.plague ? 'sick'
    : c.curse ? 'uneasy'
      : c.hp < c.maxHp * .3 || (c.fear || 0) > 15 ? 'afraid'
        : c.hunger > 80 ? 'desperate'
          : c.hunger > 45 ? 'hungry'
            : c.type === 'unicorn' ? 'joyful'
              : hasTrait(c, 'brave') ? 'confident' : 'calm';
  c.action = 'wandering';
  const pred = PREDATORS.has(c.type);
  const isPred = o => PREDATORS.has(o.type);

  if (c.type === 'bee') {
    if (c.hunger > 20) {
      const food = findFood(c, w);
      if (food) { c.action = 'foraging'; stepTo(c, food.x, food.y, w, 1.3); return; }
    }
    wander(c, w);
    if (c.action !== 'resting') c.action = 'buzzing';
    return;
  }

  if (c.type === 'bear') {
    const dragon = nearest(grid, c, 10, o => o.type === 'dragon');
    if (dragon) {
      c.fear = Math.min(100, (c.fear || 0) + 10);
      c.mood = 'afraid'; c.action = 'fleeing';
      stepTo(c, c.x + (c.x - dragon.x) * 3, c.y + (c.y - dragon.y) * 3, w, 1.4); c.tx = null; return;
    }
    const wolf = nearest(grid, c, 5, o => o.type === 'wolf');
    if (wolf) { chase(c, wolf, w, effects, 1.15, 'defending'); return; }
    if (c.hunger > 35) {
      const prey = nearest(grid, c, 9, o => PREY.has(o.type));
      if (prey) { chase(c, prey, w, effects, 1.05, 'hunting'); return; }
    }
    wander(c, w);
    if (c.hunger > 35) c.action = 'foraging';
    return;
  }

  if (c.type === 'fox') {
    const threat = nearest(grid, c, 7, o => o.type === 'wolf' || o.type === 'bear' || o.type === 'dragon' || o.race);
    if (threat) {
      c.fear = Math.min(100, (c.fear || 0) + 10);
      c.mood = 'afraid'; c.action = 'fleeing';
      stepTo(c, c.x + (c.x - threat.x) * 3, c.y + (c.y - threat.y) * 3, w, 1.4); c.tx = null; return;
    }
    if (c.hunger > 25) {
      const prey = nearest(grid, c, 9, o => o.type === 'rabbit' || o.type === 'chicken');
      if (prey) { chase(c, prey, w, effects, 1.15, 'stalking'); return; }
      const food = findFood(c, w);
      if (food) { c.action = 'foraging'; stepTo(c, food.x, food.y, w, 1.1); return; }
    }
    wander(c, w);
    if (c.action !== 'resting') c.action = 'patrolling';
    return;
  }

  if (pred) {
    const dragon = c.type === 'dragon';
    let searching = false;
    if (c.hunger > (dragon ? 15 : 30)) {
      const prey = nearest(grid, c, dragon ? 16 : 10, o => !isPred(o) && (dragon || o.type !== 'unicorn'));
      if (prey) { chase(c, prey, w, effects, 1.2); return; }
      searching = true;
    }
    wander(c, w);
    if (searching) c.action = 'searching';
    return;
  }

  if (HERBIVORES.has(c.type)) {
    const threat = nearest(grid, c, 6, isPred);
    if (threat) {
      c.fear = Math.min(100, (c.fear || 0) + (hasTrait(c, 'brave') ? 5 : 12));
      c.mood = 'afraid'; c.action = 'fleeing';
      stepTo(c, c.x + (c.x - threat.x) * 3, c.y + (c.y - threat.y) * 3, w, 1.5); c.tx = null; return;
    }
    const herdAction = { sheep: 'following herd', rabbit: 'following group', chicken: 'following flock' }[c.type];
    if (herdAction) {
      const mate = nearest(grid, c, 10, o => o.type === c.type);
      const distance = mate && Math.hypot(mate.x - c.x, mate.y - c.y);
      const spacing = c.type === 'sheep' ? 3.5 : 2.5;
      if (mate && distance > spacing) {
        c.action = herdAction;
        const scale = (distance - spacing) / distance;
        stepTo(c, c.x + (mate.x - c.x) * scale, c.y + (mate.y - c.y) * scale, w, .8);
        return;
      }
    }
    wander(c, w);
    if (HERBIVORES.has(c.type) && c.hunger > 20) c.action = 'grazing';
    return;
  }

  // intelligent races
  const dragon = nearest(grid, c, 9, o => o.type === 'dragon');
  if (dragon) {
    c.fear = Math.min(100, (c.fear || 0) + (hasTrait(c, 'brave') ? 5 : 12));
    c.mood = 'afraid'; c.action = 'fleeing';
    stepTo(c, c.x + (c.x - dragon.x) * 3, c.y + (c.y - dragon.y) * 3, w, 1.4); c.tx = null; return;
  }
  const threat = nearest(grid, c, c.weapons > 0 ? 6 : 2.5, o => o.type === 'wolf' || o.type === 'bear');
  if (threat) {
    if (c.hp > c.maxHp * .35) chase(c, threat, w, effects, 1.1);
    else {
      c.fear = Math.min(100, (c.fear || 0) + (hasTrait(c, 'brave') ? 5 : 12));
      c.mood = 'afraid'; c.action = 'fleeing';
      stepTo(c, c.x + (c.x - threat.x) * 3, c.y + (c.y - threat.y) * 3, w, 1.3);
    }
    return;
  }
  if (c.hunger > 60) {
    const prey = nearest(grid, c, 10, o => o.type === 'sheep');
    if (prey) { chase(c, prey, w, effects, 1.1); return; }
  }
  if (c.hunger > 45) {
    c.action = 'foraging';
    if (c.food && !isFoodTile(c, tileAt(w, c.food.x, c.food.y))) c.food = null;
    if (!c.food && --c.foodCd <= 0) { c.food = findFood(c, w); c.foodCd = 10; }
    if (c.food) {
      const r = stepTo(c, c.food.x, c.food.y, w, 1.15);
      if (r === BLOCKED && ++c.stuck > 6) { c.food = null; c.foodCd = 40; c.stuck = 0; }
      if (r !== ARRIVED || c.hunger > 45) return;
    }
  }
  if (c.race) {
    const civ = civs.find(v => v.id === c.homeId && v.race === c.race)
      || civs.find(v => v.race === c.race && Math.hypot(v.x - c.x, v.y - c.y) < 18);
    if (civ) {
      c.homeId = civ.id;
      workForSettlement(c, civ, w);
      return;
    }
    c.homeId = null;
  }
  if (c.settlementTarget) {
    const { x, y } = c.settlementTarget;
    if (!isWalkable(tileAt(w, x, y))) {
      c.settlementTarget = null;
      c.stuck = 0;
    } else {
      c.action = 'seeking settlement site';
      const result = stepTo(c, x, y, w, 1);
      if (result === BLOCKED) {
        if (++c.stuck > 8) { c.settlementTarget = null; c.stuck = 0; }
      } else {
        c.stuck = 0;
      }
      if (result !== BLOCKED || c.settlementTarget) return;
    }
  }
  wander(c, w);
}

export function updateCreatures(w, cs, effects = [], h = [], civs = []) {
  const grid = buildGrid(cs), counts = countTypes(cs), out = [], born = [];
  for (const c of cs) {
    const s = STATS[c.type];
    c.px = c.x; c.py = c.y; c.moving = false;
    c.age++; c.hunger += s.hungerRate * (hasTrait(c, 'glutton') ? 1.3 : 1);
    if (c.cd > 0) c.cd--;
    if (c.age > s.maxAge * (c.blessed ? 1.4 : 1) * (hasTrait(c, 'wise') ? 1.3 : 1) || c.hunger >= 100 || c.hp <= 0) {
      pushEffect(effects, 'death', c.x, c.y, 12);
      continue;
    }
    if (c.plague) {
      if (chance(.05)) c.hp -= 6;
      if (chance(.05)) { const o = nearest(grid, c, 2.5, o => o.race && !o.plague); if (o) o.plague = true; }
      if (chance(.004)) c.plague = false;
    }
    if (c.curse) { if (chance(.04)) c.hp -= 5; if (chance(.002)) c.curse = false; }
    if (c.frozen > 0) { c.frozen--; c.mood = 'afraid'; c.action = 'frozen'; out.push(c); continue; }
    c.fear = Math.max(0, (c.fear || 0) - 2);

    const rx = Math.round(c.x), ry = Math.round(c.y);
    if (!isFlyer(c) && !isWalkable(tileAt(w, rx, ry)) && !safeMove(c, w, c.x, c.y)) c.hp -= 5; // flooded: swim to shore or drown
    if (w.fire.has(`${rx},${ry}`)) { c.hp -= 7; c.tx = null; }
    const fed = eat(c, w);
    let healed = false;

    if (c.type === 'dragon' && chance(.08)) {
      const fx = rx + randomInt(-3, 3), fy = ry + randomInt(-3, 3);
      if (isLand(tileAt(w, fx, fy))) {
        pushEffect(effects, 'breath', fx, fy, 10, { fx: c.x, fy: c.y });
        if (tileAt(w, fx, fy) !== T.MOUNTAIN) { setTile(w, fx, fy, T.BURNT); w.fire.add(`${fx},${fy}`); }
      }
    }
    if (c.type === 'unicorn' && chance(.08)) {
      const fx = rx + randomInt(-3, 3), fy = ry + randomInt(-3, 3);
      if (tileAt(w, fx, fy) === T.BURNT) setTile(w, fx, fy, T.GRASS);
      if (chance(.4)) {
        const o = nearest(grid, c, 4, o => o.race && o.hp < o.maxHp);
        if (o) { o.hp = Math.min(o.maxHp, o.hp + 8); healed = true; }
      }
    }

    brain(c, w, grid, effects, civs);
    if (fed) { c.mood = c.hunger < 30 ? 'happy' : 'relieved'; c.action = 'eating'; }
    if (healed) { c.mood = 'compassionate'; c.action = 'healing'; }
    c.x = Math.max(0, Math.min(w.width - 1, c.x)); c.y = Math.max(0, Math.min(w.height - 1, c.y));

    if (c.cool > 0) c.cool--;
    else if (c.hunger < 40 && c.age > 80 && counts[c.type] + born.length < s.cap && chance(1.4 / s.reproduction)) {
      if (nearest(grid, c, 5, o => o.type === c.type && o.age > 80)) {   // breeding needs a mate
        born.push(createCreature(c.type, c.x, c.y));
        c.cool = Math.round(s.reproduction * .5);
      }
    }
    out.push(c);
  }
  cs.length = 0;
  cs.push(...out, ...born);
  if (!cs.some(c => c.type === 'sheep') && chance(.03)) spawnCreature(cs, w, 'sheep');
  if (!cs.some(c => c.type === 'wolf') && chance(.002)) { spawnCreature(cs, w, 'wolf'); spawnCreature(cs, w, 'wolf'); } // predators slowly return
}
