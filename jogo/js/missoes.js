// As missões do modo história: nome, roteiro, falas, luz e quem manda em cada lugar. O mapa de cada uma está em dados/<pre>.json.
import {MIS} from './nucleo.js';
export const MISSOES={
1:{pre:'morro',nome:'O dono do morro',img:'missao1',desc:'Um helicóptero deixa você no alto do morro. Descubra onde o Caranguejo se esconde, derrube o chefe e desça até o asfalto.',fim:'O dono do morro caiu e você saiu vivo.',
  caps:[['Chegada ao morro','Voo, pouso e a casa azul'],['Três reféns','Solte os moradores presos'],['Quadra do Alto','Derrube o Caranguejo'],['Até o asfalto','Desça e saia vivo']],
  et:[{t:'interroga'},{t:'refem',n:3,nome:'Refém',av:'Solte os três moradores presos',livre:['c13','c14','c15']},{t:'chefe',nome:'Quadra do Alto',av:'Derrube o Caranguejo',perto:'c11',ok:'c8'},{t:'sai',nome:'Asfalto',av:'Desça até a rua e saia do morro',onda:4,falaOnda:'c9',ok:'c10'}],
  chefe:{nome:'Caranguejo',fala:['k1','k2'],meio:'k4',resto:'k3',cor:[.05,.05,.06]},intro:'heli',
  planos:[{p:[-40,64,262],o:[14,52,60],d:[1.6,.05,-.4],t:22},{p:[150,120,150],o:[-10,60,20],d:[-.4,.1,-1.6],t:20}]},
2:{pre:'mata',nome:'Mata fechada',img:'missao2',desc:'A quadrilha tem uma pista de pouso escondida na mata. Ache o acampamento, exploda os depósitos e não deixe o Jibóia fugir.',fim:'A pista acabou e o Jibóia não voa mais.',
  caps:[['Chegada na mata','Ache o mapa no acampamento'],['Três depósitos','Exploda o combustível deles'],['Pista clandestina','Derrube o Jibóia'],['Descida do rio','Chegue até o barco']],
  et:[{t:'pega',nome:'Acampamento',av:'Ache o mapa da quadrilha',acao:'Pegar o mapa',perto:'n3',ok:'n4'},{t:'bomba',n:3,nome:'Depósito',av:'Exploda os três depósitos de combustível',acao:'Colocar a bomba',livre:['n5','n6','n7']},{t:'chefe',nome:'Pista clandestina',av:'Derrube o Jibóia',perto:'n8',ok:'n9'},{t:'sai',nome:'Barco no rio',av:'Desça até o rio e fuja',onda:4,falaOnda:'n10',ok:'n11'}],
  chefe:{nome:'Jibóia',fala:['j1','j2'],meio:'j3',resto:'j4',cor:[.10,.14,.06]},intro:'heli',voo:['n0','n1'],chegou:'n2',arm:['m4a1','p226'],amb:'mata',
  luz:{sol:[2.9,2.75,2.0],nev:[.50,.60,.55,.0062],nevSol:[.98,.95,.70,46],sh:[.80,.95,.86],ceu:[.86,.95,.90],exp:1.10},
  planos:[{p:[-60,46,150],o:[10,14,0],d:[1.4,0,-.8],t:22},{p:[120,40,-60],o:[20,12,20],d:[-1.2,0,.8],t:20}]},
3:{pre:'centro',nome:'Centro',img:'missao3',desc:'Assalto no centro da cidade. Tome o banco, solte os reféns e pegue o Doutor antes que ele saia da praça.',fim:'O centro é da cidade de novo.',
  caps:[['Avenida','Chegue até o banco'],['Três reféns','Eles estão nas lojas em volta'],['Praça da Matriz','Derrube o Doutor'],['Saída','Chegue até o bloqueio']],
  et:[{t:'pega',nome:'Banco',av:'Entre no banco e ache o rádio deles',acao:'Pegar o rádio',perto:'u3',ok:'u4'},{t:'refem',n:3,nome:'Refém',av:'Solte os três reféns',livre:['u5','u6','u7']},{t:'chefe',nome:'Praça da Matriz',av:'Derrube o Doutor',perto:'u8',ok:'u9'},{t:'sai',nome:'Bloqueio',av:'Chegue até o bloqueio do exército',onda:5,falaOnda:'u10',ok:'u11'}],
  chefe:{nome:'Doutor',fala:['d1','d2'],meio:'d3',resto:'d4',cor:[.55,.55,.58]},intro:'caminhao',voo:['u0','u1'],chegou:'u2',arm:['mp5a5','p226'],amb:'cidade',
  luz:{sol:[4.3,2.75,1.45],nev:[.80,.66,.56,.0017],nevSol:[1.35,.90,.52,70],sh:[.92,.80,.78],ceu:[1.05,.84,.76],exp:1.16},
  planos:[{p:[6,24,150],o:[0,12,20],d:[.3,.1,-1.6],t:22},{p:[-70,34,60],o:[20,8,-20],d:[1.3,0,-.6],t:20}]},
4:{pre:'porto',nome:'O porto',img:'missao4',desc:'De madrugada, no porto. Ache a lista de cargas, coloque as bombas nos contêineres, derrube o Almirante e saia antes de tudo explodir.',fim:'A carga virou fumaça e você saiu a tempo.',
  caps:[['Pelo quebra-mar','Ache a lista de cargas'],['Quatro contêineres','Coloque as bombas'],['O navio','Derrube o Almirante'],['Contagem','Saia antes da explosão']],
  et:[{t:'pega',nome:'Escritório',av:'Ache a lista de cargas',acao:'Pegar a lista',perto:'w3',ok:'w4'},{t:'bomba',n:4,quieta:true,nome:'Contêiner marcado',av:'Coloque as quatro bombas',acao:'Colocar a bomba',livre:['w5','w6','w6b','w7']},{t:'chefe',nome:'Cais do navio',av:'Derrube o Almirante',perto:'w8',ok:'w9'},{t:'sai',nome:'Portão do porto',av:'Saia antes da explosão',onda:4,falaOnda:'w10',ok:'w11',tempo:200}],
  chefe:{nome:'Almirante',fala:['l1','l2'],meio:'l3',resto:'l4',cor:[.75,.76,.80]},intro:'radio',voo:['w0','w1'],chegou:'w2',arm:['mp5a5','p226'],amb:'porto',noite:true,
  luz:{sol:[.26,.36,.58],nev:[.020,.030,.048,.0030],nevSol:[.040,.050,.070,60],sh:[.060,.074,.104],ceu:[.022,.026,.036],exp:1.55},
  planos:[{p:[-90,26,110],o:[0,8,0],d:[1.4,0,-.4],t:22},{p:[90,22,90],o:[10,10,20],d:[-1.2,0,-.5],t:20}]}
};
export const M=MISSOES[MIS];
