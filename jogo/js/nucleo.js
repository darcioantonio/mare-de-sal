// Núcleo: contexto WebGL2, matemática, texturas, programas e carregamento.
export const tela=document.getElementById('tela');
export const gl=tela.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
export const EXT=gl?{af:gl.getExtension('EXT_texture_filter_anisotropic'),cbf:gl.getExtension('EXT_color_buffer_float'),cbh:gl.getExtension('EXT_color_buffer_half_float'),par:gl.getExtension('KHR_parallel_shader_compile'),tempo:gl.getExtension('EXT_disjoint_timer_query_webgl2'),fl:gl.getExtension('OES_texture_float_linear')}:{};
export const toque=matchMedia('(pointer:coarse)').matches,menosMov=matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- matemática (vetores em arrays, matrizes por coluna) ----
export const PI=Math.PI,TAU=PI*2;
export const lim=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,suave=(a,b,v)=>{const t=lim((v-a)/(b-a),0,1);return t*t*(3-2*t)};
export const amort=(a,b,k,dt)=>b+(a-b)*Math.exp(-k*dt); // aproximação exponencial, igual em qualquer taxa de quadros
// no .exe a página conversa com a janela do Windows (ver pc/mare.cpp)
export const noPC=window.chrome?.webview||null,avisaPC=m=>{try{noPC?.postMessage(m)}catch(e){}};
// distância rápida: Math.hypot é bem mais lento e gera lixo na memória
export const hip=(a,b,c=0,d=0)=>Math.sqrt(a*a+b*b+c*c+d*d);
export const angDif=(a,b)=>{let d=(b-a)%TAU;if(d>PI)d-=TAU;else if(d<-PI)d+=TAU;return d};
export const sorte=(a=1,b=0)=>b+Math.random()*(a-b),escolhe=a=>a[Math.random()*a.length|0];
// modo história: outra carga de mapa, escolhida no menu e lida quando a página recomeça
const modoS=()=>{try{return sessionStorage.getItem('modo')}catch(e){return null}};export const HIST=modoS()==='historia'||/[?&]historia\b/.test(location.search);// missão aberta no modo história: cada uma tem o mapa dela, então trocar recarrega o jogo
const misS=()=>{const u=/[?&]missao=([1-4])/.exec(location.search);if(u)return +u[1];try{return Math.min(4,Math.max(1,+sessionStorage.getItem('missao')||1))}catch(e){return 1}};export const MIS=HIST?misS():1;export const PRE=['','morro','mata','centro','porto'][MIS],LAMP=HIST&&MIS>=3;
export const vaiMissao=(n,ini)=>{try{sessionStorage.setItem('missao',n);sessionStorage.setItem('modo','historia');if(ini)sessionStorage.setItem('ja',JSON.stringify(ini))}catch(e){}location.reload()};
export const jaComeca=()=>{try{const v=sessionStorage.getItem('ja');sessionStorage.removeItem('ja');return v?JSON.parse(v):null}catch(e){return null}};
export const trocaModo=m=>{try{if(m)sessionStorage.setItem('modo',m);else sessionStorage.removeItem('modo')}catch(e){}location.reload()};
export const guarda=(k,v)=>{try{localStorage.setItem('maredesal2.'+k,JSON.stringify(v))}catch(e){}},le=(k,d)=>{try{const v=localStorage.getItem('maredesal2.'+k);return v==null?d:JSON.parse(v)}catch(e){return d}};
export const M4={
  novo:()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),
  persp(o,fy,asp,n,f){const t=1/Math.tan(fy/2);o.fill(0);o[0]=t/asp;o[5]=t;o[10]=(f+n)/(n-f);o[11]=-1;o[14]=2*f*n/(n-f);return o},
  orto(o,l,r,b,t,n,f){o.fill(0);o[0]=2/(r-l);o[5]=2/(t-b);o[10]=-2/(f-n);o[12]=-(r+l)/(r-l);o[13]=-(t+b)/(t-b);o[14]=-(f+n)/(f-n);o[15]=1;return o},
  mul(o,a,b){for(let c=0;c<4;c++){const x=b[c*4],y=b[c*4+1],z=b[c*4+2],w=b[c*4+3];for(let r=0;r<4;r++)T16[c*4+r]=a[r]*x+a[4+r]*y+a[8+r]*z+a[12+r]*w}o.set(T16);return o},
  // câmera: posição, guinada, inclinação e rolagem -> matriz do mundo
  camera(o,x,y,z,yaw,pit,rol=0){const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit),cr=Math.cos(rol),sr=Math.sin(rol);
    // eixos: direita, cima, trás
    const rx=cy,ry=0,rz=-sy,ux=sy*sp,uy=cp,uz=cy*sp,bx=sy*cp,by=-sp,bz=cy*cp;
    o[0]=rx*cr+ux*sr;o[1]=ry*cr+uy*sr;o[2]=rz*cr+uz*sr;o[3]=0;o[4]=ux*cr-rx*sr;o[5]=uy*cr-ry*sr;o[6]=uz*cr-rz*sr;o[7]=0;o[8]=bx;o[9]=by;o[10]=bz;o[11]=0;o[12]=x;o[13]=y;o[14]=z;o[15]=1;return o},
  invRig(o,m){ // inversa de matriz rígida
    const a=m[0],b=m[1],c=m[2],d=m[4],e=m[5],f=m[6],g=m[8],h=m[9],i=m[10],x=m[12],y=m[13],z=m[14];o[0]=a;o[1]=d;o[2]=g;o[3]=0;o[4]=b;o[5]=e;o[6]=h;o[7]=0;o[8]=c;o[9]=f;o[10]=i;o[11]=0;o[12]=-(a*x+b*y+c*z);o[13]=-(d*x+e*y+f*z);o[14]=-(g*x+h*y+i*z);o[15]=1;return o},
  olha(o,ex,ey,ez,ax,ay,az,ux=0,uy=1,uz=0){let bx=ex-ax,by=ey-ay,bz=ez-az,l=hip(bx,by,bz)||1;bx/=l;by/=l;bz/=l;let rx=uy*bz-uz*by,ry=uz*bx-ux*bz,rz=ux*by-uy*bx;l=hip(rx,ry,rz)||1;rx/=l;ry/=l;rz/=l;const vx=by*rz-bz*ry,vy=bz*rx-bx*rz,vz=bx*ry-by*rx;o[0]=rx;o[1]=ry;o[2]=rz;o[3]=0;o[4]=vx;o[5]=vy;o[6]=vz;o[7]=0;o[8]=bx;o[9]=by;o[10]=bz;o[11]=0;o[12]=ex;o[13]=ey;o[14]=ez;o[15]=1;return o}
};
const T16=new Float32Array(16);
// quaternions [x,y,z,w]
export const Q={
  mul(o,a,b){const ax=a[0],ay=a[1],az=a[2],aw=a[3],bx=b[0],by=b[1],bz=b[2],bw=b[3];o[0]=ax*bw+aw*bx+ay*bz-az*by;o[1]=ay*bw+aw*by+az*bx-ax*bz;o[2]=az*bw+aw*bz+ax*by-ay*bx;o[3]=aw*bw-ax*bx-ay*by-az*bz;return o},
  eixo(o,x,y,z,a){const s=Math.sin(a/2);o[0]=x*s;o[1]=y*s;o[2]=z*s;o[3]=Math.cos(a/2);return o},
  gira(o,q,v){const x=q[0],y=q[1],z=q[2],w=q[3],vx=v[0],vy=v[1],vz=v[2];const tx=2*(y*vz-z*vy),ty=2*(z*vx-x*vz),tz=2*(x*vy-y*vx);o[0]=vx+w*tx+y*tz-z*ty;o[1]=vy+w*ty+z*tx-x*tz;o[2]=vz+w*tz+x*ty-y*tx;return o},
  conj(o,q){o[0]=-q[0];o[1]=-q[1];o[2]=-q[2];o[3]=q[3];return o},
  nlerp(o,a,b,t){let d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=d<0?-1:1,x=a[0]+(b[0]*s-a[0])*t,y=a[1]+(b[1]*s-a[1])*t,z=a[2]+(b[2]*s-a[2])*t,w=a[3]+(b[3]*s-a[3])*t;const l=1/hip(x,y,z,w);o[0]=x*l;o[1]=y*l;o[2]=z*l;o[3]=w*l;return o},
  deVetores(o,ax,ay,az,bx,by,bz){ // menor giro de a para b (unitários)
    const d=ax*bx+ay*by+az*bz;if(d<-.9999){o[0]=0;o[1]=az;o[2]=-ay;o[3]=0;const l=hip(o[1],o[2]);if(l<1e-4){o[0]=0;o[1]=1;o[2]=0}else{o[1]/=l;o[2]/=l}return o}
    const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx,w=1+d,l=1/hip(x,y,z,w);o[0]=x*l;o[1]=y*l;o[2]=z*l;o[3]=w*l;return o},
  deBase(o,rx,ry,rz,ux,uy,uz,bx,by,bz){const t=rx+uy+bz;if(t>0){const s=Math.sqrt(t+1)*2;o[3]=.25*s;o[0]=(uz-by)/s;o[1]=(bx-rz)/s;o[2]=(ry-ux)/s}else if(rx>uy&&rx>bz){const s=Math.sqrt(1+rx-uy-bz)*2;o[3]=(uz-by)/s;o[0]=.25*s;o[1]=(ux+ry)/s;o[2]=(bx+rz)/s}else if(uy>bz){const s=Math.sqrt(1+uy-rx-bz)*2;o[3]=(bx-rz)/s;o[0]=(ux+ry)/s;o[1]=.25*s;o[2]=(by+uz)/s}else{const s=Math.sqrt(1+bz-rx-uy)*2;o[3]=(ry-ux)/s;o[0]=(bx+rz)/s;o[1]=(by+uz)/s;o[2]=.25*s}return o},
  novo:()=>[0,0,0,1]
};

// ---- programas ----
const LIB={};export const lib=(n,s)=>LIB[n]=s;
export const progs=[];export const DEFS={LEVE:0};
export function programa(vs,fs,def={},nome=''){
  const d='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;\n'+Object.entries({...DEFS,...def}).filter(([,v])=>v!==false).map(([k,v])=>`#define ${k} ${v===true?1:v}\n`).join('');
  const inc=s=>s.replace(/#inclui (\w+)/g,(_,n)=>{if(!LIB[n])throw Error('trecho '+n);return inc(LIB[n])});
  const p=gl.createProgram(),mk=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,d+inc(s));gl.compileShader(h);gl.attachShader(p,h);return h};
  const a=mk(gl.VERTEX_SHADER,vs),b=mk(gl.FRAGMENT_SHADER,fs);for(const[i,n]of ATR.entries())gl.bindAttribLocation(p,i,n);gl.linkProgram(p);
  const o={p,nome,u:null,pronto(){if(o.u)return o;if(!gl.getProgramParameter(p,gl.LINK_STATUS)){const e=gl.getShaderInfoLog(a)||gl.getShaderInfoLog(b)||gl.getProgramInfoLog(p);console.error('shader',nome,e);throw Error('shader '+nome+': '+e)}
    o.u={};const n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);gl.useProgram(p);progAtual=o;for(let i=0;i<n;i++){const f=gl.getActiveUniform(p,i),nm=f.name.replace('[0]','');const l=gl.getUniformLocation(p,f.name);if(!l)continue;o.u[nm]=l;if(nm in UNID)gl.uniform1i(l,UNID[nm])}
    const bl=gl.getUniformBlockIndex(p,'Cena');if(bl!==gl.INVALID_INDEX)gl.uniformBlockBinding(p,bl,0);return o}};progs.push(o);return o}
// posições fixas de atributos e unidades de textura fixas
export const ATR=['aPos','aNor','aUv','aCor','aExt','aPes','aI0','aI1','aI2','aI3'];
export const UNID={uAlb:0,uNrm:1,uSombra:2,uLonge:3,uEnv:4,uRuido:5,uAlt:6,uNorT:7,uLm:8,uTexA:9,uTexB:10,uChao1:11,uChao2:12,uTexC:13,uVel:13,uOssos:14,uCeu:15,uFuro:16,uLamp:17};
let progAtual=null;export const usa=p=>{if(progAtual!==p){gl.useProgram(p.p);progAtual=p}return p.u};export const esquecePrograma=()=>progAtual=null;
export const liga=(un,tex,alvo=gl.TEXTURE_2D)=>{gl.activeTexture(gl.TEXTURE0+un);gl.bindTexture(alvo,tex)};

// ---- geometria ----
// atrs: {nome:[TypedArray|buffer, tamanho, normalizado, inteiro, passo, deslocamento, divisor]}
export function vao(atrs,idx){const v=gl.createVertexArray();gl.bindVertexArray(v);for(const n in atrs)atr(n,...atrs[n]);if(idx){const b=idx instanceof WebGLBuffer?idx:buf(idx,gl.ELEMENT_ARRAY_BUFFER);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);v.ib=b}gl.bindVertexArray(null);return v}
export function buf(d,alvo=gl.ARRAY_BUFFER,uso=gl.STATIC_DRAW){const b=gl.createBuffer();gl.bindBuffer(alvo,b);gl.bufferData(alvo,d,uso);b.tipo=typeof d==='number'?gl.FLOAT:tipoDe(d);return b}
const tipoDe=a=>a instanceof Float32Array?gl.FLOAT:a instanceof Int16Array?gl.SHORT:a instanceof Uint16Array?gl.UNSIGNED_SHORT:a instanceof Int8Array?gl.BYTE:a instanceof Uint8Array?gl.UNSIGNED_BYTE:gl.UNSIGNED_INT;
export function atr(nome,d,tam,norm=false,int=false,passo=0,des=0,div=0,tipo=0){const i=ATR.indexOf(nome),b=d instanceof WebGLBuffer?d:buf(d);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.enableVertexAttribArray(i);const t=tipo||b.tipo;if(int)gl.vertexAttribIPointer(i,tam,t,passo,des);else gl.vertexAttribPointer(i,tam,t,norm,passo,des);if(div)gl.vertexAttribDivisor(i,div)}
// buffer de instâncias que cresce sozinho
export class Inst{constructor(f,max){this.f=f;this.d=new Float32Array(f*max);this.b=gl.createBuffer();this.b.tipo=gl.FLOAT;gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferData(gl.ARRAY_BUFFER,this.d.byteLength,gl.DYNAMIC_DRAW);this.n=0;this.max=max}
  envia(){if(!this.n)return;gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferSubData(gl.ARRAY_BUFFER,0,this.d,0,this.n*this.f)}}

// ---- texturas ----
export function tex2d(w,h,fi,fmt,tipo,dado,o={}){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+20);gl.bindTexture(gl.TEXTURE_2D,t);const nv=o.mip?Math.floor(Math.log2(Math.max(w,h)))+1:1;if(dado===undefined||o.st){gl.texStorage2D(gl.TEXTURE_2D,nv,fi,w,h);if(dado)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,fmt,tipo,dado)}else gl.texImage2D(gl.TEXTURE_2D,0,fi,w,h,0,fmt,tipo,dado);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,o.mip?gl.LINEAR_MIPMAP_LINEAR:o.perto?gl.NEAREST:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,o.perto?gl.NEAREST:gl.LINEAR);const r=o.rep?gl.REPEAT:gl.CLAMP_TO_EDGE;gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,r);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,o.repT===false?gl.CLAMP_TO_EDGE:r);if(o.aniso&&EXT.af)gl.texParameterf(gl.TEXTURE_2D,EXT.af.TEXTURE_MAX_ANISOTROPY_EXT,o.aniso);if(o.mip&&dado)gl.generateMipmap(gl.TEXTURE_2D);return t}
const VAZIO=gl?gl.createVertexArray():null;export const triTela=()=>{gl.bindVertexArray(VAZIO);gl.drawArrays(gl.TRIANGLES,0,3)};
export const VS_TELA='out vec2 vUv;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
let fbComp=null,pComp={};
function subImg(img,srgb){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+21);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);gl.texImage2D(gl.TEXTURE_2D,0,srgb?gl.SRGB8_ALPHA8:gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,img);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
// monta canais na placa de vídeo: imgs = {a:[imagem,srgb],b:[...]}; corpo escreve em "o"
export function compoe(alvo,camada,w,h,imgs,corpo){
  const k=corpo;const p=pComp[k]??=programa(VS_TELA,`in vec2 vUv;out vec4 o;uniform sampler2D uTexA,uTexB,uTexC,uAlt;
  float faixa(sampler2D s,float i,float n){vec2 px=vec2(textureSize(s,0));vec2 u=vec2(vUv.x,(i+clamp(vUv.y,.5*n/px.y,1.-.5*n/px.y))/n);return texture(s,u).r;}float faixaV(sampler2D s,float i,float n){vec2 px=vec2(textureSize(s,0));return texture(s,vec2(vUv.x,(i+clamp(1.-vUv.y,.5*n/px.y,1.-.5*n/px.y))/n)).r;}void main(){${corpo}}`,{},'compoe').pronto();
  fbComp??=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,fbComp);if(camada==null)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,alvo,0);else gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,alvo,0,camada);
  usa(pComp[k]);const ts=[];for(const[n,[img,s]]of Object.entries(imgs)){const t=subImg(img,s);ts.push(t);liga(UNID[n],t)}gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE);gl.viewport(0,0,w,h);triTela();ts.forEach(t=>gl.deleteTexture(t));gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
export function texCompoe(w,h,fi,imgs,corpo,o={}){const t=tex2d(w,h,fi,0,0,undefined,{mip:true,...o});compoe(t,null,w,h,imgs,corpo);gl.activeTexture(gl.TEXTURE0+20);gl.bindTexture(gl.TEXTURE_2D,t);gl.generateMipmap(gl.TEXTURE_2D);return t}
export function texArr(w,h,n,fi,o={}){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+20);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.floor(Math.log2(w))+1,fi,w,h,n);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_WRAP_T,gl.REPEAT);if(o.aniso&&EXT.af)gl.texParameterf(gl.TEXTURE_2D_ARRAY,EXT.af.TEXTURE_MAX_ANISOTROPY_EXT,o.aniso);return t}
export const mipArr=t=>{gl.activeTexture(gl.TEXTURE0+20);gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.generateMipmap(gl.TEXTURE_2D_ARRAY)};

// ---- carregamento com progresso real ----
export const carga={total:0,feito:0,n:0,ao:null};
export async function baixa(u,tam=0){carga.n++;carga.total+=tam;let r;for(let t=0;t<3;t++){try{r=await fetch(u);if(r.ok)break}catch(e){}await new Promise(a=>setTimeout(a,400*(t+1)))}if(!r?.ok)throw Error('não carregou '+u);
  if(!r.body?.getReader){const b=await r.blob();carga.feito+=tam||b.size;carga.ao?.();return b}
  const rd=r.body.getReader(),p=[];let n=0;for(;;){const{done,value}=await rd.read();if(done)break;p.push(value);n+=value.length;carga.feito+=Math.min(value.length,Math.max(0,tam-n+value.length));carga.ao?.()}return new Blob(p,{type:r.headers.get('content-type')||''})}
export const json=async(u,t)=>JSON.parse(await(await baixa(u,t)).text());
export const imagem=async(u,t)=>{const b=await baixa(u,t);try{return await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}catch(e){return await createImageBitmap(b)}};
export async function desz(s){const bin=atob(s),n=bin.length,a=new Uint8Array(n);for(let i=0;i<n;i++)a[i]=bin.charCodeAt(i);const r=new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('deflate')));return await r.arrayBuffer()}
export const respira=()=>new Promise(r=>setTimeout(r,0));
