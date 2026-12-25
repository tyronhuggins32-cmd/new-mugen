/* Yusuke V50: reference-led movement cels and responsive visual transitions.
   Controls, collision and the established combat animation priorities remain authoritative. */
(function(root){
"use strict";
const META={"idle":{"sheet":"locomotion","start":0,"count":24,"feet":[4,5,4,5,5,5,4,5,4,5,4,5,5,5,5,5,5,5,5,5,5,5,5,5]},"forward":{"sheet":"locomotion","start":24,"count":36,"feet":[6,4,7,6,8,18,9,12,9,12,9,5,8,10,7,9,7,6,7,10,8,11,9,12,9,23,10,11,9,10,8,10,6,9,8,9]},"retreat":{"sheet":"locomotion","start":60,"count":18,"feet":[12,12,11,12,13,13,12,13,13,12,13,13,12,8,18,12,16,4]},"sprint":{"sheet":"locomotion","start":78,"count":24,"feet":[12,13,12,14,13,16,17,14,14,16,16,17,18,19,20,15,12,13,13,13,12,14,15,20]},"crouch":{"sheet":"locomotion","start":102,"count":9,"feet":[12,12,12,1,12,12,12,12,12]},"crouchWalk":{"sheet":"locomotion","start":111,"count":15,"feet":[12,15,15,12,14,14,12,15,14,12,12,15,12,13,14]},"turn":{"sheet":"transitions","start":0,"count":11,"feet":[12,12,12,13,12,13,12,12,12,13,12]},"startWalk":{"sheet":"transitions","start":11,"count":7,"feet":[4,0,6,4,7,6,8]},"startRun":{"sheet":"transitions","start":18,"count":7,"feet":[4,0,12,12,13,17,14]},"stopWalk":{"sheet":"transitions","start":25,"count":7,"feet":[8,10,6,9,8,8,4]},"stopRun":{"sheet":"transitions","start":32,"count":7,"feet":[12,13,12,13,6,9,4]},"jumpRise":{"sheet":"transitions","start":39,"count":11,"feet":[14,25,14,14,14,6,14,14,15,33,14]},"jumpFall":{"sheet":"transitions","start":50,"count":9,"feet":[14,26,14,14,14,9,15,11,15]},"landing":{"sheet":"transitions","start":59,"count":7,"feet":[15,15,14,14,14,14,14]},"backdash":{"sheet":"transitions","start":66,"count":15,"feet":[6,1,2,20,2,20,2,40,11,14,11,13,11,12,11]}};
const atlas={}, DURATION={startWalk:.13,startRun:.13,stopWalk:.13,stopRun:.15,turn:.16,landing:.17};
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const load=sheet=>typeof root.Image==="function"?new Promise(resolve=>{
 const im=new root.Image();im.onload=()=>{if(im.naturalWidth===3072){atlas[sheet]=im;resolve(true);}else resolve(false);};
 im.onerror=()=>resolve(false);im.src="characters/yusuke/yusuke-motion-"+sheet+"-v50.png";
}):Promise.resolve(false);
const ready=Promise.all([load("locomotion"),load("transitions")]);
function start(f,from,to){
 if(f.cpu)return;
 if(f._motion50Clip==="turn"&&f._motion50Time<DURATION.turn&&["walk","run","idle"].includes(to))return;
 let clip=null;
 if(from==="idle"&&(to==="walk"||to==="run"))clip=to==="run"?"startRun":"startWalk";
 else if((from==="walk"||from==="run")&&to==="idle")clip=from==="run"?"stopRun":"stopWalk";
 else if(from==="walk"&&to==="run")clip="startRun";
 else if(from==="run"&&to==="walk")clip="startWalk";
 else if(from==="jump"&&to==="idle")clip="landing";
 f._motion50Clip=clip;f._motion50Time=0;
 if(clip==="startWalk")f.gaitPhase=0;else if(clip==="startRun")f.gaitPhase=0;
}
function turn(f,oldFace){
 if(f.cpu)return;
 f._motion50Clip="turn";f._motion50Time=0;f._motion50Facing=oldFace;
}
function tick(f,dt){if(!f._motion50Clip)return;f._motion50Time+=dt;
 if(f._motion50Time>=DURATION[f._motion50Clip]){f._motion50Clip=null;f._motion50Time=0;}}
function velocity(current,desired,dt){
 if(!desired)return current;
 // Only ordinary movement uses this short acceleration ramp; dash and
 // jump remain on their original physics and attack input paths.
 const rate=(Math.sign(current)!==Math.sign(desired)&&Math.abs(current)>1)?9800:6400;
 return current+clamp(desired-current,-rate*dt,rate*dt);
}
function pose(f,clip,t){
 if(f.cpu||!atlas.locomotion||!atlas.transitions)return null;
 if(!META[clip])return null;
 // A jump, attack, guard or dash is never delayed by a locomotion transition.
 let use=clip,progress=0,face=f.facing;
 const trans=f._motion50Clip;
 const walking=["idle","forward","sprint","retreat","turn","landing"].includes(clip);
 if(walking&&trans&&DURATION[trans]&&f._motion50Time<DURATION[trans]){
  use=trans;progress=clamp(f._motion50Time/DURATION[trans]);
  if(trans==="turn")face=f._motion50Facing||-f.facing;
 }else if(clip==="turn"){
  progress=1;face=-f.facing;
 }else if(["forward","retreat","sprint","crouchWalk"].includes(clip)){
  progress=((f.gaitPhase||0)%1+1)%1;
 }else if(clip==="idle")progress=(t*.85)%1;
 else if(clip==="crouch")progress=clamp(t/.19);
 else if(clip==="jumpRise")progress=clamp(1-Math.max(0,-f.vy)/Math.max(1,f._jumpSpeed50||900));
 else if(clip==="jumpFall")progress=clamp(Math.max(0,f.vy)/900);
 else if(clip==="landing")progress=clamp(t/.17);
 else if(clip==="backdash")progress=clamp((f.dashElapsed||0)/Math.max(.08,f.dashDuration||.26));
 const m=META[use];if(!m)return null;
 const step=Math.min(m.count-1,Math.floor(progress*m.count)),index=m.start+step;
 const frame={x:index%12*256,y:Math.floor(index/12)*256,w:256,h:256,ax:128,key:index};
 return {image:atlas[m.sheet],frame,index:step,clip:use,scale:.90,renderFacing:face,footOffset:m.feet[step]*.90,source:"movement-v50",part:use,progress,frameCount:m.count};
}
root.MugenMotion50=Object.freeze({ready,meta:META,start,turn,tick,velocity,pose});
})(typeof window==="undefined"?globalThis:window);
