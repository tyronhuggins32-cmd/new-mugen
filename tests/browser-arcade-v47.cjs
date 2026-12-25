"use strict";
const {chromium}=require("playwright"),fs=require("node:fs"),assert=require("node:assert/strict");
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:1120,height:700}}),errors=[],missing=[];
 page.on("pageerror",e=>errors.push(e.message));
 page.on("response",r=>{if(r.status()>=400&&r.url().includes("/characters/yusuke/"))missing.push(r.url());});
 const src=fs.readFileSync("game-build-0009.html","utf8");
 await page.route("**/game-build-0009.html*",r=>r.fulfill({contentType:"text/html",body:src.replace("      function beginFight() {","      window.arcade47Probe={get game(){return arcadeGame;},get atlas(){return exactYusukeAtlas;},arena,attacks:attackData};\n      function beginFight() {")}));
 await page.goto(process.env.BASE||"http://127.0.0.1:8000/");
 await page.locator('button.menu-item[data-mode="arcade"]').click();
 await page.locator("#choose-character").click();
 await page.waitForFunction(()=>arcade47Probe?.game?.state==="play"&&MugenArcadeFx47.ready(),null,{timeout:90000});
 await page.keyboard.down("d");await page.waitForTimeout(450);await page.keyboard.up("d");
 await page.keyboard.press("j");await page.waitForTimeout(120);await page.keyboard.press("k");await page.waitForTimeout(160);
 const live=await page.evaluate(()=>({state:arcade47Probe.game.state,position:arcade47Probe.game.player.x,fx:MugenArcadeFx47.stats(arcade47Probe.game)}));
 assert.equal(live.state,"play");assert.equal(live.fx.atlas,"arcade-v47");
 // Visual fixtures only; no changes to the existing simulation or game balance.
 const fixture=async (clip,t,label)=>{const result=await page.evaluate(({clip,t})=>{
   const {game,atlas,arena,attacks}=arcade47Probe;game.stop();game.reset();game.state="play";
   const p=game.player,o=game.cpu;p.x=arena.left+500;p.prevX=p.x;p.y=arena.floor;p.prevY=p.y;
   o.x=p.x+210;o.prevX=o.x;o.y=arena.floor;o.prevY=o.y;p.facing=1;o.facing=-1;
   p.state="attack-"+clip;p.stateTime=t;
   if(clip.startsWith("air")){p.y=arena.floor-110;p.prevY=p.y;p.vy=-120;}
   const pose=MugenExactYusuke.pose(p,atlas,attacks[clip]?.duration);
   game.render(performance.now());return {source:pose?.source,idx:pose?.index,anchor:p._arcadeVisualAnchor47,fx:MugenArcadeFx47.stats(game)};
 },{clip,t});if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+"/v47-"+label+".png"});return result;};
 const gun=await fixture("gun",.30,"gun-charge");assert.ok(["spirit-gun-v45","spirit-gun-v48"].includes(gun.source));assert(gun.anchor);
 const air=await fixture("airJab",.13,"air");assert.equal(air.source,"air-combo-v44");
 const visual=await page.evaluate(()=>{
   const {game,arena}=arcade47Probe;game.reset();game.state="play";game.stop();
   const p=game.player,o=game.cpu;p.x=arena.left+500;p.prevX=p.x;o.x=p.x+160;o.prevX=o.x;p.y=o.y=arena.floor;p.prevY=o.prevY=arena.floor;
   MugenArcadeFx47.onHit(game,p,o,{referenceHit:true,heavyImpact:true},false,p.x+95,p.y-125);
   MugenArcadeFx47.onShot(game,p,p.x+170,p.y-145);
   MugenArcadeFx47.tick(game,.035);game.render(performance.now());
   return MugenArcadeFx47.stats(game);
 });
 assert.equal(visual.active,2);assert.equal(visual.effectCels,64);
 if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+"/v47-impacts.png"});
 assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
 console.log("PASS actual keyboard arcade route, real Spirit Gun and airborne sprite renders, original effects on actual game canvas",JSON.stringify({live,gun,air,visual}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
