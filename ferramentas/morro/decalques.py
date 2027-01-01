# Placas, cartazes, pichações, sujeira, mofo e poças: duas folhas de decalques com transparência no canal de rugosidade.
import sys,os,random,math
import numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
F=sys.argv[1];J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../jogo/tex/');R=random.Random(4);rng=np.random.default_rng(4)
fo=lambda n,s:ImageFont.truetype(f'{F}/{n}.ttf',s)
def ruido(w,h,s): return np.asarray(Image.fromarray((rng.random((max(2,h//s),max(2,w//s)))*255).astype('u1')).resize((w,h),Image.BICUBIC))/255.
def folha(): return Image.new('RGB',(2048,2048),(128,126,120)),Image.new('L',(2048,2048),0),Image.new('L',(2048,2048),215)
def cabe(d,t,n,w,h,s=200):
  while s>10:
    f=fo(n,s);b=d.multiline_textbbox((0,0),t,font=f,align='center',spacing=s//8)
    if b[2]-b[0]<=w and b[3]-b[1]<=h: return f,b,s//8
    s-=3
  return f,b,2
def texto(d,x,y,w,h,t,n,cor,**k): f,b,sp=cabe(d,t,n,w,h);d.multiline_text((x+(w-b[2]+b[0])/2-b[0],y+(h-b[3]+b[1])/2-b[1]),t,font=f,fill=cor,align='center',spacing=sp,**k)
# folha 1: 4 x 8 células de 512 x 256
A,M,Ru=folha();D=ImageDraw.Draw(A);DM=ImageDraw.Draw(M);cel=lambda i:((i%4)*512,(i//4)*256)
def placa(i,fundo,linhas,borda=None,velha=.35,forma='ret'):
  x,y=cel(i);D.rectangle([x+8,y+8,x+503,y+247],fill=fundo);DM.rectangle([x+8,y+8,x+503,y+247],fill=255)
  if borda: D.rectangle([x+16,y+16,x+495,y+239],outline=borda,width=7)
  hh=[l[3] if len(l)>3 else 1 for l in linhas];tot=sum(hh);yy=y+24
  for l,h in zip(linhas,hh): a=208*h/tot;texto(D,x+34,yy+4,444,a-8,l[0],l[1],l[2]);yy+=a
PM,AN,LO,BA,RS,CB='PermanentMarker-Regular','Anton-Regular','Lobster-Regular','Bangers-Regular','RockSalt-Regular','CaveatBrush-Regular'
P=[((236,196,40),[('BAR DA ZEFA',AN,(190,20,20),1.5),('CERVEJA  •  SINUCA  •  CALDO',AN,(30,30,30),.8)],(190,20,20)),
((245,245,240),[('MERCADINHO',AN,(10,70,160),1.4),('DOIS IRMÃOS',LO,(200,30,30),1)],(10,70,160)),
((20,110,60),[('MOTO TÁXI',BA,(255,225,40),1.6),('24 HORAS  •  SOBE E DESCE',AN,(255,255,255),.7)],None),
((30,30,34),[('BARBEARIA DO GEGÊ',LO,(240,200,70),1.3),('CORTE 15  •  RISCO 5',AN,(255,255,255),.8)],(240,200,70)),
((238,238,230),[('VENDE-SE\nGELADINHO',PM,(200,20,30),1.6),('tocar a campainha',PM,(20,40,140),.6)],None),
((226,220,205),[('PROIBIDO\nJOGAR LIXO',PM,(180,10,10),1.5),('o caminhão não sobe aqui',PM,(20,20,20),.6)],None),
((60,30,110),[('LAN HOUSE',BA,(80,240,255),1.4),('JOGOS  •  XEROX  •  RECARGA',AN,(255,255,255),.7)],(80,240,255)),
((250,250,250),[('ALUGA-SE',AN,(200,20,20),1.5),('quarto e cozinha  falar c/ Dona Cida',PM,(20,20,20),.6)],(200,20,20)),
((200,40,30),[('PASTEL E CALDO\nDE CANA',BA,(255,230,60),1.6)],(255,230,60)),
((245,240,220),[('CONSERTA-SE',AN,(20,60,130),1.2),('geladeira • fogão • ventilador',PM,(30,30,30),.7)],None),
((250,210,220),[('SALÃO DA PATY',LO,(170,20,90),1.4),('escova • unha • trança',LO,(110,20,70),.8)],(170,20,90)),
((230,230,225),[('CUIDADO\nCÃO BRAVO',PM,(190,10,10),1.5)],(190,10,10)),
((15,60,120),[('ASSOCIAÇÃO DE\nMORADORES',AN,(255,255,255),1.3),('MORRO DO FAROLETE',AN,(250,210,60),.7)],None),
((250,240,60),[('BAILE DO FAROLETE',BA,(210,10,80),1.4),('SÁBADO  •  QUADRA DO ALTO',AN,(20,20,20),.7)],(210,10,80)),
((235,235,230),[('ÁGUA E GÁS',AN,(10,90,170),1.4),('ENTREGO NA LAJE',PM,(200,20,20),.8)],(10,90,170)),
((90,60,40),[('AÇAÍ',BA,(250,250,250),1.6),('batido na hora',LO,(220,190,250),.8)],None)]
for i,(f,l,b) in enumerate(P): placa(i,f,l,b)
# velhice das placas
def envelhece(im,f=.5):
  a=np.asarray(im).astype(float);h,w=a.shape[:2];n=ruido(w,h,90)*.5+ruido(w,h,22)*.3+ruido(w,h,5)*.2;esc=np.clip((n-.42)*3,0,1)[...,None];a=a*(1-.40*f*esc)+np.array((92,74,52))*.40*f*esc;a*=(.86+.2*ruido(w,h,3))[...,None];return Image.fromarray(np.clip(a,0,255).astype('u1'))
A=envelhece(A,.9);D=ImageDraw.Draw(A)
# pichação (16-25): letra de mão, tinta escorrida
PX=[('FAROLETE',(20,20,24)),('É NÓIS',(170,20,30)),('PAZ',(240,240,240)),('CRIA DO MORRO',(20,40,150)),('SÓ OS CRIA',(20,20,24)),('SAUDADES\nBETINHO',(20,20,24)),('VAI DAR BOM',(230,120,20)),('RESPEITA\nA QUEBRADA',(20,90,50)),('F.D.L. 021',(20,20,24)),('AMOR',(200,30,110))]
for k,(t,c) in enumerate(PX):
  x,y=cel(16+k);im=Image.new('L',(512,256),0);d=ImageDraw.Draw(im);texto(d,24,18,464,190,t,R.choice([PM,RS,CB]),255);a=np.asarray(im.rotate(R.uniform(-5,5),Image.BICUBIC)).copy()
  for _ in range(14):
    xx=R.randrange(30,480);col=np.where(a[:,xx]>200)[0]
    if len(col): y0=col[-1];L=R.randrange(12,60);a[y0:min(255,y0+L),xx:xx+R.choice([2,3])]=230
  a=(a*np.clip(ruido(512,256,3)*1.6,.3,1)).astype('u1');A.paste(Image.new('RGB',(512,256),c),(x,y));M.paste(Image.fromarray(a),(x,y))
# 26 bandeira, 27 campanha/cartazes rasgados, 28 marcas de tiro, 29 número de casa e adesivos, 30 mural, 31 toldo listrado
x,y=cel(26);D.rectangle([x+90,y+20,x+422,y+236],fill=(0,140,60));D.polygon([(x+256,y+38),(x+402,y+128),(x+256,y+218),(x+110,y+128)],fill=(250,210,20));D.ellipse([x+196,y+68,x+316,y+188],fill=(10,40,120));M.paste(255,(x+90,y+20,x+422,y+236))
x,y=cel(27)
for a in range(5): xx=x+14+a*98;c=R.choice([(240,235,220),(250,225,60),(235,120,150),(150,210,240)]);h=R.randrange(150,220);D.rectangle([xx,y+14,xx+92,y+14+h],fill=c);texto(D,xx+6,y+20,80,h*.45,R.choice(['SHOW\nHOJE','CARRO DO\nOVO','RIFA','FRETE','CURSO\nGRÁTIS','AULA DE\nVIOLÃO']),AN,(30,30,30));[D.rectangle([xx+8,y+20+h*.5+q*12,xx+R.randrange(50,84),y+25+h*.5+q*12],fill=(90,90,90)) for q in range(int(h*.45/12))];DM.polygon([(xx,y+14),(xx+92,y+14),(xx+92,y+14+h-R.randrange(0,40)),(xx+60,y+14+h-R.randrange(0,60)),(xx+30,y+14+h),(xx,y+14+h-R.randrange(0,50))],fill=255)
x,y=cel(28)
for _ in range(15): a,b=x+R.randrange(40,470),y+R.randrange(30,225);r=R.randrange(7,13);DM.ellipse([a-r*2,b-r*2,a+r*2,b+r*2],fill=255);D.ellipse([a-r*2,b-r*2,a+r*2,b+r*2],fill=(150,142,130));D.ellipse([a-r,b-r,a+r,b+r],fill=(38,34,30))
x,y=cel(29)
for a in range(8): xx=x+12+(a%4)*124;yy=y+12+(a//4)*120;D.rectangle([xx,yy,xx+104,yy+92],fill=R.choice([(20,60,150),(240,240,235),(30,30,30),(180,30,30)]));texto(D,xx+8,yy+8,88,76,str(R.randrange(3,418)),AN,(255,255,255) if a%2 else (240,200,60));DM.rectangle([xx,yy,xx+104,yy+92],fill=255)
x,y=cel(30);D.rectangle([x,y,x+511,y+255],fill=(60,150,200));D.ellipse([x+350,y+20,x+450,y+120],fill=(255,215,60));[D.rectangle([x+q*52,y+R.randrange(110,170),x+q*52+50,y+255],fill=R.choice([(220,90,60),(240,190,70),(90,170,90),(200,80,140),(240,240,230)])) for q in range(10)];texto(D,x+20,y+20,320,90,'NOSSO MORRO',LO,(255,255,255));M.paste(255,(x,y,x+512,y+256))
x,y=cel(31);[D.rectangle([x+q*64,y,x+q*64+63,y+255],fill=(200,40,40) if q%2 else (240,238,230)) for q in range(8)];M.paste(255,(x,y,x+512,y+256))
def grava(n,A,M,Ru):
  a=np.asarray(M).astype(float)/255;r=(np.asarray(Ru).astype(float)*a).astype('u1');A.save(J+f'c{n}.webp',quality=88,method=6);z=np.full((2048,2048),128,'u1');Image.fromarray(np.concatenate([z,z,r])).resize((1024,3072)).save(J+f'n{n}.webp',quality=88,method=6)
grava(37,A,M,Ru)
# folha 2: 4 x 4 células de 512: sujeira
B,M,Ru=folha();D=ImageDraw.Draw(B);DM=ImageDraw.Draw(M);c2=lambda i:((i%4)*512,(i//4)*512)
def lixinho(i,n,tipos):
  x,y=c2(i)
  for _ in range(n):
    a,b=x+R.randrange(30,482),y+R.randrange(30,482);t=R.choice(tipos);g=R.uniform(0,6.28);co,s=math.cos(g),math.sin(g);rt=lambda P:[(a+u*co-v*s,b+u*s+v*co) for u,v in P]
    if t=='papel': q=R.randrange(12,34);w=R.randrange(8,24);P=rt([(-q,-w),(q,-w*R.uniform(.5,1)),(q*R.uniform(.6,1),w),(-q,w)]);c=R.choice([(222,218,205),(200,190,170),(235,235,232),(210,60,50),(240,200,60),(60,110,180)])
    elif t=='folha': q=R.randrange(9,20);P=rt([(-q,0),(-q*.3,-q*.42),(q,0),(-q*.3,q*.42)]);c=R.choice([(110,74,34),(140,96,44),(86,88,36),(70,50,30)])
    elif t=='copo': q=R.randrange(10,16);P=rt([(-q,-q*.6),(q,-q*.45),(q,q*.45),(-q,q*.6)]);c=(236,236,234)
    elif t=='tampa': q=6;P=[(a+q*math.cos(k),b+q*math.sin(k)) for k in range(7)];c=R.choice([(200,30,30),(30,90,170),(230,190,40),(210,210,210)])
    elif t=='bituca': P=rt([(-9,-2.4),(9,-2.4),(9,2.4),(-9,2.4)]);c=(224,214,190)
    elif t=='pedra': q=R.randrange(5,15);P=[(a+q*R.uniform(.6,1)*math.cos(k),b+q*R.uniform(.6,1)*math.sin(k)) for k in range(6)];c=R.choice([(150,140,126),(170,96,70),(120,112,104)])
    D.polygon([(u+3,v+3) for u,v in P],fill=(52,48,44));DM.polygon([(u+3,v+3) for u,v in P],fill=200);D.polygon(P,fill=c);DM.polygon(P,fill=255)
lixinho(0,46,['papel','papel','copo','tampa','bituca','bituca']);lixinho(1,90,['folha','folha','folha','bituca']);lixinho(2,60,['pedra','pedra','pedra','papel']);lixinho(3,70,['papel','folha','copo','pedra','tampa','bituca'])
def mancha(i,cor,lim_,esc=(120,40,9),rug=215,borda=.30,vert=False,forte=1):
  x,y=c2(i);n=sum(ruido(512,512,e)*w for e,w in zip(esc,(.6,.28,.12)));Y,X=np.mgrid[0:512,0:512]/511.
  d=np.hypot(X-.5,Y-.5)*2 if not vert else np.abs(X-.5)*2*.7+Y*.55;m=np.clip((n+(1-d)*.62-lim_)/borda,0,1)*forte;cc=np.array(cor)*(.75+.5*ruido(512,512,6))[...,None];B.paste(Image.fromarray(np.clip(cc,0,255).astype('u1')),(x,y));M.paste(Image.fromarray((m*255).astype('u1')),(x,y));Ru.paste(rug,(x,y,x+512,y+512))
mancha(4,(38,36,33),.66,rug=235);mancha(5,(58,46,34),.70,rug=225) # óleo, terra
mancha(6,(46,52,50),.60,rug=125,borda=.10) # poça
mancha(7,(52,70,34),.70,rug=235) # limo
for i,c in((8,(44,42,38)),(9,(60,52,40))): # mofo escorrido
  x,y=c2(i);a=np.zeros((512,512))
  for _ in range(46): u=R.randrange(6,500);w=R.randrange(5,26);L=R.randrange(110,500);X=np.arange(512);a=np.maximum(a,np.exp(-((X-u)/w)**2)[None]*np.clip((L-np.arange(512))/L,0,1)[:,None]**.7)
  a*=np.clip(ruido(512,512,12)*1.7,.25,1);B.paste(Image.new('RGB',(512,512),c),(x,y));M.paste(Image.fromarray((np.clip(a*1.15,0,1)*255).astype('u1')),(x,y))
# reboco caído mostrando tijolo (10, 11)
tj=Image.open(J+'c13.webp').convert('RGB').resize((512,512))
for i in(10,11): mancha(i,(150,120,100),.74,esc=(150,60,16),borda=.03);x,y=c2(i);B.paste(tj,(x,y))
# rachadura (12), ralo e bueiro (13), marca de pneu e pegada (14), entulho fino (15)
x,y=c2(12)
for _ in range(4):
  a,b=x+R.randrange(100,400),y+4;g=1.57
  for k in range(60): g+=R.uniform(-.5,.5);g=g*.8+1.57*.2;u,v=a+math.cos(g)*10,b+math.sin(g)*10;w=R.choice([2,3,4]);u=max(x+4,min(x+508,u));v=min(y+508,v);D.line([(a,b),(u,v)],fill=(36,32,28),width=w);DM.line([(a,b),(u,v)],fill=255,width=w);a,b=u,v
x,y=c2(13);D.rectangle([x+110,y+110,x+402,y+402],fill=(70,68,64));DM.rectangle([x+110,y+110,x+402,y+402],fill=255);[D.rectangle([x+136,y+136+q*30,x+376,y+152+q*30],fill=(16,15,14)) for q in range(8)]
lixinho(14,30,['pedra','bituca','folha']);lixinho(15,150,['pedra'])
B=envelhece(B,.35);grava(38,B,M,Ru);A.save('/tmp/a.png');B.save('/tmp/b2.png')
