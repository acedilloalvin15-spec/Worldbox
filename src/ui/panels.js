import { STATS, TRAITS } from '../simulation/creatures.js';
import { portrait } from './sprites.js';
import { territoryRadius } from '../simulation/territory.js';
import { SPECIES } from '../data/creatures/species.js';
import { SKILL_TREES } from '../data/creatures/abilities.js';

const cap = s => s[0].toUpperCase() + s.slice(1);
const bar = (cls, pct) => `<div class="bar ${cls}"><div style="width:${Math.max(0, Math.min(100, pct))}%"></div></div>`;
const chip = (cls, text) => `<span class="chip ${cls}">${text}</span>`;

export function renderInspector({ selection, civs, world }) {
  if (selection?.kind === 'creature') {
    const c = selection.ref, st = STATS[c.type], species = SPECIES[c.type];
    const traitChips = (c.traits || []).map(t => chip('blue', TRAITS[t] || t)).join('');
    const skillNames = Object.values(SKILL_TREES).flat().filter(skill => c.abilities?.includes(skill.id)).map(skill => skill.name);
    const group = world?.creatureGroups?.find(item => item.id === c.groupId);
    const statusChips = [c.isBoss && chip('orange', `Boss · ${c.bossTier}`), c.legendary && chip('gold', 'Legendary')].filter(Boolean).join('');
    const chips = [c.plague && chip('green', 'Plague'), c.curse && chip('purple', 'Cursed'), c.blessed && chip('gold', 'Blessed'), c.frozen > 0 && chip('blue', 'Frozen'), c.hunger > 70 && chip('orange', 'Starving'), c.weapons > 0 && chip('', `Weapon ${c.weapons}`), c.armor > 0 && chip('', `Armor ${c.armor}`)].filter(Boolean).join('');
    const ageLimit = st.maxAge * (c.blessed ? 1.4 : 1) * ((c.traits || []).includes('wise') ? 1.3 : 1);
    return `<div class="panel"><div class="who"><img class="portrait" src="${portrait(c.type)}" alt=""><div><h3>${c.name || species.label || cap(c.type)}</h3><p>${species.label || cap(c.type)}, attack ${c.attack}, defense ${c.defense}${c.kills ? `, ${c.kills} kill${c.kills > 1 ? 's' : ''}` : ''}</p></div></div>
      <p>Health ${Math.max(0, Math.round(c.hp))} / ${c.maxHp}</p>${bar('hp', c.hp / c.maxHp * 100)}
      <p>Hunger ${Math.round(c.hunger)}%</p>${bar('hunger', c.hunger)}
      <p>Intent ${cap((c.intent || 'wander').replaceAll('_', ' '))} · Energy ${Math.round(c.needs?.energy ?? 100)}%</p>${bar('energy', c.needs?.energy ?? 100)}
      <p>Needs · Safety ${Math.round(c.needs?.safety ?? 0)}% · Social ${Math.round(c.needs?.social ?? 0)}%</p>${bar('safety', c.needs?.safety ?? 0)}
      <p>Age ${Math.round(c.age)} of ${Math.round(ageLimit)} · ${cap(c.stage || 'juvenile')}</p>${bar('age', c.age / ageLimit * 100)}
      <p>Level ${c.level || 1} · ${Math.round(c.experience || 0)} experience</p>
      ${group ? `<p>${cap(group.name)} · ${group.memberIds.length} members · territory radius ${group.radius} · ${c.socialRole || 'member'}</p>` : ''}
      ${skillNames.length ? `<p>Abilities: ${skillNames.join(', ')}</p>` : ''}
      <div class="chips">${statusChips}${traitChips}${chips || (!statusChips && !traitChips ? chip('green', 'Healthy') : '')}</div></div>`;
  }
  if (selection?.kind === 'settlement') {
    const s = selection.ref, count = t => s.structures.filter(b => b.type === t).length;
    const enemies = s.atWarWith.map(id => civs.find(c => c.id === id)?.name).filter(Boolean);
    const friends = (s.allies || []).map(id => civs.find(c => c.id === id)?.name).filter(Boolean);
    const capital = civs.find(c => c.id === s.kingdom), vassals = civs.filter(c => c !== s && c.kingdom === s.id).length;
    const realmLine = capital && capital !== s ? `<p>Part of the realm of ${capital.name}</p>` : vassals ? `<p>Capital of a realm with ${vassals} other settlement${vassals > 1 ? 's' : ''}</p>` : '';
    const prio = p => `<button class="btn secondary ${s.priority === p ? 'on' : ''}" data-priority="${p}">${cap(p)}</button>`;
    return `<div class="panel"><div class="who"><img class="portrait" src="${portrait(s.race)}" alt=""><div><h3 style="color:${s.color}">${s.name}</h3><p>${cap(s.race)} kingdom, ${s.stage}</p></div></div>
      <p>Ruled by ${s.ruler || 'unknown'}</p>
      <p>Population ${s.population}, territory radius ${territoryRadius(s)}</p>
      <p>Food ${Math.round(s.food)}</p>${bar("food", s.food / 3)}
      <p>Wood ${Math.round(s.wood)}</p>${bar("wood", s.wood / 2)}
      <p>Stone ${Math.round(s.stone)}</p>${bar("stone", s.stone / 2)}
      <p>Technology ${s.technology} of 7, military ${s.military}</p>
      <p>Buildings: ${count('shelter')} shelters, ${count('home')} homes, ${count('stone_hall')} halls, ${count('tower')} towers</p>
      ${realmLine}${friends.length ? `<p class="good">Allied with ${friends.join(', ')}</p>` : ''}
      ${enemies.length ? `<p class="bad">At war with ${enemies.join(', ')}</p>` : ''}
      <p>Focus</p><div class="seg">${prio('food')}${prio('balanced')}${prio('military')}</div></div>`;
  }
  return `<div class="panel"><h3>World observer</h3><p>Pick Inspect, then click a creature or settlement to follow its story.</p></div>`;
}

export function renderHistory(history) {
  return `<div class="panel hist"><h3>World history</h3><div class="history">${history.slice(0, 80).map(e => `<div class="${e.tone}"><b>${e.tick}</b> ${e.text}</div>`).join('') || '<div>The world is quiet.</div>'}</div></div>`;
}
