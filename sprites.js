// Godbox — detailed 2D pixel-art sprite system
// Generates animated sprite frames at runtime; no external image files required.

const FRAME_COUNT=4,FRAME_TIME=140;
const sprites={};

function makeCanvas(width,height){const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;return canvas}

function px(ctx,x,y,w,h,color){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}

function drawHumanoid(ctx,frame,config){
 const bob=frame===1?-1:frame===3?1:0;
 const legA=frame===0?2:frame===1?0:frame===2?-2:0;
 const legB=-legA;
 // legs
 px(ctx,5,17,3,7,'#3b2b1c');px(ctx,9,17,3,7,'#3b2b1c');
 px(ctx,5+legA,24,3,2,'#2a1d12');px(ctx,9+legB,24,3,2,'#2a1d12');
 // body
 px(ctx,4,9,9,9,config.cloth);
 px(ctx,4,9,9,3,config.clothDark);
 // arms
 px(ctx,2,10,2,6,config.skin);px(ctx,13,10,2,6,config.skin);
 // head
 px(ctx,5,2,7,7,config.skin);
 px(ctx,6,4,1,1,'#241a12');px(ctx,10,4,1,1,'#241a12');
 px(ctx,5,1,7,2,config.hair);
 if(config.ears){px(ctx,3,3,2,3,config.skin);px(ctx,12,3,2,3,config.skin)}
 if(config.beard){px(ctx,5,7,7,3,config.hair)}
 if(config.armor){ctx.strokeStyle='#cfd8dc';ctx.lineWidth=1;ctx.strokeRect(3.5,8.5,10,10)}
 if(config.weapon){px(ctx,15,5,2,12,'#d4af37');px(ctx,14,16,4,2,'#6b4b22')}
}

function buildHumanoid(type){
 const config={
  human:{skin:'#e0b184',cloth:'#4a6b8a',clothDark:'#38526b',hair:'#4a2f18',ears:false,beard:false,armor:false,weapon:false},
  elf:{skin:'#e8c9a0',cloth:'#2e7d55',clothDark:'#20603f',hair:'#d8c07a',ears:true,beard:false,armor:false,weapon:false},
  dwarf:{skin:'#e0b184',cloth:'#7a4b22',clothDark:'#5d3818',hair:'#7a4b22',ears:false,beard:true,armor:true,weapon:true}
 }[type];
 const canvas=makeCanvas(17*FRAME_COUNT,27),ctx=canvas.getContext('2d');
 for(let frame=0;frame<FRAME_COUNT;frame++){ctx.save();ctx.translate(frame*17,0);drawHumanoid(ctx,frame,config);ctx.restore()}
 return canvas;
}

function buildSheep(){
 const canvas=makeCanvas(20*FRAME_COUNT,18),ctx=canvas.getContext('2d');
 for(let frame=0;frame<FRAME_COUNT;frame++){
  const leg=frame%2===0?1:-1;
  px(ctx,2,4,13,9,'#f4f4f4');px(ctx,3,3,11,2,'#ffffff');
  px(ctx,13,3,5,6,'#e8e0d0');px(ctx,16,5,1,1,'#241a12');
  px(ctx,4,13,2,4+leg,'#3b3b3b');px(ctx,10,13,2,4-leg,'#3b3b3b');
  px(ctx,17,6,2,1,'#3b3b3b');
 }
 return canvas;
}

function buildWolf(){
 const canvas=makeCanvas(24*FRAME_COUNT,17),ctx=canvas.getContext('2d');
 for(let frame=0;frame<FRAME_COUNT;frame++){
  const leg=frame%2===0?1:-1;
  px(ctx,3,6,15,7,'#8d98a5');px(ctx,15,3,6,6,'#8d98a5');
  px(ctx,16,1,2,3,'#5d6873');px(ctx,20,1,2,3,'#5d6873');
  px(ctx,19,5,2,2,'#ffe082');
  px(ctx,1,5,4,3,'#5d6873');
  px(ctx,5,13,2,4+leg,'#5d6873');px(ctx,12,13,2,4-leg,'#5d6873');
 }
 return canvas;
}

function buildDragon(){
 const canvas=makeCanvas(30*FRAME_COUNT,24),ctx=canvas.getContext('2d');
 for(let frame=0;frame<FRAME_COUNT;frame++){
  const flap=frame===0?-3:frame===1?0:frame===2?3:0;
  px(ctx,6,9,16,8,'#c0392b');px(ctx,19,6,7,7,'#c0392b');
  px(ctx,22,8,2,2,'#ffe082');
  px(ctx,2,10,5,4,'#8e2b20');
  ctx.fillStyle='#8e2b20';ctx.beginPath();ctx.moveTo(8,9);ctx.lineTo(0,2+flap);ctx.lineTo(10,12);ctx.fill();
  ctx.beginPath();ctx.moveTo(18,9);ctx.lineTo(26,2+flap);ctx.lineTo(18,12);ctx.fill();
  px(ctx,8,17,2,5,'#8e2b20');px(ctx,16,17,2,5,'#8e2b20');
 }
 return canvas;
}

function buildUnicorn(){
 const canvas=makeCanvas(24*FRAME_COUNT,20),ctx=canvas.getContext('2d');
 for(let frame=0;frame<FRAME_COUNT;frame++){
  const leg=frame%2===0?1:-1;
  px(ctx,3,7,15,7,'#f5c2e7');px(ctx,15,4,6,6,'#f5c2e7');
  px(ctx,17,0,2,5,'#ffd166');
  px(ctx,5,14,2,5+leg,'#e8a8d0');px(ctx,12,14,2,5-leg,'#e8a8d0');
  ctx.strokeStyle='rgba(255,214,102,.55)';ctx.beginPath();ctx.arc(11,9,10,0,Math.PI*2);ctx.stroke();
 }
 return canvas;
}

function initialize(){
 sprites.human=buildHumanoid('human');
 sprites.elf=buildHumanoid('elf');
 sprites.dwarf=buildHumanoid('dwarf');
 sprites.sheep=buildSheep();
 sprites.wolf=buildWolf();
 sprites.dragon=buildDragon();
 sprites.unicorn=buildUnicorn();
}
initialize();

const SIZES={human:[17,27],elf:[17,27],dwarf:[17,27],sheep:[20,18],wolf:[24,17],dragon:[30,24],unicorn:[24,20]};

export function drawCreature(ctx,creature,tile,time){
 const sheet=sprites[creature.type];if(!sheet)return;
 const [width,height]=SIZES[creature.type];
 const moving=creature.anim!==undefined;
 const frame=moving?Math.floor(time/FRAME_TIME+creature.anim)%FRAME_COUNT:0;
 const scale=Math.max(1.4,tile/12);
 const drawWidth=width*scale,drawHeight=height*scale;
 const x=creature.x*tile-drawWidth/2,y=creature.y*tile-drawHeight/2;
 ctx.save();
 if((creature.facing||1)<0){ctx.translate(x+drawWidth,y);ctx.scale(-1,1)}
 else ctx.translate(x,y);
 ctx.imageSmoothingEnabled=false;
 ctx.drawImage(sheet,frame*width,0,width,height,0,0,drawWidth,drawHeight);
 if(creature.plague){ctx.fillStyle='#7dff8a';ctx.fillRect(drawWidth/2-2,-4,4,4)}
 if(creature.blessed){ctx.strokeStyle='rgba(255,230,128,.75)';ctx.lineWidth=1;ctx.strokeRect(0,0,drawWidth,drawHeight)}
 if(creature.hp<creature.maxHp){
  ctx.fillStyle='rgba(0,0,0,.65)';ctx.fillRect(0,-5,drawWidth,3);
  ctx.fillStyle='#ff6b6b';ctx.fillRect(0,-5,drawWidth*Math.max(0,creature.hp/creature.maxHp),3);
 }
 ctx.restore();
}

export function drawStructure(ctx,structure,tile){
 const x=structure.x*tile,y=structure.y*tile,size=structure.type==='stone_hall'?24:structure.type==='home'?18:13;
 ctx.fillStyle=structure.type==='stone_hall'?'#8d8d8d':structure.type==='home'?'#a9713d':'#8a5f33';
 ctx.fillRect(x-size/2,y-size/2,size,size);
 ctx.fillStyle='#5b3a1d';ctx.beginPath();ctx.moveTo(x-size/2-2,y-size/2);ctx.lineTo(x,y-size/2-9);ctx.lineTo(x+size/2+2,y-size/2);ctx.fill();
 ctx.fillStyle='#2f1d10';ctx.fillRect(x-3,y+size/2-8,6,8);
}