// Arsenal: nomes próprios, números e afinação de cada arma. Os modelos usam escala 2x (0,5 na tela).
export const RAR=['Comum','Rara','Épica','Lendária'],RCOR=['#c9c4b6','#3fa7e8','#b56bff','#ffb43a'],RCOR3=[[.55,.53,.48],[.10,.38,.85],[.48,.18,.95],[1,.48,.06]];
export const MUN={leve:{nome:'Leve',max:300,lote:60},medio:{nome:'Médio',max:300,lote:60},pesado:{nome:'Pesado',max:50,lote:12},cartucho:{nome:'Cartucho',max:60,lote:14}};
// dano: corpo; cab: multiplicador de cabeça; cad: tiros por minuto; vel: m/s; q: queda de dano [início, fim, mínimo]
export const ARM={
  p226:{nome:'Cascavel P9',tipo:'Pistola',mun:'leve',dano:25,cab:1.9,cad:420,auto:false,pente:15,rec:1.55,recV:1.9,vel:380,q:[18,55,.55],esp:[.6,2.0],rx:.35,ry:1.05,vol:2.2,zoom:1.22,ads:.15,mov:1,som:'pistola',peso:.8,mira:{y:.1445,z:.66},quad:[.25,-.285,-.84],alc:45},
  m1911:{nome:'Veterana .45',tipo:'Pistola',mun:'leve',dano:36,cab:2,cad:320,auto:false,pente:8,rec:1.6,recV:1.95,vel:270,q:[20,60,.6],esp:[.55,2.1],rx:.5,ry:1.55,vol:2.6,zoom:1.22,ads:.16,mov:1,som:'pistola2',peso:.85,mira:{y:.1385,z:.66},quad:[.25,-.28,-.84],alc:45},
  mp5a5:{nome:'Surucucu 9',tipo:'Submetralhadora',mun:'leve',dano:21,cab:1.5,cad:810,auto:true,pente:30,rec:2.0,recV:2.5,vel:400,q:[20,65,.5],esp:[.75,2.6],rx:.34,ry:.50,vol:1.5,zoom:1.28,ads:.18,mov:.98,som:'smg',peso:.9,mira:{y:.2415,z:.54},quad:[.25,-.37,-.80],braco:[.02,-.25,.18],alc:60},
  m4a1:{nome:'CR-4 Carcará',tipo:'Fuzil',mun:'medio',dano:27,cab:1.6,cad:760,auto:true,pente:30,rec:2.1,recV:2.7,vel:820,q:[45,160,.62],esp:[.35,3.2],rx:.36,ry:.62,vol:1.9,zoom:1.38,ads:.22,mov:.95,som:'fuzil',peso:1,mira:{y:.2515,z:.60},quad:[.26,-.385,-.88],aro:.040,alc:140},
  ak47:{nome:'Jagunço 7.62',tipo:'Fuzil',mun:'medio',dano:34,cab:1.6,cad:600,auto:true,pente:30,rec:2.3,recV:2.95,vel:715,q:[45,170,.66],esp:[.45,3.5],rx:.55,ry:.92,vol:2.5,zoom:1.36,ads:.25,mov:.93,som:'fuzil2',peso:1.1,mira:{y:.1085,z:-.10},quad:[.25,-.245,-.46],braco:[.05,-.42,.42],alc:140},
  scarl:{nome:'Boitatá S-L',tipo:'Fuzil',mun:'medio',dano:30,cab:1.65,cad:620,auto:true,pente:30,rec:2.15,recV:2.75,vel:870,q:[60,190,.7],esp:[.26,3.3],rx:.30,ry:.66,vol:2.0,zoom:1.42,ads:.24,mov:.94,som:'fuzil3',peso:1.05,mira:{y:.2625,z:.60},quad:[.26,-.39,-.90],aro:.036,alc:165},
  shotgun:{nome:'Berro 12',tipo:'Escopeta',mun:'cartucho',dano:12,cab:1.35,cad:72,auto:false,pente:6,rec:.52,recV:.52,porBala:true,vel:380,q:[8,28,.18],esp:[2.6,3.4],bagos:9,rx:1.3,ry:4.2,vol:5,zoom:1.18,ads:.2,mov:.95,som:'escopeta',bomba:true,peso:1.1,mira:{y:.158,z:.62,x:.0206,ry:-.0355},quad:[.24,-.31,-.78],braco:[0,-.12,.05],alc:26},
  vss:{nome:'Coruja-V',tipo:'Precisão silenciosa',mun:'pesado',dano:52,cab:2,cad:330,auto:true,pente:10,rec:2.2,recV:2.7,vel:330,q:[70,200,.75],esp:[.12,4.2],rx:.4,ry:1.25,vol:2.4,zoom:3.2,luneta:true,ads:.27,mov:.93,som:'silenciada',sil:true,peso:1.05,mira:{y:.172,z:.62},quad:[.25,-.33,-.86],alc:200},
  m24:{nome:'Gavião 24',tipo:'Rifle de ferrolho',mun:'pesado',dano:92,cab:2.3,cad:46,auto:false,pente:5,rec:.62,recV:.62,porBala:true,vel:790,q:[200,400,.85],esp:[.03,6],rx:1.1,ry:4.6,vol:5,zoom:5,luneta:true,ads:.32,mov:.9,som:'sniper',ferr:true,peso:1.25,mira:{y:.17,z:.72},quad:[.25,-.31,-.72],braco:[-.12,-.42,.10],alc:320},
  awm:{nome:'Harpia .338',tipo:'Rifle de ferrolho',mun:'pesado',dano:135,cab:2.2,cad:40,auto:false,pente:5,rec:2.9,recV:3.5,vel:900,q:[300,500,.9],esp:[.02,6.5],rx:1.4,ry:5.6,vol:6,zoom:6,luneta:true,ads:.36,mov:.87,som:'sniper2',ferr:true,peso:1.4,mira:{y:.19,z:.72},quad:[.26,-.31,-.78],alc:420}};
// armas dos veículos: não caem no chão. quente: calor por tiro; kv: estrago em veículo
export const ARMV={vmetra:{nome:'Metralhadora pesada',tipo:'Veículo',dano:31,cab:1.4,cad:600,vel:560,q:[90,260,.55],esp:.55,quente:.0195,som:'metra',kv:.95},vmini:{nome:'Metralhadora do helicóptero',tipo:'Veículo',dano:17,cab:1.3,cad:1300,vel:600,q:[80,240,.5],esp:.85,quente:.0110,som:'mini',kv:.9}};
for(const k in ARMV)ARMV[k].id=k;
for(const k in ARM)ARM[k].id=k;
// raridade melhora de leve: dano, recarga e controle
export const danoDe=(a,r)=>a.dano*(1+.06*r),recargaDe=(a,r,v)=>(v?a.recV:a.rec)*(1-.05*r),coiceDe=(a,r)=>1-.07*r;
// peso no sorteio do chão por raridade mínima
export const SORTE=[['p226',10,0,1],['m1911',9,0,2],['mp5a5',15,0,3],['shotgun',12,0,3],['ak47',13,0,3],['m4a1',13,0,3],['scarl',7,1,3],['vss',5,1,3],['m24',7,1,3],['awm',1.2,3,3]];
