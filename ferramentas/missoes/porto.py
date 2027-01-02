# Missão 4: porto de madrugada. Quebra-mar, pátio de contêineres, galpões, cais com navio e guindastes, portão.
from comum import *
import urbano
urbano.pecas(T);M=Mapa('porto',[-.42,.66,.42],31);R=M.R;Y0=3.0;CZ=62. # beira do cais
def terreno(x,z):
  h=np.full(x.shape,Y0);mar=np.clip((z-CZ-1)/3,0,1);fund=-9-2*np.sin(x/40)*np.sin(z/33);h=h*(1-mar)+fund*mar
  # costa dos lados do porto
  lado=np.maximum(-205-x,x-205);h=np.where(lado>0,np.where(z>40,np.maximum(h,-9+0*x),Y0+np.clip(lado/60,0,1)*(6+4*np.sin(z/40))),h)
  # quebra-mar: braço de pedra que entra no mar a oeste
  P=linha([(-176,58),(-182,84),(-176,112),(-156,140),(-120,158)],2.);d=np.full(x.shape,1e9)
  for a,b in P: d=np.minimum(d,np.hypot(x-a,z-b))
  j=np.clip((92-z)/24,0,1);j=j*j*(3-2*j);h=np.maximum(h,np.interp(d-j*5,[0,3.4,8.6,13],[2.2,2.1,-1.5,-9])+j*.82*(d-j*5<9));
  n=np.clip((-168-z)/120,0,1);h=h+n*n*(38+16*np.sin(x/52)+7*np.sin(x/19+z/25))*(z<-168);return h
M.H=terreno(GX,GZ);QB=linha([(-178,62),(-182,84),(-176,112),(-156,140),(-122,157)],2.5)
COR=[(.52,.16,.10),(.12,.26,.44),(.16,.34,.24),(.62,.42,.12),(.45,.46,.48),(.60,.58,.52),(.30,.14,.30),(.66,.24,.10),(.10,.38,.42)]
cor=lambda:[v*R.uniform(.75,1.05) for v in R.choice(COR)];B=[1,1,1];LED=(.80,.92,1.);SOD=(1.,.62,.26);LOOT=[];ALT=[]
def luz(x,z,c,f=2.2,r=22): M.LAMP.append((x,z,c,f,r))
# ---- beira do cais ----
for x in np.arange(-201,202,6.): M.poe('parap',x,CZ,0,Y0+.02,B,B,False)
M.C[4]=1.;gx=np.arange(1024)-511.5;XX,ZZ=np.meshgrid(gx,gx);M.C[4]=np.where(ZZ>CZ+1,0,M.C[4]);
fora=(ZZ<-172)|(np.abs(XX)>207);M.C[4]=np.where(fora,0,M.C[4]);M.C[3]=np.where(ZZ>CZ+1,1,0);M.C[0]=np.where(fora&(ZZ<CZ+1),.9,0)
rng=np.random.default_rng(8);man=cv2.resize(rng.random((70,70)).astype('f4'),(1024,1024),interpolation=cv2.INTER_CUBIC)*.6+cv2.resize(rng.random((260,260)).astype('f4'),(1024,1024),interpolation=cv2.INTER_CUBIC)*.4;k=np.clip((man-.38)*3.2,0,.92)*(M.C[4]>0);M.C[5]+=M.C[4]*k;M.C[4]*=1-k
M.ret(5,0,-34,200,4.6);M.ret(5,0,46,200,6);[M.ret(5,x,-20,4.4,140) for x in(-62,60)];M.ret(5,0,-130,200,5);M.ret(5,60,-190,5,70)
# ---- navio atracado, lanchas e guindastes ----
NAV=M.poe('navio',24,CZ+9.5,math.pi/2,0.,[.34,.10,.08],[.7,.7,.68]);LOOT+=[M.itens(NAV)[:3]]
for x in(-52,24,96): M.poe('guindaste',x,40,0,Y0,R.choice([[.75,.42,.08],[.16,.34,.5]]),B)
M.poe('barco',-120,CZ+5,1.4,-.35,[.7,.68,.6]);M.poe('barco',130,CZ+5,1.7,-.35,[.3,.45,.6]);M.poe('barco',float(QB[-3][0])+6,float(QB[-3][1])-11,.5,-.35,[.15,.17,.16])
# ---- pátio de contêineres: quadras com ruas entre elas ----
CONT=[];AB=[]
def pilha(x,z,yaw,alt_,ab=False):
  if ab: i=M.poe('conteinerab',x,z,yaw,Y0,cor());AB.append(i);LOOT.append(M.itens(i)*2);return
  for k in range(alt_): M.poe('conteiner',x+R.uniform(-.06,.06),z+R.uniform(-.05,.05),yaw+R.uniform(-.008,.008),Y0+k*2.6,cor());
  M.CX[-1]=(*M.CX[-1][:5],Y0+alt_*2.6,*M.CX[-1][6:]);CONT.append((x,z,yaw,alt_))
PATIO=[(-180,-72),(-52,50),(70,180)]
for a,(x0,x1) in enumerate(PATIO):
  for lin,z0 in enumerate((-24,-9,6,21)):
    x=x0+4
    while x<x1-3:
      n=R.choice([2,3,3,4]);h=R.choice([1,2,2,3,3]);
      for k in range(n):
        if x>x1-3: break
        for f in(0,2.75): 
          if R.random()<.90: pilha(x,z0+f,0,max(1,h-R.choice([0,0,1])))
        x+=6.35
      x+=R.choice([3.2,3.6,5.0])
# quatro marcados, abertos, em pontos diferentes das ruas
MARC=[(-128,-32.4,0),(-32,34.5,math.pi),(36,-32.6,0),(118,34.6,math.pi)]
for x,z,yw in MARC: 
  for j in range(len(M.INST)-1,-1,-1):
    i=M.INST[j]
    if i[0] in('conteiner',) and math.hypot(i[1]-x,i[3]-z)<5.4: M.CX=[c for c in M.CX if math.hypot(c[0]-i[1],c[1]-i[3])>.3];M.INST.pop(j)
  pilha(x,z,yw,1,True)
PONTOS={1:[]}
for i in AB[-4:]: p=M.loc(i,0,0);PONTOS[1].append([round(p[0],2),Y0+.12,round(p[1],2)])
for x in(-168,-88,-44,6,44,86,140,172):
  if R.random()<.8: pilha(x,37.6+R.uniform(-1,1)*0,R.uniform(-.3,.3),R.choice([1,1,2]))
# ---- galpões, escritório, oficina e tanques ----
for x,z,yw,t,c in((-166,-62,0,'galpao',[.30,.36,.40]),(-134,-62,0,'galpao',[.44,.20,.14]),(-102,-62,0,'galpao',[.30,.36,.40]),(-34,-64,0,'hangar',[.34,.38,.40]),(8,-62,0,'galpao',[.40,.38,.30]),(36,-61,0,'quartel',[.60,.58,.52]),(-166,-100,math.pi,'galpao',[.42,.40,.34]),(-132,-100,math.pi,'galpao',[.26,.34,.30]),(-34,-104,math.pi,'galpao',[.36,.30,.26]),(12,-103,math.pi,'galpao',[.30,.36,.40]),(118,-72,0,'refinaria',[.6,.6,.6]),(160,-58,0,'silo',B),(168,-66,0,'silo',B),(160,-74,0,'silo',B),(170,-80,0,'silo',B),(120,-110,math.pi,'galpao',[.44,.20,.14]),(-96,-104,math.pi,'quartel',[.50,.54,.56])):
  i=M.poe(t,x,z,yw,Y0,c);LOOT+=[M.itens(i)[:3]] if len(M.tp(t)['itens'])>2 else []
  if (x,z)==(36,-61): ESC=i
  w=M.tp(t)['d']/2+2.4;s=math.cos(yw);luz(x,z+s*w,R.choice([SOD,LED]),1.6,15)
  if t=='hangar': luz(x,z,LED,1.8,20)
PONTOS[0]=[[round(v,2) for v in M.itens(ESC)[4]]];PONTOS[0][0][1]=Y0+.17
for a,b in((-180,-84),(-84,-84),(-60,-60),(60,-74)): M.poe('guarita',a,b,R.choice([0,1.57,3.14]),Y0,[.45,.47,.48])
# ---- portão norte, muro e estrada ----
for x in np.arange(-201,202,6.): 
  if not 50<x<70: M.poe('alamb',x,-146,0,Y0,B,B,False)
for z in np.arange(-143,61,6.):
  for s in(-1,1): M.poe('alamb',s*203,z,math.pi/2,Y0,B,B,False)
M.poe('guarita',47,-140,0,Y0,[.5,.5,.5]);M.poe('guarita',74,-141,0,Y0,[.5,.5,.5]);FIM=(60.,-151.)
for k in range(3): M.ob('barreira',54.5,-138+k*4,1.57,1,Y0);M.ob('barreira',65.5,-138+k*4,1.57,1,Y0)
for x in np.arange(-196,200,9.): [M.poe('fxtra',x,z,math.pi/2,Y0,B,B,False) for z in(-34,-130,46)]
for z in np.arange(-126,-40,9.): [M.poe('fxtra',x,z,0,Y0,B,B,False) for x in(-62,60)]
# ---- postes, carga solta, veículos ----
for x in(-150,-106,-62,-18,26,60,104,148,190):
  for z,c in((-34,LED),(44,LED),(-84,SOD),(-130,SOD)): M.poe('posteB',x+1.5,z+(5.6 if z<0 else 6.6),0,Y0,B,B,False);luz(x+1.5,z+(5.6 if z<0 else 6.6),c,2.7,27)
for x0,x1 in PATIO:
  for x in np.arange(x0+12,x1,34): M.poe('posteA',x,14.2,0,Y0,B,B,False);luz(x,16.2,LED,1.7,17);M.poe('posteA',x+14,-16.2,math.pi,Y0,B,B,False);luz(x+14,-18.2,SOD,1.7,17)
for a,b in((0,-210),(60,-176),(60,-215)): M.poe('posteA',a+5,b,-math.pi/2,None,B,B,False);luz(a+3,b,SOD,1.6,18)
L1=['caixote','caixamilitar','barrilferr','barrilazul','pneu','galao','cimento','caixa2','gerador','caixa_papelao','utilidade']
for x,z,n in((-150,-44,6),(-118,-46,5),(-84,-52,5),(-48,-46,6),(-16,-45,5),(22,-46,5),(52,-50,4),(-150,-116,5),(-112,-118,5),(-50,-118,6),(0,-118,5),(30,-116,4),(96,-50,6),(142,-50,5),(100,-96,5),(140,-98,5),(-170,48,5),(-96,50,6),(-20,52,5),(46,53,5),(84,50,5),(150,52,6),(66,8,4),(-62,-2,4),(-66,-100,5),(60,-104,4),(-188,0,4),(188,2,4)): M.monte(L1,x,z,2.6,n,Y0)
for x,z in((-142,-45),(4,-44),(108,-46),(-108,51),(62,53),(-54,-112),(136,-94)): [M.ob('barrilverm',x+R.uniform(-.9,.9),z+R.uniform(-.9,.9),0,1,Y0) for _ in range(4)]
for x,z,yw,n in((-62,-52,0,'carro2'),(58,-88,0,'carro1'),(-90,-128,1.57,'carro2'),(120,-131,1.5,'carro0'),(-26,-37,1.6,'carro2'),(150,44,1.5,'carrocapa'),(-70,24,.1,'carroqueimado'),(40,-78,1.5,'carro0'),(-118,44.5,1.6,'carro2'),(14,-131,1.5,'carro1')): M.ob(n,x,z,yw,1,Y0)
for x,z in((48,-54),(-66,-30),(66,30),(-100,-46),(150,-44),(20,-48),(-24,48)): M.ob(R.choice(MOTOS[:4]),x,z,R.uniform(0,6),1,Y0)
for x,z,yw in((8,46,.1),(30,44,-.2),(44,50,.9),(-8,50,-.6),(20,-72,1.5),(54,-62,1.57),(-46,-36,0),(70,-36,0),(-70,44,.3),(84,38,-.1),(52,-132,.5),(70,-131,-.4)): M.poe('trincheira',x,z,yw,Y0)
# quebra-mar: pedras dos dois lados e trilha no meio
for a,b in QB:
  if b<67: continue
  for s in(-1,1):
    for _ in range(2):
      d=R.uniform(5.6,9.5);k=R.uniform(0,6.28);x,z=a+math.cos(k)*.6,b+math.sin(k)*.6;i=int(np.argmin(np.hypot(QB[:,0]-a,QB[:,1]-b)));t=QB[min(i+1,len(QB)-1)]-QB[max(i-1,0)];t/=np.linalg.norm(t);x,z=x-t[1]*s*d,z+t[0]*s*d;M.PL.setdefault(R.choice(['pedra4','pedra5','pedra1']),[]).append((x,float(M.alt(x,z))-.25,z,R.uniform(0,6),R.uniform(.7,1.25)))
M.pinta(7,QB,2.6,1.,1.);M.trilho(QB,2.4);luz(-180,70,SOD,1.5,16);M.poe('posteA',-177.6,64.5,math.pi,Y0,B,B,False)
for k,c in((.22,LED),(.42,SOD),(.62,LED),(.82,SOD)):
  i=int(k*(len(QB)-1));t=QB[i+1]-QB[i-1];t/=np.linalg.norm(t);x,z=QB[i]+np.array([-t[1],t[0]])*2.9;M.poe('posteA',float(x),float(z),math.atan2(-t[0],-t[1])-math.pi/2,None,B,B,False);luz(float(QB[i][0]),float(QB[i][1]),c,1.8,17)
INI=(float(QB[-2][0]),float(QB[-2][1]));d=QB[-7]-QB[-2];IYAW=math.atan2(-d[0],-d[1])
# cobertura no quebra-mar: blocos e caixas de um lado e do outro
for j,k in enumerate(np.arange(.14,.97,.105)):
  i=int(k*(len(QB)-1));t=QB[min(i+1,len(QB)-1)]-QB[i-1];t/=np.linalg.norm(t);s=1 if j%2 else -1;x,z=QB[i]+np.array([-t[1],t[0]])*1.5*s;yw=math.atan2(-t[0],-t[1]);M.poe('trincheira',float(x),float(z),yw,None) if j%3 else [M.ob('barreira',float(x+t[1]*o),float(z-t[0]*o),yw,1) for o in(-.6,1.1)]
# cidade e morro do outro lado: luzes longe
for _ in range(150):
  x,z=R.uniform(-470,470),R.uniform(-420,-190)
  if abs(x-60)<14: continue
  M.poe(R.choice(['torre%d'%R.randrange(12),'torre%d'%R.randrange(12),'alto%d'%R.randrange(4)]),x,z,R.choice([0,math.pi/2]),None,R.choice([[.80,.78,.72],[.72,.70,.68],[.66,.72,.76]]))
for _ in range(500):
  x,z=R.uniform(-500,500),R.uniform(-480,-172)
  if abs(x-60)>9 and M.livreCaixa(x,z,1): M.pl(R.choice(['figueira','amendoeira']),x,z,R.uniform(.7,1.3))
# ---- onde se anda ----
M.trilho([(-200,-34),(200,-34)],4);M.trilho([(-200,46),(200,46)],5);M.trilho([(60,-150),(60,46)],4);M.trilho([(-62,-140),(-62,46)],4);M.trilho([(-200,-130),(200,-130)],4)
lim_=np.zeros((1024,1024),'u1');cv2.fillPoly(lim_,[np.array([(x+512,z+512) for x,z in((-201,-144),(50,-144),(50,-158),(70,-158),(70,-144),(201,-144),(201,CZ+1),(-201,CZ+1))]).round().astype(np.int32)],1);cv2.polylines(lim_,[np.array([(x+512,z+512) for x,z in QB]).round().astype(np.int32)],False,1,19)
cv2.rectangle(lim_,(int(24+512-45),int(CZ+512)),(int(24+512+45),int(CZ+512+20)),1,-1);M.limite(mask=lim_);M.mascara();M.custo(1.5);CHEF=(20.,50.)
M.rotas([[PONTOS[0][0][::2]],[PONTOS[1][k][::2] for k in(2,0,1,3)],[CHEF],[FIM]],INI)
for c in CONT:
  if c[3]==2: ALT.append((c[0],Y0+5.22,c[1]))
M.grupos((24,33),(2,3),62,16,6,ALT,{0:(1,2),1:(1,2),3:(2,2)})
G0=M.anel(ESC[1],ESC[3]+10,8,5,'ponto')+[g for a,b in((-5,0),(4,-1)) for p in[M.loc(ESC,a,b)] for g in[M.guarda_(*p,'ponto',None,1)] if g]
G1=sum([M.anel(p[0],p[2],9,4,'dep%d'%k) for k,p in enumerate(PONTOS[1])],[]);G2=M.anel(CHEF[0],CHEF[1],12,9,'quadra')+M.anel(50,46,7,3,'quadra')+M.anel(-14,46,7,3,'quadra')
cs=M.perto(CHEF);M.telhado=lambda c:tuple(int(60+v*190) for v in c[6]) if 'conteiner' in c[7] else (120,124,128) if c[7][:4]!='alto' else (150,146,140)
M.salva(dict(ini=list(INI),iniYaw=IYAW,fim=list(FIM),pontos=PONTOS,guardas={0:G0,1:G1,2:G2},chefe=['x',(cs[1]+.5)*E-512,Y0,(cs[0]+.5)*E-512,math.pi],casas=[l[:3] for l in LOOT if len(l)>=3],carroFim=[66,-155.5,.2],tropa=[[55,-153,.1],[58,-155.5,-.2],[63.6,-152.2,.3]],lampadas=M.brilhos(),bic=dict(rott=[[30,-44],[-120,-30],[-30,30],[110,30],[60,-90],[-150,20]])),
  [['Quebra-mar',-150,130,24],['Pátio de contêineres',-120,0,40],['Galpões',-130,-80,34],['Cais do navio',24,48,34],['Portão',60,-140,20]])
