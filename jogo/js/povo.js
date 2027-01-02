// Moradores, reféns e os sons do dia a dia do morro. Morador grita, se abaixa e morre se levar tiro.
import {hip,lim,sorte,escolhe,PI,TAU,amort,angDif,MIS} from './nucleo.js';
import {altura,W,limite,esfera} from './mundo.js';
import {piso,livre,livreEntre} from './fisica.js';
import {Cam} from './motor.js';
import {Corpo,acertaCorpo} from './gente.js';
import {J,ambiente} from './jogo.js';
import * as BI from './bichos.js';
import * as F from './efeitos.js';
import * as S from './som.js';
let L=[],REF=[],D=null,tF=0,tA=4,tOvo=70,ovo=null,cb={},nFog=0,tFog=0,lojas=[],salvos=0;
const COR=[[.10,.22,.62],[.70,.10,.09],[.60,.56,.48],[.06,.06,.07],[.08,.40,.20],[.70,.42,.05],[.25,.25,.30],[.42,.10,.45],[.05,.42,.50],[.75,.35,.45]];
const VOZ={h:{medo:['m0','m1','m2'],fala:['m3','m4','m5','m6']},m:{medo:['f0','f1','f2','f5'],fala:['f3','f4','f6','f2']}};
const som=(q,n,v=1.15,max=42)=>S.toca(n,{x:q.x,y:q.y+1.5,z:q.z,v,max,ref:6,r:.95+(q.i%5)*.025});
function novo(i,x,y,z,yaw,tipo,dentro){const c=new Corpo(),sx=(i*7+3)%5<2?'m':(i%3?'h':'m');c.povo=sx;c.tom=.10+.85*((i*.618+.13)%1);c.cor=COR[(i*7+2)%COR.length];c.semArma=true;c.vis=false;const q={i,sx,c,x,y,z,yaw,y0:yaw,tipo,dentro:!!dentro,est:'calmo',tE:Math.random()*4,casa:[x,z],v:0,vida:55,tV:Math.random()*20,falou:false,d:99};base(q,.01);return q}
function base(q,d=.35){q.est='calmo';if(q.tipo!==1)q.y=piso(q.x,q.y+.5,q.z,0,.16);q.c.muda(q.tipo===1?'sentado':q.tipo===3?'preso':'calmo',d)}
export function iniciaPovo(d,cbs,sv){D=d;cb=cbs;L=[];REF=[];tF=0;tA=5;tOvo=45+Math.random()*50;ovo=null;nFog=0;salvos=0;let i=0;for(const g of D.gente||[]){let[x,y,z,yaw,t,de]=g;y=piso(x,y+1.5,z,0,.2);if(t!==1&&!livre(x,z,.26,y+.4,y+1.6))continue;L.push(novo(i++,x,y,z,yaw,t,de))}
  (D.refens||[]).forEach((r,k)=>{const p=r.it[0],y=piso(p[0],r.y+.8,p[2],0),q=novo(200+k*3,p[0],y,p[2],Math.atan2(-(r.porta[0]-p[0]),-(r.porta[1]-p[2])),3,true);q.ref=k;q.solto=!!sv?.ref?.[k];q.r=r;if(q.solto)q.tipo=0;base(q,.01);REF.push(q);L.push(q)});
  lojas=D.lojas||[]}
export const Refens=()=>REF;export const Povo=()=>L;
function medo(q,x,z,t=6){if(q.tipo===3||q.morto)return;if(q.est!=='medo'){q.est='medo';q.c.muda('agacha',.28);q.y=piso(q.x,q.y+.9,q.z,0,.34);q.yaw0=q.yaw;if(J.t-tF>1.1&&q.d<34){tF=J.t;som(q,'v_'+escolhe(VOZ[q.sx].medo),1.3)}}q.tE=t+Math.random()*5}
export function assustaPovo(x,z,r){for(const q of L)if(!q.morto&&(q.est!=='medo'||q.tE<3)){const d=hip(q.x-x,q.z-z);if(d<r)medo(q,x,z)}}
// a bala acerta o corpo de verdade: cabeça mata na hora, o resto depende da arma
export function balaPovo(ox,oy,oz,dx,dy,dz,mx,b){if(b.p!==J.eu)return -1;let best=mx,a=null,zo=1;for(const q of L){if(q.d>90||!q.c.vis)continue;const px=q.x-ox,py=q.y+.7-oy,pz=q.z-oz,t=lim(px*dx+py*dy+pz*dz,0,best);if((px-dx*t)**2+(py-dy*t)**2+(pz-dz*t)**2>2.2)continue;const r=acertaCorpo(q.c,ox,oy,oz,dx,dy,dz,best);if(r&&r[0]<best){best=r[0];a=q;zo=r[1]}}if(!a)return -1;
  const x=ox+dx*best,y=oy+dy*best,z=oz+dz*best;F.impacto(x,y,z,-dx,-dy,-dz,9);S.toca('i_carne'+(Math.random()*3|0),{x,y,z,v:.7,ref:4,max:50});if(a.morto){a.c.bon?.empurra(x,y,z,dx,dy,dz,3);return best}
  a.vida-=(b.a.dano||30)*(zo===0?9:zo===2?.6:1.2);if(zo===0)F.cabeca(x,y,z,dx,dy,dz);if(a.vida<=0)mata(a,{hx:x,hy:y,hz:z,dx,dy,dz,cab:zo===0,forte:b.a.bagos?1.5:lim((b.a.dano||30)/34,.7,2.2)},zo!==0);else{medo(a,ox,oz,9);if(J.t-tF>.3){tF=J.t;som(a,'v_'+escolhe(VOZ[a.sx].medo),1.4)}}return best}
function mata(q,im,grito){if(q.morto)return;q.morto=true;q.est='morto';q.v=0;q.c.cai({y:q.y,yaw:q.yaw,vx:0,vy:0,vz:0,...im});if(grito&&J.t-tF>.5){tF=J.t;som(q,'v_'+(q.sx==='m'?'f0':'m0'),1.2)}S.toca('aterrissa',{x:q.x,y:q.y,z:q.z,v:.7,max:40,at:.5});if(q.ref!==undefined&&!q.solto)cb.refemMorto?.()}
export function atropelaPovo(x,y,z,dx,dz,v){let n=0;for(const q of L){if(q.morto||q.ref!==undefined&&!q.solto||Math.abs(q.y-y)>1.3||hip(q.x-x,q.z-z)>.8)continue;mata(q,{dx,dz,forte:1+v*.05,vx:dx*v*.5,vz:dz*v*.5},true);n++}return n}
export function ondaPovo(x,y,z,r){for(const q of L){if(q.morto)continue;const dx=q.x-x,dy=q.y+.8-y,dz=q.z-z,d=hip(dx,dy,dz)||1;if(d<r*.62&&livreEntre(x,y+.4,z,q.x,q.y+.9,q.z))mata(q,{dx:dx/d,dz:dz/d,forte:2.6-d/r},false)}}
export function reviveRefens(){for(const q of REF)if(q.morto&&!q.solto){q.morto=false;q.vida=55;q.est='calmo';q.c.bon=null;q.c.est='';base(q,.01)}}
function anda(q,dt,dir,v){for(const g of[0,.45,-.45,1,-1,1.7,-1.7,2.6]){const a=dir+g,ax=q.x-Math.sin(a)*.5,az=q.z-Math.cos(a)*.5,y=piso(ax,q.y+.1,az,.55,.1);if(Math.abs(y-q.y)>.6||!livre(ax,az,.24,y+.4,y+1.6)||limite(ax,az)<1.5)continue;q.x-=Math.sin(a)*v*dt;q.z-=Math.cos(a)*v*dt;q.yaw+=angDif(q.yaw,a)*(1-Math.exp(-5*dt));q.v=v;if(g)q.dir=a;return true}q.v=0;return false}
export function rodaPovo(dt){const p=J.eu;if(!p||!D)return;const t=J.t;if(t-p.tiro<.12)assustaPovo(p.x,p.z,26);else for(const b of J.pes)if(b.ia&&b.vivo&&t-b.tiro<.08){assustaPovo(b.x,b.z,18);break}
  for(const q of L){const dx=p.x-q.x,dz=p.z-q.z,d=hip(dx,dz),dy=Math.abs(p.y-q.y);q.d=d;q.v=0;if(d>70||q.morto)continue;q.tE-=dt;q.tV-=dt;
    if(q.ref!==undefined&&!q.solto){if(d<30&&q.tV<=0){q.tV=6+Math.random()*7;som(q,q.sx==='m'?'v_r0':'v_r1',1.25,38)}continue}
    if(q.est==='medo'){if(q.tE<=0&&t-p.tiro>6)base(q,.5);continue}
    if(q.tipo===2||q.livreJa){if(q.pausa>0){q.pausa-=dt;if(q.pausa<=0)q.c.muda('chao',.3)}else{q.c.muda('chao',.3);q.dir??=q.yaw;if(!anda(q,dt,q.dir,1.05))q.dir+=2.4;if(q.tE<=0){q.tE=5+Math.random()*9;const h=hip(q.casa[0]-q.x,q.casa[1]-q.z);q.dir=h>16?Math.atan2(-(q.casa[0]-q.x),-(q.casa[1]-q.z)):q.dir+sorte(1.2,-1.2);if(Math.random()<.4){q.pausa=2+Math.random()*5;q.c.muda('calmo',.4)}}const h=piso(q.x,q.y+.1,q.z,.5,.1);q.y=amort(q.y,h,14,dt)}}
    // cumprimenta quem chega perto e acompanha com a cabeça
    const a=angDif(q.yaw,Math.atan2(-dx,-dz));q.c.olha=amort(q.c.olha||0,d<7&&dy<2&&Math.abs(a)<1.5?lim(a,-1.1,1.1):q.tipo===1?0:Math.sin(t*.4+q.i)*.35,4,dt);
    if(d<3.4&&dy<1.6&&!q.falou&&t-tF>7&&t-p.tiro>5&&livreEntre(p.x,p.y+1.5,p.z,q.x,q.y+1.2,q.z)){q.falou=true;tF=t;som(q,'v_'+escolhe(VOZ[q.sx].fala),1.2,30);if(q.tipo===2){q.pausa=3.5;q.c.muda('calmo',.3)}}
    // não deixa o jogador atravessar a pessoa
    if(d<.46&&dy<1.4&&q.tipo!==1){const l=d||1,x=q.x-dx/l*(.46-d),z=q.z-dz/l*(.46-d);if(livre(x,z,.24,q.y+.5,q.y+1.5)){q.x=x;q.z=z}}}
  ambienteSom(dt,p,t)}
// solta o refém: chegar perto com a casa limpa
export function soltaRefem(dt){const p=J.eu;for(const q of REF){if(q.solto||q.morto||q.d>2.3||Math.abs(p.y-q.y)>1.3)continue;if(J.pes.some(b=>b.vivo&&b.ia?.g==='ref'+q.ref&&hip(b.x-q.x,b.z-q.z)<9)){cb.aviso?.('Limpe a casa antes de soltar',.6);return null}q.sol=(q.sol||0)+dt;cb.aviso?.('Soltando…',.3);if(q.sol<1.1)return null;q.solto=true;q.tipo=0;q.livreJa=true;q.pausa=4;q.casa=q.r.porta;q.c.muda('calmo',.8);q.falou=true;som(q,q.sx==='m'?'v_r2':'v_r3',1.4,40);return q}return null}
// ---- o barulho do morro: galo, riso, bebê, moto, carro do ovo, rádio na venda e fogos de aviso ----
function longe(p,a,b){const g=Math.random()*TAU,r=a+Math.random()*(b-a),x=p.x+Math.cos(g)*r,z=p.z+Math.sin(g)*r;return{x,z,y:altura(x,z)+2}}
export function avisaFogos(){nFog=9;tFog=.6}
function ambienteSom(dt,p,t){if(MIS!==1){tA-=dt;if(tA<=0){tA=5+Math.random()*9;const q=longe(p,24,70),o=(n,v,max=110)=>S.toca(n,{...q,v,max,ref:14,r:.92+Math.random()*.16}),r=Math.random();if(MIS===2){if(r<.3)o('asas',.7);else if(r<.5)o('galo'+(Math.random()*2|0),.35)}else if(MIS===3){if(r<.3)o('sirene',.35,160);else if(r<.55)o('buzina',.5,150);else if(r<.7)o('cao'+(Math.random()*4|0),.6);else if(r<.85)o('moto',.7,130)}else{if(r<.3)o('i_metal'+(Math.random()*3|0),.6);else if(r<.5)o('cao'+(Math.random()*4|0),.6);else if(r<.62)o('buzina',.3,160)}}S.laco('pagode',0);return}tA-=dt;if(tA<=0){tA=3.5+Math.random()*6.5;const calmo=t-p.tiro>8,r=Math.random(),q=longe(p,18,55),o=(n,v,max=90)=>S.toca(n,{...q,v,max,ref:14,r:.92+Math.random()*.16});if(r<.16)o('galo'+(Math.random()*2|0),.9,110);else if(r<.30)o('cao'+(Math.random()*4|0),.8,100);else if(r<.42)o('moto',.9,120);else if(calmo&&r<.56)o('riso'+(Math.random()*2|0),.7,60);else if(r<.66)o('bebe',.55,60);else if(calmo&&r<.72)o('tosse',.6,45);else if(calmo&&r<.80)o('gato0',.5,50);else if(calmo&&r<.88)o('galinha'+(Math.random()*3|0),.6,50)}
  // carro do ovo passando
  tOvo-=dt;if(tOvo<=0){tOvo=100+Math.random()*90;ovo={x:p.x-60,z:Math.min(200,p.z+45),n:Math.random()<.7?'v_o1':'v_o2',k:2,t:0}}if(ovo){ovo.t-=dt;ovo.x+=dt*7;if(ovo.t<=0){if(ovo.k--<=0)ovo=null;else{ovo.t=(W.D.som.historia[ovo.n]?.[1]||6)+1.2;S.toca(ovo.n,{x:ovo.x,y:altura(ovo.x,ovo.z)+2,z:ovo.z,v:1.5,ref:18,max:130})}}}
  let m=99;for(const l of lojas){const d=hip(l[0]-Cam.x,(l[1]+1.2-Cam.y)*2,l[2]-Cam.z);if(d<m)m=d}S.laco('pagode',m<34?(1-m/34)**1.6*.42:0);
  if(nFog>0){tFog-=dt;if(tFog<=0){tFog=.16+Math.random()*.5;nFog--;const f=D.fogos[Math.random()*D.fogos.length|0],x=f[0]+sorte(5,-5),y=f[1]+16+Math.random()*10,z=f[2]+sorte(5,-5);S.toca('fogos'+(Math.random()*2|0),{x,y,z,v:1.6,ref:40,max:420});F.placa2('brilho',x,y,z,2.4,8,6,3,-1);for(let k=0;k<14;k++)F.part('faisca',x,y,z,sorte(9,-9),sorte(9,-9),sorte(9,-9),.5,.10,.03,8,5,1.8,-1,.8,1.2,3);for(let k=0;k<3;k++)F.part('nuvem',x,y,z,sorte(1,-1),.3,sorte(1,-1),2.4,.8,2.6,1.3,1.3,1.3,.5,0,1,-.02,.4)}}}
export function preparaPovo(l,dt){let n=0;for(const q of L){const d=hip(q.x-Cam.x,q.y+1-Cam.y,q.z-Cam.z),c=q.c;c.vis=false;if(c.bon&&!c.bon.dorme&&d<90)c.bon.passo(0);if(d>(q.dentro?26:75)||n>26||(d>5&&!esfera(q.x,q.y+1,q.z,2)))continue;n++;c.vis=true;const g=d>30?2:1;q.fr=(q.fr||0)+1;c.anima(dt,q.v,0,false,0);const s=q.tipo===1&&q.est!=='medo';c.coloca(q.x,q.y-(s&&!q.morto?.40:0),q.z,q.yaw);q.tAm=(q.tAm||0)-1;if(q.tAm<=0){q.tAm=40;q.am=ambiente(q.x,q.y+1,q.z)}c.amb=q.am;l.push(c)}}
export const _povo=()=>({L,REF});
