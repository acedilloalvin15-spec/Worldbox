import { createWorld,WORLD_WIDTH,WORLD_HEIGHT,TILE_SIZE } from './simulation/world.js';
import { spawnCreature,updateCreatures } from './simulation/creatures.js';
import { applyPower,updateEffects } from './simulation/effects.js';
import { updateWorld } from './simulation/engine.js';
import { createWeather } from './simulation/weather.js';
import { POWERS } from './data/powers.js';
import { renderWorld,renderMinimap } from './ui/canvas.js';
import { renderSidebar,bindSidebar,renderHud,bindHud } from './ui/hud.js';
import { renderInspector,bindInspector,renderHistory } from './ui/panels.js';
import { showStartModal,showHelpModal } from './ui/modals.js';
import { saveGame,loadGame,clearSave,hasSave } from './utils/storage.js';
import { sfx,setMuted } from './utils/audio.js';
let world,creatures,effects,civilizations=[],weather=null,history=[],selectedPower='inspect',brushSize=3,speed=1,paused=false,running=false,lastTime=0,accumulator=0,muted=false,camera={x:0,y:0,zoom:1,selection:null},selectedCreature=null,selectedSettlement=null,panning=false,panStart=null;const TICK=100;
function startNewWorld(){world=createWorld();creatures=[];effects=[];civilizations=[];weather=createWeather();history=[];speed=1;paused=false;selectedPower='inspect';camera={x:0,y:0,zoom:1,selection:null};for(let i=0;i<18;i++)spawnCreature(creatures,world,'human');for(let i=0;i<12;i++)spawnCreature(creatures,world,'elf');for(let i=0;i<9;i++)spawnCreature(creatures,world,'dwarf');for(let i=0;i<24;i++)spawnCreature(creatures,world,'sheep');for(let i=0;i<8;i++)spawnCreature(creatures,world,'wolf');history.push({tick:0,text:'A new world has been created.',tone:'good'});persist();startLoop()}
function continueWorld(){const s=loadGame();if(!s)return startNewWorld();world=s.world;creatures=s.creatures;effects=s.effects||[];civilizations=s.civilizations||[];weather=s.weather||createWeather();history=s.history||[];startLoop()}
const persist=()=>saveGame({world,creatures,effects,civilizations,weather,history});
function startLoop(){app.innerHTML=`<div class="topbar"><h1>Godbox</h1><div id="hud"></div></div><div class="layout"><aside id="sidebar"></aside><div class="center"><canvas id="world" class="world"></canvas><div class="controls" id="controls"></div><canvas id="minimap" class="minimap" width="190" height="130"></canvas></div><aside id="rightbar"></aside></div>`;refreshSidebar();refreshHud();refreshPanels();const canvas=document.querySelector('#world');canvas.width=canvas.clientWidth;canvas.height=canvas.clientHeight;canvas.addEventListener('pointerdown',onDown);canvas.addEventListener('pointermove',onMove);window.addEventListener('pointerup',()=>panning=false);canvas.addEventListener('wheel',onWheel,{passive:false});canvas.addEventListener('contextmenu',e=>e.preventDefault());window.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();panning=true}});window.addEventListener('keyup',e=>{if(e.code==='Space')panning=false});running=true;lastTime=performance.now();requestAnimationFrame(loop)}
const refreshSidebar=()=>{renderSidebar(POWERS,selectedPower,brushSize);bindSidebar({onSelect:setPower,onBrush:setBrush,onNewWorld:onNewWorld,onHelp:showHelpModal})};
const refreshHud=()=>{renderHud(world,creatures,speed,paused,civilizations,weather,muted);bindHud({onSpeed:setSpeed,onPause:togglePause,onMute:toggleMute,onSave:persist,onReset:onNewWorld})};
const refreshPanels=()=>{document.querySelector('#rightbar').innerHTML=renderInspector({selectedCreature,selectedSettlement})+renderHistory(history);bindInspector(onPriority)};
function setPower(id){selectedPower=id;selectedCreature=null;selectedSettlement=null;camera.selection=null;refreshSidebar();refreshPanels();sfx.select()}
function setBrush(size){brushSize=size;refreshSidebar()}
function setSpeed(v){speed=v;paused=false;refreshHud();sfx.select()}
function togglePause(){paused=!paused;refreshHud()}
function toggleMute(){muted=!muted;setMuted(muted);refreshHud()}
function onNewWorld(){if(confirm('Create a new world? Current progress will be replaced.')){clearSave();startNewWorld()}}
function onPriority(priority){if(selectedSettlement){selectedSettlement.priority=priority;history.push({tick:world.tick,text:`${selectedSettlement.name} will focus on ${priority}.`,tone:'warn'});refreshPanels();sfx.select()}}
function screenToWorld(e){const r=e.currentTarget.getBoundingClientRect();return{x:(e.clientX-r.left)/camera.zoom+camera.x,y:(e.clientY-r.top)/camera.zoom+camera.y}}
function onDown(e){if(panning||e.button===2){panning=true;panStart={x:e.clientX,y:e.clientY,cx:camera.x,cy:camera.y};return}const p=screenToWorld(e),tx=Math.floor(p.x/TILE_SIZE),ty=Math.floor(p.y/TILE_SIZE);if(selectedPower==='inspect'){selectedCreature=creatures.find(c=>Math.hypot(c.x-tx,c.y-ty)<1.5)||null;selectedSettlement=civilizations.find(s=>Math.hypot(s.x-tx,s.y-ty)<2.5)||null;camera.selection=selectedCreature||selectedSettlement?{x:selectedCreature?.x??selectedSettlement.x,y:selectedCreature?.y??selectedSettlement.y}:null;refreshPanels();sfx.select();return}applyPower(world,creatures,effects,selectedPower,tx,ty,brushSize,civilizations,weather,history);if(['lightning','meteor','earthquake','fireball'].includes(selectedPower))sfx.disaster();else if(['heal','bless','curse','freeze','teleport','summon_dragon','summon_unicorn'].includes(selectedPower))sfx.magic();else sfx.spawn();persist()}
function onMove(e){if(panning&&panStart){camera.x=Math.max(0,Math.min(WORLD_WIDTH-10,panStart.cx-(e.clientX-panStart.x)/camera.zoom));camera.y=Math.max(0,Math.min(WORLD_HEIGHT-10,panStart.cy-(e.clientY-panStart.y)/camera.zoom))}}
function onWheel(e){e.preventDefault();const before=screenToWorld(e);camera.zoom=Math.max(.5,Math.min(4,camera.zoom*(e.deltaY<0?1.12:.89)));const after=screenToWorld(e);camera.x=Math.max(0,Math.min(WORLD_WIDTH-10,camera.x+before.x-after.x));camera.y=Math.max(0,Math.min(WORLD_HEIGHT-10,camera.y+before.y-after.y))}
function loop(time){if(!running)return;const delta=time-lastTime;lastTime=time;if(!paused){accumulator+=delta*speed;while(accumulator>=TICK){updateWorld(world,creatures,effects);updateCreatures(world,creatures);updateEffects(world,creatures,effects,civilizations,weather,history);accumulator-=TICK}}renderWorld(document.querySelector('#world'),world,creatures,effects,civilizations,camera,time);renderMinimap(document.querySelector('#minimap'),world,civilizations,camera);refreshHud();requestAnimationFrame(loop)}
function boot(){app.innerHTML='';showStartModal({hasSave:hasSave(),onNew:startNewWorld,onContinue:continueWorld,onHelp:showHelpModal})}
boot();