# Monta o morro inteiro: relevo em terraços, labirinto de becos, casas, luz de longe, mapa e pontos da missão.
import math,random,json,zlib,base64,sys,os,heapq
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
import casas
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../jogo');SEM=int(sys.argv[1]) if len(sys.argv)>1 else 11
T=casas.catalogo();P0=json.load(open(J+'/dados/predios.json'));SOL=np.array(json.load(open(J+'/dados/ilha.json'))['sol'])
NL=20;rz=random.Random(5);V=[-118.];L=[92.]
for k in range(1,NL): V.append(V[-1]+rz.uniform(15.2,16.4));L.append(L[-1]-rz.uniform(4.0,4.9))
q=(L[0]-7)/(L[0]-L[-1]);L=[7+(l-L[-1])*q for l in L];LU=118
def W(u,v): return u+7*np.sin(v/33+.6)+3*np.sin(v/14+u/37),v+8*np.sin(u/39+1.9+v/160)+2.6*np.sin(u/14+.4+v/23)+2*np.sin(v/50)
def IW(x,z):
  u,v=np.array(x,float),np.array(z,float)
  for _ in range(60): X,Z=W(u,v);u=u+(x-X);v=v+(z-Z)
  return u,v
def eixo(u,v): # tangente da viela (para +u) e direção que desce
  a=np.array(W(u-.5,v));b=np.array(W(u+.5,v));t=(b-a)/np.linalg.norm(b-a);return t,np.array((-t[1],t[0]))
LARG=[random.Random(k*7).uniform(1.25,1.85) for k in range(NL)];LARG[0]=2.2;LARG[-1]=5.2
CLAR=[dict(k=4,u0=-16,u1=14,n='Largo da Bica'),dict(k=9,u0=-100,u1=-70,n='Casa Azul'),dict(k=14,u0=44,u1=92,n='Quadra do Alto'),dict(k=17,u0=-74,u1=-46,n='Ferro-Velho')]
# ---- labirinto ----
def sorteia(sem):
  R=random.Random(sem);vert=[];mur=[]
  for k in range(NL-1):
    us=[];n=R.choice([3,3,4,4,5]) if k else 4;t=0
    while len(us)<n+2 and t<400:
      t+=1;u=R.uniform(-LU+6,LU-6)
      if any(abs(u-q)<13 for q in us): continue
      if any(c['k']==k and c['u0']-5<u<c['u1']+5 for c in CLAR): continue
      us.append(u)
    for i,u in enumerate(us): vert.append(dict(k=k,u=u,w=R.choice([1.8,1.8,2.4,2.4,3.0]),fim=i>=n))
  for k in range(1,NL-1):
    for u0 in R.sample([-92,-66,-40,-14,12,38,64,90],R.choice([2,3,3,4])):
      u=u0+R.uniform(-6,6)
      if any(v['k'] in(k,k-1) and abs(v['u']-u)<4 for v in vert): continue
      if any(c['k'] in(k,k-1) and c['u0']-4<u<c['u1']+4 for c in CLAR): continue
      mur.append((k,u))
  return vert,mur
def grafo(vert,mur,pts):
  N={k:[] for k in range(NL)}
  for i,v in enumerate(vert):
    if v['fim']: continue
    N[v['k']].append(('v',i,v['u']));N[v['k']+1].append(('v',i,v['u']))
  for n,(k,u) in pts.items(): N[k].append(('p',n,u))
  A={}
  def liga(a,b,d): A.setdefault(a,[]).append((b,d));A.setdefault(b,[]).append((a,d))
  for i,v in enumerate(vert):
    if not v['fim']: liga((v['k'],'v',i),(v['k']+1,'v',i),V[v['k']+1]-V[v['k']])
  for k,l in N.items():
    l.sort(key=lambda a:a[2])
    for a,b in zip(l,l[1:]):
      if any(m[0]==k and a[2]<m[1]<b[2] for m in mur): continue
      liga((k,*a[:2]),(k,*b[:2]),b[2]-a[2])
  return A
def menor(A,a,b):
  D={a:0};pai={};h=[(0,a)]
  while h:
    d,x=heapq.heappop(h)
    if x==b: break
    if d>D[x]: continue
    for y,c in A.get(x,[]):
      if d+c<D.get(y,1e9): D[y]=d+c;pai[y]=x;heapq.heappush(h,(d+c,y))
  if b not in D: return None,1e9
  p=[b]
  while p[-1]!=a: p.append(pai[p[-1]])
  return p[::-1],D[b]
PT={'ini':(0,0),'info':(10,-85),'chefe':(15,68),'fim':(NL-1,-20)}
best=None
for s in range(SEM*10000,SEM*10000+6000):
  vert,mur=sorteia(s);A=grafo(vert,mur,PT);r=[menor(A,(*[PT[a][0]],'p',a),(PT[b][0],'p',b)) for a,b in(('ini','info'),('info','chefe'),('chefe','fim'))];d=[x[1] for x in r]
  if max(d)>=1e8: continue
  # quanto do morro dá para visitar
  vis=set();f=[(0,'p','ini')]
  while f:
    x=f.pop()
    if x in vis: continue
    vis.add(x);f+=[y for y,_ in A.get(x,[])]
  tot=len({n for n in A});n=min(d[0],620)+min(d[1],560)+min(d[2],420)+300*len(vis)/tot-3*max(0,sum(d)-1700)
  if best is None or n>best[0]: best=(n,vert,mur,r,d,len(vis)/tot,A)
_,vert,mur,rot,dist,cob,GR=best;print('distâncias',[round(x) for x in dist],'visitável',round(cob,2),len(vert),len(mur))
def no(x):
  k,t,i=x;return (vert[i]['u'] if t=='v' else PT[i][1]),V[k]
# ---- relevo ----
g=np.arange(513)*2.-512;X,Z=np.meshgrid(g,g);U,VV=IW(X,Z)
def nivel(u,v):
  u=np.asarray(u,float);v=np.asarray(v,float);h=np.full(v.shape,L[0]);b=2.7
  for k in range(NL-1):
    a0,a1=V[k]+b,V[k+1]-b;t=np.clip((v-a0)/(a1-a0),0,1);y=L[k]+(L[k+1]-L[k])*t
    for c in CLAR:
      if c['k']==k: m=(u>c['u0'])&(u<c['u1']);y=np.where(m,np.where(v<V[k]+2.2,L[k],L[k+1]),y)
    h=np.where(v>V[k],y,h)
  return h
def bump(x,z,cx,cz,h,r,p=3): return h*np.exp(-(np.hypot(x-cx,z-cz)/r)**p)
def rui(x,z): return 2.2*np.sin(x/23+1)*np.sin(z/19)+1.3*np.sin(x/9+z/13)+.6*np.sin(x/5)*np.sin(z/6+2)
def terreno(x,z,u=None,v=None):
  if u is None: u,v=IW(x,z)
  h=nivel(u,v);fl=np.clip((np.abs(u)-124)/8,0,1);tr=np.clip((-187-v)/6,0,1)
  mata=L[0]-np.clip(-187-v,0,1e9)*.95+rui(x,z)*1.4;h=h*(1-tr)+np.maximum(mata,24+rui(x,z))*tr
  lado=np.maximum(0,np.abs(u)-140)*.42;h=np.where(v<V[-1]-4,np.maximum(h-lado,np.minimum(h,9+rui(x,z)*.5)),h);h=h+fl*rui(x,z)*.5*(v<V[-1]-6)
  ba=np.clip((v-V[-1]-10)/200,0,1);h=np.where(v>V[-1],7-ba*4.2,h);h=np.where(v>392,2.8-(v-392)*.16,h);h=np.maximum(h,-14)
  m=bump(x,z,400,-190,165,105)+bump(x,z,-420,-120,150,115)+bump(x,z,-190,-430,130,130)+bump(x,z,180,-450,150,120)+bump(x,z,470,150,95,80);m=m*(1+.05*np.sin(x/21)*np.sin(z/17))
  h=np.maximum(h,h*.35+m*.95) if np.ndim(h) else max(h,h*.35+m*.95);s=bump(x,z,318,462,150,46,4)+bump(x,z,255,474,62,48,3)+bump(x,z,-360,480,70,50,3);return np.where(s>3,np.maximum(h,s-14),h)
H=terreno(X,Z,U,VV)
def alt(x,z):
  a=(np.asarray(x,float)+512)/2;b=(np.asarray(z,float)+512)/2;i=np.clip(a.astype(int),0,511);j=np.clip(b.astype(int),0,511);f=a-i;h=b-j;p,q,r,s=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1];return np.where(f+h<=1,p+(q-p)*f+(r-p)*h,s+(r-s)*(1-f)+(q-s)*(1-h))
# ---- casas ----
R=random.Random(SEM);INST=[];CAIXA=[] # (x,z,hw,hd,yaw,topo,cor)
PAL=[(.86,.62,.16),(.20,.52,.62),(.74,.30,.30),(.32,.55,.28),(.88,.45,.18),(.85,.82,.74),(.36,.42,.70),(.80,.50,.58),(.62,.70,.40),(.90,.76,.45),(.55,.30,.45),(.78,.78,.80),(.25,.60,.50)]
def cor(): c=R.choice(PAL);k=R.uniform(.75,1.05);return [round(v*k,3) for v in c]
def poe(t,x,y,z,yaw,c1=None,c2=None):
  INST.append([t,round(float(x),2),round(float(y),3),round(float(z),2),round(float(yaw),4),*(c1 or cor()),*(c2 or R.choice([[.80,.78,.72],[.55,.66,.60],[.72,.62,.48],[.6,.62,.7]]))]);return INST[-1]
def bota(t,u,v,y,desce,**k): # desce: frente virada morro abaixo
  x,z=W(u,v);t_,n=eixo(u,v);n=n if desce else -n;yaw=math.atan2(n[0],n[1])+(R.uniform(-.022,.022) if t[0]=='c' and t[1].isdigit() else 0);i=poe(t,x,y,z,yaw,**k);q=T.get(t) or P0['tipos'][t];CAIXA.append((x,z,q['w']/2,q['d']/2,yaw,y+(q['cx'][4] if not(t[0]=='c' and t[1].isdigit()) else int(t[1])*casas.Pd+.3),i[5:8],t,u,v,y));return i
# nenhuma casa pode invadir o meio do beco nem da escadaria: empurra para longe até sobrar passagem
LV={};LR={}
for i,e in enumerate(vert): LV[i]=[(*W(e['u'],v),e['w']/2+.12) for v in np.arange(V[e['k']]-.5,V[e['k']+1]+.6,.35)]
for k in range(NL-1): LR[k]=[(*W(u,V[k]),LARG[k]-.32,u) for u in np.arange(-LU-2,LU+2.1,.5)]
def invade(x,z,hw,hd,yaw,pts):
  c,s=math.cos(yaw),math.sin(yaw);m=0
  for p in pts:
    dx,dz=p[0]-x,p[1]-z;lx=abs(dx*c-dz*s)-hw;lz=abs(dx*s+dz*c)-hd;d=math.hypot(max(lx,0),max(lz,0)) if max(lx,lz)>0 else max(lx,lz)
    m=max(m,p[2]-d)
  return m
def livra(t,u,v,k,desce):
  q=T.get(t) or P0['tipos'][t]
  for _ in range(30):
    x,z=W(u,v);t_,n=eixo(u,v);n=n if desce else -n;yaw=math.atan2(n[0],n[1]);ok=True
    for i,e in enumerate(vert):
      if e['k']!=k or abs(e['u']-u)>12: continue
      if invade(x,z,q['w']/2,q['d']/2,yaw,LV[i])>.01: u+=.09 if u>e['u'] else -.09;ok=False
    for kk in(k,k+1):
      if kk>=NL-1 or abs(u)>LU+2: continue
      if invade(x,z,q['w']/2,q['d']/2,yaw,[p for p in LR[kk] if abs(p[3]-u)<9])>.01: v+=.07 if v>V[kk] else -.07;ok=False
    if ok: break
  return u,v
PORW={}
for n in T:
  if n[0]=='c' and n[1].isdigit(): PORW.setdefault(T[n]['w'],[]).append(n)
def escolheCasa(larg,k,a,rota):
  if a and R.random()<(.40 if rota else .16):
    b=[n for n in('b0','b1','b2','b3','b4','b5') if T[n]['w']<=larg+.8]
    if b: return R.choice(b)
  w=[w for w in PORW if w<=larg+1.2] or [4.4];return R.choice([n for x in w for n in PORW[x] if not(a and n[1]=='3' and R.random()<.5)])
RU=[] # trechos da rota em (u,v)
for p,_ in rot: RU.append([no(x) for x in p])
def pertoRota(u,k): return any(abs(v-V[k])<1 and v2==v and min(a,b)-4<u<max(a,b)+4 for r in RU for (a,v),(b,v2) in zip(r,r[1:]))
FORA=178
for k in range(NL-1):
  vs=sorted([v for v in vert if v['k']==k],key=lambda v:v['u']);cort=[(v['u']-v['w']/2-.12,v['u']+v['w']/2+.12) for v in vs]+[(c['u0'],c['u1']) for c in CLAR if c['k']==k];cort.sort();ini=-FORA+R.uniform(0,6);fx=[]
  for a,b in cort: fx.append((ini,a));ini=b
  fx.append((ini,FORA-R.uniform(0,6)))
  for a,b in fx:
    for lado in(0,1):
      kk=k+lado;u=a
      while u<b-.6:
        d=b-u;t=escolheCasa(d,kk,lado==0 and abs(u)<LU-8,pertoRota(u+3,kk));q=T[t];w=q['w'];uc=u+w/2 if d>w else b-w/2 # a última encosta no fim
        if d<w and d<2.6: uc=(u+b)/2;t=R.choice(PORW[4.4]);q=T[t];w=q['w'];uc=b-w/2
        fo=abs(uc)>LU+4
        if abs(uc)>LU+11 and R.random()<.10: u+=w;continue
        h=LARG[kk]+(0 if t[0]=='b' else R.choice([0,.05,.15,.3,.45]));v=V[kk]+(h+q['d']/2)*(1 if lado==0 else -1);y=L[kk]+.08
        if kk==NL-1: v=V[kk]-LARG[kk]-q['d']/2
        if fo: y=float(alt(*W(uc,v)))+.2
        u2,v2=(uc,v) if fo else livra(t,uc,v,k,lado==1);bota(t,u2,v2,y,lado==1);u=uc+w/2+(0 if R.random()<.8 else .05)
# fecho das pontas dos becos
for k in range(1,NL-1):
  for s in(-1,1): x,z=W(s*(LU+3),V[k]);t_,n=eixo(s*(LU+3),V[k]);poe('muroB',x,L[k],z,math.atan2(-t_[0]*s,-t_[1]*s))
for k,u in mur: x,z=W(u,V[k]);t_,n=eixo(u,V[k]);poe('muroB',x,L[k],z,math.atan2(t_[0],t_[1]))
# escadarias
nd=0;OBJ=[]
def eixoV(u,v): a=np.array(W(u,v-.4));b=np.array(W(u,v+.4));t=(b-a)/np.linalg.norm(b-a);return t
for e in vert:
  k=e['k'];n='deg%d'%round(e['w']*10);v=V[k]+2.6;fim=V[k+1]-2.5
  while v<fim:
    x,z=W(e['u'],v);t=eixoV(e['u'],v);tt=np.array((t[1],-t[0]));y=max(float(alt(x+tt[0]*a*e['w']/2+t[0]*b,z+tt[1]*a*e['w']/2+t[1]*b)) for a in(-1,0,1) for b in(-.23,.23))+.012;poe(n,x,y,z,math.atan2(t[0],t[1]),[1,1,1],[1,1,1]);v+=.43;nd+=1
  if e['fim']: vv=R.uniform(V[k]+5,V[k+1]-3.4);x,z=W(e['u'],vv);t=eixoV(e['u'],vv);poe('muroA',x,float(alt(x,z)),z,math.atan2(t[0],t[1]))
# clareiras: contenção em cima e o que tem dentro
for c in CLAR:
  k=c['k'];u=c['u0']+1.6
  while u<c['u1']: x,z=W(u,V[k]+4.75);t,n=eixo(u,V[k]+4.75);poe('arrimo',x,L[k],z,math.atan2(n[0],n[1]));u+=3.7
def ob(n,x,z,yaw=0,e=1,y=None): OBJ.append([n,round(float(x),2),round(float(alt(x,z) if y is None else y),3),round(float(z),2),round(float(yaw),3),e])
def obu(n,u,v,yaw=0,e=1): x,z=W(u,v);ob(n,x,z,yaw,e)
CH={c['n']:c for c in CLAR};HIS={}
def casaClar(t,u,v,k): i=bota(t,u,v,L[k]+.06,True,c1=[.16,.40,.62] if t=='info' else [.80,.62,.22]);return i
HIS['info']=casaClar('info',-85,V[9]+9.0,10);HIS['chefe']=casaClar('chefe',80,V[14]+8.9,15)
i=bota('cobertura',57,V[14]+10.6,L[15],True);HIS['quadra']=[i[1],i[2],i[3],i[4]];bota('paredao',57,V[14]+5.6,L[15],True)
bota('boteco',-1,V[4]+10.4,L[5]+.03,True)
for u,v,n in((-13,11.5,'cadeira'),(-11.4,11.9,'mesa_centro'),(-10,11.4,'cadeira'),(8,12.6,'banco'),(10.5,8,'carroqueimado')): obu(n,u,V[4]+v,R.uniform(0,6))
for u,v,n in((-70,8,'carroqueimado'),(-62,9,'carroqueimado'),(-52,8,'carrocapa'),(-66,12,'pneu'),(-65.3,12.2,'pneu'),(-57,12,'barrilferr'),(-56.3,12.2,'barrilverm'),(-50,11,'gerador')): obu(n,u,V[17]+v,R.uniform(0,6))
for u,v,n in((-97,12.6,'carrocapa'),(-76,11.4,'caixote'),(-75,12.2,'caixote'),(-74,7.4,'barrilferr'),(-94,8,'gerador'),(-73.6,8.6,'barrilverm'),(-98,14.4,'latalixo'),(-73,14.2,'pneu')): obu(n,u,V[9]+v,R.uniform(-.3,.3) if n=='barreira' else R.uniform(0,6))
for u,v,n in((48,8,'barrilferr'),(49,8.4,'barrilferr'),(68,8.4,'caixote'),(64,10,'caixamilitar'),(55,12,'barreira'),(60,12.4,'barreira'),(70,13,'barreira'),(72,12.6,'barrilverm'),(89.5,8,'carrocapa'),(89.5,12,'barrilferr'),(68.2,6.6,'gerador'),(47,12.6,'caixote'),(75,13,'barreira2'),(57,7.2,'mesa_centro')): obu(n,u,V[14]+v,R.uniform(-.2,.2) if n.startswith('barreira') else R.uniform(0,6))
# campinho, igreja e casas do alto
for s in(-1,1):
  for i in range(8): u=s*(37.5+(i%2)*6.2);v=-128-7.0*(i//2)-(0 if i%2 else 1.5);t=R.choice([n for n in T if n[0]=='c' and n[1] in'12']);x,z=W(u,v);poe(t,x,L[0]+.05,z,-s*math.pi/2);CAIXA.append((x,z,T[t]['d']/2,T[t]['w']/2,0,L[0]+int(t[1])*2.75,INST[-1][5:8],t,u,v,L[0]))
  a=44
  while a<LU+3: t=R.choice([n for n in T if n[0]=='c' and n[1] in'12']);bota(t,s*(a+T[t]['w']/2),V[0]-LARG[0]-3.2,L[0]+.05,True);a+=T[t]['w']
  a=50
  while a<LU: t=R.choice([n for n in T if n[0]=='c' and n[1] in'123']);bota(t,s*(a+T[t]['w']/2),V[0]-LARG[0]-9.6,L[0]+.05,False);a+=T[t]['w']+.2
  x,z=W(s*(LU+3),V[0]);t_,n=eixo(s*(LU+3),V[0]);poe('muroB',x,L[0],z,math.atan2(-t_[0]*s,-t_[1]*s))
bota('igreja',16,-170,L[0]+.05,True,c1=[.85,.80,.66])
for u in np.arange(-52,56,4.4): x,z=W(u,-183.5);t,n=eixo(u,-183.5);poe('muroB',x,L[0],z,math.atan2(n[0],n[1]))
for s in(-1,1):
  for v in np.arange(-184,-122,4.6): x,z=W(s*50,v);t=eixoV(s*50,v);poe('muroB',x,L[0],z,math.atan2(-t[1],t[0]))
for v in(-176,-134): x,z=W(-8,v);poe('trave',x,L[0],z,0 if v<-150 else math.pi)
for u,v,n in((-28,-131,'banco'),(-22,-131,'banco'),(24,-135,'barrilferr'),(25,-134.4,'barrilferr'),(-34,-150,'caixote'),(-33,-151,'caixote'),(28,-128,'carroqueimado'),(-30,-124,'barreira')): obu(n,u,v,R.uniform(0,.4))
# beco: passagens cobertas, varais, fios e bagulho
MIUDO=['latalixo','lixo','gas','caixa_papelao','barrilazul','cimento','pneu','cadeira','lixo','utilidade','caixote','galao','banco','ar','barrilferr','criado','caixa_papelao','cimento']
for k in range(NL-1):
  u=-LU+6
  while u<LU-6:
    livre=not any(c['k'] in(k,k-1) and c['u0']-3<u<c['u1']+3 for c in CLAR) and not any(v['k'] in(k,k-1) and abs(v['u']-u)<3.2 for v in vert) and not any(m[0]==k and abs(m[1]-u)<4 for m in mur) and not(k==0 and abs(u)<44)
    x,z=W(u,V[k]);t,n=eixo(u,V[k]);ya=math.atan2(t[0],t[1])
    if livre:
      r=R.random()
      if r<.13 and k>0: poe('ponte%d'%R.randrange(3),x,L[k]+R.choice([0,0,.2]),z,ya)
      elif r<.30: xx,zz=W(u,V[k]-1.6);poe('varal%d'%R.randrange(3),xx,L[k]+R.uniform(.1,1.6),zz,math.atan2(n[0],n[1]))
      if R.random()<.52:
        s=R.choice([-1,1]);d=LARG[k]-.38;m=R.choice(MIUDO);obu(m,u+R.uniform(-2,2),V[k]+s*d,math.atan2(-n[0]*s,-n[1]*s)+R.uniform(-.3,.3))
        if R.random()<.4: obu(R.choice(['lixo','caixa_papelao','galao','gas']),u+R.uniform(2.3,3),V[k]+s*(d+.05),R.uniform(0,6))
    if not(k==0 and abs(u)<40):
      s=R.choice([-1,1])*(LARG[k]-.5);xx,zz=W(u,V[k]+s);poe('fios%d'%R.randrange(4),xx,L[k]+R.uniform(0,1.2),zz,ya+R.uniform(-.08,.08),[1]*3,[1]*3)
    u+=R.uniform(7,11)
# rua lá embaixo: barreira do exército e carros
fu=PT['fim'][1]
for i in range(5): obu('barreira',fu-6+i*2.1,V[-1]+7.5,R.uniform(-.1,.1))
for u,n in((fu-9,'barreira2'),(fu+6,'barreira2'),(-70,'carroqueimado'),(30,'carrocapa'),(62,'carroqueimado'),(-95,'carrocapa'),(95,'carrocapa'),(-40,'barreira2'),(12,'latalixo')): obu(n,u,V[-1]+R.uniform(-2.5,3.5),R.uniform(1.2,1.9) if 'carro' in n else 0)
for u in range(-110,111,22): obu('poste',u,V[-1]+5.9,math.pi)
for s in(-1,1): x,z=W(s*(LU+8),V[-1]);[poe('muroB',*(lambda p:(p[0],L[-1],p[1]))(W(s*(LU+8),V[-1]+o)),math.pi/2) for o in(-4,1,6,11)]
u=-LU-8
while u<LU+8: x,z=W(u+3,V[-1]+13.6);t,n=eixo(u+3,V[-1]+13.6);poe('muroB',x,L[-1]-.1,z,math.atan2(n[0],n[1]));u+=5.6
# cidade
CID=[]
for v in np.arange(V[-1]+34,384,27):
  for u in np.arange(-420,421,24):
    if R.random()<.14: continue
    uu=u+R.uniform(-2,2);x,z=W(uu,v+R.uniform(-2,2))
    if abs(x)>495 or not(2<float(alt(x,z))<14): continue
    t='alto%d'%R.randrange(4);c=R.choice([[.80,.78,.72],[.72,.70,.68],[.82,.74,.60],[.66,.72,.76],[.78,.62,.52],[.84,.84,.84]]);poe(t,x,alt(x,z),z,R.choice([0,math.pi]),c);CAIXA.append((x,z,T[t]['w']/2,T[t]['d']/2,0,float(alt(x,z))+30,c,t,uu,v,0));CID.append((x,z))
print('peças',len(INST),'degraus',nd,'casas',len(CAIXA),'objetos',len(OBJ),'cidade',len(CID))
# ---- árvores ----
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
  x,z=R.uniform(-505,505),R.uniform(-505,440);u,v=IW(x,z);h=float(alt(x,z))
  if h<1.6: continue
  sl=abs(float(alt(x+2,z))-h)+abs(float(alt(x,z+2))-h)
  den=1 if (v<-190 or abs(u)>182) and v<V[-1] else .12 if v>V[-1]+20 else .0
  if sl>5: den*=.15
  den=.8 if (abs(u)>50 and abs(u)<LU+6 and -186<v<-134) else den
  if R.random()>den or not livreCasa(x,z): continue
  pl(R.choice(['amendoeira','figueira','figueira','amendoeira','eucalipto']),x,z,R.uniform(.7,1.35));n+=1
for _ in range(500):
  x,z=R.uniform(-240,240),R.uniform(-215,190);u,v=IW(x,z)
  if (abs(u)>126 or v<-188) and livreCasa(x,z,.4): pl(R.choice(['arbusto1','arbusto2','arbusto2']),x,z,R.uniform(.8,1.5))
for u in(-34,-20,33): pl('amendoeira',*W(u,-180),.8)
for u in range(-400,401,17): x,z=W(u+R.uniform(-4,4),386+R.uniform(-3,3));pl(R.choice(['coqueiro1','coqueiro2']),x,z,R.uniform(.8,1.1))
for u in range(-115,116,19): pl('coqueiro2',*W(u,V[-1]+17),.9)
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
    rast((i[1],i[3],2.8,.5,i[4]),f)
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
UU,VX=IW(XX,ZZ);rng=np.random.default_rng(3);def_=lambda s:np.asarray(Image.fromarray((rng.random((1024//s,1024//s))*255).astype('u1')).resize((1024,1024),Image.BICUBIC))/255.
r1=def_(16)*.6+def_(6)*.4;casa=HB>ter+1;C=np.zeros((8,1024,1024));dentro=(np.abs(UU)<LU+6)&(VX>-187)&(VX<V[-1]-3)
beco=np.zeros(HB.shape)
for k in range(NL-1): beco=np.maximum(beco,np.clip(3.6-np.abs(VX-V[k])*.9,0,1))
for e in vert: beco=np.maximum(beco,np.where((VX>V[e['k']]-1)&(VX<V[e['k']+1]+1),np.clip(3.2-np.abs(UU-e['u'])*.9,0,1),0))
cl=np.zeros(HB.shape,bool)
for c in CLAR: cl|=(UU>c['u0'])&(UU<c['u1'])&(VX>V[c['k']]+2)&(VX<V[c['k']+1])
campo=(np.abs(UU)<40)&(VX<-121)&(VX>-186);rua=np.abs(VX-V[-1]-1)<6.6;asf=(VX>V[-1]+12)&(VX<392)
C[4]=np.where(dentro,np.maximum(beco,cl*1.),0);C[4]*=np.where(cl,.85,1);C[1]=np.where(dentro,1-C[4],0);C[1]=np.maximum(C[1],np.clip((r1-.56)*4,0,.75)*(C[4]>0)*(~cl));C[4]=np.clip(C[4]-C[1]*(C[4]>0),0,1)
m=np.clip((r1-.5)*5,0,1);C[1]=np.where(campo,1-m*.55,C[1]);C[4]=np.where(campo,0,C[4])
C[5]=np.where(rua|asf,1,0);C[4]=np.where((np.abs(VX-V[-1]-1)>=6.6)&(np.abs(VX-V[-1]-1)<9)&(np.abs(UU)<300),1,C[4]);C[4]=np.where(rua|asf,0,C[4]);C[1]=np.where(rua|asf|(C[4]>=1),0,C[1])
floresta=((VX<-189)|(np.abs(UU)>LU+10))&(VX<V[-1]-4);C[0]=np.where(floresta,np.clip(.55+(r1-.5)*2,0,1),C[0]);C[1]=np.where(floresta&(np.abs(UU)<185)&(VX>-187),np.clip(r1*1.1,0,1),C[1]);C[2]=np.where((VX>=392),1,C[2])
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
  x,z,hw,hd,yaw=c[:5];co,s=math.cos(yaw),math.sin(yaw);a=.35 if c[7][0] in'cb' and c[7][1].isdigit() else 0;pt=lambda hw,hd,ox=0,oz=0:[(2*(x+lx*co+lz*s+512+ox),2*(z-lx*s+lz*co+512+oz)) for lx,lz in((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))]
  D.polygon(pt(hw+a,hd+a,-dx*1.6,-dz*1.6),fill=(46,42,40))
for c in CAIXA:
  x,z,hw,hd,yaw=c[:5];co,s=math.cos(yaw),math.sin(yaw);a=1.0 if c[7][0] in'cb' and c[7][1].isdigit() else 0;t=R.random();k=R.uniform(.8,1.1);cr=(158,150,140) if t<.5 else (176,104,76) if t<.72 else (150,158,164) if t<.9 else tuple(v*230 for v in c[6])
  D.polygon([(2*(x+lx*co+lz*s+512),2*(z-lx*s+lz*co+512)) for lx,lz in((-hw-a,-hd-a),(hw+a,-hd-a),(hw+a,hd+a),(-hw-a,hd+a))],fill=tuple(int(min(255,v*k)) for v in cr))
  if t<.5 and c[7][0] in'cb': qx,qz=x+R.uniform(-1,1),z+R.uniform(-1,1);D.ellipse([2*(qx+511.3),2*(qz+511.3),2*(qx+512.7),2*(qz+512.7)],fill=(48,92,168))
mp.save(J+'/tex/morro_mapa.webp',quality=82,method=6)
# ---- missão: inimigos, achados e pontos de volta ----
def linha(r):
  P=[np.array(W(*p)) for p in r];Q=[]
  for (a,va),(b,vb) in zip(r,r[1:]):
    n=max(1,int(max(abs(b-a),abs(vb-va))/1.5));Q+=[(a+(b-a)*i/n,va+(vb-va)*i/n) for i in range(n)]
  return Q+[r[-1]]
LI=[linha(r) for r in RU];GRP=[];ITE=[];CPS=[]
def kde(v): return int(np.argmin([abs(v-q) for q in V]))
lajes=[c for c in CAIXA if c[7][0]=='c' and c[7][1] in'12' and len(T[c[7]]['col'])>=5 and abs(c[8])<LU]
for e,l in enumerate(LI):
  s=0;prox=36 if e==0 else 30;ant=np.array(W(*l[0]));i=0
  tot=sum(math.dist(W(*a),W(*b)) for a,b in zip(l,l[1:]));nx=0
  for p in l[1:]:
    q=np.array(W(*p));s+=np.linalg.norm(q-ant);ant=q
    if s>=prox and s<tot-16 and abs(p[1]-V[kde(p[1])])<1.2:
      dif=min(1,(e*.36+s/tot*.3));n=R.choice([2,2,3]) if dif<.3 else R.choice([2,3,3]) if dif<.7 else R.choice([3,3,4]);g=dict(e=e,x=round(float(q[0]),1),z=round(float(q[1]),1),n=n,laje=[],s=round(s))
      pr=[c for c in lajes if 5<math.dist((c[0],c[1]),q)<17 and c[10]<L[kde(p[1])]+6 and c[10]>L[kde(p[1])]-1]
      if pr and R.random()<.55:
        c=R.choice(pr);co,si=math.cos(c[4]),math.sin(c[4]);lz=c[3]-.55;g['laje'].append([round(float(c[0]+lz*si),2),round(float(c[10]+int(c[7][1])*casas.Pd),2),round(float(c[1]+lz*co),2),round(float(c[4]),2)])
      GRP.append(g);prox+=R.uniform(28,38)
      if nx%3==1: CPS.append(dict(e=e,x=g['x'],z=g['z'],s=round(s)))
      nx+=1
print('grupos',len(GRP),'inimigos',sum(g['n']+len(g['laje']) for g in GRP),'pontos de volta',len(CPS))
ENT=[]
for i in INST:
  if i[0] in('b0','b1','b2','b3','b4','b5'):
    c,s=math.cos(i[4]),math.sin(i[4]);ENT.append([[round(i[1]+o[0]*c+o[2]*s,2),round(i[2]+.02,2),round(i[3]-o[0]*s+o[2]*c,2)] for o in T[i[0]]['itens']])
x0,z0=W(-6,-150);xf,zf=W(PT['fim'][1],V[-1]+4.6)
HIS.update(ini=[round(float(x0),1),round(float(z0),1)],fim=[round(float(xf),1),round(float(zf),1)],grupos=GRP,volta=CPS,casas=ENT,rotas=[[[round(float(a),1) for a in W(*p)] for p in l[::3]+[l[-1]]] for l in LI],dist=[round(d) for d in dist],niveis=[round(l,2) for l in L])
a=np.round((np.clip(H,-29,220)+30)*256).astype(np.int64);d=a.copy();d[:,1:]=a[:,1:]-a[:,:-1];d=((d+32768)&65535)-32768;b64=lambda b:base64.b64encode(zlib.compress(b,9)).decode()
usa={i[0] for i in INST};lug=[['Campinho do Alto',*[round(float(v)) for v in W(-6,-154)],34]]+[[c['n'],*[round(float(v)) for v in W((c['u0']+c['u1'])/2,V[c['k']]+9)],16] for c in CLAR if c['n'] not in('Casa Azul','Quadra do Alto')]+[['Asfalto',*[round(float(v)) for v in W(40,V[-1])],30]]
il=dict(alt=b64(d.astype('<i2').tobytes()),n=513,sol=[float(v) for v in SOL],predios=INST,objetos=OBJ,plantas={n:b64(np.array([[round((x+512)*50),round((y+30)*200),round((z+512)*50),round(r*1e4),round(e*1e4)] for x,y,z,r,e in l]).clip(0,65535).astype('<u2').tobytes()) for n,l in PL.items()},lugares=lug,ruas=[],tanques=[],hist=HIS)
json.dump(il,open(J+'/dados/morro.json','w'),separators=(',',':'))
tp={n:t for n,t in T.items() if n in usa};tp.update({n:P0['tipos'][n] for n in usa if n not in T});json.dump(dict(lm=[2048,2632],esc=P0['esc'],tipos=tp),open(J+'/dados/morro_predios.json','w'),separators=(',',':'))
for f in('dados/morro.json','dados/morro_predios.json','tex/morro_sombra.webp','tex/morro_chao.webp','tex/morro_luz.webp','tex/morro_mapa.webp','tex/morro_sup.png'): print(f,os.path.getsize(J+'/'+f)//1024,'KB')
