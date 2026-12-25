/* V46 transparent creator atlases: six-by-three Square, five-by-four Circle. */
(function(root){
"use strict";
const defs={square:{cols:6,rows:3,path:"characters/yusuke/yusuke_square_v46_source.png"},gun:{cols:5,rows:4,path:"characters/yusuke/yusuke_spirit_gun_v46_source.png"}},slots={square:null,gun:null},rows={light:0,cross:1,body:2};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),med=a=>a.slice().sort((x,y)=>x-y)[Math.floor(a.length/2)],own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const skin=(r,g,b)=>r>125&&g>65&&r>g*1.12&&g>b*1.12&&r>b*1.4,navy=(r,g,b)=>b>45&&b>r*1.25&&b>g*1.12&&r<110&&g<135;
function build(img,kind){
 const d=defs[kind],w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;
 if(!d||w<d.cols*80||h<d.rows*80||w>4096||h>4096)throw Error("Invalid sprite sheet size.");
 const canvas=root.document.createElement("canvas");canvas.width=w;canvas.height=h;const ctx=canvas.getContext("2d",{willReadFrequently:true});ctx.drawImage(img,0,0);const p=ctx.getImageData(0,0,w,h).data;
 let transparent=0;for(let k=3;k<p.length;k+=4)if(p[k]<24)transparent++;
 if(transparent<w*h*.08)throw Error("Use the transparent PNG, not an opaque screenshot.");
 const frames=[];
 for(let n=0;n<d.cols*d.rows;n++){
  const x=Math.round(n%d.cols*w/d.cols),y=Math.round(Math.floor(n/d.cols)*h/d.rows),cw=Math.round((n%d.cols+1)*w/d.cols)-x,ch=Math.round((Math.floor(n/d.cols)+1)*h/d.rows)-y;
  const ix=(xx,yy)=>((y+yy)*w+x+xx)*4;
  let top=ch,bottom=-1;
  for(let yy=0;yy<ch;yy++){let count=0;for(let xx=0;xx<cw;xx++){const k=ix(xx,yy),r=p[k],g=p[k+1],b=p[k+2];if(p[k+3]>150&&(skin(r,g,b)||navy(r,g,b)||Math.max(r,g,b)<90))count++;}if(count>=5){top=Math.min(top,yy);bottom=Math.max(bottom,yy);}}
  if(bottom-top<ch*.42)throw Error("Empty or clipped frame "+(n+1));
  const bh=bottom-top+1;let sum=0,count=0,tip=-1,ys=[];
  for(let yy=top+Math.floor(bh*.44);yy<=top+Math.floor(bh*.61);yy++)for(let xx=0;xx<cw;xx++){const k=ix(xx,yy);if(p[k+3]>180&&navy(p[k],p[k+1],p[k+2])){sum+=xx;count++;}}
  const ax=count?Math.round(sum/count):Math.round(cw*.46);
  for(let yy=top+Math.floor(bh*.12);yy<top+Math.floor(bh*.49);yy++)for(let xx=Math.max(0,ax+Math.floor(cw*.08));xx<cw;xx++){const k=ix(xx,yy);if(p[k+3]>190&&skin(p[k],p[k+1],p[k+2]))tip=Math.max(tip,xx);}
  if(tip>=0)for(let yy=top+Math.floor(bh*.12);yy<top+Math.floor(bh*.49);yy++)for(let xx=Math.max(0,tip-9);xx<=tip;xx++){const k=ix(xx,yy);if(p[k+3]>190&&skin(p[k],p[k+1],p[k+2]))ys.push(yy);}
  frames.push({x,y,w:cw,h:bottom+1,ax,key:n,bh,tip:tip>=0?tip:ax+cw*.27,tipY:ys.length?med(ys):top+bh*.27});
 }
 return {image:canvas,frames,scale:194/med(frames.map(f=>f.bh))};
}
function pose(f,clip,p){
 const kind=clip==="gun"?"gun":own(rows,clip)&&f?.grounded?"square":null,a=slots[kind];if(!a)return null;
 let i;if(kind==="gun")i=Math.min(19,Math.floor(clamp(p,0,1)*20));
 else {let n=0;[0,.12,.27,.46,.69,.86].forEach((v,k)=>{if(p>=v)n=k});i=rows[clip]*6+n;}
 return {image:a.image,frame:a.frames[i],index:i,clip,scale:a.scale,source:"user-combat-v46-"+kind,part:"user-combat-v46-"+kind,progress:p,frameCount:a.frames.length};
}
function contactBox(f,clip){const a=slots.square;if(!a||!own(rows,clip))return null;const k=a.frames[rows[clip]*6+3],s=a.scale,d=f.facing<0?-1:1,tip=clamp((k.tip-k.ax)*s+4,65,128),start=Math.max(22,tip-52),y=f.y+(k.tipY-k.h)*s;return{x:d>0?f.x+start:f.x-tip,y:y-23,width:tip-start,height:46};}
function muzzle(f){const a=slots.gun;if(!a)return null;const k=a.frames[12],d=f.facing<0?-1:1;return{x:f.x+d*(k.tip-k.ax)*a.scale,y:f.y+(k.tipY-k.h)*a.scale};}
function db(){return new Promise((resolve,reject)=>{if(!root.indexedDB)return reject(Error("Local storage unavailable"));const q=root.indexedDB.open("mugen-user-combat-v46",1);q.onupgradeneeded=()=>q.result.createObjectStore("atlases");q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});}
async function read(kind){try{const d=await db();return await new Promise((resolve,reject)=>{const q=d.transaction("atlases").objectStore("atlases").get(kind);q.onsuccess=()=>{d.close();resolve(q.result)};q.onerror=()=>{d.close();reject(q.error)};});}catch(_){return null;}}
function decode(src){return new Promise((resolve,reject)=>{const i=new root.Image();let done=false;const finish=(ok)=>{if(done)return;done=true;root.clearTimeout(timer);ok?resolve(i):reject(Error("Image could not be loaded"));};const timer=root.setTimeout(()=>finish(false),5000);i.onload=()=>finish(true);i.onerror=()=>finish(false);i.src=src;});}
async function decodeBlob(blob){const u=root.URL.createObjectURL(blob);try{return await decode(u)}finally{root.URL.revokeObjectURL(u);}}
async function install(kind,file){if(!defs[kind]||!file)throw Error("Select a sprite PNG.");const a=build(await decodeBlob(file),kind),d=await db();await new Promise((resolve,reject)=>{const t=d.transaction("atlases","readwrite");t.objectStore("atlases").put(file,kind);t.oncomplete=()=>{d.close();resolve()};t.onerror=()=>{d.close();reject(t.error)};});slots[kind]=a;return a.frames.length;}
let pending;
function preload(){if(pending)return pending;pending=Promise.all(Object.keys(defs).map(async kind=>{try{const local=await read(kind);if(local){slots[kind]=build(await decodeBlob(local),kind);return true;}}catch(_){}// V46 files are optional creator-installed assets; the repository currently has no bundled V46 sheets.
return false;}));return pending;}
root.MugenUserCombatV46=Object.freeze({definitions:defs,pose,contactBox,muzzle,install,preload,ready:kind=>Boolean(slots[kind]),build});
})(typeof window==="undefined"?globalThis:window);
