import { TERRAIN as T, tileAt, setTile, isLand, isFlammable } from './world.js';
import { randomInt } from '../utils/random.js';
import { createCreature, safeMove } from './creatures.js';
import { pushEffect } from './events.js';

export function castSpell(w, cs, effects, spell, cx, cy, r = 4) {
  const aff = cs.filter(c => Math.hypot(c.x - cx, c.y - cy) <= r);
  const eachTile = fn => { for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) if (Math.hypot(x - cx, y - cy) <= r) fn(x, y, tileAt(w, x, y)); };
  switch (spell) {
    case 'heal':
      for (const c of aff) {
        c.hp = c.maxHp; c.hunger = 0; c.plague = false;
        if (c.curse) { c.curse = false; c.attack += 2; }
      }
      eachTile((x, y, t) => { w.fire.delete(`${x},${y}`); if (t === T.BURNT) setTile(w, x, y, T.GRASS); });
      pushEffect(effects, 'heal', cx, cy, 20, { r });
      break;
    case 'bless':
      for (const c of aff) {
        if (!c.blessed) { c.blessed = true; c.attack += 2; c.defense += 1; c.maxHp += 20; }   // once only; this used to stack forever
        c.hp = Math.min(c.maxHp, c.hp + 30);
      }
      pushEffect(effects, 'bless', cx, cy, 20, { r });
      break;
    case 'curse':
      for (const c of aff) {
        if (!c.curse) { c.curse = true; c.attack = Math.max(1, c.attack - 2); }
        c.hp -= 15;
      }
      pushEffect(effects, 'curse', cx, cy, 20, { r });
      break;
    case 'fireball':
      eachTile((x, y, t) => {
        if (!isLand(t)) return;
        setTile(w, x, y, T.BURNT);
        if (t !== T.MOUNTAIN) w.fire.add(`${x},${y}`);
      });
      for (const c of aff) c.hp -= 70;
      pushEffect(effects, 'fireball', cx, cy, 18, { r });
      break;
    case 'freeze':
      eachTile((x, y, t) => {
        if (t === T.WATER || t === T.DEEP_WATER || t === T.FISH) setTile(w, x, y, T.ICE);
        w.fire.delete(`${x},${y}`);
      });
      for (const c of aff) c.frozen = 30;
      pushEffect(effects, 'freeze', cx, cy, 22, { r });
      break;
    case 'teleport':
      for (const c of aff) safeMove(c, w, c.x + randomInt(-14, 14), c.y + randomInt(-14, 14));
      pushEffect(effects, 'teleport', cx, cy, 18, { r });
      break;
    case 'summon_dragon':
      cs.push(createCreature('dragon', cx, cy));
      for (let i = 0; i < 20; i++) {
        const x = cx + randomInt(-5, 5), y = cy + randomInt(-5, 5);
        if (isFlammable(tileAt(w, x, y))) { setTile(w, x, y, T.BURNT); w.fire.add(`${x},${y}`); }
      }
      pushEffect(effects, 'dragon', cx, cy, 24);
      break;
    case 'summon_unicorn':
      cs.push(createCreature('unicorn', cx, cy));
      for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) {
        const t = tileAt(w, x, y);
        if (t === T.BURNT || t === T.SAND) setTile(w, x, y, T.GRASS);
      }
      pushEffect(effects, 'unicorn', cx, cy, 22);
      break;
  }
}
