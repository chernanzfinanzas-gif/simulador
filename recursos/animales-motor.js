/* animales-motor.js · 6-dic (Carlos: «¿podemos pasar animales, o mejorar o añadir?»)
   Los animales de la app vieja en el mundo nuevo: los 13 modelos animados (Quaternius, dominio público) y los hechos por código
   (aves, jabalí, conejo, gallina…), más buitre y cigüeña nuevos. Se colocan alrededor del ciclista según el uso del suelo,
   siempre los mismos en cada sitio (semilla por cuadro), fuera de carreteras, pueblos y agua. */
(function () {
  const cacheModelos = {}, log = (...a) => { try { console.log('[fauna]', ...a); } catch (e) {} };
  const cargarScript = src => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('no carga ' + src)); document.head.appendChild(s); });
  const pSin = Math.sin, pPI2 = Math.PI * 2;
  const pCaja = (w, h, d) => new THREE.BoxGeometry(w, h, d), pBola = (r, s) => new THREE.IcosahedronGeometry(r, s || 0), pCil = (r1, r2, h, n) => new THREE.CylinderGeometry(r1, r2, h, n || 6), pCono = (r, h, n) => new THREE.ConeGeometry(r, h, n || 5);
  function disenoPersona() { return null; }
  function procModelo(tipo, variante){
    const clave = 'proc:' + tipo + ':' + (variante || 0); if (cacheModelos[clave]) return cacheModelos[clave];
    const D = PROC_DISENOS[tipo](variante || 0), huesos = {}, lista = [];
    for (const h of D.huesos) { const b = new THREE.Bone(); b.name = tipo + '_' + h.n; b.position.fromArray(h.p); if (h.padre) huesos[h.padre].add(b); huesos[h.n] = b; lista.push(b); }
    const raiz = huesos[D.huesos[0].n]; raiz.updateMatrixWorld(true);
    const P = [], N = [], C = [], SI = [], SW = [], col = new THREE.Color(), v = new THREE.Vector3();
    for (const pz of D.piezas) { const b = huesos[pz.hueso], bi = lista.indexOf(b); let g = pz.geo.index ? pz.geo.toNonIndexed() : pz.geo;
      if (pz.rot) g.rotateX(pz.rot[0] || 0).rotateY(pz.rot[1] || 0).rotateZ(pz.rot[2] || 0);
      if (pz.esc) g.scale(pz.esc[0], pz.esc[1], pz.esc[2]);
      if (pz.en) g.translate(pz.en[0], pz.en[1], pz.en[2]);
      g.applyMatrix4(b.matrixWorld); g.computeVertexNormals();
      const pos = g.getAttribute('position'), nor = g.getAttribute('normal'); col.set(pz.color);
      for (let k = 0; k < pos.count; k++) { P.push(pos.getX(k), pos.getY(k), pos.getZ(k)); N.push(nor.getX(k), nor.getY(k), nor.getZ(k));
        let c = col; if (pz.colorAbajo != null) { v.fromBufferAttribute(pos, k); c = col.clone().lerp(new THREE.Color(pz.colorAbajo), Math.max(0, Math.min(1, (pz.yCorte - v.y) / 0.02 + 0.5))); }
        C.push(c.r, c.g, c.b); SI.push(bi, 0, 0, 0); SW.push(1, 0, 0, 0); } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
    const malla = new THREE.SkinnedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    if (window.suavizarGente && window.ANIMALES_REDONDOS !== false) { suavizarGente(geo); malla.material.flatShading = false; } malla.add(raiz); malla.bind(new THREE.Skeleton(lista)); malla.castShadow = true; malla.frustumCulled = false;
    const m = new THREE.Group(); m.add(malla); const env = new THREE.Group(); env.add(m); const g = new THREE.Group(); g.add(env);
    // animaciones: cada clip es una función t (0..1) → { hueso: [rx, ry, rz] } y, opcional, la altura del cuerpo
    const clips = [], e = new THREE.Euler(), q = new THREE.Quaternion();
    for (const [nombre, A] of Object.entries(D.clips)) { const n = 25, tiempos = [], porHueso = {}, alturas = [];
      for (let i = 0; i <= n; i++) { const t = i / n, r = A.f(t); tiempos.push(t * A.dur);
        for (const h of D.huesos) { const a = r[h.n] || [0, 0, 0]; q.setFromEuler(e.set(a[0], a[1], a[2], 'XYZ')); (porHueso[h.n] = porHueso[h.n] || []).push(q.x, q.y, q.z, q.w); }
        alturas.push(...D.huesos[0].p.slice(0, 1), D.huesos[0].p[1] + (r._y || 0), D.huesos[0].p[2]); }
      const pistas = D.huesos.map(h => new THREE.QuaternionKeyframeTrack(tipo + '_' + h.n + '.quaternion', tiempos, porHueso[h.n]));
      pistas.push(new THREE.VectorKeyframeTrack(tipo + '_' + D.huesos[0].n + '.position', tiempos, alturas));
      clips.push(new THREE.AnimationClip(nombre, A.dur, pistas)); }
    return cacheModelos[clave] = { g, clips, vuela: !!D.vuela, anda: !!D.anda, vel: D.vel || 1 }; }
  const PROC_DISENOS = {
    gato: v => disenoCuadrupedo([{ largo: 0.42, patas: 0.2, grosor: 0.14, cuello: 0.06, hocico: 0.03, oreja: 0.9, cola: 0.32, colaArriba: 0.9, color: 0x8a8a8a, vientre: 0xd9d9d9, vel: 0.7, paso: 0.55 },
      { largo: 0.42, patas: 0.2, grosor: 0.14, cuello: 0.06, hocico: 0.03, oreja: 0.9, cola: 0.32, colaArriba: 0.9, color: 0xd08a3c, vientre: 0xf1e0c8, vel: 0.7, paso: 0.55 },
      { largo: 0.42, patas: 0.2, grosor: 0.14, cuello: 0.06, hocico: 0.03, oreja: 0.9, cola: 0.32, colaArriba: 0.9, color: 0x1e1e1e, vientre: 0x2a2a2a, colorPatas: 0xeeeeee, vel: 0.7, paso: 0.55 }][v % 3]),
    zorro: v => disenoCuadrupedo({ largo: 0.62, patas: 0.3, grosor: 0.19, cuello: 0.1, hocico: 0.12, oreja: 0.85, cola: 0.45, colaGorda: true, colaArriba: -0.1, color: 0xc8611f, vientre: 0xf3e6d2, colorPatas: 0x2a1a12, colorHocico: 0xc8611f, colorOreja: 0x2a1a12, puntaCola: 0xf5efe6, vel: 1.1, paso: 0.6 }),
    perro_paseo: v => disenoCuadrupedo([{ largo: 0.65, patas: 0.32, grosor: 0.22, cuello: 0.12, hocico: 0.1, oreja: 0.6, cola: 0.28, colaArriba: 0.6, color: 0xd2a463, vientre: 0xeed9b5, vel: 1.25, paso: 0.5 },
      { largo: 0.55, patas: 0.24, grosor: 0.2, cuello: 0.1, hocico: 0.07, oreja: 0.5, cola: 0.22, colaArriba: 0.8, color: 0xf2f2f2, vientre: 0xffffff, colorHocico: 0x3a3a3a, vel: 1.25, paso: 0.45 },
      { largo: 0.75, patas: 0.38, grosor: 0.24, cuello: 0.14, hocico: 0.13, oreja: 0.7, cola: 0.32, colaArriba: 0.3, color: 0x2a2a2a, vientre: 0x9a6a3a, colorPatas: 0x9a6a3a, vel: 1.25, paso: 0.55 }][v % 3]),
    persona: v => disenoPersona(v),
    perro: v => PROC_DISENOS.perro_paseo(v),
    oveja: v => disenoCuadrupedo({ largo: 1.0, patas: 0.42, grosor: 0.5, cuello: 0.14, hocico: 0.16, oreja: 0.32, orejaLado: true, colorCabeza: [0x3a332c, 0xd9d2c4, 0x3a332c][v % 3], escCabeza: [0.85, 0.9, 1.15], colorMuslo: 0x2b2622, musloFino: 0.55,   /* v349 (Carlos: «las ovejas podrían mejorarse»): cara oscura y alargada (o blanca, una de cada tres), patas finas oscuras sin el muslo blanco de cucurucho */ cola: 0.18, colaArriba: -0.6, color: 0xeee8da, vientre: 0xe2dccd, colorPatas: 0x2b2622, colorHocico: 0x2b2622, colorOreja: 0x2b2622, vel: 0.5, paso: 0.7,
      extras: (G, L) => { const r = azarEdif(v * 31 + 7), out = []; for (let i = 0; i < 16; i++) { const t = i / 15, cad = t < 0.55, a = r() * 6.283, z = -L * 0.3 + t * L * 0.62; out.push({ hueso: cad ? 'cadera' : 'pecho', geo: pBola(G * (0.2 + r() * 0.08), 1), en: [Math.cos(a) * G * 0.34, Math.abs(Math.sin(a)) * G * 0.3 + G * 0.05, cad ? z + L * 0.52 : z - L * 0.1], color: [0xf4efe3, 0xece5d6, 0xf7f2e8][i % 3] }); } out.push({ hueso: 'cabeza', geo: pBola(G * 0.17, 1), en: [0, G * 0.27, -G * 0.1], color: 0xf1ebdf }); return out; } }),   /* v340: vellón de lana en bolas y tupé */
    vaca: v => disenoCuadrupedo({ largo: 1.9, patas: 0.75, grosor: 0.72, cuello: 0.22, hocico: 0.2, oreja: 0.3, cola: 0.75, colaArriba: -1.2, color: [0x1c1c1c, 0x7a4a2a, 0xe9e4da][v % 3], vientre: 0xf0ece4, colorPatas: [0xe9e4da, 0x7a4a2a, 0xe9e4da][v % 3], colorHocico: 0xd9a8a0, puntaCola: 0x111111, vel: 0.6, paso: 0.95,
      extras: (G, L) => [[1, 0.2, 'cadera'], [-1, 0.35, 'cadera'], [1, 0.0, 'pecho'], [-1, -0.1, 'pecho']].map(([s, z, h]) => ({ hueso: h, geo: pBola(0.5, 1), esc: [0.05, G * 0.42, L * 0.2], en: [s * G * 0.48, G * 0.1, L * z], color: v % 3 === 2 ? 0x2a2a2a : 0xf3efe7 }))
        .concat([1, -1].map(s => ({ hueso: 'cabeza', geo: pCono(G * 0.05, G * 0.25, 5), en: [s * G * 0.3, G * 0.3, -G * 0.05], rot: [0, 0, -s * 1.1], color: 0xe9dfc8 }))) }),
    caballo: v => disenoCuadrupedo({ largo: 1.55, patas: 0.95, grosor: 0.5, cuello: 0.6, hocico: 0.3, oreja: 0.45, cola: 0.7, colaGorda: true, colaArriba: -1.1, color: [0x6b3b1f, 0x2a1d16, 0xb9a48a][v % 3], vientre: [0x6b3b1f, 0x2a1d16, 0xb9a48a][v % 3], colorPatas: [0x2a1a10, 0x1a1210, 0x8a7a66][v % 3], puntaCola: 0x1a1210, vel: 1.1, paso: 0.8,
      extras: (G, L) => [{ hueso: 'cuello', geo: pCil(G * 0.05, G * 0.16, 0.66, 3), esc: [0.6, 1, 1.4], en: [0, 0.3, -G * 0.14], rot: [0.4, 0, 0], color: 0x1a1210 }, { hueso: 'cabeza', geo: pCono(G * 0.12, G * 0.3, 4), en: [0, G * 0.3, G * 0.12], rot: [0.9, 0, 0], color: 0x1a1210 }] }),   /* v340: crin y tupé */
    ciervo: v => disenoCuadrupedo({ largo: 1.35, patas: 0.85, grosor: 0.4, cuello: 0.42, hocico: 0.18, oreja: 0.55, cola: 0.12, colaArriba: 0.2, color: 0x8a5a34, vientre: 0xd8c4a6, colorPatas: 0x6b4428, puntaCola: 0xf2ece2, vel: 1.2, paso: 0.75,
      extras: G => [1, -1].flatMap(s => [{ hueso: 'cabeza', geo: pCil(0.018, 0.026, 0.5, 4), en: [s * 0.12, 0.38, -0.05], rot: [-0.35, 0, -s * 0.45], color: 0xcdb998 },
        { hueso: 'cabeza', geo: pCil(0.012, 0.018, 0.25, 4), en: [s * 0.2, 0.42, 0.08], rot: [0.5, 0, -s * 0.2], color: 0xcdb998 }, { hueso: 'cabeza', geo: pCil(0.012, 0.018, 0.25, 4), en: [s * 0.25, 0.56, -0.05], rot: [-0.6, 0, -s * 0.9], color: 0xcdb998 }]) }),
    cierva: v => disenoCuadrupedo({ largo: 1.2, patas: 0.78, grosor: 0.36, cuello: 0.38, hocico: 0.16, oreja: 0.65, cola: 0.1, colaArriba: 0.2, color: 0x9a6a40, vientre: 0xdcc8aa, colorPatas: 0x7a5232, puntaCola: 0xf2ece2, vel: 1.1, paso: 0.7 }),
    jabali: v => disenoCuadrupedo({ largo: 1.05, patas: 0.32, grosor: 0.55, cuello: 0.08, hocico: 0.28, oreja: 0.4, cola: 0.22, colaArriba: -0.8, color: 0x3a2c22, vientre: 0x4a3a2c, colorPatas: 0x241a14, colorHocico: 0x4a3a2e, vel: 0.9, paso: 0.55,
      extras: G => [{ hueso: 'pecho', geo: pCaja(G * 0.25, G * 0.25, G * 1.2), en: [0, G * 0.48, -G * 0.2], color: 0x241a14 }, { hueso: 'cabeza', geo: pCil(G * 0.16, G * 0.16, 0.03, 8), en: [0, -G * 0.1, G * 0.3 + 0.28], rot: [Math.PI / 2, 0, 0], color: 0x6a4a3e }]
        .concat([1, -1].map(s => ({ hueso: 'cabeza', geo: pCono(0.02, 0.09, 4), en: [s * G * 0.14, -G * 0.08, G * 0.45], rot: [-0.6, 0, s * 0.3], color: 0xf2ead8 }))) }),
    lobo: v => disenoCuadrupedo({ largo: 0.95, patas: 0.5, grosor: 0.3, cuello: 0.16, hocico: 0.16, oreja: 0.75, cola: 0.42, colaGorda: true, colaArriba: -0.5, color: 0x77726a, vientre: 0xcfc8bb, colorPatas: 0x8a847a, colorHocico: 0x9a948a, colorOreja: 0x55514a, puntaCola: 0x3a3732, vel: 1.2, paso: 0.55 }),
    conejo: v => disenoCuadrupedo({ largo: 0.32, patas: 0.09, grosor: 0.16, cuello: 0.04, hocico: 0.03, oreja: 1.5, anchoOreja: 0.3, cola: 0.05, colaArriba: 0.8, color: [0x8a7056, 0xb59a7a][v % 2], vientre: 0xdccbb4, colorOreja: 0x7a6248, vel: 0.7, paso: 0.35,
      extras: G => [{ hueso: 'cadera', geo: pBola(G * 0.18, 0), en: [0, G * 0.25, -0.02], color: 0xf5f2ec }] }),
    cuervo: v => disenoAve({ largo: 0.42, altura: 0.2, ala: 0.5, pico: 0.2, aleteo: 0.32, color: 0x1b1d22, vientre: 0x22252b, colorCabeza: 0x15171b, colorAla: 0x1b1d22, puntaAla: 0x0f1013, colorPico: 0x111111, colorPata: 0x1a1a1a }),
    /* R21z (Carlos: «vamos a añadir los de montaña… lobos, ciervos y otros animales salvajes»): cabra montés, corzo y buitre leonado */
    cabra: v => disenoCuadrupedo({ largo: 1.1, patas: 0.6, grosor: 0.38, cuello: 0.26, hocico: 0.16, oreja: 0.38, cola: 0.1, colaArriba: 0.3, color: [0x8a7258, 0x7a6450, 0x968066][v % 3], vientre: 0xd6c8b2, colorPatas: 0x3a2e24, colorHocico: 0x4a3c30, vel: 0.9, paso: 0.7,
      extras: G => [1, -1].flatMap(sg => [0, 1, 2, 3].map(k => ({ hueso: 'cabeza', geo: pCil(0.022 - k * 0.004, 0.034 - k * 0.005, 0.2, 5), en: [sg * (0.05 + k * 0.015), 0.16 + Math.sin(k * 0.5) * 0.12, -0.02 - k * 0.11], rot: [-0.7 - k * 0.45, 0, -sg * 0.15], color: 0x6b5a48 }))) }),
    corzo: v => disenoCuadrupedo({ largo: 0.95, patas: 0.62, grosor: 0.3, cuello: 0.32, hocico: 0.14, oreja: 0.6, cola: 0.05, colaArriba: 0.2, color: [0xa0542a, 0x8a5a3a, 0x9a5a30][v % 3], vientre: 0xe8dccb, colorPatas: 0x7a4a2c, vel: 1.2, paso: 0.75,
      extras: G => [{ hueso: 'cadera', geo: pBola(G * 0.32, 1), en: [0, G * 0.05, -G * 0.55], esc: [1, 0.9, 0.5], color: 0xf2ece2 }].concat(v % 2 ? [] : [1, -1].map(sg => ({ hueso: 'cabeza', geo: pCil(0.01, 0.016, 0.22, 4), en: [sg * 0.06, 0.24, -0.02], rot: [-0.2, 0, -sg * 0.2], color: 0xcdb998 }))) }),
    buitre: v => disenoAve({ largo: 1.0, altura: 0.45, ala: 1.35, pico: 0.14, aleteo: 0.5, color: 0x8a6a44, vientre: 0x7a5a38, colorCabeza: 0xe8dfcf, colorAla: 0x6b4c2e, puntaAla: 0x2a1c12, colorCola: 0x3a2a1c, colorPico: 0xcfc6b4, colorPata: 0x9a9a9a }),
    aguila: v => disenoAve({ largo: 0.8, altura: 0.4, ala: 1.0, pico: 0.16, aleteo: 0.9, color: 0x5a3a1e, vientre: 0x4a2f18, colorCabeza: 0xeae6dc, colorAla: 0x5a3a1e, puntaAla: 0x2e1e10, colorCola: 0xeae6dc, colorPico: 0xe0b020, colorPata: 0xe0b020 }),
    cerdo: v => disenoCuadrupedo({ largo: 1.1, patas: 0.3, grosor: 0.52, cuello: 0.06, hocico: 0.24, oreja: 0.42, orejaLado: true, cola: 0.16, colaArriba: 0.3, color: [0x2f2b2b, 0x3c3331, 0x4a3a34][v % 3], vientre: [0x3a3535, 0x483d3a, 0x574740][v % 3], colorPatas: 0x1c1918, colorHocico: 0x4a3f3d, colorOreja: 0x282424, vel: 0.5, paso: 0.6,
      extras: G => [{ hueso: 'cabeza', geo: pCil(G * 0.15, G * 0.15, 0.03, 10), en: [0, -G * 0.1, G * 0.3 + 0.24], rot: [Math.PI / 2, 0, 0], color: 0x7a5f5a }] }),
    pato: v => disenoAve({ suelo: true, largo: 0.5, altura: 0.17, patas: 0.09, ala: 0.3, pico: 0.17, aleteo: 0.18, vel: 0.35, color: v % 2 ? 0x8a6f50 : 0xa9a69d, vientre: v % 2 ? 0xa88d6a : 0xd8d5cc, colorCabeza: v % 2 ? 0x7a6044 : 0x15613f, colorAla: v % 2 ? 0x7a5f42 : 0x8c8478, colorCola: v % 2 ? 0x6a5238 : 0x24211e, colorPico: v % 2 ? 0xb5793a : 0xd9c23a, colorPata: 0xe07a28, extras: L => v % 2 ? [] : [{ hueso: 'cabeza', geo: pCil(L * 0.1, L * 0.11, L * 0.035, 10), en: [0, -L * 0.11, -L * 0.03], color: 0xf2efe6 }] }),
    garza: v => disenoAve({ suelo: true, largo: 0.72, altura: 0.72, patas: 0.6, ala: 0.62, pico: 0.3, aleteo: 0.7, vel: 0.25, color: 0x8f98a3, vientre: 0xd9dcdf, colorCabeza: 0xe9ebec, colorAla: 0x7b8592, puntaAla: 0x2f353d, colorCola: 0x7b8592, colorPico: 0xd99a2b, colorPata: 0x8a7a55,
      extras: L => [{ hueso: 'cabeza', geo: pCono(L * 0.03, L * 0.24, 5), en: [0, L * 0.07, -L * 0.17], rot: [-1.9, 0, 0], color: 0x1c2026 }] }),
    urraca: v => disenoAve({ suelo: true, largo: 0.36, altura: 0.16, patas: 0.08, ala: 0.3, pico: 0.15, aleteo: 0.22, vel: 0.5, color: 0x14171c, vientre: 0xf0efea, colorCabeza: 0x121419, colorAla: 0x1c3a4a, puntaAla: 0xe9e8e2, colorCola: 0x16343a, colorPico: 0x111111, colorPata: 0x1a1a1a, extras: L => [{ hueso: 'cola', geo: pCaja(L * 0.14, L * 0.03, L * 0.5), en: [0, 0, -L * 0.45], color: 0x16343a }] }),
    perdiz: v => disenoAve({ suelo: true, largo: 0.34, altura: 0.15, patas: 0.07, ala: 0.22, pico: 0.1, aleteo: 0.12, vel: 0.6, color: 0x8f8272, vientre: 0xb99a6a, colorCabeza: 0xd9cfbf, colorAla: 0x7f7466, colorCola: 0x9a5a34, colorPico: 0xc8321f, colorPata: 0xc8321f, extras: L => [{ hueso: 'cabeza', geo: pCil(L * 0.13, L * 0.16, L * 0.05, 10), en: [0, -L * 0.12, -L * 0.03], color: 0x1c1816 }] }),
    gallina: v => disenoAve({ suelo: true, largo: 0.36, altura: 0.22, patas: 0.1, ala: 0.18, pico: 0.1, aleteo: 0.3, vel: 0.35, color: [0x9a5a2a, 0xf0ebe0, 0x3a2a22][v % 3], vientre: [0xb07040, 0xf5f1e8, 0x4a3a2e][v % 3], colorCabeza: [0x9a5a2a, 0xf0ebe0, 0x3a2a22][v % 3], colorPico: 0xe2b23a, colorPata: 0xe2b23a,
      extras: L => [{ hueso: 'cabeza', geo: pCaja(L * 0.03, L * 0.1, L * 0.12), en: [0, L * 0.14, 0.01], color: 0xd02a20 }, { hueso: 'cabeza', geo: pCaja(L * 0.03, L * 0.08, L * 0.04), en: [0, -L * 0.1, L * 0.1], color: 0xd02a20 }] }),
    gallo: v => disenoAve({ suelo: true, largo: 0.42, altura: 0.27, patas: 0.13, ala: 0.22, pico: 0.1, aleteo: 0.3, vel: 0.35, color: 0x8a2e18, vientre: 0x2a2018, colorCabeza: 0xd88a2a, colorAla: 0x5a3a1a, colorCola: 0x1a3a2a, colorPico: 0xe2b23a, colorPata: 0xe2b23a,
      extras: L => [{ hueso: 'cabeza', geo: pCaja(L * 0.035, L * 0.16, L * 0.18), en: [0, L * 0.17, 0.01], color: 0xe02a20 }, { hueso: 'cabeza', geo: pCaja(L * 0.03, L * 0.1, L * 0.05), en: [0, -L * 0.12, L * 0.1], color: 0xe02a20 },
        { hueso: 'cola', geo: pCaja(L * 0.05, L * 0.4, L * 0.3), en: [0, L * 0.18, -L * 0.1], rot: [-0.5, 0, 0], color: 0x123a2a }] }),
    paloma: v => disenoAve({ largo: 0.3, altura: 0.12, ala: 0.3, pico: 0.12, aleteo: 0.22, color: 0x8b93a3, vientre: 0x9aa2b1, colorCabeza: 0x5e6b7a, colorAla: 0x9aa2b1, puntaAla: 0x3c4450, colorCola: 0x4a5260, colorPico: 0x444444, colorPata: 0xb5505a }),
    gorrion: v => disenoAve({ largo: 0.15, altura: 0.07, ala: 0.13, pico: 0.12, aleteo: 0.12, color: 0x8a6440, vientre: 0xd8cbb0, colorCabeza: 0x6b4a2e, colorAla: 0x7a5432, puntaAla: 0x3b2a1a, colorPico: 0x333333 }) };
  function modeloQ(esp, v){ const A = ANIMQ[esp], R = cargarAnimalesQ.r; if (!A || !R) return null; const i = (v || 0) % A.m.length, k = A.m[i], gl = R[k]; if (!gl) return null;
    const clave = 'q:' + esp + ':' + i; if (cacheModelos[clave]) return cacheModelos[clave];
    const { SkeletonUtils } = THREE; const m = clonarConEsqueleto(gl.scene), tinte = A.tintes && A.tintes[i];
    m.traverse(o => { if (!o.isMesh) return; o.castShadow = true; o.frustumCulled = false; if (tinte) o.material = [].concat(o.material).map(x => tinte[x.name] != null ? Object.assign(x.clone(), { color: new THREE.Color(tinte[x.name]) }) : x).reduce((a, x, j, L) => L.length > 1 ? L : x, null); });
    const env = new THREE.Group(), g = new THREE.Group(); env.add(m); g.add(env);
    const clip = re => gl.animations.find(a => re.test(a.name)), ren = (c, n) => { if (!c) return null; const x = c.clone(); x.name = n; if (A.orejas) x.tracks = x.tracks.filter(t => !/Ear/.test(t.name)); return x; };
    const clips = [ren(clip(/^Walk$/), 'andar'), ren(clip(/^Idle$/), 'quieto'), ren(clip(/^Eating$/) || clip(/^Idle\.00[12]$/) || clip(/^Idle$/), 'comer')].filter(Boolean);
    const mez = new THREE.AnimationMixer(m); const q = clips.find(c => c.name === 'quieto'); if (q) { mez.clipAction(q).play(); mez.update(0.01); } m.updateMatrixWorld(true);
    if (A.orejas) m.traverse(o => { if (!o.isBone || !/^Ear1/.test(o.name)) return; const s = o.getWorldPosition(new THREE.Vector3()).x >= 0 ? 1 : -1, qp = o.parent.getWorldQuaternion(new THREE.Quaternion()), giro = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -s * A.orejas); o.quaternion.premultiply(qp.clone().invert().multiply(giro).multiply(qp)); o.scale.multiplyScalar(0.85); }); m.updateMatrixWorld(true);
    m.traverse(o => { if (o.isSkinnedMesh) { o.skeleton.update(); o.boundingBox = null; } });
    const c1 = new THREE.Box3().setFromObject(env), alto = Array.isArray(A.alto) ? A.alto[i] : A.alto; env.scale.setScalar(alto / Math.max(0.01, c1.getSize(new THREE.Vector3()).y)); if (A.ancho) env.scale.x *= A.ancho; env.updateMatrixWorld(true); if (A.cuernos || A.barba) try { adornos(m, A.cuernos && A.cuernos[i], A.barba); env.updateMatrixWorld(true); } catch (e) { window.errorAdornos = String(e).slice(0, 200); }
    const c2 = new THREE.Box3().setFromObject(env), cc = c2.getCenter(new THREE.Vector3()); env.position.set(-cc.x, -c2.min.y, -cc.z); mez.stopAllAction();
    const P = PROC_DISENOS[esp] ? procModelo(esp, 0) : null;
    return cacheModelos[clave] = { g, clips, vuela: false, anda: true, vel: P ? P.vel : 1 }; }
  const ANIMQ = { oveja: { m: ['oveja', 'oveja', 'oveja'], alto: 0.88, tintes: [null, { 'White.002': 0xd8cfbf }, { 'White.002': 0xb9ad98 }] },
    vaca: { m: ['vaca', 'vaca', 'vacaFrisona', 'toro'], alto: [1.45, 1.45, 1.45, 1.55], tintes: [null, { Main: 0x161412, Main_Light: 0x3a352f, Muzzle: 0x2a201a }, null, null] },
    caballo: { m: ['caballoCastano', 'caballo', 'caballoCastano', 'burro'], alto: [1.7, 1.7, 1.7, 1.35], tintes: [null, null, { Main: 0x161311, Main_Dark: 0x0c0a08, Main_Light: 0x2a2622 }, null] },
    ciervo: { m: ['ciervo'], alto: 1.9 }, cierva: { m: ['cierva'], alto: 1.35 }, lobo: { m: ['lobo', 'lobo', 'lobo'], alto: [0.92, 0.96, 0.88], tintes: [{ Main: 0x6a5a45, Main_Light: 0xb5a080 }, { Main: 0x5b5348, Main_Light: 0xa39a88 }, { Main: 0x7a654a, Main_Light: 0xc0a985 }] },
    cordero: { m: ['oveja', 'oveja', 'oveja'], alto: 0.5, tintes: [null, { 'White.002': 0xefe8da }, { 'White.002': 0xd8cfbf }] }, corzo: { m: ['cierva'], alto: 1.0, tintes: [{ Main: 0x8a5a34 }] },
    /* 23-dic noche (Carlos: «ve haciéndolas como creas mejor»): cabra montés, cabras de rebaño, perro careador y potro, sobre los modelos que ya hay */
    montes: { m: ['cierva', 'cierva', 'cierva', 'cierva'], alto: [0.9, 0.87, 0.76, 0.74], ancho: 1.24, sinAlto: true, cuernos: ['montes', 'montes', 'corto', 'corto'], tintes: [{ Main: 0x7d6247, Main_Light: 0xcdbb9c, Main_Dark: 0x2a2019, Hooves: 0x1a1512 }, { Main: 0x8b7152, Main_Light: 0xd8c8ab, Main_Dark: 0x30251c, Hooves: 0x1a1512 }, { Main: 0x9a8160, Main_Light: 0xdccdb2, Main_Dark: 0x4a3a2a }, { Main: 0x8f7553, Main_Light: 0xd2c2a5, Main_Dark: 0x45352a }] },
    cabra: { m: ['cierva', 'cierva', 'cierva', 'cierva'], alto: [0.7, 0.67, 0.71, 0.65], ancho: 1.3, sinAlto: true, cuernos: ['cabra', 'cabra', 'cabra', 'corto'], barba: true, tintes: [{ Main: 0xe9e2d3, Main_Light: 0xf5f0e6, Main_Dark: 0xc9bfa9, Hooves: 0x2a241d }, { Main: 0x1d1a18, Main_Light: 0x3a342e, Main_Dark: 0x0f0d0c }, { Main: 0x7a4626, Main_Light: 0xb98a5c, Main_Dark: 0x2c1b11 }, { Main: 0x9a8f80, Main_Light: 0xe6dfd2, Main_Dark: 0x4a433a }] },
    careador: { m: ['perroLobo', 'perroLobo'], alto: [0.56, 0.54], tintes: [null, { Material: 0x5a3520, 'Material.006': 0x2a1a12, 'Material.001': 0xe8dccb }] },
    potro: { m: ['caballoCastano', 'caballo', 'caballoCastano'], alto: 1.12, tintes: [null, null, { Main: 0x161311, Main_Dark: 0x0c0a08, Main_Light: 0x2a2622 }] },
    ternero: { m: ['vaca', 'vaca', 'vacaFrisona', 'vaca'], alto: 0.9, tintes: [null, { Main: 0x161412, Main_Light: 0x3a352f, Muzzle: 0x2a201a }, null, null] },
    /* 23-dic (Carlos: «mastines guardando los rebaños en la montaña»): no hay modelo de mastín; sale del lobo: más alto y ancho, crema, leonado o atigrado, y con las orejas caídas */
    mastin: { m: ['lobo', 'lobo', 'lobo'], alto: [0.94, 0.91, 0.96], ancho: 1.3, orejas: 2.0, tintes: [{ Main: 0xc7a273, Main_Light: 0xe6d6b8, Nose: 0x151210 }, { Main: 0xe2d5bd, Main_Light: 0xf0e8d8, Nose: 0x151210 }, { Main: 0x6b543c, Main_Light: 0xb79a72, Nose: 0x151210 }] }, zorro: { m: ['zorro'], alto: 0.5 },
    perro: { m: ['perro', 'perroLobo', 'perro'], alto: [0.5, 0.64, 0.46], tintes: [null, null, { Main: 0x2a2520 }] } };
  /* 23-dic (Carlos: las personas y los animales, «muy cuadradas»): la malla de cada animal, redondeada una vez al cargar (recursos/redondea.js); todos los del mismo modelo la comparten. ANIMALES_REDONDOS = false lo quita */
  async function redondear(raiz) { if (!window.REDONDEA || window.ANIMALES_REDONDOS === false) return; const L = []; raiz.traverse(m => { if (m.isMesh) L.push(m); }); for (const m of L) { try { m.geometry = await REDONDEA_A(m.geometry); for (const x of [].concat(m.material)) if (x.flatShading) { x.flatShading = false; x.needsUpdate = true; } } catch (e) { window.errorRedondea = String(e).slice(0, 200); } } }
  async function cargarAnimalesQ(){ if (cargarAnimalesQ.r !== undefined) return cargarAnimalesQ.r;
    try { if (!(window.RECURSOS_SIM && RECURSOS_SIM.animalesQ)) await cargarScript('recursos/animales-q.js'); const R = {};
      for (const [k, d] of Object.entries(RECURSOS_SIM.animalesQ)) { R[k] = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64aBuffer(d.glb), '', ok, mal)); await redondear(R[k].scene); }
      log('3D: animales de Quaternius: ' + Object.keys(R).join(', ') + '.'); return cargarAnimalesQ.r = R; }
    catch(e) { log('3D: sin animales de Quaternius (' + e.message + ')'); return cargarAnimalesQ.r = null; } }
  function clonarConEsqueleto(src){
    const deSrc = new Map(), aClon = new Map(), clon = src.clone();
    const par = (a, b, f) => { f(a, b); for (let i = 0; i < a.children.length; i++) par(a.children[i], b.children[i], f); };
    par(src, clon, (a, b) => { deSrc.set(b, a); aClon.set(a, b); });
    clon.traverse(n => { if (!n.isSkinnedMesh) return; const s = deSrc.get(n), huesos = s.skeleton.bones;
      n.skeleton = s.skeleton.clone(); n.bindMatrix.copy(s.bindMatrix); n.skeleton.bones = huesos.map(h => aClon.get(h)); n.bind(n.skeleton, n.bindMatrix); });
    return clon;
  }
  function espejarLadoQueFalta(sm){ const g = sm.geometry, B = sm.skeleton.bones, inv = sm.skeleton.boneInverses, si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), pos = g.getAttribute('position'); if (!si || !sw || !inv) return 0;
    const gemelo = n => /_L/.test(n) ? n.replace(/_L/g, '_R') : /_R/.test(n) ? n.replace(/_R/g, '_L') : /L$/.test(n) ? n.replace(/L$/, 'R') : /R$/.test(n) ? n.replace(/R$/, 'L') : null;
    const lado = n => /_L|L$/.test(n) ? 'L' : /_R|R$/.test(n) ? 'R' : null, idx = new Map(B.map((b, i) => [b.name, i]));
    const prin = k => { let bi = 0, bw = -1; for (let c = 0; c < si.itemSize; c++) { const w = sw.getComponent(k, c); if (w > bw) { bw = w; bi = si.getComponent(k, c); } } return B[bi] ? B[bi].name : ''; };
    const n = pos.count, pv = new Array(n), cuenta = {}; for (let k = 0; k < n; k++) { pv[k] = prin(k); cuenta[pv[k]] = (cuenta[pv[k]] || 0) + 1; }
    const huerfano = nm => lado(nm) && gemelo(nm) && idx.has(gemelo(nm)) && !cuenta[gemelo(nm)];   /* hueso con piezas cuyo gemelo no tiene ninguna */
    let nh = 0; for (let k = 0; k < n; k++) if (huerfano(pv[k])) nh++; if (nh < 20) return 0; const de = lado(pv.find(huerfano));
    const bp = inv.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert())); let eje = 0, sep = 0, mid = 0;
    for (const [nm, i] of idx) { if (lado(nm) !== de) continue; const j = idx.get(gemelo(nm)); if (j == null) continue; const d = bp[i].clone().sub(bp[j]);
      for (let a = 0; a < 3; a++) if (Math.abs(d.getComponent(a)) > sep) { sep = Math.abs(d.getComponent(a)); eje = a; mid = (bp[i].getComponent(a) + bp[j].getComponent(a)) / 2; } }
    if (sep < 1e-4) return 0;
    const usa = new Uint8Array(n); for (let k = 0; k < n; k++) if (huerfano(pv[k])) usa[k] = 1;
    const I = g.index ? Array.from(g.index.array) : Array.from({ length: n }, (_, k) => k), tris = [];
    for (let t = 0; t < I.length; t += 3) if (usa[I[t]] + usa[I[t + 1]] + usa[I[t + 2]] >= 2) tris.push(I[t], I[t + 1], I[t + 2]);
    const copia = new Map(), orden = []; for (const v of tris) if (!copia.has(v)) { copia.set(v, n + orden.length); orden.push(v); }
    const bm = sm.bindMatrix, bmi = sm.bindMatrixInverse, vv = new THREE.Vector3(), nn = new THREE.Vector3(), nrm = g.getAttribute('normal');
    for (const [nombre, at] of Object.entries(g.attributes)) { const sz = at.itemSize, A = new at.array.constructor((n + orden.length) * sz); A.set(at.array);
      orden.forEach((v, q) => { const o = (n + q) * sz; for (let c = 0; c < sz; c++) A[o + c] = at.array[v * sz + c];
        if (nombre === 'position') { vv.fromBufferAttribute(at, v).applyMatrix4(bm); vv.setComponent(eje, 2 * mid - vv.getComponent(eje)); vv.applyMatrix4(bmi); A[o] = vv.x; A[o + 1] = vv.y; A[o + 2] = vv.z; }
        else if (nombre === 'normal') { nn.fromBufferAttribute(at, v).transformDirection(bm); nn.setComponent(eje, -nn.getComponent(eje)); nn.transformDirection(bmi); A[o] = nn.x; A[o + 1] = nn.y; A[o + 2] = nn.z; }
        else if (nombre === 'skinIndex') for (let c = 0; c < sz; c++) { const b = B[at.array[v * sz + c]]; if (b && lado(b.name)) { const j = idx.get(gemelo(b.name)); if (j != null) A[o + c] = j; } } });
      g.setAttribute(nombre, new THREE.BufferAttribute(A, sz, at.normalized)); }
    const nuevo = I.slice(); for (let t = 0; t < tris.length; t += 3) nuevo.push(copia.get(tris[t]), copia.get(tris[t + 2]), copia.get(tris[t + 1]));   /* vueltas al revés: el espejo invierte las caras */
    g.setIndex(nuevo); g.computeBoundingSphere(); return orden.length; }
  function arreglarSimetria(sm){ const B = sm.skeleton.bones, inv = sm.skeleton.boneInverses, si = sm.geometry.getAttribute('skinIndex'), pos = sm.geometry.getAttribute('position'); if (!si || !inv) return 0;
    const gemelo = n => /_L/.test(n) ? n.replace(/_L/g, '_R') : /_R/.test(n) ? n.replace(/_R/g, '_L') : /L$/.test(n) ? n.replace(/L$/, 'R') : /R$/.test(n) ? n.replace(/R$/, 'L') : null;
    const lado = n => /_L|L$/.test(n) ? 'L' : /_R|R$/.test(n) ? 'R' : null, idx = new Map(B.map((b, i) => [b.name, i]));
    const bp = inv.map(m => new THREE.Vector3().setFromMatrixPosition(m.clone().invert()));   /* posición de cada hueso en reposo, en el espacio de la malla */
    let eje = 0, sep = 0, mid = 0, sL = 0;
    for (const [n, i] of idx) { if (lado(n) !== 'L') continue; const j = idx.get(gemelo(n)); if (j == null) continue; const d = bp[i].clone().sub(bp[j]);
      for (let a = 0; a < 3; a++) if (Math.abs(d.getComponent(a)) > sep) { sep = Math.abs(d.getComponent(a)); eje = a; mid = (bp[i].getComponent(a) + bp[j].getComponent(a)) / 2; sL = Math.sign(d.getComponent(a)); } }
    if (sep < 1e-4) return 0; let n = 0;
    const vv = new THREE.Vector3();
    for (let k = 0; k < si.count; k++) { const x = vv.fromBufferAttribute(pos, k).applyMatrix4(sm.bindMatrix).getComponent(eje) - mid;   /* el vértice, en el mismo espacio que los huesos */ if (Math.abs(x) < sep * 0.08) continue; const quiere = Math.sign(x) === sL ? 'L' : 'R';
      for (let c = 0; c < si.itemSize; c++) { const b = B[si.getComponent(k, c)]; if (!b) continue; const l = lado(b.name); if (!l || l === quiere) continue; const j = idx.get(gemelo(b.name)); if (j == null) continue; si.setComponent(k, c, j); n++; } }
    if (n) si.needsUpdate = true; return n; }
  function disenoCuadrupedo(o){ const L = o.largo, H = o.patas, c = o.color, c2 = o.vientre || c, cp = o.colorPatas || c;
    const huesos = [{ n: 'cadera', p: [0, H + o.grosor * 0.4, -L * 0.32] }, { n: 'pecho', p: [0, 0.02, L * 0.62], padre: 'cadera' }, { n: 'cuello', p: [0, o.grosor * 0.35, L * 0.1], padre: 'pecho' },
      { n: 'cabeza', p: [0, o.cuello, o.cuello * 0.35], padre: 'cuello' }, { n: 'cola', p: [0, o.grosor * 0.25, -L * 0.08], padre: 'cadera' }, { n: 'cola2', p: [0, 0, -o.cola * 0.5], padre: 'cola' }];
    for (const [s, lado] of [[1, 'I'], [-1, 'D']]) { huesos.push({ n: 'pd' + lado, p: [s * o.grosor * 0.38, -o.grosor * 0.15, L * 0.02], padre: 'pecho' }, { n: 'pd2' + lado, p: [0, -H * 0.5, 0], padre: 'pd' + lado },
        { n: 'pt' + lado, p: [s * o.grosor * 0.38, -o.grosor * 0.15, -L * 0.02], padre: 'cadera' }, { n: 'pt2' + lado, p: [0, -H * 0.5, 0], padre: 'pt' + lado }); }
    const G = o.grosor, piezas = [
      /* v340 (Carlos: «los caballos son muy cuadrados, y las ovejas»): cuerpo de barril (dos óvalos que se solapan), cabeza ovalada con hocico que se estrecha, patas redondas con cuartilla y casco */
      { hueso: 'cadera', geo: pBola(0.5, 2), esc: [G * 0.98, G * 0.9, L * 0.68], en: [0, 0, L * 0.2], color: c, colorAbajo: c2, yCorte: H + G * 0.2 },
      { hueso: 'pecho', geo: pBola(0.5, 2), esc: [G * 1.02, G * 1.0, L * 0.56], en: [0, 0, L * 0.0], color: c, colorAbajo: c2, yCorte: H + G * 0.2 },
      { hueso: 'cadera', geo: pBola(0.5, 2), esc: [G * 1.04, G * 0.98, L * 0.6], en: [0, -G * 0.02, L * 0.5], color: c, colorAbajo: c2, yCorte: H + G * 0.2 },   /* la panza, para que no haga cintura */
      { hueso: 'cuello', geo: pCil(G * 0.24, G * 0.36, o.cuello * 1.15, 10), en: [0, o.cuello * 0.45, o.cuello * 0.15], rot: [0.4, 0, 0], color: c },
      { hueso: 'cuello', geo: pBola(0.5, 2), esc: [G * 0.7, G * 0.72, G * 0.78], en: [0, 0, 0], color: c },   /* v349 (Carlos: «cuando mueven la cabeza… cabeza y cuerpo separados»): bola en la unión, tapa el hueco al bajar a pastar */
      { hueso: 'cabeza', geo: pBola(0.5, 2), esc: [G * 0.58, G * 0.56, G * 0.66].map((x, i) => x * ((o.escCabeza || [1, 1, 1])[i])), en: [0, 0, 0], color: o.colorCabeza || c },
      { hueso: 'cabeza', geo: pBola(0.5, 2), esc: [G * 0.4, G * 0.42, o.hocico * 1.1 + G * 0.32], en: [0, -G * 0.13, G * 0.1 + o.hocico * 0.55], color: o.colorHocico || c },   /* el hocico sale de la cabeza estrechándose */
      { hueso: 'cabeza', geo: pBola(0.5, 1), esc: [G * 0.16, G * 0.08, G * 0.05], en: [0, -G * 0.1, G * 0.24 + o.hocico * 1.1], color: 0x1a1a1a },
      { hueso: 'cola', geo: pCil(G * 0.12, G * 0.16, o.cola * 0.55, 5), en: [0, 0, -o.cola * 0.25], rot: [Math.PI / 2, 0, 0], color: c },
      { hueso: 'cola2', geo: pCil(o.colaGorda ? G * 0.2 : G * 0.08, G * 0.12, o.cola * 0.55, 5), en: [0, 0, -o.cola * 0.25], rot: [Math.PI / 2, 0, 0], color: o.puntaCola || c } ];
    for (const s of [1, -1]) { piezas.push({ hueso: 'cabeza', geo: pCono(G * (o.anchoOreja || o.oreja) * 0.5, G * o.oreja, 4), esc: [1, 1, 0.45], en: o.orejaLado ? [s * G * 0.34, G * 0.12, -G * 0.05] : [s * G * 0.2, G * 0.38, -G * 0.05], rot: o.orejaLado ? [0, 0, s * 1.75] : [-0.15, 0, s * 0.2], color: o.colorOreja || c });
      piezas.push({ hueso: 'cabeza', geo: pBola(G * 0.045, 1), en: [s * G * 0.26, G * 0.08, G * 0.18], color: 0x111111 }); }
    for (const l of ['I', 'D']) for (const pr of ['pd', 'pt']) { piezas.push({ hueso: pr + l, geo: pCil(G * (pr === 'pt' ? 0.22 : 0.17) * (o.musloFino || 1), G * 0.09, H * 0.6, 8), en: [0, -H * 0.22, 0], color: o.colorMuslo || c });   /* el muslo, ancho arriba */
      piezas.push({ hueso: pr + '2' + l, geo: pBola(G * 0.085, 1), en: [0, 0, 0], color: cp }); piezas.push({ hueso: pr + '2' + l, geo: pCil(G * 0.075, G * 0.065, H * 0.5, 8), en: [0, -H * 0.25, 0], color: cp }); piezas.push({ hueso: pr + '2' + l, geo: pCil(G * 0.1, G * 0.085, G * 0.12, 8), en: [0, -H * 0.47, 0], color: 0x1d1a17 }); }
    if (o.extras) piezas.push(...o.extras(G, L, H));
    const paso = (t, f) => pSin(pPI2 * (t + f));
    const clips = {
      andar: { dur: o.paso, f: t => ({ _y: Math.abs(pSin(pPI2 * t * 2)) * H * 0.03, cuello: [0.05 * pSin(pPI2 * t * 2), 0, 0], cabeza: [0.08 * pSin(pPI2 * t * 2), 0, 0], cola: [0.2 + o.colaArriba, 0.3 * pSin(pPI2 * t), 0], cola2: [0.15, 0.4 * pSin(pPI2 * t + 1), 0],
        pdI: [0.5 * paso(t, 0), 0, 0], pd2I: [-0.6 * Math.max(0, paso(t, 0.25)), 0, 0], ptD: [0.5 * paso(t, 0.05), 0, 0], pt2D: [0.7 * Math.max(0, paso(t, 0.3)), 0, 0],
        pdD: [0.5 * paso(t, 0.5), 0, 0], pd2D: [-0.6 * Math.max(0, paso(t, 0.75)), 0, 0], ptI: [0.5 * paso(t, 0.55), 0, 0], pt2I: [0.7 * Math.max(0, paso(t, 0.8)), 0, 0] }) },
      quieto: { dur: 4, f: t => ({ _y: pSin(pPI2 * t * 2) * H * 0.008, cuello: [0.1 + 0.08 * pSin(pPI2 * t), 0, 0], cabeza: [0, 0.5 * pSin(pPI2 * t), 0], cola: [0.1 + o.colaArriba, 0.35 * pSin(pPI2 * t * 2), 0], cola2: [0.2, 0.5 * pSin(pPI2 * t * 2 + 1), 0] }) },
      comer: { dur: 3, f: t => ({ pecho: [0.12, 0, 0], cuello: [1.55 + 0.08 * pSin(pPI2 * t * 3), 0, 0], cabeza: [0.15, 0.15 * pSin(pPI2 * t), 0],   /* v349: el cuello baja hasta la hierba (antes se quedaba horizontal con la cabeza colgando) */ cola: [0.1 + o.colaArriba, 0.3 * pSin(pPI2 * t * 2), 0] }) } };
    return { huesos, piezas, clips, anda: true, vel: o.vel }; }
  const azarEdif = seed => { let sem = (seed * 2654435761) >>> 0 || 7; return () => { sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function disenoAve(o){ const L = o.largo, c = o.color, huesos = [{ n: 'cuerpo', p: [0, o.altura, 0] }, { n: 'cabeza', p: [0, L * 0.18, L * 0.35], padre: 'cuerpo' }, { n: 'cola', p: [0, 0, -L * 0.38], padre: 'cuerpo' }];
    for (const [s, l] of [[1, 'I'], [-1, 'D']]) huesos.push({ n: 'ala' + l, p: [s * L * 0.16, L * 0.08, L * 0.05], padre: 'cuerpo' }, { n: 'ala2' + l, p: [s * o.ala * 0.5, 0, 0], padre: 'ala' + l }, { n: 'pata' + l, p: [s * L * 0.06, -L * 0.15, 0], padre: 'cuerpo' });
    const piezas = [{ hueso: 'cuerpo', geo: pBola(L * 0.25, 1), esc: [0.8, 0.8, 1.45], color: c, colorAbajo: o.vientre || c, yCorte: o.altura - L * 0.05 },
      { hueso: 'cabeza', geo: pBola(L * 0.14, 1), color: o.colorCabeza || c }, { hueso: 'cabeza', geo: pCono(L * 0.05, L * o.pico, 4), rot: [Math.PI / 2, 0, 0], en: [0, -L * 0.02, L * 0.12 + L * o.pico / 2], color: o.colorPico || 0x333333 },
      { hueso: 'cola', geo: pCaja(L * 0.22, L * 0.03, L * 0.35), en: [0, 0, -L * 0.15], color: o.colorCola || c } ];
    for (const s of [1, -1]) piezas.push({ hueso: 'cabeza', geo: pCaja(L * 0.03, L * 0.03, L * 0.02), en: [s * L * 0.1, L * 0.03, L * 0.07], color: 0x111111 });
    for (const [s, l] of [[1, 'I'], [-1, 'D']]) { piezas.push({ hueso: 'ala' + l, geo: pCaja(o.ala * 0.5, L * 0.03, L * 0.42), en: [s * o.ala * 0.25, 0, -L * 0.05], color: o.colorAla || c },
        { hueso: 'ala2' + l, geo: pCaja(o.ala * 0.5, L * 0.025, L * 0.3), en: [s * o.ala * 0.25, 0, -L * 0.1], color: o.puntaAla || o.colorAla || c },
        { hueso: 'pata' + l, geo: pCil(L * (o.patas ? 0.035 : 0.02), L * (o.patas ? 0.028 : 0.015), o.patas || L * 0.2, 4), en: [0, -(o.patas || L * 0.16) / 2, 0], color: o.colorPata || 0x8a6a3a }); }
    if (o.extras) piezas.push(...o.extras(L));
    const clips = {
      volar: { dur: o.aleteo, f: t => { const a = pSin(pPI2 * t); return { _y: -a * L * 0.08, alaI: [0, 0, 0.5 * a], ala2I: [0, 0, 0.3 * pSin(pPI2 * t - 0.6)], alaD: [0, 0, -0.5 * a], ala2D: [0, 0, -0.3 * pSin(pPI2 * t - 0.6)], cola: [0.1 * a, 0, 0], pataI: [1.2, 0, 0], pataD: [1.2, 0, 0] }; } },
      andar: { dur: 0.7, f: t => { const a = pSin(pPI2 * t); return { _y: Math.abs(a) * L * 0.04, pataI: [0.5 * a, 0, 0], pataD: [-0.5 * a, 0, 0], cabeza: [0, 0, 0], alaI: [0, 1.45, -0.25], alaD: [0, -1.45, 0.25], ala2I: [0, 0.25, 0], ala2D: [0, -0.25, 0], cuerpo: [0.05 * a, 0, 0] }; } },
      comer: { dur: 1.6, f: t => { const p = Math.max(0, pSin(pPI2 * t * 2)); return { cuerpo: [0.5 * p, 0, 0], cabeza: [0.6 * p, 0, 0], alaI: [0, 1.45, -0.25], alaD: [0, -1.45, 0.25], ala2I: [0, 0.25, 0], ala2D: [0, -0.25, 0] }; } },
      quieto: { dur: 3, f: t => ({ alaI: [0, 1.45, -0.25], ala2I: [0, 0.25, 0], alaD: [0, -1.45, 0.25], ala2D: [0, -0.25, 0],   /* alas plegadas hacia atrás, pegadas al cuerpo */ cabeza: [0.6 * Math.max(0, pSin(pPI2 * t * 2)), 0.4 * pSin(pPI2 * t), 0], cola: [-0.2, 0, 0] }) } };
    return { huesos, piezas, clips, vuela: !o.suelo, anda: !!o.suelo, vel: o.vel || 0.4 }; }
  function b64aBuffer(s){ const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; }  /* nuevos: buitre leonado (planea sobre los puertos) y cigüeña blanca (en prados y riberas) */
  PROC_DISENOS.buitre = v => disenoAve({ largo: 1.0, altura: 0.5, ala: 1.35, pico: 0.12, aleteo: 1.4, color: 0x8a6a42, vientre: 0x9a7a52, colorCabeza: 0xe8dcc6, colorAla: 0x7a5a36, puntaAla: 0x1e1610, colorCola: 0x2a2018, colorPico: 0x6a6a6a, colorPata: 0x7a7a7a });
  PROC_DISENOS.paloma = v => disenoAve({ suelo: true, largo: 0.33, altura: 0.2, patas: 0.06, ala: 0.3, pico: 0.03, aleteo: 5, vel: 0.35, color: [0x8a8f98, 0x9a9ea6, 0x7c8088][v % 3], vientre: 0xa8acb4, colorCabeza: 0x6a7080, colorAla: 0x8f949c, puntaAla: 0x3a3e46, colorCola: 0x5a5e66, colorPico: 0x3a3a3a, colorPata: 0xc86a6a });   /* 15-dic (Carlos: «no veo aves en Madrid»): palomas en los parques */
  PROC_DISENOS.ciguena = v => disenoAve({ suelo: true, largo: 0.9, altura: 0.75, patas: 0.55, ala: 0.5, pico: 0.38, aleteo: 0.9, vel: 0.5, color: 0xf2f0ea, vientre: 0xf6f4ee, colorCabeza: 0xf4f2ec, colorAla: 0xf0eee8, puntaAla: 0x141414, colorCola: 0xf0eee8, colorPico: 0xd2381e, colorPata: 0xd2381e });

  /* ---------------- dónde va cada uno (clase de uso → [probabilidad por cuadro de 100 m, grupos]) ----------------
     grupo: [especie, mín, máx, peso]. Clases: 3 cereal, 4 huerta, 5 olivar, 6 pradera, 7 pastizal, 8 matorral, 9 encinar, 10 dehesa,
     11-12 robledal/hayedo, 13-15 pinares, 16 ribera, 20 parque urbano */
  /* cuernos y barba, pegados al hueso de la cabeza. Los arcos van en metros del mundo: el sitio sale de la posición de las orejas y del hueso */
  function adornos(m, cuerno, barba) { let H = null, o1 = null, o2 = null; m.traverse(o => { if (!o.isBone) return; if (o.name === 'Head') H = o; else if (/^Ear1/.test(o.name)) { if (o1) o2 = o; else o1 = o; } }); if (!H || !o2) return; const V = o => o.getWorldPosition(new THREE.Vector3()), a = V(o1), b = V(o2), c = a.clone().add(b).multiplyScalar(0.5), sep = Math.max(0.03, Math.abs(a.x - b.x) / 2);
    const mat = new THREE.MeshLambertMaterial({ color: cuerno === 'montes' ? 0x54483a : 0x7d6c55 }), pega = g => { const q = new THREE.Mesh(g, mat); q.castShadow = true; m.parent.parent.add(q); q.updateMatrixWorld(true); H.attach(q); return q; };
    /* un tubo que se afina: puntos en (x, y, z) desde la frente */
    const tubo = (P, r0, r1) => { const cu = new THREE.CatmullRomCurve3(P.map(p => new THREE.Vector3(...p))), n = 14, k = 7, F = cu.computeFrenetFrames(n), pos = [], ix = []; for (let i = 0; i <= n; i++) { const p = cu.getPointAt(i / n), rr = r0 + (r1 - r0) * (i / n), nudo = 1 + (i % 2 ? 0.1 : 0); for (let j = 0; j < k; j++) { const an = j / k * pPI2, x = Math.cos(an) * rr * nudo, y = pSin(an) * rr * nudo; pos.push(p.x + F.normals[i].x * x + F.binormals[i].x * y, p.y + F.normals[i].y * x + F.binormals[i].y * y, p.z + F.normals[i].z * x + F.binormals[i].z * y); } } for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = i * k + j, q = i * k + (j + 1) % k; ix.push(p, q, p + k, q, q + k, p + k); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    const E = { montes: [[0, 0, 0], [0.05, 0.2, -0.03], [0.13, 0.38, -0.16], [0.2, 0.44, -0.34], [0.22, 0.4, -0.5]], cabra: [[0, 0, 0], [0.02, 0.11, -0.03], [0.05, 0.19, -0.1], [0.08, 0.22, -0.19]], corto: [[0, 0, 0], [0.01, 0.06, -0.015], [0.025, 0.11, -0.05]] }[cuerno], R = { montes: [0.034, 0.007], cabra: [0.017, 0.004], corto: [0.013, 0.004] }[cuerno];
    if (E) for (const s of [1, -1]) pega(tubo(E.map(([x, y, z]) => [c.x + s * (sep * 0.42 + x), c.y + 0.015 + y, c.z + 0.02 + z]), R[0], R[1]));
    if (barba) { const g = new THREE.ConeGeometry(0.022, 0.13, 7); g.rotateX(Math.PI); g.translate(c.x, c.y - 0.135, c.z + 0.1); pega(g).material = new THREE.MeshLambertMaterial({ color: 0xcfc4b0 }); } }
  const PASTO = [['vaca', 2, 6, 4], ['oveja', 6, 14, 4], ['caballo', 1, 4, 2], ['ciguena', 1, 3, 1]];
  const MONTE = [['lobo', 4, 7, 3], ['cierva', 2, 4, 2], ['ciervo', 1, 2, 2], ['corzo', 1, 3, 2], ['jabali', 1, 3, 3], ['zorro', 1, 1, 1]];
  const TABLA = {
    6: [0.22, PASTO], 7: [0.2, PASTO], 10: [0.25, [['vaca', 3, 7, 4], ['vaca', 1, 1, 1], ['oveja', 6, 14, 3], ['caballo', 1, 3, 1], ['cierva', 1, 3, 1]]],
    3: [0.07, [['oveja', 8, 16, 2], ['conejo', 1, 3, 5], ['ciguena', 1, 2, 1]]], 4: [0.05, [['gallina', 3, 6, 2], ['perro', 1, 1, 1], ['ciguena', 1, 2, 1]]],
    5: [0.06, [['conejo', 1, 3, 4], ['perro', 1, 1, 1]]], 8: [0.12, [['oveja', 6, 12, 2], ['conejo', 1, 3, 5], ['zorro', 1, 1, 1], ['jabali', 1, 2, 1]]],   /* 15-dic (Carlos: «no veo conejos en general»): más conejos en olivar y matorral */
    9: [0.12, MONTE], 11: [0.13, MONTE], 12: [0.13, MONTE], 13: [0.1, MONTE], 14: [0.09, MONTE], 15: [0.12, MONTE],
    16: [0.08, [['ciguena', 1, 2, 2], ['conejo', 1, 2, 1], ['jabali', 1, 2, 1], ['vaca', 2, 4, 1]]], 20: [0.22, [['perro', 1, 2, 3], ['paloma', 4, 9, 3], ['conejo', 1, 2, 1]]] };   /* 15-dic (Carlos: «falta alguna persona, algún perro, animales del entorno de ciudad»): parques urbanos con perros y palomas */
  /* 24-dic (Carlos: «el mastín podría ladrar al pasar»): ladrido grave hecho con el propio navegador (sin fichero de sonido): dos o tres golpes, más flojo cuanto más lejos y por el lado en que está el perro.
     window.LADRIDOS = false lo calla */
  let ACL = null, tLadra = 0; const LAD = { n: 0 }; window.LADRIDO = LAD;
  /* F17 27-dic: nada suena con la pantalla de carga puesta, parado o en pausa */
  const forzado = () => !!(window.SONIDOS_ANIMALES && SONIDOS_ANIMALES.forzar);
  const callado = () => { try { if (forzado()) return false; const st = window.SIM_ESTADO ? SIM_ESTADO() : null; return !!(st && (st.carga || !st.rodando || st.pausa)); } catch (e) { return false; } };
  /* F17: ¿va el ciclista por un casco urbano? (pavimento en 3 o más de 8 puntos a 12 m; se mira una vez por segundo) */
  let tCasco = 0, vCasco = false; const enCasco = () => { try { if (forzado()) return false; const ah = performance.now(); if (ah < tCasco) return vCasco; tCasco = ah + 1000; vCasco = false; if (!window.C5 || !C5.enPavimento || !window.Rodar || !Rodar.pos) return false; let n = 0; for (let a = 0; a < 8; a++) if (C5.enPavimento(Rodar.pos.x + Math.cos(a * Math.PI / 4) * 12, Rodar.pos.y + Math.sin(a * Math.PI / 4) * 12)) n++; vCasco = n >= 3 || !!(C5.enCasco && C5.enCasco(Rodar.pos.x, Rodar.pos.y)); LAD.casco = vCasco; return vCasco; } catch (e) { return false; } };
  /* 25-dic (Carlos: «el ladrido del mastín… no ha quedado muy conseguido», «el aullido del lobo tampoco queda muy bien»): suenan SUS grabaciones (recursos/sonidos/). Se piden cuando hay un mastín o un lobo a menos de 400 m; si el fichero no llega, suena el de antes.
     window.SONIDOS_GRABADOS = false vuelve al fabricado. SONIDOS_ANIMALES.prueba('mastin' | 'lobo', metros) lo hace sonar sin tener el animal delante */
  const GRAB = {}; window.SONIDOS_ANIMALES = GRAB;
  function grabado(k) { if (window.SONIDOS_GRABADOS === false) return null; let q = GRAB[k]; if (!q) { q = GRAB[k] = { est: 'pide', buf: null }; fetch('recursos/sonidos/' + k + '.mp3?v=25dic').then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); }).then(a => new Promise((ok, mal) => { const p = ACL.decodeAudioData(a, ok, mal); if (p && p.then) p.then(ok, mal); })).then(b => { q.buf = b; q.est = 'listo'; }).catch(e => { q.est = 'fallo'; q.error = String(e).slice(0, 160); }); } return q.buf; }
  function precarga(k) { try { if (GRAB[k]) return; ACL = ACL || new (window.AudioContext || window.webkitAudioContext)(); grabado(k); } catch (e) {} }
  function suena(buf, vol, pan, ritmo, corte, eco, cuando, desde, dura) { const src = ACL.createBufferSource(), g = ACL.createGain(), lp = ACL.createBiquadFilter(), pa = ACL.createStereoPanner ? ACL.createStereoPanner() : ACL.createGain(); src.buffer = buf; src.playbackRate.value = ritmo; g.gain.value = vol; lp.type = 'lowpass'; lp.frequency.value = Math.max(900, corte); if (pa.pan) pa.pan.value = Math.max(-0.8, Math.min(0.8, pan)); src.connect(lp); lp.connect(g); g.connect(pa); pa.connect(ACL.destination);
    let cola = 300; if (eco) { const de = ACL.createDelay(1), re = ACL.createGain(); de.delayTime.value = 0.31; re.gain.value = eco; g.connect(de); de.connect(re); re.connect(de); re.connect(pa); cola = 4000; }
    src.onended = () => setTimeout(() => { try { pa.disconnect(); } catch (e) {} }, cola); { const t0 = ACL.currentTime + 0.03 + (cuando || 0); if (dura) { const fin = t0 + dura / ritmo; g.gain.setValueAtTime(vol, Math.max(t0, fin - 0.08)); g.gain.linearRampToValueAtTime(0.0001, fin); src.start(t0, desde || 0, dura); } else src.start(t0, desde || 0); } }
  /* 25-dic noche (Carlos mandó cuatro grabaciones más: campana, oveja, cencerro y vaca). GANADO: vacas, ovejas y cabras mugen o balan de vez en cuando a menos de 50 m (cada animal espera
     entre 12 y 37 s; entre dos voces cualesquiera pasan 2,5-6,5 s, para que un rebaño no sea un griterío); uno de cada tres lleva cencerro. De la grabación de la oveja se usa cada vez uno de sus tres balidos */
  const SONA = { vaca: ['vaca', 0.95, 1], toro: ['vaca', 0.8, 1], ternero: ['vaca', 1.25, 0.8], oveja: ['oveja', 1, 0.9], cordero: ['oveja', 1.3, 0.8], cabra: ['oveja', 1.15, 0.85] }, TROZO = { oveja: [[0.12, 0.9], [2.2, 1.1], [3.3, 1.35]], vaca: [[0.35, 1.9]] };
  let tVoz = 0, tCenc = 0; const audioListo = () => { try { ACL = ACL || new (window.AudioContext || window.webkitAudioContext)(); if (ACL.state === 'suspended') { ACL.resume().catch(() => {}); return ACL.state !== 'suspended'; } return true; } catch (e) { return false; } };
  const panDe = (x, y) => { try { const m = (window.V3 || v3).cam.matrixWorld.elements, vx = x - m[12], vz = -y - m[14], l = Math.hypot(vx, vz) || 1; return (vx * m[0] + vz * m[2]) / l; } catch (e) { return 0; } };
  function vozGanado(o, d) { try { if (window.LADRIDOS === false || callado() || (d > 20 && enCasco())) return; const S = SONA[o.esp], ah = performance.now(); precarga(S[0]); precarga('cencerro'); if (o.tV == null) { o.tV = ah + Math.random() * 14000; o.tC = ah + Math.random() * 6000; }
      if (d < 55 && ah > tCenc && ah > o.tC && (o.sem % 3) === 0) { const b = audioListo() && grabado('cencerro'); if (b) { suena(b, 5 * Math.pow(Math.max(0, 1 - d / 60), 1.3), panDe(o.x, o.y), 0.88 + (o.sem % 7) * 0.04, 7000 - 60 * d, 0, 0, 0.15, 1.25); tCenc = ah + 1500 + Math.random() * 2500; o.tC = ah + 5000 + Math.random() * 9000; LAD.cencerros = (LAD.cencerros || 0) + 1; } }
      if (d < 50 && ah > tVoz && ah > o.tV) { const b = audioListo() && grabado(S[0]); if (b) { const T = TROZO[S[0]], tr = T[Math.floor(Math.random() * T.length)]; suena(b, S[2] * Math.pow(Math.max(0, 1 - d / 55), 1.3), panDe(o.x, o.y), S[1] * (0.95 + Math.random() * 0.1), 6500 - 80 * d, 0, 0, tr[0], tr[1]); tVoz = ah + 2500 + Math.random() * 4000; o.tV = ah + 12000 + Math.random() * 25000; LAD.voces = (LAD.voces || 0) + 1; } } } catch (e) { LAD.error = String(e).slice(0, 200); } }
  /* CAMPANAS: al pasar a menos de 160 m de una iglesia de la guía, de 3 a 5 toques, cada iglesia con su tono (de la posición). Una iglesia no repite en 10 minutos; entre dos iglesias, 45 s.
     window.CAMPANAS = false las calla */
  const CAMP = new Map(); let tCamp = 0; const ES_IGLESIA = /iglesia|catedral|ermita|convento|monasterio|colegiata|santuario|bas[ií]lica|parroquia|capilla|vera cruz/i;
  function tocaCampana(x, y, d, sem) { const b = audioListo() && grabado('campana-iglesia'); if (!b) return false; const n = 3 + (sem % 3), tono = 0.84 + (sem % 9) * 0.04, vol = 1.6 * Math.pow(Math.max(0.05, 1 - d / 210), 1.2), pan = panDe(x, y); for (let k = 0; k < n; k++) suena(b, vol * (k === 0 ? 1 : 0.92), pan * 0.7, tono, 6000 - 18 * d, 0.12, k * 2.15); LAD.campanas = (LAD.campanas || 0) + 1; return true; }
  setInterval(() => { try { if (window.LADRIDOS === false || window.CAMPANAS === false || !window.C5 || !C5.guiaCerca || !window.Rodar || !Rodar.pos) return; const st = window.SIM_ESTADO ? SIM_ESTADO() : null; if (!st || !st.rodando || st.pausa || st.carga || document.hidden) return;
      const ah = performance.now(), X = Rodar.pos.x, Y = Rodar.pos.y; let mejor = null; for (const [d, o] of C5.guiaCerca(X, Y, 400)) { if (o.t !== 'singular' || !ES_IGLESIA.test(o.n || '')) continue; if (d < 400) precarga('campana-iglesia'); if (d > 160) continue; const u = CAMP.get(o.id); if (u && ah - u < 600000) continue; if (!mejor || d < mejor[0]) mejor = [d, o]; }
      if (!mejor || ah < tCamp) return; const o = mejor[1], sem = Math.abs(Math.round(o.xy[0] * 7 + o.xy[1] * 13)); if (tocaCampana(o.xy[0], o.xy[1], mejor[0], sem)) { CAMP.set(o.id, ah); tCamp = ah + 45000; } } catch (e) { LAD.error = String(e).slice(0, 200); } }, 2000);
  GRAB.prueba = (cual, d) => { precarga('ladrido-mastin'); precarga('aullido-lobo'); if (SONA[cual]) { tVoz = 0; tCenc = 0; return vozGanado({ esp: cual, x: 0, y: 0, sem: 3, tV: 0, tC: 0 }, d == null ? 15 : d); } if (cual === 'campana') { precarga('campana-iglesia'); return tocaCampana(0, 0, d == null ? 60 : d, 4); } return cual === 'lobo' ? aulla(d == null ? 30 : d, 0) : ladra(d == null ? 10 : d, 0); };
  function ladra(d, pan) { try { if (window.LADRIDOS === false || callado() || (d > 20 && enCasco())) return; ACL = ACL || new (window.AudioContext || window.webkitAudioContext)(); if (ACL.state === 'suspended') { ACL.resume().catch(() => {}); if (ACL.state === 'suspended') { LAD.dormido = true; return; } }
      const bL = grabado('ladrido-mastin'); if (bL) { const vl = Math.pow(Math.max(0, 1 - d / 48), 1.4); if (vl < 0.01) return; suena(bL, vl, pan, 0.84 + Math.random() * 0.12, 6500 - 100 * d, 0, 0); LAD.n++; LAD.grabados = (LAD.grabados || 0) + 1; return; }
      const vol = 0.5 * Math.pow(Math.max(0, 1 - d / 48), 1.4); if (vol < 0.01) return; const sal = ACL.createGain(); sal.gain.value = vol; const pa = ACL.createStereoPanner ? ACL.createStereoPanner() : null; if (pa) { pa.pan.value = Math.max(-0.8, Math.min(0.8, pan)); sal.connect(pa); pa.connect(ACL.destination); } else sal.connect(ACL.destination);
      const N = 2 + Math.floor(Math.random() * 2), gr = 0.92 + Math.random() * 0.16; let t = ACL.currentTime + 0.03; for (let k = 0; k < N; k++) { const D = 0.17 + Math.random() * 0.05, o = ACL.createOscillator(), g = ACL.createGain(), f1 = ACL.createBiquadFilter(), f2 = ACL.createBiquadFilter(), g2 = ACL.createGain();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(150 * gr, t); o.frequency.exponentialRampToValueAtTime(265 * gr, t + 0.035); o.frequency.exponentialRampToValueAtTime(105 * gr, t + D);
        f1.type = 'bandpass'; f1.frequency.setValueAtTime(420, t); f1.frequency.linearRampToValueAtTime(720, t + 0.05); f1.frequency.linearRampToValueAtTime(360, t + D); f1.Q.value = 1.6; f2.type = 'bandpass'; f2.frequency.value = 1250; f2.Q.value = 2.2; g2.gain.value = 0.35;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.6, t + 0.018); g.gain.exponentialRampToValueAtTime(0.7, t + D * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + D);
        const nb = ACL.createBufferSource(), B = ACL.createBuffer(1, Math.ceil(ACL.sampleRate * D), ACL.sampleRate), X = B.getChannelData(0); for (let i = 0; i < X.length; i++) X[i] = (Math.random() * 2 - 1) * (1 - i / X.length); nb.buffer = B; const gn = ACL.createGain(), fn = ACL.createBiquadFilter(); fn.type = 'bandpass'; fn.frequency.value = 900; fn.Q.value = 0.8; gn.gain.value = 0.5;
        o.connect(f1); o.connect(f2); f2.connect(g2); f1.connect(g); g2.connect(g); nb.connect(fn); fn.connect(gn); gn.connect(g); g.connect(sal); o.start(t); o.stop(t + D + 0.02); nb.start(t); t += D + 0.13 + Math.random() * 0.12; } LAD.n++; } catch (e) { LAD.error = String(e).slice(0, 200); } }
  /* 24-dic (Carlos: «¿pueden aullar al acercarme?»): aullido largo de un lobo y, casi siempre, otro que le contesta, con algo de eco de monte */
  let tAulla = 0; function aulla(d, pan) { try { if (window.LADRIDOS === false || callado() || enCasco()) return; ACL = ACL || new (window.AudioContext || window.webkitAudioContext)(); if (ACL.state === 'suspended') { ACL.resume().catch(() => {}); if (ACL.state === 'suspended') return; }
      const bA = grabado('aullido-lobo'); if (bA) { const va = 1.4 * Math.max(0.12, 1 - d / 160); suena(bA, va, pan, 0.96 + Math.random() * 0.08, 5000 - 20 * d, 0.22, 0); if (Math.random() < 0.7) suena(bA, va * 0.5, -pan * 0.6 + (Math.random() - 0.5) * 0.5, Math.random() < 0.5 ? 0.86 + Math.random() * 0.05 : 1.08 + Math.random() * 0.06, 2600 - 8 * d, 0.3, 2.4 + Math.random() * 1.6); LAD.aullidos = (LAD.aullidos || 0) + 1; LAD.aullidosGrabados = (LAD.aullidosGrabados || 0) + 1; return; }
      const vol = 0.42 * Math.max(0.12, 1 - d / 160), sal = ACL.createGain(), lp = ACL.createBiquadFilter(), eco = ACL.createDelay(1), re = ACL.createGain(); sal.gain.value = vol; lp.type = 'lowpass'; lp.frequency.value = 1500; eco.delayTime.value = 0.31; re.gain.value = 0.33; const pa = ACL.createStereoPanner ? ACL.createStereoPanner() : ACL.createGain(); if (pa.pan) pa.pan.value = Math.max(-0.7, Math.min(0.7, pan));
      sal.connect(lp); lp.connect(pa); lp.connect(eco); eco.connect(re); re.connect(eco); re.connect(pa); pa.connect(ACL.destination); setTimeout(() => { try { re.gain.value = 0; pa.disconnect(); } catch (e) {} }, 14000);
      const uno = (t, f, D, a) => { const o = ACL.createOscillator(), o2 = ACL.createOscillator(), g = ACL.createGain(), g2 = ACL.createGain(), vb = ACL.createOscillator(), vg = ACL.createGain(); o.type = 'triangle'; o2.type = 'sine'; for (const [q, m] of [[o, 1], [o2, 2]]) { q.frequency.setValueAtTime(f * 0.62 * m, t); q.frequency.exponentialRampToValueAtTime(f * 1.06 * m, t + 0.55); q.frequency.exponentialRampToValueAtTime(f * m, t + 0.95); q.frequency.setValueAtTime(f * m, t + D * 0.62); q.frequency.exponentialRampToValueAtTime(f * 0.66 * m, t + D); }
        vb.frequency.value = 5.2; vg.gain.value = f * 0.012; vb.connect(vg); vg.connect(o.frequency); g2.gain.value = 0.22; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.4); g.gain.setValueAtTime(a, t + D * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + D); o.connect(g); o2.connect(g2); g2.connect(g); g.connect(sal); for (const q of [o, o2, vb]) { q.start(t); q.stop(t + D + 0.05); } };
      const t = ACL.currentTime + 0.05, f = 430 + Math.random() * 90; uno(t, f, 3.1 + Math.random() * 0.9, 1); if (Math.random() < 0.8) uno(t + 1.1 + Math.random() * 0.9, f * (1.12 + Math.random() * 0.16), 2.7 + Math.random() * 0.9, 0.6); if (Math.random() < 0.4) uno(t + 2.4 + Math.random(), f * 0.88, 3, 0.45); LAD.aullidos = (LAD.aullidos || 0) + 1; } catch (e) { LAD.error = String(e).slice(0, 200); } }
  /* 24-dic (Carlos: «veo los animales un poco pequeños, no se distinguen bien»): un 35 % más grandes; vacas y caballos, 18 %; el pastor, 10 %, como la gente. window.ANIMALES_ESCALA los sube o baja todos */
  const GRANDE = { vaca: 1.18, caballo: 1.18, toro: 1.18, ciervo: 1.2, ternero: 1.25, potro: 1.25 }, tamano = esp => esp === "pastor" ? 1.1 : (ALTO[esp] || 1) * (GRANDE[esp] || 1.35) * (window.ANIMALES_ESCALA || 1);
  const HUYE = { urraca: 16, perdiz: 13, pato: 9 };   /* metros a los que se asusta */
  const ALTO = { urraca: 1.2, perdiz: 1.2, pato: 1.15, conejo: 1.4, gallina: 1.4, gallo: 1.4, paloma: 1.5 };   /* los pequeños, algo mayores para que se vean */
  const hsh = (x, y, k) => { let h = (Math.imul(x | 0, 73856093) ^ Math.imul(y | 0, 19349663) ^ Math.imul(k | 0, 83492791)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489909) >>> 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const pick = (L, r) => { let t = 0; for (const g of L) t += g[3]; let a = r * t; for (const g of L) { if ((a -= g[3]) <= 0) return g; } return L[L.length - 1]; };

  /* 23-dic (Carlos: «el pastor con los rebaños y con ese perro»): una de las personas de pie, con sombrero, cayado, zurrón y manta al hombro */
  function modeloPastor(v) { const clave = 'pastor:' + v; if (cacheModelos[clave]) return cacheModelos[clave]; const L = window.GENTE && GENTE.listas; if (!L) return null;
    /* 29-dic (Carlos: «has mirado el pastor de ovejas?»): el pastor nuevo ya viene con sombrero, cayado, zurrón y manta hechos a su medida (recursos/gente-h.js) */
    const PN = L.filter(q => q.k === 'pastor'); if (PN.length) { const t = PN[v % PN.length], g = new THREE.Group(), env = new THREE.Group(); g.add(env); env.scale.setScalar(1 / 1.1);   /* tamano('pastor') vuelve a dar un 10 % que la gente ya trae */
      if (!t.geoR) t.geoR = t.hazCerca(); const me = new THREE.Mesh(t.geoR, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); me.castShadow = true; env.add(me); return cacheModelos[clave] = { g, clips: [], vuela: false, anda: false, vel: 0 }; }
    const H = L.filter(q => q.k === 'Male_Standing'); if (!H.length) return null; const f = H[(v * 3 + 1) % H.length], g = new THREE.Group(), env = new THREE.Group(), m = new THREE.Group(); g.add(env); env.add(m);
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), pon = (geo, c, x, y, z, rx, rz) => { const q = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c })); q.position.set(x, y, z); q.rotation.set(rx || 0, 0, rz || 0); m.add(q); return q; };
    m.add(new THREE.Mesh(f.geoR || (window.REDONDEA ? (f.geoR = REDONDEA(f.geo)) : f.geo), mat)); f.geo.computeBoundingBox(); const b = f.geo.boundingBox, top = b.max.y, som = [0x5a4630, 0x2c2a28, 0x7a6748][v % 3];
    pon(new THREE.CylinderGeometry(0.17, 0.18, 0.018, 20), som, 0, top - 0.075, 0.005); pon(new THREE.CylinderGeometry(0.082, 0.1, 0.1, 16), som, 0, top - 0.02, 0); pon(new THREE.CylinderGeometry(0.102, 0.102, 0.022, 16), 0x1d1712, 0, top - 0.055, 0);
    const mx = b.max.x + 0.02; pon(new THREE.CylinderGeometry(0.013, 0.016, 1.42, 8), 0x7a5a36, mx, 0.71, 0.1, 0.06); pon(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI * 1.15), 0x7a5a36, mx, 1.42, 0.195, 0, 0).rotation.y = Math.PI / 2;
    const zu = pon(new THREE.SphereGeometry(1, 12, 8), 0x6b4a2c, -b.max.x * 0.72, 0.88, -0.03); zu.scale.set(0.06, 0.13, 0.13); const ma = pon(new THREE.CylinderGeometry(0.075, 0.085, 0.42, 12), [0x7a3b2a, 0x4a5a48, 0x6a5a4a][v % 3], -b.max.x * 0.55, 1.27, 0, 0.12, 0.1); ma.scale.set(0.75, 1, 1.35);
    return cacheModelos[clave] = { g, clips: [], vuela: false, anda: false, vel: 0 }; }
  /* 29-dic (Carlos: «una mejora similar en los animales, sobre todo en aves»): aves, jabalí, cerdo y conejo con cuerpo y plumas de verdad (recursos/fauna-nueva.js). FAUNA_VIEJA = true vuelve a los de antes */
  function deCuerpo(esp, v) { try { return window.FAUNA_NUEVA && !window.FAUNA_VIEJA ? FAUNA_NUEVA.modelo(esp, v) : null; } catch (e) { window.errorFaunaNueva = String(e).slice(0, 200); return null; } }
  function modelo(esp, v) { if (esp === 'pastor') return modeloPastor(v % 3); const N = deCuerpo(esp, v); if (N) return N; return modeloQ(esp, v) || (PROC_DISENOS[esp] ? procModelo(esp, v % 3) : null); }

  /* 7-dic: como la bici, los huesos de cada animal se calculan respecto a su propia malla (en coordenadas del mundo, a 135 km del origen, la tarjeta pierde ≈1,5 cm y el animal tiembla) */
  function huesosLocales(raiz) { raiz.traverse(o => { if (!o.isSkinnedMesh || o.userData.huesosLocales) return; o.userData.huesosLocales = true; const sk = o.skeleton, mi = new THREE.Matrix4(), t = new THREE.Matrix4();
      o.bindMode = 'detached'; o.bindMatrixInverse.identity();
      if (sk.userData && sk.userData.dueno && sk.userData.dueno !== o) { o.skeleton = new THREE.Skeleton(sk.bones, sk.boneInverses); } const SK = o.skeleton; SK.userData = { dueno: o };
      SK.update = function () { mi.copy(o.matrixWorld).invert(); for (let i = 0; i < this.bones.length; i++) { t.multiplyMatrices(mi, this.bones[i] ? this.bones[i].matrixWorld : o.matrixWorld).multiply(this.boneInverses[i]); t.toArray(this.boneMatrices, i * 16); } if (this.boneTexture) this.boneTexture.needsUpdate = true; }; }); }
  function poblador(api) {
    const B = 100, R_PON = 320, R_QUITA = 420, R_ANIMA = 180, G = new THREE.Group(); G.name = 'animales'; api.G.add(G);
    const BLQ = new Map(), VIVOS = new Set(), AVES = []; let listoQ = false, x0 = 0, y0 = 0, ultAves = null; const HD = { x: 1, y: 0 };   /* rumbo del ciclista, para poner las aves por delante */
    cargarAnimalesQ().then(() => { listoQ = true; }).catch(() => { listoQ = true; });
    /* Carlos, 6-dic 17:29: «los animales han de estar solo junto a la carretera, 20 metros como máximo»: entre 3 y 20 m del borde de una vía de la red */
    const ORILLA = [3, 20], orilla = (x, y) => { const c = api.carretera(x, y); if (!c || c.sup === 5) return false; const e = c.d - c.w; return e >= ORILLA[0] && e <= ORILLA[1]; };
    const libre = (x, y) => { if (api.enPueblo(x, y)) return false; if (api.noPlantar && api.noPlantar(x, y)) return false; if (!orilla(x, y)) return false; const cl = api.clase(x, y); if (cl === 19 || cl === 0 || cl === 1 || cl === 2 || cl === 17) return false;
      for (const [zx, zy, r0] of api.zonas()) { const r = r0 + 25; if (Math.abs(x - zx) < r && Math.abs(y - zy) < r && Math.hypot(x - zx, y - zy) < r) return false; } return true; };   /* con 25 m de margen: ni en tu finca ni pegados a los monumentos */
    const MARGEN = [[10, 0], [-10, 0], [0, 10], [0, -10], [7, 7], [7, -7], [-7, 7], [-7, -7]];
    const sitio = (x, y) => { if (!libre(x, y)) return false; for (const [a, b] of MARGEN) { if (api.enPueblo(x + a, y + b)) return false; const c = api.clase(x + a * 1.5, y + b * 1.5); if (c === 1 || c === 2) return false; } return true; };   /* y fuera del suelo urbano (patios de naves) */   /* al colocarlos, 10 m de margen con el pueblo (su suelo gris llega hasta el borde) */
    const rumbo = (o, dx, dy) => { o.g.rotation.y = Math.atan2(dx, -dy); };
    function crear(esp, v, x, y, z, ang, sem, orb) { const M = modelo(esp, v); if (!M) return null; const g = clonarConEsqueleto(M.g), mod = g.children[0].children[0], mez = new THREE.AnimationMixer(mod);
      const ac = {}; for (const c of M.clips) { ac[c.name] = mez.clipAction(c); }
      g.scale.setScalar(tamano(esp)); g.position.set(x, z, -y); huesosLocales(g); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); G.add(g);
      const o = { esp, g, mez, ac, x, y, x0: x, y0: y, ang, vel: (M.vel || 1) * (esp === 'oveja' || esp === 'cordero' ? 0.7 : 0.9), est: null, t: 0, tTot: 0, sem, dt: 0, orb: orb || null };
      cambiar(o, hsh(sem, 1, 1) < 0.65 && ac.comer ? 'comer' : 'quieto', 4 + hsh(sem, 2, 2) * 14); for (const a of Object.values(ac)) a.time = hsh(sem, 3, 3) * 3; rumbo(o, Math.cos(ang), Math.sin(ang)); return o; }
    function cambiar(o, est, dur) { if (o.est === est) { o.tTot = dur; o.t = 0; return; } const nuevo = o.ac[est] || o.ac.quieto; if (!nuevo) return; const viejo = o.est && (o.ac[o.est] || o.ac.quieto);
      nuevo.reset().play(); if (viejo && viejo !== nuevo) nuevo.crossFadeFrom(viejo, 0.4, false); o.est = est; o.t = 0; o.tTot = dur; }
    /* dentro de una ciudad: parque urbano, o mucho suelo de ciudad a 500, 800 y 1.200 m (un pueblo pequeño no llega tan lejos) */
    const CAMPO_NO = { vaca: 1, cabra: 1, caballo: 1, cerdo: 1, lobo: 1, cierva: 1, ciervo: 1, corzo: 1, montes: 1, oveja: 2, gallina: 2, jabali: 2, zorro: 2, perdiz: 2 };
    const enCiudad = (x, y, cl) => { if (cl === 20) return true; let n = 0; for (const r of [500, 800, 1200]) for (let k = 0; k < 16; k++) { const c = api.clase(x + Math.cos(k * Math.PI / 8) * r, y + Math.sin(k * Math.PI / 8) * r); if (c === 1 || c === 2) n++; } return n >= 18; };
    window.FAUNA_BLOQUE = (bx, by) => bloque(bx, by);
    function bloque(bx, by) { const cx = bx * B + 50, cy = by * B + 50; if (api.usoListo && !api.usoListo(cx, cy)) return null; const cl = api.clase(cx, cy), T = TABLA[cl], out = [];
      if (!T) return out; const zc = api.suelo(cx, cy); if (zc == null || zc < 5) return null; const est = api.estacion ? api.estacion() : 1;
      let p = T[0]; if ((cl === 6 || cl === 7 || cl === 10) && est === 3 && zc > 1400) p *= 0.2;   /* en invierno el ganado baja de los puertos */
      p = Math.min(0.8, p * 3);   /* 7-dic (Carlos: «no veo animales de ningún tipo»): solo valen los cuadros con carretera, así que el reparto por cuadro sube ×3 */
      const CRUCE = bx === 403 && by === 450 && window.GANADO_CIUDAD !== true;   /* 29-dic (Carlos: «el de Casa de Campo ponlo en un sitio que se suela pasar mucho»): el cruce del Camino de los Pinos con Garabitas y el Pinar Grande (40,4233 -3,7586) */
      if (!CRUCE && hsh(bx, by, 7) > p) return out; let gr = pick(T[1], hsh(bx, by, 8)); if (gr[0] === 'ciguena' && est === 3) gr = T[1][0]; if (gr[0] === 'lobo' && zc < 1000) gr = ['cierva', 2, 4, 3]; if (T[1] === PASTO && zc > 1150 && hsh(bx, by, 14) < 0.12) gr = ['lobo', 4, 7, 1]; { /* 23-dic noche: cabra montés por encima de 1.350 m; cabras de rebaño; cerdos ibéricos en el monte bajo (menos de 1.000 m); urracas y perdices en cualquier campo; patos y garzas donde hay agua a menos de 60 m */ const q = hsh(bx, by, 15), alto = zc > 1350; if (alto && cl !== 20 && cl !== 4 && q < 0.16) gr = ['montes', 3, 7, 1]; else if (cl !== 20 && cl !== 4 && zc > 700 && q > 0.92) gr = ['cabra', 6, 12, 1]; else if (T[1] === MONTE && zc < 1000 && q < 0.14) gr = ['cerdo', 3, 7, 1]; else if (zc < 1300 && q > 0.3 && q < 0.38) gr = ['urraca', 2, 4, 1]; else if (zc < 1300 && q > 0.38 && q < 0.45) gr = ['perdiz', 3, 6, 1];
        try { const ag = window.C5 && C5.enAgua; if (ag) { let hay = false; for (let k = 0; k < 24 && !hay; k++) { const a = k * 0.785, d = 25 + (k >> 3) * 25; hay = ag(cx + Math.cos(a) * d, cy + Math.sin(a) * d); } if (hay && q < 0.75) gr = q < 0.5 ? ['pato', 3, 6, 1] : ['garza', 1, 2, 1]; } } catch (e) {} }   /* 23-dic (Carlos: «manadas de lobos en la montaña»): de 4 a 7, por encima de 1.000 m */   /* las cigüeñas, de febrero a agosto (en invierno, el primero de la lista) */
      /* 29-dic P178 (Carlos: «vacas, ovejas en el Retiro… deberían estar en los pueblos pequeños como mucho y en las afueras de los pueblos mayores. En Casa de Campo hay un rebaño trashumante»): el Retiro consta en el
         mapa como hierba y le tocaba ganado. Dentro de una ciudad (parques, anillo, solares), fauna de parque; en la Casa de Campo, de ganado sólo ovejas y pocas. window.GANADO_CIUDAD = true: como antes */
      if (window.GANADO_CIUDAD !== true) { const PARQUE = [['paloma', 4, 9, 4], ['perro', 1, 2, 3], ['urraca', 1, 3, 3], ['conejo', 1, 2, 1]];
        if (cx > 37800 && cx < 42750 && cy > 42500 && cy < 49500) { if (gr[0] === 'oveja' || CAMPO_NO[gr[0]] === 1) gr = pick(PARQUE, hsh(bx, by, 17)); if (CRUCE) gr = ['oveja', 14, 14, 1]; }
        else if (CAMPO_NO[gr[0]] && enCiudad(cx, cy, cl)) gr = pick(PARQUE, hsh(bx, by, 17)); }
      /* 29-dic P178 (Carlos: «pon menos rebaños de vacas, ovejas y cabras, veo bastantes» y «demasiados lobos en la montaña, con la mitad o menos estaría bien»): se queda el 40 % de los rebaños y el 35 % de las manadas; donde había lobos, otro animal del monte.
         window.REBANOS y window.LOBOS (de 0 a 1) lo cambian */
      if ((gr[0] === 'vaca' || gr[0] === 'oveja' || gr[0] === 'cabra') && !(cx > 37800 && cx < 42750 && cy > 42500 && cy < 49500) && hsh(bx, by, 18) > (window.REBANOS != null ? window.REBANOS : 0.4)) return out;
      if (gr[0] === 'lobo') gr = hsh(bx, by, 19) > (window.LOBOS != null ? window.LOBOS : 0.35) ? pick(MONTE.slice(1), hsh(bx, by, 21)) : ['lobo', 3, 5, 1];
      let gx = null, gy = null; if (CRUCE) { let mj = 0; for (let k = 0; k < 96; k++) { const a = k * Math.PI / 16, d = 16 + Math.floor(k / 32) * 5, x = 40350 + Math.cos(a) * d, y = 45032 + Math.sin(a) * d; if (!sitio(x, y)) continue; let n = 0; for (let j = 0; j < 24; j++) { const u = x + ((j % 6) - 2.5) * 2.6, v = y + (Math.floor(j / 6) - 1.5) * 4; if (sitio(u, v)) n++; } if (n > mj) { mj = n; gx = x; gy = y; } } }
      const o0 = Math.floor(hsh(bx, by, 199) * 25); for (let t = 0; t < 25 && gx == null; t++) { const q = (t + o0) % 25; let px = bx * B + 10 + (q % 5) * 20, py = by * B + 10 + Math.floor(q / 5) * 20;
        const c = api.carretera(px, py); if (!c || c.sup === 5 || c.d > 150) continue; const l = Math.hypot(c.tx, c.ty) || 1, nx = -c.ty / l, ny = c.tx / l, lado = hsh(bx, by, 400 + t) < 0.5 ? 1 : -1, off = c.w + 4 + hsh(bx, by, 500 + t) * 13;
        px = c.px + nx * lado * off; py = c.py + ny * lado * off; if (Math.floor(px / B) !== bx || Math.floor(py / B) !== by) continue;   /* 7-dic: el punto se lleva a la orilla de la carretera más cercana (de 4 a 17 m del borde) */
        if (orilla(px, py) && sitio(px, py)) { gx = px; gy = py; } }   /* el centro del grupo, en la orilla de la vía */
      if (gx == null) return out;
      const [esp, n0, n1] = gr, n = n0 + Math.floor(hsh(bx, by, 9) * (n1 - n0 + 1)), disp = n > 1 ? Math.min(16, 5 + n * 1.0) : 0, nv = esp === 'vaca' || esp === 'caballo' || esp === 'cabra' || esp === 'montes' ? 4 : 3;
      const vg = Math.floor(hsh(bx, by, 12) * nv), ang0 = hsh(bx, by, 13) * 6.283;
      for (let k = 0; k < n; k++) { const x = gx + (hsh(bx, by, 20 + k) - 0.5) * disp, y = gy + (hsh(bx, by, 40 + k) - 0.5) * disp; if (!sitio(x, y)) continue; const z = api.suelo(x, y); if (z == null || z < 5) continue;
        const v = esp === 'vaca' && hsh(bx, by, 60 + k) < 0.08 ? 3 : (hsh(bx, by, 60 + k) < (esp === 'cabra' || esp === 'montes' || esp === 'pato' ? 0.1 : 0.7) ? vg : Math.floor(hsh(bx, by, 80 + k) * nv));   /* el rebaño, casi todo del mismo color; el toro, alguno suelto */
        out.push([esp, v, x, y, z, ang0 + (hsh(bx, by, 100 + k) - 0.5) * 1.2, (bx * 7919 + by * 104729 + k * 31) | 0]); }
      /* 23-dic: un mastín con cada rebaño de ovejas por encima de 900 m, dos si pasa de diez, en el borde del rebaño */
      if ((esp === 'oveja' || esp === 'cabra') && zc > 900 && out.length > 3) for (let k = 0; k < (out.length > 10 ? 2 : 1); k++) for (let t = 0; t < 8; t++) { const a = hsh(bx, by, 300 + k * 9 + t) * 6.283, x = gx + Math.cos(a) * (disp * 0.5 + 1.5), y = gy + Math.sin(a) * (disp * 0.5 + 1.5); if (!sitio(x, y)) continue; const z = api.suelo(x, y); if (z == null || z < 5) continue; out.push(['mastin', Math.floor(hsh(bx, by, 330 + k) * 3), x, y, z, a, (bx * 7919 + by * 104729 + 977 + k) | 0]); break; }
      /* 23-dic: con el rebaño, su pastor mirándolo desde el borde (cerca de los mastines si los hay), y uno de cada cuatro animales es cría */
      if ((esp === 'oveja' || esp === 'cabra') && out.length > 5) { /* el careador da vueltas al rebaño */ { const rr = disp * 0.5 + 2.5, a = hsh(bx, by, 341) * 6.283, x = gx + Math.cos(a) * rr, y = gy + Math.sin(a) * rr, z = api.suelo(x, y); if (z != null && z > 5) out.push(['careador', Math.floor(hsh(bx, by, 342) * 2), x, y, z, a, (bx * 7919 + by * 104729 + 983) | 0, [gx, gy, rr, a, hsh(bx, by, 343) < 0.5 ? 1 : -1]]); } const ma = out.find(q => q[0] === 'mastin'); for (let t = 0; t < 10; t++) { const a = hsh(bx, by, 350 + t) * 6.283, x = ma && t < 5 ? ma[2] + Math.cos(a) * 1.3 : gx + Math.cos(a) * (disp * 0.5 + 2), y = ma && t < 5 ? ma[3] + Math.sin(a) * 1.3 : gy + Math.sin(a) * (disp * 0.5 + 2); if (!sitio(x, y) || out.some(q => Math.hypot(q[2] - x, q[3] - y) < 0.9)) continue; const z = api.suelo(x, y); if (z == null || z < 5) continue; out.push(['pastor', Math.floor(hsh(bx, by, 361) * 3), x, y, z, Math.atan2(gy - y, gx - x), (bx * 7919 + by * 104729 + 991) | 0]); break; } }
      const CRIA = { oveja: 'cordero', vaca: 'ternero', caballo: 'potro' }[esp]; if (CRIA && out.length > 1) out.forEach((q, k) => { if (k && q[0] === esp && q[1] !== 3 && hsh(bx, by, 380 + k) < 0.24) q[0] = CRIA; });
      return out; }
    function soltar(L) { for (const o of L) { G.remove(o.g); o.mez.stopAllAction(); VIVOS.delete(o); } }
    /* aves en el aire: buitres sobre los puertos, águila en el monte, cuervos sobre el campo; giran sobre la carretera por delante del ciclista */
    function aves(x, y) { const z = api.suelo(x, y) || 0, cl = api.clase(x, y), k = Math.floor(x / 1500) + '_' + Math.floor(y / 1500); if (k === ultAves) return; ultAves = k;
      for (const a of AVES.splice(0)) { G.remove(a.g); a.mez.stopAllAction(); }
      const cx = Math.floor(x / 1500), cy = Math.floor(y / 1500), r = hsh(cx, cy, 1), monte = cl >= 8 && cl <= 15;
      let esp = null, n = 0; if (z > 950 && r < 0.6) { esp = 'buitre'; n = 2 + Math.floor(hsh(cx, cy, 2) * 4); } else if (monte && r < 0.35) { esp = 'aguila'; n = 1; } else if (cl >= 3 && cl <= 7 && r < 0.75) { esp = 'cuervo';   /* 7-dic (Carlos: «no he visto ninguna ave en un buen rato»): más zonas con aves, y siguen al ciclista */ n = 2 + Math.floor(hsh(cx, cy, 2) * 3); }
      if (!esp) return; const M = deCuerpo(esp, 0) || procModelo(esp, 0), grande = esp !== 'cuervo';
      for (let i = 0; i < n; i++) { const g = clonarConEsqueleto(M.g), mez = new THREE.AnimationMixer(g.children[0].children[0]), ac = mez.clipAction(M.clips.find(c => c.name === 'volar')); ac.play(); ac.time = hsh(cx, cy, 10 + i) * 2;
        g.scale.setScalar(esp === 'buitre' ? 1.7 : esp === 'aguila' ? 1.4 : 1.5); G.add(g); huesosLocales(g);
        AVES.push({ g, mez, ac, cx: x, cy: y, h: (grande ? 22 + hsh(cx, cy, 20 + i) * 28 : 8 + hsh(cx, cy, 20 + i) * 10), r: grande ? 30 + hsh(cx, cy, 30 + i) * 60 : 10 + hsh(cx, cy, 30 + i) * 14,
          w: (grande ? 0.1 + hsh(cx, cy, 40 + i) * 0.06 : 0.35) * (hsh(cx, cy, 50) < 0.5 ? -1 : 1), f: hsh(cx, cy, 60 + i) * 6.283, plan: grande }); } }
    function actualizar(x, y) { { const mx = x - x0, my = y - y0, ml = Math.hypot(mx, my); if (ml > 3 && ml < 200) { HD.x += (mx / ml - HD.x) * 0.3; HD.y += (my / ml - HD.y) * 0.3; const l = Math.hypot(HD.x, HD.y) || 1; HD.x /= l; HD.y /= l; } } x0 = x; y0 = y; const bx0 = Math.floor(x / B), by0 = Math.floor(y / B), n = Math.ceil(R_PON / B), nuevos = [];
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const bx = bx0 + i, by = by0 + j, k = bx + '_' + by; if (BLQ.has(k)) continue; if (Math.hypot(i, j) * B > R_PON) continue; nuevos.push([Math.hypot(i, j), bx, by, k]); }
      nuevos.sort((a, b) => a[0] - b[0]); let hechos = 0;
      for (const [, bx, by, k] of nuevos) { if (!listoQ || hechos > 6) break; const L = bloque(bx, by); if (L == null) continue; const objs = []; for (const d of L) { const o = crear(...d); if (o) { objs.push(o); VIVOS.add(o); } } BLQ.set(k, objs); hechos++; }
      for (const [k, objs] of BLQ) { const [bx, by] = k.split('_').map(Number); if (Math.hypot(bx * B + 50 - x, by * B + 50 - y) > R_QUITA) { soltar(objs); BLQ.delete(k); } }
      for (const o of [...VIVOS]) if (Math.hypot(o.x - x, o.y - y) < 300 && !sitio(o.x0, o.y0)) { G.remove(o.g); o.mez.stopAllAction(); VIVOS.delete(o); }   /* el pueblo puede cargar después: se revisan siempre */
      try { aves(x, y); } catch (e) {} if (api.info) api.info({ animales: VIVOS.size, aves: AVES.length }); }
    /* cada fotograma: animación de los cercanos y paseos cortos de los de pasto */
    let tA = performance.now(); function paso() { requestAnimationFrame(paso); const t = performance.now(), dt = Math.min(0.1, (t - tA) / 1000); tA = t; if (!G.visible) return;
      if (!paso.tZ || t - paso.tZ > 1000) { paso.tZ = t; for (const o of VIVOS) { if (o.vu || o.ido || Math.hypot(o.x - x0, o.y - y0) > 600) continue; const z = api.suelo(o.x, o.y); if (z != null && Math.abs(z - o.g.position.y) > 0.03) o.g.position.y = z; } }   /* 10-dic (Carlos: «esa vaca voladora»): la altura se tomaba al aparecer, con el terreno basto; al llegar el fino, la vaca quieta se quedaba en el aire. Ahora vuelven a mirar el suelo cada segundo */
      for (const o of VIVOS) { const d = Math.hypot(o.x - x0, o.y - y0); o.g.visible = d < R_QUITA; if (o.ido) { if (d > 260) { o.ido = false; o.vu = null; o.x = o.x0; o.y = o.y0; const z = api.suelo(o.x, o.y); if (z != null) o.g.position.set(o.x, z, -o.y); cambiar(o, 'quieto', 5); } else { o.g.visible = false; continue; } }
        /* 23-dic noche: urracas, perdices y patos levantan el vuelo cuando te acercas */
        if (o.vu) { const v = o.vu; v.t += dt; const k = Math.min(1, v.t / 0.8); o.x += v.dx * 9 * k * dt; o.y += v.dy * 9 * k * dt; v.h += (v.t < 3 ? 2.6 : 1.1) * k * dt; o.g.position.set(o.x, v.z + v.h, -o.y); o.mez.update(dt); if (v.t > 9) { o.ido = true; o.g.visible = false; } continue; }
        if (d < 400 && (o.esp === 'mastin' || o.esp === 'lobo')) precarga(o.esp === 'lobo' ? 'aullido-lobo' : 'ladrido-mastin');
        if (d < 70 && SONA[o.esp]) vozGanado(o, d);
        if (o.esp === 'mastin' && d < 45) { /* se planta, te mira y ladra; se calla cuando te alejas */ const ah = performance.now(); if (d < 36 || o.mira) { o.mira = true; rumbo(o, x0 - o.x, y0 - o.y); if (o.est !== 'quieto') cambiar(o, 'quieto', 1e9);
          if (ah > (o.tL || 0) && ah > tLadra) { let pan = 0; try { const ca = (window.V3 || v3).cam, m = ca.matrixWorld.elements, vx = o.x - m[12], vz = -o.y - m[14], l = Math.hypot(vx, vz) || 1; pan = (vx * m[0] + vz * m[2]) / l; } catch (e) {} ladra(d, pan); tLadra = ah + 700; o.tL = ah + 1500 + hsh(o.sem, Math.floor(ah / 1000), 9) * 2200; } } o.mez.update(dt); continue; }
        if (o.mira) { o.mira = false; cambiar(o, 'quieto', 2); }
        if (o.esp === 'lobo' && d < 130 && performance.now() > tAulla && performance.now() > (o.tL || 0)) { const ah = performance.now(); let pan = 0; try { const m = (window.V3 || v3).cam.matrixWorld.elements, vx = o.x - m[12], vz = -o.y - m[14], l = Math.hypot(vx, vz) || 1; pan = (vx * m[0] + vz * m[2]) / l; } catch (e) {} aulla(d, pan); tAulla = ah + 16000; for (const q of VIVOS) if (q.esp === 'lobo' && Math.hypot(q.x - o.x, q.y - o.y) < 60) q.tL = ah + 60000; }
        if (HUYE[o.esp] && d < HUYE[o.esp] + (o.sem & 7) && o.ac.volar) { const l = d || 1, g_ = (hsh(o.sem, 5, 6) - 0.5) * 1.4, ax = (o.x - x0) / l, ay = (o.y - y0) / l, dx = ax * Math.cos(g_) - ay * Math.sin(g_), dy = ax * Math.sin(g_) + ay * Math.cos(g_); o.vu = { t: 0, h: 0, z: o.g.position.y, dx, dy }; rumbo(o, dx, dy); cambiar(o, 'volar', 99); continue; }
        if (d > R_ANIMA) continue; o.t += dt;
        if (o.orb) { const q = o.orb, corre = Math.sin(performance.now() / 5200 + o.sem) > -0.35; if (corre) { q[3] += q[4] * 2.6 / q[2] * dt; const nx = q[0] + Math.cos(q[3]) * q[2], ny = q[1] + Math.sin(q[3]) * q[2]; if (libre(nx, ny)) { const z = api.suelo(nx, ny); o.x = nx; o.y = ny; o.g.position.set(nx, z != null ? z : o.g.position.y, -ny); rumbo(o, -Math.sin(q[3]) * q[4], Math.cos(q[3]) * q[4]); if (o.est !== 'andar') cambiar(o, 'andar', 1e9); if (o.ac.andar) o.ac.andar.timeScale = 2.1; } else { q[4] = -q[4]; q[3] += q[4] * 2.6 / q[2] * dt * 2; } } else if (o.est !== 'quieto') cambiar(o, 'quieto', 1e9); o.mez.update(dt); continue; }
        if (o.est === 'andar') { const s = o.vel * dt, nx = o.x + Math.cos(o.ang) * s, ny = o.y + Math.sin(o.ang) * s;
          if (Math.hypot(nx - o.x0, ny - o.y0) > 6 || !libre(nx, ny)) { o.ang += Math.PI * (0.6 + hsh(o.sem, o.t * 10, 5) * 0.8); rumbo(o, Math.cos(o.ang), Math.sin(o.ang)); cambiar(o, o.ac.comer ? 'comer' : 'quieto', 4 + hsh(o.sem, 7, Math.floor(t)) * 10); }
          else { o.x = nx; o.y = ny; const z = api.suelo(nx, ny); if (z != null) o.g.position.set(nx, z, -ny); else o.g.position.set(nx, o.g.position.y, -ny); } }
        if (o.t > o.tTot) { const r = hsh(o.sem, Math.floor(t / 100), 9); if (o.est !== 'andar' && o.ac.andar && r < 0.45) { o.ang += (r - 0.2) * 2.5; rumbo(o, Math.cos(o.ang), Math.sin(o.ang)); cambiar(o, 'andar', 2 + r * 6); }
          else cambiar(o, o.ac.comer && r < 0.8 ? 'comer' : 'quieto', 5 + r * 12); }
        o.mez.update(dt); }
      for (const a of AVES) { const kk = Math.min(1, dt * 0.25), del = a.plan ? 160 : 70; a.cx += (x0 + HD.x * del - a.cx) * kk; a.cy += (y0 + HD.y * del - a.cy) * kk;   /* 7-dic (Carlos: «que vuelen por delante del ciclista… que se vean»): el centro de sus vueltas va por delante */ a.f += a.w * dt; const px = a.cx + Math.cos(a.f) * a.r, py = a.cy + Math.sin(a.f) * a.r, z = (api.suelo(a.cx, a.cy) || 0) + a.h + Math.sin(a.f * 3) * 2;
        a.g.position.set(px, z, -py); const tx = -Math.sin(a.f) * Math.sign(a.w), ty = Math.cos(a.f) * Math.sign(a.w); a.g.rotation.set(0, Math.atan2(tx, -ty), 0); a.g.rotateZ(-Math.sign(a.w) * (a.plan ? 0.15 : 0.12));
        if (a.plan) {   /* 7-dic (Carlos: «a veces pasa demasiado tiempo sin mover las alas»): ciclos de 10–14 s con 3–4 s de aleteo; al planear, alas extendidas (se termina el aletazo hasta la postura plana) */
          a.tc = (a.tc == null ? a.f * 3 : a.tc) + dt; const per = 10 + (a.f * 7) % 4, ale = 3 + (a.f * 13) % 1.2, fase = a.tc % per, dur = a.ac.getClip().duration;
          if (fase < ale) a.ac.timeScale = 1; else { const tt = a.ac.time % dur, cerca = Math.min(tt, Math.abs(tt - dur / 2), dur - tt); if (a.ac.timeScale && cerca < dur * 0.04) { a.ac.time = tt < dur * 0.25 || tt > dur * 0.75 ? 0 : dur / 2; a.ac.timeScale = 0; } } }
        else a.ac.timeScale = 1;
        a.mez.update(dt); } }
    requestAnimationFrame(paso);
    return { grupo: G, actualizar, bloque, nb: () => BLQ.size, listo: () => listoQ, cuantos: () => VIVOS.size + AVES.length, lista: () => [...VIVOS].map(o => [o.esp, Math.round(Math.hypot(o.x - x0, o.y - y0))]) }; }
  window.FAUNA = { poblador, modelo, cargarAnimalesQ, huesosLocales };
})();
