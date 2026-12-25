"""Expand the existing artist's motion cels with offline, alpha-safe in-betweens.
The source drawings are retained, and interpolated positions never alter game physics.
Requires Pillow, NumPy and OpenCV (offline development only).
"""
from pathlib import Path
from PIL import Image,ImageDraw
import cv2,numpy as np,json,math
P=Path(__file__).resolve().parents[1]/'characters/yusuke'
S=256
def tiles(n,cols,rows,count=None):
    a=Image.open(P/n).convert('RGBA');w,h=a.size
    return [a.crop((round(i%cols*w/cols),round(i//cols*h/rows),round((i%cols+1)*w/cols),round((i//cols+1)*h/rows))) for i in range(count or cols*rows)]
def normalize(im,scale=1):
    # Preserve each key's body height and centre; never normalize crouches
    # or airborne tucked knees to the height of a standing character.
    if im.size!=(S,S):
        im=im.resize((S,S),Image.Resampling.NEAREST)
    if scale!=1:
        im=im.resize((round(S*scale),round(S*scale)),Image.Resampling.NEAREST)
    # Uniform floor baseline on the transparent cel, not a bounding fit.
    a=Image.new('RGBA',(S,S));a.alpha_composite(im,((S-im.width)//2,S-im.height))
    # Remove pale source outlines only near transparent pixels. Interior
    # highlights are unchanged; source character shading is preserved.
    q=np.asarray(a).copy();rgb=q[:,:,:3].astype(np.int16)
    gray=(rgb.min(2)>=135)&((rgb.max(2)-rgb.min(2))<50)
    clear=(q[:,:,3]<32).astype(np.uint8)
    kernel=np.array([[0,0,1,0,0],[0,1,0,1,0],[1,0,0,0,1],[0,1,0,1,0],[0,0,1,0,0]],np.uint8)
    fringe=gray&(cv2.filter2D(clear,-1,kernel,borderType=cv2.BORDER_CONSTANT)>=2)
    q[fringe]=0
    return Image.fromarray(q)
def tween(a,b,t):
    x=np.asarray(a).copy();y=np.asarray(b).copy()
    def gray(z):
        rgb=(z[:,:,:3].astype(np.float32)*z[:,:,3:4]/255).astype(np.uint8)
        return cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY)
    xx,yy=np.meshgrid(np.arange(S,dtype=np.float32),np.arange(S,dtype=np.float32))
    f=cv2.calcOpticalFlowFarneback(gray(x),gray(y),None,.5,4,19,4,7,1.5,0)
    g=cv2.calcOpticalFlowFarneback(gray(y),gray(x),None,.5,4,19,4,7,1.5,0)
    # Limit warps to the adjacent pose neighbourhood to prevent stretched pixels
    # and choose a single colour per pixel (no ghosted double silhouettes).
    f=np.clip(f,-40,40);g=np.clip(g,-40,40)
    xa=cv2.remap(x,xx-f[:,:,0]*t,yy-f[:,:,1]*t,cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT)
    yb=cv2.remap(y,xx-g[:,:,0]*(1-t),yy-g[:,:,1]*(1-t),cv2.INTER_NEAREST,borderMode=cv2.BORDER_CONSTANT)
    # Nearest key supplies the colour. The second occlusion-aware map fills
    # only new pixels where the nearer drawing was transparent.
    first,second=(xa,yb) if t<=.5 else (yb,xa)
    # Use a binary/soft coverage decision so contours remain sharp.
    alpha=(xa[:,:,3].astype(np.float32)*(1-t)+yb[:,:,3].astype(np.float32)*t)
    result=first.copy()
    # Occlusion boundaries may move by a whole limb between illustrated
    # poses. Never union two silhouettes: that produced extra boots in
    # the braking in-between. Fill tiny holes only inside the nearer mask.
    solid=(first[:,:,3]>100).astype(np.uint8)
    filled=cv2.morphologyEx(solid,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
    missing=(solid==0)&(filled>0)&(second[:,:,3]>100)
    result[missing]=second[missing]
    result[result[:,:,3]<100]=0
    # Only keep the main silhouette and intentional nearby parts. Remove
    # tiny warp dust without clipping boots, belt tails, or hands.
    n,labels,stats,_=cv2.connectedComponentsWithStats((result[:,:,3]>100).astype(np.uint8),8)
    for i in range(1,n):
        if stats[i,cv2.CC_STAT_AREA]<7:result[labels==i]=0
    return Image.fromarray(result)
def expand(seq,between=1,loop=False):
    out=[]
    for i,a in enumerate(seq):
        out.append(a)
        if i+1<len(seq) or loop:
            b=seq[(i+1)%len(seq)]
            for j in range(1,between+1):out.append(tween(a,b,j/(between+1)))
    return out
def seq(n,c,r,count=None):return [normalize(i) for i in tiles(n,c,r,count)]
idle=seq('yusuke_idle_12frames.png',6,2)
walk=seq('yusuke_walk_forward_v33_18frames.png',6,3)
back=seq('yusuke_walk_backward_turn_12frames.png',6,2)
run=seq('yusuke_run_dash_12frames.png',6,2)
crouch=seq('yusuke_crouch_crouchwalk_10frames.png',5,2)
jump=seq('yusuke_jump_landing_14frames.png',4,4,14)
dodge=seq('yusuke_dodge_quickstep_8frames.png',4,2)
# Actual artist's cels remain the base. Transition strips include new in-between
# images between existing idle, directional contacts, and recovery drawings.
# Avoid traversing the whole walk cycle before the first step.
groups={
 'idle':expand(idle,1,True),
 'forward':expand(walk,1,True),
 'retreat':expand(back[:6],2,True),
 'sprint':expand(run[:6],3,True),
 'crouch':expand(crouch[:5],1),
 'crouchWalk':expand(crouch[5:],2,True),
 'turn':expand(back[6:],1),
 'startWalk':expand([idle[0],walk[0],walk[1],walk[2]],1),
 'startRun':expand([idle[0],run[0],run[1],run[2]],1),
 'stopWalk':expand([walk[15],walk[16],walk[17],idle[0]],1),
 'stopRun':expand([run[4],run[5],walk[16],idle[0]],1),
 'jumpRise':expand([jump[i] for i in (2,3,4,5,6,7)],1),
 'jumpFall':expand([jump[i] for i in (7,8,9,10,11)],1),
 'landing':expand([jump[i] for i in (11,12,13)],2),
 'backdash':expand(dodge,1),
}
# Share a compact texture pair, each under the widely supported 4096 limit.
meta={}
for name,keys in [('locomotion',['idle','forward','retreat','sprint','crouch','crouchWalk']),('transitions',['turn','startWalk','startRun','stopWalk','stopRun','jumpRise','jumpFall','landing','backdash'])]:
    frames=[];cols=12
    for key in keys:
        start=len(frames);frames.extend(groups[key]);meta[key]={'sheet':name,'start':start,'count':len(groups[key]),'feet':[S-(im.getbbox() or (0,0,0,S))[3] for im in groups[key]]}
    rows=math.ceil(len(frames)/cols)
    target=Image.new('RGBA',(S*cols,S*rows))
    for i,im in enumerate(frames):target.alpha_composite(im,((i%cols)*S,i//cols*S))
    target.save(P/f'yusuke-motion-{name}-v50.png',optimize=True)
    print(name,len(frames),target.size)
(P/'motion-v50.json').write_text(json.dumps({'cell':S,'cols':12,'clips':meta},indent=2)+'\n')
# Offline quality review strip at original scale.
out=Image.new('RGB',(1024,math.ceil(len(groups)*4/4)*276),(28,40,54))
d=ImageDraw.Draw(out)
for y,(key,frames) in enumerate(groups.items()):
    for j,i in enumerate([0,len(frames)//3,2*len(frames)//3,len(frames)-1]):
        im=frames[i];out.paste(im,(j*S,y*276),im);d.text((j*S+3,y*276+254),f'{key} {i}',fill='white')
out.save('/tmp/motion-v50-review.jpg')
