/* singulares-motor.js (9-dic-2026; 13-dic: el olmo seco se sustituye por el árbol rojo y el roble otoñal) — Carlos: «los sitios singulares y el árbol centenario».
   Junto a cada sitio de la guía (327 «singular»: ermitas, puentes, castillos, molinos… y 78 «fuente») un árbol centenario de los elegidos el 7-dic en el probador:
   roble singular, encina centenaria, olmo seco y roble grande (arboles-nuevos.js, claves sRoble, sEncina, sOlmo, sRobleG; se cargan sólo cuando hacen falta).
   El árbol va a 10-16 m del punto, en una dirección fija por sitio, fuera de la calzada y en suelo cargado. Se ponen a menos de 600 m de la bici y se quitan a más de 900 m.
   El nombre del sitio lo enseña el sistema de carteles de mundo-motor.js (tipo «sitio», a menos de 500 m). */
window.SINGULARES = (function () {
  const PON = 600, QUITA = 900, PUESTOS = new Map(), PEND = new Set();
  let G = null, ultimo = null;
  const hsh = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  const est = () => { try { const e = window.C5 && C5.estacion ? C5.estacion() : 1; return ['primavera', 'verano', 'otono', 'invierno'][e] || 'verano'; } catch (e) { return 'verano'; } };
  /* 13-dic (Carlos: «¿no hay ninguno de hojas rojas?… deja la encina con ese modelo de tinte y añade este como otro modelo de árbol que siempre aparezca rojo y sustituya al olmo»):
     el olmo seco (árbol muerto, 137 sitios) pasa a ser sRojo: el mismo modelo que la encina centenaria (Low poly big old tree, iGauravRajput, CC-BY) con sus hojas rojas originales, sin tinte */
  function modelo(o) { const m = modelo0(o); return m === 'sOlmo' ? (hsh(o.xy[1] * 1.7, o.xy[0] * 0.3) < 0.5 ? 'sRojo' : 'sRobleO') : m; }   /* 13-dic: la mitad, el roble otoñal (Oak tree 3d model free, iGauravRajput, CC-BY) */
  function modelo0(o) { const n = (o.n || '').toLowerCase(), r = hsh(o.xy[0], o.xy[1]);
    if (o.t === 'fuente') return r < 0.6 ? 'sOlmo' : 'sEncina';
    if (/ermita|iglesia|santuario|convento|monasterio/.test(n)) return r < 0.45 ? 'sRoble' : r < 0.8 ? 'sEncina' : 'sOlmo';
    if (/puente|molino|bat[aá]n|presa|aceña/.test(n)) return r < 0.5 ? 'sOlmo' : 'sRobleG';
    return r < 0.35 ? 'sRoble' : r < 0.65 ? 'sEncina' : r < 0.85 ? 'sRobleG' : 'sOlmo'; }
  /* 25-dic P114: el suelo bajo TODO el pie del árbol (centro, ocho puntos al 85 % del radio y cuatro al 45 %): cota del centro, la más baja y la más alta */
  function asiento(x, y, r) { const zc = posa(x, y); if (zc == null || zc !== zc) return null; let mn = zc, mx = zc; for (let q = 0; q < 12; q++) { const a = q * 0.7854 + (q >= 8 ? 0.39 : 0), rr = r * (q >= 8 ? 0.45 : 0.85), z = posa(x + Math.cos(a) * rr, y + Math.sin(a) * rr); if (z == null || z !== z) continue; if (z < mn) mn = z; if (z > mx) mx = z; } return { zc, mn, mx, z: Math.max(mn, zc - 1.2) }; }
  const PIE = new Map();   /* radio del pie de cada modelo: lo que hay a menos de 60 cm del suelo en tronco y raíces (sin hojas) */
  function radioPie(k, L, MV) { let r = PIE.get(k); if (r != null) return r; r = 0; try { const v = new THREE.Vector3(), D = []; for (const q of L) { if (q.hoja || !q.geo || !q.geo.attributes.position) continue; const pa = q.geo.attributes.position, st = Math.max(1, Math.floor(pa.count / 8000)); for (let i = 0; i < pa.count; i += st) { v.fromBufferAttribute(pa, i).applyMatrix4(MV); if (v.y < 0.4) D.push(Math.hypot(v.x, v.z)); } } D.sort((p, q) => p - q); if (D.length) r = D[Math.floor(D.length * 0.9)]; } catch (e) {} r = Math.max(0.8, Math.min(7, r || 1.5)); PIE.set(k, r); return r; }   /* medido: las raíces de estos árboles llegan a 5-6 m del tronco */
  function sitio(o, B, rp) { const C5 = window.C5, ang = hsh(o.xy[1], o.xy[0]) * 6.283, cx = B ? B.x : o.xy[0], cy = B ? B.y : o.xy[1], d0 = B ? B.R + 5 + (B.rel || B.q ? Math.min(4, rp || 0) : 0) : 10, PIEOK = window.SINGULARES_PIE !== false && rp; let mejor = null; const cB = B ? C5.carreteraCerca(cx, cy) : null;
    for (let k = 0; k < (PIEOK ? 16 : 8); k++) { const a = ang + k * 0.785 + (k >= 8 ? 0.39 : 0), d = d0 + hsh(o.xy[0] + (k & 7), o.xy[1]) * 6 + (k >= 8 ? 7 : 0), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;   /* con el pie: una segunda corona de ocho, 7 m más lejos */
      try { const c = C5.carreteraCerca(x, y); if (c && c.d < c.w + 4) continue; if (cB && cB.d < 60 && k < 14 && c && c.d < cB.d + 1) continue; } catch (e) {}   /* P182: el árbol, al lado o detrás, sin tapar la ermita desde la carretera */
      try { if (C5.enAgua && C5.enAgua(x, y)) continue; } catch (e) {}
      try { if (C5.casaEn && C5.casaEn(x, y)) continue; } catch (e) {}
      try { if (C5.zonasMonumento && C5.zonasMonumento().some(z => z[4] && Math.hypot(x - z[0], y - z[1]) < z[2])) continue; } catch (e) {}   /* P117: nunca dentro de un monumento marcado «limpio» (Riofrío) */
      if (!PIEOK) { const z = posa(x, y); if (z == null || z !== z) return null; return [x, y, z]; }
      const A = asiento(x, y, rp); if (!A) return null; const des = A.mx - A.mn; if (des <= 0.3) return [x, y, A.z, des]; if (!mejor || des < mejor[3]) mejor = [x, y, A.z, des]; }
    return mejor; }
  /* 9-dic tarde (Carlos: «modelo 3D genérico para los sitios notables»): ermitas y santuarios → ermita con espadaña; iglesias, conventos y monasterios fuera de los pueblos → iglesia (mallaIglesia de hitos-motor.js);
     fuentes → fuente de piedra con pilón. En el punto de la guía, con la cabecera al este; si pisa la carretera se aparta hasta quedar libre */
  /* 9-dic tarde (Carlos: «teníamos varios modelos de iglesias, fuentes y objetos singulares para que no fuesen todos iguales»): los generadores de la galería de edificios (sitios-gen.js)
     y el de iglesias del simulador viejo (mallaIglesia). Cada sitio elige por su nombre; la semilla sale de su posición, así que en cada sitio sale siempre la misma pieza */
  const CAT = id => { const E = window.EGsim || window.EdificiosGen; return E && E.CATEGORIAS && E.CATEGORIAS.find(c => c.id === id); };
  const POR_NOMBRE = [[/humilladero/, 'sitios', 'humilladero'], [/rollo|picota/, 'sitios', 'rollo'], [/miliario/, 'sitios', 'miliario'], [/molino|bat[aá]n|aceña|aceñas/, 'sitios', 'molino'],
    [/mirador/, 'sitios', 'mirador'], [/cueva|abrigo|sima/, 'sitios', 'cueva'], [/ruina|despoblado|derruid/, 'sitios', 'ruinas'], [/yacimiento|necr[oó]polis|villa romana|castro|dolmen/, 'sitios', 'yacimiento'],
    [/refugio|casa forestal|caseta forestal/, 'sitios', 'refugio'], [/monumento|memorial|obelisco|busto/, 'sitios', 'memorial'], [/manantial|nacimiento/, 'sitios', 'manantial'], [/merendero|área recreativa|area recreativa/, 'sitios', 'merendero'],
    [/puerta|arco de/, 'sitios', 'puerta'], [/cruz|crucero/, 'sueltas', 'cruz'], [/chozo|choza/, 'sueltas', 'chozo'], [/palomar/, 'sueltas', 'palomar'], [/lavadero/, 'sueltas', 'lavadero'], [/abrevadero/, 'sueltas', 'abrevadero']];
  function generar(o) { const n = (o.n || '').toLowerCase(), r = hsh(o.xy[0] * 0.37, o.xy[1] * 0.53), seed = Math.floor(hsh(o.xy[0], o.xy[1]) * 1e6) + 1;
    const cat = (id, tipo) => { const c = CAT(id); if (!c) return null; try { return c.crear(seed, tipo); } catch (e) { SINGULARES.errorEdificio = id + ' ' + tipo + ': ' + String(e).slice(0, 160); return null; } };
    const vieja = t => { if (typeof mallaIglesia !== 'function') return null; try { return mallaIglesia({ seed, tipo: t, L: t ? 12 + r * 4 : 20 + r * 6, W: t ? 7 + r * 2 : 10 + r * 2, drop: 0.8, lat: o.ll ? o.ll[0] : 41 }); } catch (e) { SINGULARES.errorEdificio = 'iglesia: ' + String(e).slice(0, 160); return null; } };
    if (o.t === 'fuente') return r < 0.7 ? cat('fuentes', null) : cat('sueltas', ['fuente', 'abrevadero', 'lavadero'][Math.floor(r * 30) % 3]);
    if (/ermita|santuario/.test(n)) return vieja(1);
    if (/iglesia|convento|monasterio|parroquia/.test(n)) return vieja(0);   /* P182: las de sitios-gen salían con el ábside abierto */
    for (const [re, id, tipo] of POR_NOMBRE) if (re.test(n)) return cat(id, tipo);
    return null; }
  const relDe = o => { try { return window.C5 && C5.religEn ? C5.religEn(o.xy[0], o.xy[1], 40, /ermita|santuario/i.test(o.n || '') ? 75 : 40) : null; } catch (e) { return null; } };
  let MATZ = null;
  const RELIG = /ermita|santuario|iglesia|parroquia|convento|monasterio/;
  function edificio(o) { const n = (o.n || '').toLowerCase(), C5 = window.C5;
    if (/puente|castillo|presa|estaci[oó]n|subestaci|f[aá]brica/.test(n)) return null;   /* esos ya los pone el mundo o no son de aquí */
    if (RELIG.test(n) && C5.religEn) { const q = relDe(o); if (q) return { g: null, rel: 1, x: q.x, y: q.y, R: Math.hypot(q.L, q.W) / 2 + 3 }; }   /* P182: ya está en su planta del Catastro */
    try { if (o.t !== 'fuente' && /ermita|iglesia|convento|monasterio|parroquia/.test(n) && C5.enPueblo && C5.enPueblo(o.xy[0], o.xy[1])) return null; } catch (e) {}
    try { if (C5.zonaFija && C5.zonaFija(o.xy[0], o.xy[1])) return null; } catch (e) {}   /* 18-dic noche (Carlos: «dos iglesias… tenemos modelo fijo para esa iglesia»): donde hay modelo hecho a mano, no se pone la pieza genérica */
    const g = generar(o); if (!g) return null; const bb = new THREE.Box3().setFromObject(g), Rr = Math.max(2, Math.hypot(bb.max.x - bb.min.x, bb.max.z - bb.min.z) / 2);
    let sitioB = null; for (const d of [0, 8, 16, 24, 32]) { for (let k = 0; k < (d ? 8 : 1); k++) { const a = k * 0.785, x = o.xy[0] + Math.cos(a) * d, y = o.xy[1] + Math.sin(a) * d; let ok = true;
        try { const c = C5.carreteraCerca(x, y); if (c && c.d < c.w + Rr + 2) ok = false; } catch (e) {} try { if (ok && C5.enAgua && C5.enAgua(x, y)) ok = false; } catch (e) {} if (ok) { sitioB = [x, y]; break; } } if (sitioB) break; }
    if (!sitioB) return null; const z = C5.sueloVis(sitioB[0], sitioB[1]); if (z == null || z !== z) return false;
    if (RELIG.test(n) && C5.piezaReligiosa) { const t = /ermita|santuario/.test(n) ? 1 : 0, h = hsh(o.xy[0] * 0.37, o.xy[1] * 0.53), q = { t, L: t ? 12 + h * 4 : 20 + h * 6, W: t ? 7 + h * 2 : 10 + h * 2, x: sitioB[0], y: sitioB[1], ux: 1, uy: 0 }; let mj = 1e9;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 8, p = Object.assign({}, q, { ux: Math.cos(a), uy: Math.sin(a) }), S = C5.sueloPieza(p, posa); if (S && S.hi - S.lo < mj - 0.15) { mj = S.hi - S.lo; q.ux = p.ux; q.uy = p.uy; } }   /* con la ladera, no contra ella */
      const g2 = C5.piezaReligiosa(q, posa); if (g2) { g.traverse(m => m.geometry && m.geometry.dispose()); g2.name = 'sitio ' + o.n; { const L = C5.PIEZAS_SUELTAS = C5.PIEZAS_SUELTAS || [], R2 = Math.hypot(q.L, q.W) / 2 + 2.5; if (!L.some(p => Math.hypot(p[0] - q.x, p[1] - q.y) < 2)) { L.push([q.x, q.y, R2]); if (window.ARBOLES_REPLANTAR) ARBOLES_REPLANTAR(q.x - R2, q.y - R2, q.x + R2, q.y + R2); } }   /* sin árboles del campo atravesando las paredes */ return { g: g2, q, x: q.x, y: q.y, R: Math.hypot(q.L, q.W) / 2 + 1 }; } }
    g.name = 'sitio ' + o.n; g.position.set(sitioB[0], z - 0.3, -sitioB[1]); g.rotation.y = /iglesia|ermita|convento|monasterio|santuario|parroquia/.test(n) ? 0 : hsh(o.xy[1], 9) * 6.283;
    { const A = asiento(sitioB[0], sitioB[1], Rr); if (A && A.mx - A.mn > 0.5) { const w = bb.max.x - bb.min.x, l = bb.max.z - bb.min.z, h = Math.min(6, A.mx - A.mn + 0.8), y = Math.min(A.mx, z + 1.5); const zc = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), MATZ || (MATZ = new THREE.MeshLambertMaterial({ color: 0x8f8a7e }))); zc.position.set((bb.max.x + bb.min.x) / 2, bb.min.y - h / 2 + 0.05, (bb.max.z + bb.min.z) / 2); g.add(zc); g.userData.alza = y - z; g.position.y = y - 0.05 - Math.min(0, bb.min.y); } }   /* P182: en cuesta, sobre un zócalo de piedra */
    g.traverse(m => { if (m.isMesh) { m.castShadow = m.receiveShadow = true; } }); return { g, x: sitioB[0], y: sitioB[1], R: Rr }; }
  /* 24-dic P106 (Carlos, San Martín: «el árbol está levantado en el aire»; medido en su ordenador: de diez árboles de Segovia, cuatro flotaban entre 0,7 y 4,4 m, tres estaban hundidos y uno dentro de una casa). El árbol se posaba una vez, con el suelo que hubiera en ese momento. Ahora se posa en lo que se ve (losa de acera, peldaño o suelo) y se repasa cada 1,5 s */
  function posa(x, y) { try { const h = window.ALTO_PISO && ALTO_PISO(x, y); if (h != null) return h; const z = C5.sueloVis(x, y); return C5.peldEn ? C5.peldEn(x, y, z) : z; } catch (e) { return null; } }
  function poner(o) { const AN = window.ARBOLES_NUEVOS; if (!AN || !AN.partes) return false; const k = modelo(o), r = AN.partes(k, est(), 'raro'); if (!r) return false;
    const L = Array.isArray(r) ? r : r.partes; if (!L || !L.length) return false; const B = edificio(o); if (B === false) return false; const MV = AN.matVar(k, 'raro'), esc = 0.9 + hsh(o.xy[0], o.xy[1] * 3) * 0.25, rp = radioPie(k, L, MV) * esc; const p = sitio(o, B, rp); if (!p) return false; if (B && B.g) G.add(B.g);
    const g = new THREE.Group(); g.name = 'singular ' + o.n; g.position.set(p[0], p[2] - 0.1, -p[1]); g.rotation.y = hsh(o.xy[0] * 3, o.xy[1]) * 6.283; g.scale.setScalar(esc);
    for (const q of L) { const m = new THREE.Mesh(q.geo, q.mat || q.src); m.matrixAutoUpdate = false; m.matrix.copy(MV); m.castShadow = m.receiveShadow = true; g.add(m); }
    G.add(g); PUESTOS.set(o, { g, k, b: B ? B.g : null, rp, B, t: performance.now(), mov: 0 }); return true; }
  /* 29-dic P161 (el árbol de tronco gigante en mitad de la Puerta del Sol): en el centro de Madrid los sitios son plazas, palacios y puentes hechos a mano; ni árbol centenario ni pieza genérica. SINGULARES_MADRID = true: como antes */
  const enCiudad = o => !window.SINGULARES_MADRID && Math.hypot(o.xy[0] - 45052, o.xy[1] - 44335) < 4200;
  function paso() { try {
      if (!window.C5 || !C5.guia || !window.v3 || !v3.escena || !C5.sueloVis) return; if (!G) { G = new THREE.Group(); G.name = 'árboles singulares'; v3.escena.add(G); }
      if (window.SINGULARES_OFF) { G.visible = false; return; } G.visible = true;
      const X = window.Rodar && Rodar.pos ? Rodar.pos.x : null, Y = window.Rodar && Rodar.pos ? Rodar.pos.y : null; if (X == null) return;
      const e = est(); if (ultimo !== e) { for (const [o, v] of PUESTOS) { G.remove(v.g); if (v.b) G.remove(v.b); } PUESTOS.clear(); ultimo = e; }
      for (const [o, v] of PUESTOS) if (Math.hypot(o.xy[0] - X, o.xy[1] - Y) > QUITA) { G.remove(v.g); if (v.b) G.remove(v.b); PUESTOS.delete(o); }
      if (!window.SINGULARES_SIN_REPASO) for (const [o, v] of PUESTOS) { const x = v.g.position.x, y = -v.g.position.z; let cs = false; try { cs = !!(C5.casaEn && C5.casaEn(x, y)); } catch (e2) {}
          if (!(v.B && v.B.rel) && RELIG.test((o.n || '').toLowerCase())) try { if (relDe(o)) { G.remove(v.g); if (v.b) G.remove(v.b); PUESTOS.delete(o); continue; } if (v.b && !v.casa) cs = cs || (C5.casaEn && C5.casaEn(v.b.position.x, -v.b.position.z)); } catch (e2) {}   /* P182: la genérica se puso antes de cargar el pueblo */ if (cs && !v.casa) { v.casa = 1; G.remove(v.g); if (v.b) G.remove(v.b); PUESTOS.delete(o); continue; } let z = posa(x, y); if (window.SINGULARES_PIE !== false && v.rp) { const A = asiento(x, y, v.rp); if (A) { z = A.z; const ah = performance.now();
            if (A.mx - A.mn > 0.6 && v.mov < 3 && ah - v.t > 6000) { v.t = ah; v.mov++; const p2 = sitio(o, v.B, v.rp); if (p2 && p2[3] != null && p2[3] < (A.mx - A.mn) - 0.25 && Math.hypot(p2[0] - x, p2[1] - y) > 1) { v.g.position.set(p2[0], p2[2] - 0.1, -p2[1]); continue; } } } }
          if (z != null && z === z && Math.abs(v.g.position.y - (z - 0.1)) > 0.12) v.g.position.y = z - 0.1; if (v.b && v.B.q) { const S = C5.alturaPieza(v.B.q, posa); if (S && Math.abs(v.b.position.y - S.y) > 0.12) v.b.position.y = S.y; } else if (v.b && !v.b.userData.alza) { const zb2 = posa(v.b.position.x, -v.b.position.z); if (zb2 != null && zb2 === zb2 && Math.abs(v.b.position.y - (zb2 - 0.3)) > 0.12) v.b.position.y = zb2 - 0.3; } }
      let n = 0; for (const o of C5.guia) { if (o.t !== 'singular' && o.t !== 'fuente') continue; if (PUESTOS.has(o) || enCiudad(o)) continue; if (Math.abs(o.xy[0] - X) > PON || Math.abs(o.xy[1] - Y) > PON || Math.hypot(o.xy[0] - X, o.xy[1] - Y) > PON) continue;
        if (poner(o)) { n++; if (n >= 2) break; } }
      SINGULARES.estado = { puestos: PUESTOS.size, nombres: [...PUESTOS.keys()].map(o => o.n + ' (' + PUESTOS.get(o).k + (PUESTOS.get(o).b ? ' + edificio' : '') + ')').slice(0, 8) };
    } catch (e) { SINGULARES.error = String(e).slice(0, 200); } }
  setInterval(paso, 1500);
  return { estado: null, error: null };
})();
