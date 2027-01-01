// Bots: enxergam, ouvem, procuram arma, fogem da maré, trocam tiro entre si e erram como gente.
import {hip,lim,mix,sorte,escolhe,PI,TAU,amort,angDif} from './nucleo.js';
import {altura,W} from './mundo.js';
import {piso,raio,R,livreEntre,folhasEntre,livre} from './fisica.js';
import {bocaCorpo} from './gente.js';
import {ARM,MUN,recargaDe} from './arsenal.js';
import {J,DIF,moveCorpo,somPasso,itensPerto,pegaAuto,pegaArma,dispara,foraDaZona,lanca,ambiente,abreCaixa,fere} from './jogo.js';
import * as F from './efeitos.js';
import {toca} from './som.js';
import {C} from './cena.js';
import {entra,saiDe,semCol,comCol,velV,maosNoComando} from './veiculos.js';
// ---- navegação em outro processo ----
let wk=null,local=null,pid=0;const pend=new Map();export const Nav={pronto:false,ms:0,n:0,max:0};
const tentaWk=(mk,D)=>new Promise((r,j)=>{let w;try{w=mk()}catch(e){return j(e)}const t=setTimeout(()=>{w.terminate();j(Error('demora'))},12000);w.onerror=e=>{clearTimeout(t);w.terminate();j(e)};w.onmessage=e=>{if(e.data.t==='pronto'){clearTimeout(t);r(w)}};w.postMessage({t:'monta',...D})});
export async function iniciaNav(D,forca){const U=n=>new URL(n,import.meta.url);try{if(forca>0)throw 0;wk=await tentaWk(()=>new Worker(U('./nav.worker.js'),{type:'module'}),D)}catch(e){try{if(forca>1)throw 0;const[a,b]=await Promise.all(['./nav.js','./nav.worker.js'].map(n=>fetch(U(n)).then(r=>r.text())));const src=a.replace(/^export /gm,'').replace(/;export /g,';')+b.replace(/^import .*$/m,'');wk=await tentaWk(()=>new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'}))),D)}catch(e2){wk=null;local=await import('./nav.js');local.criaNav(D);local.prepara()}}
  if(wk)wk.onmessage=e=>{const m=e.data;if(m.t!=='rota')return;Nav.n++;Nav.ms+=m.ms;Nav.max=Math.max(Nav.max,m.ms);const f=pend.get(m.id);pend.delete(m.id);f?.(m)};Nav.modo=wk?'separado':'junto';Nav.pronto=true}
const fila=[];function pede(a,b,c,d,f,carro=false){if(wk){const id=++pid;pend.set(id,f);wk.postMessage({t:'rota',id,a,b,c,d,carro})}else fila.push([a,b,c,d,f,carro])}
export function rodaNav(){if(local&&fila.length){const[a,b,c,d,f,k]=fila.shift();const t=performance.now(),r=(k?local.rotaCarro:local.rota)(a,b,c,d);Nav.n++;Nav.max=Math.max(Nav.max,performance.now()-t);f({p:r.p,ok:r.ok,resto:r.resto})}}
// ---- cérebro ----
const mira={p226:[2,26],m1911:[2,24],mp5a5:[4,30],shotgun:[1,13],ak47:[8,70],m4a1:[8,80],scarl:[10,90],vss:[14,110],m24:[25,220],awm:[25,260]};
const nota=a=>!a?0:({p226:1,m1911:1.3,mp5a5:4,shotgun:3.4,ak47:5,m4a1:5.2,scarl:5.6,vss:4.6,m24:4.4,awm:5.4}[a.id]+a.rar*.7);
export class Cerebro{constructor(p){this.p=p;p.ia=this;this.rota=null;this.ri=0;this.pedindo=false;this.fim=null;this.tR=0;this.alvo=null;this.vis=false;this.tV=0;this.ult=[0,0,0];this.tU=-99;this.tP=Math.random()*.4;this.susp=0;this.erroA=Math.random()*TAU;this.erro=1;this.raj=0;this.pau=0;this.est='saque';this.tE=0;this.lado=Math.random()<.5?-1:1;this.tL=0;this.alerta=-99;this.item=null;this.ruim=new Set();this.hab=.7+Math.random()*.6;this.nervo=Math.random();this.tG=20+Math.random()*30;this.preso=0;this.px=0;this.pz=0;this.tF=-99;this.tT=0;this.ag=false;this.tAg=0;this.des=null}
  vai(x,z,f=null){if(this.pedindo)return;this.pedindo=true;this.dest=[x,z];const p=this.p;pede(p.x,p.z,x,z,m=>{this.pedindo=false;this.tR=J.t;if(!m.p.length){this.rota=null;this.falhou=true;return}this.falhou=!m.ok&&!m.resto;this.rota=m.p;this.ri=0;this.resto=m.resto})}
  levou(de,dx,dz){this.alerta=J.t;this.tF=J.t;if(!this.vis||this.alvo!==de){const d=hip(de.x-this.p.x,de.z-this.p.z);if(!this.vis||d<hip(this.alvo.x-this.p.x,this.alvo.z-this.p.z)*.8){this.alvo=de;this.ult=[de.x+sorte(4,-4),de.y,de.z+sorte(4,-4)];this.tU=J.t}}if(Math.random()<.3)this.lado*=-1;if(this.p.dJ<30&&Math.random()<.16&&J.t-ultB>7){ultB=J.t;toca('v_b_tiro'+(Math.random()*2|0),{x:this.p.x,y:this.p.y+1.6,z:this.p.z,v:.7,max:35,ref:6})}}
  ouve(x,z,d){const p=this.p,q=hip(x-p.x,z-p.z);if(q>d||this.vis)return;if(Math.random()<.5*(1-q/d)+.1){this.alerta=J.t;if(q<60&&J.t-this.tU>3){this.ult=[x+sorte(7,-7),altura(x,z),z+sorte(7,-7)];this.tU=J.t;this.som=true}}}
}
let ultB=-99;const COLB=[50,100,150];
const _b=[0,0,0];
export function criaBots(){for(const p of J.pes)if(p.bot){new Cerebro(p);const a=J.av;
    // escolhe onde cair: um lugar conhecido ou uma casa solta, perto da rota
    let best=null,bn=-1e9;for(let k=0;k<7;k++){let x,z;if(Math.random()<.62){const l=escolhe(W.D.ilha.lugares),t=Math.random()*TAU,d=Math.sqrt(Math.random())*l[3];x=l[1]+Math.cos(t)*d;z=l[2]+Math.sin(t)*d}else{const h=escolhe(W.D.ilha.predios);x=h[1]+sorte(10,-10);z=h[3]+sorte(10,-10)}if(altura(x,z)<1)continue;const u=(x-a.x0)*a.dx+(z-a.z0)*a.dz,l=Math.abs((x-a.x0)*a.dz-(z-a.z0)*a.dx);if(u<150||u>a.tot-120)continue;let cheio=0;for(const q of J.pes)if(q.ia?.queda&&hip(q.ia.queda.x-x,q.ia.queda.z-z)<34)cheio++;const n=-Math.max(0,l-170)*.05-cheio*3.6+Math.random()*5;if(n>bn){bn=n;best={x,z,u}}}
    best??={x:sorte(150,-150),z:sorte(150,-150),u:a.tot*.5};p.ia.queda=best;p.ia.salta=lim(best.u-sorte(130,60),120,a.tot-130)}}
// ---- descida ----
function desce(p,dt){const q=p.ia.queda,dx=q.x-p.x,dz=q.z-p.z,d=hip(dx,dz)||1,h=piso(p.x,p.y,p.z,0),hs=p.y-Math.max(0,h);p.hs=hs;p.yaw=amort(p.yaw,p.yaw+angDif(p.yaw,Math.atan2(-dx,-dz)),3,dt);
  if(p.est==='queda'){const v=Math.min(24,d*1.2);p.vx=amort(p.vx,dx/d*v,2,dt);p.vz=amort(p.vz,dz/d*v,2,dt);p.vy=amort(p.vy,d>hs*.75?-31:-46,1.6,dt);if(hs<58+p.ia.nervo*30){p.est='para';p.corpo.muda('para',.35);p.tPara=J.t;if(p.dJ<120)toca('abre_pq',{x:p.x,y:p.y,z:p.z,v:.9,ref:14,max:150})}}
  else{const v=Math.min(13,d*.8+1);p.vx=amort(p.vx,dx/d*v,2,dt);p.vz=amort(p.vz,dz/d*v,2,dt);p.vy=amort(p.vy,d>hs*1.6&&hs<40?-4.6:-7.6,3,dt)}
  p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;if(p.y<=Math.max(-1,h)+.05){p.y=Math.max(-1,h);p.est='chao';p.chao=true;p.corpo.muda('chao',.28);p.corpo.pou=1;p.corpo.rol=0;p.pousou=J.t;p.vy=0;if(p.dJ<60)toca('aterrissa',{x:p.x,y:p.y,z:p.z,v:.8})}}
// ---- visão ----
function ve(p,q){const dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=hip(dx,dz);const ey=p.y+p.olho;const hy=q.y+q.olho;if(q.ve)semCol(q.ve);if(p.ve)semCol(p.ve);const liv=livreEntre(p.x,ey,p.z,q.x,hy,q.z)||livreEntre(p.x,ey,p.z,q.x,q.y+.75,q.z);if(q.ve)comCol(q.ve);if(p.ve)comCol(p.ve);if(!liv)return 0;const f=d>5?folhasEntre(p.x,ey,p.z,q.x,q.y+1.1,q.z):0;return f>2.1?0:1-f*.35}
const cand=[];
function percebe(b,dt){const p=b.p,D=DIF[J.dif];b.tP-=dt;if(b.tP>0)return;const pobre=nota(p.arm[0])<2&&nota(p.arm[1])<2;b.tP=.2+Math.random()*.16+(p.dJ>160?.2:0);cand.length=0;const al=J.t-b.alerta<6,a=p.a?mira[p.a.id][1]:20,vmax=p.ve?190:Math.max(75,Math.min(170,a*1.25));const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw);
  for(const q of J.pes){if(q===p||!q.vivo||q.est==='aviao')continue;const dx=q.x-p.x,dz=q.z-p.z,d=hip(dx,dz)*(q.ve?.72:1);if(d>vmax||(pobre&&d>16&&J.t-b.tF>3))continue;const c=(dx*fx+dz*fz)/(hip(dx,dz)||1);if(c<(al||p.ve||q.ve?-.4:.25)&&d>5&&q!==b.alvo)continue;if(q.bot&&b.ign===q&&J.t<b.tIgn&&d>4)continue;if(q.bot&&q!==b.alvo&&d>7&&J.t-b.tF>5&&(d>26+95*Ritmo.a||Math.random()>.10+Ritmo.a*.75))continue;cand.push([q,d*(q===b.alvo&&b.vis?.6:1)*(q===J.eu&&atacantes>=(J.dif===2?4:3)&&q!==b.alvo?2.5:1)])}
  cand.sort((x,y)=>x[1]-y[1]);let ach=null;for(let k=0;k<Math.min(3,cand.length);k++){const q=cand[k][0],v=ve(p,q);if(v<=0)continue;const d=hip(q.x-p.x,q.z-p.z);if(q===J.eu&&!(b.vis&&b.alvo===q)){ // demora mais para notar quem está quieto, agachado ou longe
      const vel=hip(q.vx,q.vz);b.susp+=.27*D.vis*v*(d<12?4:d<35?1.5:.75)*(q.ag?.5:1)*(vel>5?1.4:vel<1?.65:1)*(J.t-q.tiro<1.2?3:1)*(al?1.8:1);if(b.susp<1)continue}ach=q;break}
  if(!ach)b.susp=Math.max(0,b.susp-.12);if(ach){if(ach!==b.alvo||!b.vis){if(ach!==b.alvo||J.t-b.tU>2.5){b.tV=0;b.erro=1}b.reac=(.24+Math.random()*.28)*D.reac/b.hab;b.novo=true;if(!b.vis&&p.dJ<32&&Math.random()<.22&&J.t-ultB>8&&ach===J.eu){ultB=J.t;toca('v_b_ali'+(Math.random()*3|0),{x:p.x,y:p.y+1.6,z:p.z,v:.75,max:36,ref:6})}}b.alvo=ach;b.vis=true;b.ult[0]=ach.x;b.ult[1]=ach.y;b.ult[2]=ach.z;b.tU=J.t}else if(b.vis){b.vis=false;b.som=false}}
let atacantes=0;
// ritmo da partida: quantos deveriam estar vivos em cada momento; regula a briga entre bots, nunca contra o jogador
const META=[[0,40],[45,39],[85,34],[125,28],[165,23],[205,19],[245,16],[285,13],[325,10],[365,8],[405,6],[445,4],[485,2],[560,1]];export const Ritmo={a:.5};
function ritmo(dt){const t=J.t;let m=1;for(let i=1;i<META.length;i++)if(t<=META[i][0]){const a=META[i-1],b=META[i];m=a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0]);break}const alvo=lim(.45+(J.vivos-m)*.20,.02,1);Ritmo.a=amort(Ritmo.a,alvo,1.2,dt)}
// ---- decisão e movimento ----
export const W_={x:0,z:0,v:0};
export function segue(b,dt,vel){const p=b.p;W_.x=W_.z=0;W_.v=vel;const r=b.rota;if(!r||b.ri>=r.length){return false}let tx=r[b.ri],tz=r[b.ri+1],dx=tx-p.x,dz=tz-p.z,d=hip(dx,dz);while(d<(b.ri+2<r.length?.65:.4)){b.ri+=2;if(b.ri>=r.length){b.rota=null;return false}tx=r[b.ri];tz=r[b.ri+1];dx=tx-p.x;dz=tz-p.z;d=hip(dx,dz)}W_.x=dx/d;W_.z=dz/d;
  // trecho largo: recalcula de perto quando chega nele
  if(b.resto&&!b.pedindo&&J.t-b.tR>1.6&&b.dest)b.vai(b.dest[0],b.dest[1]);
  b.preso+=dt;if(b.preso>.8){const m=hip(p.x-b.px,p.z-b.pz);b.px=p.x;b.pz=p.z;b.preso=0;if(m<.35&&vel>1){b.trava=(b.trava||0)+1;if(b.trava===1&&p.chao){p.vy=5.7;p.chao=false;p.pulou=.12}else if(b.trava>1){b.rota=null;if(b.item)b.ruim.add(b.item);b.item=null;if(b.trava>3){const a=Math.random()*TAU;p.x+=Math.cos(a)*.4;p.z+=Math.sin(a)*.4;b.trava=0}}}else b.trava=0}return true}
function procura(b){const p=b.p;let best=null,bs=0;const pior=Math.min(nota(p.arm[0]),nota(p.arm[1])),m=p.a?ARM[p.a.id].mun:'medio';itensPerto(p.x,p.z,30,o=>{if(b.ruim.has(o)||o.y>p.y+2.2||o.y<p.y-3||o.de===p)return;let v=0;if(o.k==='arma')v=nota(o)>pior+.6?(nota(o)-pior)*2.4:0;else if(o.k==='mun')v=(p.arm.some(a=>a&&ARM[a.id].mun===o.id)?(p.mun[o.id]<60?2.2:.5):0);else if(o.k==='placa')v=p.placas<5?2.6:0;else if(o.k==='kit')v=p.kits<2?1.6:0;else if(o.k==='granada')v=p.gran<2?1:0;else v=.4;if(v<=0)return;const d=hip(o.x-p.x,o.z-p.z);const s=v/(4+d);if(s>bs&&!foraDaZona(o.x,o.z,2)){bs=s;best=o}});
  if(!best)for(const c of J.caixas)if(c.est==='chao'&&hip(c.x-p.x,c.z-p.z)<70)best={x:c.x,y:c.y,z:c.z,on:true,cx:c};return best}
export function rodaBots(dt){const eu=J.eu;atacantes=0;ritmo(dt);escalaPiloto();for(const p of J.pes)if(p.ia&&p.vivo&&p.ia.vis&&p.ia.alvo===eu)atacantes++;
  for(const p of J.pes){if(!p.bot)continue;const b=p.ia,c=p.corpo;p.dJ=hip(p.x-C.cam[0],p.y-C.cam[1],p.z-C.cam[2]);
    if(p.est==='aviao'){p.x=J.av.x;p.y=J.av.y-1;p.z=J.av.z;c.vis=false;if(J.av.d>b.salta){p.est='queda';p.vx=J.av.dx*20;p.vz=J.av.dz*20;p.vy=-6;c.vis=true;c.semArma=true;c.muda('queda',.01);c.daAv=true;c.incl=0;p.yaw=J.av.yaw;p.x+=sorte(2,-2);p.y-=2}else continue}
    if(!p.vivo){anima(p,dt);continue}if(p.est==='queda'||p.est==='para'){desce(p,dt);anima(p,dt);if(p.est==='chao')c.semArma=false;continue}
    if(p.sobe){anima(p,dt);continue}
    if(p.ve){if(p.ve.t==='heli')pilotaBot(p,b,dt);else dirigeBot(p,b,dt);gasBot(p,dt);anima(p,dt);continue}else if(p.est==='veic')p.est='chao';
    percebe(b,dt);b.tE-=dt;b.tG-=dt;b.tL-=dt;const a=p.a,A=ARM[a.id],D=DIF[J.dif],z=J.z;let wx=0,wz=0,v=0,olha=null,fogo=false;const gas=foraDaZona(p.x,p.z,0),pert=foraDaZona(p.x,p.z,6);const alvo=b.alvo;
    if(alvo&&!alvo.vivo){b.alvo=null;b.vis=false;b.tE=0;if(p.dJ<30&&Math.random()<.35&&J.t-ultB>7){ultB=J.t;toca('v_b_mata'+(Math.random()*2|0),{x:p.x,y:p.y+1.6,z:p.z,v:.7,max:35,ref:6})}}
    if(b.vis&&alvo){ // ---- combate ----
      b.tV+=dt;if(alvo.bot&&Ritmo.a<.3&&b.tV>1.4&&Math.random()<dt*(1.1-Ritmo.a*3)){b.ign=alvo;b.tIgn=J.t+12+Math.random()*10;alvo.ia.ign=p;alvo.ia.tIgn=b.tIgn;b.vis=false;b.alvo=null;b.tU=-99;b.modo='';b.rota=null;b.fuga=0;continue}const dx=alvo.x-p.x,dz=alvo.z-p.z,d=hip(dx,dz)||1,nx=dx/d,nz=dz/d,[m0,m1]=mira[a.id];olha=alvo;
      // troca para a arma certa
      const o=p.arm[1-p.sl];if(o&&p.rec<0&&(o.bal>0)&&(a.bal<=0&&d<25||(d<9&&ARM[o.id].tipo!=='Rifle de ferrolho'&&A.ferr)||(d>m1*1.3&&mira[o.id][1]>m1*1.4))&&J.t-(b.tTr||0)>3){p.sl=1-p.sl;b.tTr=J.t;b.pau=.45}
      if(b.tL<=0){b.tL=.5+Math.random()*1.1;const r=Math.random();if(r<.4)b.lado*=-1;b.mov=d>m1?1:d<m0?-1:r<.2?0:r<.35?-.4:r<.55?.5:0;b.parado=Math.random()<(A.ferr||d>45?.45:.14);b.ag=Math.random()<(d>28?.35:.1)}
      if(gas||pert){const q=irPara(z.px,z.pz,p);wx=q[0];wz=q[1];v=5.5}else{v=b.parado?0:A.ferr?2.6:3.9;wx=-nz*b.lado+nx*(b.mov||0)*1.4;wz=nx*b.lado+nz*(b.mov||0)*1.4;const l=hip(wx,wz)||1;wx/=l;wz/=l;const tx=p.x+wx*1.4,tz=p.z+wz*1.4;if(!livre(tx,tz,.3,p.y+.55,p.y+1.5)||altura(tx,tz)<-.4&&p.y<.6){b.lado*=-1;v*=.3}
        if(p.vida<45&&p.col<=0&&d>12&&b.nervo<.6&&!b.fuga){b.fuga=J.t+2.6}if(b.fuga){if(J.t>b.fuga)b.fuga=0;else{wx=-nx+-nz*b.lado*.6;wz=-nz+nx*b.lado*.6;const l=hip(wx,wz);wx/=l;wz/=l;v=6}}}
      // pontaria: erro que diminui com o tempo de mira e cresce com distância e movimento
      const vel=hip(alvo.vx,alvo.vz);const con=Math.exp(-Math.max(0,b.tV-b.reac)*(alvo===eu?.85/D.erro:1.5));b.erroA+=dt*(2.2+b.nervo*2);const e=(.16+.012*d+(vel>5?.30:.10)+(alvo.est==='desliza'?.35:0)+hip(p.vx,p.vz)*.03+con*(1.0+d*.028))*(alvo===eu?D.erro:.95)/b.hab;b.ex=Math.cos(b.erroA)*e;b.ey=Math.sin(b.erroA*1.7)*e*.6;b.ez=Math.sin(b.erroA)*e;
      if(b.tV>b.reac&&p.rec<0&&p.cura<=0)fogo=true;
      if(b.tG<=0&&p.gran>0&&d>11&&d<32&&p.chao&&Math.random()<dt*.35){b.tG=24+Math.random()*20;p.gran--;c.faz('joga',.9);const dd=Math.max(9,Math.min(20,d*.86));lanca(p,p.x,p.y+1.6,p.z,nx*.86,.42,nz*.86,dd);if(p.dJ<34){ultB=J.t;toca('v_b_gran'+(Math.random()*2|0),{x:p.x,y:p.y+1.6,z:p.z,v:.85,max:38,ref:7})}}
    }else{ // ---- fora de combate ----
      const lut=J.t-b.tU<6&&b.alvo;b.ag=false;
      querVeiculo(b,p,dt,lut,gas);
      if(p.rec<0&&p.cura<=0&&!lut&&!b.quer){if(p.col<COLB[J.dif]&&p.placas>0){p.cura=1.5;p.curaT='placa';c.faz('cura',1.5)}else if(p.vida<55&&p.kits>0){p.cura=2.4;p.curaT='kit';c.faz('cura',2.4)}}
      if(b.quer){v=6.4;const q=b.quer,ex=q.x-p.x,ez=q.z-p.z,d=hip(ex,ez);if(d<(q.t==='heli'?3.6:3.0)&&Math.abs(q.y-p.y)<2.2){largaReserva(b);if(entra(p,q)){b.tDC=0;b.rc=null;b.tPr=0;b.nRe=0;b.re=0;b.tEnt=J.t;b.rota=null;b.item=null;c.vis=true}}else{if(!b.rota&&!b.pedindo&&J.t-b.tR>.6){b.modo='carro';b.vai(q.x-q.m[0]*1.8,q.z-q.m[2]*1.8)}if(segue(b,dt,v)){wx=W_.x;wz=W_.z}else if(d<9){wx=ex/d;wz=ez/d;v=3.4}else v=0}}
      else if(gas||(z.est==='fecha'&&hip(p.x-z.px,p.z-z.pz)>z.pr*.85+3)||(z.est==='espera'&&z.t<Math.max(14,(hip(p.x-z.px,p.z-z.pz)-z.pr)/4.4+8)&&hip(p.x-z.px,p.z-z.pz)>z.pr*.9)){ // corre para a área segura
        v=6.3;if((!b.rota||b.modo!=='zona'||J.t-b.tR>14)&&!b.pedindo){b.modo='zona';b.item=null;const g=Math.random()*TAU,q=Math.sqrt(Math.random())*z.pr*.72;b.vai(z.px+Math.cos(g)*q,z.pz+Math.sin(g)*q)}if(segue(b,dt,v)){wx=W_.x;wz=W_.z}else{const q=irPara(z.px,z.pz,p);wx=q[0];wz=q[1]}}
      else if(lut){ // vai atrás de onde viu por último
        v=b.nervo>.45?4.6:0;olha={x:b.ult[0],y:b.ult[1],z:b.ult[2],olho:1.4,pt:1};if(v&&b.modo!=='caca'&&!b.pedindo){b.modo='caca';b.vai(b.ult[0]+sorte(3,-3),b.ult[2]+sorte(3,-3))}if(v&&segue(b,dt,v)){wx=W_.x;wz=W_.z}else v=0}
      else{if(b.modo==='caca'||b.modo==='zona'||b.modo==='carro'){b.modo='';b.rota=null}
        if(b.item&&(!b.item.on||(b.item.cx&&b.item.cx.est!=='chao'))){b.item=null;b.rota=null}
        if(!b.rota&&!b.pedindo&&b.tE<=0){b.tE=.4+Math.random()*.8;const o=procura(b);if(o&&o!==b.item){b.item=o;b.modo='saque';b.vai(o.x,o.z)}else if(!o){b.item=null;b.modo='anda';let x,q;const dz=hip(p.x-z.px,p.z-z.pz);if(z.pr<200&&dz>z.pr*.5||Math.random()<.25){const g=Math.random()*TAU,k=Math.sqrt(Math.random())*z.pr*.8;x=z.px+Math.cos(g)*k;q=z.pz+Math.sin(g)*k}else{const h=escolhe(W.D.ilha.predios);x=h[1];q=h[3];if(hip(x-p.x,q-p.z)>130){const g=Math.random()*TAU;x=p.x+Math.cos(g)*45;q=p.z+Math.sin(g)*45}}if(altura(x,q)>.6&&!foraDaZona(x,q,8))b.vai(x,q)}}
        const pt=b.modo==='saque';v=pt?5.2:(J.t-p.pousou<60?6:4.6);if(segue(b,dt,v)){wx=W_.x;wz=W_.z}else{v=0;if(b.item){const o=b.item,d=hip(o.x-p.x,o.z-p.z);if(d<1.5){if(o.cx){abreCaixa(o.cx);b.item=null}else if(o.k==='arma'){pegaArmaBot(p,o)}else pegaAuto(p,o);if(b.item)b.ruim.add(b.item);b.item=null;b.tE=.25+Math.random()*.5}else if(!b.pedindo){if(d<4&&!b.falhou){wx=(o.x-p.x)/d;wz=(o.z-p.z)/d;v=2.4;b.tenta=(b.tenta||0)+dt;if(b.tenta>1.2){b.ruim.add(o);b.item=null;b.tenta=0}}else{b.ruim.add(o);b.item=null}}}}}
      if(p.rec<0&&a.bal<ARM[a.id].pente*.55&&p.mun[A.mun]>0&&!lut)recarregaBot(p);
      // recolhe o que está no caminho
      b.tT-=dt;if(b.tT<=0){b.tT=.5;itensPerto(p.x,p.z,1.3,o=>{if(Math.abs(o.y-p.y)<1.2&&o.k!=='arma'&&hip(o.x-p.x,o.z-p.z)<1.3)pegaAuto(p,o)})}}
    if(p.vida<30&&p.cura<=0&&J.t-p.tDano>7&&!gas)p.vida=Math.min(60,p.vida+dt*12);else if(J.t-p.tDano>8&&p.vida<100&&!gas)p.vida=Math.min(100,p.vida+dt*9);
    if(p.cura>0){p.cura-=dt;v=Math.min(v,2.6);fogo=false;if(p.cura<=0){if(p.curaT==='placa'){if(p.placas>0){p.placas--;p.col=Math.min(COLB[J.dif],p.col+50)}}else if(p.kits>0){p.kits--;p.vida=100}}}
    if(p.rec>=0){p.rec+=dt/p.recD;if(p.rec>=1){const n=Math.min(A.pente-a.bal,p.mun[A.mun]);a.bal+=n;p.mun[A.mun]-=n;p.rec=-1}}
    if(b.foge&&J.t<b.foge[2]&&b.nervo*.6+b.hab*.35>.38){wx=b.foge[0];wz=b.foge[1];v=6.6}
    // olhar
    let ya=p.yaw,pi=0;const vv=hip(wx,wz)*v;if(olha){const ex=olha===alvo&&b.vis?b.ex:0,ey=olha===alvo&&b.vis?b.ey:0,ez=olha===alvo&&b.vis?b.ez:0;const tf=hip(olha.x-p.x,olha.z-p.z)/A.vel;const tx=olha.x+(olha.vx||0)*tf+ex-p.x,ty=(olha.pt?olha.y+1.3:olha.y+(olha.olho||1.6)*.72+ey)-(p.y+p.olho)+5*tf*tf,tz=olha.z+(olha.vz||0)*tf+ez-p.z;ya=Math.atan2(-tx,-tz);pi=Math.atan2(ty,hip(tx,tz))}else if(vv>.3)ya=Math.atan2(-wx,-wz);
    const k=1-Math.exp(-(olha?13:7)*dt);p.yaw+=angDif(p.yaw,ya)*k;p.pit+=(pi-p.pit)*k;p.ag=b.ag&&vv<2.8;const cor=v>4.9&&!b.vis&&p.cura<=0;moveCorpo(p,dt,wx,wz,p.ag?Math.min(v,2.3):v,9);somPasso(p,dt,hip(p.vx,p.vz));p.oculto=false;
    if(p.bateu&&p.chao&&!b.vis&&v>2){b.muro=(b.muro||0)+dt;if(b.muro>.5){b.muro=0;p.vy=5.7;p.chao=false;p.pulou=.12}}else b.muro=0;
    // tiro
    p.atiraEm-=dt;b.pau-=dt;if(fogo&&b.pau<=0&&p.atiraEm<=0){if(a.bal<=0){if(p.mun[A.mun]>0)recarregaBot(p);else if(p.arm[1-p.sl]?.bal>0)p.sl=1-p.sl;else{a.bal=4}}else{const al=Math.abs(angDif(p.yaw,ya));if(al<.12){atiraBot(p,A,a);if(b.raj<=0){const d=hip(alvo.x-p.x,alvo.z-p.z);b.raj=A.auto?(d<14?10:d<40?5:3)+(Math.random()*4|0):1+(Math.random()*2|0)}if(--b.raj<=0)b.pau=A.auto?.22+Math.random()*.45+(p.dJ>120?.3:0):.12+Math.random()*.3}}}
    // carro vindo para cima: pula de lado
    if((b.tDes=(b.tDes||0)-dt)<=0){b.tDes=.12;b.foge=null;for(const q of J.vei){if(!q.piloto||q.t==='heli'||q.piloto===p)continue;const s=velV(q);if(s<6)continue;const ex=p.x-q.x,ez=p.z-q.z,d=hip(ex,ez);if(d>4+s*.95||d<.1)continue;const f=(ex*q.vx+ez*q.vz)/(d*s);if(f>.86){const l=ex*q.vz-ez*q.vx>0?1:-1;b.foge=[q.vz/s*l,-q.vx/s*l,J.t+.45];break}}}
    // maré
    if(gas){p.tG=(p.tG||0)+dt;if(p.tG>.5){p.tG=0;if(p.filtro>0&&!p.tFiltro){p.filtro--;p.tFiltro=J.t+45}if(!(p.tFiltro>J.t))fere(p,z.dps*.5*(z.f<2?.75:1),null,false,'gas')}}
    anima(p,dt)}}
const gasBot=(p,dt)=>{const z=J.z;if(foraDaZona(p.x,p.z,0)){p.tG=(p.tG||0)+dt;if(p.tG>.5){p.tG=0;if(!(p.tFiltro>J.t))fere(p,z.dps*.5*(z.f<2?.75:1),null,false,'gas')}}};
// ---- bots em veículos ----
const largaReserva=b=>{if(b.quer&&b.quer.res===b)b.quer.res=null;b.quer=null};
let nMot=0,nPil=0,tCon=-1;
function querVeiculo(b,p,dt,lut,gas){if(b.quer){const v=b.quer;if(v.piloto||v.est!=='ok'||J.t>b.tQ||lut||b.vis){largaReserva(b);b.tQC=J.t+8;b.rota=null}return}b.tQC??=J.t+10+Math.random()*30;if(lut||b.vis||J.t<b.tQC||p.cura>0)return;b.tQC=J.t+2.5+Math.random()*4;if(tCon!==(J.t|0)){tCon=J.t|0;nMot=nPil=0;for(const v of J.vei)if(v.piloto?.bot||v.res){if(v.t==='heli')nPil++;else nMot++}}
  const z=J.z,dz=hip(p.x-z.px,p.z-z.pz),longe=z.est!=='livre'&&dz>z.pr+45;if(!longe&&!gas&&Math.random()>.16)return;let best=null,bd=longe||gas?48:30;for(const v of J.vei){if(v.piloto||v.res||v.est!=='ok'||v.vida<v.T.vida*.45)continue;const h=v.t==='heli';if(h?(nPil>=(J.dif===2?2:1)||J.t<95||z.pr<60||b.hab<.8||J.vivos<8):(nMot>=6||z.pr<34))continue;const eu=J.eu;if(eu.vivo&&hip(v.x-eu.x,v.z-eu.z)<14)continue;const d=hip(v.x-p.x,v.z-p.z)-(h?14:0);if(d<bd){bd=d;best=v}}
  if(best){b.quer=best;best.res=b;b.tQ=J.t+13;b.rota=null;b.item=null;b.modo='carro';if(best.t==='heli')nPil++;else nMot++}}
// de tempos em tempos alguém bom de voo que está por perto corre para um helicóptero parado
let tEsc=0;function escalaPiloto(){if(J.t<tEsc&&tEsc-J.t<40)return;tEsc=J.t+14+Math.random()*10;const z=J.z;if(J.t<62||z.pr<70||J.vivos<9||z.f>=4)return;let no=0;for(const v of J.vei)if(v.t==='heli'&&(v.piloto?.bot||v.res))no++;if(no>=(J.dif===2?2:1)||Math.random()<.35)return;let bv=null,bb=null,bd=190;for(const v of J.vei){if(v.t!=='heli'||v.piloto||v.res||v.est!=='ok'||v.vida<v.T.vida*.45||foraDaZona(v.x,v.z,-40))continue;const eu=J.eu;if(eu.vivo&&hip(v.x-eu.x,v.z-eu.z)<26)continue;for(const p of J.pes){const b=p.ia;if(!b||!p.vivo||p.est!=='chao'||p.ve||b.quer||b.vis||b.hab<.72||J.t-b.tU<6||p.cura>0)continue;const d=hip(v.x-p.x,v.z-p.z)-b.hab*30;if(d<bd){bd=d;bv=v;bb=b}}}if(bb){bb.quer=bv;bv.res=bb;bb.tQ=J.t+22+Math.max(0,bd)/5;bb.rota=null;bb.item=null;bb.modo='carro'}}
const sairBot=(p,b,esp=22)=>{saiDe(p);b.quer=null;b.tQC=J.t+esp;b.rota=null;b.rc=null;b.modo='';b.tE=0};
function dirigeBot(p,b,dt){const v=p.ve,T=v.T,c=v.cmd,z=J.z,D=DIF[J.dif];p.yaw=v.yaw;p.ag=false;percebe(b,dt);if(b.vis)b.tV+=dt;const arma=!!T.arma,al=b.alvo,vf=v.vf;c.hb=0;c.tiro=false;
  const fora=foraDaZona(p.x,p.z,4),dzp=hip(p.x-z.px,p.z-z.pz);
  // para onde ir: área segura, ou passear por um lugar conhecido; às vezes vai para cima de alguém
  if(J.t>b.tDC||!b.dC||(z.est!=='livre'&&hip(b.dC[0]-z.px,b.dC[1]-z.pz)>z.pr*.95)){b.tDC=J.t+26+Math.random()*20;let x=0,q=0;for(let k=0;k<14;k++){if(z.est!=='livre'&&(z.pr<220||fora||Math.random()<.6)){const a=Math.random()*TAU,r=Math.sqrt(Math.random())*z.pr*.78;x=z.px+Math.cos(a)*r;q=z.pz+Math.sin(a)*r}else{const l=escolhe(W.D.ilha.lugares),a=Math.random()*TAU;x=l[1]+Math.cos(a)*l[3]*.8;q=l[2]+Math.sin(a)*l[3]*.8}if(altura(x,q)>.8)break}b.dC=[x,q];b.pedeC=true}
  if(b.pedeC&&!b.pedindoC){b.pedeC=false;b.pedindoC=true;const d=b.dC;pede(v.x,v.z,d[0],d[1],m=>{b.pedindoC=false;if(p.ve!==v)return;if(m.p.length>3){b.rc=m.p;b.rci=0}else{b.rc=null;b.nRe=(b.nRe||0)+1;b.tDC=0}},true)}
  let st=0,th=0,cheg=false;const R_=b.rc;const caca=al&&b.vis&&!al.ve&&b.nervo>.5&&!arma&&hip(al.x-v.x,al.z-v.z)<38&&!fora;let tx,tz;
  if(caca){tx=al.x+al.vx*.35;tz=al.z+al.vz*.35}else if(R_){while(b.rci+2<R_.length&&hip(R_[b.rci]-v.x,R_[b.rci+1]-v.z)<7.5+Math.abs(vf)*.42)b.rci+=2;tx=R_[b.rci];tz=R_[b.rci+1];if(b.rci+2>=R_.length&&hip(tx-v.x,tz-v.z)<9)cheg=true}
  if(tx!==undefined){const an=angDif(v.yaw,Math.atan2(-(tx-v.x),-(tz-v.z)));st=lim(-an*2.0,-1,1);let vd=caca?T.vm:lim(T.vm*.82-Math.abs(an)*20,4.5,T.vm*.82);if(R_&&!caca){const j=Math.min(R_.length-2,b.rci+8),a2=Math.abs(angDif(Math.atan2(-(tx-v.x),-(tz-v.z)),Math.atan2(-(R_[j]-tx),-(R_[j+1]-tz))));vd=Math.min(vd,lim(T.vm*.85-a2*13,6,T.vm))}th=vf<vd?1:vf>vd+2.5?-.8:.1;if(Math.abs(an)>2.2&&Math.abs(vf)<5){th=.7;st=Math.sign(-an)||1}
    // desvia do que estiver na frente
    b.tOb=(b.tOb||0)-dt;if(b.tOb<=0){b.tOb=.12;const s=Math.sin(v.yaw),k=Math.cos(v.yaw),al_=4.5+Math.max(0,vf)*.55;semCol(v);let e=99,d=99;for(const[o,g]of[[-.62,-1],[.62,1]]){const ox=v.x+k*o,oz=v.z-s*o;if(raio(ox,v.y+.95,oz,-s,v.pit*.9,-k,al_)&&R.id>=0&&Math.abs(R.ny)<.6){if(g<0)e=R.d;else d=R.d}}comCol(v);b.des=e<al_||d<al_?(e<d?1:-1)*(1-Math.min(e,d)/al_)*1.5:0;b.frea=Math.min(e,d)<al_*.45}if(b.des){st=lim(st+b.des,-1,1);if(b.frea&&vf>7)th=-.7}}
  if(Math.abs(vf)<.9&&!cheg&&tx!==undefined)b.tPr=(b.tPr||0)+dt;else b.tPr=Math.max(0,(b.tPr||0)-dt*2);if(b.tPr>1.0){b.re=1.1+Math.random()*.7;b.tPr=0;b.nRe=(b.nRe||0)+1;b.ld=Math.random()<.5?1:-1}if(b.re>0){b.re-=dt;th=-1;st=st?-Math.sign(st):b.ld}
  c.th=th;c.st=st;
  // caminhonete: atira enquanto anda
  if(arma){const q=al&&al.vivo?al:null;if(q&&(b.vis||J.t-b.tU<1.2)){const d=hip(q.x-v.x,q.z-v.z),e=(.35+.022*d+(1.4+d*.03)*Math.exp(-Math.max(0,b.tV-b.reac)*.8))*(q===J.eu?D.erro:1);b.erroA+=dt*2.6;const hy=q.ve?(q.ve.t==='heli'?1.7:.7):1.0,tf=d/560;v.mira[0]=q.x+(q.vx||0)*tf+Math.cos(b.erroA)*e;v.mira[1]=(q.ve?q.ve.y:q.y)+hy+Math.sin(b.erroA*1.7)*e*.45;v.mira[2]=q.z+(q.vz||0)*tf+Math.sin(b.erroA)*e;b.pau-=dt;if(b.pau<=0){b.raj=(b.raj>0?b.raj:.5+Math.random()*.7)-dt;c.tiro=b.vis&&b.tV>b.reac+.25;if(b.raj<=0){b.pau=.5+Math.random()*.9;b.raj=0}}if(d<70&&b.vis&&Math.random()<dt*2)c.th=th*.3}else{const k=.9;v.mira[0]=v.x-Math.sin(v.yaw)*40*k;v.mira[1]=v.y+2;v.mira[2]=v.z-Math.cos(v.yaw)*40*k}}
  const semRumo=cheg&&!fora;const amea=b.vis&&al&&!arma&&!caca&&hip(al.x-v.x,al.z-v.z)<34;if((semRumo||v.vida<T.vida*.30||b.nRe>4||amea||v.est!=='ok')&&J.t-(b.tEnt||0)>1.5){c.th=0;c.hb=1;if(velV(v)<6||v.vida<T.vida*.2)sairBot(p,b,semRumo?30:16)}
  if(cheg&&fora)b.tDC=0}
function pilotaBot(p,b,dt){const v=p.ve,c=v.cmd,z=J.z,D=DIF[J.dif];percebe(b,dt);if(b.vis)b.tV+=dt;const al=b.alvo&&b.alvo.vivo&&(b.vis||J.t-b.tU<4)?b.alvo:null;b.altV??=26+Math.random()*12;c.tiro=false;const eu=J.eu;
  if(!b.dH||J.t>b.tDH||hip(b.dH[0]-v.x,b.dH[1]-v.z)<18){b.tDH=J.t+18;const a=Math.random()*TAU,r=Math.sqrt(Math.random())*Math.min(230,z.est==='livre'?230:z.pr*.8);b.dH=[(z.est==='livre'?0:z.px)+Math.cos(a)*r,(z.est==='livre'?0:z.pz)+Math.sin(a)*r]}
  const sai=J.t-b.tEnt>85||v.vida<v.T.vida*.24||z.f>=4||J.vivos<=5;let tx=b.dH[0],tz=b.dH[1],yaw,alt=b.altV,vel=1;
  if(al&&!sai){const dx=v.x-al.x,dz=v.z-al.z,d=hip(dx,dz)||1;b.orb=(b.orb||Math.atan2(dz,dx))+dt*.16*b.lado;const r=58;tx=al.x+Math.cos(b.orb)*r;tz=al.z+Math.sin(b.orb)*r;yaw=Math.atan2(dx,dz);vel=.7;const e=(1.5+.022*d+2.4*Math.exp(-Math.max(0,b.tV-.6)*.5))*(al===eu?D.erro:1);b.erroA+=dt*1.9;const hy=al.ve?(al.ve.t==='heli'?1.7:.7):.9;v.mira[0]=al.x+(al.vx||0)*d/600+Math.cos(b.erroA)*e;v.mira[1]=(al.ve?al.ve.y:al.y)+hy+Math.sin(b.erroA*1.6)*e*.5;v.mira[2]=al.z+(al.vz||0)*d/600+Math.sin(b.erroA)*e;const ap=Math.abs(angDif(v.yaw,yaw));b.pau-=dt;if(b.pau<=0&&ap<.35&&b.vis&&d<150){b.raj=(b.raj>0?b.raj:.8+Math.random()*.8)-dt;c.tiro=true;if(b.raj<=0){b.raj=0;b.pau=1.5+Math.random()*1.7}}
    b.tMi??=J.t+7+Math.random()*7;if(J.t>b.tMi&&b.vis&&ap<.3&&d>26&&d<170){b.tMi=J.t+(J.dif===2?8:12)+Math.random()*8;v.trava=al.ve||(Math.random()<.35?al:null);v.travaOk=true;c.mis=true}}
  else if(sai){const n=J.t-b.tEnt>85&&v.vida>v.T.vida*.24&&z.f<4;alt=n?0:b.altV;vel=n?.35:.6;if(v.alt<1.6||(!n&&v.alt>14)){saiDe(p);b.quer=null;b.tQC=J.t+60;b.rota=null;b.dH=null;p.corpo.semArma=p.est==='queda';if(p.est==='queda')b.queda={x:v.x+sorte(20,-20),z:v.z+sorte(20,-20),u:0};return}if(n&&altura(v.x,v.z)<1.2){vel=.8;alt=b.altV}}
  const dx=tx-v.x,dz=tz-v.z,d=hip(dx,dz)||1;yaw??=d>14?Math.atan2(-dx,-dz):v.yaw;c.yaw=yaw;p.yaw=v.yaw;c.pit=0;const s=Math.sin(v.yaw),k=Math.cos(v.yaw),q=Math.min(1,d/40)*vel;c.mz=lim((-dx*s-dz*k)/d*q*1.2,-1,1);c.mx=lim((dx*k-dz*s)/d*q*1.4,-1,1);
  // olha à frente: sobe se tiver morro, prédio ou árvore
  b.tOb=(b.tOb||0)-dt;if(b.tOb<=0){b.tOb=.25;const sp=hip(v.vx,v.vz)||1;semCol(v);b.sobeJa=raio(v.x,v.y-1,v.z,v.vx/sp,-.12,v.vz/sp,18+sp*2.2);comCol(v)}const hb=altura(v.x+v.vx*1.5,v.z+v.vz*1.5),aa=v.y-Math.max(0,hb);c.sobe=v.motor<.95?0:b.sobeJa&&alt>5?1:lim((alt-aa)*.16,-1,1);if(alt===0&&v.alt<9)c.sobe=Math.max(c.sobe,-.35);if(v.motor<.95)c.sobe=0}
const irPara=(x,z,p)=>{const dx=x-p.x,dz=z-p.z,d=hip(dx,dz)||1;return[dx/d,dz/d]};
export function recarregaBot(p){const a=p.a,A=ARM[a.id];if(p.rec>=0||a.bal>=A.pente||p.mun[A.mun]<=0)return;p.rec=0;p.recD=A.porBala?Math.min(3,.5*(A.pente-a.bal)+.4):recargaDe(A,a.rar,a.bal<=0)*1.15;p.corpo.faz('recarrega',p.recD);if(p.dJ<40)toca('pente_sai0',{x:p.x,y:p.y+1.2,z:p.z,v:.8,max:28});if(p.dJ<26&&Math.random()<.3&&J.t-ultB>6){ultB=J.t;toca('v_b_rec0',{x:p.x,y:p.y+1.6,z:p.z,v:.7,max:32,ref:6})}}
function pegaArmaBot(p,o){let s=p.arm[1]?(nota(p.arm[0])<=nota(p.arm[1])?0:1):1;p.sl=s;pegaArma(p,o);const m=ARM[p.arm[s].id].mun;if(p.mun[m]<20)p.mun[m]+=MUN[m].lote>>1;p.sl=nota(p.arm[0])>=nota(p.arm[1])?0:1;p.corpo.faz('pega',.6)}
export function somTiro(p,A,x,y,z){const d=hip(x-C.cam[0],y-C.cam[1],z-C.cam[2]);const r=.95+Math.random()*.1;const mx=A.sil?90:A.dano>80?620:460;if(d>mx)return;const ab=d>8&&p.oculto?.5:0;if(d<48)toca('t_'+A.som,{x,y,z,v:1.25*(1-d/70),ref:9,max:80,r,ab});if(d>20)toca('d_'+A.som,{x,y,z,v:1.9*Math.min(1,(d-14)/30),ref:42,max:mx,r})}
export function atiraBot(p,A,a){a.bal--;p.tiro=J.t;p.atiraEm=60/A.cad*(A.auto?1:1.5);const c=p.corpo;bocaCorpo(c,_b);const ox=p.x,oy=p.y+p.olho,oz=p.z,cp=Math.cos(p.pit);const n=A.bagos||1,es=(A.esp[0]*.7+(A.bagos?1.6:.25))*PI/180;c.coice=Math.min(1.5,c.coice+.7);if(!A.auto&&A.cad<130&&a.bal>0)c.ferro=.95;for(let i=0;i<n;i++){const y=p.yaw+(Math.random()-.5)*es*2*(A.bagos?1:.8),q=p.pit+(Math.random()-.5)*es*2*(A.bagos?1:.8),k=Math.cos(q);dispara(p,ox,oy,oz,-Math.sin(y)*k,Math.sin(q),-Math.cos(y)*k,A.id,a.rar,_b[0],_b[1],_b[2])}
  if(p.dJ<170&&!A.sil)F.clarao(_b[0],_b[1],_b[2],-Math.sin(p.yaw)*cp,Math.sin(p.pit),-Math.cos(p.yaw)*cp,A.dano>50?1.3:.9,false);somTiro(p,A,_b[0],_b[1],_b[2]);if(!A.sil)barulho(p,p.x,p.z,A.tipo==='Pistola'?80:130)}
J.barulho=(...a)=>barulho(...a);
export function barulho(p,x,z,d){for(const q of J.pes)if(q.ia&&q.vivo&&q!==p&&q.est==='chao')q.ia.ouve(x,z,d)}
// ---- animação: quadro cheio perto, metade longe ----
let qd=0;export const contaQuadro=()=>qd++;
function anima(p,dt){const c=p.corpo;if(!c.vis)return;c.dtA=(c.dtA||0)+dt;const vis=p.ve||p.dJ<34||c.lx===undefined||(((qd+p.i)%(p.dJ<110?2:4))===0);if(!vis){ // ainda move o corpo sem recalcular a pose
    const dx=p.x-c.lx,dy=p.y+p.oy*-1-c.ly,dz=p.z-c.lz;const f=c.f;for(let b=0;b<24;b++){f[b*7]+=dx;f[b*7+1]+=dy;f[b*7+2]+=dz}c.pa[0]+=dx;c.pa[1]+=dy;c.pa[2]+=dz;c.lx=p.x;c.ly=p.y-p.oy;c.lz=p.z;return}
  const s=Math.sin(p.yaw),k=Math.cos(p.yaw),vf=-(p.vx*s+p.vz*k),vl=p.vx*k-p.vz*s;c.arma=p.a?.id||null;const ia=p.ia;c.alerta=p.vivo&&(J.t-p.tiro<1.6||(ia&&(ia.vis||J.t-ia.tU<1.4||J.t-ia.tF<1.2)))?1:0;if(p.vivo){if(p.est==='chao')c.muda(p.chao?'chao':'ar',.15);else if(p.est==='nada')c.muda('nada',.25)}if(p.est==='queda'||p.est==='para'){const i=c.arI,d=Math.max(.001,c.dtA),g=c.yA===undefined?0:angDif(c.yA,p.yaw)/d;i.vy=p.vy;i.vira=p===J.eu?lim(vl/20,-1,1):lim(vl/16-g*.7,-1,1);i.solo=p.hs??99;c.puxa=0}else c.incl=0;c.yA=p.yaw;c.anima(Math.min(.12,c.dtA),vf,vl,p.ag,p.vivo?p.pit:0);c.dtA=0;const ve=p.ve;if(ve){c.muda('sentado',.12);c.incl=ve.pit;c.rol=ve.rol;const o=p===J.eu?angDif(ve.yaw,Math.atan2(C.camM[8],C.camM[10])):ve.t==='heli'?0:ve.dir*1.4;c.olha=amort(c.olha||0,lim(o,-1,1)*.75,6,dt)}const y=p.y-p.oy+(p.est==='nada'?.15:0);c.coloca(p.x,y,p.z,ve?ve.yaw:p.yaw);if(ve)maosNoComando(c,ve);c.lx=p.x;c.ly=y;c.lz=p.z;if(ve)p.amb=ve.amb*.92;else if((qd+p.i)%7===0)p.amb=ambiente(p.x,p.y+.9,p.z);c.amb=amort(c.amb,p.amb,12,.03);if(!p.vivo&&J.t-p.tMorte>(J.hist?35:14))c.vis=false}
export const animaPessoa=anima;
