// Bichos do morro: caramelo, rottweiler que morde, gato, galinha, pombo e urubu. Cada quadro da animação é uma linha de textura.
import {hip,gl,programa,usa,liga,vao,buf,Inst,tex2d,lim,mix,sorte,escolhe,PI,TAU,angDif,amort,desz,texCompoe,MIS} from './nucleo.js';
import {C} from './cena.js';
import {W,Qd,altura,esfera,conta,Som,limite} from './mundo.js';
import {piso,livre,livreEntre} from './fisica.js';
import {J,ambiente,fere} from './jogo.js';
import {Eu} from './jogador.js';
import * as F from './efeitos.js';
import * as S from './som.js';
const VS=`in vec2 aUv;in vec4 aI0,aI1,aI2,aI3;uniform sampler2D uOssos;uniform vec4 uPl;out vec3 vP,vN;out vec2 vU;flat out vec4 vC;
#inclui cena
vec3 le(int q,int s){return texelFetch(uOssos,ivec2(gl_VertexID,q*2+s),0).xyz;}
void main(){int a=int(aI2.x),b=int(aI2.y);vec3 p=mix(le(a,0),le(b,0),aI2.z)*aI0.w,n=mix(le(a,1),le(b,1),aI2.z);float r=aI1.y,cr=cos(r),sr=sin(r),t=aI2.w,ct=cos(t),st=sin(t);p=vec3(p.x*cr-p.y*sr,p.x*sr+p.y*cr,p.z);n=vec3(n.x*cr-n.y*sr,n.x*sr+n.y*cr,n.z);p=vec3(p.x,p.y*ct-p.z*st,p.y*st+p.z*ct);n=vec3(n.x,n.y*ct-n.z*st,n.y*st+n.z*ct);float c=cos(aI1.x),s=sin(aI1.x);vP=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+aI0.xyz;vN=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
 vU=aUv+vec2(aI3.w,0.);vC=vec4(aI3.rgb,aI1.z);gl_Position=uVP*vec4(vP,1.);}`;
const FS=`in vec3 vP,vN;in vec2 vU;flat in vec4 vC;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2D uTexA;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uCam.xyz-vP);vec3 c=texture(uTexA,vU).rgb*vC.rgb;vec4 l=longe(vP);float sl=solAqui(vP,n,l,0.);vec3 k=acende(c,.80,0.,n,v,vP,claro(vC.a),sl);k+=c*pow(1.-max(dot(n,v),0.),2.5)*sh(vec3(0,1,0))*.8;o=vec4(nevoa(k,vP),1.);}`;
const B={};let pB,pS,L=[],trilha=[],tT=0,susto=0,nv=0;
let tx=null;export async function montaBichos(D,img){tx=texCompoe(Qd.tex>=1024?2048:1024,Qd.tex>=1024?2048:1024,gl.SRGB8_ALPHA8,{uTexA:[img,true]},'o=vec4(texture(uTexA,vUv).rgb,1.);',{aniso:4});for(const n in D){const q=D[n],b=await desz(q.b),V=q.nv,Fq=q.nf;let o=0;const ps=new Int16Array(b,o,V*Fq*3);o+=V*Fq*6;const nr=new Int8Array(b,o,V*Fq*3);o+=V*Fq*3;const ix=new Uint16Array(b.slice(o,o+q.ni*2));o+=q.ni*2;const uv=new Uint16Array(b.slice(o,o+V*4));const T=new Float32Array(V*Fq*2*4);for(let f=0;f<Fq;f++)for(let i=0;i<V;i++)for(let k=0;k<3;k++){T[((f*2)*V+i)*4+k]=ps[(f*V+i)*3+k]/32767*q.esc;T[((f*2+1)*V+i)*4+k]=nr[(f*V+i)*3+k]/127}
    const I=new Inst(16,90);B[n]={...q,I,tex:tex2d(V,Fq*2,gl.RGBA16F,gl.RGBA,gl.FLOAT,T,{perto:true}),v:vao({aUv:[buf(uv),2,true],aI0:[I.b,4,false,false,64,0,1],aI1:[I.b,4,false,false,64,16,1],aI2:[I.b,4,false,false,64,32,1],aI3:[I.b,4,false,false,64,48,1]},ix)}}
  progsBichos()}
export function progsBichos(){pB=programa(VS,FS,{SOMBRA:Qd.sombra},'bicho');pS=programa(VS,'void main(){}',{},'bichoS')}
// pelagem: tinta por cima da textura e qual quadro da folha; a cor do meio é a dos pelos e penas que voam
const PEL={caramelo:[[1,1,1],[.82,.74,.68],[1.16,1.12,1.0],[.93,.86,.78],[.17,.19,.24],[1.3,1.45,1.75],[.62,.50,.42]].map(c=>[c,0,[.4,.25,.12]]),rott:[[[1,1,1],0,[.05,.04,.04]]],galinha:[[[1,1,1],0,[.35,.16,.07]],[[1,1,1],.25,[.8,.78,.72]],[[1,1,1],.5,[.08,.07,.07]],[[1.35,1.15,.8],0,[.5,.3,.12]]],pombo:[[[1,1,1],0,[.4,.42,.48]],[[.75,.78,.85],0,[.3,.32,.38]],[[1.5,1.45,1.4],0,[.7,.7,.7]]],urubu:[[[1,1,1],0,[.03,.03,.03]]]};
let ib=0;function cria(t,x,z,o={}){if(!B[t])return null;const q=PEL[t],p=q[t==='caramelo'&&ib%3?ib%4:(ib*5+(x*7|0)&1023)%q.length],b={t,i:ib++,x,z,y:o.y??piso(x,altura(x,z)+.8,z,0),yaw:Math.random()*TAU,v:0,est:'para',tE:Math.random()*3,cl:'',fq:Math.random()*8,esc:t==='rott'?sorte(1.08,.96):sorte(1.12,.88),tin:p[0],du:p[1],c:p[2],vida:t==='rott'?70:t==='galinha'?10:40,vivo:true,rol:0,casa:[x,z],alvo:null,tL:Math.random()*9,tB:0,...o};L.push(b);return b}
export function iniciaBichos(D){L=[];ib=0;trilha=[];susto=0;if(!D||!B.caramelo)return;for(const t of['caramelo','rott','gato','galinha'])for(const[x,z]of D[t]||[]){const y=piso(x,altura(x,z)+.8,z,0);if(livre(x,z,.2,y+.3,y+.6))cria(t,x,z)}for(const[x,y,z]of D.pombo)cria('pombo',x,z,{y,y0:y});
  if(MIS<3)for(let k=0;k<11;k++)cria('urubu',0,0,{y:0,cx:[-60,70,10][k%3],cz:[-60,20,110][k%3],cy:[158,132,104][k%3]+k*2.2,r:16+k*3.4,f:k*1.9,w:.10+.02*(k%4),esc:1})}
export const Bichos=()=>L;
// quem volta ao ponto de salvamento encontra os cães de volta na casa deles
export function acalmaBichos(){trilha=[];for(const b of L)if(b.t==='rott'&&b.vivo){b.x=b.casa[0];b.z=b.casa[1];b.y=piso(b.x,altura(b.x,b.z)+.8,b.z,0);b.est='para';b.tE=3;b.ciente=0;b.tU=-99}}
const som=(b,n,v=1,max=45)=>S.toca(n,{x:b.x,y:b.y+.4,z:b.z,v,ref:5,max,r:b.t==='rott'?.80+.06*(b.i%3):.95+.05*(b.i%5)});
const LAT=['cao0','cao1','cao2','cao3'],BRA=['rott0','rott1','rott2'];
// tiro, explosão, correria: cada um reage do seu jeito
export function assusta(x,z,r,forte=true){for(const b of L){if(!b.vivo||b.t==='urubu')continue;const d=hip(b.x-x,b.z-z);if(d>r)continue;if(b.t==='pombo'){if(b.est!=='voa'&&d<r*.6){b.est='voa';b.tE=0;b.dir=Math.atan2(b.x-x,b.z-z)+sorte(.8,-.8);if(Math.random()<.4)som(b,'asas',.6,30)}}else if(b.t==='rott'){if(!forte||d<26)b.ciente=J.t}else if(d<r*.7){b.est='foge';b.tE=1.6+Math.random()*2.4;b.dir=Math.atan2(b.x-x,b.z-z)+sorte(.7,-.7);if(b.tL<=0){b.tL=2+Math.random()*3;if(b.t==='galinha')som(b,'galinha'+(Math.random()*3|0),.9,34);else if(b.t==='caramelo'&&Math.random()<.5)som(b,escolhe(LAT),.9)}}}}
function anda(b,dt,dir,v){ // tenta a direção; se bater, desvia
  const r=b.t==='galinha'||b.t==='gato'?.14:.24;for(const g of[0,.5,-.5,1.1,-1.1,1.9,-1.9]){const a=dir+g,x=b.x+Math.sin(a)*v*dt*1.5,z=b.z+Math.cos(a)*v*dt*1.5,ax=b.x+Math.sin(a)*(r+.18),az=b.z+Math.cos(a)*(r+.18),y=piso(ax,b.y+.1,az,.62,.1);if(Math.abs(y-b.y)>.75||!livre(ax,az,r,y+.34,y+.62)||limite(ax,az)<1)continue;b.x+=Math.sin(a)*v*dt;b.z+=Math.cos(a)*v*dt;b.yaw+=angDif(b.yaw,a+PI)*(1-Math.exp(-(v>3?10:6)*dt));b.v=v;return g===0?1:2}b.v=0;return 0}
const JT={};
function clipe(b,n,dt,vel){const c=B[b.t].cl[n]||[0,1];if(b.cl!==n){b.cl=n;b.fq=0}b.fq=(b.fq+dt*vel)%c[1];b.fa=c[0]+(b.fq|0);b.fb=c[0]+((b.fq|0)+1)%c[1];b.mx=b.fq%1}
export function rodaBichos(dt){const p=J.eu,t=J.t;if(!p)return;
  // rastro do jogador: o rottweiler segue pelo cheiro quando perde de vista
  tT-=dt;if(tT<=0&&p.vivo){tT=.22;const u=trilha[trilha.length-1];if(!u||hip(u[0]-p.x,u[2]-p.z)>.6){trilha.push([p.x,p.y,p.z]);if(trilha.length>110)trilha.shift()}}
  for(const b of L){const dx=p.x-b.x,dz=p.z-b.z,d=hip(dx,dz),dy=Math.abs(p.y-b.y);b.d=d;
    if(b.t==='urubu'){b.f+=b.w*dt;b.x=b.cx+Math.cos(b.f)*b.r;b.z=b.cz+Math.sin(b.f)*b.r;b.y=b.cy+Math.sin(t*.3+b.i)*2;b.yaw=-b.f+PI;b.rol=.35;clipe(b,'voa',dt,5);continue}
    if(!b.vivo){b.rol=amort(b.rol,b.lado*1.5,8,dt);continue}if(d>95&&b.est!=='voa')continue;b.tE-=dt;b.tL-=dt;b.v=0;
    if(b.t==='pombo'){if(b.est==='voa'){b.tV=(b.tV||0)+dt;const v=8;b.dir+=Math.sin(b.i+t)*dt*.9;b.x+=Math.sin(b.dir)*v*dt;b.z+=Math.cos(b.dir)*v*dt;b.y+=(b.tV<2.4?4.4:Math.sin(t+b.i)*.6)*dt;b.yaw=b.dir+PI;clipe(b,'voa',dt,24);if(b.tV>9&&d>45){b.est='para';b.tV=0;b.x=b.casa[0];b.z=b.casa[1];b.y=b.y0}}else{clipe(b,'cisca',dt,Math.sin(t*.7+b.i*2)>.1?7:.001);if(d<4.5&&dy<3)assusta(p.x,p.z,8)}continue}
    if(b.t==='galinha'){if(d<2.3&&dy<1.5&&b.est!=='foge'){b.est='foge';b.tE=1.2+Math.random();b.dir=Math.atan2(-dx,-dz)+sorte(.9,-.9);if(b.tL<=0){b.tL=1.5;som(b,'galinha'+(Math.random()*3|0),.8,30)}}
      if(b.est==='foge'){if(!anda(b,dt,b.dir,3.4))b.dir+=2;clipe(b,'anda',dt,24);if(b.tE<=0)b.est='para'}else if(b.est==='anda'){if(!anda(b,dt,b.dir,.55))b.tE=0;clipe(b,'anda',dt,9);if(b.tE<=0){b.est='para';b.tE=1.5+Math.random()*4}}else{clipe(b,'cisca',dt,6);if(b.tE<=0){b.est='anda';b.tE=1+Math.random()*2;const h=hip(b.casa[0]-b.x,b.casa[1]-b.z);b.dir=h>3?Math.atan2(b.casa[0]-b.x,b.casa[1]-b.z):Math.random()*TAU;if(d<26&&b.tL<=0&&Math.random()<.35){b.tL=6+Math.random()*9;som(b,'galinha'+(Math.random()*3|0),.45,24)}}}}
    else if(b.t==='gato'){if(b.est==='foge'||d<3&&dy<1.5&&(b.est='foge',b.tE=1.6,b.dir=Math.atan2(-dx,-dz)+sorte(.6,-.6),1)){if(!anda(b,dt,b.dir,5.2))b.dir+=2;clipe(b,'corre',dt,26);if(b.tE<=0)b.est='para'}else if(b.est==='anda'){if(!anda(b,dt,b.dir,.8))b.tE=0;clipe(b,'anda',dt,11);if(b.tE<=0){b.est='para';b.tE=4+Math.random()*8}}else{clipe(b,'olha',dt,2.2);if(b.tE<=0){b.est='anda';b.tE=2+Math.random()*3;b.dir=Math.random()*TAU;if(d<18&&b.tL<=0){b.tL=14;som(b,'gato0',.5,24)}}}}
    else if(b.t==='caramelo'){ // amigo: passeia, late para a confusão e às vezes acompanha
      if(b.est==='foge'){if(!anda(b,dt,b.dir,6.4))b.dir+=1.7;clipe(b,'corre',dt,22);if(b.tE<=0){b.est='para';b.tE=1}}
      else if(b.est==='segue'){if(d>2.6&&dy<2.2){const v=d>7?5.6:2.2;if(!anda(b,dt,Math.atan2(dx,dz),v))b.tE-=dt*3;clipe(b,v>3?'corre':'anda',dt,v>3?20:16)}else{b.yaw+=angDif(b.yaw,Math.atan2(-dx,-dz))*(1-Math.exp(-4*dt));clipe(b,'olha',dt,3)}if(b.tE<=0||d>16){b.est='para';b.tE=2;b.nseg=t+30}}
      else if(b.est==='anda'){if(!anda(b,dt,b.dir,1.15))b.tE=0;clipe(b,'anda',dt,12);if(b.tE<=0){b.est='para';b.tE=2+Math.random()*5}}
      else{clipe(b,'olha',dt,2.6);if(d<6&&dy<2&&t>(b.nseg||0)&&p.vivo&&livreEntre(b.x,b.y+.5,b.z,p.x,p.y+1,p.z)){b.est='segue';b.tE=9+Math.random()*14;som(b,escolhe(LAT),.6,30);b.tL=5}else if(b.tE<=0){b.est='anda';b.tE=2+Math.random()*5;const h=hip(b.casa[0]-b.x,b.casa[1]-b.z);b.dir=h>14?Math.atan2(b.casa[0]-b.x,b.casa[1]-b.z):Math.random()*TAU}}
      if(d<60&&b.tL<=0){b.tL=5+Math.random()*16;if(t-p.tiro<4?Math.random()<.7:Math.random()<.25)som(b,escolhe(LAT),.8,60)}}
    else rott(b,dt,p,d,dy,dx,dz,t);
    const h=piso(b.x,b.y,b.z,.62,.12);b.y=h>b.y?amort(b.y,h,16,dt):Math.max(h,b.y-6*dt)}}
// rottweiler: rosna, dispara e morde; sobe no telhado ou no muro que ele não alcança
function rott(b,dt,p,d,dy,dx,dz,t){const ve=p.vivo&&d<17&&dy<3&&livreEntre(b.x,b.y+.6,b.z,p.x,p.y+.9,p.z);if(ve)b.tU=t;
  if(b.est!=='ataca'){if(ve&&(d<11||b.ciente&&t-b.ciente<5)){b.est='ataca';b.tE=.65;b.ronda=0;som(b,'rosna',1.1,40);b.ti=trilha.length-1}
    else if(b.est==='anda'){if(!anda(b,dt,b.dir,1.0))b.tE=0;clipe(b,'anda',dt,10);if(b.tE<=0){b.est='para';b.tE=2+Math.random()*4}}
    else{clipe(b,'olha',dt,2);if(b.tE<=0){b.est='anda';b.tE=2+Math.random()*3;const h=hip(b.casa[0]-b.x,b.casa[1]-b.z);b.dir=h>5?Math.atan2(b.casa[0]-b.x,b.casa[1]-b.z):Math.random()*TAU}if(d<40&&b.tL<=0&&Math.random()<dt*.25){b.tL=8;som(b,escolhe(BRA),.8,60)}}return}
  if(!p.vivo||t-(b.tU||0)>9||hip(b.x-b.casa[0],b.z-b.casa[1])>55){b.est='para';b.tE=2;b.ciente=0;return}
  if(b.tE>0){b.yaw+=angDif(b.yaw,Math.atan2(-dx,-dz))*(1-Math.exp(-9*dt));clipe(b,'olha',dt,4);return}
  if(b.tL<=0){b.tL=.9+Math.random()*1.1;som(b,escolhe(BRA),1.1,60)}
  if(d<1.15&&dy<1.1){b.yaw+=angDif(b.yaw,Math.atan2(-dx,-dz))*(1-Math.exp(-12*dt));b.bote=(b.bote||0)-dt;clipe(b,'olha',dt,14);if(b.bote<=0){b.bote=.95;b.pula=.28;som(b,'mordida',1.2,30);fere(p,[11,16,22][J.dif??1],null,false,'mordida',-dx/(d||1),-dz/(d||1));Eu.trT=Math.max(Eu.trT||0,.5);F.impacto(p.x-dx*.3,p.y+.7,p.z-dz*.3,-dx,.4,-dz,9)}return}
  let dir=Math.atan2(dx,dz);if(!ve){let k=-1;for(let i=trilha.length-1;i>=Math.max(0,trilha.length-60);i-=2){const q=trilha[i];if(hip(q[0]-b.x,q[2]-b.z)<13&&livreEntre(b.x,b.y+.5,b.z,q[0],q[1]+.5,q[2])){k=i;break}}if(k>=0){const q=trilha[k];dir=Math.atan2(q[0]-b.x,q[2]-b.z)}}
  const r=anda(b,dt,dir,d<2?4:7.4);clipe(b,r?'corre':'olha',dt,r?24:8)}
// ---- bala ----
const R_={galinha:.17,gato:.17,caramelo:.32,rott:.40,pombo:.13};let avT=-9;
export function balaBicho(ox,oy,oz,dx,dy,dz,mx,b0){let best=mx,q=null;for(const b of L){if(!b.vivo||b.t==='urubu'||b.d>120)continue;const r=R_[b.t]*b.esc,h=b.t==='rott'?.45:b.t==='caramelo'?.36:.15;const px=b.x-ox,py=b.y+h-oy,pz=b.z-oz,t=px*dx+py*dy+pz*dz;if(t<0||t>best)continue;const e=px*px+py*py+pz*pz-t*t;if(e<r*r){best=t;q=b}}if(!q)return -1;const eu=b0.p===J.eu,x=ox+dx*best,y=oy+dy*best,z=oz+dz*best;
  if(q.t==='caramelo'||q.t==='gato'){q.est='foge';q.tE=4;q.dir=Math.atan2(dx,dz);som(q,q.t==='gato'?'gato1':'ganido',1.1,40);if(eu&&J.t-avT>4){avT=J.t;J.ev.aviso?.(q.t==='gato'?'Deixa o gato em paz!':'No caramelo não!',2.6)}return best}
  q.vida-=b0.a.dano;if(q.t==='rott'){F.impacto(x,y,z,-dx,-dy,-dz,9);if(eu)J.ev.acertei?.({vida:q.vida},b0.a.dano,false,false,q.vida<=0);if(q.vida>0){q.ciente=J.t;if(q.est!=='ataca'){q.est='ataca';q.tE=.2;q.tU=J.t}som(q,'ganido',.8,40)}}else for(let k=0;k<7;k++)F.part('poeira',x,y,z,sorte(1.6,-1.6),1+Math.random()*1.6,sorte(1.6,-1.6),.9,.05,.16,q.c[0]*2.2,q.c[1]*2.2,q.c[2]*2.2,.9,0,3,1.2,sorte(3,-3));
  if(q.vida<=0){q.vivo=false;q.lado=Math.random()<.5?-1:1;q.est='morto';som(q,q.t==='rott'?'ganido':'galinha0',.9,40)}return best}
// ---- desenho ----
const pf=new Float32Array(24);let nS=0;
export function preparaBichos(){for(const n in B)B[n].I.n=0;nS=0;const cx=C.cam[0],cy=C.cam[1],cz=C.cam[2];for(const b of L){const A=B[b.t],d=hip(b.x-cx,b.y-cy,b.z-cz);if(d>(b.t==='urubu'?600:b.t==='rott'||b.t==='caramelo'?95:55)||A.I.n>=A.I.max||b.fa===undefined)continue;if(d>4&&!esfera(b.x,b.y+.3,b.z,b.t==='urubu'?2:1))continue;b.tAm=(b.tAm||0)-1;if(b.tAm<=0){b.tAm=20;b.am=b.t==='urubu'?1:ambiente(b.x,b.y+.4,b.z)}const o=A.I.n++*16,D=A.I.d,pl=b.pula>0?Math.sin((b.pula-=.016)/.28*PI):0;D[o]=b.x;D[o+1]=b.y+(b.vivo?pl*.25:.05);D[o+2]=b.z;D[o+3]=b.esc;D[o+4]=b.yaw;D[o+5]=b.rol;D[o+6]=b.am??1;D[o+7]=0;D[o+8]=b.fa;D[o+9]=b.fb;D[o+10]=b.mx;D[o+11]=pl*.35;D[o+12]=b.tin[0];D[o+13]=b.tin[1];D[o+14]=b.tin[2];D[o+15]=b.du;if(d<40&&b.t!=='urubu')nS++}for(const n in B)B[n].I.envia();return nS>0}
function des(P){let u=null;for(const n in B){const A=B[n];if(!A.I.n)continue;if(!u){u=usa(P.pronto());liga(9,tx)}liga(14,A.tex);gl.bindVertexArray(A.v);gl.drawElementsInstanced(gl.TRIANGLES,A.ni,gl.UNSIGNED_SHORT,0,A.I.n);conta.tri+=A.ni/3*A.I.n;conta.ch++}}
export function desenhaBichos(){if(!pB)return;gl.disable(gl.CULL_FACE);des(pB);gl.enable(gl.CULL_FACE)}
export function sombraBichos(){if(pS&&nS)des(pS)}
