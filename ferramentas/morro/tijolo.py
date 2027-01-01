# Tijolo baiano (bloco cerâmico laranja, com ranhuras e massa cinza escorrida). Grava c39/n39.
import os,random,numpy as np
from PIL import Image,ImageFilter
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../jogo/tex/');N=1024;rg=np.random.default_rng(8);R=random.Random(8)
def ru(s):
  k=N//s;a=rg.random((k,k));a=np.pad(a,1,mode='wrap');im=Image.fromarray((a*255).astype('u1')).resize(((k+2)*s,(k+2)*s),Image.BICUBIC);return np.asarray(im)[s:s+N,s:s+N]/255.
r4,r16,r64,r2=ru(4),ru(16),ru(64),ru(2);C=np.zeros((N,N,3));H=np.zeros((N,N));bw,bh=128,85.333
ma=np.array((150,143,132))[None,None]*(.80+.35*r16+.15*r4)[...,None];C[:]=ma;H[:]=.35+.25*r4+.2*r16
Y,X=np.mgrid[0:N,0:N]
for j in range(12):
  for i in range(8):
    x0=i*bw+(bw/2 if j%2 else 0)+R.uniform(-2,2);y0=j*bh+R.uniform(-1.5,1.5);m=5+R.uniform(0,3);lx=(X-x0)%N;ly=Y-y0;b=(lx>m)&(lx<bw-m+R.uniform(-1,2))&(ly>m)&(ly<bh-m)
    c=np.array(R.choice([(196,104,62),(204,112,66),(186,92,54),(210,122,78),(176,86,54),(200,108,70)]))*R.uniform(.88,1.08);g=.5+.5*np.cos(ly/bh*2*np.pi*7);k=(.80+.13*g+.22*(r16-.5)+.16*(r4-.5))[...,None]
    C[b]=(c*k)[b];H[b]=(.72+.16*g+.08*r4)[b]
sm=np.clip((r64*.55+r16*.45-.60)*6,0,1)[...,None]*.75;C=C*(1-sm)+ma*1.05*sm;H=H*(1-sm[...,0]*.5)+.30*sm[...,0]*(.6+.8*r4);C*=(1-.22*np.clip((r64-.55)*3,0,1))[...,None]
Image.fromarray(np.clip(C,0,255).astype('u1')).save(J+'c39.webp',quality=86,method=6)
h=np.asarray(Image.fromarray((np.clip(H,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(1)))/255.;dx=np.roll(h,1,1)-np.roll(h,-1,1);dy=np.roll(h,1,0)-np.roll(h,-1,0);z=[np.clip(128+dx*420,0,255),np.clip(128-dy*420,0,255),np.full((N,N),215)]
Image.fromarray(np.concatenate(z).astype('u1')).resize((512,1536)).save(J+'n39.webp',quality=86,method=6)
