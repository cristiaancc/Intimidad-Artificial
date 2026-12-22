/* Fichas de los artefactos. Textos deducidos de las capas, piezas y materiales de cada modelo de Rhino. */
window.ARTEFACTOS = [
  {
    key: 'P01', nombre: 'Rescoldo',
    secuencia: [
      ['Nuevos forjados', /^forjado [234]|esperas/i],
      ['Cápsulas y estructura de pilares', /c[aá]psula|costilla|nervio|^aro|collar|marco|bancada|anclaj|chapa|tuerca|junta|plataforma|metal|vidrio|rack/i],
      ['Huecos y pasos en los forjados', /camisas de paso/i],
      ['Instalaciones envolventes', /^ida|retorno|^agua|potencia/i],
      ['Relleno de hormigón', /hormig[oó]n relleno|hormig[oó]n esquina|encofrado/i]
    ],
    fusion: 'Cobijera × servidores en rack',
    texto: 'Convierte varias plantas de Higueras en un cubo macizo. Primero se retiran las losas originales y la escalera sur y se vuelven a hacer los forjados: forjado unidireccional de 278 viguetas E05 y 1.683 bovedillas E06, con capa de hormigón in situ, zunchos, vigas planas, brochales, ábacos y macizados, y las esperas de acero corrugado E08–E09 en la esquina. Después se instalan las cápsulas, de cáscara fucsia (0,30) forradas con una piel interior, junto con su estructura de pilares: costillas, nervios, aros y collarines pintados en gris sobre bancadas galvanizadas, con 25 anclajes, 36 chapas, 36 tuercas y juntas de EPDM, plataforma de tramex, marco, vidrio y rack. A continuación se abren huecos en los forjados para que quepan las cápsulas, con 234 camisas de paso de inox. Todo se envuelve con el sistema de instalaciones: circuitos de ida y retorno (15 + 15 tramos), agua y línea de potencia. Por último, el cubo se rellena de hormigón, que se abre en la cara sur, con el encofrado de la esquina.',
    datos: [['1.683', 'bovedillas E06'], ['278', 'viguetas E05'], ['234', 'camisas de paso']]
  },
  {
    key: 'P02a', nombre: 'Las Plañideras',
    fusion: 'Rociadoras × cuba dieléctrica H03 y central térmica H06',
    texto: 'Un recinto que se apoya en la cuba dieléctrica H03 y la central térmica H06 (fuera de esta vista). Sobre una membrana impermeable, una capa drenante y el sustrato se extiende una pradera de césped con musgo, hojas y briznas, recorrida por agua superficial. Dos muros curvos de ladrillo y arcilla, aparejados con huecos, cierran el espacio, y una cortina translúcida cilíndrica delimita la zona de rocío. Del techo cuelga un carril de 8 tramos y una red de tuberías: primario, retorno y consumo de la central, tres ramales de riego y dos de drenaje, que alimentan el rociador de inox. El suelo técnico se resuelve con tramex galvanizado, con piezas de inox y tornillería de fijación.',
    datos: [['5,5 × 5,5 m', 'en planta'], ['8', 'tramos de carril'], ['3 + 2', 'ramales de riego y drenaje']]
  },
  {
    key: 'P03', nombre: 'Savia',
    fusion: 'Linfa × central térmica H06',
    texto: 'Un andamio de cultivo que atraviesa varias plantas por cortes abiertos en los forjados, con bordes de rotura y armaduras vistas. Se apoya sobre husillos y placas base y se ancla al forjado; montantes con rosetas, largueros, travesaños y diagonales galvanizados forman las plataformas de tramex con barandillas, rodapiés y escalera de andamio. Junto a él, 18 arcos de acero negro con nervios, montantes, brochales y cunas, unidos por 24 nudos tubulares, sostienen los bancales; un pórtico galvanizado con diagonales, riostras y 18 tensores arriostra el conjunto. El agua recorre todo el artefacto: tres paraguas captadores E21 y una cubierta de policarbonato recogen la lluvia, que baja a una cuba de duelas E28, pasa por el filtro E33 y por filtros, UV y bombas, se acumula en 16 depósitos de inox y se reparte por colectores, tuberías de solución nutritiva, agua tratada, agua caliente y retorno. Abajo crecen canales NFT, mesas, bandejas y jardineras con sustrato de coco, tallos entutorados, hojas y brotes bajo luminarias de cultivo; rociadores y nebulizadores producen bruma, cascadas y láminas de agua.',
    datos: [['16', 'depósitos de inox'], ['18', 'arcos de acero'], ['45', 'tramos de colector']]
  },
  {
    key: 'P04', nombre: 'Lo Vello',
    fusion: 'Lo Vello · patio de Higueras',
    texto: 'No construye estructura: remueve el patio de Higueras y lo deja crecer. Sobre una capa de tierra, con una zona de humedad que llega desde Savia, se distribuyen 77 sauces con su follaje y 85 grupos de ramas, 89 matas de juncos y 78 de musgo. Entre ellas, doce masas de cada especie herbácea: avena, pasto seco, espigas, hierbas, inflorescencias, amapolas, flores amarillas y salvia. El resultado es una pelusa vegetal sin orden que ocupa el patio de punta a punta.',
    datos: [['64 × 45 m', 'de patio'], ['77', 'sauces'], ['89', 'matas de juncos']]
  },
  {
    key: 'P05', nombre: 'Adra',
    fusion: 'Andecha × HABBO',
    texto: 'Un taller vertical que ocupa el hueco de un forjado roto, desde el sótano hasta la planta baja, con sus armaduras oxidadas a la vista. Puntales y anclajes apean el borde; un andamio de tubo lacado blanco con grapas, husillos y tablones de pino sube entre plantas, y cerchas, montantes y vigas de celosía sostienen 4 raíles con carro, motor y polipasto. Una celosía de andamio rojo con malla electrosoldada lleva macetas de hormigón y enredaderas. Lo cubren un toldo, una malla de sombreo y 20 velas de sombra atirantadas con cable. Las instalaciones son de obra: 8 placas solares, embudos de lluvia que llenan depósitos IBC, un bajante de escombros de 15 tramos hacia su saca, cuadro eléctrico y 36 cuadros de obra, bandejas, cables, focos LED y 104 guirnaldas. Alrededor se ordenan los talleres (mesas, herramientas, torno de cerámica, serigrafía, telar de tiras recicladas, tintes naturales, mural colectivo) y las escenas de recuperación: desmontaje de muebles, clasificación de metales, criba de escombros, secadero de madera, biotrituradora, lijado, textiles y banco de reparación.',
    datos: [['8', 'placas solares'], ['20', 'velas de sombra'], ['104', 'guirnaldas']]
  },
  {
    key: 'P06', nombre: 'Hilio',
    fusion: 'Umbral × sala lineal H02',
    texto: 'Una cubierta textil suspendida sobre la sala lineal H02 (fuera de esta vista). 16 pilares metálicos con 10 refuerzos y perfiles sobre el forjado, y 15 pórticos galvanizados sobre 21 placas con pernos de inox, forman la base; cuatro mástiles atirantados con tirantes, horquillas y tensores la levantan. Cuatro arcos principales y dieciséis secundarios dan forma a una doble membrana, 18 paños calabaza y 18 fuego, cosida con cincha y reforzada con lona, tensada en su perímetro por 16 cables de borde con casquillos naranjas. Lengüetas de tela blanca quedan libres al viento y 16 lamas de malla de sombra filtran la luz. Por debajo, 10 conductos de expulsión con sus soportes, un aro de impulsión, rejillas, bridas y conductos flexibles llevan el aire caliente de la sala hasta las membranas.',
    datos: [['36', 'paños de membrana'], ['20', 'arcos'], ['10', 'conductos de expulsión']]
  },
  {
    key: 'P07', nombre: 'Estanciera',
    fusion: 'Estanciera × cabina exoestructural H05 y nodo de red H08',
    secuencia: [
      ['Anclajes a Higueras', /anclaj/i],
      ['Estructura metálica', /^estructura$/i],
      ['Mesetas, escaleras y puentes', /^mesetas$|^escaleras$|^caracol$|puente escalonado|escalera a ninguna/i],
      ['Barandillas y mallas', /barandill|^mallas$/i],
      ['Pavimento cerámico y azulejos', /paviment|azulej/i],
      ['Estancias', /banco|coj[ií]n|biombo|grada|corro|cartel|nido sin salida/i],
      ['Columpios y juego', /columpio|cuerda/i]
    ],
    texto: 'Un paisaje de mesetas y escaleras que se enreda con la cabina exoestructural H05 y el nodo de red H08 (fuera de esta vista). 120 anclajes galvanizados fijan a Higueras una estructura metálica de 77 piezas pintada en azul claro, sobre la que se apoyan 39 mesetas a distintas alturas, 20 tramos de escalera, una escalera de caracol, un puente escalonado y una escalera a ninguna parte. 36 barandillas y 36 mallas galvanizadas cierran los bordes, y el suelo se reviste de pavimento cerámico y azulejo blanco y azul. Sobre las mesetas se reparten doce estancias, del salón del patio a la cubierta, pasando por el balcón de lectura, la esquina de la merienda, el mirador norte con su cartel, las gradas de la terraza noreste, el balcón del sol, la cascada este o la esquina del juego, con bancos mirador de madera pintada, cojines, biombos y corros. Lo completan un nido sin salida, columpios de cuerda, un columpio de aro y nido y una cuerda con disco.',
    datos: [['39', 'mesetas'], ['12', 'estancias'], ['120', 'anclajes']]
  },
  {
    key: 'P08', nombre: 'Diáspora',
    fusion: 'Antropocoria · cubierta de Higueras',
    texto: 'Una pradera sonora sobre la cubierta. Bancales de tierra sostienen césped, pastizal, espigas y flores, y una colina con estructura galvanizada levanta el terreno; pasarelas de madera sobre estructura galvanizada la recorren. Sobre 30 bancadas, placas y pernos se alzan 14 mástiles nuevos, 11 grúas violetas y 5 grúas de taller, atirantadas con cables, horquillas, tensores y casquillos, con costillas galvanizadas que sostienen las telas fuego, crema y calabaza, cosidas con cincha y caladas con malla de sombra. De ellas cuelgan 12 órganos y flautas de bambú atados con cáñamo, carillones cromados y 16 tubos de polen. Un escenario de tablero ocupa el centro; 40 uniones de inox resuelven los encuentros.',
    datos: [['14', 'mástiles'], ['16', 'grúas'], ['12', 'órganos de bambú']]
  }
];
