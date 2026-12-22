// Soldados: esqueleto, mistura de animações, desenho em lote e armas na mão.
import {hip,gl,programa,usa,liga,vao,buf,Inst,tex2d,texCompoe,Q,lim,mix,amort,suave,angDif,PI,TAU,desz} from './nucleo.js';
import {C} from './cena.js';
import {W,Qd,esfera,conta,Som} from './mundo.js';
const NB=24,MAX=64;export const G={def:null,clipes:null,arm:{},lista:[]};
let AN,HO,CL,JN,PAI,TX,TD,LOD=[],vB=null,pG,pGs,pA,pAs;
const VS_G=`in vec4 aPos;in vec2 aUv;in vec3 aNor;in uvec4 aExt;in vec4 aPes;in vec4 aI0,aI1;uniform vec4 uPl;uniform sampler2D uOssos;out vec3 vP,vN;out vec2 vU;flat out vec4 vX,vC;out float vT;
#inclui cena
void main(){int r=int(aI0.x);mat3x4 m=mat3x4(0.);
#ifdef DOIS
 float s=1./(aPes.x+aPes.y);for(int i=0;i<2;i++){int b=int(aExt[i])*3;float w=aPes[i]*s;
#else
 for(int i=0;i<4;i++){int b=int(aExt[i])*3;float w=aPes[i];if(w<=0.)continue;
#endif
 m+=mat3x4(texelFetch(uOssos,ivec2(b,r),0),texelFetch(uOssos,ivec2(b+1,r),0),texelFetch(uOssos,ivec2(b+2,r),0))*w;}
 vP=vec4(aPos.xyz*uPl.x,1.)*m;vN=vec4(aNor,0.)*m;vU=aUv;vX=aI1;vC=vec4(aI0.yzw,aPos.w>0.?1.:0.);vT=uPl.y;gl_Position=uVP*vec4(vP,1.);}`;
const FS_G=`in vec3 vP,vN;in vec2 vU;flat in vec4 vX,vC;in float vT;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2D uTexA,uTexB;
void main(){vec4 c=texture(uTexA,vU),b=texture(uTexB,vU);vec3 n=normalize(vN);vec3 v=normalize(uCam.xyz-vP);vec3 N=perturba(n,vP,vU,vec2(b.r,1.-b.g),1.);vec3 alb=c.rgb;float g=dot(alb,vec3(.3,.6,.1));alb=mix(alb,(g*.85+.012)*vC.rgb*5.2,vC.a*.72);vec4 l=longe(vP);float ao=claro(vX.x);float sl=solAqui(vP,n,l,0.);vec3 k=acende(alb,clamp(c.a,.25,1.),b.b,N,v,vP,ao,sl);k+=vX.y*vec3(1.1,.30,.22)*(.045+.42*pow(1.-max(dot(n,v),0.),2.));k+=alb*pow(1.-max(dot(n,v),0.),3.)*sh(vec3(0,1,0))*.6;o=vec4(nevoa(k,vP),1.);}`;
const VS_A=`in vec3 aPos;in vec2 aUv;in vec3 aNor;in vec4 aExt;in vec4 aI0,aI1,aI2,aI3;uniform vec4 uPl;out vec3 vP,vN;out vec2 vU;out vec4 vX;
#inclui cena
void main(){vec4 p=vec4(aPos*uPl.x,1.);vP=vec3(dot(aI0,p),dot(aI1,p),dot(aI2,p));vec3 n=aNor;vN=normalize(vec3(dot(aI0.xyz,n),dot(aI1.xyz,n),dot(aI2.xyz,n)));vU=aUv;vX=vec4(aI3.xyz,aExt.x);gl_Position=uVP*vec4(vP,1.);}`;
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
export async function montaGente(D,img){const S=D.soldado;G.def=S;const b=await desz(S.malha),nv=S.nv,ni=S.lods.reduce((a,x)=>a+x,0);let o=0;const pos=new Int16Array(b,o,nv*3);o+=nv*6;const uv=new Uint16Array(b,o,nv*2);o+=nv*4;const ix=new Uint16Array(b,o,ni);o+=ni*2;const nor=new Int8Array(b,o,nv*3);o+=nv*3;const jo=new Uint8Array(b,o,nv*4);o+=nv*4;const pe=new Uint8Array(b,o,nv*4).slice();o+=nv*4;const ti=new Uint8Array(b,o,nv);
  const pd=new Int16Array(nv*4),nd=new Int8Array(nv*4),jd=jo.slice();for(let i=0;i<nv;i++){pd[i*4+3]=ti[i]?32767:0;for(let k=0;k<3;k++){pd[i*4+k]=pos[i*3+k];nd[i*4+k]=nor[i*3+k]}for(let a=0;a<3;a++)for(let c=a+1;c<4;c++)if(pe[i*4+c]>pe[i*4+a]){let t=pe[i*4+a];pe[i*4+a]=pe[i*4+c];pe[i*4+c]=t;t=jd[i*4+a];jd[i*4+a]=jd[i*4+c];jd[i*4+c]=t}}
  const B=[buf(pd),buf(uv),buf(nd),buf(jd),buf(pe),buf(ix,gl.ELEMENT_ARRAY_BUFFER)];let of=0;const mk=I=>vao({aPos:[B[0],4,true,false,8],aUv:[B[1],2,true],aNor:[B[2],3,true,false,4],aExt:[B[3],4,false,true],aPes:[B[4],4,true],aI0:[I.b,4,false,false,32,0,1],aI1:[I.b,4,false,false,32,16,1]},B[5]);
  LOD=S.lods.map((n,k)=>{const I=new Inst(8,MAX),r={n,of,I,v:mk(I)};of+=n;return r});vB=new Inst(8,MAX);vB.v=mk(vB);
  const T=Math.min(1024,Qd.tex);W.tex.solA=texCompoe(T,T,gl.SRGB8_ALPHA8,{uTexA:[img.soldado_c,true],uTexB:[img.soldado_n,false]},'o=vec4(texture(uTexA,vUv).rgb,faixa(uTexB,2.,4.));',{aniso:4});W.tex.solB=texCompoe(T,T,gl.RGBA8,{uTexA:[img.soldado_c,true],uTexB:[img.soldado_n,false]},'vec3 c=texture(uTexA,vUv).rgb;float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));o=vec4(faixa(uTexB,0.,4.),faixa(uTexB,1.,4.),faixa(uTexB,3.,4.),1.);',{aniso:4});
  const a=await desz(S.anim);AN=new Int16Array(a,0,S.quadros*NB*4);HO=new Int16Array(a,S.quadros*NB*8,S.quadros*3);CL=S.clipes;PAI=S.pai;JN=new Float32Array(NB*3);S.juntas.forEach((j,i)=>JN.set(j,i*3));
  assentaClipes();TX=tex2d(NB*3,MAX,gl.RGBA32F,gl.RGBA,gl.FLOAT,new Float32Array(NB*3*MAX*4),{perto:true});TD=new Float32Array(NB*3*MAX*4);
  // posição da arma na mão, medida na pose de mira
  const p=novaPose();amostra('mira',0,p);const f=new Float32Array(NB*7);cinematica(p,0,0,0,0,f);const h=14;const R=[f[h*7+3],f[h*7+4],f[h*7+5],f[h*7+6]];Q.conj(G.qMao=Q.novo(),R);G.palma=[(JN[45]-JN[42])*.55,(JN[46]-JN[43])*.55,(JN[47]-JN[44])*.55];progsGente()}
export function progsGente(){const df={SOMBRA:Qd.sombra};pG=[programa(VS_G,FS_G,df,'gente'),programa(VS_G,FS_G,{...df,DOIS:1},'gente2')];pGs=programa(VS_G,'void main(){}',{DOIS:1},'genteS');pA=programa(VS_A,FS_A,df,'arma3');pAs=programa(VS_A,'void main(){}',{},'arma3s')}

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
  const B=[buf(pd),buf(uv),buf(nd),buf(ad),buf(ix,gl.ELEMENT_ARRAY_BUFFER)];const T=Qd.tex;const A=G.arm[n]={n,esc:q.esc,B,fx:q.faixas,sock:q.sock,pivo:q.pivo,pose:q.pose,med:mede(q,pos,ix,n),a:texCompoe(T,T,gl.SRGB8_ALPHA8,{uTexA:[img[n+'_c'],true],uTexB:[img[n+'_n'],false]},'o=vec4(texture(uTexA,vUv).rgb,faixa(uTexB,2.,4.));',{aniso:4}),b:texCompoe(T,T,gl.RGBA8,{uTexB:[img[n+'_n'],false]},'o=vec4(faixa(uTexB,0.,4.),faixa(uTexB,1.,4.),faixa(uTexB,3.,4.),1.);',{aniso:4})};
  const mk=I=>vao({aPos:[B[0],3,true,false,8],aUv:[B[1],2,true],aNor:[B[2],3,true,false,4],aExt:[B[3],4,true,false,4],aI0:[I.b,4,false,false,64,0,1],aI1:[I.b,4,false,false,64,16,1],aI2:[I.b,4,false,false,64,32,1],aI3:[I.b,4,false,false,64,48,1]},B[4]);A.I=[new Inst(16,48),new Inst(16,96)];A.v=A.I.map(mk);A.v0=vao({aPos:[B[0],3,true,false,8],aUv:[B[1],2,true],aNor:[B[2],3,true,false,4],aExt:[B[3],4,true,false,4]},B[4]);return A}
// matriz da arma: base (r,u,b) e origem, já com escala
export function poeArma(n,q,x,y,z,esc,amb,brilho,d){const A=G.arm[n];if(!A)return;const I=A.I[d<14?0:1];if(I.n>=I.max)return;const o=I.n++*16,D=I.d,a=q[0],b=q[1],c=q[2],w=q[3],s=esc;D[o]=(1-2*(b*b+c*c))*s;D[o+1]=2*(a*b-c*w)*s;D[o+2]=2*(a*c+b*w)*s;D[o+3]=x;D[o+4]=2*(a*b+c*w)*s;D[o+5]=(1-2*(a*a+c*c))*s;D[o+6]=2*(b*c-a*w)*s;D[o+7]=y;D[o+8]=2*(a*c-b*w)*s;D[o+9]=2*(b*c+a*w)*s;D[o+10]=(1-2*(a*a+b*b))*s;D[o+11]=z;D[o+12]=amb;D[o+13]=brilho;D[o+14]=0;D[o+15]=0}

// ---- itens, avião e paraquedas: matriz livre por cópia ----
G.it={};export async function montaItens(Q_,img){const T=Qd.tex*2;W.tex.itA=texCompoe(T,T,gl.SRGB8_ALPHA8,{uTexA:[img.itens_c,true],uTexB:[img.itens_r,false]},'o=vec4(texture(uTexA,vUv).rgb,faixa(uTexB,0.,2.));',{aniso:4});W.tex.itB=texCompoe(T/2,T/2,gl.RGBA8,{uTexA:[img.itens_n,false],uTexB:[img.itens_r,false]},'o=vec4(faixa(uTexA,0.,2.),faixa(uTexA,1.,2.),faixa(uTexB,1.,2.),1.);',{aniso:4});
  for(const n in Q_.t){const q=Q_.t[n],b=await desz(q.b),v=q.nv;const pos=new Int16Array(b,0,v*3),uv=new Uint16Array(b,6*v,v*2),ix=new Uint16Array(b,10*v,q.ni),nr=new Int8Array(b,10*v+q.ni*2,v*3);const pd=new Int16Array(v*4),nd=new Int8Array(v*4),ad=new Uint8Array(v*4).fill(255);for(let i=0;i<v;i++)for(let k=0;k<3;k++){pd[i*4+k]=pos[i*3+k];nd[i*4+k]=nr[i*3+k]}const mx=n==='helice'?8:n==='aviao'?2:n==='pas'?6:n==='paraquedas'?48:n.startsWith('pq')||n==='suprimento'?10:80;const I=new Inst(16,mx);G.it[n]={esc:q.esc,ni:q.ni,cx:q.cx,I,v:vao({aPos:[pd,3,true,false,8],aUv:[uv.slice(),2,true],aNor:[nd,3,true,false,4],aExt:[ad,4,true,false,4],aI0:[I.b,4,false,false,64,0,1],aI1:[I.b,4,false,false,64,16,1],aI2:[I.b,4,false,false,64,32,1],aI3:[I.b,4,false,false,64,48,1]},ix.slice())}}}
// m: matriz 4x4 por coluna
export function poeItem(n,m,amb=1,brilho=0){const A=G.it[n];if(!A||A.I.n>=A.I.max)return;const o=A.I.n++*16,D=A.I.d;D[o]=m[0];D[o+1]=m[4];D[o+2]=m[8];D[o+3]=m[12];D[o+4]=m[1];D[o+5]=m[5];D[o+6]=m[9];D[o+7]=m[13];D[o+8]=m[2];D[o+9]=m[6];D[o+10]=m[10];D[o+11]=m[14];D[o+12]=amb;D[o+13]=brilho;D[o+14]=0;D[o+15]=0}
export function zeraItens(){for(const k in G.it)G.it[k].I.n=0}
function desenhaItens(P,som){let u=null;for(const k in G.it){const A=G.it[k];if(!A.I.n||(som&&!FAZ.includes(k)))continue;if(!u){u=usa(P.pronto());if(!som){liga(9,W.tex.itA);liga(10,W.tex.itB)}}gl.uniform4f(u.uPl,A.esc,0,0,0);gl.bindVertexArray(A.v);gl.drawElementsInstanced(gl.TRIANGLES,A.ni,gl.UNSIGNED_SHORT,0,A.I.n);conta.tri+=A.ni/3*A.I.n;conta.ch++}}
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
let poseQueda=null,posePara=null,poseSenta=null;export function posesAr(){if(poseQueda)return;const a=novaPose();amostra('parado',0,a);aponta(a,7,8,-.95,.10,-.45);aponta(a,8,9,-.35,.55,-.95);aponta(a,12,13,.95,.10,-.45);aponta(a,13,14,.35,.55,-.95);aponta(a,16,17,-.42,-1,.05);aponta(a,17,18,-.12,-.80,.75);aponta(a,20,21,.42,-1,.05);aponta(a,21,22,.12,-.80,.75);aponta(a,4,5,0,1,.55);poseQueda=a;const b=novaPose();amostra('parado',0,b);aponta(b,7,8,-.42,.80,-.12);aponta(b,8,9,.18,1,-.10);aponta(b,12,13,.42,.80,-.12);aponta(b,13,14,-.18,1,-.10);aponta(b,16,17,-.14,-1,-.30);aponta(b,17,18,-.04,-1,.30);aponta(b,20,21,.14,-1,-.22);aponta(b,21,22,.04,-1,.36);posePara=b;const s=novaPose();amostra('parado',0,s);aponta(s,1,4,0,1,.16);aponta(s,4,5,0,1,.02);aponta(s,16,17,-.20,.06,-1);aponta(s,17,18,-.04,-.86,-.52);aponta(s,20,21,.20,.06,-1);aponta(s,21,22,.04,-.86,-.52);aponta(s,7,8,-.09,-.55,-.83);aponta(s,8,9,.05,.24,-1);aponta(s,12,13,.09,-.55,-.83);aponta(s,13,14,-.05,.24,-1);torce(s,8,9,TORCE);torce(s,13,14,-TORCE);poseSenta=s}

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
export class Corpo{constructor(){this.p=novaPose();this.ant=novaPose();this.b0=novaPose();this.f=new Float32Array(NB*7);this.fase=Math.random();this.est='chao';this.tr=1;this.trD=.2;this.tE=0;this.acao=null;this.tA=0;this.wA=0;this.vx=0;this.vz=0;this.linha=0;this.vis=true;this.ag=0;this.mira=1;this.pit=0;this.incl=0;this.rol=0;this.cor=[.2,.2,.15];this.morto=false;this.dano=0;this.amb=1;this.arma=null;this.qa=Q.novo();this.pa=[0,0,0];this.coice=0;this.wm=0;this.wr=0;this.wl=0;this.alerta=0;this.rec=-1;this.aE=0;this.aD=0;this.ferro=0;this.baixa=0;this.naMao=false}
  muda(e,d=.18){if(this.est===e)return;this.est=e;this.tE=0;this.ant.set(this.b0);this.tr=0;this.trD=d}
  faz(n,d){this.acao=n;this.tA=0;this.dA=d||CL[n][2]}
  // vx,vz: velocidade no referencial do corpo (frente = -z)
  anima(dt,vf,vl,agac,pit){this.tE+=dt;this.vx=amort(this.vx,vl,10,dt);this.vz=amort(this.vz,vf,10,dt);this.ag=amort(this.ag,agac?1:0,10,dt);this.pit=amort(this.pit,pit,14,dt);this.dano=Math.max(0,this.dano-dt*5);this.coice=Math.max(0,this.coice-dt*9);const p=this.p,v=hip(this.vx,this.vz);
    if(this.est==='chao'){const run=v>4.9,tro=v>2.9;const ax=Math.abs(this.vz)>=Math.abs(this.vx);let c,ref;if(v<.25){c='mira';ref=1}else if(this.ag>.5){c=ax?(this.vz>0?'anda_f':'anda_t'):(this.vx>0?'anda_d':'anda_e');ref=1.6}else if(run&&this.vz>0){c='corre';ref=4.4}else if(tro){c=this.vz>=-.2||!ax?'trote_f':'trote_t';ref=3.1}else{c=ax?(this.vz>0?'anda_f':'anda_t'):(this.vx>0?'anda_d':'anda_e');ref=1.9}
      if(c!==this.cl){this.cl=c;this.ant.set(this.b0);this.tr=0;this.trD=.2}const L=CL[c][2];this.fase=(this.fase+dt/L*(v<.25?1:lim(v/ref,.6,1.9)))%1;amostra(c,this.fase*L,p);
      // tronco sempre em guarda, a menos que esteja correndo
      // de arma na mão o tronco vem da guarda (baixa ou apontando); o quadril só empresta um pouco do balanço
      const armado=this.arma&&!this.semArma,wm=armado?this.wm:0;amostra('parado',1.05+.45*Math.sin(this.tB=(this.tB||this.fase*6)+dt*1.3),_b);if(wm>.01){amostra('mira',0,_d);mistura(_b,_d,wm,1,16,false)}
      const w=run&&!this.alerta?1-this.wr*.62:1;mistura(p,_b,armado?w:v<.25?1:.55,1,16,false);
      if(v>=.25){const k=armado?w:.4,m=k*.72;_qa[0]=_b[0];_qa[1]=_b[1];_qa[2]=_b[2];_qa[3]=_b[3];_qb[0]=p[0];_qb[1]=p[1];_qb[2]=p[2];_qb[3]=p[3];Q.nlerp(_qa,_qb,_qa,m);_qb[0]=-p[0];_qb[1]=-p[1];_qb[2]=-p[2];_qb[3]=p[3];Q.mul(_qc,_qb,_qa);_qb[0]=p[4];_qb[1]=p[5];_qb[2]=p[6];_qb[3]=p[7];Q.mul(_qa,_qc,_qb);p[4]=_qa[0];p[5]=_qa[1];p[6]=_qa[2];p[7]=_qa[3]} }
    else if(this.est==='ar')amostra('pulo',this.tE,p);else if(this.est==='desliza')amostra('desliza',this.tE,p);
    else if(this.est==='queda'){posesAr();p.set(poseQueda);const s=Math.sin(this.tE*5+this.fase*9)*.05;p[7*4]+=s;p[12*4]-=s}else if(this.est==='para'){posesAr();p.set(posePara)}
    else if(this.est==='sobe'){amostra('pulo_i',.4,p)}else if(this.est==='nada')amostra('rasteja',this.tE*1.1,p);
    else if(this.est==='morto')amostra('morre',this.tE*1.25,p,false);else if(this.est==='sentado'){posesAr();p.set(poseSenta);const o=this.olha||0;giY(p,4,o*.45);giY(p,5,o*.55)}
    const arm=this.arma&&!this.semArma,vv=hip(this.vx,this.vz);this.wr=amort(this.wr,arm&&this.est==='chao'&&vv>5&&this.rec<0&&!this.alerta?1:0,7,dt);this.wmA=amort(this.wmA||0,this.alerta?1:0,this.alerta?10.5:4.5,dt);this.wm=this.wmA*this.wmA*(3-2*this.wmA);this.wl=amort(this.wl,this.rec>=0?1:0,9,dt);this.ferro=Math.max(0,this.ferro-dt);this.baixa=this.est==='chao'?this.ag*(vv<.25?.40:.33):0;const ac=this.acao;this.aD=amort(this.aD,ac==='joga'?1:0,12,dt);this.aE=amort(this.aE,ac==='pega'?1:0,12,dt);this.aC=amort(this.aC||0,ac==='cura'?1:0,9,dt);
    if(ac==='recarrega'){this.tA+=dt;this.rec=this.tA/this.dA;if(this.rec>=1){this.acao=null;this.rec=-1}}
    else if(ac==='cura'){this.rec=-1;this.tA+=dt;if(this.tA>=this.dA)this.acao=null}else{this.rec=-1;if(this.acao){this.tA+=dt;const w=suave(0,1,Math.min(1,this.tA/.17,(this.dA-this.tA)/.20));if(this.tA>=this.dA)this.acao=null;else{amostra(this.acao,this.tA/this.dA*CL[this.acao][2],_c,false);mistura(p,_c,lim(w,0,1),1,16,false)}}}
    if(this.tr<1){this.tr=Math.min(1,this.tr+dt/this.trD);const k=this.tr*this.tr*(3-2*this.tr);_a.set(this.ant);mistura(_a,p,k);p.set(_a)}
    // guarda a pose antes de somar mira e torção: é dela que a próxima transição parte, sem tranco
    this.b0.set(p);
    if(this.est==='chao'||this.est==='ar'||this.est==='desliza'){const inc=this.est==='chao'?this.ag*.30:0,a=this.pit*.40+this.coice*.05+(this.fl=amort(this.fl||0,this.dano,26,dt))*.17-inc;if(this.fl>.02)giY(p,2,this.fl*(this.ld||1)*.20);for(let b=1;b<=3;b++)incX(p,b,a/3);incX(p,5,this.pit*.35+inc*.85);
      // tronco de lado para o ombro esquerdo chegar na frente da arma; a cabeça continua olhando para a frente
      if(arm){const t=-mix(.26,.52,this.wm)*(1-this.wr*.85)*(G.arm[this.arma]?.m3?.pist?.3:1);for(let b=1;b<=3;b++)giY(p,b,t/3);giY(p,4,-t*.45);giY(p,5,-t*.5)}}}
  coloca(x,y,z,yaw){const f=this.f;cinematica(this.p,x,y,z,yaw,f,this.incl,this.rol);if(this.baixa>.004)pernas(f,this.baixa,yaw);const e=this.est;this.naMao=!!this.arma&&!this.semArma&&(e==='chao'||e==='ar'||e==='desliza')&&!!G.arm[this.arma]?.m3;if(this.naMao)this.empunha(yaw);else if((e==='chao'||e==='ar')&&!this.acao&&this.tr>=1&&hip(this.vx,this.vz)>.6)this.balanca(yaw)}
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
export function acertaCorpo(c,ox,oy,oz,dx,dy,dz,max){const f=c.f;let best=-1,zona=0;{const px=f[0]-ox,py=f[1]+.1-oy,pz=f[2]-oz,t=lim(px*dx+py*dy+pz*dz,0,max),ex=px-dx*t,ey=py-dy*t,ez=pz-dz*t;if(ex*ex+ey*ey+ez*ez>1.5)return null}
  for(const[a,b,r,z]of CAPS){let ax=f[a*7],ay=f[a*7+1],az=f[a*7+2],bx=f[b*7],by=f[b*7+1],bz=f[b*7+2];if(z===0){const ux=ax-bx,uy=ay-by,uz=az-bz,l=1/hip(ux,uy,uz);ax+=ux*l*.11;ay+=uy*l*.11;az+=uz*l*.11;bx=ax-ux*l*.06;by=ay-uy*l*.06;bz=az-uz*l*.06}
    // distância entre o raio e o eixo da cápsula
    const ux=bx-ax,uy=by-ay,uz=bz-az,wx=ox-ax,wy=oy-ay,wz=oz-az;const B=dx*ux+dy*uy+dz*uz,CC=ux*ux+uy*uy+uz*uz,D=dx*wx+dy*wy+dz*wz,EE=ux*wx+uy*wy+uz*wz,den=CC-B*B;let s=den>1e-6?(EE-B*D)/den:0;s=lim(s,0,1);let t=B*s-D;if(t<0||t>max)continue;const qx=ox+dx*t-(ax+ux*s),qy=oy+dy*t-(ay+uy*s),qz=oz+dz*t-(az+uz*s),d2=qx*qx+qy*qy+qz*qz;if(d2<r*r){const e=t-Math.sqrt(r*r-d2);if(best<0||e<best||(z===0&&e<best+.12)){best=e;zona=z}}}
  return best<0?null:[Math.max(0,best),zona]}

// ---- desenho ----
let nLin=0;
export function preparaGente(L){nLin=0;for(const l of LOD)l.I.n=0;vB.n=0;for(const k in G.arm)for(const I of G.arm[k].I)I.n=0;const cx=C.cam[0],cy=C.cam[1],cz=C.cam[2];
  for(const c of L){if(!c.vis||nLin>=MAX)continue;const x=c.f[0],y=c.f[1],z=c.f[2],d=hip(x-cx,y-cy,z-cz);const tela=esfera(x,y,z,1.4),som=Qd.sombra&&d<Qd.distSom*1.2;if(!tela&&!som)continue;const l=nLin++;c.matriz(l);const esc=C.zoom||1;const de=d/esc;const k=de<16?0:de<48?1:2;const bota=I=>{const o=I.n++*8,D=I.d;D[o]=l;D[o+1]=c.cor[0];D[o+2]=c.cor[1];D[o+3]=c.cor[2];D[o+4]=c.amb;D[o+5]=c.dano;D[o+6]=0;D[o+7]=0};if(tela)bota(LOD[k].I);if(som)bota(vB);
    if(c.naMao)poeArma(c.arma,c.qa,c.pa[0],c.pa[1],c.pa[2],.5,c.amb,0,de)}
  for(const l of LOD)l.I.envia();vB.envia();if(nLin){gl.activeTexture(gl.TEXTURE0+14);gl.bindTexture(gl.TEXTURE_2D,TX);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,NB*3,nLin,gl.RGBA,gl.FLOAT,TD)}}
export function bocaCorpo(c,o){const A=G.arm[c.arma];if(!A||!c.naMao){o[0]=c.f[98];o[1]=c.f[99];o[2]=c.f[100];return o}const m=A.sock.MuzzleSocket||[0,.04,-1.42];Q.gira(o,c.qa,[m[0]*.5,m[1]*.5,m[2]*.5]);o[0]+=c.pa[0];o[1]+=c.pa[1];o[2]+=c.pa[2];return o}
export function enviaArmas(){for(const k in G.arm)for(const I of G.arm[k].I)I.envia();for(const k in G.it)G.it[k].I.envia()}
export function desenhaGente(){liga(14,TX);liga(9,W.tex.solA);liga(10,W.tex.solB);gl.enable(gl.CULL_FACE);for(let k=0;k<3;k++){const l=LOD[k];if(!l.I.n)continue;const u=usa(pG[k?1:0].pronto());gl.uniform4f(u.uPl,G.def.esc,0,0,0);gl.bindVertexArray(l.v);gl.drawElementsInstanced(gl.TRIANGLES,l.n,gl.UNSIGNED_SHORT,l.of*2,l.I.n);conta.tri+=l.n/3*l.I.n;conta.ch++}desenhaArmas(pA,false);gl.disable(gl.CULL_FACE);desenhaItens(pA,false)}
function desenhaArmas(P,som){let u=null;for(const k in G.arm){const A=G.arm[k];for(let j=0;j<2;j++){const I=A.I[j];if(!I.n)continue;u=usa(P.pronto());if(!som){liga(9,A.a);liga(10,A.b)}gl.uniform4f(u.uPl,A.esc,0,0,0);gl.bindVertexArray(A.v[j]);const f=A.fx[j+1];let a=1e9,b=0;for(const n in f)if(f[n][1]){a=Math.min(a,f[n][0]);b=Math.max(b,f[n][0]+f[n][1])}gl.drawElementsInstanced(gl.TRIANGLES,b-a,gl.UNSIGNED_SHORT,a*2,I.n);conta.tri+=(b-a)/3*I.n;conta.ch++}}}
const FAZ=['paraquedas','suprimento','pqredondo'];export const temSombra=()=>vB.n>0||FAZ.some(k=>G.it[k]?.I.n>0);export function sombraGente(){desenhaItens(pAs,true);if(!vB.n)return;liga(14,TX);const u=usa(pGs.pronto());gl.uniform4f(u.uPl,G.def.esc,0,0,0);gl.bindVertexArray(vB.v);const l=LOD[1];gl.drawElementsInstanced(gl.TRIANGLES,l.n,gl.UNSIGNED_SHORT,l.of*2,vB.n);conta.ch++;desenhaArmas(pAs,true)}
