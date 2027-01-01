# Modelos realistas baixados (licenças em LICENCAS.md) -> dados/objetos2.json + tex/obj2_{c,n,r}.webp
# python3 -I modelos.py <pasta dos modelos> ../../jogo   (SIMP=simplificador meshoptimizer)
import sys,os,json,base64,zlib,subprocess,math,trimesh,numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
X,JG=sys.argv[1],sys.argv[2];AL=4096
class Acha(trimesh.visual.resolvers.Resolver):
  def __init__(s,p): s.d=[os.path.dirname(p),os.path.join(os.path.dirname(p),'../materials/textures')]
  def get(s,n):
    b=os.path.basename(n.replace('\\','/').replace('%20',' '))
    for d in s.d:
      for c in(n,b):
        q=os.path.join(d,c)
        if os.path.isfile(q): return open(q,'rb').read()
      if os.path.isdir(d):
        for f in os.listdir(d):
          if f.lower()==b.lower(): return open(os.path.join(d,f),'rb').read()
    raise FileNotFoundError(n)
  def namespaced(s,n): return s
  def keys(s): return []
  def write(s,n,d): pass
def lin(c): c=np.clip(np.array(c,float),0,1);return c
def srgb(c): c=np.clip(np.asarray(c,float),0,1);return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def le(p,z,e,tira=()): # -> lista de partes: P,N,U(v para baixo),F,img,cor,rug,met,nrm,mr
  s=trimesh.load(p,force='scene',resolver=Acha(p)) if p.lower().endswith('.dae') else trimesh.load(p,force='scene');L=[]
  for n in s.graph.nodes_geometry:
    M,g=s.graph[n];m=s.geometry[g]
    if not hasattr(m,'faces') or any(t in (n+g).lower() for t in tira): continue
    m=m.copy();m.apply_transform(M);P=np.array(m.vertices);N=np.array(m.vertex_normals)
    if z: P=P[:,[0,2,1]]*(1,1,-1);N=N[:,[0,2,1]]*(1,1,-1)
    q=dict(P=P*e,N=N,F=np.array(m.faces),U=None,img=None,nrm=None,mr=None,cor=(.6,.6,.6),rug=.7,met=0.,al=1.)
    v=m.visual;mt=getattr(v,'material',None);uv=getattr(v,'uv',None)
    if uv is not None: q['U']=np.array(uv)*(1,-1)+(0,1)
    if mt is not None and hasattr(mt,'baseColorFactor'):
      f=mt.baseColorFactor;f=(1,1,1,1) if f is None else np.array(f,float)/(255 if np.max(f)>1.01 or np.array(f).dtype==np.uint8 else 1);q['fat']=f[:3];q['al']=f[3];q['img']=mt.baseColorTexture;q['nrm']=mt.normalTexture;q['mr']=mt.metallicRoughnessTexture
      q['rug']=1. if mt.roughnessFactor is None else mt.roughnessFactor;q['met']=(1. if mt.metallicFactor is None else mt.metallicFactor)
      q['cor']=srgb(f[:3])
    elif mt is not None:
      q['img']=getattr(mt,'image',None);d=getattr(mt,'diffuse',None);q['cor']=np.array(d[:3])/255. if d is not None else (.6,)*3;q['rug']=.62
    if q['img'] is None or q['U'] is None: q['img']=None
    L.append(q)
  for q in L: # imagens iguais viram uma só; placa de carro vira placa brasileira inventada
    if q['img'] is None: continue
    h=hash((q['img'].size,np.asarray(q['img'].convert('RGB').resize((64,64))).tobytes()));q['img']=IMG.setdefault((p,h),q['img'])
    if q['img'].size==(256,64): IMG[(p,h)]=q['img']=placa(p)
  return L
IMG={}
def placa(p):
  from PIL import ImageDraw,ImageFont
  R=np.random.RandomState(zlib.crc32(p.encode())&65535);l=lambda:chr(65+R.randint(26));t=l()+l()+l()+str(R.randint(10))+l()+'%02d'%R.randint(100);im=Image.new('RGB',(258,66),(238,238,236));d=ImageDraw.Draw(im);d.rectangle((0,0,258,14),fill=(20,50,130));d.rectangle((0,0,257,65),outline=(20,20,20),width=2)
  d.text((129,40),t,fill=(15,15,18),font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',38),anchor='mm');return im
def rot(L,yaw,s=(1,1,1),d=(0,0,0)):
  c,k=math.cos(yaw),math.sin(yaw);s=np.array(s if np.ndim(s) else (s,)*3,float)
  for q in L:
    P,N=q['P'],q['N'];P=np.stack([P[:,0]*c+P[:,2]*k,P[:,1],-P[:,0]*k+P[:,2]*c],1)*s;N=np.stack([N[:,0]*c+N[:,2]*k,N[:,1],-N[:,0]*k+N[:,2]*c],1)/s;q['P']=P+d;q['N']=N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-9)
  return L
def cx(L): P=np.concatenate([q['P'][np.unique(q['F'])] for q in L]);return P.min(0),P.max(0)
def senta(L): a,b=cx(L);return rot(L,0,1,(-(a[0]+b[0])/2,-a[1],-(a[2]+b[2])/2))
# ---- peças feitas por revolução (garrafa, copo) e chapa arredondada (mesa de plástico) ----
def parte(P,F,cor,rug=.4,met=0.):
  P=np.array(P,float);F=np.array(F);m=trimesh.Trimesh(P,F,process=False);return dict(P=P,N=np.array(m.vertex_normals),F=F,U=None,img=None,nrm=None,mr=None,cor=cor,rug=rug,met=met,al=1.)
def torno(pr,cor,n=20,rug=.12,met=0.):
  P=[];F=[]
  for r,y in pr: P+=[(r*math.cos(i/n*6.2832),y,r*math.sin(i/n*6.2832)) for i in range(n)]
  for j in range(len(pr)-1):
    for i in range(n): a,b=j*n+i,j*n+(i+1)%n;F+=[(a,a+n,b),(b,a+n,b+n)]
  return parte(P,F,cor,rug,met)
def mesaplast(cor):
  L=[];h=.36;r=.07;n=6;cont=[]
  for k,(sx,sz) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
    for i in range(n+1): a=(k*90+i/n*90)*math.pi/180;cont.append((sx*(h-r)+math.cos(a)*r,sz*(h-r)+math.sin(a)*r))
  P=[];F=[];m=len(cont);an=[(.0,.705),(.9,.705),(.97,.712),(1,.722),(1.005,.71),(1,.67),(.985,.67),(.97,.695),(0,.695)]
  for e,y in an: P+=[(x*e,y,z*e) for x,z in cont]
  for j in range(len(an)-1):
    for i in range(m): a,b=j*m+i,j*m+(i+1)%m;F+=[(a,a+m,b),(b,a+m,b+m)]
  L.append(parte(P,F,cor,.42))
  for sx in(-1,1):
    for sz in(-1,1):
      P=[];F=[];sec=[(0,0),(.055,0),(.055,.012),(.02,.02),(.012,.055),(0,.055)]
      for y,k,o in((0,.75,.335),(.35,.9,.32),(.695,1.15,.30)): P+=[(sx*(o-a*k),y,sz*(o-b*k)) for a,b in sec]
      for j in range(2):
        for i in range(6): a,b=j*6+i,j*6+(i+1)%6;F+=[(a,a+6,b),(b,a+6,b+6)] if sx*sz<0 else [(a,b,a+6),(b,b+6,a+6)]
      L.append(parte(P,F,cor,.45))
  return L
def garrafa(x,y,z,cor=(.20,.08,.02)): return rot([torno([(0,0),(.029,0),(.031,.006),(.031,.13),(.027,.155),(.0135,.19),(.0125,.225),(.0145,.228),(.0145,.24),(0,.24)],cor,16),torno([(.0315,.045),(.0315,.105)],(.86,.75,.2),16,.6)],0,1,(x,y,z))
def copo(x,y,z): return rot([torno([(0,.004),(.022,.004),(.027,.085),(.029,.085),(.024,0),(0,0)],(.78,.62,.2),14,.1)],0,1,(x,y,z))
def cabe(L,m): a,b=cx(L);return senta(rot(L,0,m/max(b-a)))
def veste(L,arq):
  for q in L: q['img']=Image.open(arq).convert('RGB')
  return L
A=lambda n:f'{X}/casa/models/aws_robomaker_residential_{n}/meshes/aws_{n}_visual.DAE'
S=lambda n:f'{X}/q_mint-simulator-objects/objects/{n}/{n}.glb'
V=lambda n:f'{X}/ker/vehicle_library/{n}.glb'
K=lambda n:f'{X}/khr/Models/{n}/glTF-Binary/{n}.glb'
G=lambda n,m:f'{X}/gz/{n}/meshes/{m}.dae'
L_=lambda n:f'{X}/ker/assets/environment/local/{n}/mesh.gltf'
aws=lambda n,yaw=0,s=1,**k:senta(rot(le(A(n),True,.01),yaw,s)) 
sim=lambda n,yaw=0,s=1:senta(rot(le(S(n),False,1),yaw,s))
def pinta(L,f):
  for q in L:
    if q['img'] is None: q['cor']=f(np.array(q['cor'],float))
  return L
def tinge(L,cor,k=1.): # troca a cor da textura mantendo claro e escuro
  for q in L:
    if q['img'] is not None: a=np.asarray(q['img'].convert('RGB'),float);l=a.mean(2,keepdims=True)/max(1,np.percentile(a.mean(2),75));q['img']=Image.fromarray(np.uint8(np.clip(l*np.array(cor)*255*k,0,255)))
  return L
claro=lambda c:np.where(np.ptp(c)<.12,np.clip(c*1.0+.35*(c.mean()>.35),0,.93),c)
def geladeira(cor):
  return pinta(sim('refrigerator_top_freezer',YG),lambda c:np.array(cor)*(.9+.1*c.mean()) if c.mean()>.3 and np.ptp(c)<.15 else c)
def fogao():
  L=pinta(sim('oven_range_30in',YG,(.80,1,.86)),claro);a,b=cx(L);p=rot(cabe(le(G('saucepan','saucepan'),True,1),.40),.6,1,(-.13,b[1]-.02*0-.0,.05));q=rot(senta(le(A('CookingBench_01'),True,.01,())),math.pi/2,(.6,.8,.9),(0,.86,0));return L+p
def pia(): L=sim('kitchen_base_cabinet',YG,(1.45,.95,.88));a,b=cx(L);y=b[1];L+=rot(sim('kitchen_tap',YG,.85),0,1,(-.12,y,-.16));L+=rot(aws('Tableware_01',math.pi/2),0,.95,(.36,y,0));L+=rot(aws('SeasoningBox_01',math.pi/2),0,1.3,(-.40,y,-.17));L+=[parte([(-.36,y+.004,-.10),(.14,y+.004,-.10),(.14,y+.004,.20),(-.36,y+.004,.20)],[(0,2,1),(0,3,2)],(.32,.33,.34),.3,.6)];return L
def tv():
  L=aws('TV_01',YTV,.78)
  for q in L:
    a=np.array(q['img'].convert('RGB'));h,w=a.shape[:2];a[int(h*.12):int(h*.56),:int(w*.82)]=(9,9,11);q['img']=Image.fromarray(a);q['rug']=.18
  return L
def rack(): L=aws('TVCabinet_01',math.pi/2,(.46,.95,.8));a,b=cx(L);return L+rot(tv(),0,1,(0,b[1],-.02))
def estante(sem,merc):
  R=np.random.RandomState(sem);L=aws('ShoeRack_01',0,(1.05,1.42,1.05));a,b=cx(L);ys=PRAT
  cores=[(.75,.10,.08),(.85,.66,.10),(.10,.25,.60),(.12,.45,.18),(.82,.82,.78),(.45,.25,.12)]
  lata=lambda c:[torno([(0,0),(.028,0),(.033,.006),(.033,.112),(.027,.122),(0,.12)],c,12,.35,.3)]
  for y in ys:
    x=a[0]+.09
    while x<b[0]-.1:
      t=R.randint(0,5);c=cores[R.randint(6)]
      if t==0: L+=rot(lata(c),0,1,(x,y,.03))+rot(lata(c),0,1,(x+.005,y,-.06));x+=.075
      elif t==1: L+=garrafa(x,y,.0,[(.06,.16,.05),(.22,.09,.02),(.5,.5,.48)][R.randint(3)]);x+=.075
      elif t==2 and merc: w=R.uniform(.07,.12);h=R.uniform(.12,.2);m=trimesh.creation.box((w,h,.12));L+=rot([parte(m.triangles.reshape(-1,3),np.arange(36).reshape(-1,3),c,.7)],R.uniform(-.1,.1),1,(x+w/2,y+h/2,0));x+=w+.05
      elif t==3 and x<b[0]-.3: L+=rot(sim('tote_attached_lid',0,.42),0,1,(x+.1,y,0));x+=.32
      elif t==4 and x<b[0]-.24: L+=rot(sim('parcel_box_12x9x6',0,.75),R.uniform(-.2,.2),1,(x+.08,y,0));x+=.27
      else: x+=.06
  return L
def mesabar(cor):
  L=mesaplast(cor);R=np.random.RandomState(int(cor[0]*99))
  for _ in range(3): L+=garrafa(R.uniform(-.24,.24),.706,R.uniform(-.24,.24))
  for _ in range(3): L+=copo(R.uniform(-.26,.26),.706,R.uniform(-.26,.26))
  return L
def cama(cor,s):
  L=aws('Bed_01',0,s);r=[q for q in L if q['P'][:,2].max()>.1];c=max(r,key=lambda q:q['P'][:,1].min());tinge([c],cor);tinge([q for q in L if q['P'][:,2].max()<=.1],(.80,.78,.74));
  for q in [q for q in r if q is not c]: # colchão claro, madeira no resto
    m=q['P'][q['F']].mean(1);k=(m[:,1]>.27)&(m[:,2]>-.78*s[2]);d=dict(q,F=q['F'][k],img=q['img'].copy());q['F']=q['F'][~k];tinge([d],(.84,.82,.76));tinge([q],(.42,.27,.17));L.append(d)
  return L
def veludo(cor):
  L=rot(le(K('GlamVelvetSofa'),False,1),0)
  for q in L: q['cor']=cor if np.mean(q['cor'])<.3 and len(q['F'])>800 else (.12,.09,.07)
  return L
mono=lambda cor=None:(lambda L:tinge(L,cor) if cor else L)(senta(rot(le(L_('plastic_monobloc_chair_01'),False,1),0)))
YG=0;YTV=math.pi/2;PRAT=[.12,.58,1.02,1.50]
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'modelos_lista.py')).read())
if __name__=='__main__':
  so=set(sys.argv[3].split(',')) if len(sys.argv)>3 else None;OB={}
  for n,(f,al,tx) in LISTA.items():
    if so and n not in so: continue
    L=senta(f());OB[n]=(L,al,tx);a,b=cx(L);print(n,len(L),sum(len(q['F']) for q in L),np.round(b-a,2),{(q['img'].size if q['img'] is not None else None) for q in L},flush=True)
  # ---- atlas: cada textura usada vira um retângulo; cor lisa vira um quadradinho ----
  cel={};ped=[]
  for n,(L,al,tx) in OB.items():
    ar=[(np.linalg.norm(np.cross(*(q['P'][q['F']][:,[1,2]]-q['P'][q['F']][:,[0]]).transpose(1,0,2)),axis=1).sum()) for q in L];gr={}
    for q,a in zip(L,ar):
      if q['img'] is not None:
        u=q['U'][np.unique(q['F'])]
        if np.ptp(u,0).max()>6.5: q['cor']=np.asarray(q['img'].convert('RGB'),float).reshape(-1,3).mean(0)/255*srgb(q.get('fat',(1,1,1)));q['img']=None
      if q['img'] is None: q['k']=('c',)+tuple(np.round(q['cor'],2))+(round(float(q['rug']),2),round(float(q['met']),2),q['al']<.6);cel.setdefault(q['k'],(8,8,q,None));continue
      if q['U'].size:
        u=q['U'][np.unique(q['F'])];lo=np.floor(u.min(0)+1e-4);hi=np.ceil(u.max(0)-1e-4);hi=np.maximum(hi,lo+1)
      q['k']=(n,id(q['img']));g=gr.setdefault(q['k'],[lo,hi,0,q]);g[0]=np.minimum(g[0],lo);g[1]=np.maximum(g[1],hi);g[2]+=a
    mx=max([g[2] for g in gr.values()] or [1])
    for k,(lo,hi,a,q) in gr.items():
      rep=np.minimum(hi-lo,6);t=tx if a>mx*.35 else tx//2 if a>mx*.06 else tx//4;w,h=q['img'].size;asp=(rep[0]*w)/(rep[1]*h);W=int(t*min(1,asp));H=int(t*min(1,1/asp));cel[k]=(max(16,W),max(16,H),q,(lo,hi))
  ord_=sorted(cel,key=lambda k:(-cel[k][1],-cel[k][0]));esc=1.
  while True:
    x=y=al=0;pos={};ok=True
    for k in ord_:
      w,h=[max(8,int(v*esc))if v>8 else 8 for v in cel[k][:2]]
      if x+w+8>AL: x=0;y+=al;al=0
      al=max(al,h+8);pos[k]=(x+4,y+4,w,h);x+=w+8
      if y+al>AL: ok=False;break
    if ok: break
    esc*=.96
  print('atlas',round(esc,2),'altura',y+al,len(cel));C=np.full((AL,AL,3),128,np.uint8);NM=np.full((AL,AL,2),128,np.uint8);RG=np.zeros((AL,AL,2),np.uint8);RG[...,0]=180
  def poe(D,x,y,a): # com borda repetida, para o mipmap não sujar
    a=np.pad(a,((4,4),(4,4),(0,0)),'edge');D[y-4:y-4+a.shape[0],x-4:x-4+a.shape[1]]=a[:D.shape[0]-y+4,:D.shape[1]-x+4]
  for k in ord_:
    x,y,w,h=pos[k];q=cel[k][2]
    if cel[k][3] is None:
      c=np.array(q['cor'])*(.25 if q['al']<.6 else 1);poe(C,x,y,np.full((h,w,3),np.uint8(np.clip(c,0,1)*255)));poe(RG,x,y,np.full((h,w,2),np.uint8([np.clip(q['rug'] if q['al']>=.6 else .1,.08,1)*255,np.clip(q['met'],0,1)*255])));continue
    lo,hi=cel[k][3];rep=np.minimum(hi-lo,6)
    def ld(im,modo='RGB'):
      im=im.convert(modo);cw,ch=max(1,round(w/rep[0])),max(1,round(h/rep[1]));im=im.resize((cw,ch),Image.LANCZOS);a=np.asarray(im);a=a if a.ndim==3 else a[...,None];return np.tile(a,(int(rep[1])+1,int(rep[0])+1,1))[:h,:w]
    f=srgb(q.get('fat',(1,1,1)));poe(C,x,y,np.uint8(np.clip(ld(q['img'])*np.where(np.array(f)>.99,1,f),0,255)))
    if q['nrm'] is not None: poe(NM,x,y,ld(q['nrm'])[...,:2])
    if q['mr'] is not None: a=ld(q['mr']).astype(float);poe(RG,x,y,np.uint8(np.clip(np.stack([a[...,1]*q['rug'],a[...,2]*q['met']],-1),0,255)))
    else: poe(RG,x,y,np.full((h,w,2),np.uint8([np.clip(q['rug'],.05,1)*255,np.clip(q['met'],0,1)*255])))
  Image.fromarray(C).save(f'{JG}/tex/obj2_c.webp',quality=86,method=6)
  mei=lambda a:np.asarray(Image.fromarray(a).resize((AL//2,AL//2),Image.BOX));
  Image.fromarray(np.concatenate([mei(NM[...,0]),mei(NM[...,1])])).convert('RGB').save(f'{JG}/tex/obj2_n.webp',quality=82,method=6);Image.fromarray(np.concatenate([mei(RG[...,0]),mei(RG[...,1])])).convert('RGB').save(f'{JG}/tex/obj2_r.webp',quality=78,method=6)
  # ---- malhas: solda, 3 níveis de detalhe e compacta ----
  D={'w':AL,'h':AL,'t':{}};ped=[];M={}
  for n,(L,al,tx) in OB.items():
    Ps=[];Ns=[];Us=[];Fs=[];o=0
    for q in L:
      F=q['F'];x,y,w,h=pos[q['k']]
      if q['img'] is None: U=np.tile([(x+w/2)/AL,(y+h/2)/AL],(len(q['P']),1))
      else:
        lo,hi=cel[q['k']][3];r=np.minimum(hi-lo,6);u=q['U']-lo;big=(hi-lo)>r
        if big.any(): # repetição demais: dobra por triângulo
          T=u[F];T=T-np.floor(T.min(1,keepdims=True));P2=q['P'][F].reshape(-1,3);q=dict(q,P=P2,N=q['N'][F].reshape(-1,3));F=np.arange(len(P2)).reshape(-1,3);u=T.reshape(-1,2)
        U=np.clip(u/r,0,1)*(w,h);U=(U+(x,y))/AL
      Ps.append(q['P']);Ns.append(q['N']);Us.append(U);Fs.append(F+o);o+=len(q['P'])
    P,N,U,F=map(np.concatenate,(Ps,Ns,Us,Fs));e=np.abs(P).max();k=np.concatenate([np.round(P/e*8000),np.round(N*6),np.round(U*8192)],1).astype(np.int32);_,i,inv=np.unique(k,axis=0,return_index=True,return_inverse=True);F=inv.ravel()[F];P,N,U=P[i],N[i],U[i];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])];M[n]=[P,N,U,F]
    for t in al: ped.append((n,dict(F=F.ravel().tolist(),P=np.round(P,5).ravel().tolist(),U=np.round(U,5).ravel().tolist(),N=np.round(N,3).ravel().tolist(),n=int(t)*3)))
  json.dump([q for _,q in ped],open('/tmp/simp2.json','w'));subprocess.check_call(['node','--max-old-space-size=6000',os.environ['SIMP'],'/tmp/simp2.json']);R=json.load(open('/tmp/simp2.json.out'));niv={}
  for (n,_),f in zip(ped,R): f=np.array(f,int).reshape(-1,3);a=niv.setdefault(n,[]);len(f) and a.append(f)
  tot=0
  for n,(P,N,U,_) in M.items():
    fs=niv[n];T=np.concatenate(fs);us,inv=np.unique(T,return_inverse=True);T=inv.reshape(-1,3);P,N,U=P[us],N[us],U[us]
    if len(P)>65000: print('GRANDE',n,len(P))
    e=float(np.abs(P).max());l=[];o=0
    for f in fs: l.append([o,len(f)*3]);o+=len(f)*3
    b=np.round(P/e*32767).astype('<i2').tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()+T.astype('<u2').tobytes()+np.round(np.clip(N,-1,1)*127).astype('i1').tobytes()
    D['t'][n]={'nv':len(P),'ni':int(T.size),'esc':round(e,5),'cx':[round(float(v),3) for v in (*P.min(0),*P.max(0))],'l':l,'b':base64.b64encode(zlib.compress(b,9)).decode()};tot+=len(D['t'][n]['b']);print(n,len(P),[len(f) for f in fs],D['t'][n]['cx'])
  json.dump(D,open(f'{JG}/dados/objetos2.json','w'),separators=(',',':'));print('json KB',tot//1024,[os.path.getsize(f'{JG}/tex/obj2_{c}.webp')//1024 for c in 'cnr'])
