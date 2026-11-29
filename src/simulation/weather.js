import { TERRAIN as T, tileAt, setTile, isFlammable, countNear } from './world.js';
import { chance, randomInt, pickRandom } from '../utils/random.js';
import { safeMove } from './creatures.js';
import { pushEffect, logEvent } from './events.js';
import { destroyStructures } from './civilizations.js';

export const WEATHER_TYPES = ['clear', 'rain', 'storm', 'snow', 'heatwave', 'tornado'];
// weighted so the world is not constantly under disaster
const WEATHER_BAG = ['clear', 'clear', 'clear', 'clear', 'rain', 'rain', 'storm', 'snow', 'heatwave', 'tornado'];
export const createWeather = () => ({ type: 'clear', intensity: 1, ticksLeft: 160, tx: null, ty: null });

const sample = (w, n, fn) => { for (let i = 0; i < n; i++) { const x = randomInt(0, w.width - 1), y = randomInt(0, w.height - 1); fn(x, y, tileAt(w, x, y)); } };

export function updateWeather(w, cs, effects, weather, h, civs = []) {
  weather.ticksLeft--;
  if (weather.ticksLeft <= 0) {
    weather.type = pickRandom(WEATHER_BAG);
    weather.intensity = weather.type === 'clear' ? 1 : randomInt(1, 3);
    weather.ticksLeft = weather.type === 'clear' ? 190 : randomInt(100, 240);
    weather.tx = null;
    logEvent(h, w, `Weather turned ${weather.type}.`, weather.type === 'clear' ? 'good' : 'warn');
  }

  switch (weather.type) {
    case 'rain':
    case 'storm':
      sample(w, 12, (x, y, t) => { if (t === T.BURNT) setTile(w, x, y, T.GRASS); });
      for (const key of [...w.fire]) if (chance(.12)) w.fire.delete(key);        // rain puts fires out
      if (weather.type === 'storm' && chance(.09)) {
        const x = randomInt(0, w.width - 1), y = randomInt(0, w.height - 1);
        pushEffect(effects, 'lightning', x, y, 12);
        if (isFlammable(tileAt(w, x, y))) w.fire.add(`${x},${y}`);
        for (const c of cs) if (Math.hypot(c.x - x, c.y - y) < 2.5) c.hp -= 40;
        destroyStructures(civs, x, y, 1.2, w, h);
      }
      break;
    case 'snow':
      sample(w, 20, (x, y, t) => { if (t === T.WATER && chance(.1)) setTile(w, x, y, T.ICE); });
      for (const c of cs) c.hunger += .04;
      break;
    case 'heatwave':
      sample(w, 12, (x, y, t) => {
        if (t === T.GRASS && chance(.12) && countNear(w, x, y, 1, T.SAND) > 0) setTile(w, x, y, T.SAND);   // deserts creep outward instead of speckling
        if (t === T.ICE) setTile(w, x, y, T.WATER);
      });
      for (const c of cs) c.hunger += .08;
      break;
    case 'tornado': {
      if (weather.tx == null) { weather.tx = randomInt(15, w.width - 15); weather.ty = randomInt(15, w.height - 15); }
      weather.tx = Math.max(8, Math.min(w.width - 8, weather.tx + (Math.random() - .5) * 2.4));
      weather.ty = Math.max(8, Math.min(w.height - 8, weather.ty + (Math.random() - .5) * 2.4));
      let e = effects.find(f => f.type === 'tornado');
      if (!e) e = pushEffect(effects, 'tornado', weather.tx, weather.ty, 12);
      e.x = weather.tx; e.y = weather.ty; e.life = 12; e.maxLife = 12;            // keep it alive while the weather lasts
      for (const c of cs) {
        if (Math.hypot(c.x - weather.tx, c.y - weather.ty) < 7 && chance(.2)) {
          safeMove(c, w, c.x + randomInt(-4, 4), c.y + randomInt(-4, 4));
          c.hp -= 3;
        }
      }
      if (chance(.05)) destroyStructures(civs, weather.tx, weather.ty, 3, w, h);
      sample(w, 30, (x, y, t) => {
        if (t === T.FOREST && Math.hypot(x - weather.tx, y - weather.ty) < 4 && chance(.3)) setTile(w, x, y, T.GRASS);
      });
      break;
    }
  }
}
