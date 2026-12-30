/* SIMULADOR NUEVO · rodar (4-dic-2026). Escrito de cero; no usa nada del simulador viejo.
   La bici va sobre la red del mundo nuevo (C5.red(): la misma, ya corregida y suavizada, con la que se dibuja la carretera).
   Coordenadas del mundo: X este, Y norte, Z altura (m). En la escena: (X, Z, −Y).
   Paso 1 (Carlos, 3-dic): recorrido libre, cruces, R para pedalear, + para acelerar. Nada más. */
window.Rodar = (function () {
  const R = { W: 150, pedalea: false, v: 0, km: 0, eleccion: 0 };
  let ARI = null, ADJ = null, e = null, s = 0, dir = 1;   /* tramo actual, metros recorridos desde su punto 0, sentido (+1 hacia b, −1 hacia a) */
  /* 6-dic (Carlos: «a 150 W va a 35 km/h… velocidad con mi peso que viene de la app, sí»): la misma física que la app (aire 1,205, rodadura 0,004, transmisión 2,5 %)
     con tu peso (báscula de la app, o el puesto a mano) y el aire según tu altura y peso; bici y equipo 9,8 kg */
  const G = 9.81, CRR = 0.004, RHO = 1.205, TRANS = 0.975; let MASA = 85, CDA = 0.32;
  function cuerpo() { let u = 'carlos', kg = null, h = null; try { u = localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) {} const K = k => u === 'carlos' ? k : k + '-' + u;
    try { if (localStorage.getItem(K('simulador-peso-amano')) === '1') kg = parseFloat(localStorage.getItem(K('simulador-peso'))); h = parseFloat(localStorage.getItem(K('simulador-altura'))); } catch (e) {}
    const a = window.PESO_APP && window.PESO_APP[u]; if (!(kg > 30) && a) kg = a.kg; if (!(h > 100) && a && a.altura) h = a.altura; if (!(kg > 30)) kg = u === 'susana' ? 60 : 80; if (!(h > 100)) h = u === 'susana' ? 165 : 178;
    MASA = kg + 9.8; CDA = 0.88 * (0.0267 * Math.pow(h / 100, 0.725) * Math.pow(kg, 0.425) + 0.1674); R.kg = kg; R.altura = h; R.cda = CDA; }
  cuerpo(); R.cuerpo = cuerpo;

  function preparar() { if (ARI) return true; const red = C5.red && C5.red(); if (!red) return false;
    ARI = red.aristas.map((a, i) => { const P = a.p, D = [0]; for (let k = 1; k < P.length; k++) D.push(D[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); return { i, a: a.a, b: a.b, P, D, L: D[D.length - 1], n: a.n || '' }; });
    ADJ = new Map(); for (const t of ARI) { if (t.L < 0.5) continue; for (const [nd, fin] of [[t.a, 0], [t.b, 1]]) { const k = String(nd); if (!ADJ.has(k)) ADJ.set(k, []); ADJ.get(k).push({ t, fin }); } }
    R.tramos = ARI.length; R.nudos = ADJ.size; return true; }

  /* punto y rumbo a una distancia d de un tramo */
  function punto(t, d) { d = Math.max(0, Math.min(t.L, d)); const D = t.D; let lo = 0, hi = D.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (D[m] <= d) lo = m; else hi = m; }
    const a = t.P[lo], b = t.P[hi], f = D[hi] > D[lo] ? (d - D[lo]) / (D[hi] - D[lo]) : 0;
    return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f, z: a[2] + (b[2] - a[2]) * f, dx: b[0] - a[0], dy: b[1] - a[1], firme: a[3] }; }
  /* rumbo de salida de un tramo desde un nudo (fin 0: sale desde su inicio; fin 1: desde su final) */
  function rumboSalida(t, fin) { const p0 = fin === 0 ? punto(t, 0) : punto(t, t.L), p1 = fin === 0 ? punto(t, Math.min(t.L, 12)) : punto(t, Math.max(0, t.L - 12)); return Math.atan2(p1.y - p0.y, p1.x - p0.x); }

  R.salirDesde = function (X, Y) { if (!preparar()) return false; let mejor = null, bd = 1e9;
    for (const t of ARI) for (let k = 0; k < t.P.length; k += 3) { const d = Math.hypot(t.P[k][0] - X, t.P[k][1] - Y); if (d < bd) { bd = d; mejor = [t, t.D[k]]; } }
    if (!mejor) return false; cola = []; e = mejor[0]; s = mejor[1]; dir = 1; R.v = 0; R.km = 0; R.listo = true; R.distanciaSalida = Math.round(bd); return true; };

  /* salidas posibles al llegar al final del tramo actual (sin dar la vuelta, salvo calle sin salida) */
  let cola = [];   /* 30-dic P196: tramos cortos ya decididos en un cruce doble */
  function opciones() { if (cola.length) { const o = opcionesDe(e, dir).find(z => z.t === cola[0].t && z.fin === cola[0].fin); if (o) return [o]; cola = []; } return opcionesJuntas(e, dir); }
  /* 30-dic P196 (Carlos, junto a la base de San Pedro: «en este cruce no salen todas las opciones; pasó algo así en Vicálvaro»): dos cruces a menos de 25 m se preguntan como uno solo, con todas las salidas.
     Cada salida lleva en «antes» los tramos cortos que hay que pasar para llegar a ella. Rodar.JUNTAR_CRUCES = 0: como antes */
  R.JUNTAR_CRUCES = 25;
  function opcionesJuntas(e, dir) { const O = opcionesDe(e, dir), M = R.JUNTAR_CRUCES; if (!M || O.length < 2) return O; const n0 = String(dir > 0 ? e.b : e.a), fin0 = dir > 0 ? 1 : 0, otro = o => String(o.fin === 0 ? o.t.b : o.t.a), corto = o => o.t.L <= M && otro(o) !== n0 && (ADJ.get(otro(o)) || []).length > 2;
    if (!O.some(corto)) return O; const visto = new Map([[n0, { d: 0, via: [] }]]), porVer = [n0], S = [];
    while (porVer.length) { porVer.sort((a, b) => visto.get(a).d - visto.get(b).d); const n = porVer.shift(), V = visto.get(n); if (V.hecho) continue; V.hecho = true;
      for (const o of ADJ.get(n) || []) { const m = otro(o), d = V.d + o.t.L; if (o.t.L > M || d > M || m === n || (ADJ.get(m) || []).length < 3) continue; const W = visto.get(m); if (!W || (!W.hecho && d < W.d)) { visto.set(m, { d, via: V.via.concat([{ t: o.t, fin: o.fin }]) }); porVer.push(m); } } }
    const llegada = rumboSalida(e, fin0) + Math.PI;
    for (const [n, V] of visto) for (const o of ADJ.get(n) || []) { if (o.t === e && o.fin === fin0) continue; if (visto.has(otro(o)) && o.t.L <= 2 * M) continue; let g = rumboSalida(o.t, o.fin) - llegada; while (g > Math.PI) g -= 2 * Math.PI; while (g < -Math.PI) g += 2 * Math.PI; S.push({ t: o.t, fin: o.fin, giro: g, antes: V.via }); }
    if (S.length < 2) return O; S.sort((p, q) => q.giro - p.giro); for (const o of S) { const gd = o.giro * 180 / Math.PI; o.texto = Math.abs(gd) < 25 ? 'Recto' : gd > 0 ? (gd > 110 ? 'Cerrada a la izquierda' : 'Izquierda') : (gd < -110 ? 'Cerrada a la derecha' : 'Derecha'); o.nombre = o.t.n; } return S; }
  const pasosDe = o => (o.antes || []).concat([{ t: o.t, fin: o.fin }]);
  /* los tramos que vienen, según lo elegido (o lo más recto) en el próximo cruce */ const rutaElegida = () => { if (!e) return []; if (cola.length) return cola.slice(); const O = opciones(); return O.length ? pasosDe(O[R.eleccionHecha ? Math.min(O.length - 1, R.eleccion) : R.recto(O)]) : []; };
  /* para el cartel de la carretera: las salidas juntas de quien llega a un cruce doble por el tramo i (null si el cruce es normal) */ R.salidas = (i, fin) => { if (!preparar()) return null; const t = ARI.find(q => q.i === i); if (!t) return null; const O = opcionesJuntas(t, fin === 0 ? -1 : 1); return O.some(o => o.antes && o.antes.length) ? O : null; };
  function opcionesDe(e, dir) { const nudo = String(dir > 0 ? e.b : e.a), L = ADJ.get(nudo) || [], llegada = dir > 0 ? rumboSalida(e, 1) + Math.PI : rumboSalida(e, 0) + Math.PI;
    let O = L.filter(o => !(o.t === e && o.fin === (dir > 0 ? 1 : 0))).map(o => { let g = rumboSalida(o.t, o.fin) - llegada; while (g > Math.PI) g -= 2 * Math.PI; while (g < -Math.PI) g += 2 * Math.PI; return { t: o.t, fin: o.fin, giro: g }; });
    if (!O.length) O = L.map(o => ({ t: o.t, fin: o.fin, giro: Math.PI }));   /* calle sin salida: media vuelta */
    O.sort((p, q) => q.giro - p.giro);   /* de izquierda a derecha */
    for (const o of O) { const gd = o.giro * 180 / Math.PI; o.texto = Math.abs(gd) < 25 ? 'Recto' : gd > 0 ? (gd > 110 ? 'Cerrada a la izquierda' : 'Izquierda') : (gd < -110 ? 'Cerrada a la derecha' : 'Derecha'); o.nombre = o.t.n; }
    return O; }
  R.opciones = () => (e ? opciones() : []);
  R.recto = O => { let k = 0, b = 1e9; O.forEach((o, i) => { if (Math.abs(o.giro) < b) { b = Math.abs(o.giro); k = i; } }); return k; };

  /* perfil del viejo por tramo de carretera: cada 10 m, altura media de ±300 m (dentro del tramo); se guarda en el tramo */
  /* 16-dic (Carlos: «aparece en el perfil… hace el salto igual el muñeco»): el promedio se hacía dentro de cada tramo y al llegar a un cruce quedaba cojo (sólo lo de atrás en el tramo que acaba,
     sólo lo de delante en el que empieza): en una calle en cuesta los dos no coincidían y salía un escalón de metros. Ahora la ventana se estrecha al acercarse al extremo (simétrica), así que
     en el cruce los dos tramos dan la altura real del nudo, la misma. Se apaga con Rodar.JUNTAS = false */
  const claveZ = base => (R.JUNTAS === false ? base : base + 'S'), mediaZ = (zb, k, m) => { const n = zb.length, h = R.JUNTAS === false ? m : Math.min(m, k, n - 1 - k); let a = 0, c = 0; for (let q = Math.max(0, k - h); q <= Math.min(n - 1, k + h); q++) { a += zb[q]; c++; } return a / c; };
  function pendVieja(t, s0, d0) { const kz = claveZ('_zv'); let Z = t[kz]; if (!Z) { const L = Math.max(10, t.L || 10), n = Math.floor(L / 10) + 1, zb = []; for (let k = 0; k < n; k++) zb.push(punto(t, Math.min(L, k * 10)).z);
      Z = []; for (let k = 0; k < n; k++) Z.push(mediaZ(zb, k, window.PEND_M || 10)); t[kz] = Z; }   /* 23-dic: ±100 m en vez de ±300 (el signo salía al revés al cambiar de bajada a subida) */
    const n = Z.length, i = Math.max(0, Math.min(n - 1, Math.round(s0 / 10))), a = Math.max(0, i - 5), b = Math.min(n - 1, i + 5); if (b <= a) return 0;
    return Math.max(-0.15, Math.min(0.20, (Z[b] - Z[a]) / ((b - a) * 10) * d0)); }
  /* un paso de física y avance; devuelve el estado */
  R.paso = function (dt, eleccionForzada) { if (!e) return null; const p0 = punto(e, s), p1 = punto(e, s + dir * 5);
    /* 10-dic (registro de Carlos en Sepúlveda: −21,5 % y 78 km/h a 150 W rodando libre): como el viejo (cargarRuta v287 y pendAplicada): altura promediada en ±300 m,
       pendiente sobre 100 m y, al bajar, la mitad (en la física y en la bici). Antes: la pendiente de 5 m tal cual */
    const pend = pendVieja(e, s, dir); R.pendiente = pend; const pendF = pend < 0 && window.BAJADA_REAL === false ? pend / 2 : pend; R.pendienteAplicada = pendF;   /* 18-dic (Carlos: «a −5/−6 % no paso de 35 km/h»): la física baja con la pendiente ENTERA (velocidad real; el freno por toques la regula); el rodillo sigue recibiendo la mitad al bajar (index). window.BAJADA_REAL = false: como antes */
    const W = R.pedalea ? R.W * TRANS : 0, v = Math.max(R.v, 0.5), va = R.v + (R.vientoCara || 0), resist = MASA * G * (CRR + pendF) + 0.5 * RHO * CDA * (1 - (R.rebufo || 0)) * va * Math.abs(va); /* 30-dic P194: a rueda de los ciclistas de rodar libre */   /* 9-dic: el aire con el viento de cara (+) o de espalda (−), viento-motor.js */
    R.v = Math.max(0, R.v + (W / v - resist) / MASA * dt); if (R.tope != null && R.v > R.tope) R.v = Math.max(R.tope, R.v - 3 * dt);   /* 9-dic: esperando detrás de un vehículo lento (sin poder adelantar): frena hasta su velocidad */ if (!R.pedalea && R.v < 0.05) R.v = 0;
    let avance = R.v * dt; R.km += avance / 1000; R.cruces = R.cruces || 0;
    while (avance > 0) { const resta = dir > 0 ? e.L - s : s; if (avance < resta) { s += dir * avance; avance = 0; break; }
      avance -= resta; const O = opciones(); if (!O.length) { s = dir > 0 ? e.L : 0; avance = 0; break; }
      const k = eleccionForzada != null ? Math.min(O.length - 1, eleccionForzada) : (R.eleccionHecha ? Math.min(O.length - 1, R.eleccion) : R.recto(O)), o = O[k];
      if (O.length > 1) R.cruces++; const Q = cola.length ? cola : pasosDe(o), q0 = Q[0]; cola = Q.slice(1); e = q0.t; dir = q0.fin === 0 ? 1 : -1; s = q0.fin === 0 ? 0 : e.L; R.eleccionHecha = false; }
    const p = punto(e, s); R.pos = p; R.rumbo = Math.atan2(dir * p.dy, dir * p.dx); R.tramo = e.n; R.aFinal = dir > 0 ? e.L - s : s; return p; };
  /* elegir salida en el próximo cruce (← →) */
  R.elegir = function (paso) { const O = opciones(); if (O.length < 2) return; if (!R.eleccionHecha) { R.eleccion = R.recto(O); R.eleccionHecha = true; } R.eleccion = Math.max(0, Math.min(O.length - 1, R.eleccion + paso)); };
  /* 10-dic (Carlos: «sin mapa, ni perfil»): rodando libre sin recorrido, lo que viene por delante (recto en los cruces, o lo elegido en el próximo)
     y las carreteras de alrededor para el mapa pequeño del panel */
  R.adelante = function (L) { if (!e) return null; let t = e, ss = s, dr = dir, d = 0, sig = 0; const out = [], RE_ = rutaElegida();
    const zv = (t_, x) => { const kz = claveZ('_zv'); if (!t_[kz]) pendVieja(t_, 0, 1); const Z = t_[kz], n = Z.length, f = Math.max(0, Math.min(n - 1, x / 10)), i = Math.floor(f), j = Math.min(n - 1, i + 1); return Z[i] + (Z[j] - Z[i]) * (f - i); };
    for (let g = 0; g < 60; g++) { const resta = dr > 0 ? t.L - ss : ss;
      while (sig <= L && sig - d <= resta) { const x = ss + dr * (sig - d), p = punto(t, x); out.push({ d: sig, x: p.x, y: p.y, z: zv(t, x) }); sig += 10; }
      d += resta; if (sig > L) break; const O = opcionesDe(t, dr); if (!O.length) break;
      const q_ = RE_.shift(), o = (q_ && O.find(z => z.t === q_.t && z.fin === q_.fin)) || O[R.recto(O)]; t = o.t; dr = o.fin === 0 ? 1 : -1; ss = o.fin === 0 ? 0 : t.L; }
    return out; };
  let cercaC = null;
  R.carreterasCerca = function (X, Y, rad) { if (!preparar()) return []; const kx = Math.round(X / 250), ky = Math.round(Y / 250); if (cercaC && cercaC.kx === kx && cercaC.ky === ky && cercaC.rad === rad) return cercaC.v;
    const v = []; for (const t of ARI) { let dentro = false; for (let k = 0; k < t.P.length; k += 4) if (Math.abs(t.P[k][0] - X) < rad + 300 && Math.abs(t.P[k][1] - Y) < rad + 300) { dentro = true; break; } if (dentro) v.push({ P: t.P, firme: t.P[0][3] }); }
    cercaC = { kx, ky, rad, v }; return v; };
  /* 10-dic (Carlos: «da botes, botes y botes» en el pueblo): altura de la carretera promediada en ±50 m, sin escalones, para apoyar la bici */
  R.zSuave = function () { if (!e) return null; const k5 = claveZ('_z5'); let Z = e[k5]; if (!Z) { const L = Math.max(10, e.L || 10), n = Math.floor(L / 10) + 1, zb = []; for (let k = 0; k < n; k++) zb.push(punto(e, Math.min(L, k * 10)).z);
      Z = []; for (let k = 0; k < n; k++) Z.push(mediaZ(zb, k, 5)); e[k5] = Z; }
    const n = Z.length, f = Math.max(0, Math.min(n - 1, s / 10)), i = Math.floor(f), j = Math.min(n - 1, i + 1); return Z[i] + (Z[j] - Z[i]) * (f - i); };
  R.estado = () => ({ e, s, dir }); const RED_ = { punto, opciones: opcionesDe, estado: R.estado, ruta: rutaElegida }; R.red = () => preparar() ? RED_ : null; /* P194: para ciclistas-libres.js */
  /* MOTOR (Carlos, 4-dic: «el botón de dar la vuelta y la dinámica de la vuelta»): media vuelta en el sitio; el dibujo del semicírculo lo hace la página */
  R.darVuelta = function () { if (!e) return false; cola = []; dir = -dir; R.eleccionHecha = false; const p = punto(e, s); R.pos = p; R.rumbo = Math.atan2(dir * p.dy, dir * p.dx); R.aFinal = dir > 0 ? e.L - s : s; return true; };
  return R;
})();
