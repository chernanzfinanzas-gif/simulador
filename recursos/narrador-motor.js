/* narrador-motor.js · 8-dic-2026 (Carlos: «los narradores hablaban y salía un bocadillo en pantalla, deberías estudiar el modelo antiguo»; «ponte ahora»)
   Copia del narrador del simulador viejo (index-mundo.html: NARR, narrar, comentar, hablar, mostrarRotulo, libreNarrar, libreGuia, GUIA_REGLAS):
   - Andrés (narrador) dice por dónde vamos; Marga (comentarista) añade el dato del sitio 3,5 s después.
   - Cola de 5 con prioridad (alta, media, baja); no se pisan; 6 s entre frases normales; la misma frase no se repite en 20 s (60 s las de prioridad baja).
   - Bocadillo arriba en el centro, con el nombre de quien habla; voz del navegador en español (Andrés hombre, Marga mujer).
   - Cuánto hablan (normal → poca → nada → mucha): en Ajustes · Narradores (11-dic: antes con la M, que ahora abre el menú). Se guarda, con la misma clave que el viejo.
   - Sólo rodando: en pausa, en la portada o con la pestaña oculta, callados. */
window.NARRADOR = (function () {
  const NARR = { cola: [], t: 0, ult: {}, nivel: 'normal', voz: true, prioHab: 0, tCom: 0, log: [] };
  try { NARR.nivel = localStorage.getItem('simulador-narracion') || 'normal'; NARR.voz = localStorage.getItem('simulador-voz') !== '0'; } catch (e) {}
  const PRIO = { alta: 3, media: 2, baja: 1 }, UMBRAL = { mucha: 1, normal: 2, poca: 3, nada: 9 }, LOC = { N: '🎙 Andrés · narrador', C: '💬 Marga · comentarista' };
  const estado = () => { try { return window.SIM_ESTADO ? SIM_ESTADO() : { rodando: false }; } catch (e) { return { rodando: false }; } };
  const activo = () => { const s = estado(); return !!s.rodando && !s.pausa && !s.carga && !document.hidden; };
  const kmAhora = () => (window.Rodar && Rodar.km) || 0;

  /* 1-ene-2027 P224 (Carlos: «los narradores no sé si van muy coordinados con la posición en carrera»): lo que pasa en carrera esperaba su turno en la cola y se contaba hasta medio minuto después, cuando ya no era verdad. Ahora caduca: 9 s lo urgente, 6 s lo demás; y a igual importancia, primero lo último que ha pasado */
  const vida = (k, prio) => /^(C:)?grupo:/.test(k) && !window.NARRADOR_SIN_CADUCAR ? (prio === 'alta' ? 9000 : 6000) : 0;
  function narrar(prio, texto, clave, sit) {
    if (!texto || PRIO[prio] < (UMBRAL[NARR.nivel] || 2)) return;
    const k = clave || texto, ahora = Date.now(); if (NARR.ult[k] && ahora - NARR.ult[k] < (prio === 'baja' ? 60000 : 20000)) return; NARR.ult[k] = ahora;
    NARR.cola.push({ prio: PRIO[prio], texto, quien: 'N', sit: sit || null, urg: sit && sit.urg || 0, nac: ahora, vida: vida(k, prio) }); NARR.cola.sort((a, b) => b.prio - a.prio || (b.urg || 0) - (a.urg || 0)); /* N10: a igual importancia, primero el nombre del sitio por el que se pasa */ if (NARR.cola.length > 5) NARR.cola.length = 5; }
  function comentar(prio, texto, clave, cada, sit) {
    if (!texto || PRIO[prio] < (UMBRAL[NARR.nivel] || 2)) return;
    const k = 'C:' + (clave || texto), ahora = Date.now(); if (NARR.ult[k] && ahora - NARR.ult[k] < (cada || 60000)) return;
    if (prio !== 'alta' && ahora - NARR.tCom < 20000) return; NARR.ult[k] = NARR.tCom = ahora;
    NARR.cola.push({ prio: PRIO[prio], texto, quien: 'C', sit: sit || null, urg: sit && sit.urg || 0, nac: ahora, vida: vida(k, prio) }); NARR.cola.sort((a, b) => b.prio - a.prio || (b.urg || 0) - (a.urg || 0)); if (NARR.cola.length > 5) NARR.cola.length = 5; }

  /* ---- la voz (como en el viejo: se eligen por nombre; si no hay voz de hombre, a Andrés se le baja el tono) ---- */
  const sinEmojis = t => t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').trim();
  let vocesEs = null;
  function hablar(t, quien) { if (!NARR.voz || !window.speechSynthesis || !activo()) return;
    try { if (!vocesEs || !vocesEs.length) { const V = speechSynthesis.getVoices(); vocesEs = V.filter(v => /^es(-|_)ES/i.test(v.lang)).concat(V.filter(v => /^es/i.test(v.lang) && !/^es(-|_)ES/i.test(v.lang))); }
      const c = quien === 'C', u = new SpeechSynthesisUtterance(sinEmojis(t)); u.lang = 'es-ES';
      const HOMBRE = /pablo|jorge|[aá]lvaro|ra[uú]l|diego|enrique|carlos|juan|antonio|jos[eé]|dar[ií]o|gonzalo|male|hombre|masculin/i, MUJER = /helena|laura|elvira|luc[ií]a|m[oó]nica|paulina|sabina|marisol|elena|isabel|ximena|dalia|female|mujer|femenin/i;
      const vH = vocesEs.find(v => HOMBRE.test(v.name) && !MUJER.test(v.name)), vM = vocesEs.find(v => MUJER.test(v.name)) || vocesEs.find(v => v !== vH);
      const v = c ? (vM || vocesEs[0]) : (vH || vocesEs.find(x => x !== vM) || vocesEs[0]); if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = c ? 1.0 : 1.1; u.pitch = c ? 1.08 : (vH ? 0.95 : 0.6);
      /* 13-dic (Carlos: «he hecho una repetición y ahora no escucho a los narradores»): la voz de Chrome se puede quedar colgada tras cortar una frase (speaking siempre a true);
         se reanuda si está en pausa, se corta lo que lleve más de 25 s, y tras cortar se espera un momento antes de la siguiente (si no, Chrome a veces se la traga) */
      u.onend = u.onerror = () => { NARR.tHab = 0; }; try { if (speechSynthesis.paused) speechSynthesis.resume(); } catch (e) {}
      if (speechSynthesis.speaking || speechSynthesis.pending) { speechSynthesis.cancel(); setTimeout(() => { try { NARR.tHab = Date.now(); speechSynthesis.speak(u); } catch (e) {} }, 120); } else { NARR.tHab = Date.now(); speechSynthesis.speak(u); } } catch (e) {} }
  setInterval(() => { try { if (window.speechSynthesis && (speechSynthesis.speaking || speechSynthesis.pending) && NARR.tHab && Date.now() - NARR.tHab > 25000) { speechSynthesis.cancel(); NARR.tHab = 0; } else if (window.speechSynthesis && !speechSynthesis.speaking && NARR.tHab && Date.now() - NARR.tHab > 25000) NARR.tHab = 0; } catch (e) {} }, 2000);
  if (window.speechSynthesis) try { speechSynthesis.onvoiceschanged = () => { vocesEs = null; }; } catch (e) {}

  /* ---- el bocadillo (el #rotulo del viejo: arriba, centrado, fondo oscuro, borde amarillo Andrés / azul Marga) ---- */
  let R = null;
  function rotulo() { if (R) return R; const st = document.createElement('style');
    st.textContent = '#rotulo{position:fixed;left:50%;top:12px;transform:translate(-50%,-12px);z-index:1006;max-width:min(720px,calc(100vw - 40px));background:rgba(13,17,23,.94);color:#fff;border-left:6px solid #ffd33d;border-radius:0 10px 10px 0;padding:10px 18px;font:700 21px/1.25 system-ui,sans-serif;opacity:0;pointer-events:none;transition:opacity .35s,transform .35s}' +
      '#rotulo.ver{opacity:1;transform:translate(-50%,0)}#rotulo .qn{display:block;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;margin-bottom:2px;color:#ffd33d}' +
      '#rotulo.com{border-left-color:#58a6ff;font-weight:600;font-style:italic}#rotulo.com .qn{color:#58a6ff;font-style:normal}@media (max-height:900px),(max-width:1500px){#rotulo{font-size:16px;padding:7px 12px}}';
    document.head.appendChild(st); R = document.createElement('div'); R.id = 'rotulo'; document.body.appendChild(R); return R; }
  function mostrar(t, quien) { const B = rotulo(); B.innerHTML = (quien ? '<span class="qn">' + LOC[quien] + '</span>' : '') + t.replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
    B.classList.toggle('com', quien === 'C'); B.classList.remove('ver'); void B.offsetWidth; B.classList.add('ver'); clearTimeout(B._t); B._t = setTimeout(() => B.classList.remove('ver'), Math.max(4600, t.length * 75)); }
  setInterval(() => { if (!activo()) { NARR.cola.length = 0; try { if (window.speechSynthesis && speechSynthesis.speaking) speechSynthesis.cancel(); } catch (e) {} return; } if (!NARR.cola.length) return;   /* 10-dic (Carlos: «salgo y los narradores no se callan»): sin rodar, también se corta la frase que estaba sonando (la de la grupeta incluida) */ /* N10 27-dic (Carlos: «me dice que estamos pasando por el acueducto y hemos pasado ya hace un buen rato»): lo que ya queda atrás no se cuenta */ if (window.NARRADOR_SIN_CADUCAR !== true) while (NARR.cola.length) { const q0 = NARR.cola[0].sit; if (!(q0 && q0.r && window.Rodar && Rodar.pos && Math.hypot(Rodar.pos.x - q0.x, Rodar.pos.y - q0.y) > q0.r)) break; NARR.tarde = (NARR.tarde || 0) + 1; NARR.cola.shift(); } if (!NARR.cola.length) return; const ahora = Date.now(); for (let i = NARR.cola.length - 1; i >= 0; i--) { const q = NARR.cola[i]; if (q.vida && ahora - q.nac > q.vida) { NARR.cola.splice(i, 1); NARR.caducadas = (NARR.caducadas || 0) + 1; } } if (!NARR.cola.length) return; { let j = 0; while (j + 1 < NARR.cola.length && NARR.cola[j + 1].prio === NARR.cola[0].prio && NARR.cola[j + 1].vida && NARR.cola[0].vida) j++; if (j) NARR.cola.unshift(...NARR.cola.splice(j, 1)); } const sig = NARR.cola[0];
    const hab = NARR.voz && window.speechSynthesis && speechSynthesis.speaking && !!NARR.tHab && Date.now() - NARR.tHab < 25000;   /* 13-dic: «hablando» de verdad, no colgado */
    if (hab && !(sig.prio >= 3 && NARR.prioHab < 3)) return;   /* no se pisan, salvo lo urgente */
    if (ahora - NARR.t < (sig.quien === 'C' ? 1500 : sig.prio >= 3 ? 2500 : 6000)) return;
    NARR.cola.shift(); NARR.t = ahora; NARR.prioHab = sig.prio; NARR.log.push([+kmAhora().toFixed(2), sig.quien, sig.texto, Math.round((ahora - (sig.nac || ahora)) / 100) / 10]); if (NARR.log.length > 300) NARR.log.shift();
    mostrar(sig.texto, sig.quien); hablar(sig.texto, sig.quien); }, 400);

  /* ---- la guía (terreno/guia.json, cargada por mundo-motor.js como C5.guia): reglas, frases y datos, como en el viejo (R14) ---- */
  const GUIA_REGLAS = { 'pueblo': [700, 'media'], 'río': [45, 'media'], 'arroyo': [35, 'baja'], 'canal': [35, 'baja'], 'embalse': [1200, 'media'], 'laguna': [500, 'baja'],
    'puerto': [220, 'alta'], 'collado': [250, 'media'], 'cuesta': [300, 'media'], 'ladera': [200, 'baja'], 'singular': [250, 'media'], 'valle': [400, 'baja'], 'paraje': [90, 'baja'], 'fuente': [70, 'baja'], 'espacio': [0, 'baja'] };
  const azar = L => L[Math.floor(Math.random() * L.length)];
  function guiaFrase(o) { const n = o.n, min = s => s.charAt(0).toLowerCase() + s.slice(1), art = /^(Río|Arroyo|Canal|Caz|Barranco|Acequia)\b/.test(n) ? 'el ' + min(n) : n, z = Math.round(o.z).toLocaleString('es-ES');
    if (o.frase) return o.frase;
    switch (o.t) {
      case 'pueblo': return azar(['Entramos en ', 'Llegamos a ', 'Pasamos por ']) + n;
      case 'río': case 'arroyo': case 'canal': return 'Cruzamos ' + art + (o.puente ? ' por el puente' : '');
      case 'embalse': case 'laguna': return 'A la vista, ' + (/^(Embalse|Laguna|Presa|Pantano|Charca|Balsa)/.test(n) ? min(n) : 'el agua de ' + n);
      case 'puerto': return 'Coronamos ' + (/^(Puerto|Alto|Collado|Cerro)/.test(n) ? 'el ' + min(n) : n) + ', a ' + z + ' metros';
      case 'collado': return 'Pasamos por ' + (/^(Collado|Puerto|Alto)/.test(n) ? 'el ' + min(n) : n) + ', a ' + z + ' metros';
      case 'cuesta': return 'Aquí empieza ' + (/^(Cuesta|Rampa)/.test(n) ? 'la ' + min(n) : n);
      case 'singular': return azar(['A nuestro lado, ', 'Junto a la carretera, ']) + n;
      default: return 'Pasamos por ' + n; } }
  /* 24-dic P102 (Carlos, rodando libre por Segovia: «paso al lado de la Casa de los Picos y me habla de la iglesia de San Millán»; «no habla de la Catedral»).
     1) Dentro de una ciudad un monumento se cuenta a 110 m, no a 250 (San Millán queda a 242 m de la Calle Real y no se ve). 2) La guía no traía la Catedral, el Alcázar, la Casa de los Picos,
     la Plaza Mayor…: se añaden aquí (los mismos datos que ya contaba el Critérium; en el Critérium no se repiten). [nombre, X, Y, altitud, dato, radio propio] */
  const GUIA_MAS = [
    ['la Casa de los Picos', 9797, 103036, 993, 'La fachada tiene más de seiscientas puntas de granito', 80],
    ['la Plaza Mayor de Segovia', 9452, 103273, 1003, 'Aquí proclamaron reina de Castilla a Isabel la Católica, en 1474', 90],
    ['la Catedral de Segovia', 9375, 103290, 1005, 'La llaman la Dama de las Catedrales, y se empezó en 1525', 130],
    ['la Puerta de San Andrés, en la muralla', 9135, 103260, 985, null, 0],
    ['el Alcázar de Segovia', 8774, 103549, 985, 'El Alcázar ardió en 1862 y hubo que restaurarlo', 280],
    ['el santuario de la Fuencisla', 8546, 104006, 905, 'La Virgen de la Fuencisla es la patrona de Segovia', 170],   /* N10 27-dic: estaba 206 m al oeste de su edificio */
    ['la iglesia de la Vera Cruz', 8794, 103904, 935, 'La Vera Cruz es de planta casi redonda, y se consagró en 1208', 170],   /* N10 27-dic: estaba 109 m al norte de su edificio */
    /* 25-dic P116: el Acueducto donde de verdad se pasa por debajo (el punto de la guía queda a 190 m del Azoguejo), y tres que se ven desde la carretera. El séptimo campo es la frase entera */
    ['el Acueducto, en la plaza del Azoguejo', 10012, 103048, 985, null, 120, 'Pasamos bajo el Acueducto, por la plaza del Azoguejo'],
    ['la torre de San Esteban', 9423, 103483, 1000, null, 170, 'A la vista, la torre de San Esteban'],
    ['el monasterio del Parral', 9274, 103939, 925, null, 260, 'A la vista, junto al Eresma, el monasterio del Parral'],
    ['la Real Casa de Moneda', 9120, 103780, 915, null, 240, 'Abajo, junto al río, la Real Casa de Moneda'],
    /* 26-dic P121: fuera de Segovia */
    ['la catedral de Sigüenza', 134716, 116402, 990, null, 130, 'A nuestro lado, la catedral de Sigüenza'],
    ['el arco romano de Medinaceli', 152318, 127690, 1200, null, 160, 'A la vista, el arco romano de Medinaceli']];
  /* 25-dic P116 (Carlos: «en Segovia me gustaría más información de la catedral, del alcázar y demás»): varios datos por monumento, que se cuentan por turno (cada pasada, el siguiente).
     La Catedral, el Alcázar y el Acueducto cuentan dos por pasada. window.GUIA_MAS_DATOS = false vuelve a un dato por sitio */
  const GUIA_POZO = {
    catedral: ['La llaman la Dama de las Catedrales, y se empezó en 1525', 'La catedral vieja estaba junto al Alcázar, y quedó destruida en la guerra de las Comunidades',
      'Es la última gran catedral gótica de España: desde la primera piedra hasta su consagración, en 1768, pasaron 243 años', 'El claustro es el de la catedral vieja: lo desmontaron y lo trajeron piedra a piedra',
      'La torre mide 88 metros. Llegó a 108, pero en 1614 un rayo quemó el chapitel de madera', 'La trazó Juan Gil de Hontañón, y el altar mayor es de Sabatini'],
    alcazar: ['El Alcázar ardió en 1862, y se reconstruyó entre 1882 y 1896', 'Está sobre la roca donde se juntan el Eresma y el Clamores, y por eso parece la proa de un barco',
      'El primer documento que lo nombra es de 1122, poco después de la reconquista de la ciudad', 'De aquí salió Isabel la Católica para ser proclamada reina, el 13 de diciembre de 1474',
      'Felipe II se casó aquí con Ana de Austria, en 1570, y mandó poner los chapiteles de pizarra', 'Carlos III instaló en él el Real Colegio de Artillería, en 1764. Hoy guarda el Archivo General Militar'],
    acueducto: ['El Acueducto es romano, y sus sillares de granito se sostienen sin argamasa', 'Tiene 167 arcos, y en el Azoguejo alcanza los 28 metros de altura',
      'Son unos 20.400 bloques de granito, y es de principios del siglo segundo, de tiempos de Trajano', 'Traía el agua desde la sierra, a más de 16 kilómetros, y estuvo en uso hasta 1973',
      'Cuenta la leyenda que lo levantó el diablo en una sola noche, a cambio del alma de una aguadora', 'Es Patrimonio de la Humanidad desde 1985, junto con la ciudad vieja'],
    picos: ['La fachada tiene más de seiscientas puntas de granito', 'Es del siglo quince. Junto a ella estaba la puerta de San Martín de la muralla, derribada en 1883', 'Hoy es la Escuela de Arte de Segovia'],
    plazamayor: ['Aquí proclamaron reina de Castilla a Isabel la Católica, en 1474', 'La proclamaron en la iglesia de San Miguel, que entonces estaba en mitad de la plaza y se hundió en 1532', 'En la plaza están el Ayuntamiento y el teatro Juan Bravo'],
    sanmartin: ['San Martín es románica, del siglo doce, con su galería de arcos alrededor', 'Delante está la estatua de Juan Bravo, el comunero segoviano, puesta en 1921', 'El torreón de al lado es el de Lozoya, una casa fuerte del siglo catorce'],
    sanmillan: ['San Millán es románica, del siglo doce, y su torre es más antigua que la iglesia', 'La levantaron en tiempos de Alfonso el Batallador, y se parece a la catedral de Jaca', 'Este barrio quedaba fuera de la muralla, y fue la antigua morería'],
    sanandres: ['Por esta puerta se entraba a la judería', 'También la llaman el Arco del Socorro'],
    muralla: ['La muralla de Segovia mide unos tres kilómetros y medio, con ochenta torres', 'De sus cinco puertas grandes quedan tres: San Andrés, Santiago y San Cebrián'],
    fuencisla: ['La Virgen de la Fuencisla es la patrona de Segovia', 'El santuario se levantó entre 1598 y 1613, al pie de las Peñas Grajeras', 'Cuenta la leyenda que desde esas peñas despeñaron a una joven judía, y que la Virgen la salvó'],
    veracruz: ['La Vera Cruz tiene doce lados, y se consagró en 1208', 'Siempre se dijo que era de los templarios, aunque hoy se atribuye a la Orden del Santo Sepulcro', 'Hoy pertenece a la Orden de Malta'],
    sanjuan: ['San Juan de los Caballeros fue iglesia románica. Hoy es el museo Zuloaga', 'La compró en 1905 el ceramista Daniel Zuloaga para poner su taller', 'Debajo hay restos de una iglesia visigoda'],
    sanesteban: ['Mide 53 metros, y es la torre románica más alta de España', 'La llaman la reina de las torres bizantinas. Un rayo la dañó en 1894 y hubo que rehacerla'],
    parral: ['Es de monjes jerónimos, y lo fundó Enrique IV en 1447', 'Tiene cuatro claustros, y sigue siendo de clausura'],
    moneda: ['La fundó Felipe II en 1583, con trazas de Juan de Herrera', 'Fue la primera fábrica de moneda mecanizada de España: la movían ruedas con el agua del Eresma', 'Estuvo acuñando moneda hasta 1869'],
    sanantonio: ['Fue pabellón de caza de Enrique IV antes de ser convento', 'Conserva techos mudéjares del siglo quince'],
    /* 26-dic P121 (Carlos: «no sólo de Riofrío sino de más»): más sitios con datos por turnos */
    riofrio: ['Lo mandó levantar Isabel de Farnesio, la viuda de Felipe V, a mediados del siglo dieciocho', 'El arquitecto fue el italiano Virgilio Rabaglio: un palacio cuadrado, de tres plantas, con un gran patio en el centro',
      'El bosque que lo rodea tiene 625 hectáreas, cercadas con tapia de piedra y pobladas de gamos y ciervos', 'Aquí pasó Alfonso XII el luto por la reina María de las Mercedes',
      'Los Borbones lo usaron sobre todo como pabellón de caza, y dentro está el Museo de la Caza', 'Tiene dos escaleras principales, gemelas y simétricas'],
    granja: ['El palacio lo empezó Felipe V en 1721, sobre una hospedería de los monjes del Parral', 'Los jardines tienen 146 hectáreas y 26 fuentes monumentales',
      'El chorro de la fuente de la Fama llega a los 40 metros', 'El gran estanque que da agua a las fuentes se llama El Mar', 'La Real Fábrica de Cristales es del siglo dieciocho, y hoy enseña el arte del vidrio',
      'Fue la residencia de verano de los Borbones durante dos siglos'],
    sepulveda: ['La iglesia de El Salvador es de 1093, la románica más antigua de la provincia de Segovia', 'La llaman la villa de las siete puertas, por las de su muralla',
      'Su fuero lo confirmó Alfonso VI en 1076, y sirvió de modelo a otras villas de frontera', 'Está entre dos ríos, el Duratón y el Caslilla',
      'A pocos kilómetros empiezan las Hoces del Duratón, con la ermita de San Frutos', 'En las cuevas del cañón tuvo su cuartel el Empecinado, en la guerra de la Independencia'],
    siguenza: ['La llaman la ciudad del Doncel, por el sepulcro de Martín Vázquez de Arce que guarda la catedral', 'El Doncel murió en 1486, en la guerra de Granada. Su estatua lo muestra recostado, leyendo un libro',
      'El castillo de los obispos es Parador de Turismo desde 1976', 'La ciudad nació arriba, junto al castillo, y fue creciendo ladera abajo'],
    sigcastillo: ['Es Parador de Turismo desde 1976', 'Fue alcazaba musulmana antes que fortaleza de los obispos', 'Aquí se alojaron los Reyes Católicos y el cardenal Mendoza'],
    catsig: ['Guarda el sepulcro del Doncel, una de las mejores esculturas funerarias de España', 'El cardenal Mendoza está enterrado en el coro', 'La sacristía la trazó Alonso de Covarrubias en 1532'],
    medinaceli: ['Su arco romano es el único de tres vanos que se conserva en España', 'La villa está en lo alto de un cerro, a más de 1.200 metros, dominando el valle del Jalón', 'La plaza Mayor ocupa el lugar del antiguo foro romano',
      'Por el arco central pasaban los carros, y por los laterales, la gente de a pie'],
    paular: ['Fue la primera cartuja de Castilla, fundada en 1390', 'Lo prometió Enrique II y lo cumplió su hijo, Juan I', 'Desde 1954 lo habitan monjes benedictinos', 'Guarda un retablo de alabastro del siglo quince'],
    buitrago: ['Conserva entero su recinto amurallado, abrazado por el río Lozoya', 'El castillo fue de los Mendoza'],
    palacioreal: ['Se levantó tras el incendio del viejo Alcázar, en la Navidad de 1734', 'La primera piedra se puso en 1738', 'Tiene más de tres mil habitaciones'],
    alcala: ['La mandó levantar Carlos III, y es obra de Sabatini', 'Se terminó en 1778', 'Tiene cinco vanos, y sus dos caras son distintas'],
    segovia: ['Segovia está a mil metros de altitud, sobre una roca entre el Eresma y el Clamores', 'La ciudad vieja y el Acueducto son Patrimonio de la Humanidad desde 1985', 'Antonio Machado vivió aquí doce años, desde 1919'] };
  const POZO_DE = { 'Segovia': 'segovia', 'la Catedral de Segovia': 'catedral', 'el Alcázar de Segovia': 'alcazar', 'Acueducto Romano': 'acueducto', 'el Acueducto, en la plaza del Azoguejo': 'acueducto', 'la Casa de los Picos': 'picos', 'la Plaza Mayor de Segovia': 'plazamayor',
    'Iglesia de San Martín': 'sanmartin', 'Iglesia de San Millán': 'sanmillan', 'la Puerta de San Andrés, en la muralla': 'sanandres', 'el santuario de la Fuencisla': 'fuencisla', 'la iglesia de la Vera Cruz': 'veracruz',
    'Iglesia de San Juan de los Caballeros': 'sanjuan', 'la torre de San Esteban': 'sanesteban', 'el monasterio del Parral': 'parral', 'la Real Casa de Moneda': 'moneda', 'Monasterio de San Antonio el Real': 'sanantonio' };
  const POZO_DOS = { catedral: 1, alcazar: 1, acueducto: 1, riofrio: 1, granja: 1 }, pozoN = {};
  const POZO_SITIOS = [[/^(Palacio de Riofrío|Riofrío)$/, 7197, 94878, 1500, 'riofrio'], [/^(San Ildefonso|La Granja|Ermita de San Ildefonso)$/, 19522, 97834, 2500, 'granja'], [/^Sepúlveda$/, 41152, 141643, 2500, 'sepulveda'],
    [/^Sigüenza$/, 134743, 116265, 2500, 'siguenza'], [/^Castillo de los Obispos de Sigüenza$/, 134703, 115887, 400, 'sigcastillo'], [/^la catedral de Sigüenza$/, 134716, 116402, 300, 'catsig'], [/^(Medinaceli|el arco romano de Medinaceli)$/, 152126, 127790, 2500, 'medinaceli'],
    [/^(Monasterio de Santa María del Paular|El Paular)$/, 29383, 96450, 1200, 'paular'], [/^Buitrago del Lozoya$/, 50586, 107754, 2500, 'buitrago'], [/^Palacio Real$/, 44035, 44477, 600, 'palacioreal'], [/^Puerta de Alcalá$/, 46241, 44680, 500, 'alcala']];
  const pozoClave = o => { if (window.GUIA_MAS_DATOS === false || !o || !o.xy) return null; if (Math.hypot(o.xy[0] - 9500, o.xy[1] - 103300) <= 3000) return POZO_DE[o.n] || null;   /* en Segovia, por nombre (hay iglesias de San Martín en más pueblos) */
    for (const [re, x, y, r, k] of POZO_SITIOS) if (Math.hypot(o.xy[0] - x, o.xy[1] - y) <= r && re.test(o.n || '')) return k; return null; };
  const pozoQuedan = k => !!GUIA_POZO[k] && (pozoN[k] || 0) < GUIA_POZO[k].length;
  function pozo(k, agota) { const L = GUIA_POZO[k]; if (!L || window.GUIA_MAS_DATOS === false) return null; const n = pozoN[k] || 0; if (agota && n >= L.length) return null; pozoN[k] = n + 1; return L[n % L.length]; }
  window.guiaPozo = pozo; window.guiaPozoEstado = () => ({ contados: pozoN, sitios: Object.keys(GUIA_POZO).length, datos: Object.values(GUIA_POZO).reduce((a, L) => a + L.length, 0) });
  function guiaDato(o) { const kp = pozoClave(o); if (kp) { const dp = pozo(kp); if (dp) return dp; } if (o.dato) return o.dato; const z = Math.round(o.z).toLocaleString('es-ES');
    if ((o.t === 'embalse' || o.t === 'laguna') && o.ha) return 'Tiene unas ' + Math.round(o.ha).toLocaleString('es-ES') + ' hectáreas y su lámina está a ' + z + ' metros';
    if (o.t === 'pueblo') return 'Estamos a ' + z + ' metros de altitud';
    return null; }

  /* ---- qué se cuenta rodando (libreNarrar del viejo): la carretera, la guía y cada 5 km ---- */
  const N = { calle: '', guia: {}, sitios: {}, km: 0, t: 0, tRod: 0, km0: null, dmin: {}, quedan: {} };
  setInterval(() => { try { if (!activo() || !window.Rodar || !Rodar.pos || !window.C5 || !C5.guiaCerca) return; const ahora = Date.now();
      if (N.km0 == null || kmAhora() < N.km0 - 0.05) { N.km0 = kmAhora(); N.km = 0; N.guia = {}; N.sitios = {}; N.dmin = {}; N.quedan = {}; }   /* salida nueva: la cuenta de 5 km empieza de cero */
      const enCirc = !!(window.CIRC && CIRC.activo), calle = enCirc ? '' : (Rodar.tramo || '').replace(/^(Acceso al Anillo|Enlace( Anillo)?) · /, '');   /* 9-dic tarde (Carlos: «estaba diciendo todo el rato el nombre de la ruta y lo que quedaba»): en rutas y circuitos el rótulo lleva el nombre y lo que falta, no es una calle */
      if (enCirc && CIRC.c && CIRC.c.lineal && CIRC.L) { const q = (CIRC.L - CIRC.s) / 1000; for (const [k, t] of [[5, 'Quedan 5 kilómetros para la meta'], [2, 'Dos kilómetros para la meta'], [1, 'Último kilómetro']]) if (q < k && q > k - 0.3 && CIRC.L > k * 1000 + 500 && !N.quedan[k]) { N.quedan[k] = 1; narrar('alta', t, 'quedan' + k); } }
      if (calle && calle !== N.calle && !/GPX|↔/.test(calle)) { if (N.calle) narrar('media', (/^[A-Z]{1,4}-\d/.test(calle) ? ['Vamos por la ', 'Seguimos por la ', 'Tomamos la '] : ['Entramos en ', 'Ahora por ', 'Giramos a '])[Math.floor(Math.random() * 3)] + calle, 'calle:' + calle, window.Rodar && Rodar.pos ? { x: Rodar.pos.x, y: Rodar.pos.y, r: 60, urg: 0 } : null); N.calle = calle; }
      const X = Rodar.pos.x, Y = Rodar.pos.y;
      const enPu = (() => { try { /* N11: la calzada es un hueco del suelo del pueblo; se mira el pavimento de alrededor */ if (C5.enPavimento) { let n = 0; for (let q = 0; q < 8; q++) if (C5.enPavimento(X + Math.cos(q * Math.PI / 4) * 12, Y + Math.sin(q * Math.PI / 4) * 12)) n++; if (n >= 3) return true; } /* y las calles del casco, que llevan losa o van entre casas */ if (C5.enCasco && C5.enCasco(X, Y)) return true; if (window.EN_ACERA_HITO) { let n = 0; for (let q = 0; q < 8; q++) for (const e of [5, 8]) if (EN_ACERA_HITO(X + Math.cos(q * Math.PI / 4) * e, Y + Math.sin(q * Math.PI / 4) * e)) { n++; break; } if (n >= 2) return true; } return !!(C5.enPueblo && C5.enPueblo(X, Y)); } catch (e) { return false; } })(); NARR.casco = enPu;
      if (C5.guiaCel) for (const [n, x, y, z, dato, rr, frase] of GUIA_MAS) { const kc = Math.floor(x / 2000) + '_' + Math.floor(y / 2000), id = 'mas:' + n; let Lc = C5.guiaCel.get(kc); if (!Lc) C5.guiaCel.set(kc, Lc = []); if (!Lc.some(q => q.id === id)) Lc.push({ n, t: 'singular', xy: [x, y], z, dato, id, r: rr || 0, frase: frase || null, soloLibre: /^crit-segovia/ }); }
      const GC_ = C5.guiaCerca(X, Y, 1500); let puMasCerca = null; for (const [d, o] of GC_) if (o.t === 'pueblo' && (!puMasCerca || d < puMasCerca[0])) puMasCerca = [d, o.id];   /* 11-dic (Carlos: «Entramos en Horcajuelo» saliendo de Montejo): dentro de un pueblo, solo el más cercano */
      for (const [d, o] of GC_) { const r0 = GUIA_REGLAS[o.t]; if (!r0 || o.n === 'Acueducto Romano') continue; /* el Acueducto ya lo cuenta el Azoguejo */ if (o.soloLibre && enCirc && CIRC.c && o.soloLibre.test(CIRC.c.id || '')) continue; const r = o.r ? [o.r, r0[1]] : o.t === 'singular' && enPu ? [110, r0[1]] : r0; const dm = N.dmin[o.id]; N.dmin[o.id] = Math.min(dm == null ? 1e9 : dm, d);
        const kpz = pozoClave(o); if (N.guia[o.id] && (kpz && pozoQuedan(kpz) ? ahora - N.guia[o.id] < 300000 : (enCirc || ahora - N.guia[o.id] < 900000))) continue;   /* P116: si quedan datos por contar, a los 5 minutos */   /* en un circuito, una vez por salida (no en cada vuelta) */
        /* 9-dic tarde (Carlos: «el texto de los narradores va adelantado»): los pueblos al entrar en ellos (o a menos de 200 m); los puertos en la cima; lo demás al pasar por su punto más cercano */
        const ya = o.t === 'pueblo' ? (enPu && d < 1500 && puMasCerca && puMasCerca[1] === o.id) || d < 200 : o.t === 'puerto' || o.t === 'collado' ? d < 60 : d < r[0] * 0.35 || (d < r[0] * (o.t === 'singular' && enPu ? 0.6 : 1) && dm != null && d > dm + 12);
        if (!ya) continue;
        if (o.t === 'pueblo' && N.sitios[o.n] && ahora - N.sitios[o.n] < 900000) continue;   /* el mismo pueblo, aunque venga dos veces en la guía */
        N.guia[o.id] = ahora; if (o.t === 'pueblo') N.sitios[o.n] = ahora;
        const SIT = { x: X, y: Y, r: o.t === 'pueblo' ? 500 : Math.max(120, r[0] * 0.6), urg: 2 }, SITD = { x: X, y: Y, r: o.t === 'pueblo' ? 900 : 250, urg: 1 }; narrar(r[1], guiaFrase(o), 'guia:' + o.id, SIT); const dt = guiaDato(o); if (dt) setTimeout(() => { try { if (kpz) NARR.tCom = 0; comentar(r[1] === 'baja' ? 'media' : r[1], dt, 'guiaD:' + o.id + (kpz ? ':' + pozoN[kpz] : ''), 0, SITD); } catch (e) {} }, 3500);
        if (kpz && POZO_DOS[kpz] && dt && pozoQuedan(kpz)) { const d2 = pozo(kpz), p2 = r[1] === 'baja' ? 'media' : r[1]; setTimeout(() => { try { NARR.tCom = 0; comentar(p2, d2, 'guiaD2:' + o.id + ':' + pozoN[kpz], 0, SITD); } catch (e) {} }, 13000); }
        break; }   /* uno cada vez: el narrador no amontona */
      const k5 = Math.floor((kmAhora() - N.km0) / 5) * 5; if (k5 > N.km) { N.km = k5; narrar('media', 'Llevamos ' + k5 + ' kilómetros', 'km' + k5); }
    } catch (e) { NARR.error = String(e).slice(0, 200); } }, 1500);

  /* ---- tecla M: cuánto hablan ---- */
  const NIVELES = ['normal', 'poca', 'nada', 'mucha'], NOMBRE = { normal: 'normal', poca: 'poca (sólo lo importante)', nada: 'callados', mucha: 'mucha (también arroyos, parajes y fuentes)' };
  /* 11-dic: la M ya es el menú y cada pulsación bajaba un escalón la narración (con dos, callados). Ahora se cambia en Ajustes · Narradores */
  function ponerNivel(n) { if (!NIVELES.includes(n)) return; NARR.nivel = n; try { localStorage.setItem('simulador-narracion', n); } catch (e) {} if (n === 'nada' && window.speechSynthesis) speechSynthesis.cancel(); }

  return { narrar, comentar, NARR, N, GUIA_REGLAS, NIVELES, NOMBRE, ponerNivel };
})();
