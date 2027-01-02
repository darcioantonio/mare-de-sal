// Andar de moto no morro: qualquer moto parada no beco serve. Sobe com E, acelera, tomba na curva, bate, atropela.
import {hip,lim,mix,amort,PI,M4,Q,angDif} from './nucleo.js';
import {C} from './cena.js';
import {altura} from './mundo.js';
import {piso,livre,livreEntre,raio,R} from './fisica.js';
import {Cam,E} from './motor.js';
import {VM} from './armas.js';
import {I,Aj,usou,vibra,soltaMira} from './entrada.js';
import {J,moveCorpo,ambiente,fere} from './jogo.js';
import {barulho} from './bots.js';
import {pega1} from './veiculos.js';
import {Eu as K} from './jogador.js';
import * as F from './efeitos.js';
import * as PV from './povo.js';
import {soltos,montaPeca,largaPeca} from './solto.js';
import {toca,laco} from './som.js';
// final: km/h · vel: m/s · guidão: metade da largura, altura, distância do meio · banco: altura, distância · som
const TM={moto_cg:{n:'CG 125',v:17.5,a:7.2,g:[.31,1.02,.24],b:[.77,-.25],r:1.28},moto_pulsar:{n:'Pulsar 220',v:21,a:9,g:[.33,1.04,.26],b:[.80,-.24],r:1.12},moto_biz:{n:'Biz 110',v:14.5,a:6,g:[.31,1.08,.26],b:[.72,-.30],r:1.42},moto_rx:{n:'RX 100',v:18,a:8,g:[.32,1.02,.22],b:[.74,-.28],r:1.5},moto_mobi:{n:'Mobilete',v:10.5,a:4.4,g:[.29,.99,.37],b:[.80,-.34],r:1.75}};
export const MO={o:null,v:0,st:0,yaw:0,pit:0,rol:0,rpm:.2,y:0,t:0};
const pos=o=>o.b?[o.b.x,o.b.y-(o.h[1]||.5),o.b.z]:[o.x,o.y,o.z];
// a moto mais perto de quem está a pé
export function motoPerto(p){let m=null,bd=1.9;for(const o of soltos()){if(!TM[o.t]||o.quebrou)continue;const q=pos(o),d=hip(q[0]-p.x,q[2]-p.z);if(d<bd&&Math.abs(q[1]-p.y)<1.3){bd=d;m=o}}return m&&livreEntre(p.x,p.y+1.2,p.z,pos(m)[0],pos(m)[1]+1.15,pos(m)[2])?m:null}
export const nomeMoto=o=>TM[o.t].n;
export function sobeMoto(p,o){const q=pos(o);let yaw;if(o.b){const[x,y,z,w]=o.b.q;yaw=Math.atan2(2*(x*z+y*w),1-2*(x*x+y*y))-PI}else yaw=o.yaw-PI;
  montaPeca(o);Object.assign(MO,{o,T:TM[o.t],v:0,st:0,yaw,pit:0,rol:0,rpm:.75,y:q[1],t:0,sl:9,vd:3.6,vfy:undefined,po:0,bar:0,nn:0});
  let x=q[0],z=q[2];if(!livre(x,z,.26,q[1]+.5,q[1]+1.7)){x=p.x;z=p.z}p.x=x;p.z=z;p.y=piso(x,q[1]+.6,z,.2);p.vx=p.vz=p.vy=0;p.oy=0;p.chao=true;p.mo=MO;p.est='moto';p.ag=p.forcaAg=false;p.cura=0;p.auto=false;p.rec=-1;p.sobe=null;p.corpo.semArma=true;p.corpo.muda('moto',.14);p.corpo.vis=true;VM.esconde=1;VM.ads=0;VM.rec=-1;K.gr=0;soltaMira();I.tiro=false;toca('porta',{v:.3,r:1.6});MO.olha=9}
export function desceMoto(p,voa=false){const o=MO.o;if(!o)return;laco('motor',0);
  if(p.vivo&&!voa){const s=Math.sin(MO.yaw),c=Math.cos(MO.yaw);let ok=false;for(const[a,b]of[[-.75,0],[.75,0],[-.65,.6],[.65,.6],[0,1.35],[0,-1.35]]){const x=p.x+c*a+s*b,z=p.z-s*a+c*b,y=piso(x,p.y+.6,z,.2);if(Math.abs(y-p.y)<.8&&livre(x,z,.3,y+.5,y+1.7)&&livreEntre(p.x,p.y+1.1,p.z,x,y+1.1,z)){p.x=x;p.z=z;p.y=y;ok=true;break}}if(!ok)p.y+=.02}
  largaPeca(o,voa?[p.vx*.8,2.2,p.vz*.8]:null);p.mo=null;MO.o=null;if(p.vivo){p.est='chao';p.corpo.semArma=false;p.corpo.muda('chao',.1);p.vx*=.3;p.vz*=.3;K.tp=.6;VM.troca=0;VM.rec=-1;VM.ciclo=1;VM.soco=0;p.atiraEm=.3;p.pit=lim(p.pit,-.3,.3)}soltaMira()}
const mF=M4.novo(),qa=[0,0,0,1],qb=[0,0,0,1],_p=[0,0,0];
const pt=(m,x,y,z,o)=>{o[0]=m[0]*x+m[4]*y+m[8]*z+m[12];o[1]=m[1]*x+m[5]*y+m[9]*z+m[13];o[2]=m[2]*x+m[6]*y+m[10]*z+m[14];return o};
let h0=null;
export function pilota(p,dt,dx,dy){const o=MO.o,T=MO.T,c=p.corpo;MO.t+=dt;K.tp=1;K.lun=0;K.corre=false;VM.esconde=1;K.rp=K.ry=K.arp=K.ary=0;K.zoom=amort(K.zoom,1,10,dt);
  let th=I.mz;if(I.modo==='controle')th=lim(th+(I.rt||0)-(I.lt||0),-1,1);const fr=I.sobe||I.tiro&&I.modo==='mouse'&&false;const fx=-Math.sin(MO.yaw),fz=-Math.cos(MO.yaw);
  // motor e freio; subida segura, descida embala
  let a=0;if(fr)a=-Math.sign(MO.v)*13;else if(th>.05)a=MO.v<-.2?12:T.a*th*(1-Math.max(0,MO.v)/T.v);else if(th<-.05)a=MO.v>.3?-13*-th:-2.6*-th*(1-Math.max(0,-MO.v)/3);else a=-MO.v*.55-Math.sign(MO.v)*Math.min(.8,Math.abs(MO.v)*2);a-=Math.sin(MO.pit)*5.5*(p.chao?1:0);const v0=MO.v;MO.v+=a*dt;if(fr&&v0*MO.v<0)MO.v=0;if(Math.abs(MO.v)<.06&&Math.abs(th)<.05)MO.v=0;
  // guidão: vira muito devagar, pouco correndo
  MO.st=amort(MO.st,I.mx,Math.abs(I.mx)>.1?7:9,dt);const av=Math.abs(MO.v),giro=-MO.st*Math.min(av*.95,2.5)/(1+Math.max(0,av-6)*.085)*Math.sign(MO.v||1);let ny=MO.yaw+giro*dt;
  // a frente da moto não entra na parede: desvia de raspão ou bate
  const s=MO.v>=0?1:-1,nariz=y=>{const X=p.x-Math.sin(y)*.72*s,Z=p.z-Math.cos(y)*.72*s,g=lim(piso(X,p.y+.75,Z,.1),p.y-.4,p.y+.75);return livre(X,Z,.2,g+.55,g+1.2)};if(!nariz(ny)){let ach=null;for(const d of[.1,.2,.32,.46,.62]){if(nariz(ny+d)){ach=d;break}if(nariz(ny-d)){ach=-d;break}}if(ach!==null&&Math.abs(ach)<.5){ny+=ach*Math.min(1,dt*11);MO.v*=Math.exp(-Math.abs(ach)*5*dt)}else if(av>.4){bateu(p,av);MO.v*=-.18}else if(ach!==null)ny+=ach*Math.min(1,dt*3);else if(MO.v*s>0)MO.v=0}
  MO.yaw=ny;const hx=-Math.sin(ny),hz=-Math.cos(ny),xa=p.x,za=p.z;p.vx=hx*MO.v;p.vz=hz*MO.v;moveCorpo(p,dt,hx*s,hz*s,Math.abs(MO.v),60);p.est='moto';const an=((p.x-xa)*hx+(p.z-za)*hz)/Math.max(dt,1e-4);if(p.bateu&&av>1&&an*s<av*.55){if(av>5)bateu(p,av-an*s);MO.v=an*.9}
  if(p.aterr>0){const q=p.aterr;p.aterr=0;if(q>4){toca('aterrissa',{v:Math.min(.8,q*.07)});MO.sac=Math.min(1,q*.06);if(q>12.5){fere(p,(q-12.5)*12+20,null,false,'queda');if(!p.vivo)return}}}
  // inclina com o chão e tomba para dentro da curva
  const y=p.y-p.oy,gr=(k)=>{const g=piso(p.x+hx*k,y+.5,p.z+hz*k,.12,.05);return Math.abs(g-y)<.75?g:y};const yf=gr(.62),yt=gr(-.62);MO.pit=amort(MO.pit,p.chao?Math.atan2(yf-yt,1.24):lim(p.vy*.03,-.25,.25),10,dt);MO.y=y+(p.chao?((yf+yt)/2-y)*.9:0);MO.yl=MO.yl===undefined||MO.t<.1?MO.y:amort(MO.yl,MO.y,22,dt);const rol=-MO.st*Math.min(.50,av*.052)*Math.sign(MO.v||1);MO.rol=amort(MO.rol,rol,6,dt);
  M4.camera(mF,p.x,MO.yl,p.z,ny,MO.pit,MO.rol);const b=o.b;Q.eixo(b.q,0,1,0,ny);Q.eixo(qa,1,0,0,MO.pit);Q.mul(qb,b.q,qa);Q.eixo(qa,0,0,1,MO.rol);Q.mul(b.q,qb,qa);Q.eixo(qa,0,1,0,PI);Q.mul(qb,b.q,qa);for(let i=0;i<4;i++)b.q[i]=qb[i];pt(mF,-o.o[0],o.o[1],-o.o[2],_p);b.x=_p[0];b.y=_p[1];b.z=_p[2];b.son=9;b.am=C&&amort(b.am??1,K.am??1,6,dt);
  // piloto: quadril no banco, mãos no guidão
  c.semArma=true;c.vis=true;c.incl=0;c.rol=0;c.dir=MO.st;c.muda('moto',.14);c.anima(Math.min(dt,.05),0,0,false,0);pt(mF,0,T.b[0],-T.b[1],_p);if(h0===null){c.coloca(0,0,0,0);h0=c.f[1]}c.coloca(_p[0],_p[1]-h0+.07,_p[2],ny);if(c.tr>=1||c.tE>.14)for(let l=0;l<2;l++){const q=l?1:-1;pega1(c,{m:mF},l,mF,q*(T.g[0]-.02),T.g[1],-T.g[2]-MO.st*q*.05,[-q,0,0],[0,-.95,.30],1.45,.62)}c.amb=b.am;
  // gente na frente
  if(av>3.4){for(const q of J.pes){if(!q.vivo||q===p||q.refem||Math.abs(q.y-p.y)>1.3)continue;const ex=q.x-p.x-hx*.5*s,ez=q.z-p.z-hz*.5*s;if(ex*ex+ez*ez>.72||J.t-(q.tAtr||-9)<.7)continue;q.tAtr=J.t;pancada(q.x,q.y,q.z,hx*s,hz*s);q.empurrao=[hx*s,hz*s,1+av*.05,J.t];q.vx=p.vx*.7;q.vz=p.vz*.7;fere(q,av*19,p,false,'atropelo',hx*s,hz*s,0);MO.v*=.72;MO.sac=.5}
    if(PV.atropelaPovo(p.x+hx*.5*s,p.y,p.z+hz*.5*s,hx*s,hz*s,av)){pancada(p.x+hx*.6*s,p.y,p.z+hz*.6*s,hx*s,hz*s);MO.v*=.75;MO.sac=.5}}
  // som, poeira e barulho que chama atenção
  const alvo=.16+Math.abs(MO.v)/T.v*.62+Math.max(0,th)*.22;MO.rpm=amort(MO.rpm,alvo,5,dt);laco('motor',.20+.16*Math.max(0,th),T.r*(.55+.95*MO.rpm));if((MO.po-=dt)<=0&&av>3&&p.chao){MO.po=.07;F.pegadaPo(p.x-hx*.7,p.y,p.z-hz*.7,.5+av*.05,p.sup<0?5:p.sup);if(fr&&av>4)toca('desliza',{v:.25})}if((MO.bar-=dt)<=0){MO.bar=1.1;barulho(p,p.x,p.z,av>6?44:28)}
  usou('pula');usou('ag');usou('tiro');usou('placa');usou('kit');usou('bag');if(usou('soco')||usou('gran')){toca('buzina',{v:.5,r:1.35});barulho(p,p.x,p.z,50)}
  // olhar: volta para trás da moto quando o mouse para
  MO.olha=Math.abs(dx)+Math.abs(dy)>1e-4?0:MO.olha+dt;if(MO.olha>(I.modo==='mouse'?.9:.5)&&av>1.6){const q=1-Math.exp(-3*dt);p.yaw+=angDif(p.yaw,MO.yaw+(MO.v<-1.5?PI:0))*q;p.pit=amort(p.pit,-.16,1.8,dt)}p.pit=lim(p.pit,-1.1,.6);
  camera(p,dt,av);if(usou('usa')&&MO.t>.4)desceMoto(p)}
const pancada=(x,y,z,dx,dz)=>{toca('i_carne1',{x,y:y+1,z,v:1.2,ref:7,max:70,r:.7});toca('batida',{x,y:y+1,z,v:.3,ref:7,max:60,r:.9});F.impacto(x,y+1,z,dx,.3,dz,9);vibra(.7,140)};
function bateu(p,v){if(J.t-(MO.tb||-9)<.4)return;MO.tb=J.t;toca('batida',{v:lim(v*.05,.1,.7),r:1.15});MO.sac=Math.min(1,v*.07);vibra(.5,120);if(v>9){fere(p,(v-9)*3.5+6,null,false,'queda');if(p.vivo&&v>14){p.vx=-Math.sin(MO.yaw)*5;p.vz=-Math.cos(MO.yaw)*5;desceMoto(p,true)}}}
function camera(p,dt,av){const cp=Math.cos(p.pit),bx=Math.sin(p.yaw)*cp,by=-Math.sin(p.pit),bz=Math.cos(p.yaw)*cp,D=3.5+Math.min(1.4,av*.08),fx=p.x,fz=p.z;let fy=MO.yl+1.55;MO.vfy=MO.vfy===undefined?fy:amort(MO.vfy,fy,13,dt);if(Math.abs(MO.vfy-fy)>1)MO.vfy=fy;fy=MO.vfy;let d=D;
  // três raios: a câmera não raspa nas paredes do beco
  for(const[a,b]of[[0,0],[.22,0],[-.22,0],[0,.2]]){const rx=Math.cos(p.yaw)*a,rz=-Math.sin(p.yaw)*a;if(raio(fx,fy,fz,bx+rx/D,by+b/D,bz+rz/D,D+.35))d=Math.min(d,Math.max(.9,R.d-.35))}MO.vd=d<MO.vd?amort(MO.vd,d,18,dt):amort(MO.vd,d,3.2,dt);
  MO.sac=Math.max(0,(MO.sac||0)-dt*2.4);K.trT=Math.max(0,K.trT-dt*1.6);const tr=MO.sac*MO.sac*.03+K.trT*K.trT*.03+.0005*av*.08,t=J.t;Cam.x=fx+bx*MO.vd;Cam.z=fz+bz*MO.vd;Cam.y=Math.max(fy+by*MO.vd,altura(Cam.x,Cam.z)+.35);Cam.yaw=p.yaw+Math.sin(t*41)*tr;Cam.pit=lim(p.pit+Math.sin(t*37+1)*tr,-1.5,1.5);Cam.rol=MO.rol*.16+Math.sin(t*33)*tr*.7;K.fov=amort(K.fov,Aj.fov+Math.min(12,av*.6),4,dt);Cam.fov=K.fov*PI/180;C.zoom=1;K.vrol=0;
  K.ta=(K.ta||0)-dt;if(K.ta<=0){K.ta=.1;K.am=ambiente(p.x,p.y+1,p.z)}VM.amb=amort(VM.amb,K.am??1,7,dt);p.amb=VM.amb;E.exp=amort(E.exp,mix(1.55,1.18,lim((VM.amb-.05)/.55,0,1))*(E.expM||1),2.4,dt)}
