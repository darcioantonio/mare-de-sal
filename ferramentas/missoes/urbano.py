# Peças da cidade e do porto: prédios com loja embaixo, banco em que se entra, calçada, faixa, semáforo, ponto de ônibus, poste alto, cais e pilha de contêiner.
import math,random
import numpy as np
from casas import Malha,C,ESC,ladoDe,chapa,placa,tubo,lmx
import casas
V=lambda *a:np.array(a,float)
def cx(M,p,q,cam,bi=0,cor=(1,1,1),m=None,f=0,fa='xXyYzZ'): a,b=np.minimum(p,q),np.maximum(p,q);M.caixa(*a,*b,cam,bi,cor,m,f,fa)
def janelas(M,o,u,n_,s0,s1,y0,y1,R,mod,corV,cf,rec=.16,ar=.0,per=0): # janela funda com caixilho; cada vidro ganha um tom próprio, que à noite decide se está aceso
  p=lambda s,y,z=0:o+u*s+V(0,y,0)+n_*z;w=s1-s0;h=y1-y0;co=C['concreto3']
  M.quad([p(s0,y0),p(s1,y0),p(s1,y0,-rec),p(s0,y0,-rec)],co,[(0,0),(.6,0),(.6,.1),(0,.1)],0,(.95,)*3,(.8,)*4);M.quad([p(s0,y1,-rec),p(s1,y1,-rec),p(s1,y1),p(s0,y1)],co,[(0,0),(.6,0),(.6,.1),(0,.1)],0,(.6,)*3,(.6,)*4)
  M.quad([p(s0,y0,-rec),p(s0,y1,-rec),p(s0,y1),p(s0,y0)],co,[(0,0),(.1,0),(.1,.6),(0,.6)],0,(.75,)*3,(.65,)*4);M.quad([p(s1,y0),p(s1,y1),p(s1,y1,-rec),p(s1,y0,-rec)],co,[(0,0),(.1,0),(.1,.6),(0,.6)],0,(.75,)*3,(.65,)*4)
  k=max(1,round(w/mod));r=R.uniform(.28,.62)
  if R.random()<.5: # cortina clara atrás de parte do vidro
    a=R.randrange(k);M.ret(p(s0+w*a/k,y0+h*R.choice([0,.35]),-rec+.006),u*(w/k),(0,y1-(y0+h*.0)-h*R.choice([0,.0]),0),C['liso'],0,R.choice([(.75,.72,.64),(.6,.66,.7),(.8,.78,.75)]),.42) if per==0 else None
  M.ret(p(s0,y0,-rec+.012),u*w,(0,h,0),C['vidro'],0,(r,corV[1],1.2),.75);e=.035
  for i in range(k+1): a=s0+(w-e)*i/k;M.ret(p(a,y0,-rec+.04),u*e,(0,h,0),C['metal'],0,cf,.78)
  for y in(y0,y1-e,*((y0+h*.72,) if h>1.3 else ())): M.ret(p(s0,y,-rec+.042),u*w,(0,e,0),C['metal'],0,cf,.78)
  if R.random()<ar: # ar-condicionado
    a=s0+w*R.uniform(.1,.6);q=p(a,y0-.52,0);cx(M,q,q+u*.72+V(0,.44,0)+n_*.32,C['liso'],0,(.86,.86,.84),.85);q2=p(a+.12,y0-.46,.325);M.ret(q2,u*.36,(0,.32,0),C['grade'],0,(.35,)*3,.7)
def terreo(M,o,u,n_,W,h,R,porta=True): # frente de loja: porta de enrolar, vitrine, letreiro e toldo
  k=max(1,round(W/4.6));cw=W/k;p=lambda s,y,z=0:o+u*s+V(0,y,0)+n_*z
  for i in range(k):
    a,b=i*cw+.32,(i+1)*cw-.32;t=R.random();y1=h-.95
    if t<.45: M.ret(p(a,0,-.10),u*(b-a),(0,y1,0),C['zinco'],0,R.choice([(.85,.88,.9),(.55,.62,.66),(.35,.5,.45),(.75,.7,.6)]),.72);M.ret(p(a,.12,-.085),u*(b-a),(0,.05,0),C['metal'],0,(.3,)*3,.7)
    elif t<.85:
      M.ret(p(a,0,-.28),u*(b-a),(0,.45,0),C['ceramica'],0,(.5,.5,.52),.6);r=R.uniform(.28,.62);M.ret(p(a,.45,-.28),u*(b-a),(0,y1-.45,0),C['vidro'],0,(r,.7,1.2),.8)
      for s in np.linspace(a,b-.05,max(2,int((b-a)/1.3)+1)): M.ret(p(s,0,-.24),u*.05,(0,y1,0),C['metal'],0,(.2,.2,.22),.75)
    else: M.ret(p(a,0,-.18),u*(b-a),(0,y1,0),C['madeira2'],0,(.7,.62,.55),.62)
    for s,z0 in((a-.32,0),(b,0)): cx(M,p(s,0,-.3),p(s+.32,h-.05,.06),R.choice([C['ladrilho'],C['liso'],C['concreto3']]),0,(.8,.78,.74),None,0,'xXzZ')
    M.ret(p(a,y1,-.02),u*(b-a),(0,h-y1,0),C['liso'],0,(.35,.36,.38),.7)
    j=R.choice(casas.PLACA_LOJA);ph=.78;pw=min(b-a-.2,2.9);s=(a+b-pw)/2;u0,v0=(j%4)*.25,1-(j//4+1)*.125;M.quad([p(s,y1+.06,.07),p(s+pw,y1+.06,.07),p(s+pw,y1+.06+ph,.07),p(s,y1+.06+ph,.07)],37,[(u0+.004,v0+.004),(u0+.246,v0+.004),(u0+.246,v0+.121),(u0+.004,v0+.121)],0,(1.1,)*3,(.95,)*4,0)
    if R.random()<.5: # toldo
      z=1.15;c=R.choice([(.62,.14,.13),(.12,.34,.26),(.14,.24,.46),(.75,.62,.3),(.5,.5,.5)]);q=[p(a-.1,y1-.42,z),p(b+.1,y1-.42,z),p(b+.1,y1+.02,.03),p(a-.1,y1+.02,.03)]
      for w,f_,m in((q,1,.95),(q[::-1],.55,.5)): M.quad(w,C['lona'],[(0,0),(3,0),(3,1),(0,1)],0,tuple(v*f_*1.7 for v in c),(m,)*4,0)
      M.ret(p(a-.1,y1-.62,z),u*(b-a+.2),(0,.2,0),C['lona'],0,tuple(v*1.6 for v in c),.9)
  M.ret(o,u*W,(0,h,0),C['sujo'],0,(.5,.5,.5),None,2)
def torre(sem,w,d,n,est,rua='FT'): # prédio cheio; est: 'mod' faixa de concreto, 'res' varanda, 'esc' vidro, 'ant' antigo com friso
  R=random.Random(sem);M=Malha();h=3.05;t=4.3;H=t+n*h;cam,bi={'mod':(C['concreto'],6),'res':(C['liso'],6),'esc':(C['concreto3'],4),'ant':(C['liso'],6)}[est];cf=R.choice([(.18,.18,.2),(.82,.83,.84),(.35,.28,.2)]);vd=(0,R.uniform(.55,.8),0)
  M.caixa(-w/2,-3,-d/2,w/2,0,d/2,C['concreto2'],0,(.6,)*3,None,1,'xXzZ')
  for l in 'FTDE':
    o,u,W=ladoDe(l,w,d);o=V(*o);u=V(*u);n_=np.cross(u,(0,1,0));p=lambda s,y,z=0:o+u*s+V(0,y,0)+n_*z
    if l in rua: M.ret(p(0,t-.06,0),u*W,(0,.06,0),cam,bi,(1,1,1));terreo(M,o,u,n_,W,t-.05,R)
    else: M.ret(o,u*W,(0,t,0),C['sujo'],bi,(.9,)*3,None,0);M.ret(o,u*W,(0,t,0),C['sujo'],bi,(.9,)*3,None,2)
    fr=l in rua;k=max(2,round(W/(3.1 if est!='esc' else 2.2)));cw=W/k
    M.ret(p(0,t,0),u*W,(0,H-t,0),cam,bi,(1,1,1),None,2)
    for j in range(n):
      y=t+j*h
      if est=='esc' and fr:
        janelas(M,o,u,n_,.35,W-.35,y+.55,y+h-.12,R,1.45,vd,cf,.10,0,1);M.parede(o,u,W,y,y+h,cam,bi,(1,1,1),[(.35,W-.35,y+.55,y+h-.12)],0);r=R.uniform(.28,.62);M.ret(p(.35,y+.55,.03),u*(W-.7),(0,h-.67,0),C['vidro'],0,(r,vd[1],1.2),.85,2)
        for s in np.arange(1.8,W-.5,2.9): cx(M,p(s-.04,y,0),p(s+.04,y+h,.16),C['metal'],0,(.62,.64,.66),.88,0,'xXzZ')
        continue
      fu=[]
      for i in range(k):
        c=(i+.5)*cw
        if not fr and (i+j)%2 and W>8 and est!='ant': continue
        jw,jh=(min(cw-.7,1.9),1.35) if est in('mod','res') else (1.05,1.75) if est=='ant' else (1.2,1.1)
        if not fr: jw,jh=min(jw,1.1),min(jh,1.1)
        vr=est=='res' and fr and i%2==0
        q=(c-jw/2,c+jw/2,y+(.08 if vr else 2.45-jh),y+2.45);fu.append(q)
      M.parede(o,u,W,y,y+h,cam,bi,(1,1,1),fu,0)
      for i,q in enumerate(fu):
        janelas(M,o,u,n_,*q,R,.95,vd,cf,.17,.30 if not fr else .10 if est=='mod' else .05);M.ret(p(q[0],q[2],.03),u*(q[1]-q[0]),(0,q[3]-q[2],0),C['vidro'],0,(R.uniform(.28,.62),vd[1],1.2),.8,2)
        if q[2]-y<.3: # varanda com guarda-corpo
          a,b=q[0]-.5,q[1]+.5;cx(M,p(a,y-.10,0),p(b,y+.06,1.05),C['concreto3'],0,(.9,)*3,.85)
          if (sem+i)%2: M.ret(p(a,y+.06,1.03),u*(b-a),(0,.95,0),C['vidro'],0,(.5,.75,.9),.85);M.ret(p(b,y+.06,1.02),-u*(b-a),(0,.95,0),C['vidro'],0,(.5,.7,.8),.7)
          else:
            for s in np.linspace(a,b-.02,max(4,int((b-a)/.16))): M.ret(p(s,y+.06,1.03),u*.02,(0,.95,0),C['metal'],0,(.16,)*3,.85)
          cx(M,p(a,y+.99,1.0),p(b,y+1.04,1.06),C['metal'],0,(.3,)*3,.9)
        elif est=='ant': cx(M,p(q[0]-.12,q[3]+.06,0),p(q[1]+.12,q[3]+.20,.13),C['concreto3'],0,(1.05,)*3,.92);cx(M,p(q[0]-.1,q[2]-.12,0),p(q[1]+.1,q[2],.12),C['concreto3'],0,(1.05,)*3,.92)
        else: cx(M,p(q[0]-.05,q[2]-.07,0),p(q[1]+.05,q[2],.08),C['concreto3'],0,(.95,)*3,.9)
      if est=='mod' and fr: cx(M,p(-.02,y-.22,0),p(W+.02,y+.18,.22),C['concreto2'],0,(1.0,)*3,.9)
      if est=='ant': cx(M,p(-.03,y-.1,0),p(W+.03,y+.05,.10),C['concreto3'],0,(1.0,)*3,.9)
    cx(M,p(-.1,H-.02,-.25),p(W+.1,H+.95,.10 if est!='ant' else .34),cam if est!='esc' else C['concreto3'],bi if est!='esc' else 0,(1,1,1),.95,1)
  M.ret((-w/2,H,d/2),(w,0,0),(0,0,-d),C['cimento'],0,(.82,)*3,.98,1);a,b=R.uniform(-w*.2,w*.2),R.uniform(-d*.15,d*.15);M.caixa(a-2.2,H,b-1.8,a+2.2,H+3,b+1.8,cam,bi,(.95,)*3,.95,1,'xXYzZ');M.cil(a+.2,H+3,b,1.1,1.7,12,C['liso'],(.32,.45,.72),1)
  for _ in range(4): x,z=R.uniform(-w/2+1,w/2-1),R.uniform(-d/2+1,d/2-1);M.caixa(x-.5,H,z-.4,x+.5,H+.8,z+.4,C['metal'],0,(.8,)*3,.95,0,'xXYzZ')
  tubo(M,(a+1.5,H+3,b),(a+1.5,H+7,b),.03,(.5,)*3);M.bloco(0,0,w/2,d/2,-3,H);return M.pronta(w,d)
# ---- banco: saguão alto com colunas, caixas, duas salas e cofre; prédio maciço em cima ----
def banco():
  R=random.Random(77);w,d,h=26.,18.,5.2;t=.3;M=Malha();n=6;H=h+n*3.1
  def luz(q): return .42 if q[1]>h-.6 else .36
  M.caixa(-w/2,-3,-d/2,w/2,0,d/2,C['concreto2'],0,(.6,)*3,None,1,'xXzZ');M.bloco(0,0,w/2,d/2,-3,0,0)
  fr={'F':[(5.0,7.2,0,3.0),(11.2,14.8,0,3.6),(18.8,21.0,0,3.0)],'T':[(4.,5.3,0,2.3)],'D':[(7,8.3,0,2.3)],'E':[]};vt={'F':[(1.2,4.2,1.0,3.6),(7.9,10.4,1.0,3.6),(15.6,18.1,1.0,3.6),(21.8,24.8,1.0,3.6)],'D':[(2,4,1.2,3.2),(12,14,1.2,3.2)],'E':[(2.5,4.5,1.2,3.2),(8,10,1.2,3.2)],'T':[]}
  for l in 'FTDE':
    o,u,W=ladoDe(l,w,d);o=V(*o);u=V(*u);n_=np.cross(u,(0,1,0));p=lambda s,y,z=0:o+u*s+V(0,y,0)+n_*z;F=fr[l]+vt[l];cam=C['ladrilho'] if l=='F' else C['concreto3']
    M.parede(o,u,W,0,h,cam,0,(.82,.80,.76),F,0);M.ret(o,u*W,(0,h,0),cam,0,(.8,.78,.74),None,2)
    oi=o-n_*t;xs=sorted({0,W,*[a for q in F for a in q[:2]]});ys=sorted({0,h,*[a for q in F for a in q[2:4]]})
    for i in range(len(xs)-1):
      for j in range(len(ys)-1):
        c0,c1=(xs[i]+xs[i+1])/2,(ys[j]+ys[j+1])/2
        if any(q[0]<c0<q[1] and q[2]<c1<q[3] for q in F): continue
        M.ret(oi+u*xs[i+1]+V(0,ys[j],0),-u*(xs[i+1]-xs[i]),(0,ys[j+1]-ys[j],0),C['liso'],0,(.80,.78,.70),.38)
      q=[q for q in F if q[0]<c0<q[1]];c=o+u*c0-n_*t/2;hx,hz=((xs[i+1]-xs[i])/2,t/2) if abs(u[0])>.5 else (t/2,(xs[i+1]-xs[i])/2);at=0
      for a in sorted(q,key=lambda q:q[2])+[(0,0,h,h)]:
        if a[2]-at>.03: M.bloco(c[0],c[2],hx,hz,at,a[2],0)
        at=a[3]
    for q in F:
      for s in q[:2]: M.quad([p(s,q[2]),p(s,q[2],-t),p(s,q[3],-t),p(s,q[3])][::1 if s==q[0] else -1],C['concreto3'],[(0,0),(.1,0),(.1,1),(0,1)],0,(.9,)*3,(.6,)*4)
      M.quad([p(q[0],q[3],-t),p(q[1],q[3],-t),p(q[1],q[3]),p(q[0],q[3])],C['concreto3'],[(0,0),(1,0),(1,.1),(0,.1)],0,(.8,)*3,(.5,)*4)
      if q[2]>0: M.quad([p(q[0],q[2]),p(q[1],q[2]),p(q[1],q[2],-t),p(q[0],q[2],-t)],C['concreto3'],[(0,0),(1,0),(1,.1),(0,.1)],0,(.9,)*3,(.7,)*4)
      if q in vt[l]:
        for s in np.linspace(q[0]+.14,q[1]-.14,int((q[1]-q[0])/.2)): cx(M,p(s-.012,q[2],-.16),p(s+.012,q[3],-.13),C['metal'],0,(.2,.19,.15),.7,0,'xXzZ')
  for x in(-9.2,-3.1,3.1,9.2): # colunas da frente
    M.cil(x,0,d/2+1.5,.42,h-.5,16,C['liso'],(.93,.91,.86),0);M.caixa(x-.6,0,d/2+.9,x+.6,.3,d/2+2.1,C['concreto3'],0,(1,)*3,.9,1);M.caixa(x-.55,h-.5,d/2+.95,x+.55,h-.2,d/2+2.05,C['concreto3'],0,(1,)*3,.9,0);M.bloco(x,d/2+1.5,.45,.45,0,h)
  M.caixa(-w/2,h-.2,d/2-.02,w/2,h+.9,d/2+2.3,C['concreto3'],0,(1.0,.98,.93),.95,1);M.bloco(0,d/2+1.1,w/2,1.2,h-.2,h+.9)
  cvx=[(-4.2,1.25),(4.2,1.25)];M.caixa(-4.4,h-.02,d/2+2.3,4.4,h+.74,d/2+2.36,C['liso'],0,(.10,.22,.34),.95,0)
  L={'B':('##### ','#   # ','####  ','#   # ','##### '),'A':(' ###  ','#   # ','##### ','#   # ','#   # '),'N':('#   # ','##  # ','# # # ','#  ## ','#   # '),'C':(' #### ','#     ','#     ','#     ',' #### '),'O':(' ###  ','#   # ','#   # ','#   # ',' ###  ')}
  e=.105;x0=-15*e
  for i,c in enumerate('BANCO'):
    for j,r in enumerate(L[c]):
      for k,g in enumerate(r):
        if g=='#': a=x0+(i*6+k)*e;M.caixa(a,h+.10+(4-j)*e,d/2+2.36,a+e,h+.10+(5-j)*e,d/2+2.42,C['liso'],0,(1.9,1.8,1.5),.97,0,'xXyYZ')
  for i in range(3): M.caixa(-w/2+1,-.45+.0,d/2+2.3+i*.34,w/2-1,.0-i*.15,d/2+2.3+(i+1)*.34,C['concreto3'],0,(1,)*3,.9,1,'xXYZ')
  M.caixa(-w/2,-.5,d/2,w/2,0,d/2+2.3,C['concreto3'],0,(1,)*3,.85,1,'xXYZ');M.bloco(0,d/2+1.15,w/2,1.15,-.5,0,0)
  for i in range(2): M.bloco(0,d/2+2.47+i*.34,w/2-1,.17,-.6,-.15*(i+1),0)
  # piso e teto
  for i in range(8):
    for j in range(6): a0,a1=-w/2+t+(w-2*t)*i/8,-w/2+t+(w-2*t)*(i+1)/8;b0,b1=-d/2+t+(d-2*t)*j/6,-d/2+t+(d-2*t)*(j+1)/6;M.quad([(a0,.01,b1),(a1,.01,b1),(a1,.01,b0),(a0,.01,b0)],C['ceramica'],[(a0/2,b1/2),(a1/2,b1/2),(a1/2,b0/2),(a0/2,b0/2)],0,(1.05,1.0,.94),(.40,)*4);M.quad([(a0,h-.15,b0),(a1,h-.15,b0),(a1,h-.15,b1),(a0,h-.15,b1)],C['liso'],[(a0/2,b0/2),(a1/2,b0/2),(a1/2,b1/2),(a0/2,b1/2)],0,(.95,)*3,(.36,)*4);(M.caixa((a0+a1)/2-.6,h-.22,(b0+b1)/2-.12,(a0+a1)/2+.6,h-.15,(b0+b1)/2+.12,C['liso'],0,(2.5,2.4,2.2),.5,0) if (i+j)%2 else None)
  M.bloco(0,0,w/2,d/2,h-.15,H)
  def parede(x0,z0,x1,z1,ab=None,alt=None): # divisória de dentro com vão
    al=alt or h-.15;L_=[(x0,z0,x1,z1,0,al)]
    if ab: a,b=ab;L_=[(x0,z0,a,z1,0,al),(b,z0,x1,z1,0,al),(a,z0,b,z1,2.3,al)] if x1-x0>z1-z0 else [(x0,z0,x1,a,0,al),(x0,b,x1,z1,0,al),(x0,a,x1,b,2.3,al)]
    for q in L_: M.caixa(q[0],q[4],q[1],q[2],q[5],q[3],C['liso'],0,(.70,.74,.72),.36,0);M.bloco((q[0]+q[2])/2,(q[1]+q[3])/2,(q[2]-q[0])/2,(q[3]-q[1])/2,q[4],q[5],0)
  parede(-w/2+t,-3.1,-2.0,-2.9,(-9.5,-8.1));parede(-2.0,-3.1,5.5,-2.9,(.3,1.9));parede(5.5,-3.1,w/2-t,-2.9,(8.2,9.6));parede(-2.1,-d/2+t,-1.9,-3.1);parede(5.4,-d/2+t,5.7,-3.1)
  M.caixa(8.2,0,-3.1,9.7,0.01,-2.9,C['ceramica']) if 0 else None
  for a,b in((-6.6,-1.6),(-.2,7.2)): # balcão dos caixas com vidro
    M.caixa(a,0,-.35,b,1.08,.25,C['madeira2'],0,(.72,.6,.5),.34,0);M.caixa(a-.05,1.08,-.42,b+.05,1.14,.34,C['concreto3'],0,(.5,.5,.52),.42,0);M.bloco((a+b)/2,-.05,(b-a)/2,.34,0,1.14,1)
    for s in np.arange(a,b+.01,1.25): M.caixa(s-.03,1.14,-.03,s+.03,2.2,.03,C['metal'],0,(.7,.7,.72),.45,0)
  M.obj+=[[n_,x,0,z,r,110] for n_,x,z,r in(('cadeira',-10.6,3,1.6),('cadeira',-10.6,4.2,1.6),('cadeira',-10.6,5.4,1.6),('cadeira',10.8,3,-1.6),('cadeira',10.8,4.2,-1.6),('mesa_jantar',9.4,-.5,0),('mesa_jantar',-11,-6,1.57),('criado2',-11.9,-8,0),('utilidade',-4,-8,0),('utilidade2',-5.5,-8.2,0),('caixamilitar',1.2,-7,.4),('caixamilitar',3.4,-7.6,.1),('caixote',2.2,-5.2,.2),('caixa_papelao',0,-8,.5),('mesa_jantar',9,-6.5,0),('cadeira_est',9,-7.5,0),('cadeira_est',-10.2,-6.4,1.6),('latalixo',-7.3,2.2,0),('poltrona',11.6,7,-2.2))]
  # porta do cofre (aberta) no vão da sala do meio
  M.caixa(-1.3,0,-3.35,.28,2.35,-3.12,C['metal'],0,(.62,.64,.66),.4,0)
  M.itens=[[-9.2,.02,-6.5],[3.2,.02,-6.0],[9.6,.02,-5.2],[-4.0,.02,-6.0],[0,.02,4.6],[7.6,.02,5.6]]
  for l in 'FTDE': # andares de cima
    o,u,W=ladoDe(l,w,d);o=V(*o);u=V(*u);n_=np.cross(u,(0,1,0));k=round(W/2.9);cw=W/k;M.ret(o+V(0,h,0),u*W,(0,H-h,0),C['ladrilho'],0,(.8,.78,.74),None,2)
    for j in range(n):
      y=h+j*3.1;F=[((i+.5)*cw-.62,(i+.5)*cw+.62,y+.75,y+2.55) for i in range(k)];M.parede(o,u,W,y,y+3.1,C['ladrilho'],0,(.82,.80,.76),F,0)
      for q in F: janelas(M,o,u,n_,*q,R,.62,(0,.7,0),(.2,.18,.14),.24);M.ret(o+u*q[0]+V(0,q[2],0)+n_*.03,u*1.24,(0,1.8,0),C['vidro'],0,(R.uniform(.28,.62),.7,1.2),.8,2)
      cx(M,o+V(0,y-.1,0)-u*.05,o+u*(W+.05)+V(0,y+.08,0)+n_*.14,C['concreto3'],0,(1,)*3,.92)
    cx(M,o-u*.3+V(0,H,0)-n_*.3,o+u*(W+.3)+V(0,H+.9,0)+n_*.35,C['concreto3'],0,(1,.98,.94),.95,1)
  # vão para a sala do cofre e para a da direita: abre a divisória de trás
  M.ret((-w/2,H,d/2),(w,0,0),(0,0,-d),C['cimento'],0,(.82,)*3,.98,1);r=M.pronta(w,d);return r
# ---- chão da rua ----
def calcada(w,d,rebaixo=()): # quarteirão inteiro levantado 15 cm, com guia
  M=Malha();h=.15;M.caixa(-w/2,-.6,-d/2,w/2,h,d/2,C['concreto3'],0,(.9,.9,.88),.9,1,'xXzZ');b=.32;k=4.
  def piso(x0,z0,x1,z1,cam,cor):
    nx,nz=max(1,round((x1-x0)/12)),max(1,round((z1-z0)/12));e=ESC[cam]
    for i in range(nx):
      for j in range(nz): a0,a1,b0,b1=x0+(x1-x0)*i/nx,x0+(x1-x0)*(i+1)/nx,z0+(z1-z0)*j/nz,z0+(z1-z0)*(j+1)/nz;M.quad([(a0,h,b1),(a1,h,b1),(a1,h,b0),(a0,h,b0)],cam,[(a0/e,-b1/e),(a1/e,-b1/e),(a1/e,-b0/e),(a0/e,-b0/e)],0,cor,(.95,)*4,1)
  for a in((-w/2,-d/2,w/2,-d/2+b),(-w/2,d/2-b,w/2,d/2),(-w/2,-d/2+b,-w/2+b,d/2-b),(w/2-b,-d/2+b,w/2,d/2-b)): piso(*a,C['concreto3'],(1.0,)*3)
  for a in((-w/2+b,-d/2+b,w/2-b,-d/2+k),(-w/2+b,d/2-k,w/2-b,d/2-b),(-w/2+b,-d/2+k,-w/2+k,d/2-k),(w/2-k,-d/2+k,w/2-b,d/2-k)): piso(*a,C['ladrilho'],(.62,.61,.58))
  piso(-w/2+k,-d/2+k,w/2-k,d/2-k,C['cimento'],(.85,.84,.80));M.bloco(0,0,w/2,d/2,-.6,h,0);return M.pronta(w,d)
def pintura(R_,w,d): # faixa branca no asfalto
  M=Malha()
  for a in R_: M.quad([(a[0],.02,a[3]),(a[2],.02,a[3]),(a[2],.02,a[1]),(a[0],.02,a[1])],C['reboco'],[(a[0]/2.4,a[3]/2.4),(a[2]/2.4,a[3]/2.4),(a[2]/2.4,a[1]/2.4),(a[0]/2.4,a[1]/2.4)],0,a[4] if len(a)>4 else (1.05,1.05,1.0),(.9,)*4,1)
  return M.pronta(w,d)
def posteAlto(H=8.5,br=2.2,dup=False,cor=(.34,.36,.37),luzc=(2.5,2.1,1.3)):
  M=Malha();M.caixa(-.22,-.5,-.22,.22,.35,.22,C['concreto3'],0,(.9,)*3,.9,1);M.cil(0,.35,0,.10,H-.35,8,C['metal'],cor,1,.055,False)
  for s in((1,-1) if dup else (1,)): tubo(M,(0,H-.1,0),(0,H+.25,br*.55*s),.045,cor);tubo(M,(0,H+.25,br*.55*s),(0,H+.3,br*s),.04,cor);a,b=sorted((br*s-.35*s,br*s+.35*s));M.caixa(-.16,H+.24,a,.16,H+.36,b,C['metal'],0,(.7,.72,.72),.9,1);M.caixa(-.12,H+.215,a+.05,.12,H+.24,b-.05,C['liso'],0,luzc,1,1)
  M.bloco(0,0,.15,.15,-.5,H);return M.pronta(.5,.5)
def semaforo():
  M=Malha();M.cil(0,-.4,0,.09,5.9,8,C['metal'],(.25,.27,.26),1,.07,False);tubo(M,(0,5.4,0),(0,5.5,4.2),.05,(.25,.27,.26))
  for z in(2.6,4.1):
    M.caixa(-.17,4.55,z-.17,.13,5.5,z+.17,C['metal'],0,(.07,.08,.07),.8,1)
    for k,c in enumerate(((.25,.9,.35),(.35,.3,.1),(2.4,.35,.25))): M.quad([(-.175,4.66+k*.3,z-.1),(-.175,4.66+k*.3,z+.1),(-.175,4.86+k*.3,z+.1),(-.175,4.86+k*.3,z-.1)],C['liso'],[(0,0),(.1,0),(.1,.1),(0,.1)],0,c,(1,)*4,0)
  M.bloco(0,0,.12,.12,-.4,5);return M.pronta(.3,.3)
def ponto(): # ponto de ônibus
  M=Malha();g=(.30,.32,.34)
  for x in(-1.9,1.9): M.caixa(x-.05,0,-.6,x+.05,2.5,-.5,C['metal'],0,g,.85,1);M.bloco(x,-.55,.07,.07,0,2.5,2)
  M.caixa(-2.15,2.5,-.8,2.15,2.6,.9,C['metal'],0,(.62,.64,.64),.9,1);M.ret((-1.85,.35,-.55),(3.7,0,0),(0,1.9,0),C['vidro'],0,(.5,.8,1.0),.9);M.ret((1.85,.35,-.56),(-3.7,0,0),(0,1.9,0),C['vidro'],0,(.5,.8,.95),.8);M.bloco(0,-.55,1.9,.03,.35,2.25,2)
  M.caixa(-1.6,.42,-.45,1.1,.50,-.05,C['madeira2'],0,(.8,.7,.6),.8);M.bloco(-.25,-.25,1.35,.2,0,.5,1)
  for x in(-1.4,.9): M.caixa(x-.03,0,-.28,x+.03,.42,-.22,C['metal'],0,g,.8)
  M.caixa(1.93,.5,-.45,2.0,2.1,.65,C['metal'],0,g,.85);placa(M,0,2.66,-.1,1.6,.5,R_P[0]) if 0 else None;M.bloco(0,0,2.15,.85,2.5,2.6,2);return M.pronta(4.3,1.8)
def parapeito(w=6): # mureta da beira do cais
  M=Malha();M.caixa(-w/2,-9,-.6,w/2,.0,.6,C['concreto2'],4,(.7,.7,.68),None,1);M.caixa(-w/2,-.02,-.62,w/2,.02,.62,C['concreto3'],0,(.95,)*3,.9,1,'Y');M.caixa(-w/2,-.25,.6,w/2,.0,.72,C['metalferr'],0,(.8,.7,.2),.8,0)
  for x in(-w/2+.8,w/2-.8): M.cil(x,-1.5,.72,.28,1.2,10,C['liso'],(.05,.05,.055),0);M.cil(x+.9,0,-.15,.17,.42,10,C['metalferr'],(.45,.42,.4),0,.24);M.bloco(x+.9,-.15,.2,.2,0,.42,2)
  M.bloco(0,0,w/2,.6,-9,.02,0);return M.pronta(w,1.2)
def alambrado(w=6,h=2.6):
  M=Malha();M.caixa(-w/2,-.8,-.1,w/2,.3,.1,C['concreto2'],0,(.8,)*3,None,1)
  for x in(-w/2,0,w/2-.07): M.caixa(x,.3,-.035,x+.07,h,.035,C['metal'],0,(.55,.57,.57),.85,1)
  for s in(1,-1): M.ret((-w/2*s,.3,.0),(w*s,0,0),(0,h-.35,0),C['grade'],0,(.62,.66,.66),.85,1)
  tubo(M,(-w/2,h,0),(w/2,h,0),.03,(.55,.57,.57));M.bloco(0,0,w/2,.08,-.8,h,2);return M.pronta(w,.2)
def pecas(T):
  E=['mod','res','esc','ant'];D=[(18,16,7),(16,15,10),(20,16,9),(15,14,5),(22,16,12),(17,15,14),(24,17,8),(14,14,6),(19,16,16),(16,16,4),(21,15,6),(18,17,11)]
  for i,(w,d,n) in enumerate(D): T[f'torre{i}']=torre(300+i,w,d,n,E[i%4],'FTDE' if i%3==0 else 'FDE');T[f'torre{i}']['dist']=0
  T['bancog']=banco();T['semaf']=semaforo();T['ponto']=ponto();T['posteA']=posteAlto();T['posteB']=posteAlto(11,2.6,True,(.5,.52,.5),(2.2,2.4,2.5));T['parap']=parapeito();T['alamb']=alambrado()
  T['fxped']=pintura([(-4.6+i*1.15,-1.6,-4.6+i*1.15+.55,1.6) for i in range(9)],10,3.2);T['fxpedA']=pintura([(-8.6+i*1.15,-1.8,-8.6+i*1.15+.55,1.8) for i in range(16)],18,3.6);T['fxtra']=pintura([(-.07,-1.5,.07,1.5,(1.15,1.0,.55)),(-.07,3.,.07,6,(1.15,1.0,.55))],.2,9);T['fxlin']=pintura([(-.07,-4.5,.07,4.5)],.2,9)
