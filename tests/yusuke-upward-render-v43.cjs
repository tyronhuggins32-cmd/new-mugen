"use strict";
const fs=require("node:fs"),vm=require("node:vm"),assert=require("node:assert/strict");
const source=fs.readFileSync("yusuke-exact-reference-v15.js","utf8");
for(const authored of [false,true]){
 const window={};vm.runInNewContext(source,{window});
 const artist=window.MugenExactYusuke;
 const atlas=artist.build({width:1536,height:1024});
 if(authored)window.MugenYusukeReactionV37={pose:(fighter,clip)=>clip==="upward"?{image:{width:1024,height:512},frame:{x:0,y:0,w:256,h:242,ax:128},source:"reaction-v37",clip}:null};
 for(const stateTime of [0,.1,.35,.68]){
  const fighter={state:"hit",grounded:false,_upwardLaunch:true,hitReaction:"upward",hitstun:.6,stateTime,facing:1,vx:0,vy:-730,currentAttack:()=>null};
  const pose=artist.pose(fighter,atlas,.58);
  assert.ok(pose?.frame,"Upward reaction must return a valid frame");
  assert.equal(pose.clip,"upward");
  assert.equal(pose.source,authored?"reaction-v37":"user-reference");
 }
}
console.log("PASS: upward launch renders with authored and fallback sprites");
