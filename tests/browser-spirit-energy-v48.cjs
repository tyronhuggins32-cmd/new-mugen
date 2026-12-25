const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,args:["--no-sandbox"]});
try{
const page=await browser.newPage({viewport:{width:1120,height:700}});const errors=[],missing=[];page.on("pageerror",e=>errors.push(e.message));page.on("response",r=>{if(r.status()>=400&&r.url().includes("/characters/yusuke/"))missing.push(r.url());});
const html=fs.readFileSync("game-build-0009.html","utf8").replace("      function beginFight() {","      window.spirit48Probe={get game(){return arcadeGame;},get atlas(){return exactYusukeAtlas;},arena,get attacks(){return attackData}};\n      function beginFight() {");
await page.route("**/game-build-0009.html*",r=>r.fulfill({body:html,contentType:"text/html"}));await page.goto(process.env.BASE||"http://127.0.0.1:8000/");
await page.locator('button.menu-item[data-mode="arcade"]').click();await page.locator("#choose-character").click();
await page.waitForFunction(()=>spirit48Probe?.game?.state==="play"&&window.MugenSpiritEnergy48?.artReady(),null,{timeout:90000});
const prepare=()=>page.evaluate(()=>{const {game,arena}=spirit48Probe;game.reset();game.state="play";game.player.x=arena.left+420;game.player.prevX=game.player.x;game.cpu.x=arena.left+1050;game.cpu.prevX=game.cpu.x;game.cpu.update=()=>{};game.player.energy=100;game.player.facing=1;document.querySelector("#round-banner").classList.remove("show");});
const shot=()=>page.evaluate(()=>{const g=spirit48Probe.game,p=g.player;return g.projectiles.filter(q=>q.owner===p).map(q=>({kind:q.kind,charged:q.spiritVisualCharged48===true}));});
const snap=async n=>{if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+"/spirit48-"+n+".png"});};
await prepare();await page.keyboard.down("l");
await page.waitForFunction(()=>{let p=spirit48Probe.game.player;return p._spiritHeld48>=.65&&!p.projectileSpawned;},null,{timeout:5000});
const charge=await page.evaluate(()=>{const {game,atlas,attacks}=spirit48Probe,p=game.player;return {state:p.currentAttack(),held:p._spiritHeld48,pose:MugenExactYusuke.pose(p,atlas,attacks.gun.duration)?.source,projectileSpawned:p.projectileSpawned};});
assert.equal(charge.pose,"spirit-gun-v48");assert(!charge.projectileSpawned);await snap("charge");
await page.keyboard.up("l");await page.waitForFunction(()=>spirit48Probe.game.projectiles.some(p=>p.owner===spirit48Probe.game.player&&p.spiritVisualCharged48),null,{timeout:5000});
const held=await shot();assert.equal(held.length,1);assert(held[0].charged);await snap("release");
await prepare();await page.keyboard.press("l");await page.waitForFunction(()=>spirit48Probe.game.projectiles.some(p=>p.owner===spirit48Probe.game.player&&p.kind==="spiritGun"),null,{timeout:5000});
const tap=await shot();assert.equal(tap.length,1);assert(!tap[0].charged);await snap("tap");
await prepare();await page.keyboard.down("u");await page.waitForTimeout(55);await page.keyboard.down("k");await page.waitForTimeout(70);await page.keyboard.up("k");await page.keyboard.up("u");
await page.waitForFunction(()=>spirit48Probe.game.player.currentAttack()==="shotgun",null,{timeout:5000});
const shotgun=await page.evaluate(()=>{const {game,atlas,attacks}=spirit48Probe;return MugenExactYusuke.pose(game.player,atlas,attacks.shotgun.duration)?.source;});assert.equal(shotgun,"spirit-shotgun-v48");await page.waitForFunction(()=>spirit48Probe.game.projectiles.some(p=>p.owner===spirit48Probe.game.player&&p.kind==="spiritShotgun"),null,{timeout:5000});await snap("shotgun");
// Separate visual audit of all active motion and attack categories through
// the same renderer, not screenshots of raw source sheets.
const audit=await page.evaluate(()=>{
 const {game,atlas,arena,attacks}=spirit48Probe;game.stop();
 const canvas=document.createElement("canvas");canvas.width=1200;canvas.height=1040;
 const ctx=canvas.getContext("2d");ctx.fillStyle="#172838";ctx.fillRect(0,0,1200,1040);
 const list=[["idle",0],["walk",220],["run",480],["dash",520],["block",0],["crouch",0],["crouchWalk",120],["jump",100],["hit",0],["attack-light",0],["attack-cross",0],["attack-body",0],["attack-upper",0],["attack-heavy",0],["attack-heavyLauncher",0],["attack-spiritPunch",0],["attack-gun",0],["attack-shotgun",0],["attack-airJab",0],["attack-airFinisher",0]];
 const p=game.player,rows=[];
 for(let i=0;i<list.length;i++){
  const [name,vx]=list[i];p.state=name;p.vx=vx;p.vy=name==="jump"?-180:0;p.x=(i%5)*240+120;p.prevX=p.x;
  p.y=arena.floor;p.prevY=p.y;p.facing=1;p._exactPreviousClip=null;p._exactLastAttackPose=null;p.stateTime=name.startsWith("attack-")?(attacks[name.slice(7)]?.duration||.3)*.54:.15;p.dashTimer=name==="dash"?.2:0;p.hitstun=name==="hit"?.1:0;
  if(name.includes("air")||name==="jump"){p.y=arena.floor-60;p.prevY=p.y;}
  const pose=MugenExactYusuke.pose(p,atlas,attacks[p.currentAttack()]?.duration);
  ctx.save();ctx.translate(0,Math.floor(i/5)*260+222-p.y);MugenExactYusuke.draw(p,ctx,performance.now()+i*40,1,atlas,attacks[p.currentAttack()]?.duration);ctx.restore();
  ctx.fillStyle="#cce9ff";ctx.font="13px monospace";ctx.fillText(name+" / "+(pose?.source||"missing"),(i%5)*240+7,Math.floor(i/5)*260+247);
  rows.push({state:name,source:pose?.source,index:pose?.index});
 }
 return {rows,image:canvas.toDataURL("image/png")};
});
assert(audit.rows.every(q=>q.source),"Every active sprite family is drawable");
if(process.env.SCREEN_DIR)fs.writeFileSync(process.env.SCREEN_DIR+"/spirit48-audit.png",Buffer.from(audit.image.split(",")[1],"base64"));
assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
console.log("PASS: actual game keyboard tap, charged visual release, R2+Triangle equivalent, new sprite textures, no Yusuke asset failures",JSON.stringify({charge,held,tap,shotgun}));
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
