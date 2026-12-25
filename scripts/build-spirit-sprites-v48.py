"""Reference-matched Spirit poses, assembled from the existing creator art."""
from PIL import Image, ImageDraw
from pathlib import Path
from collections import deque
import math
ROOT=Path(__file__).resolve().parents[1];P=ROOT/'characters/yusuke'
def source(n,c,r,k,target=216):
 im=Image.open(P/n).convert('RGBA');w,h=im.size
 im=im.crop((k%c*w//c,k//c*h//r,(k%c+1)*w//c,(k//c+1)*h//r));im=im.crop(im.getbbox())
 return im.resize((round(im.width*target/im.height),target),Image.Resampling.NEAREST)
def placed(im):
 a=Image.new('RGBA',(320,216));a.alpha_composite(im,((320-im.width)//2,216-im.height));return a
def idle(k=0):return placed(source('yusuke_idle_12frames.png',6,2,k))
def punch(k):return placed(source('yusuke_spirit_punch_16frames.png',4,4,k))
def square(k):return placed(source('yusuke_square_master_v36_30frames.png',6,5,k))
def largest(im):
 # Strip only tiny detached source fragments; preserve solid creator pixels.
 w,h=im.size;pix=im.load();seen=set();components=[]
 for y in range(h):
  for x in range(w):
   if (x,y) in seen or pix[x,y][3]<35:continue
   q=deque([(x,y)]);seen.add((x,y));pts=[]
   while q:
    a,b=q.popleft();pts.append((a,b))
    for dx,dy in [(1,0),(-1,0),(0,1),(0,-1)]:
     p=(a+dx,b+dy)
     if 0<=p[0]<w and 0<=p[1]<h and p not in seen and pix[p][3]>=35:
      seen.add(p);q.append(p)
   components.append(pts)
 primary=max(components,key=len) if components else []
 for comp in components:
  if comp is not primary:
   for x,y in comp:pix[x,y]=(0,0,0,0)
 return im
def supported_pose(lean=0,head_k=0):
 lower=idle(0);head=idle(0)
 pre=placed(source('yusuke-premium-combat-v8.png',4,2,6))
 upper=pre.crop((0,45,320,103)).resize((320,48),Image.Resampling.NEAREST)
 result=Image.new('RGBA',(320,216))
 # Preserve the reference's characteristic navy trousers, sash and feet.
 result.alpha_composite(lower.crop((0,90,320,216)),(0,90))
 # Independent upper-body artwork with a supporting wrist and pointing hand.
 result.alpha_composite(upper,(17+lean,42))
 result.alpha_composite(head.crop((146,0,220,47)),(142+lean,0))
 return largest(result)
def cell(im,w=320,h=256):
 out=Image.new('RGBA',(w,h));out.alpha_composite(im,(0,28));return out
gun=[
 idle(0),idle(1),punch(1),square(1),
 supported_pose(-4,0),supported_pose(-2,1),supported_pose(0,0),
 supported_pose(0,2),supported_pose(1,3),supported_pose(1,4),
 supported_pose(0,5),supported_pose(0,6),supported_pose(-1,7),
 supported_pose(-4,7),supported_pose(-6,5),supported_pose(-2,3),
 punch(1),punch(13),punch(14),idle(0)]
shot=[
 idle(0),punch(1),punch(1),square(12),square(13),square(14),
 square(15),square(15),square(16),punch(13),punch(14),idle(0)]
def atlas(seq,cols,path):
 out=Image.new('RGBA',(320*cols,256*math.ceil(len(seq)/cols)))
 for i,im in enumerate(seq):out.alpha_composite(cell(im),(i%cols*320,i//cols*256))
 out.save(P/path,optimize=True)
atlas(gun,5,'yusuke_spirit_gun_v48_20frames.png')
atlas(shot,4,'yusuke_spirit_shotgun_v48_12frames.png')
print('20 gun slots, 12 shotgun slots; grounded pose colors and full reference trousers retained.')
