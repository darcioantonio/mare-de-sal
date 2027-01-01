// Soldados: esqueleto, mistura de animações, desenho em lote e armas na mão.
import {hip,gl,programa,usa,liga,vao,buf,Inst,tex2d,texArr,mipArr,texCompoe,Q,M4,lim,mix,amort,suave,angDif,PI,TAU,desz} from './nucleo.js';
import {C} from './cena.js';
import {W,Qd,esfera,conta,Som} from './mundo.js';
import {NV,desenhaCamada} from './paises.js';
import {Boneco} from './boneco.js';
const NB=24,MAX=64;export const G={def:null,clipes:null,arm:{},lista:[]};
let AN,HO,CL,JN,PAI,TX,TD,LOD=[],vB=null,pG,pGs,pA,pAs,LODB=null,vBB=null,pB,escB=1;
const VS_G=`in vec4 aPos;in vec2 aUv;in vec3 aNor;in uvec4 aExt;in vec4 aPes;in vec4 aI0,aI1;uniform vec4 uPl;uniform sampler2D uOssos;out vec3 vP,vN;out vec2 vU;flat out vec4 vX,vC;out float vT;
#inclui cena
void main(){int r=int(aI0.x);mat3x4 m=mat3x4(0.);
#ifdef DOIS
 float s=1./(aPes.x+aPes.y);for(int i=0;i<2;i++){int b=int(aExt[i])*3;float w=aPes[i]*s;
#else
 for(int i=0;i<4;i++){int b=int(aExt[i])*3;float w=aPes[i];if(w<=0.)continue;
#endif
 m+=mat3x4(texelFetch(uOssos,ivec2(b,r),0),texelFetch(uOssos,ivec2(b+1,r),0),texelFetch(uOssos,ivec2(b+2,r),0))*w;}
 vP=vec4(aPos.xyz*uPl.x,1.)*m;vN=vec4(aNor,0.)*m;if(aI1.z>.01&&aPos.w>.9){vec3 q=aPos.xyz*uPl.x;vP+=normalize(vN)*(sin(q.y*34.+q.x*21.+uT*38.+aI0.x*3.)*.55+sin(q.y*61.-q.z*47.-uT*57.)*.45)*.0085*aI1.z;}vU=aUv;vX=aI1;
#ifdef BANDIDO
 vC=vec4(aI0.yzw,aPos.w);
#else
 vC=vec4(aI0.yzw,aPos.w>0.?1.:0.);
#endif
 vT=uPl.y;gl_Position=uVP*vec4(vP,1.);}`;
const FS_G=`in vec3 vP,vN;in vec2 vU;flat in vec4 vX,vC;in float vT;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2D uTexA,uTexB;
void main(){vec4 c=texture(uTexA,vU),b=texture(uTexB,vU);vec3 n=normalize(vN);vec3 v=normalize(uCam.xyz-vP);vec3 N=perturba(n,vP,vU,vec2(b.r,1.-b.g),1.);vec3 alb=c.rgb;float g=dot(alb,vec3(.3,.6,.1));vec3 tc=(g*.85+.012)*vC.rgb*5.2;alb=mix(alb,tc,vC.a*.60);float gr=.5+.5*sin(vU.x*2600.)*sin(vU.y*2600.);alb*=1.-vC.a*.10*gr*smoothstep(9.,2.,distance(vP,uCam.xyz));float asp=clamp(c.a,.25,1.);asp=mix(asp,max(asp,.80),vC.a);vec4 l=longe(vP);float ao=claro(vX.x);float sl=solAqui(vP,n,l,0.);vec3 k=acende(alb,asp,b.b,N,v,vP,ao,sl);k+=vX.y*vec3(1.1,.30,.22)*(.045+.42*pow(1.-max(dot(n,v),0.),2.));k+=alb*pow(1.-max(dot(n,v),0.),3.)*sh(vec3(0,1,0))*.6;o=vec4(nevoa(k,vP),1.);}`;
// bandido: pele, bermuda, boné, óculos, chinelo e corrente numa malha só; vC.a diz a peça e vX.w o tom de pele (+10 = corrente)
const FS_B=`in vec3 vP,vN;in vec2 vU;flat in vec4 vX,vC;in float vT;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2D uTexA;
void main(){float t=vC.a,tom=mod(vX.w,10.),me=0.,ru=.62;if(t>.75&&t<.9&&vX.w<10.)discard;vec3 c=texture(uTexA,vU).rgb,n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uCam.xyz-vP);float h=fract(tom*37.7+vC.r*5.3);
 if(t<.1){c*=mix(mix(vec3(.86,.76,.67),vec3(.44,.325,.265),smoothstep(0.,.5,tom)),vec3(.150,.104,.084),smoothstep(.5,1.,tom));ru=.74;}
 else if(t<.3)ru=vU.x<.045?.10:.35;else if(t<.39){float g=fract(tom*91.3);c=c*c*1.5*(g<.60?vec3(.055,.038,.030):g<.80?vec3(.16,.075,.035):g<.90?vec3(.30,.17,.07):vec3(.42,.41,.40));ru=.55;}else if(t<.47){float g=fract(tom*53.1+vC.g*3.7);vec3 k=g<.22?vec3(.72):g<.45?vC.gbr*1.1+.02:g<.58?vec3(.72,.50,.03):g<.70?vec3(.03,.22,.09):g<.82?vec3(.50,.04,.05):vec3(.05,.05,.06);c=c*c*2.3*k;ru=.9;}else if(t<.55){vec3 k=h<.35?vec3(.03,.03,.035):h<.55?vec3(.85):h<.75?vC.gbr*1.2:vec3(.55,.04,.05);c=c*c*2.4*k;ru=.86;}else if(t<.7){c*=h<.5?vec3(.12,.16,.35):vec3(.10);ru=.8;}else if(t<.9){me=1.;ru=.28;}else{float l=step(.78,c.g);c=mix(c*c*2.6*vC.rgb,vec3(.86),l);ru=.88;}
 vec4 l=longe(vP);float ao=claro(vX.x),sl=solAqui(vP,n,l,0.);vec3 k=acende(c,ru,me,n,v,vP,ao,sl);
 if(t<.1)k+=c*vec3(.55,.16,.08)*uSolCor.rgb*sl*.10*smoothstep(-.35,.25,dot(n,uSol.xyz))*(1.-smoothstep(.05,.55,dot(n,uSol.xyz))); // luz que vaza na pele
 k+=vX.y*vec3(1.1,.30,.22)*(.045+.42*pow(1.-max(dot(n,v),0.),2.));k+=c*pow(1.-max(dot(n,v),0.),3.)*sh(vec3(0,1,0))*.5;o=vec4(nevoa(k,vP),1.);}`;
const VS_A=`in vec3 aPos;in vec2 aUv;in vec3 aNor;in vec4 aExt;in vec4 aI0,aI1,aI2,aI3;uniform vec4 uPl;out vec3 vP,vN;out vec2 vU;out vec4 vX;
#inclui cena
void main(){vec4 p=vec4(aPos*uPl.x,1.);vP=vec3(dot(aI0,p),dot(aI1,p),dot(aI2,p));vec3 n=aNor;vN=normalize(vec3(dot(aI0.xyz,n),dot(aI1.xyz,n),dot(aI2.xyz,n)));vU=aUv;vX=vec4(aI3.xyz,aExt.x);gl_Position=uVP*vec4(vP,1.);}`;
let pVel,tVel=null;const FS_VEL=`in vec3 vP,vN;in vec2 vU;in vec4 vX;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2D uTexA;uniform highp sampler2DArray uVel;
void main(){vec3 n=normalize(vN),v=normalize(uCam.xyz-vP);if(vU.x>.51){vec3 c=vec3(.055,.056,.06);float sl=solAqui(vP,n,longe(vP),0.);o=vec4(nevoa(acende(c,.7,0.,dot(n,v)<0.?-n:n,v,vP,1.,sl),vP),1.);return;}
 vec2 u=vec2(vU.x*2.,(vU.y-.814)/.185);vec3 c=texture(uVel,vec3(u,vX.z)).rgb;
 // gomos: cada célula infla entre as costuras; ripstop miúdo de perto
 float g=fract(u.x*9.),cel=abs(g-.5)*2.;n=normalize(n+vec3(uSol.x*0.,0.,0.)+cross(n,vec3(0.,0.,1.))*(g-.5)*.55);float cost=1.-.42*smoothstep(.93,1.,cel);vec2 q=abs(fract(u*vec2(420.,130.))-.5);float per=smoothstep(26.,7.,distance(vP,uCam.xyz));cost*=1.-.13*per*smoothstep(.40,.5,max(q.x,q.y));cost*=1.-.35*smoothstep(.965,1.,abs(u.y-.5)*2.);
 bool tras=dot(n,v)<0.;vec3 N=tras?-n:n;float sl=solAqui(vP,N,longe(vP),0.);vec3 k=acende(c*cost,.62,0.,N,v,vP,1.,sl);
 // náilon deixa a luz atravessar: por baixo o desenho acende contra o sol
 float at=max(dot(-N,uSol.xyz),0.);k+=c*cost*uSolCor.rgb*at*sl*.42;o=vec4(nevoa(k,vP),1.);}`;
function pintaVelames(){const w=1024,h=256;tVel=texArr(w,h,NV,gl.SRGB8_ALPHA8,{aniso:4});const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');for(let i=0;i<NV;i++){desenhaCamada(g,i,w,h);gl.activeTexture(gl.TEXTURE0+20);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tVel);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,w,h,1,gl.RGBA,gl.UNSIGNED_BYTE,c)}for(const e of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D_ARRAY,e,gl.CLAMP_TO_EDGE);mipArr(tVel)}
function desenhaVelames(){const A=G.it.paraquedas;if(!A?.I.n)return;if(!tVel)pintaVelames();const u=usa(pVel.pronto());liga(13,tVel,gl.TEXTURE_2D_ARRAY);gl.uniform4f(u.uPl,A.esc,0,0,0);gl.bindVertexArray(A.v);gl.drawElementsInstanced(gl.TRIANGLES,A.ni,gl.UNSIGNED_SHORT,0,A.I.n);conta.tri+=A.ni/3*A.I.n;conta.ch++}
export const FS_A=`in vec3 vP,vN;in vec2 vU;in vec4 vX;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2D uTexA,uTexB;
#ifdef ARO
uniform vec4 uAro;
#endif
void main(){
#ifdef ARO
 if(uAro.z>0.&&distance(gl_FragCoord.xy,uAro.xy)<uAro.z&&distance(vP,uCam.xyz)<uAro.w)discard;
#endif
 vec4 c=texture(uTexA,vU),b=texture(uTexB,vU);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(uCam.xyz-vP);vec3 N=perturba(n,vP,vU,vec2(b.r,1.-b.g),1.);vec4 l=longe(vP);float ao=claro(vX.x)*mix(.45,1.,vX.w);float sl=solAqui(vP,n,l,0.);
#ifdef ARO
 c.a=max(c.a,.33);
#endif
 vec3 k=acende(c.rgb,clamp(c.a,.16,1.),b.b,N,v,vP,ao,sl);k+=vX.y*vec3(.9,.95,1.)*(.10+.25*pow(1.-max(dot(n,v),0.),2.));o=vec4(nevoa(k,vP),1.);}`;
const PK={};async function montaBandido(k,S,im){const b=await desz(S.malha),nv=S.nv,ni=S.lods.reduce((a,x)=>a+x,0);let o=0;const pos=new Int16Array(b,o,nv*3);o+=nv*6;const uv=new Uint16Array(b,o,nv*2);o+=nv*4;const ix=new Uint16Array(b,o,ni);o+=ni*2;const nor=new Int8Array(b,o,nv*3);o+=nv*3;const jo=new Uint8Array(b,o,nv*4);o+=nv*4;const pe=new Uint8Array(b,o,nv*4);o+=nv*4;const ti=new Uint8Array(b,o,nv);const pd=new Int16Array(nv*4),nd=new Int8Array(nv*4);for(let i=0;i<nv;i++){pd[i*4+3]=ti[i]/200*32767;for(let k=0;k<3;k++){pd[i*4+k]=pos[i*3+k];nd[i*4+k]=nor[i*3+k]}}
  const B=[buf(pd),buf(uv.slice()),buf(nd),buf(jo.slice()),buf(pe.slice()),buf(ix.slice(),gl.ELEMENT_ARRAY_BUFFER)];let of=0;const mk=I=>vao({aPos:[B[0],4,true,false,8],aUv:[B[1],2,true],aNor:[B[2],3,true,false,4],aExt:[B[3],4,false,true],aPes:[B[4],4,true],aI0:[I.b,4,false,false,32,0,1],aI1:[I.b,4,false,false,32,16,1]},B[5]);const L=S.lods.map(n=>{const I=new Inst(8,MAX),r={n,of,I,v:mk(I)};of+=n;return r});const vs=new Inst(8,MAX);vs.v=mk(vs);PK[k]={L,vs,esc:S.esc,tex:null};if(k==='b')LODB=L;PK[k].tex=texCompoe(1024,1024,gl.SRGB8_ALPHA8,{uTexA:[im,true]},'o=vec4(texture(uTexA,vUv).rgb,1.);',{aniso:4})}
export async function montaGente(D,img){if(D.bandido){await montaBandido('b',D.bandido,img.bandido);await montaBandido('h',D.morador,img.morador);await montaBandido('m',D.moradora,img.moradora)}const S=D.soldado;G.def=S;const b=await desz(S.malha),nv=S.nv,ni=S.lods.reduce((a,x)=>a+x,0);let o=0;const pos=new Int16Array(b,o,nv*3);o+=nv*6;const uv=new Uint16Array(b,o,nv*2);o+=nv*4;const ix=new Uint16Array(b,o,ni);o+=ni*2;const nor=new Int8Array(b,o,nv*3);o+=nv*3;const jo=new Uint8Array(b,o,nv*4);o+=nv*4;const pe=new Uint8Array(b,o,nv*4).slice();o+=nv*4;const ti=new Uint8Array(b,o,nv);
  const pd=new Int16Array(nv*4),nd=new Int8Array(nv*4),jd=jo.slice();for(let i=0;i<nv;i++){pd[i*4+3]=ti[i]?32767:0;for(let k=0;k<3;k++){pd[i*4+k]=pos[i*3+k];nd[i*4+k]=nor[i*3+k]}for(let a=0;a<3;a++)for(let c=a+1;c<4;c++)if(pe[i*4+c]>pe[i*4+a]){let t=pe[i*4+a];pe[i*4+a]=pe[i*4+c];pe[i*4+c]=t;t=jd[i*4+a];jd[i*4+a]=jd[i*4+c];jd[i*4+c]=t}}
  const B=[buf(pd),buf(uv),buf(nd),buf(jd),buf(pe),buf(ix,gl.ELEMENT_ARRAY_BUFFER)];let of=0;const mk=I=>vao({aPos:[B[0],4,true,false,8],aUv:[B[1],2,true],aNor:[B[2],3,true,false,4],aExt:[B[3],4,false,true],aPes:[B[4],4,true],aI0:[I.b,4,false,false,32,0,1],aI1:[I.b,4,false,false,32,16,1]},B[5]);
  LOD=S.lods.map((n,k)=>{const I=new Inst(8,MAX),r={n,of,I,v:mk(I)};of+=n;return r});vB=new Inst(8,MAX);vB.v=mk(vB);
  const T=Math.min(1024,Qd.tex);W.tex.solA=texCompoe(T,T,gl.SRGB8_ALPHA8,{uTexA:[img.soldado_c,true],uTexB:[img.soldado_n,false]},'o=vec4(texture(uTexA,vUv).rgb,faixa(uTexB,2.,4.));',{aniso:4});W.tex.solB=texCompoe(T,T,gl.RGBA8,{uTexA:[img.soldado_c,true],uTexB:[img.soldado_n,false]},'vec3 c=texture(uTexA,vUv).rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));o=vec4(faixa(uTexB,0.,4.),faixa(uTexB,1.,4.),faixa(uTexB,3.,4.),1.);',{aniso:4});
  const a=await desz(S.anim);AN=new Int16Array(a,0,S.quadros*NB*4);HO=new Int16Array(a,S.quadros*NB*8,S.quadros*3);CL=S.clipes;PAI=S.pai;JN=new Float32Array(NB*3);S.juntas.forEach((j,i)=>JN.set(j,i*3));
  assentaClipes();TX=tex2d(NB*3,MAX,gl.RGBA32F,gl.RGBA,gl.FLOAT,new Float32Array(NB*3*MAX*4),{perto:true});TD=new Float32Array(NB*3*MAX*4);
  // posição da arma na mão, medida na pose de mira
  const p=novaPose();amostra('mira',0,p);const f=new Float32Array(NB*7);cinematica(p,0,0,0,0,f);const h=14;const R=[f[h*7+3],f[h*7+4],f[h*7+5],f[h*7+6]];Q.conj(G.qMao=Q.novo(),R);G.palma=[(JN[45]-JN[42])*.55,(JN[46]-JN[43])*.55,(JN[47]-JN[44])*.55];progsGente()}
export function progsGente(){const df={SOMBRA:Qd.sombra};pG=[programa(VS_G,FS_G,df,'gente'),programa(VS_G,FS_G,{...df,DOIS:1},'gente2')];pGs=programa(VS_G,'void main(){}',{DOIS:1},'genteS');if(LODB)pB=[programa(VS_G,FS_B,{...df,BANDIDO:1},'bandido'),programa(VS_G,FS_B,{...df,BANDIDO:1,DOIS:1},'bandido2')];pA=programa(VS_A,FS_A,df,'arma3');pAs=programa(VS_A,'void main(){}',{},'arma3s');pVel=programa(VS_A,FS_VEL,df,'velame')}

// giro de uma mão para a palma olhar para n e o polegar apontar para t. LOC: eixos (dedos, polegar, palma) no osso; l: 0 esquerda 1 direita
export function giroMao(LOC,l,n,t,q=[0,0,0,1]){let a=n[0],b=n[1],c=n[2],m=1/hip(a,b,c);a*=m;b*=m;c*=m;const k=t[0]*a+t[1]*b+t[2]*c;let x=t[0]-a*k,y=t[1]-b*k,z=t[2]-c*k;m=1/hip(x,y,z);x*=m;y*=m;z*=m;let u=y*c-z*b,v=z*a-x*c,w=x*b-y*a;if(l){u=-u;v=-v;w=-w}const B=LOC[l],f=B[0],s=B[1],p=B[2];Q.deBase(q,u*f[0]+x*s[0]+a*p[0],v*f[0]+y*s[0]+b*p[0],w*f[0]+z*s[0]+c*p[0],u*f[1]+x*s[1]+a*p[1],v*f[1]+y*s[1]+b*p[1],w*f[1]+z*s[1]+c*p[1],u*f[2]+x*s[2]+a*p[2],v*f[2]+y*s[2]+b*p[2],w*f[2]+z*s[2]+c*p[2]);const l_=1/hip(q[0],q[1],q[2],q[3]);for(let i=0;i<4;i++)q[i]*=l_;return q}
// mede pente e ferrolho na malha: onde a mão segura, onde o ferrolho gira
function mede(q,pos,ix,n){const e=q.esc/32767,f=q.faixas[0],M={};const cada=(k,fn)=>{const[a,c]=f[k];for(let i=a;i<a+c;i++){const j=ix[i]*3;fn(pos[j]*e,pos[j+1]*e,pos[j+2]*e)}};
  if(f.pente){let y0=9,y1=-9;cada('pente',(x,y)=>{if(y<y0)y0=y;if(y>y1)y1=y});const pist=n==='p226'||n==='m1911',yh=pist?y0-.035:y0+Math.min(.125,(y1-y0)*.45);const faixa=(a,b)=>{let x0=9,x1=-9,z0=9,z1=-9;cada('pente',(x,y,z)=>{if(y<a||y>b)return;if(x<x0)x0=x;if(x>x1)x1=x;if(z<z0)z0=z;if(z>z1)z1=z});return x0>x1?null:[x0,x1,z0,z1]};const s=(!pist&&faixa(yh-.07,yh+.07))||faixa(y0-1,y1+1);let incl=0;if(!pist){const a=faixa(y0-.01,y0+.05),b=faixa(yh+.05,yh+.16);if(a&&b)incl=Math.atan(((b[2]+b[3])-(a[2]+a[3]))/2/Math.max(.05,yh+.10-y0-.02))}M.pen={yh,y0,y1,x:(s[0]+s[1])/2,hx:(s[1]-s[0])/2,z0:s[2],z1:s[3],incl:lim(incl,-.1,.6),pist}}
  // perfil de baixo da arma, fatia por fatia: diz onde a mão de apoio encosta
  {const H=new Float32Array(84).fill(9);for(const k in f)if(k!=='pente')cada(k,(x,y,z)=>{if(Math.abs(x)<.06){const b=Math.floor((z+2.4)*20);if(b>=0&&b<84&&y<H[b])H[b]=y}});M.fundo=z=>{const b=lim(Math.floor((z+2.4)*20),1,82);return Math.min(H[b-1],H[b],H[b+1])}}
  {let zm=-9,a=0,n=0;cada('corpo',(x,y,z)=>{if(z>zm)zm=z});cada('corpo',(x,y,z)=>{if(z>zm-.07){a+=y;n++}});M.coice=[a/n,zm]}
  if(f.ferrolho){let mx=0,mn=0,z0=9;cada('ferrolho',(x,y,z)=>{if(x>mx)mx=x;if(x<mn)mn=x;if(z<z0)z0=z});const d=mx>-mn+.004?1:-1,li=(d>0?mx:-mn)-.018;let a=[0,0,0,0],b=[0,0,0];cada('ferrolho',(x,y,z)=>{if(x*d>li){a[0]+=x;a[1]+=y;a[2]+=z;a[3]++}if(z<z0+.05){b[0]+=x;b[1]+=y;b[2]++}});M.bot=[a[0]/a[3],a[1]/a[3],a[2]/a[3]];M.eixo=[b[0]/b[2],b[1]/b[2]];M.lado=d}return M}
// ---- armas (malha e textura usadas na mão dos outros, no chão e em primeira pessoa) ----
export async function montaArma(n,q,img){const b=await desz(q.b),v=q.nv;let o=0;const pos=new Int16Array(b,o,v*3);o+=v*6;const uv=new Uint16Array(b,o,v*2);o+=v*4;const ix=new Uint16Array(b,o,q.ni);o+=q.ni*2;const nr=new Int8Array(b,o,v*3);o+=v*3;const ao=new Uint8Array(b,o,v);const pd=new Int16Array(v*4),nd=new Int8Array(v*4),ad=new Uint8Array(v*4);for(let i=0;i<v;i++){for(let k=0;k<3;k++){pd[i*4+k]=pos[i*3+k];nd[i*4+k]=nr[i*3+k]}ad[i*4]=ao[i]}
  const B=[buf(pd),buf(uv),buf(nd),buf(ad),buf(ix,gl.ELEMENT_ARRAY_BUFFER)];const T=Qd.tex;const A=G.arm[n]={n,esc:q.esc,B,fx:q.faixas,sock:q.sock,pivo:q.pivo,pose:q.pose,mE:q.mE,mD:q.mD,med:mede(q,pos,ix,n),a:texCompoe(T,T,gl.SRGB8_ALPHA8,{uTexA:[img[n+'_c'],true],uTexB:[img[n+'_n'],false]},'o=vec4(texture(uTexA,vUv).rgb,faixa(uTexB,2.,4.));',{aniso:4}),b:texCompoe(T,T,gl.RGBA8,{uTexB:[img[n+'_n'],false]},'o=vec4(faixa(uTexB,0.,4.),faixa(uTexB,1.,4.),faixa(uTexB,3.,4.),1.);',{aniso:4})};
  const mk=I=>vao({aPos:[B[0],3,true,false,8],aUv:[B[1],2,true],aNor:[B[2],3,true,false,4],aExt:[B[3],4,true,false,4],aI0:[I.b,4,false,false,64,0,1],aI1:[I.b,4,false,false,64,16,1],aI2:[I.b,4,false,false,64,32,1],aI3:[I.b,4,false,false,64,48,1]},B[4]);A.I=[new Inst(16,48),new Inst(16,96)];A.v=A.I.map(mk);A.v0=vao({aPos:[B[0],3,true,false,8],aUv:[B[1],2,true],aNor:[B[2],3,true,false,4],aExt:[B[3],4,true,false,4]},B[4]);return A}
// matriz da arma: base (r,u,b) e origem, já com escala
export function poeArma(n,q,x,y,z,esc,amb,brilho,d){const A=G.arm[n];if(!A)return;const I=A.I[d<14?0:1];if(I.n>=I.max)return;const o=I.n++*16,D=I.d,a=q[0],b=q[1],c=q[2],w=q[3],s=esc;D[o]=(1-2*(b*b+c*c))*s;D[o+1]=2*(a*b-c*w)*s;D[o+2]=2*(a*c+b*w)*s;D[o+3]=x;D[o+4]=2*(a*b+c*w)*s;D[o+5]=(1-2*(a*a+c*c))*s;D[o+6]=2*(b*c-a*w)*s;D[o+7]=y;D[o+8]=2*(a*c-b*w)*s;D[o+9]=2*(b*c+a*w)*s;D[o+10]=(1-2*(a*a+b*b))*s;D[o+11]=z;D[o+12]=amb;D[o+13]=brilho;D[o+14]=0;D[o+15]=0}

// ---- itens, avião e paraquedas: matriz livre por cópia ----
G.it={};export async function montaItens(Q_,img){const T=Qd.tex*2;W.tex.itA=texCompoe(T,T,gl.SRGB8_ALPHA8,{uTexA:[img.itens_c,true],uTexB:[img.itens_r,false]},'o=vec4(texture(uTexA,vUv).rgb,faixa(uTexB,0.,2.));',{aniso:4});W.tex.itB=texCompoe(T/2,T/2,gl.RGBA8,{uTexA:[img.itens_n,false],uTexB:[img.itens_r,false]},'o=vec4(faixa(uTexA,0.,2.),faixa(uTexA,1.,2.),faixa(uTexB,1.,2.),1.);',{aniso:4});
  for(const n in Q_.t){const q=Q_.t[n],b=await desz(q.b),v=q.nv;const pos=new Int16Array(b,0,v*3),uv=new Uint16Array(b,6*v,v*2),ix=new Uint16Array(b,10*v,q.ni),nr=new Int8Array(b,10*v+q.ni*2,v*3);const pd=new Int16Array(v*4),nd=new Int8Array(v*4),ad=new Uint8Array(v*4).fill(255);for(let i=0;i<v;i++)for(let k=0;k<3;k++){pd[i*4+k]=pos[i*3+k];nd[i*4+k]=nr[i*3+k]}if(n==='paraquedas')for(let i=0;i<v;i++){const y=pos[i*3+1]/32767*q.esc;if(y<1.75){pd[i*4+1]=Math.round((y+.44)/q.esc*32767);pd[i*4]=Math.round(pos[i*3]*1.22)}}if(n==='paraquedas'){const L=[];for(let i=0;i<v;i++)if(uv[i*2]>33500)L.push(i);for(let a=0;a+12<=L.length;a+=12){const g=L.slice(a,a+12),m=g.reduce((t,i)=>t+pd[i*4+1],0)/12;for(const lado of[0,1]){const h=g.filter(i=>(pd[i*4+1]>m?1:0)===lado);for(const k of[0,1,2]){const c=h.reduce((t,i)=>t+pd[i*4+k],0)/h.length;for(const i of h)pd[i*4+k]=Math.round(c+(pd[i*4+k]-c)*.55)}}}}const mx=n==='helice'?8:n==='aviao'?2:n==='pas'?6:n==='paraquedas'?48:n.startsWith('pq')||n==='suprimento'?10:80;const I=new Inst(16,mx);G.it[n]={esc:q.esc,ni:q.ni,cx:q.cx,I,v:vao({aPos:[pd,3,true,false,8],aUv:[uv.slice(),2,true],aNor:[nd,3,true,false,4],aExt:[ad,4,true,false,4],aI0:[I.b,4,false,false,64,0,1],aI1:[I.b,4,false,false,64,16,1],aI2:[I.b,4,false,false,64,32,1],aI3:[I.b,4,false,false,64,48,1]},ix.slice())}}montaMochila()}
function montaMochila(){const P=[],U=[],N=[],I=[],nu=20,nv=14,e=(v,k)=>Math.sign(v)*Math.abs(v)**k;const bloco=(cx,cy,cz,a,b,c,k,u0,v0,u1,v1)=>{const o=P.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const t=(j/nv-.5)*PI,f=i/nu*TAU,x=e(Math.cos(t),k)*e(Math.cos(f),k),y=e(Math.sin(t),k),z=e(Math.cos(t),k)*e(Math.sin(f),k);P.push(cx+x*a,cy+y*b,cz+z*c);const nx=e(Math.cos(t),2-k)*e(Math.cos(f),2-k)/a,ny=e(Math.sin(t),2-k)/b,nz=e(Math.cos(t),2-k)*e(Math.sin(f),2-k)/c,l=1/(hip(nx,ny,nz)||1);N.push(nx*l,ny*l,nz*l);U.push(mix(u0,u1,x*.5+.5),mix(v0,v1,.5-y*.5))}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=o+j*(nu+1)+i;I.push(q,q+nu+1,q+1,q+1,q+nu+1,q+nu+2)}};
  bloco(0,1.30,.235,.165,.245,.085,.42,.765,.39,.86,.485);bloco(0,1.40,.315,.120,.120,.030,.45,.765,.39,.86,.485);bloco(0,1.13,.300,.130,.055,.050,.5,.765,.39,.86,.485);for(const s of[-1,1]){bloco(s*.125,1.47,.075,.026,.075,.125,.4,.88,.14,.99,.23);bloco(s*.135,1.27,.315,.012,.19,.012,.5,.88,.14,.99,.23)}
  const fecha=(nome,mx)=>{const n=P.length/3,K=new Inst(16,mx);G.it[nome]={esc:1,ni:I.length,I:K,v:vao({aPos:[new Float32Array(P),3],aUv:[new Float32Array(U),2],aNor:[new Float32Array(N),3],aExt:[new Uint8Array(n*4).fill(255),4,true],aI0:[K.b,4,false,false,64,0,1],aI1:[K.b,4,false,false,64,16,1],aI2:[K.b,4,false,false,64,32,1],aI3:[K.b,4,false,false,64,48,1]},new Uint16Array(I))};P.length=U.length=N.length=I.length=0};fecha('mochila',48);bloco(0,.5,0,.5,.5,.5,.25,.895,.14,.985,.23);fecha('tirante',260);bloco(0,0,0,.052,.0105,.0105,.6,.876,.39,.888,.48);bloco(-.044,.040,0,.0065,.044,.006,.6,.876,.39,.888,.48);bloco(.044,.040,0,.0065,.044,.006,.6,.876,.39,.888,.48);fecha('batoque',96);
  // trouxinha: saco claro amarrado com fita rosa
  bloco(0,.045,0,.055,.045,.045,.62,.90,.765,.985,.865);bloco(0,.098,0,.020,.009,.018,.7,.478,.66,.495,.78);bloco(0,.118,0,.030,.016,.022,.8,.90,.765,.985,.865);fecha('bagulho',40)}
// ---- velame, tirantes e comandos ----
const _vm=M4.novo(),_pA=[0,0,0],_pB=[0,0,0],_pC=[0,0,0];const ptV=(m,x,y,z,o)=>{o[0]=m[0]*x+m[4]*y+m[8]*z+m[12];o[1]=m[1]*x+m[5]*y+m[9]*z+m[13];o[2]=m[2]*x+m[6]*y+m[10]*z+m[14];return o};
export const ANEL=[.25,2.05,.045];// onde o comando passa no tirante de trás
// matriz do velame presa ao peito; guardada em relação aos pés (x,y,z)
function velame(c,x,y,z,yaw){const m=c.vm||(c.vm=M4.novo()),u=c.tE,t=c.tV||0,ab=suave(.30,1.05,u),el=ab<1?0:Math.exp(-(u-1.05)*3)*Math.sin((u-1.05)*11)*.10,L=mix(.10,1,ab)+el+.012*Math.sin(t*2.3),A=mix(.45,1,suave(0,.32,u))*(1-el*.5),pi=lim(-Math.abs(c.vz)*.010,-.16,0)+(c.fr||0)*.12+c.incl*.18*Math.exp(-u*.9);M4.camera(m,0,0,0,yaw,pi,c.rol*1.12);const ox=m[4]*1.45*A,oy=m[5]*1.45*A,oz=m[6]*1.45*A,F=mix(.16,1,ab)+el;for(let i=0;i<3;i++){m[i]*=L;m[4+i]*=A;m[8+i]*=F}m[12]=x-ox;m[13]=y+1.45-oy;m[14]=z-oz;c.vx0=x;c.vy0=y;c.vz0=z}
// mãos nos comandos: sobem até o tirante, puxam pela frente do ombro e terminam no quadril
function maosVelame(c,yaw){const f=c.f,u=c.tE,w=suave(.50,1.05,u);if(w<=0){c.pega=0;return}c.pega=w;const sy=Math.sin(yaw),cy=Math.cos(yaw),v=c.vir||0,fr=c.fr||0;for(let l=0;l<2;l++){const s=l?1:-1,k=lim(fr*.95+Math.max(0,s*v)*.66,0,1)*suave(1.1,1.7,u)+.05+.025*Math.sin(c.tV*1.3+l*2);ptV(c.vm,s*ANEL[0],ANEL[1],ANEL[2],_pA);const o=(l?12:7)*7,X=f[o],Y=f[o+1],Z=f[o+2];
    // meio do caminho: na frente do ombro; fim: ao lado do quadril
    _pB[0]=X+cy*s*.10-sy*.30;_pB[1]=Y+.10;_pB[2]=Z-sy*s*.10-cy*.30;const h=0;_pC[0]=f[h]+cy*s*.27-sy*.13;_pC[1]=f[h+1]+.02;_pC[2]=f[h+2]-sy*s*.27-cy*.13;const a=(1-k)*(1-k),b=2*k*(1-k),d=k*k;_t1[0]=_pA[0]*a+_pB[0]*b+_pC[0]*d;_t1[1]=(_pA[1]-.05)*a+_pB[1]*b+_pC[1]*d;_t1[2]=_pA[2]*a+_pB[2]*b+_pC[2]*d;
    // punho fechado no batoque: palma para a frente em cima, para baixo no fim
    const q=k*k*(3-2*k),n=[-sy*(1-q)-cy*s*.25,-q-.12,-cy*(1-q)+sy*s*.25],t=[-cy*s,.12,sy*s];const Q_=giroMao(LOCS,l,n,t);Q.gira(_j,Q_,LOCS[l][0]);const wx=_t1[0]-_j[0]*.085,wy=_t1[1]-_j[1]*.085,wz=_t1[2]-_j[2]*.085;c.bt??=[[0,0,0],[0,0,0]];_t2[0]=wx;_t2[1]=wy;_t2[2]=wz;
    ikBraco(f,l,_t2,Q_,cy*s*.62-sy*mix(.42,-.45,k),-.70,-sy*s*.62-cy*mix(.42,-.45,k),w,1.95);
    // o batoque fica no meio da mão que o braço conseguiu alcançar
    const H=(l?14:9)*7,g=c.bt[l];_i[0]=LOCS[l][0][0]*.112+LOCS[l][2][0]*.021;_i[1]=LOCS[l][0][1]*.112+LOCS[l][2][1]*.021;_i[2]=LOCS[l][0][2]*.112+LOCS[l][2][2]*.021;Q.gira(_j,leQ(f,l?14:9,_qa),_i);for(let e=0;e<3;e++)g[e]=mix(_pA[e]-(e===1?.06:0),f[H+e]+_j[e],suave(.85,1,w))}}
function fita(a,b,lar,esp,rx,rz,amb,nome='tirante'){const m=_mo;let ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];const L=hip(ux,uy,uz)||1e-3;ux/=L;uy/=L;uz/=L;let k=rx*ux+rz*uz,x=rx-ux*k,y=-uy*k,z=rz-uz*k;const n=1/(hip(x,y,z)||1);x*=n;y*=n;z*=n;const e=nome==='tirante'?L:1;m[0]=x*lar;m[1]=y*lar;m[2]=z*lar;m[4]=ux*e;m[5]=uy*e;m[6]=uz*e;m[8]=(y*uz-z*uy)*esp;m[9]=(z*ux-x*uz)*esp;m[10]=(x*uy-y*ux)*esp;m[12]=a[0];m[13]=a[1];m[14]=a[2];m[15]=1;poeItem(nome,m,amb,0)}
export function poeVelame(c,x,y,z,yaw,perto){if(!c.vm)return;const m=_vm;m.set(c.vm);const dx=x-c.vx0,dy=y-c.vy0,dz=z-c.vz0;m[12]+=dx;m[13]+=dy;m[14]+=dz;poeItem('paraquedas',m,1,0,c.pinta||0);if(!perto)return;const f=c.f,rx=Math.cos(yaw),rz=-Math.sin(yaw),am=c.amb;
  for(let l=0;l<2;l++){const s=l?1:-1,o=(l?12:7)*7;for(const g of[-.05,.045]){_pA[0]=f[o]*.72+f[28]*.28;_pA[1]=f[o+1]*.72+f[29]*.28-.035;_pA[2]=f[o+2]*.72+f[30]*.28;ptV(m,s*.24,2.065,g,_pB);fita(_pA,_pB,.042,.006,rx,rz,am)}
    if(c.bt){const g=c.bt[l];ptV(m,s*ANEL[0],ANEL[1]+.01,ANEL[2]+.012,_pB);if(hip(g[0]-_pB[0],g[1]-_pB[1],g[2]-_pB[2])>.05)fita(g,_pB,.007,.007,rx,rz,am);fita(g,_pB,1,1,rx,rz,am,'batoque')}}
  // o "slider", paninho que desce pelas cordas e para acima da cabeça
  const u=c.tE,q=mix(3.9,2.24,suave(.5,1.5,u)),l=mix(.26,.32,(q-2.05)/2);ptV(m,-l,q,0,_pA);ptV(m,l,q,0,_pB);const e=_vm;fita(_pA,_pB,.20,.008,rz,-rx,am)}
const _mo=new Float32Array(16);export function poeMochila(c,cheia){const o=21,f=c.f,x=f[o+3],y=f[o+4],z=f[o+5],w=f[o+6],m=_mo;m[0]=1-2*(y*y+z*z);m[1]=2*(x*y+z*w);m[2]=2*(x*z-y*w);m[4]=2*(x*y-z*w);m[5]=1-2*(x*x+z*z);m[6]=2*(y*z+x*w);m[8]=2*(x*z+y*w);m[9]=2*(y*z-x*w);m[10]=1-2*(x*x+y*y);const px=-JN[9],py=-JN[10],pz=-JN[11]+(cheia?0:.045),k=cheia?1:.62;m[8]*=k;m[9]*=k;m[10]*=k;for(let i=0;i<3;i++)m[12+i]=f[o+i]+m[i]*px+m[4+i]*py+m[8+i]*pz;m[15]=1;poeItem('mochila',m,c.amb,0)}
// m: matriz 4x4 por coluna
export function poeItem(n,m,amb=1,brilho=0,cam=0){const A=G.it[n];if(!A||A.I.n>=A.I.max)return;const o=A.I.n++*16,D=A.I.d;D[o]=m[0];D[o+1]=m[4];D[o+2]=m[8];D[o+3]=m[12];D[o+4]=m[1];D[o+5]=m[5];D[o+6]=m[9];D[o+7]=m[13];D[o+8]=m[2];D[o+9]=m[6];D[o+10]=m[10];D[o+11]=m[14];D[o+12]=amb;D[o+13]=brilho;D[o+14]=cam;D[o+15]=0}
export function zeraItens(){for(const k in G.it)G.it[k].I.n=0}
function desenhaItens(P,som){let u=null;for(const k in G.it){const A=G.it[k];if(!A.I.n||(som&&!FAZ.includes(k))||(!som&&k==='paraquedas'))continue;if(!u){u=usa(P.pronto());if(!som){liga(9,W.tex.itA);liga(10,W.tex.itB)}}gl.uniform4f(u.uPl,A.esc,0,0,0);gl.bindVertexArray(A.v);gl.drawElementsInstanced(gl.TRIANGLES,A.ni,gl.UNSIGNED_SHORT,0,A.I.n);conta.tri+=A.ni/3*A.I.n;conta.ch++}}
// ---- animação ----
export const novaPose=()=>{const p=new Float32Array(NB*4+3);for(let i=0;i<NB;i++)p[i*4+3]=1;return p};
export function amostra(clipe,t,o,laco=true){const c=CL[clipe],n=c[1]-1,d=c[2];let f=t/d*n;if(laco){f%=n;if(f<0)f+=n}else f=lim(f,0,n-.001);const i=f|0,w=f-i,a=(c[0]+i)*NB*4,b=a+NB*4;for(let k=0;k<NB*4;k+=4){const ax=AN[a+k],ay=AN[a+k+1],az=AN[a+k+2],aw=AN[a+k+3],bx=AN[b+k],by=AN[b+k+1],bz=AN[b+k+2],bw=AN[b+k+3],s=ax*bx+ay*by+az*bz+aw*bw<0?-w:w,u=1-w;const x=ax*u+bx*s,y=ay*u+by*s,z=az*u+bz*s,q=aw*u+bw*s,l=1/Math.sqrt(x*x+y*y+z*z+q*q);o[k]=x*l;o[k+1]=y*l;o[k+2]=z*l;o[k+3]=q*l}const h=(c[0]+i)*3;for(let k=0;k<3;k++)o[NB*4+k]=(HO[h+k]*(1-w)+HO[h+3+k]*w)/4096;return o}
export function mistura(a,b,w,de=0,ate=NB,quadril=true){for(let k=de*4;k<ate*4;k+=4){const s=a[k]*b[k]+a[k+1]*b[k+1]+a[k+2]*b[k+2]+a[k+3]*b[k+3]<0?-w:w,u=1-w;const x=a[k]*u+b[k]*s,y=a[k+1]*u+b[k+1]*s,z=a[k+2]*u+b[k+2]*s,q=a[k+3]*u+b[k+3]*s,l=1/Math.sqrt(x*x+y*y+z*z+q*q);a[k]=x*l;a[k+1]=y*l;a[k+2]=z*l;a[k+3]=q*l}if(quadril)for(let k=NB*4;k<NB*4+3;k++)a[k]+=(b[k]-a[k])*w;return a}
// f: por osso [pos3, quat4] no mundo
export function cinematica(p,x,y,z,yaw,f,incl=0,rol=0){const cy=Math.cos(yaw/2),sy=Math.sin(yaw/2);let gx=0,gy=sy,gz=0,gw=cy;if(incl||rol){const a=[0,sy,0,cy],b=Q.eixo([0,0,0,1],1,0,0,incl),c=Q.eixo([0,0,0,1],0,0,1,rol);Q.mul(a,a,b);Q.mul(a,a,c);gx=a[0];gy=a[1];gz=a[2];gw=a[3]}
  for(let b=0;b<NB;b++){const pa=PAI[b];let px,py,pz,qx,qy,qz,qw,dx,dy,dz;if(pa<0){px=x;py=y;pz=z;qx=gx;qy=gy;qz=gz;qw=gw;dx=JN[0]+p[NB*4];dy=JN[1]+p[NB*4+1];dz=JN[2]+p[NB*4+2]}else{const o=pa*7;px=f[o];py=f[o+1];pz=f[o+2];qx=f[o+3];qy=f[o+4];qz=f[o+5];qw=f[o+6];dx=JN[b*3]-JN[pa*3];dy=JN[b*3+1]-JN[pa*3+1];dz=JN[b*3+2]-JN[pa*3+2]}
    const tx=2*(qy*dz-qz*dy),ty=2*(qz*dx-qx*dz),tz=2*(qx*dy-qy*dx),o=b*7;f[o]=px+dx+qw*tx+qy*tz-qz*ty;f[o+1]=py+dy+qw*ty+qz*tx-qx*tz;f[o+2]=pz+dz+qw*tz+qx*ty-qy*tx;const k=b*4,a=p[k],c=p[k+1],d=p[k+2],e=p[k+3];f[o+3]=qx*e+qw*a+qy*d-qz*c;f[o+4]=qy*e+qw*c+qz*a-qx*d;f[o+5]=qz*e+qw*d+qx*c-qy*a;f[o+6]=qw*e-qx*a-qy*c-qz*d}return f}
// gira um osso para que ele aponte numa direção (no espaço do corpo, antes da guinada)
const _f=new Float32Array(NB*7);export function aponta(p,b,filho,dx,dy,dz,w=1){cinematica(p,0,0,0,0,_f);const o=b*7,f=filho*7;let ax=_f[f]-_f[o],ay=_f[f+1]-_f[o+1],az=_f[f+2]-_f[o+2];let l=1/hip(ax,ay,az);ax*=l;ay*=l;az*=l;l=1/hip(dx,dy,dz);const g=Q.deVetores([0,0,0,1],ax,ay,az,dx*l,dy*l,dz*l);if(w<1)Q.nlerp(g,[0,0,0,1],g,w);const R=[_f[o+3],_f[o+4],_f[o+5],_f[o+6]],n=Q.mul([0,0,0,1],g,R);const pa=PAI[b]*7,P=[-_f[pa+3],-_f[pa+4],-_f[pa+5],_f[pa+6]];Q.mul(n,P,n);p[b*4]=n[0];p[b*4+1]=n[1];p[b*4+2]=n[2];p[b*4+3]=n[3]}
// gira um osso em volta do próprio comprimento (punho virado para o volante)
function torce(p,b,filho,a){cinematica(p,0,0,0,0,_f);const o=b*7,f=filho*7;let x=_f[f]-_f[o],y=_f[f+1]-_f[o+1],z=_f[f+2]-_f[o+2];const l=1/hip(x,y,z),g=Q.eixo([0,0,0,1],x*l,y*l,z*l,a),n=Q.mul([0,0,0,1],g,[_f[o+3],_f[o+4],_f[o+5],_f[o+6]]),pa=PAI[b]*7;Q.mul(n,[-_f[pa+3],-_f[pa+4],-_f[pa+5],_f[pa+6]],n);for(let k=0;k<4;k++)p[b*4+k]=n[k]}
let pMo=null;function poseMoto(){if(pMo)return pMo;posesAr();const s=poseSenta.slice();aponta(s,1,4,0,1,-.20);aponta(s,4,5,0,1,-.04);aponta(s,16,17,-.34,-.42,-.84);aponta(s,17,18,.10,-.86,.50);aponta(s,18,19,-.10,-.30,-.95);aponta(s,20,21,.34,-.42,-.84);aponta(s,21,22,-.10,-.86,.50);aponta(s,22,23,.10,-.30,-.95);return pMo=s}
let poseSenta=null;export function posesAr(){if(poseSenta)return;const s=novaPose();amostra('parado',0,s);aponta(s,1,4,0,1,.16);aponta(s,4,5,0,1,.02);aponta(s,16,17,-.20,.06,-1);aponta(s,17,18,-.04,-.86,-.52);aponta(s,20,21,.20,.06,-1);aponta(s,21,22,.04,-.86,-.52);aponta(s,7,8,-.09,-.55,-.83);aponta(s,8,9,.05,.24,-1);aponta(s,12,13,.09,-.55,-.83);aponta(s,13,14,-.05,.24,-1);torce(s,8,9,TORCE);torce(s,13,14,-TORCE);poseSenta=s}

// rendido: de joelhos, mãos atrás da cabeça
let pRe=null;function poseRende(){if(pRe)return pRe;const s=novaPose();amostra('parado',0,s);aponta(s,1,4,0,1,.04);aponta(s,16,17,-.16,-.96,-.20);aponta(s,17,18,.02,-.16,.98);aponta(s,18,19,0,-.55,.83);aponta(s,20,21,.18,-.96,-.14);aponta(s,21,22,-.02,-.16,.98);aponta(s,22,23,0,-.55,.83);aponta(s,7,8,-.90,.42,-.10);aponta(s,8,9,.62,.72,.30);aponta(s,12,13,.90,.42,-.10);aponta(s,13,14,-.62,.72,.30);s[NB*4+1]-=.44;return pRe=s}
// morador assustado: ajoelhado, encolhido, braços por cima da cabeça. Refém: de joelhos, mãos amarradas para trás
let pMe=null,pPr=null;function poseMedo(){if(pMe)return pMe;const s=poseRende().slice();aponta(s,1,2,0,.93,-.36);aponta(s,2,3,0,.86,-.50);aponta(s,3,4,0,.78,-.62);aponta(s,4,5,0,.60,-.80);aponta(s,7,8,-.34,.50,-.79);aponta(s,8,9,.93,.22,.28);aponta(s,12,13,.34,.56,-.76);aponta(s,13,14,-.93,.28,.20);return pMe=s}
function posePreso(){if(pPr)return pPr;const s=poseRende().slice();aponta(s,7,8,-.34,-.90,.30);aponta(s,8,9,.72,-.52,.46);aponta(s,12,13,.34,-.90,.30);aponta(s,13,14,-.72,-.52,.46);return pPr=s}
// ---- queda livre e paraquedas ----
// direções no corpo em pé: x direita, y cabeça, -z peito. Na queda o corpo inteiro deita de bruços.
let AR=null;function montaAr(){const P=(L)=>{const p=novaPose();amostra('parado',0,p);for(const[b,c,x,y,z]of L)aponta(p,b,c,x,y,z);return p},E=(o,c)=>[[7,8,-o[0],o[1],o[2]],[8,9,-o[3],o[4],o[5]],[9,10,-c[0],c[1],c[2]]],D=(o,c)=>[[12,13,o[0],o[1],o[2]],[13,14,o[3],o[4],o[5]],[14,15,c[0],c[1],c[2]]],Pe=(l,o,c)=>{const k=l?20:16,s=l?1:-1;return[[k,k+1,s*o[0],o[1],o[2]],[k+1,k+2,s*o[3],o[4],o[5]],[k+2,k+3,s*c[0],c[1],c[2]]]};
  const T=[[1,2,0,1,-.10],[2,3,0,1,.10],[3,4,0,1,.24],[4,5,0,1,.62]],T0=[[4,5,0,1,.30]],Tp=[[4,5,0,1,-.06]];
  // bruços: peito e quadril na frente, coxa e canela para trás, cotovelos em ângulo reto, mãos na altura da cabeça
  const bO=[.94,.12,.30,.16,.94,.26],bM=[.02,.98,.12],pO=[.30,-.93,.16,.14,-.70,.70],pM=[.10,-.92,.36];
  // mergulho: braços colados para trás, pernas esticadas
  const vO=[.50,-.84,.22,.30,-.94,.10],vM=[.15,-.98,.05],vP=[.10,-.99,.08,.05,-.99,.12],vQ=[.05,-.95,.30];
  const A={arco:P([...T,...E(bO,bM),...D(bO,bM),...Pe(0,pO,pM),...Pe(1,pO,pM)]),verg:P([...T0,...E(vO,vM),...D(vO,vM),...Pe(0,vP,vQ),...Pe(1,vP,vQ)]),
    // curva para a direita: braço direito desce, esquerdo sobe, uma canela recolhe
    dir:P([...T,...E([.86,.30,.52,.10,.96,.30],bM),...D([.95,-.02,-.22,.34,.92,-.10],bM),...Pe(0,[.34,-.92,.20,.16,-.46,.88],[.1,-.8,.6]),...Pe(1,[.32,-.94,.04,.16,-.90,.40],pM)]),
    esq:P([...T,...E([.95,-.02,-.22,.34,.92,-.10],bM),...D([.86,.30,.52,.10,.96,.30],bM),...Pe(0,[.32,-.94,.04,.16,-.90,.40],pM),...Pe(1,[.34,-.92,.20,.16,-.46,.88],[.1,-.8,.6])]),
    // saída do avião: encolhido, braços abrindo
    sai:P([[4,5,0,1,.1],...E([.70,.25,-.60,.05,.75,-.60],bM),...D([.80,-.10,-.50,.20,.70,-.65],bM),...Pe(0,[.24,-.62,-.74,.12,-.72,.66],[.1,-.6,-.4]),...Pe(1,[.20,-.86,-.42,.10,-.60,.78],[.1,-.7,.2])]),
    // puxa o punho: direita na base da mochila, esquerda por cima da cabeça para não girar
    puxa:P([[1,2,0,1,-.10],[2,3,0,1,.10],[3,4,0,1,.20],[4,5,0,1,.30],...E([.62,.70,.05,-.42,.90,-.05],[-.3,.9,0]),...D([.74,-.46,.42,-.28,-.86,.42],[-.35,-.8,.4]),...Pe(0,pO,pM),...Pe(1,pO,pM)]),
    // no velame: mãos nos batoques, acima dos ombros
    alto:P([...Tp,...E([.62,.70,-.30,-.06,.99,-.10],[-.05,.98,-.15]),...D([.62,.70,-.30,-.06,.99,-.10],[-.05,.98,-.15]),...Pe(0,[.13,-.96,-.24,.05,-.97,.22],[.12,-.66,-.74]),...Pe(1,[.15,-.94,-.32,.05,-.98,.16],[.12,-.70,-.70])]),
    meio:P([[4,5,0,1,-.12],...E([.74,-.40,-.42,-.08,.86,-.50],[-.05,.9,-.4]),...D([.74,-.40,-.42,-.08,.86,-.50],[-.05,.9,-.4]),...Pe(0,[.13,-.94,-.30,.05,-.97,.22],[.12,-.66,-.74]),...Pe(1,[.15,-.92,-.38,.05,-.98,.16],[.12,-.70,-.70])]),
    baixo:P([[4,5,0,1,-.22],...E([.40,-.90,.10,-.02,-.62,-.78],[-.05,-.7,-.7]),...D([.40,-.90,.10,-.02,-.62,-.78],[-.05,-.7,-.7]),...Pe(0,[.13,-.90,-.42,.05,-.98,.20],[.1,-.4,-.9]),...Pe(1,[.13,-.88,-.46,.05,-.98,.16],[.1,-.4,-.9])]),
    // tranco: pernas jogadas para a frente
    tranco:P([[4,5,0,1,-.45],...E([.55,.80,-.20,-.05,.99,-.05],[0,1,0]),...D([.55,.80,-.20,-.05,.99,-.05],[0,1,0]),...Pe(0,[.20,-.42,-.88,.10,-.90,-.42],[.1,-.5,-.85]),...Pe(1,[.16,-.62,-.76,.08,-.94,-.30],[.1,-.5,-.85])]),
    // chegada: pés juntos na frente, joelhos soltos
    chega:P([[4,5,0,1,-.30],...E([.62,.70,-.30,-.06,.99,-.10],[-.05,.98,-.15]),...D([.62,.70,-.30,-.06,.99,-.10],[-.05,.98,-.15]),...Pe(0,[.10,-.80,-.58,.03,-.99,.10],[.08,-.12,-.99]),...Pe(1,[.10,-.74,-.66,.03,-.99,.06],[.08,-.12,-.99])])};
  return AR=A}
const giZ=(p,b,a)=>{const s=Math.sin(a/2),c=Math.cos(a/2),k=b*4,x=p[k],y=p[k+1],z=p[k+2],w=p[k+3];p[k]=c*x-s*y;p[k+1]=c*y+s*x;p[k+2]=c*z+s*w;p[k+3]=c*w-s*z};
// ruído macio, cada membro com o seu: o vento nunca empurra tudo junto
const sopro=(t,k)=>Math.sin(t*2.1+k*1.7)*.5+Math.sin(t*4.7+k*3.1)*.3+Math.sin(t*9.3+k*5.3)*.2,treme=(t,k)=>Math.sin(t*31+k*2.3)*.6+Math.sin(t*47+k*4.1)*.4;
// c.arI: {vy, vira (-1 esquerda, 1 direita), solo (m até o chão)}
function poseAr(c,dt){const A=AR||montaAr(),p=c.p,i=c.arI,t=c.tE,T=(c.tV=(c.tV||c.fase*20)+dt);c.vir=amort(c.vir||0,lim(i.vira||0,-1,1),c.est==='queda'?3.2:2.4,dt);const v=c.vir;
  if(c.est==='queda'){c.me=amort(c.me||0,lim((-i.vy-31)/19,0,1),2.2,dt);const me=c.me,ch=suave(.25,1.35,t);p.set(A.arco);if(v>.01)mistura(p,A.dir,Math.min(1,v)*(1-me*.7));else if(v<-.01)mistura(p,A.esq,Math.min(1,-v)*(1-me*.7));if(me>.01)mistura(p,A.verg,me);if(ch<1&&c.daAv){mistura(p,A.sai,1-ch)}
    const px=c.puxa||0;if(px>0)mistura(p,A.puxa,suave(0,1,px));
    const f=(1-me*.55)*lim(-i.vy/30,.25,1.4);for(const[b,k,a]of[[7,1,.085],[8,2,.13],[12,3,.085],[13,4,.13],[16,5,.055],[17,6,.12],[20,7,.055],[21,8,.12]]){incX(p,b,(sopro(T,k)*a+treme(T,k)*.012)*f);giZ(p,b,sopro(T*.83,k+9)*a*.6*f)}incX(p,2,sopro(T*.7,20)*.03*f);giY(p,5,v*-.45+sopro(T*.35,22)*.18);incX(p,5,sopro(T*.4,21)*.07);incX(p,9,treme(T,11)*.05*f);incX(p,14,treme(T,12)*.05*f);
    const al=-1.46-me*.42+sopro(T*.6,30)*.035;c.vIn=c.vIn||0;const e=c.daAv?Math.max(0,1-t/1.5):0;c.incl=amort(c.incl,al+e*.95,c.daAv&&t<1.6?3.4:4.2,dt);c.rol=amort(c.rol,-v*mix(.52,.30,me)+sopro(T*.5,31)*.05+e*Math.sin(t*5)*.22,3.2,dt);c.vento=lim(-i.vy/38,.4,1.25);return}
  // paraquedas: pêndulo com o tranco da abertura
  const fr=t>1.1?Math.max(lim((i.vy+6.1)/1.5,0,1),suave(7,2.5,i.solo)):0;c.fr=amort(c.fr||0,fr,fr>(c.fr||0)?4.5:3,dt);const tq=Math.exp(-t*1.7)*suave(.05,.35,t),ch=suave(16,6,i.solo)*(t>1?1:0);
  const mao=(w,a,b)=>{if(w<=.001)return;if(w<.5)mistura(p,A.meio,w*2,a,b,false);else{mistura(p,A.meio,1,a,b,false);mistura(p,A.baixo,w*2-1,a,b,false)}};p.set(A.alto);if(ch>.01)mistura(p,A.chega,ch);mao(lim(c.fr*.95+Math.max(0,-v)*.62,0,1),6,11);mao(lim(c.fr*.95+Math.max(0,v)*.62,0,1),11,16);if(tq>.01)mistura(p,A.tranco,lim(tq*1.6,0,1));
  const ba=Math.sin(T*1.9)*.6+Math.sin(T*1.13+1)*.4,q=.05+tq*.22;incX(p,16,ba*q);incX(p,20,Math.sin(T*1.9+.7)*q);incX(p,17,-Math.abs(Math.sin(T*1.3))*q*1.3);incX(p,21,-Math.abs(Math.sin(T*1.3+.9))*q*1.3);giZ(p,16,-v*.10);giZ(p,20,-v*.10);giY(p,5,-v*.5+sopro(T*.3,22)*.22);incX(p,5,-.10-ch*.22+sopro(T*.35,21)*.08);for(const[b,k]of[[8,2],[13,4]])incX(p,b,sopro(T*.8,k)*.05+treme(T,k)*.006);
  const alv=-.05+c.fr*.16-ch*.03;c.vIn=(c.vIn||0)+((alv-c.incl)*17-(c.vIn||0)*2.5)*dt;c.incl+=c.vIn*dt;c.rol=amort(c.rol,-v*.36+Math.sin(T*1.05)*.035,2.6,dt);c.vento=mix(.35,1.2,tq)}
// os clipes de andar e correr vieram de um corpo mais alto: desce cada um até o pé tocar o chão
function assentaClipes(){const p=novaPose(),f=new Float32Array(NB*7);for(const n of['anda_f','anda_t','anda_e','anda_d','trote_f','trote_t','corre','corre2','ag_f','ag_t','ag_e','ag_d']){const c=CL[n];if(!c)continue;let mi=9;for(let i=0;i<c[1];i++){amostra(n,i/(c[1]-1)*c[2]*.9999,p,false);cinematica(p,0,0,0,0,f);mi=Math.min(mi,f[18*7+1],f[22*7+1])}const d=Math.round((mi-.118)*4096);for(let i=0;i<c[1];i++)HO[(c[0]+i)*3+1]-=d}}
// ---- mãos na arma, no volante e pernas dobradas: cinemática inversa sobre a pose pronta ----
// eixos das mãos do soldado na pose de origem: dedos, polegar, palma
export const LOCS=[[[-.509,-.821,-.259],[.215,.166,-.949],[.903,-.408,.133]],[[.568,-.793,-.222],[-.242,.089,-.934],[-.900,-.388,.196]]];
const BO=[[6,7,8,9,10],[11,12,13,14,15]],PN=[[16,17,18],[20,21,22]];const _i=[0,0,0],_j=[0,0,0],_k=[0,0,0],_qa=[0,0,0,1],_qb=[0,0,0,1],_qc=[0,0,0,1];
const leQ=(f,b,q)=>{const o=b*7;q[0]=f[o+3];q[1]=f[o+4];q[2]=f[o+5];q[3]=f[o+6];return q},poeQ=(f,b,q)=>{const o=b*7;f[o+3]=q[0];f[o+4]=q[1];f[o+5]=q[2];f[o+6]=q[3]},vJ=(a,b,o)=>{o[0]=JN[b*3]-JN[a*3];o[1]=JN[b*3+1]-JN[a*3+1];o[2]=JN[b*3+2]-JN[a*3+2];return o};
// aponta o osso b (que leva a c) na direção d, partindo do giro q0
function vira(f,b,c,q0,dx,dy,dz){vJ(b,c,_i);const l=1/hip(_i[0],_i[1],_i[2]);_i[0]*=l;_i[1]*=l;_i[2]*=l;Q.gira(_j,q0,_i);Q.deVetores(_qb,_j[0],_j[1],_j[2],dx,dy,dz);Q.mul(_qc,_qb,q0);poeQ(f,b,_qc);return _qc}
// duas partes de comprimento a e b, de S até W, cotovelo para o lado de (px,py,pz); devolve o cotovelo em _k
function dobra(sx,sy,sz,wx,wy,wz,a,b,px,py,pz){let dx=wx-sx,dy=wy-sy,dz=wz-sz,c=hip(dx,dy,dz)||1e-4;dx/=c;dy/=c;dz/=c;c=lim(c,Math.abs(a-b)+.01,(a+b)*.9995);const m=(a*a-b*b+c*c)/(2*c),h=Math.sqrt(Math.max(0,a*a-m*m));const q=px*dx+py*dy+pz*dz;px-=dx*q;py-=dy*q;pz-=dz*q;const l=1/(hip(px,py,pz)||1);_k[0]=sx+dx*m+px*l*h;_k[1]=sy+dy*m+py*l*h;_k[2]=sz+dz*m+pz*l*h;return _k}
const LB=[0,0],_s0=[0,0,0,1],_s1=[0,0,0,1],_s2=[0,0,0,1],_s3=[0,0,0,1];const cop=(o,q)=>{o[0]=q[0];o[1]=q[1];o[2]=q[2];o[3]=q[3];return o};
// leva a mão l até W com giro Qh; w: 0 fica na animação, 1 vai inteira; dd: quanto os dedos fecham
export function ikBraco(f,l,W,Qh,px,py,pz,w=1,dd=1.2){const B=BO[l],oS=B[1]*7,oE=B[2]*7,oW=B[3]*7,oD=B[4]*7;let wx=W[0],wy=W[1],wz=W[2],q=Qh;if(w<1){wx=mix(f[oW],wx,w);wy=mix(f[oW+1],wy,w);wz=mix(f[oW+2],wz,w);q=Q.nlerp(_s3,leQ(f,B[3],_s3),Qh,w)}
  if(!LB[l]){vJ(B[1],B[2],_i);LB[l]=[Math.hypot(..._i),0];vJ(B[2],B[3],_i);LB[l][1]=Math.hypot(..._i)}const a=LB[l][0],b=LB[l][1];let sx=f[oS],sy=f[oS+1],sz=f[oS+2];
  // alcance: o ombro avança até 9 cm
  let dx=wx-sx,dy=wy-sy,dz=wz-sz;const d=hip(dx,dy,dz),falta=d-(a+b)*.985;if(falta>0){const k=Math.min(.09,falta)/d;sx+=dx*k;sy+=dy*k;sz+=dz*k;f[oS]=sx;f[oS+1]=sy;f[oS+2]=sz}
  const E=dobra(sx,sy,sz,wx,wy,wz,a,b,px,py,pz),ex=E[0],ey=E[1],ez=E[2];const q1c=cop(_s1,vira(f,B[1],B[2],leQ(f,B[0],_s0),(ex-sx)/a,(ey-sy)/a,(ez-sz)/a));let gx=wx-ex,gy=wy-ey,gz=wz-ez;const g=1/(hip(gx,gy,gz)||1);gx*=g;gy*=g;gz*=g;const q2c=cop(_s2,vira(f,B[2],B[3],q1c,gx,gy,gz));
  // metade da torção do punho fica no antebraço
  Q.conj(_qa,q2c);Q.mul(_qb,q,_qa);let t=2*Math.atan2(_qb[0]*gx+_qb[1]*gy+_qb[2]*gz,_qb[3]);if(t>PI)t-=TAU;else if(t<-PI)t+=TAU;Q.eixo(_qa,gx,gy,gz,lim(t,-2.2,2.2)*.55);Q.mul(_qc,_qa,q2c);poeQ(f,B[2],_qc);
  f[oE]=ex;f[oE+1]=ey;f[oE+2]=ez;const hx=ex+gx*b,hy=ey+gy*b,hz=ez+gz*b;f[oW]=hx;f[oW+1]=hy;f[oW+2]=hz;poeQ(f,B[3],q);vJ(B[3],B[4],_i);Q.gira(_j,q,_i);f[oD]=hx+_j[0];f[oD+1]=hy+_j[1];f[oD+2]=hz+_j[2];const e=EIXD[l];Q.gira(_j,q,e);Q.eixo(_qa,_j[0],_j[1],_j[2],dd*w);Q.mul(_qc,_qa,q);poeQ(f,B[4],_qc)}
const cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],EIXD=LOCS.map(L=>{const e=cruz(L[0],L[2]),m=1/Math.hypot(...e);return e.map(v=>v*m)});
// abaixa o quadril h metros sem tirar os pés do lugar
let LP=null;function pernas(f,h,yaw){if(!LP){LP=[Math.hypot(...vJ(16,17,[0,0,0])),Math.hypot(...vJ(17,18,[0,0,0]))]}for(let b=0;b<=17;b++)if(b!==17)f[b*7+1]-=h;f[20*7+1]-=h;const fx=-Math.sin(yaw),fz=-Math.cos(yaw);for(let l=0;l<2;l++){const H=PN[l][0],K=PN[l][1],A=PN[l][2],h0=H*7,a0=A*7,s=l?1:-1;const sx=f[h0],sy=f[h0+1],sz=f[h0+2],wx=f[a0],wy=f[a0+1],wz=f[a0+2];const E=dobra(sx,sy,sz,wx,wy,wz,LP[0],LP[1],fx-fz*s*.35,.12,fz+fx*s*.35),ex=E[0],ey=E[1],ez=E[2];const q=leQ(f,H,_s0),q1=vira(f,H,K,q,(ex-sx)/LP[0],(ey-sy)/LP[0],(ez-sz)/LP[0]);const c=cop(_s1,q1),m=1/(hip(wx-ex,wy-ey,wz-ez)||1);vira(f,K,A,c,(wx-ex)*m,(wy-ey)*m,(wz-ez)*m);f[K*7]=ex;f[K*7+1]=ey;f[K*7+2]=ez}}
// ---- corpo animado de cada pessoa ----
const TORCE=1.5;const _t1=[0,0,0],_t2=[0,0,0],_q1=[0,0,0,1],_q2=[0,0,0,1];const eul=(o,yw,pi,ro)=>{const a=Math.sin(yw/2),b=Math.cos(yw/2),c=Math.sin(pi/2),d=Math.cos(pi/2),e=Math.sin(ro/2),h=Math.cos(ro/2);const x=b*c,y=a*d,z=-a*c,w=b*d;o[0]=x*h+y*e;o[1]=y*h-x*e;o[2]=z*h+w*e;o[3]=w*h-z*e;return o};
const mao3=(q,o,P,t,r)=>{Q.gira(t,q,P.p);t[0]+=o[0];t[1]+=o[1];t[2]+=o[2];Q.mul(r,q,P.q)};
const incX=(p,b,a)=>{const s=Math.sin(a/2),c=Math.cos(a/2),k=b*4,x=p[k],y=p[k+1],z=p[k+2],w=p[k+3];p[k]=c*x+s*w;p[k+1]=c*y-s*z;p[k+2]=c*z+s*y;p[k+3]=c*w-s*x},giY=(p,b,a)=>{const s=Math.sin(a/2),c=Math.cos(a/2),k=b*4,x=p[k],y=p[k+1],z=p[k+2],w=p[k+3];p[k]=c*x+s*z;p[k+1]=c*y+s*w;p[k+2]=c*z-s*x;p[k+3]=c*w-s*y};
// soma uma postura da arma: peso, ângulos, ponto de apoio (coronha no ombro ou punho no ar)
const PS=new Float64Array(7),_q3=[0,0,0,1];let PF=null,PM=null,PY=0,PSY=0,PCY=1;function pos(w,a,b,c,o,r,u,d,cor){if(w<.004)return;const f=PF,M=PM,g=M.g;let x=f[o*7]+PCY*r-PSY*d,y=f[o*7+1]+u,z=f[o*7+2]-PSY*r-PCY*d;if(cor){eul(_qa,PY+a,b,c);_i[0]=g[0]-M.c[0];_i[1]=g[1]-M.c[1];_i[2]=g[2]-M.c[2];Q.gira(_j,_qa,_i);x+=_j[0];y+=_j[1];z+=_j[2]}PS[0]+=(x-f[0])*w;PS[1]+=(y-f[1])*w;PS[2]+=(z-f[2])*w;PS[3]+=a*w;PS[4]+=b*w;PS[5]+=c*w;PS[6]+=w}
const EM=['parado','anda_f','trote_f','corre'];const _a=novaPose(),_b=novaPose(),_c=novaPose(),_d=novaPose();
export class Corpo{constructor(){this.p=novaPose();this.ant=novaPose();this.b0=novaPose();this.f=new Float32Array(NB*7);this.fase=Math.random();this.est='chao';this.tr=1;this.trD=.2;this.tE=0;this.acao=null;this.tA=0;this.wA=0;this.vx=0;this.vz=0;this.linha=0;this.vis=true;this.ag=0;this.mira=1;this.pit=0;this.incl=0;this.rol=0;this.cor=[.2,.2,.15];this.morto=false;this.dano=0;this.amb=1;this.arma=null;this.qa=Q.novo();this.pa=[0,0,0];this.coice=0;this.wm=0;this.wr=0;this.wl=0;this.alerta=0;this.rec=-1;this.aE=0;this.aD=0;this.ferro=0;this.baixa=0;this.naMao=false;this.arI={vy:-30,vira:0,solo:99};this.vento=0;this.pou=0;this.puxa=0}
  // solta o corpo no mundo, a partir da pose em que estava
  cai(im){this.est='morto';this.tE=0;this.acao=null;this.semArma=true;this.naMao=false;this.bon=new Boneco(this.f,im)}
  muda(e,d=.18){if(this.est===e)return;if(e!=='morto')this.bon=null;this.est=e;this.tE=0;this.ant.set(this.b0);this.tr=0;this.trD=d}
  faz(n,d){this.acao=n;this.tA=0;this.dA=d||CL[n][2]}
  // vx,vz: velocidade no referencial do corpo (frente = -z)
  anima(dt,vf,vl,agac,pit){this.tE+=dt;if(this.bon){this.bon.passo(dt);this.dano=Math.max(0,this.dano-dt*5);return}this.vx=amort(this.vx,vl,10,dt);this.vz=amort(this.vz,vf,10,dt);this.ag=amort(this.ag,agac?1:0,10,dt);this.pit=amort(this.pit,pit,14,dt);this.dano=Math.max(0,this.dano-dt*5);this.coice=Math.max(0,this.coice-dt*9);const p=this.p,v=hip(this.vx,this.vz);
    if(this.est==='chao'){const run=v>4.9,tro=v>2.9;const ax=Math.abs(this.vz)>=Math.abs(this.vx);let c,ref;if(v<.25){c='mira';ref=1}else if(this.ag>.5){c=ax?(this.vz>0?'anda_f':'anda_t'):(this.vx>0?'anda_d':'anda_e');ref=1.6}else if(run&&this.vz>0){c='corre';ref=4.4}else if(tro){c=this.vz>=-.2||!ax?'trote_f':'trote_t';ref=3.1}else{c=ax?(this.vz>0?'anda_f':'anda_t'):(this.vx>0?'anda_d':'anda_e');ref=1.9}
      if(c!==this.cl){this.cl=c;this.ant.set(this.b0);this.tr=0;this.trD=.2}const L=CL[c][2];this.fase=(this.fase+dt/L*(v<.25?1:lim(v/ref,.6,1.9)))%1;amostra(c,this.fase*L,p);
      // tronco sempre em guarda, a menos que esteja correndo
      // de arma na mão o tronco vem da guarda (baixa ou apontando); o quadril só empresta um pouco do balanço
      const armado=this.arma&&!this.semArma,wm=armado?this.wm:0;amostra('parado',1.05+.45*Math.sin(this.tB=(this.tB||this.fase*6)+dt*1.3),_b);if(wm>.01){amostra('mira',0,_d);mistura(_b,_d,wm,1,16,false)}
      const w=run&&!this.alerta?1-this.wr*.62:1;mistura(p,_b,armado?w:v<.25?1:.55,1,16,false);
      if(v>=.25){const k=armado?w:.4,m=k*.72;_qa[0]=_b[0];_qa[1]=_b[1];_qa[2]=_b[2];_qa[3]=_b[3];_qb[0]=p[0];_qb[1]=p[1];_qb[2]=p[2];_qb[3]=p[3];Q.nlerp(_qa,_qb,_qa,m);_qb[0]=-p[0];_qb[1]=-p[1];_qb[2]=-p[2];_qb[3]=p[3];Q.mul(_qc,_qb,_qa);_qb[0]=p[4];_qb[1]=p[5];_qb[2]=p[6];_qb[3]=p[7];Q.mul(_qa,_qc,_qb);p[4]=_qa[0];p[5]=_qa[1];p[6]=_qa[2];p[7]=_qa[3]} }
    else if(this.est==='ar')amostra('pulo',this.tE,p);else if(this.est==='desliza')amostra('desliza',this.tE,p);
    else if(this.est==='queda'||this.est==='para')poseAr(this,dt);
    else if(this.est==='sobe'){amostra('pulo_i',.4,p)}else if(this.est==='nada')amostra('rasteja',this.tE*1.1,p);
    else if(this.est==='morto')amostra('morre',this.tE*1.25,p,false);else if(this.est==='calmo'){amostra('parado',this.tE+(this.fase*5),p);const o=this.olha||0;giY(p,4,o*.4);giY(p,5,o*.6)}else if(this.est==='agacha'){p.set(poseMedo());incX(p,2,Math.sin(this.tE*6.5)*.02);giY(p,5,Math.sin(this.tE*1.7)*.12)}else if(this.est==='preso'){p.set(posePreso());incX(p,5,Math.sin(this.tE*1.1)*.10-.12);giY(p,5,Math.sin(this.tE*.7)*.25);incX(p,2,Math.sin(this.tE*2.3)*.012)}else if(this.est==='rendido'){p.set(poseRende());incX(p,5,Math.sin(this.tE*2.1)*.05+.52);giY(p,5,Math.sin(this.tE*1.3)*.08);incX(p,2,Math.sin(this.tE*3.4)*.012)}else if(this.est==='moto'){p.set(poseMoto());const o=this.dir||0;giY(p,4,-o*.18);giY(p,5,-o*.22);incX(p,2,Math.sin(this.tE*9)*.006)}else if(this.est==='sentado'){posesAr();p.set(poseSenta);const o=this.olha||0;giY(p,4,o*.45);giY(p,5,o*.55)}
    const arm=this.arma&&!this.semArma,vv=hip(this.vx,this.vz);this.wr=amort(this.wr,arm&&this.est==='chao'&&vv>5&&this.rec<0&&!this.alerta?1:0,7,dt);this.wmA=amort(this.wmA||0,this.alerta?1:0,this.alerta?10.5:4.5,dt);this.wm=this.wmA*this.wmA*(3-2*this.wmA);this.wl=amort(this.wl,this.rec>=0?1:0,9,dt);this.ferro=Math.max(0,this.ferro-dt);if(this.est!=='queda'&&this.est!=='para')this.vento=amort(this.vento,0,3,dt);this.pou=Math.max(0,this.pou-dt*1.55);this.baixa=this.est==='chao'?Math.min(.46,this.ag*(vv<.25?.40:.33)+.42*Math.sin(Math.min(1,this.pou*1.25)*PI)*(this.pou>0?1:0)):0;const ac=this.acao;this.aD=amort(this.aD,ac==='joga'?1:0,12,dt);this.aE=amort(this.aE,ac==='pega'?1:0,12,dt);this.aC=amort(this.aC||0,ac==='cura'?1:0,9,dt);
    if(ac==='recarrega'){this.tA+=dt;this.rec=this.tA/this.dA;if(this.rec>=1){this.acao=null;this.rec=-1}}
    else if(ac==='cura'){this.rec=-1;this.tA+=dt;if(this.tA>=this.dA)this.acao=null}else{this.rec=-1;if(this.acao){this.tA+=dt;const w=suave(0,1,Math.min(1,this.tA/.17,(this.dA-this.tA)/.20));if(this.tA>=this.dA)this.acao=null;else{amostra(this.acao,this.tA/this.dA*CL[this.acao][2],_c,false);mistura(p,_c,lim(w,0,1),1,16,false)}}}
    if(this.tr<1){this.tr=Math.min(1,this.tr+dt/this.trD);const k=this.tr*this.tr*(3-2*this.tr);_a.set(this.ant);mistura(_a,p,k);p.set(_a)}
    // guarda a pose antes de somar mira e torção: é dela que a próxima transição parte, sem tranco
    this.b0.set(p);
    if(this.est==='chao'||this.est==='ar'||this.est==='desliza'){const inc=this.est==='chao'?this.ag*.30:0,a=this.pit*.40+this.coice*.05+(this.fl=amort(this.fl||0,this.dano,26,dt))*.17-inc;if(this.fl>.02)giY(p,2,this.fl*(this.ld||1)*.20);for(let b=1;b<=3;b++)incX(p,b,a/3);incX(p,5,this.pit*.35+inc*.85);
      // tronco de lado para o ombro esquerdo chegar na frente da arma; a cabeça continua olhando para a frente
      if(arm){const t=-mix(.26,.52,this.wm)*(1-this.wr*.85)*(G.arm[this.arma]?.m3?.pist?.3:1);for(let b=1;b<=3;b++)giY(p,b,t/3);giY(p,4,-t*.45);giY(p,5,-t*.5)}}}
  coloca(x,y,z,yaw){if(this.bon){this.bon.poe(this.f);this.naMao=false;return}const f=this.f,x0=x,y0=y,z0=z;if((this.est==='queda'||this.est==='para')&&(this.incl||this.rol)){eul(_qa,yaw,this.incl,this.rol);_i[0]=0;_i[1]=1.28;_i[2]=0;Q.gira(_j,_qa,_i);x-=_j[0];y+=1.28-_j[1];z-=_j[2]}cinematica(this.p,x,y,z,yaw,f,this.incl,this.rol);if(this.baixa>.004)pernas(f,this.baixa,yaw);const e=this.est;this.naMao=!!this.arma&&!this.semArma&&(e==='chao'||e==='ar'||e==='desliza')&&!!G.arm[this.arma]?.m3;if(e==='para'){velame(this,x0,y0,z0,yaw);maosVelame(this,yaw)}if(this.naMao)this.empunha(yaw);else if((e==='chao'||e==='ar')&&!this.acao&&this.tr>=1&&hip(this.vx,this.vz)>.6)this.balanca(yaw)}
  // sem arma: os braços balançam ao contrário das pernas
  balanca(yaw){const f=this.f,sy=Math.sin(yaw),cy=Math.cos(yaw),v=hip(this.vx,this.vz),r=suave(2.2,5,v),w=suave(.6,1.6,v);for(let l=0;l<2;l++){const s=l?1:-1,pe=(l?18:22)*7;const df=-((f[pe]-f[0])*sy+(f[pe+2]-f[2])*cy);const fr=lim(df,-.5,.5)*mix(.58,df>0?.50:.42,r)+mix(.05,.10,r),la=s*mix(.27,.21-Math.max(0,df)*.12,r),al=mix(-.03,.13,r)+Math.max(0,fr)*mix(.10,.42,r);_t1[0]=f[0]+cy*la-sy*fr;_t1[1]=f[1]+al;_t1[2]=f[2]-sy*la-cy*fr;const e=mix(.15,1.25,r)+fr*.8,se=Math.sin(e),ce=Math.cos(e);const t=[-sy*ce,se,-cy*ce],n=[-s*cy,0,s*sy];const q=giroMao(LOCS,l,n,t);ikBraco(f,l,_t1,q,s*cy*.35+sy,-.35,-s*sy*.35+cy,w,mix(.35,1.35,r))}}
  // a arma é posicionada em relação ao ombro e as duas mãos vão até ela
  empunha(yaw){const M=G.arm[this.arma].m3,f=this.f,sy=Math.sin(yaw),cy=Math.cos(yaw),pi=this.pit,pist=M.pist,g=M.g;const wr=this.wr,wl=(1-wr)*this.wl,r1=(1-wr)*(1-this.wl),wm=r1*this.wm,wb=r1*(1-this.wm);const X0=f[0],Y0=f[1],Z0=f[2];PS.fill(0);PF=f;PM=M;PY=yaw;PSY=sy;PCY=cy;
    if(pist){const s=Math.sin(pi),c=Math.cos(pi);pos(wm,0,pi,0,4,.015,.055+s*.50,.50*c,false);pos(wb,.06,-.66+pi*.3,0,3,.03,-.10,.36,false);pos(wr,.45,-.85,0,3,.15,-.24,.24,false);pos(wl,.18,.32+pi*.3,.28,3,.03,.06,.34,false)}
    else{pos(wm,0,pi,0,12,-.050,-.010,.085,true);pos(wb,.24,-.58+pi*.35,-.04,12,-.045,-.080,.075,true);pos(wr,1.05,.46,-.30,3,.11,-.20,.26,false);pos(wl,.20,.20+pi*.35,.34,12,-.045,-.070,.065,true)}
    const sw=1/PS[6],gx=X0+PS[0]*sw,gy=Y0+PS[1]*sw,gz=Z0+PS[2]*sw,ay=PS[3]*sw,ap=PS[4]*sw,ar=PS[5]*sw;
    const co=this.coice,q=eul(this.qa,yaw+ay,ap+co*.045,ar),o=this.pa;_j[0]=g[0];_j[1]=g[1];_j[2]=g[2]-.022*co;Q.gira(_i,q,_j);o[0]=gx-_i[0];o[1]=gy-_i[1];o[2]=gz-_i[2];
    // mão direita no punho; no rifle de ferrolho ela sai, puxa e volta
    let P=M.D,k=0,tz=0;if(this.ferro>0&&M.K){const u=1-this.ferro/.8;k=suave(0,.22,u)*(1-suave(.78,1,u));tz=.13*(suave(.28,.45,u)-suave(.55,.72,u))}mao3(q,o,P,_t1,_q1);if(k>0){mao3(q,o,M.K,_t2,_q2);_j[0]=0;_j[1]=.02;_j[2]=tz;Q.gira(_i,q,_j);for(let i=0;i<3;i++)_t1[i]=mix(_t1[i],_t2[i]+_i[i],k);Q.nlerp(_q1,_q1,_q2,k)}
    ikBraco(f,1,_t1,_q1,cy*.62+sy*.30,-.85,-sy*.62+cy*.30,1-this.aD,pist?1.1:1.25);
    // mão esquerda: guarda-mão, ou pente e bolso durante a recarga
    mao3(q,o,M.B,_t1,_q1);let dd=pist?1.0:1.15;const r=this.rec;if(r>=0){const u=M.porB?(r*M.vezes)%1:r;let a,b;if(M.porB){a=suave(.0,.38,u)*(1-suave(.55,1,u));b=1-a}else{a=suave(0,.13,u)*(1-suave(.17,.32,u))+suave(.52,.70,u)*(1-suave(.80,.97,u));b=suave(.17,.32,u)*(1-suave(.52,.70,u))}
      if(M.porB){const e=suave(0,.08,r)*(1-suave(.92,1,r));a*=e;b*=e}mao3(q,o,M.S,_t2,_q2);const s=Math.max(0,1-a-b);const bx=f[0]-cy*.19-sy*.13,by=f[1]-.01,bz=f[2]+sy*.19-cy*.13;_t1[0]=_t1[0]*s+_t2[0]*a+bx*b;_t1[1]=_t1[1]*s+_t2[1]*a+by*b;_t1[2]=_t1[2]*s+_t2[2]*a+bz*b;_i[0]=cy;_i[1]=0;_i[2]=-sy;_j[0]=-sy;_j[1]=0;_j[2]=-cy;const n=giroMao(LOCS,0,_i,_j,_q3);Q.nlerp(_q1,_q1,_q2,a/Math.max(.001,s+a));Q.nlerp(_q1,_q1,n,b);dd=1.35}
    // colete e kit: a mão vai ao peito e ajeita
    if(this.aC>.01){const w=suave(0,1,this.aC),k=Math.sin(this.tE*8.5);_t2[0]=f[21]-sy*.25-cy*.10;_t2[1]=f[22]+.03+.035*k;_t2[2]=f[23]-cy*.25+sy*.10;_i[0]=sy;_i[1]=0;_i[2]=cy;_j[0]=cy*.25*k;_j[1]=1;_j[2]=-sy*.25*k;giroMao(LOCS,0,_i,_j,_q3);for(let i=0;i<3;i++)_t1[i]=mix(_t1[i],_t2[i],w);Q.nlerp(_q1,_q1,_q3,w)}
    ikBraco(f,0,_t1,_q1,-cy*.45-sy*.15,-.92,sy*.45-cy*.15,1-this.aE,dd)}
  matriz(l){const f=this.f,o0=l*NB*12;for(let b=0;b<NB;b++){const o=b*7,x=f[o+3],y=f[o+4],z=f[o+5],w=f[o+6],k=o0+b*12;const a=1-2*(y*y+z*z),c=2*(x*y-z*w),d=2*(x*z+y*w),e=2*(x*y+z*w),g=1-2*(x*x+z*z),h=2*(y*z-x*w),i=2*(x*z-y*w),j=2*(y*z+x*w),m=1-2*(x*x+y*y),jx=JN[b*3],jy=JN[b*3+1],jz=JN[b*3+2];TD[k]=a;TD[k+1]=c;TD[k+2]=d;TD[k+3]=f[o]-(a*jx+c*jy+d*jz);TD[k+4]=e;TD[k+5]=g;TD[k+6]=h;TD[k+7]=f[o+1]-(e*jx+g*jy+h*jz);TD[k+8]=i;TD[k+9]=j;TD[k+10]=m;TD[k+11]=f[o+2]-(i*jx+j*jy+m*jz)}}
}
// acerto de bala no corpo: devolve [distância, zona]; zonas: cabeça, tronco, membros
const CAPS=[[5,4,.125,0],[4,2,.17,1],[2,0,.19,1],[16,17,.095,2],[17,18,.075,2],[20,21,.095,2],[21,22,.075,2],[7,8,.06,2],[8,9,.055,2],[12,13,.06,2],[13,14,.055,2]];
export function acertaCorpo(c,ox,oy,oz,dx,dy,dz,max){const f=c.f;let best=-1,zona=0,cab=-1;{const px=f[0]-ox,py=f[1]+.1-oy,pz=f[2]-oz,t=lim(px*dx+py*dy+pz*dz,0,max),ex=px-dx*t,ey=py-dy*t,ez=pz-dz*t;if(ex*ex+ey*ey+ez*ez>1.5)return null}
  for(const[a,b,r,z]of CAPS){let ax=f[a*7],ay=f[a*7+1],az=f[a*7+2],bx=f[b*7],by=f[b*7+1],bz=f[b*7+2];if(z===0){const ux=ax-bx,uy=ay-by,uz=az-bz,l=1/hip(ux,uy,uz);ax+=ux*l*.11;ay+=uy*l*.11;az+=uz*l*.11;bx=ax-ux*l*.06;by=ay-uy*l*.06;bz=az-uz*l*.06}
    // distância entre o raio e o eixo da cápsula
    const ux=bx-ax,uy=by-ay,uz=bz-az,wx=ox-ax,wy=oy-ay,wz=oz-az;const B=dx*ux+dy*uy+dz*uz,CC=ux*ux+uy*uy+uz*uz,D=dx*wx+dy*wy+dz*wz,EE=ux*wx+uy*wy+uz*wz,den=CC-B*B;let s=den>1e-6?(EE-B*D)/den:0;s=lim(s,0,1);let t=B*s-D;if(t<0||t>max)continue;const qx=ox+dx*t-(ax+ux*s),qy=oy+dy*t-(ay+uy*s),qz=oz+dz*t-(az+uz*s),d2=qx*qx+qy*qy+qz*qz;if(d2<r*r){const e=t-Math.sqrt(r*r-d2);if(z===0)cab=e;if(best<0||e<best||(z===0&&e<best+.12)){best=e;zona=z}}}
  /* mão ou arma na frente do rosto não salva ninguém */if(cab>=0&&cab<best+.75)return[Math.max(0,best),0];return best<0?null:[Math.max(0,best),zona]}

// ---- desenho ----
let nLin=0;
export function preparaGente(L){nLin=0;for(const l of LOD)l.I.n=0;vB.n=0;for(const k in PK){for(const l of PK[k].L)l.I.n=0;PK[k].vs.n=0}for(const k in G.arm)for(const I of G.arm[k].I)I.n=0;const cx=C.cam[0],cy=C.cam[1],cz=C.cam[2];
  for(const c of L){if(!c.vis||nLin>=MAX)continue;const x=c.f[0],y=c.f[1],z=c.f[2],d=hip(x-cx,y-cy,z-cz);const tela=esfera(x,y,z,1.4),som=Qd.sombra&&d<Qd.distSom*1.2;if(!tela&&!som)continue;const l=nLin++;c.matriz(l);const esc=C.zoom||1;const de=d/esc;const k=de<16?0:de<48?1:2;const bota=I=>{const o=I.n++*8,D=I.d;D[o]=l;D[o+1]=c.cor[0];D[o+2]=c.cor[1];D[o+3]=c.cor[2];D[o+4]=c.amb;D[o+5]=c.dano;D[o+6]=c.vento;D[o+7]=c.tom??0},band=LODB&&c.tom!==undefined;const pk=band&&PK[c.povo||'b'];if(tela)bota((band?pk.L:LOD)[k].I);if(som)bota(band?pk.vs:vB);
    if(c.naMao)poeArma(c.arma,c.qa,c.pa[0],c.pa[1],c.pa[2],.5,c.amb,0,de)}
  for(const l of LOD)l.I.envia();vB.envia();for(const k in PK){for(const l of PK[k].L)l.I.envia();PK[k].vs.envia()}if(nLin){gl.activeTexture(gl.TEXTURE0+14);gl.bindTexture(gl.TEXTURE_2D,TX);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,NB*3,nLin,gl.RGBA,gl.FLOAT,TD)}}
export function bocaCorpo(c,o){const A=G.arm[c.arma];if(!A||!c.naMao){o[0]=c.f[98];o[1]=c.f[99];o[2]=c.f[100];return o}const m=A.sock.MuzzleSocket||[0,.04,-1.42];Q.gira(o,c.qa,[m[0]*.5,m[1]*.5,m[2]*.5]);o[0]+=c.pa[0];o[1]+=c.pa[1];o[2]+=c.pa[2];return o}
export function enviaArmas(){for(const k in G.arm)for(const I of G.arm[k].I)I.envia();for(const k in G.it)G.it[k].I.envia()}
export function desenhaGente(){liga(14,TX);liga(9,W.tex.solA);liga(10,W.tex.solB);gl.enable(gl.CULL_FACE);for(let k=0;k<3;k++){const l=LOD[k];if(!l.I.n)continue;const u=usa(pG[k?1:0].pronto());gl.uniform4f(u.uPl,G.def.esc,0,0,0);gl.bindVertexArray(l.v);gl.drawElementsInstanced(gl.TRIANGLES,l.n,gl.UNSIGNED_SHORT,l.of*2,l.I.n);conta.tri+=l.n/3*l.I.n;conta.ch++}if(LODB){gl.disable(gl.CULL_FACE);for(const n in PK)for(let k=0;k<3;k++){const l=PK[n].L[k];if(!l.I.n)continue;const u=usa(pB[k?1:0].pronto());liga(9,PK[n].tex);gl.uniform4f(u.uPl,PK[n].esc,0,0,0);gl.bindVertexArray(l.v);gl.drawElementsInstanced(gl.TRIANGLES,l.n,gl.UNSIGNED_SHORT,l.of*2,l.I.n);conta.tri+=l.n/3*l.I.n;conta.ch++}gl.enable(gl.CULL_FACE)}desenhaArmas(pA,false);gl.disable(gl.CULL_FACE);desenhaItens(pA,false);desenhaVelames()}
function desenhaArmas(P,som){let u=null;for(const k in G.arm){const A=G.arm[k];for(let j=0;j<2;j++){const I=A.I[j];if(!I.n)continue;u=usa(P.pronto());if(!som){liga(9,A.a);liga(10,A.b)}gl.uniform4f(u.uPl,A.esc,0,0,0);gl.bindVertexArray(A.v[j]);const f=A.fx[j+1];let a=1e9,b=0;for(const n in f)if(f[n][1]){a=Math.min(a,f[n][0]);b=Math.max(b,f[n][0]+f[n][1])}gl.drawElementsInstanced(gl.TRIANGLES,b-a,gl.UNSIGNED_SHORT,a*2,I.n);conta.tri+=(b-a)/3*I.n;conta.ch++}}}
const FAZ=['paraquedas','suprimento','pqredondo'];export const temSombra=()=>vB.n>0||Object.values(PK).some(q=>q.vs.n>0)||FAZ.some(k=>G.it[k]?.I.n>0);export function sombraGente(){desenhaItens(pAs,true);if(!vB.n&&!Object.values(PK).some(q=>q.vs.n))return;liga(14,TX);const u=usa(pGs.pronto());for(const[q,L,e]of[[vB,LOD,G.def.esc],...Object.values(PK).map(q=>[q.vs,q.L,q.esc])]){if(!q?.n)continue;gl.uniform4f(u.uPl,e,0,0,0);gl.bindVertexArray(q.v);const l=L[1];gl.drawElementsInstanced(gl.TRIANGLES,l.n,gl.UNSIGNED_SHORT,l.of*2,q.n);conta.ch++}desenhaArmas(pAs,true)}
