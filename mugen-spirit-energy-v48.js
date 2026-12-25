/* Original anime-inspired supernatural illumination, composited over the
 * existing fictional arcade game. The new charge is visual; existing
 * damage, costs, contact geometry, projectile life and hit-stop are unchanged.
 */
(function(root){
 "use strict";
 const base=root.MugenVfxV8,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),states=new WeakMap();
 const image=typeof root.Image==="function"?new root.Image():null;let loaded=false;
 if(image){image.decoding="async";image.onload=()=>{loaded=image.naturalWidth===2048&&image.naturalHeight===1536;};image.src="characters/yusuke/spirit-illumination-v48.png";}
 function state(g){let s=states.get(g);if(!s){s={fx:[],clock:0,shots:0};states.set(g,s);}return s;}
 function ready(){return loaded;}
 // Optional hold: the already-existing fantasy spell waits at its visible
 // charge pose until release, with a bounded auto-release. No damage change.
 function chargeStep(q,held,dt,spawnTime){
  if(!held)return {wait:false,heldSeconds:q.heldSeconds||0,charged:(q.heldSeconds||0)>=.60};
  const heldSeconds=clamp((q.heldSeconds||0)+dt,0,1.03);
  return {wait:heldSeconds<1.02&&q.time>=spawnTime,heldSeconds,charged:heldSeconds>=.60};
 }
 function append(g,row,x,y,dir,scale,length,cpu=false){
   if(!g||!Number.isFinite(x)||!Number.isFinite(y))return;
   const s=state(g);s.fx.push({row,x,y,dir:dir<0?-1:1,age:0,length,scale,cpu});if(s.fx.length>12)s.fx.splice(0,s.fx.length-12);
 }
 function paint(ctx,row,frame,x,y,d,w,h,alpha=1,cpu=false){
   if(!loaded||!ctx?.drawImage)return false;
   ctx.save();ctx.globalAlpha=clamp(alpha);ctx.translate(x,y);if(d<0)ctx.scale(-1,1);
   ctx.imageSmoothingEnabled=true;
   if(cpu&&"filter" in ctx)ctx.filter="hue-rotate(110deg)";
   ctx.drawImage(image,clamp(Math.floor(frame),0,7)*256,row*256,256,256,-w/2,-h/2,w,h);
   ctx.restore();return true;
 }
 function reset(g){states.delete(g);base?.reset?.(g);}
 function onHit(g,a,d,attack,blocked,x,y){
   // The actual projectile impact event paints the energy bloom once.
   if(loaded&&(attack?.kind==="spiritGun"||attack?.kind==="spiritShotgun"))return;
   return base?.onHit(g,a,d,attack,blocked,x,y);
 }
 function onShot(g,owner,x,y,shotgun=false){
   if(!loaded)return base?.onShot(g,owner,x,y,shotgun);
   append(g,shotgun?4:3,x,y,owner?.facing,shotgun?1.22:owner?._spiritCharged48?1.45:.86,shotgun?.30:.23,!!owner?.cpu);state(g).shots++;
 }
 function onImpact(g,owner,x,y,blocked=false,charged=false,fan=false){
   if(!loaded)return base?.onImpact(g,owner,x,y,blocked);
   append(g,3,x,y,owner?.facing,blocked?.63:charged?1.55:fan?.84:1.05,blocked?.21:charged?.40:.31,!!owner?.cpu);
 }
 function tick(g,dt){
   base?.tick?.(g,dt);if(!loaded||!g||g.paused)return;
   const s=state(g),delta=clamp(dt||0,0,.075);s.clock+=delta;
   for(const q of s.fx)q.age+=delta;s.fx=s.fx.filter(q=>q.age<q.length);
 }
 function magical(f){
   const type=f?.currentAttack?.();
   return ["gun","airGun","shotgun"].includes(type)?type:null;
 }
 function anchor(f,type){
   const a=f._arcadeVisualAnchor47;
   if(a?.clip===type)return a;
   return{x:f.x+(f.facing||1)*(type!=="shotgun"?84:48),y:f.y-(type!=="shotgun"?158:132)};
 }
 function drawBehind(g,ctx,time){
   base?.drawBehind?.(g,ctx,time);if(!loaded)return;
   for(const f of [g.player,g.cpu]){
     const type=magical(f);if(!type||f.projectileSpawned)continue;
     const t=Number(f.stateTime)||0;
     const p=clamp(type!=="shotgun"?Math.max(t/.432,(f._spiritHeld48||0)/1.02):t/.26);
     if(p>.16)paint(ctx,1,Math.floor(state(g).clock*18)%8,f.x,f.y-103,f.facing||1,220+35*p,248+22*p,.49+.42*p,f.cpu);
   }
 }
 function drawWindup(g,ctx,time){
   if(!loaded)return base?.drawWindup(g,ctx,time);
   for(const f of [g?.player,g?.cpu]){
     const type=magical(f);if(!type||f.projectileSpawned)continue;
     const t=Number(f.stateTime)||0,limit=type!=="shotgun"?.432:.26;if(t<.09||t>limit+.02)continue;
     if(type!=="shotgun"&&root.MugenUserCombatV46?.ready("gun"))continue;
     const p=clamp(type!=="shotgun"?Math.max((t-.09)/(limit-.09),(f._spiritHeld48||0)/1.02):t/limit);
     const a=anchor(f,type),sz=type!=="shotgun"?42+87*p+(f._spiritCharged48?30:0):48+79*p;
     paint(ctx,0,Math.floor(state(g).clock*25)%8,a.x,a.y,f.facing||1,sz,sz,.75+.25*p,f.cpu);
   }
 }
 function drawProjectile(ctx,p,x,y){
   if(!loaded)return base?.drawProjectile(ctx,p,x,y);
   if(p.kind!=="spiritGun"&&p.kind!=="spiritShotgun")return false;
   const fan=p.kind==="spiritShotgun",scale=fan?.47:p.spiritVisualCharged48?1.37:1;
   // Offset the painted sphere within its transparent artwork so the white
   // core remains attached to the existing virtual object, not the tail.
   const dir=p.vx<0?-1:1,w=(fan?120:184)*scale;
   return paint(ctx,fan?5:2,Math.floor((p.age||0)*28)%8,x-dir*w*.12,y,dir,w,(fan?90:136)*scale,1,!!p.owner?.cpu);
 }
 function drawFront(g,ctx,time){
   base?.drawFront?.(g,ctx,time);if(!loaded)return;
   for(const q of state(g).fx){
     const frame=clamp(Math.floor(q.age/q.length*8),0,7);
     const width=(q.row===4?260:160)*q.scale,height=(q.row===4?190:160)*q.scale;
     paint(ctx,q.row,frame,q.x+(q.row===4?q.dir*width*.21:0),q.y,q.dir,width,height,1,q.cpu);
   }
 }
 root.MugenSpiritEnergy48=root.MugenVfxV8=Object.freeze({
   ready:()=>loaded||Boolean(base?.ready()),artReady:ready,chargeStep,reset,onHit,onShot,onImpact,tick,drawBehind,drawWindup,drawProjectile,drawFront,
   stats(g){return {...base?.stats(g),spiritCels:loaded?48:0,spiritActive:state(g).fx.length,spiritShots:state(g).shots};}
 });
})(typeof window==="undefined"?globalThis:window);
