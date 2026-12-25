const fs=require("node:fs"),assert=require("node:assert/strict"),{chromium}=require("playwright");
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM||undefined,args:["--no-sandbox"]});
try{
 const page=await browser.newPage(process.env.MOBILE?{viewport:{width:844,height:390},isMobile:true,hasTouch:true,deviceScaleFactor:2,screen:{width:844,height:390}}:{viewport:{width:1120,height:700}});
 const errors=[],bad=[];page.on("pageerror",e=>errors.push(e.message));page.on("response",r=>{if(r.status()>=400&&r.url().includes("v50"))bad.push(r.url());});
 const html=fs.readFileSync("game-build-0009.html","utf8").replace("      function beginFight() {","      window.probe50={get game(){return arcadeGame;},get atlas(){return exactYusukeAtlas;},arena,get attacks(){return attackData}};\n      function beginFight() {");
 await page.route("**/game-build-0009.html*",r=>r.fulfill({body:html,contentType:"text/html"}));await page.goto("http://127.0.0.1:8000/");
 await page.locator('button.menu-item[data-mode="arcade"]').click();await page.locator("#choose-character").click();await page.waitForFunction(()=>probe50?.game?.state==="play",null,{timeout:90000});
 assert.deepEqual(await page.evaluate(()=>MugenMotion50.ready),[true,true]);
 const reset=()=>page.evaluate(()=>{const {game:g,arena:a}=probe50;g.reset();g.state="play";g.player.x=a.left+380;g.player.prevX=g.player.x;g.cpu.x=a.left+1050;g.cpu.prevX=g.cpu.x;g.cpu.update=()=>{};g.player.energy=100;document.querySelector("#round-banner").classList.remove("show");});
 const watch=()=>page.evaluate(()=>{window.motion50Seen=[];const sample=()=>{const {game:g,atlas,attacks}=probe50,p=g.player;if(!window.motion50Recording)return;const q=MugenExactYusuke.pose(p,atlas,attacks[p.currentAttack()]?.duration);motion50Seen.push({state:p.state,clip:q?.clip,source:q?.source,index:q?.index,x:p.x,y:p.y,vx:p.vx,face:q?.renderFacing,foot:q?.footOffset});requestAnimationFrame(sample)};window.motion50Recording=true;sample();});
 const stop=()=>page.evaluate(()=>{window.motion50Recording=false;return motion50Seen});
 const snap=async n=>{if(process.env.SCREEN_DIR)await page.screenshot({path:process.env.SCREEN_DIR+"/motion50-"+n+".png"});};
 await reset();await watch();await page.keyboard.down("d");await page.waitForTimeout(700);await snap("walk");await page.keyboard.up("d");await page.waitForTimeout(250);
 await page.keyboard.down("a");await page.waitForTimeout(550);await page.keyboard.up("a");await page.waitForTimeout(200);
 await page.keyboard.press("r");await page.keyboard.down("a");await page.waitForTimeout(450);await snap("run");await page.keyboard.up("a");await page.waitForTimeout(230);
 await page.keyboard.down("s");await page.waitForTimeout(200);await page.keyboard.down("d");await page.waitForTimeout(420);await snap("crouchwalk");await page.keyboard.up("d");await page.keyboard.up("s");
 await page.keyboard.press("w");await page.waitForTimeout(330);await snap("jump");await page.waitForTimeout(800);
 const seen=await stop();const uniq={};for(const q of seen){if(q.source==="movement-v50"){(uniq[q.clip]??=new Set()).add(q.index);}}
 console.log("observed cels",Object.fromEntries(Object.entries(uniq).map(([k,v])=>[k,v.size])));
 for(const clip of ["startWalk","forward","turn","startRun","sprint","crouchWalk","jumpRise","jumpFall","landing"])assert(uniq[clip]?.size>=2,"missing moving clip "+clip);
 assert(seen.some(s=>s.state==="walk"&&Math.abs(s.vx)>0&&Math.abs(s.vx)<400),"acceleration sample");
 assert(seen.some(s=>s.state==="run"&&Math.abs(s.vx)>=500),"run target speed");
 assert(uniq.forward.size>=8);assert(uniq.sprint.size>=6);
 // Verify camera fits two fighters at the full width of the real arena.
 await page.evaluate(()=>{const {game:g,arena:a}=probe50;g.player.x=g.player.prevX=a.left+4;g.cpu.x=g.cpu.prevX=a.right-4;g.player.vx=0;g.cpu.vx=0;});
 await page.waitForTimeout(400);const cam=await page.evaluate(()=>{const {game:g,arena:a}=probe50;const {cameraX,zoom}=MugenFluid.getStats(g);return {zoom,left:(g.player.x-cameraX)*zoom+a.viewportWidth/2,right:(g.cpu.x-cameraX)*zoom+a.viewportWidth/2,view:a.viewportWidth};});
 assert(cam.left>=0&&cam.right<=cam.view,"camera lost a fighter "+JSON.stringify(cam));await snap("wide");
 const identity=await page.evaluate(()=>window.MugenIdentity51?.stats());if(identity){console.log("identity coverage",identity);assert.equal(identity.misses,0);}
 assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
 // Render every motion clip in the active canvas renderer at three phases.
 const audit=await page.evaluate(()=>{const {game:g,atlas,arena,attacks}=probe50;g.stop();const p=g.player,c=document.createElement("canvas");c.width=1200;c.height=1320;const ctx=c.getContext("2d");ctx.fillStyle="#223044";ctx.fillRect(0,0,c.width,c.height);const groups=Object.keys(MugenMotion50.meta);
 for(let i=0;i<groups.length;i++){const k=groups[i];p.x=p.prevX=i%4*300+150;p.y=p.prevY=arena.floor;p.state=k==="crouch"?"crouch":k==="crouchWalk"?k:k.startsWith("jump")?"jump":k==="sprint"?"run":k==="forward"||k==="retreat"?"walk":"idle";p.vx=k==="retreat"?-250:k==="sprint"?550:k==="forward"?400:0;p.facing=1;p.vy=k==="jumpRise"?-380:k==="jumpFall"?380:0;if(k.startsWith("jump"))p.y=p.prevY=arena.floor-80;
 p.stateTime=.1;p.gaitPhase=.47;p._motion50Clip=["startWalk","startRun","stopWalk","stopRun","turn","landing"].includes(k)?k:null;p._motion50Time=.075;p._motion50Facing=-1;p._exactPreviousClip=k==="landing"?"jumpFall":null;p._exactLastAttackPose=null;p.hitstun=0;
 if(k==="backdash"){p.state="dash";p.dashTimer=.14;p.dashDuration=.26;p.dashElapsed=.13;p.vx=-600;}else p.dashTimer=0;
 ctx.save();ctx.translate(0,Math.floor(i/4)*330+275-p.y);MugenExactYusuke.draw(p,ctx,performance.now()+i*35,1,atlas,0);ctx.restore();ctx.fillStyle="#cef0ff";ctx.font="18px monospace";ctx.fillText(k,i%4*300+12,Math.floor(i/4)*330+310);}
 return c.toDataURL("image/png");});
 if(process.env.SCREEN_DIR)fs.writeFileSync(process.env.SCREEN_DIR+"/motion50-audit.png",Buffer.from(audit.split(",")[1],"base64"));
 console.log("PASS movement sprites, actual keyboard travel/turn/run/crouch/jump/landing, no page errors");
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1});
