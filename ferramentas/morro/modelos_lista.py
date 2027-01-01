# nome: (monta, triângulos por nível, lado da textura principal)
g=math.pi
LISTA={
 'cama_casal':(lambda:cama((.45,.10,.12),(.69,.92,.95)),(3200,700,120),768),'cama_solt':(lambda:cama((.13,.24,.48),(.48,.86,.95)),(2600,600,110),512),
 'sofa1':(lambda:rot(le(K('SheenWoodLeatherSofa'),False,1),0),(7000,1600,200),768),'sofa2':(lambda:veludo((.36,.08,.10)),(3000,700,120),768),
 'roupeiro':(lambda:aws('Wardrobe_01',0,(1,.93,.85)),(1800,400,60),512),'geladeira':(lambda:geladeira((.90,.90,.88)),(3000,600,80),256),'geladeira2':(lambda:geladeira((.55,.09,.08)),(3000,600,80),256),
 'fogao':(fogao,(4200,900,100),256),'pia':(pia,(5200,1100,120),256),'lavadora':(lambda:pinta(sim('washer_front_load'),claro),(3000,700,80),256),'micro':(lambda:sim('microwave_countertop'),(1600,300),256),
 'mesa_jantar':(lambda:aws('KitchenTable_01',g/2,(.72,.95,1.05)),(756,200),384),'mesa_red':(lambda:aws('BalconyTable_01',0,(1.6,1.78,1.6)),(308,120),256),'cadeira_est':(lambda:aws('ChairA_01'),(1400,300,60),384),
 'rack':(rack,(700,200),384),'criado2':(lambda:aws('NightStand_01',0,(.62,.8,.8)),(616,160),256),'prat0':(lambda:estante(3,False),(6500,1500,200),256),'prat1':(lambda:estante(8,True),(6500,1500,200),256),
 'cad0':(mono,(2600,600,100),512),'cad1':(lambda:mono((.88,.60,.05)),(2600,600,100),384),'cad2':(lambda:mono((.62,.05,.05)),(2600,600,100),384),
 'mesab0':(lambda:mesabar((.90,.62,.05)),(3000,700,100),64),'mesab1':(lambda:mesabar((.88,.88,.86)),(3000,700,100),64),'mesab2':(lambda:mesabar((.62,.05,.05)),(3000,700,100),64),
 'garrafa':(lambda:garrafa(0,0,0),(560,120),32),'lata':(lambda:[torno([(0,0),(.028,0),(.033,.006),(.033,.112),(.027,.122),(0,.12)],(.65,.06,.05),16,.3,.4)],(160,60),32),
 'freezer':(lambda:rot([q for q in le(K('CommercialRefrigerator'),False,1) if q['al']>.6],0),(5000,1200,150),768),
 'lixeira0':(lambda:pinta(sim('wheelie_bin_120l'),lambda c:np.array((.06,.26,.12)) if c[1]>c[0]+.02 else c),(2800,600,80),128),'lixeira1':(lambda:pinta(sim('wheelie_bin_120l'),lambda c:np.array((.06,.16,.42)) if c[1]>c[0]+.02 else c),(2800,600,80),128),
 'cacamba':(lambda:veste(rot(le(G('dumpster','dumpster'),True,1),0,.0275),f'{X}/gz/dumpster/materials/textures/Dumpster_Diffuse.png'),(1800,400,60),512),'bloco':(lambda:rot(le(G('cinder_block','cinder_block'),True,1),0,.0245),(400,60),256),
 'caixaplast':(lambda:sim('tote_attached_lid'),(1600,300,40),128),'caixa2':(lambda:sim('parcel_box_12x9x6',0,1.35),(600,60),384),'bananas':(lambda:rot(le(L_('bananas'),False,1),0),(1800,300),256),
 'moto_cg':(lambda:rot(le(V('motorcycles/moto_hero_splendor'),False,1),0),(8500,2000,320),1024),'moto_pulsar':(lambda:rot(le(V('motorcycles/moto_bajaj_pulsar'),False,1),0),(8500,2000,320),768),'moto_biz':(lambda:rot(le(V('motorcycles/moto_honda_activa'),False,1),0),(8000,1800,300),768),
 'moto_rx':(lambda:rot(le(V('motorcycles/moto_yamaha_rx100'),False,1),0),(8500,2000,320),768),'moto_mobi':(lambda:rot(le(V('motorcycles/moto_tvs_xl'),False,1),0),(8500,2000,320),640),
 'carro0':(lambda:rot(le(V('retro_cars/retro_maruti_800'),False,1),0,1.06),(9000,2200,400),1024),'carro1':(lambda:rot(le(V('retro_cars/retro_maruti_omni'),False,1),0,1.1),(9000,2200,400),1024),'carro2':(lambda:rot(le(V('trucks/truck_delivery_van'),False,1),0),(9000,2200,400),1024),
}
