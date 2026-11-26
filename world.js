import { randomInt,chance } from '../utils/random.js';
export const WORLD_WIDTH=160,WORLD_HEIGHT=110,TILE_SIZE=14;
export const TERRAIN={DEEP_WATER:0,WATER:1,SAND:2,GRASS:3,FOREST:4,MOUNTAIN:5,BURNT:6,BERRY:7,FISH:8};
const COLORS={0:'#0f3556',1:'#1f6f91',2:'#d8c08a',3:'#4b8b41',4:'#256b31',5:'#6b6b6b',6:'#38251c',7:'#7a4f9e',8:'#59d0ff'};
export function createWorld(){const tiles=new Array(WORLD_WIDTH*WORLD_HEIGHT).fill(TERRAIN.DEEP_WATER),cx=WORLD_WIDTH/2,cy=WORLD_HEIGHT/2;for(let y=0;y<WORLD_HEIGHT;y++)for(let x=0;x<WORLD_WIDTH;x++){const d=Math.hypot((x-cx)/(WORLD_WIDTH*.42),(y-cy)/(WORLD_HEIGHT*.42)),n=Math.sin(x*.18)*Math.cos(y*.15)*.18+Math.sin((x+y)*.09)*.1,v=d+n;let t=TERRAIN.DEEP_WATER;if(v<.82)t=TERRAIN.WATER;if(v<.68)t=TERRAIN.SAND;if(v<.58)t=TERRAIN.GRASS;if(v<.42)t=chance(.28)?TERRAIN.FOREST:TERRAIN.GRASS;if(v<.22)t=TERRAIN.MOUNTAIN;tiles[y*WORLD_WIDTH+x]=t}for(let i=0;i<240;i++){const x=randomInt(0,WORLD_WIDTH-1),y=randomInt(0,WORLD_HEIGHT-1);if(tiles[y*WORLD_WIDTH+x]===TERRAIN.GRASS)tiles[y*WORLD_WIDTH+x]=TERRAIN.BERRY}for(let i=0;i<160;i++){const x=randomInt(0,WORLD_WIDTH-1),y=randomInt(0,WORLD_HEIGHT-1);if(tiles[y*WORLD_WIDTH+x]===TERRAIN.WATER)tiles[y*WORLD_WIDTH+x]=TERRAIN.FISH}return{width:WORLD_WIDTH,height:WORLD_HEIGHT,tiles,fire:new Set(),tick:0}}
export const tileAt=(w,x,y)=>x<0||y<0||x>=w.width||y>=w.height?TERRAIN.DEEP_WATER:w.tiles[y*w.width+x];
export const setTile=(w,x,y,t)=>{if(x>=0&&y>=0&&x<w.width&&y<w.height)w.tiles[y*w.width+x]=t};
export const isLand=t=>t!==TERRAIN.DEEP_WATER&&t!==TERRAIN.WATER&&t!==TERRAIN.FISH;
export const isWalkable=t=>t===TERRAIN.GRASS||t===TERRAIN.FOREST||t===TERRAIN.SAND||t===TERRAIN.BURNT||t===TERRAIN.BERRY;
export const colorFor=t=>COLORS[t];
export function randomLandTile(w){for(let i=0;i<600;i++){const x=randomInt(0,w.width-1),y=randomInt(0,w.height-1);if(isWalkable(tileAt(w,x,y)))return{x,y}}return{x:w.width>>1,y:w.height>>1}}