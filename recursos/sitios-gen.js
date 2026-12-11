/* sitios-gen.js (9-dic-2026): generadores de la galería de edificios (2-dic) para los sitios singulares del simulador: equipamientos (iglesia, ermita), sueltas (fuente, abrevadero, lavadero, cruz, chozo, palomar), fuentes con caños (las 6 de las fotos de Carlos) y sitios junto a la carretera (humilladero, rollo, miliario, molino, mirador, ruinas, yacimiento, refugio, memorial, manantial, cueva, merendero, puerta). Copias tal cual de _galeria-edificios, colgadas de window.EGsim (el generador del simulador). */
/* ---- cat_5_equipamientos.js ---- */
/* Equipamientos, para que todo uso de Catastro tenga modelo: colegio, centro de salud, polideportivo, frontón, piscina municipal,
   ayuntamiento, hotel u hostal, supermercado, oficinas, iglesia y ermita. */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, elige, entre, caja, hex } = U;
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  const TIPOS = ['colegio', 'salud', 'polideportivo', 'fronton', 'piscina', 'ayuntamiento', 'hotel', 'super', 'oficinas', 'iglesia', 'ermita', 'colegio', 'piscina', 'hotel'];
  const NOMBRE = { colegio: 'Colegio (CEIP / instituto)', salud: 'Centro de salud', polideportivo: 'Polideportivo', fronton: 'Frontón', piscina: 'Piscina municipal', ayuntamiento: 'Ayuntamiento', hotel: 'Hotel u hostal', super: 'Supermercado', oficinas: 'Oficinas', iglesia: 'Iglesia', ermita: 'Ermita' };
  const USO = { colegio: 'cultural / enseñanza', salud: 'sanidad', polideportivo: 'deportivo', fronton: 'deportivo', piscina: 'deportivo', ayuntamiento: 'singular / administrativo', hotel: 'ocio y hostelería', super: 'comercial', oficinas: 'oficinas', iglesia: 'religioso', ermita: 'religioso' };
  function rotulo(texto, fondo, letra, w, h) { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const g = c.getContext('2d'); g.fillStyle = fondo; g.fillRect(0, 0, c.width, c.height); g.fillStyle = letra; g.font = `bold ${Math.round(c.height * 0.6)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, c.width / 2, c.height / 2, c.width - 12); const t = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; return caja(w, h, 0.08, new THREE.MeshLambertMaterial({ map: t }), 0, 0, 0); }
  function cuerpoQ(G, q, w, d, alto, seed, r, azotea, x, z, ry) { const b = U.cuerpo(q, w, d, alto, seed, U.materiales(q), r, azotea); b.position.set(x || 0, 0, z || 0); b.rotation.y = ry || 0; G.add(b); return b; }
  function base(over) { return Object.assign({ conBajo: true, bajo: 'portal', hBajo: 3.6, hp: 3.4, ventana: 'apaisada', modulo: 3.2, carpinteria: 0x8f9499, persiana: 0xe8e4d8, zocalo: 'ninguno', desgaste: 'limpia', balcon: 'ninguno', azotea: 'grava', cornisa: false, reja: false }, over); }
  function pista(G, x, z, w, d, col) { G.add(caja(w, 0.04, d, L(col), x, 0.03, z)); const lm = L(0xffffff); for (const [ww, dd, xx, zz] of [[w - 1, 0.08, 0, d / 2 - 0.5], [w - 1, 0.08, 0, -d / 2 + 0.5], [0.08, d - 1, w / 2 - 0.5, 0], [0.08, d - 1, -w / 2 + 0.5, 0], [0.08, d - 1, 0, 0]]) G.add(caja(ww, 0.02, dd, lm, x + xx, 0.06, z + zz)); }

  function equip(seed, zona) {
    const r = rng(seed * 3331 + 5), tipo = zona && zona !== 'todos' ? zona : TIPOS[seed % TIPOS.length], G = new THREE.Group();
    const p = { seed, tipo: NOMBRE[tipo], uso: USO[tipo] };
    if (tipo === 'colegio') { const q = base({ fachada: elige(r, ['ladrilloVisto', 'ladrilloRojo', 'ladrilloOcre', 'revocoCrema']), carpinteria: elige(r, [0x2f5d3a, 0x2f4f6b, 0x8f9499, 0xb5562e]), hp: 3.5 }), pl = elige(r, [1, 2, 2, 3]), w = entre(r, 30, 50);
      Object.assign(p, { plantas: pl, fachada: q.fachada, pabellones: r() < 0.5 ? 'en L' : 'lineal' });
      cuerpoQ(G, q, w, 11, 3.6 + 3.5 * (pl - 1), seed, r, true); if (p.pabellones === 'en L') cuerpoQ(G, q, 24, 11, 3.6 + 3.5 * (pl - 1), seed + 1, r, true, -w / 2 + 5.5, -17.5, Math.PI / 2);
      pista(G, 8, 22, 30, 16, 0xb5563a); pista(G, -14, 22, 12, 16, 0x3f7a8a); const v = caja(w + 30, 2.2, 0.05, new THREE.MeshLambertMaterial({ color: 0x4a6e3a, transparent: true, opacity: 0.35 }), 0, 1.1, 31); G.add(v);
      const ro = rotulo(elige(r, ['C.E.I.P. ', 'I.E.S. ']) + elige(r, ['MIGUEL DE CERVANTES', 'ANTONIO MACHADO', 'LA SIERRA', 'SAN ISIDRO', 'VIRGEN DEL ROSARIO', 'ROSALÍA DE CASTRO']), '#ffffff', '#2f4f6b', 14, 1.1); ro.position.set(0, 3.0, 5.6); G.add(ro); }
    else if (tipo === 'salud') { const q = base({ fachada: elige(r, ['revocoBlanco', 'aplacado', 'revocoBlanco']), carpinteria: 0x8f9499, ventana: 'apaisada' }), w = entre(r, 22, 34); Object.assign(p, { plantas: 2 });
      cuerpoQ(G, q, w, 14, 7.0, seed, r, true); const ro = rotulo('CENTRO DE SALUD', '#2e9d4a', '#ffffff', 10, 1.0); ro.position.set(0, 4.2, 7.06); G.add(ro); const cz = rotulo('✚', '#2e9d4a', '#ffffff', 1.4, 1.4); cz.position.set(w / 2 - 2, 5.8, 7.06); G.add(cz);
      G.add(caja(8, 0.2, 3, L(0xdddddd), 0, 3.6, 8.5)); for (const x of [-3.8, 3.8]) G.add(caja(0.2, 3.6, 0.2, L(0x8f9499), x, 1.8, 9.8)); G.add(caja(w + 10, 0.03, 12, L(0x555555), 0, 0.015, 14)); }
    else if (tipo === 'polideportivo') { const w = entre(r, 40, 50), d = entre(r, 26, 32), h = entre(r, 9, 11), col = elige(r, [0xdfe2e2, 0xc9b99a, 0x9aa1a6]); Object.assign(p, { largo: Math.round(w), fondo: Math.round(d) });
      const q = base({ fachada: 'ladrilloVisto', sinHuecos: true }); cuerpoQ(G, q, w, d, 3, seed, r, false); G.add(caja(w, h - 3, d, L(col), 0, 3 + (h - 3) / 2, 0));
      G.add(caja(w - 1, 0.8, 0.05, L(0x5d7180), 0, h - 1.2, d / 2 + 0.02)); const t = U.tejado({ w, d, h: 2.5, forma: 'curva', vuelo: 0.4, tipo: 'chapaBlanca', semilla: seed }); t.position.y = h; G.add(t);
      const ro = rotulo('POLIDEPORTIVO MUNICIPAL', '#1d3557', '#ffffff', 18, 1.4); ro.position.set(0, 5, d / 2 + 0.06); G.add(ro); pista(G, 0, d / 2 + 14, 28, 15, 0x3f7a8a); }
    else if (tipo === 'fronton') { const h = 10, w = 30; Object.assign(p, { largo: w });
      const m = new THREE.MeshLambertMaterial({ map: U.texturaFachada({ fachada: elige(r, ['revocoBlanco', 'granito', 'revocoCrema']), sinHuecos: true, desgaste: 'manchas' }, 10, h, false, seed, false).t });
      G.add(caja(10, h, 1, m, 0, h / 2, -w / 2)); G.add(caja(1, h, w, m, -5.5, h / 2, 0)); G.add(caja(10, 0.05, w, L(0x8a9a8c), 0, 0.03, 0)); G.add(caja(10, 0.12, 0.06, L(0xc0392b), 0, 0.9, -w / 2 + 0.53));
      for (let k = 0; k < 4; k++) G.add(caja(1.2, 0.5 + k * 0.5, w * 0.8, L(0xcfc6b5), 6.5 + k * 1.2, (0.5 + k * 0.5) / 2, 0)); }
    else if (tipo === 'piscina') { const w = elige(r, [25, 25, 33]), d = elige(r, [12.5, 16, 21]); Object.assign(p, { vaso: w + ' × ' + d + ' m', chapoteo: r() < 0.8 ? 'sí' : 'no' });
      G.add(caja(w + 14, 0.04, d + 22, L(0x6f9a4a), 0, 0.02, 3)); G.add(caja(w + 4, 0.08, d + 4, L(0xe8e1d0), 0, 0.05, 0)); G.add(caja(w, 0.1, d, new THREE.MeshLambertMaterial({ color: 0x2fa3d6, transparent: true, opacity: 0.92 }), 0, 0.08, 0));
      for (let i = 1; i < Math.round(d / 2.5); i++) G.add(caja(w - 1, 0.03, 0.08, L(i % 2 ? 0xc0392b : 0xffffff), 0, 0.15, -d / 2 + i * 2.5));
      if (p.chapoteo === 'sí') { G.add(caja(8, 0.08, 6, L(0xe8e1d0), w / 2 - 2, 0.05, d / 2 + 6)); G.add(caja(6, 0.1, 4, new THREE.MeshLambertMaterial({ color: 0x5fc3e4 }), w / 2 - 2, 0.08, d / 2 + 6)); }
      const q = base({ fachada: elige(r, ['revocoBlanco', 'ladrilloVisto']), hBajo: 3.2, ventana: 'pequeña' }); cuerpoQ(G, q, 16, 6, 3.2, seed, r, true, -w / 2 + 6, -d / 2 - 7);
      for (let k = 0; k < 6; k++) { const x = entre(r, -w / 2 - 5, w / 2 + 5), z = d / 2 + entre(r, 3, 9), cs = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.6, 8), L(elige(r, [0xc0392b, 0x2f6db5, 0xf1c40f, 0x2e8b57]))); cs.position.set(x, 2.4, z); G.add(cs); G.add(caja(0.06, 2.2, 0.06, L(0xeeeeee), x, 1.1, z)); }
      G.add(caja(w + 14, 2, 0.05, new THREE.MeshLambertMaterial({ color: 0x4a6e3a, transparent: true, opacity: 0.35 }), 0, 1, d / 2 + 14)); }
    else if (tipo === 'ayuntamiento') { const pl = elige(r, [2, 2, 3]), q = base({ fachada: elige(r, ['granito', 'revocoCrema', 'ladrilloRojo', 'calizaTosca']), bajo: 'casa', hBajo: 3.6, hp: 3.4, ventana: 'vertical', carpinteria: 0x6b4a2e, persiana: 0x6b4a2e, balcon: 'corrido', barandilla: 'forja', recercado: 0xd6ccb8, contra: true }), w = entre(r, 14, 22);
      Object.assign(p, { plantas: pl, fachada: q.fachada }); const alto = 3.6 + 3.4 * (pl - 1); cuerpoQ(G, q, w, 12, alto, seed, r, false);
      const t = U.tejado({ w, d: 12, h: 2.2, forma: 'cuatro', vuelo: 0.6, tipo: 'teja', semilla: seed }); t.position.y = alto; G.add(t);
      G.add(caja(3, 3.2, 1.2, U.materiales(q).muro, 0, alto + 2.2, 0)); const rel = new THREE.Mesh(new THREE.CircleGeometry(0.9, 24), L(0xf4f1e8)); rel.position.set(0, alto + 2.4, 0.61); G.add(rel); G.add(caja(0.05, 0.7, 0.02, L(0x111111), 0, alto + 2.55, 0.63));
      const ro = rotulo('AYUNTAMIENTO', '#d6ccb8', '#3b2a1e', 7, 0.7); ro.position.set(0, 3.2, 6.06); G.add(ro); for (const x of [-2, 2]) { G.add(caja(0.06, 2.5, 0.06, L(0x777777), x, alto + 0.6, 6.7)); G.add(caja(0.9, 0.6, 0.02, L(x < 0 ? 0xc60b1e : 0xffc400), x + 0.45, alto + 1.5, 6.7)); } }
    else if (tipo === 'hotel') { const rural = r() < 0.5, pl = rural ? 2 : elige(r, [3, 4, 5]); const q = rural ? base({ fachada: elige(r, ['granito', 'granitoDorado', 'revocoBlanco']), bajo: 'casa', hBajo: 3.0, hp: 2.9, ventana: 'cuadrada', carpinteria: 0x6b4a2e, contra: true, persiana: 0x6b4a2e, balcon: 'sueltos', barandilla: 'forja' }) : base({ fachada: elige(r, ['revocoBlanco', 'ladrilloVisto', 'revocoCrema']), bajo: 'granLocal', hp: 3.0, ventana: 'vertical', balcon: 'terrazas', barandilla: elige(r, ['cristal', 'forja']), azotea: 'maquinas' });
      const w = rural ? entre(r, 14, 22) : entre(r, 20, 34), alto = (rural ? 3.0 : 3.6) + (rural ? 2.9 : 3.0) * (pl - 1); Object.assign(p, { estilo: rural ? 'hotel rural / hostal' : 'hotel de carretera', plantas: pl });
      cuerpoQ(G, q, w, 12, alto, seed, r, !rural); if (rural) { const t = U.tejado({ w, d: 12, h: 2.0, forma: 'dos', vuelo: 0.5, tipo: 'tejaVieja', semilla: seed, muro: U.materiales(q).muro }); t.position.y = alto; G.add(t); }
      const ro = rotulo(rural ? elige(r, ['HOSTAL', 'CASA RURAL', 'POSADA']) : elige(r, ['HOTEL ★★★', 'HOTEL ★★', 'HOSTAL ★']), rural ? '#5a2d14' : '#1d3557', rural ? '#f3d9a4' : '#ffffff', 6, 0.9); ro.position.set(0, rural ? 3.4 : alto - 1.2, 6.08); G.add(ro); G.add(caja(w + 8, 0.03, 10, L(0x555555), 0, 0.015, 12)); }
    else if (tipo === 'super') { const w = entre(r, 30, 45), d = entre(r, 25, 32), col = elige(r, [['#d32f2f', '#ffffff', 0xdfe2e2], ['#f5c400', '#1d3557', 0x9aa1a6], ['#2e7d32', '#ffffff', 0xe2d6b8], ['#1565c0', '#ffffff', 0xdfe2e2]]);
      Object.assign(p, { superficie: Math.round(w * d) + ' m²' }); G.add(caja(w, 6, d, L(col[2]), 0, 3, 0)); G.add(caja(w * 0.7, 3.2, 0.1, new THREE.MeshLambertMaterial({ color: 0x5d7180 }), -w * 0.1, 1.6, d / 2 + 0.05));
      const ro = rotulo('SUPERMERCADO', col[0], col[1], 14, 1.6); ro.position.set(-w * 0.1, 4.6, d / 2 + 0.1); G.add(ro); G.add(caja(w + 0.6, 0.6, d + 0.6, L(col[2]), 0, 6.2, 0));
      G.add(caja(w + 20, 0.03, 30, L(0x4d4d4d), 0, 0.015, d / 2 + 15)); for (let x = -w / 2 - 8; x < w / 2 + 8; x += 2.6) for (const z of [d / 2 + 8, d / 2 + 13, d / 2 + 20, d / 2 + 25]) G.add(caja(0.1, 0.01, 5, L(0xffffff), x, 0.04, z)); }
    else if (tipo === 'oficinas') { const pl = elige(r, [3, 4, 5, 6]), q = base({ fachada: elige(r, ['aplacado', 'revocoBlanco', 'revocoGris']), bajo: 'granLocal', hp: 3.4, ventana: 'grande', modulo: 3.0, carpinteria: 0x3d3f42, azotea: 'maquinas' }); Object.assign(p, { plantas: pl });
      cuerpoQ(G, q, entre(r, 18, 30), 15, 3.6 + 3.4 * (pl - 1), seed, r, true); }
    else if (tipo === 'iglesia' || tipo === 'ermita') { const ig = tipo === 'iglesia', w = ig ? entre(r, 22, 32) : entre(r, 9, 13), d = ig ? entre(r, 9, 12) : entre(r, 6, 7), h = ig ? entre(r, 8, 11) : entre(r, 4.5, 5.5), fach = elige(r, ['granito', 'granitoDorado', 'calizaTosca', 'encalado']);
      Object.assign(p, { fachada: fach, remate: ig ? 'torre' : 'espadaña' }); const m = new THREE.MeshLambertMaterial({ map: U.texturaFachada({ fachada: fach, sinHuecos: true, desgaste: 'manchas' }, w, h, false, seed, false).t });
      G.add(caja(w, h, d, m, 0, h / 2, 0)); const t = U.tejado({ w, d, h: d * 0.3, forma: 'dos', vuelo: 0.4, tipo: 'tejaVieja', semilla: seed, muro: m }); t.position.y = h; G.add(t);
      const ab = new THREE.Mesh(new THREE.CylinderGeometry(d * 0.42, d * 0.42, h * 0.85, 16, 1, false, 0, Math.PI), m); ab.position.set(w / 2, h * 0.425, 0); G.add(ab);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(d * 0.45, 16, 6, 0, Math.PI, 0, Math.PI / 2), U.materiales({ fachada: 'granito' }).losa); cup.material = new THREE.MeshLambertMaterial({ map: U.texCubierta('tejaVieja', seed) }); cup.position.set(w / 2, h * 0.85, 0); G.add(cup);
      G.add(caja(1.6, 3, 0.3, L(0x3b2a1e), -w / 4, 1.5, d / 2 + 0.1)); const arco = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.31, 16, 1, false, -Math.PI / 2, Math.PI), L(0x3b2a1e)); arco.rotation.x = Math.PI / 2; arco.position.set(-w / 4, 3, d / 2 + 0.1); G.add(arco);
      if (ig) { const tw = entre(r, 4, 5.5), th = h + entre(r, 8, 14); G.add(caja(tw, th, tw, m, -w / 2 + tw / 2, th / 2, 0)); for (const [dx, dz, ry] of [[0, tw / 2, 0], [0, -tw / 2, 0], [tw / 2, 0, 1], [-tw / 2, 0, 1]]) { const v = caja(1.0, 2.0, 0.05, L(0x1d1e20), -w / 2 + tw / 2 + dx, th - 1.6, dz); if (ry) v.rotation.y = Math.PI / 2; G.add(v); }
        const ch = new THREE.Mesh(new THREE.ConeGeometry(tw * 0.75, entre(r, 2, 5), 4), new THREE.MeshLambertMaterial({ map: U.texCubierta(r() < 0.5 ? 'pizarra' : 'tejaVieja', seed) })); ch.rotation.y = Math.PI / 4; ch.position.set(-w / 2 + tw / 2, th + 1.5, 0); G.add(ch);
        if (r() < 0.6) { G.add(caja(w * 0.5, 0.25, 3, L(0xd6ccb8), 0, 3.4, d / 2 + 1.5)); for (let x = -w / 4; x <= w / 4 + 0.01; x += w / 8) G.add(caja(0.4, 3.4, 0.4, m, x, 1.7, d / 2 + 2.8)); p.portico = 'sí'; } }
      else { const ew = 3, eh = 3.5, e = caja(ew, eh, 0.6, m, -w / 2, h + d * 0.3 + eh / 2 - 0.5, 0); e.rotation.y = Math.PI / 2; G.add(e); const ca = new THREE.Mesh(new THREE.SphereGeometry(0.35, 10, 8), L(0x7a5a2a)); ca.position.set(-w / 2, h + d * 0.3 + eh / 2 - 0.3, 0); G.add(ca); } }
    G.userData = { params: p }; return G; }

  EG.CATEGORIAS.push({ id: 'equip', nombre: 'Equipamientos', desc: 'Un modelo por cada uso de Catastro que faltaba: enseñanza, sanidad, deportivo, administrativo, hostelería, comercial, oficinas y religioso.',
    zonas: [['todos', 'Todos mezclados'], ...Object.keys(NOMBRE).map(k => [k, NOMBRE[k]])], separacion: 75, columnas: 5, crear: equip,
    etiquetas: { seed: null, tipo: 'Tipo', uso: 'Uso en Catastro', plantas: 'Plantas', fachada: 'Fachada', pabellones: 'Pabellones', largo: 'Largo (m)', fondo: 'Fondo (m)', vaso: 'Vaso', chapoteo: 'Chapoteo', estilo: 'Estilo', superficie: 'Superficie', remate: 'Remate', portico: 'Pórtico' } });
})(window.EGsim || window.EdificiosGen);
/* ---- cat_6_sueltas.js ---- */
/* Construcciones sueltas: fuentes, abrevaderos, lavaderos, cruces, torres de alta tensión y de telecomunicaciones, depósitos de agua,
   casetas de transformador, palomares, paradas de autobús, puentecillos y chozos. */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, elige, entre, caja } = U;
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  const TIPOS = ['fuente', 'abrevadero', 'lavadero', 'cruz', 'altaTension', 'telecom', 'deposito', 'depositoElevado', 'transformador', 'palomar', 'parada', 'puentecillo', 'chozo', 'fuentePlaza'];
  const NOMBRE = { fuente: 'Fuente de caño', abrevadero: 'Abrevadero', lavadero: 'Lavadero cubierto', cruz: 'Cruz de término', altaTension: 'Torre de alta tensión', telecom: 'Torre de telecomunicaciones', deposito: 'Depósito de agua', depositoElevado: 'Depósito elevado', transformador: 'Torre de transformador', palomar: 'Palomar', parada: 'Parada de autobús', puentecillo: 'Puente de piedra', chozo: 'Chozo de pastor', fuentePlaza: 'Fuente de plaza' };
  const piedraM = (fach, w, h, s) => new THREE.MeshLambertMaterial({ map: U.texturaFachada({ fachada: fach, sinHuecos: true, desgaste: 'manchas' }, w, h, false, s, false).t });
  const cil = (rt, rb, h, mat, x, y, z, seg) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 16), mat); m.position.set(x, y, z); m.castShadow = true; return m; };
  const agua = () => new THREE.MeshLambertMaterial({ color: 0x4f8fa8, transparent: true, opacity: 0.85 });
  function barra(G, a, b, gr, mat) { const v = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), Lg = v.length(), m = new THREE.Mesh(new THREE.BoxGeometry(gr, Lg, gr), mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); G.add(m); }

  function suelta(seed, zona) {
    const r = rng(seed * 2711 + 9), tipo = zona && zona !== 'todos' ? zona : TIPOS[seed % TIPOS.length], G = new THREE.Group(), p = { seed, tipo: NOMBRE[tipo] };
    const fach = elige(r, ['granito', 'granito', 'granitoDorado', 'calizaTosca']); p.piedra = fach;
    if (tipo === 'fuente') { const m = piedraM(fach, 2, 2.4, seed); G.add(caja(1.4, entre(r, 1.8, 2.6), 0.6, m, 0, 1.1, -0.3)); G.add(caja(1.6, 0.25, 0.7, m, 0, 2.3, -0.3)); if (r() < 0.6) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), m); b.position.set(0, 2.6, -0.3); G.add(b); }
      G.add(caja(0.05, 0.05, 0.4, L(0x8a7a5a), 0, 1.2, 0.2)); G.add(caja(1.6, 0.6, 1.0, m, 0, 0.3, 0.6)); G.add(caja(1.3, 0.05, 0.7, agua(), 0, 0.55, 0.6)); }
    else if (tipo === 'abrevadero') { const m = piedraM(fach, 8, 0.8, seed), n = 1 + Math.floor(r() * 3), lg = entre(r, 4, 8); p.pilones = n; for (let i = 0; i < n; i++) { G.add(caja(lg, 0.75, 1.1, m, i * (lg + 0.1) - (n - 1) * lg / 2, 0.37, 0)); G.add(caja(lg - 0.3, 0.05, 0.8, agua(), i * (lg + 0.1) - (n - 1) * lg / 2, 0.68, 0)); }
      G.add(caja(1.0, 1.6, 0.5, m, -(n * lg) / 2 - 0.6, 0.8, 0)); }
    else if (tipo === 'lavadero') { const m = piedraM(fach, 10, 3, seed), w = entre(r, 8, 12), d = 5; G.add(caja(w, 0.7, 3, m, 0, 0.35, 0)); G.add(caja(w - 0.4, 0.05, 2.6, agua(), 0, 0.66, 0));
      for (let x = -w / 2; x <= w / 2 + 0.01; x += w / 3) G.add(caja(0.4, 3, 0.4, m, x, 1.5, d / 2)); G.add(caja(w, 3, 0.4, m, 0, 1.5, -d / 2)); const t = U.tejado({ w, d, h: 0.9, forma: 'una', vuelo: 0.4, tipo: 'tejaVieja', semilla: seed }); t.position.y = 3; t.rotation.y = Math.PI; G.add(t); }
    else if (tipo === 'cruz') { const m = piedraM(fach, 1, 4, seed); for (let k = 0; k < 3; k++) G.add(caja(2.2 - k * 0.6, 0.3, 2.2 - k * 0.6, m, 0, 0.15 + k * 0.3, 0)); const h = entre(r, 2.5, 3.5); G.add(caja(0.28, h, 0.28, m, 0, 0.9 + h / 2, 0)); G.add(caja(1.1, 0.24, 0.24, m, 0, 0.9 + h * 0.78, 0)); }
    else if (tipo === 'altaTension') { const h = entre(r, 28, 40), mt = L(0x8d9398), b = h * 0.12; p.alto = Math.round(h) + ' m';
      for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) barra(G, [sx * b, 0, sz * b], [sx * 0.9, h * 0.75, sz * 0.9], 0.22, mt);
      for (let y = 2; y < h * 0.75; y += 3) { const k = 1 - y / (h * 0.75), e = 0.9 + (b - 0.9) * k; for (const [a, c] of [[[e, y, e], [-e, y + 3, e]], [[-e, y, e], [e, y + 3, e]], [[e, y, -e], [-e, y + 3, -e]], [[-e, y, -e], [e, y + 3, -e]], [[e, y, e], [e, y + 3, -e]], [[-e, y, e], [-e, y + 3, -e]]]) barra(G, a, c, 0.08, mt); }
      barra(G, [0, h * 0.75, 0], [0, h, 0], 0.3, mt); for (const y of [h * 0.72, h * 0.84]) { G.add(caja(y < h * 0.8 ? 12 : 9, 0.3, 0.6, mt, 0, y, 0)); for (const x of y < h * 0.8 ? [-5.5, 5.5] : [-4, 4]) G.add(caja(0.25, 1.6, 0.25, L(0xa7c4c9), x, y - 0.9, 0)); } }
    else if (tipo === 'telecom') { const h = entre(r, 25, 45), mt = L(0xd8d8d8), roj = L(0xc0392b); p.alto = Math.round(h) + ' m';
      for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3; barra(G, [Math.cos(a) * 1.2, 0, Math.sin(a) * 1.2], [Math.cos(a) * 0.6, h, Math.sin(a) * 0.6], 0.14, Math.floor(i) % 2 ? mt : mt); }
      for (let y = 0; y < h; y += 2.5) { const s = 1.2 - 0.6 * y / h; for (let i = 0; i < 3; i++) { const a = i * 2 * Math.PI / 3, b2 = (i + 1) * 2 * Math.PI / 3; barra(G, [Math.cos(a) * s, y, Math.sin(a) * s], [Math.cos(b2) * s, y + 2.5, Math.sin(b2) * s], 0.06, Math.floor(y / 5) % 2 ? roj : mt); } }
      for (let k = 0; k < 3; k++) { const a = k * 2.1; G.add(caja(0.35, 2.2, 0.15, L(0xeeeeee), Math.cos(a) * 0.8, h - 2 - k * 2.5, Math.sin(a) * 0.8)); } const pa = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.2, 16), L(0xeeeeee)); pa.rotation.z = Math.PI / 2; pa.position.set(0.9, h * 0.7, 0); G.add(pa);
      G.add(caja(3, 2.6, 2.5, L(0xcfc8b8), 4, 1.3, 0)); G.add(caja(9, 2, 0.05, new THREE.MeshLambertMaterial({ color: 0x5c6b5e, transparent: true, opacity: 0.3 }), 1.5, 1, 4)); }
    else if (tipo === 'deposito') { const rr = entre(r, 4, 8), h = entre(r, 3, 6), m = L(elige(r, [0xd9d4c8, 0xc9c3b4, 0xe5e2da])); p.diametro = Math.round(rr * 2) + ' m'; G.add(cil(rr, rr, h, m, 0, h / 2, 0, 32)); const t = cil(rr + 0.2, rr + 0.2, 0.3, L(0xb5b0a4), 0, h + 0.15, 0, 32); G.add(t); G.add(caja(1.2, 2.4, 1.2, m, 0, h + 1.2, 0)); G.add(caja(0.1, h, 0.4, L(0x666666), rr + 0.1, h / 2, 0)); }
    else if (tipo === 'depositoElevado') { const h = entre(r, 15, 25), m = L(elige(r, [0xd9d4c8, 0xe5e2da, 0xb9c2c8])); p.alto = Math.round(h + 6) + ' m'; G.add(cil(1.3, 1.8, h, m, 0, h / 2, 0, 20)); G.add(cil(5, 1.6, 2.5, m, 0, h + 1.25, 0, 24)); G.add(cil(5, 5, 3.5, m, 0, h + 4.25, 0, 24)); G.add(cil(5.2, 5.2, 0.3, L(0x9aa0a6), 0, h + 6.1, 0, 24)); }
    else if (tipo === 'transformador') { const m = piedraM(elige(r, ['ladrilloRojo', 'ladrilloVisto', 'revocoBlanco']), 3, 9, seed), h = entre(r, 7, 10); G.add(caja(2.8, h, 2.8, m, 0, h / 2, 0)); const t = U.tejado({ w: 2.8, d: 2.8, h: 1.2, forma: 'cuatro', vuelo: 0.3, tipo: 'teja', semilla: seed }); t.position.y = h; G.add(t);
      G.add(caja(0.9, 2.0, 0.05, L(0x5e6a5c), 0, 1.0, 1.42)); const se = caja(0.5, 0.5, 0.02, L(0xf1c40f), 0, 2.4, 1.43); G.add(se); for (const s of [-1, 1]) G.add(caja(0.08, 0.8, 0.8, L(0x777777), s * 1.45, h - 1.0, 0)); }
    else if (tipo === 'palomar') { const m = piedraM(elige(r, ['adobe', 'calizaTosca', 'encalado']), 20, 5, seed), circ = r() < 0.5, h = entre(r, 4, 6); p.planta = circ ? 'redonda' : 'cuadrada';
      if (circ) { const rr = entre(r, 3, 5); G.add(cil(rr, rr, h, m, 0, h / 2, 0, 24)); const c = new THREE.Mesh(new THREE.ConeGeometry(rr + 0.3, 1.2, 24), new THREE.MeshLambertMaterial({ map: U.texCubierta('tejaVieja', seed) })); c.position.y = h + 0.6; G.add(c); const pt = cil(rr - 1, rr - 1, 1.0, m, 0, h + 0.8, 0, 24); G.add(pt); }
      else { const w = entre(r, 6, 9); G.add(caja(w, h, w, m, 0, h / 2, 0)); const t = U.tejado({ w: w - 2, d: w - 2, h: 1.2, forma: 'una', vuelo: 0.3, tipo: 'tejaVieja', semilla: seed }); t.position.y = h; G.add(t); for (const s of [[1, 0], [-1, 0], [0, 1]]) G.add(caja(s[0] ? 0.4 : w, 1.0, s[0] ? w : 0.4, m, s[0] * w / 2, h + 0.5, s[1] * w / 2)); } }
    else if (tipo === 'parada') { const col = L(elige(r, [0x1d3557, 0x2e7d32, 0x8f9499, 0xc0392b])); G.add(caja(4, 0.08, 1.6, col, 0, 2.5, 0)); for (const x of [-1.9, 1.9]) G.add(caja(0.1, 2.5, 0.1, col, x, 1.25, -0.7)); G.add(caja(4, 2.2, 0.03, new THREE.MeshLambertMaterial({ color: 0xbfd5df, transparent: true, opacity: 0.4 }), 0, 1.3, -0.75));
      G.add(caja(2.5, 0.08, 0.4, L(0x8a6a45), 0, 0.45, -0.5)); G.add(caja(0.08, 2.8, 0.08, L(0x777777), 2.6, 1.4, 0.7)); G.add(caja(0.6, 0.6, 0.04, L(0x1d3557), 2.6, 2.7, 0.7)); }
    else if (tipo === 'puentecillo') { const m = piedraM(fach, 10, 3, seed), Lg = entre(r, 8, 14), an = entre(r, 3, 5), ojos = r() < 0.6 ? 1 : 2; p.ojos = ojos; G.add(caja(Lg, 0.6, an, m, 0, 2.6, 0)); for (const s of [-1, 1]) G.add(caja(Lg, 0.7, 0.4, m, 0, 3.25, s * (an / 2 - 0.2)));
      for (let k = 0; k < ojos; k++) { const x = ojos === 1 ? 0 : (k - 0.5) * Lg / 2, rr = ojos === 1 ? Lg * 0.28 : Lg * 0.18; G.add(caja(ojos === 1 ? Lg * 0.2 : Lg * 0.1, 2.3, an, m, ojos === 1 ? -Lg * 0.4 : x - rr - 0.6, 1.15, 0)); G.add(caja(ojos === 1 ? Lg * 0.2 : Lg * 0.1, 2.3, an, m, ojos === 1 ? Lg * 0.4 : x + rr + 0.6, 1.15, 0)); const a = new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.5, rr + 0.5, an, 16, 1, true, -Math.PI / 2, Math.PI), m); a.material = m.clone(); a.material.side = THREE.DoubleSide; a.rotation.x = Math.PI / 2; a.position.set(x, 2.3 - 0.3, 0); a.scale.y = 1; G.add(a); }
      G.add(caja(Lg + 6, 0.05, an * 3, agua(), 0, 0.05, 0)); }
    else if (tipo === 'chozo') { const m = piedraM('granito', 12, 2, seed), rr = entre(r, 2.5, 3.5); G.add(cil(rr, rr, 1.8, m, 0, 0.9, 0, 20)); const c = new THREE.Mesh(new THREE.ConeGeometry(rr + 0.3, entre(r, 2.5, 3.5), 20), L(r() < 0.5 ? 0x9c8a5c : 0x7d6f52)); c.position.y = 1.8 + 1.4; G.add(c); G.add(caja(0.8, 1.5, 0.3, L(0x3b2a1e), 0, 0.75, rr - 0.05)); }
    else if (tipo === 'fuentePlaza') { const m = piedraM(fach, 6, 1, seed), rr = entre(r, 2, 3.5), oct = r() < 0.5; p.vaso = oct ? 'octogonal' : 'redondo'; G.add(cil(rr, rr, 0.7, m, 0, 0.35, 0, oct ? 8 : 24)); G.add(cil(rr - 0.25, rr - 0.25, 0.05, agua(), 0, 0.66, 0, oct ? 8 : 24)); G.add(cil(0.35, 0.45, 1.8, m, 0, 1.4, 0, 12)); G.add(cil(0.9, 0.3, 0.3, m, 0, 2.3, 0, 12)); G.add(cil(0.15, 0.25, 0.6, m, 0, 2.7, 0, 10));
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; G.add(caja(0.05, 0.05, 0.5, L(0x8a7a5a), Math.cos(a) * 0.5, 1.8, Math.sin(a) * 0.5)); } }
    G.userData = { params: p }; return G; }

  EG.CATEGORIAS.push({ id: 'sueltas', nombre: 'Fuentes, torres y sueltas', desc: 'Fuentes, abrevaderos, lavaderos, cruces, torres de alta tensión y de telecomunicaciones, depósitos, transformadores, palomares, paradas, puentes de piedra y chozos.',
    zonas: [['todos', 'Todas mezcladas'], ...Object.keys(NOMBRE).map(k => [k, NOMBRE[k]])], separacion: 26, columnas: 7, n: 42, crear: suelta,
    etiquetas: { seed: null, tipo: 'Tipo', piedra: 'Piedra', alto: 'Alto', pilones: 'Pilones', diametro: 'Diámetro', planta: 'Planta', ojos: 'Ojos', vaso: 'Vaso' } });
})(window.EGsim || window.EdificiosGen);
/* ---- cat_8_fuentes.js ---- */
/* Fuentes con caños y pilón, a partir de las fotos de Carlos (2-dic):
   monumental (sillería caliza, pilastras, jarrones, caños de forja), adosada (muro de mampostería, losa volada, cruz grabada, pilón en U),
   rústica (bloques grandes de granito), frontón con cruz y florones, pilar con cruz y abrevadero largo, pilar con remate en arco. */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, elige, entre, caja } = U;
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  const TIPOS = ['monumental', 'adosada', 'rustica', 'fronton', 'pilarCruz', 'pilarArco'];
  const NOMBRE = { monumental: 'Monumental de sillería', adosada: 'Adosada a muro', rustica: 'Rústica de bloques', fronton: 'Frontón con cruz', pilarCruz: 'Pilar con cruz y abrevadero', pilarArco: 'Pilar con arco y pilón largo' };
  const PIEDRAS = { caliza: ['sillarCaliza', 'calizaTosca'], ocre: ['sillarOcre', 'calizaTosca'], granito: ['sillarGranito', 'granito'], oscuro: ['sillarOscuro', 'granito'] };
  const cache = {};
  function mat(fach, w, h, musgo, seed) {   // textura por pieza, a escala real
    const k = [fach, Math.round(w * 2), Math.round(h * 2), musgo ? 1 : 0, seed % 3].join(':'); if (cache[k]) return cache[k];
    const t = U.texturaFachada({ fachada: fach, sinHuecos: true, desgaste: musgo ? 'manchas' : 'limpia', musgo }, Math.max(0.5, w), Math.max(0.4, h), false, seed % 3 + 1, false).t;
    return cache[k] = new THREE.MeshLambertMaterial({ map: t }); }
  const pieza = (G, f, w, h, d, x, y, z, musgo, seed) => { const m = mat(f, Math.max(w, d), h, musgo, seed), c = caja(w, h, d, m, x, y + h / 2, z); G.add(c); return c; };
  const aguaM = () => new THREE.MeshLambertMaterial({ color: 0x5a8a8a, transparent: true, opacity: 0.85 });
  const chorroM = new THREE.MeshLambertMaterial({ color: 0xdcecf2, transparent: true, opacity: 0.55 });
  function chorro(G, x, y, z, yAgua, vuelo) { const c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, y, z), new THREE.Vector3(x, y, z + vuelo), new THREE.Vector3(x, yAgua, z + vuelo * 1.3));
    G.add(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.025, 6, false), chorroM)); const s = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 })); s.rotation.x = -Math.PI / 2; s.position.set(x, yAgua + 0.01, z + vuelo * 1.3); G.add(s); }
  /* caños: forja en S (foto 1), bronce corto (foto 2), florón con caño (foto 4) */
  function cano(G, estilo, x, y, z, yAgua) {
    if (estilo === 'forja') { const m = L(0x26282a), pts = [[0, 0.35, 0], [0, 0.42, 0.08], [0, 0.32, 0.16], [0, 0.18, 0.12], [0, 0.1, 0.2], [0, 0.0, 0.35]].map(v => new THREE.Vector3(x + v[0], y + v[1], z + v[2]));
      G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.03, 6, false), m)); chorro(G, x, y, z + 0.35, yAgua, 0.08); return; }
    if (estilo === 'floron') { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.06, 16), L(0xe5ddd0)); f.rotation.x = Math.PI / 2; f.position.set(x, y, z + 0.03); G.add(f); }
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.22, 8), L(estilo === 'bronce' ? 0x6e5a3a : 0x55595c)); t.rotation.x = Math.PI / 2 - 0.15; t.position.set(x, y, z + 0.13); G.add(t); chorro(G, x, y - 0.02, z + 0.24, yAgua, 0.12); }
  /* pilón: frontal, en U o largo (abrevadero). Devuelve la cota del agua */
  function pilon(G, forma, f, w, d, z0, musgo, seed, alto, base) {
    const h = alto || 0.7, y0 = base || 0, e = 0.22;
    if (base) pieza(G, 'encalado', w + 0.2, base, d + 0.2, 0, 0, z0 + d / 2, false, seed);
    pieza(G, f, w, h, e, 0, y0, z0 + d - e / 2, musgo, seed); pieza(G, f, e, h, d, -w / 2 + e / 2, y0, z0 + d / 2, musgo, seed + 1); pieza(G, f, e, h, d, w / 2 - e / 2, y0, z0 + d / 2, musgo, seed + 2);
    if (forma !== 'U') pieza(G, f, w, h, e, 0, y0, z0 + e / 2, musgo, seed + 3);
    G.add(caja(w - 2 * e, 0.04, d - (forma === 'U' ? e : 2 * e), aguaM(), 0, y0 + h - 0.12, z0 + d / 2 + (forma === 'U' ? -e / 2 : 0)));
    G.add(caja(w + 0.06, 0.06, 0.28, mat(f, w, 0.3, musgo, seed), 0, y0 + h + 0.03, z0 + d - 0.12));   // bocel del borde
    return y0 + h - 0.1; }
  function jarron(G, f, x, y, z, s, seed) { pieza(G, f, 0.5 * s, 0.3 * s, 0.5 * s, x, y, z, false, seed); const b = new THREE.Mesh(new THREE.SphereGeometry(0.28 * s, 12, 8), mat(f, 1, 1, false, seed)); b.scale.y = 0.8; b.position.set(x, y + 0.48 * s, z); G.add(b);
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.2 * s, 0.45 * s, 10), mat(f, 1, 1, false, seed)); c.position.set(x, y + 0.85 * s, z); G.add(c); }
  function cruzRelieve(G, x, y, z, s, m) { G.add(caja(0.08 * s, 0.6 * s, 0.03, m, x, y, z)); G.add(caja(0.4 * s, 0.08 * s, 0.03, m, x, y + 0.12 * s, z)); }

  function fuente(seed, zona) {
    const r = rng(seed * 4447 + 21), tipo = zona && zona !== 'todos' ? zona : TIPOS[seed % TIPOS.length], G = new THREE.Group();
    const piedra = tipo === 'monumental' ? elige(r, ['caliza', 'caliza', 'ocre']) : tipo === 'pilarArco' ? elige(r, ['ocre', 'caliza']) : tipo === 'rustica' || tipo === 'adosada' || tipo === 'fronton' ? elige(r, ['granito', 'granito', 'oscuro']) : elige(r, ['granito', 'caliza', 'oscuro']);
    const [fs, fm] = PIEDRAS[piedra], musgo = piedra === 'oscuro' || (piedra === 'granito' && r() < 0.5);
    const p = { seed, tipo: NOMBRE[tipo], piedra, musgo };
    G.add(caja(entre(r, 8, 11), 0.04, entre(r, 6, 8), L(elige(r, [0xd6cdb8, 0xb9b2a2, 0xc8c0ae])), 0, 0.02, 0.8));   // losas del suelo
    if (tipo === 'monumental') {   // foto 1
      const n = elige(r, [3, 4, 5, 5]), w = Math.max(2.6, n * 0.75 + 0.6), h = entre(r, 2.0, 2.4), estilo = elige(r, ['forja', 'forja', 'bronce']); Object.assign(p, { canos: n, cano: estilo });
      pieza(G, fs, w, h, 0.8, 0, 0, -0.4, musgo, seed); pieza(G, fs, w * 0.55, 1.1, 0.7, 0, h, -0.4, musgo, seed + 1);
      for (const s of [-1, 1]) pieza(G, fs, 0.18, 0.9, 0.08, s * w * 0.12, h + 0.1, 0.0, false, seed);   // pilastras
      pieza(G, fs, w * 0.6, 0.18, 0.85, 0, h + 1.1, -0.4, false, seed + 2); G.add(caja(w * 0.58, 0.22, 0.06, L(0xb89a7a), 0, h + 0.95, 0.0));   // cornisa y cartela
      const fr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.32, 0.4, 3, 1), mat(fs, 1, 1, false, seed)); fr.rotation.y = Math.PI / 2; fr.scale.z = 0.6; fr.position.set(0, h + 1.5, -0.4); G.add(fr);
      jarron(G, fs, 0, h + 1.7, -0.4, 1.1, seed); if (r() < 0.8) for (const s of [-1, 1]) { pieza(G, fs, 0.6, 0.5, 0.6, s * (w / 2 - 0.3), h, -0.4, false, seed); jarron(G, fs, s * (w / 2 - 0.3), h + 0.5, -0.4, 0.9, seed); }
      const yA = pilon(G, 'frontal', fs, w + 0.2, 1.1, 0.0, musgo, seed + 4, 0.65, 0.35);
      for (let i = 0; i < n; i++) cano(G, estilo, (i - (n - 1) / 2) * (w - 0.6) / Math.max(1, n - 1) * (n > 1 ? 1 : 0), 1.15, 0.0, yA, estilo);
      if (r() < 0.7) for (const s of [-1, 1]) pieza(G, fs, entre(r, 2, 4), 0.8, 0.45, s * (w / 2 + 1.6), 0, -0.2, musgo, seed + 5); }
    else if (tipo === 'adosada' || tipo === 'fronton') {   // fotos 2 y 4
      const n = elige(r, [2, 3, 3, 4]), w = Math.max(2.2, n * 0.7 + 0.5), h = entre(r, 1.4, 1.8), estilo = tipo === 'fronton' ? 'floron' : elige(r, ['bronce', 'bronce', 'floron']); Object.assign(p, { canos: n, cano: estilo });
      const mw = entre(r, 7, 11); pieza(G, fm, mw, entre(r, 2.4, 3.4), 0.7, 0, 0, -0.9, true, seed + 7); p.muro = 'mampostería';   // muro de fondo
      pieza(G, fs, w, h, 0.6, 0, 0, -0.3, musgo, seed); const lv = pieza(G, fs, w + 0.5, 0.22, 0.9, 0, h, -0.25, musgo, seed + 1);
      if (tipo === 'fronton') { const fr = new THREE.Mesh(new THREE.CylinderGeometry(0.01, w * 0.42, 0.35, 3, 1), mat(fs, 1, 1, musgo, seed)); fr.rotation.y = Math.PI / 2; fr.scale.y = 3.2; fr.scale.z = 0.95; fr.position.set(0, h + 0.22 + 0.55, -0.45); G.add(fr); cruzRelieve(G, 0, h + 0.75, -0.27, 1, mat(fs, 1, 1, musgo, seed + 2)); }
      else { pieza(G, fs, w * 0.85, 0.7, 0.45, 0, h + 0.22, -0.45, musgo, seed + 2); if (r() < 0.7) cruzRelieve(G, -w * 0.15, h + 0.6, -0.21, 0.8, mat(fs, 1, 1, false, seed + 3)); }
      const yA = pilon(G, 'U', fs, w + 0.8, entre(r, 1.3, 1.7), 0.0, musgo, seed + 4, 0.6, 0);
      for (let i = 0; i < n; i++) cano(G, estilo, (i - (n - 1) / 2) * (w - 0.6) / Math.max(1, n - 1), 0.95, 0.0, yA, estilo); }
    else if (tipo === 'rustica') {   // foto 3: bloques grandes irregulares en dos cuerpos
      const n = elige(r, [1, 2, 2, 3]); Object.assign(p, { canos: n, cano: 'bronce' }); let x = -1.6;
      for (const [cw, ch] of [[1.6, entre(r, 1.6, 2.0)], [1.4, entre(r, 2.2, 2.7)], [0.7, entre(r, 1.4, 2.0)]]) { let y = 0; while (y < ch - 0.1) { const bh = Math.min(ch - y, entre(r, 0.35, 0.6)); let bx = x; while (bx < x + cw - 0.1) { const bw = Math.min(x + cw - bx, entre(r, 0.4, 0.8)); const b = caja(bw - 0.03, bh - 0.03, entre(r, 0.75, 0.95), L(U.mezcla(piedra === 'oscuro' ? 0x8a857a : 0xb3a68e, r() < 0.5 ? 0x6e6250 : 0xd8c8a8, r() * 0.45)), bx + bw / 2, y + bh / 2, -0.4 + (r() - 0.5) * 0.08); G.add(b); b.rotation.y = (r() - 0.5) * 0.08; bx += bw; } y += bh; } x += cw; }
      pieza(G, fs, 2.6, 0.25, 1.2, -0.3, 0, 0.6, false, seed); pieza(G, fs, 1.6, 0.3, 0.9, -0.5, 0.25, 0.5, musgo, seed + 1);
      const yA = 0.45; G.add(caja(1.3, 0.03, 0.6, aguaM(), -0.5, 0.52, 0.5));
      for (let i = 0; i < n; i++) cano(G, 'bronce', -0.9 + i * 0.6, 1.0, 0.05, yA, 'bronce'); }
    else {   // pilares (fotos 5 y 6): pilar con un caño y pilón largo delante
      const arco = tipo === 'pilarArco', pw = entre(r, 0.9, 1.3), ph = arco ? entre(r, 1.0, 1.3) : entre(r, 1.3, 1.8), Lp = entre(r, 3.5, 8); Object.assign(p, { canos: 1, cano: elige(r, ['bronce', 'floron']), pilon: Math.round(Lp * 10) / 10 + ' m' });
      pieza(G, fs, pw, ph, 0.7, 0, 0, -0.35, musgo, seed);
      if (arco) { const sem = new THREE.Mesh(new THREE.CylinderGeometry(pw / 2, pw / 2, 0.7, 16, 1, false, -Math.PI / 2, Math.PI), mat(fs, 1, 1, musgo, seed)); sem.rotation.x = -Math.PI / 2; sem.position.set(0, ph, -0.35); G.add(sem); p.remate = 'arco'; }
      else { pieza(G, fs, pw + 0.15, 0.15, 0.85, 0, ph, -0.35, false, seed + 1); if (r() < 0.6) { pieza(G, fs, 0.45, 0.35, 0.45, 0, ph + 0.15, -0.35, false, seed + 2); cruzRelieve(G, 0, ph + 0.85, -0.35, 1.4, mat(fs, 1, 1, false, seed)); G.children[G.children.length - 1].scale.z = 4; G.children[G.children.length - 2].scale.z = 4; p.remate = 'cruz'; } else { const pi = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.7, 4), mat(fs, 1, 1, false, seed)); pi.rotation.y = Math.PI / 4; pi.position.set(0, ph + 0.5, -0.35); G.add(pi); p.remate = 'pirámide'; } }
      const yA = pilon(G, 'largo', fs, Lp, entre(r, 0.9, 1.3), 0.05, musgo, seed + 4, entre(r, 0.55, 0.75), 0); G.children.slice(-6).forEach(o => { o.position.x += Lp / 2 - pw / 2 - 0.2; });
      cano(G, p.cano, 0, ph * 0.6, 0.0, yA, p.cano);
      if (!arco && r() < 0.6) { pieza(G, fs, Lp * 0.7, 0.18, 0.4, Lp / 2 - 0.2, 0, 1.35, false, seed + 6); p.escalon = 'sí'; } }
    G.userData = { params: p }; return G; }

  EG.CATEGORIAS.push({ id: 'fuentes', nombre: 'Fuentes con caños', desc: 'Fuentes con caños y pilón sacadas de tus fotos: monumental de sillería, adosada a muro, rústica de bloques, frontón con cruz y pilares con abrevadero. Caños de forja, bronce o con florón, de 1 a 5, con chorro.',
    zonas: [['todos', 'Todas mezcladas'], ...TIPOS.map(k => [k, NOMBRE[k]])], separacion: 13, columnas: 6, n: 24, girar: true, crear: fuente,
    etiquetas: { seed: null, tipo: 'Tipo', piedra: 'Piedra', musgo: 'Musgo', canos: 'Caños', cano: 'Tipo de caño', muro: 'Muro de fondo', pilon: 'Pilón', remate: 'Remate', escalon: 'Escalón' },
    textos: { musgo: { true: 'sí', false: 'no' }, cano: { forja: 'forja en S', bronce: 'bronce', floron: 'con florón' }, piedra: { caliza: 'caliza', ocre: 'caliza ocre', granito: 'granito', oscuro: 'granito oscuro' } } });
})(window.EGsim || window.EdificiosGen);
/* ---- cat_9b_sitios.js ---- */
/* Sitios junto a la carretera (lo que trae OSM en la zona): cuevas, miradores, ruinas, yacimientos, merenderos, refugios, molinos de agua,
   humilladeros, rollos, miliarios, puertas de muralla, memoriales y manantiales. Y la pieza fija de Ambrona (museo, pabellón del yacimiento y estatua). */
(function (EG) {
  'use strict';
  const U = EG.util, { rng, elige, entre, caja } = U;
  const L = c => new THREE.MeshLambertMaterial({ color: c });
  const TIPOS = ['cueva', 'mirador', 'ruinas', 'yacimiento', 'merendero', 'refugio', 'molino', 'humilladero', 'rollo', 'miliario', 'puerta', 'memorial', 'manantial'];
  const NOMBRE = { cueva: 'Cueva', mirador: 'Mirador', ruinas: 'Ruinas', yacimiento: 'Yacimiento', merendero: 'Merendero', refugio: 'Refugio de montaña', molino: 'Molino de agua', humilladero: 'Humilladero', rollo: 'Rollo o picota', miliario: 'Miliario romano', puerta: 'Puerta de muralla', memorial: 'Monumento o memorial', manantial: 'Manantial', ambrona: 'Ambrona: museo, yacimiento y estatua (pieza fija)' };
  const piedraM = (fach, w, h, s, musgo) => new THREE.MeshLambertMaterial({ map: U.texturaFachada({ fachada: fach, sinHuecos: true, desgaste: 'manchas', musgo }, Math.max(1, w), Math.max(0.6, h), false, s, false).t });
  const madera = L(0x7a5532), maderaO = L(0x5b3a22), negro = L(0x0e0c0b), hierro = L(0x2b2b2b);
  function roca(G, x, y, z, rr, col, r, sx, sy, sz) { const g = new THREE.IcosahedronGeometry(rr, 1), p = g.attributes.position, f = r() * 10; for (let i = 0; i < p.count; i++) { const X = p.getX(i) / rr, Y = p.getY(i) / rr, Z = p.getZ(i) / rr, k = 0.8 + 0.2 * Math.sin(X * 5.1 + f) * Math.cos(Z * 4.3 - Y * 2.7 + f); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: col, flatShading: true })); m.position.set(x, y, z); m.scale.set(sx || 1, sy || 1, sz || 1); m.castShadow = m.receiveShadow = true; G.add(m); return m; }
  function panel(G, x, z, ry, txt, col) { const c = document.createElement('canvas'); c.width = 256; c.height = 160; const g = c.getContext('2d'); g.fillStyle = col || '#6b4a2e'; g.fillRect(0, 0, 256, 160); g.fillStyle = '#f3ead8'; g.fillRect(10, 10, 236, 140); g.fillStyle = '#3b2a1e'; g.font = 'bold 24px Arial'; g.textAlign = 'center'; g.fillText(txt, 128, 50, 220); g.fillStyle = '#8a7a64'; for (let i = 0; i < 6; i++) g.fillRect(24, 70 + i * 12, 150 + (i * 37) % 60, 5); g.fillStyle = '#9db08a'; g.fillRect(190, 70, 44, 64);
    const t = new THREE.CanvasTexture(c); if (THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; const P = new THREE.Group(); P.add(caja(1.2, 0.75, 0.06, new THREE.MeshLambertMaterial({ map: t }), 0, 1.25, 0)); for (const s of [-0.5, 0.5]) P.add(caja(0.08, 1.6, 0.08, maderaO, s, 0.8, -0.05)); P.position.set(x, 0, z); P.rotation.y = ry || 0; G.add(P); }
  function mesa(G, x, z, ry) { const M = new THREE.Group(); M.add(caja(2, 0.07, 0.8, madera, 0, 0.75, 0)); for (const s of [-1, 1]) { M.add(caja(2, 0.05, 0.3, madera, 0, 0.45, s * 0.65)); M.add(caja(0.08, 0.75, 1.5, maderaO, s * 0.8, 0.37, 0)); } M.position.set(x, 0, z); M.rotation.y = ry; G.add(M); }

  /* estatua del elefante antiguo de defensas rectas (Elephas antiquus) */
  function elefante(mat) { const E = new THREE.Group(), esf = (rx, ry, rz, x, y, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), mat); m.scale.set(rx, ry, rz); m.position.set(x, y, z); m.castShadow = true; E.add(m); return m; };
    esf(2.1, 1.45, 1.25, 0, 3.0, 0); esf(0.95, 1.0, 0.85, 2.1, 3.7, 0);   // cuerpo y cabeza (la cabeza alta, con la cresta del elefante antiguo)
    for (const s of [-1, 1]) { const o = esf(0.12, 0.75, 0.6, 1.7, 3.7, s * 0.85); o.rotation.y = s * 0.3; }
    for (const [x, z] of [[1.3, 0.7], [1.3, -0.7], [-1.3, 0.7], [-1.3, -0.7]]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 2.4, 12), mat); p.position.set(x, 1.2, z); p.castShadow = true; E.add(p); }
    const trompa = new THREE.CatmullRomCurve3([[2.8, 3.5, 0], [3.25, 2.6, 0], [3.3, 1.6, 0], [3.5, 0.9, 0], [3.75, 0.75, 0]].map(v => new THREE.Vector3(...v))); E.add(new THREE.Mesh(new THREE.TubeGeometry(trompa, 20, 0.2, 10, false), mat));
    const marfil = L(0xe8dfc8); for (const s of [-1, 1]) { const c = new THREE.CatmullRomCurve3([[2.6, 3.0, s * 0.35], [3.6, 2.0, s * 0.45], [4.6, 1.7, s * 0.5], [5.1, 1.85, s * 0.48]].map(v => new THREE.Vector3(...v))); E.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.12, 8, false), marfil)); }   // defensas casi rectas, largas
    const cola = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.2, 6), mat); cola.position.set(-2.15, 2.6, 0); cola.rotation.z = -0.4; E.add(cola); return E; }
  function ambrona(r) {
    const G = new THREE.Group(), p = { tipo: NOMBRE.ambrona, lugar: '41,1602 · −2,4983 (OSM), junto a la N-II km 146', animal: 'elefante antiguo de defensas rectas (Elephas antiquus), hace unos 300.000 años' };
    G.add(caja(70, 0.03, 50, L(0xb8a878), 0, 0.015, 0));
    // centro de interpretación: nave baja de piedra y madera con cristalera
    const q = { fachada: 'calizaTosca', conBajo: true, bajo: 'portal', hBajo: 4, hp: 4, ventana: 'apaisada', modulo: 3.5, carpinteria: 0x5b3a22, persiana: 0x6b4a2e, zocalo: 'ninguno', desgaste: 'limpia', balcon: 'ninguno', reja: false };
    const b = U.cuerpo(q, 22, 11, 4, 77, U.materiales(q), r, false); b.position.set(-16, 0, -10); G.add(b); const t = U.tejado({ w: 22, d: 11, h: 1.0, forma: 'una', vuelo: 0.8, tipo: 'chapa', semilla: 7 }); t.position.set(-16, 4, -10); G.add(t);
    // pabellón sobre la parte del yacimiento que se enseña: cubierta ligera, barandilla y huesos en su sitio
    const px = 14, pz = -6; G.add(caja(22, 0.02, 14, L(0x9c8a66), px, 0.02, pz)); const fosa = caja(18, 0.05, 10, L(0x7d6a4c), px, 0.04, pz); G.add(fosa);
    for (let x = -11; x <= 11; x += 5.5) for (const z of [-7, 7]) G.add(caja(0.25, 4.2, 0.25, L(0x6e7377), px + x, 2.1, pz + z));
    G.add(caja(23, 0.25, 15, L(0xc9c3b4), px, 4.3, pz)); for (const z of [-5.2, 5.2]) { for (let x = -9; x <= 9; x += 0.15) G.add(caja(0.02, 1.0, 0.02, hierro, px + x, 0.5, pz + z)); G.add(caja(18, 0.05, 0.05, hierro, px, 1.0, pz + z)); }
    const hueso = L(0xd9cdb0); for (let i = 0; i < 40; i++) { const lg = entre(r, 0.3, 1.6), h = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, lg, 6), hueso); h.rotation.z = Math.PI / 2; h.rotation.y = r() * 6; h.position.set(px + entre(r, -8, 8), 0.1, pz + entre(r, -4.5, 4.5)); G.add(h); }
    for (let k = 0; k < 3; k++) { const c = new THREE.CatmullRomCurve3([[0, 0, 0], [1.2, 0.05, 0.2], [2.4, 0.05, 0.3]].map(v => new THREE.Vector3(...v))), m = new THREE.Mesh(new THREE.TubeGeometry(c, 10, 0.1, 6, false), L(0xe2d6b8)); m.position.set(px - 6 + k * 5, 0.1, pz + entre(r, -3, 3)); m.rotation.y = r() * 3; G.add(m); }   // defensas
    for (let i = 0; i < 4; i++) { const cr = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), hueso); cr.scale.y = 0.6; cr.position.set(px + entre(r, -7, 7), 0.15, pz + entre(r, -4, 4)); G.add(cr); }
    panel(G, px - 13, pz + 8, 0.4, 'YACIMIENTO DE AMBRONA', '#5a3d22');
    // estatua sobre peana de piedra, a la vista desde la carretera
    const pe = piedraM('sillarCaliza', 7, 1, 9); G.add(caja(7, 0.8, 3.2, pe, 0, 0.4, 14)); const e = elefante(L(0x6d6458)); e.position.set(-2.2, 0.8, 14); G.add(e);
    panel(G, 5, 16, -0.3, 'MUSEO DE AMBRONA', '#2f4f6b');
    G.userData = { params: p }; return G; }

  function sitio(seed, zona) {
    const r = rng(seed * 6151 + 3), tipo = zona && zona !== 'todos' ? zona : TIPOS[seed % TIPOS.length];
    if (tipo === 'ambrona') return ambrona(r);
    const G = new THREE.Group(), p = { seed, tipo: NOMBRE[tipo] }, fach = elige(r, ['granito', 'granitoDorado', 'calizaTosca', 'pizarraMamp']), rocaCol = elige(r, [0x9a958a, 0xa8977a, 0x8c867a, 0xb7a58a]);
    G.add(caja(entre(r, 14, 20), 0.03, entre(r, 12, 18), L(elige(r, [0xa99a6e, 0x9a9a6a, 0xb8a878])), 0, 0.015, 0));
    if (tipo === 'cueva') { const w = entre(r, 6, 12), h = entre(r, 4, 7); p.boca = elige(r, ['amplia', 'estrecha', 'abrigo']);
      for (let i = 0; i < 7; i++) roca(G, entre(r, -w / 2, w / 2), entre(r, 0.5, h * 0.7), entre(r, -3, 0.5), entre(r, 1.5, 3), rocaCol, r, 1, entre(r, 0.7, 1.2), 1);
      roca(G, 0, h * 0.8, -1, w * 0.45, rocaCol, r, 1.2, 0.55, 0.9);
      const bw = p.boca === 'estrecha' ? 1.2 : p.boca === 'abrigo' ? w * 0.6 : 2.6, bh = p.boca === 'abrigo' ? 1.8 : entre(r, 2, 3); const boca = new THREE.Mesh(new THREE.CircleGeometry(1, 20, 0, Math.PI), negro); boca.scale.set(bw / 2, bh, 1); boca.position.set(0, 0.02, 1.25); G.add(boca); G.add(caja(bw * 0.9, bh * 0.8, 2, negro, 0, bh * 0.4, 0.2));
      if (r() < 0.5) { for (let x = -2; x <= 2; x += 0.2) G.add(caja(0.02, 1.2, 0.02, hierro, x, 0.6, 3.5)); p.reja = 'sí'; } if (r() < 0.6) panel(G, 4, 4, -0.4, 'CUEVA', '#5a3d22'); }
    else if (tipo === 'mirador') { const pied = r() < 0.6, w = entre(r, 5, 9), d = entre(r, 3, 5); p.suelo = pied ? 'piedra' : 'madera';
      roca(G, 0, -0.5, -1, 4, rocaCol, r, 1.6, 0.5, 1.2); G.add(caja(w, 0.4, d, pied ? piedraM(fach, w, 0.4, seed) : madera, 0, 0.2, 1));
      if (pied) { G.add(caja(w, 0.9, 0.35, piedraM(fach, w, 0.9, seed), 0, 0.85, 1 + d / 2)); } else { for (let x = -w / 2; x <= w / 2; x += 1.2) G.add(caja(0.1, 1.1, 0.1, maderaO, x, 0.95, 1 + d / 2)); for (const y of [1.0, 1.45]) G.add(caja(w, 0.08, 0.06, madera, 0, y, 1 + d / 2)); }
      panel(G, w / 2 - 1, 1 + d / 2 - 0.6, Math.PI, 'MIRADOR', '#2f5d3a'); G.add(caja(1.8, 0.45, 0.45, piedraM(fach, 2, 0.5, seed), -w / 4, 0.62, 0)); if (r() < 0.5) { const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 8), hierro); tp.position.set(-w / 2 + 0.8, 1.0, 1 + d / 2 - 0.5); G.add(tp); p.prismaticos = 'sí'; } }
    else if (tipo === 'ruinas') { const w = entre(r, 6, 12), d = entre(r, 5, 9), m = piedraM(fach, 6, 4, seed, r() < 0.5); p.piedra = fach;
      for (const [lx, lz, lw, ry] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]]) { if (r() < 0.2) continue; const n = Math.ceil(lw / 1.1); for (let i = 0; i < n; i++) { if (r() < 0.12) continue; const hh = Math.max(0.4, entre(r, 0.6, 4.5) * (0.4 + 0.6 * Math.sin(Math.PI * (i + 0.5) / n))), seg = caja(lw / n + 0.02, hh, 0.6, m, 0, hh / 2, 0);
          const t = -lw / 2 + (i + 0.5) * lw / n; if (ry) { seg.rotation.y = Math.PI / 2; seg.position.set(lx, hh / 2, t); } else seg.position.set(t, hh / 2, lz); G.add(seg); } }
      for (let i = 0; i < 14; i++) G.add(caja(entre(r, 0.3, 0.6), entre(r, 0.2, 0.4), entre(r, 0.3, 0.5), L(U.mezcla(rocaCol, 0x000000, r() * 0.2)), entre(r, -w / 2 - 1, w / 2 + 1), 0.15, entre(r, -d / 2 - 1, d / 2 + 1))); if (r() < 0.5) { G.add(caja(1.2, 0.6, 1.2, m, w / 3, 0.3, 0)); p.restos = 'pilar'; } }
    else if (tipo === 'yacimiento') { const w = entre(r, 10, 16), d = entre(r, 7, 11); for (let i = 0; i < 6; i++) G.add(caja(entre(r, 1.5, 3), 0.04, entre(r, 1.5, 3), L(0x6e5a3c), entre(r, -w / 3, w / 3), 0.04, entre(r, -d / 3, d / 3)));
      for (let i = 0; i < 10; i++) G.add(caja(entre(r, 0.8, 2), entre(r, 0.3, 0.7), 0.4, piedraM(fach, 2, 0.7, seed), entre(r, -w / 3, w / 3), 0.25, entre(r, -d / 3, d / 3)));
      for (const [lx, lz, lw, ry] of [[0, d / 2, w, 0], [0, -d / 2, w, 0], [w / 2, 0, d, 1], [-w / 2, 0, d, 1]]) { const v = caja(lw, 1.6, 0.03, new THREE.MeshLambertMaterial({ color: 0x5c6b5e, transparent: true, opacity: 0.35 }), lx, 0.8, lz); if (ry) v.rotation.y = Math.PI / 2; G.add(v); }
      panel(G, 0, d / 2 + 1, 0, elige(r, ['YACIMIENTO', 'CASTRO', 'VILLA ROMANA', 'NECRÓPOLIS']), '#5a3d22'); p.cubierta = r() < 0.35 ? 'sí' : 'no'; if (p.cubierta === 'sí') { G.add(caja(w * 0.5, 0.15, d * 0.5, L(0xdfe2e2), 0, 3.2, 0)); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) G.add(caja(0.15, 3.2, 0.15, L(0x6e7377), a * w / 4, 1.6, b * d / 4)); } }
    else if (tipo === 'merendero') { const n = 2 + Math.floor(r() * 5); p.mesas = n; for (let i = 0; i < n; i++) mesa(G, entre(r, -6, 6), entre(r, -5, 5), r() * 3);
      if (r() < 0.7) { G.add(caja(1.4, 0.9, 1.0, piedraM(fach, 1.4, 1, seed), -5, 0.45, -5)); G.add(caja(0.6, 1.4, 0.6, piedraM(fach, 0.6, 1.4, seed), -5, 1.6, -5.3)); p.barbacoa = 'sí'; }
      for (let i = 0; i < 4; i++) { const x = entre(r, -7, 7), z = entre(r, -6, 6); G.add(caja(0.3, 2.6, 0.3, L(0x5a4632), x, 1.3, z)); const c = new THREE.Mesh(new THREE.IcosahedronGeometry(entre(r, 1.8, 2.6), 1), L(elige(r, [0x3f6b2e, 0x4d7a34]))); c.position.set(x, 3.8, z); c.castShadow = true; G.add(c); }
      G.add(caja(0.4, 0.8, 0.4, L(0x2e5d3a), 6, 0.4, 5)); }
    else if (tipo === 'refugio') { const w = entre(r, 4, 7), d = entre(r, 3.5, 5), h = entre(r, 2.2, 2.8), m = piedraM(fach, w, h, seed, true); G.add(caja(w, h, d, m, 0, h / 2, 0)); G.add(caja(0.9, 1.8, 0.05, maderaO, 0, 0.9, d / 2 + 0.03)); G.add(caja(0.5, 0.5, 0.05, L(0x2c3a46), w / 3, 1.5, d / 2 + 0.03));
      const t = U.tejado({ w, d, h: 0.9, forma: 'dos', vuelo: 0.3, tipo: elige(r, ['pizarra', 'chapa', 'tejaVieja']), semilla: seed, muro: m }); t.position.y = h; G.add(t); G.add(U.chimenea(-w / 3, 0, 1.6, m, m).translateY(h)); p.cubierta = 'sí'; }
    else if (tipo === 'molino') { const w = entre(r, 6, 9), d = entre(r, 5, 7), h = entre(r, 3, 4.5), m = piedraM(fach, w, h, seed, true); G.add(caja(w, h, d, m, 0, h / 2, 0)); G.add(caja(1, 2, 0.05, maderaO, 0, 1, d / 2 + 0.03));
      const t = U.tejado({ w, d, h: 1.2, forma: 'dos', vuelo: 0.4, tipo: 'tejaVieja', semilla: seed, muro: m }); t.position.y = h; G.add(t);
      G.add(caja(2, 0.05, 18, new THREE.MeshLambertMaterial({ color: 0x4f8fa8, transparent: true, opacity: 0.85 }), w / 2 + 1.5, 0.06, 0)); G.add(caja(0.3, 0.6, 18, m, w / 2 + 2.65, 0.3, 0));
      const rueda = new THREE.Group(); rueda.add(new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.12, 6, 20), maderaO)); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, pala = caja(0.1, 0.6, 0.8, madera, Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0); pala.rotation.z = a; rueda.add(pala); }
      rueda.rotation.y = Math.PI / 2; rueda.position.set(w / 2 + 1.5, 1.4, 0); if (r() < 0.75) { G.add(rueda); p.rueda = 'sí'; } }
    else if (tipo === 'humilladero') { const s = entre(r, 3, 4.5), h = entre(r, 2.6, 3.4), m = piedraM(fach, s, h, seed); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) G.add(caja(0.6, h, 0.6, m, x * (s / 2 - 0.3), h / 2, z * (s / 2 - 0.3)));
      G.add(caja(s, 0.4, s, m, 0, h + 0.2, 0)); const t = U.tejado({ w: s, d: s, h: 1.2, forma: 'cuatro', vuelo: 0.3, tipo: 'tejaVieja', semilla: seed }); t.position.y = h + 0.4; G.add(t);
      G.add(caja(0.25, 2.0, 0.25, m, 0, 1.0, 0)); G.add(caja(0.9, 0.22, 0.22, m, 0, 1.6, 0)); G.add(caja(s + 1, 0.2, s + 1, m, 0, 0.1, 0)); }
    else if (tipo === 'rollo') { const m = piedraM(fach, 1, 5, seed); for (let k = 0; k < 4; k++) G.add(caja(3.2 - k * 0.7, 0.3, 3.2 - k * 0.7, m, 0, 0.15 + k * 0.3, 0)); const h = entre(r, 3.5, 5); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, h, 12), m); c.position.y = 1.2 + h / 2; G.add(c);
      G.add(caja(0.8, 0.3, 0.8, m, 0, 1.2 + h, 0)); for (const a of [0, Math.PI / 2]) { const b = caja(1.6, 0.18, 0.18, m, 0, 1.2 + h - 0.5, 0); b.rotation.y = a; G.add(b); } }
    else if (tipo === 'miliario') { const m = piedraM(elige(r, ['granito', 'calizaTosca']), 1.5, 2, seed, true), h = entre(r, 1.6, 2.4); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, h, 14), m); c.position.y = h / 2; c.rotation.z = (r() - 0.5) * 0.08; G.add(c);
      G.add(caja(0.9, 0.25, 0.9, m, 0, 0.12, 0)); panel(G, 1.5, 1, -0.5, 'MILIARIO ROMANO', '#5a3d22'); }
    else if (tipo === 'puerta') { const m = piedraM(elige(r, ['granitoDorado', 'calizaTosca', 'sillarCaliza']), 6, 9, seed), w = entre(r, 6, 9), h = entre(r, 7, 10), d = 3, va = entre(r, 2.8, 3.6);
      G.add(caja((w - va) / 2, h, d, m, -(w + va) / 4, h / 2, 0)); G.add(caja((w - va) / 2, h, d, m, (w + va) / 4, h / 2, 0)); G.add(caja(va, h - va * 1.2, d, m, 0, h - (h - va * 1.2) / 2, 0));
      const arco = new THREE.Mesh(new THREE.CylinderGeometry(va / 2, va / 2, d, 16, 1, true, -Math.PI / 2, Math.PI), m.clone()); arco.material.side = THREE.DoubleSide; arco.rotation.x = -Math.PI / 2; arco.position.set(0, va * 1.2 - va / 2, 0); G.add(arco);
      for (let x = -w / 2 + 0.4; x < w / 2; x += 1.2) G.add(caja(0.7, 0.8, d, m, x, h + 0.4, 0)); for (const s of [-1, 1]) G.add(caja(entre(r, 4, 9), h * 0.7, d * 0.8, m, s * (w / 2 + 3), h * 0.35, 0)); p.almenas = 'sí'; }
    else if (tipo === 'memorial') { const m = piedraM(elige(r, ['sillarGranito', 'sillarCaliza']), 2, 3, seed); G.add(caja(3, 0.3, 3, m, 0, 0.15, 0)); G.add(caja(1.4, 2.2, 1.4, m, 0, 1.4, 0)); G.add(caja(0.9, 0.6, 0.04, L(0x6e5a3a), 0, 1.6, 0.72));
      const rem = elige(r, ['cruz', 'busto', 'obelisco', 'bola']); p.remate = rem; if (rem === 'obelisco') { const o = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.4, 3, 4), m); o.rotation.y = Math.PI / 4; o.position.y = 4; G.add(o); } else if (rem === 'bola') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 10), m); b.position.y = 3.0; G.add(b); } else if (rem === 'busto') { const b = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), L(0x5e4a2e)); b.position.y = 3.1; G.add(b); G.add(caja(0.8, 0.5, 0.45, L(0x5e4a2e), 0, 2.7, 0)); } else { G.add(caja(0.18, 1.4, 0.18, m, 0, 3.2, 0)); G.add(caja(0.8, 0.18, 0.18, m, 0, 3.5, 0)); } }
    else if (tipo === 'manantial') { const m = piedraM(fach, 3, 2, seed, true); roca(G, 0, 0.5, -1.2, 2.2, rocaCol, r, 1.3, 0.8, 0.8); G.add(caja(1.4, 1.3, 0.6, m, 0, 0.65, -0.2)); G.add(caja(0.7, 0.7, 0.1, negro, 0, 0.8, 0.12));
      G.add(caja(2.4, 0.4, 1.6, m, 0, 0.2, 0.9)); G.add(caja(2.0, 0.04, 1.2, new THREE.MeshLambertMaterial({ color: 0x4f8fa8, transparent: true, opacity: 0.85 }), 0, 0.38, 0.9)); G.add(caja(0.6, 0.03, 6, new THREE.MeshLambertMaterial({ color: 0x4f8fa8, transparent: true, opacity: 0.7 }), 0.8, 0.03, 4.5)); }
    G.userData = { params: p }; return G; }

  EG.CATEGORIAS.push({ id: 'sitios', nombre: 'Sitios junto a la carretera', desc: 'Lo que trae OSM cerca de las carreteras (unos 15.000 en la zona): cuevas, miradores, ruinas, yacimientos, merenderos, refugios, molinos, humilladeros, rollos, miliarios, puertas de muralla, memoriales y manantiales. Y Ambrona como pieza fija.',
    zonas: [['todos', 'Todos mezclados'], ...TIPOS.map(k => [k, NOMBRE[k]]), ['ambrona', NOMBRE.ambrona]], separacion: 24, columnas: 6, n: 26, unica: ['ambrona'], crear: sitio,
    etiquetas: { seed: null, tipo: 'Tipo', boca: 'Boca', reja: 'Reja', suelo: 'Suelo', prismaticos: 'Prismáticos', piedra: 'Piedra', restos: 'Restos', cubierta: 'Cubierta', mesas: 'Mesas', barbacoa: 'Barbacoa', rueda: 'Rueda', almenas: 'Almenas', remate: 'Remate', lugar: 'Dónde', animal: 'Animal' } });
})(window.EGsim || window.EdificiosGen);
