# Monta o morro inteiro em cima da planta de uma favela real (planta/ruas.*, tirada do OpenStreetMap): relevo, becos, casas ocas, muros, sujeira, luz de longe, mapa e pontos da missão.
import math,random,json,zlib,base64,sys,os
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
from skimage.graph import MCP_Geometric
from skimage.morphology import skeletonize
import casas
AQ=os.path.dirname(os.path.abspath(__file__));J=os.path.join(AQ,'../../jogo');SEM=11
T=casas.catalogo();P0=json.load(open(J+'/dados/predios.json'));SOL=np.array(json.load(open(J+'/dados/ilha.json'))['sol'])
PZ=np.load(AQ+'/planta/ruas.npz');PJ=json.load(open(AQ+'/planta/ruas.json'));E=.35;OX,OY=600,820
net=PZ['net'].copy();pol=PZ['pol'].copy();NH,NW=net.shape;R=random.Random(SEM);ZR=208. # eixo da rua lá embaixo
px=lambda x:x/E+OX;pz=lambda z:z/E+OY
dk=lambda r:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(2*r+1,2*r+1))
def linhaPx(P,r,m=None): m=np.zeros((NH,NW),'u1') if m is None else m;cv2.polylines(m,[np.array([(px(x),pz(z)) for x,z in P]).round().astype(np.int32)],False,1,int(2*r/E)+1);return m
def area(P,m=None): m=np.zeros((NH,NW),'u1') if m is None else m;cv2.fillPoly(m,[np.array([(px(x),pz(z)) for x,z in P]).round().astype(np.int32)],1);return m
def caixaP(x,z,hw,hd,yaw): c,s=math.cos(yaw),math.sin(yaw);return [(x+a*c+b*s,z-a*s+b*c) for a,b in((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
# ---- lugares especiais ----
CAMPO=(40,-212,22,19,.12) # campinho do alto: x,z,meia largura,meia fundura,giro
CLAR=[] # (nome,x,z,raio)
esp=np.zeros((NH,NW),'u1');area(caixaP(*CAMPO),esp)
RET=PJ['ret'];ESPEC={}
def poeEsp(n,x,z,w,d,yaw,folga): # abre espaço para uma construção marcada
  area(caixaP(x,z,w/2+folga,d/2+folga,yaw),esp);ESPEC[n]=(x,z,yaw)
AZ=(( 190-600+60)*E,(870-820)*E) # casa azul, no canto oeste
poeEsp('info',-136,17,9.4,7.6,.35,1.6);poeEsp('quadra',62,-14,17,13,-.2,2.4);poeEsp('chefe',67,6,10.4,7.6,math.pi-.2,1.4)
FX,FZ=18,ZR+4.6
net|=linhaPx([(18,190),(19,198),(20,207)],1.6)
net|=linhaPx([(26,-192),(14,-186),(2,-183)],1.5)
def ligaP(x,z,r=1.3): # beco até o ponto
  M=MCP_Geometric(np.where(net>0,.3,np.where(esp>0,3,np.where(pol>0,1.,30.))));C,_=M.find_costs([(int(pz(z)),int(px(x)))]);k=np.unravel_index(np.argmin(np.where(NET0,C,1e9)),C.shape);tr=M.traceback(k);cv2.polylines(net,[np.array(tr)[:,::-1].reshape(-1,1,2).astype(np.int32)],False,1,int(2*r/E)+1)
q,n=nd.label(net);NET0=q==1+int(np.argmax(nd.sum(net,q,range(1,n+1))))
c,s=math.cos(.35),math.sin(.35);ligaP(-136-2.4*c+6*s,17+2.4*s+6*c);ligaP(62-9*0,-14+8.5);ligaP(26,-192);ligaP(18,192)
for a in((62-11,-12),(62+11,-16)): ligaP(*a)
pol=pol|cv2.dilate(esp,dk(3))|cv2.dilate(net,dk(4))
# ---- relevo ----
g=np.arange(513)*2.-512;X,Z=np.meshgrid(g,g);H0=112.
sv=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def base(x,z):
  t=z+.21*x*(1-sv(95,195,z))+7*np.sin(x/41+z/70)*(1-sv(150,200,z))+3*np.sin(x/17+1+z/29)*(1-sv(150,200,z));u=np.clip((196-t)/382,0,1.0);h=7+(H0-7)*u;return h+.75*np.sin(t*2*np.pi/23)*np.clip(u*8,0,1)*np.clip((1-u)*8,0,1)
def bump(x,z,cx,cz,h,r,p=3): return h*np.exp(-(np.hypot(x-cx,z-cz)/r)**p)
def rui(x,z): return 2.2*np.sin(x/23+1)*np.sin(z/19)+1.3*np.sin(x/9+z/13)+.6*np.sin(x/5)*np.sin(z/6+2)
DPOL=nd.distance_transform_edt(pol==0)*E # quão longe da favela
def am(A,x,z): i=np.clip(np.round(px(np.asarray(x,float))).astype(int),0,NW-1);j=np.clip(np.round(pz(np.asarray(z,float))).astype(int),0,NH-1);return A[j,i]
def terreno(x,z):
  x=np.asarray(x,float);z=np.asarray(z,float);h=base(x,z);bx=np.maximum(0,np.abs(px(x)-NW/2)-NW/2+2)*E;bz=np.maximum(0,np.abs(pz(z)-NH/2)-NH/2+2)*E;df=am(DPOL,x,z)+np.hypot(bx,bz)
  tr=np.clip((-232-z)/8,0,1);mata=H0-np.clip(-232-z,0,1e9)*.95+rui(x,z)*1.4;h=h*(1-tr)+np.maximum(mata,24+rui(x,z))*tr
  lado=np.maximum(0,df-34)*.42;h=np.where(z<ZR-14,np.maximum(h-lado,np.minimum(h,9+rui(x,z)*.5)),h);h=h+np.clip((df-3)/10,0,1)*rui(x,z)*.6*(z<ZR-12)
  h=np.where(z>ZR-9,7-np.clip((z-ZR-10)/176,0,1)*4.2,h);h=np.where(z>392,2.8-(z-392)*.16,h);h=np.maximum(h,-14)
  m=bump(x,z,400,-190,165,105)+bump(x,z,-420,-120,150,115)+bump(x,z,-190,-440,130,130)+bump(x,z,180,-460,150,120)+bump(x,z,470,150,95,80);m=m*(1+.05*np.sin(x/21)*np.sin(z/17));h=np.maximum(h,h*.35+m*.95)
  s=bump(x,z,318,462,150,46,4)+bump(x,z,255,474,62,48,3)+bump(x,z,-360,480,70,50,3);return np.where(s>3,np.maximum(h,s-14),h)
H=terreno(X,Z)
# becos nivelados de lado a lado; lajões planos nos lugares marcados
sk=skeletonize(net>0);dn=nd.distance_transform_edt(net>0)*E;dl,il=nd.distance_transform_edt(~sk,return_indices=True);yy,xx=np.mgrid[0:NH,0:NW];HC=base((xx-OX)*E,(yy-OY)*E);HL=HC[il[0],il[1]];HL=np.where(dl*E<3.4,HL,0)
wl=np.clip((3.0-dl*E)/.9,0,1);wv=np.where((np.abs(px(X)-NW/2)<NW/2-2)&(np.abs(pz(Z)-NH/2)<NH/2-2),am(wl,X,Z),0);H=np.where(Z<ZR-12,H*(1-wv)+am(HL,X,Z)*wv,H)
PLAT={}
for n,(x,z,hw,hd,yaw) in dict(campo=CAMPO,info=(-136,17,6.5,6,.35),quadra=(64,-5,13,17.5,-.2)).items():
  co,si=math.cos(yaw),math.sin(yaw);dx,dz=X-x,Z-z;lx=np.abs(dx*co-dz*si)-hw;lz=np.abs(dx*si+dz*co)-hd;d=np.maximum(lx,lz);y=float(base(x+hd*.8*si,z+hd*.8*co)) if n!='campo' else float(base(x-10,z+16));PLAT[n]=y;w=np.clip(1-(d-1)/3.2,0,1);H=H*(1-w)+y*w
def alt(x,z):
  a=(np.asarray(x,float)+512)/2;b=(np.asarray(z,float)+512)/2;i=np.clip(a.astype(int),0,511);j=np.clip(b.astype(int),0,511);f=a-i;h=b-j;p,q,r,s=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1];return np.where(f+h<=1,p+(q-p)*f+(r-p)*h,s+(r-s)*(1-f)+(q-s)*(1-h))
# ---- becos como linhas ----
def tracos(sk):
  P={(y,x) for y,x in np.argwhere(sk)};viz=lambda p:[(p[0]+a,p[1]+b) for a in(-1,0,1) for b in(-1,0,1) if (a or b) and (p[0]+a,p[1]+b) in P];N={p for p in P if len(viz(p))!=2};vis=set();L=[]
  for n in sorted(N):
    for v in viz(n):
      if (n,v) in vis: continue
      l=[n,v];vis.add((n,v))
      while l[-1] not in N:
        w=[q for q in viz(l[-1]) if q!=l[-2] and q not in l[-4:]]
        if not w: break
        l.append(w[0])
      vis.add((l[-1],l[-2]))
      if len(l)>5: L.append(l)
  return L
BEC=[]
for l in tracos(sk):
  a=np.array(l,float);x,z=(a[:,1]-OX)*E,(a[:,0]-OY)*E;k=min(9,len(x)//2*2-1);w=np.median(dn[a[:,0].astype(int),a[:,1].astype(int)])
  if k>=3: f=np.pad(x,k//2,'edge'),np.pad(z,k//2,'edge');x,z=[np.convolve(q,np.ones(k)/k,'valid') for q in f]
  d=np.r_[0,np.cumsum(np.hypot(np.diff(x),np.diff(z)))]
  if d[-1]<1.6: continue
  BEC.append(dict(x=x,z=z,d=d,w=float(w)))
BEC=[b for i,b in enumerate(BEC) if not any(abs(b['x'][0]-c['x'][-1])+abs(b['z'][0]-c['z'][-1])+abs(b['x'][-1]-c['x'][0])+abs(b['z'][-1]-c['z'][0])<.5 for c in BEC[:i])]
em=lambda b,s:(float(np.interp(s,b['d'],b['x'])),float(np.interp(s,b['d'],b['z'])))
def tang(b,s): p,q=em(b,max(0,s-.5)),em(b,min(b['d'][-1],s+.5));l=math.dist(p,q) or 1;return (q[0]-p[0])/l,(q[1]-p[1])/l
print('becos',len(BEC),'metros',round(sum(b['d'][-1] for b in BEC)))
# ---- casas ----
INST=[];CAIXA=[];CASA=[]
PAL=[(.86,.62,.16),(.20,.52,.62),(.74,.30,.30),(.32,.55,.28),(.88,.45,.18),(.85,.82,.74),(.36,.42,.70),(.80,.50,.58),(.62,.70,.40),(.90,.76,.45),(.55,.30,.45),(.78,.78,.80),(.25,.60,.50)]
def cor(): c=R.choice(PAL);k=R.uniform(.75,1.05);return [round(v*k,3) for v in c]
def poe(t,x,y,z,yaw,c1=None,c2=None): INST.append([t,round(float(x),2),round(float(y),3),round(float(z),2),round(float(yaw),4),*(c1 or cor()),*(c2 or R.choice([[.80,.78,.72],[.55,.66,.60],[.72,.62,.48],[.6,.62,.7]]))]);return INST[-1]
def caixa_(t,x,y,z,yaw,topo,c): q=T.get(t) or P0['tipos'][t];CAIXA.append((x,z,q['w']/2,q['d']/2,yaw,topo,c,t))
occ=np.zeros((NH,NW),'i4');blk=cv2.dilate(net,dk(1))|esp
DESC=[] # retângulos crescidos
am2=lambda A,P:A[np.clip(np.round([pz(p[1]) for p in P]).astype(int),0,NH-1),np.clip(np.round([px(p[0]) for p in P]).astype(int),0,NW-1)]
def livreR(x,z,hw,hd,yaw,id_): P=[(x+a*math.cos(yaw)+b*math.sin(yaw),z-a*math.sin(yaw)+b*math.cos(yaw)) for a in np.arange(-hw,hw+.01,.34) for b in np.arange(-hd,hd+.01,.34)];o=am2(occ,P);return not am2(blk,P).any() and am2(pol,P).all() and not ((o!=0)&(o!=id_)).any()
LI=[]
for i,(x,z,w,h,a,_) in enumerate(RET,1):
  yaw=-a
  if not livreR(x,z,w/2-.25,h/2-.25,yaw,i): continue
  LI.append([i,x,z,w/2,h/2,yaw]);area(caixaP(x,z,w/2,h/2,yaw),(m:=np.zeros((NH,NW),'u1')));occ[(m>0)&(occ==0)]=i
fol={l[0]:[R.choice([0,0,0,.9,1.2]) for _ in range(4)] for l in LI};par=set()
ORI={l[0]:l[1:5] for l in LI}
for passo in range(9):
  R.shuffle(LI)
  for l in LI:
    i,x,z,hw,hd,yaw=l;c,s=math.cos(yaw),math.sin(yaw)
    for k,(ax,az) in enumerate(((1,0),(-1,0),(0,1),(0,-1))):
      if (i,k) in par: continue
      lim_=4.6
      if (hw if ax else hd)>=lim_: continue
      d=.35;f=fol[i][k];X0=(ax*(hw+d/2+f/2),az*(hd+d/2+f/2));cx,cz=x+X0[0]*c+X0[1]*s,z-X0[0]*s+X0[1]*c;qa,qb=((d+f)/2,hd-.2) if ax else (hw-.2,(d+f)/2)
      if not livreR(cx,cz,qa,qb,yaw,i): par.add((i,k));continue
      x+=(ax*c+az*s)*d/2;z+=(-ax*s+az*c)*d/2;hw+=abs(ax)*d/2;hd+=abs(az)*d/2;l[1:5]=[x,z,hw,hd];area(caixaP(x,z,hw,hd,yaw),(m:=np.zeros((NH,NW),'u1')));occ[(m>0)&(occ==0)]=i
print('lotes',len(LI),'área mediana',np.median([4*l[3]*l[4] for l in LI]))
# distância andando a partir dos becos, por fora das casas; lote que ficou sem saída volta ao tamanho antigo, e o vizinho cede espaço
def anda():
  global GEO
  cst=np.where((occ>0)|(pol==0),500.,1.);cst[esp>0]=1;GEO,_=MCP_Geometric(cst).find_costs(np.argwhere(sk)[::4]);GEO=GEO*E
def temPorta(l):
  i,x,z,hw,hd,yaw=l
  for k in range(4):
    ya=yaw+k*math.pi/2;w,d=(hw,hd) if k%2==0 else (hd,hw);c,s=math.cos(ya),math.sin(ya)
    for dx in(-(w-.95),0,w-.95):
      if am2(GEO,[(x+(dx+a)*c+(d+b)*s,z-(dx+a)*s+(d+b)*c) for a in(-.45,0,.45) for b in(.4,.75,1.1)]).max()<400: return True
  return False
for volta in range(5):
  anda();ruim=[l for l in LI if not temPorta(l)]
  if not ruim: break
  mex=0
  for l in ruim:
    if volta==0: l[1:5]=ORI[l[0]];mex+=1;continue
    i,x,z,hw,hd,yaw=l;m=np.where(occ>0,3.,1.);m[pol==0]=400;m[occ==i]=.1;y0,y1,x0,x1=[int(v) for v in(pz(z)-60,pz(z)+60,px(x)-60,px(x)+60)];y0=max(0,y0);x0=max(0,x0);sb=m[y0:y1,x0:x1];C_,_t=(M:=MCP_Geometric(sb)).find_costs([(int(pz(z))-y0,int(px(x))-x0)]);al=np.where(GEO[y0:y1,x0:x1]<60,C_,1e9);k=np.unravel_index(np.argmin(al),al.shape)
    if al[k]>1e8: continue
    tr=np.array(M.traceback(k))[:,::-1]+[x0,y0];mm=np.zeros((NH,NW),'u1');cv2.polylines(mm,[tr.reshape(-1,1,2).astype(np.int32)],False,1,5);tocou=set(np.unique(occ[mm>0]))-{0,i}
    for v in LI: # o vizinho encolhe até sair do caminho
      if v[0] in tocou:
        for _ in range(14):
          m2=area(caixaP(*v[1:6]));
          if not (m2&mm).any() or min(v[3],v[4])<1.65: break
          c,s=math.cos(v[5]),math.sin(v[5]);yx=np.argwhere(m2&mm).mean(0);ex,ez=(yx[1]-OX)*E-v[1],(yx[0]-OY)*E-v[2];lx,lz=ex*c-ez*s,ex*s+ez*c;d=.18
          if v[3]-abs(lx)<v[4]-abs(lz): v[3]-=d/2;sg=-np.sign(lx);v[1]+=sg*d/2*c;v[2]-=sg*d/2*s
          else: v[4]-=d/2;sg=-np.sign(lz);v[1]+=sg*d/2*s;v[2]+=sg*d/2*c
    mex+=1
  occ[:]=0
  for l in LI: m=area(caixaP(*l[1:6]));occ[(m>0)&(occ==0)]=l[0]
  print('sem saída',len(ruim),'mexeu',mex)
anda()
LAR=[2.8,3.4,4.2,5.2,6.4,7.8,9.0];FUN=[2.8,3.4,4.2,5.2,6.4,7.8];TIPO={};fora_=0
def tipoCasa(k):
  n='h'+'_'.join(str(v) if not isinstance(v,str) else v[0] for v in k)
  if n not in TIPO:
    a,b=casas.oca(*k);T[n]=a;b['dist']=15;T['i'+n]=b;TIPO[n]=k
  return n
LI.sort()
for i,x,z,hw,hd,yaw in LI:
  best=None
  for k in range(4):
    ya=yaw+k*math.pi/2;w,d=(2*hw,2*hd) if k%2==0 else (2*hd,2*hw);W_=max([v for v in LAR if v<=w+.12],default=None);D_=max([v for v in FUN if v<=d+.12],default=None)
    if not W_ or not D_: continue
    c,s=math.cos(ya),math.sin(ya)
    for lado in(-1,0,1):
      off=(w-W_)/2*lado if lado else 0;dx=lado*(W_/2-casas.PORTA/2-.28)+off;P=[(x+(dx+a)*c+(d/2+b)*s,z-(dx+a)*s+(d/2+b)*c) for a in(-.4,0,.4) for b in(.4,.75,1.05)];ge=am2(GEO,P)
      if ge.max()>400: continue
      hs=[float(alt(*p)) for p in P];y=float(alt(x+dx*c+(d/2+.35)*s,z-dx*s+(d/2+.35)*c));inc=max(hs)-min(hs);nota=ge.max()+inc*3+R.random()*1.2
      if best is None or nota<best[0]: best=(nota,ya,W_,D_,lado,off,w,d,y,inc)
  if best is None: fora_+=1;continue
  _,ya,W_,D_,lado,off,w,d,y,inc=best;c,s=math.cos(ya),math.sin(ya);fz=d/2-D_/2;cx,cz=x+off*c+fz*s,z-off*s+fz*c;F=round(y+.07,3) # encosta na frente do lote
  L2=lambda a,b:(cx+a*c+b*s,cz-a*s+b*c)
  fr=[float(alt(*L2(a,D_/2+.4))) for a in np.linspace(-W_/2+.4,W_/2-.4,5)];jan=int(max(fr)<F+.8)
  tz=[L2(a,-D_/2-.6) for a in(-W_/2+1,0,W_/2-1)];gt=[float(alt(*p)) for p in tz];ft=am2(GEO,tz).max()<400;fundo=int(ft and max(abs(v-F) for v in gt)<.5)
  A=W_*D_;an=1 if A<13 else R.choice([1,1,2,2,3]) if A<24 else R.choice([1,2,2,2,3]);laje=0
  loja=int(W_>=4 and D_>=3.4 and max(fr)-min(fr)<.35 and max(abs(v-F) for v in fr)<.4 and am2(dn,[L2(0,D_/2+1.0)]).max()>.2 and R.random()<.55)
  if an==1 and D_>=4.2 and W_>=4 and not loja and lado and R.random()<.85: laje=1
  k=(W_,D_,0 if loja else lado,an,['mista','tijolo','pintada'][(lado+an)%3] if an>1 else ['tijolo','pintada'][(int(W_*5)+int(D_*5)+lado)%2],0 if loja else jan,fundo,laje,loja,0)
  if laje and k[2]==0: k=(*k[:6],0,*k[7:])
  t=tipoCasa(k);i_=poe(t,cx,F,cz,ya);poe('i'+t,cx,F,cz,ya,i_[5:8],i_[8:11]);T_=T[t];CASA.append(dict(x=cx,z=cz,hw=W_/2,hd=D_/2,yaw=ya,y=F,t=t,k=k,topo=F+an*casas.Pd,jan=jan,c=i_[5:8]));caixa_(t,cx,F,cz,ya,F+an*casas.Pd+.3,i_[5:8])
print('casas',len(CASA),'sem acesso',fora_,'tipos',len(TIPO),'lojas',sum(c['k'][8] for c in CASA),'laje',sum(c['k'][7] for c in CASA),'fundos',sum(c['k'][6] for c in CASA))
FURO=[[round(v,3) for v in(c['x'],c['z'],c['hw'],c['hd'],c['yaw'],c['y'])] for c in CASA]
# construções marcadas
HIS={}
for n,w,d,cc in(('info',9.4,7.6,[.16,.40,.62]),('chefe',10.4,7.6,[.80,.62,.22])):
  x,z,yaw=ESPEC[n];y=PLAT['info' if n=='info' else 'quadra']+.06;HIS[n]=poe(n,x,y,z,yaw,cc);caixa_(n,x,y,z,yaw,y+3*(1+(n=='chefe')),cc)
x,z,yaw=ESPEC['quadra'];y=PLAT['quadra'];i=poe('cobertura',x,y,z,yaw);HIS['quadra']=[i[1],i[2],i[3],i[4]];caixa_('cobertura',x,y,z,yaw,y+6,i[5:8]);c,s=math.cos(yaw),math.sin(yaw);poe('paredao',x-5.6*s,y,z-5.6*c,yaw)

# ---- escadarias: onde o beco sobe, tem degrau; na beira, corrimão ----
nd_=0;OBJ=[];MURO=[];LD=[(1.3,'deg13'),(1.8,'deg18'),(2.4,'deg24'),(3.0,'deg30'),(3.6,'deg36')]
def ob(n,x,z,yaw=0,e=1,y=None): OBJ.append([n,round(float(x),2),round(float(alt(x,z) if y is None else y),3),round(float(z),2),round(float(yaw),3),e])
for b in BEC:
  s_=.2;ld=next((n for l,n in LD if l>=min(3.5,2*b['w']-.15)),'deg36');b['inc']=[]
  while s_<b['d'][-1]-.1:
    x,z=em(b,s_);tx,tz=tang(b,s_);g_=(float(alt(x+tx*.8,z+tz*.8))-float(alt(x-tx*.8,z-tz*.8)))/1.6;b['inc'].append(g_)
    if abs(g_)>.20 and z<ZR-10:
      if g_>0: tx,tz=-tx,-tz # sempre descendo no +z da peça
      w=LD[[n for _,n in LD].index(ld)][0];y=max(float(alt(x-tz*a*w/2.4+tx*k,z+tx*a*w/2.4+tz*k)) for a in(-1,0,1) for k in(-.23,.1))+.012;poe(ld,x,y,z,math.atan2(tx,tz),[1,1,1],[1,1,1]);nd_+=1
    s_+=.43
# ---- muros dos becos: fecham os vãos entre as casas; uns baixos para pular, outros abertos ----
ocup=(occ>0).astype('u1');bor=cv2.dilate(net,dk(2))&~cv2.dilate(net,dk(1))&(ocup==0)&(esp==0)&pol;vao_=cv2.morphologyEx(((ocup==0)&(net==0)&(pol>0)).astype('u1'),cv2.MORPH_OPEN,dk(2));bor&=cv2.dilate(vao_,dk(1));q,n=nd.label(bor,np.ones((3,3)));sz=nd.sum(bor,q,range(n+1));nm=0;CM=np.zeros((NH,NW),'u1')
PORT=[(c['x']+(c['k'][2]*(c['hw']-.93))*math.cos(c['yaw'])+(c['hd']+.8)*math.sin(c['yaw']),c['z']-(c['k'][2]*(c['hw']-.93))*math.sin(c['yaw'])+(c['hd']+.8)*math.cos(c['yaw'])) for c in CASA]
PORT+=[(c['x']-(c['hd']+.7)*math.sin(c['yaw'])+a*math.cos(c['yaw']),c['z']-(c['hd']+.7)*math.cos(c['yaw'])-a*math.sin(c['yaw'])) for c in CASA if c['k'][6] for a in(-c['hw']+1.4,0,c['hw']-1.4)]
PA=np.array(PORT);FECHA=json.load(open(AQ+'/planta/fecha.json')) if os.path.exists(AQ+'/planta/fecha.json') else [] # casas que a conferência achou trancadas: tira o muro da frente
for i in range(1,n+1):
  if sz[i]<4: continue
  yx=np.argwhere(q==i).astype(float);tipo=R.random();P=np.c_[(yx[:,1]-OX)*E,(yx[:,0]-OY)*E];us=np.zeros(len(P),bool);aberto=.30 if sz[i]*E<4 else .12
  if tipo<aberto: continue
  alto_=R.random()<.28;tm='murob' if alto_ else R.choice(['mureta','mureta','muretr','muretr','muretz','murett']);pul=R.random()<.35
  for j in R.sample(range(len(P)),len(P)):
    if us[j]: continue
    d=np.hypot(*(P-P[j]).T);pr=d<1.0;us|=d<1.05
    if pr.sum()<3: continue
    if np.hypot(*(PA-P[j]).T).min()<1.35: continue
    if R.random()<(.42 if pul else .10): continue
    m=P[pr];cc=m.mean(0);_,_,V=np.linalg.svd(m-cc);tx,tz=V[0];w=12 if pr.sum()*E<1.5 else 20;yaw=math.atan2(-tz,tx);x,z=cc
    if z>ZR-14: continue
    y=min(float(alt(x+a*tx,z+a*tz)) for a in(-.9,0,.9));poe(tm+str(w),x,y,z,yaw)
    if any(math.dist((x,z),f[:2])<f[2]/2+f[3]/2+1.6 for f in FECHA): INST.pop()
    MURO.append((x,z,yaw,w/10,y,1.9 if alto_ else 1.5));cv2.polylines(CM,[np.array([(px(x+a*tx),pz(z+a*tz)) for a in(-w/20,w/20)]).round().astype(np.int32)],False,1,2);nm+=1
print('degraus',nd_,'muros',nm)
# ---- limite do morro: muro alto em volta e, no código, uma cerca invisível ----
LIMG=(cv2.morphologyEx(pol,cv2.MORPH_CLOSE,dk(12)));LIMG=cv2.dilate(LIMG,dk(4));area([(-34,ZR-16),(86,ZR-16),(86,ZR+9),(-34,ZR+9)],LIMG);cs,_=cv2.findContours(LIMG,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);cs=max(cs,key=len)[:,0,:];CONT=np.c_[(cs[:,0]-OX)*E,(cs[:,1]-OY)*E];i=0;nb_=0
while i<len(CONT)-8:
  a=CONT[i];j=i
  while j<len(CONT)-1 and math.dist(CONT[j],a)<5.7: j+=1
  b=CONT[j];x,z=(a+b)/2;tx,tz=(b-a)/(math.dist(a,b) or 1);poe('muroB',x,min(float(alt(*a)),float(alt(*b)),float(alt(x,z))),z,math.atan2(-tz,tx));nb_+=1;i=j
gl_=np.arange(257)*4.-512;XL,ZL_=np.meshgrid(gl_,gl_);sd=(nd.distance_transform_edt(LIMG)-nd.distance_transform_edt(LIMG==0))*E;dentro_=(px(XL)>0)&(px(XL)<NW-1)&(pz(ZL_)>0)&(pz(ZL_)<NH-1);SDL=np.where(dentro_,am(sd,XL,ZL_),-60);SDL=np.clip(np.round(SDL*4),-127,127).astype('i1')
print('muro de fora',nb_)
CID=[]
x0,z0,hw,hd,yw=CAMPO;co,si=math.cos(yw),math.sin(yw);Lc=lambda a,b:(x0+a*co+b*si,z0-a*si+b*co)
for sg in(-1,1): x,z=Lc(sg*(hw-3),0);poe('trave',x,PLAT['campo'],z,yw+sg*math.pi/2)
for a,b,n in((-15,16,'banco'),(-9,16,'banco'),(17,14,'barrilferr'),(18,14.6,'barrilferr'),(-19,-14,'caixote'),(-18,-15,'caixote'),(18,-15,'carroqueimado')): x,z=Lc(a,b);ob(n,x,z,yw+R.uniform(0,.4))
x,z=Lc(15,9);poe('igreja',-52,float(alt(-52,-196))+.05,-196,0,[.85,.80,.66]) if 'igreja' in P0['tipos'] and not occ[int(pz(-196)),int(px(-52))] else 0
# quadra do baile
x0,z0,yw=ESPEC['quadra'];co,si=math.cos(yw),math.sin(yw)
for a,b,n in((-9.6,4,'barrilferr'),(9.8,-3,'caixamilitar'),(-5,7.6,'barreira'),(4,8.4,'barreira'),(9.4,6,'barrilverm'),(-10.6,-4,'gerador'),(3,2,'mesab0'),(2.2,2.4,'cad0'),(3.8,1.6,'cad1'),(-3,1,'mesab2'),(-3.8,1.2,'cad2'),(6,-1,'cad0'),(0,-1.5,'banco'),(-10.4,8,'carrocapa'),(7,12,'caixote')): x,z=Lc(a,b);ob(n,x,z,yw+R.uniform(-.3,.3))
exec(open(AQ+'/recheio.py').read())
# rua lá embaixo
for i in range(5): ob('barreira',FX-6+i*2.1,ZR+7.5,R.uniform(-.1,.1))
for x,n in((FX-9,'barreira2'),(FX+7,'barreira2'),(-20,'carroqueimado'),(44,'carrocapa'),(66,'carroqueimado'),(-28,'carrocapa'),(76,'carrocapa')): ob(n,x,ZR+R.uniform(-2.5,3.5),R.uniform(1.2,1.9) if 'carro' in n else 0)
for x,n in((-46,'carro0'),(-60,'carro1'),(-38,'carro2'),(56,'carro0'),(24,'carro1'),(88,'carro2'),(98,'carro0'),(-84,'carro1'),(-96,'carro0'),(-108,'carro2')): ob(n,x,ZR+R.choice([-3.4,4.2])+R.uniform(-.2,.2),math.pi/2+R.choice([0,math.pi])+R.uniform(-.05,.05))
for x in(-88,-52,14,30,60,92): ob(R.choice(MOTOS),x,ZR+4.3,R.uniform(-.3,.3))
ob('cacamba',-68,ZR+4.6,math.pi);ob('cacamba',36,ZR-3.8,0);monte(-66,ZR+4.4,1.2,10);monte(38,ZR-3.6,1.1,9)
for x in range(-110,111,22): ob('poste',x,ZR+5.9,math.pi)
for v in np.arange(ZR+34,384,27):
  for u in np.arange(-420,421,24):
    if R.random()<.14: continue
    x,z=u+R.uniform(-2,2),v+R.uniform(-2,2)
    if abs(x)>495 or not(2<float(alt(x,z))<14): continue
    t='alto%d'%R.randrange(4);c=R.choice([[.80,.78,.72],[.72,.70,.68],[.82,.74,.60],[.66,.72,.76],[.78,.62,.52],[.84,.84,.84]]);poe(t,x,alt(x,z),z,R.choice([0,math.pi]),c);caixa_(t,x,0,z,0,float(alt(x,z))+30,c);CID.append((x,z))
print('peças',len(INST),'objetos',len(OBJ),'cidade',len(CID))
# ---- árvores ----
def dfo(x,z): return float(am(DPOL,x,z))+math.hypot(max(0,abs(px(x)-NW/2)-NW/2+2),max(0,abs(pz(z)-NH/2)-NH/2+2))*E
PL={}
def pl(n,x,z,e):
  y=float(alt(x,z))
  if y>.8: PL.setdefault(n,[]).append((x,y-.1,z,R.uniform(0,6.28),e))
def livreCasa(x,z,r=1.5):
  for c in CAIXA:
    if abs(c[0]-x)<9 and abs(c[1]-z)<9 and math.hypot(c[0]-x,c[1]-z)<max(c[2],c[3])+r: return False
  return True
n=0
while n<2100:
  x,z=R.uniform(-505,505),R.uniform(-505,440);h=float(alt(x,z));fo=dfo(x,z)
  if h<1.6: continue
  sl=abs(float(alt(x+2,z))-h)+abs(float(alt(x,z+2))-h)
  den=(1 if fo>5 else 0) if z<ZR-14 else .12 if z>ZR+20 else 0
  if sl>5: den*=.15
  if R.random()>den or not livreCasa(x,z): continue
  pl(R.choice(['amendoeira','figueira','figueira','amendoeira','eucalipto']),x,z,R.uniform(.7,1.35));n+=1
for _ in range(900):
  x,z=R.uniform(-230,230),R.uniform(-250,190);f=dfo(x,z)
  if 2<f<40 and livreCasa(x,z,.4): pl(R.choice(['arbusto1','arbusto2','arbusto2']),x,z,R.uniform(.8,1.5))
# quintais: árvore, moita e bananeira onde sobrou chão
for x,z,r in QUINT:
  if r>2.6 and R.random()<.55: pl(R.choice(['amendoeira','figueira','coqueiro2','amendoeira']),x,z,R.uniform(.45,.75))
  elif R.random()<.6: pl(R.choice(['arbusto1','arbusto2']),x,z,R.uniform(.5,.95))
for u in range(-400,401,17): pl(R.choice(['coqueiro1','coqueiro2']),u+R.uniform(-4,4),386+R.uniform(-3,3),R.uniform(.8,1.1))
for u in range(-115,116,19): pl('coqueiro2',u,ZR+17,.9)
# ---- luz de longe: sombra projetada, abertura para o céu, copas ----
gx=np.arange(1024)-511.5;XX,ZZ=np.meshgrid(gx,gx);ter=alt(XX,ZZ);HB=ter.copy()
def rast(c,f):
  x,z,hw,hd,yaw=c[:5];r=math.hypot(hw,hd)+1;i0,i1,j0,j1=[int(max(0,min(1023,v))) for v in(x-r+512,x+r+512,z-r+512,z+r+512)]
  dx=XX[j0:j1+1,i0:i1+1]-x;dz=ZZ[j0:j1+1,i0:i1+1]-z;co,s=math.cos(yaw),math.sin(yaw);m=(abs(dx*co-dz*s)<hw)&(abs(dx*s+dz*co)<hd);f((slice(j0,j1+1),slice(i0,i1+1)),m)
for c in CAIXA:
  def f(s,m,c=c): HB[s]=np.where(m,np.maximum(HB[s],c[5]),HB[s])
  rast(c,f)
for i in INST:
  if i[0].startswith('muro'): 
    def f(s,m,i=i): HB[s]=np.where(m,np.maximum(HB[s],i[2]+2.9),HB[s])
    rast((i[1],i[3],2.8,.5,i[4]),f) if i[0]=='muroB' else 0
sh=np.linalg.norm(SOL[[0,2]]);tan=SOL[1]/sh;dx,dz=SOL[0]/sh,SOL[2]/sh;S=np.full(HB.shape,-99.)
def desl(A,ox,oz): # A(x+ox,z+oz)
  i=np.clip(np.arange(1024)+int(round(ox)),0,1023);j=np.clip(np.arange(1024)+int(round(oz)),0,1023);return A[np.ix_(j,i)]
for t in [*np.arange(1,40,1),*np.arange(40,260,3)]: S=np.maximum(S,desl(HB,dx*t,dz*t)-tan*t)
band0=np.clip((S-ter)/.12,0,255)
ao=np.zeros(HB.shape)
for a in range(12):
  c,s=math.cos(a*math.pi/6),math.sin(a*math.pi/6);m=np.zeros(HB.shape)
  for t in(1,2,3,4,6,8,11,15,22,34): m=np.maximum(m,(desl(HB,c*t,s*t)-ter-.4)/t)
  ao+=1/(1+m*m)
ao=np.clip(ao/12,0,1)**.55;ao=np.asarray(Image.fromarray((ao*255).astype('u1')).filter(ImageFilter.GaussianBlur(.8)))
copa=Image.new('L',(1024,1024));D=ImageDraw.Draw(copa)
for n,l in PL.items():
  r={'amendoeira':3.4,'figueira':4,'eucalipto':2.6}.get(n)
  if r: [D.ellipse([x+512-r*e,z+512-r*e,x+512+r*e,z+512+r*e],fill=170) for x,_,z,_,e in l]
copa=np.asarray(copa.filter(ImageFilter.GaussianBlur(1.2)))
Image.fromarray(np.concatenate([band0.astype('u1'),ao,copa])).convert('RGB').save(J+'/tex/morro_sombra.webp',quality=90,method=6)
# ---- chão ----
rng=np.random.default_rng(3);def_=lambda s:np.asarray(Image.fromarray((rng.random((1024//s,1024//s))*255).astype('u1')).resize((1024,1024),Image.BICUBIC))/255.
r1=def_(16)*.6+def_(6)*.4;C=np.zeros((8,1024,1024));mk=(np.abs(px(XX)-NW/2)<NW/2-2)&(np.abs(pz(ZZ)-NH/2)<NH/2-2);dentro=mk&(am(pol,XX,ZZ)>0)&(ZZ<ZR-9)
bc=np.where(mk,np.clip((dn.max()*0+1.6-np.where(mk,am(nd.distance_transform_edt(net==0)*E,XX,ZZ),9))/1.1,0,1),0);campo=area(caixaP(*CAMPO));campo=mk&(am(campo,XX,ZZ)>0);quad=mk&(am(area(caixaP(*[ESPEC['quadra'][k] for k in(0,1)],10,12,ESPEC['quadra'][2])),XX,ZZ)>0)
C[4]=np.where(dentro,np.maximum(bc,quad),0)*(.62+.6*np.clip((r1-.35)*3,0,.63));C[1]=np.where(dentro,1-C[4],0);C[0]=np.where(dentro&(bc<.1)&(r1>.55),.35,0);C[1]-=C[0]*(C[1]>.5)
m=np.clip((r1-.5)*5,0,1);C[1]=np.where(campo,1-m*.55,C[1]);C[4]=np.where(campo,0,C[4]);C[0]=np.where(campo,0,C[0]);rua=np.abs(ZZ-ZR-1)<6.6;asf=(ZZ>ZR+12)&(ZZ<392)
C[5]=np.where(rua|asf,1,0);C[4]=np.where((np.abs(ZZ-ZR-1)>=6.6)&(np.abs(ZZ-ZR-1)<9)&(np.abs(XX)<300),1,C[4]);C[4]=np.where(rua|asf,0,C[4]);C[1]=np.where(rua|asf|(C[4]>=1),0,C[1])
floresta=~dentro&(ZZ<ZR-10)&~campo;C[0]=np.where(floresta,np.clip(.55+(r1-.5)*2,0,1),C[0]);C[2]=np.where((ZZ>=392),1,C[2])
Image.fromarray(np.concatenate([np.asarray(Image.fromarray((np.clip(c,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(.7))) for c in C])).convert('RGB').save(J+'/tex/morro_chao.webp',quality=88,method=6)
sup=np.full(HB.shape,4);sup[(C[1]>.5)]=5;sup[C[4]>.4]=0;sup[C[5]>.5]=0;sup[C[2]>.5]=6;Image.fromarray((sup*28).astype('u1')).save(J+'/tex/morro_sup.png')
lz=Image.open(J+'/tex/luz.webp').convert('L');n=Image.new('L',(2048,2632));n.paste(lz,(0,0));n.paste(Image.fromarray(np.tile((np.arange(2048)/2047*255).astype('u1'),(8,1))),(0,2624));n.convert('RGB').save(J+'/tex/morro_luz.webp',quality=92,method=6)
# ---- mapa: foto de cima, só telhado (não entrega o caminho) ----
base=np.zeros((1024,1024,3))
for i,c in enumerate([(66,88,46),(140,104,70),(214,190,142),(120,110,100),(150,146,138),(84,84,88),(0,0,0),(0,0,0)]): base+=np.clip(C[i],0,1)[...,None]*np.array(c)
base+=np.clip(1-C.sum(0),0,1)[...,None]*np.array((92,108,58));base=np.where((ter<0)[...,None],np.array((52,112,132)),base)
gz,gxx=np.gradient(ter);luz=np.clip(1+(-gxx*SOL[0]-gz*SOL[2])*.45,.45,1.35);base*=luz[...,None]*np.where(S>ter+.3,.62,1)[...,None]
mp=Image.fromarray(np.clip(base,0,255).astype('u1')).resize((2048,2048),Image.BICUBIC);D=ImageDraw.Draw(mp)
for n,l in PL.items():
  r={'amendoeira':3.4,'figueira':4,'eucalipto':2.6,'coqueiro1':2.4,'coqueiro2':2.2}.get(n,1)
  for x,_,z,_,e in l: k=R.uniform(.75,1.1);D.ellipse([2*(x+512-r*e),2*(z+512-r*e),2*(x+512+r*e),2*(z+512+r*e)],fill=(int(48*k),int(78*k),int(38*k)))
for c in CAIXA:
  x,z,hw,hd,yaw=c[:5];co,s=math.cos(yaw),math.sin(yaw);a=.35 if c[7][0]=='h' else 0;pt=lambda hw,hd,ox=0,oz=0:[(2*(x+lx*co+lz*s+512+ox),2*(z-lx*s+lz*co+512+oz)) for lx,lz in((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
  D.polygon(pt(hw+a,hd+a,-dx*1.6,-dz*1.6),fill=(46,42,40))
for c in CAIXA:
  x,z,hw,hd,yaw=c[:5];co,s=math.cos(yaw),math.sin(yaw);a=1.0 if c[7][0]=='h' else 0;t=R.random();k=R.uniform(.8,1.1);cr=(158,150,140) if t<.5 else (176,104,76) if t<.72 else (150,158,164) if t<.9 else tuple(v*230 for v in c[6])
  D.polygon([(2*(x+lx*co+lz*s+512),2*(z-lx*s+lz*co+512)) for lx,lz in((-hw-a,-hd-a),(hw+a,-hd-a),(hw+a,hd+a),(-hw-a,hd+a))],fill=tuple(int(min(255,v*k)) for v in cr))
  if t<.5 and c[7][0]=='h': qx,qz=x+R.uniform(-1,1),z+R.uniform(-1,1);D.ellipse([2*(qx+511.3),2*(qz+511.3),2*(qx+512.7),2*(qz+512.7)],fill=(48,92,168))
mp.save(J+'/tex/morro_mapa.webp',quality=82,method=6)
# ---- missão ----
netD=np.argwhere(net>0)
def rotaNet(a,b): # caminho só pelos becos
  M=MCP_Geometric(np.where(net>0,1.,np.where(esp>0,1.4,1e4)));C_,_=M.find_costs([(int(pz(a[1])),int(px(a[0])))]);y,x=int(pz(b[1])),int(px(b[0]));f=C_[max(0,y-12):y+13,max(0,x-12):x+13];k=np.unravel_index(np.argmin(f),f.shape);tr=M.traceback((k[0]+max(0,y-12),k[1]+max(0,x-12)));return [((q[1]-OX)*E,(q[0]-OY)*E) for q in tr]
loc=lambda i,a,b:(i[1]+a*math.cos(i[4])+b*math.sin(i[4]),i[3]-a*math.sin(i[4])+b*math.cos(i[4]))
INI=(30.,-206.);pInfo=loc(HIS['info'],-2.4,5.4);pChefe=(ESPEC['quadra'][0]+9.5*math.sin(ESPEC['quadra'][2]),ESPEC['quadra'][1]+9.5*math.cos(ESPEC['quadra'][2]))
porta_=lambda c,b=.8:(c['x']+(0 if c['k'][8] else c['k'][2]*(c['hw']-.93))*math.cos(c['yaw'])+(c['hd']+b)*math.sin(c['yaw']),c['z']-(0 if c['k'][8] else c['k'][2]*(c['hw']-.93))*math.sin(c['yaw'])+(c['hd']+b)*math.cos(c['yaw']))
REF=[]
for ax,az in((-72,118),(120,72),(-30,-88)): # três casas com refém, longe umas das outras
  c=min((c for c in CASA if c['k'][0]>=5.2 and c['k'][1]>=5.2 and not c['k'][7] and not c['k'][8]),key=lambda c:math.dist((c['x'],c['z']),(ax,az)));REF.append(c)
ordem=[REF[0],REF[1]] if False else [REF[2],REF[0],REF[1]]
PE=[INI,pInfo];seg=[[(INI,pInfo)],[(pInfo,porta_(ordem[0])),(porta_(ordem[0]),porta_(ordem[1])),(porta_(ordem[1]),porta_(ordem[2]))],[(porta_(ordem[2]),pChefe)],[(pChefe,(FX,ZR-1.))]]
ROT=[];DIST=[]
for et in seg:
  L=[]
  for a,b in et: L+=rotaNet(a,b)
  ROT.append(L);DIST.append(sum(math.dist(p,q) for p,q in zip(L,L[1:])))
print('rota por etapa (m)',[round(d) for d in DIST])
GRP=[];CPS=[];nap=lambda q,l,r:all(math.dist(q,(g['x'],g['z']))>r for g in l)
for e,L in enumerate(ROT):
  s=0;prox=30 if e==0 else 20;nx=0;tot=DIST[e]
  for p,q in zip(L,L[1:]):
    s+=math.dist(p,q)
    if s>=prox and s<tot-13:
      if not nap(q,[g for g in GRP if g['e']==e],12): prox+=5;continue
      dif=min(1,e*.24+s/max(tot,1)*.25);n=R.choice([2,2,3]) if dif<.3 else R.choice([2,3,3]) if dif<.6 else R.choice([3,3,4]);y=float(alt(*q));g=dict(e=e,x=round(q[0],1),z=round(q[1],1),n=n,laje=[],s=round(s));pr=[c for c in CASA if 4.5<math.dist((c['x'],c['z']),q)<17 and 1.8<c['topo']-y<7.5]
      if pr and R.random()<.6: c=R.choice(pr);co,si=math.cos(c['yaw']),math.sin(c['yaw']);lz=c['hd']-.6;lx=-.35*c['hw'];g['laje'].append([round(c['x']+lx*co+lz*si,2),round(c['topo'],2),round(c['z']-lx*si+lz*co,2),round(c['yaw'],2)])
      GRP.append(g);prox=s+R.uniform(14,20)
      if nx%4==1: CPS.append(dict(e=e,x=g['x'],z=g['z'],s=round(s)))
      nx+=1
print('grupos',len(GRP),'inimigos',sum(g['n']+len(g['laje']) for g in GRP),'pontos de volta',len(CPS))
ach=[];OCU={id(c) for c in REF}
def itens(c): co,si=math.cos(c['yaw']),math.sin(c['yaw']);return [[round(c['x']+o[0]*co+o[2]*si,2),round(c['y']+.02,2),round(c['z']-o[0]*si+o[2]*co,2)] for o in T[c['t']]['itens']]
for k,c in enumerate(CASA):
  if k%5==0 and id(c) not in OCU: v=itens(c);ach.append((v*3)[:3]);OCU.add(id(c))
# gente do morro: em casa, na porta, andando e sentada
GEN=[]
dent=[c for c in CASA if id(c) not in OCU and c['k'][0]*c['k'][1]>16];R.shuffle(dent)
for c in dent[:30]: p=itens(c)[0];GEN.append([p[0],p[1],p[2],round(c['yaw']+math.pi+R.uniform(-.6,.6),2),R.choice([0,0,1]) if False else 0,1])
R.shuffle(SENTA)
for x,z,yw in SENTA[:22]: GEN.append([round(x,2),round(float(alt(x,z)),2),round(z,2),round(yw+math.pi,2),1,0])
pt=[(b,R.uniform(.3,.7)*b['d'][-1]) for b in BEC if b['d'][-1]>9];R.shuffle(pt)
for b,s in pt[:26]: x,z=em(b,s);GEN.append([round(x,2),round(float(alt(x,z)),2),round(z,2),round(R.uniform(0,6.28),2),2,0])
for b,s in pt[26:38]:
  x,z=em(b,s);tx,tz=tang(b,s)
  for sg in(-1,1): GEN.append([round(x+tx*.55*sg,2),round(float(alt(x+tx*.55*sg,z+tz*.55*sg)),2),round(z+tz*.55*sg,2),round(math.atan2(tx*sg,tz*sg),2),0,0])
BIC=dict(caramelo=[],rott=[],galinha=[],gato=[],pombo=[],urubu=[])
pt=[(b,R.uniform(.1,.9)*b['d'][-1]) for b in BEC if b['d'][-1]>6];R.shuffle(pt)
for b,s in pt[:18]: x,z=em(b,s);BIC['caramelo'].append([round(x,1),round(z,1)])
rt=[ROT[e][int(len(ROT[e])*u)] for e,us in enumerate(((.35,.7),(.15,.4,.6,.85),(.3,.75),(.35,.7))) for u in us]
for p in rt: BIC['rott'].append([round(p[0],1),round(p[1],1)])
qg=[q for q in QUINT if q[2]>1.2];R.shuffle(qg)
for x,z,r in qg[:16]: BIC['galinha']+=[[round(x+R.uniform(-.8,.8),1),round(z+R.uniform(-.8,.8),1)] for _ in range(R.choice([3,4,5]))]
for b,s in pt[18:28]: x,z=em(b,s);pass
for c in R.sample(CASA,16): BIC['pombo']+=[[round(c['x']+R.uniform(-1,1),1),round(c['topo'],2),round(c['z']+R.uniform(-1,1),1)] for _ in range(4)]
HIS.update(lojas=[[round(c['x'],1),round(c['y'],1),round(c['z'],1)] for c in CASA if c['k'][8]],ini=list(INI),fim=[FX,FZ],grupos=GRP,volta=CPS,casas=ach,rotas=[[[round(a,1) for a in p] for p in L[::6]+[L[-1]]] for L in ROT],dist=[round(d) for d in DIST],campo=[round(v,2) for v in CAMPO],refens=[dict(x=round(c['x'],2),y=c['y'],z=round(c['z'],2),yaw=round(c['yaw'],3),hw=c['hw'],hd=c['hd'],porta=[round(v,2) for v in porta_(c)],it=itens(c)) for c in ordem],gente=GEN,bichos=BIC,furos=FURO,lim=base64.b64encode(zlib.compress(SDL.tobytes(),9)).decode(),fogos=[[round(c['x'],1),round(c['topo'],1),round(c['z'],1)] for c in R.sample(CASA,10)])
# furo no relevo debaixo de cada casa (distância até a parede, para o desenho do chão não aparecer dentro)
G2=2048;fu=np.full((G2,G2),3.,'f4')
for x,z,hw,hd,yaw,y in FURO:
  r=math.hypot(hw,hd)+2;i0,i1,j0,j1=[int(v) for v in((x-r+512)*2,(x+r+512)*2+1,(z-r+512)*2,(z+r+512)*2+1)];X_,Z_=np.meshgrid((np.arange(i0,i1)+.5)/2-512-x,(np.arange(j0,j1)+.5)/2-512-z);co,s=math.cos(yaw),math.sin(yaw);a=np.abs(X_*co-Z_*s)-hw;b=np.abs(X_*s+Z_*co)-hd;d=np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0);fu[j0:j1,i0:i1]=np.minimum(fu[j0:j1,i0:i1],d)
Image.fromarray(np.clip(128+fu*50,0,255).astype('u1')).save(J+'/tex/morro_furo.png',optimize=True)
a=np.round((np.clip(H,-29,220)+30)*256).astype(np.int64);d=a.copy();d[:,1:]=a[:,1:]-a[:,:-1];d=((d+32768)&65535)-32768;b64=lambda b:base64.b64encode(zlib.compress(b,9)).decode()
usa={i[0] for i in INST};lug=[['Campinho do Alto',40,-212,34],['Beco do Valão',-66,-10,16],['Largo da Bica',-28,60,16],['Bonde',150,-20,16],['Asfalto',44,208,30]]
il=dict(alt=b64(d.astype('<i2').tobytes()),n=513,sol=[float(v) for v in SOL],predios=INST,objetos=OBJ,plantas={n:b64(np.array([[round((x+512)*50),round((y+30)*200),round((z+512)*50),round(r*1e4),round(e*1e4)] for x,y,z,r,e in l]).clip(0,65535).astype('<u2').tobytes()) for n,l in PL.items()},lugares=lug,ruas=[],tanques=[],hist=HIS)
json.dump(il,open(J+'/dados/morro.json','w'),separators=(',',':'))
tp={n:t for n,t in T.items() if n in usa};tp.update({n:P0['tipos'][n] for n in usa if n not in T});json.dump(dict(lm=[2048,2632],esc=P0['esc'],tipos=tp),open(J+'/dados/morro_predios.json','w'),separators=(',',':'))
for f in('dados/morro.json','dados/morro_predios.json','tex/morro_sombra.webp','tex/morro_chao.webp','tex/morro_luz.webp','tex/morro_mapa.webp','tex/morro_sup.png','tex/morro_furo.png'): print(f,os.path.getsize(J+'/'+f)//1024,'KB')
