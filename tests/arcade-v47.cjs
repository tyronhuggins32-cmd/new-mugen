"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const file="characters/yusuke/arcade-vfx-v47.png",bytes=fs.readFileSync(file);
assert.equal(bytes.readUInt32BE(16),1536);assert.equal(bytes.readUInt32BE(20),1536);
for(const [f,w,h] of [["yusuke_spirit_gun_v45_20frames.png",1280,1024],["yusuke_air_combo_16frames.png",1024,1024]]){
 const b=fs.readFileSync("characters/yusuke/"+f);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);
}
let img;class Image{constructor(){img=this;}set src(v){this.path=v;} }
let allowed=false;
const w={Image,MugenComboFX:{allows(){return allowed;}}};
vm.runInNewContext(fs.readFileSync("mugen-arcade-fx-v47.js","utf8"),{window:w});
img.naturalWidth=1536;img.naturalHeight=1536;img.onload();
const fx=w.MugenArcadeFx47,hero={facing:1,x:200,y:400,grounded:true},rival={grounded:true},game={player:hero,cpu:rival};
assert.equal(fx.ready(),true);assert.equal(fx.frameCount,64);
fx.onHit(game,hero,rival,{},false,220,280);assert.equal(fx.stats(game).active,0);
allowed=true;fx.onHit(game,hero,rival,{},false,220,280);assert.equal(fx.stats(game).active,1);
fx.onHit(game,hero,rival,{},true,220,280);fx.onShot(game,hero,225,275);assert.equal(fx.stats(game).active,3);
const draws=[],ctx={save(){},restore(){},translate(){},scale(){},drawImage(...a){draws.push(a);}};
fx.drawFront(game,ctx);assert.equal(draws.length,3);
assert.equal(draws[0][2],0);assert.equal(draws[1][2],384);assert.equal(draws[2][2],576);
assert.equal(fx.drawProjectile(ctx,{kind:"spiritGun",vx:-1,age:.1},100,200),true);assert.equal(draws.at(-1)[2],768);
for(let i=0;i<40;i++)fx.onHit(game,hero,rival,{heavyImpact:true},false,200,300);
assert.equal(fx.stats(game).active,18);
game.paused=true;for(let i=0;i<10;i++)fx.tick(game,.05);assert.equal(fx.stats(game).active,18);
game.paused=false;for(let i=0;i<10;i++)fx.tick(game,.05);assert.equal(fx.stats(game).active,0);
hero.grounded=false;fx.tick(game,.016);hero.grounded=true;fx.tick(game,.016);assert.equal(fx.stats(game).active,1);
fx.drawBehind(game,ctx);assert.equal(draws.at(-1)[2],1152);
fx.reset(game);assert.equal(fx.stats(game).active,0);
console.log("PASS: 64 arcade effect cels, independent visual events, bounded pool, guard/Spirit variants, pause/expiry, landing dust, preserved visual combo gate");
