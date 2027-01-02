# Vozes novas: gera só as falas de falas.txt que ainda não estão no jogo e junta no fim de historia.mp3. uso: vozes_novas.py modelo.onnx voices.bin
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
F=[l.split('|') for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../morro/falas.txt'),encoding='utf8').read().strip().split('\n')]
SR=24000;OUT=[];ix={};LEG={};p=J+'/dados/som.json';S=json.load(open(p));VE_=S['historia'];LV=json.load(open(J+'/dados/falas.json'));F=[f for f in F if 'v_'+f[0] not in VE_]
subprocess.check_call(['ffmpeg','-y','-loglevel','error','-i',J+'/som/historia.mp3','-ac','1','-ar',str(SR),'/tmp/hv.wav']);ve,_=sf.read('/tmp/hv.wav');ve=np.r_[ve,np.zeros(int(.3*SR))];OUT.append(ve);t=len(ve)/SR;print(len(F),'falas novas',flush=True)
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

w='/tmp/hist.wav';sf.write(w,np.concatenate(OUT),SR);subprocess.check_call(['ffmpeg','-y','-loglevel','error','-i',w,'-ac','1','-ar','32000','-b:a','72k','/tmp/hist.mp3'])
import shutil;shutil.copy('/tmp/hist.mp3',J+'/som/historia.mp3');VE_.update(ix);json.dump(S,open(p,'w'),separators=(',',':'));LV.update(LEG);json.dump(LV,open(J+'/dados/falas.json','w'),ensure_ascii=False,separators=(',',':'));print('pronto',round(t),'s')
