/* V47: original discrete arcade effect cels, entirely presentation-only.
 * Preserve the existing V8 API, events and combo-effect unlock policy.
 * No damage, physics, input timing, controller mappings or game rules here.
 */
(function(root){
 "use strict";
 const base=root.MugenVfxV8;
 const cell=192, types=Object.freeze({punch:0,heavy:1,guard:2,spirit:3,travel:4,fan:5,dust:6,charge:7});
 const duration=Object.freeze({punch:.19,heavy:.25,guard:.25,spirit:.28,fan:.24,dust:.36,charge:.18});
 const instances=new WeakMap(),clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const image=typeof root.Image==="function"?new root.Image():null;
 let loaded=false;
 if(image){image.decoding="async";image.onload=()=>{loaded=image.naturalWidth===1536&&image.naturalHeight===1536;};image.src="characters/yusuke/arcade-vfx-v47.png";}
 const holder=game=>{let s=instances.get(game);if(!s){s={fx:[],ground:new WeakMap(),shots:0,clock:0};instances.set(game,s);}return s;};
 function append(game,kind,x,y,opts={}){
   if(!game||!Number.isFinite(x)||!Number.isFinite(y))return;
   const s=holder(game);s.fx.push({kind,x,y,dir:opts.direction<0?-1:1,age:0,length:duration[kind]||.2,scale:opts.scale||1});
   if(s.fx.length>18)s.fx.splice(0,s.fx.length-18);
 }
 function reset(game){instances.delete(game);base?.reset(game);}
 function onHit(game,attacker,defender,attack,blocked,x,y){
   if(!loaded)return base?.onHit(game,attacker,defender,attack,blocked,x,y);
   if(!attacker||(!attack?.referenceHit&&root.MugenComboFX&&!root.MugenComboFX.allows(attacker)))return;
   const kind=blocked?"guard":attack?.projectile?"spirit":attack?.heavyImpact?"heavy":"punch";
   append(game,kind,x,y,{direction:attacker.facing,scale:kind==="heavy"?1.15:1});
 }
 function onShot(game,owner,x,y,shotgun=false){
   if(!loaded)return base?.onShot(game,owner,x,y,shotgun);
   append(game,shotgun?"fan":"spirit",x,y,{direction:owner?.facing,scale:shotgun?1.18:.77});
   holder(game).shots++;
 }
 function onImpact(game,owner,x,y,blocked=false){
   if(!loaded)return base?.onImpact(game,owner,x,y,blocked);
   append(game,blocked?"guard":"spirit",x,y,{direction:owner?.facing,scale:1.1});
 }
 function tick(game,dt){
   if(!loaded)return base?.tick(game,dt);
   if(!game||game.paused)return;
   const s=holder(game),delta=clamp(Number(dt)||0,0,.075);s.clock+=delta;
   for(const q of s.fx)q.age+=delta;
   s.fx=s.fx.filter(q=>q.age<q.length);
   for(const f of [game.player,game.cpu]){
     if(!f)continue;
     const before=s.ground.get(f);
     if(before===false&&f.grounded)append(game,"dust",f.x,f.y+3,{direction:f.facing,scale:1});
     s.ground.set(f,!!f.grounded);
   }
 }
 function paint(ctx,kind,frame,x,y,dir,w,h,alpha=1){
   if(!loaded||!ctx?.drawImage||alpha<=0)return false;
   ctx.save();ctx.globalAlpha=clamp(alpha,0,1);ctx.translate(x,y);if(dir<0)ctx.scale(-1,1);
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(image,clamp(Math.floor(frame),0,7)*cell,types[kind]*cell,cell,cell,-w/2,-h/2,w,h);
   ctx.restore();return true;
 }
 function layer(game,ctx,front){
   if(!loaded)return front?base?.drawFront(game,ctx):base?.drawBehind(game,ctx);
   for(const q of holder(game).fx){
     if(front===(q.kind==="dust"))continue;
     const f=clamp(Math.floor(q.age/q.length*8),0,7),sz=q.scale;
     // Visible starbursts are compact; the transparent atlas does not cover
     // either fighter or introduce a screen flash.
     const w=q.kind==="dust"?148:q.kind==="fan"?220:q.kind==="heavy"?156:138;
     const h=q.kind==="dust"?106:q.kind==="fan"?158:q.kind==="heavy"?156:138;
     paint(ctx,q.kind,f,q.x,q.y,q.dir,w*sz,h*sz);
   }
 }
 function drawProjectile(ctx,projectile,x,y){
   if(!loaded)return base?.drawProjectile(ctx,projectile,x,y);
   if(projectile.kind!=="spiritGun")return false;
   const f=Math.floor((Number(projectile.age)||0)*30)%8;
   return paint(ctx,"travel",f,x,y,projectile.vx<0?-1:1,158,91);
 }
 function drawWindup(game,ctx){
   if(!loaded)return base?.drawWindup(game,ctx);
   for(const f of [game?.player,game?.cpu]){
     const type=f?.currentAttack?.();if(type!=="gun"&&type!=="shotgun")continue;
     if(type==="gun"&&root.MugenUserCombatV46?.ready("gun"))continue;
     const t=Number(f.stateTime)||0,limit=type==="gun"?.432:.26;
     if(t<.10||t>=limit)continue;
     const phase=clamp((t-.10)/(limit-.10),0,1),a=.45+.55*phase;
     const anchor=f._arcadeVisualAnchor47;
     const x=anchor?.clip===type?anchor.x:f.x+(f.facing||1)*(type==="gun"?84:68);
     const y=anchor?.clip===type?anchor.y:f.y-(type==="gun"?158:132);
     paint(ctx,"charge",Math.floor(t*34)%8,x,y,f.facing||1,42+37*phase,42+37*phase,a);
   }
 }
 root.MugenArcadeFx47=root.MugenVfxV8=Object.freeze({
   ready:()=>loaded||Boolean(base?.ready()),reset,onHit,onShot,onImpact,tick,
   drawBehind:(g,c)=>layer(g,c,false),drawFront:(g,c)=>layer(g,c,true),drawProjectile,drawWindup,
   stats(game){return loaded?{active:holder(game).fx.length,shots:holder(game).shots,loaded:true,atlas:"arcade-v47",effectCels:64}:base?.stats(game);},
   frameCount:64,types
 });
})(typeof window==="undefined"?globalThis:window);
