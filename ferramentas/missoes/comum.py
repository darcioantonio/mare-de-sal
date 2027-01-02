# Base dos mapas das missões 2, 3 e 4: relevo, peças, plantas, sombra de longe, chão, luz de poste, mapa, rotas e grupos.
import math,random,json,zlib,base64,sys,os
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
from skimage.graph import MCP_Geometric
AQ=os.path.dirname(os.path.abspath(__file__));J=os.path.join(AQ,'../../jogo');sys.path.insert(0,os.path.join(AQ,'../morro'))
import casas
P0=json.load(open(J+'/dados/predios.json'));T=casas.catalogo()
OB=json.load(open(J+'/dados/objetos.json'))['t'];OB.update(json.load(open(J+'/dados/objetos2.json'))['t'])
MOTOS=['moto_cg','moto_pulsar','moto_biz','moto_rx','moto_mobi']
b64=lambda b:base64.b64encode(zlib.compress(b,9)).decode()
sv=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
PASSA={'cama_casal','tv'} # só para não esquecer: tudo que não está em PROP não bloqueia
PAL=[(.86,.62,.16),(.20,.52,.62),(.74,.30,.30),(.32,.55,.28),(.88,.45,.18),(.85,.82,.74),(.36,.42,.70),(.80,.50,.58),(.62,.70,.40),(.90,.76,.45),(.78,.78,.80),(.25,.60,.50)]
import re
PROP=json.loads(re.sub(r'(\w+):',r'"\1":',re.sub(r'(?<![\d])\.(\d)',r'0.\1',re.search(r'const PROP=(\{[\s\S]*?\});',open(J+'/js/fisica.js').read())[1])))
g1=np.arange(513)*2.-512;GX,GZ=np.meshgrid(g1,g1)
N=2048;E=.5
ix=lambda v:np.clip(((np.asarray(v,float)+512)/E).astype(int),0,N-1)
def linha(P,dx=3.): # curva suave pelos pontos
  P=np.array(P,float);Q=[]
  for i in range(len(P)-1):
    a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)];n=max(2,int(np.linalg.norm(c-b)/dx))
    for k in range(n): t=k/n;Q.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
  return np.array(Q+[P[-1]])
class Mapa:
  def __init__(s,pre,sol,sem=5):
    s.pre=pre;s.R=random.Random(sem);l=np.linalg.norm(sol);s.SOL=np.array(sol)/l;s.INST=[];s.OBJ=[];s.PL={};s.CX=[];s.FURO=[];s.LAMP=[];s.T=T;s.H=None;s.C=np.zeros((8,1024,1024));s.trilha=np.zeros((N,N),'u1');s.CASA=[];s.esp=np.zeros((N,N),'u1')
  def alt(s,x,z):
    H=s.H;a=(np.asarray(x,float)+512)/2;b=(np.asarray(z,float)+512)/2;i=np.clip(a.astype(int),0,511);j=np.clip(b.astype(int),0,511);f=a-i;h=b-j;p,q,r,t=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1];return np.where(f+h<=1,p+(q-p)*f+(r-p)*h,t+(r-t)*(1-f)+(q-t)*(1-h))
  def plano(s,x,z,hw,hd,yaw=0,y=None,m=3.): # nivela o chão
    c,si=math.cos(yaw),math.sin(yaw);dx,dz=GX-x,GZ-z;d=np.maximum(np.abs(dx*c-dz*si)-hw,np.abs(dx*si+dz*c)-hd);y=float(s.alt(x,z)) if y is None else y;w=np.clip(1-(d-1.5)/m,0,1);w=w*w*(3-2*w);s.H=s.H*(1-w)+y*w;return y
  def tp(s,t): return T.get(t) or P0['tipos'][t]
  def poe(s,t,x,z,yaw=0,y=None,c1=None,c2=None,som=True):
    y=float(s.alt(x,z)) if y is None else y;c1=c1 or [v*s.R.uniform(.8,1.05) for v in s.R.choice(PAL)];c2=c2 or s.R.choice([[.80,.78,.72],[.55,.66,.60],[.72,.62,.48],[.6,.62,.7]]);i=[t,round(float(x),2),round(float(y),3),round(float(z),2),round(float(yaw),4),*[round(float(v),3) for v in c1],*c2];s.INST.append(i)
    if som: q=s.tp(t)['cx'];c,si=math.cos(yaw),math.sin(yaw);lx,lz=(q[0]+q[3])/2,(q[2]+q[5])/2;s.CX.append((x+lx*c+lz*si,z-lx*si+lz*c,(q[3]-q[0])/2,(q[5]-q[2])/2,yaw,y+q[4],c1,t))
    return i
  def ob(s,n,x,z,yaw=0,e=1,y=None): s.OBJ.append([n,round(float(x),2),round(float(s.alt(x,z) if y is None else y),3),round(float(z),2),round(float(yaw),3),e])
  def monte(s,L,x,z,r,n,y=None): # bagunça em volta de um ponto
    for _ in range(n): a,d=s.R.uniform(0,6.28),math.sqrt(s.R.random())*r;s.ob(s.R.choice(L),x+math.cos(a)*d,z+math.sin(a)*d,s.R.uniform(0,6.28),1,y)
  def pl(s,n,x,z,e): 
    y=float(s.alt(x,z))
    if y>.6: s.PL.setdefault(n,[]).append((x,y-.1,z,s.R.uniform(0,6.28),e))
  def loc(s,i,a,b): c,si=math.cos(i[4]),math.sin(i[4]);return (i[1]+a*c+b*si,i[3]-a*si+b*c)
  def casa(s,k,x,z,yaw,y=None,c=None): # casa ou loja em que se entra (chave de casas.oca)
    n='h'+'_'.join(str(v) if not isinstance(v,str) else v[0] for v in k)
    if n not in T: a,b=casas.oca(*k);T[n]=a;b['dist']=15;T['i'+n]=b
    y=float(s.alt(x,z))+.07 if y is None else y;i=s.poe(n,x,z,yaw,y,c);s.CX[-1]=(x,z,k[0]/2,k[1]/2,yaw,y+k[3]*casas.Pd+.3,i[5:8],n);s.poe('i'+n,x,z,yaw,y,i[5:8],i[8:11],False);s.FURO.append([round(v,3) for v in(x,z,k[0]/2,k[1]/2,yaw,y)]);h=dict(x=x,z=z,yaw=yaw,y=y,k=k,t=n,hw=k[0]/2,hd=k[1]/2);s.CASA.append(h);return h
  def itens(s,i): return [[round(a,2) for a in(p[0],i[2]+o[1]+.02,p[1])] for o in s.tp(i[0])['itens'] for p in[s.loc(i,o[0],o[2])]]
  def itensC(s,h): i=[h['t'],h['x'],h['y'],h['z'],h['yaw']];return s.itens(i)
  def porta(s,h,b=.9): k=h['k'];a=0 if k[8] else k[2]*(h['hw']-.93);c,si=math.cos(h['yaw']),math.sin(h['yaw']);return (h['x']+a*c+(h['hd']+b)*si,h['z']-a*si+(h['hd']+b)*c)
  # ---- onde dá para andar ----
  def blocos(s):
    L=[]
    def junta(x,z,hx,hz,yaw,y0,y1): L.append((x,z,hx,hz,yaw,y0,y1))
    for p in s.INST:
      c,si=math.cos(p[4]),math.sin(p[4])
      for k in s.tp(p[0])['col']: junta(p[1]+k[0]*c+k[1]*si,p[3]-k[0]*si+k[1]*c,k[2],k[3] if not k[11] else k[2],p[4]+k[4],p[2]+k[5],p[2]+k[6]) if not(k[7] or k[8]) else None
      for o in s.tp(p[0])['obj']:
        q=PROP.get(o[0]);b=OB.get(o[0])
        if q and b: x,z=s.loc(p,o[1],o[3]);junta(x,z,(b['cx'][3]-b['cx'][0])/2*q[0],(b['cx'][5]-b['cx'][2])/2*q[0],p[4]+o[4],p[2]+o[2],p[2]+o[2]+b['cx'][4]*q[1])
    for o in s.OBJ:
      q=PROP.get(o[0]);b=OB.get(o[0])
      if q and b: e=o[5];junta(o[1],o[3],(b['cx'][3]-b['cx'][0])/2*q[0]*e,(b['cx'][5]-b['cx'][2])/2*q[0]*e,o[4],o[2]-.3,o[2]+b['cx'][4]*q[1]*e)
      elif o[0]=='poste': junta(o[1],o[3],.15,.15,0,o[2],o[2]+4)
    for n,l in s.PL.items():
      r={'amendoeira':.35,'figueira':.5,'eucalipto':.3,'coqueiro1':.25,'coqueiro2':.25,'pinheiro':.3}.get(n)
      if r: 
        for x,y,z,_,e in l: junta(x,z,r*e,r*e,0,y,y+4)
    return L
  def mascara(s):
    m=np.zeros((N,N),'u1');fl=np.full((N,N),-99.,'f4')
    for h in s.FURO: s._pinta(fl,h[0],h[1],h[2],h[3],h[4],h[5])
    X=(np.arange(N)+.5)*E-512;XX,ZZ=np.meshgrid(X,X);ter=s.alt(XX,ZZ);s.ter2=ter;B=s.blocos();piso=np.where(fl>-50,fl,ter).astype('f4')
    for b in sorted(B,key=lambda b:b[6]): # piso de peça baixa (calçada, soalho)
      def f(a,w,b=b): a[w]=np.where((b[6]-a[w]<.56)&(b[6]>a[w]),b[6],a[w])
      s._onde(piso,b[0],b[1],b[2],b[3],b[4],f)
    for b in B:
      def f(a,w,b=b): a[w]|=((b[6]>piso_[w]+.56)&(b[5]<piso_[w]+1.7))
      piso_=piso;s._onde(m,b[0],b[1],b[2]+.30,b[3]+.30,b[4],f)
    s.piso=piso;gz,gx=np.gradient(ter);m|=(np.hypot(gx,gz)/E>1.15).astype('u1');m|=(ter<-1.0).astype('u1');s.blo=m;return m
  def _onde(s,a,x,z,hx,hz,yaw,f):
    r=math.hypot(hx,hz)+.6;i0,i1,j0,j1=[int(np.clip((v+512)/E,0,N-1)) for v in(x-r,x+r,z-r,z+r)]
    if i1<=i0 or j1<=j0: return
    A,B=np.meshgrid((np.arange(i0,i1+1)+.5)*E-512-x,(np.arange(j0,j1+1)+.5)*E-512-z);c,si=math.cos(yaw),math.sin(yaw);w=(np.abs(A*c-B*si)<=hx)&(np.abs(A*si+B*c)<=hz);jj,ii=np.nonzero(w);f(a,(jj+j0,ii+i0))
  def _pinta(s,a,x,z,hx,hz,yaw,v): 
    def f(q,w): q[w]=v
    s._onde(a,x,z,hx,hz,yaw,f)
  def limite(s,poly=None,mask=None): # área de jogo: polígono em metros
    m=np.zeros((1024,1024),'u1')
    if mask is not None: m=mask
    else: cv2.fillPoly(m,[np.array([(x+512,z+512) for x,z in poly]).round().astype(np.int32)],1)
    s.LIM=m;sd=nd.distance_transform_edt(m)-nd.distance_transform_edt(m==0);gl=np.arange(257)*4.-512;X,Z=np.meshgrid(gl,gl);i=np.clip((X+512).astype(int),0,1023);j=np.clip((Z+512).astype(int),0,1023);s.SDL=np.clip(np.round(sd[j,i]*4),-127,127).astype('i1');s.sd=sd
  def brilhos(s): # a luz fica na ponta do braço de cada poste
    L=[]
    for i in s.INST:
      for b in {'posteA':(2.2,),'posteB':(2.6,-2.6)}.get(i[0],()): p=s.loc(i,0,b);L.append([round(float(p[0]),1),round(float(p[1]),1),round(float(i[2])+(8.6 if i[0]=='posteA' else 11.1),1)])
    return L
  def dentro(s,x,z): return float(s.sd[int(np.clip(z+512,0,1023)),int(np.clip(x+512,0,1023))])
  def custo(s,evita=2.5):
    L2=cv2.resize(s.LIM,(N,N),interpolation=cv2.INTER_NEAREST);c=np.where(s.trilha>0,1.,evita);c[s.blo>0]=-1;c[L2==0]=-1;s.cst=c;q,n=nd.label(c>0);s.reg=q
  def perto(s,p): # célula livre mais perto, na região grande
    i,j=int(ix(p[0])),int(ix(p[1]));g=s.gr
    for r in range(0,26):
      w=s.reg[max(0,j-r):j+r+1,max(0,i-r):i+r+1]==g
      if w.any(): a=np.argwhere(w)+[max(0,j-r),max(0,i-r)];return tuple(a[np.argmin(((a-[j,i])**2).sum(1))])
    raise Exception('sem acesso '+repr(p))
  def rota(s,a,b):
    A,B=s.perto(a),s.perto(b);M=MCP_Geometric(s.cst);C_,_=M.find_costs([A],[B]);tr=M.traceback(B);return [((q[1]+.5)*E-512,(q[0]+.5)*E-512) for q in tr]
  def rotas(s,seg,ini): # seg: por etapa, lista de pontos em ordem
    q=s.reg[int(ix(ini[1])),int(ix(ini[0]))];s.gr=q if q else np.bincount(s.reg[s.reg>0]).argmax();s.gr=np.bincount(s.reg[s.reg>0]).argmax();print('andável',int((s.reg==s.gr).sum()*E*E),'m²','início na região',q==s.gr);ROT=[];DIST=[];at=ini
    for et in seg:
      L=[]
      for p in et: L+=s.rota(at,p);at=p
      ROT.append(L);DIST.append(round(sum(math.dist(p,q) for p,q in zip(L,L[1:]))))
    print('rota por etapa (m)',DIST);s.ROT=ROT;s.DIST=DIST
  def grupos(s,passo=(17,24),n=(2,3),prim=34,fimf=16,lat=7,altos=(),n0=None):
    G=[];V=[];R=s.R;N_=n
    for e,L in enumerate(s.ROT):
      n=(n0 or {}).get(e,N_);f_=1.25 if e==3 else 1.;a=0;prox=prim if e==0 else 20;nx=0
      for p,q in zip(L,L[1:]):
        a+=math.dist(p,q)
        if a<prox or a>s.DIST[e]-fimf: continue
        prox=a+R.uniform(*passo)*f_
        for _ in range(12):
          g=(q[0]+R.uniform(-lat,lat),q[1]+R.uniform(-lat,lat))
          if s.reg[int(ix(g[1])),int(ix(g[0]))]==s.gr and not s.blo[int(ix(g[1]))-1:int(ix(g[1]))+2,int(ix(g[0]))-1:int(ix(g[0]))+2].any() and all(math.dist(g,(h['x'],h['z']))>11 for h in G if h['e']==e): break
        else: continue
        k=dict(e=e,x=round(g[0],1),z=round(g[1],1),n=R.choice([n[0],n[0],n[1]]) if e!=2 else R.choice([n[0],n[1],n[1]]),laje=[],s=round(a));
        pr=[t for t in altos if 6<math.dist(t[::2],g)<34 and not any(t in h['laje'] for h in G if h['e']==e)]
        if pr and R.random()<.6: t=R.choice(pr);k['laje'].append(t)
        G.append(k)
        if nx%3==1: V.append(dict(e=e,x=round(q[0],1),z=round(q[1],1),s=round(a)))
        nx+=1
    for g in G: g['laje']=[[round(t[0],2),round(t[1],2),round(t[2],2),round(R.uniform(0,6.28),2)] for t in g['laje']]
    s.GRP=G;s.VOL=V;print('grupos',len(G),'inimigos',sum(g['n']+1+len(g['laje']) for g in G),'por etapa',[sum(g['n']+1+len(g['laje']) for g in G if g['e']==e) for e in range(4)],'voltas',len(V))
  def guarda_(s,x,z,g,arma=None,dentro=0,y=None,yaw=None): 
    a,b=(s.perto((x,z))[1]+.5)*E-512,(s.perto((x,z))[0]+.5)*E-512
    if math.hypot(a-x,b-z)>2.5: return None
    return [round(a,2),round(float(s.piso[int(ix(b)),int(ix(a))]) if y is None else y,2),round(b,2),round(s.R.uniform(0,6.28) if yaw is None else yaw,2),arma or s.R.choice(['ak47','ak47','mp5a5','shotgun','m4a1']),g,dentro]
  def anel(s,x,z,r,n,g): 
    L=[]
    for k in range(n):
      for _ in range(8):
        a=k*6.283/n+s.R.uniform(-.4,.4);d=s.R.uniform(r*.45,r);q=s.guarda_(x+math.cos(a)*d,z+math.sin(a)*d,g)
        if q: L.append(q);break
    return L
  # ---- pintura do chão (camadas: 0 mato,1 terra,2 areia,3 rocha,4 cimento,5 asfalto,6 pedra,7 cascalho) ----
  def pinta(s,k,P,r,v=1.,borda=1.2): # traço
    m=np.zeros((1024,1024),'u1');cv2.polylines(m,[np.array([(x+511.5,z+511.5) for x,z in P]).round().astype(np.int32)],False,1,1);d=nd.distance_transform_edt(m==0);w=np.clip((r+borda-d)/borda,0,1)*v;s._poeC(k,w)
  def area(s,k,P,v=1.): m=Image.new('L',(2048,2048));ImageDraw.Draw(m).polygon([((x+512)*2,(z+512)*2) for x,z in P],fill=255);s._poeC(k,np.asarray(m.resize((1024,1024),Image.BOX))/255.*v)
  def ret(s,k,x,z,hw,hd,yaw=0,v=1.): c,si=math.cos(yaw),math.sin(yaw);s.area(k,[(x+a*c+b*si,z-a*si+b*c) for a,b in((-hw,-hd),(hw,-hd),(hw,hd),(-hw,hd))],v)
  def _poeC(s,k,w):
    s.C*=(1-w);s.C[k]+=w
  def trilho(s,P,r): cv2.polylines(s.trilha,[np.array([((x+512)/E,(z+512)/E) for x,z in P]).round().astype(np.int32)],False,1,max(1,int(2*r/E)))
  def longeDe(s,x,z,L,r): return all(math.hypot(x-a,z-b)>c+r for a,b,c in L)
  def livreCaixa(s,x,z,r=1.5):
    for c in s.CX:
      if abs(c[0]-x)<40 and abs(c[1]-z)<60:
        co,si=math.cos(c[4]),math.sin(c[4]);dx,dz=x-c[0],z-c[1]
        if abs(dx*co-dz*si)<c[2]+r and abs(dx*si+dz*co)<c[3]+r: return False
    return True
  # ---- arquivos ----
  def salva(s,his,lug,mapaf=None):
    pre,R=s.pre,s.R;gx=np.arange(1024)-511.5;XX,ZZ=np.meshgrid(gx,gx);ter=s.alt(XX,ZZ);HB=ter.copy();alv=np.zeros(HB.shape,bool)
    def rast(c,f,a=0):
      x,z,hw,hd,yaw=c[:5];r=math.hypot(hw,hd)+1;i0,i1,j0,j1=[int(np.clip(v,0,1023)) for v in(x-r+512,x+r+512,z-r+512,z+r+512)];dx=XX[j0:j1+1,i0:i1+1]-x;dz=ZZ[j0:j1+1,i0:i1+1]-z;co,t=math.cos(yaw),math.sin(yaw);f((slice(j0,j1+1),slice(i0,i1+1)),(abs(dx*co-dz*t)<hw+a)&(abs(dx*t+dz*co)<hd+a))
    for c in s.CX:
      if c[2]*c[3]<1.2 or c[7] in('antena','guindaste','turbina','cerca','trincheira','tenda') or c[7].startswith('calc') or c[7].startswith('fx'): continue
      def f(w,m,c=c): HB[w]=np.where(m,np.maximum(HB[w],c[5]),HB[w]);alv[w]|=m
      rast(c,f)
    SOL=s.SOL;sh=np.linalg.norm(SOL[[0,2]]);tan=SOL[1]/sh;dx,dz=SOL[0]/sh,SOL[2]/sh;S=np.full(HB.shape,-99.)
    def desl(A,ox,oz): i=np.clip(np.arange(1024)+int(round(ox)),0,1023);j=np.clip(np.arange(1024)+int(round(oz)),0,1023);return A[np.ix_(j,i)]
    for t in [*np.arange(1,40,1),*np.arange(40,260,3)]: S=np.maximum(S,desl(HB,dx*t,dz*t)-tan*t)
    band0=np.clip((S-ter)/.12,0,255);ao=np.zeros(HB.shape)
    for a in range(12):
      c,t_=math.cos(a*math.pi/6),math.sin(a*math.pi/6);m=np.zeros(HB.shape)
      for t in(1,2,3,4,6,8,11,15,22,34): m=np.maximum(m,(desl(HB,c*t,t_*t)-ter-.4)/t)
      ao+=1/(1+m*m)
    ao=np.clip(ao/12,0,1)**.55;ao=np.asarray(Image.fromarray((ao*255).astype('u1')).filter(ImageFilter.GaussianBlur(.8)));copa=Image.new('L',(1024,1024));D=ImageDraw.Draw(copa)
    for n,l in s.PL.items():
      r={'amendoeira':3.4,'figueira':4,'eucalipto':2.6}.get(n)
      if r: [D.ellipse([x+512-r*e,z+512-r*e,x+512+r*e,z+512+r*e],fill=170) for x,_,z,_,e in l]
    copa=np.asarray(copa.filter(ImageFilter.GaussianBlur(1.2)));Image.fromarray(np.concatenate([band0.astype('u1'),ao,copa])).convert('RGB').save(f'{J}/tex/{pre}_sombra.webp',quality=90,method=6)
    C=s.C;Image.fromarray(np.concatenate([np.asarray(Image.fromarray((np.clip(c,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(.6))) for c in C])).convert('RGB').save(f'{J}/tex/{pre}_chao.webp',quality=88,method=6)
    sup=np.full(HB.shape,4);sup[C[1]>.5]=5;sup[C[4]>.4]=0;sup[C[5]>.5]=0;sup[C[6]>.5]=0;sup[C[2]>.5]=6;sup[C[7]>.5]=5;Image.fromarray((sup*28).astype('u1')).save(f'{J}/tex/{pre}_sup.png')
    if s.LAMP: # postes: cor somada, com sombra das paredes
      Lz=np.zeros((1024,1024,3));ob=(HB-ter)>2.4
      for x,z,cor,f_,r in s.LAMP:
        i0,i1,j0,j1=[int(np.clip(v,0,1023)) for v in(x-r+512,x+r+512,z-r+512,z+r+512)];A,B=np.meshgrid(np.arange(i0,i1+1),np.arange(j0,j1+1));dxx,dzz=A-511.5-x,B-511.5-z;d=np.hypot(dxx,dzz);v=np.ones(A.shape)
        for k in np.linspace(.12,.9,16): v*=1-.94*ob[np.clip((z+dzz*k+511.5).astype(int),0,1023),np.clip((x+dxx*k+511.5).astype(int),0,1023)]
        v=cv2.GaussianBlur(v,(0,0),1.1);w=f_*v*np.clip(1-(d/r)**2,0,1)**2/(1+(d/5.5)**2);Lz[j0:j1+1,i0:i1+1]+=w[...,None]*np.array(cor)
      Image.fromarray((np.clip(np.sqrt(np.clip(Lz,0,9)/9),0,1)*255).astype('u1')).save(f'{J}/tex/{pre}_lamp.webp',quality=92,method=6)
    # mapa visto de cima
    base=np.zeros((1024,1024,3))
    for i,c in enumerate([(66,88,46),(140,104,70),(214,190,142),(120,110,100),(150,146,138),(84,84,88),(160,152,140),(128,120,108)]): base+=np.clip(C[i],0,1)[...,None]*np.array(c)
    base+=np.clip(1-C.sum(0),0,1)[...,None]*np.array((92,108,58));base=np.where((ter<0)[...,None],np.array((52,112,132)),base);gz,gx_=np.gradient(ter);luz=np.clip(1+(-gx_*SOL[0]-gz*SOL[2])*.45,.45,1.35);base*=luz[...,None]*np.where(S>ter+.3,.66,1)[...,None];mp=Image.fromarray(np.clip(base,0,255).astype('u1')).resize((2048,2048),Image.BICUBIC);D=ImageDraw.Draw(mp);q=lambda x,z:(2*(x+512),2*(z+512))
    for n,l in s.PL.items():
      r={'amendoeira':3.4,'figueira':4,'eucalipto':2.6,'coqueiro1':2.4,'coqueiro2':2.2}.get(n,1)
      for x,_,z,_,e in l: k=R.uniform(.75,1.1);a=q(x-r*e,z-r*e);b=q(x+r*e,z+r*e);D.ellipse([*a,*b],fill=(int(48*k),int(78*k),int(38*k)))
    for c in sorted(s.CX,key=lambda c:c[5]):
      if c[2]*c[3]<.5 or c[7].startswith('calc') or c[7].startswith('fx'): continue
      co,t=math.cos(c[4]),math.sin(c[4]);P=[q(c[0]+a*co+b*t,c[1]-a*t+b*co) for a,b in((-c[2],-c[3]),(c[2],-c[3]),(c[2],c[3]),(-c[2],c[3]))];cr=s.telhado(c);D.polygon(P,fill=cr,outline=tuple(int(v*.6) for v in cr))
    if mapaf: mapaf(D,q)
    mp.save(f'{J}/tex/{pre}_mapa.webp',quality=82,method=6)
    fu=np.full((2048,2048),3.,'f4')
    for x,z,hw,hd,yaw,y in s.FURO:
      r=math.hypot(hw,hd)+2;i0,i1,j0,j1=[int(v) for v in((x-r+512)*2,(x+r+512)*2+1,(z-r+512)*2,(z+r+512)*2+1)];X_,Z_=np.meshgrid((np.arange(i0,i1)+.5)/2-512-x,(np.arange(j0,j1)+.5)/2-512-z);co,t=math.cos(yaw),math.sin(yaw);a=np.abs(X_*co-Z_*t)-hw;b=np.abs(X_*t+Z_*co)-hd;d=np.hypot(np.maximum(a,0),np.maximum(b,0))+np.minimum(np.maximum(a,b),0);fu[j0:j1,i0:i1]=np.minimum(fu[j0:j1,i0:i1],d)
    Image.fromarray(np.clip(128+fu*50,0,255).astype('u1')).save(f'{J}/tex/{pre}_furo.png',optimize=True)
    a=np.round((np.clip(s.H,-29,220)+30)*256).astype(np.int64);d=a.copy();d[:,1:]=a[:,1:]-a[:,:-1];d=((d+32768)&65535)-32768
    his=dict(grupos=s.GRP,volta=s.VOL,rotas=[[[round(a,1) for a in p] for p in L[::4]+[L[-1]]] for L in s.ROT],dist=s.DIST,furos=s.FURO,lim=b64(s.SDL.tobytes()),lojas=[],gente=[],fogos=[],refens=[],bichos=dict(caramelo=[],rott=[],galinha=[],gato=[],pombo=[],urubu=[]))|his
    if 'bic' in his: his['bichos']|=his.pop('bic')
    il=dict(alt=b64(d.astype('<i2').tobytes()),n=513,sol=[round(float(v),4) for v in SOL],predios=s.INST,objetos=s.OBJ,plantas={n:b64(np.array([[round((x+512)*50),round((y+30)*200),round((z+512)*50),round(r*1e4),round(e*1e4)] for x,y,z,r,e in l]).clip(0,65535).astype('<u2').tobytes()) for n,l in s.PL.items()},lugares=lug,ruas=[],tanques=[],hist=his)
    json.dump(il,open(f'{J}/dados/{pre}.json','w'),separators=(',',':'),default=float);usa={i[0] for i in s.INST};tp={n:t for n,t in T.items() if n in usa};tp.update({n:P0['tipos'][n] for n in usa if n not in T});json.dump(dict(lm=[2048,2632],esc=P0['esc'],tipos=tp),open(f'{J}/dados/{pre}_predios.json','w'),separators=(',',':'))
    print('peças',len(s.INST),'tipos',len(usa),'objetos',len(s.OBJ),'plantas',{n:len(l) for n,l in s.PL.items()},'casas',len(s.FURO))
    for f in(f'dados/{pre}.json',f'dados/{pre}_predios.json',*(f'tex/{pre}_{k}' for k in('sombra.webp','chao.webp','mapa.webp','sup.png','furo.png'))): print(f,os.path.getsize(J+'/'+f)//1024,'KB',end='  ')
    print()
  def telhado(s,c): return (158,150,140)
