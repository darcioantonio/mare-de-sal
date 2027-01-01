# Corpo dos bandidos: malha livre do MakeHuman (CC0) vestida e presa ao esqueleto do jogo.
import json,zlib,base64,sys,math,os
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
MH=sys.argv[1];TIPO=os.environ.get('TIPO','b') # b: bandido, h: morador, m: moradora
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../jogo')
V=[];VT=[];G={};g=None
for l in open(MH+'/3dobjs/base.obj'):
  p=l.split()
  if not p: continue
  if p[0]=='v': V.append([float(x) for x in p[1:4]])
  elif p[0]=='vt': VT.append([float(x) for x in p[1:3]])
  elif p[0]=='g': g=p[1];G.setdefault(g,[])
  elif p[0]=='f': G[g].append([tuple(int(a or 0)-1 for a in x.split('/')[:2]) for x in p[1:]])
V=np.array(V);VT=np.array(VT)
def alvo(n,w):
  for l in open(f'{MH}/targets/macrodetails/{n}.target'):
    p=l.split()
    if len(p)==4 and p[0][0]!='#': V[int(p[0])]+=w*np.array([float(x) for x in p[1:]])
ALV=dict(b=(('african-male-young',.5),('caucasian-male-young',.5),('universal-male-young-averagemuscle-averageweight',.35),('universal-male-young-maxmuscle-minweight',.45),('universal-male-young-averagemuscle-minweight',.2),('proportions/male-young-averagemuscle-averageweight-idealproportions',.5)),
 h=(('african-male-young',.25),('caucasian-male-young',.25),('african-male-old',.25),('caucasian-male-old',.25),('universal-male-young-averagemuscle-averageweight',.35),('universal-male-young-averagemuscle-maxweight',.25),('universal-male-old-averagemuscle-averageweight',.4)),
 m=(('african-female-young',.4),('caucasian-female-young',.4),('african-female-old',.1),('caucasian-female-old',.1),('universal-female-young-averagemuscle-averageweight',.6),('universal-female-young-averagemuscle-maxweight',.2),('universal-female-old-averagemuscle-averageweight',.2)))[TIPO]
for n,w in ALV: alvo(n,w)
sk=json.load(open(MH+'/rigs/default.mhskel'));jt={k:V[v].mean(0) for k,v in sk['joints'].items()};PW=json.load(open(MH+'/rigs/default_weights.mhw'))['weights']
fl=lambda p:np.asarray(p)*np.array((-1,1,-1)) # vira para -z
V=fl(V);jt={k:fl(p) for k,p in jt.items()};h=lambda b:jt[sk['bones'][b]['head']]
cor=np.unique([v for f in G['body'] for v,_ in f]);y0=V[cor,1].min();alt=V[cor,1].max()-y0;S=1.80/alt;V=(V-(0,y0,0))*S;jt={k:(p-(0,y0,0))*S for k,p in jt.items()}
SO=json.load(open(J+'/dados/soldado.json'));JN=np.array(SO['juntas']);NOM=SO['ossos'];ix={n:i for i,n in enumerate(NOM)}
# ---- mapa de ossos ----
def mapa(b):
  l=b[-1] if b[-2:-1]=='.' else '';s={'L':'Left','R':'Right'}.get(l,'');n=b.split('.')[0]
  if n.startswith('finger'): return s+('Hand' if n.startswith('finger1') else 'Dedos')
  if n.startswith('metacarpal') or n=='wrist': return s+'Hand'
  if n.startswith('lowerarm'): return s+'ForeArm'
  if n.startswith('upperarm'): return s+'Arm'
  if n in('clavicle','shoulder01'): return s+'Shoulder'
  if n.startswith('upperleg'): return s+'UpLeg'
  if n.startswith('lowerleg'): return s+'Leg'
  if n=='foot': return s+'Foot'
  if n.startswith('toe'): return s+'ToeBase'
  if n.startswith('neck'): return 'Neck'
  return {'root':'Hips','pelvis':'Hips','spine05':'Hips','spine04':'Spine','spine03':'Spine1','spine02':'Spine2','spine01':'Spine2','breast':'Spine2'}.get(n,'Head')
nv0=len(V);PM=np.zeros((nv0,24))
# dobra os dedos no espaço do MakeHuman antes de prender
def rot(ax,a): ax=ax/np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(a)*K+(1-math.cos(a))*K@K
EIX={}
for l in 'LR':
  d=h('finger3-1.'+l)-h('wrist.'+l);d/=np.linalg.norm(d);t=h('finger2-1.'+l)-h('finger5-1.'+l);t-=d*(t@d);t/=np.linalg.norm(t);p=np.cross(d,t)*(1 if l=='L' else -1)
  # palma: lado para onde o polegar está
  if (h('finger1-3.'+l)-h('wrist.'+l))@p<0: p=-p
  EIX[l]=(d,t,p)
Vd=V.copy();acum={}
for l in 'LR':
  d,t,p=EIX[l]
  for f in range(1,6):
    M=np.eye(3);des=np.zeros(3)
    for s,a in zip((1,2,3),((.15,.35,.35) if f==1 else (.18,.85,.55))):
      b=f'finger{f}-{s}.{l}';c=h(b);ax=np.cross(d,p) if f>1 else np.cross(d,p)*.4+d*(.6 if l=='R' else -.6)*0+np.cross(d,p)*.6
      R1=rot(ax,a);c2=M@c+des;M2=R1@M;des=c2-M2@c;M=M2;acum[b]=(M.copy(),des.copy())
soma=np.zeros(nv0);W=np.zeros((nv0,3))
for b,l in PW.items():
  if b not in sk['bones']: continue
  i=ix[mapa(b)]
  for v,w in l:
    PM[v,i]+=w;soma[v]+=w;M,d=acum.get(b,(None,None));W[v]+=w*((M@V[v]+d) if M is not None else V[v])
V=np.where(soma[:,None]>0,W/np.maximum(soma,1e-9)[:,None],V);PM/=np.maximum(PM.sum(1),1e-9)[:,None]
# ---- encaixa cada osso na posição de origem do jogo ----
def al(a,b): a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);n=np.linalg.norm(c);return np.eye(3) if n<1e-6 else rot(c,math.atan2(n,a@b))
H={'Hips':h('upperleg01.L')*.5+h('upperleg01.R')*.5+(0,JN[0,1]-JN[16,1],0),'Spine':h('spine04'),'Spine1':h('spine03'),'Spine2':h('spine02'),'Neck':h('neck01'),'Head':h('head')}
for l,s in(('L','Left'),('R','Right')): H.update({s+'Shoulder':h('clavicle.'+l),s+'Arm':h('upperarm01.'+l),s+'ForeArm':h('lowerarm01.'+l),s+'Hand':h('wrist.'+l),s+'Dedos':h('finger3-1.'+l),s+'UpLeg':h('upperleg01.'+l),s+'Leg':h('lowerleg01.'+l),s+'Foot':h('foot.'+l),s+'ToeBase':h('toe3-1.'+l)})
LOC={'L':((-.509,-.821,-.259),(.215,.166,-.949),(.903,-.408,.133)),'R':((.568,-.793,-.222),(-.242,.089,-.934),(-.900,-.388,.196))}
T={}
def liga(b,R1,alvo_=None): T[b]=(R1,(JN[ix[b]] if alvo_ is None else alvo_)-R1@H[b])
# tronco: mantém a forma do corpo e só acompanha a coluna do jogo
dy=JN[ix['LeftUpLeg'],1]-H['LeftUpLeg'][1]
for b in('Hips','Spine','Spine1','Spine2','Neck','Head'):
  a=H[b]+(0,0,0);k={'Hips':0,'Spine':.15,'Spine1':.3,'Spine2':.45,'Neck':.8,'Head':1}[b];oy=dy*(1-k)+(JN[ix['Head'],1]-.02-H['Head'][1])*k;oz={'Hips':.0,'Spine':0,'Spine1':0,'Spine2':.005,'Neck':.01,'Head':.0}[b]+JN[ix['Neck'],2]*0;T[b]=(np.eye(3),np.array((0,oy,(JN[ix['Head'],2]-H['Head'][2])*k+(JN[0,2]-H['Hips'][2])*(1-k))))
om=JN[ix['LeftArm'],1]-(H['LeftArm'][1]+T['Spine2'][1][1]);print('ombro do jogo acima do corpo:',round(om,3),'cabeça',round(T['Head'][1][1],3),'peito',round(T['Spine2'][1][1],3))
for b,k in(('Spine',.25),('Spine1',.55),('Spine2',.85),('Neck',.75),('Head',.45)): T[b][1][1]+=om*k
for l,s in(('L','Left'),('R','Right')):
  liga(s+'Shoulder',np.eye(3),H[s+'Shoulder']+T['Spine2'][1]);e=al(H[s+'ForeArm']-H[s+'Arm'],JN[ix[s+'ForeArm']]-JN[ix[s+'Arm']])
  def est(a,b,ta,tb): # gira e estica no comprimento
    d0=b-a;d1=tb-ta;R1=al(d0,d1);u=d1/np.linalg.norm(d1);k=np.linalg.norm(d1)/np.linalg.norm(d0);return (np.eye(3)+(k-1)*np.outer(u,u))@R1
  liga(s+'Arm',est(H[s+'Arm'],H[s+'ForeArm'],JN[ix[s+'Arm']],JN[ix[s+'ForeArm']]));liga(s+'ForeArm',est(H[s+'ForeArm'],H[s+'Hand'],JN[ix[s+'ForeArm']],JN[ix[s+'Hand']]))
  D=np.array(EIX[l]).T;L_=np.array(LOC[l]).T;U,_,Vt=np.linalg.svd(L_@D.T);R1=U@np.diag((1,1,np.linalg.det(U@Vt)))@Vt;liga(s+'Hand',R1);T[s+'Dedos']=T[s+'Hand']
  pe=np.array((JN[ix[s+'Foot'],0],H[s+'Foot'][1]+.018,JN[ix[s+'Foot'],2]));liga(s+'UpLeg',est(H[s+'UpLeg'],H[s+'Leg'],JN[ix[s+'UpLeg']],JN[ix[s+'Leg']]));liga(s+'Leg',est(H[s+'Leg'],H[s+'Foot'],JN[ix[s+'Leg']],pe));liga(s+'Foot',np.eye(3),pe);T[s+'ToeBase']=T[s+'Foot']
  print(l,'mão ajuste',np.round(np.diag(L_.T@R1@D),2),'pé',np.round(pe,3))
def prende(P,w): return sum(w[:,i:i+1]*(P@T[n][0].T+T[n][1]) for n,i in ix.items())
V=prende(V,PM)
# ---- peças ----
PC=[] # (pos, uv, tri, pesos, tipo, cor por vértice)
def normais(P,F):
  n=np.zeros_like(P);a=np.cross(P[F[:,1]]-P[F[:,0]],P[F[:,2]]-P[F[:,0]])
  for k in range(3): np.add.at(n,F[:,k],a)
  return n/np.maximum(np.linalg.norm(n,axis=1),1e-12)[:,None]
def tri(fs): return [(f[0],f[i],f[i+1]) for f in fs for i in range(1,len(f)-1)]
corpo=tri(G['body']);TC=np.array([[a[0] for a in t] for t in corpo]);NV=normais(V,TC)
CIN,BAI=1.005,(.72 if TIPO=='m' else .60) # cintura e barra da bermuda
r=lambda p:np.array(p)
cy=V[TC].mean(1);coxa=np.abs(cy[:,0])<.27;esc=(cy[:,1]<CIN-.05)&(cy[:,1]>BAI+.05)&coxa;
if TIPO!='b': # camiseta: some com a pele que ela cobre
  PC_=PM[TC].mean(1);cab_=PC_[:,5]+PC_[:,4];bra=PC_[:,[ix['LeftForeArm'],ix['RightForeArm'],ix['LeftHand'],ix['RightHand'],ix['LeftDedos'],ix['RightDedos']]].sum(1);cot=np.where(cy[:,0]<0,1,1)*0
  LA=[(JN[ix[s_+'Arm']],JN[ix[s_+'ForeArm']]) for s_ in('Left','Right')];ub=np.zeros(len(cy))
  for a_,b_ in LA: d_=b_-a_;m_=PC_[:,[ix['LeftArm'],ix['RightArm']]].sum(1)>.5;u_=((cy-a_)@d_)/(d_@d_);ub=np.where(m_&(np.linalg.norm(cy-a_-np.clip(u_,0,1)[:,None]*d_,axis=1)<.12),np.maximum(ub,u_),ub)
  esc|=(cy[:,1]>CIN-.08)&(cab_<.35)&(bra<.3)&(ub<.44)&(cy[:,1]<JN[ix['Neck'],1]-.015)
corpo=[t for t,e in zip(corpo,esc) if not e]
UVB=lambda uv:np.stack([uv[:,0],(1-uv[:,1])*.80],1)
def separa(ts):
  m={};P=[];U=[];F=[]
  for t in ts:
    q=[]
    for a in t:
      if a not in m: m[a]=len(P);P.append(a[0]);U.append(a[1])
      q.append(m[a])
    F.append(q)
  return np.array(P),np.array(U),np.array(F)
iv,iu,F=separa(corpo);PC.append(dict(P=V[iv],N=NV[iv],U=UVB(VT[iu]),F=F,W=PM[iv],t=0,n='corpo'))
# olhos (atrás do óculos)
for n in('helper-l-eye','helper-r-eye'): iv2,iu2,F2=separa(tri(G[n]));w=np.zeros((len(iv2),24));w[:,5]=1;P=V[iv2];PC.append(dict(P=P,N=normais(P,F2),U=np.tile((.06,.955),(len(P),1)),F=F2,W=w,t=.25,n='olho'))
# bermuda: malha justa do MakeHuman, afastada e alargada para baixo
ti=tri(G['helper-tights']);ti=[t for t in ti if (V[[a[0] for a in t],1].max()<CIN+.055) and (V[[a[0] for a in t],1].min()>BAI-.06) and abs(V[[a[0] for a in t],0]).max()<.30]
iv3,_,F3=separa([[ (a[0],0) for a in t] for t in ti]);P=V[iv3];N=normais(P,F3);P[:,1]=np.clip(P[:,1],BAI,CIN);k=np.clip((CIN-P[:,1])/(CIN-BAI),0,1);dobra=.006*np.sin(P[:,1]*70+np.arctan2(P[:,2],P[:,0])*3)*k
P=P+N*(.014+.030*k**1.3+dobra)[:,None]*np.where(np.abs(P[:,0:1])<.03,.6,1);P[:,1]=np.where(k>.985,BAI,np.where(k<.01,CIN,P[:,1]));u=np.arctan2(P[:,2],np.abs(P[:,0])-.1)/6.2832+.5
PC.append(dict(P=P,N=normais(P,F3),U=np.stack([.30+.38*u,.99-.17*np.clip((P[:,1]-BAI)/(CIN-BAI),0,1)],1),F=F3,W=PM[iv3],t=1,n='bermuda'))
cab=np.unique(iv);cb=V[cab][(V[cab,1]>1.60)&(PM[cab,5]>.6)];topo=cb[:,1].max();ol=(prende(jt['joint-l-eye'][None] if 'joint-l-eye' in jt else h('eye.L')[None],np.eye(24)[5:6])[0]);od=prende(h('eye.R')[None],np.eye(24)[5:6])[0]
if TIPO!='b':
  def subd(q,VV,WW): # parte cada triângulo em quatro, para a barra da roupa sair lisa
    M={};VV=list(VV);WW=list(WW)
    def md(a,b):
      k=(min(a,b),max(a,b))
      if k not in M: M[k]=len(VV);VV.append((VV[a]+VV[b])/2);WW.append((WW[a]+WW[b])/2)
      return M[k]
    o=[]
    for a,b,c in q: x,y_,z=md(a,b),md(b,c),md(c,a);o+=[(a,x,z),(x,b,y_),(z,y_,c),(x,y_,z)]
    return np.array(o),np.array(VV),np.array(WW)
  def barra(P,F,n=6): # alisa só a beirada
    e={}
    for a,b,c in F:
      for u,v in((a,b),(b,c),(c,a)): k=(min(u,v),max(u,v));e[k]=e.get(k,0)+1
    viz={}
    for (u,v),q in e.items():
      if q==1: viz.setdefault(u,[]).append(v);viz.setdefault(v,[]).append(u)
    P=P.copy();I=[i for i,v in viz.items() if len(v)==2];a=np.array([viz[i][0] for i in I]);b=np.array([viz[i][1] for i in I]);I=np.array(I)
    for _ in range(n): P[I]=P[I]*.4+(P[a]+P[b])*.3
    return P
  q3=np.array([[a[0] for a in t] for t in tri(G['helper-tights'])]);q3=q3[(V[q3][:,:,1].min(1)>.86)&(V[q3][:,:,1].max(1)<1.62)];V_,PM_=V,PM
  for _ in range(2): q3,V_,PM_=subd(q3,V_,PM_)
  ct=V_[q3].mean(1);pt_=PM_[q3].mean(1);ts=[[(a,0) for a in t] for t in q3]
  bra=pt_[:,[ix['LeftForeArm'],ix['RightForeArm'],ix['LeftHand'],ix['RightHand']]].sum(1);ub=np.zeros(len(ct));m_=pt_[:,[ix['LeftArm'],ix['RightArm']]].sum(1)>.5
  for a_,b_ in LA: d_=b_-a_;u_=((ct-a_)@d_)/(d_@d_);ub=np.where(m_&(np.linalg.norm(ct-a_-np.clip(u_,0,1)[:,None]*d_,axis=1)<.14),np.maximum(ub,u_),ub)
  yn=JN[ix['Neck'],1];k=(ct[:,1]>.905)&(bra<.4)&(ub<.52)&(pt_[:,5]<.3)&(ct[:,1]<yn+.012-.30*np.maximum(0,-ct[:,2]-.02));iv4,_,F4=separa([[(a[0],0) for a in t] for t,e in zip(ts,k) if e]);P=barra(V_[iv4],F4,8);N=normais(P,F4);ci=np.clip((1.16-P[:,1])/.22,0,1);P=P+N*((.012+.020*ci+.004*np.sin(P[:,1]*46+P[:,0]*30)*(P[:,1]<1.35))*np.where(np.abs(P[:,0])<.13,np.clip((yn+.03-P[:,1])/.07,.35,1),1))[:,None];u=np.arctan2(P[:,0],-P[:,2])/6.2832+.5
  PC.append(dict(P=P,N=normais(P,F4),U=np.stack([.01+.26*u,.920-.095*np.clip((P[:,1]-.9)/.6,0,1)],1),F=F4,W=PM_[iv4],t=.43,n='camisa'))
  for n_ in('helper-l-eye','helper-r-eye'): # íris e pupila
    v=V[np.unique([a[0] for t in tri(G[n_]) for a in t])];c_=(v.min(0)+v.max(0))/2;zf=v[:,2].min()
    for r_,uvx,dz in((.0062,.17,.0006),(.0030,.03,.0011)):
      an=np.linspace(0,6.2832,13)[:-1];P=np.concatenate([[[c_[0],c_[1],zf-dz]],np.c_[c_[0]+np.cos(an)*r_,c_[1]+np.sin(an)*r_,np.full(12,zf-dz+r_**2*40)]]);F_=np.array([(0,1+i,1+(i+1)%12) for i in range(12)]);w=np.zeros((13,24));w[:,5]=1;PC.append(dict(P=P,N=normais(P,F_),U=np.tile((uvx,.955),(13,1)),F=F_,W=w,t=.25,n='iris'))
  if TIPO=='m':
    hq=np.array([[a[0] for a in t] for t in tri(G['helper-hair'])])
    for _ in range(1): hq,V_,PM_=subd(hq,V,PM)
    hc=V_[hq].mean(1);yo=(od[1]+ol[1])/2 if 'ol' in globals() else 1.66;ro=hc[:,2]<-.012;kh=~(ro&(np.abs(hc[:,0])<.062+.35*np.maximum(0,hc[:,2]+.055))&(hc[:,1]<yo+.050+.6*np.abs(hc[:,0])*0))&~((hc[:,2]<.0)&(hc[:,1]<yo-.12))&(hc[:,1]>1.34)&(PM_[hq].mean(1)[:,[ix['LeftArm'],ix['RightArm']]].sum(1)<.3)
    ivh,_,Fh=separa([[(a,0) for a in t] for t in hq[kh]]);P=barra(V_[ivh],Fh,5);N=normais(P,Fh);c0=np.array((0,1.62,0));a_=np.arctan2(P[:,0],P[:,2]);P=P+N*(.004*np.sin(a_*26)+.003*np.sin(a_*61+P[:,1]*20))[:,None]
    PC.append(dict(P=np.concatenate([P,P]),N=np.concatenate([N,-N]),U=np.tile(np.stack([.850+.145*((a_/6.2832+.5)*3%1),.985-.155*np.clip((P[:,1]-P[:,1].min())/np.ptp(P[:,1]),0,1)],1),(2,1)),F=np.concatenate([Fh,Fh[:,::-1]+len(P)]),W=np.tile(PM_[ivh],(2,1)),t=.34,n='cabelo'))
# boné
cz=(cb[:,2].min()+cb[:,2].max())/2;testa=ol[1]+.045;alto_=cb[cb[:,1]>testa];rx=np.abs(alto_[:,0]).max()+.007;rz=(alto_[:,2].max()-alto_[:,2].min())/2+.008;cz=(alto_[:,2].max()+alto_[:,2].min())/2
print('topo',round(topo,3),'olho',np.round(ol,3),'cabeça',round(rx,3),round(rz,3),round(cz,3))
def grade(nu,nv,f,fecha=False):
  P=[f(i/nu,j/nv) for j in range(nv+1) for i in range(nu+1)];Q=[];
  for j in range(nv):
    for i in range(nu): a=j*(nu+1)+i;Q+=[(a,a+1,a+nu+2),(a,a+nu+2,a+nu+1)]
  return np.array(P,float),np.array(Q)
def peca(P,F,osso,t,uv,n,duplo=False,vira=False):
  if vira: F=F[:,::-1]
  if duplo: k=len(P);P=np.concatenate([P,P]);F=np.concatenate([F,F[:,::-1]+k]);uv=np.concatenate([uv,uv]) if np.ndim(uv)>1 else uv
  w=np.zeros((len(P),24))
  if isinstance(osso,int): w[:,osso]=1
  else: w=osso(P)
  PC.append(dict(P=P,N=normais(P,F),U=uv if np.ndim(uv)>1 else np.tile(uv,(len(P),1)),F=F,W=w,t=t,n=n))
hy=topo+.012-testa
def copa(u,v): a=u*2*math.pi;e=v*math.pi/2;r_=math.cos(e)**.82;b=testa-.012*math.cos(a)*0;return(math.sin(a)*rx*r_*1.02,b+hy*math.sin(e)**.9,cz-math.cos(a)*rz*r_*1.02)
P,F_=grade(28,9,copa)
if TIPO=='b': peca(P,F_,5,.5,np.stack([.70+.13*np.tile(np.linspace(0,1,29),10),.83+.15*np.repeat(np.linspace(1,0,10),29)],1),'boné',True)
def aba(u,v): a=(u-.5)*2.3;x=math.sin(a)*rx*(1.03+.02*v);z=cz-math.cos(a)*rz*1.02-v*.088*(1-(abs(u-.5)*2)**2.6);return(x,testa+.004-.006*v-.018*(abs(u-.5)*2)**2,z)
P,F_=grade(16,3,aba);P2=np.concatenate([P,P-(0,.005,0)]);k=len(P);borda=[];
for i in range(16): a=3*17+i;borda+=[(a,a+1,a+k+1),(a,a+k+1,a+k)]
FF=np.concatenate([F_,F_[:,::-1]+k,np.array(borda)]);TIPO=='b' and peca(P2,FF,5,.5,(.76,.93),'aba')
# óculos escuros
zl=min(ol[2],od[2])
for s,o in((-1,ol),(1,od)) if TIPO=='b' else ():
  xc=o[0]
  def lente(u,v,xc=xc,s=s): a=(u-.5)*2;b=(v-.5)*2;m=(1-abs(a)**3*.25);return(xc+a*.028*(1-.10*max(0,-b)),o[1]-.004+b*.019*m,zl-.030+.020*((xc+a*.028)/.062)**2*1.0)
  P,F_=grade(8,5,lente);peca(P,F_,5,.25,(.03,.955),'lente',True)
  def haste(u,v,s=s): x=s*(.064+(rx+.004-.064)*min(1,u*1.6));return(x,o[1]+.006+(v-.5)*.007-.004*u,zl-.012+(cz+.02-(zl-.012))*u)
  P,F_=grade(5,1,haste);peca(P,F_,5,.25,(.09,.955),'haste',True)
P,F_=grade(4,1,lambda u,v:((u-.5)*.022,ol[1]+.004+(v-.5)*.006+.003*math.sin(u*3.14),zl-.031));TIPO=='b' and peca(P,F_,5,.25,(.09,.955),'ponte',True)
# chinelo: sola do contorno do pé e tiras
for s,l in(('Left','L'),('Right','R')):
  fi,ti_=ix[s+'Foot'],ix[s+'ToeBase'];pv=np.unique(iv);q=V[pv][(PM[pv,fi]+PM[pv,ti_])>.6];b=q[q[:,1]<.075];z0,z1=b[:,2].min(),b[:,2].max();K=16;esq=[];dir_=[]
  for z in np.linspace(z0,z1,K):
    m=b[np.abs(b[:,2]-z)<(z1-z0)/K*1.1];esq.append((m[:,0].min()-.007,z));dir_.append((m[:,0].max()+.007,z))
  C=[(esq[0][0]*.35+dir_[0][0]*.65,z0-.012)]+dir_+[((esq[-1][0]+dir_[-1][0])/2,z1+.012)]+esq[::-1];C=np.array(C);C[:,0]=np.convolve(np.r_[C[-1:,0],C[:,0],C[:1,0]],(.25,.5,.25),'valid');n=len(C);y=.021
  P=np.concatenate([np.c_[C[:,0],np.full(n,y),C[:,1]],np.c_[C[:,0],np.full(n,.001),C[:,1]],[[C[:,0].mean(),y,C[:,1].mean()]],[[C[:,0].mean(),.001,C[:,1].mean()]]]);FF=[]
  for i in range(n): j=(i+1)%n;FF+=[(i,j,2*n),(j+n,i+n,2*n+1),(i,i+n,j+n),(i,j+n,j)]
  FF=np.array(FF);
  if np.cross(P[FF[0,1]]-P[FF[0,0]],P[FF[0,2]]-P[FF[0,0]])[1]<0: FF=FF[:,::-1]
  def pp(P,fi=fi,ti_=ti_,zt=z0+.075): w=np.zeros((len(P),24));k=np.clip((zt-P[:,2])/.03+.5,0,1);w[:,ti_]=k;w[:,fi]=1-k;return w
  peca(P,FF,pp,.62,(.13,.955),'sola');xm=(esq[4][0]+dir_[4][0])/2;med=1 if l=='L' else -1;x0=xm+med*.022;zp=z0+.045
  def topoPe(x,z): m=q[(np.abs(q[:,0]-x)<.012)&(np.abs(q[:,2]-z)<.012)];return (m[:,1].max() if len(m) else y)+.004
  for lado in(-1,1):
    L=[]
    for u in np.linspace(0,1,8): e=(dir_ if lado>0 else esq)[8];xe=e[0]-lado*.004;x=x0+(xe-x0)*u**1.1;z=zp+(e[1]-zp)*u;L.append((x,max(y,topoPe(x,z)*(1-u**5)+y*u**5) if u>.05 else topoPe(x,z),z))
    P=[];FF=[]
    for i,p in enumerate(L): P+=[(p[0],p[1],p[2]-.006),(p[0],p[1]+.002,p[2]+.007)]
    for i in range(len(L)-1): a=2*i;FF+=[(a,a+1,a+3),(a,a+3,a+2)]
    peca(np.array(P),np.array(FF),pp,.62,(.17,.955),'tira',True)
# corrente de ouro (só aparece no chefe)
pc=prende(np.array([h('neck01')]),np.eye(24)[4:5])[0];Pp=[];FF=[];n=40;m=6
def alto2(a): # contorno do pescoço/peito
  x=math.sin(a)*.088;z=-math.cos(a);fr=max(0,z*-1);yy=pc[1]-.005-.085*fr**1.5;zz=pc[2]-.02-math.cos(a)*(.075+.045*fr);c=V[pv0];m=c[(np.abs(c[:,0]-x)<.02)&(np.abs(c[:,1]-yy)<.02)];
  if len(m): zz=(m[:,2].min()-.006) if z<0 else (m[:,2].max()+.006)
  return np.array((x,yy,zz))
pv0=np.unique(iv);C=np.array([alto2(2*math.pi*i/n) for i in range(n)]);C=(np.roll(C,1,0)+C*2+np.roll(C,-1,0))/4
for i in range(n):
  t=C[(i+1)%n]-C[i-1];t/=np.linalg.norm(t);a=np.cross(t,(0,1,0));a/=np.linalg.norm(a);bb=np.cross(a,t);r_=.0052 if i%2 else .0038
  for j in range(m): Pp.append(C[i]+a*math.cos(j*2*math.pi/m)*r_+bb*math.sin(j*2*math.pi/m)*r_)
for i in range(n):
  for j in range(m): a,b=i*m+j,i*m+(j+1)%m;c,d=((i+1)%n)*m+j,((i+1)%n)*m+(j+1)%m;FF+=[(a,c,d),(a,d,b)]
FF=np.array(FF);Pp=np.array(Pp)
if (normais(Pp,FF)[0]@(Pp[0]-C[0]))<0: FF=FF[:,::-1]
TIPO=='b' and peca(Pp,FF,3,.82,(.21,.955),'corrente')
NOMEF={'b':'bandido','h':'morador','m':'moradora'}[TIPO]
# ---- detalhe em 3 níveis ----
def junta(alvos): # simplificador meshoptimizer (npm), chamado por SIMP
  import subprocess
  sa=[];ped=[]
  for p,a in zip(PC,alvos):
    if a is None: continue
    sa.append([p,p['F']])
    if a<len(p['F']): ped.append((len(sa)-1,dict(F=p['F'].ravel().tolist(),P=np.round(p['P'],5).ravel().tolist(),n=int(a)*3,e=.05 if p['n']!='corpo' else .08)))
  json.dump([q for _,q in ped],open('/tmp/simp.json','w'));subprocess.check_call(['node',os.environ['SIMP'],'/tmp/simp.json'])
  for (k,_),F in zip(ped,json.load(open('/tmp/simp.json.out'))): sa[k][1]=np.array(F).reshape(-1,3)
  return sa
of=[];t=0
for p in PC: of.append(t);t+=len(p['P'])
P=np.concatenate([p['P'] for p in PC]);N=np.concatenate([p['N'] for p in PC]);U=np.concatenate([p['U'] for p in PC]);Wt=np.concatenate([p['W'] for p in PC]);TI=np.concatenate([np.full(len(p['P']),p['t']) for p in PC])
def niv(f):
  L=[];nm=[p['n'] for p in PC];sa=junta([f(n,len(p['F'])) for n,p in zip(nm,PC)])
  for p,F in sa: L.append(F+of[next(i for i,q in enumerate(PC) if q is p)])
  return np.concatenate(L)
N0=niv(lambda n,k:{'corpo':10500 if TIPO=='b' else 6000,'bermuda':1100,'camisa':1800,'cabelo':2600}.get(n,k));N1=niv(lambda n,k:{'corpo':3000 if TIPO=='b' else 1700,'camisa':600,'cabelo':700,'iris':None,'bermuda':420,'boné':240,'corrente':None,'olho':None,'haste':None,'ponte':None,'sola':40,'tira':None,'lente':30}.get(n,k));N2=niv(lambda n,k:{'corpo':700 if TIPO=='b' else 420,'camisa':220,'cabelo':160,'bermuda':150,'boné':60,'aba':20,'lente':8}.get(n))
print('triângulos',len(N0),len(N1),len(N2),'vértices',len(P))
us=np.unique(np.concatenate([N0.ravel(),N1.ravel(),N2.ravel()]));rm=-np.ones(len(P),int);rm[us]=np.arange(len(us));P,N,U,Wt,TI=P[us],N[us],U[us],Wt[us],TI[us];LO=[rm[x] for x in(N0,N1,N2)];nv=len(P);assert nv<65536
o=np.argsort(-Wt,1)[:,:4];w=np.take_along_axis(Wt,o,1);w/=w.sum(1,keepdims=True);w=np.round(w*255);w[:,0]+=255-w.sum(1);e=float(np.abs(P).max())
b=np.round(P/e*32767).astype('<i2').tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()+np.concatenate([x.ravel() for x in LO]).astype('<u2').tobytes()+np.round(N*127).astype('i1').tobytes()+o.astype('u1').tobytes()+w.astype('u1').tobytes()+np.round(TI*200).astype('u1').tobytes()
json.dump(dict(nv=nv,esc=e,lods=[x.size for x in LO],malha=base64.b64encode(zlib.compress(b,9)).decode()),open(J+'/dados/'+NOMEF+'.json','w'),separators=(',',':'))
# ---- pintura da pele: cor por vértice, espalhada pela planificação ----
B=PC[0];Pv,Nv=B['P'],B['N'];cin=np.ones((len(Pv),3));bp=lambda c,r_,k:np.clip(1-np.linalg.norm((Pv-c),axis=1)/r_,0,1)**k
def mist(m,c): 
  global cin;cin=cin*(1-m[:,None])+np.array(c)*m[:,None]
peito=Pv[(Pv[:,1]>1.2)&(Pv[:,1]<1.45)]
occ=.80+.20*np.clip(Nv[:,1]*.5+.75,0,1);cin*=occ[:,None]
for s in(-1,1) if TIPO=='b' else (): # mamilos: ponto mais à frente do peitoral
  m=np.abs(Pv[:,0]-s*.100)<.012;c=Pv[m&(np.abs(Pv[:,1]-1.335)<.012)&(Nv[:,2]<-.3)]
  if len(c): mist((np.linalg.norm(Pv-c.mean(0),axis=1)<.0125).astype(float)*.75,(.50,.34,.30))
yb=ol[1];cabe=(PM[iv][:,5]>.6)
cabelo=cabe&((Pv[:,1]>testa-.004)|((Pv[:,2]>cz+.012)&(Pv[:,1]>yb-.058)));cabelo&=~((Pv[:,2]<cz-.02)&(Pv[:,1]<testa-.004));mist(cabelo*(.90 if TIPO!='m' else .97),(.10,.085,.08))
sob=cabe&(np.abs(Pv[:,1]-(yb+.021))<.0055)&(np.abs(np.abs(Pv[:,0])-.034)<.022)&(Nv[:,2]<-.2);mist(sob*.85,(.12,.10,.09))
barba=cabe&(Pv[:,1]<yb-.052)&(Pv[:,2]<cz+.03)&(Nv[:,1]<.75);mist((TIPO!='m')*barba*np.clip((yb-.050-Pv[:,1])/.02,0,1)*.42,(.24,.20,.19))
boca=cabe&(np.abs(Pv[:,1]-(yb-.074))<.0095)&(np.abs(Pv[:,0])<.026)&(Nv[:,2]<-.25);mist(boca*.75,(.62,.36,.34) if TIPO!='m' else (.72,.26,.26))
mist((PM[iv][:,[10,15]].sum(1)>.5)*np.clip(-Nv[:,1],0,1)*.15,(1,.8,.75))
umb=Pv[(np.abs(Pv[:,0])<.012)&(np.abs(Pv[:,1]-1.075)<.012)&(Nv[:,2]<-.2)]
if len(umb): mist(bp(umb.mean(0),.012,1)*.8,(.35,.24,.2))
mus=np.clip(-Nv[:,2],0,1)*np.exp(-(Pv[:,0]/.007)**2)*((Pv[:,1]>1.08)&(Pv[:,1]<1.40));mist(mus*.22,(.6,.45,.4)) # linha do meio
TX=1024;im=np.zeros((TX,TX,3));ok=np.zeros((TX,TX),bool);uv=B['U']*(TX,TX);FB=B['F']
for f in FB:
  a,bb,c=uv[f];x0,x1=int(max(0,min(a[0],bb[0],c[0])-1)),int(min(TX-1,max(a[0],bb[0],c[0])+1));y0_,y1_=int(max(0,min(a[1],bb[1],c[1])-1)),int(min(TX-1,max(a[1],bb[1],c[1])+1));gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0_,y1_+1)+.5);d=(bb[1]-c[1])*(a[0]-c[0])+(c[0]-bb[0])*(a[1]-c[1])
  if abs(d)<1e-9: continue
  l0=((bb[1]-c[1])*(gx-c[0])+(c[0]-bb[0])*(gy-c[1]))/d;l1=((c[1]-a[1])*(gx-c[0])+(a[0]-c[0])*(gy-c[1]))/d;l2=1-l0-l1;m=(l0>-.12)&(l1>-.12)&(l2>-.12);q=np.clip(np.stack([l0,l1,l2],-1),0,1);q/=q.sum(-1,keepdims=True);im[gy.astype(int)[m],gx.astype(int)[m]]=(q@cin[f])[m];ok[gy.astype(int)[m],gx.astype(int)[m]]=True
for _ in range(10): # borda
  for ax,s in((0,1),(0,-1),(1,1),(1,-1)): r2=np.roll(ok,s,ax);m=r2&~ok;im[m]=np.roll(im,s,ax)[m];ok|=m
rng=np.random.default_rng(1);ru=lambda s,a:(np.asarray(Image.fromarray((rng.random((TX//s,TX//s))*255).astype('u1')).resize((TX,TX),Image.BICUBIC))/255.-.5)*a
im=np.where(ok[...,None],im,.8)*(1+ru(1,.05)+ru(4,.06)+ru(24,.08))[...,None];im=im*np.array((.92,.68,.545))*1.02
def area(x0,y0_,x1,y1_,f): X,Y=np.meshgrid((np.arange(int(x0*TX),int(x1*TX))/TX-x0)/(x1-x0),(np.arange(int(y0_*TX),int(y1_*TX))/TX-y0_)/(y1_-y0_));im[int(y0_*TX):int(y0_*TX)+X.shape[0],int(x0*TX):int(x0*TX)+X.shape[1]]=f(X,Y)
im[int(.815*TX):]=.5
def berm(X,Y): g_=.62+.05*np.sin(X*900)*np.sin(Y*420);g_=np.where((Y<.10),.50,g_);g_=np.where((Y>.955)|(np.abs(Y-.115)<.008),.42,g_);g_=np.where((np.abs(X-.5)<.012)|(np.abs(X-.02)<.012),.45,g_);l=((X%.5>.20)&(X%.5<.225))|((X%.5>.245)&(X%.5<.27));g_=np.where(l&(Y>.10),.95,g_);return np.repeat(g_[...,None],3,2)
area(.295,.815,.69,1,berm)
def bon(X,Y): g_=.62+.04*np.sin(X*500)*np.sin(Y*500);g_=np.where(np.abs((X*6)%1-.5)<.02,.42,g_);g_=np.where(np.abs(X-.5)<.0,1,g_);return np.repeat(g_[...,None],3,2)
area(.695,.82,.84,.99,bon)
def cami(X,Y): g_=.66+.03*np.sin(X*700)*np.sin(Y*300)+.05*np.sin(X*40+np.sin(Y*7)*2)*(Y>.4);g_=np.where(Y<.03,.55,g_);return np.repeat(g_[...,None],3,2)
def cabe_(X,Y): g_=.62+.09*np.sin(X*70+np.sin(Y*9)*1.5)+.10*np.sin(X*210+Y*6);return np.repeat(np.clip(g_,0,1)[...,None],3,2)
if TIPO!='b': area(.0,.82,.285,.925,cami);area(.845,.82,.997,.992,cabe_)
for x,c in((.03,(.012,.012,.016)),(.06,(.72,.70,.68)),(.09,(.02,.02,.024)),(.13,(.55,.55,.55)),(.17,(.30,.30,.30)),(.21,(.86,.62,.20))): area(x-.018,.935,x+.018,.975,lambda X,Y,c=c:np.ones((*X.shape,3))*c)
g8=(np.clip(im,0,1)*255).astype('u1');Image.fromarray(g8).save(J+'/tex/'+NOMEF+'.webp',quality=90,method=6);Image.fromarray(g8).save('/tmp/b.png')
np.savez('/tmp/band.npz',P=P,N=N,F=LO[0],U=U,T=TI);print(os.path.getsize(J+'/dados/'+NOMEF+'.json')//1024,'KB')
