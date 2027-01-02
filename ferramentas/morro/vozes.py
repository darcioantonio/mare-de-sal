# Vozes da missão 1, geradas com Kokoro TTS (Apache 2.0). uso: vozes.py modelo.onnx voices.bin
import sys,os,json,subprocess,re
import numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../jogo');K=Kokoro(sys.argv[1],sys.argv[2]);v=K.get_voice_style
mix=lambda *a:sum(v(n)*w for n,w in a)
# quem fala: timbre, velocidade, tom (1 = normal), efeito
Q={'p':(mix(('pm_alex',.7),('am_michael',.3)),1.14,.97,'radio'),'c':(v('pf_dora'),1.08,1.0,'radio'),'e':(mix(('pm_alex',.6),('am_fenrir',.4)),1.10,.93,''),'g':(mix(('pm_alex',.8),('am_puck',.2)),1.22,1.10,''),'k':(mix(('pm_santa',.6),('am_onyx',.4)),1.02,.88,'grito'),
 'j':(mix(('pm_alex',.45),('am_onyx',.55)),1.05,.92,'grito'),'u':(mix(('pm_santa',.5),('am_michael',.5)),.98,1.0,''),'l':(mix(('pm_santa',.7),('am_fenrir',.3)),1.04,.84,'grito'),
 'a':(mix(('pm_alex',.7),('am_eric',.3)),1.22,1.04,'grito'),'b':(mix(('pm_santa',.6),('am_puck',.4)),1.22,1.06,'grito'),'d':(mix(('pm_alex',.4),('am_fenrir',.6)),1.18,.95,'grito'),
 'm':(mix(('pm_santa',.75),('am_adam',.25)),1.12,1.0,''),'f':(mix(('pf_dora',.7),('af_bella',.3)),1.12,1.03,''),'o':(mix(('pm_alex',.8),('am_onyx',.2)),1.05,1.0,'falante')}
F=[l.split('|') for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'falas.txt'),encoding='utf8').read().strip().split('\n')]
SR=24000;OUT=[];ix={};t=.12;OUT.append(np.zeros(int(.12*SR)));LEG={}
def passa(x,lo,hi): X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);g=1/(1+(lo/np.maximum(f,1))**6)*1/(1+(f/hi)**6);return np.fft.irfft(X*g,len(x))
rng=np.random.default_rng(2)
for n,q,txt in F:
  vo,vel,tom,ef=Q[q];x,sr=K.create(txt,voice=vo,speed=vel/ (1 if tom==1 else 1),lang='pt-br');x=np.asarray(x,float).ravel()
  e=np.abs(x)>.012;i=np.where(e)[0];x=x[max(0,i[0]-600):i[-1]+1500]
  if tom!=1: k=np.arange(0,len(x)-1,tom);x=np.interp(k,np.arange(len(x)),x)
  if ef=='radio': x=passa(x,380,3100);x=np.tanh(x/np.abs(x).max()*3.2)*.55;x+=rng.normal(0,.010,len(x));b=int(.05*SR);x=np.r_[rng.normal(0,.05,b)*np.hanning(b),x,rng.normal(0,.06,b)*np.hanning(b)];x=passa(x,320,3400)
  elif ef=='falante':
    x=passa(x,420,3600);x=np.tanh(x/np.abs(x).max()*4)*.5;y=np.zeros(len(x)+int(.5*SR))
    for a,g_ in((0,1),(.09,.42),(.19,.28),(.31,.16)): k=int(a*SR);y[k:k+len(x)]+=x*g_
    x=y
  elif ef=='grito': x=np.tanh(x/np.abs(x).max()*2.4)*.8;x=x+.25*passa(x,1400,5200)
  x=x/np.sqrt((x**2).mean())*.13;x=np.tanh(x*1.15);x[:200]*=np.linspace(0,1,200);x[-400:]*=np.linspace(1,0,400);d=len(x)/SR;ix['v_'+n]=[round(t,5),round(d,5),0];LEG[n]=[q,txt];OUT+=[x,np.zeros(int(.12*SR))];t+=(len(x)+int(.12*SR))/SR
# batida do baile, feita aqui: tambor grave e palma seca num ritmo de funk
bpm=130;s=60/bpm/4;N=32;b=np.zeros(int(N*s*SR))
def bate(i,x,g):
  a=int(i*s*SR);n=min(len(x),len(b)-a);b[a:a+n]+=x[:n]*g
tt=np.arange(int(.32*SR))/SR;bum=np.sin(2*np.pi*(46*tt+22*np.exp(-tt*28)/-28*-1))*np.exp(-tt*9);tq=np.arange(int(.10*SR))/SR;tac=(rng.normal(0,1,len(tq))*np.exp(-tq*55)+np.sin(2*np.pi*310*tq)*np.exp(-tq*38))*.6;tom=lambda f:np.sin(2*np.pi*f*tt)*np.exp(-tt*17)
for c in range(2):
  for i in(0,6,10,): bate(c*16+i,bum,.9)
  for i in(3,7,12,15): bate(c*16+i,tac,.55)
  for i,f in((4,190),(8,150),(9,150),(14,220)): bate(c*16+i,tom(f),.5)
b=np.tanh(b*1.3)*.55;OUT+=[b,b[:int(.3*SR)]];ix['baile']=[round(t,5),round(len(b)/SR,5),0];t+=len(b)/SR+.3
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'bichos_som.py')).read())
w='/tmp/hist.wav';sf.write(w,np.concatenate(OUT),SR);subprocess.check_call(['ffmpeg','-y','-loglevel','error','-i',w,'-ac','1','-ar','32000','-b:a','72k',J+'/som/historia.mp3'])
p=J+'/dados/som.json';S=json.load(open(p));S['historia']=ix;json.dump(S,open(p,'w'),separators=(',',':'));json.dump(LEG,open(J+'/dados/falas.json','w'),ensure_ascii=False,separators=(',',':'));print(len(F),'falas',round(t),'s',os.path.getsize(J+'/som/historia.mp3')//1024,'KB')
