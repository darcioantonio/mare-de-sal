# Lê a planta (imagens do mapa © colaboradores do OpenStreetMap, ODbL) e tira dela as casas, os becos, o córrego e o bondinho.
import sys,json,math
import numpy as np
from PIL import Image
from scipy import ndimage as nd
A,B,saida=sys.argv[1:4];a=np.asarray(Image.open(A).convert('RGB')).astype(int);b=np.asarray(Image.open(B).convert('RGB')).astype(int);print(a.shape)
# emenda: acha o deslocamento vertical que casa as duas
best=min(((np.abs(a[720:855,200:1250]-b[720-d:855-d,200:1250]).mean(),d) for d in range(560,665)),default=None);
for d in range(600,720):
  y0,y1=max(110,d+60),855
  if y1-y0<30: continue
  e=np.abs(a[y0:y1,200:900]-b[y0-d:y1-d,200:900]).mean()
  if best is None or e<best[0]: best=(e,d)
print('emenda',best);d=best[1];im=np.concatenate([a[56:850],b[850-d:862]]);H,W=im.shape[:2];Image.fromarray(im.astype('u1')).save('/tmp/planta.png');print(im.shape)
q=lambda c,t:np.abs(im-np.array(c)).max(2)<t
casa=q((217,208,201),7);lin=(im[...,0]-im[...,2]>14)&(im.sum(2)<610)&(im[...,0]-im[...,1]<40)
verm=(im[...,0]>225)&(im[...,1]<205)&(im[...,2]<200)&(im[...,0]-im[...,1]>35);agua=(im[...,2]-im[...,0]>30)&(im[...,2]>200)&(im[...,1]>190)
print('casa',casa.mean(),'verm',verm.sum(),'agua',agua.sum())
np.savez_compressed(saida,casa=casa,verm=verm,agua=agua,im=im.astype('u1'))
L,n=nd.label(casa&~lin);s=nd.sum(casa,L,range(1,n+1));print(n,(s>60).sum(),np.percentile(s[s>60],[10,50,90]))
rng=np.random.default_rng(1);cor=rng.integers(60,255,(n+1,3));cor[0]=0;v=cor[L];v[verm]=(255,0,0);v[agua]=(0,120,255);Image.fromarray(v.astype('u1')).save('/tmp/planta_l.png')
