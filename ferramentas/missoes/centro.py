# Missão 3: centro da cidade. Avenida, ruas de trás, banco, pátios com reféns, praça da matriz e bloqueio.
from comum import *
import urbano
urbano.pecas(T);M=Mapa('centro',[.66,.40,.46],23);R=M.R;Y0=6.0
far=np.maximum(np.maximum(np.abs(GX)-430,np.abs(GZ)-430),0);M.H=np.full(GX.shape,Y0)+np.minimum(far,80)*.55+np.where(far>0,5*np.sin(GX/31)*np.sin(GZ/27),0)
AV,RX,RZ=9.,88.,[-160.,-80.,0.,80.,160.];SX=5.;YC=Y0+.15
TW={k:(T[k]['w'],T[k]['d']) for k in T if k.startswith('torre')}
CORES=[(.82,.76,.66),(.72,.74,.76),(.80,.66,.56),(.66,.72,.70),(.86,.82,.74),(.60,.62,.66),(.78,.72,.60),(.70,.60,.56),(.88,.86,.82)]
LOOT=[];ALT=[]
def torre(x,z,yaw,wmax,dmax=18,k=None,far=False):
  L=[t for t,(w,d) in TW.items() if w<=wmax+.01 and d<=dmax] ;k=k or R.choice(L);w,d=TW[k];M.poe(k,x,z,yaw,YC,[v*R.uniform(.85,1.1) for v in R.choice(CORES)],R.choice([[.55,.5,.46],[.35,.38,.42],[.72,.68,.6]]));return w,d
def fila(ax,az,dx,dz,comp,yaw,vao=2): # enche um lado do quarteirão; (ax,az) começo na linha da fachada, (dx,dz) direção
  s=0;v=[];n=0;nx,nz=math.sin(yaw),math.cos(yaw)
  while comp-s>13.9:
    k=R.choice([t for t,(w,d) in TW.items() if w<=comp-s] or ['x']);w,d=TW[k];c=s+w/2;torre(ax+dx*c-nx*d/2,az+dz*c-nz*d/2,yaw,w,k=k);s+=w
    if comp-s<13.9: break
    if n<vao and R.random()<.75: s+=3.4;n+=1
    else: s+=.15
  return s
def quad_(x0,z0,x1,z1,n=''): k=f'calc{int(x1-x0)}_{int(z1-z0)}{n}';T.setdefault(k,urbano.calcada(x1-x0,z1-z0));M.poe(k,(x0+x1)/2,(z0+z1)/2,0,Y0,[1,1,1],[1,1,1])
# ---- quarteirões do meio ----
LIN=[(-155,-85),(-75,-5),(5,75),(85,155)];PAT=[]
for lado in(-1,1):
  for r,(z0,z1) in enumerate(LIN):
    x0,x1=(AV,RX-SX) if lado>0 else (-(RX-SX),-AV);quad_(x0,z0,x1,z1);cz=(z0+z1)/2;cxx=(x0+x1)/2;xi=lado*(AV+4);xe=lado*(RX-SX-4);yi=-math.pi/2*lado;ye=math.pi/2*lado
    if lado>0 and r==0: PRACA=(cxx,cz);continue
    if lado<0 and r==2: BANCO=M.poe('bancog',xi+lado*9,cz-2,yi,YC,[1,1,1],[1,1,1]);torre(xi+lado*8,cz+27,yi,16);torre(xi+lado*8,cz-26,yi,16)
    elif lado<0 and r==0: POSTO=M.poe('posto',xi+lado*13,cz-14,yi,YC,[.85,.3,.2]);fila(xi,cz+4,0,1,27,yi,1)
    else: fila(xi,z0+4,0,1,62,yi)
    fila(xe,z0+4,0,1,62,ye)
    for zz,yw in((z0+4,math.pi),(z1-4,0)): # lado das ruas transversais: um prédio no meio, com beco dos dois lados
      w_=22 if R.random()<.5 else 20;torre(cxx+R.uniform(-1.5,1.5),zz+(8 if yw else -8),yw,w_,16)
    PAT.append((cxx,cz,lado,r))
# ---- pátios: casas e lojinhas por dentro do quarteirão ----
CASAS=[]
for x,z,l,r in PAT:
  for a,b,yw in((-9,0,math.pi/2),(9,2,-math.pi/2)):
    if (l,r)==(-1,0) and b==0: continue
    k=(R.choice([5.2,6.4]),R.choice([5.2,6.4]),R.choice([-1,1]),R.choice([1,2,2]),R.choice(['pintada','pintada','mista']),1,0,0,0,0);h=M.casa(k,x+a,z+b,yw,YC+.03);CASAS.append((h,x,z))
  for a,b in((-4,-12),(5,12),(-5,11),(4,-11)): M.monte(['lixo','latalixo','caixote','caixa_papelao','lixeira0','lixeira1','caixaplast','pneu','bloco','galao','caixa2','gas'],x+a,z+b,1.7,R.choice([3,4,5]),YC)
  M.ob('cacamba',x+R.choice([-3,3]),z-8,R.uniform(0,3),1,YC);M.ob(R.choice(MOTOS),x+R.uniform(-3,3),z+5,R.uniform(0,6),1,YC)
  if R.random()<.6: M.ob(R.choice(['carro0','carro1','carrocapa']),x+R.uniform(-2,2),z-1,R.uniform(-.3,.3),1,YC)
LOOT=[M.itensC(h) for h,_,_ in CASAS];LOOT=[l for l in LOOT if len(l)==3];BI=M.itens(BANCO);LOOT+=[BI[:3][::-1],BI[3:6]];LOOT.append(M.itens(POSTO)[:3])
# ---- praça da matriz ----
px,pz=PRACA;ig=M.poe('igreja',px+17,pz+4,-math.pi/2,YC,[.92,.88,.74]);co_=M.poe('coreto',px-8,pz-2,0,YC,[.86,.84,.78]);LOOT.append(M.itens(ig)[:3])
for a,b,yw in((-20,20,0),(-20,-20,0),(4,24,math.pi),(4,-25,0),(-27,8,math.pi/2),(-27,-9,math.pi/2),(-2,12,0),(-15,10,0)): M.ob('banco',px+a,pz+b,yw,1,YC)
for a,b in((-24,-24),(-14,-25),(-4,-26),(10,-26),(-25,24),(-13,25),(0,26),(12,25),(-27,-15),(-27,15),(-17,0),(1,-12),(-1,13)): M.pl(R.choice(['figueira','amendoeira','amendoeira']),px+a,pz+b,R.uniform(.75,1.15))
for a,b in((-22,-12),(-22,12),(6,-20),(6,20),(-12,18),(-12,-18)): [M.pl('arbusto1',px+a+R.uniform(-1,1),pz+b+R.uniform(-1,1),R.uniform(.5,.8)) for _ in range(4)]
M.poe('quiosque',px-24,pz+1,math.pi/2,YC,[.2,.45,.35]);M.poe('quiosque',px+24,pz-24,2.2,YC,[.7,.3,.2])
for a,b,yw in((-14,-8,.5),(-2,-9,-.3),(-16,7,1.2),(3,7,.2),(8,-10,1.5)): M.poe('trincheira',px+a,pz+b,yw,YC)
for a,b in((12,16),(13,-10),(-6,20)): M.monte(['caixamilitar','caixote','barrilverm','galao','gerador','municao'],px+a,pz+b,1.8,5,YC)
# ---- quarteirões de fora e cidade longe ----
for lado in(-1,1):
  for r in range(-2,6):
    z0=-155+r*80;z1=z0+70;x0=lado*(RX+SX);x1=lado*(RX+SX+44);quad_(min(x0,x1),z0,max(x0,x1),z1);fila(lado*(RX+SX+4),z0+2,0,1,66,-math.pi/2*lado,1)
    fila(lado*(RX+SX+40),z0+2,0,1,66,math.pi/2*lado,0) if r in(-1,4) else None
  for r in(-2,-1,4,5):
    z0=-155+r*80;z1=z0+70;x0,x1=(AV,RX-SX) if lado>0 else (-(RX-SX),-AV);quad_(x0,z0,x1,z1);fila(lado*(AV+4),z0+2,0,1,66,-math.pi/2*lado,0);fila(x0+22,z1-4 if r<0 else z0+4,1,0,30,0 if r<0 else math.pi,0)
for u in range(-430,431,30):
  for v in range(-430,431,28):
    if abs(u)<146 and -325<v<320 or abs(u)<12: continue
    if R.random()<.16: continue
    x,z=u+R.uniform(-3,3),v+R.uniform(-3,3);M.poe('alto%d'%R.randrange(4),x,z,R.choice([0,math.pi/2,math.pi]),Y0,R.choice([[.80,.78,.72],[.72,.70,.68],[.82,.74,.60],[.66,.72,.76],[.78,.62,.52],[.84,.84,.84]]))
# ---- rua: faixas, postes, sinais, árvores, carros ----
M.C[5]=1.;B1,B2=[1,1,1],[1,1,1]
for z in np.arange(-320,330,9.):
  if min(abs(z-c) for c in RZ)>10:
    M.poe('fxtra',0,z,0,Y0,B1,B2,False);[M.poe('fxtra',s*4.6,z,0,Y0,B1,B2,False) for s in(-1,1)] if R.random()<.95 else None
for s in(-1,1):
  for z in np.arange(-250,260,9.): 
    if min(abs(z-c) for c in RZ)>10: M.poe('fxtra',s*RX,z,0,Y0,B1,B2,False)
for c in RZ:
  for s in(-1,1): M.poe('fxpedA',0,c+s*7.6,0,Y0,B1,B2,False);M.poe('fxped',s*(AV+3.2),c,math.pi/2,Y0,B1,B2,False);M.poe('fxped',s*(RX-SX-2.4),c,math.pi/2,Y0,B1,B2,False)
  M.poe('semaf',-AV-.9,c-6.4,math.pi/2,YC,B1,B2);M.poe('semaf',AV+.9,c+6.4,-math.pi/2,YC,B1,B2)
AMB=(1.,.66,.34)
for z in range(-312,320,26):
  if min(abs(z-c) for c in RZ)<6: continue
  for s in(-1,1): M.poe('posteA',s*(AV+1.0),z,-math.pi/2*s,YC,B1,B2);M.LAMP.append((s*(AV-1.2),z,AMB,1.5,19))
for z in range(-150,160,27):
  for s in(-1,1): M.poe(R.choice(['postec0','postec0','postec1']),s*(RX+SX+1),z,-math.pi/2*s,YC,B1,B2);M.LAMP.append((s*(RX+SX-.6),z,AMB,1.2,16))
for x,z,l,r in PAT: M.LAMP.append((x,z,(.9,.95,1.),.9,16));M.poe('postec0',x+1,z+8,0,YC,B1,B2)
for a,b in((-18,-10),(-18,11),(2,-17),(2,17)): M.poe('posteA',px+a,pz+b,0,YC,B1,B2);M.LAMP.append((px+a,pz+b+1.5,AMB,1.5,18))
for z in range(-150,156,13):
  if min(abs(z-c) for c in RZ)<9 or abs(z-BANCO[3])<15 : continue
  for s in(-1,1):
    if R.random()<.62 and not(s>0 and z<-82): M.pl(R.choice(['amendoeira','figueira','amendoeira']),s*(AV+1.9),z+R.uniform(-1.5,1.5)+5,R.uniform(.5,.78))
for s,z in((1,-40),(-1,112),(1,118),(-1,-62)): M.poe('ponto',s*(AV+2.2),z,-math.pi/2*s,YC,B1,B2)
def carro(x,z,yw): M.ob(R.choice(['carro0','carro1','carro2','carro0','carro1']),x,z,yw+R.uniform(-.05,.05),1,Y0)
for s in(-1,1):
  z=-150.
  while z<155:
    if min(abs(z-c) for c in RZ)>11 and R.random()<.55 and not(s<0 and abs(z-BANCO[3])<9): carro(s*(AV-1.35),z,0 if s>0 else math.pi)
    z+=6.4
  for t in(-1,1):
    z=-150.
    while z<158:
      if min(abs(z-c) for c in RZ)>10 and R.random()<.42: carro(s*RX+t*3.8,z,0)
      z+=6.6
for x,z,yw,n in((-3,118,1.9,'carroqueimado'),(3.5,96,.4,'carro1'),(-4,70,2.6,'carro2'),(2.4,22,1.3,'carroqueimado'),(-2.5,-24,.7,'carro0'),(4,-56,2.,'carroqueimado'),(-1,-104,1.1,'carro2'),(-86,40,1.,'carroqueimado'),(86,-60,2.2,'carroqueimado'),(88,40,.6,'carro0'),(-89,-90,1.4,'carro1'),(40,-81,1.6,'carroqueimado'),(-45,79,1.5,'carro0'),(44,1,.3,'carro2')): M.ob(n,x,z,yw,1,Y0)
CH=[[-3,Y0+.5,118],[4,Y0+.5,-56],[-86,Y0+.5,40]]
for x,z,yw,n in((0,132,0,3),(4,56,0,3),(-4,-8,0,3),(3,-76,0,3),(-88,84,0,2),(88,-4,0,2),(-88,-40,0,2),(50,80,1.57,2),(-46,-80,1.57,2)):
  for k in range(n): a=(k-(n-1)/2)*1.9;M.ob(R.choice(['barreira','barreira','barreira2']),x+a*math.cos(yw),z-a*math.sin(yw),yw+R.uniform(-.1,.1),1,Y0)
for x,z in((6,140),(-6,44),(7,-30),(-7,-94),(80,-90),(-80,20),(82,60),(-81,-120)): M.monte(['lixo','caixa_papelao','lixeira0','pneu','caixote','latalixo','bloco','lixo'],x,z,1.9,4,Y0)
for x,z in((-7,126),(7.4,62),(-7.3,-46),(84.5,20),(-84.5,-20),(-84.5,70),(-86,120),(px-26,pz+27)): M.ob(R.choice(MOTOS[:4]),x,z,R.uniform(-.4,.4)+(1.57 if R.random()<.5 else 0),1,Y0)
# fecha as pontas das ruas
def fecha(x,z,yw,n):
  for k in range(n): a=(k-(n-1)/2)*6.3;M.poe('conteiner',x+a*math.cos(yw),z-a*math.sin(yw),yw+R.uniform(-.06,.06),Y0,R.choice([[.5,.2,.14],[.16,.28,.42],[.24,.36,.26],[.6,.45,.16]]))
fecha(0,-171,0,3);fecha(RX,-171,0,2);fecha(RX,171,0,2);fecha(-RX,-171,0,2)
for z in(-160,-80,0,80,160): [fecha(s*(RX+SX+9),z,math.pi/2,2) for s in(-1,1)]
for k in range(4): M.ob('barreira',-6.6+k*1.9,174,0,1,Y0);M.ob('barreira2',3.2+k*1.7 if k<3 else 8,174,0,1,Y0)
# ---- onde se anda ----
M.trilho([(0,165),(0,-165)],8);[M.trilho([(s*RX,165),(s*RX,-165)],4) for s in(-1,1)];[M.trilho([(-RX,c),(RX,c)],4) for c in RZ]
M.limite([(-RX-SX-6,-168),(RX+SX+6,-168),(RX+SX+6,168),(11,168),(11,172),(-11,172),(-11,168),(-RX+SX,168),(-RX+SX,176),(-RX-SX,176),(-RX-SX-6,168)])
M.mascara();M.custo(1.6);INI=(3.2,156.)
PT0=BI[1];cand=sorted(CASAS,key=lambda c:0);REF=[min(CASAS,key=lambda c:math.dist((c[0]['x'],c[0]['z']),p))[0] for p in((-46,-38),(46,-40),(46,42))]
CHEF=(px-10,pz+7);FIM=(-RX,166.)
M.rotas([[(PT0[0],PT0[2])],[M.porta(h) for h in REF],[CHEF],[FIM]],INI)
M.grupos((18,26),(2,3),44,16,6,[],{3:(2,2)})
G0=M.anel(BANCO[1]+14,BANCO[3],9,6,'ponto')+[g for a,b in((-9,5),(8,5),(9.6,1.2),(-9.5,-5),(8.5,-5.5),(0,2.6)) for p in[M.loc(BANCO,a,b)] for g in[M.guarda_(*p,'ponto',None,1)] if g]
G2=M.anel(px-8,pz-2,16,10,'quadra')+M.anel(px+4,pz+16,7,3,'quadra')
cs=M.perto(CHEF);rf=[dict(x=h['x'],y=h['y'],z=h['z'],yaw=h['yaw'],hw=h['hw'],hd=h['hd'],porta=[round(v,2) for v in M.porta(h)],it=(M.itensC(h)*3)[:3]) for h in REF];LOOT=[l for l in LOOT if not any(math.dist((l[0][0],l[0][2]),(r['x'],r['z']))<4 for r in rf)]
GENTE=[]
for h,_,_ in CASAS:
  if h in REF or R.random()<.35: continue
  p=M.itensC(h)[0];GENTE.append([*p,round(h['yaw']+math.pi,2),0,1])
for a,b in((-60,100),(70,60),(-30,0),(30,80),(88,-120),(-88,-60),(60,0),(-70,-80),(20,160),(-20,80)): GENTE.append([a,Y0,b,round(R.uniform(0,6),2),R.choice([0,2,2]),0])
M.telhado=lambda c:tuple(int(v*R.uniform(150,185)) for v in(1,.97,.93)) if c[7][:4] in('torr','alto','banc') else (150,110,90)
M.salva(dict(lampadas=M.brilhos(),ini=list(INI),iniYaw=0.,fim=list(FIM),pontos={0:[[PT0[0],PT0[1],PT0[2]]]},guardas={0:G0,2:G2},chefe=['x',(cs[1]+.5)*E-512,YC,(cs[0]+.5)*E-512,0.],casas=LOOT,refens=rf,gente=GENTE,chamas=CH,voo=[[-1,Y0,372],[1,Y0,330],[3.4,Y0,290],[3.6,Y0,240],[3.4,Y0,200],[3.2,Y0,178]],carroFim=[-RX+1.5,172.5,1.45],tropa=[[-RX-3.4,169.5,.2],[-RX-1,171,-.1],[-RX+4.2,169,.3]],bic=dict(caramelo=[[30,-60],[-40,20],[60,110]],pombo=[[round(px+R.uniform(-12,6),1),YC,round(pz+R.uniform(-12,12),1)] for _ in range(22)],rott=[[px-4,pz+14],[-46,30]])),
  [['Avenida',0,110,30],['Banco',BANCO[1],BANCO[3],24],['Praça da Matriz',px,pz,34],['Bloqueio',-RX,166,20]])
