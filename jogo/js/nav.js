// Caminhos: malha larga (2 m) para viagens e malha fina (0,5 m) para portas e quintais.
const hip=(a,b,c=0,d=0)=>Math.sqrt(a*a+b*b+c*c+d*d);
const N=2048,C=.5,O=512,G=512;let alt,blo,cus,cuc,g,pai,sel,vez=0,hp,hc,hn;
const alturaT=(a,x,z)=>{const u=(x+O)*.5,v=(z+O)*.5;let i=u|0,j=v|0;if(i<0)i=0;if(j<0)j=0;if(i>511)i=511;if(j>511)j=511;const f=u-i,h=v-j,k=j*513+i;return f+h<=1?a[k]+(a[k+1]-a[k])*f+(a[k+513]-a[k])*h:a[k+514]+(a[k+513]-a[k+514])*(1-f)+(a[k+1]-a[k+514])*(1-h)};
export function criaNav(D){const T=D.alt,K=D.K,n=D.n;alt=new Int16Array(N*N);blo=new Uint8Array(N*N);for(let j=0;j<N;j++){const z=(j+.5)*C-O;for(let i=0;i<N;i++){const y=alturaT(T,(i+.5)*C-O,z);alt[j*N+i]=y*64;if(y<-.9)blo[j*N+i]=1}}
  if(D.lim){const L=D.lim;for(let j=0;j<N;j++)for(let i=0;i<N;i++){const u=(i+.5)/8,v=(j+.5)/8,a=u|0,b=v|0,f=u-a,g=v-b,k=b*257+a;if(L[k]*(1-f)*(1-g)+L[k+1]*f*(1-g)+L[k+257]*(1-f)*g+L[k+258]*f*g<2)blo[j*N+i]=1}}
  for(const[x,z,hw,hd,a,F]of D.furos||[]){const r=hip(hw,hd),c=Math.cos(a),s=Math.sin(a);for(let j=Math.floor((z-r+O)/C);j<=(z+r+O)/C;j++)for(let i=Math.floor((x-r+O)/C);i<=(x+r+O)/C;i++){const dx=(i+.5)*C-O-x,dz=(j+.5)*C-O-z;if(Math.abs(dx*c-dz*s)<=hw&&Math.abs(dx*s+dz*c)<=hd){alt[j*N+i]=F*64;blo[j*N+i]=2}}}
  const cada=(q,inf,f)=>{const cx=K.cx[q],cz=K.cz[q],hx=K.hx[q]+inf,hz=(K.cil[q]?K.hx[q]:K.hz[q])+inf,c=K.cil[q]?1:K.c[q],s=K.cil[q]?0:K.s[q];const ex=Math.abs(c)*hx+Math.abs(s)*hz,ez=Math.abs(s)*hx+Math.abs(c)*hz;const x0=Math.max(0,Math.floor((cx-ex+O)/C)),x1=Math.min(N-1,Math.ceil((cx+ex+O)/C)),z0=Math.max(0,Math.floor((cz-ez+O)/C)),z1=Math.min(N-1,Math.ceil((cz+ez+O)/C));for(let j=z0;j<=z1;j++){const dz=(j+.5)*C-O-cz;for(let i=x0;i<=x1;i++){const dx=(i+.5)*C-O-cx;if(K.cil[q]){if(dx*dx+dz*dz<=hx*hx)f(j*N+i,0,0)}else{const lx=dx*c-dz*s,lz=dx*s+dz*c;if(Math.abs(lx)<=hx&&Math.abs(lz)<=hz)f(j*N+i,lx,lz)}}}};
  // lajes e pisos primeiro
  for(let q=0;q<n;q++){if(K.cil[q]||K.esp[q]>0||Math.abs(K.sx[q])+Math.abs(K.sz[q])>.01||K.hx[q]*K.hz[q]<.75)continue;const t=K.y1[q];cada(q,0,k=>{const h=alt[k]/64;if(t>h&&(t<h+(D.alto&&K.sup[q]===3?D.alto:1.05)||(h<.6&&t<3.3))&&K.y0[q]<h+.4){alt[k]=t*64;blo[k]=2}})}
  for(let q=0;q<n;q++){cada(q,.27,(k,lx,lz)=>{const h=alt[k]/64;if(blo[k]===1)return;const t=K.y1[q]+K.sx[q]*lx+K.sz[q]*lz,b=K.esp[q]>0?t-K.esp[q]:K.y0[q];if(t>h+.5&&b<h+1.55)blo[k]=1})}
  // malha larga: custo por célula
  cus=new Float32Array(G*G);for(let j=0;j<G;j++)for(let i=0;i<G;i++){let liv=0,den=0,mi=1e9,ma=-1e9;for(let b=0;b<4;b++)for(let a=0;a<4;a++){const k=(j*4+b)*N+i*4+a;if(blo[k]!==1)liv++;if(blo[k]===2)den++;const h=alt[k];if(h<mi)mi=h;if(h>ma)ma=h}const inc=(ma-mi)/64/2;cus[j*G+i]=liv<(D.alto?6:11)||inc>1.15?0:1+inc*1.8+(16-liv)*.16+den*.10+(mi<0?1.2:0)}
  // carro: precisa de folga em volta
  cuc=new Float32Array(G*G);for(let j=1;j<G-1;j++)for(let i=1;i<G-1;i++){const k=j*G+i;if(!cus[k])continue;let b=0;for(let q=0;q<8;q++)if(!cus[k+DX[q]+DZ[q]*G])b++;let b2=0;for(const[x,z]of[[2,0],[-2,0],[0,2],[0,-2]]){const a=i+x,c=j+z;if(a<0||c<0||a>=G||c>=G||!cus[c*G+a])b2++}cuc[k]=b>2?0:cus[k]*cus[k]*.6+.4+b*3+b2*1.1}
  const M=N*N;g=new Float32Array(M);pai=new Int32Array(M);sel=new Uint32Array(M);hp=new Int32Array(400000);hc=new Float32Array(400000);hn=0}
const sobe=(k,c)=>{let i=hn++;while(i>0){const p=(i-1)>>1;if(hc[p]<=c)break;hp[i]=hp[p];hc[i]=hc[p];i=p}hp[i]=k;hc[i]=c},tira=()=>{const r=hp[0];hn--;if(hn>0){const k=hp[hn],c=hc[hn];let i=0;for(;;){let f=i*2+1;if(f>=hn)break;if(f+1<hn&&hc[f+1]<hc[f])f++;if(hc[f]>=c)break;hp[i]=hp[f];hc[i]=hc[f];i=f}hp[i]=k;hc[i]=c}return r};
const DX=[1,-1,0,0,1,1,-1,-1],DZ=[0,0,1,-1,1,-1,1,-1];
function perto(W,liv,i,j,r){if(i>=0&&j>=0&&i<W&&j<W&&liv(j*W+i))return j*W+i;for(let q=1;q<=r;q++){let b=-1,bd=1e9;for(let a=-q;a<=q;a++)for(const[x,z]of[[i+a,j-q],[i+a,j+q],[i-q,j+a],[i+q,j+a]]){if(x<0||z<0||x>=W||z>=W)continue;const k=z*W+x;if(liv(k)){const d=(x-i)**2+(z-j)**2;if(d<bd){bd=d;b=k}}}if(b>=0)return b}return-1}
function astar(W,a,b,custo,lim,x0,z0,x1,z1){vez++;hn=0;const bx=b%W,bz=b/W|0;const h=k=>{const dx=Math.abs(k%W-bx),dz=Math.abs((k/W|0)-bz);return dx>dz?dx+.414*dz:dz+.414*dx};g[a]=0;sel[a]=vez;pai[a]=-1;sobe(a,h(a));let me=a,mh=h(a),n=0;const fe=closed;while(hn&&n<lim){const k=tira();if(fe[k]===vez)continue;fe[k]=vez;n++;if(k===b){me=b;break}const x=k%W,z=k/W|0,gk=g[k],hk=h(k);if(hk<mh){mh=hk;me=k}for(let d=0;d<8;d++){const nx=x+DX[d],nz=z+DZ[d];if(nx<x0||nz<z0||nx>x1||nz>z1)continue;const q=nz*W+nx;if(fe[q]===vez)continue;const c=custo(k,q,d,x,z);if(c<0)continue;const ng=gk+c;if(sel[q]!==vez||ng<g[q]){sel[q]=vez;g[q]=ng;pai[q]=k;if(hn<399990)sobe(q,ng+hk*0+h(q))}}}const p=[];for(let k=me;k!==-1;k=pai[k])p.push(k);p.reverse();return{p,ok:me===b,n}}
let closed;export function prepara(){closed=new Uint32Array(N*N)}
const livF=k=>blo[k]!==1,cF=(k,q,d,x,z)=>{if(blo[q]===1)return-1;const dh=Math.abs(alt[q]-alt[k])/64;if(dh>.52)return-1;if(d>3&&(blo[z*N+x+DX[d]]===1||blo[(z+DZ[d])*N+x]===1))return-1;let p=0;if(blo[q+1]===1||blo[q-1]===1||blo[q+N]===1||blo[q-N]===1)p=.6;return(d>3?1.414:1)*(1+dh*1.4+p)};
const cG=(k,q,d,x,z)=>{const c=cus[q];if(!c)return-1;if(d>3&&(!cus[z*G+x+DX[d]]||!cus[(z+DZ[d])*G+x]))return-1;return(d>3?1.414:1)*c};
function reta(a,b){let x=a%N,z=a/N|0;const x1=b%N,z1=b/N|0,dx=x1-x,dz=z1-z,n=Math.max(Math.abs(dx),Math.abs(dz));if(!n)return true;let ph=alt[a];for(let i=1;i<=n;i++){const k=Math.round(z+dz*i/n)*N+Math.round(x+dx*i/n);if(blo[k]===1||Math.abs(alt[k]-ph)>34)return false;ph=alt[k]}return true}
const cC=(k,q,d,x,z)=>{const c=cuc[q];if(!c)return-1;if(d>3&&(!cuc[z*G+x+DX[d]]||!cuc[(z+DZ[d])*G+x]))return-1;return(d>3?1.414:1)*c};
// rota de carro: malha larga com folga, pontos a cada ~4 m
export function rotaCarro(ax,az,bx,bz){const a=perto(G,k=>cuc[k]>0,(ax+O)/2|0,(az+O)/2|0,12),b=perto(G,k=>cuc[k]>0,(bx+O)/2|0,(bz+O)/2|0,18);if(a<0||b<0)return{p:[],ok:false};const r=astar(G,a,b,cC,90000,1,1,G-2,G-2),p=r.p,out=[];for(let i=0;i<p.length;i+=2){let x=0,z=0,n=0;for(let q=-2;q<=2;q++){const k=p[Math.max(0,Math.min(p.length-1,i+q))];x+=k%G;z+=k/G|0;n++}out.push((x/n+.5)*2-O,(z/n+.5)*2-O)}return{p:out,ok:r.ok,n:r.n}}
// devolve pontos [x,z,...]; caminho parcial quando não alcança
export function rota(ax,az,bx,bz){const d=hip(bx-ax,bz-az),out=[];let tx=bx,tz=bz,global=null;
  if(d>34){const a=perto(G,k=>cus[k]>0,(ax+O)/2|0,(az+O)/2|0,8),b=perto(G,k=>cus[k]>0,(bx+O)/2|0,(bz+O)/2|0,14);if(a>=0&&b>=0){const r=astar(G,a,b,cG,60000,0,0,G-1,G-1);global=r.p.map(k=>[(k%G+.5)*2-O,((k/G|0)+.5)*2-O]);const w=global[Math.min(global.length-1,12)];tx=w[0];tz=w[1]}}
  const fi=v=>Math.max(1,Math.min(N-2,(v+O)/C|0));const a=perto(N,livF,fi(ax),fi(az),6),b=perto(N,livF,fi(tx),fi(tz),8);if(a<0||b<0)return{p:[],ok:false};const m=44,x0=Math.max(1,Math.min(a%N,b%N)-m),x1=Math.min(N-2,Math.max(a%N,b%N)+m),z0=Math.max(1,Math.min(a/N|0,b/N|0)-m),z1=Math.min(N-2,Math.max(a/N|0,b/N|0)+m);const r=astar(N,a,b,cF,26000,x0,z0,x1,z1);
  // estica o fio
  const p=r.p;let i=0;while(i<p.length-1){let j=Math.min(p.length-1,i+40);while(j>i+1&&!reta(p[i],p[j]))j-=Math.max(1,(j-i)>>2);i=j;out.push((p[i]%N+.5)*C-O,((p[i]/N|0)+.5)*C-O)}
  let resto=false;if(global&&r.ok&&global.length>13){resto=true;for(let q=16;q<global.length;q+=5)out.push(global[q][0],global[q][1]);const f=global[global.length-1];out.push(f[0],f[1])}
  return{p:out,ok:r.ok,resto,n:r.n}}
export const pisavel=(x,z)=>{const i=(x+O)/C|0,j=(z+O)/C|0;return i>0&&j>0&&i<N&&j<N&&blo[j*N+i]!==1};
export const interior=(x,z)=>{const i=(x+O)/C|0,j=(z+O)/C|0;return i>0&&j>0&&i<N&&j<N&&blo[j*N+i]===2};
export const _t=()=>({blo,cus,alt,N,G});
