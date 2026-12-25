/* V51: one reference-locked visual library for Yusuke.
   New atlas pixels are offline derived from the supplied screenshot and
   existing illustrated poses. Collision, controls and attack timing stay
   with the engine. The original atlases remain a recovery fallback. */
(function(root){
"use strict";
let manifest=null,images=[],available=false;
const stats={hits:0,misses:0,missKeys:new Set()};
function key(s,f){
 const b=s?.frame;if(!b)return "";
 const part=s.source==="reaction-v37"?(s.clip==="recovery"?(f?.hitReaction==="knockdown"?"knockdown":"stagger"):s.clip):s.part;
 return [s.source,part,b.x,b.y,b.w,b.h].join("|");
}
const ready=typeof root.Image==="function"&&typeof root.fetch==="function"?root.fetch("characters/yusuke/identity-v51.json?v=51")
 .then(r=>{if(!r.ok)throw Error("identity metadata");return r.json();})
 .then(async m=>{
   const pages=await Promise.all(Array.from({length:m.pages},(_,i)=>new Promise(resolve=>{
    const im=new root.Image();im.onload=()=>resolve(im.naturalWidth===2048&&im.naturalHeight===2048?im:null);im.onerror=()=>resolve(null);im.src="characters/yusuke/yusuke-identity-v51-"+i+".png";
   })));
   if(pages.some(p=>!p))return false;manifest=m;images=pages;available=true;return true;
 }).catch(()=>false):Promise.resolve(false);
function lock(s,f){
 if(!available||!s||f?.cpu||s.source?.startsWith("user-combat-v46-"))return null;
 const k=key(s,f);let m=manifest.poses[k];
 // Older fallback source keys are mapped by original frame key; recovery
 // and palette prep should never silently bring a different art style back.
 if(!m&&s.source==="reaction-v37"&&s.clip==="recovery")m=manifest.poses[[s.source,"recovery",s.frame.x,s.frame.y,s.frame.w,s.frame.h].join("|")];
 if(!m){stats.misses++;if(stats.missKeys.size<80)stats.missKeys.add(k);return null;}
 stats.hits++;
 const [page,x,y,w,h]=m.rect,frame={x,y,w,h,ax:m.ax,key:k};
 return {image:images[page],frame,scale:.90,tip:m.tip,neutral:m.neutral,key:k};
}
root.MugenIdentity51=Object.freeze({ready,lock,key,stats:()=>({ready:available,frames:manifest?.count||0,unique:manifest?.unique||0,pages:images.length,hits:stats.hits,misses:stats.misses,missKeys:[...stats.missKeys]})});
})(typeof window==="undefined"?globalThis:window);
