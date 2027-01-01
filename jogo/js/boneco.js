// Corpo que cai de verdade: cada junta é um ponto solto, presa às outras pelo tamanho do osso; bate no chão, em degrau, muro e móvel.
import {hip,Q,lim} from './nucleo.js';
import {piso,livre} from './fisica.js';
// ossos do esqueleto do jogo que viram pontos, mais o topo da cabeça
const PT=[0,3,4,5,7,8,9,12,13,14,16,17,18,20,21,22],I={};PT.forEach((b,i)=>I[b]=i);const TO=PT.length,N=TO+1;
const RAIO=[.13,.14,.08,.10,.08,.06,.05,.08,.06,.05,.10,.07,.06,.10,.07,.06,.10],MASSA=[1,1,.9,.8,.6,.4,.3,.6,.4,.3,.9,.6,.4,.9,.6,.4,.7];
// pares presos: [a,b,firmeza]
const LIG=[[3,4,1],[4,5,1],[3,7,1],[3,12,1],[7,12,1],[4,7,1],[4,12,1],[0,16,1],[0,20,1],[16,20,1],[0,3,1],[3,16,.7],[3,20,.7],[7,16,.35],[12,20,.35],[7,20,.35],[12,16,.35],[7,8,1],[8,9,1],[12,13,1],[13,14,1],[16,17,1],[17,18,1],[20,21,1],[21,22,1]].map(([a,b,k])=>[I[a],I[b],k]).concat([[I[5],TO,1],[I[4],TO,.8]]);
// distância mínima: braço não atravessa o peito, joelho não cruza com joelho, queixo não entra no peito
const MIN=[[I[17],I[21],.15],[I[18],I[22],.13],[I[8],I[3],.19],[I[13],I[3],.19],[I[9],I[0],.20],[I[14],I[0],.20],[I[9],I[3],.20],[I[14],I[3],.20],[TO,I[3],.30],[TO,I[7],.20],[TO,I[12],.20],[I[17],I[3],.30],[I[21],I[3],.30],[I[18],I[0],.26],[I[22],I[0],.26]];
const a_=[0,0,0],b_=[0,0,0],c_=[0,0,0],qa=Q.novo(),qb=Q.novo(),qc=Q.novo();
const mult=(a,b)=>Q.mul(Q.novo(),a,b);
function quadro(P,o,t,l,r){ // base do tronco: de o para t é o "para cima"; l→r é o lado
  let ux=P[t*3]-P[o*3],uy=P[t*3+1]-P[o*3+1],uz=P[t*3+2]-P[o*3+2],m=1/(hip(ux,uy,uz)||1);ux*=m;uy*=m;uz*=m;let rx=P[r*3]-P[l*3],ry=P[r*3+1]-P[l*3+1],rz=P[r*3+2]-P[l*3+2];const d=rx*ux+ry*uy+rz*uz;rx-=ux*d;ry-=uy*d;rz-=uz*d;m=1/(hip(rx,ry,rz)||1);rx*=m;ry*=m;rz*=m;const bx=ry*uz-rz*uy,by=rz*ux-rx*uz,bz=rx*uy-ry*ux;return Q.deBase(Q.novo(),rx,ry,rz,ux,uy,uz,bx,by,bz)}
export class Boneco{
  constructor(f,im){this.f0=Float32Array.from(f);const P=this.p=new Float32Array(N*3),A=this.a=new Float32Array(N*3);PT.forEach((b,i)=>{for(let k=0;k<3;k++)P[i*3+k]=f[b*7+k]});Q.gira(a_,[f[38],f[39],f[40],f[41]],[0,.19,0]);for(let k=0;k<3;k++)P[TO*3+k]=f[35+k]+a_[k];this.p0=P.slice();
    this.L=LIG.map(([a,b,k])=>[a,b,k,hip(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2])]);this.t=0;this.par=0;this.dorme=false;this.resto=0;this.bate=0;this.cab=!!im.cab;this.y0=P[1];
    // pernas: por um instante ainda seguram, e o corpo dobra no joelho em vez de tombar duro
    this.pe=[[I[16],I[18]],[I[20],I[22]]].map(([a,b])=>[a,b,hip(P[a*3]-P[b*3],P[a*3+1]-P[b*3+1],P[a*3+2]-P[b*3+2])]);this.forcaPe=im.cab?0:im.forte>1.6?0:.5;
    const fx=-Math.sin(im.yaw),fz=-Math.cos(im.yaw);this.fr=[fx,0,fz];this.q0=quadro(P,I[0],I[3],I[16],I[20]);this.c0=quadro(P,I[3],I[4],I[7],I[12]);
    const h=1/120,F=im.forte||1;for(let i=0;i<N;i++){let vx=im.vx||0,vy=im.vy||0,vz=im.vz||0;const alto=(P[i*3+1]-im.y)/1.7;
      // empurrão da bala: forte em quem levou, e menos no resto
      if(im.hx!==undefined){const d=hip(P[i*3]-im.hx,P[i*3+1]-im.hy,P[i*3+2]-im.hz),w=Math.exp(-d*d/(im.cab?.035:.09));const v=(im.cab?5.2:4.2)*F*w+.55*F;vx+=im.dx*v;vy+=(im.dy||0)*v*.5;vz+=im.dz*v}else{vx+=im.dx*(1.2+2.6*alto)*F;vz+=im.dz*(1.2+2.6*alto)*F;vy+=F>1.6?2.4*F:0}
      vx+=(Math.random()-.5)*.5;vz+=(Math.random()-.5)*.5;A[i*3]=P[i*3]-vx*h;A[i*3+1]=P[i*3+1]-vy*h;A[i*3+2]=P[i*3+2]-vz*h}}
  passo(dt){if(this.dorme)return;this.resto=Math.min(.14,this.resto+dt);const h=1/120;while(this.resto>=h){this.resto-=h;this.um(h)}}
  um(h){const P=this.p,A=this.a;this.t+=h;const am=.9985;let mv=0;
    for(let i=0;i<N*3;i+=3){for(let k=0;k<3;k++){let v=(P[i+k]-A[i+k])*am;v=lim(v,-.13,.13);A[i+k]=P[i+k];P[i+k]+=v}P[i+1]-=9.8*h*h;}
    const pe=this.forcaPe*Math.max(0,1-this.t/.34);
    for(let it=0;it<7;it++){for(const[a,b,k,l]of this.L)puxa(P,a,b,l,k);if(pe>.01)for(const[a,b,l]of this.pe)puxa(P,a,b,l,pe*.25);
      for(const[a,b,l]of MIN){const x=P[b*3]-P[a*3],y=P[b*3+1]-P[a*3+1],z=P[b*3+2]-P[a*3+2];if(x*x+y*y+z*z<l*l)puxa(P,a,b,l,.6)}
      if(it%3===0){this.junta(I[16],I[17],I[18],1);this.junta(I[20],I[21],I[22],1);this.junta(I[7],I[8],I[9],-1);this.junta(I[12],I[13],I[14],-1)}}
    // chão e paredes
    let toca=0;for(let i=0;i<N;i++){const o=i*3,r=RAIO[i];const vx=P[o]-A[o],vz=P[o+2]-A[o+2];if((vx*vx+vz*vz>1e-8)&&!livre(P[o],P[o+2],r*.55,P[o+1]-.02,P[o+1]+.02)){const x=P[o],z=P[o+2];if(livre(x,A[o+2],r*.55,P[o+1]-.02,P[o+1]+.02)){P[o+2]=A[o+2];A[o+2]+=vz*.2}else if(livre(A[o],z,r*.55,P[o+1]-.02,P[o+1]+.02)){P[o]=A[o];A[o]+=vx*.2}else{P[o]=A[o];P[o+2]=A[o+2];A[o]+=vx*.2;A[o+2]+=vz*.2}}
      const g=piso(P[o],Math.max(P[o+1],A[o+1])+.02,P[o+2],.16,.02)+r;if(P[o+1]<g){const vy=P[o+1]-A[o+1];if(vy<-.018)this.bate=Math.max(this.bate,-vy*120);P[o+1]=g;A[o+1]=g+vy*.12;const at=.34;A[o]+=(P[o]-A[o])*at;A[o+2]+=(P[o+2]-A[o+2])*at;toca++}
      mv=Math.max(mv,Math.abs(P[o]-A[o])+Math.abs(P[o+1]-A[o+1])+Math.abs(P[o+2]-A[o+2]))}
    if(this.t>1&&toca>5&&mv<.0016)this.par+=h;else this.par=0;if(this.par>.35||this.t>9)this.dorme=true}
  // joelho só dobra para a frente, cotovelo só para trás
  junta(a,b,c,s){const P=this.p,q=this.qd||this.q0;const mx=(P[a*3]+P[c*3])/2,my=(P[a*3+1]+P[c*3+1])/2,mz=(P[a*3+2]+P[c*3+2])/2;const B=quadro(P,I[0],I[3],I[16],I[20]);Q.conj(qa,this.q0);Q.mul(qb,B,qa);Q.gira(a_,qb,this.fr);const d=((P[b*3]-mx)*a_[0]+(P[b*3+1]-my)*a_[1]+(P[b*3+2]-mz)*a_[2])*s;if(d<.004){const k=(.004-d)*s*.5;for(let j=0;j<3;j++){P[b*3+j]+=a_[j]*k;P[a*3+j]-=a_[j]*k*.3;P[c*3+j]-=a_[j]*k*.5}}}
  // escreve a pose: posição e giro de cada osso
  poe(f){const P=this.p,F=this.f0;const pq=(b,o)=>{o[0]=F[b*7+3];o[1]=F[b*7+4];o[2]=F[b*7+5];o[3]=F[b*7+6];return o};
    const Rh=mult(quadro(P,I[0],I[3],I[16],I[20]),Q.conj(Q.novo(),this.q0)),Rc=mult(quadro(P,I[3],I[4],I[7],I[12]),Q.conj(Q.novo(),this.c0));
    const poeB=(b,x,y,z,R)=>{const o=b*7;f[o]=x;f[o+1]=y;f[o+2]=z;Q.mul(qc,R,pq(b,qa));f[o+3]=qc[0];f[o+4]=qc[1];f[o+5]=qc[2];f[o+6]=qc[3]},ro=(R,a,b)=>{for(let k=0;k<3;k++)b_[k]=F[b*7+k]-F[a*7+k];return Q.gira(c_,R,b_)},pt=i=>[P[i*3],P[i*3+1],P[i*3+2]];
    const p0=pt(I[0]),p3=pt(I[3]),p4=pt(I[4]);poeB(0,...p0,Rh);
    for(const[b,w]of[[1,.3],[2,.68]]){const u=ro(Rh,0,b).slice(),v=ro(Rc,3,b).slice();poeB(b,(p0[0]+u[0])*(1-w)+(p3[0]+v[0])*w,(p0[1]+u[1])*(1-w)+(p3[1]+v[1])*w,(p0[2]+u[2])*(1-w)+(p3[2]+v[2])*w,Q.nlerp(Q.novo(),Rh,Rc,w))}
    poeB(3,...p3,Rc);const vai=(R,i,j,d0)=>{Q.gira(a_,R,d0);const l0=1/(hip(...a_)||1);let x=P[j*3]-P[i*3],y=P[j*3+1]-P[i*3+1],z=P[j*3+2]-P[i*3+2];const l=1/(hip(x,y,z)||1);Q.deVetores(qb,a_[0]*l0,a_[1]*l0,a_[2]*l0,x*l,y*l,z*l);return mult(qb,R)},dir=(i,j)=>[this.p0[j*3]-this.p0[i*3],this.p0[j*3+1]-this.p0[i*3+1],this.p0[j*3+2]-this.p0[i*3+2]];
    poeB(4,...p4,vai(Rc,I[4],I[5],dir(I[4],I[5])));const Rt=vai(Rc,I[5],TO,dir(I[5],TO));poeB(5,...pt(I[5]),Rt);
    for(const[s,a,e,m,d]of[[6,7,8,9,10],[11,12,13,14,15]]){const u=ro(Rc,3,s);poeB(s,p3[0]+u[0],p3[1]+u[1],p3[2]+u[2],Rc);const R1=vai(Rc,I[a],I[e],dir(I[a],I[e])),R2=vai(R1,I[e],I[m],dir(I[e],I[m]));poeB(a,...pt(I[a]),R1);poeB(e,...pt(I[e]),R2);const pm=pt(I[m]);poeB(m,...pm,R2);const w=ro(R2,m,d);poeB(d,pm[0]+w[0],pm[1]+w[1],pm[2]+w[2],R2)}
    for(const[a,e,m,d]of[[16,17,18,19],[20,21,22,23]]){const R1=vai(Rh,I[a],I[e],dir(I[a],I[e])),R2=vai(R1,I[e],I[m],dir(I[e],I[m]));poeB(a,...pt(I[a]),R1);poeB(e,...pt(I[e]),R2);const pm=pt(I[m]);poeB(m,...pm,R2);const w=ro(R2,m,d);poeB(d,pm[0]+w[0],pm[1]+w[1],pm[2]+w[2],R2)}}
  // outro tiro no corpo caído ainda mexe com ele
  empurra(x,y,z,dx,dy,dz,v=3){this.dorme=false;this.par=0;this.t=Math.min(this.t,1);for(let i=0;i<N;i++){const o=i*3,d=hip(this.p[o]-x,this.p[o+1]-y,this.p[o+2]-z),w=Math.exp(-d*d/.07)*v/120;this.a[o]-=dx*w;this.a[o+1]-=dy*w;this.a[o+2]-=dz*w}}}
function puxa(P,a,b,l,k){const i=a*3,j=b*3;let x=P[j]-P[i],y=P[j+1]-P[i+1],z=P[j+2]-P[i+2];const d=Math.sqrt(x*x+y*y+z*z)||1e-4,ma=MASSA[a],mb=MASSA[b],e=(d-l)/d*k/(ma+mb);x*=e;y*=e;z*=e;P[i]+=x*mb;P[i+1]+=y*mb;P[i+2]+=z*mb;P[j]-=x*ma;P[j+1]-=y*ma;P[j+2]-=z*ma}
