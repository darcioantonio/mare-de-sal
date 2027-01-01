// Efeitos: partículas, traçantes, marcas, clarões e luzes. Tudo em vetores fixos, sem criar lixo durante a partida.
import {gl,programa,usa,liga,vao,buf,Inst,texCompoe,sorte,lim,TAU} from './nucleo.js';
import {C} from './cena.js';
import {W,Qd,conta,altura} from './mundo.js';
const A=2048,Fr={explosao:[0,0,204,204,5,25],fumaca:[1024,0,128,128,8,64],chama:[0,1024,64,128,16,64],cl0:[1024,1024,256,256,1,1],cl1:[1280,1024,256,256,1,1],cl2:[1536,1024,256,256,1,1],cl3:[1792,1024,256,256,1,1],brilho:[1024,1280,256,256,1,1],faisca:[1280,1280,256,256,1,1],poeira:[1536,1280,256,256,1,1],anel:[1792,1280,256,256,1,1],sangue:[1024,1536,256,256,1,1],agua:[1280,1536,256,256,1,1],caco:[1536,1536,256,256,1,1],capsula:[1792,1536,256,256,1,1],gas:[256,1792,256,256,1,1],nuvem:[512,1792,256,256,1,1],estrela:[768,1792,256,256,1,1]};
const NM=Object.keys(Fr),FI=Object.fromEntries(NM.map((n,i)=>[n,i])),FA=NM.map(n=>Fr[n]);
const MX=900,P={n:0};for(const k of['x','y','z','vx','vy','vz','t','d','s0','s1','r','vr','cr','cg','cb','a','lz','ar','g','f','e'])P[k]=new Float32Array(MX);let livre=0;
let I,Vq,pP,pD,D,Dv,dn=0,dp=0;const DM=240;const LUZ=[{t:0,d:1,r:0,c:[0,0,0]},{t:0,d:1,r:0,c:[0,0,0]},{t:0,d:1,r:0,c:[0,0,0]}];
export function montaEfeitos(img){W.tex.vfx=texCompoe(Qd.tex>=1024?A:1024,Qd.tex>=1024?A:1024,gl.RGBA8,{uTexA:[img.vfx_c,false],uTexB:[img.vfx_a,false]},'o=vec4(texture(uTexA,vUv).rgb,texture(uTexB,vUv).r);');const q=buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));const mk=(I,n)=>vao({aPos:[q,2],aI0:[I.b,4,false,false,n*16,0,1],aI1:[I.b,4,false,false,n*16,16,1],aI2:[I.b,4,false,false,n*16,32,1],...(n>3?{aI3:[I.b,4,false,false,n*16,48,1]}:{})});I=new Inst(16,MX+400);Vq=mk(I,4);D=new Inst(12,DM);Dv=mk(D,3);progsEfeitos()}
export function progsEfeitos(){pP=programa(`in vec2 aPos;in vec4 aI0,aI1,aI2,aI3;out vec2 vU;out vec4 vC;out vec3 vP;
#inclui cena
void main(){vec3 c=aI0.xyz,p;vec2 q=aPos;if(aI3.w>0.){vec3 a=aI3.xyz,v=normalize(uCam.xyz-c),l=normalize(cross(a,v)+1e-5);p=c+a*q.x+l*q.y*aI3.w;}else{float s=sin(aI3.x),k=cos(aI3.x);q=vec2(q.x*k-q.y*s,q.x*s+q.y*k)*aI0.w;p=c+uCamM[0].xyz*q.x+uCamM[1].xyz*q.y*(aI3.y>0.?aI3.y:1.);}vP=p;vU=aI1.xy+vec2(aPos.x*.5+.5,.5-aPos.y*.5)*aI1.zw;vC=aI2;gl_Position=uVP*vec4(p,1.);}`,`in vec2 vU;in vec4 vC;in vec3 vP;out vec4 o;uniform sampler2D uTexA;
#inclui cena
#inclui ceu
#inclui nevoa
void main(){vec4 t=texture(uTexA,vU);float a=t.a*vC.a;vec3 c=t.rgb*t.rgb*(t.a>.01?1.:1.);c=t.a>.02?c/t.a:c;float d=distance(vP,uCam.xyz);float n=smoothstep(.15,.9,d);if(a>.004){vec3 k=nevoa(c*vC.rgb,vP);o=vec4(k*a,a)*n;}else o=vec4(c*vC.rgb*abs(vC.a)*exp(-d*.0012),0.);}`,{},'part');
  pD=programa(`in vec2 aPos;in vec4 aI0,aI1,aI2;out vec2 vU;out vec3 vP;flat out vec4 vN;
#inclui cena
void main(){vec3 n=aI2.xyz,t=normalize(abs(n.y)>.9?cross(n,vec3(1,0,0)):cross(vec3(0,1,0),n)),b=cross(n,t);float s=sin(aI2.w),c=cos(aI2.w);vec2 q=vec2(aPos.x*c-aPos.y*s,aPos.x*s+aPos.y*c)*aI0.w;vP=aI0.xyz+t*q.x+b*q.y+n*.006;vU=aI1.xy+(aPos*vec2(.5,-.5)+.5)*aI1.zw;vN=vec4(n,1.);gl_Position=uVP*vec4(vP,1.);}`,`in vec2 vU;in vec3 vP;flat in vec4 vN;out vec4 o;uniform sampler2D uTexA;
#inclui cena
#define SEM_REFLEXO 1
#inclui luz
void main(){vec4 t=texture(uTexA,vU);if(t.a<.01)discard;vec3 c=pow(t.rgb/t.a,vec3(2.2));vec4 l=longe(vP);float s=solLonge(vP,l);vec3 k=c*(sh(vN.xyz)*max(l.g,.5)+uSolCor.rgb*max(dot(vN.xyz,uSol.xyz),0.)*s);o=vec4(nevoa(k,vP)*t.a,t.a);}`,{SOMBRA:0},'marca')}
// cria uma partícula; o: opções nomeadas ficam em um objeto reaproveitado por quem chama
export function part(f,x,y,z,vx,vy,vz,d,s0,s1,r,g,b,a,lz=0,ar=0,gr=0,vr=0,e=0){let i=livre;for(let k=0;k<MX;k++){i=(livre+k)%MX;if(P.t[i]>=P.d[i])break}livre=(i+1)%MX;P.x[i]=x;P.y[i]=y;P.z[i]=z;P.vx[i]=vx;P.vy[i]=vy;P.vz[i]=vz;P.t[i]=0;P.d[i]=d;P.s0[i]=s0;P.s1[i]=s1;P.r[i]=Math.random()*TAU;P.vr[i]=vr;P.cr[i]=r;P.cg[i]=g;P.cb[i]=b;P.a[i]=a;P.lz[i]=lz;P.ar[i]=ar;P.g[i]=gr;P.f[i]=FI[f];P.e[i]=e;return i}
const S=()=>Math.random()*2-1;
export function luz(k,x,y,z,r,cr,cg,cb,d){const l=LUZ[k];l.t=0;l.d=d;l.r=r;l.x=x;l.y=y;l.z=z;l.c[0]=cr;l.c[1]=cg;l.c[2]=cb}
// sup: 0 concreto 1 madeira 2 metal 3 telha 4 capim 5 terra 6 areia 7 pedra 8 tronco -1 chão
// tiro na cabeça: jato curto para trás
export function cabeca(x,y,z,dx,dy,dz){for(let i=0;i<9;i++)part('sangue',x+dx*.12,y+dy*.12,z+dz*.12,dx*(1.5+Math.random()*2.6)+S()*.9,dy*2+S()*.9+.7,dz*(1.5+Math.random()*2.6)+S()*.9,.45,.05,.30,1.5,1.2,1.2,.9,0,3,5)}
export function impacto(x,y,z,nx,ny,nz,sup,forte=1){const s=.9+.5*forte;if(sup===9){for(let i=0;i<3;i++)part('sangue',x,y,z,nx*1.2+S()*.6,ny*1.2+S()*.6+.4,nz*1.2+S()*.6,.32,.05,.26,1.6,1.3,1.3,.85,0,3,2);return}
  const c=sup===2?[.9,.85,.75]:sup===1||sup===8?[.75,.55,.36]:sup===6?[1.25,1.05,.78]:sup===4||sup===5||sup===-1?[.72,.56,.38]:sup===3?[1.0,.52,.34]:[1.05,1.0,.92];
  for(let i=0;i<3;i++)part('poeira',x+nx*.05,y+ny*.05,z+nz*.05,nx*(1.4+i*.7)+S()*.7,ny*(1.4+i*.7)+S()*.7+.35,nz*(1.4+i*.7)+S()*.7,.5+Math.random()*.35,.06*s,(.34+.16*i)*s,c[0]*1.4,c[1]*1.4,c[2]*1.4,.62,0,4,-.25,S()*2);
  if(sup===2){for(let i=0;i<6;i++){const v=3+Math.random()*5;part('faisca',x,y,z,(nx+S()*.8)*v,(ny+S()*.8)*v+1,(nz+S()*.8)*v,.16+Math.random()*.2,.010,.004,9,6,2.6,-1,.035,1,14)}part('estrela',x+nx*.03,y+ny*.03,z+nz*.03,0,0,0,.06,.22,.1,6,4.6,2.6,-1)}
  else for(let i=0;i<4;i++){const v=1.5+Math.random()*3;part('caco',x,y,z,(nx+S()*.7)*v,(ny+S()*.7)*v+1.4,(nz+S()*.7)*v,.55,.014+Math.random()*.02,.012,c[0]*1.5,c[1]*1.5,c[2]*1.5,1,0,.4,12,S()*18)}
  marca(x,y,z,nx,ny,nz,sup===2?1:sup===1||sup===8?2:sup===-1||sup===4||sup===5||sup===6?3:0,sup===-1||sup>=4&&sup<7?.10:.055+.02*Math.random())}
export function marca(x,y,z,nx,ny,nz,t,s){const o=dp*12,d=D.d;dp=(dp+1)%DM;D.n=dn=Math.min(DM,dn+1);d[o]=x;d[o+1]=y;d[o+2]=z;d[o+3]=s;const u=t===4?[0,1792]:[t*256,1536];d[o+4]=u[0]/A;d[o+5]=u[1]/A;d[o+6]=d[o+7]=256/A;d[o+8]=nx;d[o+9]=ny;d[o+10]=nz;d[o+11]=Math.random()*TAU;D.sujo=true}
export function limpaMarcas(){dn=dp=0;D.n=0;P.t.fill(1);P.d.fill(0)}
export function respingo(x,z,f=1){for(let i=0;i<2;i++)part('agua',x+S()*.1,.25*f,z+S()*.1,0,1.2*f,0,.42,.18*f,.62*f,1.9,2,2.1,.85,0,1,5);part('poeira',x,.2,z,0,.8,0,.5,.1,.6*f,2,2.1,2.2,.35,0,2,1)}
export function clarao(x,y,z,dx,dy,dz,f,meu){const n='cl'+(Math.random()*4|0);part(n,x+dx*.05,y+dy*.05,z+dz*.05,0,0,0,meu?.034:.05,.20*f,.26*f,7,5.2,3.2,-1);part('brilho',x,y,z,0,0,0,.05,.34*f,.3*f,2.2,1.4,.6,-1);if(Math.random()<.7)part('poeira',x+dx*.15,y+dy*.15,z+dz*.15,dx*2.4+S()*.2,dy*2.4+.3,dz*2.4+S()*.2,.45,.05,.30*f,1.1,1.1,1.1,meu?.12:.25,0,5,-.3,S());luz(meu?0:1,x+dx*.2,y+dy*.2+.05,z+dz*.2,meu?7:9,9*f,6*f,2.8*f,.055)}
export function capsula(x,y,z,vx,vy,vz){part('capsula',x,y,z,vx,vy,vz,.55,.013,.013,2.4,2.1,1.5,1,0,.2,13,20+Math.random()*16)}
export function explosao(x,y,z,f=1){part('explosao',x,y+1.5*f,z,0,.6,0,1.15,3.3*f,4.3*f,3.4,2.7,2.1,1,0,0,0,0,1);part('explosao',x+S(),y+1.0*f,z+S(),S()*.8,1,S()*.8,1.35,2.2*f,3.4*f,3.2,2.6,2,1,0,0,0,0,1);part('brilho',x,y+1,z,0,0,0,.16,5*f,7*f,9,6,3,-1);part('anel',x,y+.6,z,0,0,0,.20,.8*f,5.5*f,1,.95,.85,-.22);
  for(let i=0;i<9;i++){const a=Math.random()*TAU,v=2+Math.random()*6*f;part('poeira',x,y+.3,z,Math.cos(a)*v,1.2+Math.random()*3,Math.sin(a)*v,1.3+Math.random()*.9,.6*f,2.6*f,.95,.82,.66,.65,0,2.4,.2,S())}for(let i=0;i<16;i++){const v=6+Math.random()*13;part('faisca',x,y+.5,z,S()*v,Math.random()*v*.9+2,S()*v,.4+Math.random()*.6,.022,.008,9,5,1.6,-1,.03,.6,14)}for(let i=0;i<4;i++)part('fumaca',x+S()*f,y+1.4,z+S()*f,S()*.6,1.1+Math.random(),S()*.6,3.2+Math.random()*1.6,1.3*f,3.8*f,.55,.52,.5,.7,0,.6,-.15,S()*.25,2);luz(2,x,y+1.2,z,17*f,26,15,6,.42);marca(x,altura(x,z)+.02,z,0,1,0,4,1.7*f)}
export function pegadaPo(x,y,z,f,sup){const c=sup===6?[1.5,1.3,1]:[.95,.8,.6];part('poeira',x,y+.08,z,S()*.5,.35,S()*.5,.55,.08,.36*f,c[0],c[1],c[2],.24*f,0,2,-.1,S())}
// fogo parado (carros queimados) e fumaça de sinalização
export function chama(x,y,z,dt,f=1){if(Math.random()<dt*9)part('fumaca',x+S()*.3,y+1.5*f,z+S()*.3,C.vento[0]*.8+S()*.2,1.5+Math.random()*.6,C.vento[1]*.8+S()*.2,4.6,.5*f,2.5*f,.26,.25,.25,.55,0,.1,-.05,S()*.3,2);if(Math.random()<dt*5)part('faisca',x+S()*.4,y+.8,z+S()*.4,S()*.6,2+Math.random()*1.5,S()*.6,.9,.010,.004,8,4,1.4,-1,.03,.4,-.6)}
export function sinal(x,y,z,dt,c){if(Math.random()<dt*16)part('nuvem',x+S()*.15,y,z+S()*.15,C.vento[0]*1.4+S()*.3,2.3+Math.random()*.8,C.vento[1]*1.4+S()*.3,4.4,.3,2.7,c[0],c[1],c[2],.60,0,.22,-.06,S()*.4)}
// ---- quadro a quadro ----
let imed=0;const im=new Float32Array(400*16);
// risco imediato: vale só para este quadro
export function risco(ax,ay,az,bx,by,bz,l,r,g,b,a=1){if(imed>=400)return;const o=imed++*16;im[o]=(ax+bx)/2;im[o+1]=(ay+by)/2;im[o+2]=(az+bz)/2;im[o+3]=1;im[o+4]=1280/A;im[o+5]=1280/A;im[o+6]=256/A;im[o+7]=256/A;im[o+8]=r;im[o+9]=g;im[o+10]=b;im[o+11]=-a;im[o+12]=(bx-ax)/2;im[o+13]=(by-ay)/2;im[o+14]=(bz-az)/2;im[o+15]=l}
// coluna de luz: meio largo e borda macia, igual de cima a baixo. a>0 soma luz, a<0 cobre o fundo
export function facho(x,y0,y1,z,l,r,g,b,a){if(imed>=400)return;const F=FA[FI.brilho],o=imed++*16;im[o]=x;im[o+1]=(y0+y1)/2;im[o+2]=z;im[o+3]=1;im[o+4]=(F[0]+F[2]*.5)/A;im[o+5]=F[1]/A;im[o+6]=0;im[o+7]=F[3]/A;im[o+8]=r;im[o+9]=g;im[o+10]=b;im[o+11]=-a;im[o+12]=0;im[o+13]=(y1-y0)/2;im[o+14]=0;im[o+15]=l}
export function placa2(f,x,y,z,s,r,g,b,a,rot=0,qd=0,al=0){if(imed>=400)return;const F=FA[FI[f]],o=imed++*16,c=qd%F[4],l=qd/F[4]|0;im[o]=x;im[o+1]=y;im[o+2]=z;im[o+3]=s;im[o+4]=(F[0]+c*F[2])/A;im[o+5]=(F[1]+l*F[3])/A;im[o+6]=F[2]/A;im[o+7]=F[3]/A;im[o+8]=r;im[o+9]=g;im[o+10]=b;im[o+11]=a;im[o+12]=rot;im[o+13]=al;im[o+14]=0;im[o+15]=0}
// ordem de longe para perto numa chave só: 22 bits de distância e 10 do índice; ordena sem função de comparação
const ord=new Uint32Array(MX);
export function atualizaEfeitos(dt){let n=0;const cx=C.cam[0],cy=C.cam[1],cz=C.cam[2];for(let i=0;i<MX;i++){if(P.t[i]>=P.d[i])continue;P.t[i]+=dt;if(P.t[i]>=P.d[i])continue;const k=Math.exp(-P.ar[i]*dt);P.vx[i]*=k;P.vz[i]*=k;P.vy[i]=P.vy[i]*k-P.g[i]*dt;P.x[i]+=P.vx[i]*dt;P.y[i]+=P.vy[i]*dt;P.z[i]+=P.vz[i]*dt;P.r[i]+=P.vr[i]*dt;const ex=P.x[i]-cx,ey=P.y[i]-cy,ez=P.z[i]-cz;ord[n++]=(4194303-Math.min(4194303,Math.sqrt(ex*ex+ey*ey+ez*ez)*4096|0))*1024+i}
  const o=ord.subarray(0,n);if(n>1)o.sort();const d=I.d;let q=0;for(let j=0;j<n;j++){const i=o[j]&1023,t=P.t[i]/P.d[i],F=FA[P.f[i]],e=P.e[i];let fr=0;if(e===1)fr=Math.min(24,t*25|0);else if(e===2)fr=(P.t[i]*13+i*7|0)%64;const s=P.s0[i]+(P.s1[i]-P.s0[i])*(e===1?1-(1-t)**3:Math.sqrt(t));let a=P.a[i];if(a>0)a*=e===1?1:(t<.12?t/.12:1)*(1-t)**.9;else a*=1-t*t;const c=fr%F[4],l=fr/F[4]|0,k=q++*16;d[k]=P.x[i];d[k+1]=P.y[i];d[k+2]=P.z[i];d[k+3]=s;d[k+4]=(F[0]+c*F[2])/A;d[k+5]=(F[1]+l*F[3])/A;d[k+6]=F[2]/A;d[k+7]=F[3]/A;d[k+8]=P.cr[i];d[k+9]=P.cg[i];d[k+10]=P.cb[i];d[k+11]=a;const lz=P.lz[i];if(lz>0){d[k+12]=P.vx[i]*lz;d[k+13]=P.vy[i]*lz;d[k+14]=P.vz[i]*lz;d[k+15]=s}else{d[k+12]=P.r[i];d[k+13]=d[k+14]=d[k+15]=0}}
  d.set(im.subarray(0,imed*16),q*16);I.n=q+imed;imed=0;I.envia();if(D.sujo){D.envia();D.sujo=false}
  for(let k=0;k<3;k++){const l=LUZ[k];l.t+=dt;const f=l.r>0?Math.max(0,1-l.t/l.d):0;const p=C.luzP,c=C.luzC;p[k*4]=l.x||0;p[k*4+1]=l.y||0;p[k*4+2]=l.z||0;p[k*4+3]=f>0?l.r:0;for(let j=0;j<3;j++)c[k*4+j]=l.c[j]*f}}
export function desenhaMarcas(){if(!D.n)return;const u=usa(pD.pronto());liga(9,W.tex.vfx);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-4);gl.bindVertexArray(Dv);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,D.n);gl.disable(gl.POLYGON_OFFSET_FILL);gl.depthMask(true);gl.disable(gl.BLEND);conta.ch++}
export function desenhaPart(){if(!I.n)return;usa(pP.pronto());liga(9,W.tex.vfx);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.bindVertexArray(Vq);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,I.n);gl.depthMask(true);gl.disable(gl.BLEND);conta.ch++;conta.tri+=I.n*2}
