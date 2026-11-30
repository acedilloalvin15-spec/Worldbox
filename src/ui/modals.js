import { portrait } from './sprites.js';

export function showStartModal({ hasSave, onNew, onContinue, onHelp }) {
  const cast = ['human', 'elf', 'dwarf', 'orc', 'goblin', 'sheep', 'wolf', 'dragon', 'phoenix', 'hydra', 'lich'].map(t => `<img src="${portrait(t)}" alt="${t}">`).join('');
  document.querySelector('#app').innerHTML = `<div class="modal"><div class="modal-card start-card"><div class="start-brand"><span class="logo">W</span><div><b>WORLDFORGE</b><small>A GODLY SANDBOX</small></div></div><h1>Create a world</h1><div class="seed-preview"><div class="seed-map"><span class="seed-island"></span></div></div>
    <p class="start-copy">Shape the land, raise civilizations, and fill the world with life.</p>
    <button class="btn world-create" id="new">Save &amp; create world <span>›</span></button>${hasSave ? '<button class="btn secondary" id="continue">Continue world</button>' : ''}<button class="btn secondary" id="help">How to play</button></div></div>`;
  document.querySelector('#new').onclick = () => { if (hasSave && !confirm('Start a new world? Your saved world will be replaced.')) return; onNew(); };
  const c = document.querySelector('#continue'); if (c) c.onclick = onContinue;
  document.querySelector('#help').onclick = onHelp;
}

// Opens on top of whatever is showing (the old version deleted the start menu underneath).
export function showHelpModal() {
  if (document.querySelector('#helpModal')) return;
  const close = () => { document.querySelector('#helpModal')?.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="helpModal" style="z-index:50"><div class="modal-card"><h1>Controls</h1>
    <p><b>Painting:</b> pick a power on the left. Brush powers (terrain, food, fire, heal, bless, curse, freeze) paint while you hold and drag.<br><br>
    <b>Camera:</b> right-drag, middle-drag, or hold Space and drag to pan. WASD or arrows also pan. Scroll to zoom. Click the minimap to jump.<br><br>
    <b>Kingdoms:</b> every settlement is a kingdom with its own banner colour. Its land is tinted and outlined on the map; roofs and flags use the same colour. Press B or use the Borders button to hide the political map. Neighbours may swear alliances (dotted lines), allies join each other's wars, a beaten kingdom can be conquered into its enemy's realm, and subjects sometimes rebel. Orcs start fights more often.<br><br><b>Keys:</b> P pauses, 1 to 4 set speed, [ and ] change brush size, M mutes, B toggles borders, Esc returns to Inspect.<br><br>
    <b>Food:</b> berries, fish (eaten from the shore), forests and sheep feed the intelligent races.<br><br>
    <b>Creature AI:</b> open the Life category to spawn species. Creatures respond to hunger, energy, safety, social needs, relationships, time and weather. Inspect one to see its life stage, abilities, group territory or boss/legendary status. Use Fantasy tools for boss encounters or call a legendary where its environment allows.<br><br>
    <b>Military:</b> food and wood make weapons; stone makes armor and towers. Strong neighbours may go to war.<br><br>
    <b>Night:</b> the world darkens at night; campfires and flames keep glowing.</p>
    <button class="btn" id="closeHelp">Close</button></div></div>`);
  document.querySelector('#closeHelp').onclick = close;
  document.querySelector('#helpModal').onclick = e => { if (e.target.id === 'helpModal') close(); };
  document.addEventListener('keydown', onKey);
}

let toastTimer = 0;
export function showToast(text) {
  let t = document.querySelector('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = text; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800);
}
