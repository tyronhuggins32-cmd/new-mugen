"""Original arcade effect cels and repacked existing creator sprite art.
No external assets, no simulation or gameplay changes."""
from PIL import Image, ImageDraw
import math, random, pathlib, json, re
ROOT=pathlib.Path(__file__).resolve().parents[1]; ART=ROOT/'characters/yusuke'
N=192; atlas=Image.new('RGBA',(N*8,N*8))
def poly(d,points,color): d.polygon([(round(x),round(y)) for x,y in points],fill=color)
def star(d,x,y,r,sides,rotation,col,ratio=.23,stretch=1):
    pts=[]
    for k in range(sides*2):
        a=rotation+k*math.pi/sides; q=r*(1 if k%2==0 else ratio)
        pts.append((x+math.cos(a)*q*stretch,y+math.sin(a)*q))
    poly(d,pts,col)
def shard(d,x,y,a,l,w,color):
    vx,vy=math.cos(a),math.sin(a);px,py=-vy,vx
    poly(d,[(x,y),(x+vx*l*.28+px*w,y+vy*l*.28+py*w),(x+vx*l,y+vy*l),(x+vx*l*.28-px*w,y+vy*l*.28-py*w)],color)
for row in range(8):
  for f in range(8):
    im=Image.new('RGBA',(N,N));d=ImageDraw.Draw(im);p=f/7; fade=max(0,1-p);rng=random.Random(4700+row)
    x=y=96
    if row in (0,1,2,3,5):
      warm=row in (0,1); color=(255,132,43) if warm else (48,173,255); dark=(114,44,90) if warm else (27,64,161); lit=(255,238,154) if warm else (168,250,255)
      radius=(38+48*p)*(1.12 if row==1 else .86 if row==2 else 1)
      if row==2:
        for i in range(3): d.arc((x-radius+i*5,y-radius+i*5,x+radius-i*5,y+radius-i*5),-95,95,fill=(*color,round(220*fade)),width=4)
      if f<=3:
        star(d,x,y,radius,9 if row!=1 else 11,.28+row*.12,(*dark,round(220*fade)),.17)
        star(d,x,y,radius*.83,8,.31+row*.14,(*color,round(255*fade)),.21)
        star(d,x,y,radius*.59,6,.5,(*lit,round(255*fade)),.24)
        star(d,x,y,radius*.37,5,.35,(255,255,247,round(255*fade)),.30)
      for i in range(12 if row==1 else 8):
        a=rng.uniform(0,math.tau); rr=12+radius*(.20+.9*p)*rng.uniform(.6,1.0)
        sx=x+rr*math.cos(a);sy=y+rr*math.sin(a)
        shard(d,sx,sy,a,(14+24*fade)*rng.uniform(.6,1),2.3+2*fade,(*color,round(235*fade)))
        if f<6: shard(d,sx,sy,a,10+12*fade,1.2,(*lit,round(255*fade)))
      if row==5:
        for ang in [-.47,-.22,0,.22,.47]:
          shard(d,74,96,ang,65+23*p,7*fade+1,(*color,round(230*fade)))
          shard(d,78,96,ang,46+23*p,3*fade+1,(*lit,round(255*fade)))
    elif row==4:
      # Traveling supernatural spirit light: discrete cel silhouette + electric ink.
      jitter=math.sin(f*1.9); pts=[(8,96),(43,75+jitter*3),(30,66),(89,62),(69,46),(126,61),(159,80),(181,96),(159,113),(116,134),(72,121),(38,130),(53,110)]
      poly(d,pts,(17,59,145,230));poly(d,[(19,96),(71,77),(57,69),(129,70),(169,96),(128,121),(55,121),(76,109)],(32,165,246,255))
      poly(d,[(57,96),(104,80),(145,81),(163,96),(144,111),(101,109)],(159,246,255,255))
      poly(d,[(87,96),(130,87),(153,96),(130,104)],(255,255,255,255))
      for k in range(4):
        a=(k-1.5)*.23;shard(d,70-k*9,69+k*16,math.pi+a,22+7*jitter,1.7,(85,222,255,205))
    elif row==6:
      # Low rooftop dust with hard-edged anime cloud cels and little particles.
      for k in range(9):
        dx=(k-4)*13*(.65+p);dy=-abs(math.sin(k*1.2))*p*15;rr=7+6*math.sin(math.pi*p)
        d.ellipse((x+dx-rr,y+dy-rr*.45,x+dx+rr,y+dy+rr*.45),fill=(111,151,172,round(135*fade)))
      for k in range(5):
        dx=rng.uniform(-60,60)*p;dy=-rng.uniform(9,32)*p
        d.rectangle((x+dx,y+dy,x+dx+2,y+dy+2),fill=(199,216,223,round(180*fade)))
    else:
      # Charging sparkle loop, never a full-body flash.
      rr=20+7*math.sin(f*math.pi/4)
      for k in range(7):
        a=(k/7+f/16)*math.tau
        shard(d,x+math.cos(a)*rr,y+math.sin(a)*rr,a,18,2,(69,209,255,215))
      star(d,x,y,30,6,f*.21,(40,143,246,225),.3)
      star(d,x,y,17,5,f*.21,(182,255,255,255),.45)
      d.ellipse((92,92,100,100),fill='white')
    atlas.paste(im,(f*N,row*N))
atlas.save(ART/'arcade-vfx-v47.png',optimize=True)

# Preserve the original creator's body pixels, recover unavailable fallback
# files from already present poses, and keep superimposed energy separate.
gun=Image.open(ART/'spirit-gun-sprites.png').convert('RGBA')
def clean_gun(tile):
  pix=tile.load()
  for y in range(tile.height):
    for x in range(tile.width):
      r,g,b,a=pix[x,y]
      if x>tile.width*.80 and y<tile.height*.62 and a and ((b>150 and g>96 and b>r*1.13 and g>r*1.05) or (min(r,g,b)>219)):
        pix[x,y]=(0,0,0,0)
  # Match the dark navy of Tyron's idle reference. Keep the original
  # linework, skin, green cuffs, and transparency unchanged.
  for y in range(tile.height):
    for x in range(tile.width):
      r,g,b,a=pix[x,y]
      if a and b>45 and b>r*1.25 and b>g*1.12 and r<120 and g<135:
        pix[x,y]=(round(r*.84),round(g*.78),round(b*.88),a)
  return tile
def fit(tile,w=256,h=256,target=195,anchor=None):
  bbox=tile.getbbox()
  if not bbox: raise ValueError('empty source')
  crop=tile.crop(bbox); # one constant scale for the underlying source art
  scale=min(1.08, (w-18)/crop.width, (h-24)/crop.height)
  crop=crop.resize((max(1,round(crop.width*scale)),max(1,round(crop.height*scale))),Image.Resampling.NEAREST)
  out=Image.new('RGBA',(w,h))
  # Center on original body anchor, not on a bright supernatural trail.
  pivot=(anchor-bbox[0])*scale if anchor is not None else crop.width*.48
  out.alpha_composite(crop,(round(w/2-pivot),h-12-crop.height));return out
gunout=Image.new('RGBA',(1280,1024))
# 20 creator cels from the original 24-cell art, omitting the giant baked beams.
frames=json.loads(re.search(r'const V44_GUN_FRAMES=(\[.*?\]);',(ROOT/'yusuke-exact-reference-v15.js').read_text()).group(1))
order=[0,1,2,3,4,5,6,7,8,9,10,11,11,11,12,13,14,15,16,0]
for i,k in enumerate(order):
  v=frames[k];tile=gun.crop((v['x'],v['y'],v['x']+v['w'],v['y']+v['h']))
  # These precise creator crops omit the source sheet's long baked beams.
  tile=clean_gun(tile)
  gunout.alpha_composite(fit(tile,anchor=v['ax']),(i%5*256,i//5*256))
gunout.save(ART/'yusuke_spirit_gun_v45_20frames.png',optimize=True)
# Air cels: existing full-body creator poses selected into separate readable
# silhouettes, with airborne recovery cels from the supplied jumping sheet.
exp=Image.open(ART/'yusuke-combat-expansion.png').convert('RGBA')
jump=Image.open(ART/'yusuke_jump_landing_14frames.png').convert('RGBA')
premium=Image.open(ART/'yusuke-premium-movement-v8.png').convert('RGBA')
print('jump source',jump.size)
def tile_exp(k):return exp.crop((k%4*384,k//4*256,(k%4+1)*384,(k//4+1)*256))
# Use actual source art and distinguish the three existing air sequences.
out=Image.new('RGBA',(1024,1024))
# J=flight preparation/recovery drawn in the existing jump atlas; E=existing
# airborne attack cels. No standing stance during the airborne recovery.
order=[('J',4),('J',8),('P',3),('P',3),('J',7),('J',9),
       ('J',6),('P',4),('P',3),('J',8),
       ('J',5),('J',7),('E',7),('E',7),('J',8),('J',10)]
for i,(kind,k) in enumerate(order):
  tile=tile_exp(k) if kind=='E' else premium.crop((k%4*512,k//4*512,(k%4+1)*512,(k//4+1)*512)) if kind=='P' else jump.crop((k%4*256,k//4*256,(k%4+1)*256,(k//4+1)*256))
  out.alpha_composite(fit(tile,anchor=192 if kind=='E' else 256 if kind=='P' else 128),(i%4*256,i//4*256))
out.save(ART/'yusuke_air_combo_16frames.png',optimize=True)
print('Created 64 effects, 20 recropped Spirit Gun cels and 16 curated air cels.')
