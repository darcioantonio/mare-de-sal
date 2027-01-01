# Bichos do morro: malha, pelo e animação do pacote Fur Loop (CC0, offbyone1 + Quaternius) -> dados/bichos.json + tex/bichos.webp
# python3 -I bichos.py <fur-loop/animals> ../../jogo   (SIMP=simp.mjs do meshoptimizer)
import sys,os,json,struct,base64,zlib,math,subprocess,numpy as np
from PIL import Image
A,J=sys.argv[1:3];LADO=2048
class Bicho:
  def __init__(s,n):
    b=open(f'{A}/{n}/{n}.glb','rb').read();k=struct.unpack('<I',b[12:16])[0];s.j=j=json.loads(b[20:20+k]);bin_=b[28+k:]
    def ac(i):
      a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:'<f4',5123:'<u2',5121:'u1',5125:'<u4',5122:'<i2',5120:'i1'}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0);z=np.dtype(t).itemsize*c;st=v.get('byteStride',z)
      r=np.stack([np.frombuffer(bin_,t,c,o+q*st) for q in range(a['count'])]) if st!=z else np.frombuffer(bin_,t,a['count']*c,o).reshape(-1,c)
      return r.astype(float)/({'u1':255,'<u2':65535}[t] if a.get('normalized') else 1)
    p=j['meshes'][0]['primitives'][0];t=p['attributes'];s.P=ac(t['POSITION']);s.U=ac(t['TEXCOORD_0']);s.JN=ac(t['JOINTS_0']).astype(int);s.WE=ac(t['WEIGHTS_0']);s.F=ac(p['indices']).astype(int).reshape(-1,3)
    sk=j['skins'][0];s.js=sk['joints'];s.nom=[j['nodes'][i]['name'] for i in s.js];s.IB=ac(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);s.pai={c:i for i,n_ in enumerate(j['nodes']) for c in n_.get('children',[])};s.an={}
    for x in j['animations']: s.an[x['name']]=[(c['target']['node'],c['target']['path'],ac(x['samplers'][c['sampler']]['input'])[:,0],ac(x['samplers'][c['sampler']]['output'])) for c in x['channels']]
    s.W=np.zeros((len(s.P),len(s.js)));np.put_along_axis(s.W,s.JN,0,1)
    for k in range(4): np.add.at(s.W,(np.arange(len(s.P)),s.JN[:,k]),s.WE[:,k])
    s.W/=s.W.sum(1,keepdims=True)
  def jw(s,*k): return s.W[:,[i for i,n in enumerate(s.nom) if any(q in n for q in k)]].sum(1)
  def pose(s,an,u):
    T={}
    for i,n in enumerate(s.j['nodes']): T[i]=[np.array(n.get('translation',(0,0,0)),float),np.array(n.get('rotation',(0,0,0,1)),float),np.array(n.get('scale',(1,1,1)),float)]
    for no,pa,ti,v in s.an[an]:
      t=u*ti[-1];k=min(len(ti)-1,max(0,np.searchsorted(ti,t,'right')-1));m=min(k+1,len(ti)-1);f=0 if m==k else min(1,(t-ti[k])/(ti[m]-ti[k]));a,b=v[k],v[m]
      if pa=='rotation': b=b if a@b>=0 else -b;q=a+(b-a)*f;T[no][1]=q/np.linalg.norm(q)
      elif pa in('translation','scale'): T[no][0 if pa=='translation' else 2]=a+(b-a)*f
    G={}
    def g(i):
      if i in G: return G[i]
      t,(x,y,z,w),e=T[i];R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])*e;M=np.eye(4);M[:3,:3]=R;M[:3,3]=t;G[i]=g(s.pai[i])@M if i in s.pai else M;return G[i]
    return np.stack([g(i)@s.IB[k] for k,i in enumerate(s.js)])
  def anima(s,P,L): # L: [(nome,clipe,quadros)]
    Q=[];cl={};h=np.c_[P,np.ones(len(P))]
    for n,an,k in L: cl[n]=[len(Q),k];Q+=[np.einsum('vj,jab,vb->va',s.W,s.pose(an,i/k)[:,:3],h) for i in range(k)]
    return np.array(Q),cl
  def reduz(s,n):
    json.dump([dict(F=s.F.ravel().tolist(),P=np.round(s.P,5).ravel().tolist(),U=np.round(s.U,5).ravel().tolist(),N=np.round(normais(s.P,s.F),3).ravel().tolist(),n=n*3)],open('/tmp/bs.json','w'));subprocess.check_call(['node',os.environ['SIMP'],'/tmp/bs.json']);s.F=np.array(json.load(open('/tmp/bs.json.out'))[0]).reshape(-1,3);u,i=np.unique(s.F,return_inverse=True);s.F=i.reshape(-1,3);s.P,s.U,s.W=s.P[u],s.U[u],s.W[u]
def normais(P,F): # emenda as costuras: vértice repetido no mesmo lugar tem a mesma normal
  a=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]]);_,k=np.unique(np.round(P,5),axis=0,return_inverse=True);k=k.ravel();n=np.zeros((k.max()+1,3))
  for q in range(3): np.add.at(n,k[F[:,q]],a)
  n/=np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None];return n[k]
def mapa3d(P,U,F,n): # posição 3D de cada ponto da textura
  M=np.full((n,n,3),np.nan,'f4');T=U[F]*n;V=P[F]
  for t,v in zip(T,V):
    x0,y0=np.maximum(np.floor(t.min(0)).astype(int)-1,0);x1,y1=np.minimum(np.ceil(t.max(0)).astype(int)+1,n-1);X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(t[1,1]-t[2,1])*(t[0,0]-t[2,0])+(t[2,0]-t[1,0])*(t[0,1]-t[2,1])
    if abs(d)<1e-9: continue
    a=((t[1,1]-t[2,1])*(X-t[2,0])+(t[2,0]-t[1,0])*(Y-t[2,1]))/d;b=((t[2,1]-t[0,1])*(X-t[2,0])+(t[0,0]-t[2,0])*(Y-t[2,1]))/d;c=1-a-b;m=(a>-.15)&(b>-.15)&(c>-.15);M[y0:y1+1,x0:x1+1][m]=(a[...,None]*v[0]+b[...,None]*v[1]+c[...,None]*v[2])[m]
  return M
AT=np.full((LADO,LADO,3),90,np.uint8);SAI={}
def grava(n,Q,F,U,cl,cel): # cel: x,y,lado no atlas
  if (normais(Q[0],F)*(Q[0]-Q[0].mean(0))).sum()<0: F=F[:,::-1]
  Q=Q.copy();Q[...,0]*=-1;Q[...,2]*=-1 # no jogo a frente é -z
  e=float(np.abs(Q).max());nf,nv=Q.shape[:2];N=np.stack([normais(q,F) for q in Q]);U=(np.clip(U,0,1)*cel[2]+cel[:2])/LADO
  b=np.round(Q/e*32767).astype('<i2').tobytes()+np.round(N*127).astype('i1').tobytes()+F.astype('<u2').tobytes()+np.round(U*65535).astype('<u2').tobytes();SAI[n]=dict(nv=nv,nf=nf,ni=int(F.size),esc=e,cl=cl,b=base64.b64encode(zlib.compress(b,9)).decode());print(n,nv,F.size//3,'quadros',nf,len(SAI[n]['b'])//1024,'KB',np.round(np.ptp(Q[0],0),2))
def poe(im,x,y,l): AT[y:y+l,x:x+l]=np.asarray(im.resize((l,l),Image.LANCZOS))
def pelagem(T,M,tipo,nariz,olho):
  a=np.asarray(T,float)/255;L=a.mean(2);S=np.ptp(a,2);tan=np.clip((S-.10)/.10,0,1);br=np.clip((L-.34)/.14,0,1)*(1-tan);pr=np.clip(1-tan-br,0,1);d=np.nan_to_num(M,nan=9.);x,y,z=d[...,0],d[...,1],d[...,2];rn=np.sqrt(((d-nariz)**2).sum(2));ro=np.minimum(np.sqrt(((np.abs(d)*(1,1,1)-np.abs(olho))**2).sum(2)),9)
  tx=lambda m,ref,c:(np.clip(L/ref,.35,1.9)**.75)[...,None]*np.array(c);cb=np.clip((z-(nariz[2]-.20))/.05,0,1)
  if tipo=='caramelo': o=pr[...,None]*tx(pr,.14,(.60,.36,.17))+tan[...,None]*tx(tan,.33,(.66,.43,.23))+br[...,None]*tx(br,.62,(.80,.67,.48));fo=np.clip((.085-rn)/.05,0,1)[...,None]*.6;o=o*(1-fo)+o*np.array((.42,.34,.30))*fo
  else:
    fo=np.clip((.105-rn)/.03,0,1)*(np.abs(x)>.012+.0*x)*(y<nariz[1]+.028);b2=br*np.where(cb>.3,fo,1)
    o=(pr+br-b2)[...,None]*tx(pr,.16,(.050,.044,.042))*np.where(L[...,None]>.4,.35,1)+tan[...,None]*tx(tan,.33,(.40,.20,.075))*np.where((cb>.3)&(fo<.5),.8,1)[...,None]+b2[...,None]*tx(br,.62,(.40,.20,.08))
  k=np.clip((.024-rn)/.006,0,1)[...,None];o=o*(1-k)+np.array((.035,.030,.030))*(.7+L[...,None])*k;return Image.fromarray(np.uint8(np.clip(o,0,1)*255))
# ---- cachorros ----
def cao(n,alt,cel,larg,rabo,textura):
  B=Bicho('farm-dog');P=B.P.copy();hd=B.jw('Head');q=B.P[hd>.8]
  # componentes pequenas dentro da cabeça são os olhos
  _,k=np.unique(np.round(B.P,5),axis=0,return_inverse=True);k=k.ravel();pai=list(range(k.max()+1))
  def r(i):
    while pai[i]!=i: pai[i]=pai[pai[i]];i=pai[i]
    return i
  for f in B.F: a,b,c=(r(k[v]) for v in f);pai[b]=a;pai[r(c)]=a
  R=np.array([r(v) for v in k]);ol=[];fr=1 if q[:,2].mean()>B.P[:,2].mean() else -1
  for c in np.unique(R):
    m=R==c;v=B.P[m]
    if hd[m].mean()>.8 and np.ptp(v,0).max()<.05: ol.append((v.mean(0),m))
  nz=q[np.argmax(q[:,2]*fr)];ol_=[o for o in ol if abs(o[0][0])>.01];olho=ol_[0][0] if ol_ else np.array((9,9,9));print(n,'frente',fr,'nariz',np.round(nz,3),'olhos',[np.round(o[0],3).tolist() for o in ol])
  T=Image.open(f'{A}/farm-dog/farm-dog-tricolor.png').convert('RGB').resize((1024,1024),Image.LANCZOS);M=mapa3d(B.P,B.U,B.F,1024);I=pelagem(T,M,textura,nz,olho)
  I=np.asarray(I,float)/255;I=I.copy();D=np.nan_to_num(M,nan=9.) # olhos: íris escura, contorno preto e brilho
  for sx in(-1,1):
    m=(D[...,0]*sx>.015)&(D[...,0]*sx<.09);oy,oz=nz[1]+.050,nz[2]-.128;ry=np.hypot((D[...,1]-oy)*1.15-(D[...,2]-oz)*.35,D[...,2]-oz);u=np.where(m,ry,9)
    for r_,c in((.0165,(.05,.035,.03)),(.0115,(.20,.10,.045) if textura=='caramelo' else (.13,.07,.035)),(.0062,(.01,.01,.01))): k=np.clip((r_-u)/.0025,0,1)[...,None];I=I*(1-k)+np.array(c)*k
    k=np.where(m,np.clip((.0030-np.hypot(D[...,1]-oy-.0045,D[...,2]-oz-.0035))/.0012,0,1),0)[...,None];I=I*(1-k)+.95*k
    if textura=='rott': k=np.where(m,np.clip((.013-np.hypot(D[...,1]-oy-.034,D[...,2]-oz-.006))/.005,0,1),0)[...,None];I=I*(1-k)+np.array((.42,.21,.08))*k
  I=Image.fromarray(np.uint8(np.clip(I,0,1)*255))
  poe(I,*cel);pn=B.jw('Leg','FF','IK','Shoulder');rb=B.jw('Tail');P[:,0]*=1+(larg-1)*np.clip(1-pn*.5,0,1)
  if larg<1: tr=B.jw('Body','Back','Torso')*(1-pn);y1=np.percentile(P[tr>.7,1],96);P[:,1]=np.where(tr>0,P[:,1]+(y1-P[:,1])*.10*tr,P[:,1])
  if larg>1.05: P[:,1:]+=0;c=q.mean(0);P=np.where(hd[:,None]>0,P+(P-c)*.10*hd[:,None],P)
  t0=B.P[rb>.5];raiz=t0[np.argmax(t0[:,2]*fr)];
  if rabo<1: P=P+(raiz-P)*((1-rabo)*rb)[:,None]
  elif True: d=np.abs(P[:,0]);P[:,0]*=1-.45*rb
  B.P=P;Q,cl=B.anima(P,[('olha','Idle',10),('anda','Walk',10),('corre','Gallop',12)]);
  y0=Q[10][:,1].min();om=np.percentile(Q[0][(B.jw('Torso','Back')>.6)&(pn<.2),1],97)-y0;Q[...,1]-=y0;Q*=alt/om;Q[...,2]-=Q[10][:,2].mean()
  if fr<0: Q[...,0]*=-1;Q[...,2]*=-1
  grava(n,Q,B.F,B.U,cl,cel)
cao('caramelo',.54,(0,0,1024),.84,1,'caramelo');cao('rott',.66,(1024,0,1024),1.16,.22,'rott')
# ---- aves ----
def ave(n,src,alt,clipes,cels,tris,asa=None,cor=None):
  B=Bicho(src);B.reduz(tris)
  for arq,(x,y,l),f in cels:
    T=Image.open(f'{A}/{src}/{src}-{arq}.png').convert('RGB')
    if f: T=Image.fromarray(np.uint8(np.clip(f(np.asarray(T,float)/255),0,1)*255))
    poe(T,x,y,l)
  Q,cl=B.anima(B.P,clipes);fr=1 if B.P[B.jw('Head')>.8][:,2].mean()>B.P[:,2].mean() else -1;y0=Q[0][:,1].min();e=alt/np.ptp(Q[0][:,1]);Q[...,1]-=y0;Q*=e
  if fr<0: Q[...,0]*=-1;Q[...,2]*=-1
  Q[...,2]-=Q[0][:,2].mean();F,U=B.F,B.U
  if asa: # asas abertas: 5x3 pontos de cada lado, com pena da própria asa do bicho; fechadas somem dentro do corpo
    env,amp,ny,(u0,v0,u1,v1)=asa;co=Q[0].mean(0);nv=len(U);W=[];uv=[];G=[];ns,nc=6,4;corda=env*.36;H=float(np.ptp(Q[0][:,1]))
    for s in(-1,1):
      b=nv+len(uv)
      for i in range(ns):
        for k in range(nc): uv.append((u0+(u1-u0)*k/(nc-1),v0+(v1-v0)*i/(ns-1)))
      for i in range(ns-1):
        for k in range(nc-1): a=b+i*nc+k;G+=[(a,a+1,a+nc+1),(a,a+nc+1,a+nc)]
    def asas(t):
      o=[]
      for s in(-1,1):
        for i in range(ns):
          f=i/(ns-1);a=(ny+amp*math.sin(t-f*1.1))*(1+.0*f);x=s*(.02+env*.5*f*math.cos(a*.6));y=env*.5*f*math.sin(a);larg=corda*(1-.55*f**2.2)
          for k in range(nc): g=k/(nc-1);o.append((x+s*f*g*0,co[1]+H*.10+y-.02*env*g*(1-g)*4*-1*.6,co[2]+corda*.42-larg*g-.10*env*f*f))
      return np.array(o)
    P0=[np.concatenate([q,np.tile(co,(2*ns*nc,1))]) for q in Q];pe=B.jw('Leg','Foot');V=[]
    for i in range(8):
      q=Q[0].copy();d=pe[:,None];q=q*(1-d)+(np.c_[q[:,0],co[1]-H*.12+(q[:,1]-q[:,1].min())*.15,co[2]-H*.35-(co[1]-q[:,1])*.5])*d;V.append(np.concatenate([q,asas(i/8*6.2832)]))
    cl['voa']=[len(P0),8];Q=np.array(P0+V);F=np.concatenate([F,np.array(G)]);U=np.concatenate([U,np.array(uv)])
  grava(n,Q,F,U,cl,cels[0][1])
ave('galinha','chicken',.42,[('anda','Walk',8),('cisca','Eating',16)],[('red-brown',(0,1024,512),None),('white',(512,1024,512),None),('black',(1024,1024,512),None)],2600)
ave('pombo','crow',.27,[('cisca','Eating',12)],[('hooded',(1536,1024,512),lambda a:a**.8*np.array((.92,.98,1.12))*1.15)],1500,(.62,.85,.15,(.22,.55,.38,.78)))
ave('urubu','crow',.60,[('cisca','Eating',2)],[('black',(0,1536,512),lambda a:a*1.1)],1500,(1.75,.07,.22,(.22,.55,.38,.78)))
Image.fromarray(AT).save(J+'/tex/bichos.webp',quality=86,method=6);json.dump(SAI,open(J+'/dados/bichos.json','w'),separators=(',',':'));print(os.path.getsize(J+'/dados/bichos.json')//1024,'KB',os.path.getsize(J+'/tex/bichos.webp')//1024)
