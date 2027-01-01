# Recheio dos becos (roda dentro do gera.py): sujeira, pichação, placas, fios, varais, motos, vendas, quintais, gente e bicho.
class Azulejo:
  L=20.
  def __init__(s): s.t={}
  def m(s,x,z):
    k=(int(x//s.L),int(z//s.L))
    if k not in s.t: cx,cz=(k[0]+.5)*s.L,(k[1]+.5)*s.L;s.t[k]=(casas.Malha(),cx,float(alt(cx,cz)),cz)
    return s.t[k]
  def quad(s,P,cam,uv,cor=(1,1,1),m=.92,dupla=False):
    M,x,y,z=s.m(P[0][0],P[0][2]);Q=[(p[0]-x,p[1]-y,p[2]-z) for p in P];M.quad(Q,cam,uv,0,cor,(m,)*4)
    if dupla: M.quad(Q[::-1],cam,uv[::-1],0,tuple(v*.8 for v in cor),(m*.8,)*4)
AZL=Azulejo();Cm=casas.C
uv37=lambda i,e=.004:[(i%4*.25+e,1-(i//4+1)*.125+e),(i%4*.25+.25-e,1-(i//4+1)*.125+e),(i%4*.25+.25-e,1-(i//4)*.125-e),(i%4*.25+e,1-(i//4)*.125-e)]
uv38=lambda i,e=.004:[(i%4*.25+e,1-(i//4+1)*.25+e),(i%4*.25+.25-e,1-(i//4+1)*.25+e),(i%4*.25+.25-e,1-(i//4)*.25-e),(i%4*.25+e,1-(i//4)*.25-e)]
nochao=lambda x,z,e=.03:float(alt(x,z))+e
def chao(i,x,z,lx,lz,yaw,n=3,cor=(1,1,1),e=.03):
  c,s=math.cos(yaw),math.sin(yaw);U=uv38(i);f=lambda a,b:(x+a*lx*c+b*lz*s,z-a*lx*s+b*lz*c)
  for a in range(n):
    for b in range(n):
      P=[f((a+u)/n-.5,-((b+v)/n-.5)) for u,v in((0,0),(1,0),(1,1),(0,1))];AZL.quad([(p[0],nochao(*p,e),p[1]) for p in P],38,[(U[0][0]+(U[2][0]-U[0][0])*(a+u)/n,U[0][1]+(U[2][1]-U[0][1])*(b+v)/n) for u,v in((0,0),(1,0),(1,1),(0,1))],cor)
livreP=lambda x,z:not am2(occ,[(x,z)])[0] and am2(pol,[(x,z)])[0]
# ---- paredes de fora: cada casa tem quatro ----
PAR=[]
for c in CASA:
  co,si=math.cos(c['yaw']),math.sin(c['yaw'])
  for l in 'FTDE':
    (ox,_,oz),(ux,_,uz),W=casas.ladoDe(l,2*c['hw'],2*c['hd']);g=lambda a,b:(a*co+b*si,-a*si+b*co);o=g(ox,oz);u=g(ux,uz);PAR.append(dict(c=c,l=l,o=(c['x']+o[0],c['z']+o[1]),u=u,n=(-u[1],u[0]),W=W))
def naParede(p,s,w,y,h,folha,U,cor=(1,1,1),e=.035,m=.95):
  A=(p['o'][0]+p['u'][0]*s+p['n'][0]*e,p['o'][1]+p['u'][1]*s+p['n'][1]*e);B=(A[0]+p['u'][0]*w,A[1]+p['u'][1]*w);AZL.quad([(A[0],y,A[1]),(B[0],y,B[1]),(B[0],y+h,B[1]),(A[0],y+h,A[1])],folha,U,cor,m)
npi=npl=0
for p in PAR:
  c=p['c'];l=p['l'];W=p['W'];F=c['y'];mid=(p['o'][0]+p['u'][0]*W/2+p['n'][0]*.7,p['o'][1]+p['u'][1]*W/2+p['n'][1]*.7)
  if not livreP(*mid): continue
  gm=float(alt(*mid));alto_=c['topo']-max(gm,F-6);beira=float(GEO[int(np.clip(pz(mid[1]),0,NH-1)),int(np.clip(px(mid[0]),0,NW-1))])<4
  # escorrido de mofo debaixo da laje e limo no pé
  if R.random()<.55 and alto_>2: w=R.uniform(.5,1)*W;naParede(p,R.uniform(0,W-w),w,c['topo']-1.9,1.75,38,uv38(R.choice([8,9])),e=.022)
  if R.random()<.30: w=min(W,R.uniform(1.2,2.6));y=max(gm,F-5)-.2;naParede(p,R.uniform(0,W-w),w,y,1.0,38,uv38(7),e=.024)
  ch=l in 'DE' or (l=='T' and not c['k'][6]) # parede sem porta nem janela embaixo
  y0=max(gm+.25,F-4)
  if ch and c['topo']-y0>1.6:
    if R.random()<.38: w=min(W-.2,R.uniform(1.0,2.0));naParede(p,R.uniform(.1,W-w-.05),w,y0+R.uniform(0,.8),w*.8,38,uv38(R.choice([10,11,10,12])),e=.026)
    if beira and R.random()<.62:
      i=R.choice([16,17,18,19,20,21,22,23,24,25,30 if W>3.6 else 17]);w=min(W-.3,R.uniform(1.5,2.7) if i!=30 else 3.4);naParede(p,R.uniform(.1,W-w-.05),w,y0+R.uniform(.0,.55),w*.5,37,uv37(i));npi+=1
    elif beira and R.random()<.45: w=min(W-.3,1.5);naParede(p,R.uniform(.1,W-w-.05),w,y0+.75,w*.5,37,uv37(27))
    if beira and R.random()<.25: naParede(p,R.uniform(.1,max(.11,W-1.3)),1.1,y0+.6,.55,37,uv37(28),e=.04)
  if l=='F' and not c['k'][8]:
    dx=c['hw']+c['k'][2]*(c['hw']-.93);s=dx+.85 if dx+1.2<W else dx-1.15
    if .05<s<W-.35: U=uv37(29);a=R.randrange(4);u=U[0][0]+.0055+a*.0605;v=U[2][1]-.006-.043;naParede(p,s,.30,F+1.62,.27,37,[(u,v),(u+.0505,v),(u+.0505,v+.043),(u,v+.043)],e=.045)
    if R.random()<.20 and c['k'][3]>1 and beira: w=min(W-.3,2.2);naParede(p,(W-w)/2,w,F+2.62,w*.36,37,uv37(R.choice([2,4,7,11,12,13])),e=.07);npl+=1
    elif R.random()<.14: naParede(p,min(max(.05,dx-.55),W-1.15),1.1,F+2.16,.42,37,uv37(R.choice([4,5,7,11])),e=.07);npl+=1
# ---- chão dos becos ----
nl=0
for b in BEC:
  s=R.uniform(.5,2)
  while s<b['d'][-1]-.4:
    x,z=em(b,s);tx,tz=tang(b,s);inc=abs(b['inc'][min(len(b['inc'])-1,int(s/.43))]) if b['inc'] else 0;o=R.uniform(-.8,.8)*max(.1,b['w']-.5);qx,qz=x-tz*o,z+tx*o
    if inc<.19 and z<ZR-8: r=R.random();i=0 if r<.24 else 1 if r<.34 else 2 if r<.46 else 3 if r<.70 else 4 if r<.76 else 5 if r<.86 else 6 if r<.96 else 13;e=R.uniform(1.2,2.3) if i!=13 else .7;chao(i,qx,qz,e,e,R.uniform(0,6.28) if i!=13 else math.atan2(tx,tz),2 if e<1 else 3,e=.028+.006*(i==6));nl+=1
    s+=R.uniform(1.0,2.4)
# ---- quintais: o que sobrou de chão ----
liv=(pol>0)&(occ==0)&(dn==0)&(CM==0)&(esp==0);dq=nd.distance_transform_edt(liv)*E;QUINT=[];ys=np.argwhere((dq>1.0)&(nd.maximum_filter(dq,9)==dq));R.shuffle(L_:=ys.tolist())
for y,x in L_:
  p=((x-OX)*E,(y-OY)*E)
  if p[1]>ZR-14 or any(math.dist(p,q[:2])<3.2 for q in QUINT): continue
  QUINT.append((*p,float(dq[y,x])))
dc=lambda n,x,z,yaw=None,y=None,c=None:poe(n,x,float(alt(x,z)) if y is None else y,z,R.uniform(0,6.28) if yaw is None else yaw,c or [1,1,1],[1,1,1])
def monte(x,z,r,n,yaw=0): # montanha de lixo: cada saco, caixa e lata é uma peça solta de verdade
  chao(R.choice([1,2]),x,z,r*2.6,r*2.6,R.uniform(0,6.28),3)
  for i in range(n):
    a=R.uniform(0,6.28);q=r*math.sqrt(R.random())*(.55 if i>n*.6 else 1);t=R.choice(['lixo']*6+['caixa2','caixa_papelao','galao','caixaplast']);ob(t,x+math.cos(a)*q,z+math.sin(a)*q,R.uniform(0,6.28),R.uniform(.75,1.25) if t=='lixo' else .9,None if i<=n*.6 else float(alt(x,z))+.33)
  for _ in range(n//2): a=R.uniform(0,6.28);q=r*R.uniform(.7,1.5);ob(R.choice(['lata','lata','garrafa']),x+math.cos(a)*q,z+math.sin(a)*q,R.uniform(0,6.28))
MOTOS=['moto_cg','moto_cg','moto_cg','moto_pulsar','moto_biz','moto_biz','moto_rx','moto_mobi']
for x,z,r in QUINT:
  chao(R.choice([1,2,3,15,5]),x,z,min(3.2,r*1.7),min(3.2,r*1.7),R.uniform(0,6.28),4);k=R.random()
  if k<.16: monte(x,z,min(1.7,r*.7),12 if r>1.9 else 7)
  elif k<.23: [ob('bloco',x+(i%3-1)*.44,z+(i//3%2)*.24,R.uniform(-.06,.06),1,float(alt(x,z))+.2*(i//6)) for i in range(16)]
  elif k<.29: dc('areia' if r>1.3 else 'brita',x,z)
  elif k<.36: dc('caixadagua',x,z)
  elif k<.42: dc('tanque',x,z)
  elif k<.46: dc('casinha',x,z)
  elif k<.70: [ob(R.choice(['pneu','lixeira0','lixeira1','caixaplast','caixa2','galao','barrilazul','caixote','gas','cimento','barrilferr','utilidade','lixo']),x+R.uniform(-.7,.7)*r,z+R.uniform(-.7,.7)*r,R.uniform(0,6.28)) for _ in range(R.choice([2,3,4]))]
# ---- encostado nas paredes do beco ----
def parDe(x,z,nx,nz,m=5.): # anda até achar parede de casa
  t=.3
  while t<m:
    i=int(am2(occ,[(x+nx*t,z+nz*t)])[0])
    if i: return t,i
    t+=.17
  return None
CIDX={}
for c in CASA: CIDX.setdefault(int(am2(occ,[(c['x'],c['z'])])[0]),c)
PT_=np.array(PORT);nmo=0;SENTA=[];nb=0
def longePorta(x,z,d=1.25): return np.hypot(*(PT_-(x,z)).T).min()>d
for b in BEC:
  s=R.uniform(1,3)
  while s<b['d'][-1]-.8:
    x,z=em(b,s);tx,tz=tang(b,s);sg=R.choice([-1,1]);nx,nz=-tz*sg,tx*sg;w=float(am2(dn,[(x,z)])[0]);d=max(.2,w-.30);qx,qz=x+nx*d,z+nz*d;inc=abs(b['inc'][min(len(b['inc'])-1,int(s/.43))]) if b['inc'] else 0;yw=math.atan2(-nx,-nz);r=R.random()
    if z<ZR-10 and longePorta(qx,qz) and livreP(qx,qz) and am2(esp,[(qx,qz)])[0]==0:
      if inc<.16 and w>1.25 and r<.13: q=x+nx*(d-.0),z+nz*(d-.0);ob(R.choice(MOTOS),*q,math.atan2(tx,tz)+R.uniform(-.2,.2)+(math.pi if R.random()<.5 else 0));nmo+=1
      elif r<.30 and inc<.25: ob(R.choice(['lixo','lixo','lixeira0','lixeira1','gas','caixa2','barrilazul','pneu','galao','utilidade','cimento']),qx,qz,yw+R.uniform(-.3,.3));R.random()<.5 and ob(R.choice(['lixo','caixa_papelao','galao']),qx+tx*.6,qz+tz*.6,R.uniform(0,6))
      elif r<.42 and inc<.3: dc('vaso%d'%R.randrange(3),qx+nx*.08,qz+nz*.08,yw)
      elif r<.50 and inc<.12: ob('cad%d'%R.randrange(3),qx,qz,yw);R.random()<.4 and ob(R.choice(['garrafa','lata']),qx+tx*.45,qz+tz*.45);SENTA.append([qx,qz,yw])
      elif r<.54 and inc<.12 and w>1.5: monte(qx,qz,.6,5)
      elif r<.57 and parDe(qx,qz,nx,nz,1.2): dc('escadamao',x+nx*(d-.25),z+nz*(d-.25),yw)
      elif r<.60 and inc<.1 and w>1.4: dc('orelhao',qx,qz,yw);nb+=1
    s+=R.uniform(1.8,4.0)
# bares: mesa e cadeira na frente das vendas
for c in CASA:
  if not c['k'][8]: continue
  co,si=math.cos(c['yaw']),math.sin(c['yaw']);f=lambda a,b:(c['x']+a*co+b*si,c['z']-a*si+b*co);k=R.randrange(3)
  for a in(-c['hw']+.5,c['hw']-.5):
    m=f(a,c['hd']+.62)
    if R.random()<.7 and livreP(*m): ob(f'cad{k}',*m,c['yaw']+R.uniform(-.5,.5));SENTA.append([*m,c['yaw']])
# mesa de bar com garrafa e quatro cadeiras no largo em frente à venda; latinha jogada em todo canto
nme=0
for c in CASA:
  if not c['k'][8]: continue
  co,si=math.cos(c['yaw']),math.sin(c['yaw']);f=lambda a,b:(c['x']+a*co+b*si,c['z']-a*si+b*co)
  for a,b in((0,2.5),(-1.9,2.3),(1.9,2.6)):
    m=f(a,c['hd']+b)
    if R.random()<.75 and livreP(*m) and float(am2(dn,[m])[0])>1.25 and longePorta(*m,1.7) and all(math.dist(m,o)<9e9 for o in PORT):
      ob('mesab%d'%R.randrange(3),*m,c['yaw']+R.uniform(-.4,.4));nme+=1
      for g_ in R.sample(range(4),3):
        w_=c['yaw']+g_*math.pi/2+R.uniform(-.25,.25);q=(m[0]+math.sin(w_)*.72,m[1]+math.cos(w_)*.72)
        if livreP(*q): ob('cad%d'%R.randrange(3),*q,w_+math.pi);SENTA.append([*q,w_+math.pi])
for b in BEC:
  for _ in range(int(b['d'][-1]/5)):
    x,z=em(b,R.uniform(0,b['d'][-1]));ob(R.choice(['lata','lata','garrafa']),x+R.uniform(-.5,.5),z+R.uniform(-.5,.5),R.uniform(0,6.28))
print('mesas de bar',nme)
# ---- por cima dos becos: varal, fio, cano e bandeirinha ----
def fio(a,b,sag,e,cor,n=4):
  P=[(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n-sag*4*(k/n)*(1-k/n),a[2]+(b[2]-a[2])*k/n) for k in range(n+1)]
  for p,q in zip(P,P[1:]): AZL.quad([(p[0],p[1]-e,p[2]),(q[0],q[1]-e,q[2]),(q[0],q[1]+e,q[2]),(p[0],p[1]+e,p[2])],Cm['liso'],[(0,0),(.01,0),(.01,.1),(0,.1)],cor,.9,True)
  return P
nv=nf=0;BC=[(.85,.1,.1),(.95,.8,.1),(.1,.5,.2),(.1,.3,.8),(.95,.95,.92)]
for b in BEC:
  s=R.uniform(.5,3);fes=R.random()<.16 and b['d'][-1]>10
  while s<b['d'][-1]-.3:
    x,z=em(b,s);tx,tz=tang(b,s);y=float(alt(x,z));A=parDe(x,z,-tz,tx);B=parDe(x,z,tz,-tx)
    if A and B and z<ZR-10:
      ca,cb=CIDX.get(A[1]),CIDX.get(B[1])
      if ca and cb:
        ha,hb=ca['topo'],cb['topo'];pa=lambda h:(x-tz*A[0],h,z+tx*A[0]);pb=lambda h:(x+tz*B[0],h,z-tx*B[0]);tp=min(ha,hb);r=R.random()
        if tp>y+2.5 and r<.16: # varal com roupa
          h=min(tp-.15,y+R.uniform(2.5,3.6));P=fio(pa(h),pb(h),.08,.006,(.7,)*3,3);u=.08;nv+=1;L_=math.dist(pa(0),pb(0))
          while u<.9:
            w=R.uniform(.35,.6)/L_;hh=R.uniform(.4,.8)
            if u+w>.95: break
            p=[pa(h)[k]+(pb(h)[k]-pa(h)[k])*u for k in range(3)];q=[pa(h)[k]+(pb(h)[k]-pa(h)[k])*(u+w) for k in range(3)];p[1]-=.32*u*(1-u);q[1]-=.32*(u+w)*(1-u-w);AZL.quad([(p[0],p[1]-hh,p[2]),(q[0],q[1]-hh,q[2]),tuple(q),tuple(p)],Cm['lona'],[(0,0),(.4,0),(.4,.5),(0,.5)],R.choice([(1.6,1.6,1.55),(1.4,.15,.15),(.15,.4,1.2),(1.7,1.3,.1),(.1,.8,.35),(1.5,.6,.9),(.25,.25,.28)]),.9,True);u+=w+R.uniform(.02,.12)
        elif r<.52: # gambiarra de fio
          for _ in range(R.choice([2,3,4])): h1=R.uniform(max(y+2.7,ha-2.2),max(y+2.8,ha));h2=R.uniform(max(y+2.7,hb-2.2),max(y+2.8,hb));o=R.uniform(-1.5,1.5);p1,p2=pa(h1),pb(h2);fio((p1[0]+tx*o,p1[1],p1[2]+tz*o),p2,R.uniform(.1,.5),R.choice([.008,.012,.018]),(.035,.035,.04));nf+=1
        if fes and tp>y+2.9:
          h=min(tp,y+4.2);P=fio(pa(h),pb(h),.18,.005,(.8,)*3,3);n=int(math.dist(pa(0),pb(0))/.28)
          for k in range(1,n): u=k/n;p=[pa(h)[j]+(pb(h)[j]-pa(h)[j])*u for j in range(3)];p[1]-=.72*u*(1-u);dx,dz=(pb(0)[0]-pa(0)[0])/n*.4,(pb(0)[2]-pa(0)[2])/n*.4;AZL.quad([(p[0]-dx,p[1],p[2]-dz),(p[0],p[1]-.24,p[2]),(p[0]+dx,p[1],p[2]+dz),(p[0]+dx,p[1],p[2]+dz)],Cm['lona'],[(0,.1),(.1,0),(.2,.1),(.2,.1)],tuple(v*2 for v in BC[k%5]),.95,True)
    s+=R.uniform(1.9,3.4)
# postes com emaranhado
npo=0
for b in BEC:
  s=R.uniform(3,9)
  while s<b['d'][-1]-1:
    x,z=em(b,s);tx,tz=tang(b,s);w=float(am2(dn,[(x,z)])[0]);sg=R.choice([-1,1]);qx,qz=x-tz*sg*(w-.12),z+tx*sg*(w-.12)
    if w>1.0 and longePorta(qx,qz,1.1) and livreP(qx,qz) and z<ZR-10:
      y=float(alt(qx,qz));yp=math.atan2(tz*sg,-tx*sg);dc('postec%d'%(R.random()<.3),qx,qz,yp);npo+=1;cs=sorted(CASA,key=lambda c:math.dist((c['x'],c['z']),(qx,qz)))[:9];R.shuffle(cs)
      for c in cs[:6]:
        dx,dz=qx-c['x'],qz-c['z'];co,si=math.cos(c['yaw']),math.sin(c['yaw']);lx=max(-c['hw'],min(c['hw'],dx*co-dz*si));lz=max(-c['hd'],min(c['hd'],dx*si+dz*co));h=c['topo']-R.uniform(.1,.5)
        if h<y+2.4 or h>y+11: continue
        fio((qx+R.uniform(-.6,.6)*math.cos(yp),y+5.95+R.uniform(-.9,.15),qz-R.uniform(-.6,.6)*math.sin(yp)),(c['x']+lx*co+lz*si,h,c['z']-lx*si+lz*co),R.uniform(.15,.6),R.choice([.009,.013]),(.035,.035,.04),5)
      for a in range(14): t_=a/14*6.28;fio((qx+.16*math.cos(t_),y+5.1+.16*math.sin(t_),qz+.08),(qx+.16*math.cos(t_+.45),y+5.1+.16*math.sin(t_+.45),qz+.08),0,.012,(.04,.04,.045),1)
    s+=R.uniform(11,18)
# ---- valão: o córrego que corta o morro ----
AG=[p for p in PJ['agua']];
if AG:
  AG.sort(key=lambda p:p[1]);Q=[AG[0]]
  for p in AG[1:]:
    if 1.0<math.dist(p,Q[-1])<9: Q.append(p)
  nva=0
  for a,b in zip(Q,Q[1:]):
    l=math.dist(a,b);ux,uz=(b[0]-a[0])/l,(b[1]-a[1])/l;n=max(1,int(l/1.0))
    for k in range(n):
      P=[(a[0]+ux*l*(k+u)/n-uz*o,a[1]+uz*l*(k+u)/n+ux*o) for u,o in((0,.45),(1,.45),(1,-.45),(0,-.45))]
      if any(am2(occ,[p])[0] for p in P): continue
      AZL.quad([(p[0],nochao(*p,.045),p[1]) for p in P][::1],Cm['vidro'],[(0,0),(.4,0),(.4,.4),(0,.4)],(1.6,1.5,1.1),.9,True);nva+=1
      for sd_ in(1,-1):
        A_,B_=[(a[0]+ux*l*(k+u)/n-uz*.5*sd_,a[1]+uz*l*(k+u)/n+ux*.5*sd_) for u in(0,1)];AZL.quad([(A_[0],nochao(*A_,-.1),A_[1]),(B_[0],nochao(*B_,-.1),B_[1]),(B_[0],nochao(*B_,.16),B_[1]),(A_[0],nochao(*A_,.16),A_[1])],Cm['concreto'],[(0,0),(.4,0),(.4,.1),(0,.1)],(.8,.8,.76),.85,True)
print('pichações',npi,'placas',npl,'sujeira',nl,'quintais',len(QUINT),'motos',nmo,'varais',nv,'fios',nf,'postes',npo,'orelhões',nb,'azulejos',len(AZL.t))
nq=0
for (a,b_),(M,x,y,z) in AZL.t.items(): q=M.pronta(20,20);q['dist']=62;n=f'z{a}_{b_}'.replace('-','m');T[n]=q;poe(n,x,y,z,0,[1,1,1],[1,1,1]);nq+=q['n']
print('quadros de recheio',nq)
