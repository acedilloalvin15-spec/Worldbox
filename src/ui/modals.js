import { portrait } from './sprites.js';

export function showStartModal({ hasSave, onNew, onContinue, onHelp }) {
  const cast = ['human', 'elf', 'dwarf', 'orc', 'sheep', 'wolf', 'fox', 'bear', 'turtle', 'unicorn', 'dragon'].map(t => `<img src="${portrait(t)}" alt="${t}">`).join('');
  document.querySelector('#app').innerHTML = `<div class="launch-screen"><div class="launch-stars"></div><div class="launch-card">
    <div class="launch-brand"><span class="launch-orb">✦</span><div><h1>WORLDFORGE</h1><small>CREATE · SHAPE · RULE</small></div></div>
    <div class="launch-map"><img src="/assets/world-preview.png" alt="Pixel-art fantasy world preview"><div class="map-caption"><span>✦</span> YOUR WORLD AWAITS <span>✦</span></div></div>
    <div class="launch-cast">${cast}</div>
    <p class="launch-copy">Create a living world. Raise civilizations, discover creatures, shape the land, and unleash the powers of a god.</p>
    <div class="launch-actions"><button class="launch-primary" id="new">＋ &nbsp; CREATE A WORLD</button>${hasSave ? '<button class="launch-secondary" id="continue">▶ &nbsp; CONTINUE WORLD</button>' : ''}<button class="launch-secondary" id="help">? &nbsp; HOW TO PLAY</button></div>
    <div class="launch-foot"><span>PIXEL SANDBOX SIMULATOR</span><span>v1.0 · OFFLINE WORLD</span></div>
  </div></div>`;
  document.querySelector('#new').onclick = () => { if (hasSave && !confirm('Start a new world? Your saved world will be replaced.')) return; onNew(); };
  const c = document.querySelector('#continue'); if (c) c.onclick = onContinue;
  document.querySelector('#help').onclick = onHelp;
}

export function showHelpModal() {
  if (document.querySelector('#helpModal')) return;
  const close = () => { document.querySelector('#helpModal')?.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="helpModal" style="z-index:50"><div class="modal-card"><h1>How to play</h1>
    <p><b>Shape the world:</b> choose a category in the bottom dock, select a tool, then tap or drag on the map. Use the brush slider to change the area affected.<br><br>
    <b>Explore:</b> drag with one finger or right mouse button to move around. Pinch or scroll to zoom. Tap the minimap to jump to another region.<br><br>
    <b>Simulation:</b> use the speed buttons to slow down or accelerate time. Pause whenever you want to build or inspect your world.<br><br>
    <b>Inspect:</b> select the inspection tool and tap a creature or settlement to view its details. Save your world before leaving.</p>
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

// Historical references used to frame the simulation. The game is an abstraction,
// not a claim that every society followed one universal development ladder.
export function showReferencesModal() {
  if (document.querySelector('#referencesModal')) return;
  const close = () => { document.querySelector('#referencesModal')?.remove(); document.removeEventListener('keydown', onKey); };
  const onKey = e => { if (e.key === 'Escape') close(); };
  document.body.insertAdjacentHTML('beforeend', `<div class="modal" id="referencesModal" style="z-index:60"><div class="modal-card" style="max-height:82vh;overflow:auto"><div class="setup-head"><div><small>WORLDFORGE · RESEARCH NOTES</small><h1>References & historical context</h1></div><button class="icon-close" id="closeReferencesTop" aria-label="Close">×</button></div>
    <p><b>Important:</b> WorldForge uses simplified game stages. Real societies did not all develop in the same order, at the same speed, or with the same institutions. A camp → settlement → town → city → kingdom sequence is a gameplay model, not a universal historical rule.</p>
    <h3>Sources informing the world model</h3>
    <ol>
      <li><b>Encyclopaedia Britannica — Neolithic Revolution.</b><br><span>Background on the spread of agriculture and the shift toward more settled communities.</span><br><a href="https://www.britannica.com/event/Neolithic-Revolution" target="_blank" rel="noopener noreferrer">Read source ↗</a></li>
      <li><b>The Metropolitan Museum of Art — The Rise of Cities.</b><br><span>Overview of early urbanism, especially the emergence of cities in ancient Mesopotamia.</span><br><a href="https://www.metmuseum.org/toah/hd/urbn/hd_urbn.htm" target="_blank" rel="noopener noreferrer">Read source ↗</a></li>
      <li><b>Encyclopaedia Britannica — Medieval cities.</b><br><span>Reference context for the varied roles of trade, craft production, walls, and civic institutions in medieval European towns.</span><br><a href="https://www.britannica.com/topic/city/Medieval-cities" target="_blank" rel="noopener noreferrer">Read source ↗</a></li>
    </ol>
    <h3>How these references are used</h3>
    <ul><li>Food production and storage support larger, more settled populations.</li><li>Buildings represent infrastructure, not a guarantee of historical advancement by themselves.</li><li>Markets, defenses, political authority, and technology are separate systems in the simulation.</li><li>Race-specific rulers, fantasy species, automatic stage thresholds, and fixed resource costs are fictional game mechanics.</li></ul>
    <p><small>These sources are further reading and historical context. They do not validate the game's exact numeric thresholds, which are balancing values created for gameplay.</small></p>
    <button class="btn" id="closeReferences">Close</button></div></div>`);
  document.querySelector('#closeReferences').onclick = close;
  document.querySelector('#closeReferencesTop').onclick = close;
  document.querySelector('#referencesModal').onclick = e => { if (e.target.id === 'referencesModal') close(); };
  document.addEventListener('keydown', onKey);
}
