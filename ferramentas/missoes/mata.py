# Missão 2: mata fechada. Vale com rio, trilhas, acampamento, três depósitos, pista de pouso e barco.
from comum import *
M=Mapa('mata',[.62,.60,.50],11);R=M.R
rx=lambda z:92+26*np.sin(np.asarray(z,float)/58+.6)+9*np.sin(np.asarray(z,float)/23)
rui=lambda x,z:1.5*np.sin(x/31+1)*np.sin(z/27)+1.0*np.sin(x/13+z/17)+.5*np.sin(x/7)*np.sin(z/8+2)
def terreno(x,z):
  d=np.abs(x-rx(z));h=6.5+np.clip((rx(z)-x)/300,0,1)*16+rui(x,z)*1.5+3*np.sin(z/85+1)
  h=np.where(d<60,h*(.25+.75*sv(8,60,d))+1.2*(1-sv(8,60,d)),h)
  fora=np.maximum(np.maximum(-225-x,x-150),np.maximum(-235-z,z-238));h=h+sv(0,150,fora)*(58+26*np.sin(x/47)*np.sin(z/53)+12*np.sin(x/19+z/23))+np.clip(fora,0,30)*.25
  leito=np.clip(1-(d-6.5)/5.5,0,1);leito=leito*leito*(3-2*leito);return h*(1-leito)-2.3*leito
M.H=terreno(GX,GZ)
INI=(-30.,-186.);CAMP=(-118,-76);DEP=[(-172,8,.3),(-62,-8,-.5),(14,66,.9)];PZ=158;PX=(-196,26);HAN=(-172,182,math.pi);BAR=(rx(196)-9.,196.)
M.plano(*INI,17,17,0);M.plano(*CAMP,24,20,.2)
for x,z,a in DEP: M.plano(x,z,14,12,a)
M.plano((PX[0]+PX[1])/2,PZ,(PX[1]-PX[0])/2+4,13,0,y=12.0,m=9);M.plano(HAN[0],HAN[1],20,17,0,y=12.0,m=7);M.plano(-120,182,16,12,0,y=12.,m=6);M.plano(16,182,11,10,0,y=10.5,m=6)
# ---- trilhas: a principal e os desvios que confundem ----
TR=[[INI,(-26,-160),(-52,-138),(-84,-122),(-102,-100),CAMP],[CAMP,(-146,-50),(-160,-22),DEP[0][:2]],[CAMP,(-96,-44),(-70,-34),DEP[1][:2]],[DEP[0][:2],(-140,26),(-104,30),DEP[1][:2]],[DEP[1][:2],(-34,14),(-14,44),DEP[2][:2]],[DEP[0][:2],(-182,52),(-170,100),(-150,136),(-140,PZ)],[DEP[2][:2],(10,98),(-10,130),(-14,PZ)],[DEP[1][:2],(-72,40),(-96,84),(-84,128),(-88,PZ)],
  [(-26,-160),(10,-140),(30,-96),(22,-50),(-20,-26),DEP[1][:2]],[(30,-96),(56,-60),(48,0),(34,40),DEP[2][:2]],[(20,PZ),(44,166),(64,184),(BAR[0]-3,BAR[1])],[(-170,100),(-130,92),(-96,84)]]
TR=[linha(t) for t in TR];TC=np.concatenate(TR)
for t in TR: M.pinta(1,t,1.7,.92,1.6);M.trilho(t,2.1)
# ---- acampamento ----
def q(base,a,b): x,z,y=base;c,s=math.cos(y),math.sin(y);return x+a*c+b*s,z-a*s+b*c
B=(*CAMP,.2);M.ret(1,CAMP[0],CAMP[1],21,17,.2,.9)
LOOT=[];OCA=[]
for a,b,t,yw in((-13,-9,'tenda',0),(-4,-11,'tenda',.1),(5,-10.5,'tenda',-.1),(14,-7,'tenda',-1.3),(-16,4,'barraco',1.5),(13,8,'barraco',-1.9),(0,12,'quartel',math.pi)):
  x,z=q(B,a,b);i=M.poe(t,x,z,.2+yw,None,[.42,.46,.30],som=True);LOOT+=[M.itens(i)[:3]] if len(M.tp(t)['itens'])>2 else []
  if t=='quartel': QG=i
for a,b in((-21,-12),(20,14)): x,z=q(B,a,b);M.poe('guarita',x,z,R.uniform(0,6.28),None,[.5,.46,.34])
for a,b,yw in((-6,-20,0),(3,-20.5,.1),(23,0,1.57),(-24,2,1.5)): x,z=q(B,a,b);M.poe('trincheira',x,z,.2+yw)
x,z=q(B,1,0);FOGO=[x,float(M.alt(x,z)),z]
for k in range(5): a=k*1.256;M.ob(R.choice(['toco','banco','caixote','cadeira']),x+math.cos(a)*2.1,z+math.sin(a)*2.1,-a+1.57)
for a,b in((-8,3),(7,3),(-10,-4),(9,-3),(17,2)): x,z=q(B,a,b);M.monte(['caixote','caixamilitar','galao','barrilferr','barrilazul','caixa2','gerador','latalixo','caixaplast','municao'],x,z,1.7,R.choice([3,4,5]))
PONTOS={0:[[round(v,2) for v in M.itens(QG)[0]]]};PONTOS[0][0][1]=round(QG[2]+.15,2)
# ---- depósitos de combustível ----
PONTOS[1]=[]
for n,(x,z,a) in enumerate(DEP):
  b=(x,z,a);M.ret(1,x,z,13,11,a,.95);px,pz=q(b,0,-2)
  for da,db in((-1.3,-1.1),(-.6,-1.2),(.1,-1.1),(.8,-1.2),(1.5,-1.1),(-.95,-1.8),(-.2,-1.8),(.5,-1.85),(1.2,-1.8)): u,v=q((px,pz,a),da,db);M.ob('barrilverm',u,v,R.uniform(0,6))
  PONTOS[1].append([round(px+.1,2),round(float(M.alt(px,pz)),2),round(pz+.1,2)])
  for da,db,t,yw in((-8,-6,'conteinerab',0),(8,-7,'conteiner',1.5),(-9,5,'tenda',1.4),(8,6,'barraco',-1.6)):
    u,v=q(b,da,db);i=M.poe(t,u,v,a+yw,None,R.choice([[.30,.36,.22],[.45,.28,.16],[.25,.33,.38]]))
    if len(M.tp(t)['itens'])>2: LOOT.append(M.itens(i)[:3])
  u,v=q(b,-13,0);M.poe('guarita',u,v,a,None,[.5,.46,.34])
  for da,db,yw in((2,10.5,0),(-4,10.8,.1),(13.5,0,1.57)): u,v=q(b,da,db);M.poe('trincheira',u,v,a+yw)
  for da,db in((4,2),(-4,3),(3,-6)): u,v=q(b,da,db);M.monte(['barrilferr','galao','caixote','pneu','caixamilitar','gerador','barrilazul'],u,v,1.8,4)
# ---- pista de pouso ----
M.ret(7,(PX[0]+PX[1])/2,PZ,(PX[1]-PX[0])/2,7.5,0,.85);M.ret(1,(PX[0]+PX[1])/2,PZ,(PX[1]-PX[0])/2-6,3.2,0,.6);M.ret(4,HAN[0],HAN[1]-2,19,17,0,.9);M.ret(1,-120,180,15,11,0,.9);M.trilho([(PX[0],PZ),(PX[1],PZ)],6)
i=M.poe('hangar',HAN[0],HAN[1],HAN[2],12.0,[.42,.46,.44]);LOOT.append(M.itens(i)[:3]);HG=i
for x,z,t,yw in((-128,184,'galpao',math.pi),(-100,182,'quartel',math.pi),(-74,178,'conteinerab',1.57),(-66,178,'conteiner',1.57),(-58,179,'conteiner',1.5)):
  i=M.poe(t,x,z,yw,None,[.38,.42,.30]);LOOT+=[M.itens(i)[:3]] if len(M.tp(t)['itens'])>2 else []
M.poe('antena',-196,176,0);
for x,z in((-146,136),(-60,138),(2,172),(-206,150)): M.poe('guarita',x,z,R.choice([0,1.57,3.14]),None,[.5,.46,.34])
for x in range(PX[0]+8,PX[1],24):
  for s in(-1,1): M.ob('barrilferr',x,PZ+s*9.2,0)
for x,z,n in((-150,172,5),(-112,170,6),(-84,171,5),(-40,168,4),(-186,166,4)): M.monte(['caixote','caixamilitar','galao','barrilferr','pneu','gerador','barrilazul','cimento'],x,z,2.3,n)
for x in(-136,-90,-46,-18): M.poe('trincheira',x,PZ-11.5,0);M.poe('trincheira',x+18,PZ+11.5,0)
M.ob('carroqueimado',-30,169,.7);M.ob('moto_rx',-96,172,.3);M.ob('moto_cg',-92,172.4,.5);M.ob('moto_rx',QG[1]+6,QG[3]-4,.4);M.ob('carrocapa',-142,174,1.2);M.ob('moto_cg',DEP[1][0]+4,DEP[1][1]+5,.8);M.ob('moto_cg',DEP[2][0]-4,DEP[2][1]+5,2.);M.ob('moto_rx',16,PZ+6,1.4)
# ---- barco, rancho e canoas no rio ----
M.poe('barraco',BAR[0]-12,BAR[1]-8,1.2,None,[.5,.4,.3]);M.poe('barco',rx(199)-3.2,199,1.35,-.35,[.7,.68,.6]);M.poe('barco',BAR[0]-3,BAR[1]+13,.9,None,[.35,.5,.6]);M.poe('barco',rx(40)-11,40,.4,None,[.7,.3,.2])
for z in(188,206): M.monte(['caixaplast','galao','caixote','pneu'],BAR[0]-6,z,2,4)
# ruínas e casa velha no meio da mata: lugar de achar remédio
for x,z,t,yw in((36,-118,'casa1',2.2),(-196,-120,'ruina',.6),(54,14,'ruina',1.9),(-204,78,'casa1',1.2),(-40,92,'ruina',.3),(-150,-150,'ruina',2.)):
  y=M.plano(x,z,7,7,0,m=5);i=M.poe(t,x,z,yw,None,[.7,.62,.5]);LOOT.append(M.itens(i)[:3]);M.ret(1,x,z,8,8,yw,.5)
# ---- mata ----
AL=[(INI[0],INI[1],15),(CAMP[0],CAMP[1],27),*[(x,z,18) for x,z,_ in DEP],(BAR[0]-6,BAR[1],11)]
from scipy.spatial import cKDTree
KT=cKDTree(TC[:,:2]);kt=lambda x,z:KT.query((x,z))[0];pista=lambda x,z:PX[0]-7<x<PX[1]+7 and PZ-13<z<PZ+14 or -215<x<-52 and 150<z<200 or 4<x<28 and 172<z<192
OC={};GR=3.
def cabe(x,z,d):
  i,j=int(x//GR),int(z//GR);k=int(d//GR)+1
  for a in range(i-k,i+k+1):
    for b in range(j-k,j+k+1):
      for u,v in OC.get((a,b),()):
        if (u-x)**2+(v-z)**2<d*d: return False
  OC.setdefault((i,j),[]).append((x,z));return True
n=0;t=0
while n<2500 and t<60000: # dentro
  t+=1;x,z=R.uniform(-240,165),R.uniform(-250,250);k=kt(x,z)
  if k<2.3 or abs(x-rx(z))<12 or pista(x,z) or not M.longeDe(x,z,AL,0) or not M.livreCaixa(x,z,2) or not cabe(x,z,2.7 if R.random()<.6 else 4.4): continue
  M.pl(R.choice(['figueira','figueira','amendoeira','eucalipto','figueira','coqueiro2','amendoeira']),x,z,R.uniform(.75,1.6));n+=1
n=0
while n<4300: # morros em volta, mais fechado perto
  x,z=R.uniform(-420,345),R.uniform(-430,430);f=max(-240-x,x-165,-250-z,z-250)
  if f<0 or abs(x-rx(z))<14 or R.random()>1.05-f/230: continue
  M.pl(R.choice(['figueira','amendoeira','figueira','eucalipto']),x,z,R.uniform(1.0,1.9));n+=1
n=0;t=0
while n<3000 and t<40000: # mato baixo, encostado nas trilhas e embaixo das árvores
  t+=1
  if R.random()<.6: p=TC[R.randrange(len(TC))];a=R.uniform(0,6.28);d=R.uniform(2.3,8);x,z=p[0]+math.cos(a)*d,p[1]+math.sin(a)*d
  else: x,z=R.uniform(-235,155),R.uniform(-245,245)
  if kt(x,z)<1.9 or abs(x-rx(z))<9 or pista(x,z) or not M.longeDe(x,z,AL,-3) or not M.livreCaixa(x,z,.5): continue
  M.pl(R.choice(['arbusto1','arbusto2','arbusto2']),x,z,R.uniform(.8,1.9));n+=1
for _ in range(230):
  x,z=R.uniform(-225,150),R.uniform(-235,240)
  if kt(x,z)<2.6 or pista(x,z) or not M.longeDe(x,z,AL,0) or not M.livreCaixa(x,z,1.5) or x>rx(z)-5: continue
  M.pl(R.choice(['pedra4','pedra5','pedra1','tronco','tronco','toco']),x,z,R.uniform(.6,1.3))
for z in range(-235,236,9):
  for s in(-1,1):
    if R.random()<.7 and abs(z-196)>16: M.pl(R.choice(['pedra4','pedra5','pedra1']),float(rx(z))+s*R.uniform(8,11),z+R.uniform(-3,3),R.uniform(.6,1.2))
M._poeC(0,np.where(np.abs(np.arange(1024)[None,:]-511.5-rx(np.arange(1024)[:,None]-511.5))<200,.0,.0)*np.ones((1024,1024)))
gx=np.arange(1024)-511.5;XX,ZZ=np.meshgrid(gx,gx);rng=np.random.default_rng(4);ruido=cv2.resize(rng.random((90,90)).astype('f4'),(1024,1024),interpolation=cv2.INTER_CUBIC);livre_=np.clip(1-M.C.sum(0),0,1);M.C[0]+=livre_*np.clip(.62+(ruido-.5)*1.5,0,1);M.C[2]+=np.clip(1-(np.abs(XX-rx(ZZ))-9)/3,0,1)*np.clip(1-M.C.sum(0),0,1)*.9
# ---- onde se anda, rotas e gente ----
M.limite([(-228,-214),(-60,-222),(34,-208),(70,-150),(float(rx(-90))-5,-90),(float(rx(-30))-5,-30),(float(rx(30))-5,30),(float(rx(90))-5,90),(float(rx(150))-5,150),(float(rx(180))-3,180),(float(rx(199))+1,199),(float(rx(214))-3,216),(40,226),(-120,224),(-226,216),(-232,60)])
M.mascara();M.custo(2.2);HC=(-168,166)
M.rotas([[PONTOS[0][0][::2]],[PONTOS[1][1][::2],PONTOS[1][0][::2],PONTOS[1][2][::2]],[HC],[BAR]],(INI[0],INI[1]+5))
ALT=[]
for i in M.INST:
  if i[0]=='guarita':
    cs=[c for c in P0['tipos']['guarita']['col'] if 4<c[6]<6.5 and c[2]*c[3]>.5]
    if cs: c=max(cs,key=lambda c:c[2]*c[3]);x,z=M.loc(i,c[0],c[1]);ALT.append((x,i[2]+c[6]+.02,z))
print('guaritas altas',len(ALT))
M.grupos((20,28),(2,3),36,16,7,ALT,{1:(1,3),3:(2,2)})
G0=M.anel(*CAMP,17,7,'ponto')+[g for g in[M.guarda_(QG[1],QG[3],'ponto',None,1)] if g]
G1=sum([M.anel(x,z,11,5,'dep%d'%k) for k,(x,z,_) in enumerate(DEP)],[])
G2=M.anel(HC[0],HC[1],13,7,'quadra')+M.anel(-118,168,12,4,'quadra')
cs=M.perto(HC);chefe=['x',(cs[1]+.5)*E-512,12.1,(cs[0]+.5)*E-512,math.pi/2]
ys=float(M.alt(*INI));VOO=[[300,150,-470],[210,120,-400],[120,84,-320],[float(rx(-250)),46,-250],[float(rx(-205))-4,34,-205],[70,30,-170],[30,ys+19,-168],[INI[0]-9,ys+9,INI[1]-5],[INI[0],ys+3.5,INI[1]]]
M.salva(dict(ini=list(INI),iniYaw=math.pi,fim=[round(float(BAR[0]),1),BAR[1]],pontos=PONTOS,guardas={0:G0,1:G1,2:G2},chefe=chefe,casas=[l for l in LOOT if len(l)==3],voo=VOO,aviao=[-112,12.0,PZ+.5,-math.pi/2],chamas=[FOGO],tropa=[[round(float(BAR[0])-1.6,1),BAR[1]+4,2.2],[round(float(BAR[0])+.5,1),BAR[1]-4.5,1.2]],bic=dict(rott=[[CAMP[0]+8,CAMP[1]+14],[DEP[0][0]+6,DEP[0][1]+9],[DEP[2][0]-7,DEP[2][1]+8],[-130,166],[-60,164]],galinha=[[round(CAMP[0]+R.uniform(-16,-10),1),round(CAMP[1]+R.uniform(6,12),1)] for _ in range(6)],urubu=[[-60,0],[0,100]])),
  [['Acampamento',CAMP[0],CAMP[1],26],['Pista',-90,PZ,40],['Rio',84,40,30]])
