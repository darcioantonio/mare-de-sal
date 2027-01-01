# Sons do morro (roda dentro do vozes.py): recortes CC0 do ESC-50/Freesound (lista em LICENCAS.md) e sons feitos aqui.
from scipy.signal import resample_poly
ESC=sys.argv[3]
def cl(n,a,b,vel=1,lo=60,hi=11000,g=.15):
  x,sr=sf.read(f'{ESC}/{n}.wav');x=x if x.ndim==1 else x.mean(1);x=x[int(a*sr):int(b*sr)];x=resample_poly(x,240,441);k=np.arange(0,len(x)-1,vel);x=np.interp(k,np.arange(len(x)),x);x=passa(x,lo,hi);return norm(x,g)
def norm(x,g=.15):
  e=np.sqrt(np.convolve(x**2,np.ones(1200)/1200,'same').max());x=np.tanh(x/(e+1e-9)*g*1.4)/1.1;n=min(len(x)//4,240);x[:n]*=np.linspace(0,1,n);m=min(len(x)//3,1200);x[-m:]*=np.linspace(1,0,m);return x
def poe(n,x,laco=False):
  global t
  ix[n]=[round(t,5),round(len(x)/SR,5),0];OUT.append(x)
  if laco: OUT.append(x[:int(.3*SR)]);t+=.3
  OUT.append(np.zeros(int(.12*SR)));t+=len(x)/SR+.12
poe('cao0',cl('dog_2-118072-A-0',.3,.75,g=.2));poe('cao1',cl('dog_1-100032-A-0',2.6,3.1,g=.2));poe('cao2',cl('dog_3-155312-A-0',0,1.15,g=.2));poe('cao3',cl('dog_1-32318-A-0',.05,.5,g=.2))
poe('rott0',cl('dog_3-144028-A-0',.25,1.5,1.0,g=.24));poe('rott1',cl('dog_2-118964-A-0',.05,.95,.92,g=.24));poe('rott2',cl('dog_2-117271-A-0',2.9,4.1,.9,g=.24));x=cl('dog_2-117271-A-0',3.3,4.5,.55,40,1500,.2);z=np.arange(len(x))/SR;poe('rosna',norm(x*(.6+.4*np.sin(2*np.pi*27*z))+.35*passa(rng.normal(0,.2,len(x)),70,420)*(.5+.5*np.sin(2*np.pi*31*z)),.2))
x=cl('dog_2-118964-A-0',.05,.40,1.1,g=.25);x[:1500]+=passa(rng.normal(0,.5,1500),300,4000)*np.exp(-np.arange(1500)/260);poe('mordida',x)
x=cl('dog_1-32318-A-0',.05,.5,1.0,500,8000,.2);k=np.cumsum(np.linspace(2.3,1.5,int(len(x)/1.95)));k=k[k<len(x)-1];poe('ganido',norm(np.interp(k,np.arange(len(x)),x),.2))
poe('galinha0',cl('hen_3-187549-A-6',2.75,3.5));poe('galinha1',cl('hen_4-232495-A-6',0,.75));poe('galinha2',cl('hen_3-171281-A-6',1.55,2.4));poe('galo0',cl('rooster_1-34119-A-1',.2,1.7));poe('galo1',cl('rooster_1-44831-A-1',.4,1.9));poe('gato0',cl('cat_2-110010-A-5',0,.6));poe('gato1',cl('cat_2-110011-A-5',0,.7))
n_=int(.8*SR);z=np.arange(n_)/SR;poe('asas',norm(passa(rng.normal(0,1,n_),250,3500)*np.clip(np.sin(2*np.pi*11*z),0,1)**2*np.exp(-z*2.4),.13))
poe('fogos0',cl('fireworks_2-117616-A-48',0,2.3,g=.24));poe('fogos1',cl('fireworks_2-117615-E-48',.3,2.6,g=.22));poe('riso0',cl('laughing_3-118487-A-26',.9,2.4));poe('riso1',cl('laughing_4-164243-A-26',.1,1.9));poe('bebe',cl('crying_baby_1-187207-A-20',.5,2.6));poe('tosse',cl('coughing_2-123896-A-24',.1,.6));x=cl('engine_3-141240-A-44',3.5,5.0,g=.18);z=np.linspace(0,1,len(x));poe('moto',x*np.clip(z*2,.15,1));poe('vidro2',cl('glass_breaking_2-141563-A-39',.2,1.3))
# pagode de rádio e um funk com melodia, compostos aqui
def toca_(B,i,x,g):
  a=int(i);n=min(len(x),len(B)-a)
  if n>0: B[a:a+n]+=x[:n]*g
def corda(f,d=.5,br=.5): # Karplus-Strong
  n=int(SR/f);b_=rng.uniform(-1,1,n);o=np.zeros(int(d*SR))
  for k in range(len(o)): o[k]=b_[k%n];b_[k%n]=(.5*(b_[k%n]+b_[(k+1)%n]))*.996
  return o
mi=lambda m:440*2**((m-69)/12);s16=60/100/4;N=int(64*s16*SR);B_=np.zeros(N);AC=[(57,60,64,67),(62,65,69,72),(55,59,62,65),(60,64,67,71)];cd={}
for c in range(4):
  for i in(0,3,6,8,11,14):
    for q_,m_ in enumerate(AC[c]): cd.setdefault(m_,corda(mi(m_+12),.35));toca_(B_,((c*16+i)*s16+.008*q_)*SR,cd[m_+12] if m_+12 in cd else cd[m_],.16)
  for i,m_ in((0,AC[c][0]-24),(6,AC[c][2]-24),(8,AC[c][0]-24),(14,AC[c][2]-24)): z=np.arange(int(.35*SR))/SR;toca_(B_,(c*16+i)*s16*SR,np.sin(2*np.pi*mi(m_)*z)*np.exp(-z*5),.5)
  for i in range(16): z=np.arange(int(.05*SR))/SR;toca_(B_,(c*16+i)*s16*SR,passa(rng.normal(0,1,len(z)),3500,9500)*np.exp(-z*70),.30 if i%4 in(0,3) else .13)
  for i in(4,12): z=np.arange(int(.3*SR))/SR;toca_(B_,(c*16+i)*s16*SR,np.sin(2*np.pi*(62*z))*np.exp(-z*8),.9)
  for i,m_ in zip((0,3,6,10,12),[(76,74,72,69,72),(74,72,69,65,69),(71,74,71,67,65),(72,71,67,64,67)][c]): toca_(B_,(c*16+i)*s16*SR,corda(mi(m_),.45),.32)
poe('pagode',norm(passa(B_,220,4200),.13),True)
s16=60/130/4;N=int(64*s16*SR);B_=np.zeros(N);b0=ix['baile'];fb=b[:len(b)];B_[:len(fb)]+=fb*.9;B_[len(fb):2*len(fb)]+=fb[:max(0,min(len(fb),N-len(fb)))]*.9
for c in range(4):
  for i,m_ in zip((0,3,6,8,11,14),[(69,69,72,71,69,67),(69,69,72,74,72,71),(65,65,69,67,65,64),(64,64,67,71,69,67)][c]): z=np.arange(int(.16*SR))/SR;toca_(B_,(c*16+i)*s16*SR,np.sign(np.sin(2*np.pi*mi(m_)*z))*np.exp(-z*9),.16)
  z=np.arange(int(.5*SR))/SR;toca_(B_,(c*16)*s16*SR,np.sin(2*np.pi*mi([45,45,41,40][c])*z)*np.exp(-z*4),.5)
poe('baile2',np.tanh(B_)*.5,True)
