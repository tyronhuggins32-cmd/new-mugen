const fs=require("node:fs"),assert=require("node:assert/strict"),vm=require("node:vm");
for(const [path,w,h] of [["spirit-illumination-v48.png",2048,1536],["yusuke_spirit_gun_v48_20frames.png",1600,1024],["yusuke_spirit_shotgun_v48_12frames.png",1280,768]]){
 const b=fs.readFileSync("characters/yusuke/"+path);assert.equal(b.readUInt32BE(16),w);assert.equal(b.readUInt32BE(20),h);
}
let img;class Image{constructor(){img=this;}set src(x){}}
const root={Image,MugenVfxV8:{ready:()=>true,stats:()=>({active:0})}};
vm.runInNewContext(fs.readFileSync("mugen-spirit-energy-v48.js","utf8"),{window:root});
img.naturalWidth=2048;img.naturalHeight=1536;img.onload();
const fx=root.MugenSpiritEnergy48;assert(fx.artReady());
let q=fx.chargeStep({heldSeconds:0,time:.432},false,1/60,.432);assert(!q.wait&&!q.charged);
q=fx.chargeStep({heldSeconds:.43,time:.432},true,.05,.432);assert(q.wait&&!q.charged);
q=fx.chargeStep({heldSeconds:.70,time:.432},false,0,.432);assert(!q.wait&&q.charged);
q=fx.chargeStep({heldSeconds:1.015,time:.432},true,.016,.432);assert(!q.wait&&q.charged);
const g={player:{facing:1},cpu:{facing:-1}};
fx.onShot(g,g.player,100,200);fx.onImpact(g,g.player,120,200,false,true);
assert.equal(fx.stats(g).spiritActive,2);assert.equal(fx.stats(g).spiritCels,48);
for(let i=0;i<30;i++)fx.tick(g,.025);
assert.equal(fx.stats(g).spiritActive,0);
const s=fs.readFileSync("game-build-0009.html","utf8");
assert(s.includes("spiritShotgunPressed"));assert(s.includes("gunHeld: heldControls.has"));
console.log("PASS V48: 48 anime effect cels, 32 reference-led sprite slots, tap/hold state, bounded visual events.");
