# Da planta para o chão: casas viram retângulos, becos chegam em toda porta. Grava ruas.npz/json para o gera.py.
import sys,json,math
import numpy as np,cv2
from scipy import ndimage as nd
from skimage.graph import MCP_Geometric
from skimage.morphology import skeletonize
E=.35;P=np.load(sys.argv[1]);casa,verm,agua,im=P['casa'],P['verm'],P['agua'],P['im'].astype(int)
POL=np.array([(325,280),(470,212),(560,250),(655,285),(725,330),(742,430),(790,560),(850,640),(900,745),(935,830),(990,950),(1055,1130),(1050,1185),(935,1215),(900,1190),(830,1200),(765,1240),(770,1335),(700,1375),(640,1385),(540,1355),(470,1350),(435,1240),(375,1150),(325,1110),(285,1000),(265,920),(215,880),(170,780),(125,700),(105,590),(150,510),(250,520),(330,480),(335,440)],np.int32)
H,W=casa.shape;pol=np.zeros((H,W),'u1');cv2.fillPoly(pol,[POL],1)
L,n=nd.label(casa&(pol>0)&~((im[...,0]-im[...,2]>14)&(im.sum(2)<610)));t=nd.sum(casa,L,range(n+1));ok=t>75;L[~ok[L]]=0
L=cv2.dilate(L.astype('u2'),np.ones((3,3)))*(pol>0) # devolve a linha de contorno à casa
print('casas',len(np.unique(L))-1)
dk=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
v=(verm&(pol>0)).astype('u1');v[:260,520:]=0;f=cv2.morphologyEx(v,cv2.MORPH_CLOSE,dk(4));q,nq=nd.label(f);s=nd.sum(f,q,range(nq+1));f=(s>60)[q]&(q>0);ek=skeletonize(f)
ESC=cv2.dilate(((cv2.boxFilter(v.astype('f4'),-1,(9,9),normalize=False)>20)&f).astype('u1'),dk(2)) # escadaria larga
# entradas fixas: alto (heliponto), base (rua)
net=cv2.dilate(ek.astype('u1'),dk(4));net|=cv2.dilate((ek&(ESC>0)).astype('u1'),dk(5))
linhas=[]
def custo(net): c=np.where(L>0,5.,1.);c=np.where(pol>0,c,60.);c[net>0]=.25;return c
def liga(pts,r):
  p=np.array(pts);m=np.zeros((H,W),'u1');cv2.polylines(m,[p[:,::-1].reshape(-1,1,2).astype(np.int32)],False,1,2*r+1);return m
# junta os pedaços soltos da rede mapeada
R0=np.random.default_rng(3)
for _ in range(40):
  q,nq=nd.label(net);s=nd.sum(net,q,range(nq+1))
  if nq<2: break
  big=int(np.argmax(s));M=MCP_Geometric(custo(net));C,_t=M.find_costs(np.argwhere((q==big)&ek)[::3] if (ek&(q==big)).any() else np.argwhere(q==big)[::9]);o=[(C[q==i].min(),i) for i in range(1,nq+1) if i!=big and s[i]>0];c,i=min(o);yx=np.argwhere(q==i);k=yx[np.argmin(C[q==i])];net|=liga(M.traceback(k),4)
print('rede mapeada ligada',nd.label(net)[1])
ids=[i for i in np.unique(L) if i];slc=nd.find_objects(L.astype(int))
for volta in range(14):
  nb=cv2.dilate(net,dk(3));tem=set(np.unique(L[nb>0]));fal=[i for i in ids if i not in tem]
  if not fal: break
  M=MCP_Geometric(custo(net));C,_t=M.find_costs(np.argwhere(skeletonize(net>0))[::2]);o=[]
  for i in fal:
    m=L[slc[i-1]]==i;c=C[slc[i-1]].copy();c[~m]=1e9;k=np.unravel_index(np.argmin(c),c.shape);o.append((c[k],(k[0]+slc[i-1][0].start,k[1]+slc[i-1][1].start)))
  o.sort(reverse=True);usou=[]
  for c,k in o:
    if any(math.dist(k,u)<46 for u in usou): continue
    usou.append(k);net|=liga(M.traceback(k),3)
  print(volta,'faltam',len(fal),'abriu',len(usou))
# atalhos: liga pontas mortas vizinhas, para o morro ter volta e não só beco sem saída
sk=skeletonize(net>0);nv=cv2.filter2D(sk.astype('u1'),-1,np.ones((3,3)))*sk;pon=np.argwhere(nv==2);R0.shuffle(pon);at=0
for p in pon:
  if at>=26: break
  o=[q for q in pon if 14<math.dist(p,q)<62]
  if not o: continue
  q=o[0];c=custo(net);M=MCP_Geometric(c);C,_t=M.find_costs([p],[q]);tr=M.traceback(q);novo=sum(1 for y,x in tr if not net[y,x])
  if novo<70: net|=liga(tr,3);at+=1
print('atalhos',at)
sk=skeletonize(net>0);d=nd.distance_transform_edt(net>0)
# retângulos
def maior(m):
  h=np.zeros(m.shape[1],int);b=(0,)
  for y in range(m.shape[0]):
    h=np.where(m[y],h+1,0);st=[]
    for x in range(len(h)+1):
      a=h[x] if x<len(h) else 0;x0=x
      while st and st[-1][1]>=a:
        x0,hh=st.pop();ar=hh*(x-x0);lo=min(hh,x-x0)
        if lo>=9 and ar>b[0]: b=(ar,x0,y-hh+1,x,y+1)
      st.append((x0,a))
  return b
RET=[];peq=0;nn=cv2.dilate(net,dk(1))
for i in ids:
  sl=slc[i-1];y0,x0=max(0,sl[0].start-14),max(0,sl[1].start-14);m=(L[y0:sl[0].stop+14,x0:sl[1].stop+14]==i)
  if m.sum()<60: continue
  c,(a,b),ang=cv2.minAreaRect(np.argwhere(m)[:,::-1].astype('f4'));m=(m&(nn[y0:sl[0].stop+14,x0:sl[1].stop+14]==0)).astype('u1')
  for _ in range(3):
    S=int(max(a,b)*1.5)+10;A=cv2.getRotationMatrix2D(c,ang,2);A[:,2]+=np.array([S,S])-np.array(c);r=cv2.warpAffine(m*255,A,(2*S,2*S))>127;q=maior(r)
    if q[0]<4*70: peq+=_==0;break
    cx,cy=(q[1]+q[3])/2,(q[2]+q[4])/2;I=cv2.invertAffineTransform(A);px=I@np.array([cx,cy,1]);w,h=(q[3]-q[1])/2*E,(q[4]-q[2])/2*E;RET.append([float((px[0]+x0-600)*E),float((px[1]+y0-820)*E),round(w,2),round(h,2),math.radians(ang),int(i)])
    bx=cv2.boxPoints(((float(px[0]),float(px[1])),(w/E+2,h/E+2),ang)).astype(np.int32);cv2.fillPoly(m,[bx],0)
    if m.sum()<130: break
print('retângulos',len(RET),'pequenas',peq,'área mediana',np.median([r[2]*r[3] for r in RET]))
AG=[[round((x-600)*E,1),round((y-820)*E,1)] for y,x in np.argwhere(skeletonize(cv2.morphologyEx((agua&(pol>0)).astype('u1'),cv2.MORPH_CLOSE,dk(4))>0))[::3] if x<520 and y>540]
np.savez_compressed(sys.argv[2]+'.npz',net=net,sk=sk,pol=pol,esc=ESC,dl=d.astype('f4'));json.dump(dict(ret=RET,agua=AG,pol=[[(x-600)*E,(y-820)*E] for x,y in POL.tolist()]),open(sys.argv[2]+'.json','w'))
v=np.full((H,W,3),235,'u1');v[pol==0]=(170,205,160);v[net>0]=(120,120,130);v[sk]=(255,0,0)
for x,z,w,h,a,i in RET: b=cv2.boxPoints(((x/E+600,z/E+820),(w/E,h/E),math.degrees(a))).astype(np.int32);cv2.fillPoly(v,[b],(214,150,110));cv2.polylines(v,[b],True,(70,40,30),1)
cv2.imwrite('/tmp/ruas.png',v[180:1400,80:1080,::-1])
