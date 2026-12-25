"""Original 2D anime spirit illumination; no physical simulation."""
from PIL import Image,ImageDraw,ImageFilter
import math,random, pathlib
import numpy as np
N=256;root=pathlib.Path(__file__).resolve().parents[1]
atlas=Image.new('RGBA',(N*8,N*6))
Y,X=np.mgrid[-128:128,-128:128]
def glow(cx,cy,rx,ry,strength=1):
 r=np.sqrt(((X-(cx-128))/rx)**2+((Y-(cy-128))/ry)**2)
 a=(np.exp(-r*r*2.8)*np.clip((1.55-r)*2.1,0,1)*185*strength).clip(0,255)
 v=np.zeros((N,N,4),dtype=np.uint8)
 v[:,:,0]=np.clip(35+110*np.exp(-r*r*5),0,255)
 v[:,:,1]=np.clip(148+95*np.exp(-r*r*5),0,255)
 v[:,:,2]=255;v[:,:,3]=a.astype(np.uint8)
 return Image.fromarray(v)
def electric(d,cx,cy,r,frame,alpha=210,count=6):
 rng=random.Random(4800+frame)
 for i in range(count):
  a=(i/count)*math.tau+frame*.4;dist=r*(1.05+rng.random()*.2)
  pts=[]
  for k in range(5):
   rr=dist+k*r*.24;aa=a+rng.uniform(-.17,.17)
   pts.append((cx+rr*math.cos(aa),cy+rr*math.sin(aa)))
  d.line(pts,fill=(28,119,250,int(alpha*.62)),width=5,joint='curve')
  d.line(pts,fill=(182,247,255,alpha),width=2,joint='curve')
def orb(im,cx,cy,r,frame,alpha=255):
 im.alpha_composite(glow(cx,cy,r*1.9,r*1.9,.85))
 d=ImageDraw.Draw(im)
 d.ellipse((cx-r,cy-r,cx+r,cy+r),fill=(110,215,255,alpha))
 d.ellipse((cx-r*.80,cy-r*.80,cx+r*.80,cy+r*.80),fill=(206,245,255,alpha))
 d.ellipse((cx-r*.60,cy-r*.60,cx+r*.60,cy+r*.60),fill=(243,252,255,alpha))
 electric(d,cx,cy,r,frame,190,5)
def ray(d,x,y,a,length,width,c):
 vx=math.cos(a);vy=math.sin(a);px=-vy;py=vx
 d.polygon([(x,y),(x+length*.32*vx+width*px,y+length*.32*vy+width*py),(x+length*vx,y+length*vy),(x+length*.32*vx-width*px,y+length*.32*vy-width*py)],fill=c)
for row in range(6):
 for f in range(8):
  p=f/7;im=Image.new('RGBA',(N,N));rng=random.Random(480+row)
  if row==0:
   orb(im,128,128,30+3*math.sin(f*.8),f)
   d=ImageDraw.Draw(im);electric(d,128,128,35,f,175,3)
  elif row==1:
   # Aura is a luminous silhouette halo read behind the figure, not a solid bubble.
   im.alpha_composite(glow(128,130,92,115,.65))
   # Soft cyan halo concentrated just outside the figure's body.
   rr=np.sqrt((X/78)**2+((Y-2)/105)**2)
   band=np.clip(np.exp(-((rr-.78)*4.6)**2)*112,0,255).astype(np.uint8)
   ring=np.zeros((N,N,4),dtype=np.uint8);ring[:,:,:3]=(76,185,255);ring[:,:,3]=band
   im.alpha_composite(Image.fromarray(ring))
   d=ImageDraw.Draw(im)
   for i in range(8):
    a=math.tau*i/8+f*.12
    x=128+math.cos(a)*61;y=128+math.sin(a)*93
    pts=[(x,y),(x+math.cos(a+.3)*11,y+math.sin(a+.3)*11),(x+math.cos(a-.25)*26,y+math.sin(a-.25)*26)]
    d.line(pts,fill=(94,213,255,100),width=3)
  elif row==2:
   im.alpha_composite(glow(154,128,62,51,.9))
   d=ImageDraw.Draw(im)
   # trailing ink strokes and white-blue sphere, not a pointed solid missile.
   for i in range(7):
    yy=128+(i-3)*9+math.sin(f*.9+i)*4
    ray(d,145,yy,math.pi+(.05*(i-3)),rng.randint(74,124),3+rng.random()*3,(36,146,255,170))
    ray(d,150,yy,math.pi+(.03*(i-3)),rng.randint(41,91),1.4,(194,244,255,200))
   orb(im,158,128,32+2*math.sin(f*.9),f)
  elif row==3:
   # Anime impact bloom expands into tapering white-blue energy marks.
   r=20+64*p;fade=(1-p)**.85
   im.alpha_composite(glow(128,128,r*1.65,r*1.65,fade))
   d=ImageDraw.Draw(im)
   for i in range(12):
    a=math.tau*i/12+rng.uniform(-.17,.17)
    ray(d,128,128,a,(45+85*p)*rng.uniform(.64,1),rng.uniform(5,12)*fade,(44,166,255,int(220*fade)))
    ray(d,128,128,a,(33+64*p)*rng.uniform(.7,1),3*fade,(221,251,255,int(255*fade)))
   if f<4:orb(im,128,128,18+12*p,f,int(255*fade))
  elif row==4:
   # Broad expressive fan: the extra rays are strictly drawn imagery.
   fade=(1-p)**.8
   im.alpha_composite(glow(77,128,49+28*p,40+38*p,fade))
   d=ImageDraw.Draw(im)
   for i in range(13):
    a=(i-6)*.125+rng.uniform(-.045,.045)
    length=(64+107*p)*rng.uniform(.66,1)
    ray(d,63,128,a,length,3.5+6*fade,(31,148,255,int(210*fade)))
    ray(d,67,128,a,length*.90,2.1+2*fade,(205,250,255,int(255*fade)))
   if f<3:orb(im,66,128,19+8*p,f,int(255*fade))
  else:
   # Little drifting spirit-light dash, for the already-existing fantasy volley.
   im.alpha_composite(glow(142,128,41,22,.7))
   d=ImageDraw.Draw(im);ray(d,148,128,math.pi,82,5,(54,192,255,180));ray(d,154,128,math.pi,56,2,(229,255,255,245))
   orb(im,154,128,13,f)
  atlas.paste(im,(f*N,row*N))
atlas.save(root/'characters/yusuke/spirit-illumination-v48.png',optimize=True)
print('48 original anime light cels')
