// O jogador: avião, queda, paraquedas, chão, tiro, recarga, cura e câmera.
import {hip,lim,mix,amort,suave,PI,TAU,M4,angDif} from './nucleo.js';
import {C} from './cena.js';
import {altura,normalChao} from './mundo.js';
import {piso,raio,R,livre,teto,livreEntre} from './fisica.js';
import {Cam,E} from './motor.js';
import {VM,trocaVM,chuta,atualizaVM} from './armas.js';
import {ARM,MUN,recargaDe,coiceDe} from './arsenal.js';
import {I,Aj,usou,vibra,soltaMira} from './entrada.js';
import {J,moveCorpo,somPasso,tentaSubir,rodaSubida,itensPerto,pegaAuto,pegaArma,dispara,foraDaZona,lanca,ambiente,abreCaixa,fere} from './jogo.js';
import {barulho,animaPessoa} from './bots.js';
import {entra,saiDe,veiPerto,semCol,comCol,velV} from './veiculos.js';
import {poeItem} from './gente.js';
import * as F from './efeitos.js';
import {toca,fala,laco} from './som.js';
export const Eu={tp:1,eh:1.62,rp:0,ry:0,arp:0,ary:0,bl:0,fov:82,tr:0,trT:0,rol:0,alvo:null,tExp:1.18,tSlide:-9,col:0,tJump:-9,cy:0,cp:0,espec:null,zoom:1,imprec:0,lun:0,vi:{vel:0,chao:true,corre:false,girX:0,girY:0},dead:0,cam3:[0,0,0],passoT:0,gasT:0,tGas:0};
const K=Eu;let atrS=0;
export function comeca(){const p=J.eu;Object.assign(K,{tp:1,rp:0,ry:0,arp:0,ary:0,bl:0,tr:0,rol:0,lun:0,espec:null,dead:0,eh:1.62,zoom:1,tExp:1.18,gasT:0,tGas:0});p.yaw=J.av.yaw;p.pit=-.42;VM.ads=0;VM.rec=-1;VM.ciclo=1;VM.troca=1;VM.desce=0;VM.vazio=false;VM.soco=0;trocaVM(p.a.id);soltaMira()}
const troca=(p,s)=>{if(!p.arm[s]||s===p.sl||VM.trocando)return;VM.trocando={s,t:0};p.rec=-1;VM.rec=-1;p.cura=0;toca('troca',{v:.35})};
export function trocouArma(){VM.trocando=null;VM.troca=0;VM.rec=-1;VM.ciclo=1;J.eu.rec=-1;J.eu.cura=0;trocaVM(J.eu.a.id);J.eu.atiraEm=.28}
export function rodaEu(dt){const p=J.eu,i=I;let zo=K.zoom;
  // olhar
  const s=Aj.sens*(VM.ads>.3?Aj.sensMira:1)/Math.max(1,zo);let dx=i.dx*s,dy=i.dy*s*(Aj.inv?-1:1);if((i.modo==='toque'||i.modo==='controle')&&p.vivo&&p.est!=='aviao'&&K.tp<.5){const a=assiste(p,dt,dx||dy||i.mx||i.mz);dx=dx*a[0]+a[1];dy=dy*a[0]+a[2]}i.dx=i.dy=0;
  if(p.vivo||K.espec){p.yaw-=dx;if(dy>0&&K.rp>0){const c=Math.min(K.rp,dy);K.rp-=c;K.arp=Math.max(0,K.arp-c);p.pit-=dy-c+0;}else p.pit-=dy;p.pit=lim(p.pit,-1.5,1.5)}K.vi.girX=dt>0?dx/dt*.012:0;K.vi.girY=dt>0?dy/dt*.012:0;
  p.dJ=0;if(!p.vivo){morto(dt);return}
  if(p.ve){dirige(p,dt,dx,dy);return}if(p.est==='veic')p.est='chao';
  if(p.est==='aviao'){aviao(p,dt);return}if(p.est==='queda'||p.est==='para'){cai(p,dt);return}
  K.tp=Math.max(0,K.tp-dt*2.6);p.corpo.vis=K.tp>.04;
  const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw),rx=-fz,rz=fx;let wx=fx*i.mz+rx*i.mx,wz=fz*i.mz+rz*i.mx;const a=p.a,A=ARM[a.id];const vel=hip(p.vx,p.vz);
  // ---- posturas ----
  if(p.est==='sobe'){rodaSubida(p,dt);VM.desce=amort(VM.desce,.8,16,dt);camera(p,dt);arma(p,A,a,dt,false);return}
  const quer=usou('ag');const po=usou('pula');if(po)K.tJump=J.t;const pj=J.t-K.tJump<.13;const querMira=i.mira&&p.rec<0&&p.cura<=0&&!VM.trocando&&VM.soco<=0&&(a.bal>0||!A.luneta||true);
  let corre=i.corre&&i.mz>.5&&!i.tiro&&!querMira&&p.cura<=0&&p.est==='chao'&&!(p.forcaAg);if(corre&&p.ag&&livre(p.x,p.z,.28,p.y+.55,p.y+1.75))p.ag=false;
  if(p.est==='desliza'){const d=K.slide;d.t+=dt;const sp=hip(p.vx,p.vz);let v=sp-(p.chao?6.2*dt:0);if(p.chao&&p.y>.2){const n=[0,1,0];normalChao(n,p.x,p.z);v+=(n[0]*d.x+n[2]*d.z)*26*dt}v=Math.min(12.5,v);const l=sp||1;const q=amort(0,1,2.5,dt);d.x=mix(d.x,wx||d.x,q*.6);d.z=mix(d.z,wz||d.z,q*.6);const m=hip(d.x,d.z)||1;d.x/=m;d.z/=m;p.vx=d.x*v;p.vz=d.z*v;K.po=(K.po||0)-dt;if(K.po<=0&&p.chao){K.po=.06;F.pegadaPo(p.x,p.y,p.z,1.3,p.sup<0?5:p.sup)}
    if(pj&&p.chao){K.tJump=-9;p.est='chao';p.ag=!livre(p.x,p.z,.28,p.y+.55,p.y+1.75);if(!p.ag){salta(p);p.vx*=1.04;p.vz*=1.04}}else if(v<2.9||d.t>1.15||quer&&d.t>.2){p.est='chao';p.ag=true}moveCorpo(p,dt,0,0,0,0);if(p.est!=='nada'&&p.est!=='desliza'&&p.est!=='chao')p.est='chao'}
  else{if(p.est==='nada'){VM.desce=amort(VM.desce,1,10,dt)}
    if(quer){if(corre&&vel>5&&p.chao&&J.t-K.tSlide>.55){K.tSlide=J.t;p.est='desliza';const l=vel||1;const v=Math.max(9.3,vel+2);K.slide={t:0,x:p.vx/l,z:p.vz/l};p.vx=p.vx/l*v;p.vz=p.vz/l*v;p.ag=true;toca('desliza',{v:.5});VM.inc.v+=2.6}else if(p.ag){if(livre(p.x,p.z,.28,p.y+.55,p.y+1.75))p.ag=false}else p.ag=true}
    if(p.forcaAg){p.ag=true;if(livre(p.x,p.z,.28,p.y+.55,p.y+1.75)){p.forcaAg=false;p.ag=false}}
    const vm=p.ag?2.5:corre?6.9*A.mov:querMira?3.3*A.mov:4.7*A.mov*(p.cura>0?.72:1);if(p.est!=='desliza')moveCorpo(p,dt,wx,wz,i.mx||i.mz?vm*Math.min(1,hip(i.mx,i.mz)*1.1):0,13);
    if(pj&&p.est==='chao'){if((i.mz>.2||!p.chao)&&tentaSubir(p,fx,fz)){K.tJump=-9;toca('salto',{v:.4});VM.q.v-=.5;return camera(p,dt)}if(p.chao||J.t-(K.tChao||-9)<.1&&p.vy<=0){if(p.ag){if(livre(p.x,p.z,.28,p.y+.55,p.y+1.75))p.ag=false}else{K.tJump=-9;salta(p)}}}
    // segura a borda sozinho quando cai para a frente
    if(!p.chao&&p.est==='chao'&&i.mz>.5&&p.vy<1.2&&p.vy>-9&&(K.tb=(K.tb||0)-dt)<=0){K.tb=.08;if(J.t-(K.tChao||0)>.16&&tentaSubir(p,fx,fz)){toca('salto',{v:.35});return camera(p,dt)}}
    if(p.chao)K.tChao=J.t}
  if(p.aterr>0){const q=p.aterr;p.aterr=0;if(q>3.5){VM.q.v-=Math.min(3.4,q*.28);K.cy=-Math.min(.32,q*.018);toca('aterrissa',{v:Math.min(.6,q*.055)});if(q>14.5){fere(p,(q-14.5)*9,null,false,'queda')}}}
  const v2=hip(p.vx,p.vz);if(p.est==='chao')somPasso(p,dt,v2);if(v2>6&&p.chao&&(K.ba=(K.ba||0)-dt)<=0){K.ba=1.2;barulho(p,p.x,p.z,22)}
  corre=corre&&v2>4.6&&p.chao;K.corre=corre;
  saude(p,dt);curas(p,dt);arma(p,A,a,dt,querMira&&!corre);itens(p,fx,fz);camera(p,dt)}
// ---- saúde e maré ----
function saude(p,dt){const g=foraDaZona(p.x,p.z);K.gas=amort(K.gas||0,g?1:0,4,dt);if(g){K.tGas+=dt;if(p.tFiltro<=J.t&&p.filtro>0&&K.tGas>.4){p.filtro--;p.tFiltro=J.t+45;toca('mascara',{v:.8,ui:1});J.ev.aviso?.('Filtro ligado: 45 segundos',2)}if(p.tFiltro>J.t){}else{K.gasT+=dt;if(K.gasT>.5){K.gasT-=.5;fere(p,J.z.dps*.5,null,false,'gas');if(Math.random()<.3)vibra(.3,80)}if(!K.avG||J.t-K.avG>16){K.avG=J.t;fala('gasfora',1)}}}else{K.tGas=0;K.gasT=0}
  if(!g&&p.vida<100&&J.t-p.tDano>6)p.vida=Math.min(100,p.vida+dt*24);
  if(p.vida<34&&!K.fer){K.fer=true;toca('v_eu_ferido',{v:.7,ui:1})}else if(p.vida>70)K.fer=false;
  }
function salta(p){p.vy=5.75;p.chao=false;p.pulou=.12;K.tChao=-9;toca('salto',{v:.3});VM.q.v+=.6}
// ---- curas ----
function curas(p,dt){if(p.cura<=0){if((usou('placa')||p.auto)&&p.est!=='nada'){p.auto=false;if(p.placas<=0)J.ev.aviso?.('Sem placas');else if(p.col>=150)J.ev.aviso?.('Colete cheio');else{p.cura=p.curaD=1.05;p.curaT='placa';toca('placa_poe',{v:.6,ui:1});p.rec=-1;VM.rec=-1}}else if(usou('kit')&&p.est!=='nada'){if(p.kits<=0)J.ev.aviso?.('Sem kits');else if(p.vida>=100)J.ev.aviso?.('Vida cheia');else{p.cura=p.curaD=1.9;p.curaT='kit';toca('cura_som',{v:.6,ui:1});p.rec=-1;VM.rec=-1}}return}
  if(I.tiro&&I.ap.tiro>0){p.cura=0;p.auto=false;return}p.cura-=dt;if(p.cura<=0){if(p.curaT==='placa'){p.placas--;p.col=Math.min(150,p.col+50);vibra(.4,60);if(p.col<150&&p.placas>0)p.auto=true;else if(Math.random()<.4)toca('v_eu_placa',{v:.6,ui:1})}else{p.kits--;p.vida=100;if(Math.random()<.5)toca('v_eu_cura',{v:.6,ui:1})}J.ev.curou?.()}}
const MI=M4.novo(),ML=M4.novo();
// placa, kit ou granada na frente da câmera enquanto usa
export function mostraMao(){const p=J.eu;if(!p.vivo||K.tp>.1)return;let n=null,u=0;if(p.cura>0){n=p.curaT;u=1-p.cura/p.curaD}else if(K.gr>0){n='granada';u=1-K.gr/.42}if(!n)return;let x=0,y=0,z=-.42,rx=0,ry=0,rz=0,s=1;if(n==='placa'){const e=suave(0,.3,u),f=suave(.38,.55,u);x=-.02;y=mix(-.5,-.17,e)-f*.13;z=-.40+f*.12;rx=-.25+f*.5;ry=.35-f*.35;s=.8}else if(n==='kit'){const e=suave(0,.25,u)-suave(.82,1,u);y=mix(-.6,-.22,e)+Math.sin(u*26)*.006;x=.02;z=-.46;rx=.35;ry=.3+Math.sin(u*13)*.05;s=.85}else{const e=suave(0,.4,u),f=suave(.5,1,u);x=.16-f*.1;y=mix(-.4,-.12,e)+f*.1;z=-.40-f*.5;rz=-.3;rx=-f*2;s=1.15}M4.camera(ML,x,y,z,ry,rx,rz);for(let k=0;k<12;k++)if(k%4<3)ML[k]*=s;M4.mul(MI,Cam.m,ML);poeItem(n,MI,VM.amb,0)}
// ---- arma ----
const dir=[0,0,0];
function arma(p,A,a,dt,mira){const v=VM;if(v.id!==a.id&&!v.trocando)trocouArma();
  if(v.trocando){const t=v.trocando;t.t+=dt;if(t.t<.13)v.troca=1-t.t/.13;else{p.sl=t.s;v.trocando=null;trocaVM(p.a.id);v.troca=0;v.vazio=p.a.bal<=0;p.atiraEm=.2;J.ev.arma?.()}}else if(v.troca<1)v.troca=Math.min(1,v.troca+dt/.22);
  if(usou('troca'))troca(p,1-p.sl);if(usou('a1'))troca(p,0);if(usou('a2'))troca(p,1);
  const ocup=p.cura>0||K.gr>0||p.est==='nada'||p.est==='sobe';v.desce=amort(v.desce,ocup?1:0,ocup?14:11,dt);
  const pode=!v.trocando&&!ocup&&v.soco<=0;const alvoAds=mira&&pode&&p.rec<0&&!(A.porBala&&v.rec>=0)&&!(A.ferr&&v.ciclo>.07&&v.ciclo<.80)?1:0;const pa=v.ads;v.ads=lim(v.ads+(alvoAds?dt/A.ads:-dt/(A.ads*.8)),0,1);K.lun=A.luneta?suave(.80,.98,v.ads):0;v.esconde=K.lun>.5||K.tp>.12?1:0;const zz=mix(1,A.zoom,suave(0,1,v.ads));K.zoom=A.luneta?mix(1,zz,suave(.7,1,v.ads)):zz;
  // soco
  if(v.soco>0){const s0=v.soco;v.soco-=dt/.48;if(s0>.62&&v.soco<=.62)bate(p)}else if(usou('soco')&&!v.trocando&&p.est!=='nada'){v.soco=1;p.rec=-1;v.rec=-1;p.cura=0;toca('vento_soco',{v:.55})}
  // granada
  if(K.gr>0){const g=K.gr;K.gr-=dt;if(g>.12&&K.gr<=.12){p.gran--;const c=Math.cos(Cam.pit);lanca(p,Cam.x-Math.sin(Cam.yaw)*.4,Cam.y-.05,Cam.z-Math.cos(Cam.yaw)*.4,-Math.sin(Cam.yaw)*c,Math.sin(Cam.pit)+.12,-Math.cos(Cam.yaw)*c,19)}}else if(usou('gran')){if(p.gran<=0)J.ev.aviso?.('Sem granadas');else if(p.est!=='nada'&&!v.trocando){K.gr=.42;p.rec=-1;v.rec=-1;p.cura=0}}
  // recarga
  if(p.rec>=0&&A.ferr&&A.porBala&&v.abre<1){const a0=v.abre;v.abre=Math.min(1,v.abre+dt/.56);p.rec=0;v.rec=0;v.recW=1;for(const[u,n]of[[.50,'bolt_abre'],[.84,'bolt_tras']])if(a0<u&&v.abre>=u)toca(n,{v:.5})}
  else if(p.rec>=0){const r0=p.rec;p.rec+=dt/p.recD;v.rec=A.porBala?p.rec:p.rec;if(A.porBala){v.recW=Math.min(1,v.recW+dt*6);if(p.rec>=1){a.bal++;p.mun[A.mun]--;v.vazio=false;toca('cartucho'+(Math.random()*3|0),{v:.5});if(a.bal>=A.pente||p.mun[A.mun]<=0||p.para){if(A.ferr){p.rec=-1;v.rec=-1;v.ciclo=.53}else{p.rec=-2;v.sai=1}}else p.rec=0}if(I.ap.tiro>0&&a.bal>0)p.para=true}
    else{const pi=A.tipo==='Pistola';const vz=p.recVz,sl=a.id==='m4a1'||a.id==='scarl';for(const[u,n]of pi?[[.18,'pist_sai'],[.42,'bolso0'],[.715,'pist_entra'],[vz?.885:9,'pist_corre0']]:[[.18,'pente_sai'+(a.id==='ak47'?1:a.id==='mp5a5'?2:0)],[.42,'bolso0'],[.715,'pente_entra'+(a.id==='ak47'?1:a.id==='mp5a5'?2:0)],[.755,'tapa'],...(vz?A.ferr?[[.838,'bolt_abre'],[.874,'bolt_tras'],[.928,'bolt_frente'],[.957,'bolt_fecha']]:sl?[[.878,'ferrolho_f1']]:[[.850,'ferrolho_v0'],[.905,'ferrolho_f1']]:[])])if(r0<u&&p.rec>=u)toca(n,{v:.5});if(p.rec>=.78&&!p.cheio){p.cheio=true;const n=Math.min(A.pente-a.bal,p.mun[A.mun]);a.bal+=n;p.mun[A.mun]-=n;v.vazio=false}if(p.rec>=1){p.rec=-1;v.rec=-1}}}
  else if(p.rec===-2){v.recW-=dt*6;if(v.recW<=0){p.rec=-1;v.rec=-1;v.ciclo=A.bomba?.25:1;if(A.bomba)somCiclo(A,.3)}}
  const qr=usou('rec')||(I.ap.rec2>0&&!K.alvo&&usou('rec2'));if(qr&&pode&&p.rec===-1)recarrega(p,A,a);
  // ferrolho e bomba
  if(v.ciclo<1&&(A.bomba||A.ferr)){const c0=v.ciclo;v.ciclo=Math.min(1,v.ciclo+dt/(A.bomba?.62:.98));for(const[u,n]of A.bomba?[[.34,'bomba_v'],[.62,'bomba_f']]:[[.24,'bolt_abre'],[.40,'bolt_tras'],[.66,'bolt_frente'],[.80,'bolt_fecha']])if(c0<u&&v.ciclo>=u){toca(n,{v:.5});if(n==='bomba_v'||n==='bolt_tras')ejeta(p)}}
  // tiro
  p.atiraEm-=dt;K.bl=Math.max(0,K.bl-dt*(K.bl*3+.6));if(J.t-p.tiro>.22)p.nTiro=0;
  const prs=I.ap.tiro>0;if((A.auto?I.tiro:prs||(I.tiro&&A.tipo!=='Pistola'&&false))&&pode&&p.est!=='nada'&&K.tp<.3){if(p.rec===-1&&v.troca>.75){if(a.bal<=0){if(prs){I.ap.tiro=0;toca('seco',{v:.5});if(p.mun[A.mun]>0)recarrega(p,A,a);else{J.ev.aviso?.('Sem munição');if(Math.random()<.5)toca('v_eu_mun',{v:.6,ui:1});if(p.arm[1-p.sl]?.bal>0)troca(p,1-p.sl)}}}else if(!K.corre||v.corre<.45){let n=0;while(p.atiraEm<=0&&a.bal>0&&n<3&&(v.ciclo>=1||!(A.bomba||A.ferr))){tiro(p,A,a);n++;I.ap.tiro=0;if(!A.auto)break}}}else if(p.rec>=0&&!A.porBala&&prs&&p.cheio){p.rec=-1;v.rec=-1}}
  if(p.atiraEm<0&&!(I.tiro&&A.auto))p.atiraEm=Math.max(p.atiraEm,-.001);if(p.atiraEm<-.05)p.atiraEm=0;
  if(a.bal<=0&&p.mun[A.mun]>0&&p.rec===-1&&pode&&J.t-p.tiro>.35&&v.ciclo>=1&&!I.tiro)recarrega(p,A,a);
  // recuo volta sozinho
  const atir=J.t-p.tiro<.11;if(!atir){K.rp=amort(K.rp,0,8,dt);K.ry=amort(K.ry,0,8,dt)}K.arp=amort(K.arp,K.rp,34,dt);K.ary=amort(K.ary,K.ry,34,dt);
  K.imprec=(mix(A.esp[1],A.esp[0],suave(.35,1,v.ads))*(1+(v.ads>.8?.25:.85)*Math.min(1,hip(p.vx,p.vz)/6))+(p.chao?0:v.ads>.8?1:2.2)+K.bl*(v.ads>.8?.35:1))*(p.ag&&p.chao?.78:1);
  K.vi.vel=hip(p.vx,p.vz);K.vi.chao=p.chao;K.vi.corre=K.corre&&p.rec<0&&p.cura<=0;atualizaVM(dt,K.vi)}
export function recarrega(p,A,a){if(a.bal>=A.pente||p.mun[A.mun]<=0)return;p.rec=0;p.cheio=false;p.para=false;p.recVz=a.bal<=0;A.recVz=p.recVz;p.recD=recargaDe(A,a.rar,p.recVz);VM.recW=0;VM.rec=0;VM.abre=A.ferr&&A.porBala?0:1;soltaMira();if(Math.random()<.18&&J.t-(K.tv||-99)>18){K.tv=J.t;toca('v_eu_rec'+(Math.random()*2|0),{v:.55,ui:1})}}
const somCiclo=(A,t)=>{};
function ejeta(p){const e=VM.ejeta,m=Cam.m,k=1.6+Math.random();F.capsula(e[0],e[1],e[2],m[0]*k+m[4]*1.4+p.vx,m[1]*k+m[5]*1.6+.5,m[2]*k+m[6]*1.4+p.vz);if(Math.random()<.5)toca('capsula'+(Math.random()*2|0),{v:.10,at:.38+Math.random()*.1})}
function tiro(p,A,a){p.atiraEm=Math.max(p.atiraEm,-.03)+60/A.cad;a.bal--;p.tiro=J.t;p.nTiro++;const v=VM,ads=v.ads>.8;const n=A.bagos||1,k=coiceDe(A,a.rar);const yaw=Cam.yaw,pit=Cam.pit;for(let q=0;q<n;q++){const r=Math.sqrt(Math.random())*K.imprec*PI/180*(A.bagos?1:.5),t=Math.random()*TAU;const y=yaw+Math.cos(t)*r,pi=pit+Math.sin(t)*r,c=Math.cos(pi);const b=v.bocaT;dispara(p,Cam.x,Cam.y,Cam.z,-Math.sin(y)*c,Math.sin(pi),-Math.cos(y)*c,A.id,a.rar,K.lun>.5?Cam.x-Math.sin(yaw)*.6:b[0],K.lun>.5?Cam.y-.12:b[1],K.lun>.5?Cam.z-Math.cos(yaw)*.6:b[2])}
  // recuo: sobe com padrão e balança para os lados
  const t=p.nTiro,sb=(t===1?1.15:t<5?1:.78),pos=(p.ag?.82:1)*(ads?.86:1.05)*k;K.rp+=A.ry*sb*pos*PI/180;K.ry+=(Math.sin(t*.95+(A.cad%7))*.75+(Math.random()-.5)*.8)*A.rx*pos*PI/180*Math.min(1,.5+t*.12);K.bl=Math.min(4,K.bl+A.ry*.38);chuta(A,k,v.ads);if(a.bal<=0&&!A.ferr&&!A.bomba)v.vazio=true;if(A.bomba||A.ferr){v.ciclo=0}else ejeta(p);
  const m=Cam.m;if(!A.sil)F.clarao(v.bocaT[0],v.bocaT[1],v.bocaT[2],-m[8],-m[9],-m[10],(A.dano>50?1.25:.8)*(ads?.62:.95),true);toca('t_'+A.som,{v:A.sil?.7:.92,r:.97+Math.random()*.06,eco:VM.amb>.6&&!A.sil,pri:1});if(!A.sil)barulho(p,p.x,p.z,A.tipo==='Pistola'?85:140);else barulho(p,p.x,p.z,26);K.trT=Math.max(K.trT,A.ry*.045);vibra(Math.min(1,.25+A.ry*.14),70);J.ev.atirou?.()}
function bate(p){const c=Math.cos(Cam.pit),dx=-Math.sin(Cam.yaw)*c,dy=Math.sin(Cam.pit),dz=-Math.cos(Cam.yaw)*c;let al=null,bd=2.4;for(const q of J.pes){if(q===p||!q.vivo||q.est==='aviao')continue;const x=q.x-p.x,y=q.y+1-Cam.y,z=q.z-p.z,d=hip(x,z);if(d<bd&&Math.abs(y)<1.6&&(x*dx+z*dz)/(d||1)>.72){bd=d;al=q}}if(al){const at=Math.cos(al.yaw-p.yaw)>.4;toca('soco',{v:.8});F.impacto(al.x-dx*.3,al.y+1.35,al.z-dz*.3,-dx,0,-dz,9);fere(al,at?140:62,p,false,'soco',dx,dz,1);vibra(.8,110)}else if(raio(Cam.x,Cam.y,Cam.z,dx,dy,dz,1.7)){toca('i_conc1',{v:.4});F.impacto(R.x,R.y,R.z,R.nx,R.ny,R.nz,R.sup,.4)}K.trT=.12}
// ---- itens e interação ----
let tI=0;function itens(p,fx,fz){tI++;if(tI%3===0){let b=null,bs=-1;itensPerto(p.x,p.z,3,o=>{const dx=o.x-p.x,dz=o.z-p.z,d=hip(dx,dz);if(Math.abs(o.y-p.y)>1.9)return;if(o.k!=='arma'){if(d<1.55&&!(o.nao>J.t))if(!pegaAuto(p,o))o.nao=J.t+1.5;return}if(d>2.5)return;const c=(dx*fx+dz*fz)/(d||1);const s=c*1.5+(2.6-d)*.5;if((c>.45||d<.8)&&s>bs){bs=s;b=o}});for(const c of J.caixas)if(c.est==='chao'){const d=hip(c.x-p.x,c.z-p.z);if(d<2.7&&Math.abs(c.y-p.y)<2){b={cx:c}}}const cp=Math.cos(Cam.pit),q=veiPerto(p,Cam.x,Cam.y,Cam.z,-Math.sin(Cam.yaw)*cp,Math.sin(Cam.pit),-Math.cos(Cam.yaw)*cp);if(q&&(q[1]||!b))b={ve:q[0]};if(b!==K.alvo&&!(b?.cx&&K.alvo?.cx===b.cx)&&!(b?.ve&&K.alvo?.ve===b.ve)){K.alvo=b;J.ev.alvo?.(b)}}
  if(K.alvo&&usou('usa')){if(K.alvo.ve){entraVei(p,K.alvo.ve)}else if(K.alvo.cx){abreCaixa(K.alvo.cx)}else if(K.alvo.on){pegaArma(p,K.alvo);trocouArma();VM.vazio=p.a.bal<=0}K.alvo=null;J.ev.alvo?.(null)}}
// ---- dirigindo e pilotando ----
let semOlhar=9,pv={};function entraVei(p,v){if(!entra(p,v))return;p.yaw=v.yaw;p.pit=v.t==='heli'?-.10:-.17;K.vd=2.6;K.vfy=undefined;K.vrol=0;semOlhar=0;K.sac=0;VM.esconde=1;VM.ads=0;K.gr=0;soltaMira();I.tiro=false;v.trava=null;v.travaOk=false;v.tTr=0;J.ev.entrou?.(v)}
export function largaVei(p){const v=p.ve;if(!saiDe(p))return;K.tp=1;K.dist=7;VM.troca=0;VM.rec=-1;VM.ciclo=1;VM.soco=0;p.atiraEm=.3;soltaMira();if(p.est==='queda')K.hs=v.alt;J.ev.saiu?.(v)}
function dirige(p,dt,dx,dy){const v=p.ve,c=v.cmd,i=I,heli=v.t==='heli';VM.esconde=1;K.tp=1;K.lun=0;K.corre=false;K.zoom=amort(K.zoom,1,10,dt);K.rp=K.ry=K.arp=K.ary=0;semOlhar=Math.abs(dx)+Math.abs(dy)>1e-4||c.tiro?0:semOlhar+dt;
  if(heli){c.mz=i.mz;c.mx=i.mx;c.sobe=(i.sobe?1:0)-(i.desce?1:0);c.yaw=p.yaw;c.pit=p.pit;c.turbo=i.corre;c.tiro=i.tiro;p.pit=lim(p.pit,-1.25,.7);if(usou('mira'))c.mis=true}
  else{let th=i.mz;if(i.modo==='controle'&&!v.T.arma)th=lim(th+(i.rt||0)-(i.lt||0),-1,1);c.th=th;c.st=i.mx;c.hb=i.sobe?1:0;c.tiro=!!v.T.arma&&i.tiro;p.pit=lim(p.pit,-1.1,.75);if(semOlhar>(i.modo==='mouse'?1.15:.55)&&Math.abs(v.vf)>2.4){const q=1-Math.exp(-2.6*dt);p.yaw+=angDif(p.yaw,v.yaw+(v.vf<-3?PI:0))*q;p.pit=amort(p.pit,-.17,1.8,dt)}usou('mira')}
  usou('pula');usou('ag');usou('tiro');if(usou('soco')||usou('gran')){if(!heli&&J.t-(v.tBz||-9)>.5){v.tBz=J.t;toca('buzina',{v:.6});barulho(p,v.x,v.z,90)}}saude(p,dt);if(!p.vivo)return;if(usou('usa')||usou('rec2')&&false)largaVei(p)}
const _pt=[0,0,0];
// câmera de perseguição e ponto de mira; roda depois da física do veículo, para não tremer
export function camVei(dt){const p=J.eu,v=p.ve;if(!v||!p.vivo)return;const T=v.T,heli=v.t==='heli',sp=hip(v.vx,v.vy,v.vz),cp=Math.cos(p.pit),bx=Math.sin(p.yaw)*cp,by=-Math.sin(p.pit),bz=Math.cos(p.yaw)*cp;const D=T.cam[0]+Math.min(heli?3.2:2.4,sp*(heli?.09:.08));if(!(K.vd>0))K.vd=D;let fx=v.x,fy=v.y+T.cam[1],fz=v.z;K.vfy=K.vfy===undefined?fy:amort(K.vfy,fy,heli?14:13,dt);if(Math.abs(K.vfy-fy)>1.2)K.vfy=fy+Math.sign(K.vfy-fy)*1.2;fy=K.vfy;semCol(v);let d=D;if(raio(fx,fy,fz,bx,by,bz,D+.45))d=Math.max(1.4,R.d-.45);K.vd=d<K.vd?amort(K.vd,d,16,dt):amort(K.vd,d,3.6,dt);let cx=fx+bx*K.vd,cy=fy+by*K.vd,cz=fz+bz*K.vd;cy=Math.max(cy,altura(cx,cz)+.5,.35);
  K.sac=Math.max(0,Math.max(K.sac||0,v.tranco||0)-dt*2.6);v.tranco=0;K.trT=Math.max(0,K.trT-dt*1.6);const tr=(K.sac*K.sac*.030+K.trT*K.trT*.03)+(T.carro?Math.min(1,sp/30)*.0011*(v.nc?1:0):.0007*v.motor),t=J.t;Cam.x=cx;Cam.y=cy;Cam.z=cz;Cam.yaw=p.yaw+Math.sin(t*41)*tr;Cam.pit=lim(p.pit+Math.sin(t*37+1)*tr,-1.5,1.5);K.vrol=amort(K.vrol||0,heli?v.rol*.35:lim(-v.wy*Math.abs(v.vf)*-.0022,-.05,.05),4,dt);Cam.rol=K.vrol+Math.sin(t*33)*tr*.8;K.fov=amort(K.fov,Aj.fov+Math.min(15,sp*(heli?.32:.50)),4,dt);Cam.fov=K.fov*PI/180;C.zoom=1;E.exp=amort(E.exp,mix(1.5,1.18,suave(.05,.6,v.amb)),2.4,dt);VM.amb=v.amb;p.amb=v.amb;
  // para onde a mira aponta
  if(T.arma){const c=Math.cos(Cam.pit),ax=-Math.sin(Cam.yaw)*c,ay=Math.sin(Cam.pit),az=-Math.cos(Cam.yaw)*c,o=K.vd+(heli?1.5:.8),ox=cx+ax*o,oy=cy+ay*o,oz=cz+az*o;let a=raio(ox,oy,oz,ax,ay,az,520)?R.d:520;const al=Aj.mAss??0;for(const q of J.pes){if(!q.vivo||q===p||q.est==='aviao'||q.ve)continue;const x=q.x-ox,y=q.y+.95-oy,z=q.z-oz,u=x*ax+y*ay+z*az;if(u<2||u>a)continue;const ex=x-ax*u,ey=y-ay*u,ez=z-az*u,r=.55+u*(I.modo==='mouse'?.004:.012);if(ex*ex+ez*ez<r*r&&Math.abs(ey)<1.05+u*.004){a=u;_pt[0]=ex;_pt[1]=ey;_pt[2]=ez;break}}v.mira[0]=ox+ax*a;v.mira[1]=oy+ay*a;v.mira[2]=oz+az*a;
    if(heli)trava(v,dt,ax,ay,az)}
  comCol(v);p.dJ=0;p.corpo.vis=true;animaPessoa(p,dt)}
// míssil: segura a mira perto do alvo e ele trava
let tVe=0;function trava(v,dt,ax,ay,az){let b=null,bs=.13;const vale=(q,x,y,z,mx,peso)=>{const dx=x-Cam.x,dy=y-Cam.y,dz=z-Cam.z,d=hip(dx,dy,dz);if(d>mx||d<12)return;const a=Math.acos(lim((dx*ax+dy*ay+dz*az)/d,-1,1))*peso*(q===v.trava?.7:1);if(a<bs){bs=a;b=q}};for(const q of J.vei)if(q!==v&&q.est!=='morto'&&q.est!=='afogou'&&(q.piloto||velV(q)>1))vale(q,q.x,q.y+1,q.z,360,.8);for(const q of J.pes)if(q.vivo&&q!==J.eu&&!q.ve&&q.est!=='aviao')vale(q,q.x,q.y+1,q.z,230,1.1);
  if((tVe-=dt)<=0){tVe=.12;pv.ok=!!b&&livreEntre(v.x,v.y+1,v.z,b.x,b.y+1.2,b.z);if(b?.T){semCol(b);pv.ok=livreEntre(v.x,v.y+1,v.z,b.x,b.y+1.2,b.z);comCol(b)}pv.b=b}if(b!==pv.b||!pv.ok)b=b===pv.b?null:v.trava===b?b:null;
  if(b!==v.trava){v.trava=b;v.tTr=0;v.travaOk=false}if(b&&v.mis>0){const a=v.tTr;v.tTr+=dt;if(!v.travaOk){if((a/.2|0)!==(v.tTr/.2|0))toca('bipe',{v:.35,ui:1,r:1.3});if(v.tTr>.7){v.travaOk=true;toca('bipe2',{v:.5,ui:1,r:1.35})}}}}
// ---- ajuda de mira para toque e controle ----
function assiste(p,dt,mex){let b=null,bs=.115;const cy=Cam.yaw,cp=Cam.pit;for(const q of J.pes){if(q===p||!q.vivo||q.est==='aviao')continue;const x=q.x-Cam.x,y=q.y+1.15-Cam.y,z=q.z-Cam.z,d=hip(x,z);if(d>95||d<1)continue;const a=angDif(cy,Math.atan2(-x,-z)),e=Math.atan2(y,d)-cp,l=hip(a,e*1.1);const lm=Math.min(.16,.035+1.1/d);if(l<lm&&l<bs){bs=l;b=[a,e,l/lm,d,q]}}if(!b)return[1,0,0];atrS++;if(atrS%6===0)K.vAss=raio(Cam.x,Cam.y,Cam.z,...(()=>{const q=b[4],x=q.x-Cam.x,y=q.y+1.2-Cam.y,z=q.z-Cam.z,l=hip(x,y,z);return[x/l,y/l,z/l,l]})())?0:1;if(!K.vAss)return[1,0,0];const f=mex?Math.min(1,dt*(VM.ads>.5?3.4:2.0)):0;return[.52+.3*b[2],-b[0]*f*.55*(1-b[2]*.5),-b[1]*f*.38*(1-b[2]*.5)]}
// ---- câmera em primeira pessoa ----
function camera(p,dt){const ag=p.est==='desliza'?.74:p.ag?1.06:1.62;K.eh=amort(K.eh,p.est==='nada'?1.55:ag,p.est==='desliza'?16:12,dt);K.cy=amort(K.cy,0,9,dt);const v=hip(p.vx,p.vz),bob=p.chao&&p.est==='chao'?Math.min(1,v/6.5)*(1-VM.ads*.8):0,fs=VM.fase;const x=p.x,y=p.y-p.oy+K.eh+K.cy-Math.abs(Math.sin(fs))*.026*bob+(p.est==='nada'?Math.sin(J.t*1.7)*.05:0),z=p.z;const lat=p.vx*Math.cos(p.yaw)-p.vz*Math.sin(p.yaw);K.rol=amort(K.rol,-lat*.0022+(p.est==='desliza'?.045:0)+(p.est==='sobe'?-.03:0),9,dt);K.trT=Math.max(0,K.trT-dt*(1.4+K.trT*2));const tr=K.trT*K.trT*.05,ts=J.t*41;
  const yaw=p.yaw+K.ary+Math.sin(ts*1.3)*tr,pit=lim(p.pit+K.arp+Math.sin(ts)*tr+VM.q.x*.012,-1.54,1.54);let cx=x,cy=y,cz=z;if(K.tp>.001){const u=suave(0,1,K.tp),d=5.2*u;const c=Math.cos(pit);cx+=Math.sin(yaw)*c*d;cy+=(-Math.sin(pit))*d+.5*u;cz+=Math.cos(yaw)*c*d;cy=Math.max(cy,altura(cx,cz)+.4)}
  Cam.x=cx;Cam.y=Math.max(cy,p.est==='nada'?.18:-9);Cam.z=cz;Cam.yaw=yaw;Cam.pit=pit;Cam.rol=K.rol+Math.cos(ts*.9)*tr*.8;const fv=Aj.fov+(p.est==='desliza'?8:K.corre?4.5:0)*(1-VM.ads);K.fov=amort(K.fov,fv,9,dt);Cam.fov=2*Math.atan(Math.tan(K.fov*PI/360)/K.zoom);C.zoom=K.zoom;
  K.ta=(K.ta||0)-dt;if(K.ta<=0){K.ta=.1;K.am=ambiente(p.x,p.y+1,p.z)}VM.amb=amort(VM.amb,K.am??1,7,dt);p.amb=VM.amb;E.exp=amort(E.exp,mix(1.62,1.18,suave(.05,.6,VM.amb)),2.4,dt);if(K.tp>.04){p.corpo.semArma=false;p.dJ=0;animaPessoa(p,dt)}}
// ---- avião, queda e paraquedas ----
function tras(p,dt,dist,alt,k=9){const c=Math.cos(p.pit),tx=p.x+Math.sin(p.yaw)*c*dist,ty=p.y+alt-Math.sin(p.pit)*dist,tz=p.z+Math.cos(p.yaw)*c*dist;Cam.x=tx;Cam.y=Math.max(ty,altura(tx,tz)+.6);Cam.z=tz;Cam.yaw=p.yaw;Cam.pit=p.pit;Cam.rol=amort(Cam.rol,0,5,dt);K.fov=amort(K.fov,Aj.fov,5,dt);Cam.fov=K.fov*PI/180;C.zoom=1;E.exp=amort(E.exp,1.18,3,dt);VM.esconde=1}
function aviao(p,dt){const a=J.av;p.x=a.x;p.y=a.y;p.z=a.z;p.corpo.vis=false;K.tp=1;tras(p,dt,46,7);if(a.aberta&&(usou('pula')||usou('usa')||I.ap.tiro>0&&usou('tiro'))||a.d>a.tot-110)pulaDoAviao(p);else{usou('pula');usou('usa');usou('tiro')}}
export function pulaDoAviao(p=J.eu){const a=J.av;if(p.est!=='aviao')return;p.est='queda';p.corpo.vis=true;p.corpo.semArma=true;p.corpo.muda('queda',.05);p.x=a.x;p.y=a.y-3;p.z=a.z;p.vx=a.dx*24;p.vz=a.dz*24;p.vy=-7;K.dist=46;toca('vento_soco',{v:.8});J.ev.pulou?.()}
function cai(p,dt){const h=Math.max(-1,piso(p.x,p.y,p.z,0)),hs=p.y-h;const fx=-Math.sin(p.yaw),fz=-Math.cos(p.yaw),rx=-fz,rz=fx;let wx=fx*I.mz+rx*I.mx,wz=fz*I.mz+rz*I.mx;K.hs=hs;
  if(p.est==='queda'){const me=lim((-p.pit-.35)/.85,0,1)*Math.max(.0,I.mz>-.2?1:0),v=mix(25,17,me);const f=1-Math.exp(-2.4*dt);p.vx+=(wx*v-p.vx)*f;p.vz+=(wz*v-p.vz)*f;p.vy=amort(p.vy,mix(-29,-52,me),1.5,dt);K.merg=me;if(hs<52||(usou('pula')||I.ap.usa>0&&usou('usa'))&&hs<190){p.est='para';p.corpo.muda('para',.35);p.tPara=J.t;p.vy*=.5;toca('abre_pq',{v:.9});K.trT=.35;vibra(.8,200)}}
  else{const fr=I.mz<-.3,me=lim((-p.pit-.45)/.8,0,1)*(I.mz>.3?1:0),v=fr?5:mix(14.5,18,me);const f=1-Math.exp(-2*dt);p.vx+=(wx*v-p.vx)*f;p.vz+=(wz*v-p.vz)*f;p.vy=amort(p.vy,fr?-4.4:mix(-6.8,-12.5,me),2.6,dt);if(usou('pula')&&hs>75){p.est='queda';p.corpo.muda('queda',.3)}}
  p.x=lim(p.x+p.vx*dt,-508,508);p.z=lim(p.z+p.vz*dt,-508,508);p.y+=p.vy*dt;p.corpo.vis=true;const c=p.corpo;c.rol=amort(c.rol,-I.mx*.35,4,dt);K.dist=amort(K.dist??46,p.est==='para'?9.5:7,2.4,dt);const nh=Math.max(-1,piso(p.x,p.y,p.z,.8));if(p.y<=nh+.02){p.y=nh;p.est='chao';p.chao=true;p.aterr=5;p.pousou=J.t;p.vy=0;c.rol=0;c.incl=0;c.semArma=false;c.muda('chao',.2);K.tp=1;K.dist=6;VM.troca=0;VM.esconde=1;J.ev.pousei?.();fala('inicio')}
  p.dJ=0;animaPessoa(p,dt);tras(p,dt,K.dist,p.est==='para'?2.6:1.6);K.trT=Math.max(0,K.trT-dt*1.2);if(p.est==='queda'){const t=.0022*(1+K.merg*1.5);Cam.yaw+=Math.sin(J.t*47)*t;Cam.pit+=Math.sin(J.t*39)*t}}
// ---- depois de cair: assiste quem ficou ----
export function proxEspec(d=1){const v=J.pes.filter(q=>q.vivo&&q.est!=='aviao'&&q!==J.eu);if(!v.length){K.espec=null;return}let i=v.indexOf(K.espec);K.espec=v[((i<0?0:i+d)+v.length)%v.length];J.eu.yaw=K.espec.yaw;J.eu.pit=-.18}
function morto(dt){const p=J.eu;K.dead+=dt;VM.esconde=1;K.zoom=amort(K.zoom,1,8,dt);K.lun=0;K.gas=amort(K.gas||0,0,2,dt);C.zoom=1;p.corpo.vis=J.t-p.tMorte<14;p.dJ=hip(p.x-Cam.x,p.z-Cam.z);animaPessoa(p,dt);if(K.dead<2.6){const u=suave(0,1.4,K.dead);Cam.x=amort(Cam.x,p.x+Math.sin(p.yaw)*2.6,2.4,dt);Cam.z=amort(Cam.z,p.z+Math.cos(p.yaw)*2.6,2.4,dt);Cam.y=amort(Cam.y,Math.max(p.y+2.5,altura(Cam.x,Cam.z)+1.2),2.4,dt);const dx=p.x-Cam.x,dy=p.y+.3-Cam.y,dz=p.z-Cam.z;Cam.yaw+=angDif(Cam.yaw,Math.atan2(-dx,-dz))*Math.min(1,dt*5);Cam.pit=amort(Cam.pit,Math.atan2(dy,hip(dx,dz)),5,dt);Cam.rol=amort(Cam.rol,0,4,dt);Cam.fov=amort(Cam.fov,70*PI/180,4,dt);return}
  if(!K.espec||!K.espec.vivo){const m=p.quem&&p.quem.vivo?p.quem:null;if(m)K.espec=m;else proxEspec();if(!K.espec)return;p.yaw=K.espec.yaw;p.pit=-.15}if(usou('tiro')||usou('usa')||usou('pula'))proxEspec();const q=K.espec;if(!q)return;if(!(I.modo==='mouse'&&!I.preso)){}const c=Math.cos(p.pit),d=3.6;let ty=q.y-q.oy+1.75;let D=d;const ux=Math.sin(p.yaw)*c,uy=-Math.sin(p.pit),uz=Math.cos(p.yaw)*c;if(raio(q.x,ty,q.z,ux,uy,uz,d+.3))D=Math.max(.6,R.d-.3);const k=1-Math.exp(-14*dt);Cam.x+=(q.x+ux*D+Math.cos(p.yaw)*.5-Cam.x)*k;Cam.y+=(ty+uy*D-Cam.y)*k;Cam.z+=(q.z+uz*D-Math.sin(p.yaw)*.5-Cam.z)*k;Cam.yaw=p.yaw;Cam.pit=p.pit;Cam.rol=0;Cam.fov=72*PI/180;E.exp=amort(E.exp,mix(1.62,1.18,suave(.05,.6,q.amb??1)),2.4,dt)}
