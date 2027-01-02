// Trechos de shader compartilhados e o bloco de dados da cena.
import {gl,lib,EXT,LAMP} from './nucleo.js';
export const CENA=new Float32Array(4*4*4+4*(10+3+3+9+2));const N=new Map();let o=64;
for(const[k,n]of[['cam',1],['sol',1],['solCor',1],['nev',1],['nevSol',1],['gas',1],['gasC',1],['vento',1],['somP',1],['tela',1],['luzP',3],['luzC',3],['sh',9],['mundo',2]]){N.set(k,CENA.subarray(o,o+4*n));o+=4*n}
export const C=Object.fromEntries(N);C.vp=CENA.subarray(0,16);C.vista=CENA.subarray(16,32);C.camM=CENA.subarray(32,48);C.somM=CENA.subarray(48,64);
C.mundo[5]=C.mundo[6]=C.mundo[7]=1;let ubo;export function iniciaCena(){ubo=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferData(gl.UNIFORM_BUFFER,CENA.byteLength,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,ubo)}
export function enviaCena(){gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,CENA)}
lib('cena',`layout(std140) uniform Cena{mat4 uVP,uVista,uCamM,uSomM;vec4 uCam,uSol,uSolCor,uNev,uNevSol,uGas,uGasC,uVento,uSomP,uTela;vec4 uLuzP[3],uLuzC[3],uSH[9],uMundo[2];};
#define uT uCam.w
const float PI=3.14159265;
uniform sampler2D uRuido;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
`);
lib('altura',`uniform sampler2D uAlt;
float altT(ivec2 p){return texelFetch(uAlt,clamp(p,ivec2(0),ivec2(512)),0).r;}
float altura(vec2 xz){vec2 g=(xz+512.)*.5;ivec2 i=ivec2(floor(g));vec2 f=g-vec2(i);float b=altT(i+ivec2(1,0)),c=altT(i+ivec2(0,1));if(f.x+f.y<=1.){float a=altT(i);return a+(b-a)*f.x+(c-a)*f.y;}float e=altT(i+ivec2(1,1));return e+(c-e)*(1.-f.x)+(b-e)*(1.-f.y);}
`);
lib('ceu',`uniform sampler2D uCeu;
vec3 ceu(vec3 d,float lod){float e=asin(clamp(d.y,-1.,1.))/PI*180.;vec2 uv=vec2(atan(d.z,d.x)/(2.*PI)+uMundo[0].x,(90.-max(e,-1.5))/92.);vec3 c=textureLod(uCeu,uv,lod).rgb*uMundo[0].y*uMundo[1].yzw;vec3 ch=vec3(.16,.145,.10);return mix(ch*(uSH[0].rgb*.6+.25),c,smoothstep(-.12-lod*.03,.02+lod*.03,d.y));}
`);
// névoa do ar + gás: calculados ao longo do raio, sem malha
lib('nevoa',`
float fora(vec3 a,vec3 b,out float te,out float ym){vec2 d=b.xz-a.xz,m=a.xz-uGas.xy;float L=length(b-a),A=dot(d,d),B=dot(m,d),K=dot(m,m)-uGas.z*uGas.z,q=B*B-A*K,dn=0.;te=0.;if(A<1e-5)dn=K<0.?1.:0.;else if(q>0.){float s=sqrt(q),t0=clamp((-B-s)/A,0.,1.),t1=clamp((-B+s)/A,0.,1.);dn=t1-t0;te=K<0.?t1:0.;}ym=K<0.?mix(a.y,b.y,min(1.,te+.12)):mix(a.y,b.y,min(.5,40./max(L,1.)));return (1.-dn)*L;}
vec3 nevoa(vec3 c,vec3 wp){vec3 r=wp-uCam.xyz;float L=length(r);vec3 v=r/max(L,1e-3);float hm=max(0.,mix(uCam.y,wp.y,.5));float f=1.-exp(-L*uNev.w*exp(-hm/uNevSol.w));float s=pow(max(dot(v,uSol.xyz),0.),6.);c=mix(c,mix(uNev.rgb,uNevSol.rgb,s*.75),f);
 if(uGas.w>0.){float te,ym;float g=fora(uCam.xyz,wp,te,ym);if(g>.3){vec3 e=uCam.xyz+r*te;float an=atan(e.z-uGas.y,e.x-uGas.x)/(2.*PI),N=uMundo[1].x,ye=clamp(mix(e.y,ym,.35),-2.,90.),h=ye*.0105,n,m;
#if LEVE
  n=textureLod(uRuido,vec2(an*N,h*.9-uT*.007),0.).b;m=n;
#else
  vec2 q=vec2(textureLod(uRuido,vec2(an*N*2.+uT*.004,h*2.-uT*.022),0.).b,textureLod(uRuido,vec2(an*N-uT*.0025,h-uT*.011),0.).r)-.5;vec2 u=vec2(an*N,h*.9-uT*.007)+q*.16;n=textureLod(uRuido,u,0.).b*.62+textureLod(uRuido,u*3.+q*.1,0.).r*.38;m=textureLod(uRuido,u+vec2(.012,.03),0.).b*.62+n*.38;
#endif
  n=smoothstep(.20,.82,n);float tp=uGasC.w*(.34+1.05*n);if(v.y>.0005)g=min(g,max(0.,tp-e.y)/v.y);else if(e.y>tp)g=min(g,max(0.,tp-wp.y)/max(-v.y,.0005));
  float k=1.-exp(-max(0.,g-.6)*uGas.w*(.40+1.2*n));float borda=exp(-abs(g-4.)*.09)*step(.001,te)*smoothstep(0.,12.,tp-e.y);if(uCam.y>uGasC.w*.9)k*=1.-smoothstep(420.,1000.,L);float luz=clamp(.5+(n-smoothstep(.20,.82,m))*2.6,0.,1.);vec3 gc=uGasC.rgb*(.55+.42*luz+.26*n+.40*s);c=mix(c,gc,k);c+=uGasC.rgb*borda*.07*n;}}
 return c;}
`);
lib('luz',`#ifndef FORA_N
#define FORA_N 0
#endif
#inclui ceu
uniform sampler2DShadow uSombra;uniform sampler2D uLonge;${LAMP?`uniform sampler2D uLamp;
// luz dos postes, assada vista de cima: cor e força em cada metro, some com a altura
vec3 lampada(vec3 wp,vec3 n,float chao){vec4 t=textureLod(uLamp,(wp.xz+n.xz*.6+512.)/1024.,0.);return t.rgb*t.rgb*9.*(.42+.58*max(n.y,0.))*(1.-.86*smoothstep(4.5,10.,wp.y-chao));}`:''}
vec3 sh(vec3 n){return max(vec3(0.),.282095*uSH[0].rgb+.488603*(n.y*uSH[1].rgb+n.z*uSH[2].rgb+n.x*uSH[3].rgb)+1.092548*(n.x*n.y*uSH[4].rgb+n.y*n.z*uSH[5].rgb+n.x*n.z*uSH[7].rgb)+.315392*(3.*n.z*n.z-1.)*uSH[6].rgb+.546274*(n.x*n.x-n.y*n.y)*uSH[8].rgb);}
vec4 longe(vec3 wp){return textureLod(uLonge,(wp.xz+512.)/1024.,0.);} // altura da sombra, oclusão, copa, chão
float solLonge(vec3 wp,vec4 l){float s=smoothstep(-.55,.35,wp.y-l.r);return s*(1.-l.b*(1.-smoothstep(2.5,7.,wp.y-l.a)));}
float solAqui(vec3 wp,vec3 n,vec4 l,float interno){
#if FORA_N
 vec3 fo=wp+n*1.35;float lg=solLonge(fo,longe(fo))*(1.-interno);
#else
 float lg=solLonge(wp,l)*(1.-interno);
#endif
#if SOMBRA
 vec3 c=(uSomM*vec4(wp+n*uSomP.w,1.)).xyz;vec2 d=abs(c.xy-.5)*2.;float b=max(d.x,d.y);if(b<.985&&c.z<1.){float e=uSomP.x,s;c.z-=uSomP.z;
#if SOMBRA>1
 float a=ign(gl_FragCoord.xy)*6.283;vec2 r=vec2(cos(a),sin(a))*e*1.25,q=vec2(-r.y,r.x);s=(texture(uSombra,vec3(c.xy+r,c.z))+texture(uSombra,vec3(c.xy-r,c.z))+texture(uSombra,vec3(c.xy+q*.7,c.z))+texture(uSombra,vec3(c.xy-q*.7,c.z)))*.25;
#else
 s=texture(uSombra,c);
#endif
 lg=mix(s,lg,smoothstep(.80,.97,b));}
#endif
 return lg;}
float INT=0.; // 0 rua, 1 dentro de construção
float claro(float m){INT=1.-smoothstep(.10,.55,m);return .16+.84*pow(max(m,0.),.42);}
vec3 acende(vec3 alb,float ru,float me,vec3 n,vec3 v,vec3 wp,float ao,float sol){vec3 L=uSol.xyz;float nl=max(dot(n,L),0.),nv=max(dot(n,v),.02);vec3 f0=mix(vec3(.04),alb,me),dif=alb*(1.-me);vec3 am=mix(sh(n),vec3(.80,.74,.65)*(.88+.16*n.y+.05*n.x),INT);vec3 c=dif*am*ao;${LAMP?'c+=(dif+f0*.25)*lampada(wp,n,longe(wp).a)*(1.-INT);':''}
 if(nl*sol>.001){vec3 h=normalize(L+v);float nh=max(dot(n,h),0.),vh=max(dot(v,h),0.),a=max(ru*ru,.012),a2=a*a,d=nh*nh*(a2-1.)+1.;float D=a2/(d*d),k=(ru+1.)*(ru+1.)*.125,G=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));vec3 F=f0+(1.-f0)*pow(1.-vh,5.);c+=(dif+min(D*G,40.)*F)*uSolCor.rgb*(nl*sol);}
#ifndef SEM_REFLEXO
 vec3 r=reflect(-v,n);vec3 F=f0+(max(vec3(1.-ru),f0)-f0)*pow(1.-nv,5.);c+=mix(ceu(r,2.+ru*6.)*ao*ao,am*ao*(.55+.45*r.y),INT)*F*(1.-.55*ru);
#endif
 for(int i=0;i<3;i++){float R=uLuzP[i].w;if(R<=0.)continue;vec3 q=uLuzP[i].xyz-wp;float d2=dot(q,q);if(d2>R*R)continue;float at=1.-d2/(R*R);c+=(dif+f0*.4)*uLuzC[i].rgb*(at*at/(1.+d2*.35))*(.25+.75*max(dot(n,normalize(q)),0.));}
 return c;}
vec3 perturba(vec3 n,vec3 p,vec2 uv,vec2 m,float k){vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);vec3 q=cross(b,n),w=cross(n,a);vec3 T=q*s.x+w*t.x,B=q*s.y+w*t.y;float i=inversesqrt(max(max(dot(T,T),dot(B,B)),1e-20));m=(m*2.-1.)*k;return normalize(n+(T*m.x+B*m.y)*i);}
#inclui nevoa
`);
