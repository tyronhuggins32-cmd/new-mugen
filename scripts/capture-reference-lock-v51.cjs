const fs=require('node:fs'),{chromium}=require('playwright');
(async()=>{let browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM,args:['--no-sandbox']});try{
const page=await browser.newPage({viewport:{width:1120,height:700}});
const html=fs.readFileSync('game-build-0009.html','utf8').replace('      function beginFight() {','      window.probe51={get game(){return arcadeGame;},get atlas(){return exactYusukeAtlas;},arena,get attacks(){return attackData}};\n      function beginFight() {');
await page.route('**/game-build-0009.html*',r=>r.fulfill({body:html,contentType:'text/html'}));await page.goto('http://127.0.0.1:8000/');await page.locator('button.menu-item[data-mode="arcade"]').click();await page.locator('#choose-character').click();await page.waitForFunction(()=>probe51?.game?.state==="play",null,{timeout:90000});
const rows=await page.evaluate(()=>{const {game:g,atlas,arena,attacks}=probe51;g.stop();const f=g.player,unique=new Map();
function save(q,clip){
 if(!q||!q.image||!q.frame)return;
 const b=q.frame,key=[q.source,q.source==='reaction-v37'?q.clip:q.part,b.x,b.y,b.w,b.h].join('|');
 if(unique.has(key))return;
 const art=q.source==="movement-v50"?q.image:MugenYusukeArtV29?.prepare(q.image,q.source)||q.image;
 // Save raw alpha-cleaned art; the exact user reference sets the final palette offline.
 const c=document.createElement('canvas');c.width=b.w;c.height=b.h;const x=c.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(art,b.x,b.y,b.w,b.h,0,0,b.w,b.h);
 unique.set(key,{key,source:q.source,clip,index:q.index,scale:q.scale,frame:b,part:q.part,src:q.image.src||null,data:c.toDataURL('image/png')});
}
function reset(){f.state="idle";f.stateTime=0;f.hitstun=0;f.hitReaction="stagger";f._upwardLaunch=false;f._spiritPunchLaunch=false;f._pendingKnockdown=false;f._reactionDuration=.48;f._motion50Clip=null;f._motion50Time=0;f._motion50Facing=-1;f._exactPreviousClip=null;f._exactLastAttackPose=null;f._pursuitPose49=0;f._superPose49=0;f._guardImpactTimer=0;f._guardImpactHeavy=false;f._crouchVisual=false;f.dashTimer=0;f.dashElapsed=0;f.dashDirection=1;f.dashDuration=.30;f.turnTimer=0;f.vx=0;f.vy=0;f.x=f.prevX=600;f.y=f.prevY=arena.floor;f.facing=1;}
const call=(clip,d)=>save(MugenExactYusuke.pose(f,atlas,d),clip);
// Collect each actual rendered source across all active attacks, chain stages and movement states.
for(const name of Object.keys(attacks)){
 for(let st=0;st<(name==="heavy"?3:1);st++)for(let j=0;j<80;j++){reset();f.state='attack-'+name;f.heavyChainStage=st;f.stateTime=attacks[name].duration*j/79;if(name.startsWith("air")){f.y=arena.floor-90;f.vy=-100;}call(name,attacks[name].duration);}
}
for(const clip of Object.keys(MugenMotion50.meta)){
 const m=MugenMotion50.meta[clip],n=m.count;
 for(let j=0;j<n;j++){
  reset();const p=(j+.12)/n;
  f.state=clip==="crouch"?"crouch":clip==="crouchWalk"?clip:clip.startsWith("jump")?"jump":clip==="sprint"?"run":clip==="forward"||clip==="retreat"?"walk":"idle";
  f.gaitPhase=p;f.stateTime=clip==="idle"?p/.85:clip==="crouch"?p*.19:p*.17;
  f.vx=clip==="retreat"?-250:clip==="forward"?400:clip==="sprint"?550:0;f._jumpSpeed50=900;
  if(clip==="jumpRise"){f.y=arena.floor-80;f.vy=-(1-p)*900;}
  if(clip==="jumpFall"){f.y=arena.floor-80;f.vy=p*900;}
  const d={startWalk:.13,startRun:.13,stopWalk:.13,stopRun:.15,turn:.16,landing:.17};
  if(d[clip]){f._motion50Clip=clip;f._motion50Time=p*d[clip];}
  if(clip==="backdash"){f.state="dash";f.dashTimer=.2;f.dashDuration=.26;f.dashElapsed=p*.26;f.dashDirection=-1;f.vx=-600;}
  save(MugenMotion50.pose(f,clip,f.stateTime),clip);
 }
}
for(let i=0;i<80;i++){
 reset();let p=i/79;f.state="dash";f.dashTimer=.1;f.dashElapsed=p*.30;f.dashDuration=.30;f.vx=600;call("rush");
 reset();f.state="block";f.stateTime=p*.8;call("guard");
 reset();f.state="block";f.stateTime=p*.8;f._guardImpactTimer=.14;f._guardImpactHeavy=i%2===0;call("guardHit");
 reset();f.state="idle";f.stateTime=p*.15;f._exactPreviousClip="guard";call("guardRecover");
 reset();f.state="charge";f.stateTime=p*.8;call("charge");
 for(let type of ["stagger","knockback","knockdown","upward"]){reset();f.state="hit";f.hitstun=.4;f.stateTime=p*.9;f.hitReaction=type;f._upwardLaunch=type==="upward";if(type!=="stagger"){f._spiritPunchLaunch=true;f.y=p>.7?arena.floor:arena.floor-70;f.vy=100;}call(type);}
 reset();f.state="idle";f.stateTime=p*.13;f._exactPreviousClip="knockdown";call("recovery");
 reset();f.state="super";f._superPose49=p;call("super");
 reset();f.state="jump";f.y=arena.floor-70;f.vy=-500;f._pursuitPose49=(1-p)*.42;call("pursuit");
}
return [...unique.values()];});
const manifest=[];for(let i=0;i<rows.length;i++){const q=rows[i];fs.writeFileSync('/tmp/identity51-cels/'+i+'.png',Buffer.from(q.data.split(',')[1],'base64'));delete q.data;manifest.push(q)}fs.writeFileSync('/tmp/identity51-cels/manifest.json',JSON.stringify(manifest,null,2));console.log("captured",manifest.length,manifest.reduce((a,x)=>(a[x.source]=(a[x.source]||0)+1,a),{}));
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
