// Motor: alvos de desenho, pós-processamento, câmera, qualidade e resolução dinâmica.
import {gl,EXT,tela,programa,usa,liga,tex2d,triTela,VS_TELA,M4,lim,amort,PI,esquecePrograma,toque,guarda,le,DEFS,HIST,MIS} from './nucleo.js';
import {C,enviaCena} from './cena.js';
import {W,Qd,planos,atualizaVisiveis,sombras,desenhaOpaco,desenhaCeu,desenhaAgua,ligaMundo,conta} from './mundo.js';
export const Cam={x:0,y:20,z:0,yaw:0,pit:0,rol:0,fov:78*PI/180,perto:.05,longe:2600,m:M4.novo(),v:M4.novo(),p:M4.novo()};
// níveis de qualidade; nada aqui muda a jogabilidade, só o acabamento
export const NIVEIS={
  minimo:{sombra:0,sombraTam:512,distSom:30,capim:0,distPerto:34,distArv:10,distArv2:46,distObj:42,normal:0,tex:512,msaa:0,brilho:0,esc:[.45,.7],dpr:1},
  baixo:{sombra:1,sombraTam:1024,distSom:34,capim:0,distPerto:46,distArv:16,distArv2:66,distObj:58,normal:0,tex:512,msaa:0,brilho:0,esc:[.5,.85],dpr:1},
  medio:{sombra:1,sombraTam:2048,distSom:48,capim:1,distPerto:62,distArv:26,distArv2:96,distObj:78,normal:30,tex:1024,msaa:0,brilho:1,esc:[.6,1],dpr:1.25},
  alto:{sombra:2,sombraTam:2048,distSom:52,capim:1,distPerto:74,distArv:38,distArv2:130,distObj:95,normal:45,tex:1024,msaa:4,brilho:1,esc:[.65,1],dpr:1.5},
  ultra:{sombra:2,sombraTam:3072,distSom:64,capim:2,distPerto:95,distArv:52,distArv2:175,distObj:125,normal:60,tex:1024,msaa:4,brilho:1,esc:[.8,1],dpr:2}};
export const E={nivel:'medio',W:0,H:0,w:0,h:0,esc:1,exp:1.02,dano:0,gas:0,clarao:0,viagem:0,luneta:0,desfoque:0,sat:1,fps:0,ms:0,gpu:0,hz:60,cpu:0};
let A={};// alvos
const FMT=()=>EXT.cbf?[gl.R11F_G11F_B10F,gl.RGB,gl.HALF_FLOAT]:EXT.cbh?[gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT]:[gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE];
function texAlvo(w,h){const[f]=FMT();return tex2d(w,h,f,0,0,undefined,{})}
const fbo=(t,prof)=>{const b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);if(prof)gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,prof);return b};
export function redimensiona(forca){const N=NIVEIS[E.nivel],d=Math.min(devicePixelRatio||1,N.dpr),w=Math.max(320,Math.round(innerWidth*d)),h=Math.max(200,Math.round(innerHeight*d));if(!forca&&w===E.W&&h===E.H)return;E.W=w;E.H=h;tela.width=w;tela.height=h;
  for(const t of A.tx||[])gl.deleteTexture(t);for(const f of A.fb||[])gl.deleteFramebuffer(f);for(const r of A.rb||[])gl.deleteRenderbuffer(r);
  const mx=N.esc[1],aw=E.aw=Math.ceil(w*mx),ah=E.ah=Math.ceil(h*mx);A={tx:[],fb:[],rb:[]};const c=texAlvo(aw,ah);A.cor=c;A.tx.push(c);const prof=gl.createRenderbuffer();A.rb.push(prof);gl.bindRenderbuffer(gl.RENDERBUFFER,prof);
  if(N.msaa){const n=Math.min(N.msaa,gl.getParameter(gl.MAX_SAMPLES)),r=gl.createRenderbuffer();A.rb.push(r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,gl.DEPTH_COMPONENT24,aw,ah);gl.bindRenderbuffer(gl.RENDERBUFFER,r);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,n,FMT()[0],aw,ah);A.ms=gl.createFramebuffer();A.fb.push(A.ms);gl.bindFramebuffer(gl.FRAMEBUFFER,A.ms);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,r);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,prof);A.f=fbo(c);A.fb.push(A.f)}
  else{gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,aw,ah);A.f=fbo(c,prof);A.fb.push(A.f);A.ms=null}
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)console.warn('alvo incompleto');
  if(N.brilho){A.b=[];let bw=aw>>1,bh=ah>>1;for(let i=0;i<4;i++){const t=texAlvo(bw,bh),f=fbo(t);A.tx.push(t);A.fb.push(f);A.b.push({t,f,w:bw,h:bh});bw=Math.max(8,bw>>1);bh=Math.max(8,bh>>1)}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);aplicaEsc()}
function aplicaEsc(){const N=NIVEIS[E.nivel];E.esc=lim(E.esc,N.esc[0],N.esc[1]);E.w=Math.min(E.aw,Math.max(160,Math.round(E.W*E.esc)));E.h=Math.min(E.ah,Math.max(100,Math.round(E.H*E.esc)))}
let pPos,pDesce,pSobe;
export function progsMotor(){const N=NIVEIS[E.nivel];
  pPos=programa(VS_TELA,`in vec2 vUv;out vec4 o;uniform sampler2D uTexA,uTexB;uniform vec4 uPl,uP2,uP3;
  float vg;vec3 tom(vec3 x){x*=uPl.z;const mat3 a=mat3(.842479,.0784336,.0792237,.0423283,.878469,.0791661,.0423757,.0784336,.879142),b=mat3(1.19688,-.0980209,-.0990297,-.0528969,1.15190,-.0989612,-.0529716,-.0980435,1.15107);x=a*max(x,vec3(1e-6));x=clamp((log2(x)+12.47393)/16.5,0.,1.);vec3 x2=x*x,x4=x2*x2;x=15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232;
   float l=dot(x,vec3(.2126,.7152,.0722));x=pow(max(x,0.),vec3(1.36,1.33,1.27));l=dot(x,vec3(.2126,.7152,.0722));x=l+(x-l)*uP2.w;x=b*x;return clamp(x,0.,1.);}
  vec3 am(vec2 u){return tom(texture(uTexA,clamp(u,vec2(0.),uP3.xy)*uPl.xy).rgb);}
  float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}
  void main(){vec2 u=vUv;vec2 q=vUv*2.-1.;vec2 p=uP3.zw;vg=min(1.,fract(uPl.w)*1.001);float vt=floor(uPl.w)*.02;
  if(vg>.004){float r=length(q);u+=vg*(vec2(sin(vUv.y*9.+vt*1.7),cos(vUv.x*8.+vt*1.3))*.008+q*sin(r*5.-vt*2.1)*.012);}
  #if FXAA
   vec3 m=am(u);float M=lu(m),a=lu(am(u+p*vec2(-1,-1))),b=lu(am(u+p*vec2(1,-1))),c=lu(am(u+p*vec2(-1,1))),d=lu(am(u+p*vec2(1,1)));float mi=min(M,min(min(a,b),min(c,d))),ma=max(M,max(max(a,b),max(c,d)));vec3 k=m;
   if(ma-mi>max(.035,ma*.09)){vec2 r=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float e=max((a+b+c+d)*.03125,.0078),s=1./(min(abs(r.x),abs(r.y))+e);r=clamp(r*s,-7.,7.)*p;vec3 A=.5*(am(u+r*(-1./6.))+am(u+r*(1./6.))),B=A*.5+.25*(am(u+r*-.5)+am(u+r*.5));float L=lu(B);k=(L<mi||L>ma)?A:B;}
   else k=clamp(m+(m-(am(u+vec2(p.x,0.))+am(u-vec2(p.x,0.))+am(u+vec2(0.,p.y))+am(u-vec2(0.,p.y)))*.25)*.35,0.,1.);
  #else
   vec3 k=am(u);
  #endif
  if(vg>.004){float a=vt*.8;vec2 d=vec2(cos(a),sin(a*1.3))*.014*vg;vec3 f1=am(u+d),f2=am(u-d*1.3);k=mix(k,vec3(f1.r,k.g,f2.b),.75*vg);k=mix(k,max(k,(f1+f2)*.5),.35*vg);float l=lu(k),h=sin(vt*.9+length(q)*2.5)*1.5*vg;vec3 w=vec3(.57735);vec3 kk=k*cos(h)+cross(w,k)*sin(h)+w*dot(w,k)*(1.-cos(h));k=clamp(mix(vec3(l),mix(k,kk,.7),1.+.55*vg),0.,1.);}
  #if BRILHO
   vec3 bl=texture(uTexB,u*uPl.xy).rgb;k=1.-(1.-k)*(1.-clamp(bl*uPl.z*.055/(1.+bl*.05),0.,1.));
  #endif
   float vi=dot(q,q);k*=1.-vi*.13;
   k=mix(k,k*vec3(1.05,.55,.5)+vec3(.20,.0,.01)*vi,uP2.x*smoothstep(.15,1.7,vi)*1.0);
   k=mix(k,k*vec3(1.05,.84,.88)+vec3(.05,.005,.02),uP2.y*.8);
   k=mix(k,vec3(1.,.985,.95),uP2.z);
   k+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/220.;o=vec4(k,1.);}`,{FXAA:N.msaa?0:1,BRILHO:N.brilho},'pos');
  if(N.brilho){pDesce=programa(VS_TELA,`in vec2 vUv;out vec4 o;uniform sampler2D uTexA;uniform vec4 uPl,uP2;void main(){vec2 p=uPl.zw,u=vUv*uPl.xy;vec3 c=texture(uTexA,u+p*vec2(-1,-1)).rgb+texture(uTexA,u+p*vec2(1,-1)).rgb+texture(uTexA,u+p*vec2(-1,1)).rgb+texture(uTexA,u+p).rgb;c*=.25;if(uP2.x>0.){float l=max(c.r,max(c.g,c.b));c*=max(0.,l-uP2.x)/max(l,1e-3);c=min(c,vec3(12.));}o=vec4(c,1.);}`,{},'desce');
    pSobe=programa(VS_TELA,`in vec2 vUv;out vec4 o;uniform sampler2D uTexA;uniform vec4 uPl;void main(){vec2 p=uPl.zw,u=vUv*uPl.xy;vec3 c=texture(uTexA,u).rgb*2.+texture(uTexA,u+vec2(p.x,0.)).rgb+texture(uTexA,u-vec2(p.x,0.)).rgb+texture(uTexA,u+vec2(0.,p.y)).rgb+texture(uTexA,u-vec2(0.,p.y)).rgb;o=vec4(c/6.,1.);}`,{},'sobe')}}
export function ajustaNivel(n){E.nivel=n;DEFS.LEVE=n==='minimo'||n==='baixo'?1:0;const q=NIVEIS[n];for(const k of['sombra','sombraTam','distSom','capim','distPerto','distArv','distArv2','distObj','normal','tex','msaa'])Qd[k]=q[k];if(HIST&&MIS===2){Qd.distArv*=.6;Qd.distArv2*=.5}E.esc=q.esc[1]}

// ---- câmera ----
export function matrizCamera(){const c=Cam;M4.camera(c.m,c.x,c.y,c.z,c.yaw,c.pit,c.rol);M4.invRig(c.v,c.m);const asp=E.W/E.H;M4.persp(c.p,2*Math.atan(Math.tan(c.fov/2)/Math.max(1,asp)*Math.max(1,Math.min(asp,1.78))/1.78*1),asp,c.perto,c.longe);M4.mul(C.vp,c.p,c.v);C.vista.set(c.v);C.camM.set(c.m);C.cam[0]=c.x;C.cam[1]=c.y;C.cam[2]=c.z;C.tela[0]=E.w;C.tela[1]=E.h;C.tela[2]=1/E.w;C.tela[3]=1/E.h;planos(C.vp)}
// fov é horizontal numa tela 16:9; em telas mais altas mantém o mesmo ângulo vertical

// ---- quadro ----
export const ganchos={prepara:null,sombra:null,arma:null,opaco:null,transp:null};
export function desenha(foco){conta.tri=0;conta.ch=0;matrizCamera();ligaMundo();atualizaVisiveis(Cam.x,Cam.y,Cam.z,Cam.yaw,Cam.pit);
  sombras(foco.x,foco.y,foco.z,Cam.yaw,ganchos.prepara,ganchos.sombra);
  const f=A.ms||A.f;gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.viewport(0,0,E.w,E.h);gl.enable(gl.SCISSOR_TEST);gl.scissor(0,0,E.w,E.h);gl.depthMask(true);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);
  if(ganchos.arma){gl.depthRange(0,.08);ganchos.arma();gl.depthRange(.08,1)}else gl.depthRange(.08,1);
  ligaMundo();ganchos.opaco?.();desenhaOpaco();desenhaCeu();desenhaAgua();ganchos.transp?.();gl.depthRange(0,1);gl.disable(gl.BLEND);gl.depthMask(true);
  if(A.ms){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,A.ms);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,A.f);gl.blitFramebuffer(0,0,E.w,E.h,0,0,E.w,E.h,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT])}
  gl.disable(gl.SCISSOR_TEST);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);
  const ex=E.w/E.aw,ey=E.h/E.ah;
  if(A.b&&pDesce){let u=usa(pDesce.pronto()),src=A.cor,sw=E.aw,sh=E.ah;for(let i=0;i<4;i++){const b=A.b[i];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,Math.ceil(b.w*ex),Math.ceil(b.h*ey));gl.uniform4f(u.uPl,ex,ey,1/sw,1/sh);gl.uniform4f(u.uP2,i?0:1.35,0,0,0);liga(9,src);triTela();src=b.t;sw=b.w;sh=b.h}
    u=usa(pSobe.pronto());gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=3;i>0;i--){const b=A.b[i],a=A.b[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,a.f);gl.viewport(0,0,Math.ceil(a.w*ex),Math.ceil(a.h*ey));gl.uniform4f(u.uPl,ex,ey,1/b.w,1/b.h);liga(9,b.t);triTela()}gl.disable(gl.BLEND)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,E.W,E.H);const u=usa(pPos.pronto());liga(9,A.cor);if(A.b)liga(10,A.b[0].t);gl.uniform4f(u.uPl,ex,ey,E.exp,Math.floor((C.cam[3]*50)%8000)+Math.min(.998,Math.max(0,E.viagem)));gl.uniform4f(u.uP2,E.dano,E.gas,E.clarao,1.27*E.sat);gl.uniform4f(u.uP3,1-.5/E.w,1-.5/E.h,1/E.w,1/E.h);triTela();gl.enable(gl.DEPTH_TEST)}

// ---- resolução dinâmica: segura a taxa de quadros antes de o jogador sentir ----
const T={q:[],livre:[],it:0,som:0,n:0,pior:0,esp:0,ult:0,alvo:0,hist:new Float32Array(240),hi:0};export const Tempo=T;
export function inicioGpu(){if(!EXT.tempo)return;if(T.q.length>4)return;const q=T.livre.pop()||gl.createQuery();gl.beginQuery(EXT.tempo.TIME_ELAPSED_EXT,q);T.ab=q}
export function fimGpu(){if(!T.ab)return;gl.endQuery(EXT.tempo.TIME_ELAPSED_EXT);T.q.push(T.ab);T.ab=null;while(T.q.length){const q=T.q[0];if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE))break;T.q.shift();const d=gl.getParameter(EXT.tempo.GPU_DISJOINT_EXT);if(!d){const ms=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6;E.gpu=E.gpu?E.gpu*.85+ms*.15:ms}T.livre.push(q)}}
export function mede(ms,jogando){T.hist[T.hi++%240]=ms;E.ms=E.ms?E.ms*.92+ms*.08:ms;E.fps=1000/E.ms;if(!jogando||document.hidden||ms>400)return;T.som+=ms;T.n++;if(T.som<500)return;const med=T.som/T.n;T.som=0;T.n=0;const al=1000/Math.min(E.hz,144),N=NIVEIS[E.nivel];if(!E.auto)return;
  // com relógio da placa a decisão é direta; sem ele, observa o intervalo entre quadros
  if(E.gpu){const c=E.gpu/al;if(c>.86&&E.esc>N.esc[0]){E.esc*=Math.max(.88,Math.sqrt(.78/c));aplicaEsc();T.esp=0}else if(c<.62&&med<al*1.08&&E.esc<N.esc[1]&&++T.esp>3){E.esc*=1.05;aplicaEsc();T.esp=0}}
  else{if(med>al*1.14&&E.esc>N.esc[0]){E.esc*=.92;aplicaEsc();T.esp=-14}else if(med<al*1.04&&E.esc<N.esc[1]&&++T.esp>8){E.esc*=1.04;aplicaEsc();T.esp=0}}
  T.baixo=(E.esc<=N.esc[0]*1.01&&med>al*1.35)?(T.baixo||0)+1:0}
export const travado=()=>(T.baixo||0)>8;
export function percentis(){const n=Math.min(T.hi,240),a=[...T.hist.subarray(0,n)].sort((x,y)=>x-y);return n?{p50:a[n*.5|0],p95:a[n*.95|0],p99:a[n*.99|0],max:a[n-1]}:{}}
