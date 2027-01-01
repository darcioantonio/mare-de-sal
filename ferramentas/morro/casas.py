import json
# Peças do morro: casas de laje, barracos em que se entra, muros, degraus, fios e prédios da cidade.
import random,math,zlib,base64
import numpy as np
EP=512
C=dict(grama=0,terra=2,rocha=4,asfalto=6,pedra=7,reboco=9,liso=10,sujo=11,descascado=12,tijolo=13,concreto=14,concreto2=15,concreto3=16,telha=17,zinco=18,zincoferr=19,metalferr=20,metal=21,tabua=22,madeira=23,madeira2=24,ceramica=25,ladrilho=26,cimento=27,muralha=28,lona=29,vidro=30,grade=31,placas=32)
ESC={0:3.2,2:2.6,4:5,6:2.4,7:1.9,9:2.4,10:2.2,11:2.6,12:2.8,13:2.4,14:2.6,15:2.8,16:2.4,17:1.9,18:1.6,19:1.7,20:2,21:2,22:2.2,23:1.8,24:1.8,25:2.4,26:1.6,27:2.8,28:2.4,29:1.2,30:2,31:1.5,32:1}
LMY=2624+4 # linha do degradê de luz no fim do atlas
def lmx(m): return min(2040,max(4,math.sqrt(max(0,min(1,m))/1.2)*2047))
class Malha:
  def __init__(s): s.q=[[],[],[]]; s.col=[]; s.obj=[]; s.itens=[]
  def quad(s,p,cam,uv,bi=0,cor=(1,1,1),m=(.9,.9,.9,.9),f=0):
    a,b,c=(np.array(p[i],float) for i in(0,1,2)); n=np.cross(b-a,c-a); l=np.linalg.norm(n)
    if l<1e-7: c=np.array(p[3],float); n=np.cross(b-a,c-a); l=np.linalg.norm(n) or 1
    s.q[f].append((p,n/l,cam,bi,uv,m,cor))
  # retângulo: canto o, direita u, cima v (o normal é u x v)
  def ret(s,o,u,v,cam,bi=0,cor=(1,1,1),m=None,f=0,du=0,dv=0):
    o=np.array(o,float);u=np.array(u,float);v=np.array(v,float);e=ESC[cam];U=np.linalg.norm(u)/e;V=np.linalg.norm(v)/e
    p=[o,o+u,o+u+v,o+v];uv=[(du,dv),(du+U,dv),(du+U,dv+V),(du,dv+V)]
    if m is None: m=[.62+.34*min(1,max(0,q[1])/5) for q in p]
    elif not hasattr(m,'__len__'): m=(m,)*4
    s.quad(p,cam,uv,bi,cor,m,f)
  def caixa(s,x0,y0,z0,x1,y1,z1,cam,bi=0,cor=(1,1,1),m=None,f=0,faces='xXyYzZ'):
    X,Y,Z=x1-x0,y1-y0,z1-z0
    if 'Z' in faces: s.ret((x0,y0,z1),(X,0,0),(0,Y,0),cam,bi,cor,m,f)
    if 'z' in faces: s.ret((x1,y0,z0),(-X,0,0),(0,Y,0),cam,bi,cor,m,f)
    if 'X' in faces: s.ret((x1,y0,z1),(0,0,-Z),(0,Y,0),cam,bi,cor,m,f)
    if 'x' in faces: s.ret((x0,y0,z0),(0,0,Z),(0,Y,0),cam,bi,cor,m,f)
    if 'Y' in faces: s.ret((x0,y1,z1),(X,0,0),(0,0,-Z),cam,bi,cor,m,f)
    if 'y' in faces: s.ret((x0,y0,z0),(X,0,0),(0,0,Z),cam,bi,cor,m,f)
  def cil(s,cx,y0,cz,r,h,n,cam,cor,f=0,r2=None,tampa=True):
    r2=r if r2 is None else r2;P=[(math.cos(2*math.pi*i/n),math.sin(2*math.pi*i/n)) for i in range(n)]
    for i in range(n):
      a,b=P[i],P[(i+1)%n]
      s.quad([(cx+b[0]*r,y0,cz+b[1]*r),(cx+a[0]*r,y0,cz+a[1]*r),(cx+a[0]*r2,y0+h,cz+a[1]*r2),(cx+b[0]*r2,y0+h,cz+b[1]*r2)],cam,[(0,0),(.3,0),(.3,.4),(0,.4)],0,cor,(.8,.8,.95,.95),f)
    if tampa:
      for i in range(0,n-2,2):
        a,b,c,d=P[0],P[(i+3)%n],P[i+2],P[i+1]
        if i+3>n-1: b=P[0]
        s.quad([(cx+q[0]*r2,y0+h,cz+q[1]*r2) for q in((P[0],P[min(i+3,n-1)],P[i+2],P[i+1]))],cam,[(.1,.1),(.2,.1),(.2,.2),(.1,.2)],0,cor,(.95,)*4,f)
  # parede com vãos. o: canto de baixo à esquerda de quem olha de fora; u: direita; furos: (s0,s1,y0,y1)
  def parede(s,o,u,W,y0,y1,cam,bi=0,cor=(1,1,1),furos=(),f=0,m=None):
    u=np.array(u,float);xs=sorted({0,W,*[a for q in furos for a in q[:2]]});ys=sorted({y0,y1,*[a for q in furos for a in q[2:4]]});o=np.array(o,float)
    for j in range(len(ys)-1):
      i=0
      while i<len(xs)-1:
        def tem(i): 
          cx=(xs[i]+xs[i+1])/2;cy=(ys[j]+ys[j+1])/2
          return any(q[0]<cx<q[1] and q[2]<cy<q[3] for q in furos)
        if tem(i): i+=1;continue
        k=i
        while k+1<len(xs)-1 and not tem(k+1): k+=1
        s.ret(o+u*xs[i]+np.array((0,ys[j],0)),u*(xs[k+1]-xs[i]),(0,ys[j+1]-ys[j],0),cam,bi,cor,m,f,xs[i]/ESC[cam],ys[j]/ESC[cam]);i=k+1
  def pronta(s,w,d):
    T=[*s.q[0],*s.q[1],*s.q[2]];n=len(T)*4;ps=np.zeros((n,3));nr=np.zeros((n,3));la=np.zeros(n,'u1');bi=np.zeros(n,'u1');uv=np.zeros((n,2));lm=np.zeros((n,2));co=np.zeros((n,3))
    for i,(p,nn,c,b,U,m,k) in enumerate(T):
      for j in range(4):
        v=i*4+j;ps[v]=p[j];nr[v]=nn;la[v]=c;bi[v]=b;uv[v]=U[j];lm[v]=(lmx(m[j]),LMY);co[v]=k
    cx=[*ps.min(0),*ps.max(0)]
    b=np.round(ps*EP).clip(-32767,32767).astype('<i2').tobytes()+np.round(nr*127).astype('i1').tobytes()+la.tobytes()+bi.tobytes()+np.round(uv*512).clip(-32767,32767).astype('<i2').tobytes()+np.round(lm*8).astype('<u2').tobytes()+np.round(co*100).clip(0,255).astype('u1').tobytes()
    return dict(w=w,d=d,n=len(T),ep=EP,faixas=[len(x) for x in s.q],cx=[round(float(v),3) for v in cx],malha=base64.b64encode(zlib.compress(b,9)).decode(),col=[[round(float(v),3) for v in c] for c in s.col],itens=s.itens,obj=s.obj)
  def bloco(s,cx,cz,hx,hz,y0,y1,sup=0,yaw=0): s.col.append([cx,cz,hx,hz,yaw,y0,y1,0,0,0,sup,0])
Pd=2.75
AZUL=(.10,.26,.62)
def ladoDe(k,w,d): # canto esquerdo visto de fora, direita, largura
  return {'F':((-w/2,0,d/2),(1,0,0),w),'T':((w/2,0,-d/2),(-1,0,0),w),'D':((w/2,0,d/2),(0,0,-1),d),'E':((-w/2,0,-d/2),(0,0,1),d)}[k]
def janela(M,o,u,s0,s1,y0,y1,R,tipo,bi0=0):
  o=np.array(o,float);u=np.array(u,float);n=np.cross(u,(0,1,0));W=s1-s0;H=y1-y0;p=lambda s,y,z:o+u*s+np.array((0,y,0))+n*z;pr=.11;co=C['concreto3']
  M.quad([p(s0,y0,0),p(s1,y0,0),p(s1,y0,-pr),p(s0,y0,-pr)],co,[(0,0),(.5,0),(.5,.1),(0,.1)],0,(.9,)*3,(.7,)*4)
  M.quad([p(s0,y1,-pr),p(s1,y1,-pr),p(s1,y1,0),p(s0,y1,0)],co,[(0,0),(.5,0),(.5,.1),(0,.1)],0,(.6,)*3,(.6,)*4)
  M.quad([p(s0,y0,-pr),p(s0,y1,-pr),p(s0,y1,0),p(s0,y0,0)],co,[(0,0),(.1,0),(.1,.5),(0,.5)],0,(.75,)*3,(.6,)*4)
  M.quad([p(s1,y0,0),p(s1,y1,0),p(s1,y1,-pr),p(s1,y0,-pr)],co,[(0,0),(.1,0),(.1,.5),(0,.5)],0,(.75,)*3,(.6,)*4)
  z=-pr+.01;e=.045
  if tipo=='vidro' or tipo=='grade':
    M.ret(p(s0,y0,z),u*W,(0,H,0),C['vidro'],0,(.34,.38,.42),.7);cf=R.choice([(.85,.86,.88),(.25,.17,.10),(.75,.75,.72)])
    for a,b in((s0,s0+e),(s1-e,s1),((s0+s1-e)/2,(s0+s1+e)/2)): M.ret(p(a,y0,z+.03),u*(b-a),(0,H,0),C['metal'],0,cf,.75)
    for a,b in((y0,y0+e),(y1-e,y1)): M.ret(p(s0,a,z+.032),u*W,(0,b-a,0),C['metal'],0,cf,.75)
    if tipo=='grade':
      k=int(W/.16)
      for i in range(1,k): M.ret(p(s0+W*i/k-.009,y0,-.01),u*.018,(0,H,0),C['metal'],0,(.12,.12,.13),.75)
      for y in(.25,.75): M.ret(p(s0,y0+H*y,-.006),u*W,(0,.02,0),C['metal'],0,(.12,.12,.13),.75)
  elif tipo=='veneziana':
    M.ret(p(s0,y0,z+.02),u*W,(0,H,0),C['tabua'],2,(.8,.8,.8),.75);M.ret(p((s0+s1)/2-.012,y0,z+.03),u*.024,(0,H,0),C['metal'],0,(.15,)*3,.7)
  else: # tijolo vazado
    M.ret(p(s0,y0,z+.03),u*W,(0,H,0),C['grade'],0,(.75,.42,.28),.6)
def chapa(M,x0,x1,z0,y0,z1,y1,esp=.10,sup=2): # telhado inclinado que aguenta gente em cima: y0 em z0, y1 em z1
  if z0>z1: z0,y0,z1,y1=z1,y1,z0,y0
  M.col.append([(x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,0,(y0+y1)/2-esp,(y0+y1)/2,0,(y1-y0)/(z1-z0),esp,sup,0])
def casa(R,w,d,and_,estilo,M=None,laje=None):
  """casa maciça, fachada na frente (+z). estilo: 'tijolo','pintada','mista'"""
  oco=M is not None;M=M or Malha();H=and_*Pd;e=0
  acab=[]
  for k in range(and_):
    if estilo=='tijolo' or (estilo=='mista' and k>0): acab.append((C['tijolo'],4,(1,1,1)))
    else: acab.append((R.choice([C['reboco'],C['liso'],C['sujo'],C['descascado']]),4+2 if (k==0 or R.random()<.7) else 4+2,(1,1,1)))
  M.caixa(-w/2,-7,-d/2,w/2,0,d/2,C['sujo'],0,(.62,.60,.57),None,1,'xXzZ')
  for l in 'FTDE':
    o,u,W=ladoDe(l,w,d);uu=np.array(u,float)
    for k in range(1 if oco else 0,and_):
      y0=k*Pd;y1=y0+Pd;cam,bi,cor=acab[k];furos=[];porta=None
      if l=='F' and k==0:
        a=R.uniform(.5,W-1.55);porta=(a,a+.92,0,2.12);furos.append(porta)
        if W>4.1:
          ls=[(q0,q1) for q0,q1 in((.35,a-.3),(a+1.2,W-.35)) if q1-q0>1]
          if ls:
            q0,q1=max(ls,key=lambda t:t[1]-t[0]);jw=min(1.35,q1-q0);s0=R.uniform(q0,q1-jw);furos.append((s0,s0+jw,1.0,2.05))
      elif l in 'FT' or R.random()<.45:
        n=2 if W>5.6 and R.random()<.7 else 1;cw=W/n
        for i in range(n):
          jw=R.choice([.9,1.2,1.5]) if l in'FT' else R.choice([.6,.9]);jh=1.1 if jw>.7 else .7;s0=i*cw+R.uniform(.35,max(.36,cw-jw-.35))
          if l=='F' and k>0 and R.random()<.3: furos.append((s0,s0+.85,y0+.02,y0+2.1,'p'))
          else: furos.append((s0,s0+jw,y0+2.05-jh,y0+2.05))
      M.parede(o,u,W,y0,y1,cam,bi,cor,[q[:4] for q in furos],0)
      # longe: parede lisa + vãos escuros
      M.ret(np.array(o)+(0,y0,0),uu*W,(0,Pd,0),cam,bi,cor,None,2)
      n_=np.cross(uu,(0,1,0))
      for q in furos: M.ret(np.array(o)+uu*q[0]+(0,q[2],0)+n_*.02,uu*(q[1]-q[0]),(0,q[3]-q[2],0),C['vidro'],0,(.30,.32,.35),.7,2)
      for q in furos:
        if q is porta or len(q)>4:
          p=lambda s,y,z:np.array(o)+uu*s+np.array((0,y,0))+n_*z;cp=R.choice([((.30,.32,.35),C['metal'],0),((1,1,1),C['madeira2'],0),((.9,.9,.9),C['metal'],2),((.55,.30,.16),C['madeira'],0)])
          M.quad([p(q[0],q[2],-.10),p(q[0],q[3],-.10),p(q[0],q[3],0),p(q[0],q[2],0)],C['concreto3'],[(0,0),(.1,0),(.1,.8),(0,.8)],0,(.7,)*3,(.6,)*4)
          M.quad([p(q[1],q[2],0),p(q[1],q[3],0),p(q[1],q[3],-.10),p(q[1],q[2],-.10)],C['concreto3'],[(0,0),(.1,0),(.1,.8),(0,.8)],0,(.7,)*3,(.6,)*4)
          M.quad([p(q[0],q[3],-.1),p(q[1],q[3],-.1),p(q[1],q[3],0),p(q[0],q[3],0)],C['concreto3'],[(0,0),(.1,0),(.1,.8),(0,.8)],0,(.5,)*3,(.55,)*4)
          M.ret(p(q[0],q[2],-.095),uu*(q[1]-q[0]),(0,q[3]-q[2],0),cp[1],cp[2],cp[0],.68)
          M.caixa(*np.minimum(p(q[1]-.14,q[2]+1.0,-.09),p(q[1]-.10,q[2]+1.12,-.05)),*np.maximum(p(q[1]-.14,q[2]+1.0,-.09),p(q[1]-.10,q[2]+1.12,-.05)),C['metal'],0,(.8,.75,.6),.8)
          if len(q)>4 and l=='F': # varanda
            b0,b1=q[0]-.35,q[1]+.35;z=.62;a0=p(b0,q[2]-.14,0);a1=p(b1,q[2],z);M.caixa(*np.minimum(a0,a1),*np.maximum(a0,a1),C['concreto'],4,(.8,)*3)
            for i in range(9): x=b0+.03+(b1-b0-.06)*i/8;v0=p(x-.012,q[2],z-.05);v1=p(x+.012,q[2]+.95,z-.026);M.caixa(*np.minimum(v0,v1),*np.maximum(v0,v1),C['metal'],0,(.14,.14,.15),.85,0,'xXzZ')
            v0=p(b0,q[2]+.95,z-.07);v1=p(b1,q[2]+1.0,z-.02);M.caixa(*np.minimum(v0,v1),*np.maximum(v0,v1),C['metal'],0,(.14,.14,.15),.9)
        else: janela(M,o,u,*q[:4],R,R.choice(['vidro','vidro','grade','veneziana','vazado']) if q[1]-q[0]>.7 else R.choice(['vazado','vidro']))
      # faixa da laje e pilares de concreto
      L=.05;yb=y1-.17
      q0=np.array(o)-uu*L+n_*L
      M.ret(q0+(0,yb,0),uu*(W+2*L),(0,.17,0),C['concreto'],4,(.82,.80,.77),None,1);M.quad([q0+uu*(W+2*L)+(0,yb,0),q0+(0,yb,0),q0+(0,yb,0)-n_*L,q0+uu*(W+2*L)+(0,yb,0)-n_*L],C['concreto'],[(0,0),(2,0),(2,.1),(0,.1)],0,(.5,)*3,(.6,)*4)
      M.quad([q0+(0,y1,0),q0+uu*(W+2*L)+(0,y1,0),q0+uu*(W+2*L)+(0,y1,0)-n_*L,q0+(0,y1,0)-n_*L],C['concreto'],[(0,0),(2,0),(2,.1),(0,.1)],0,(.9,)*3,(.9,)*4)
      if cam==C['tijolo']:
        for s0 in(0,W-.2):
          M.ret(np.array(o)+uu*s0+(0,y0,0)+n_*.018,uu*.2,(0,Pd-.17,0),C['concreto'],4,(.86,.83,.79))
  # cobertura
  if not oco: M.ret((-w/2,H,d/2),(w,0,0),(0,0,-d),C['cimento'],0,(.98,.93,.85),.97,1);M.bloco(0,0,w/2,d/2,-7,H)
  elif not laje:
    M.ret((-w/2,H,d/2),(w,0,0),(0,0,-d),C['cimento'],0,(.98,.93,.85),.97,1);M.bloco(0,0,w/2,d/2,Pd-.12,H)
  r=R.random();pa=0
  if laje: r=R.choice([.2,.95,.95])
  if r<.50: # mureta em volta
    pa=R.choice([.55,.85,1.0]);cm=C['tijolo'] if R.random()<.75 else C['sujo'];t=.11
    for x0,z0,x1,z1 in((-w/2,d/2-t,w/2,d/2),(-w/2,-d/2,w/2,-d/2+t),(-w/2,-d/2+t,-w/2+t,d/2-t),(w/2-t,-d/2+t,w/2,d/2-t)):
      M.caixa(x0,H,z0,x1,H+pa,z1,cm,0,(1,1,1),.95,1,'xXYzZ');M.bloco((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,H,H+pa)
  elif r<.70: # telhado de zinco inclinado
    h0,h1=(.25,.95) if R.random()<.5 else (.95,.25);b=.28;cm=R.choice([C['zinco'],C['zincoferr']]);yf,yt=H+h0,H+h1
    M.quad([(-w/2-b,yf,d/2+b),(w/2+b,yf,d/2+b),(w/2+b,yt,-d/2-b),(-w/2-b,yt,-d/2-b)],cm,[(0,0),(w/1.6,0),(w/1.6,d/1.6),(0,d/1.6)],0,(1,1,1),(.98,)*4,1)
    M.quad([(-w/2-b,yt-.03,-d/2-b),(w/2+b,yt-.03,-d/2-b),(w/2+b,yf-.03,d/2+b),(-w/2-b,yf-.03,d/2+b)],cm,[(0,0),(w/1.6,0),(w/1.6,d/1.6),(0,d/1.6)],0,(.6,)*3,(.55,)*4,0)
    for l in 'FTDE':
      o,u,W=ladoDe(l,w,d);ya={'F':(yf,yf),'T':(yt,yt),'D':(yf,yt),'E':(yt,yf)}[l];o=np.array(o);uu=np.array(u);M.quad([o+(0,H,0),o+uu*W+(0,H,0),o+uu*W+(0,ya[1]-.04,0),o+(0,ya[0]-.04,0)],C['tijolo'],[(0,0),(W/1.9,0),(W/1.9,.5),(0,.5)],0,(1,1,1),(.9,)*4,1)
    M.bloco(0,0,w/2,d/2,H,H+.2,2);chapa(M,-w/2-b,w/2+b,d/2+b,yf,-d/2-b,yt)
  elif r<.86: # terraço com cobertura
    y=H+2.25;cm=R.choice([C['zinco'],C['zincoferr']]);k=.85;chapa(M,-w/2,w/2,d/2,y,-d/2*k,y+.3)
    M.quad([(-w/2,y,d/2),(w/2,y,d/2),(w/2,y+.3,-d/2*k),(-w/2,y+.3,-d/2*k)],cm,[(0,0),(w/1.6,0),(w/1.6,d/1.6),(0,d/1.6)],0,(1,1,1),(.98,)*4,1);M.quad([(-w/2,y+.27,-d/2*k),(w/2,y+.27,-d/2*k),(w/2,y-.03,d/2),(-w/2,y-.03,d/2)],cm,[(0,0),(w/1.6,0),(w/1.6,d/1.6),(0,d/1.6)],0,(.6,)*3,(.55,)*4,1)
    for x in(-w/2+.08,w/2-.08):
      for z in(-d/2*k+.1,d/2-.1): M.caixa(x-.05,H,z-.05,x+.05,y+(.27 if z<0 else 0),z+.05,C['madeira'],0,(.8,)*3,.8,0,'xXzZ');M.bloco(x,z,.05,.05,H,y)
    t=.11;pa=.9
    for x0,z0,x1,z1 in((-w/2,d/2-t,w/2,d/2),(-w/2,-d/2,-w/2+t,d/2-t),(w/2-t,-d/2,w/2,d/2-t)): M.caixa(x0,H,z0,x1,H+pa,z1,C['tijolo'],0,(1,1,1),.9,1,'xXYzZ');M.bloco((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,H,H+pa)
  else: # espera de ferro para mais um andar
    for x in(-w/2+.15,w/2-.15):
      for z in(-d/2+.15,d/2-.15):
        M.caixa(x-.1,H,z-.1,x+.1,H+.45,z+.1,C['concreto'],0,(.85,)*3,.9,0,'xXYzZ')
        for a,b in((-.06,-.06),(.06,.06),(-.06,.06),(.06,-.06)): M.caixa(x+a-.007,H+.45,z+b-.007,x+a+.007,H+1.05+R.uniform(-.1,.2),z+b+.007,C['metalferr'],0,(.6,.4,.3),.9,0,'xXzZ')
  # caixa d'água azul, parabólica, ar e canos
  if r<.70 or r>=.86:
    if R.random()<.86 and not(.5<=r<.7):
      x=R.uniform(-w/2+.9,w/2-.9) if not laje else -laje*(w/2-.9);z=-d/2+1.0;y=H+R.choice([.12,.5,.9]);
      if y>H+.2: M.caixa(x-.6,H,z-.6,x+.6,y,z+.6,C['tijolo'],0,(1,1,1),.9,0,'xXzZY')
      a=R.random();c=AZUL if a<.82 else (.62,.62,.60);M.cil(x,y,z,.58,.85,10,C['liso'],c,1,.70,False);M.cil(x,y+.85,z,.74,.14,10,C['liso'],tuple(v*1.1 for v in c),1,.42)
  if R.random()<.55:
    x=R.uniform(-w/2+.5,w/2-.5);z=d/2-.45;y=H+pa*.0;M.caixa(x-.02,y,z-.02,x+.02,y+1.25,z+.02,C['metal'],0,(.4,)*3,.9,0,'xXzZ');n=10;a=R.uniform(-.7,.7);ca,sa=math.cos(a),math.sin(a);P=[]
    for i in range(n): t=2*math.pi*i/n;X=math.cos(t)*.42;Y=math.sin(t)*.42;P.append((x+X*ca+Y*.42*sa,y+1.3+Y*.9,z+.06-X*sa+Y*-.42*ca+.1))
    ce=(x-sa*.12*0,y+1.3,z+.0)
    for i in range(n):
      b=P[(i+1)%n];g=P[i];M.quad([ce,g,b,ce],C['liso'],[(0,0),(.1,0),(.1,.1),(0,0)],0,(.55,.56,.58),(.95,)*4);M.quad([ce,b,g,ce],C['liso'],[(0,0),(.1,0),(.1,.1),(0,0)],0,(.42,.42,.44),(.8,)*4)
  if R.random()<.6 and and_>1:
    s=R.uniform(-w/2+.5,w/2-.5);y=Pd+R.uniform(.35,.8);M.caixa(s-.4,y,d/2,s+.4,y+.54,d/2+.30,C['metal'],0,(.88,.88,.86),.85)
    for k in range(4): M.ret((s-.34,y+.08+.1*k,d/2+.303),(.46,0,0),(0,.05,0),C['metal'],0,(.2,)*3,.7)
  for k in range(R.choice([1,2,2])):
    x=R.uniform(-w/2+.1,w/2-.1) if not oco else R.choice([-1,1])*(w/2-.08-.09*k);c=R.choice([(.75,.75,.72),(.42,.30,.22),(.2,.2,.21)]);M.caixa(x-.035,0,d/2,x+.035,H-.17,d/2+.07,C['liso'],0,c,.8,0,'xXZ')
  if R.random()<.7 and not oco: x=R.uniform(-w/2+.3,w/2-.3);M.caixa(x-.17,1.35,d/2,x+.17,1.85,d/2+.13,C['metal'],0,(.55,.56,.56),.8)
  if oco: return M
  if R.random()<.35: # toldo de zinco sobre a porta
    b=.75;chapa(M,-w/2+.2,w/2-.2,d/2+b,2.22,d/2,2.5);M.quad([(-w/2+.2,2.22,d/2+b),(w/2-.2,2.22,d/2+b),(w/2-.2,2.5,d/2),(-w/2+.2,2.5,d/2)],C['zinco'],[(0,0),(3,0),(3,.6),(0,.6)],0,(1,1,1),(.95,)*4,0);M.quad([(-w/2+.2,2.48,d/2),(w/2-.2,2.48,d/2),(w/2-.2,2.2,d/2+b),(-w/2+.2,2.2,d/2+b)],C['zinco'],[(0,0),(3,0),(3,.6),(0,.6)],0,(.55,)*3,(.55,)*4,0)
  return M.pronta(w,d)
def barraco(R,w,d,and_,estilo,salas=1,especial=None):
  """casa em que se entra: térreo oco, piso no nível do beco"""
  M=Malha();H=and_*Pd;t=.15;cam=C['tijolo'] if estilo=='tijolo' else R.choice([C['reboco'],C['sujo'],C['descascado']]);bi=4 if estilo=='tijolo' else 6
  M.caixa(-w/2,-7,-d/2,w/2,-.02,d/2,C['sujo'],0,(.62,.60,.57),None,1,'xXzZ')
  pw=1.35;dx=especial.get('porta',-w/4) if especial else R.choice([-1,1])*w*.22;s=dx+w/2-pw/2;F={'F':[(s,s+pw,0,2.15)],'T':[],'D':[],'E':[]}
  for q in((.4,s-.35),(s+pw+.35,w-.4)):
    if q[1]-q[0]>1.0: jw=min(1.5,q[1]-q[0]);c=(q[0]+q[1])/2;F['F'].append((c-jw/2,c+jw/2,.95,2.0))
  if R.random()<.6 or especial: F['D'].append((d*.35,d*.35+1.1,.95,2.0))
  if especial: F['E'].append((d*.35,d*.35+1.1,.95,2.0))
  def luz(p): # claridade dentro: perto de porta e janela é mais claro
    v=.07
    for l in F:
      o,u,W=ladoDe(l,w,d)
      for q in F[l]:
        c=np.array(o)+np.array(u)*(q[0]+q[1])/2+(0,(q[2]+q[3])/2,0);a=(q[1]-q[0])*(q[3]-q[2]);r=np.linalg.norm(np.array(p)-c);v+=.34*a/(1.1+r*r)
    return min(.5,v)
  def fatia(o,u,v,camd,bi,cor,nu,nv,f=0):
    o=np.array(o,float);u=np.array(u,float);v=np.array(v,float);e=ESC[camd];U=np.linalg.norm(u);V=np.linalg.norm(v)
    for i in range(nu):
      for j in range(nv):
        P=[o+u*a/nu+v*b/nv for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1))];M.quad(P,camd,[(U*a/nu/e,V*b/nv/e) for a,b in((i,j),(i+1,j),(i+1,j+1),(i,j+1))],bi,cor,[luz(p) for p in P],f)
  for l in 'FTDE':
    o,u,W=ladoDe(l,w,d);uu=np.array(u,float);n_=np.cross(uu,(0,1,0));o=np.array(o,float)
    M.parede(o,u,W,0,Pd,cam,bi,(1,1,1),F[l],0);M.ret(o,uu*W,(0,Pd,0),cam,bi,(1,1,1),None,2)
    for q in F[l]: M.ret(o+uu*q[0]+(0,q[2],0)+n_*.02,uu*(q[1]-q[0]),(0,q[3]-q[2],0),C['vidro'],0,(.2,.2,.22),.6,2)
    # por dentro, em pedaços de 1 m para a luz variar
    xs=sorted({t,W-t,*[a for q in F[l] for a in q[:2]],*[x for x in np.arange(1,W-t,1.1)]});ys=sorted({0,Pd-.12,*[a for q in F[l] for a in q[2:4]],1.1});oi=o-n_*t
    for i in range(len(xs)-1):
      for j in range(len(ys)-1):
        cx,cy=(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2
        if any(q[0]<cx<q[1] and q[2]<cy<q[3] for q in F[l]): continue
        P=[oi+uu*xs[i+1]+(0,ys[j],0),oi+uu*xs[i]+(0,ys[j],0),oi+uu*xs[i]+(0,ys[j+1],0),oi+uu*xs[i+1]+(0,ys[j+1],0)];M.quad(P,C['reboco'],[(-a/2.4,b/2.4) for a,b in((xs[i+1],ys[j]),(xs[i],ys[j]),(xs[i],ys[j+1]),(xs[i+1],ys[j+1]))],1,(1,1,1),[luz(p) for p in P])
    for q in F[l]: # espessura do vão
      a,b=o+uu*q[0],o+uu*q[1];cc=(.75,)*3;co=C['concreto3']
      M.quad([a+(0,q[2],0),a+(0,q[2],0)-n_*t,a+(0,q[3],0)-n_*t,a+(0,q[3],0)],co,[(0,0),(.1,0),(.1,.8),(0,.8)],0,cc,(.6,.3,.3,.6));M.quad([b+(0,q[2],0)-n_*t,b+(0,q[2],0),b+(0,q[3],0),b+(0,q[3],0)-n_*t],co,[(0,0),(.1,0),(.1,.8),(0,.8)],0,cc,(.3,.6,.6,.3))
      M.quad([a+(0,q[3],0)-n_*t,b+(0,q[3],0)-n_*t,b+(0,q[3],0),a+(0,q[3],0)],co,[(0,0),(.5,0),(.5,.1),(0,.1)],0,cc,(.4,)*4)
      if q[2]>0: M.quad([a+(0,q[2],0),b+(0,q[2],0),b+(0,q[2],0)-n_*t,a+(0,q[2],0)-n_*t],co,[(0,0),(.5,0),(.5,.1),(0,.1)],0,cc,(.7,.7,.4,.4))
    # colisão: pedaços de parede em volta dos vãos
    xs=sorted({0,W,*[a for q in F[l] for a in q[:2]]})
    for i in range(len(xs)-1):
      cx=(xs[i]+xs[i+1])/2;q=next((q for q in F[l] if q[0]<cx<q[1]),None);c=o+uu*cx-n_*t/2;hx,hz=((xs[i+1]-xs[i])/2,t/2) if abs(uu[0])>.5 else (t/2,(xs[i+1]-xs[i])/2)
      for a,b in([(0,Pd)] if not q else [(0,q[2]),(q[3],Pd)]):
        if b-a>.05: M.bloco(c[0],c[2],hx,hz,a if a else -.3,b)
    q0=o-uu*.05+n_*.05;M.ret(q0+(0,Pd-.17,0),uu*(W+.1),(0,.17,0),C['concreto'],4,(.82,.80,.77),None,1)
    if and_>1:
      y0=Pd;h2=H-Pd;fu=[(W*.5-.6,W*.5+.6,y0+.95,y0+2.0)] if l in 'FTE' else [];M.parede(o,u,W,Pd,H,C['tijolo'],4,(1,1,1),fu,0);M.ret(o+(0,Pd,0),uu*W,(0,h2,0),C['tijolo'],4,(1,1,1),None,2);[janela(M,o,u,*f,R,'vidro') for f in fu];M.ret(q0+(0,H-.17,0),uu*(W+.1),(0,.17,0),C['concreto'],4,(.82,.80,.77),None,1)
  a=int(w/1.1)+1;b=int(d/1.1)+1
  fatia((-w/2+t,.0,d/2-t),(w-2*t,0,0),(0,0,-d+2*t),R.choice([C['ceramica'],C['ladrilho'],C['cimento']]),0,(1,1,1),a,b);M.quad([(dx-pw/2,0,d/2),(dx+pw/2,0,d/2),(dx+pw/2,0,d/2-t),(dx-pw/2,0,d/2-t)],C['cimento'],[(0,0),(.4,0),(.4,.1),(0,.1)],0,(.8,)*3,(.7,.7,.4,.4))
  fatia((-w/2+t,Pd-.12,-d/2+t),(w-2*t,0,0),(0,0,d-2*t),C['concreto2'],0,(.9,.9,.88),a,b)
  M.ret((-w/2,H,d/2),(w,0,0),(0,0,-d),C['cimento'],0,(.98,.93,.85),.97,1)
  M.bloco(0,0,w/2,d/2,-7,0,3);M.bloco(0,0,w/2,d/2,Pd-.12,H)
  # divisória com passagem
  def div(eixo,p,a0,a1,ab):
    for q0,q1,y0 in((a0,ab,0),(ab+1.35,a1,0),(ab,ab+1.35,2.12)):
      if q1-q0<.06: continue
      x0,z0,x1,z1=(p-.06,q0,p+.06,q1) if eixo=='x' else (q0,p-.06,q1,p+.06)
      k=max(1,int((q1-q0)/1.1))
      for i in range(k):
        g0=q0+(q1-q0)*i/k;g1=q0+(q1-q0)*(i+1)/k
        for s in(-1,1):
          if eixo=='x': P=[(p+.06*s,y0,g1 if s>0 else g0),(p+.06*s,y0,g0 if s>0 else g1),(p+.06*s,Pd-.12,g0 if s>0 else g1),(p+.06*s,Pd-.12,g1 if s>0 else g0)]
          else: P=[(g0 if s>0 else g1,y0,p+.06*s),(g1 if s>0 else g0,y0,p+.06*s),(g1 if s>0 else g0,Pd-.12,p+.06*s),(g0 if s>0 else g1,Pd-.12,p+.06*s)]
          M.quad(P,C['reboco'],[(0,0),(.4,0),(.4,1),(0,1)],1,(1,1,1),[luz(np.array(v)+0) for v in P])
      M.caixa(x0,y0,z0,x1,Pd-.12,z1,C['reboco'],0,(.8,)*3,.25,0,'xX' if eixo=='z' else 'zZ')
      M.bloco((x0+x1)/2,(z0+z1)/2,(x1-x0)/2,(z1-z0)/2,y0,Pd)
  if salas>=2: div('z',-d*.08,-w/2+t,w/2-t,(w*.18 if dx<0 else -w*.30))
  if salas>=3: div('x',.2,-d/2+t,-d*.08-.06,-d/2+t+.7)
  amb=95
  def o_(n,x,z,r=0,y=0): M.obj.append([n,x,y,z,r,amb])
  if especial and especial.get('n')=='info':
    o_('mesa_centro',1.0,1.2,.2);o_('poltrona',2.9,1.0,-1.6);o_('tv',-3.6,-3.0,.4);o_('cadeira',.4,2.0,2.6);o_('municao',1.0,1.2,.6,.525);o_('caixamilitar',3.6,-3.1,0);o_('caixamilitar',3.6,-3.1,.1,.29);o_('criado',-3.6,2.6,1.57);o_('caixa_papelao',-1.8,-3.2,.5)
  else:
    L=[('poltrona',R.uniform(-.8,.8)),('tv',0),('criado',0),('cadeira',2),('caixa_papelao',.5),('mesa_centro',0),('gas',0),('banco',0)];R.shuffle(L)
    ps=[(w/2-.75,-d/2+.75),(-w/2+.75,-d/2+.75),((w/2-.7)*(-1 if dx>0 else 1),d*.12),(0,-d/2+.6)]
    for (n,r),(x,z) in zip(L[:R.choice([2,3,4])],ps): o_(n,x,z,r+math.atan2(-x,-z))
  M.itens+= [[round(x,2),.02,round(z,2),110] for x,z in((w*.22,-d*.27),(-w*.2,-d*.24),(w*.1,d*.15))]
  y=H
  if R.random()<.8: M.cil(w/4,y+.12,-d/2+1.1,.58,.85,10,C['liso'],AZUL,1,.70,False);M.cil(w/4,y+.97,-d/2+1.1,.74,.14,10,C['liso'],AZUL,1,.42)
  for x0,z0,x1,z1 in((-w/2,d/2-.11,w/2,d/2),(-w/2,-d/2,w/2,-d/2+.11),(-w/2,-d/2+.11,-w/2+.11,d/2-.11),(w/2-.11,-d/2+.11,w/2,d/2-.11)): M.caixa(x0,H,z0,x1,H+.8,z1,C['tijolo'],0,(1,1,1),.95,1,'xXYzZ')
  if especial and especial.get('placa'):pass
  return M.pronta(w,d)
# ---- móveis em caixas ----
import os as _os
OB2=json.load(open(_os.path.join(_os.path.dirname(_os.path.abspath(__file__)),'../../jogo/dados/objetos2.json')))['t']
MOV={'geladeira':['geladeira','geladeira','geladeira','geladeira2'],'fogao':['fogao'],'pia':['pia'],'cama':['cama_casal','cama_solt'],'armario':['roupeiro'],'estante':['prat0','prat1'],'sofa':['sofa1','sofa2'],'rack':['rack'],'lavadora':['lavadora'],'freezer':['freezer']}
def tam2(n): c=OB2[n]['cx'];return c[3]-c[0],c[5]-c[2],c[4]
def movel(I,M,n,x,z,yaw,R):
  """encosta o móvel (modelo baixado) em (x,z), com as costas para -z local"""
  c,s_=round(math.cos(yaw)),round(math.sin(yaw))
  if n=='balcao':
    q=Malha();B=lambda *a,cor=(1,1,1),cam='liso',m=.2,f='xXyYzZ':q.caixa(*a,C[cam],0,cor,m,0,f);B(-.9,0,0,.9,1.02,.5,cam='ladrilho');B(-.95,1.02,-.04,.95,1.07,.55,cam='madeira2');h=(.95,.27,1.07);a=-.8
    while a<.75:
      t=R.choice(['garrafa','garrafa','lata','lata','caixa2','bananas']);w=tam2(t)[0]
      if a+w<.85: I.obj.append([t,round(x+(a+w/2)*c+.22*s_,3),1.07,round(z-(a+w/2)*s_+.22*c,3),yaw+R.uniform(-.2,.2),95])
      a+=w+R.uniform(.03,.14)
    for f in range(3):
      for p,nn,cam,bi,uv,m,co in q.q[f]: I.quad([(x+a*c+b*s_,y,z-a*s_+b*c) for a,y,b in(tuple(v) for v in p)],cam,uv,bi,co,m,0)
    hz=h[1];hx,hh=(h[0],hz) if abs(c)>.5 else (hz,h[0]);M.bloco(x+hz*s_,z+hz*c,hx,hh,0,h[2],1);return
  w,d,h=tam2(n);I.obj.append([n,round(x+(d/2+.03)*s_,3),0,round(z+(d/2+.03)*c,3),round(yaw,4),95])
  if n.startswith('geladeira') and h<Pd-.5 and R.random()<.5: I.obj.append([R.choice(['caixa2','caixaplast']),round(x+(d/2)*s_,3),round(h,3),round(z+(d/2)*c,3),round(yaw,4),95])
PORTA=1.3
PLACA_LOJA=[0,1,3,6,8,9,10,14,15]
def placa(M,x,y,z,w,h,i,cor=(1,1,1),f=0,folha=37): # placa pintada (folha de decalques), virada para +z
  u0,v0=(i%4)*.25+.004,1-(i//4+1)*.125+.004;u1,v1=u0+.242,v0+.117;M.quad([(x-w/2,y,z),(x+w/2,y,z),(x+w/2,y+h,z),(x-w/2,y+h,z)],folha,[(u0,v0),(u1,v0),(u1,v1),(u0,v1)],0,cor,(.95,)*4,f)
def oca(w,d,lado,and_,estilo,jan,fundo,laje,loja,sem):
  """casa de verdade: térreo oco e mobiliado. lado: porta à esquerda/meio/direita (-1,0,1); jan: janela na frente; fundo: porta atrás; laje: escada de dentro até o teto (só térrea)"""
  R=random.Random(zlib.crc32(repr((w,d,lado,and_,estilo,jan,fundo,laje,loja,sem)).encode()));M=Malha();I=Malha();t=.13;H=and_*Pd
  cam=C['tijolo'] if estilo=='tijolo' else R.choice([C['reboco'],C['liso'],C['sujo'],C['descascado']]);bi=4 if estilo=='tijolo' else 6
  pw=PORTA;dx=lado*(w/2-pw/2-.28);s=dx+w/2-pw/2;F={'F':[(s,s+pw,0,2.12)],'T':[],'D':[],'E':[]};x_l=(-lado if lado else R.choice([-1,1])) if laje else 0 # lado da escada
  if loja: ab=w-.9;F['F']=[(.45,.45+ab,0,2.25)];dx=0;pw=ab
  elif jan:
    for q in((.3,s-.3),(s+pw+.3,w-.3)):
      if q[1]-q[0]>.75: jw=min(1.4,q[1]-q[0]);c=(q[0]+q[1])/2;F['F'].append((c-jw/2,c+jw/2,.95,2.0))
  if fundo: bx=-(dx if not loja else R.choice([-1,1])*(w/2-1));bx=bx if abs(bx)>.3 else R.choice([-1,1])*max(0,w/2-1.0);bx=max(-w/2+.85,min(w/2-.85,bx if not laje else -x_l*(w/2-.95)));q=w/2-bx-.55;F['T'].append((q,q+1.15,0,2.1))
  fr=[(l,q) for l in F for q in F[l]]
  def luz(p):
    v=.115
    for l,q in fr:
      o,u,W=ladoDe(l,w,d);c=np.array(o)+np.array(u)*(q[0]+q[1])/2+(0,(q[2]+q[3])/2,0);a=(q[1]-q[0])*(q[3]-q[2]);r=np.linalg.norm(np.array(p)-c);v+=.34*a/(1.1+r*r)
    if laje: r=np.linalg.norm(np.array(p)-(x_l*(w/2-.55),Pd,-.6));v+=.5/(1+r*r)
    return min(.55,v)
  M.caixa(-w/2,-6,-d/2,w/2,.0,d/2,C['sujo'],0,(.62,.60,.57),None,1,'xXzZ');M.bloco(0,0,w/2,d/2,-6,-.06,0)
  pint=R.choice([(1,1,1),(.75,.95,.9),(1.05,.98,.75),(.95,.8,.8),(.8,.88,1.05),(.85,1,.78)])
  for l in 'FTDE':
    o,u,W=ladoDe(l,w,d);uu=np.array(u,float);n_=np.cross(uu,(0,1,0));o=np.array(o,float);M.parede(o,u,W,0,Pd,cam,bi,(1,1,1),F[l],0);M.ret(o,uu*W,(0,Pd,0),cam,bi,(1,1,1),None,2)
    for q in F[l]: M.ret(o+uu*q[0]+(0,q[2],0)+n_*.02,uu*(q[1]-q[0]),(0,q[3]-q[2],0),C['vidro'],0,(.2,.2,.22),.6,2)
    xs=sorted({t,W-t,*[a for q in F[l] for a in q[:2]],*[x for x in np.arange(1.2,W-t-.4,1.3)]});ys=sorted({0,Pd-.12,*[a for q in F[l] for a in q[2:4]],1.15});oi=o-n_*t;az=R.random()<.3
    for i in range(len(xs)-1):
      for j in range(len(ys)-1):
        cx,cy=(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2
        if any(q[0]<cx<q[1] and q[2]<cy<q[3] for q in F[l]): continue
        P=[oi+uu*xs[i+1]+(0,ys[j],0),oi+uu*xs[i]+(0,ys[j],0),oi+uu*xs[i]+(0,ys[j+1],0),oi+uu*xs[i+1]+(0,ys[j+1],0)];ca=C['ladrilho'] if az and cy<1.15 else C['reboco'];I.quad(P,ca,[(-a/2.4,b/2.4) for a,b in((xs[i+1],ys[j]),(xs[i],ys[j]),(xs[i],ys[j+1]),(xs[i+1],ys[j+1]))],0 if ca==C['ladrilho'] else 1,pint,[luz(p) for p in P])
    for q in F[l]:
      a,b=o+uu*q[0],o+uu*q[1];cc=(.75,)*3;co=C['concreto3']
      M.quad([a+(0,q[2],0),a+(0,q[2],0)-n_*t,a+(0,q[3],0)-n_*t,a+(0,q[3],0)],co,[(0,0),(.1,0),(.1,.8),(0,.8)],0,cc,(.6,.3,.3,.6));M.quad([b+(0,q[2],0)-n_*t,b+(0,q[2],0),b+(0,q[3],0),b+(0,q[3],0)-n_*t],co,[(0,0),(.1,0),(.1,.8),(0,.8)],0,cc,(.3,.6,.6,.3));M.quad([a+(0,q[3],0)-n_*t,b+(0,q[3],0)-n_*t,b+(0,q[3],0),a+(0,q[3],0)],co,[(0,0),(.5,0),(.5,.1),(0,.1)],0,cc,(.4,)*4)
      if q[2]>0:
        M.quad([a+(0,q[2],0),b+(0,q[2],0),b+(0,q[2],0)-n_*t,a+(0,q[2],0)-n_*t],co,[(0,0),(.5,0),(.5,.1),(0,.1)],0,cc,(.7,.7,.4,.4));gr=int((q[1]-q[0])/.17)
        if R.random()<.55: # grade de ferro
          for i in range(1,gr): p=a+(b-a)*i/gr;M.caixa(p[0]-.008,q[2],p[2]-.05,p[0]+.008,q[3],p[2]-.034,C['metal'],0,(.12,.12,.13),.7,0,'xXZz')
      elif not loja and l=='F': # porta aberta, encostada por dentro
        k=R.choice([((1,1,1),C['madeira2']),((.35,.42,.5),C['metal']),((.55,.30,.16),C['madeira']),((.75,.78,.76),C['metal'])]);p=a if lado>=0 else b;sx=1 if p is a else -1;I.caixa(min(p[0],p[0]+.04*sx)-.05*sx*0,0.02,p[2]-t-.85,max(p[0],p[0]+.04*sx),2.05,p[2]-t-.01,k[1],0,k[0],.35)
    xs=sorted({0,W,*[a for q in F[l] for a in q[:2]]})
    for i in range(len(xs)-1):
      cx=(xs[i]+xs[i+1])/2;q=next((q for q in F[l] if q[0]<cx<q[1]),None);c=o+uu*cx-n_*t/2;hx,hz=((xs[i+1]-xs[i])/2,t/2) if abs(uu[0])>.5 else (t/2,(xs[i+1]-xs[i])/2)
      for a,b in([(0,Pd)] if not q else [(0,q[2]),(q[3],Pd)]):
        if b-a>.05: M.bloco(c[0],c[2],hx,hz,a if a else -.3,b)
    q0=o-uu*.05+n_*.05;M.ret(q0+(0,Pd-.17,0),uu*(W+.1),(0,.17,0),C['concreto'],4,(.82,.80,.77),None,1)
    if cam==C['tijolo'] and not loja:
      for s0 in(0,W-.2): M.ret(o+uu*s0+n_*.018,uu*.2,(0,Pd-.17,0),C['concreto'],4,(.86,.83,.79))
  nu,nv=max(2,int(w/1.4)),max(2,int(d/1.4));pi_=R.choice([C['ceramica'],C['ladrilho'],C['cimento'],C['ceramica']])
  def plano(x0,z0,x1,z1,y,camd,cor,cima,f,Q,nu,nv,m=None):
    for i in range(nu):
      for j in range(nv):
        a0,a1=x0+(x1-x0)*i/nu,x0+(x1-x0)*(i+1)/nu;b0,b1=z0+(z1-z0)*j/nv,z0+(z1-z0)*(j+1)/nv;P=[(a0,y,b1),(a1,y,b1),(a1,y,b0),(a0,y,b0)];P=P if cima else P[::-1];e=ESC[camd];Q.quad(P,camd,[(p[0]/e,p[2]/e) for p in P],0,cor,[m or luz(p) for p in P],f)
  plano(-w/2+.01,-d/2+.01,w/2-.01,d/2-.01,0,pi_,(1,1,1),True,1,M,nu,nv)
  if laje: # buraco da escada no teto
    x0,x1=sorted((x_l*(w/2-t-.92),x_l*(w/2-t)));z0,z1=-d/2+t+.02,d/2-1.55;L=[(-w/2,-d/2,w/2,z0),(-w/2,z1,w/2,d/2)]+([(-w/2,z0,x0,z1)] if x_l>0 else [(x1,z0,w/2,z1)])+([(x1,z0,w/2,z1)] if x_l>0 else [(-w/2,z0,x0,z1)])
    for a in L:
      if a[2]-a[0]<.03 or a[3]-a[1]<.03: continue
      plano(*a,Pd-.12,C['concreto2'],(.9,.9,.88),False,0,I,1+int((a[2]-a[0])/2),1+int((a[3]-a[1])/2));plano(*a,H,C['cimento'],(.98,.93,.85),True,1,M,1,1,.97);M.bloco((a[0]+a[2])/2,(a[1]+a[3])/2,(a[2]-a[0])/2,(a[3]-a[1])/2,Pd-.12,H)
    M.caixa(x0,Pd-.12,z0,x1,Pd,z0+.01,C['concreto'],0,(.8,)*3,.6,0,'Z');M.caixa(x0,Pd-.12,z1-.01,x1,Pd,z1,C['concreto'],0,(.8,)*3,.6,0,'z');xx=x0 if x_l>0 else x1;M.caixa(xx-.01,Pd-.12,z0,xx+.01,Pd,z1,C['concreto'],0,(.8,)*3,.6,0,'xX')
    za,zb=d/2-.75,-d/2+t+.32;run=za-zb;n=12
    for i in range(n): y=Pd*(i+1)/n;zz=za-run*(i+1)/n;M.caixa(x0+.02,max(0,y-.42),zz,x1-.02,y,zz+run/n,C['concreto2'],0,(.9,)*3,min(.6,.15+.45*i/n),0)
    M.col.append([(x0+x1)/2,(za+zb)/2,.45,run/2,0,Pd/2-.4,Pd/2+.05,0,-Pd/run,.45,0,0]);M.bloco((x0+x1)/2,zb-.12,.45,.2,Pd-.5,Pd)
    for z_ in np.linspace(z0+.1,z1-.05,5): M.caixa(xx-.02,Pd,z_-.015,xx+.02,Pd+.9,z_+.015,C['metal'],0,(.2,.2,.22),.9,0,'xXzZ')
    M.caixa(xx-.02,Pd+.88,z0,xx+.02,Pd+.92,z1,C['metal'],0,(.2,.2,.22),.9,0);M.bloco(xx,(z0+z1)/2,.03,(z1-z0)/2,Pd,Pd+.9,2)
  else: plano(-w/2+t,-d/2+t,w/2-t,d/2-t,Pd-.12,C['concreto2'],(.9,.9,.88),False,0,I,nu,nv)
  # móveis: encostados nas paredes, sem fechar porta nem passagem
  oc=[(q[0]+(-w/2 if l=='F' else 0),l,q) for l,q in fr];ocup=[]
  px=lambda q:(-w/2+(q[0]+q[1])/2,d/2) if True else 0
  for l,q in fr:
    if q[2]>0: continue
    c=-w/2+(q[0]+q[1])/2 if l=='F' else w/2-(q[0]+q[1])/2;hw=(q[1]-q[0])/2+.1;ocup.append((c-hw,d/2-1.0,c+hw,d/2) if l=='F' else (c-hw,-d/2,c+hw,-d/2+1.0))
  if laje: ocup.append((x0-.1,-d/2,x1+.1,d/2-.0))
  
  def cabe_(n,pa):
    a,b,_h=tam2(n);b+=.06;L=[]
    for _ in range(16):
      if pa=='T': x=R.uniform(-w/2+t+a/2,max(-w/2+t+a/2,w/2-t-a/2));r=(x-a/2,-d/2+t,x+a/2,-d/2+t+b);L=(x,-d/2+t+.01,0)
      elif pa=='E': z=R.uniform(-d/2+t+a/2,max(-d/2+t+a/2,d/2-t-a/2));r=(-w/2+t,z-a/2,-w/2+t+b,z+a/2);L=(-w/2+t+.01,z,math.pi/2)
      else: z=R.uniform(-d/2+t+a/2,max(-d/2+t+a/2,d/2-t-a/2));r=(w/2-t-b,z-a/2,w/2-t,z+a/2);L=(w/2-t-.01,z,-math.pi/2)
      if r[0]<-w/2+t-.01 or r[2]>w/2-t+.01 or r[1]<-d/2+t-.01 or r[3]>d/2-t+.01: continue
      if any(r[0]<o[2]+.04 and r[2]>o[0]-.04 and r[1]<o[3]+.04 and r[3]>o[1]-.04 for o in ocup): continue
      return L,r
    return None
  if loja:
    if w>=4.4 and d>=4: movel(I,M,'balcao',R.choice([-1,1])*(w/2-1.35),-.2,0,R);b=I.q;ocup.append((-w/2,-.4,w/2,.6))
    lis=['freezer','estante','estante','freezer','estante']
  else:
    lis=R.sample(['cama','geladeira','fogao','pia','sofa','armario','rack','lavadora','estante'],9);A=w*d;lis=(['cama','fogao','geladeira'] if R.random()<.6 else ['sofa','estante','geladeira'])+lis;lis=list(dict.fromkeys(lis))[:4 if A<16 else 6 if A<26 else 8]
  for n_ in lis:
    ok_=False
    for n in dict.fromkeys(R.sample(MOV[n_],len(MOV[n_]))):
      for pa in R.sample('TED',3):
        c=cabe_(n,pa)
        if c: movel(I,M,n,*c[0],R);ocup.append(c[1]);ok_=True;break
      if ok_: break
  # miudezas soltas (dá para derrubar): viram objetos do jogo
  for n in R.sample([R.choice(['cad0','cad1','cad2']),'cadeira_est','mesa_red','mesa_jantar','caixa2','gas','criado2','caixaplast','galao','garrafa','tv'],3 if w*d<18 else 6):
    for _ in range(12):
      x,z=R.uniform(-w/2+.5,w/2-.5),R.uniform(-d/2+.5,d/2-.5);r=.42 if n not in('mesa_jantar','mesa_red') else .6
      if abs(x)>w/2-t-r or abs(z)>d/2-t-r: continue
      if any(x-r<o[2] and x+r>o[0] and z-r<o[3] and z+r>o[1] for o in ocup) or (abs(x-dx)<.6 and z>-.6): continue
      I.obj.append([n,round(x,2),0,round(z,2),round(R.uniform(0,6.28),2),95]);ocup.append((x-r,z-r,x+r,z+r));break
  # quadro, cortina, lâmpada
  for l in R.sample('TED',2):
    o,u,W=ladoDe(l,w,d);uu=np.array(u,float);n_=np.cross(uu,(0,1,0));q=np.array(o)-n_*(t+.012);a=R.uniform(.5,max(.51,W-1.1))
    if any(f[0]-.1<a+.5 and f[1]+.1>a for f in F[l]): continue
    j=R.choice([26,26,30]);u0,v0=(j%4)*.25+(.045 if j==26 else 0),1-(j//4+1)*.125+.008;u1,v1=(j%4)*.25+(.205 if j==26 else .25),v0+.108;I.quad([q+uu*(a+.7)+(0,1.35,0),q+uu*a+(0,1.35,0),q+uu*a+(0,1.85,0),q+uu*(a+.7)+(0,1.85,0)],37,[(u0,v0),(u1,v0),(u1,v1),(u0,v1)],0,(1,1,1),(.25,)*4,0)
  I.caixa(-.006,Pd-.45,-.006,.006,Pd-.12,.006,C['liso'],0,(.05,)*3,.3,0,'xXzZ');I.cil(0,Pd-.50,0,.018,.06,10,C['liso'],(.05,)*3,0,.022);I.cil(0,Pd-.545,0,.032,.045,12,C['liso'],(2.4,2.2,1.6),0,.02);I.cil(0,Pd-.575,0,.016,.03,12,C['liso'],(2.4,2.2,1.6),0,.032)
  casa(R,w,d,and_,estilo,M,x_l or None)
  if loja:
    M.caixa(-ab/2-.05,2.22,d/2-.02,ab/2+.05,2.45,d/2+.2,C['metal'],0,(.6,.62,.6),.85);b=1.05;chapa(M,-w/2+.1,w/2-.1,d/2+b,2.28,d/2,2.62);q=[(-w/2+.1,2.28,d/2+b),(w/2-.1,2.28,d/2+b),(w/2-.1,2.62,d/2),(-w/2+.1,2.62,d/2)];cx=R.random()<.6
    for p,f_,m in((q,1,.95),(q[::-1],.55,.5)): M.quad(p,37 if cx else C['zinco'],[(.755,.01),(.995,.01),(.995,.115),(.755,.115)] if cx else [(0,0),(3,0),(3,.6),(0,.6)],0,(f_,)*3,(m,)*4,0)
    placa(M,0,2.66,d/2+.03,min(w-.5,3.2),min(w-.5,3.2)*.36,R.choice(PLACA_LOJA))
  elif R.random()<.45: # telhadinho sobre a porta
    b=.7;chapa(M,dx-.95,dx+.95,d/2+b,2.2,d/2,2.42);q=[(dx-.95,2.2,d/2+b),(dx+.95,2.2,d/2+b),(dx+.95,2.42,d/2),(dx-.95,2.42,d/2)]
    for p,f_,m in((q,1,.95),(q[::-1],.55,.5)): M.quad(p,C['zinco'],[(0,0),(1.2,0),(1.2,.5),(0,.5)],0,(f_,)*3,(m,)*4,0)
  M.itens=[[round(x,2),.02,round(z,2)] for x,z in((x,z) for x,z in((w*.15,-d*.1),(-w*.18,-d*.12),(0,d*.12),(dx*.5,d*.2),(w*.2,-d*.2),(-w*.2,.1)) if not any(o[0]-.1<x<o[2]+.1 and o[1]-.1<z<o[3]+.1 for o in ocup[len([1 for l,q in fr if q[2]==0]):]))][:3] or [[0,.02,d*.2]]
  I.q=[I.q[0]+I.q[1]+I.q[2],[],[]];a=M.pronta(w,d);b=I.pronta(w,d);b['col']=[];return a,b
def muro(w,h,cam='tijolo',caco=True):
  M=Malha();t=.09;M.caixa(-w/2,-3,-t,w/2,h,t,C[cam],4,(1,1,1),None,0);M.caixa(-w/2,-3,-t,w/2,h,t,C[cam],4,(1,1,1),None,2)
  for x in(-w/2,0,w/2): M.caixa(x-.11,-3,-t-.03,x+.11,h+.02,t+.03,C['concreto'],4,(.85,)*3,None,0,'xXYzZ')
  M.bloco(0,0,w/2,t,-3,h);return M.pronta(w,.3)
def arrimo(w,h): # contenção de pedra com guarda-corpo em cima; frente +z olha morro abaixo, y=0 no nível de cima
  M=Malha();M.caixa(-w/2,-h-1.5,-2.7,w/2,.02,.15,C['muralha'],4,(1,1,1),None,1,'xXZ');M.ret((-w/2,.02,.15),(w,0,0),(0,0,-2.85),C['cimento'],0,(1,1,1),.95,1);M.caixa(-w/2,.02,-.12,w/2,.85,.08,C['concreto'],4,(.9,.88,.84),None,1);M.bloco(0,-1.27,w/2,1.42,-h-1.5,.02,3);M.bloco(0,-.02,w/2,.10,0,.85);return M.pronta(w,1)
def degrau(w,p):
  M=Malha();M.caixa(-w/2,-.7,-p/2,w/2,0,p/2,C['concreto2'],0,(.95,.93,.89),(.7,.7,.85,.85),1,'xXYZz');return M.pronta(w,p)
def corrimao(L,h):# desce L na horizontal e h na vertical, no eixo +z
  M=Malha();n=3
  for i in range(n+1): z=L*i/n;y=-h*i/n;M.caixa(-.022,y-.5,z-.022,.022,y+.95,z+.022,C['metal'],0,(.55,.12,.08),.85,0,'xXzZ')
  for dy in(.95,.5):
    for a,b in((-.02,.02),): 
      A,B=(np.array((a,dy,0)),np.array((a,dy-h,L)));P=[(a,0),(b,0),(b,.035),(a,.035)]
      for i in range(4): p,q=P[i],P[(i+1)%4];M.quad([(p[0],dy+p[1],0),(q[0],dy+q[1],0),(q[0],dy-h+q[1],L),(p[0],dy-h+p[1],L)][::-1],C['metal'],[(0,0),(.05,0),(.05,2),(0,2)],0,(.55,.12,.08),(.85,)*4)
  return M.pronta(.1,L)
def ponte(w,L,R): # quarto por cima do beco
  M=Malha();M.caixa(-w/2,2.62,-L/2,w/2,2.8,L/2,C['concreto'],0,(.8,)*3,.55,1);M.caixa(-w/2,2.8,-L/2,w/2,5.2,L/2,C['tijolo'],4,(1,1,1),.9,1,'xXYzZ')
  for s in(-1,1):
    o=((-.6,3.55,L/2+.02) if s>0 else (.6,3.55,-L/2-.02));M.ret(o,(1.2*s,0,0),(0,1.1,0),C['vidro'],0,(.35,.38,.42),.8,0)
  M.bloco(0,0,w/2,L/2,2.62,5.2);return M.pronta(w,L)
def fios(L,n,R):
  M=Malha()
  for i in range(n):
    x=R.uniform(-.35,.35);y=3.75-R.uniform(0,.7);x2=R.uniform(-.5,.5);y2=3.75-R.uniform(0,.7);sg=R.uniform(.15,.75);k=7;P=[(x+(x2-x)*j/k,y+(y2-y)*j/k-sg*4*(j/k)*(1-j/k),L*j/k) for j in range(k+1)];e=R.choice([.010,.014,.02])
    for a,b in zip(P,P[1:]):
      for q in([(a[0]-e,a[1],a[2]),(a[0]+e,a[1],a[2]),(b[0]+e,b[1],b[2]),(b[0]-e,b[1],b[2])],[(a[0],a[1]-e,a[2]),(a[0],a[1]+e,a[2]),(b[0],b[1]+e,b[2]),(b[0],b[1]-e,b[2])]):
        for z in(q,q[::-1]): M.quad(z,C['liso'],[(0,0),(.01,0),(.01,.5),(0,.5)],0,(.035,.035,.04),(.9,)*4)
  return M.pronta(1,L)
def varal(L,R):
  M=Malha();y=2.55;M.caixa(-.006,y,0,.006,y+.012,L,C['liso'],0,(.8,)*3,.9,0,'xXyY');z=.35
  while z<L-.7:
    a=R.uniform(.35,.65);h=R.uniform(.45,.8);c=R.choice([(.9,.9,.88),(.75,.08,.08),(.08,.22,.6),(.95,.75,.05),(.05,.45,.2),(.85,.35,.5),(.15,.15,.17)]);p=[(0,y-h,z),(0,y-h,z+a),(0,y+.01,z+a),(0,y+.01,z)]
    for q in(p,p[::-1]): M.quad(q,C['lona'],[(0,0),(.4,0),(.4,.5),(0,.5)],0,c,(.85,)*4)
    z+=a+R.uniform(.05,.4)
  return M.pronta(.2,L)
def trave():
  M=Malha();c=(1.1,)*3
  for x in(-2.5,2.5): M.caixa(x-.05,-.3,-.05,x+.05,2.2,.05,C['liso'],0,c,.95);M.bloco(x,0,.05,.05,-.3,2.2,2)
  M.caixa(-2.55,2.2,-.05,2.55,2.3,.05,C['liso'],0,c,.95);M.bloco(0,0,2.55,.05,2.2,2.3,2);return M.pronta(5.2,.2)
def paredao(): # caixas de som do baile
  M=Malha()
  for j in range(3):
    for i in range(4):
      x=-3.2+i*1.6+.02;y=j*1.05;M.caixa(x,y,-.5,x+1.56,y+1.02,.5,C['liso'],0,(.06,.06,.065),.8,0)
      for a,b,r in((.42,.5,.33),(1.14,.5,.33)): M.cil(x+a,y+b,.0,.01,.01,3,C['liso'],(.1,)*3);n=12;ce=(x+a,y+b,.47);P=[(x+a+math.cos(6.2832*k/n)*r,y+b+math.sin(6.2832*k/n)*r,.515) for k in range(n)];[M.quad([ce,P[k],P[(k+1)%n],ce],C['metal'],[(0,0),(.1,0),(.1,.1),(0,0)],0,(.22,.22,.24),(.9,)*4) for k in range(n)]
  M.bloco(0,0,3.2,.5,-.5,3.15,1);return M.pronta(6.4,1)
def cobertura(w,d,h): # quadra coberta
  M=Malha()
  for x in(-w/2+.2,w/2-.2):
    for z in np.linspace(-d/2+.2,d/2-.2,4): M.caixa(x-.14,-1,z-.14,x+.14,h,z+.14,C['concreto'],4,(.9,)*3,None,1,'xXzZ');M.bloco(x,z,.14,.14,-1,h)
  for s in(-1,1):
    a=[(s*w/2+s*.5,h-.1,d/2+.4),(0,h+1.6,d/2+.4),(0,h+1.6,-d/2-.4),(s*w/2+s*.5,h-.1,-d/2-.4)];uv=[(0,0),(w/3.2,0),(w/3.2,d/1.6),(0,d/1.6)]
    M.quad(a if s<0 else a[::-1],C['zinco'],uv,0,(1,1,1),(.98,)*4,1);M.quad(a[::-1] if s<0 else a,C['zincoferr'],uv,0,(.75,)*3,(.45,)*4,1)
  for z in np.linspace(-d/2+.2,d/2-.2,4): M.caixa(-w/2,h-.2,z-.06,w/2,h-.05,z+.06,C['metalferr'],0,(.8,)*3,.5,0)
  for s in(-1,1): M.col.append([s*(w/4+.25),0,w/4+.25,d/2+.4,0,h+.60,h+.72,-s*1.7/(w/2+.5),0,.12,2,0])
  return M.pronta(w,d)
def predioAlto(R,w,d,n):
  M=Malha();h=3;H=n*h
  for l in 'FTDE':
    o,u,W=ladoDe(l,w,d);uu=np.array(u,float);n_=np.cross(uu,(0,1,0));o=np.array(o,float);M.ret(o-(0,6,0),uu*W,(0,H+6,0),C['liso'],2,(1,1,1),(.7,.7,.98,.98),1)
    k=max(2,int(W/3.2));cw=W/k
    for j in range(1,n):
      if l in 'FT':
        M.ret(o+uu*.6+(0,j*h+.9,0)+n_*.03,uu*(W-1.2),(0,1.35,0),C['vidro'],0,(.45,.5,.55),.9,1)
        q=o+uu*.3+(0,j*h-.1,0);M.caixa(*np.minimum(q,q+uu*(W-.6)+n_*.9+(0,1.0,0)),*np.maximum(q,q+uu*(W-.6)+n_*.9+(0,1.0,0)),C['liso'],2,(.95,)*3,.95,0)
        for i in range(1,k): M.ret(o+uu*(i*cw-.12)+(0,j*h+.9,0)+n_*.05,uu*.24,(0,1.35,0),C['liso'],2,(.9,)*3,.9,0)
      else:
        for i in range(k): M.ret(o+uu*(i*cw+cw*.3)+(0,j*h+1,0)+n_*.03,uu*(cw*.4),(0,1.1,0),C['vidro'],0,(.4,.45,.5),.9,0)
  M.ret((-w/2,H,d/2),(w,0,0),(0,0,-d),C['cimento'],0,(.8,)*3,.98,1);M.caixa(-w/4,H,-d/4,w/4,H+3.2,d/4,C['liso'],2,(1,1,1),.95,1,'xXYzZ');M.bloco(0,0,w/2,d/2,-6,H);return M.pronta(w,d)
def guardaCorpo(L): # guarda-corpo de ferro na beira da escadaria
  M=Malha()
  for z in np.linspace(0,L,4): M.caixa(-.02,-.4,z-.02,.02,.95,z+.02,C['metal'],0,(.16,.30,.45),.85,0,'xXzZ')
  for y in(.5,.92): M.caixa(-.02,y,0,.02,y+.04,L,C['metal'],0,(.16,.30,.45),.85)
  M.bloco(0,L/2,.04,L/2,-.4,.95,2);return M.pronta(.1,L)
def mureta(w,h,cam):
  M=Malha();t=.08;M.caixa(-w/2,-2.4,-t,w/2,h,t,C[cam],4,(1,1,1),None,1);M.bloco(0,0,w/2,t,-2.4,h);return M.pronta(w,.2)
# ---- bagulho de beco ----
def roda(M,x,y,z,r,l,cor,cam='liso',n=14): # roda em pé, eixo x
  P=[(y+math.sin(6.2832*k/n)*r,z+math.cos(6.2832*k/n)*r) for k in range(n)]
  for k in range(n):
    a,b=P[k],P[(k+1)%n];M.quad([(x-l,a[0],a[1]),(x+l,a[0],a[1]),(x+l,b[0],b[1]),(x-l,b[0],b[1])][::-1],C[cam],[(0,0),(.1,0),(.1,.1),(0,.1)],0,cor,(.7,)*4)
    M.quad([(x+l,y,z),(x+l,b[0],b[1]),(x+l,a[0],a[1]),(x+l,y,z)][::1],C[cam],[(0,0),(.1,0),(.1,.1),(0,0)],0,cor,(.7,)*4);M.quad([(x-l,y,z),(x-l,a[0],a[1]),(x-l,b[0],b[1]),(x-l,y,z)],C[cam],[(0,0),(.1,0),(.1,.1),(0,0)],0,cor,(.7,)*4)
def tubo(M,a,b,r,cor,cam='metal',m=.8,n=5):
  a=np.array(a,float);b=np.array(b,float);d=(b-a)/(np.linalg.norm(b-a) or 1);u=np.cross(d,(0,1,0) if abs(d[1])<.9 else (1,0,0));u/=np.linalg.norm(u);v=np.cross(d,u);P=[u*math.cos(6.2832*k/n)*r+v*math.sin(6.2832*k/n)*r for k in range(n)]
  for k in range(n): p,q=P[k],P[(k+1)%n];M.quad([a+q,a+p,b+p,b+q][::-1],C[cam],[(0,0),(.05,0),(.05,.5),(0,.5)],0,cor,(m,)*4)
def moto(cor):
  M=Malha();pr=(.05,.05,.055);cz=(.55,.56,.58)
  for z in(-.62,.62): roda(M,0,.29,z,.29,.045,pr);roda(M,0,.29,z,.17,.05,cz,'metal',10)
  tubo(M,(-.09,.29,.62),(-.09,.86,.40),.022,cz);tubo(M,(.09,.29,.62),(.09,.86,.40),.022,cz);tubo(M,(-.33,.98,.30),(.33,.98,.30),.017,pr);tubo(M,(0,.86,.40),(0,1.0,.31),.03,pr);tubo(M,(-.08,.29,-.62),(-.08,.45,-.05),.022,pr);tubo(M,(.08,.29,-.62),(.08,.45,-.05),.022,pr);tubo(M,(-.1,.3,-.62),(-.1,.68,-.42),.02,cz);tubo(M,(.1,.3,-.62),(.1,.68,-.42),.02,cz)
  M.caixa(-.13,.22,-.17,.13,.50,.20,C['metal'],0,(.35,.35,.37),.6);M.caixa(-.12,.62,-.08,.12,.84,.34,C['liso'],0,cor,.9);M.caixa(-.09,.84,-.02,.09,.88,.28,C['liso'],0,cor,.95);M.caixa(-.13,.66,-.68,.13,.76,-.08,C['lona'],0,(.07,.07,.075),.8);M.caixa(-.10,.56,-.74,.10,.66,-.30,C['liso'],0,cor,.8);M.caixa(-.06,.62,-.80,.06,.70,-.74,C['liso'],0,(.9,.08,.05),.8);M.caixa(-.09,.78,.42,.09,.96,.52,C['liso'],0,cor,.9);M.caixa(-.07,.80,.52,.07,.94,.53,C['vidro'],0,(6,6,6),.9);tubo(M,(.16,.26,.1),(.19,.36,-.72),.04,cz,'metal');M.caixa(-.06,.56,.36,.06,.60,.86,C['liso'],0,cor,.8)
  for s in(-1,1): tubo(M,(s*.24,.98,.33),(s*.30,1.16,.36),.008,pr);M.caixa(s*.30-.06,1.13,.355,s*.30+.06,1.21,.375,C['liso'],0,pr,.8);tubo(M,(s*.12,.30,-.02),(s*.24,.30,-.02),.02,pr)
  M.bloco(0,0,.22,.85,0,.9,2);return M.pronta(.7,1.8)
def monte(R,r,h,cam,cor,n=14,an=4,dec=None):
  M=Malha();rr=[[1+R.uniform(-.13,.13) for _ in range(n)] for _ in range(an+1)];P=[]
  for a in range(an+1): u=a/an;P.append([(math.cos(6.2832*k/n)*r*u*rr[a][k],h*(1-u**1.4)*(1+R.uniform(-.1,.1)*(a>0)) if a<an else -.25,math.sin(6.2832*k/n)*r*u*rr[a][k]) for k in range(n)])
  e=ESC.get(cam,1)
  for a in range(an):
    for k in range(n):
      q=[P[a][k],P[a][(k+1)%n],P[a+1][(k+1)%n],P[a+1][k]];M.quad(q,cam,[(p[0]/e,p[2]/e) for p in q],0,cor,(.9,)*4,1)
      if dec is not None and a>0:
        i=dec[(k+a)%len(dec)];u0,v0=(i%4)*.25+.01,1-(i//4+1)*.25+.01;M.quad([(p[0],p[1]+.02,p[2]) for p in q],38,[(u0,v0+.2),(u0+.2,v0+.2),(u0+.2,v0),(u0,v0)],0,(1,1,1),(.95,)*4)
  return M
def pecas(T,R):
  for k,c in enumerate([(.75,.05,.05),(.05,.16,.5),(.06,.06,.07),(.85,.6,.05)]): T[f'moto{k}']=moto(c)
  for k in range(3):
    M=monte(R,[1.0,1.5,.8][k],[.5,.7,.4][k],C['terra'],(.62,.55,.48),dec=[3,0,3,1]);
    for _ in range([7,12,5][k]): # sacos e caixas amassadas
      a=R.uniform(0,6.28);q=R.uniform(.1,.75)*[1.0,1.5,.8][k];x,z=math.cos(a)*q,math.sin(a)*q;y=[.5,.7,.4][k]*(1-(q/[1.0,1.5,.8][k])**1.4)-.05;e=R.uniform(.12,.26);co=R.choice([(.04,.04,.045),(.04,.04,.045),(.10,.22,.55),(.85,.85,.82),(.60,.42,.24)]);M.cil(x,y,z,e,e*1.3,7,C['lona'],co,0,e*.35)
    M.bloco(0,0,[.6,.95,.5][k],[.6,.95,.5][k],-.3,[.32,.45,.25][k],5);T[f'lixao{k}']=M.pronta(2,2)
  M=monte(R,1.1,.75,3,(1.05,.98,.85));M.bloco(0,0,.6,.6,-.2,.42,6);T['areia']=M.pronta(2,2);M=monte(R,.9,.5,8,(1,.95,.9));M.bloco(0,0,.5,.5,-.2,.3,7);T['brita']=M.pronta(2,2)
  M=Malha()
  for j in range(6):
    for i in range(5):
      if j==5 and i>2: continue
      x=-.5+i*.2;M.caixa(x+R.uniform(0,.01),j*.19,-.19+R.uniform(-.01,.01),x+.19,j*.19+.185,.19,C['tijolo'],0,(1.15,1,.95),.85);M.ret((x+.03,j*.19+.03,.2),(.13,0,0),(0,.13,0),C['liso'],0,(.10,.05,.04),.6)
  M.bloco(0,0,.5,.19,-.2,1.12);T['tijolos']=M.pronta(1,.4)
  M=Malha();az=(.05,.25,.6);M.caixa(-.05,-.3,-.05,.05,1.4,.05,C['metal'],0,(.5,.5,.52),.8);n=12 # orelhão
  for a in range(5):
    for k in range(n):
      f=lambda a,k:(math.sin(a/5*1.9)*math.cos(math.pi*k/n)*.42,1.62+math.cos(a/5*1.9)*.42,math.sin(math.pi*k/n)*.42*math.sin(a/5*1.9)*-1+.1);q=[f(a,k),f(a,k+1),f(a+1,k+1),f(a+1,k)]
      for p,g in((q,1),(q[::-1],.6)): M.quad(p,C['liso'],[(0,0),(.1,0),(.1,.1),(0,.1)],0,tuple(v*g for v in az),(.9*g,)*4)
  M.caixa(-.13,1.2,-.16,.13,1.62,-.02,C['metal'],0,(.35,.4,.55),.7);M.caixa(-.11,1.42,-.02,.11,1.5,.05,C['liso'],0,(.05,)*3,.7);M.bloco(0,0,.1,.1,-.3,2);T['orelhao']=M.pronta(1,1)
  for k,c in enumerate([(.95,.75,.05),(.9,.9,.88),(.75,.08,.06)]): # mesa de bar
    M=Malha();M.caixa(-.36,.70,-.36,.36,.73,.36,C['liso'],0,c,.95)
    for x in(-.3,.3):
      for z in(-.3,.3): M.caixa(x-.02,-.05,z-.02,x+.02,.70,z+.02,C['liso'],0,c,.7,0,'xXzZ')
    for _ in range(3): M.cil(R.uniform(-.25,.25),.73,R.uniform(-.25,.25),.033,.2,7,C['vidro'],R.choice([(2.5,1.2,.3),(.8,2,.8)]),0,.012)
    M.bloco(0,0,.36,.36,0,.73,1);T[f'mesabar{k}']=M.pronta(.8,.8)
    M=Malha();M.caixa(-.22,.40,-.21,.22,.43,.21,C['liso'],0,c,.9);M.quad([(-.22,.43,-.19),(.22,.43,-.19),(.2,.86,-.30),(-.2,.86,-.30)],C['liso'],[(0,0),(.2,0),(.2,.2),(0,.2)],0,c,(.9,)*4);M.quad([(-.22,.43,-.21),(-.2,.86,-.32),(.2,.86,-.32),(.22,.43,-.21)],C['liso'],[(0,0),(.2,0),(.2,.2),(0,.2)],0,c,(.8,)*4)
    for x in(-.2,.2):
      for z in(-.19,.19): M.caixa(x-.018,-.05,z-.018,x+.018,.41,z+.018,C['liso'],0,c,.7,0,'xXzZ')
      M.caixa(x-.02,.62,-.24,x+.02,.65,.17,C['liso'],0,c,.9);M.caixa(x-.018,.43,.13,x+.018,.63,.17,C['liso'],0,c,.8,0,'xXzZ')
    T[f'cadplast{k}']=M.pronta(.5,.5)
  for k,c in enumerate([(.2,.45,.85),(.9,.75,.1)]): # barraca de camelô
    M=Malha();M.caixa(-1.1,0,-.45,1.1,.8,.45,C['madeira2'],0,(.95,.9,.85),.8)
    for x in(-1.1,1.06):
      for z in(-.45,.41): M.caixa(x,0,z,x+.04,2.25,z+.04,C['madeira'],0,(1.5,1.2,1),.8,0,'xXzZ')
    q=[(-1.35,2.05,.95),(1.35,2.05,.95),(1.35,2.4,-.6),(-1.35,2.4,-.6)]
    for p,g in((q,1),(q[::-1],.55)): M.quad(p,C['lona'],[(0,0),(2.2,0),(2.2,1.3),(0,1.3)],0,tuple(v*g*1.4 for v in c),(.95*g,)*4,1)
    x=-1.0
    while x<.95: w=R.uniform(.16,.3);[M.caixa(x,.8,z,x+w,.8+R.uniform(.1,.22),z+.24,C['madeira2'],0,R.choice([(1.6,.5,.2),(.5,1.3,.3),(1.8,1.6,.3),(1.2,.3,.3)]),.9) for z in(-.35,.0)];x+=w+.05
    M.bloco(0,0,1.1,.45,0,.9,1);T[f'barraca{k}']=M.pronta(2.7,1.6)
  M=Malha() # escada de mão encostada
  for x in(-.2,.2): tubo(M,(x,-.1,.75),(x,3.0,.05),.028,(1.6,1.25,1),'madeira')
  for i in range(9): u=(i+.7)/9.6;tubo(M,(-.22,3.1*u-.1,.75-.7*u),(.22,3.1*u-.1,.75-.7*u),.02,(1.5,1.2,1),'madeira',.8,4)
  T['escadamao']=M.pronta(.5,.8)
  M=Malha();M.cil(0,.0,0,.56,.82,30,C['liso'],AZUL,1,.68,False);M.cil(0,.82,0,.72,.13,30,C['liso'],tuple(v*1.1 for v in AZUL),1,.40);M.bloco(0,0,.5,.5,0,.95,2);T['caixadagua']=M.pronta(1.5,1.5)
  M=Malha();M.caixa(-.55,0,-.28,.55,.82,.28,C['concreto'],0,(.95,)*3,.8);M.caixa(-.5,.825,-.22,.0,.83,.22,C['liso'],0,(.25,.3,.32),.7);M.caixa(.05,.825,-.22,.5,.84,.22,C['concreto2'],0,(1,)*3,.8);M.bloco(0,0,.55,.28,0,.84);T['tanque']=M.pronta(1.1,.6)
  for k in range(3): # vasos e latas de planta
    M=Malha();x=-.3
    for i in range([1,2,3][k]):
      c=R.choice([(.62,.28,.16),(.75,.75,.72),(.2,.4,.3)]);r=R.uniform(.11,.17);M.cil(x+i*.36,0,0,r*.75,.24,18,C['liso'],c,0,r)
      for q in range(22):
        a=R.uniform(0,6.28);l=R.uniform(.12,.42);h=R.uniform(.22,.55);dx,dz=math.cos(a),math.sin(a);p0=(x+i*.36,.22,0);b=[(p0[0]-dz*.05,p0[1],p0[2]+dx*.05),(p0[0]+dz*.05,p0[1],p0[2]-dx*.05),(p0[0]+dx*l+dz*.02,p0[1]+h,p0[2]+dz*l-dx*.02),(p0[0]+dx*l-dz*.02,p0[1]+h,p0[2]+dz*l+dx*.02)];g=(.10,R.uniform(.25,.42),.07)
        for p in(b,b[::-1]): M.quad(p,C['liso'],[(0,0),(.05,0),(.05,.1),(0,.1)],0,g,(.6,.6,1,1))
    T[f'vaso{k}']=M.pronta(1,.4)
  M=Malha();M.caixa(-.35,0,-.45,.35,.5,.45,C['tabua'],0,(1.3,1.1,1),.8);M.ret((-.17,.02,.455),(.34,0,0),(0,.36,0),C['liso'],0,(.03,)*3,.4)
  for s in(-1,1):
    q=[(s*.45,.45,.52),(0,.78,.52),(0,.78,-.52),(s*.45,.45,-.52)];M.quad(q if s>0 else q[::-1],C['telha'],[(0,0),(.3,0),(.3,.5),(0,.5)],0,(1,1,1),(.95,)*4)
  M.quad([(-.35,.5,.45),(.35,.5,.45),(0,.76,.45),(0,.76,.45)],C['tabua'],[(0,0),(.3,0),(.15,.2),(.15,.2)],0,(1.3,1.1,1),(.8,)*4);M.quad([(.35,.5,-.45),(-.35,.5,-.45),(0,.76,-.45),(0,.76,-.45)],C['tabua'],[(0,0),(.3,0),(.15,.2),(.15,.2)],0,(1.3,1.1,1),(.8,)*4);M.bloco(0,0,.35,.45,0,.6,1);T['casinha']=M.pronta(.8,1)
def catalogo(sem=7):
  R=random.Random(sem);T={}
  i=0
  for and_ in(1,2,2,3):
    for w in(4.4,5.4,6.6):
      for est in('tijolo','pintada','mista'):
        if and_==1 and est=='mista': est='pintada'
        T[f'c{and_}{i:02d}']=casa(R,w,R.choice([6.0,6.4]),and_,est);i+=1
  for k,(w,sl,est,an) in enumerate([(6.6,2,'tijolo',1),(6.6,2,'pintada',2),(5.6,1,'pintada',1),(5.6,1,'tijolo',2),(7.6,3,'pintada',1),(7.6,3,'tijolo',2)]): T[f'b{k}']=barraco(R,w,6.4,an,est,sl)
  T['info']=barraco(R,9.4,7.6,1,'pintada',2,dict(n='info',porta=-2.4))
  T['chefe']=barraco(R,10.4,7.6,2,'pintada',2,dict(n='chefe',porta=2.2))
  T['muroA']=muro(4.6,3.1);T['muroB']=muro(6,2.9,'sujo');T['arrimo']=arrimo(4,5)
  for w in(1.8,2.4,3.0): T[f'deg{int(w*10)}']=degrau(w,.46)
  T['corr']=corrimao(3.4,1.35)
  for k in range(3): T[f'ponte{k}']=ponte(5.4,[2.6,3.6,4.4][k],R)
  for k in range(4): T[f'fios{k}']=fios(13,9,R)
  for k in range(3): T[f'varal{k}']=varal(3.4,R)
  for w in(12,20): T[f'mureta{w}']=mureta(w/10,1.5,'tijolo');T[f'murob{w}']=mureta(w/10,1.9,'sujo')
  T['gc']=guardaCorpo(3)
  def tapume(w,h,cam,cor):
    M=Malha();x=-w/2
    while x<w/2-.05: b=min(w/2-x,R.uniform(.3,.7) if cam=='tabua' else .8);M.caixa(x,-1.6,-.02+R.uniform(-.015,.015),x+b,h+R.uniform(-.12,.05),.02,C[cam],0,tuple(v*R.uniform(.8,1.1) for v in cor),None,1);x+=b
    for x in(-w/2+.05,w/2-.05): M.caixa(x-.04,-1.6,-.08,x+.04,h-.1,-.02,C['madeira'],0,(1.3,)*3,None,0,'xXYz')
    M.bloco(0,0,w/2,.05,-1.6,h-.05,2 if cam!='tabua' else 1);return M.pronta(w,.2)
  for w in(12,20):
    T[f'muretz{w}']=tapume(w/10,1.75,'zincoferr' if w==12 else 'zinco',(1,1,1));T[f'murett{w}']=tapume(w/10,1.6,'tabua',(1.2,1.05,.95));M=mureta(w/10,1.4,'descascado');T[f'muretr{w}']=M
  M=Malha();M.cil(0,-1,0,.16,7.6,8,C['concreto'],(.95,.94,.9),1,.10,False) # poste de concreto com cruzeta, lâmpada e transformador
  M.caixa(-.85,5.9,-.05,.85,6.0,.05,C['madeira'],0,(1.5,1.2,1),.9);[M.cil(x,6.0,0,.035,.14,6,C['liso'],(.5,.3,.2)) for x in(-.75,-.35,.35,.75)];tubo(M,(0,5.2,.05),(0,5.7,1.1),.03,(.5,.5,.52));M.caixa(-.09,5.6,.95,.09,5.72,1.45,C['metal'],0,(.7,.72,.72),.9);M.bloco(0,0,.13,.13,-1,6.4);M.col[-1][11]=0
  T['postec0']=M.pronta(.4,.4);M=Malha();M.cil(0,-1,0,.16,7.6,8,C['concreto'],(.95,.94,.9),1,.10,False);M.caixa(-.85,5.9,-.05,.85,6.0,.05,C['madeira'],0,(1.5,1.2,1),.9);M.cil(.0,4.6,.33,.23,.72,9,C['metal'],(.62,.66,.64),1,.23);M.caixa(-.1,4.7,.08,.1,4.8,.2,C['metal'],0,(.3,)*3,.8);M.caixa(-.2,3.6,.12,.2,4.1,.3,C['liso'],0,(.25,.25,.27),.8);M.bloco(0,0,.13,.13,-1,6.4);T['postec1']=M.pronta(.4,.4)
  for w in(1.3,3.6): T[f'deg{int(w*10)}']=degrau(w,.46)
  T['trave']=trave();T['paredao']=paredao();T['cobertura']=cobertura(17,13,4.6)
  for k,(w,d,n) in enumerate([(14,12,9),(18,12,13),(12,12,16),(22,13,7)]): T[f'alto{k}']=predioAlto(R,w,d,n)
  pecas(T,random.Random(9));return T
if __name__=='__main__':
  T=catalogo();print(len(T),sum(len(t['malha']) for t in T.values()));print({k:(t['n'],t['faixas'],len(t['col'])) for k,t in T.items()})
