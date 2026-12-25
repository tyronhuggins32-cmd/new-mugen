from PIL import Image,ImageDraw
import numpy as np,cv2,math,json,os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1];ASSETS=ROOT/'characters/yusuke';P=Path(os.environ.get('CAPTURE_DIR','/tmp/identity51-cels'));m=json.loads((P/'manifest.json').read_text())
# Build from the cropped user-supplied asset when the original screenshot
# isn't available. Regeneration from the screenshot requires explicit input.
if os.environ.get("REFERENCE_SCREENSHOT"):
 RAW=Image.open(os.environ.get('REFERENCE_SCREENSHOT','/tmp/yusuke-ref51.jpg')).convert('RGB');a=np.asarray(RAW);r,g,b=[a[:,:,j].astype(int) for j in range(3)]
 pink=(r-g>38)&(b-g>38)&(r>95)&(b>95)
 q=np.concatenate([a,np.where(pink,0,255).astype(np.uint8)[:,:,None]],2)
 q[:215]=0;q[1390:]=0
 q[pink]=0
 edge=(r>g*1.25)&(b>g*1.3)&(b>90);q[edge]=0
 ref=Image.fromarray(q);bb=ref.getbbox();ref=ref.crop(bb)
 ref=ref.resize((round(ref.width*216/ref.height),216),Image.Resampling.NEAREST)
 # exact head with natural jaw/neck connection: screenshot coordinate
 # polygon excludes shoulder, clothes and independent raised fist.
 head=Image.fromarray(q).crop((295,369,481,538))
 mask=Image.new('L',head.size);d=ImageDraw.Draw(mask)
 d.polygon([(0,0),(186,0),(186,125),(139,146),(113,165),(79,169),(60,146),(41,128),(0,137)],fill=255)
 h=np.asarray(head).copy();h[:,:,3]=np.minimum(h[:,:,3],np.asarray(mask));head=Image.fromarray(h).crop(Image.fromarray(h).getbbox())
 head=head.resize((round(head.width*216/885),round(head.height*216/885)),Image.Resampling.NEAREST)
 head.save(ASSETS/'yusuke-reference-head-v51.png');ref.save(ASSETS/'yusuke-exact-idle-v51.png')
else:
 ref=Image.open(ASSETS/'yusuke-exact-idle-v51.png').convert('RGBA')
 head=Image.open(ASSETS/'yusuke-reference-head-v51.png').convert('RGBA')
# The source motion atlas has transitions that pose() samples only while
# they are active. Include every source cel, including transition in-betweens.
meta=json.loads((ASSETS/'motion-v50.json').read_text())['clips']
known={z['key'] for z in m}
for part,z in meta.items():
 sheet=Image.open(ASSETS/f"yusuke-motion-{z['sheet']}-v50.png").convert('RGBA')
 for i in range(z['count']):
  k=z['start']+i;x=k%12*256;y=k//12*256
  key=f'movement-v50|{part}|{x}|{y}|256|256'
  if key in known:continue
  sheet.crop((x,y,x+256,y+256)).save(P/f'{len(m)}.png')
  m.append({'key':key,'source':'movement-v50','clip':part,'index':i,'scale':.9,'frame':{'x':x,'y':y,'w':256,'h':256,'ax':128,'key':k},'part':part})
  known.add(key)
def masks(a):
 r,g,b=[a[:,:,i].astype(np.int16) for i in range(3)];alpha=a[:,:,3]>115
 teal=alpha&(g>r*1.35)&(b>r*1.14)&(g>25)&(b>18)&(b<150)&(b>g*.52)&(g>b*.75)
 yellow=alpha&(r>125)&(g>90)&(b<130)&(g>b*1.55)&(r>g*.94)&(r<g*1.72)
 blue=alpha&(b>r*1.28)&(b>g*1.09)&(b>35)&(b<165)&(r<125)
 skin=alpha&(r>120)&(r>g*1.05)&(g>b*1.25)&(r>b*1.32)&(g<r*.95)
 return teal,yellow,blue,skin
def comp(mask):
 n,l,stats,c=cv2.connectedComponentsWithStats(mask.astype(np.uint8),8)
 return [(i,stats[i],c[i],l) for i in range(1,n)]
def locate(a):
 h,w=a.shape[:2];teal,yellow,blue,skin=masks(a);alpha=a[:,:,3]>90
 yy,xx=np.where(alpha)
 if not len(xx):return None
 top,bot=yy.min(),yy.max()
 # group nearby teal hair streaks, select the highest viable component
 t=teal.copy();t[int(top+(bot-top)*.58):]=False
 close=cv2.dilate(t.astype(np.uint8),np.ones((5,5),np.uint8))
 groups=[z for z in comp(close) if z[1][-1]>=15]
 if not groups:return None
 # prefer topmost sizeable teal component over cuffs
 i,st,c,l=min(groups,key=lambda z:z[1][1]-min(14,z[1][-1]/30))
 ys,xs=np.where(t&(l==i))
 if len(xs)<4:return None
 x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
 # hair extends beyond its teal highlights; connected nearby dark pixels
 # are constrained to upper head so the black shirt outlines aren't included.
 span=max(x1-x0,15);pad=max(4,int(span*.35));rx0=max(0,x0-pad);rx1=min(w,x1+pad);ry0=max(0,y0-pad);ry1=min(h,y1+max(3,int(span*.23)))
 roi=a[ry0:ry1,rx0:rx1];dark=(roi[:,:,:3].astype(int).sum(2)<175)&(roi[:,:,3]>115)
 tsub=t[ry0:ry1,rx0:rx1]
 merged=dark|tsub
 ds=cv2.dilate(merged.astype(np.uint8),np.ones((3,3),np.uint8))
 groups=comp(ds)
 best=max(groups,key=lambda z:np.count_nonzero(tsub&(z[3]==z[0])),default=None)
 if best:
  sel=(best[3]==best[0])&merged
  yy2,xx2=np.where(sel)
  if len(xx2):x0,x1,y0,y1=rx0+xx2.min(),rx0+xx2.max()+1,ry0+yy2.min(),ry0+yy2.max()+1
 # estimated whole head width and chin position
 hw=x1-x0;hh=max(15,int(hw*.90))
 return x0,y0,x1,min(h,y0+hh)
# Source-frame coordinates reviewed against the actual drawings, not inferred
# from the player's position or hitboxes.
OLD_HEAD={
 2:(155,72,236,142),3:(94,78,174,147),4:(94,78,174,147),5:(150,68,234,145),
 10:(150,27,220,101),25:(135,29,203,95),26:(150,27,220,101),
 44:(150,68,234,145),45:(150,68,234,145),65:(135,29,203,95),
 68:(123,22,200,88),69:(123,22,200,88)
}
OLD_KEYS=set(OLD_HEAD)|{18,19,20,21,22,35,36,42,59,81,82,83,84,85}
IDLE_KEYS={0,7,15,23,24,31,47,64,71,72,80,87,88,95,73}
def neutral(q):
 source=q['source'];part=q.get('part');key=q['frame']['key'];i=q['index']
 return (source=="movement-v50" and (part=="idle" or (part.startswith("start") and i==0) or (part.startswith("stop") and i==6))) or (source=="moveset-v49" and key in IDLE_KEYS) or (source=="spirit-gun-v48" and i in [0,1,2,16,17,18,19]) or (source=="spirit-shotgun-v48" and i in [0,1,2,9,10,11])
def exact_neutral(q):
 # Exact extracted user artwork, with a sub-pixel breathing shift confined
 # to the upper body; trousers, shoes and the ground pivot never move.
 out=Image.new("RGBA",(ref.width+8,ref.height+4));out.alpha_composite(ref,(4,4))
 if q.get("part")=="idle":
  yy,xx=np.meshgrid(np.arange(out.height,dtype=np.float32),np.arange(out.width,dtype=np.float32),indexing="ij")
  shift=np.sin(q["index"]*math.tau/24)*1.15
  amp=np.clip((82-yy)/50,0,1)
  out=Image.fromarray(cv2.remap(np.asarray(out),xx,(yy-shift*amp).astype(np.float32),cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT))
 return out,out.width/2,None
# Canonical swatches from the supplied exact cutout. Class-specific nearest
# values preserve ink, eyes, VFX and seams; no arbitrary hue tint.
ref_arr=np.asarray(ref);ref_masks=masks(ref_arr)
def palette_for(mask,n=24):
 pts=ref_arr[mask,:3].reshape(-1,3)
 if len(pts)<n:return pts
 img=Image.fromarray(pts.reshape(1,-1,3)).quantize(colors=n,method=Image.Quantize.MEDIANCUT)
 pal=np.array(img.getpalette()[:n*3],dtype=np.int16).reshape(-1,3)
 return pal
swatches=[palette_for(mask) for mask in ref_masks]
def reference_palette(im):
 a=np.asarray(im).copy();regions=masks(a)
 for i,region in enumerate(regions):
  # Only use the skin mask after excluding the actual yellow shirt.
  if i==3:region=region&~regions[1]
  pal=swatches[i]
  if not len(pal):continue
  pts=a[region,:3].astype(np.int16)
  if not len(pts):continue
  diff=pts[:,None,:].astype(np.int32)-pal[None,:,:].astype(np.int32)
  ix=(diff*diff).sum(2).argmin(1);near=pal[ix]
  # strong match on costume; retain slight lighting gradients and expression
  weight=.80 if i in [0,1,2] else .55
  a[region,:3]=np.round(pts*(1-weight)+near*weight).astype(np.uint8)
 # Remove magenta spill and pale edge pixels only adjacent to transparency.
 rgb=a[:,:,:3].astype(np.int16);r,g,b=[rgb[:,:,i] for i in range(3)]
 outside=(a[:,:,3]<35).astype(np.uint8)
 rim=cv2.dilate(outside,np.ones((3,3),np.uint8))>0
 pale=(rgb.min(2)>139)&(rgb.max(2)-rgb.min(2)<50)
 purple=(r>g*1.25)&(b>g*1.3)&(b>80)
 a[rim&(pale|purple)]=0
 return Image.fromarray(a)
# Older unbound V13 fallback drawings used a broad chibi body and even a
# different costume. Pick a compatible reference-led pose from the active
# artwork instead of recoloring that obsolete silhouette.
FALLBACK={0:("movement-v50",0),1:("square-combo-v36",2),2:("square-combo-v36",3),3:("guard-v23",2),4:("moveset-v49",18),5:("square-combo-v36",8),6:("movement-v50",28),7:("moveset-v49",20),8:("moveset-v49",32),9:("spirit-gun-v48",4),10:("spirit-shotgun-v48",6),11:("spirit-gun-v48",8),12:("triangle-launcher-v39",6),13:("moveset-v49",36),14:("triangle-heavy-v39",10),15:("movement-v50",0)}
def process(q,im):
 if q["source"]=="user-reference":
  target=FALLBACK.get(q["frame"]["key"],("movement-v50",0))
  for j,z in enumerate(m):
   if z["source"]==target[0] and z["frame"]["key"]==target[1]:
    return process(z,Image.open(P/f"{j}.png").convert("RGBA"))
 if q["source"]=="moveset-v49":
  substitutions={2:("movement-v50",106),5:("movement-v50",61),10:("square-combo-v36",1),25:("guard-v23",4),26:("square-combo-v36",7),44:("movement-v50",62),45:("movement-v50",63),65:("guard-v23",4),68:("triangle-launcher-v39",6),69:("triangle-launcher-v39",7)}
  target=substitutions.get(q["frame"]["key"])
  if target:
   for j,z in enumerate(m):
    if z["source"]==target[0] and z["frame"]["key"]==target[1] and (target[0]!="movement-v50" or z["part"]==("crouch" if target[1]==106 else "landing")):
     return process(z,Image.open(P/f"{j}.png").convert("RGBA"))
 if neutral(q):return exact_neutral(q)
 # source frame -> body-normalized pose
 a=np.asarray(im).copy();alpha=a[:,:,3]>95;ys,xs=np.where(alpha);bb=(int(xs.min()),int(ys.min()),int(xs.max()+1),int(ys.max()+1))
 # player scale from original rendering, target reference near 216 body pixels.
 # all frames preserve world anchor relative to their original sprite.
 sc=float(q['scale'])/.9
 # prefer stable density for reference-led atlases. Compress transverse bulk
 # to match the screenshot's taller, thinner silhouette.
 old=q['source']=="moveset-v49" and q['frame']['key'] in OLD_KEYS or q['source']=="air-combo-v44" and q['index'] in [2,3,7,8,12,13]
 sx=sc*(.86 if old else .92);sy=sc*(.94 if old else 1)
 # cap dimensions so old giant source cels do not overwhelm the reference
 clip=q['clip'];source=q['source']
 # identify stance vs folded / reclined posture
 folded=any(k in clip.lower() for k in ['air','crouch','jump','landing','slam','knock','stagger','upward','recovery','sweep','backdash','pursuit','rush'])
 if source=="movement-v50" and q['part'] in ['sprint','startRun','stopRun']:folded=True
 # waist estimate from shirt's yellow region
 _,yellow,blue,_=masks(a)
 yy,xx=np.where(yellow)
 bbcs=[z for z in comp(cv2.dilate(blue.astype(np.uint8),np.ones((5,5),np.uint8))) if z[1][-1]>35]
 if bbcs:
  k,st,ctr,labels=max(bbcs,key=lambda z:z[1][-1])
  by,bx=np.where(blue&(labels==k));waist=int(np.percentile(by,4))-3
 else:waist=int(bb[1]+(bb[3]-bb[1])*.43)
 waist=int(np.clip(waist,bb[1]+(bb[3]-bb[1])*.32,bb[1]+(bb[3]-bb[1])*.53))
 # transform along the waist line so the legs retain the screenshot's
 # long-trouser silhouette rather than shrinking into the older blocky form.
 if not folded and not old and bb[3]-bb[1]>120 and bb[3]>waist+20 and waist>bb[1]+20 and clip not in ["body","upper","heavyLauncher","heavy","spiritPunch"]:
  hh=bb[3]-bb[1];target=min(225,max(195,hh*sy));upper=(waist-bb[1])*sy*.87
  upper=min(target*.48,max(target*.30,upper));lo=target-upper
  sy1=upper/max(1,waist-bb[1]);sy2=lo/max(1,bb[3]-waist)
 else:sy1=sy2=sy
 # preserve the exact selected source pivot in transformed local coordinates.
 crop=im.crop(bb);wy=max(0,min(crop.height,waist-bb[1]));width=max(1,round(crop.width*sx))
 if 0<wy<crop.height:
  up=crop.crop((0,0,crop.width,wy)).resize((width,max(1,round(wy*sy1))),Image.Resampling.NEAREST)
  low=crop.crop((0,wy,crop.width,crop.height)).resize((width,max(1,round((crop.height-wy)*sy2))),Image.Resampling.NEAREST)
  out=Image.new('RGBA',(width,up.height+low.height));out.alpha_composite(up,(0,0));out.alpha_composite(low,(0,up.height))
 else:out=crop.resize((width,max(1,round(crop.height*sy))),Image.Resampling.NEAREST)
 # preserve reference head for all suitable front profile cels.
 # For rear turn and fallen reactions retain the original view, recolored offline.
 box=locate(np.asarray(out))
 manual=OLD_HEAD.get(q['frame']['key']) if source=="moveset-v49" else None
 if manual:
  def ty(y):
   rel=y-bb[1]
   return round(rel*sy1 if y<waist else (waist-bb[1])*sy1+(y-waist)*sy2)
  box=(round((manual[0]-bb[0])*sx),ty(manual[1]),round((manual[2]-bb[0])*sx),ty(manual[3]))
 use=box is not None and (source in ["moveset-v49","air-combo-v44","user-reference","spirit-gun-v48","spirit-shotgun-v48","movement-v24"] or clip in ["sprint","jumpRise","jumpFall","backdash"]) and not (clip in ['knockback','knockdown','stagger','upward','recovery','guardHit'] or (q.get('part')=='turn' and 2<=q.get('index',0)<=8))
 if use:
  x0,y0,x1,y1=box;bw=x1-x0;bh=y1-y0
  # skip false detections (energy glow or a wrist band)
  if 23<=bw<=85 and y0<out.height*.52:
   # Use the screenshot head, fitted to the pose's original hair/neck
   # extent. The original neckline stays intact (no rectangular erasure).
   arr=np.asarray(out).copy()
   mx=(x0+x1)/2;ycut=y1
   headw=max(24,min(46,bw)) if old else max(24,bw)
   headh=max(24,min(41,bh+3)) if old else max(24,bh+3)
   qhead=head.resize((headw,headh),Image.Resampling.NEAREST)
   if q.get('part')=='turn' and q.get('index',0)>8:qhead=qhead.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
   if old and q['frame']['key'] in [42,59,68,69]:qhead=qhead.rotate(12,Image.Resampling.NEAREST,expand=True)
   px=round(mx-qhead.width/2);py=round(ycut-qhead.height+2)
   # Build an overlay mask. Remove the old hairstyle only in the upper
   # region, where it protrudes past the reference pompadour.
   layer=Image.new('RGBA',out.size);layer.alpha_composite(qhead,(px,py))
   la=np.asarray(layer);yy,xx=np.meshgrid(np.arange(out.height),np.arange(out.width),indexing='ij')
   r,g,b=[arr[:,:,i].astype(int) for i in range(3)]
   oldhair=((r+g+b<175)|((g>r*1.35)&(b>r*1.15)&(b>g*.5)))&(arr[:,:,3]>90)
   mask=oldhair&(xx>=x0-3)&(xx<x1+3)&(yy>=y0-3)&(yy<y0+bh*.62)&(la[:,:,3]<40)
   if old:
    # Earlier coarse head didn't match. Remove its silhouette above the
    # jaw while protecting the bottom of the original neck.
    mask |= (xx>=x0)&(xx<x1)&(yy>=y0)&(yy<y1-8)&(la[:,:,3]<40)&(arr[:,:,3]>90)
    mask |= (xx>=x0-9)&(xx<x1+9)&(yy>=y0-10)&(yy<y0+bh*.43)&(la[:,:,3]<60)

   arr[mask]=0
   out=Image.fromarray(arr);out.alpha_composite(layer)
   ax=(q['frame']['ax']-bb[0])*sx
  else:ax=(q['frame']['ax']-bb[0])*sx
 else:ax=(q['frame']['ax']-bb[0])*sx
 if old:
  ar=np.asarray(out).copy();_,_,navy,_=masks(ar)
  yy,xx=np.where(navy)
  if len(xx)>100:
   # Subtle high-pass reference cloth detail within original navy shapes.
   # This preserves the illustrator's actual folds and pose silhouettes.
   tex=np.asarray(ref.crop((0,80,ref.width,216))).astype(np.float32)
   lum=tex[:,:,:3].mean(2)
   high=lum-cv2.GaussianBlur(lum,(0,0),2.4)
   h,w=ar.shape[:2]
   u=((np.arange(w)-xx.min())/max(1,xx.max()-xx.min())*(tex.shape[1]-1)).clip(0,tex.shape[1]-1).astype(int)
   v=((np.arange(h)-yy.min())/max(1,yy.max()-yy.min())*(tex.shape[0]-1)).clip(0,tex.shape[0]-1).astype(int)
   hh=high[v[:,None],u[None,:]]
   ar[navy,:3]=np.clip(ar[navy,:3].astype(float)+hh[navy,None]*.25,0,255).astype(np.uint8)
   out=Image.fromarray(ar)
 # Standing Spirit Gun shares the exact screenshot's trousers, sash, shoes
 # and stance. Keep independent illustrated arm pose and collar.
 if (source=="spirit-gun-v48" and 4<=q["index"]<=15) or (source=="moveset-v49" and 74<=q["frame"]["key"]<=79):
  ar=np.asarray(out);_,shirt,navy,_=masks(ar);yy,xx=np.where(navy)
  if len(yy)>100:
   ys,xs=np.where(shirt)
   good=(abs(xs-ax)<36)&(ys<out.height*.55)
   seam=int(np.percentile(ys[good],97))+2 if np.count_nonzero(good)>20 else int(np.percentile(yy,5))-3
   waist2=int(np.clip(seam,out.height*.28,out.height*.49))
   lower=ref.crop((0,80,ref.width,216))
   left=round(ax-ref.width/2);newleft=max(0,-left)
   canvas=Image.new("RGBA",(max(out.width+newleft,left+newleft+lower.width),max(waist2+lower.height,waist2+1)))
   canvas.alpha_composite(lower,(left+newleft,waist2-3));
   canvas.alpha_composite(out.crop((0,0,out.width,min(out.height,waist2+2))),(newleft,0));out=canvas;ax+=newleft
 out=reference_palette(out)
 # Remove isolated residual pixels left from an old hair outline; keep real
 # detached effects if they occupy more than a few pixels.
 ar=np.asarray(out).copy();ar[ar[:,:,3]<95]=0;n,labels,stats,_=cv2.connectedComponentsWithStats((ar[:,:,3]>80).astype(np.uint8),8)
 for i in range(1,n):
  if stats[i,cv2.CC_STAT_AREA]<13:ar[labels==i]=0
  elif stats[i,cv2.CC_STAT_AREA]<100:
   pts=ar[labels==i,:3]
   if pts.mean()<55:ar[labels==i]=0
 out=Image.fromarray(ar)
 return out,ax,box
# Pack cropped matched cels into 2048px pages with one transparent pixel
# on every edge. Duplicate held keys reuse the identical texture rectangle.
import hashlib
poses={};slots={};pages=[];sheet=None;x=y=row=0
def add_page():
 global sheet,x,y,row
 sheet=Image.new('RGBA',(2048,2048));pages.append(sheet);x=y=2;row=0
add_page()
for i,q in enumerate(m):
 im=Image.open(P/f'{i}.png').convert('RGBA')
 if not im.getbbox():continue
 art,anchor,_=process(q,im)
 bounds=art.getbbox()
 if not bounds:continue
 art=art.crop(bounds);anchor-=bounds[0]
 # fit pose footprint within the original game scale envelope
 # (smears/uppercuts may be tall, but do not enlarge crouched poses).
 if art.height>233 or art.width>300:
  factor=min(233/art.height,300/art.width);art=art.resize((round(art.width*factor),round(art.height*factor)),Image.Resampling.NEAREST);anchor*=factor
 digest=hashlib.sha256(art.tobytes()+str(art.size).encode()).hexdigest()
 if digest not in slots:
  if x+art.width+2>2048:x=2;y+=row+2;row=0
  if y+art.height+2>2048:add_page()
  sheet.alpha_composite(art,(x,y));slots[digest]=[len(pages)-1,x,y,art.width,art.height]
  x+=art.width+2;row=max(row,art.height)
 # exact visual pointer tip, derived only from the actual drawn pose.
 ar=np.asarray(art);_,_,_,skin=masks(ar)
 skin[int(art.height*.69):]=False
 ys,xs=np.where(skin)
 tip=[round(float(xs.max()-anchor),1),round(float(np.median(ys[xs>=xs.max()-3])-art.height),1)] if len(xs) else None
 poses[q['key']]={'rect':slots[digest],'ax':round(anchor,2),'tip':tip,'neutral':neutral(q)}
for idx,im in enumerate(pages):
 # Preserve RGBA. Asset pages contain only cropped, user-authorized pixel art.
 im.save(ASSETS/f'yusuke-identity-v51-{idx}.png',optimize=True)
manifest={'count':len(poses),'unique':len(slots),'pages':len(pages),'poses':poses}
(ASSETS/'identity-v51.json').write_text(json.dumps(manifest,separators=(',',':'))+'\n')
print('reference-lock',len(poses),'mapped frames,',len(slots),'unique images,',len(pages),'pages')
# A review contact sheet: the exact reference first, then before/after
# samples of every active animation family.
samples=[]
seen=set()
for i,q in enumerate(m):
 k=q.get('part') if q['source']=="movement-v50" else q['clip']
 if k in seen:continue
 if q['index']<2 and k not in ['idle','crouch','guard','recovery']:continue
 seen.add(k);samples.append((i,q))
cols=5;out=Image.new('RGB',(cols*235,math.ceil((len(samples)+1)/cols)*260),(32,44,59));d=ImageDraw.Draw(out)
def paint(im,j,label):
 a=im.copy();a.thumbnail((228,235));x=j%cols*235;y=j//cols*260;out.paste(a,(x+(235-a.width)//2,y+235-a.height),a);d.text((x+4,y+239),label[:32],fill='white')
paint(ref,0,"EXACT USER REFERENCE")
for j,(i,q) in enumerate(samples,1):
 art,_,_=process(q,Image.open(P/f'{i}.png').convert('RGBA'));paint(art.crop(art.getbbox()),j,q.get('part') if q['source']=="movement-v50" else q['clip'])
out.save('/tmp/identity51-final-review.jpg')
