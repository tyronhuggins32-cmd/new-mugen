"""Assemble pose strips from the creator's existing transparent art.
Fixed scale per source, deliberately held cels, no live image transformation.
"""
from PIL import Image
from pathlib import Path
from functools import lru_cache
P=Path(__file__).resolve().parents[1]/'characters/yusuke'
W,H=320,256
@lru_cache(None)
def cel(filename,cols,rows,k):
 im=Image.open(P/filename).convert('RGBA');w,h=im.size
 return im.crop((k%cols*w//cols,k//cols*h//rows,(k%cols+1)*w//cols,(k//cols+1)*h//rows))
def get(n,c,r,k,scale=1,shift=0):
 im=cel(n,c,r,k); im=im.crop(im.getbbox())
 # Classic expansion art has white-grey hair highlights. Bring them back
 # to the supplied teal palette, preserving its facial outline and eyes.
 if 'combat-expansion' in n or 'power-kick' in n or ('air_combo' in n and k in [2,3,7,8,12,13]):
  pix=im.load()
  for y in range(min(im.height,round(im.height*.22))):
   for x in range(im.width):
    rr,gg,bb,aa=pix[x,y]
    if aa>160 and 55<rr<220 and max(rr,gg,bb)-min(rr,gg,bb)<35 and gg>=rr*.95:
     v=min(150,int((rr+gg+bb)/3*.65));pix[x,y]=(int(v*.28),v,int(v*.80),aa)
 im=im.resize((round(im.width*scale),round(im.height*scale)),Image.Resampling.NEAREST)
 out=Image.new('RGBA',(W,H));out.alpha_composite(im,((W-im.width)//2+shift,244-im.height));return out
def idle(k=0):return get('yusuke_spirit_gun_v48_20frames.png',5,4,k)
def exp(k,shift=0):return get('yusuke-combat-expansion.png',4,3,k,1.12,shift)
def crouch(k):return get('yusuke_crouch_crouchwalk_10frames.png',5,2,k,.92)
def dash(k):return get('yusuke_dash_v24_18frames.png',6,3,k,.83)
def kick(k):return get('yusuke-power-kick.png',4,2,k,1.14)
def air(k):return get('yusuke_air_combo_16frames.png',4,4,k,.83 if k in [2,3,7,8,12,13] else .92)
def jump(k):return get('yusuke_jump_landing_14frames.png',4,4,k,.92)
def square(k):return get('yusuke_square_master_v36_30frames.png',6,5,k,1)
def airborne_gun(k):
 upper=idle(k);lower=air(4)
 # Match the waistband, keep the reference outfit's drawn fabric folds.
 # Locate navy cloth near the lower body's upper half for placement.
 def waist(im):
  for y in range(80,175):
   if sum(1 for x in range(95,226) if (lambda p:p[3]>100 and p[2]>p[0]*1.3 and p[2]>p[1]*1.07 and p[2]<150)(im.getpixel((x,y))))>24:return y
  return 142
 a,b=waist(upper),waist(lower)
 # For the fixed airborne pose we align along the same waist centre.
 result=Image.new('RGBA',(W,H));result.alpha_composite(lower.crop((0,b,W,H)),(0,b));result.alpha_composite(upper.crop((0,0,W,a+3)),(0,b-a));return result
strips={
 'sweep':[crouch(0),crouch(2),exp(2),exp(5,14),exp(5,14),exp(10),crouch(1),idle()],
 'rushPunch':[dash(2),dash(4),exp(0),square(3),square(3),square(4),dash(15),idle()],
 'rushKick':[dash(2),dash(4),kick(1),kick(2),kick(3),kick(5),kick(6),idle()],
 'counter':[idle(),exp(8),exp(0),square(9),square(9),square(10),idle(2),idle()],
 'airHeavy':[air(4),air(10),air(11),air(12),air(13),air(14),air(15),air(5)],
 'airSlam':[air(1),jump(6),exp(6),air(11),exp(10),exp(10),jump(12),idle()],
 'airGun':[air(0),air(4),airborne_gun(4),airborne_gun(6),airborne_gun(8),airborne_gun(11),air(5),air(15)],
 'pursuit':[jump(1),jump(2),jump(3),exp(6),air(0),air(1),air(4),air(5)],
 'awaken':[idle(),exp(8),crouch(1),crouch(2),exp(3),exp(3),idle(2),idle()],
 'super':[idle(),idle(2),idle(4),idle(6),idle(8),idle(10),idle(11),idle(15)],
 'body':[idle(),kick(1),kick(2),kick(3),kick(3),kick(6),idle(2),idle()],
 'upper':[idle(),square(6),square(7),square(9),square(9),square(10),square(11),idle()],
}
out=Image.new('RGBA',(W*8,H*len(strips)))
for r,(name,frames) in enumerate(strips.items()):
 for k,im in enumerate(frames):out.alpha_composite(im,(k*W,r*H))
out.save(P/'yusuke_moveset_v49_96slots.png',optimize=True)
print('12 sequences / 96 slots, existing creator poses and newly composed airborne Spirit pose')
