// Mundo: relevo, prédios, objetos, plantas, capim, água, céu e sombras.
import {HIST,LAMP,MIS,hip,gl,EXT,lib,programa,usa,liga,vao,atr,buf,Inst,tex2d,texArr,mipArr,compoe,texCompoe,triTela,VS_TELA,M4,PI,TAU,lim,desz,respira,ATR} from './nucleo.js';
import {C,CENA,enviaCena} from './cena.js';
export const W={alt:null,tex:{},tipos:{},col:null};const NA=513;
let P={}; // programas
export const Qd={sombra:2,distSom:52,capim:1,distPerto:70,distArv:38,distArv2:130,distObj:85,normal:45,tex:1024,sombraTam:2048,agua:1};
// ---- altura ----
export function altura(x,z){if(W.furo){const y=noFuro(x,z);if(y>-99)return y}return alturaT(x,z)}
export function alturaT(x,z){const u=(x+512)*.5,v=(z+512)*.5;let i=u|0,j=v|0;if(u<0||v<0||i>511||j>511)return -22;const f=u-i,g=v-j,a=W.alt,k=j*NA+i;return f+g<=1?a[k]+(a[k+1]-a[k])*f+(a[k+NA]-a[k])*g:a[k+NA+1]+(a[k+NA]-a[k+NA+1])*(1-f)+(a[k+1]-a[k+NA+1])*(1-g)}
// casas ocas: dentro delas quem manda é o piso, não o morro
const FG=2048;export function montaFuros(L){const g=new Uint16Array(FG*FG),dm=new Float32Array(FG*FG).fill(9);L.forEach(([x,z,hw,hd,a],n)=>{const r=hip(hw,hd)+.5,c=Math.cos(a),s=Math.sin(a);for(let j=(z-r+512)*2|0;j<=(z+r+512)*2;j++)for(let i=(x-r+512)*2|0;i<=(x+r+512)*2;i++){const dx=(i+.5)/2-512-x,dz=(j+.5)/2-512-z,q=Math.max(Math.abs(dx*c-dz*s)-hw,Math.abs(dx*s+dz*c)-hd),k=j*FG+i;if(q<.36&&q<dm[k]){dm[k]=q;g[k]=n+1}}});W.furo={g,L:Float32Array.from(L.flatMap(q=>[q[0],q[1],q[2],q[3],Math.cos(q[4]),Math.sin(q[4]),q[5],0]))}}
export function noFuro(x,z){const i=(x+512)*2|0,j=(z+512)*2|0;if(i<0||j<0||i>=FG||j>=FG)return -99;const n=W.furo.g[j*FG+i];if(!n)return -99;const L=W.furo.L,o=(n-1)*8,dx=x-L[o],dz=z-L[o+1],c=L[o+4],s=L[o+5];return Math.abs(dx*c-dz*s)<=L[o+2]&&Math.abs(dx*s+dz*c)<=L[o+3]?L[o+6]:-99}
// cerca invisível do morro: metros até a beira (negativo = fora)
export function montaLimite(u8){W.lim=new Int8Array(u8)}
export function limite(x,z){const L=W.lim;if(!L)return 99;const u=(x+512)/4,v=(z+512)/4,i=u|0,j=v|0;if(i<0||j<0||i>255||j>255)return -30;const f=u-i,g=v-j,k=j*257+i;return(L[k]*(1-f)*(1-g)+L[k+1]*f*(1-g)+L[k+257]*(1-f)*g+L[k+258]*f*g)/4}
export function normalChao(o,x,z){const e=1;const a=altura(x-e,z),b=altura(x+e,z),c=altura(x,z-e),d=altura(x,z+e);o[0]=(a-b)/(2*e);o[1]=1;o[2]=(c-d)/(2*e);const l=1/hip(o[0],1,o[2]);o[0]*=l;o[1]=l;o[2]*=l;return o}

const VS_CHAO=`in vec2 aPos;in vec4 aI0;out vec3 vP;
#inclui cena
#inclui altura
void main(){float s=aI0.z/16.;vec2 g=aPos,p=aI0.xy+g*s;float y=altT(ivec2((p+512.)*.5+.01));float d=distance(vec3(p.x,y,p.y),uCam.xyz);float m=clamp((d/aI0.w-.72)/.24,0.,1.);p-=fract(g*.5)*2.*s*m;y=m>0.&&m<1.?altura(p):altT(ivec2((p+512.)*.5+.01));vP=vec3(p.x,y,p.y);gl_Position=uVP*vec4(vP,1.);}`;
const FS_CHAO=`in vec3 vP;out vec4 o;
#if LEVE
#define SEM_REFLEXO 1
#endif
#inclui cena
#inclui luz
uniform sampler2DArray uAlb,uNrm;uniform sampler2D uNorT,uChao1,uChao2;
#if FURO
uniform sampler2D uFuro;
#endif
vec4 R1,R2;vec2 GX,GY;float D;vec3 alb;vec2 nm;float ru;
void cam(float i,float w,float e,vec2 q,vec2 gx,vec2 gy){vec2 u=q/e;vec4 c=vec4(0);float k=smoothstep(14.,60.,D);if(k<1.)c+=textureGrad(uAlb,vec3(u,i),gx/e,gy/e)*(1.-k);if(k>0.)c+=textureGrad(uAlb,vec3(u*.23+.37,i),gx/e*.23,gy/e*.23)*k;alb+=c.rgb*w;ru+=c.a*w;
#ifdef NORMAL
 if(D<NORMAL)nm+=(textureGrad(uNrm,vec3(u,i),gx/e,gy/e).rg*2.-1.)*w*(1.-smoothstep(NORMAL*.5,NORMAL,D));
#endif
}
void main(){vec2 t=(vP.xz+512.)/1024.;
#if FURO
 if(texture(uFuro,t).r<.478)discard;
#endif
 D=distance(vP,uCam.xyz);R1=texture(uRuido,vP.xz*.043);R2=texture(uRuido,vP.xz*.0057+.3);float r=(R1.g-.5)*.8+(R2.b-.5)*.5;vec4 a=texture(uChao1,t),b=texture(uChao2,t);a=clamp(a+a*(1.-a)*4.*r*.55,0.,1.);b=clamp(b+b*(1.-b)*4.*r*.4,0.,1.);
 vec3 n;n.xz=texture(uNorT,t).rg*2.-1.;n.y=sqrt(max(.04,1.-dot(n.xz,n.xz)));float ro=smoothstep(.66,.52,n.y+r*.10);a.a=max(a.a,ro);float s=dot(a,vec4(1))+dot(b,vec4(1));float g=max(0.,1.-s);s=max(1.,s);a/=s;b/=s;
 GX=dFdx(vP.xz);GY=dFdy(vP.xz);alb=vec3(0);nm=vec2(0);ru=0.;vec2 q=vP.xz;
 if(g>.02)cam(0.,g,3.2,q,GX,GY);if(a.r>.02)cam(1.,a.r,3.4,q,GX,GY);if(a.g>.02)cam(2.,a.g,2.6,q,GX,GY);if(a.b>.02)cam(3.,a.b,2.8,q,GX,GY);
 if(a.a>.02){vec2 u,x,y;vec3 px=dFdx(vP),py=dFdy(vP);if(n.y>.74){u=vP.xz;x=GX;y=GY;}else if(abs(n.x)>abs(n.z)){u=vP.zy;x=px.zy;y=py.zy;}else{u=vP.xy;x=px.xy;y=py.xy;}cam(4.,a.a,5.,u,x,y);}
 if(b.r>.02)cam(5.,b.r,2.4,q,GX,GY);if(b.g>.02)cam(6.,b.g,2.4,q,GX,GY);if(b.b>.02)cam(7.,b.b,1.9,q,GX,GY);if(b.a>.02)cam(8.,b.a,2.6,q,GX,GY);
 vec3 vr=mix(vec3(.80,.86,.70),vec3(1.20,1.12,.92),R2.b);alb*=mix(vec3(1),vr*vec3(.80,1.02,.62),(g+a.r)*.9)*(.86+.28*R2.g);
 float mo=smoothstep(.95,.12,vP.y+(R1.g-.5)*.5);alb*=mix(1.,.52,mo);ru=mix(ru,.22,mo*step(-.4,vP.y));
 vec3 N=normalize(n+vec3(nm.x,0.,nm.y)*.95);vec3 v=normalize(uCam.xyz-vP);vec4 l=longe(vP);float sl=solAqui(vP,n,l,0.);
 vec3 c=acende(alb,clamp(ru,.12,1.),0.,N,v,vP,l.g,sl);
 if(vP.y<0.){float k=clamp(-vP.y*.35,0.,1.);float ca=texture(uRuido,vP.xz*.11+uT*.03).g*texture(uRuido,vP.xz*.13-uT*.025).g;c=c*(1.-k*.5)+alb*ca*ca*1.6*(1.-k);}
 o=vec4(nevoa(c,vP),1.);}`;
// ---- prédios ----
const VS_PRED=`in vec3 aPos;in vec2 aExt;in vec3 aNor;in vec2 aUv;in vec2 aPes;in vec3 aCor;in vec4 aI0,aI1,aI2;uniform vec4 uPl;out vec3 vP,vN;out vec4 vU;flat out vec4 vX;flat out vec3 vC1,vC2;out vec3 vCor;out float vY;
#inclui cena
void main(){vec3 p=aPos*uPl.x;float c=aI0.w,s=aI1.w;vP=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+aI0.xyz;vN=vec3(aNor.x*c+aNor.z*s,aNor.y,-aNor.x*s+aNor.z*c);vU=vec4(aUv/512.,aPes/8./uPl.yz);float b=aExt.y;float pt=mod(b,4.);vX=vec4(aExt.x,pt,mod(floor(b/4.),2.),aI2.w);vC1=aI1.rgb;vC2=aI2.rgb;vCor=aCor*.01;vY=p.y;gl_Position=uVP*vec4(vP,1.);}`;
const FS_PRED=`in vec3 vP,vN;in vec4 vU;flat in vec4 vX;flat in vec3 vC1,vC2;in vec3 vCor;in float vY;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2DArray uAlb,uNrm;uniform sampler2D uLm;
void main(){float D=distance(vP,uCam.xyz);vec4 c=texture(uAlb,vec3(vU.xy,vX.x));vec3 alb=c.rgb*vCor;float ru=c.a;
#if FURO
 if(vX.x>36.5){if(ru<.30)discard;ru=ru<.62&&vX.x>37.5?.10:.8;}
#endif

 if(vX.y>.5){vec3 k=vC1;if(vX.y<1.5){k=mix(vC1,vC2,smoothstep(1.10,1.085,vY));k*=1.-.35*smoothstep(.03,.0,abs(vY-1.10));}alb*=k*1.35;}
 vec2 wq=vec2(vP.x+vP.z,vP.x-vP.z);vec4 r=texture(uRuido,wq*.031+vX.w),r2=texture(uRuido,vec2(wq.x*.19,vP.y*.021+vX.w));float ext=vX.z*step(vN.y,.7);
 alb*=1.-ext*(.42*smoothstep(1.1,.1,vY+(r.g-.5)*.9)+.30*smoothstep(.56,.86,r2.g*.6+r.b*.45))*step(vX.x,31.);alb*=.90+.2*r.b;
 vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 N=n;
#ifdef NORMAL
 if(D<NORMAL)N=perturba(n,vP,vU.xy,texture(uNrm,vec3(vU.xy,vX.x)).rg,1.-smoothstep(NORMAL*.5,NORMAL,D));
#endif
 float m=texture(uLm,vU.zw).r;m=m*m*1.2;vec4 l=longe(vP);float sl=solAqui(vP,n,l,1.-ext);float me=vX.x==21.||vX.x==18.?.35:0.;
 vec3 v=normalize(uCam.xyz-vP);float q=claro(m);vec3 k=acende(alb,clamp(ru,.1,1.),me,N,v,vP,q*mix(1.,l.g*.4+.6,ext*(1.-INT)),sl);
 if(vCor.r>4.)k=vec3(3.2,2.7,1.5);
#if ${LAMP?1:0}
 if(vX.x==30.&&vCor.b>1.15){float j=fract(sin(floor(vCor.r*100.+.5)*12.9+vX.w*78.2)*4375.5);k+=mix(vec3(2.1,1.35,.62),vec3(1.2,1.5,1.7),step(.72,j))*step(j,${MIS===4?".46":".24"})*smoothstep(.0,.5,j+.2)*(.35+.65*c.g*3.)*${MIS===4?".55":".28"};}
#endif
o=vec4(nevoa(k,vP),1.);}`;
// ---- objetos do atlas ----
const VS_OBJ=`in vec3 aPos;in vec2 aUv;in vec3 aNor;in vec4 aI0,aI1;uniform vec4 uPl;out vec3 vP,vN;out vec2 vU;flat out vec4 vX;
#inclui cena
void main(){vec3 p=aPos*uPl.x*aI0.w;float c=aI1.x,s=aI1.y;vP=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+aI0.xyz;vN=vec3(aNor.x*c+aNor.z*s,aNor.y,-aNor.x*s+aNor.z*c);vU=aUv;vX=vec4(aI1.zw,p.y,0.);gl_Position=uVP*vec4(vP,1.);}`;
const FS_OBJ=`in vec3 vP,vN;in vec2 vU;flat in vec4 vX;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2D uTexA,uTexB;
void main(){vec4 c=texture(uTexA,vU),b=texture(uTexB,vU);vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 N=perturba(n,vP,vU,vec2(b.r,1.-b.g),.9);vec3 v=normalize(uCam.xyz-vP);vec4 l=longe(vP);float it=step(vX.x,.62);float sl=solAqui(vP,n,l,it);float ch=clamp((vP.y-l.a)*1.3,0.,1.);float ao=vX.x*mix(.55,1.,max(ch,it));if(it>.5)ao=claro(vX.x);vec3 k=acende(c.rgb*vX.y,clamp(c.a,.12,1.),b.b,N,v,vP,ao,sl);o=vec4(nevoa(k,vP),1.);}`;
// ---- plantas ----
const VS_PLA=`in vec3 aPos;in vec2 aUv;in vec3 aNor;in vec3 aExt;in vec4 aI0,aI1;uniform vec4 uPl;out vec3 vP,vN;out vec2 vU;flat out vec3 vX;out float vA;
#inclui cena
void main(){float fo=step(254.5,aExt.x),w=aExt.z/255.;vec3 p=aPos*uPl.x*aI0.w;float c=aI1.x,s=aI1.y;p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);float ph=dot(aI0.xz,vec2(.13,.21)),raj=.6+.4*sin(uT*.37+aI0.x*.02);float sw=(sin(uT*1.05+ph)*.55+sin(uT*2.1+ph*1.7)*.28+.35)*raj;p.xz+=uVento.xy*(w*w*sw*uVento.z);p+=fo*w*.045*uVento.z*vec3(sin(uT*4.3+p.y*3.1+ph),sin(uT*5.1+p.x*2.7),cos(uT*4.7+p.z*2.9));
 vP=p+aI0.xyz;vN=vec3(aNor.x*c+aNor.z*s,aNor.y,-aNor.x*s+aNor.z*c);vU=aUv/(fo>.5?32000.:1024.);vA=aExt.y/255.;float d=distance(uCam.xyz,aI0.xyz);
 float f=1.;if(uPl.w<.5)f=1.-smoothstep(uPl.y-2.,uPl.y+2.,d);else if(uPl.w<1.5)f=step(uPl.y-2.5,d)*(1.-smoothstep(uPl.z-3.,uPl.z+3.,d));vX=vec3(aExt.x,aI1.z,f);gl_Position=uVP*vec4(vP,1.);}`;
const CORTE=`float lod(vec2 u,vec2 t){vec2 a=dFdx(u*t),b=dFdy(u*t);return .5*log2(max(max(dot(a,a),dot(b,b)),1e-6));}
bool some(float f,float m){float t=ign(gl_FragCoord.xy);return t>=f;}`;
const FS_PLA=`in vec3 vP,vN;in vec2 vU;flat in vec3 vX;in float vA;out vec4 o;uniform vec4 uPl;
#inclui cena
#inclui luz
uniform sampler2DArray uAlb,uNrm;uniform sampler2D uTexA;
${CORTE}
void main(){if(uPl.w<1.5&&vX.z!=1.&&some(vX.z,uPl.w))discard;vec3 v=normalize(uCam.xyz-vP);vec4 l=longe(vP);vec3 k;float al=1.;
 if(vX.x>254.){vec4 c=texture(uTexA,vU);float a=c.a*(1.+max(0.,lod(vU,vec2(2048,1024)))*.20);
#if A2C
 al=clamp((a-.40)/max(fwidth(a),1e-3)+.5,0.,1.);if(al<.05)discard;
#else
 if(a<.40)discard;
#endif
 vec3 n=normalize(vN);vec3 alb=c.rgb*mix(vec3(.80,.92,.72),vec3(1.24,1.10,.88),vX.y)*1.12;float sl=solAqui(vP,n,l,0.);float nl=dot(n,uSol.xyz);
  k=alb*sh(n)*vA*1.05+alb*uSolCor.rgb*sl*(max(nl,0.)*.80*(.35+.65*vA)+.26*(1.-max(nl,0.))*vA)+alb*vec3(1.1,1.25,.5)*uSolCor.rgb*pow(max(dot(-v,uSol.xyz),0.),4.)*sl*.7*vA;for(int i=0;i<3;i++){float R=uLuzP[i].w;vec3 q=uLuzP[i].xyz-vP;float d2=dot(q,q);if(d2<R*R)k+=alb*uLuzC[i].rgb*(1.-d2/(R*R))/(1.+d2*.35)*.6;}}
 else{vec4 c=texture(uAlb,vec3(vU,vX.x));vec3 n=normalize(vN);vec3 N=perturba(n,vP,vU,texture(uNrm,vec3(vU,vX.x)).rg,1.);float sl=solAqui(vP,n,l,0.);k=acende(c.rgb*mix(.85,1.2,vX.y),max(.4,c.a),0.,N,v,vP,vA,sl);}
 o=vec4(nevoa(k,vP),al);}`;
// ---- impostores: cartões assados na carga ----
const VS_IA=`in vec3 aPos;in vec2 aUv;in vec3 aNor;in vec3 aExt;uniform mat4 uM;uniform vec4 uPl;out vec3 vN;out vec2 vU;flat out float vL;out float vA;void main(){vL=aExt.x;vA=aExt.y/255.;vU=aUv/(vL>254.?32000.:1024.);vN=aNor;gl_Position=uM*vec4(aPos*uPl.x,1.);}`;
const FS_IA=`in vec3 vN;in vec2 vU;flat in float vL;in float vA;layout(location=0)out vec4 o;layout(location=1)out vec4 q;uniform sampler2DArray uAlb;uniform sampler2D uTexA;void main(){vec4 c;if(vL>254.){c=texture(uTexA,vU);if(c.a<.33)discard;}else c=texture(uAlb,vec3(vU,vL));o=vec4(c.rgb,1.);q=vec4(normalize(vN)*.5+.5,vA);}`;
const VS_IMP=`in vec2 aPos;in vec4 aI0,aI1;uniform vec4 uPl,uP2;out vec3 vP;out vec2 vU;flat out vec4 vX;
#inclui cena
void main(){vec3 b=aI0.xyz;float R=uPl.x*aI0.w;vec3 ce=b+vec3(0.,uPl.y*aI0.w,0.);vec3 d=uCam.xyz-ce;float L=length(d);float el=d.y/L;float topo=uP2.w;vec2 h=normalize(d.xz+1e-4);float ang=atan(h.x,h.y)-atan(aI1.y,aI1.x);float vi=mod(floor(ang/1.5707963+.5),4.);vec3 p;vec2 u=aPos*.5+.5;
 if(topo>.5){float c=aI1.x,s=aI1.y;vec2 q=aPos*R;p=ce+vec3(q.x*c+q.y*s,R*.25,-q.x*s+q.y*c);u.y=1.-u.y;vi=4.;}else{vec3 r=vec3(h.y,0.,-h.x);vec3 up=normalize(mix(vec3(0,1,0),cross(normalize(d),r)*1.,clamp(el*.6,0.,.6)));if(up.y<0.)up=-up;p=ce+r*aPos.x*R+up*aPos.y*R;}
 float f=step(uPl.z-3.5,distance(uCam.xyz,b));float t=topo>.5?smoothstep(.60,.72,el):1.-smoothstep(.74,.86,el);vX=vec4(aI1.z,f*t,atan(aI1.y,aI1.x),1.);vU=vec2((vi+u.x)/5.,(uP2.x+u.y)/uP2.y);vP=p;gl_Position=uVP*vec4(p,1.);if(vX.y<=.004)gl_Position=vec4(2.,2.,2.,1.);}`;
const FS_IMP=`in vec3 vP;in vec2 vU;flat in vec4 vX;out vec4 o;
#inclui cena
#define SEM_REFLEXO 1
#inclui luz
uniform sampler2D uTexA,uTexB;
${CORTE}
void main(){if(vX.y<1.&&ign(gl_FragCoord.xy)<1.-vX.y)discard;vec4 c=texture(uTexA,vU);float a=c.a*(1.+max(0.,lod(vU,vec2(textureSize(uTexA,0))))*.25);if(a<.36)discard;vec3 alb=c.rgb/max(c.a,.3);vec4 q=texture(uTexB,vU)/max(c.a,.3);vec3 n=q.rgb*2.-1.;float cs=cos(vX.z),s=sin(vX.z);n=normalize(vec3(n.x*cs+n.z*s,n.y,-n.x*s+n.z*cs));alb*=mix(vec3(.80,.92,.72),vec3(1.24,1.10,.88),vX.x)*1.12;vec4 l=longe(vP);float sl=solLonge(vP,vec4(l.r,1.,0.,l.a));float nl=dot(n,uSol.xyz);float A=clamp(q.a,.3,1.);vec3 k=alb*sh(n)*A*1.05+alb*uSolCor.rgb*sl*(max(nl,0.)*.80*(.35+.65*A)+.26*(1.-max(nl,0.))*A);o=vec4(nevoa(k,vP),1.);}`;
// ---- capim ----
const VS_CAP=`in vec3 aPos;in vec4 aExt;in vec4 aI0;uniform vec4 uPl;out vec3 vP,vN;out vec3 vC;out float vH;
#inclui cena
#inclui altura
uniform sampler2D uChao1,uChao2;
#if FURO
uniform sampler2D uFuro;
#endif
vec2 gir(vec2 q,float g){if(g>1.5)q=-q;return mod(g,2.)>.5?vec2(q.y,-q.x):q;}
void main(){float g=aI0.z;vec2 q=gir(aPos.xz,g),lo=gir(aExt.xy,g),raiz=aI0.xy+lo;vec2 t=(raiz+512.)/1024.;vec4 a=textureLod(uChao1,t,0.),b=textureLod(uChao2,t,0.);float gr=clamp(1.-dot(a.gba,vec3(1.25))-dot(b,vec4(1.4)),0.,1.);vec4 r=textureLod(uRuido,raiz*.021,0.),r2=textureLod(uRuido,raiz*.0057+.3,0.);float d=distance(raiz,uCam.xz);float rnd=aExt.w;float dens=gr*(.55+.75*r.b);float alt=smoothstep(.45,.85,r2.b*.5+r.g*.6);float H=mix(.62,1.25,alt)*(.7+.6*fract(rnd*9.1))*(1.+a.r*.5);float R=uPl.x*(.5+.5*rnd);float s=step(rnd*.95,dens)*(1.-smoothstep(R-2.5,R,d))*smoothstep(uPl.y,uPl.y+2.5,d+.01);
 vec3 p=vec3(raiz.x,altura(raiz),raiz.y);float h=aPos.y;vH=h;vec2 e=q-lo;float ph=dot(raiz,vec2(.31,.23));float vt=(sin(uT*1.7+ph)*.5+sin(uT*3.1+ph*2.3+rnd*6.)*.3+.45)*uVento.z*.20;p.xz+=e*s*(1.+uPl.z*d);p.y+=h*H*s*aExt.z;vec2 curva=(vec2(fract(rnd*17.3),fract(rnd*7.3))-.5)*.95;p.xz+=(uVento.xy*vt+curva)*h*h*H*s*aExt.z*1.6;vec2 am=raiz-uCam.xz;float pis=(1.-smoothstep(.15,.8,length(am)))*step(uCam.y-p.y,2.6);p.xz+=normalize(am+.001)*pis*h*.30;p.y-=pis*h*.6*H*aExt.z*s;
 vN=normalize(vec3((fract(rnd*13.7)-.5)*.8,1.,(fract(rnd*5.1)-.5)*.8));vP=p;vec3 ch=vec3(CORCAPIM)*mix(vec3(.80,.86,.70),vec3(1.20,1.12,.92),r2.b)*vec3(.80,1.02,.62);vec3 c1=ch*vec3(.66,.90,.55),c2=ch*vec3(1.30,1.10,.85),c3=vec3(.048,.092,.020);float k=fract(rnd*3.7);vC=mix(mix(c1,c2,smoothstep(.40,.8,r.b*.45+k*.6)),c3,clamp(a.r*.7+alt*.35*k,0.,.8));gl_Position=uVP*vec4(p,1.);
#if FURO
 if(textureLod(uFuro,t,0.).r<.56)s=0.;
#endif
 if(s<.02)gl_Position=vec4(2.,2.,2.,1.);}`.replace('CORCAPIM','0.1495,0.1383,0.0598');
const FS_CAP=`in vec3 vP,vN;in vec3 vC;in float vH;out vec4 o;
#inclui cena
#define SEM_REFLEXO 1
#inclui luz
void main(){vec3 n=normalize(vN);vec4 l=longe(vP);float sl=solAqui(vP,vec3(0.,1.,0.),l,0.);vec3 v=normalize(uCam.xyz-vP);float A=mix(.55,1.,vH)*l.g;vec3 alb=vC*mix(.72,1.38,vH);vec3 k=alb*sh(n)*A+alb*uSolCor.rgb*sl*A*(.55*max(dot(n,uSol.xyz),0.)+.18)+alb*vec3(1.1,1.2,.5)*uSolCor.rgb*pow(max(dot(-v,uSol.xyz),0.),5.)*sl*vH*.9;for(int i=0;i<3;i++){float R=uLuzP[i].w;vec3 q=uLuzP[i].xyz-vP;float d2=dot(q,q);if(d2<R*R)k+=alb*uLuzC[i].rgb*(1.-d2/(R*R))/(1.+d2*.35)*.6;}o=vec4(nevoa(k,vP),1.);}`;
// ---- água, céu ----
const VS_AGUA=`in vec2 aPos;in vec4 aI0;in vec4 aI1;out vec3 vP;flat out vec2 vX;out vec2 vQ;flat out vec2 vH;uniform float uSoT;
#inclui cena
void main(){vec2 p=aI0.xy+aPos*aI0.zw;vP=vec3(p.x,aI1.x,p.y);vX=aI1.yz;vQ=aPos;vH=aI0.zw;gl_Position=uSoT>.5&&aI1.y<.5?vec4(2.,2.,2.,1.):uVP*vec4(vP,1.);}`;
const FS_AGUA=`in vec3 vP;flat in vec2 vX;in vec2 vQ;flat in vec2 vH;out vec4 o;
#inclui cena
#inclui luz
uniform sampler2D uTexA;
void main(){vec3 d=uCam.xyz-vP;float D=length(d);vec3 v=d/D;float te=vX.x;vec2 p=vP.xz;vec2 w=uVento.xy*uT;float ls=te>.5?.14:1.;vec2 n=(texture(uTexA,p*.055+w*.012).rg-.5)+(texture(uTexA,p.yx*.021-w*.007).rg-.5)*1.2+(texture(uTexA,p*.31+w*.05*vec2(1,-1)).rg-.5)*.7*smoothstep(60.,5.,D);n=mix(n,(texture(uTexA,p.yx*.0043+w*.0011).rg-.5)*1.1+(texture(uTexA,vec2(p.x*.6-p.y*.8,p.x*.8+p.y*.6)*.0117-w*.003).rg-.5)*.9,smoothstep(40.,260.,D)*.85);n*=ls*mix(1.,.16,smoothstep(120.,900.,D))*mix(1.,.72,smoothstep(15.,70.,D));vec3 N=normalize(vec3(n.x*.62,1.,n.y*.62));
 vec4 l=longe(vP);bool den=all(lessThan(abs(p),vec2(511.)));float fd=den?max(0.,vP.y-l.a):20.;float pr=fd/max(v.y,.18);float nv=max(dot(N,v),.02);float F=.02+.98*pow(1.-nv,5.);vec3 r=reflect(-v,N);r.y=abs(r.y)+.02;vec3 rf=ceu(r,2.2);
 vec3 fun=mix(vec3(.018,.085,.115),vec3(.05,.29,.29),exp(-fd*.22));float sl=den?solLonge(vP,l):1.;vec3 lz=sh(vec3(0,1,0))+uSolCor.rgb*uSol.y*sl*.55;vec3 cor=fun*lz;float a=1.-exp(-pr*.50);
 if(te>.5){cor=mix(vec3(.52,.16,.21),vec3(.62,.28,.30),vX.y)*lz*.75;vec2 b=(1.-abs(vQ))*vH;a=mix(.30,.96,smoothstep(2.2,3.7,min(b.x,b.y)));}
 float h=max(dot(N,normalize(v+uSol.xyz)),0.);vec3 es=uSolCor.rgb*pow(h,te>.5?500.:260.)*9.*sl*(.4+F);vec3 c=mix(cor,rf,F*(te>.5?.8:1.));
 if(te<.5){float q=texture(uRuido,p*.09+w*.02).g,q2=texture(uRuido,p*.021-w*.006).b;float on=sin(fd*7.-uT*1.1+q2*7.)*.5+.5;float ep=smoothstep(.55+q*.5,.0,fd)*.9+smoothstep(.72,1.,on)*smoothstep(2.1,.2,fd)*smoothstep(.42,.72,q)*.75;ep=clamp(ep,0.,1.)*(den?1.:0.);c=mix(c,vec3(.86,.90,.90)*lz*${MIS===4?'.35':'1.'},ep*.85);a=max(a,ep*.85);a*=smoothstep(0.,.07,fd);c+=lz*${MIS===4?'.25':'1.'}*smoothstep(.93,1.,q*q2*2.2)*.08*smoothstep(400.,60.,D);}
 o=vec4(nevoa(c+es,vP),clamp(a+F*.6+dot(es,vec3(.3)),0.,1.));}`;
const FS_CEU=`in vec2 vUv;out vec4 o;uniform mat4 uM;
#inclui cena
#inclui ceu
#inclui nevoa
void main(){vec4 q=uM*vec4(vUv*2.-1.,1.,1.);vec3 d=normalize(q.xyz/q.w-uCam.xyz);vec3 c=ceu(d,0.);float s=max(dot(d,uSol.xyz),0.);c+=uSolCor.rgb*(pow(s,900.)*2.5+pow(s,60.)*.10);float hz=exp(-max(d.y,0.)*14.);c=mix(c,mix(uNev.rgb,uNevSol.rgb,pow(s,6.)*.75),hz*.75);
 if(uGas.w>0.){vec3 wp=uCam.xyz+d*1400.;vec4 nv=uNev;vec3 g=nevoa(c,wp);float L=1400.;float hm=max(0.,mix(uCam.y,wp.y,.5));float f=1.-exp(-L*uNev.w*exp(-hm/uNevSol.w));vec3 base=mix(c,mix(uNev.rgb,uNevSol.rgb,pow(s,6.)*.75),f);c+=g-base;}
 o=vec4(max(c,0.),1.);}`;
// ---- sombra: só profundidade ----
const FS_NADA='void main(){}';
const SV={pred:VS_PRED,obj:VS_OBJ};export const FS_OBJ_=FS_OBJ,FS_PRED_=FS_PRED;

function progsMundo(){const n=Qd.normal?Qd.normal.toFixed(1):false,df={FURO:HIST?1:0,SOMBRA:Qd.sombra,NORMAL:n,A2C:Qd.msaa?1:0};
  P={chao:programa(VS_CHAO,FS_CHAO,df,'chao'),pred:programa(VS_PRED,FS_PRED,{...df,FORA_N:1},'pred'),obj:programa(VS_OBJ,FS_OBJ,df,'obj'),pla:programa(VS_PLA,FS_PLA,df,'pla'),imp:programa(VS_IMP,FS_IMP,{SOMBRA:0},'imp'),cap:programa(VS_CAP,FS_CAP,df,'cap'),agua:programa(VS_AGUA,FS_AGUA,{SOMBRA:0},'agua'),ceu:programa(VS_TELA.replace('gl_Position=vec4(p,0.,1.)','gl_Position=vec4(p,1.,1.)'),FS_CEU,{},'ceu')};
  if(Qd.sombra){P.sPred=programa(VS_PRED,FS_NADA,{},'sPred');P.sObj=programa(VS_OBJ,FS_NADA,{},'sObj');P.sPla=programa(VS_PLA,`in vec2 vU;flat in vec3 vX;uniform sampler2D uTexA;void main(){if(vX.x>254.&&texture(uTexA,vU).a<.4)discard;}`,{},'sPla')}
  if(!P.ia)P.ia=programa(VS_IA,FS_IA,{},'ia');return P}

// ---- montagem ----
const quadIdx=()=>{const n=16384,a=new Uint16Array(n*6);for(let i=0;i<n;i++){const v=i*4;a.set([v,v+1,v+2,v,v+2,v+3],i*6)}return a};
export async function montaMundo(D,img,passo){ // D: jsons; img: imagens
  const {ilha,predios,objetos,plantas,ceu,camadas}=D;W.D=D;if(D.objetos2)for(const t in D.objetos2.t){const q=D.objetos2.t[t];q.a2=1;objetos.t[t]=q}
  // altura
  {const d=new Int16Array(await desz(ilha.alt)),a=new Float32Array(NA*NA);for(let j=0;j<NA;j++){let s=0;for(let i=0;i<NA;i++){s=(s+d[j*NA+i])&65535;a[j*NA+i]=s/256-30}}W.alt=a;W.tex.alt=tex2d(NA,NA,gl.R32F,gl.RED,gl.FLOAT,a,{perto:true});
   const n=new Uint8Array(NA*NA*4);for(let j=0;j<NA;j++)for(let i=0;i<NA;i++){const k=j*NA+i,x=a[k-(i>0)]-a[k+(i<512)],z=a[k-(j>0?NA:0)]-a[k+(j<512?NA:0)],l=1/hip(x/4,1,z/4);n[k*4]=(x/4*l*.5+.5)*255;n[k*4+1]=(z/4*l*.5+.5)*255;n[k*4+2]=l*255;n[k*4+3]=255}W.tex.nor=tex2d(NA,NA,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,n,{mip:true});
   // mínimos e máximos por área de 32 m
   W.mm=[];let g=32,mm=new Float32Array(g*g*2);for(let j=0;j<g;j++)for(let i=0;i<g;i++){let lo=1e9,hi=-1e9;for(let b=0;b<=16;b++)for(let c=0;c<=16;c++){const v=a[(j*16+b)*NA+i*16+c];if(v<lo)lo=v;if(v>hi)hi=v}mm[(j*g+i)*2]=lo;mm[(j*g+i)*2+1]=hi}W.mm.push(mm);for(let l=1;l<=4;l++){const G=g>>1,m2=new Float32Array(G*G*2);for(let j=0;j<G;j++)for(let i=0;i<G;i++){let lo=1e9,hi=-1e9;for(const[b,c]of[[0,0],[0,1],[1,0],[1,1]]){const k=((j*2+b)*g+i*2+c)*2;lo=Math.min(lo,mm[k]);hi=Math.max(hi,mm[k+1])}m2[(j*G+i)*2]=lo;m2[(j*G+i)*2+1]=hi}W.mm.push(m2);mm=m2;g=G}}
  passo?.();await respira();
  // camadas do mundo
  const nl=camadas.length,T=Qd.tex,an=Qd.sombra>1?8:Qd.sombra?4:2;W.tex.alb=texArr(T,T,nl,gl.SRGB8_ALPHA8,{aniso:an});W.tex.nrm=texArr(Math.min(512,T),Math.min(512,T),nl,gl.RGBA8,{aniso:an>2?4:1});
  for(let i=0;i<nl;i++){compoe(W.tex.alb,i,T,T,{uTexA:[img['c'+i],true],uTexB:[img['n'+i],false]},'o=vec4(textureLod(uTexA,vec2(vUv.x,1.-vUv.y),log2(float(textureSize(uTexA,0).x)/'+T+'.)).rgb,faixaV(uTexB,2.,3.));');compoe(W.tex.nrm,i,Math.min(512,T),Math.min(512,T),{uTexB:[img['n'+i],false]},'o=vec4(faixaV(uTexB,0.,3.),faixaV(uTexB,1.,3.),0.,1.);');if(i%6===5){passo?.();await respira()}}
  mipArr(W.tex.alb);mipArr(W.tex.nrm);
  W.tex.chao1=texCompoe(1024,1024,gl.RGBA8,{uTexA:[img.chao,false]},'o=vec4(faixa(uTexA,0.,8.),faixa(uTexA,1.,8.),faixa(uTexA,2.,8.),faixa(uTexA,3.,8.));');W.tex.chao2=texCompoe(1024,1024,gl.RGBA8,{uTexA:[img.chao,false]},'o=vec4(faixa(uTexA,4.,8.),faixa(uTexA,5.,8.),faixa(uTexA,6.,8.),faixa(uTexA,7.,8.));');
  liga(6,W.tex.alt);W.tex.longe=texCompoe(1024,1024,gl.RGBA16F,{uTexA:[img.sombra,false]},`ivec2 q=ivec2(vUv*512.);vec2 f=fract(vUv*512.);float h=mix(mix(texelFetch(uAlt,q,0).r,texelFetch(uAlt,q+ivec2(1,0),0).r,f.x),mix(texelFetch(uAlt,q+ivec2(0,1),0).r,texelFetch(uAlt,q+ivec2(1,1),0).r,f.x),f.y);float s=faixa(uTexA,0.,3.)*255.*.12;o=vec4(s<.25?h-9.:h+s,faixa(uTexA,1.,3.),faixa(uTexA,2.,3.),h);`.replace('ivec2 q','/*A*/ivec2 q'),{mip:false});
  if(ilha.hist?.furos){montaFuros(ilha.hist.furos);montaLimite(await desz(ilha.hist.lim));W.tex.furo=texCompoe(2048,2048,gl.R8,{uTexA:[img.furo,false]},'o=vec4(texture(uTexA,vUv).r);',{mip:false})}
  W.tex.lm=texCompoe(predios.lm[0],predios.lm[1],gl.R8,{uTexA:[img.luz,false]},'o=vec4(texture(uTexA,vUv).r);',{mip:false});
  W.tex.ceu=texCompoe(Math.min(4096,T*4),Math.min(1024,T),gl.SRGB8_ALPHA8,{uTexA:[img.ceu,true]},'o=vec4(texture(uTexA,vUv).rgb,1.);');gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
  W.tex.ruido=texCompoe(256,256,gl.RGBA8,{uTexA:[img.ruido,false]},'o=texture(uTexA,vUv);',{rep:true});W.tex.agua=texCompoe(512,512,gl.RGBA8,{uTexA:[img.agua,false]},'o=texture(uTexA,vUv);',{rep:true,aniso:4});
  W.tex.folhas=texCompoe(2048,1024,gl.SRGB8_ALPHA8,{uTexA:[img.folhas_c,true],uTexB:[img.folhas_a,false]},'o=vec4(texture(uTexA,vUv).rgb,texture(uTexB,vUv).r);',{aniso:2});
  const OW=Qd.tex>=1024?4096:2048,OH=Math.round(objetos.h*OW/objetos.w);W.tex.objA=texCompoe(OW,OH,gl.SRGB8_ALPHA8,{uTexA:[img.obj_c,true],uTexB:[img.obj_r,false]},'o=vec4(texture(uTexA,vUv).rgb,faixa(uTexB,0.,2.));',{aniso:4});W.tex.objB=texCompoe(OW/2,OH/2,gl.RGBA8,{uTexA:[img.obj_n,false],uTexB:[img.obj_r,false]},'o=vec4(faixa(uTexA,0.,2.),faixa(uTexA,1.,2.),faixa(uTexB,1.,2.),1.);');
  if(img.obj2_c){const n=Qd.tex>=1024?4096:2048;W.tex.objA2=texCompoe(n,n,gl.SRGB8_ALPHA8,{uTexA:[img.obj2_c,true],uTexB:[img.obj2_r,false]},'o=vec4(texture(uTexA,vUv).rgb,faixa(uTexB,0.,2.));',{aniso:4});W.tex.objB2=texCompoe(n/2,n/2,gl.RGBA8,{uTexA:[img.obj2_n,false],uTexB:[img.obj2_r,false]},'o=vec4(faixa(uTexA,0.,2.),faixa(uTexA,1.,2.),faixa(uTexB,1.,2.),1.);')}
  passo?.();await respira();
  C.mundo[0]=ceu.giro;C.mundo[1]=ceu.T;for(let i=0;i<9;i++)for(let k=0;k<3;k++)C.sh[i*4+k]=ceu.sh[i][k];C.sol.set(ilha.sol);if(img.lamp)W.tex.lamp=texCompoe(1024,1024,gl.RGBA8,{uTexA:[img.lamp,false]},'o=texture(uTexA,vUv);',{mip:false});
  // relevo
  {const g=[],ix=[];for(let j=0;j<=16;j++)for(let i=0;i<=16;i++)g.push(i,j);for(let j=0;j<16;j++)for(let i=0;i<16;i++){const a=j*17+i;ix.push(a,a+17,a+1,a+1,a+17,a+18)}W.chaoI=new Inst(4,900);W.chaoV=vao({aPos:[new Float32Array(g),2],aI0:[W.chaoI.b,4,false,false,0,0,1]},new Uint16Array(ix))}
  // prédios
  const ib=buf(quadIdx(),gl.ELEMENT_ARRAY_BUFFER);W.pred=[];for(const t in predios.tipos){const q=predios.tipos[t],n=q.n*4,b=await desz(q.malha);const a=new Uint8Array(n*24),dv=new DataView(a.buffer),ps=new Int16Array(b,0,n*3),nr=new Int8Array(b,6*n,n*3),la=new Uint8Array(b,9*n,n),bi=new Uint8Array(b,10*n,n),uv=new Int16Array(b.slice(11*n,15*n)),lm=new Uint16Array(b.slice(15*n,19*n)),co=new Uint8Array(b,19*n,n*3);
    for(let i=0;i<n;i++){const o=i*24;for(let k=0;k<3;k++){dv.setInt16(o+k*2,ps[i*3+k],true);a[o+8+k]=nr[i*3+k];a[o+20+k]=co[i*3+k]}a[o+6]=la[i];a[o+7]=bi[i];dv.setInt16(o+12,uv[i*2],true);dv.setInt16(o+14,uv[i*2+1],true);dv.setUint16(o+16,lm[i*2],true);dv.setUint16(o+18,lm[i*2+1],true)}
    const vb=buf(a);const L=ilha.predios.filter(p=>p[0]===t);if(!L.length)continue;const raio=hip(q.cx[3]-q.cx[0],q.cx[4]-q.cx[1],q.cx[5]-q.cx[2])/2,cy=(q.cx[1]+q.cx[4])/2,at={aPos:[vb,3,false,false,24,0,0,gl.SHORT],aExt:[vb,2,false,false,24,6,0,gl.UNSIGNED_BYTE],aNor:[vb,3,true,false,24,8,0,gl.BYTE],aUv:[vb,2,false,false,24,12,0,gl.SHORT],aPes:[vb,2,false,false,24,16,0,gl.UNSIGNED_SHORT],aCor:[vb,3,false,false,24,20,0,gl.UNSIGNED_BYTE]};const mk=I=>vao({...at,aI0:[I.b,4,false,false,48,0,1],aI1:[I.b,4,false,false,48,16,1],aI2:[I.b,4,false,false,48,32,1]},ib);
    const p0=new Inst(12,L.length),p1=new Inst(12,L.length),ps_=new Inst(12,L.length);const dd=new Float32Array(L.length*12);L.forEach((p,i)=>dd.set([p[1],p[2],p[3],Math.cos(p[4]),p[5],p[6],p[7],Math.sin(p[4]),p[8],p[9],p[10],(p[1]*.37+p[3]*.61)%1],i*12));
    W.pred.push({at,ib,t,dist:q.dist||0,esc:1/q.ep,n0:q.faixas[0],n1:q.faixas[1],n2:q.faixas[2],raio,cy,L,dd,perto:p0,longe:p1,som:ps_,vp:mk(p0),vl:mk(p1),vs:mk(ps_)})}
  passo?.();await respira();
  // objetos (soltos + os de dentro dos prédios)
  const lista={};const poe=(t,x,y,z,r,e,amb)=>{if(!objetos.t[t])t=SUBST[t];if(!t||!objetos.t[t])return;(lista[t]??=[]).push([x,y,z,r,e,amb])};for(const o of ilha.objetos)poe(o[0],o[1],o[3-1],o[3],o[4],o[5],1);
  for(const p of ilha.predios){const c=Math.cos(p[4]),s=Math.sin(p[4]);for(const o of predios.tipos[p[0]].obj)poe(o[0],p[1]+o[1]*c+o[3]*s,p[2]+o[2],p[3]-o[1]*s+o[3]*c,p[4]+o[4],1,Math.min(1,(o[5]/255)**2*1.2))}
  W.listaObj=lista;const PD=['pedra1','pedra2','pedra3','pedra4','pedra5','tronco','toco'];W.pl={};for(const n in ilha.plantas){const u=new Uint16Array(await desz(ilha.plantas[n])),m=u.length/5,f=[];for(let i=0;i<m;i++)f.push([u[i*5]/50-512,u[i*5+1]/200-30,u[i*5+2]/50-512,u[i*5+3]/1e4,u[i*5+4]/1e4]);W.pl[n]=f;if(PD.includes(n))for(const q of f)(lista[n]??=[]).push([q[0],q[1],q[2],q[3],q[4],1])}
  W.obj=[];for(const t in lista)W.obj.push(await mkObj(objetos.t[t],lista[t],t));W.defObj=objetos.t;
  passo?.();await respira();
  // plantas
  W.pla=[];let li=0;const IMP=Object.keys(plantas).filter(n=>W.pl[n]&&plantas[n].alt>3||n.startsWith('cacto'));for(const n in plantas){const q=plantas[n];if(!W.pl[n])continue;const L=W.pl[n],m=L.length,dd=new Float32Array(m*8);L.forEach((p,i)=>dd.set([p[0],p[1],p[2],p[4],Math.cos(p[3]),Math.sin(p[3]),(p[0]*7.3+p[2]*3.1)%1+(((p[0]*7.3+p[2]*3.1)%1)<0?1:0),0],i*8));const e={n,esc:q.esc,alt:q.alt,raio:q.raio,L,dd,l:[],imp:IMP.includes(n)?li++:-1};
    for(const g of q.l){const b=await desz(g.b),v=g.nv;const pos=new Int16Array(b,0,v*3),uv=new Int16Array(b,6*v,v*2),ix=new Uint16Array(b,10*v,g.ni);let o=10*v+g.ni*2;const nr=new Int8Array(b,o,v*3);o+=v*3;const la=new Uint8Array(b,o,v),ao=new Uint8Array(b,o+v,v),ve=new Uint8Array(b,o+2*v,v);const x=new Uint8Array(v*4);for(let i=0;i<v;i++){x[i*4]=la[i];x[i*4+1]=ao[i];x[i*4+2]=ve[i]}const pd=new Int16Array(v*4);for(let i=0;i<v;i++)for(let k=0;k<3;k++)pd[i*4+k]=pos[i*3+k];const nd=new Int8Array(v*4);for(let i=0;i<v;i++)for(let k=0;k<3;k++)nd[i*4+k]=nr[i*3+k];
      const B=[buf(pd),buf(uv),buf(nd),buf(x),buf(ix,gl.ELEMENT_ARRAY_BUFFER)],mk=I=>vao({aPos:[B[0],3,true,false,8],aUv:[B[1],2],aNor:[B[2],3,true,false,4],aExt:[B[3],3,false,false,4],...(I?{aI0:[I.b,4,false,false,32,0,1],aI1:[I.b,4,false,false,32,16,1]}:{})},B[4]);const I=new Inst(8,m),S=new Inst(8,Math.min(m,400));e.l.push({ni:g.ni,I,v:mk(I),S,vs:mk(S),v0:mk(null)})}
    if(e.imp>=0){e.II=new Inst(8,m);const q0=buf(new Float32Array([-1,-1,1,-1,-1,1,1,1]));e.vi=vao({aPos:[q0,2],aI0:[e.II.b,4,false,false,32,0,1],aI1:[e.II.b,4,false,false,32,16,1]})}W.pla.push(e)}
  W.nImp=li;
  mkCapim();
  // água: mar + tanques
  {const q=[[0,0,2600,2600,0,0,0,0]];for(const t of ilha.tanques)q.push([t[0],t[1],t[2]+1.6,t[3]+1.6,t[4],1,t[5],0]);W.agI=new Inst(8,q.length);q.forEach((a,i)=>W.agI.d.set(a,i*8));W.agI.n=q.length;W.agI.envia();W.agV=vao({aPos:[new Float32Array([-1,-1,-1,1,1,-1,1,1]),2],aI0:[W.agI.b,4,false,false,32,0,1],aI1:[W.agI.b,4,false,false,32,16,1]})}
  progsMundo();passo?.()}
const SUBST={sacos:'cimento',sacosal:'cimento',feno:'',barrilferr:'barrilferr'};
export async function mkObj(q,L,t){const b=await desz(q.b),v=q.nv;const pos=new Int16Array(b,0,v*3),uv=new Uint16Array(b,6*v,v*2),ix=new Uint16Array(b,10*v,q.ni),nr=new Int8Array(b,10*v+q.ni*2,v*3);const pd=new Int16Array(v*4),nd=new Int8Array(v*4);for(let i=0;i<v;i++)for(let k=0;k<3;k++){pd[i*4+k]=pos[i*3+k];nd[i*4+k]=nr[i*3+k]}
  const B=[buf(pd),buf(uv),buf(nd),buf(ix,gl.ELEMENT_ARRAY_BUFFER)],m=Math.max(1,L.length),dd=new Float32Array(m*8);L.forEach((p,i)=>dd.set([p[0],p[1],p[2],p[4],Math.cos(p[3]),Math.sin(p[3]),p[5],.88+.24*Math.abs(Math.sin(p[0]*12.9+p[2]*78.2))],i*8));const mk=I=>vao({aPos:[B[0],3,true,false,8],aUv:[B[1],2,true],aNor:[B[2],3,true,false,4],aI0:[I.b,4,false,false,32,0,1],aI1:[I.b,4,false,false,32,16,1]},B[3]);
  const lod=q.l.map(f=>{const I=new Inst(8,m);return{f,I,v:mk(I)}}),S=new Inst(8,Math.min(m,300));return{B,t,a2:q.a2,esc:q.esc,cx:q.cx,L,dd,lod,S,vs:mk(S),raio:Math.hypot(...q.cx.map(Math.abs))*.6}}
export const refazCapim=()=>mkCapim();const TC=6;function mkCapim(){const mk=(n,lam,larg,seg,sem,hh)=>{let s=sem;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};const p=[],x=[],ix=[];for(let k=0;k<n;k++){const X=(r()-.5)*TC,Z=(r()-.5)*TC,rn=r();for(let b=0;b<lam;b++){const a=r()*TAU,dx=Math.cos(a),dz=Math.sin(a),o=.02+.17*r(),lx=X+Math.cos(a*3)*o,lz=Z+Math.sin(a*3)*o,h=hh*(.55+.9*r()*r()),w=larg*(.7+.6*r()),base=p.length/3,rb=(rn*.8+r()*.2);for(let i=0;i<seg;i++){const t=i/seg,ww=w*(1-t*.7);for(const q of[-1,1]){p.push(lx+dx*q*ww,t,lz+dz*q*ww);x.push(lx,lz,h,rb)}}p.push(lx,1,lz);x.push(lx,lz,h,rb);for(let i=0;i<seg-1;i++){const c=base+i*2;ix.push(c,c+1,c+2,c+2,c+1,c+3)}const c=base+(seg-1)*2;ix.push(c,c+1,c+2)}}
    const I=new Inst(4,420);return{ni:ix.length,I,v:vao({aPos:[new Float32Array(p),3],aExt:[new Float32Array(x),4],aI0:[I.b,4,false,false,0,0,1]},p.length/3>65535?new Uint32Array(ix):new Uint16Array(ix)),t32:p.length/3>65535}};
  const q=Qd.capim;if(!q){W.cap=null;return}W.cap=[{...mk(q>1?420:270,8,.0062,2,77,.27),r0:0,r1:q>1?20:15,al:.05},{...mk(q>1?150:95,6,.013,1,991,.30),r0:q>1?17:12.5,r1:q>1?58:40,al:.022}]}

// ---- impostores ----
export function assaImpostores(){const cel=Qd.tex>=1024?256:192,w=cel*5,h=cel*W.nImp;const mk=fi=>{const t=tex2d(w,h,fi,0,0,undefined,{mip:true});return t};W.tex.impA=mk(gl.RGBA8);W.tex.impB=mk(gl.RGBA8);const fb=gl.createFramebuffer(),dp=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,dp);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,W.tex.impA,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,W.tex.impB,0);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,dp);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);
  gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clearDepth(1);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND);ligaMundo();liga(9,W.tex.folhas);const u=usa(P.ia.pronto());const M=M4.novo(),V=M4.novo(),I=M4.novo(),O=M4.novo();
  for(const e of W.pla){if(e.imp<0)continue;const R=e.R=Math.max(e.alt*.56,e.esc*.52),cy=e.cyI=e.alt*.5;gl.uniform4f(u.uPl,e.esc,0,0,0);gl.bindVertexArray(e.l[0].v0);for(let k=0;k<5;k++){if(k<4){const a=k*PI/2;M4.olha(V,Math.sin(a)*60,cy,Math.cos(a)*60,0,cy,0)}else M4.olha(V,0,cy+60,0,0,cy,0,0,0,-1);M4.invRig(I,V);M4.orto(O,-R,R,-R,R,1,140);M4.mul(M,O,I);gl.viewport(k*cel,e.imp*cel,cel,cel);gl.uniformMatrix4fv(u.uM,false,M);gl.drawElements(gl.TRIANGLES,e.l[0].ni,gl.UNSIGNED_SHORT,0)}}
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.deleteFramebuffer(fb);gl.deleteRenderbuffer(dp);for(const t of[W.tex.impA,W.tex.impB]){gl.activeTexture(gl.TEXTURE0+20);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAX_LEVEL,4)}}

// ---- visibilidade ----
const PF=new Float32Array(24);export function planos(m,o=PF){for(let i=0;i<3;i++)for(let s=0;s<2;s++){const k=(i*2+s)*4,g=s?-1:1;let a=m[3]+g*m[i],b=m[7]+g*m[4+i],c=m[11]+g*m[8+i],d=m[15]+g*m[12+i];const l=1/hip(a,b,c);o[k]=a*l;o[k+1]=b*l;o[k+2]=c*l;o[k+3]=d*l}return o}
export function esfera(x,y,z,r,p=PF){for(let i=0;i<24;i+=4)if(p[i]*x+p[i+1]*y+p[i+2]*z+p[i+3]<-r)return false;return true}
function caixa(x0,y0,z0,x1,y1,z1,p=PF){for(let i=0;i<24;i+=4){const a=p[i],b=p[i+1],c=p[i+2];if(a*(a>0?x1:x0)+b*(b>0?y1:y0)+c*(c>0?z1:z0)+p[i+3]<0)return false}return true}
const RG=[100,200,400,800,1e5];
function chaoRec(x,z,s,l,cx,cy,cz,I){const g=1024/s,i=(x+512)/s,j=(z+512)/s,mm=W.mm[l],k=(j*g+i)*2,y0=mm[k],y1=mm[k+1];if(!caixa(x,y0-1,z,x+s,y1+1,z+s))return;if(s<=128&&atrasDoMorro(x+s/2-cx,z+s/2-cz,y1+1,s*.71))return;if(l>0){const dx=Math.max(x-cx,0,cx-x-s),dz=Math.max(z-cz,0,cz-z-s),dy=Math.max(y0-cy,0,cy-y1);if(dx*dx+dy*dy+dz*dz<RG[l-1]*RG[l-1]){const h=s/2;chaoRec(x,z,h,l-1,cx,cy,cz,I);chaoRec(x+h,z,h,l-1,cx,cy,cz,I);chaoRec(x,z+h,h,l-1,cx,cy,cz,I);chaoRec(x+h,z+h,h,l-1,cx,cy,cz,I);return}}
  if(I.n>=I.max)return;const o=I.n++*4;I.d[o]=x;I.d[o+1]=z;I.d[o+2]=s;I.d[o+3]=RG[l]}
const ult={x:1e9,y:0,z:0,yaw:0,pit:0,t:0};export const conta={tri:0,ch:0,oc:0};
// ---- o que está atrás de morro não é desenhado: linha do horizonte do terreno em volta da câmera ----
const HB=192,HK=26,HZ=new Float32Array(HB*HK),HR=new Float32Array(HK),hz={x:1e9,y:0,z:0,on:false};for(let k=0;k<HK;k++)HR[k]=9*Math.pow(1.175,k);
function horizonte(cx,cy,cz){hz.on=!Qd.semHoriz&&cy-altura(cx,cz)<45;if(!hz.on||(Math.abs(cx-hz.x)+Math.abs(cz-hz.z)+Math.abs(cy-hz.y)*2<.5))return;hz.x=cx;hz.y=cy;hz.z=cz;for(let a=0;a<HB;a++){const t=a/HB*TAU,s=Math.sin(t),c=Math.cos(t);let m=-9;for(let k=0;k<HK;k++){const R=HR[k],h=(altura(cx+c*R,cz+s*R)-1.6-cy)/R;if(h>m)m=h;HZ[a*HK+k]=m}}}
// topo: altura do ponto mais alto; r: raio. Na dúvida, desenha
export function atrasDoMorro(dx,dz,topo,r){if(!hz.on)return false;const d=Math.sqrt(dx*dx+dz*dz),p=d-r-6;if(p<HR[2])return false;let k=2;while(k<HK-1&&HR[k+1]<p)k++;const e=(topo-hz.y)/(topo>hz.y?p:d+r),a=Math.atan2(dz,dx)/TAU*HB,l=r/d/TAU*HB+1;for(let i=Math.floor(a-l);i<=a+l+1;i++)if(HZ[((i%HB)+HB)%HB*HK+k]<=e+.004)return false;conta.oc++;return true}
// com luneta o alcance do detalhe cresce junto com o zoom
let ZL=1;const zl=()=>Math.min(6,Math.max(1,C.zoom||1));
export function atualizaVisiveis(cx,cy,cz,yaw,pit,forca){ // refaz as listas só quando a câmera muda de verdade
  const zn=zl();if(!forca&&Math.abs(zn-ZL)<.05*ZL&&Math.abs(cx-ult.x)+Math.abs(cy-ult.y)+Math.abs(cz-ult.z)<.6&&Math.abs(yaw-ult.yaw)<.035&&Math.abs(pit-ult.pit)<.035)return;ult.x=cx;ult.y=cy;ult.z=cz;ult.yaw=yaw;ult.pit=pit;ZL=zn;conta.oc=0;horizonte(cx,cy,cz);
  const F=PF;const I=W.chaoI;I.n=0;chaoRec(-512,-512,512,4,cx,cy,cz,I);chaoRec(0,-512,512,4,cx,cy,cz,I);chaoRec(-512,0,512,4,cx,cy,cz,I);chaoRec(0,0,512,4,cx,cy,cz,I);I.envia();
  for(const q of W.pred){const a=q.perto,b=q.longe;a.n=b.n=0;const dd=q.dd,m=q.L.length,lim2=Qd.distPerto*ZL+q.raio,DX=q.dist?q.dist*Math.min(2.5,ZL)+(q.t[0]==='z'?0:q.raio):0;for(let i=0;i<m;i++){const o=i*12,x=dd[o],y=dd[o+1]+q.cy,z=dd[o+2];const dx=x-cx,dy=y-cy,dz=z-cz;if(DX&&dx*dx+dy*dy+dz*dz>DX*DX||!esfera(x,y,z,q.raio+2))continue;const d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(d>(q.raio*160+260)*ZL||atrasDoMorro(dx,dz,y+q.raio,q.raio))continue;const t=DX||d<lim2?a:b;t.d.set(dd.subarray(o,o+12),t.n++*12)}a.envia();b.envia()}
  for(const q of W.obj){const dd=q.dd,m=q.L.length,nl=q.lod.length;for(const l of q.lod)l.I.n=0;const D0=Math.max(12,q.raio*16)*(Qd.distObj/85)*ZL,D1=nl>2?D0*3:1e9,DM=Math.min(420,40+q.raio*150)*(Qd.distObj/85)*ZL;for(let i=0;i<m;i++){const o=i*8,x=dd[o],y=dd[o+1],z=dd[o+2],e=dd[o+3],r=q.raio*e*1.7;const dx=x-cx,dy=y-cy,dz=z-cz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);const dt=W.furo&&dd[o+6]<.62;if(d>(dt?26*ZL:DM*e)||!esfera(x,y+r*.4,z,r+1)||atrasDoMorro(dx,dz,y+r*1.5,r))continue;const t=q.lod[d<(dt?6.5*ZL:D0*e)?0:d<D1*e||nl<3?1:2].I;t.d.set(dd.subarray(o,o+8),t.n++*8)}for(const l of q.lod)l.I.envia()}
  for(const e of W.pla){const dd=e.dd,m=e.L.length,a=e.l[0].I,b=e.l[1].I,c=e.II;a.n=b.n=0;if(c)c.n=0;const pq=e.alt<3&&e.imp<0,D1=(pq?Qd.distArv*.6:Qd.distArv)*ZL,D2=(pq?Qd.distArv2*.55:Qd.distArv2)*ZL;for(let i=0;i<m;i++){const o=i*8,x=dd[o],y=dd[o+1],z=dd[o+2],s=dd[o+3],r=e.alt*s*.62;const dx=x-cx,dy=y-cy,dz=z-cz,d=Math.sqrt(dx*dx+dy*dy+dz*dz);if(pq&&d>D2+8)continue;if(!esfera(x,y+e.alt*s*.5,z,r+1.5)||atrasDoMorro(dx,dz,y+e.alt*s*1.1,r))continue;const sb=dd.subarray(o,o+8);if(d<D1+4)a.d.set(sb,a.n++*8);if(d>D1-4&&d<D2+8)b.d.set(sb,b.n++*8);if(c&&d>D2-8)c.d.set(sb,c.n++*8)}a.envia();b.envia();c?.envia()}
  if(W.cap){const alto=cy-altura(cx,cz);for(const g of W.cap){const I=g.I;I.n=0;if(alto<g.r1+6){const T=TC,n=Math.ceil(g.r1/T)+1,ix=Math.floor(cx/T),iz=Math.floor(cz/T);for(let b=-n;b<=n;b++)for(let a=-n;a<=n;a++){const x=(ix+a+.5)*T,z=(iz+b+.5)*T;if(Math.abs(x)>500||Math.abs(z)>500)continue;const d=hip(Math.max(0,Math.abs(x-cx)-T/2),Math.max(0,Math.abs(z-cz)-T/2)),df=hip(Math.abs(x-cx)+T/2,Math.abs(z-cz)+T/2);if(d>g.r1||df<g.r0-1)continue;const y=altura(x,z);if(y<.4||!esfera(x,y,z,5.6))continue;if(I.n<I.max){const o=I.n++*4;I.d[o]=x;I.d[o+1]=z;I.d[o+2]=((ix+a)*7+(iz+b)*13&3);I.d[o+3]=0}}}I.envia()}}}

// ---- desenho ----
export function ligaMundo(){liga(0,W.tex.alb,gl.TEXTURE_2D_ARRAY);liga(1,W.tex.nrm,gl.TEXTURE_2D_ARRAY);liga(3,W.tex.longe);liga(5,W.tex.ruido);liga(6,W.tex.alt);liga(7,W.tex.nor);liga(8,W.tex.lm);liga(11,W.tex.chao1);liga(12,W.tex.chao2);liga(15,W.tex.ceu);if(W.tex.furo)liga(16,W.tex.furo);if(LAMP)liga(17,W.tex.lamp);liga(4,W.tex.ceu)}
const des=(ni,n,t=gl.UNSIGNED_SHORT,o=0)=>{if(!n)return;gl.drawElementsInstanced(gl.TRIANGLES,ni,t,o,n);conta.tri+=ni/3*n;conta.ch++};
export function desenhaOpaco(a2c){let u;gl.enable(gl.CULL_FACE);
  u=usa(P.pred.pronto());for(const q of W.pred){if(!q.perto.n&&!q.longe.n)continue;gl.uniform4f(u.uPl,q.esc,W.D.predios.lm[0],W.D.predios.lm[1],0);if(q.perto.n){gl.bindVertexArray(q.vp);des((q.n0+q.n1)*6,q.perto.n)}if(q.longe.n){gl.bindVertexArray(q.vl);des((q.n1+q.n2)*6,q.longe.n,gl.UNSIGNED_SHORT,q.n0*12)}}
  desenhaObjs(W.obj);
  u=usa(P.chao.pronto());gl.bindVertexArray(W.chaoV);des(1536,W.chaoI.n);
  gl.disable(gl.CULL_FACE);
  if(W.cap){u=usa(P.cap.pronto());for(const g of W.cap){if(!g.I.n)continue;gl.uniform4f(u.uPl,g.r1,g.r0?g.r0-2:-9,g.al,0);gl.bindVertexArray(g.v);des(g.ni,g.I.n,g.t32?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT)}}
  if(Qd.msaa)gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE);liga(9,W.tex.folhas);u=usa(P.pla.pronto());for(const e of W.pla){const pq=e.alt<3&&e.imp<0,D1=(pq?Qd.distArv*.6:Qd.distArv)*ZL,D2=(pq?Qd.distArv2*.55:Qd.distArv2)*ZL;for(let k=0;k<2;k++){const l=e.l[k];if(!l.I.n)continue;gl.uniform4f(u.uPl,e.esc,D1,D2,k);gl.bindVertexArray(l.v);des(l.ni,l.I.n)}}
  gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);liga(9,W.tex.impA);liga(10,W.tex.impB);u=usa(P.imp.pronto());const hi=C.cam[1]>30;for(const e of W.pla){if(!e.II?.n)continue;gl.uniform4f(u.uPl,e.R,e.cyI,Qd.distArv2*ZL,0);gl.bindVertexArray(e.vi);for(let t=0;t<(hi?2:1);t++){gl.uniform4f(u.uP2,e.imp,W.nImp,0,t);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,e.II.n);conta.ch++;conta.tri+=2*e.II.n}}}
export const ligaObj=a2=>{liga(9,a2?W.tex.objA2:W.tex.objA);liga(10,a2?W.tex.objB2:W.tex.objB)};
export function desenhaObjs(L){const u=usa(P.obj.pronto());for(const f of[0,1]){let on=false;for(const q of L)if(+!!q.a2===f)for(const l of q.lod){if(!l.I.n)continue;if(!on){on=true;ligaObj(f)}gl.uniform4f(u.uPl,q.esc,0,0,0);gl.bindVertexArray(l.v);des(l.f[1],l.I.n,gl.UNSIGNED_SHORT,l.f[0]*2)}}}
const IVP=M4.novo();export function inv4(o,m){const a=m,b=new Float64Array(12);b[0]=a[0]*a[5]-a[1]*a[4];b[1]=a[0]*a[6]-a[2]*a[4];b[2]=a[0]*a[7]-a[3]*a[4];b[3]=a[1]*a[6]-a[2]*a[5];b[4]=a[1]*a[7]-a[3]*a[5];b[5]=a[2]*a[7]-a[3]*a[6];b[6]=a[8]*a[13]-a[9]*a[12];b[7]=a[8]*a[14]-a[10]*a[12];b[8]=a[8]*a[15]-a[11]*a[12];b[9]=a[9]*a[14]-a[10]*a[13];b[10]=a[9]*a[15]-a[11]*a[13];b[11]=a[10]*a[15]-a[11]*a[14];const d=1/(b[0]*b[11]-b[1]*b[10]+b[2]*b[9]+b[3]*b[8]-b[4]*b[7]+b[5]*b[6]);
  o[0]=(a[5]*b[11]-a[6]*b[10]+a[7]*b[9])*d;o[1]=(a[2]*b[10]-a[1]*b[11]-a[3]*b[9])*d;o[2]=(a[13]*b[5]-a[14]*b[4]+a[15]*b[3])*d;o[3]=(a[10]*b[4]-a[9]*b[5]-a[11]*b[3])*d;o[4]=(a[6]*b[8]-a[4]*b[11]-a[7]*b[7])*d;o[5]=(a[0]*b[11]-a[2]*b[8]+a[3]*b[7])*d;o[6]=(a[14]*b[2]-a[12]*b[5]-a[15]*b[1])*d;o[7]=(a[8]*b[5]-a[10]*b[2]+a[11]*b[1])*d;o[8]=(a[4]*b[10]-a[5]*b[8]+a[7]*b[6])*d;o[9]=(a[1]*b[8]-a[0]*b[10]-a[3]*b[6])*d;o[10]=(a[12]*b[4]-a[13]*b[2]+a[15]*b[0])*d;o[11]=(a[9]*b[2]-a[8]*b[4]-a[11]*b[0])*d;o[12]=(a[5]*b[7]-a[4]*b[9]-a[6]*b[6])*d;o[13]=(a[0]*b[9]-a[1]*b[7]+a[2]*b[6])*d;o[14]=(a[13]*b[1]-a[12]*b[3]-a[14]*b[0])*d;o[15]=(a[8]*b[3]-a[9]*b[1]+a[10]*b[0])*d;return o}
export function desenhaCeu(){const u=usa(P.ceu.pronto());inv4(IVP,C.vp);gl.uniformMatrix4fv(u.uM,false,IVP);gl.depthMask(false);gl.disable(gl.CULL_FACE);triTela();gl.depthMask(true);conta.ch++}
export function desenhaAgua(){const u=usa(P.agua.pronto());liga(9,W.tex.agua);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE);gl.depthMask(false);gl.bindVertexArray(W.agV);gl.uniform1f(u.uSoT,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,W.agI.n);conta.ch++;gl.depthMask(true);gl.disable(gl.BLEND);
  // os tanques são turvos: gravam profundidade, para o que está debaixo não aparecer nos efeitos de tela
  if(hip(C.cam[0]+66,C.cam[2]-333)<520){gl.colorMask(false,false,false,false);gl.uniform1f(u.uSoT,1);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,W.agI.n);conta.ch++;gl.colorMask(true,true,true,true)}}

// ---- mapa de sombra: a parte fixa é refeita em etapas, uma por quadro, e só troca quando fica pronta ----
const mkMapa=()=>({t:null,f:null,VP:M4.novo(),BM:M4.novo(),pf:new Float32Array(24),cx:1e9,cy:0,cz:0});const S={A:mkMapa(),M:mkMapa(),fD:null,tD:null,n:0,et:-1,sujo:true,V:M4.novo(),I:M4.novo(),O:M4.novo()};export const Som=S;const ETAPAS=6;
export function iniciaSombra(){const n=Qd.sombraTam;if(!Qd.sombra){S.tD=S.tD||mkProf(4);S.sujo=true;return}if(S.n===n){S.sujo=true;return}const velhos=[S.A.t,S.M.t,S.tD];S.n=n;const f=t=>{const b=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,b);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);return b};for(const m of[S.A,S.M]){if(m.f)gl.deleteFramebuffer(m.f);m.t=mkProf(n);m.f=f(m.t)}if(S.fD)gl.deleteFramebuffer(S.fD);S.tD=mkProf(n);S.fD=f(S.tD);for(const t of velhos)if(t)gl.deleteTexture(t);gl.bindFramebuffer(gl.FRAMEBUFFER,null);S.sujo=true;S.et=-1}
function mkProf(n){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+20);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,n,n);for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
const BI=new Float32Array([.5,0,0,0,0,.5,0,0,0,0,.5,0,.5,.5,.5,1]);
function mira(m,ax,py,az){const R=Qd.distSom,n=S.n,s=C.sol,V=S.V;m.cx=ax;m.cy=py;m.cz=az;M4.olha(V,0,0,0,-s[0],-s[1],-s[2]);const tx=2*R/n;let u=ax*V[0]+py*V[1]+az*V[2],v=ax*V[4]+py*V[5]+az*V[6];u=Math.round(u/tx)*tx;v=Math.round(v/tx)*tx;const w=ax*V[8]+py*V[9]+az*V[10];V[12]=V[0]*u+V[4]*v+V[8]*w+s[0]*90;V[13]=V[1]*u+V[5]*v+V[9]*w+s[1]*90;V[14]=V[2]*u+V[6]*v+V[10]*w+s[2]*90;M4.invRig(S.I,V);M4.orto(S.O,-R,R,-R,R,1,190);M4.mul(m.VP,S.O,S.I);M4.mul(m.BM,BI,m.VP);planos(m.VP,m.pf)}
const vpG=new Float32Array(16);
export function sombras(px,py,pz,yaw,prepara,dinamicos){const din=prepara?.()||false;if(!Qd.sombra){enviaCena();liga(2,S.tD);return}const R=Qd.distSom,n=S.n;const ax=px-Math.sin(yaw)*R*.42,az=pz-Math.cos(yaw)*R*.42;const d=hip(ax-S.A.cx,az-S.A.cz),dy=Math.abs(py-S.A.cy);
  vpG.set(C.vp);let mexeu=false;const abre=()=>{if(mexeu)return;mexeu=true;gl.viewport(0,0,n,n);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2.5);liga(2,null)};
  if(S.sujo||d>R*.75||dy>16){S.sujo=false;S.et=-1;abre();mira(S.M,ax,py,az);for(let k=0;k<ETAPAS;k++)etapa(S.M,k);troca()}
  else{if(S.et<0&&(d>R*.11||dy>3.5||S.pede)){S.pede=false;mira(S.M,ax,py,az);S.et=0}if(S.et>=0){abre();etapa(S.M,S.et++);if(S.et>=ETAPAS){S.et=-1;troca()}}}
  const A=S.A;C.somM.set(A.BM);C.somP[0]=1/n;C.somP[1]=R;C.somP[2]=.00055;C.somP[3]=.035+2*R/n*.9;let t=A.t;
  if(din){abre();gl.bindFramebuffer(gl.READ_FRAMEBUFFER,A.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,S.fD);gl.blitFramebuffer(0,0,n,n,0,0,n,n,gl.DEPTH_BUFFER_BIT,gl.NEAREST);gl.bindFramebuffer(gl.FRAMEBUFFER,S.fD);C.vp.set(A.VP);enviaCena();dinamicos?.();t=S.tD}
  if(mexeu)gl.disable(gl.POLYGON_OFFSET_FILL);C.vp.set(vpG);enviaCena();liga(2,t)}
const troca=()=>{const a=S.A;S.A=S.M;S.M=a};
function etapa(m,k){C.vp.set(m.VP);enviaCena();gl.bindFramebuffer(gl.FRAMEBUFFER,m.f);const F=m.pf;let u;
  if(k===0){gl.clear(gl.DEPTH_BUFFER_BIT);u=usa(P.sPred.pronto());for(const q of W.pred){if(q.dist)continue;const a=q.som;a.n=0;const N=q.L.length;for(let i=0;i<N;i++){const o=i*12;if(esfera(q.dd[o],q.dd[o+1]+q.cy,q.dd[o+2],q.raio,F))a.d.set(q.dd.subarray(o,o+12),a.n++*12)}if(!a.n)continue;a.envia();gl.uniform4f(u.uPl,q.esc,1,1,0);gl.bindVertexArray(q.vs);des((q.n0+q.n1)*6,a.n)}return}
  if(k===1){u=usa(P.sObj.pronto());for(const q of W.obj){const a=q.S,N=q.L.length;a.n=0;for(let i=0;i<N&&a.n<a.max;i++){const o=i*8,r=q.raio*q.dd[o+3]*1.7;if(q.dd[o+3]>0&&!(W.furo&&q.dd[o+6]<.62)&&esfera(q.dd[o],q.dd[o+1],q.dd[o+2],r,F))a.d.set(q.dd.subarray(o,o+8),a.n++*8)}if(!a.n)continue;a.envia();gl.uniform4f(u.uPl,q.esc,0,0,0);gl.bindVertexArray(q.vs);const f=q.lod[q.raio>1.2&&q.raio<3?0:Math.min(1,q.lod.length-1)].f;des(f[1],a.n,gl.UNSIGNED_SHORT,f[0]*2)}return}
  liga(9,W.tex.folhas);u=usa(P.sPla.pronto());const NP=ETAPAS-2;W.pla.forEach((e,j)=>{if(j%NP!==k-2)return;const l=e.l[e.n.startsWith('coq')?0:1],a=l.S,N=e.L.length;a.n=0;for(let i=0;i<N&&a.n<a.max;i++){const o=i*8,s=e.dd[o+3];if(esfera(e.dd[o],e.dd[o+1]+e.alt*s*.5,e.dd[o+2],e.alt*s*.6,F))a.d.set(e.dd.subarray(o,o+8),a.n++*8)}if(!a.n)return;a.envia();gl.uniform4f(u.uPl,e.esc,0,0,3);gl.bindVertexArray(l.vs);des(l.ni,a.n)})}
// algo fixo mudou (cerca quebrada): refaz listas e, aos poucos, a sombra
export const mudouMundo=()=>{ult.x=1e9;S.pede=true};
export const progMundo=()=>P;export const refazProgs=progsMundo;
