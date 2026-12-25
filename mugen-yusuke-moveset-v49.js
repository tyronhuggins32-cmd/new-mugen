/* V49 arcade moveset: fictional sprite states and reference-led presentation.
   Existing normal-combo statistics and 5000 HP remain intact. */
(function(root){
 "use strict";
 const ids=["sweep","rushPunch","rushKick","counter","airHeavy","airSlam","airGun","pursuit","awaken","super","body","upper"];
 const url="characters/yusuke/yusuke_moveset_v49_96slots.png";
 let atlas=null;const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v));
 const paletteCache=new WeakMap();
 const ready=typeof root.Image==="function"?new Promise(resolve=>{
  const im=new root.Image(); im.onload=()=>{atlas=im.naturalWidth===2560&&im.naturalHeight===3072?im:null;resolve(Boolean(atlas));}; im.onerror=()=>resolve(false);im.src=url;
 }):Promise.resolve(false);
 function extend(original){
  const v=(name,patch={})=>Object.freeze({...original[name],...patch});
  return Object.freeze({...original,
   sweep:v("body",{duration:.49,activeStart:.20,activeEnd:.31,heavyImpact:true,launchVelocity:0}),
   rushPunch:v("cross",{duration:.43,activeStart:.19,activeEnd:.29}),
   rushKick:v("powerKick",{duration:.56,activeStart:.27,activeEnd:.37}),
   counter:v("cross",{duration:.44,activeStart:.20,activeEnd:.31}),
   airHeavy:v("airFinisher",{duration:.38}),
   airSlam:v("airFinisher",{duration:.66,activeStart:.27,activeEnd:.50}),
   airGun:v("gun"),
   awaken:Object.freeze({duration:1,activeStart:2,activeEnd:2,cost:100,damage:0,range:0,height:0,animation:"idle"})
  });
 }
 function move(f,input){
  if(input.gunPressed&&!f.grounded)return "airGun";
  if(input.heavyPressed&&!f.grounded)return input.crouch?"airSlam":"airHeavy";
  if(input.lightPressed&&f.grounded&&f._counter49>0)return "counter";
  if(input.lightPressed&&f.grounded&&input.crouch)return "sweep";
  if(f.grounded&&(f.dashTimer>0||input.dashPressed||f.state==="run")){
   if(input.lightPressed)return "rushPunch";
   if(input.heavyPressed)return "rushKick";
  }
  return null;
 }
 function pose(f,clip,p){
  if(!atlas||f.cpu)return null;
  if(["body","upper"].includes(clip)&&!f.grounded)return null;
  const row=ids.indexOf(clip);if(row<0)return null;
  const i=Math.min(7,Math.floor(clamp(p)*8));
  return {image:atlas,frame:{x:i*320,y:row*256,w:320,h:256,ax:160,key:row*8+i},index:i,clip,scale:.90,source:"moveset-v49",part:"moveset-v49",progress:p,frameCount:8};
 }
 function demonCel(im,frame){
  if(!root.document?.createElement)return null;
  let map=paletteCache.get(im);if(!map){map=new Map();paletteCache.set(im,map);}
  const key=[frame.x,frame.y,frame.w,frame.h].join(":");
  if(map.has(key))return map.get(key);
  try{
   const c=root.document.createElement("canvas");c.width=frame.w;c.height=frame.h;
   const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(im,frame.x,frame.y,frame.w,frame.h,0,0,frame.w,frame.h);
   const q=ctx.getImageData(0,0,frame.w,frame.h),d=q.data;
   for(let y=0;y<frame.h*.45;y++)for(let x=0;x<frame.w;x++){
    const k=(y*frame.w+x)*4,r=d[k],g=d[k+1],b=d[k+2];
    // Only the original teal hair highlights become silver-violet.
    if(d[k+3]>150&&g>r*1.45&&b>r*1.22&&g>30&&b>30&&g<170&&b<145){
     const v=Math.min(232,Math.round(52+g*1.02));d[k]=v;d[k+1]=Math.max(0,v-9);d[k+2]=Math.min(255,v+23);
    }
   }
   ctx.putImageData(q,0,0);map.set(key,c);return c;
  }catch(_){return null;}
 }
 function prime(){return ready.then(ok=>{if(ok){const clean=root.MugenYusukeArtV29?.prepare(atlas,"moveset-v49")||atlas;root.MugenYusukePaletteV30?.prepare(clean);}return ok;});}
 function evade(f){
  if(!f||f.cpu||f.dashTimer<=0||f.state!=="dash"||f.dashElapsed>.13)return false;
  f._counter49=.70;f._dodgeFlash49=.25;return true;
 }
 function tick(f,dt){
  for(const k of ["_counter49","_dodgeFlash49","_mazoku49","_pursuit49"])f[k]=Math.max(0,(f[k]||0)-dt);
 }
 function drawAura(g,ctx,time){
  const f=g.player;if(!f||(!f._mazoku49&&f.currentAttack?.()!=="awaken"&&!f._dodgeFlash49&&!f._counter49))return;
  ctx.save();const x=f.x,y=f.y-99,t=(Number(time)||0)*.001;
  if(f._mazoku49||f.currentAttack?.()==="awaken"){
   const p=f.currentAttack?.()==="awaken"?clamp(f.stateTime):1;
   const glow=ctx.createRadialGradient(x,y,15,x,y,144);
   glow.addColorStop(0,"rgba(255,220,255,.26)");glow.addColorStop(.56,"rgba(196,78,255,.40)");glow.addColorStop(1,"rgba(122,32,255,0)");
   ctx.globalAlpha=p;ctx.fillStyle=glow;ctx.fillRect(x-150,y-150,300,300);
   ctx.strokeStyle="#e4acf9";ctx.lineWidth=2;
   for(let i=0;i<10;i++){const a=t*4+i*2.399,dx=Math.sin(a)*90,dy=((t*94+i*33)%218);ctx.beginPath();ctx.moveTo(x+dx,y+110-dy);ctx.lineTo(x+dx+7*Math.cos(a),y+80-dy);ctx.lineTo(x+dx-2,y+57-dy);ctx.stroke();}
  }
  if(f._dodgeFlash49){ctx.globalAlpha=clamp(f._dodgeFlash49*4);ctx.strokeStyle="#b5fcff";ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,80,108,0,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
 }
 function notice(g,ctx){const f=g.player;let label=f?._mazoku49>0?"MAZOKU · "+Math.ceil(f._mazoku49)+"s":f?._counter49>0?"PERFECT DODGE":null;if(!label)return;ctx.save();ctx.font="900 18px system-ui";ctx.textAlign="center";ctx.strokeStyle="#172032";ctx.lineWidth=5;ctx.strokeText(label,f.x,f.y-235);ctx.fillStyle=f._mazoku49?"#e8b5ff":"#b9fcff";ctx.fillText(label,f.x,f.y-235);ctx.restore();}
 root.MugenMoves49=Object.freeze({ids,ready,prime,demonCel,extend,move,pose,evade,tick,drawAura,notice});
})(typeof window==="undefined"?globalThis:window);
