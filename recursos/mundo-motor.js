/* SIMULADOR NUEVO · mundo (copia propia de c5mundo-limpia.js, 4-dic-2026; lo que cambie aquí no toca el index-red).
   Origen: PRUEBA RED · mundo C5 dentro del simulador (1-dic-2026).
   Lo mismo que la página 3D C5 (terreno IGN plegado a la carretera, carretera suave con color por firme, cruces fundidos),
   dibujado en la escena de la v399. Coordenadas C5: X este, Y norte (metros desde M.origen); en la v399: x este, z = -norte, desde el inicio de la ruta. */
window.C5 = (function () {
  const VERP = '7dic-80';  const VRED = '15dic-vic10';   /* 14-dic (Vicálvaro nuevo): la red y los ficheros que la citan por número de tramo (puentes, presas, pasos a nivel, desvíos) se piden con esta marca, para que el navegador no mezcle la red nueva con una copia vieja de los puentes */  window.VRED_SIM = VRED;   // 5-dic: versión de los datos de pueblos (cambiarla al regenerarlos: si no, el navegador usa la copia vieja)
  /* N2: quitar las grietas largas de la foto del asfalto (al repetirse salen como rayas). Copiada tal cual del simulador (R10); va dentro del mundo para no depender de la página vieja */
  function limpiarGrietas(im){ const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.drawImage(im, 0, 0);
  const D = g.getImageData(0, 0, W, H), a = D.data, m = document.createElement('canvas'), k = 32; m.width = k; m.height = k; const gm = m.getContext('2d'); gm.drawImage(im, 0, 0, k, k);
  const b = document.createElement('canvas'); b.width = W; b.height = H; const gb = b.getContext('2d'); gb.imageSmoothingEnabled = true; gb.drawImage(m, 0, 0, W, H); const M = gb.getImageData(0, 0, W, H).data;
  const L = i => a[i] * 0.3 + a[i + 1] * 0.59 + a[i + 2] * 0.11, mal = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, lm = M[i] * 0.3 + M[i + 1] * 0.59 + M[i + 2] * 0.11; if (L(i) < lm * 0.74) mal[y * W + x] = 1; }
  const r = Math.max(2, Math.round(W / 256)), mal2 = new Uint8Array(W * H);   /* se ensancha un poco la marca para no dejar el borde de la grieta */
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mal[y * W + x]) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const yy = (y + dy + H) % H, xx = (x + dx + W) % W; mal2[yy * W + xx] = 1; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!mal2[y * W + x]) continue; const i = (y * W + x) * 4;
    for (let t = 0; t < 12; t++) { const xx = (x + Math.round((Math.random() - 0.5) * W * 0.12) + W) % W, yy = (y + Math.round((Math.random() - 0.5) * H * 0.12) + H) % H, j = yy * W + xx;
      if (!mal2[j]) { a[i] = a[j * 4]; a[i + 1] = a[j * 4 + 1]; a[i + 2] = a[j * 4 + 2]; break; } if (t === 11) { a[i] = M[i]; a[i + 1] = M[i + 1]; a[i + 2] = M[i + 2]; } } }
  g.putImageData(D, 0, 0); return c; }
  const RAIZ = 'terreno/', C = { listo: false, sat: (() => { try { return +localStorage.getItem('sim-sat-c5') || 1.8; } catch (e) { return 1.8; } })(), luz: (() => { try { return +localStorage.getItem('sim-luz-c5') || 0.64; } catch (e) { return 0.64; } })() };   /* R31: suelo con color vivo (intensidad 1,8 y luz 0,64) */   /* luz: la v399 ilumina ~1,5 veces más que la C5 (1,25 + 2,1 frente a 0,9 + 1,4) */
  const SUPC = { 0: 0xa8443a, 1: 0x4a5058, 2: 0xc9b99a, 3: 0x6e737a, 4: 0xb08a5a, 5: 0x4a5058 }, ANCHO = { 0: 1.4, 1: 3.4, 2: 2.0, 3: 3.4, 4: 1.8, 5: 3.4 };
  let M, RED, CIMAS, A, DONDE, G = null, escenaAct = null;
  const PAQ = new Map(), SEGS = new Map(), PZ = 4000, MARG = 70, HLOC = new Map(), HC = 20, TALUD = 14, NUDOS = new Map();
  const LEJ = new Map(), MED = new Map(), CER = new Map(), VIA = new Map(), REHACER = new Set();
  let PLAN_MEDIO, PLAN_CERCA, PLAN_LEJOS;
  /* R16 (Carlos: «la carretera no parece muy suavizada»): la red trae un punto cada ~6 m; en las curvas cerradas el borde interior salía a tramos rectos.
     Donde la carretera gira, se añaden puntos por una curva suave (Catmull-Rom) cada ~1,5 m; los extremos (cruces) no se mueven */
  /* 9-dic tarde (Carlos: «se ven tramos poligonales en la carretera, haz un refinado para suavizar las transiciones»): antes sólo se suavizaba donde el giro pasaba de ~6°
     y como mucho 8 puntos por tramo; en las curvas largas y suaves cada punto giraba menos y quedaban rectas con su quiebro. Ahora desde 1° y cada ~2 m (hasta 16 por tramo).
     La misma función suaviza el trazado de las rutas y circuitos (C.suavizarPuntos), para que la bici vaya por la misma curva que el asfalto */
  function suavizarPuntos(P, cerrado) { const n = P.length; if (n < 3) return P;
    /* Catmull-Rom centrípeta (Barry-Goldman, alfa 0,5): no hace bucles ni picos donde dos puntos de la red están muy juntos */
    const crc = (a, b, c, d, t) => { const tj = (p, q) => Math.pow(Math.max(1e-4, Math.hypot(q[0] - p[0], q[1] - p[1])), 0.5), t0 = 0, t1 = t0 + tj(a, b), t2 = t1 + tj(b, c), t3 = t2 + tj(c, d), u = t1 + (t2 - t1) * t;
      const L = (p, q, ta, tb) => [0, 1].map(k => (tb - u) / (tb - ta) * p[k] + (u - ta) / (tb - ta) * q[k]);
      const A1 = L(a, b, t0, t1), A2 = L(b, c, t1, t2), A3 = L(c, d, t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3); return L(B1, B2, t1, t2); };
    const giro = (a, b, c) => { const x1 = b[0] - a[0], y1 = b[1] - a[1], x2 = c[0] - b[0], y2 = c[1] - b[1], l = Math.hypot(x1, y1) * Math.hypot(x2, y2); if (l < 1e-6) return 0; return Math.acos(Math.max(-1, Math.min(1, (x1 * x2 + y1 * y2) / l))); };
    const at = i => cerrado ? P[((i % n) + n) % n] : P[Math.max(0, Math.min(n - 1, i))], out = [];
    for (let i = 0; i < n - 1; i++) { let a = at(i - 1), b = P[i], c = P[i + 1], d = at(i + 2); out.push(b); const L = Math.hypot(c[0] - b[0], c[1] - b[1]); if (L < 0.5) continue;
      if (a === b || Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05) a = [2 * b[0] - c[0], 2 * b[1] - c[1]]; if (d === c || Math.hypot(d[0] - c[0], d[1] - c[1]) < 0.05) d = [2 * c[0] - b[0], 2 * c[1] - b[1]];   /* extremos: punto reflejado */
      const g = Math.max(giro(a, b, c), giro(b, c, d)); if (g < 0.017) continue;
      const m = Math.min(16, Math.ceil(L / 2)); for (let k = 1; k < m; k++) { const t = k / m, xy = crc(a, b, c, d, t), q = [xy[0], xy[1], b[2] + (c[2] - b[2]) * t, b[3]]; for (let j = 4; j < b.length; j++) q.push(b[j]); out.push(q); } }
    out.push(P[n - 1]); return out; }
  C.suavizarPuntos = suavizarPuntos;
  /* rehace la altura donde un tramo de VENT m pasa de LIM; devuelve estadísticas. Modifica e.p[k][2] solo si aplicar */
  /* 14-dic (revisión de la red: 28 casas cuya planta se mete en la calzada, hasta 3,3 m; captura en Vicálvaro: la cámara contra una pared en mitad de la calle):
     al cargar la pieza, la casa que pisa una calzada más de medio metro no se pone (mejor un hueco que una casa en la calle). Puentes y túneles no cuentan */
  function quitarCasasEnCalzada(P) { if (!P.casas || !P.casas.length) return; const antes = P.casas.length;
    P.casas = P.casas.filter(c => { const p = c.p; if (!p || p.length < 3) return true; const pts = p.concat(p.map((q, i) => [(q[0] + p[(i + 1) % p.length][0]) / 2, (q[1] + p[(i + 1) % p.length][1]) / 2]));
      for (const q of pts) { const cc = carreteraCerca(q[0], q[1]); if (cc && cc.sup !== 5 && cc.sup !== 3 && cc.d < cc.w - 0.5) return false; } return true; });
    C.casasQuitadasCalzada = (C.casasQuitadasCalzada || 0) + (antes - P.casas.length); }
  function limitarPendientesRed (aristas, LIM, VENT, aplicar) { LIM = LIM || 0.15; VENT = VENT || 50; const st = { aristas: 0, tocadas: 0, m: 0, dzMax: 0, peorAntes: 0, peorDespues: 0, tierra: 0, asfalto: 0 };
    for (const e of aristas) { const P = e.p, n = P.length; if (n < 3) continue; st.aristas++;
      const s = [0]; for (let k = 1; k < n; k++) s.push(s[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const L = s[n - 1]; if (L < VENT * 0.8) continue;
      const z = P.map(q => q[2]), z0 = z.slice();
      const peor = zz => { let g = 0, gi = -1, gj = -1, j = 0; for (let i = 0; i < n; i++) { while (j < n - 1 && s[j] - s[i] < VENT) j++; if (s[j] - s[i] < VENT * 0.8) break; const gg = Math.abs(zz[j] - zz[i]) / (s[j] - s[i]); if (gg > g) { g = gg; gi = i; gj = j; } } return [g, gi, gj]; };
      let [g, i0, j0] = peor(z); st.peorAntes = Math.max(st.peorAntes, g); if (g <= LIM) continue;
      let it = 0; while (g > LIM && it++ < 400) { let a = i0, b = j0;
        while ((a > 0 || b < n - 1) && Math.abs(z[b] - z[a]) / Math.max(1, s[b] - s[a]) > LIM * 0.9) { if (a > 0) { const t = s[a] - 10; while (a > 0 && s[a] > t) a--; } if (b < n - 1) { const t = s[b] + 10; while (b < n - 1 && s[b] < t) b++; } }
        for (let k = a + 1; k < b; k++) z[k] = z[a] + (z[b] - z[a]) * (s[k] - s[a]) / ((s[b] - s[a]) || 1);
        const ng = peor(z); if (ng[0] >= g - 1e-6 && ng[1] === i0) break; [g, i0, j0] = ng; }
      /* esquinas redondeadas: media de ±15 m solo en lo que ha cambiado (los extremos no se mueven) */
      /* 14-dic (medido en toda la red: este redondeo creaba 188 escalones de 25-60 cm): solo promediaba los puntos tocados, y en el borde, entre el último tocado y el primero sin tocar, quedaba un salto (el «máx 39 %» del perfil).
         Ahora el redondeo se va apagando en los 20 m de alrededor de lo tocado, sin corte */
      const dCh = new Array(n).fill(1e9); for (let k = 0; k < n; k++) if (Math.abs(z[k] - z0[k]) > 0.01) dCh[k] = 0;
      for (let k = 1; k < n; k++) dCh[k] = Math.min(dCh[k], dCh[k - 1] + (s[k] - s[k - 1])); for (let k = n - 2; k >= 0; k--) dCh[k] = Math.min(dCh[k], dCh[k + 1] + (s[k + 1] - s[k]));
      /* 14-dic: la media se hace por METROS (altura interpolada cada metro), no por puntos: con puntos a 1,5 m y a 6 m la media por puntos dejaba dientes de 20-50 cm */
      const zEn = sv => { if (sv <= 0) return z[0]; if (sv >= s[n - 1]) return z[n - 1]; let lo = 0, hi = n - 1; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (s[md] <= sv) lo = md; else hi = md; } const u = (sv - s[lo]) / ((s[hi] - s[lo]) || 1); return z[lo] + (z[hi] - z[lo]) * u; };
      const zr = z.slice(); for (let k = 1; k < n - 1; k++) { const w = Math.max(0, 1 - dCh[k] / 20); if (w <= 0) continue;
        let sm = 0, c = 0; for (let t = -15; t <= 15; t++) { sm += zEn(s[k] + t); c++; } zr[k] = z[k] + (sm / c - z[k]) * w; }
      let cambia = 0, dz = 0; for (let k = 0; k < n; k++) { const d = Math.abs(zr[k] - z0[k]); if (d > 0.05 && k) cambia += s[k] - s[k - 1]; dz = Math.max(dz, d); }
      if (cambia > 0) { st.tocadas++; st.m += cambia; st.dzMax = Math.max(st.dzMax, dz); const f = P[Math.floor(n / 2)][3]; if (f === 4) st.tierra++; else st.asfalto++;
        st.lista = st.lista || []; if (dz > 8) st.lista.push([aristas.indexOf(e), Math.round(dz), Math.round(cambia), +(g * 100).toFixed(1)]); }
      st.peorDespues = Math.max(st.peorDespues, peor(zr)[0]);
      if (aplicar) for (let k = 0; k < n; k++) P[k][2] = zr[k]; }
    st.km = +(st.m / 1000).toFixed(1); st.peorAntes = +(st.peorAntes * 100).toFixed(1); st.peorDespues = +(st.peorDespues * 100).toFixed(1); st.dzMax = +st.dzMax.toFixed(1); delete st.m; return st; };
  /* 13-dic (Carlos en Vicálvaro: «mira el perfil de los próximos 3 km, lo mal que queda, los saltos… hay que optimizar toda la zona»): su GPX del enlace trae la altura en metros
     enteros y con puntos repetidos: cada metro era un escalón (25 % en el perfil, 50 % en 2 m bajo la rueda), y las pistas del Cerro Almodóvar tenían picos (45 % en 20 m).
     En las zonas de la lista, la altura de cada tramo se alisa con una media móvil por distancia (±40 m; ±90 m en los GPX) que se estrecha al llegar a los extremos:
     los cruces no se mueven y nada cambia de sitio en planta */
  const ZONAS_ALISAR = [{ n: 'Vicálvaro y Cerro Almodóvar', x0: 49500, x1: 57500, y0: 38000, y1: 46500 }];
  function alisarAlturasZonas(A) { const st = { tramos: 0, antes: 0, despues: 0 };
    const peor20 = (P, c) => { let mx = 0, j = 0; for (let k = 0; k < P.length; k++) { while (j < P.length - 1 && c[j] - c[k] < 20) j++; if (c[j] - c[k] >= 15) mx = Math.max(mx, Math.abs(P[j][2] - P[k][2]) / (c[j] - c[k])); } return mx; };
    for (const e of A) { const P = e.p, n = P.length; if (e.a >= 990000000000 || e.b >= 990000000000) continue;   /* 14-dic: los tramos del callejero nuevo ya vienen con la altura del terreno */
      if (n < 3 || !ZONAS_ALISAR.some(z => P.some((q, k) => k % 4 === 0 && q[0] > z.x0 && q[0] < z.x1 && q[1] > z.y0 && q[1] < z.y1))) continue;
      const c = [0]; for (let k = 1; k < n; k++) c.push(c[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); const L = c[n - 1]; if (L < 30) continue;
      const W = /GPX/i.test(e.n || '') ? 90 : 40, z0 = P.map(q => q[2]), zr = new Array(n); let lo = 0, hi = 0;
      for (let k = 0; k < n; k++) { const h = Math.min(W, c[k], L - c[k]); if (h < 1) { zr[k] = z0[k]; continue; } let s = 0, w = 0;
        while (lo < n - 1 && c[lo] < c[k] - h) lo++; while (hi < n - 1 && c[hi + 1] <= c[k] + h) hi++; for (let q = lo; q <= hi; q++) { const d = Math.abs(c[q] - c[k]), wq = 1 - d / (h + 1e-6) * 0.5; s += z0[q] * wq; w += wq; } zr[k] = s / w; }
      st.tramos++; st.antes = Math.max(st.antes, peor20(P, c)); for (let k = 0; k < n; k++) P[k][2] = zr[k]; st.despues = Math.max(st.despues, peor20(P, c)); }
    st.antes = +(st.antes * 100).toFixed(1); st.despues = +(st.despues * 100).toFixed(1); return st; }
  function suavizarRed(R) { let antes = 0, despues = 0; for (const e of R.aristas) { antes += e.p.length; e.p = suavizarPuntos(e.p, false); despues += e.p.length; } C.suavizado = [antes, despues]; }
  /* R47 · arreglos a mano de la red (Carlos, 3-dic: «dejar ese tramo en una simple rotonda de tierra»). Se aplican igual a esta red (dibujo) y a la del recorrido libre (mundo-red.js).
     Cada arreglo: nombre del tramo, punto cercano [lat, lon] y radio en m; «quitar» lo borra, «firme» le pone ese firme (4 = tierra) */
  C.RED_TAL_CUAL = true;   /* MOTOR (4-dic noche): la red definitiva va tal cual, sin arreglos ni simplificación automática */ //   /* R62: vuelve a false (Carlos: «corregimos un error y lo volvemos a poner?»). R61 (Carlos: «con las carreteras que probamos sin errores… ese es el mapa que ha de salir»): la red tal cual, sin quitar tramos ni cambiar firmes */
  C.SOLO_FIRME = true;   /* R59 (Carlos: «el camino que sale a la derecha antes era asfalto»): se vuelve a poner UN firme por tramo, pero sin quitar ningún tramo (eso rompía las rutas del catálogo, R56) */   /* R56 (Carlos: ruta de Morata con una recta en diagonal): la simplificación automática quitaba tramos por los que pasan las rutas del catálogo; se queda sólo lo hecho a mano */
  C.ARREGLOS = [
    { n: 'Cuesta de la Vega', cerca: [40.41500, -3.71610], radio: 40, quitar: true },   /* el pico: tramo duplicado pegado a la rotonda junto a Príncipe Pío */
    { n: 'Rotonda', cerca: [40.41512, -3.71608], radio: 60, firme: 4 },                 /* esa rotonda, toda de tierra */
    { n: 'Enlace Puente del Rey', cerca: [40.41865, -3.72185], radio: 40, largo: [50, 66], quitar: true },
    { n: 'Enlace Puente del Rey', cerca: [40.41863, -3.72150], radio: 30, largo: [15, 28], quitar: true },
    { n: 'Critérium', cerca: [40.41524, -3.71628], radio: 25, largo: [900, 1200], firme: 4 }   /* R58 (Carlos: «ese trozo de asfalto se puede hacer tierra también?»): el Critérium que sale de la rotonda de Príncipe Pío hacia Madrid Río (1 km, casi todo paseo), de tierra */   /* R57 (Carlos: «que simplificaras este triángulo lo has dejado sin hacer»): el triángulo junto al Puente del Rey; fuera el tramito de tierra (21 m) */   /* R50 (Carlos: «el puente del rey tiene dos caminos paralelos, uno de tierra y otro de asfalto»): fuera el de tierra (58 m); queda el puente */
  ];
  C.arreglar = (lista, puntos, ponFirme) => { let q = 0, f = 0; const dM = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));
    for (let i = lista.length - 1; i >= 0; i--) { const t = lista[i]; for (const r of C.ARREGLOS) { if ((t.n || '') !== r.n) continue; const P = puntos(t); if (!P.some(p => dM(p, r.cerca) < r.radio)) continue; if (r.largo) { let Lt = 0; for (let k = 1; k < P.length; k++) Lt += dM(P[k - 1], P[k]); if (Lt < r.largo[0] || Lt > r.largo[1]) continue; }
        if (r.quitar) { lista.splice(i, 1); q++; break; } if (r.firme != null) { ponFirme(t, r.firme); f++; } } }
    C.arreglos = (C.arreglos || '') + ' · ' + q + ' quitados, ' + f + ' con firme cambiado'; return [q, f]; };
  /* R51 (Carlos: «buscar en el recorrido zonas así y simplificarlas… y unificar el terreno, si es asfalto es asfalto, si es pista es pista»). Reglas para toda la red, iguales en las dos (dibujo y recorrido libre):
     1) dos tramos entre los mismos dos puntos, los dos de menos de 120 m y de largo parecido (≤ ×2): se queda uno (el de asfalto si lo hay; si no, el más corto)
     2) cada tramo con un solo firme: el que más metros ocupa */
  C.simplificar = (lista, puntos, firmes, ponFirme, copiar) => { const dM = (a, b) => Math.hypot((a[0] - b[0]) * 111320, (a[1] - b[1]) * 111320 * Math.cos(a[0] * Math.PI / 180));
    const info = lista.map(t => { const P = puntos(t); let Lt = 0; for (let k = 1; k < P.length; k++) Lt += dM(P[k - 1], P[k]); const F = firmes(t, Lt), m = new Map(); for (const [l, c] of F) m.set(c, (m.get(c) || 0) + l);
      let fm = null, mm = -1; for (const [c, l] of m) if (l > mm) { mm = l; fm = c; } const k1 = P[0][0].toFixed(4) + ',' + P[0][1].toFixed(4), k2 = P[P.length - 1][0].toFixed(4) + ',' + P[P.length - 1][1].toFixed(4);
      return { t, L: Lt, fm, varios: m.size > 1, clave: k1 < k2 ? k1 + '|' + k2 : k2 + '|' + k1 }; });
    if (copiar && C.decision) {   /* R54: la red del recorrido libre copia lo decidido en la del dibujo (mismos extremos, nombre y largo ±4 m) */
      const D = C.decision, igual = (x, e) => e.clave === x.clave && e.n === (x.t.n || '') && Math.abs(e.L - x.L) < 4; let q = 0, u = 0; const quitar = new Set();
      for (const x of info) { const L = D.porClave.get(x.clave) || []; if (L.some(e => e.fuera && igual(x, e))) { quitar.add(x.t); continue; } const e = L.find(e => !e.fuera && e.fm != null && igual(x, e)); if (e && (x.varios || x.fm !== e.fm)) { ponFirme(x.t, e.fm); u++; } }
      for (let i = lista.length - 1; i >= 0; i--) if (quitar.has(lista[i])) { lista.splice(i, 1); q++; }
      C.simplificado = (C.simplificado || '') + ' · libre copia: ' + q + ' quitados, ' + u + ' firmes'; return [q, u]; }
    const grupos = new Map(); for (const x of info) { if (x.L >= 120) continue; let g = grupos.get(x.clave); if (!g) grupos.set(x.clave, g = []); g.push(x); }
    const fuera = new Set(); if (!C.SOLO_FIRME) for (const g of grupos.values()) { if (g.length < 2) continue; const Ls = g.map(x => x.L); if (Math.max(...Ls) > 2 * Math.min(...Ls)) continue;
      const queda = g.slice().sort((a, b) => ((a.fm === 1 ? 0 : 1) - (b.fm === 1 ? 0 : 1)) || (a.L - b.L))[0]; for (const x of g) if (x !== queda) fuera.add(x.t); }
    /* R53 (Carlos: «pero simplifica todo», Puente del Rey): triángulos de tres tramos con menos de 100 m de perímetro (un cruce en Y con atajo): fuera el tramo más corto */
    let tri = 0; if (!C.SOLO_FIRME) { const porNudo = new Map(); for (const x of info) { if (fuera.has(x.t) || x.L > 100) continue; const [a, b] = x.clave.split('|'); x.na = a; x.nb = b; for (const n of [a, b]) { let L = porNudo.get(n); if (!L) porNudo.set(n, L = []); L.push(x); } }
      const hecho = new Set(); for (const x of info) { if (!x.na || fuera.has(x.t)) continue; for (const y of porNudo.get(x.nb) || []) { if (y === x || fuera.has(y.t)) continue; const c = y.na === x.nb ? y.nb : y.na; if (c === x.na) continue;
          for (const z of porNudo.get(c) || []) { if (z === x || z === y || fuera.has(z.t)) continue; const o = z.na === c ? z.nb : z.na; if (o !== x.na) continue; if (x.L + y.L + z.L >= 100) continue;
            const k = [x, y, z].map(q => info.indexOf(q)).sort((p, q) => p - q).join(','); if (hecho.has(k)) continue; hecho.add(k); const corto = [x, y, z].sort((p, q) => p.L - q.L)[0]; fuera.add(corto.t); tri++; } } } }
    let uni = 0; for (const x of info) if (x.varios && !fuera.has(x.t) && x.fm != null) { ponFirme(x.t, x.fm); uni++; }
    if (!copiar) { const porClave = new Map(); for (const x of info) { let L = porClave.get(x.clave); if (!L) porClave.set(x.clave, L = []); L.push({ clave: x.clave, n: x.t.n || '', L: x.L, fuera: fuera.has(x.t), fm: x.fm }); } C.decision = { porClave }; }
    for (let i = lista.length - 1; i >= 0; i--) if (fuera.has(lista[i])) lista.splice(i, 1);
    C.simplificado = (C.simplificado || '') + ' · ' + (fuera.size - tri) + ' duplicados quitados, ' + tri + ' triángulos simplificados, ' + uni + ' firmes unificados'; return [fuera.size, uni]; };
  /* 14-dic noche (Carlos: «hay que arreglar los puntos de la red de carretera»; la revisión de las 228 rutas daba 23 golpes de pendiente al pasar un cruce; en la red, 216 de 570 cruces con un cambio de más de 30 cm en 5 m).
/* suavizarCruces: en cada cruce, el paso de una calle a otra sin cambio brusco de pendiente.
   El cruce se trata como un plano inclinado (el que mejor encaja con la pendiente de todas sus calles en 20 m);
   cada calle sale del cruce con la inclinación de ese plano en su dirección y pasa a su propia pendiente con una curva suave (Hermite) en sus primeros R m.
   En los cruces de dos calles (una calle que sigue), las dos salen con la misma pendiente, de signo contrario. Los cruces no se mueven de altura. */
function suavizarCruces(aristas, R, KP) { R = R || 20; KP = KP == null ? 1 : KP; const st = { nodos: 0, tocados: 0, antes: 0, despues: 0, dzMax: 0, tramos: 0 };
  const ends = new Map();
  const perfil = (e, rev) => { const P = e.p, n = P.length, idx = []; for (let k = 0; k < n; k++) idx.push(rev ? n - 1 - k : k); const s = [0]; for (let k = 1; k < n; k++) { const a = P[idx[k - 1]], b = P[idx[k]]; s.push(s[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return { idx, s, L: s[n - 1] }; };
  const zEn = (e, f, d) => { const P = e.p, { idx, s } = f; for (let k = 1; k < s.length; k++) if (s[k] >= d) { const u = (d - s[k - 1]) / ((s[k] - s[k - 1]) || 1); return P[idx[k - 1]][2] + (P[idx[k]][2] - P[idx[k - 1]][2]) * u; } return P[idx[idx.length - 1]][2]; };
  const xyEn = (e, f, d) => { const P = e.p, { idx, s } = f; for (let k = 1; k < s.length; k++) if (s[k] >= d) { const u = (d - s[k - 1]) / ((s[k] - s[k - 1]) || 1); return [P[idx[k - 1]][0] + (P[idx[k]][0] - P[idx[k - 1]][0]) * u, P[idx[k - 1]][1] + (P[idx[k]][1] - P[idx[k - 1]][1]) * u]; } const q = P[idx[idx.length - 1]]; return [q[0], q[1]]; };
  for (const e of aristas) { if (!e.p || e.p.length < 2) continue; for (const [nb, rev] of [[e.a, false], [e.b, true]]) { if (nb == null) continue; if (!ends.has(nb)) ends.set(nb, []); ends.get(nb).push({ e, rev }); } }
  const kinkMax = L => { let m = 0; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.f.L < 5 || b.f.L < 5) continue; m = Math.max(m, Math.abs((zEn(a.e, a.f, 5) - a.z0) + (zEn(b.e, b.f, 5) - b.z0))); } return m; };
  for (const [nb, L] of ends) { if (L.length < 2) continue; st.nodos++;
    for (const o of L) { o.f = perfil(o.e, o.rev); const P = o.e.p; o.z0 = P[o.idx0 = o.f.idx[0]][2]; o.Re = Math.min(R, (o.f.L - 6) / 2);
      // si el mismo tramo empieza y acaba en este nodo (lazo), o es corto, o pasa por un puente o túnel cerca del cruce: no se toca
      let malo = o.Re < 8 || o.e.a === o.e.b; if (!malo) for (let k = 0; k < o.f.s.length && o.f.s[k] <= o.Re + 6; k++) { const fi = P[o.f.idx[k]][3]; if (fi === 3 || fi === 5) { malo = true; break; } }
      o.ok = !malo; const d = Math.min(8, o.f.L), q = xyEn(o.e, o.f, d), p0 = P[o.f.idx[0]]; const dx = q[0] - p0[0], dy = q[1] - p0[1], dl = Math.hypot(dx, dy) || 1; o.dir = [dx / dl, dy / dl];
      const Rg = o.ok ? o.Re : Math.min(5, o.f.L); o.g0 = (zEn(o.e, o.f, Rg) - o.z0) / (Rg || 1); }
    const k0 = kinkMax(L); if (k0 <= 0.3) continue; st.antes++;
    // pendiente de salida de cada calle
    if (L.length === 2) { const g = (L[0].g0 - L[1].g0) / 2; L[0].t = g; L[1].t = -g; if (!L[0].ok) { L[0].t = L[0].g0; L[1].t = -L[0].g0; } if (!L[1].ok) { L[1].t = L[1].g0; L[0].t = -L[1].g0; } }
    else { // plano que mejor encaja (las calles que no se pueden tocar pesan mucho)
      let sxx = 0, sxy = 0, syy = 0, bx = 0, by = 0; for (const o of L) { const w = o.ok ? 1 : 25, [ux, uy] = o.dir; sxx += w * ux * ux; sxy += w * ux * uy; syy += w * uy * uy; bx += w * ux * o.g0; by += w * uy * o.g0; }
      const det = sxx * syy - sxy * sxy; let Gx = 0, Gy = 0; if (Math.abs(det) > 1e-6) { Gx = (bx * syy - by * sxy) / det; Gy = (by * sxx - bx * sxy) / det; } const gm = Math.hypot(Gx, Gy); if (gm > 0.15) { Gx *= 0.15 / gm; Gy *= 0.15 / gm; }
      for (const o of L) o.t = o.ok ? KP * (Gx * o.dir[0] + Gy * o.dir[1]) + (1 - KP) * (o.g0 - Math.max(-0.07, Math.min(0.07, o.g0))) : o.g0; }   /* en calles de más del 7 %, el cruce conserva lo que pasa del 7 %: el rellano nunca obliga a recuperar más de lo que se aplana */
    // nueva altura en los primeros Re m de cada calle (curva de Hermite) — se prueba y solo se queda si mejora
    const guardado = []; let dzN = 0;
    for (const o of L) { if (!o.ok) continue; const P = o.e.p, Re = o.Re, zR = zEn(o.e, o.f, Re), g1 = (zEn(o.e, o.f, Re + 5) - zR) / 5, z0 = o.z0, t = o.t;
      for (let k = 1; k < o.f.s.length && o.f.s[k] < Re; k++) { const u = o.f.s[k] / Re, h00 = 2 * u * u * u - 3 * u * u + 1, h10 = u * u * u - 2 * u * u + u, h01 = -2 * u * u * u + 3 * u * u, h11 = u * u * u - u * u;
        const z = h00 * z0 + h10 * Re * t + h01 * zR + h11 * Re * g1, q = P[o.f.idx[k]]; guardado.push([q, q[2]]); dzN = Math.max(dzN, Math.abs(z - q[2])); q[2] = z; } }
    const k1 = kinkMax(L); if (k1 >= k0 - 0.02 || dzN > 1.5) { for (const [q, z] of guardado) q[2] = z; continue; }
    st.tocados++; if (dzN > st.dzMax) { const q0 = L[0].e.p[L[0].f.idx[0]]; st.donde = [Math.round(q0[0]), Math.round(q0[1])]; } st.dzMax = Math.max(st.dzMax, dzN); (st.hist || (st.hist = [0, 0, 0, 0]))[dzN < 0.25 ? 0 : dzN < 0.5 ? 1 : dzN < 1 ? 2 : 3]++; if (k1 > 0.3) st.despues++; }
  return st; }
  C.cargar = async function () { if (C.prom) return C.prom; C.prom = (async () => {
    M = await (await fetch(RAIZ + 'meta.json')).json(); RED = await (await fetch(RAIZ + 'red-definitiva.json?v=' + VRED)).json(); try { C.rodeos = rodearMonumentos(RED.aristas, [[40.4110484, -3.6825463, 14, 'Fuente del Ángel Caído']]); } catch (e) { C.errorRodeos = String(e).slice(0, 200); } if (!C.RED_TAL_CUAL) { C.arreglar(RED.aristas, a => a.p.map(p => C.ll(p[0], p[1])), (a, f) => a.p.forEach(p => { p[3] = f; })); C.simplificar(RED.aristas, a => a.p.map(p => C.ll(p[0], p[1])), a => { const o = []; for (let k = 1; k < a.p.length; k++) o.push([Math.hypot(a.p[k][0] - a.p[k - 1][0], a.p[k][1] - a.p[k - 1][1]), a.p[k - 1][3]]); return o; }, (a, f) => a.p.forEach(p => { p[3] = f; })); } suavizarRed(RED); try { C.alisadoZonas = alisarAlturasZonas(RED.aristas); } catch (e) { C.errorAlisado = String(e).slice(0, 200); }
    /* 10-dic (Carlos: «es un simulador, no una réplica real; quiero que sea ciclable y replicable… suaviza todo lo que sea excesivo»): en ningún tramo de 50 m, asfalto o tierra,
       más del 15 %. Donde se pasa (la N-VI del Alto del León tenía una bajada al −24 % en mitad del puerto), la altura se rehace en línea entre los puntos buenos y se redondean las esquinas.
       Medido en toda la red: 52 de 545 tramos, 19,6 de 2.072 km; peor pendiente en 50 m de 47,2 % a 15,9 %. Los extremos de cada tramo no se mueven (los cruces siguen encajando) */
    try { C.pendientesLimitadas = limitarPendientesRed(RED.aristas, 0.15, 50, true); } catch (e) { C.errorPendientes = String(e).slice(0, 200); }
    /* 14-dic noche: el centro de cada cruce, plano; cada calle recupera su pendiente en 30 m (medido en la red: cruces con golpe de más de 30 cm en 5 m, de 216 a 24; la calzada se mueve como mucho 1,3 m). Después, otra vez el tope del 15 % */
    try { C.pendientesCortas = limitarPendientesRed(RED.aristas, 0.15, 12, true);   /* y en tramos de 12 m (la revisión de las rutas daba 15 «picos» de 16-31 % en 10 m dentro de tramos que en 50 m no pasaban del 15 %) */ C.crucesSuavizados = suavizarCruces(RED.aristas, 30, 0); } catch (e) { C.errorCruces = String(e).slice(0, 200); }
    try { const PU = await (await fetch(RAIZ + 'puentes.json?v=' + VRED)).json(); try { const PR = await (await fetch(RAIZ + 'presas.json?v=' + VRED)).json(); for (const p of PR) PU.push({ t: p.t, s: (p.s0 + p.s1) / 2, L: p.s1 - p.s0, x: 0, y: 0, za: p.z, tipo: 'presa', lado: p.lado, alto: p.alto, n: p.n }); } catch (e) {}   /* PRESAS (Carlos: Puentes Viejas): como un puente, la carretera no rellena; el muro lo dibuja la página */
      C.puentes = PU; C.puCel = new Map(); const RA = RED.aristas;
      /* 5-dic (Carlos: «el puente sigue sin acompañar a la carretera»): el puente es recto; si en su tramo (y 8 m a cada lado) la carretera hace una ese de menos de 4 m, la carretera se endereza ahí.
         Por arista y de atrás adelante, para que las posiciones de los puentes anteriores no cambien */
      { const porT = new Map(); for (const q of PU) if (q.tipo !== 'presa' && RA[q.t] && q.L) { if (!porT.has(q.t)) porT.set(q.t, []); porT.get(q.t).push(q); }
        for (const [t, L] of porT) { L.sort((u, v) => v.s - u.s); for (const q of L) { const P = RA[t].p, acc = [0]; for (let k = 1; k < P.length; k++) acc.push(acc[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
            let mg = 8; const dev0 = (() => { const a0 = q.s - q.L / 2 - 8, a1 = q.s + q.L / 2 + 8; let A = null, B = null, mx = 0; for (let k = 0; k < P.length; k++) { if (acc[k] < a0 || acc[k] > a1) continue; if (!A) A = P[k]; B = P[k]; } if (!A || A === B) return 0; const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; for (let k = 0; k < P.length; k++) if (acc[k] >= a0 && acc[k] <= a1) mx = Math.max(mx, Math.abs((P[k][0] - A[0]) * dy - (P[k][1] - A[1]) * dx) / l); return mx; })(); if (dev0 >= 4) mg = 20; if (C.PUENTE_SUAVE === true) mg = dev0 >= 4 ? 25 : 15;   /* 11-dic: entrada y salida más largas, para el enderezado gradual */   /* 5-dic (Carlos: puente recto en una curva): curva más fuerte, se endereza con 20 m de entrada y salida */
            const s0 = Math.max(0, q.s - q.L / 2 - mg), s1 = Math.min(acc[acc.length - 1], q.s + q.L / 2 + mg); if (s1 - s0 < 5) continue;
            const en = sv => { for (let k = 1; k < P.length; k++) if (acc[k] >= sv) { const u = (sv - acc[k - 1]) / ((acc[k] - acc[k - 1]) || 1); return [k, P[k - 1].map((v, i) => i < 3 ? v + (P[k][i] - v) * u : v)]; } return [P.length - 1, P[P.length - 1].slice()]; };
            const [k0, A] = en(s0), [k1, B] = en(s1), dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy) || 1; let dev = 0, nIn = 0;
            for (let k = 0; k < P.length; k++) if (acc[k] > s0 && acc[k] < s1) { nIn++; dev = Math.max(dev, Math.abs((P[k][0] - A[0]) * dy - (P[k][1] - A[1]) * dx) / l); }
            if (dev < 0.5 || dev >= 15 || !nIn || l < 0.6 * (s1 - s0)) continue;
            /* 11-dic (Carlos: «mira esa curva, hablamos de redondear estos tramos poligonales»; medido en el km 7,6 de Montejo: el quiebro estaba en las dos puntas de la recta del puente).
               Antes la curva se cambiaba de golpe por la recta (ángulo en cada punta). Ahora: recta sobre el puente y, en la entrada y la salida, se pasa de la curva a la recta poco a poco (suave) */
            if (C.PUENTE_SUAVE === true) { const b0 = q.s - q.L / 2, b1 = q.s + q.L / 2, sm = x => x * x * (3 - 2 * x); let kc = 0; for (let k = 0; k < P.length; k++) if (Math.abs(acc[k] - q.s) < Math.abs(acc[kc] - q.s)) kc = k;
              for (let k = 0; k < P.length; k++) { const sk = acc[k]; if (sk <= s0 || sk >= s1) continue; const wgt = sk < b0 ? sm((sk - s0) / Math.max(1, b0 - s0)) : sk > b1 ? sm((s1 - sk) / Math.max(1, s1 - b1)) : 1;
                const pr = ((P[k][0] - A[0]) * dx + (P[k][1] - A[1]) * dy) / (l * l), u = Math.max(0, Math.min(1, pr)), cx = A[0] + dx * u, cy = A[1] + dy * u; P[k][0] += (cx - P[k][0]) * wgt; P[k][1] += (cy - P[k][1]) * wgt; }
              let a2 = 0; for (let k = 1; k <= kc; k++) a2 += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); q.s = a2; C.puentesEnderezados = (C.puentesEnderezados || 0) + 1; continue; }
            const nuevos = []; const n = Math.max(2, Math.round(l / 4)); for (let i = 0; i <= n; i++) { const u = i / n; nuevos.push(A.map((v, j) => j < 3 ? v + (B[j] - v) * u : (u < 0.5 ? A[j] : B[j]))); }
            RA[t].p = P.slice(0, k0).concat(nuevos, P.slice(k1)); q.s = s0 + (q.s - s0) * (l / (s1 - s0)); C.puentesEnderezados = (C.puentesEnderezados || 0) + 1; } } }
      for (const q of PU) { const P = RA[q.t] && RA[q.t].p; if (!P) continue; let acc = 0, a = null, b = null; for (let k = 1; k < P.length; k++) { const d = Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]), f0 = acc, f1 = acc + d;
          if (!a && f1 >= q.s - q.L / 2) { const u = Math.max(0, (q.s - q.L / 2 - f0) / (d || 1)); a = [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * u, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * u, P[k - 1][2] + (P[k][2] - P[k - 1][2]) * u]; }
          if (!b && f1 >= q.s + q.L / 2) { const u = Math.max(0, (q.s + q.L / 2 - f0) / (d || 1)); b = [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * u, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * u, P[k - 1][2] + (P[k][2] - P[k - 1][2]) * u]; break; } acc = f1; }
        if (!a) a = P[0].slice(0, 3); if (!b) b = P[P.length - 1].slice(0, 3); q.a = a; q.b = b; q.wr = q.wr || q.w; q.w = ANCHO[P[0][3]] || 3;
        /* zona sin relleno de carretera: más larga que el puente (el talud de la carretera llega a ~19 m y tapaba el río antes y después) */
        { const ex = Math.max(0, (Math.max(q.L, 2 * (q.wr || 2) + 28) - q.L) / 2), ux = b[0] - a[0], uy = b[1] - a[1], ul = Math.hypot(ux, uy) || 1; q.za0 = [a[0] - ux / ul * ex, a[1] - uy / ul * ex]; q.zb0 = [b[0] + ux / ul * ex, b[1] + uy / ul * ex]; }
        const cx = Math.floor((a[0] + b[0]) / 2 / 200), cy = Math.floor((a[1] + b[1]) / 2 / 200); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const k = (cx + i) + '_' + (cy + j); if (!C.puCel.has(k)) C.puCel.set(k, []); C.puCel.get(k).push(q); } }
    } catch (e) { C.puentes = []; C.puCel = new Map(); }   /* PUENTES (Carlos, 4-dic): dónde cruza la carretera el agua; ahí la carretera no rellena el terreno */
    try { const VI = await (await fetch(RAIZ + 'vias-motor.json?v=7dic80')).json(); C.vias = VI; C.viaCel = new Map();   /* VÍAS DE TREN (Carlos, 4-dic): rasante suave; el terreno se adapta a ellas */
      VI.forEach((L, li) => { for (let k = 1; k < L.length; k++) { const a = L[k - 1], b = L[k]; if ((a[3] & 1) || (b[3] & 1)) continue;   // túnel: no toca el terreno
          const sg = [a[0], a[1], a[2], b[0], b[1], b[2], (a[3] & 2) || (b[3] & 2) ? 1 : 0], x0 = Math.floor((Math.min(a[0], b[0]) - 20) / 200), x1 = Math.floor((Math.max(a[0], b[0]) + 20) / 200), y0 = Math.floor((Math.min(a[1], b[1]) - 20) / 200), y1 = Math.floor((Math.max(a[1], b[1]) + 20) / 200);
          for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const kk = i + '_' + j; if (!C.viaCel.has(kk)) C.viaCel.set(kk, []); C.viaCel.get(kk).push(sg); } } }); } catch (e) { C.vias = []; C.viaCel = new Map(); }
    try { const CI = await (await fetch(RAIZ + 'circuitos-motor.json?v=' + VERP + '-14dic-cx')).json(); C.circuitos = CI; C.ciCel = new Map();   /* PISTAS de los circuitos (Carlos, 4-dic): sólo las partes que no van por la red */
      for (const c of CI) { const P = c.p; for (let k = 1; k < P.length; k++) { if (!P[k][4] || !P[k - 1][4]) continue; const a = P[k - 1], b = P[k], w = a[3] === 4 ? 1.2 : 1.7, sg = [a[0], a[1], a[2], b[0], b[1], b[2], w];
          const x0 = Math.floor((Math.min(a[0], b[0]) - 14) / 100), x1 = Math.floor((Math.max(a[0], b[0]) + 14) / 100), y0 = Math.floor((Math.min(a[1], b[1]) - 14) / 100), y1 = Math.floor((Math.max(a[1], b[1]) + 14) / 100);
          for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const kk = i + '_' + j; if (!C.ciCel.has(kk)) C.ciCel.set(kk, []); C.ciCel.get(kk).push(sg); } } } } catch (e) { C.circuitos = []; C.ciCel = new Map(); }
    try { CIMAS = await (await fetch(RAIZ + 'cimas.json')).json(); } catch (e) { CIMAS = []; }
    /* R14 · guía de puntos (IGN + OSM + agua): carteles del horizonte, carteles al pasar y lo que cuentan los narradores. Si no está, siguen las 259 cimas */
    try { const GU = await (await fetch(RAIZ + 'guia.json?v=W1')).json(); if (Array.isArray(GU) && GU.length) { C.guia = GU; const ESTILO = { 'montaña': 'pico', puerto: 'puerto', collado: 'puerto', cuesta: 'cuesta', singular: 'sitio', fuente: 'sitio', pueblo: 'pueblo' };   /* 9-dic noche (Carlos: «no veo carteles de los pueblos para saber qué pueblo estoy viendo en el mapa desde el dron») */   /* 9-dic: sitios singulares y fuentes, con su nombre al acercarse */
        CIMAS = GU.filter(o => ESTILO[o.t]).map(o => [o.n, o.z, o.xy[0], o.xy[1], ESTILO[o.t]]);
        const CEL = 2000; C.guiaCel = new Map(); for (const o of GU) { const k = Math.floor(o.xy[0] / CEL) + '_' + Math.floor(o.xy[1] / CEL); let L = C.guiaCel.get(k); if (!L) C.guiaCel.set(k, L = []); L.push(o); }
        C.guiaCerca = (X, Y, r) => { const out = [], a0 = Math.floor((X - r) / CEL), a1 = Math.floor((X + r) / CEL), b0 = Math.floor((Y - r) / CEL), b1 = Math.floor((Y + r) / CEL);
          for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) for (const o of (C.guiaCel.get(a + '_' + b) || [])) { const d = Math.hypot(o.xy[0] - X, o.xy[1] - Y); if (d <= r) out.push([d, o]); } return out.sort((p, q) => p[0] - q[0]); }; } } catch (e) { C.errorGuia = String(e).slice(0, 200); }
    DONDE = new Map(); for (const [paq, idx] of Object.entries(M.paquetes)) for (const [k, v] of Object.entries(idx)) DONDE.set(k, [paq, v[0], v[1]]);
    /* 8-dic (Carlos, calle de Los Hoteles hacia La Isla: «viene una bajada y subida que no para de temblar»; marcador al 23 %): medido, la calle bajaba
       de 1.008,8 a 1.003,5 m y volvía a subir en 60 m (el relieve marca ahí un arroyo que la calle real salva por encima). En la red había 56 hoyos así.
       Un hoyo corto (bordes a menos de 150 m) que baja y vuelve a subir al menos 2 m, con más del 6 % de media, se salva en línea recta, como un puente:
       así lo ven igual la bici, el asfalto dibujado y los coches. Los valles de verdad son más largos y suaves y no se tocan */
    { let n = 0; const ej = []; for (const a of RED.aristas) { const P = a.p; if (P.length < 3) continue; const S = [0]; for (let k = 1; k < P.length; k++) S.push(S[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
        for (let k = 1; k < P.length - 1; k++) { let i = k, j = k; for (let q = k - 1; q >= 0 && S[k] - S[q] <= 75; q--) if (P[q][2] > P[i][2]) i = q; for (let q = k + 1; q < P.length && S[q] - S[k] <= 75; q++) if (P[q][2] > P[j][2]) j = q;
          if (i === k || j === k) continue; const z = P[k][2], hI = P[i][2] - z, hD = P[j][2] - z; if (hI < 2 || hD < 2) continue; if (hI / (S[k] - S[i] || 1) < 0.06 && hD / (S[j] - S[k] || 1) < 0.06) continue;
          let esMin = true; for (let q = i; q <= j; q++) if (P[q][2] < z - 1e-6) { esMin = false; break; } if (!esMin) continue;
          for (let q = i + 1; q < j; q++) { const f = (S[q] - S[i]) / (S[j] - S[i]), zc = P[i][2] + (P[j][2] - P[i][2]) * f; if (P[q][2] < zc) P[q][2] = zc; }
          n++; if (ej.length < 80) ej.push([Math.round(P[k][0]), Math.round(P[k][1]), +Math.min(hI, hD).toFixed(1)]); k = j; } }
      C.hoyosAplanados = n; C.hoyosLista = ej; }
    A = RED.aristas.map((a, i) => { const D = [0]; for (let k = 1; k < a.p.length; k++) D.push(D[k - 1] + Math.hypot(a.p[k][0] - a.p[k - 1][0], a.p[k][1] - a.p[k - 1][1])); return { i, P: a.p, D, L: D[D.length - 1] }; });
    for (const e of A) { const P = e.P; for (let i = 0; i < P.length - 1; i++) { const s = [P[i][0], P[i][1], P[i][2], P[i + 1][0], P[i + 1][1], P[i + 1][2], ANCHO[P[i][3]] || 3, P[i][3]];
      const x0 = Math.floor((Math.min(s[0], s[3]) - MARG) / PZ), x1 = Math.floor((Math.max(s[0], s[3]) + MARG) / PZ), y0 = Math.floor((Math.min(s[1], s[4]) - MARG) / PZ), y1 = Math.floor((Math.max(s[1], s[4]) + MARG) / PZ);
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) { const k = gx + '_' + gy; if (!SEGS.has(k)) SEGS.set(k, []); SEGS.get(k).push(s); } } }
    for (const a of RED.aristas) for (const [k, i] of [[a.a, 0], [a.b, a.p.length - 1]]) { const p = a.p[i], w = ANCHO[p[3]] || 3, o = NUDOS.get(String(k)); const gk = GRUPO[p[3]] || 'asf'; if (!o) NUDOS.set(String(k), { x: p[0], y: p[1], z: p[2], w, wmin: w, n: 1, gs: new Set([gk]) }); else { o.n++; if (w > o.w) o.w = w; if (w < o.wmin) o.wmin = w; o.gs.add(gk); } }   /* R30: se guarda el firme de cada calle que llega al cruce */
    PLAN_MEDIO = new Set(M.medio.map(c => c[0] + '_' + c[1])); PLAN_CERCA = new Set(M.cerca.map(c => c[0] + '_' + c[1])); PLAN_LEJOS = new Set(M.lejos);
    await cargarPueblos();   /* R65: antes de dibujar ningún trozo, para que el terreno de 5 m ya baje donde el pueblo rebaja */
    G = new THREE.Group(); G.name = 'mundoC5'; C.G = G; C.listo = true;  })(); return C.prom; };
  C.red = () => RED; C.meta = () => M;   /* simulador nuevo: la red ya corregida (la misma con la que se dibuja la carretera), para rodar sobre ella */
  // ---- puntos de la carretera C5 (para que la ruta vaya exactamente por ella) ----
  C.ll = (X, Y) => [M.origen[0] + Y / M.ky, M.origen[1] + X / M.kx];
  C.xy = (la, lo) => [(lo - M.origen[1]) * M.kx, (la - M.origen[0]) * M.ky];   /* R14 */
  /* R15 · la altura del suelo QUE SE VE (rejilla de 5 m con la carretera y el agua encajadas, los mismos triángulos que la malla de cerca),
     para apoyar gente, bancos, farolas y carteles. Se prepara al montar la ruta: las rejillas de 1 km a menos de 300 m de ella */
  const SUE = new Map();
  C.prepararSuelo = async pts => { const ks = new Set(); for (const [x, y] of pts) for (const dx of [-300, 0, 300]) for (const dy of [-300, 0, 300]) ks.add(Math.floor((x + dx) / 1000) + '_' + Math.floor((y + dy) / 1000));
    for (let i = 0; i < pts.length; i += 150) { try { await aguaZona(pts[i][0], pts[i][1]); } catch (e) {} }
    for (const k of ks) if (!SUE.has(k) && PLAN_CERCA.has(k)) { const g = await rejilla('c' + k); SUE.set(k, g ? { z: g.z, p: new Map() } : null); } };
  let TRS = null; C.aC5s = (x, z) => { if (!TRS || TRS.f !== v3.aXZ) { const o = v3.aXZ(M.origen[0], M.origen[1]), ex = v3.aXZ(M.origen[0], M.origen[1] + 1 / M.kx), ny = v3.aXZ(M.origen[0] + 1 / M.ky, M.origen[1]); TRS = { f: v3.aXZ, ox: o.x, oz: o.z, sx: ex.x - o.x, sz: -(ny.z - o.z) }; }
    return [(x - TRS.ox) / TRS.sx, -(z - TRS.oz) / TRS.sz]; };   /* como C.aC5, pero sin esperar a que el mundo esté colocado en la escena */
  C.sueloC5 = (x, y) => { const ix = Math.floor(x / 1000), iy = Math.floor(y / 1000), s = SUE.get(ix + '_' + iy); if (!s) return null;
    const fx = (x - ix * 1000) / 5, fy = (y - iy * 1000) / 5, i = Math.min(199, Math.floor(fx)), j = Math.min(199, Math.floor(fy)), u = fx - i, v = fy - j;
    const H = (a, b) => { const kk = b * 201 + a; let h = s.p.get(kk); if (h === undefined) { h = plegar(ix * 1000 + a * 5, iy * 1000 + b * 5, s.z[kk]); s.p.set(kk, h); } return h; };
    const ha = H(i, j), hb = H(i + 1, j), hc = H(i, j + 1), hd = H(i + 1, j + 1);
    return u + v <= 1 ? ha + u * (hb - ha) + v * (hc - ha) : hd + (1 - u) * (hc - hd) + (1 - v) * (hb - hd); };
  C.tramo = (ti, f0, f1) => { const e = A && A[ti]; if (!e) return null; const d0 = f0 * e.L, d1 = f1 * e.L, out = [], sg = d1 >= d0 ? 1 : -1;
    const idx = []; for (let k = 0; k < e.D.length; k++) { const d = e.D[k]; if ((sg > 0 && d > d0 + 0.5 && d < d1 - 0.5) || (sg < 0 && d < d0 - 0.5 && d > d1 + 0.5)) idx.push(k); } if (sg < 0) idx.reverse();
    for (const k of idx) { const p = e.P[k], [la, lo] = C.ll(p[0], p[1]); out.push([+la.toFixed(7), +lo.toFixed(7), +p[2].toFixed(2), p[3]]); } return out; };   /* R12: 4.º dato = firme */
  /* encaja un punto en la carretera C5 más cercana (≤ 15 m): para que las rutas del catálogo vayan por el mundo C5 */
  C.ajustar = (la, lo, lim) => { if (!M) return null; const X = (lo - M.origen[1]) * M.kx, Y = (la - M.origen[0]) * M.ky, k = Math.floor(X / PZ) + '_' + Math.floor(Y / PZ);
    const L = hashPieza(k).get(Math.floor(X / HC) * 100003 + Math.floor(Y / HC)); if (!L) return null; let best = null, bd = lim || 15;
    for (const s of L) { const dx = s[3] - s[0], dy = s[4] - s[1], l2 = dx * dx + dy * dy || 1; let t = ((X - s[0]) * dx + (Y - s[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = s[0] + dx * t, py = s[1] + dy * t, d = Math.hypot(X - px, Y - py); if (d < bd) { bd = d; best = [px, py, s[2] + (s[5] - s[2]) * t]; } }
    if (!best) return null; const [a, b] = C.ll(best[0], best[1]); return { lat: a, lon: b, ele: best[2], d: bd }; };
  C.alturaEn = (la, lo) => { if (!M) return null; const X = (lo - M.origen[1]) * M.kx, Y = (la - M.origen[0]) * M.ky, c = carreteraCerca(X, Y); return c && c.d < 2.5 ? c.z : null; };
  // ---- agua (R11): láminas con su nivel IGN y cauces con ancho y fondo; por piezas de 20 km ----
  const AG = { indice: null, piezas: new Map(), lam: new Map(), porPieza: new Map(), dibujadas: new Map(), mat: null, matR: null };
  async function aguaIndice() { if (AG.indice) return AG.indice; try { AG.indice = new Set(await (await fetch(RAIZ + 'agua-motor/indice.json')).json()); } catch (e) { C.sinRed = Date.now(); return new Set(); } return AG.indice; }
  /* R13 (Carlos: «los ríos igual necesitan el mismo suavizado»): el cauce sale del relieve en una rejilla de 15 m y va a escalones.
     Media de 5 puntos (unos 60 m) y dos pasadas de recorte de esquinas: curva continua, mismos extremos; el fondo sigue bajando */
  function suaveCauce(P) { if (!P || P.length < 4) return P; const n = P.length;
    let Q = P.map((p, i) => { const r = Math.min(2, i, n - 1 - i); let x = 0, y = 0, z = 0, m = 0; for (let k = i - r; k <= i + r; k++) { x += P[k][0]; y += P[k][1]; z += P[k][2]; m++; } return [x / m, y / m, z / m]; });
    for (let pas = 0; pas < 2; pas++) { const R = [Q[0]]; for (let i = 0; i < Q.length - 1; i++) { const a = Q[i], b = Q[i + 1];
        R.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25, a[2] * 0.75 + b[2] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75, a[2] * 0.25 + b[2] * 0.75]); }
      R.push(Q[Q.length - 1]); Q = R; }
    return Q; }
  /* R45 (Carlos, Puente del Rey: el agua y la orilla en escalones): la silueta de las láminas viene en cuadros de ~15 m; se redondea cortando esquinas (dos pasadas) */
  function suavePol(P) { if (!P || P.length < 4) return P; let Q = P; for (let pas = 0; pas < 3; pas++) { const R = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; R.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } Q = R; } return Q; }
  function aguaPieza(k) { if (AG.piezas.has(k)) return AG.piezas.get(k); const pr = (async () => { const ind = await aguaIndice(); if (!ind.has(k)) { (AG.listas = AG.listas || new Set()).add(k); return null; }
      try { const d = await (await fetch(RAIZ + 'agua-motor/' + k + '.json?v=' + VERP)).json();
        for (const l of d.laminas) if (!AG.lam.has(l.id)) { l.p = suavePol(l.p); if (l.h) l.h = l.h.map(suavePol); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of l.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } l.bb = [x0, y0, x1, y1]; AG.lam.set(l.id, l); }
        for (const c of d.cauces) if (!AG.lam.has(c.id)) { c.p = suaveCauce(c.p); AG.lam.set(c.id, c); }   /* R13: sin los escalones de la rejilla de 15 m */
        (AG.listas = AG.listas || new Set()).add(k); return d; } catch (e) { (AG.listas = AG.listas || new Set()).add(k); return null; } })(); AG.piezas.set(k, pr); return pr; }
  async function aguaZona(x, y) { const L = 20000, a = Math.floor(x / L), b = Math.floor(y / L), esp = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) esp.push(aguaPieza((a + dx) + '_' + (b + dy))); await Promise.all(esp); }
  // índice por pieza de 4 km: láminas que la tocan y tramos de cauce en celdas de 25 m
  function aguaDe(k) { if (AG.porPieza.has(k)) return AG.porPieza.get(k); const [ix, iy] = k.split('_').map(Number), x0 = ix * PZ - 60, y0 = iy * PZ - 60, x1 = (ix + 1) * PZ + 60, y1 = (iy + 1) * PZ + 60;
    const lam = [], celdas = new Map(), CC = 25;
    for (const o of AG.lam.values()) { if (o.bb) { if (o.bb[2] < x0 || o.bb[0] > x1 || o.bb[3] < y0 || o.bb[1] > y1) continue; lam.push(o); continue; }
      const P = o.p; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (Math.max(a[0], b[0]) < x0 || Math.min(a[0], b[0]) > x1 || Math.max(a[1], b[1]) < y0 || Math.min(a[1], b[1]) > y1) continue;
        const sg = [a[0], a[1], a[2], b[0], b[1], b[2], o.w], m = Math.max(o.w + 0.5, 3.6) + 9;
        for (let gx = Math.floor((Math.min(a[0], b[0]) - m) / CC); gx <= Math.floor((Math.max(a[0], b[0]) + m) / CC); gx++) for (let gy = Math.floor((Math.min(a[1], b[1]) - m) / CC); gy <= Math.floor((Math.max(a[1], b[1]) + m) / CC); gy++) { const kk = gx * 100003 + gy; let Lc = celdas.get(kk); if (!Lc) celdas.set(kk, Lc = []); Lc.push(sg); } } }
    const o = { lam, celdas }; AG.porPieza.set(k, o); return o; }
  function dentroPol(x, y, P) { let d = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  /* R45: cada lámina se pasa UNA vez a una cuadrícula de 5 m (agua sí/no); luego, mirar un punto es inmediato aunque la silueta suavizada tenga miles de vértices */
  function mascara(l) { if (l.mk) return l.mk; const c = 5, x0 = l.bb[0], y0 = l.bb[1], nx = Math.max(1, Math.ceil((l.bb[2] - x0) / c) + 1), ny = Math.max(1, Math.ceil((l.bb[3] - y0) / c) + 1), m = new Uint8Array(nx * ny);
    const pinta = (P, v) => { for (let j = 0; j < ny; j++) { const y = y0 + j * c, xs = []; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[i], b = P[k]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1])); }
        xs.sort((p, q) => p - q); for (let t = 0; t + 1 < xs.length; t += 2) { const i0 = Math.max(0, Math.ceil((xs[t] - x0) / c)), i1 = Math.min(nx - 1, Math.floor((xs[t + 1] - x0) / c)); for (let i = i0; i <= i1; i++) m[j * nx + i] = v; } } };
    pinta(l.p, 1); for (const h of (l.h || [])) pinta(h, 0); return (l.mk = { x0, y0, nx, ny, c, m }); }
  /* R46 (Carlos: plancha gris junto a Príncipe Pío; cañón en escalones en el Puente del Rey): el Manzanares viene como UNA lámina de 8 km a 574 m, pero el río baja de 579 a 571.
     Si por dentro de una lámina pasa un cauce que va más alto que ella (es un río, no un embalse), el agua y el vaso siguen la altura del cauce más cercano */
  function rioDe(l) { if (l.rio !== undefined) return l.rio; if (l.t === 'reservoir' && (l.ha || 0) > 5) return (l.rio = null);   /* 6-dic (Carlos: «la lámina de Puentes Viejas… que se pegue al muro de la presa y no quede ese salto»; «parece una marisma con un río»): un embalse es agua plana a su cota, no sigue el perfil del río que tiene debajo */ let pts = []; const m = 60;
    for (const c of AG.lam.values()) { if (c.bb || !c.p) continue; for (const p of c.p) if (p[0] > l.bb[0] - m && p[0] < l.bb[2] + m && p[1] > l.bb[1] - m && p[1] < l.bb[3] + m && enLaminaPol(p[0], p[1], l)) pts.push(p); }
    let zmax = -Infinity; for (const p of pts) if (p[2] > zmax) zmax = p[2];   /* R55: sin Math.max(...lista): con muchos puntos de cauce el navegador daba error y el trozo de mundo no cargaba */
    if (!pts.length || zmax < l.z + 2) return (l.rio = null);
    const cel = new Map(), CC = 60; for (const p of pts) { const k = Math.floor(p[0] / CC) * 100003 + Math.floor(p[1] / CC); let L = cel.get(k); if (!L) cel.set(k, L = []); L.push(p); }
    return (l.rio = { cel, CC }); }
  function nivelLamina(l, x, y) { const r = rioDe(l); if (!r) return l.z; const i0 = Math.floor(x / r.CC), j0 = Math.floor(y / r.CC);
    for (const R of [1, 3]) { let best = null, bd = 1e18; for (let i = i0 - R; i <= i0 + R; i++) for (let j = j0 - R; j <= j0 + R; j++) { const L = r.cel.get(i * 100003 + j); if (L) for (const p of L) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; best = p; } } } if (best) return best[2]; }
    return l.z; }
  function enLaminaPol(x, y, l) { return x >= l.bb[0] && x <= l.bb[2] && y >= l.bb[1] && y <= l.bb[3] && mascara(l).m[Math.round((y - l.bb[1]) / 5) * mascara(l).nx + Math.round((x - l.bb[0]) / 5)] === 1; }
  function enLamina(x, y, l) { if (x < l.bb[0] || x > l.bb[2] || y < l.bb[1] || y > l.bb[3]) return false; const k = mascara(l), i = Math.round((x - k.x0) / k.c), j = Math.round((y - k.y0) / k.c); return i >= 0 && j >= 0 && i < k.nx && j < k.ny && k.m[j * k.nx + i] === 1; }
  // el terreno bajo el agua: dentro de una lámina, 0,8 m bajo su nivel; en un cauce, 0,4 m bajo su fondo (con talud de 8 m)
  function plegarAgua(x, y, h) { const W = aguaDe(Math.floor(x / PZ) + '_' + Math.floor(y / PZ));
    for (const l of W.lam) if (enLamina(x, y, l)) { h = Math.min(h, nivelLamina(l, x, y) - 0.8); break; }
    const Lc = W.celdas.get(Math.floor(x / 25) * 100003 + Math.floor(y / 25)); if (!Lc) return h;
    for (const s2 of Lc) { const dx = s2[3] - s2[0], dy = s2[4] - s2[1], l2 = dx * dx + dy * dy || 1; let t = ((x - s2[0]) * dx + (y - s2[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - s2[0] - dx * t, y - s2[1] - dy * t), zc = s2[2] + (s2[5] - s2[2]) * t, w = s2[6];
      const nuc = Math.max(w + 0.5, 3.6);   /* MOTOR (Carlos: ríos a trozos): el fondo plano llega al menos a 3,6 m (la diagonal de media celda de 5 m): siempre hay un punto de la malla rebajado bajo el agua */
      if (d <= nuc) h = Math.min(h, zc - 0.4); else if (d < nuc + 7.5) { let u = (d - nuc) / 7.5; u = u * u * (3 - 2 * u); h = Math.min(h, (zc - 0.4) * (1 - u) + h * u); } }
    return h; }
  function matAgua() { if (!AG.mat) { AG.mat = new THREE.MeshLambertMaterial({ color: new THREE.Color(0x3b6e8c).multiplyScalar(C.luz * 1.15), toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); } return AG.mat; }
  // dibujo del agua de una pieza de 4 km: las láminas una sola vez (aunque toquen varias piezas) y las cintas de los cauces que caen dentro
  function hacerAgua(k, grupo) { const [ix, iy] = k.split('_').map(Number), x0 = ix * PZ, y0 = iy * PZ, W = aguaDe(k), dentro = (x, y) => x >= x0 - 6 && x < x0 + PZ + 6 && y >= y0 - 6 && y < y0 + PZ + 6;
    for (const l of W.lam) { if (AG.dibujadas.has(l.id)) { AG.dibujadas.get(l.id).n++; continue; }
      const sh = new THREE.Shape(l.p.map(([x, y]) => new THREE.Vector2(x, y))); for (const hh of (l.h || [])) sh.holes.push(new THREE.Path(hh.map(([x, y]) => new THREE.Vector2(x, y))));
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); if (rioDe(l)) { const P = g.attributes.position; for (let q = 0; q < P.count; q++) P.setY(q, nivelLamina(l, P.getX(q), -P.getZ(q)) - l.z); P.needsUpdate = true; g.computeVertexNormals(); } const m = new THREE.Mesh(g, matAgua()); m.position.y = l.z; m.userData.lam = l.id; G.add(m); AG.dibujadas.set(l.id, { m, n: 1 }); }
    const pos = [], idx = [];
    for (const o of AG.lam.values()) { if (o.bb) continue; const P = o.p; let tira = []; const cerrar = () => { if (tira.length > 1) { const base = pos.length / 3; tira.forEach(([p, nx, ny], i) => { pos.push(p[0] + nx, p[2] - 0.15, -(p[1] + ny), p[0] - nx, p[2] - 0.15, -(p[1] - ny)); if (i < tira.length - 1) { const q = base + i * 2; idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); } tira = []; };
      for (let i = 0; i < P.length; i++) { const p = P[i], pa = P[Math.max(0, i - 1)], pb = P[Math.min(P.length - 1, i + 1)]; if (!dentro(p[0], p[1]) && !dentro(pa[0], pa[1]) && !dentro(pb[0], pb[1])) { cerrar(); continue; }   /* MOTOR (Carlos: ríos a trozos): también el punto de fuera junto al borde, para que la cinta cruce el borde de la pieza sin hueco */ const q = P[Math.min(P.length - 1, i + 1)], a = P[Math.max(0, i - 1)]; const dx = q[0] - a[0], dy = q[1] - a[1], l = Math.hypot(dx, dy) || 1; tira.push([p, -dy / l * o.w, dx / l * o.w]); }
      cerrar(); }
    if (idx.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, matAgua()); grupo.add(m); }
    grupo.userData.lams = W.lam.map(l => l.id); }
  function soltarAgua(grupo) { for (const id of ((grupo && grupo.userData.lams) || [])) { const o = AG.dibujadas.get(id); if (!o) continue; if (--o.n <= 0) { G.remove(o.m); o.m.geometry.dispose(); AG.dibujadas.delete(id); } } }
  C.agua = AG;
  // ---- rejillas ----
  function paquete(nom) { if (!PAQ.has(nom)) { PAQ.set(nom, fetch(RAIZ + 'paq/' + nom).then(r => { if (!r.ok) throw new Error('http ' + r.status); C.sinRed = 0; return r.arrayBuffer(); }).catch(() => { C.sinRed = Date.now(); PAQ.delete(nom); return null; }));   /* R60: un trozo que no llega (.bat cerrado) no se queda apuntado como fallo: se vuelve a pedir */ if (PAQ.size > 16) PAQ.delete(PAQ.keys().next().value); } return PAQ.get(nom); }
  function quitarTerrazas(h) { const N = 201, B = 2; let z = h;
    for (let pase = 0; pase < 2; pase++) { const o = z.slice();
      for (let j = B; j < N - B; j++) for (let i = B; i < N - B; i++) { const q = j * N + i; let s2 = 0; for (let dj = -B; dj <= B; dj++) for (let di = -B; di <= B; di++) s2 += z[q + dj * N + di];
        const e = Math.min(i, j, N - 1 - i, N - 1 - j), w = Math.min(1, (e - B) / 4); o[q] = z[q] + (s2 / 25 - z[q]) * w; } z = o; }
    h.set(z); }
  async function rejilla(clave) { const d = DONDE.get(clave); if (!d) return null; const buf = await paquete(d[0]); if (!buf) return null;
    const bmp = await createImageBitmap(new Blob([buf.slice(d[1], d[1] + d[2])], { type: 'image/png' })), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data, h = new Float32Array(c.width * c.height);
    for (let i = 0; i < h.length; i++) h[i] = (px[i * 4] * 65536 + px[i * 4 + 1] * 256 + px[i * 4 + 2]) / 256 - 32768;
    if (clave[0] === 'c' && c.width === 201) quitarTerrazas(h);   /* MOTOR (4-dic noche, Carlos: ondas en la sierra nevada): el IGN viene redondeado al metro; dos pasadas de media 5×5, el borde de la pieza intacto para que case con la vecina */
    if (clave[0] === 'c' && c.width === 201) alisarCiudad(clave.slice(1), h);   /* R24 (Carlos: «en Madrid… alisar el terreno»): el relieve trae escalones de ~20 m que en la ciudad, sobre pavimento, se ven como ondas */
    return { w: c.width, h: c.height, z: h }; }
  function alisarCiudad(k, h) { const [ix, iy] = k.split('_').map(Number), N = 201, B = 3; if (!isFinite(ix) || !isFinite(iy)) return;
    const den = new Uint8Array(N * N); let hay = 0; for (let j = B; j < N - B; j++) for (let i = B; i < N - B; i++) if (enCiudad(ix * 1000 + i * 5, iy * 1000 + j * 5)) { den[j * N + i] = 1; hay++; }
    if (!hay) return; let z = h;
    for (let pase = 0; pase < 3; pase++) { const o = z.slice(); for (let j = B; j < N - B; j++) for (let i = B; i < N - B; i++) { const q = j * N + i; if (!den[q]) continue; let s2 = 0, n2 = 0; for (let dj = -B; dj <= B; dj++) for (let di = -B; di <= B; di++) { s2 += z[q + dj * N + di]; n2++; } o[q] = s2 / n2; } z = o; }
    h.set(z); }
  /* 14-dic (Carlos, rodando Vicálvaro: «pavimento sobre asfalto», «el pavimento va tapando la calle al mismo tiempo que avanzo», «una placa que cubre el edificio por la mitad»):
     el suelo de cada pueblo (rejilla de 1 m con su altura y su pavimento) se hizo con la red vieja y no sabe de las calles nuevas. Al cargar cada trozo:
     bajo cualquier calzada se quita el pavimento y el suelo baja a 10 cm por debajo; en 2,5 m a cada lado el suelo no puede quedar más alto que un bordillo
     (12 cm) más una cuesta suave. Solo baja, nunca sube: donde ya estaba bien no cambia nada. Puentes y túneles no cuentan */
  function despejarCalzadas(P) { try { if (!SEGS.size || !P || !P.h || !P.tp) return; const x0 = P.x0, y0 = P.y0, nx = P.nx, ny = P.ny, zb = P.zbase, vistos = new Set(); let nC = 0, nB = 0;
      for (let gx = Math.floor((x0 - MARG) / PZ); gx <= Math.floor((x0 + nx + MARG) / PZ); gx++) for (let gy = Math.floor((y0 - MARG) / PZ); gy <= Math.floor((y0 + ny + MARG) / PZ); gy++) for (const s of (SEGS.get(gx + '_' + gy) || [])) {
        if (vistos.has(s)) continue; vistos.add(s); if (s[7] === 5 || s[7] === 3) continue; const w = s[6], R = w + 2.8;
        const i0 = Math.max(0, Math.floor(Math.min(s[0], s[3]) - R - x0)), i1 = Math.min(nx - 1, Math.ceil(Math.max(s[0], s[3]) + R - x0)), j0 = Math.max(0, Math.floor(Math.min(s[1], s[4]) - R - y0)), j1 = Math.min(ny - 1, Math.ceil(Math.max(s[1], s[4]) + R - y0)); if (i0 > i1 || j0 > j1) continue;
        const dx = s[3] - s[0], dy = s[4] - s[1], l2 = dx * dx + dy * dy || 1;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (P.h[k] < 0) continue; const x = x0 + i, y = y0 + j; let t = ((x - s[0]) * dx + (y - s[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const d = Math.hypot(x - s[0] - dx * t, y - s[1] - dy * t); if (d > R) continue; const z = s[2] + (s[5] - s[2]) * t, dentro = d <= w + 0.3, tope = dentro ? z - 0.10 : z + 0.12 + (d - w - 0.3) * 0.6;
          if (d <= w - 0.1) { P.h[k] = -1; P.tp[k] = 0; nC++; continue; }   /* bajo la calzada, sin suelo de pueblo: el suelo del pueblo se dibuja adelantado hacia la cámara y, aunque esté más bajo, a cierta distancia tapaba la calzada */
          if (zb + P.h[k] / 20 > tope) { P.h[k] = Math.max(0, Math.round((tope - zb) * 20)); nB++; } if (dentro && P.tp[k]) { P.tp[k] = 0; nC++; } if (dentro) (P.junto || (P.junto = new Uint8Array(nx * ny)))[k] = 1; } }
      P.calzadasDespejadas = [nC, nB]; } catch (e) { C.errorDespejar = String(e).slice(0, 200); } }
  function hashPieza(k) { if (HLOC.has(k)) return HLOC.get(k); const H = new Map(); for (const s of (SEGS.get(k) || [])) {
      const x0 = Math.floor((Math.min(s[0], s[3]) - MARG) / HC), x1 = Math.floor((Math.max(s[0], s[3]) + MARG) / HC), y0 = Math.floor((Math.min(s[1], s[4]) - MARG) / HC), y1 = Math.floor((Math.max(s[1], s[4]) + MARG) / HC);
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) { const kk = gx * 100003 + gy; let L = H.get(kk); if (!L) H.set(kk, L = []); L.push(s); } }
    HLOC.set(k, H); return H; }
    /* 11-dic (Carlos: «atravieso la fuente del Ángel Caído»): el camino de la red cortaba la glorieta a 6 m del centro. Los puntos que caen dentro del radio pasan al anillo
     (misma dirección, a R m del centro) y se añaden puntos en el arco para que la curva sea redonda. Solo cambia la geometría; los cruces de los extremos no se mueven */
  function rodearMonumentos(aristas, lista) { const out = [];
    for (const [la, lo, R, nom] of lista) { const cx = (lo - M.origen[1]) * M.kx, cy = (la - M.origen[0]) * M.ky; let n = 0;
      for (const a of aristas) { const P = a.p; if (!P.some(p => Math.hypot(p[0] - cx, p[1] - cy) < R)) continue; const Q = [];
        for (let k = 0; k < P.length; k++) { const p = P[k], d = Math.hypot(p[0] - cx, p[1] - cy), extremo = k === 0 || k === P.length - 1;
          const q = (d < R && !extremo) ? [cx + (p[0] - cx) / (d || 1) * R, cy + (p[1] - cy) / (d || 1) * R, p[2], p[3]] : p.slice();
          if (Q.length && (d < R || Math.hypot(Q[Q.length - 1][0] - cx, Q[Q.length - 1][1] - cy) < R + 0.01)) { const u = Q[Q.length - 1], a0 = Math.atan2(u[1] - cy, u[0] - cx), a1 = Math.atan2(q[1] - cy, q[0] - cx);
            let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const ru = Math.hypot(u[0] - cx, u[1] - cy), rq = Math.hypot(q[0] - cx, q[1] - cy), m = Math.floor(Math.abs(da) / 0.2);
            if (ru < R + 0.5 && rq < R + 0.5) for (let j = 1; j <= m; j++) { const t = j / (m + 1), an = a0 + da * t, r = ru + (rq - ru) * t; Q.push([cx + Math.cos(an) * r, cy + Math.sin(an) * r, u[2] + (q[2] - u[2]) * t, u[3]]); } }
          Q.push(q); }
        a.p = Q; n++; }
      out.push([nom, n]); }
    return out; }
function carreteraCerca(x, y, sinPuente) { const k = Math.floor(x / PZ) + '_' + Math.floor(y / PZ); const L = hashPieza(k).get(Math.floor(x / HC) * 100003 + Math.floor(y / HC)); if (!L) return null; let best = null, bd = 1e9;
    for (const s of L) { if (sinPuente && (s[7] === 3 || s[7] === 5)) continue; const dx = s[3] - s[0], dy = s[4] - s[1], l2 = dx * dx + dy * dy || 1; let t = ((x - s[0]) * dx + (y - s[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(x - s[0] - dx * t, y - s[1] - dy * t); if (d < bd) { const ll = Math.sqrt(l2); bd = d; best = { d, z: s[2] + (s[5] - s[2]) * t, w: s[6], sup: s[7], px: s[0] + dx * t, py: s[1] + dy * t, tx: dx / ll, ty: dy / ll }; } } return best; }
  C.carreteraCerca = carreteraCerca; C.red = () => RED;   // 5-dic: para el paso a nivel (ancho y altura de la calzada)
  /* R20j (Carlos: «las escaleras cuando la casa queda elevada quedan fatal, ¿se puede hacer en el terreno una explanada en el punto más bajo para que la casa encaje sin escaleras?»):
     explanadas bajo las casas. Cada una: rectángulo (centro, eje, medias medidas) a una altura; dentro, el suelo a esa altura; alrededor, talud de 45° que sólo REBAJA (no rellena) en 6 m. Nunca bajo la carretera */
  const PADS = new Map(), PADC = 40, TAL_P = 4; let nPads = 0;
  function padAltura(x, y, h) { if (!nPads) return h; const L = PADS.get(Math.floor(x / PADC) * 100003 + Math.floor(y / PADC)); if (!L) return h;
    /* R21k (Carlos: «o hacemos rebajes mayores o cambiamos de criterio y lo que hay que hacer es rellenar el terreno desde el punto más alto»): la explanada está a la altura de la casa;
       alrededor, terraplén que RELLENA lo que queda más bajo y talud que rebaja lo que queda más alto, los dos con pendiente 0,6 en 8 m */
    /* R21t (Carlos: «plataformas paralelas a la carretera: primera fila a la altura de la carretera; en ladera, segunda fila en otra plataforma; entre ellas muro de piedra»):
       las plataformas «bancal» dejan el suelo PLANO a su altura; si un punto cae en varias, manda la casa más cercana; fuera de ellas el terreno no se toca (el escalón lo tapa el muro) */
    { let bq = null, bd = 1e9; for (const p of L) { if (!p.bancal) continue; const dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux; if (Math.abs(a) > p.ha || Math.abs(b) > p.hb) continue;
        const dc = Math.hypot(Math.max(0, Math.abs(a) - p.ha0), Math.max(0, Math.abs(b) - p.hb0)); if (dc < bd) { bd = dc; bq = p; } }
      const cR = carreteraCerca(x, y), junto = !!(cR && cR.d < cR.w + 6);   /* R21u (Carlos: plataforma tapando la calzada): la malla va cada 5 m; un punto subido junto a la calzada tiende un triángulo por ENCIMA del asfalto. A menos de 6 m de una calzada la plataforma sólo puede BAJAR el terreno */
      if (bq && bq.hueco) return Math.min(h, bq.h);   /* R23: hueco bajo el puente: aquí sí se baja el suelo bajo la calzada (la calzada es su propia malla y queda como tablero) */
      if (bq) { if (cR && cR.d < cR.w + 0.3) return h; if (C.protegerRuta && TRS) { const sx = TRS.ox + x * TRS.sx, sz = TRS.oz - y * TRS.sz; if (C.protegerRuta(sx, sz)) return h; } return Math.min(h, bq.h); }   /* R21u (Carlos: «en la plaza no puede haber una elevación»): la plataforma sólo REBAJA, nunca rellena; por el lado bajo asoma el zócalo de la casa */
      /* R21t-b: escalón pequeño (menos de 1,2 m): rampa suave de tierra en 6 m alrededor, sin muro; si es mayor, el terreno no se toca y lo cierra el muro de piedra */
      let rq = null, rd = 1e9; for (const p of L) { if (!p.bancal) continue; const dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux, d = Math.hypot(Math.max(0, Math.abs(a) - p.ha), Math.max(0, Math.abs(b) - p.hb)); if (d < 6 && d < rd) { rd = d; rq = p; } }
      if (rq && (Math.abs(h - rq.h) < 1.2 || L.some(q => q !== rq && q.bancal && Math.abs(q.h - rq.h) < 2.5 && Math.hypot(q.x - rq.x, q.y - rq.y) < Math.max(rq.ha, rq.hb) + Math.max(q.ha, q.hb) + 8 && Math.abs(h - q.h) < Math.abs(h - rq.h) + 2.5))) {   /* R21t-d: entre casas de la misma manzana, rampa aunque el escalón con el monte sea mayor */ const c = carreteraCerca(x, y); if (!(c && c.d < c.w + 0.3)) { const r = rq.h + (h - rq.h) * rd / 6; return Math.min(h, r); } } }
    let dentro = null, sube = -Infinity, baja = Infinity, corte = Infinity; for (const p of L) { const dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux, ea = Math.max(0, Math.abs(a) - p.ha), eb = Math.max(0, Math.abs(b) - p.hb), d = Math.hypot(ea, eb);
      if (p.corteSolo) { if (d < 3) corte = Math.min(corte, p.h + d * 1.0); continue; }   /* R21s (Carlos: «quitar monte a los lados de la casa para no dejar ventanas tapadas»): sólo se REBAJA lo que queda más alto que la casa, en 3 m alrededor con talud 1:1; nunca se rellena */
      if (d === 0) dentro = dentro == null ? p.h : Math.max(dentro, p.h); else if (d < TAL_P) { sube = Math.max(sube, p.h - d * 0.6); baja = Math.min(baja, p.h + d * 0.6); } }
    if (dentro == null && sube === -Infinity && corte === Infinity) return h; const c = carreteraCerca(x, y); if (c && c.d < c.w + 6) return h;   /* R21q (Carlos: «no puede haber este muro en una calle de pueblo»): junto a las calles (6 m) el terreno no se toca: si no, salían dientes junto al asfalto */
    /* R21n (Carlos: «la carretera se rompe… una losa gris lisa tapa la carretera y al ciclista»): la calzada de TU ruta se respeta siempre, aunque esa carretera del mundo aún no esté cargada */
    if (C.protegerRuta && TRS) { const sx = TRS.ox + x * TRS.sx, sz = TRS.oz - y * TRS.sz; if (C.protegerRuta(sx, sz)) return h; }
    if (dentro == null && sube === -Infinity) return corte < h ? Math.max(h - 3, corte) : h;   /* R21s: rebaje de como mucho 3 m */
    const r = dentro != null ? dentro : Math.min(Math.max(h, sube), Math.max(baja, sube));
    return Math.max(h - 1, Math.min(h + 1, r)); }   /* R21q (pueblo real): el terreno se retoca como mucho 1 m (lo demás lo tapa el zócalo o queda metido en la cuesta) */   /* R21n: como mucho 3,5 m arriba o abajo (los taludes enormes de las naves en cuesta daban triángulos negros) */
  /* R21e (Carlos: «atravesando edificio»): ¿cae este punto de la escena sobre una carretera del mundo C5 (no sólo la de tu ruta)? Los túneles no cuentan */
  C.enCarretera = (x, z, holg) => { if (!C.aC5s || !M) return false; const [X, Y] = C.aC5s(x, z), c = carreteraCerca(X, Y); return !!c && c.sup !== 5 && c.d < c.w + (holg || 0); };
  /* R21t: la calle más cercana a un punto de la escena: cuánto falta hasta su borde (m) y su altura */
  /* R67 (Carlos: «aquí no va tocando el asfalto, va subiendo y bajando»): altura de la CALZADA DIBUJADA bajo un punto de la escena (con puentes; sin túneles): para apoyar la bici en el asfalto que se ve, no en el terreno de 5 m */
  C.calzadaZ = (x, z) => { if (!C.aC5s || !M) return null; const [X, Y] = C.aC5s(x, z), [X1, Y1] = C.aC5s(x + 1, z), lu = Math.hypot(X1 - X, Y1 - Y) || 1, c = carreteraCerca(X, Y); if (!c || c.sup === 5) return null; return { fuera: (c.d - c.w) / lu, z: c.z }; };
  C.calleInfo = (x, z) => { if (!C.aC5s || !M) return null; const [X, Y] = C.aC5s(x, z), [X1, Y1] = C.aC5s(x + 1, z), lu = Math.hypot(X1 - X, Y1 - Y) || 1, c = carreteraCerca(X, Y, true); if (!c || c.sup === 5) return null; return { dist: (c.d - c.w) / lu, z: c.z }; };
  C.allanar = L => { if (!L || !L.length || !C.aC5s) return 0; const tocados = new Map(); (C.padsHechos = C.padsHechos || []).push(...L.slice(0, 400));
    for (const q of L) { const [X, Y] = C.aC5s(q.x, q.z), [X1, Y1] = C.aC5s(q.x + q.ux, q.z + q.uz), lu = Math.hypot(X1 - X, Y1 - Y) || 1, ux = (X1 - X) / lu, uy = (Y1 - Y) / lu;
      const p = { x: X, y: Y, ux, uy, ha: q.ha * lu, hb: q.hb * lu, h: q.h, corteSolo: !!q.corteSolo, bancal: !!q.bancal, hueco: !!q.hueco, via: !!q.via, ha0: (q.ha0 || 0) * lu, hb0: (q.hb0 || 0) * lu }, R = Math.hypot(p.ha, p.hb) + TAL_P + (p.via ? 16 : 0); nPads++;
      for (let gx = Math.floor((X - R) / PADC); gx <= Math.floor((X + R) / PADC); gx++) for (let gy = Math.floor((Y - R) / PADC); gy <= Math.floor((Y + R) / PADC); gy++) { const kk = gx * 100003 + gy; let A = PADS.get(kk); if (!A) PADS.set(kk, A = []); A.push(p); }
      // lo ya dibujado (rejillas de 5 m de cerca) y la altura en memoria
      for (let ix = Math.floor((X - R) / 1000); ix <= Math.floor((X + R) / 1000); ix++) for (let iy = Math.floor((Y - R) / 1000); iy <= Math.floor((Y + R) / 1000); iy++) { const k = ix + '_' + iy, m = CER.get(k), su = SUE.get(k);
        const i0 = Math.max(0, Math.floor((X - R - ix * 1000) / 5)), i1 = Math.min(200, Math.ceil((X + R - ix * 1000) / 5)), j0 = Math.max(0, Math.floor((Y - R - iy * 1000) / 5)), j1 = Math.min(200, Math.ceil((Y + R - iy * 1000) / 5));
        if (su && su.p) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) su.p.delete(j * 201 + i);
        if (m && m.isMesh) { const pa = m.geometry.attributes.position, A = pa.array; let n = 0;
          let BI = m.userData.bordeIdx; if (!BI) { BI = m.userData.bordeIdx = new Map(); const nx = 201, ny = 201, L = []; for (let i = 0; i < nx; i++) L.push(i); for (let j = 1; j < ny; j++) L.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) L.push((ny - 1) * nx + i); for (let j = ny - 2; j > 0; j--) L.push(j * nx); L.forEach((v, k) => BI.set(v, k)); BI.nb = L.length; }
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const v = j * 201 + i, o = v * 3, h0 = A[o + 1], h1 = padAltura(ix * 1000 + i * 5, iy * 1000 + j * 5, h0); if (Math.abs(h1 - h0) > 0.01) { A[o + 1] = h1; n++;
              const k = BI.get(v); if (k !== undefined) { const b0 = (201 * 201 + k) * 3, b1 = (201 * 201 + BI.nb + k) * 3; A[b1 + 1] += h1 - A[b0 + 1]; A[b0 + 1] = h1; } } }   /* R21b (Carlos: «hay una raya ahí»): la faldilla del borde baja con su vértice; si no, asomaba como una raya */
          if (n) tocados.set(m, (tocados.get(m) || 0) + n); } } }
    for (const q of L) { if (!q.via) continue; const [X, Y] = C.aC5s(q.x, q.z), R = 40; for (let ix = Math.floor((X - R) / 1000); ix <= Math.floor((X + R) / 1000); ix++) for (let iy = Math.floor((Y - R) / 1000); iy <= Math.floor((Y + R) / 1000); iy++) {
        const md = MED.get(Math.floor(ix / 4) + '_' + Math.floor(iy / 4)), t = md && md.userData && md.userData.trozos ? md.userData.trozos.get(ix + '_' + iy) : null; if (!t || !t.isMesh) continue; const P = t.geometry.attributes.position, A = P.array; let n = 0;
        for (let v = 0; v < P.count; v++) { const x = A[v * 3], y = -A[v * 3 + 2]; if (Math.abs(x - X) > R || Math.abs(y - Y) > R) continue; const h1 = padGrueso(x, y, A[v * 3 + 1]); if (h1 < A[v * 3 + 1] - 0.01) { A[v * 3 + 1] = h1; n++; } }
        if (n) tocados.set(t, (tocados.get(t) || 0) + n); } }   /* R26: la trinchera de la vía también en las piezas de media distancia ya dibujadas */
    for (const m of tocados.keys()) { m.geometry.attributes.position.needsUpdate = true; m.geometry.computeVertexNormals(); m.geometry.computeBoundingSphere(); }
    let t = 0; for (const n of tocados.values()) t += n; return t; };
  /* R65 · capa PUEBLOS (Carlos, 3-dic: «el problema es cómo meterlos en la ladera», con su guía de explanadas y muros de contención).
     Cada pueblo viene CALCULADO de antemano (terreno/pueblos/<clave>.json + .bin): terreno fino de 1 m en el casco (explanadas y taludes),
     muros de piedra con su pie y su coronación, y las casas con su planta del Catastro, su suelo y su zócalo.
     Comprobado al calcularlo: 0 casas sobre la calzada, 0 flotando, 0 con el terreno tapando la pared, 0 celdas de carretera tocadas.
     El terreno de 5 m de debajo sólo BAJA (para quedar por debajo del fino); la carretera nunca se toca (el fichero no tiene celdas a menos de 1 m de la calzada). */
  /* R69 · capa PUEBLOS en TODO el mapa (Carlos, 3-dic noche: «hacemos el resto de localidades?»): cuadrados de 1 km, los mismos que el terreno cercano.
     Cada cuadrado (terreno/pueblos/p_<pieza>.bin + indice.json) se carga ANTES que su trozo de terreno cercano (para que el de 5 m ya baje donde el pueblo rebaja)
     y se suelta con él al alejarse. Calculado de antemano con las cuatro comprobaciones (sobre la calzada, flotando, tapada, carretera tocada). */
  const PAVLOD = [];
  /* hierbas para los pueblos pequeños: se cargan una vez (recursos/plantas) */
  let HIERBAS = null; function hierbas() { if (HIERBAS) return HIERBAS; HIERBAS = (async () => { try { const d = await (await fetch('recursos/plantas/hierbas.json')).json(), TL = new THREE.TextureLoader(), tex = {};
      for (const [k, f] of [['b', 'hierba.png'], ['a', 'hierba-alta.png']]) { const t = TL.load('recursos/plantas/' + f); t.colorSpace = THREE.SRGBColorSpace; tex[k] = new THREE.MeshLambertMaterial({ map: t, alphaTest: 0.45, side: THREE.DoubleSide }); }
      return d.variantes.map(v => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(v.uv, 2)); g.setIndex(v.i); g.computeVertexNormals(); return { g, m: v.tall ? tex.a : tex.b, alta: !!v.tall }; }); } catch (e) { C.errorMatas = 'hierbas: ' + e; return null; } })(); return HIERBAS; }
  const PUE = new Map(), PUEM = new Map(), PAQP = new Map(); C.pueblos = PUE; let PIDX = null;
  async function cargarPueblos() { if (!(typeof capaOn === 'function' && capaOn('pueblos'))) return;
    try { PIDX = (await (await fetch(RAIZ + 'pueblos/indice.json?v=' + VERP)).json()).cuadros || null; } catch (e) { C.errorPueblos = 'índice: ' + String(e).slice(0, 200); PIDX = null; }
    try { LIDX = (await (await fetch(RAIZ + 'pueblos/indice-ligero.json?v=' + VERP)).json()).cuadros || null; } catch (e) { LIDX = null; } }
  function paquetePueblo(pz) { if (!PAQP.has(pz)) PAQP.set(pz, fetch(RAIZ + 'pueblos/p_' + pz + '.bin?v=' + VERP).then(r => { if (!r.ok) throw new Error('http ' + r.status); C.sinRed = 0; return r.arrayBuffer(); }).catch(e => { PAQP.delete(pz); C.sinRed = Date.now(); throw e; })); return PAQP.get(pz); }
  function asegurarPueblo(ix, iy) { const k = ix + '_' + iy; if (!PIDX || !PIDX[k]) return Promise.resolve(null); if (PUEM.has(k)) return PUEM.get(k);
    const pr = (async () => { try { const [pz, off, len] = PIDX[k], buf = await paquetePueblo(pz);
        const ds = new Blob([new Uint8Array(buf, off, len)]).stream().pipeThrough(new DecompressionStream('gzip')), ab = await new Response(ds).arrayBuffer();
        const jl = new DataView(ab).getUint32(0, true), P = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 4, jl))), N = P.nx * P.ny; let o = 4 + jl;
        P.h = new Int16Array(ab.slice(o, o + N * 2)); o += N * 2;
        { const R = 3, A = new Int16Array(N), B = new Int16Array(N); for (let j = 0; j < P.ny; j++) for (let i = 0; i < P.nx; i++) { let m = 32767; for (let d = -R; d <= R; d++) { const ii = i + d; if (ii < 0 || ii >= P.nx) continue; const v = P.h[j * P.nx + ii]; if (v >= 0 && v < m) m = v; } A[j * P.nx + i] = m; }
          for (let j = 0; j < P.ny; j++) for (let i = 0; i < P.nx; i++) { let m = 32767; for (let d = -R; d <= R; d++) { const jj = j + d; if (jj < 0 || jj >= P.ny) continue; const v = A[jj * P.nx + i]; if (v < m) m = v; } B[j * P.nx + i] = m; } P.hmin = B; } P.t = new Int16Array(ab.slice(o, o + N * 2)); o += N * 2; P.tp = new Uint8Array(ab.slice(o, o + N)); despejarCalzadas(P); try { quitarCasasEnCalzada(P); } catch (e) { C.errorCasasCalzada = String(e).slice(0, 200); }
        /* 14-dic (Carlos, km 0,5 de Vicálvaro: «estos tramos de hierba que son»): en Madrid, el suelo de la pieza de ciudad sin pavimento y que el mapa de usos da por urbano se pavimenta de acera (los parques siguen verdes) */
        try { const cx = P.x0 + P.nx / 2, cy = P.y0 + P.ny / 2; if (enMadrid(cx, cy)) { await usoPieza(Math.floor(cx / 20000) + '_' + Math.floor(cy / 20000)); let nA = 0;
            for (let j = 0; j < P.ny; j++) for (let i = 0; i < P.nx; i++) { const k = j * P.nx + i; if (P.h[k] < 0 || P.tp[k] || (P.junto && P.junto[k])) continue; const cl = claseEn(P.x0 + i, P.y0 + j); if (cl === 1 || cl === 2) { P.tp[k] = 2; nA++; } }
            P.aceraMadrid = nA; } } catch (e) { C.errorAcera = String(e).slice(0, 200); }
        PUE.set(k, P); C.pueblosHechos = [...PUE.keys()]; hacerPueblo(P).catch(e => { C.errorPueblos = 'dibujar ' + k + ': ' + String(e && e.message || e).slice(0, 200); }); return P; }
      catch (e) { C.errorPueblos = 'cargar ' + k + ': ' + String(e && e.message || e).slice(0, 200); PUEM.delete(k); return null; } })();
    PUEM.set(k, pr); return pr; }
  function soltarPueblo(k) { const P = PUE.get(k); if (P && P.grupo) { P.grupo.parent && P.grupo.parent.remove(P.grupo); P.grupo.traverse(o => { if (o.geometry) o.geometry.dispose(); }); } PUE.delete(k); PUEM.delete(k); }
  /* R71 · capa LIGERA (Carlos, 4-dic: «lo del modelo ligero para ver de lejos lo haría» · «en Madrid… lo demás lo rellenamos con cubos sin vestir ligeros y sin detalle»):
     cubos con su planta simplificada y tejado plano, hasta 6 km. Tipo 0 = casa de pueblo (se apaga cuando su cuadrado con detalle está cargado); tipo 1 = relleno de Madrid (siempre). */
  let LIDX = null; const LIG = new Map(), PAQL = new Map(); C.ligero = LIG;
  const EDL = new Map(); C.enEdificioL = (x, y) => { for (const E of EDL.values()) { const i = Math.floor((x - E.x0) / 2), j = Math.floor((y - E.y0) / 2); if (i >= 0 && j >= 0 && i < E.W && j < E.H && E.m[j * E.W + i]) return true; } return false; };
  function paqueteLigero(pz) { if (!PAQL.has(pz)) PAQL.set(pz, fetch(RAIZ + 'pueblos/l_' + pz + '.bin').then(r => { if (!r.ok) throw new Error('http ' + r.status); return r.arrayBuffer(); }).catch(e => { PAQL.delete(pz); throw e; })); return PAQL.get(pz); }
  const TONOL = { caliza: [[0.84, 0.76, 0.62], [0.58, 0.30, 0.20]], granito: [[0.80, 0.78, 0.74], [0.55, 0.29, 0.20]], pizarra: [[0.40, 0.39, 0.39], [0.25, 0.25, 0.27]], campina: [[0.93, 0.91, 0.86], [0.62, 0.32, 0.21]], madrid: [[0.86, 0.83, 0.78], [0.50, 0.44, 0.40]] };
  /* 6-dic (Carlos: «pocas casas alejadas… con ese blanco y ventanas iguales quedan fatal»): las casas de pueblo de lejos, con paredes de varios tonos de la zona y tejado a cuatro aguas de teja */
  const PAREDL = { caliza: [[0.86, 0.78, 0.62], [0.80, 0.70, 0.54], [0.90, 0.86, 0.78], [0.74, 0.58, 0.44]], granito: [[0.72, 0.70, 0.66], [0.80, 0.78, 0.72], [0.90, 0.88, 0.82], [0.62, 0.58, 0.52]],
    pizarra: [[0.46, 0.44, 0.42], [0.58, 0.54, 0.48], [0.70, 0.66, 0.58]], campina: [[0.92, 0.88, 0.80], [0.84, 0.72, 0.54], [0.74, 0.52, 0.38], [0.86, 0.80, 0.66], [0.80, 0.66, 0.50]] };
  const TEJAL = [[0.62, 0.30, 0.20], [0.56, 0.27, 0.19], [0.68, 0.36, 0.24], [0.50, 0.30, 0.24]];
  let MATL = null, MATL2 = null;
  async function cargarLigero(k) { if (!LIDX || !LIDX[k] || LIG.has(k)) return; LIG.set(k, 'cargando');
    try { const [pz, off, len] = LIDX[k], buf = await paqueteLigero(pz); const ds = new Blob([new Uint8Array(buf, off, len)]).stream().pipeThrough(new DecompressionStream('gzip'));
      const J = JSON.parse(await new Response(ds).text()); if (!LIG.has(k)) return; if (!MATL) { /* 6-dic: los cubos llevan ventanas (una por cada 3,5 m y planta de 3 m); el tejado usa el blanco del borde */
        const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#545a62'; g.fillRect(46, 40, 36, 48); g.fillStyle = '#b8b2a6'; g.fillRect(44, 88, 40, 5);
        const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; MATL = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: tx }); }
      const SOLX = 44998, SOLY = 44325;   /* 14-dic (Carlos: bloques blancos «sin vestir» junto a la carretera en Vicálvaro): el relleno de Madrid fuera del centro (más de 2,2 km de Sol) va de ladrillo de bloque de pisos, con su propio material */
      if (!MATL2) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#e2d6cc'; g.fillRect(0, 0, 128, 128);
        g.fillStyle = '#c4b6aa'; for (let y = 0, f = 0; y < 128; y += 5, f++) { g.fillRect(0, y, 128, 1); for (let x = (f % 2) * 6; x < 128; x += 12) g.fillRect(x, y, 1, 5); }   /* hiladas de ladrillo */
        g.fillStyle = '#d8d2c8'; g.fillRect(0, 0, 128, 6);   /* canto del forjado */
        g.fillStyle = '#eeeae2'; g.fillRect(34, 30, 60, 62); g.fillStyle = '#3b4350'; g.fillRect(38, 34, 52, 54); g.fillStyle = '#eeeae2'; g.fillRect(63, 34, 2, 54); g.fillStyle = '#5d6672'; g.fillRect(38, 34, 52, 10);   /* ventana con marco, parteluz y persiana a medio subir */
        g.fillStyle = '#d4cec4'; g.fillRect(30, 92, 68, 4);   /* vierteaguas */
        const tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; MATL2 = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: tx }); }
      const LADR = [[0.86, 0.56, 0.44], [0.78, 0.48, 0.38], [0.90, 0.66, 0.50], [0.84, 0.74, 0.60], [0.72, 0.52, 0.44], [0.92, 0.80, 0.66]];   /* ladrillo rojo, rojo oscuro, anaranjado, amarillo, tostado y claro */
      /* 15-dic (km 1,4: un arbusto plantado dentro de un bloque): las plantas del relleno de Madrid no están en la rejilla de la ciudad; mapa de 2 m para que árboles, matas y animales no caigan dentro */
      try { let a0 = 1e9, b0 = 1e9, a1 = -1e9, b1 = -1e9; for (const c of J.c) { if (c[0] !== 1) continue; for (let i = 3; i + 1 < c.length; i += 2) { const x = J.x0 + c[i] / 10, y = J.y0 + c[i + 1] / 10; if (x < a0) a0 = x; if (x > a1) a1 = x; if (y < b0) b0 = y; if (y > b1) b1 = y; } }
        if (a1 > a0) { const W = Math.ceil((a1 - a0) / 2) + 2, H = Math.ceil((b1 - b0) / 2) + 2, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.fillStyle = '#fff';
          for (const c of J.c) { if (c[0] !== 1) continue; g.beginPath(); for (let i = 3; i + 1 < c.length; i += 2) { const x = (J.x0 + c[i] / 10 - a0) / 2 + 1, y = (J.y0 + c[i + 1] / 10 - b0) / 2 + 1; if (i === 3) g.moveTo(x, y); else g.lineTo(x, y); } g.closePath(); g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke(); }
          const d = g.getImageData(0, 0, W, H).data, M_ = new Uint8Array(W * H); for (let i = 0; i < M_.length; i++) M_[i] = d[i * 4 + 3] > 40 ? 1 : 0; EDL.set(k, { x0: a0 - 2, y0: b0 - 2, W, H, m: M_ });
          try { if (window.ARBOLES_REPLANTAR) ARBOLES_REPLANTAR(a0 - 5, b0 - 5, a1 + 5, b1 + 5); } catch (e) {} } } catch (e) { C.errorEdl = String(e).slice(0, 200); }
      const MZL = (() => { try { return zonasMonumento(); } catch (e) { return []; } })();
      const hacer = (tipo, fuera) => { const pos = [], col = [], uv = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const T = tipo === 1 ? TONOL.madrid : (TONOL[J.estilo] || TONOL.campina);
        for (const c of J.c) { if (c[0] !== tipo) continue; if (tipo === 1) { const nn = (c.length - 3) / 2; let xm = 0, ym = 0; for (let i = 0; i < nn; i++) { xm += c[3 + 2 * i] / 10 / nn; ym += c[4 + 2 * i] / 10 / nn; } if ((Math.hypot(J.x0 + xm - SOLX, J.y0 + ym - SOLY) > 2200) !== !!fuera) continue; } const zb = J.zbase + c[1] / 10, zt = J.zbase + c[2] / 10, n = (c.length - 3) / 2, P = []; for (let i = 0; i < n; i++) P.push([J.x0 + c[3 + 2 * i] / 10, J.y0 + c[4 + 2 * i] / 10]);
          { let cx = 0, cy = 0; for (const q of P) { cx += q[0] / n; cy += q[1] / n; } if (MZL.some(z => Math.hypot(z[0] - cx, z[1] - cy) < z[2])) continue; }   /* 15-dic (Carlos: la Puerta de Alcalá «sale vestida como bloque con ventanas»): ningún edificio del relleno encima de un monumento */
          const f = 0.9 + rnd() * 0.14, casa = tipo === 0 || (!fuera && zt - zb < 9), PL = casa ? (PAREDL[J.estilo] || PAREDL.campina) : null, kp = (fuera ? LADR[Math.floor(rnd() * LADR.length)] : PL ? PL[Math.floor(rnd() * PL.length)] : T[0]).map(v => Math.min(1, v * f)), kt = (casa && J.estilo !== 'pizarra' ? TEJAL[Math.floor(rnd() * TEJAL.length)] : T[1]).map(v => v * (0.9 + rnd() * 0.2)); const tri = (a, b, cc, k, u) => { pos.push(...a, ...b, ...cc); col.push(...k, ...k, ...k); uv.push(...(u || [0.05, 0.05, 0.05, 0.05, 0.05, 0.05])); };
          for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], A = [a[0], zb, -a[1]], B = [b[0], zb, -b[1]], A1 = [a[0], zt, -a[1]], B1 = [b[0], zt, -b[1]]; const uL = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3.5)), vH = Math.max(1, Math.round((zt - zb - 0.6) / 3)); tri(A, B, B1, kp, [0, 0, uL, 0, uL, vH]); tri(A, B1, A1, kp, [0, 0, uL, vH, 0, vH]); }   /* 6-dic: una cara por pared (material de dos caras): la mitad de triángulos */
          if (casa && n >= 4 && n <= 12) { let cx = 0, cy = 0; for (const q of P) { cx += q[0] / n; cy += q[1] / n; } let rmin = 1e9; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; rmin = Math.min(rmin, Math.abs((cx - a[0]) * dy - (cy - a[1]) * dx) / l); }
            const ap = [cx, zt + Math.max(0.8, Math.min(3.5, rmin * 0.55)), -cy]; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; tri([a[0], zt, -a[1]], [b[0], zt, -b[1]], ap, kt); } }   /* tejado a cuatro aguas (pirámide hasta el centro) */
          else { let tr = []; try { tr = THREE.ShapeUtils.triangulateShape(P.map(p => new THREE.Vector2(p[0], p[1])), []); } catch (e) {}
          for (const [a, b, cc] of tr) tri([P[a][0], zt, -P[a][1]], [P[b][0], zt, -P[b][1]], [P[cc][0], zt, -P[cc][1]], kt); } }
        if (!pos.length) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
        const m = new THREE.Mesh(g, fuera ? MATL2 : MATL); m.name = tipo === 1 ? (fuera ? 'ligero-relleno-ladrillo' : 'ligero-relleno') : 'ligero-pueblo'; m.castShadow = false; m.receiveShadow = true; G.add(m); return m; };
      /* 11-dic (Carlos: «un edificio que no pinta nada», km 10,5 de Montejo junto a Horcajo: tres bloques de 15 m junto a una granja): fuera de Madrid, el relleno (bloques genéricos
         para manzanas sin datos de casas) solo donde hay pueblo de verdad: 3 casas o más a menos de 150 m. Medido: quita 44.190 de 56.155 bloques de relleno fuera de Madrid; Madrid (20 km de Sol) no cambia */
      if (C.RELLENO_AISLADO !== true && Math.hypot(J.x0 + 500 - 44998, J.y0 + 500 - 44325) >= 20000) { const cen = c => { const n = (c.length - 3) / 2; let x = 0, y = 0; for (let i = 0; i < n; i++) { x += c[3 + 2 * i] / 10 / n; y += c[4 + 2 * i] / 10 / n; } return [x, y]; };
        const CS = J.c.filter(c => c[0] === 0).map(cen); J.c = J.c.filter(c => { if (c[0] !== 1) return true; const [x, y] = cen(c); let n = 0; for (const q of CS) if (Math.hypot(q[0] - x, q[1] - y) < 150 && ++n >= 3) return true; return false; }); }
      LIG.set(k, { pueblo: hacer(0), relleno: hacer(1, false), relleno2: hacer(1, true) }); }
    catch (e) { LIG.delete(k); C.errorLigero = k + ': ' + String(e && e.message || e).slice(0, 150); } }
  function soltarLigero(k) { EDL.delete(k); const o = LIG.get(k); if (o && o.pueblo !== undefined) for (const m of [o.pueblo, o.relleno, o.relleno2]) if (m) { quitar(m); } LIG.delete(k); }
  async function gestionarLigero(x, y) { if (!LIDX) return; const cx = Math.floor(x / 1000), cy = Math.floor(y / 1000), R = 4;   // 6-dic: 4 km (Madrid entero en cubos es mucho)
    for (const [k] of LIG) { const [a, b] = k.split('_').map(Number); if (Math.hypot(a + 0.5 - x / 1000, b + 0.5 - y / 1000) > R + 1.2) soltarLigero(k); }
    const pend = []; for (let dx = -R; dx <= R; dx++) for (let dy = -R; dy <= R; dy++) { const k = (cx + dx) + '_' + (cy + dy); if (LIDX[k] && !LIG.has(k) && Math.hypot(dx, dy) <= R) pend.push([Math.hypot(dx, dy), k]); }
    pend.sort((a, b) => a[0] - b[0]); await Promise.all(pend.slice(0, 8).map(([, k]) => cargarLigero(k)));
    for (const [k, o] of LIG) if (o && o.pueblo) o.pueblo.visible = !PUE.has(k); }   /* con el cuadrado de detalle cargado, el cubo ligero de esa casa se apaga */
  function topePueblo(x, y, h) { if (!PUE.size) return h; const fx = Math.floor(x / 1000), fy = Math.floor(y / 1000);
    for (const [a, b] of [[fx, fy], [fx - 1, fy], [fx, fy - 1], [fx - 1, fy - 1]]) { const P = PUE.get(a + '_' + b); if (!P) continue; const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i < 0 || j < 0 || i >= P.nx || j >= P.ny) continue; const k = j * P.nx + i;
      const t = P.t[k]; if (t !== -32768) h = Math.min(h, P.zbase + t / 20); const v = P.h[k]; if (v >= 0) h = Math.min(h, P.zbase + (P.hmin ? P.hmin[k] : v) / 20 - 0.3); return h; } return h; }   /* 5-dic (Carlos: «montecitos que no se tapan»): por debajo del pavimento más bajo a 3 m a la redonda */
  let matMuroP = null; let MATP = null; function materialesPueblo() { if (MATP) return MATP;
    const matT = conDetalle(new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }));
    const matV = new THREE.MeshLambertMaterial({ vertexColors: true });
    /* R67 (Carlos: «un fondo sin altura que simule baldosas o placas de granito»): losas de granito de 80 × 40 cm a matajunta, dibujadas; el color del vértice da el matiz (calle, acera, plaza) */
    const texLosas = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#8e8a84'; g.fillRect(0, 0, 512, 512);
      let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const fila = 512 / 4, col = 512 / 2;
      for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const x0 = k * col + (r % 2 ? col / 2 : 0), y0 = r * fila, v = 132 + Math.floor(rnd() * 26); g.fillStyle = `rgb(${v},${v - 3},${v - 7})`; g.fillRect(x0 + 3, y0 + 3, col - 6, fila - 6);
        for (let q = 0; q < 260; q++) { const w = 1 + rnd() * 2.2, t = rnd(); g.fillStyle = t < 0.5 ? 'rgba(40,38,36,.35)' : t < 0.8 ? 'rgba(235,232,226,.35)' : 'rgba(120,96,80,.3)'; g.fillRect(x0 + 3 + rnd() * (col - 8), y0 + 3 + rnd() * (fila - 8), w, w); } }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; })();
    const matP = new THREE.MeshLambertMaterial({ map: texLosas, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6 });
    /* 5-dic (texturas de Carlos): losas de granito claro (foto + juntas dibujadas), calles de empedrado, bordillo de granito gris */
    const fotoTex = (url, dibujar) => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#9a9894'; g.fillRect(0, 0, 512, 512);
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace;
      const im = new Image(); im.onload = () => { g.drawImage(im, 0, 0, 512, 512); if (dibujar) dibujar(g); t.needsUpdate = true; }; im.src = 'recursos/texturas/' + url; return t; };
    const juntas = g => { g.strokeStyle = 'rgba(40,38,36,.55)'; g.lineWidth = 3; const fila = 512 / 4, col = 512 / 2; for (let r = 0; r < 4; r++) { g.beginPath(); g.moveTo(0, r * fila); g.lineTo(512, r * fila); g.stroke(); for (let k = -1; k < 3; k++) { const x = k * col + (r % 2 ? col / 2 : 0); g.beginPath(); g.moveTo(x, r * fila); g.lineTo(x, (r + 1) * fila); g.stroke(); } } };
    /* 5-dic (Carlos: «cambiaría la textura del pavimento por algo más natural… probar con una de estas 3»): tecla P para cambiar entre ellas */
    const PAVS = [['espiga-granulada.jpg', 1.2, 'adoquín gris en espiga'], ['espiga-ocre.jpg', 1.2, 'adoquín ocre en espiga'], ['empedrado-viejo.jpg', 1.5, 'empedrado de piedra'], ['granito-claro.jpg', 1.2, 'losas de granito (antes)']];
    const PAVT = PAVS.map(([f]) => fotoTex(f, f === 'granito-claro.jpg' ? juntas : null)); let pavI = 0; try { pavI = +(localStorage.getItem('pavI') || 0) % PAVS.length; } catch (e) {}
    matP.map = PAVT[pavI];
    C.cambiarPav = () => { pavI = (pavI + 1) % PAVS.length; try { localStorage.setItem('pavI', pavI); } catch (e) {} for (const m of [matP, matCalle, matBordillo]) { m.map = PAVT[pavI]; m.needsUpdate = true; } return PAVS[pavI][2]; };
    const matCalle = new THREE.MeshLambertMaterial({ map: matP.map,   /* 5-dic (Carlos: «el mismo material para todo el interior del casco… el empedrado no me convence») */ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -6 });
    const matBordillo = new THREE.MeshLambertMaterial({ map: matP.map, vertexColors: true, side: THREE.DoubleSide });   /* 5-dic: la franja, del mismo granito que la acera */
    const TONO = [null, [0.92, 0.92, 0.92], [1, 1, 1], [1, 0.98, 0.95]];   // 5-dic: el color lo dan las fotos; el vértice solo matiza   // calle · acera · plaza (5-dic: las calles, gris asfalto; antes casi blancas)
    const ESTILO = { caliza: { pared: [0.84, 0.76, 0.62], piedra: [0.60, 0.55, 0.46], teja: [0.58, 0.30, 0.20] }, granito: { pared: [0.80, 0.78, 0.74], piedra: [0.52, 0.51, 0.49], teja: [0.55, 0.29, 0.20] }, pizarra: { pared: [0.36, 0.35, 0.35], piedra: [0.30, 0.29, 0.29], teja: [0.25, 0.25, 0.27] }, campina: { pared: [0.93, 0.91, 0.86], piedra: [0.62, 0.57, 0.49], teja: [0.62, 0.32, 0.21] } };
    /* 5-dic (Carlos: «mejorar vestir esos bloques sin alterar su forma»): fachada con ventanas por planta (abajo puerta y ventana) y teja curva, dibujadas en blanco y gris: el color del pueblo lo pone el vértice */
    const texFachada = (() => { const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, W, H);
      let s = 5; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let q = 0; q < 2600; q++) { const v = 225 + rnd() * 30; g.fillStyle = `rgba(${v},${v},${v - 4},.5)`; g.fillRect(rnd() * W, rnd() * H, 2 + rnd() * 3, 2 + rnd() * 3); }   // revoco
      const px = m => m / 4 * W, py = m => m / 2.9 * (H / 2);   // 4 m de ancho, 2,9 m por planta; arriba (0-256 px) la planta alta, abajo la baja
      const ventana = (x, y0, w, h, balcon) => { g.fillStyle = '#d8d2c6'; g.fillRect(px(x - 0.12), y0 + py(0.1) - py(0.12), px(w + 0.24), py(h + 0.24));   // recercado
        g.fillStyle = '#3a3f46'; g.fillRect(px(x), y0 + py(0.1), px(w), py(h)); g.fillStyle = '#6c7680'; g.fillRect(px(x + 0.06), y0 + py(0.16), px(w / 2 - 0.09), py(h - 0.12)); g.fillRect(px(x + w / 2 + 0.03), y0 + py(0.16), px(w / 2 - 0.09), py(h - 0.12));
        g.fillStyle = '#5b3b26'; g.fillRect(px(x - 0.28), y0 + py(0.1), px(0.24), py(h)); g.fillRect(px(x + w + 0.04), y0 + py(0.1), px(0.24), py(h));   // contraventanas
        if (balcon) { g.fillStyle = '#2a2a2a'; g.fillRect(px(x - 0.2), y0 + py(0.1 + h - 0.05), px(w + 0.4), py(0.06)); for (let k = 0; k <= 6; k++) g.fillRect(px(x - 0.2 + k * (w + 0.4) / 6), y0 + py(0.1 + h - 0.95), px(0.03), py(0.95)); g.fillRect(px(x - 0.2), y0 + py(0.1 + h - 0.95), px(w + 0.4), py(0.05)); } };
      // planta alta: dos ventanas, una con balcón
      ventana(0.75, py(0.75) - py(0.1), 0.85, 1.25, false); ventana(2.45, py(0.75) - py(0.1), 0.85, 1.25, true);
      // planta baja: puerta de madera y ventana con reja
      const yb = H / 2; g.fillStyle = '#d8d2c6'; g.fillRect(px(0.55), yb + py(0.55), px(1.2), py(2.35)); g.fillStyle = '#5a3a22'; g.fillRect(px(0.65), yb + py(0.65), px(1.0), py(2.25)); g.fillStyle = '#4a2f1b'; for (let k = 0; k < 5; k++) g.fillRect(px(0.65 + k * 0.2), yb + py(0.65), px(0.03), py(2.25));
      ventana(2.4, yb + py(0.9) - py(0.1), 0.9, 1.05, false); g.fillStyle = '#222'; for (let k = 0; k <= 5; k++) g.fillRect(px(2.4 + k * 0.18), yb + py(0.9), px(0.03), py(1.05));
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; })();
    const texTeja = (() => { const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#b8b2ac'; g.fillRect(0, 0, N, N);
      let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) { const x = k * 32 + (r % 2) * 16, y = r * 32, v = 205 + rnd() * 50; const gr = g.createLinearGradient(x, 0, x + 32, 0); gr.addColorStop(0, `rgb(${v * 0.62},${v * 0.6},${v * 0.58})`); gr.addColorStop(0.5, `rgb(${v},${v * 0.98},${v * 0.95})`); gr.addColorStop(1, `rgb(${v * 0.62},${v * 0.6},${v * 0.58})`);
        g.fillStyle = gr; g.fillRect(x, y, 30, 30); g.fillStyle = 'rgba(40,30,25,.45)'; g.fillRect(x, y + 28, 32, 4); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return t; })();
    /* 5-dic (Carlos: «ahora solo tienen todas las casas la misma piel»): ATLAS con las pieles del generador (recursos/pieles.js): 8 pieles × 2 variantes + la fachada de antes (edificios públicos).
       Cada vértice de fachada lleva su número de piel; el sombreador toma esa casilla del atlas y repite su módulo. */
    /* 5-dic (Carlos: «primero vamos a probar esto en Sigüenza»): MÓDULOS de fachada hechos con Gemini (recursos/modulos/<estilo>-<pieza>.jpg, 4 × 3 m, una planta).
       Cada casilla del atlas: mitad de abajo = planta baja, mitad de arriba = planta alta. Por estilo: A (puerta + ventanas), B (puerta + balconera), V (bajo con ventana), T (bajo de tienda). */
    /* 5-dic (Carlos: «generamos todos los pueblos»): GENERADOR — 20 estilos de Gemini + piezas sueltas. Atlas de 8×8 celdas de 512 (arriba planta alta, abajo planta baja),
       que se rellenan a demanda: cada estilo usa 4 celdas (2 con puerta, 1 con ventana abajo, 1 tienda). Celda 0 = fachada vieja. */
    const ATL = C.MODULOS === false ? null : (() => { const N = 512, CC = 8, RR = 10, cv = document.createElement('canvas');   /* 7-dic: 10 filas (tiendas con tres rótulos por estilo) */ cv.width = CC * N; cv.height = RR * N; const g = cv.getContext('2d'); g.fillStyle = '#9a7a62'; g.fillRect(0, 0, cv.width, cv.height);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
      const MODS = {"arenisca-alta-balconera": [166, 132, 104], "arenisca-alta-ventanas": [168, 134, 107], "arenisca-baja-cochera": [133, 102, 80], "arenisca-baja-puerta": [176, 121, 94], "arenisca-baja-tienda": [136, 102, 79], "arenisca-baja-ventana": [174, 120, 93], "bloque-alta-balconera": [159, 131, 104], "bloque-alta-ventanas": [158, 130, 103], "bloque-baja-cochera": [148, 132, 105], "bloque-baja-puerta": [157, 129, 102], "bloque-baja-tienda": [154, 127, 101], "bloque-baja-ventana": [161, 133, 105], "campina-alta-balconera": [218, 218, 213], "campina-alta-ventanas": [218, 218, 213], "campina-baja-cochera": [211, 209, 204], "campina-baja-puerta": [216, 216, 211], "campina-baja-ventana": [215, 214, 210], "campina-baja-ventana2": [217, 217, 212], "casona-alta-balconera": [180, 125, 101], "casona-alta-ventanas": [178, 123, 100], "casona-baja-lisa": [180, 125, 101], "casona-baja-puerta": [178, 123, 98], "casona-baja-ventana": [175, 121, 97], "chalet-alta-balconera": [148, 100, 82], "chalet-alta-ventanas": [147, 100, 82], "chalet-baja-cochera": [155, 127, 112], "chalet-baja-puerta": [147, 102, 83], "chalet-baja-ventana": [147, 102, 82], "chalet-baja-ventanal": [146, 102, 83], "dorada-alta-balconera": [188, 145, 96], "dorada-alta-ventanas": [185, 142, 94], "dorada-baja-cochera": [148, 120, 90], "dorada-baja-puerta": [176, 140, 100], "dorada-baja-tienda": [115, 86, 62], "dorada-baja-ventana": [179, 144, 103], "ensanche-alta-balconera": [197, 168, 127], "ensanche-alta-ventanas": [207, 176, 133], "ensanche-baja-puerta": [205, 175, 132], "ensanche-baja-tienda": [194, 171, 129], "ensanche-baja-tienda2": [195, 169, 129], "ensanche-baja-ventana": [205, 183, 162], "granito-alta-balconera": [116, 116, 113], "granito-alta-ventanas": [116, 116, 114], "granito-baja-cochera": [111, 110, 106], "granito-baja-puerta": [115, 114, 111], "granito-baja-tienda": [74, 66, 59], "granito-baja-ventana": [114, 113, 109], "mad80-alta-acristalada": [74, 72, 68], "mad80-alta-terraza": [61, 60, 58], "mad80-alta-ventanas": [84, 69, 62], "mad80-baja-cochera": [98, 98, 98], "mad80-baja-puerta": [79, 66, 59], "mad80-baja-tienda": [87, 72, 64], "madcentro-alta-balconera": [153, 130, 125], "madcentro-alta-cornisa": [185, 148, 142], "madcentro-alta-ventanas": [179, 148, 141], "madcentro-baja-puerta": [148, 139, 133], "madcentro-baja-tienda": [114, 104, 100], "madcentro-baja-ventana": [178, 145, 139], "maddeco-alta-balconera": [188, 180, 167], "maddeco-alta-ventanas": [206, 197, 181], "maddeco-baja-cine": [167, 145, 103], "maddeco-baja-puerta": [189, 180, 164], "maddeco-baja-tienda": [170, 155, 137], "madladrillo-alta-balconera": [165, 115, 93], "madladrillo-alta-corrido": [163, 114, 93], "madladrillo-alta-mirador": [174, 128, 104], "madladrillo-baja-puerta": [160, 120, 94], "madladrillo-baja-tienda": [86, 53, 50], "madladrillo-baja-ventana": [164, 125, 99], "madpau-alta-terraza": [172, 178, 181], "madpau-alta-ventanal": [191, 177, 175], "madpau-alta-ventanas": [161, 161, 161], "madpau-baja-cochera": [116, 122, 129], "madpau-baja-puerta": [175, 175, 178], "madpau-baja-tienda": [128, 132, 137], "madsalamanca-alta-balconera": [186, 177, 167], "madsalamanca-alta-corrido": [185, 177, 163], "madsalamanca-alta-mansarda": [145, 144, 145], "madsalamanca-baja-puerta": [167, 156, 141], "madsalamanca-baja-tienda": [88, 60, 48], "madsalamanca-baja-ventana": [161, 151, 138], "nave-alta-lisa": [51, 74, 60], "nave-alta-ventanas": [54, 76, 63], "nave-baja-cochera": [54, 75, 62], "nave-baja-lisa": [58, 79, 67], "nave-baja-puerta": [54, 76, 64], "nave-baja-ventana": [56, 78, 65], "pizarra-alta-balconera": [57, 57, 57], "pizarra-alta-ventanas": [58, 59, 59], "pizarra-baja-cochera": [61, 60, 57], "pizarra-baja-puerta": [58, 58, 58], "pizarra-baja-ventana": [57, 58, 58], "pizarra-baja-ventana2": [57, 57, 56], "publico-alta-balconera": [213, 213, 208], "publico-alta-ventanas": [215, 214, 210], "publico-baja-cochera": [214, 213, 209], "publico-baja-puerta": [213, 212, 208], "publico-baja-tienda": [212, 211, 207], "publico-baja-ventana": [214, 213, 209], "rojiza-alta-balconera": [161, 142, 131], "rojiza-alta-ventanas": [129, 113, 100], "rojiza-baja-cochera": [145, 91, 73], "rojiza-baja-puerta": [147, 96, 77], "rojiza-baja-tienda": [79, 64, 52], "rojiza-baja-ventana": [150, 92, 74], "sanroque-alta-balconera": [174, 127, 66], "sanroque-alta-ventanas": [172, 125, 66], "sanroque-baja-cochera": [166, 117, 63], "sanroque-baja-puerta": [178, 129, 66], "sanroque-baja-tienda": [94, 74, 55], "sanroque-baja-ventana": [175, 127, 65], "siguenza-alta-balconera": [139, 87, 71], "siguenza-alta-ventanas": [140, 89, 73], "siguenza-baja-cochera": [138, 87, 71], "siguenza-baja-puerta": [143, 94, 75], "siguenza-baja-tienda": [78, 61, 51], "siguenza-baja-ventana": [147, 92, 74], "siguenza2-alta-balconera": [182, 122, 94], "siguenza2-alta-ventanas": [182, 123, 94], "toledano-alta-balconera": [141, 115, 98], "toledano-alta-ventanas": [143, 117, 101], "toledano-baja-cochera": [135, 104, 86], "toledano-baja-puerta": [135, 109, 92], "toledano-baja-tienda": [102, 87, 73], "toledano-baja-ventana": [134, 112, 95], "torre-alta-balconera": [92, 61, 54], "torre-alta-ventanas": [94, 61, 54], "torre-baja-cochera": [100, 67, 59], "torre-baja-puerta": [95, 61, 53], "torre-baja-tienda": [94, 61, 55], "torre-baja-ventana": [97, 66, 59]};
      const STY = { siguenza: [1, 1], rojiza: [1, 1], sanroque: [1, 1], casona: [0, 0], granito: [1, 1], campina: [1, 1], toledano: [0, 1], pizarra: [0, 0], chalet: [0, 0], bloque: [1, 1], torre: [0, 1], ensanche: [1, 1], publico: [0, 0], nave: [0, 0],
        madcentro: [0, 1], madladrillo: [0, 1], mad80: [0, 1], madpau: [0, 1], madsalamanca: [0, 1], maddeco: [0, 1] };   // [balcón 3D, tienda]
      const TIPO = n => n === 'nave' ? 'nave' : /^(bloque|torre|ensanche|publico|mad)/.test(n) ? 'bloque' : 'casa';
      let HU = {}; fetch('recursos/modulos/huecos.json').then(r => r.json()).then(j => { HU = j; }).catch(() => {});
      const IMG = new Map(), cargar = url => { if (!IMG.has(url)) IMG.set(url, new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = url; })); return IMG.get(url); };
      const PZ = { puertas: ['tablones-clavos', 'cuarterones-verde', 'cuarterones-granate', 'cuarterones-blanca', 'postigo-aldaba', 'arco-granito', 'montante-forja', 'dos-hojas-anil', 'dintel-madera', 'barnizada', 'tablas-marron', 'claveteada-casona'],
        ventanas: ['contraventanas-abiertas', 'contraventanas-verdes', 'contraventanas-granate', 'contraventanas-cerradas', 'reja-abombada', 'reja-recta', 'recercado-granito', 'cuarterones-visillo', 'aluminio-persiana'],
        locales: ['bar', 'panaderia', 'farmacia', 'ultramarinos', 'carniceria', 'peluqueria', 'estanco'] };
      const opc = (e, planta) => Object.keys(MODS).filter(m => m.startsWith(e + '-' + planta + '-') && !/mansarda|cornisa|remate/.test(m));
      const info = [{ mod: 4, col: null, viejo: true }]; let libre = 1, sem = 4242; const rr = () => (sem = (sem * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rr() * a.length)];
      g.drawImage(texFachada.image, 0, 0, N, N);
      const col = m => { const c = MODS[m] || [150, 140, 130], k = new THREE.Color(c[0] / 255, c[1] / 255, c[2] / 255).convertSRGBToLinear(); return [Math.min(1, k.r * 1.25), Math.min(1, k.g * 1.25), Math.min(1, k.b * 1.25)]; };
      async function dibuja(k, alta, baja, o) { const x = (k % CC) * N, y = Math.floor(k / CC) * N, tin = o.tinte != null ? `hue-rotate(${o.tinte}deg) saturate(1.1)` : null, fN = o.nave != null ? `hue-rotate(${o.nave}deg)` : null;
        const mod = async (m, yy) => { const im = await cargar('recursos/modulos/' + m + '.jpg'); if (!im) return; g.save(); if (fN) g.filter = fN; g.drawImage(im, x, y + yy, N, N / 2); g.restore(); };
        const pz = async (d, n, px, py, w, h, f) => { const im = await cargar('recursos/piezas/' + d + '/' + n + '.png'); if (!im) return; g.save(); if (f) g.filter = f; g.drawImage(im, x + px, y + py, w, h); g.restore(); };
        const caja = (m, q) => { const H = HU[m] || []; return H[q] ? H[q].map((v, i) => v * (i % 2 ? 256 / 360 : 512 / 480)) : null; };
        await mod(alta, 0); if (o.local) await pz('locales', o.local, 0, N / 2, N, N / 2); else await mod(baja, N / 2);
        if (o.puerta) { const b = caja(baja, 0); if (b) await pz('puertas', o.puerta, b[0] - 6, 256 + b[1] - 6, b[2] - b[0] + 12, b[3] - b[1] + 6, /verde|granate|anil|blanca/.test(o.puerta) ? null : tin); }
        const H = HU[alta] || []; for (let q = 0; q < H.length; q++) { const b = caja(alta, q); if (!b) continue; const bw = b[2] - b[0]; if (bw >= 220 || !alta.endsWith('ventanas')) continue;
          if (o.vent) await pz('ventanas', o.vent, b[0] - 4, b[1] - 4, bw + 8, b[3] - b[1] + 8, tin);
          if (o.geranios) await pz('detalles', o.geranios, b[0] - bw * 0.1, b[3] - bw * 0.32, bw * 1.2, bw * 0.45); }
        const b = caja(baja, 0) || [200, 40, 300, 250];
        if (o.farol) await pz('detalles', 'farol-forja', b[2] + 8, 256 + b[1] - 20, 36, 70);
        if (o.escudo) await pz('detalles', 'escudo', (b[0] + b[2]) / 2 - 40, 256 + Math.max(4, b[1] - 92), 80, 90);
        if (o.contador) await pz('detalles', 'contador-luz', Math.max(4, b[0] - 70), 256 + 120, 40, 52);
        if (o.aire) await pz('detalles', 'aire-acondicionado', 380, 170, 100, 66);
        if (o.bajante) { await pz('detalles', 'bajante', 490, 0, 22, 256); await pz('detalles', 'bajante', 490, 256, 22, 256); }
        t.needsUpdate = true; }
      const HECHO = new Map();
      function celdas(e) { if (HECHO.has(e)) return HECHO.get(e); const nC = (STY[e] || [0, 0])[1] ? 6 : 4; if (libre + nC > CC * RR) return HECHO.get('siguenza') || null;
        const [bal, tienda] = STY[e] || [0, 0], tp = TIPO(e), A = opc(e, 'alta'), B = opc(e, 'baja'), aV = A.find(m => m.endsWith('ventanas')) || A[0], aO = A.filter(m => m !== aV), aB = aO.length ? pick(aO) : aV;
        const bP = B.find(m => m.endsWith('baja-puerta')) || B[0], bV = B.find(m => /baja-ventana$/.test(m)) || B.find(m => /ventana|lisa/.test(m)) || bP, bT = B.find(m => m.endsWith('baja-tienda'));
        const ops = () => ({ tinte: rr() < 0.5 ? Math.floor(rr() * 360) : null, puerta: tp === 'casa' && rr() < 0.6 ? pick(PZ.puertas) : null, vent: tp === 'casa' && rr() < 0.4 ? pick(PZ.ventanas) : null,
          geranios: rr() < (tp === 'casa' ? 0.5 : 0.2) ? pick(['geranios-rojos', 'geranios-rosas']) : null, farol: rr() < 0.35, aire: rr() < (tp === 'casa' ? 0.08 : /^(ensanche|madsalamanca|madcentro|maddeco)$/.test(e) ? 0.06 : 0.15), bajante: rr() < 0.4, contador: rr() < 0.25,
          escudo: e === 'casona' ? rr() < 0.8 : rr() < 0.04, nave: tp === 'nave' ? pick([0, 120, 170, 200, 290, 330]) : null });
        const R = { door: [] }, k0 = libre; libre += nC;
        const o1 = ops(), o2 = ops(); dibuja(k0, aV, bP, o1); dibuja(k0 + 1, aB, bP, o2);
        dibuja(k0 + 2, aV, bV, Object.assign({}, o1, { puerta: null })); const loc = tienda && !/^mad(pau|deco)/.test(e) && rr() < 0.5 ? pick(PZ.locales) : null;
        if (tienda && (bT || loc)) dibuja(k0 + 3, aV, bT || bP, Object.assign({}, o1, { puerta: null, local: bT && rr() < 0.5 ? null : loc })); else dibuja(k0 + 3, aV, bV, Object.assign({}, o1, { puerta: null }));
        /* 7-dic (Carlos: «has vestido casi todo de farmacia… cinco farmacias seguidas»): cada estilo con tienda lleva tres rótulos distintos, y cada casa coge uno */
        const pTs = [k0 + 3]; if (nC === 6) { const usados = new Set([loc]), otro = () => { const L = PZ.locales.filter(x => !usados.has(x)); const x = L[Math.floor(rr() * L.length)]; usados.add(x); return x; };
          for (const kk of [k0 + 4, k0 + 5]) { dibuja(kk, aV, bT || bP, Object.assign({}, o1, { puerta: null, local: otro() })); info[kk] = { mod: 4, col: col(aV), p: -1, est: Object.keys(STY).indexOf(e), aux: true }; pTs.push(kk); } }
        const ei = Object.keys(STY).indexOf(e);
        info[k0] = { mod: 4, col: col(aV), p: k0, est: ei, n: e, balcon: bal ? 'individual' : 'no', venW: 1.0, baranda: 'forja', colB: [0.12, 0.12, 0.12], pV: k0 + 2, pT: tienda ? k0 + 3 : k0 + 2, pTs: tienda ? pTs : null };
        info[k0 + 1] = Object.assign({}, info[k0], { p: k0 + 1, col: col(aB), balcon: bal && /balconera/.test(aB) ? 'individual' : 'no' });
        info[k0 + 2] = { mod: 4, col: col(aV), p: -1, est: ei, aux: true }; info[k0 + 3] = { mod: 4, col: col(aV), p: -1, est: ei, aux: true };
        R.door = [k0, k0 + 1]; HECHO.set(e, R); return R; }
      /* qué estilos para cada tipo del Catastro (pesos) */
      const REP = [[/^casas:caliza/, { siguenza: 3, rojiza: 1.5, sanroque: 3, campina: 1 }], [/^casas:sierra/, { granito: 7, campina: 2, toledano: 1 }], [/^casas:campina/, { campina: 6, toledano: 2, sanroque: 2 }],
        [/^casas:ladrillo/, { toledano: 6, campina: 3 }], [/^casas:negra/, { pizarra: 8, granito: 2 }], [/^casas/, { campina: 4, sanroque: 3, toledano: 2 }], [/^chalets/, { chalet: 1 }],
        [/^bloques:(senorial|centro)/, { ensanche: 5, madsalamanca: 3, madladrillo: 2 }], [/^bloques:(lujo|torres)/, { torre: 5, mad80: 3, madpau: 2 }], [/^bloques:madrid/, { madcentro: 2, madladrillo: 2, mad80: 3, torre: 2, madpau: 1 }],
        [/^FALTA:volumen/, { madcentro: 3, madladrillo: 3, madsalamanca: 2, mad80: 2, ensanche: 2, maddeco: 1 }], [/^FALTA:torre/, { torre: 3, madpau: 2, mad80: 2 }], [/^bloques/, { bloque: 6, ensanche: 2, mad80: 2 }], [/^naves|granja/, { nave: 1 }], [/^(equip|v399)/, { publico: 3, bloque: 1, ensanche: 1 }]];
      function elige(c, area, r, usa) { const m = String(c.m || ''); let W = (REP.find(q => q[0].test(m)) || [0, { campina: 1 }])[1];
        /* 6-dic (Carlos: «en Gran Vía no has puesto edificios señoriales, has puesto torres… con tramas muy oscuras»): en el centro de Madrid (a menos de 2,2 km de Sol), los bloques van con fachadas señoriales y claras */
        if (/^(bloques|FALTA|equip|v399)/.test(m) && c.p && c.p.length) { let mx = 0, my = 0; for (const q of c.p) { mx += q[0] / c.p.length; my += q[1] / c.p.length; } const dS = Math.hypot(mx - 44998, my - 44325); if (dS < 2200) W = { ensanche: 4, madsalamanca: 3, madcentro: 3, maddeco: 1 };
          /* 14-dic (Carlos: «Vicálvaro es un barrio dormitorio y los edificios más normales suelen ser de ladrillo, no hay edificios antiguos ni señoriales»): fuera de la M-30 (más de 5,5 km de Sol), bloques de pisos de ladrillo de los 70-80, de los PAU y alguna torre; nada de casco antiguo */
          else if (dS > 5500) W = { mad80: 6, madpau: 3, torre: 1 }; }
        if (/^casas/.test(m) && area > 220 && c.f >= 2 && !usa.has('casona') && r() < 0.35) return 'casona';
        const sort = () => { const ks = Object.keys(W); let tot = 0; for (const k of ks) tot += W[k]; let u = r() * tot; for (const k of ks) { u -= W[k]; if (u <= 0) return k; } return ks[0]; };
        let e = sort(); for (let q = 0; q < 6 && usa.has(e) && Object.keys(W).length > 1; q++) e = sort(); return e; }
      const TEJ = { siguenza: ['arabe-vieja', 'arabe-nueva', 'arabe-liquen'], rojiza: ['arabe-vieja', 'arabe-liquen'], sanroque: ['arabe-vieja', 'arabe-rosada', 'arabe-nueva'], casona: ['arabe-liquen', 'arabe-vieja'],
        granito: ['arabe-liquen', 'lajas-piedra', 'arabe-vieja'], campina: ['arabe-nueva', 'arabe-rosada', 'arabe-vieja'], toledano: ['arabe-rosada', 'arabe-vieja'], pizarra: ['pizarra'], chalet: ['teja-plana-roja', 'hormigon-gris', 'curva-roja-oscura'],
        bloque: ['arabe-nueva', 'curva-roja-oscura'], torre: ['curva-roja-oscura', 'arabe-nueva'], ensanche: ['arabe-vieja', 'arabe-nueva'], publico: ['arabe-nueva', 'arabe-vieja'], nave: ['chapa-galvanizada', 'fibrocemento'],
        madcentro: ['arabe-vieja', 'arabe-rosada'], madladrillo: ['arabe-vieja', 'arabe-rosada'], mad80: ['curva-roja-oscura', 'teja-plana-roja'], madpau: ['hormigon-gris', 'grava-azotea'], madsalamanca: ['pizarra'], maddeco: ['grava-azotea', 'hormigon-gris'] };
      /* atlas de tejados: 4×4 de 512 */
      const TL = ['arabe-nueva', 'arabe-vieja', 'arabe-liquen', 'arabe-rosada', 'curva-roja-oscura', 'pizarra', 'hormigon-gris', 'lajas-piedra', 'chapa-galvanizada', 'fibrocemento', 'grava-azotea', 'teja-plana-roja', 'az:rasilla', 'az:tela-asfaltica', 'az:losa-hormigon', 'az:pintura-blanca'];
      const cvT = document.createElement('canvas'); cvT.width = cvT.height = 2048; const gT = cvT.getContext('2d'); gT.fillStyle = '#8a4a36'; gT.fillRect(0, 0, 2048, 2048); const tT = new THREE.CanvasTexture(cvT); tT.colorSpace = THREE.SRGBColorSpace; tT.anisotropy = 16;
      TL.forEach((n, k) => cargar(n.startsWith('az:') ? 'recursos/azoteas/' + n.slice(3) + '.jpg' : 'recursos/tejados/' + n + '.jpg').then(im => { if (!im) return; gT.drawImage(im, (k % 4) * 512, Math.floor(k / 4) * 512, 512, 512); tT.needsUpdate = true; }));
      const ESC = n => /chapa|fibro/.test(n) ? 3.2 : /grava|lajas/.test(n) ? 3 : 2.2;
      const AZ = { madpau: ['az:losa-hormigon', 'az:pintura-blanca'], mad80: ['az:rasilla', 'az:tela-asfaltica'], maddeco: ['az:rasilla', 'az:tela-asfaltica'], torre: ['az:rasilla', 'az:tela-asfaltica'] };   // 5-dic: azoteas
      const tejado = (e, r) => { if (AZ[e]) { const n = AZ[e][Math.floor(r() * AZ[e].length)]; return { k: TL.indexOf(n), esc: 3, az: true }; } const L = TEJ[e] || ['arabe-vieja'], n = L[Math.floor(r() * L.length)]; return { k: TL.indexOf(n), esc: ESC(n) }; };
      /* 5-dic (Carlos: «¿por qué no hemos puesto las piezas de las azoteas?»): atlas 4×4 de las piezas de Gemini (depósitos, aires, antenas, tendederos…) */
      const PAZ = [['deposito-patas', 1.6, 3.0, 'cruz'], ['deposito-chapa', 2.2, 1.6, 'caja'], ['aire-grande', 1.0, 0.8, 'caja'], ['aires-bancada', 1.8, 1.2, 'cruz'], ['chimenea-chapa', 0.7, 1.2, 'cruz'], ['salida-humos', 0.5, 0.9, 'caja'],
        ['tendedero-ropa', 3.2, 1.5, 'plano'], ['tendedero-vacio', 3.0, 1.8, 'plano'], ['mastil-antenas', 1.8, 3.2, 'cruz'], ['parabolica-tripode', 0.9, 1.4, 'plano'], ['maceta', 0.7, 0.9, 'cruz']];
      const cvA = document.createElement('canvas'); cvA.width = cvA.height = 2048; const gA = cvA.getContext('2d'); const tA = new THREE.CanvasTexture(cvA); tA.colorSpace = THREE.SRGBColorSpace; tA.anisotropy = 8;
      PAZ.forEach((q, k) => cargar('recursos/azoteas/piezas/' + q[0] + '.png').then(im => { if (!im) return; gA.drawImage(im, (k % 4) * 512 + 4, Math.floor(k / 4) * 512 + 4, 504, 504); tA.needsUpdate = true; }));
      const matAz = new THREE.MeshLambertMaterial({ map: tA, transparent: false, alphaTest: 0.45, side: THREE.DoubleSide });
      return { t, info, CC, RR, nPieles: 1, tienda: {}, mod: true, gen: true, viejo: 0, celdas, elige, tejado, tT, STY, PAZ, matAz }; })() || (() => { const PI = window.PIELES, N = 512, CC = 6, RR = 5, cv = document.createElement('canvas'); cv.width = CC * N; cv.height = RR * N; const g = cv.getContext('2d'), info = [];
      if (PI) for (let p = 0; p < PI.CASAS_CALIZA.length; p++) for (let v = 0; v < 2; v++) { try { const P0 = PI.variar(PI.CASAS_CALIZA[p], 101 + p * 37 + v * 11), t = PI.dibujar(P0, 'caliza', 11 + p * 7 + v * 3), k = info.length;
          g.drawImage(t.image, (k % CC) * N, Math.floor(k / CC) * N, N, N); t.dispose(); const Z = PI.PALETA.caliza, hx = P0.muro === 'piedra' ? Z.piedra[P0.color % Z.piedra.length] : Z.revoco[P0.color % Z.revoco.length];
          const cl = new THREE.Color(hx); const kb = new THREE.Color(P0.colBaranda || '#1e1e1e'); info.push({ mod: P0.mod || 4, col: [cl.r, cl.g, cl.b], p, balcon: P0.balcon || 'no', venW: P0.ven.w, baranda: P0.baranda || 'forja', colB: [kb.r, kb.g, kb.b] }); } catch (e) {} }
      const nP = info.length, tienda = {};   // 5-dic (Carlos: «faltan locales comerciales con toldos en casas de calles de las rutas»): cada piel, también en versión tienda
      if (PI) for (let p = 0; p < PI.CASAS_CALIZA.length; p++) { try { const P0 = PI.variar(PI.CASAS_CALIZA[p], 101 + p * 37); P0.tienda = true; if (P0.baja === 'cochera') P0.baja = 'puerta'; const t = PI.dibujar(P0, 'caliza', 11 + p * 7), k = info.length;
          g.drawImage(t.image, (k % CC) * N, Math.floor(k / CC) * N, N, N); t.dispose(); tienda[p] = k; info.push({ mod: P0.mod || 4, col: info[p * 2] ? info[p * 2].col : [0.8, 0.75, 0.65], p, tienda: true }); } catch (e) {} }
      const k = info.length; g.drawImage(texFachada.image, (k % CC) * N, Math.floor(k / CC) * N, N, N); info.push({ mod: 4, col: null, viejo: true });
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return { t, info, CC, RR, nPieles: nP, tienda }; })();
    const matF = new THREE.MeshLambertMaterial({ map: ATL.t, vertexColors: true, side: THREE.DoubleSide });
    matF.onBeforeCompile = sh => { sh.uniforms.atlasCR = { value: new THREE.Vector2(ATL.CC, ATL.RR) };
      sh.vertexShader = 'attribute float piel;\nvarying float vPiel;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vPiel = piel;');
      sh.fragmentShader = 'uniform vec2 atlasCR;\nvarying float vPiel;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        { float k = floor(vPiel + 0.5); vec2 cel = vec2(mod(k, atlasCR.x), floor(k / atlasCR.x)); vec2 uv0 = vMapUv; if (!gl_FrontFacing) uv0.x = -uv0.x; vec2 f = clamp(fract(uv0), 0.003, 0.997);   /* 7-dic (Carlos: «se ve el texto escrito como espejo»): las casas dibujadas en sentido horario se ven por la cara de atrás; ahí la fachada se da la vuelta */
          vec2 uvA = vec2((cel.x + f.x) / atlasCR.x, (atlasCR.y - 1.0 - cel.y + f.y) / atlasCR.y);
          diffuseColor *= textureGrad(map, uvA, dFdx(vMapUv) / atlasCR, dFdy(vMapUv) / atlasCR); }`); };
    matF.customProgramCacheKey = () => 'fachadaAtlas2';
    /* 5-dic (Carlos: «no veo balcones 3D»): barandillas caladas (textura con transparencia, color por vértice) y losas */
    const matBar = {}; for (const tb of ['recta', 'forja', 'pletina']) { const t = window.PIELES ? window.PIELES.texBaranda(tb, '#ffffff') : null; matBar[tb] = new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide, alphaTest: 0.5, transparent: false }); }
    const matLosa = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    const matToldo = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 16; const g = c.getContext('2d'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#ffffff' : '#d8d2c8'; g.fillRect(i * 8, 0, 8, 16); }
      const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshLambertMaterial({ map: t, vertexColors: true, side: THREE.DoubleSide }); })();
    const matR = new THREE.MeshLambertMaterial({ map: texTeja, vertexColors: true, side: THREE.DoubleSide });
    /* 5-dic: tejados de Gemini por estilo (atlas 4×4, atributo pielT) */
    const matR2 = ATL && ATL.tT ? new THREE.MeshLambertMaterial({ map: ATL.tT, vertexColors: true, side: THREE.DoubleSide }) : null;
    if (matR2) { matR2.onBeforeCompile = sh => { sh.vertexShader = 'attribute float pielT;\nvarying float vPT;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vPT = pielT;');
        sh.fragmentShader = 'varying float vPT;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
        { float k = floor(vPT + 0.5); vec2 cel = vec2(mod(k, 4.0), floor(k / 4.0)); vec2 f = clamp(fract(vMapUv), 0.004, 0.996);
          vec2 uvA = vec2((cel.x + f.x) / 4.0, (3.0 - cel.y + f.y) / 4.0); diffuseColor *= textureGrad(map, uvA, dFdx(vMapUv) / 4.0, dFdy(vMapUv) / 4.0); }`); }; matR2.customProgramCacheKey = () => 'tejadoAtlas1'; }
    MATP = { matCalle, matBordillo, matT, matV, texLosas, matP, TONO, ESTILO, matF, matR, matR2, ATL, matToldo, matBar, matLosa }; return MATP; }

  /* R77: dentro del radio de cada monumento hecho a mano no se ponen casas del Catastro (ni caja ni vestida): ahí va el monumento */
  let MONZ = null; function zonasMonumento() { if (MONZ) return MONZ; if (!M) return []; const L = [], xy = (la, lo) => [(lo - M.origen[1]) * M.kx, (la - M.origen[0]) * M.ky];
    for (const m of (window.MONUMENTOS_FIJOS || [])) if (m.r > 0) L.push([...xy(m.lat, m.lon), m.r]);
    { const cz = xy(41.068738, -2.640969); if (C.CATEDRAL_PLANO !== false) { cz[0] += C.CAT_DX != null ? C.CAT_DX : 6; cz[1] += C.CAT_DY != null ? C.CAT_DY : 4; } L.push([...xy(41.063988, -2.64115), 48], [...cz, 40]); }   /* castillo-Parador y catedral de Sigüenza */
    if (window.FINCA_REAL && FINCA_REAL.lat) L.push([...xy(FINCA_REAL.lat, FINCA_REAL.lon), 22]);
    L.push([...xy(41.183916, -3.689843), 16]);   /* 6-dic: San Bartolomé de Ventosilla */
    for (const [la, lo, r] of [[40.424122, -3.710975, 45], [40.42444, -3.71222, 45], [40.423201, -3.712583, 36], [40.419821, -3.692245, 30], [40.420371, -3.706498, 35], [40.420292, -3.701878, 35]]) L.push([...xy(la, lo), r]);   /* 6-dic: Edificio España, Torre de Madrid, Cervantes, Linares, Capitol, Telefónica */
    if (window.MONUMENTOS_FIJOS) MONZ = L; return L; }
  /* R75 (Carlos: «con las casas que hicimos con el generador, la norma de no poner casas iguales juntas y los materiales de la zona»):
     alrededor de la bici (VESTIR_R), cada casa de pueblo del Catastro se cambia por una del generador de la galería, encajada en su planta
     (rectángulo de la misma superficie, fachada principal mirando a la carretera más cercana), con su zócalo de piedra y el material de su zona.
     Semilla por posición (siempre la misma casa en el mismo sitio); si sale igual que una vecina a menos de 25 m (misma fachada, cubierta y forma), se cambia la semilla. */
  C.VESTIR_R = 250; const VES = new Map(), VHASH = new Map(), VFIRMA = new Map(); let MATZOC = null; C._VES = VES; C._gestVest = (x, y) => gestionarVestido(x, y);
  const semPos = (x, y) => ((Math.round(x) * 73856093) ^ (Math.round(y) * 19349663)) & 0x7fffffff;
  const firmaCasa = p => (p.fachada || p.color) + '|' + (p.cubierta || p.teja || p.azotea) + '|' + (p.forma || p.tipo || p.estilo) + '|' + (p.cuatro ? 4 : 2);
  function prepararVestido(P) { for (let i = 0; i < P.cajas.length; i++) { const cj = P.cajas[i], pts = cj.c.p; let mx = 0, my = 0; for (const q of pts) { mx += q[0] / pts.length; my += q[1] / pts.length; }
      cj.x = mx; cj.y = my; cj.id = P.clave + ':' + i; cj.P = P; const m_ = cj.c.m || '', [cat, sub] = m_.split(':'); cj.tipo = null; cj.zona = null;   /* R78: qué generador viste cada edificio, según la categoría que le dio asignar.py */
      if (cat === 'casas') { cj.tipo = 'casa'; cj.zona = ['sierra', 'campina', 'negra', 'caliza', 'ladrillo'].includes(sub) ? sub : ({ granito: 'sierra', pizarra: 'negra', caliza: 'caliza', campina: 'campina' }[P.estilo] || 'campina'); }   /* «casas:casco» (Segovia) y otras sin zona: la del sitio */
      else if (cat === 'bloques') { cj.tipo = 'bloque'; cj.zona = { pueblo: 'pueblo', corona: 'corona', centro: 'centro', lujo: 'lujo', senorial: 'centro' }[sub] || 'corona'; }
      else if (cat === 'chalets') { cj.tipo = 'chalet'; cj.zona = ['ventosilla', 'urbanizacion', 'adosados', 'lujo'].includes(sub) ? sub : 'urbanizacion'; }
      else if (cat === 'naves') { cj.tipo = 'nave'; cj.zona = ['industrial', 'almacen', 'agricola'].includes(sub) ? sub : 'almacen'; }
      else if (cat === 'granjas') { cj.tipo = 'nave'; cj.zona = 'agricola'; }
      else if (cat === 'equip' || cat === 'v399' || cat === 'singulares') { cj.tipo = 'bloque'; cj.zona = 'pueblo'; }
      else if (cat === 'FALTA') { cj.tipo = 'casa'; cj.zona = ({ granito: 'sierra', pizarra: 'negra', caliza: 'caliza', campina: 'campina' }[P.estilo] || 'campina'); }   /* R80: «castillo genérico» y otros sin modelo: casa de piedra de la zona */
      if (ESPECIALES.some(e => Math.hypot(e.x - mx, e.y - my) < 6)) cj.zona = cj.tipo = null;   /* el chalet de Nuria tiene su modelo propio */
      if (!cj.tipo) continue; const hk = Math.floor(mx / 25) + '_' + Math.floor(my / 25); (VHASH.get(hk) || VHASH.set(hk, []).get(hk)).push(cj); } }
  function vecinas(cj) { const out = [], ix = Math.floor(cj.x / 25), iy = Math.floor(cj.y / 25); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = VHASH.get((ix + a) + '_' + (iy + b)); if (L) for (const o of L) if (o !== cj && o.tipo === cj.tipo && o.P === PUE.get(o.P.clave) && Math.hypot(o.x - cj.x, o.y - cj.y) < 25) out.push(o); } return out; }
  const antes = (o, cj) => o.x < cj.x || (o.x === cj.x && o.y < cj.y);
  function semillaCasa(cj, prof) { if (cj.sem !== undefined) return cj.sem; const EG = window.EGsim, base = semPos(cj.x, cj.y); prof = prof || 0;
    const usadas = new Set(); if (prof < 40) for (const o of vecinas(cj)) if (antes(o, cj)) { semillaCasa(o, prof + 1); usadas.add(o.firma); }
    const par = s => cj.tipo === 'bloque' ? EG.paramsBloque(s, cj.zona) : cj.tipo === 'chalet' ? EG.paramsChalet(s, cj.zona) : cj.tipo === 'nave' ? EG.paramsNave(s, cj.zona) : EG.paramsCasa(s, cj.zona); let s = base, p = par(s); for (let k = 1; k < 12 && usadas.has(firmaCasa(p)); k++) { s = (base + k * 7919) & 0x7fffffff; p = par(s); }
    cj.sem = s; cj.firma = firmaCasa(p); return s; }
  function rectPlanta(pts) { let mx = 0, my = 0; for (const q of pts) { mx += q[0] / pts.length; my += q[1] / pts.length; } let sxx = 0, sxy = 0, syy = 0; for (const q of pts) { const dx = q[0] - mx, dy = q[1] - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
    const an = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(an), uy = Math.sin(an); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9, A = 0;
    for (let i = 0; i < pts.length; i++) { const q = pts[i], r = pts[(i + 1) % pts.length]; A += q[0] * r[1] - r[0] * q[1]; const u = (q[0] - mx) * ux + (q[1] - my) * uy, v = -(q[0] - mx) * uy + (q[1] - my) * ux; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
    A = Math.abs(A) / 2; const W = a1 - a0, D = b1 - b0, k = Math.min(1, Math.sqrt(A / Math.max(1, W * D))), uc = (a0 + a1) / 2, vc = (b0 + b1) / 2;
    return { cx: mx + ux * uc - uy * vc, cy: my + uy * uc + ux * vc, ux, uy, W: W * k, D: D * k }; }
  function vestirCasa(cj) { const EG = window.EGsim, P = cj.P, R = rectPlanta(cj.c.p);
    /* fachada principal: el lado que mira a la carretera más cercana */
    const dirs = [[-R.uy, R.ux, R.W, R.D], [R.uy, -R.ux, R.W, R.D], [R.ux, R.uy, R.D, R.W], [-R.ux, -R.uy, R.D, R.W]]; let best = dirs[0], bd = 1e9;
    for (const d of dirs) { const c = carreteraCerca(R.cx + d[0] * 14, R.cy + d[1] * 14); const v = c ? c.d : 1e9; if (v < bd) { bd = v; best = d; } }
    let [fx, fy, ancho, fondo] = best;
    /* R80 (Carlos: «¿habías comprobado que ninguna casa entrara en la carretera?»): el rectángulo, más 1 m de balcones y aleros, no puede tocar ninguna calzada;
       si toca se encoge, y si ni así cabe no se viste (se queda la caja, que ya está recortada fuera de la calzada) */
    const toca = (W, D) => { const ex = W / 2 + 1, ez = D / 2 + 1, ax = -fy, ay = fx;   /* eje de la fachada (ancho) y normal (fondo) */
      for (let t = -1; t <= 1.0001; t += 0.125) for (const [u, v] of [[t * ex, ez], [t * ex, -ez], [ex, t * ez], [-ex, t * ez]]) { const X = R.cx + ax * u + fx * v, Y = R.cy + ay * u + fy * v, c = carreteraCerca(X, Y); if (c && c.sup !== 5 && c.d < c.w + 0.3) return true; }
      return false; };
    let k = 0; while (toca(ancho, fondo) && k < 6) { ancho *= 0.88; fondo *= 0.88; k++; }
    if (k === 6 || toca(ancho, fondo) || ancho < 3 || fondo < 3) { C.noVestidas = (C.noVestidas || 0) + 1; return null; }
    const sm = semillaCasa(cj), g = cj.tipo === 'bloque' ? EG.bloquePlanta(sm, cj.zona, ancho, fondo, cj.c.f) : cj.tipo === 'chalet' ? EG.chaletPlanta(sm, cj.zona, ancho, fondo, cj.c.f) : cj.tipo === 'nave' ? EG.navePlanta(sm, cj.zona, Math.max(ancho, fondo), Math.min(ancho, fondo)) : EG.casaPlanta(sm, cj.zona, ancho, fondo, cj.c.f), base = cj.c.n + 0.3;
    g.position.set(R.cx, base, -R.cy); g.rotation.y = Math.atan2(fx, -fy) + (cj.tipo === 'nave' && ancho < fondo ? Math.PI / 2 : 0); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (!MATZOC) MATZOC = new THREE.MeshLambertMaterial({ color: 0x8a8274 }); const hz = Math.max(0.3, base - cj.c.b), zc = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.1, hz, fondo + 0.1), MATZOC); zc.position.y = -hz / 2; zc.castShadow = zc.receiveShadow = true; g.add(zc);
    g.name = 'casa-vestida'; P.grupo.add(g);
    /* la caja simple de esa casa se recoge (triángulos de tamaño cero) */
    const A = P.mCasas.geometry.attributes.position, arr = A.array, i0 = cj.a * 3, i1 = cj.b * 3; cj.guardado = arr.slice(i0, i1); for (let i = i0; i < i1; i += 3) { arr[i] = arr[i0]; arr[i + 1] = arr[i0 + 1]; arr[i + 2] = arr[i0 + 2]; } A.needsUpdate = true;
    return g; }
  function desvestir(cj, g) { if (g) { g.parent && g.parent.remove(g); g.traverse(o => { if (o.geometry && o.geometry !== undefined) o.geometry.dispose(); if (o.material && o.material !== MATZOC) { const ms = Array.isArray(o.material) ? o.material : [o.material]; for (const m of ms) { if (m.map && !m.map.userData.compartida) m.map.dispose(); m.dispose(); } } }); }
    if (cj.guardado && cj.P.mCasas) { const A = cj.P.mCasas.geometry.attributes.position; A.array.set(cj.guardado, cj.a * 3); A.needsUpdate = true; } cj.guardado = null; }
  async function gestionarVestido(x, y) { if (!window.EGsim || !EGsim.casaPlanta) return; const Rv = C.VESTIR_R;
    for (const [k, o] of VES) if (Math.hypot(o.cj.x - x, o.cj.y - y) > Rv + 60 || PUE.get(o.cj.P.clave) !== o.cj.P) { desvestir(o.cj, o.g); VES.delete(k); }
    const cand = []; for (const P of PUE.values()) { if (!P.cajas || !P.mCasas) continue; for (const cj of P.cajas) if (cj.tipo && !VES.has(cj.id)) { const d = Math.hypot(cj.x - x, cj.y - y); if (d <= Rv) cand.push([d, cj]); } }
    cand.sort((a, b) => a[0] - b[0]); let n = 0, t0 = performance.now();
    for (const [, cj] of cand) { try { const g = vestirCasa(cj); VES.set(cj.id, { cj, g }); } catch (e) { C.errorVestir = String(e && e.message || e).slice(0, 200); VES.set(cj.id, { cj, g: null }); }
      if (++n >= 40 || performance.now() - t0 > 30) break; }
    C.vestidas = VES.size; }
  /* R72 (4-dic, Carlos): «el chalet de una amiga, de Nuria… me gustaría que apareciese». Carretera de Alcuneza, pasado el km 2, a la derecha según sales de Sigüenza, en la falda de El Otero. Casa del Catastro (123 m²) con tejado a dos aguas y su finca con cerca de piedra (de su mapa IGN) */
  const ESPECIALES = [{ nombre: 'chalet de Nuria', cuadro: '136_117', x: 136193.4, y: 117630.8, plantas: 1, pared: [0.93, 0.89, 0.80], teja: [0.62, 0.27, 0.18], cerca: [[136174.4,117698.4,136176.2,117697.6,998.28,998.52,0.5,0],[136176.2,117697.6,136178.0,117696.8,998.52,998.84,0.5,0],[136178.0,117696.8,136179.8,117695.9,998.84,999.0,0.5,0],[136179.8,117695.9,136181.6,117695.1,999.0,999.0,0.5,0],[136181.6,117695.1,136183.5,117694.3,999.0,999.0,0.5,0],[136183.5,117694.3,136185.3,117693.5,999.0,999.0,0.5,0],[136185.3,117693.5,136187.1,117692.7,999.0,999.15,0.5,0],[136187.1,117692.7,136188.9,117691.8,999.15,999.44,0.5,0],[136188.9,117691.8,136190.7,117691.0,999.44,999.79,0.5,0],[136190.7,117691.0,136192.5,117690.2,999.79,999.97,0.5,0],[136192.5,117690.2,136194.3,117689.4,999.97,1000.02,0.5,0],[136194.3,117689.4,136196.1,117688.6,1000.02,1000.16,0.5,0],[136196.1,117688.6,136197.9,117687.8,1000.16,1000.47,0.5,0],[136197.9,117687.8,136199.7,117686.9,1000.47,1000.82,0.5,0],[136199.7,117686.9,136201.6,117686.1,1000.82,1001.22,0.5,0],[136201.6,117686.1,136203.4,117685.3,1001.22,1001.51,0.5,0],[136203.4,117685.3,136205.2,117684.5,1001.51,1001.88,0.5,0],[136205.2,117684.5,136207.0,117683.7,1001.88,1001.99,0.5,0],[136207.0,117683.7,136208.8,117682.8,1001.99,1002.1,0.5,0],[136208.8,117682.8,136210.6,117682.0,1002.1,1002.38,0.5,0],[136210.6,117682.0,136212.4,117681.2,1002.38,1002.64,0.5,0],[136212.4,117681.2,136214.2,117680.4,1002.64,1003.2,0.5,0],[136214.2,117680.4,136216.0,117679.6,1003.2,1003.72,0.5,0],[136216.0,117679.6,136217.8,117678.7,1003.72,1004.45,0.5,0],[136217.8,117678.7,136219.7,117677.9,1004.45,1005.17,0.5,0],[136219.7,117677.9,136221.5,117677.1,1005.17,1005.42,0.5,0],[136221.5,117677.1,136223.3,117676.3,1005.42,1005.71,0.5,0],[136223.3,117676.3,136225.1,117675.5,1005.71,1006.0,0.5,0],[136225.1,117675.5,136226.9,117674.6,1006.0,1006.15,0.5,0],[136226.9,117674.6,136228.7,117673.8,1006.15,1006.64,0.5,0],[136228.7,117673.8,136230.5,117673.0,1006.64,1007.1,0.5,0],[136230.5,117673.0,136232.3,117672.2,1007.1,1007.45,0.5,0],[136232.3,117672.2,136234.1,117671.4,1007.45,1007.78,0.5,0],[136234.1,117671.4,136236.0,117670.6,1007.78,1008.0,0.5,0],[136236.0,117670.6,136237.8,117669.7,1008.0,1008.6,0.5,0],[136237.8,117669.7,136239.6,117668.9,1008.6,1009.2,0.5,0],[136239.6,117668.9,136241.4,117668.1,1009.2,1009.44,0.5,0],[136241.4,117668.1,136243.2,117667.3,1009.44,1009.67,0.5,0],[136243.2,117667.3,136245.0,117666.5,1009.67,1009.86,0.5,0],[136245.0,117666.5,136246.8,117665.6,1009.86,1010.11,0.5,0],[136246.8,117665.6,136248.6,117664.8,1010.11,1010.49,0.5,0],[136248.6,117664.8,136250.4,117664.0,1010.49,1010.82,0.5,0],[136250.4,117664.0,136252.2,117663.2,1010.82,1011.54,0.5,0],[136252.2,117663.2,136254.1,117662.4,1011.54,1012.26,0.5,0],[136254.1,117662.4,136255.9,117661.5,1012.26,1012.58,0.5,0],[136255.9,117661.5,136257.7,117660.7,1012.58,1012.91,0.5,0],[136257.7,117660.7,136259.5,117659.9,1012.91,1013.17,0.5,0],[136259.5,117659.9,136261.3,117659.1,1013.17,1013.69,0.5,0],[136261.3,117659.1,136263.1,117658.3,1013.69,1014.42,0.5,0],[136263.1,117658.3,136264.9,117657.5,1014.42,1015.14,0.5,0],[136264.9,117657.5,136266.7,117656.6,1015.14,1015.66,0.5,0],[136266.7,117656.6,136268.5,117655.8,1015.66,1016.39,0.5,0],[136268.5,117655.8,136270.3,117655.0,1016.39,1016.85,0.5,0],[136270.3,117655.0,136272.2,117654.2,1016.85,1017.25,0.5,0],[136272.2,117654.2,136274.0,117653.4,1017.25,1017.81,0.5,0],[136274.0,117653.4,136275.8,117652.5,1017.81,1018.21,0.5,0],[136275.8,117652.5,136277.6,117651.7,1018.21,1019.14,0.5,0],[136277.6,117651.7,136279.4,117650.9,1019.14,1019.8,0.5,0],[136279.4,117650.9,136278.3,117649.3,1019.8,1020.14,0.5,0],[136278.3,117649.3,136277.1,117647.7,1020.14,1020.08,0.5,0],[136277.1,117647.7,136276.0,117646.0,1020.08,1020.21,0.5,0],[136276.0,117646.0,136274.8,117644.4,1020.21,1020.35,0.5,0],[136274.8,117644.4,136273.7,117642.8,1020.35,1020.29,0.5,0],[136273.7,117642.8,136272.5,117641.2,1020.29,1020.43,0.5,0],[136272.5,117641.2,136271.4,117639.5,1020.43,1020.11,0.5,0],[136271.4,117639.5,136270.2,117637.9,1020.11,1020.25,0.5,0],[136270.2,117637.9,136269.1,117636.3,1020.25,1020.39,0.5,0],[136269.1,117636.3,136267.9,117634.7,1020.39,1020.32,0.5,0],[136267.9,117634.7,136266.8,117633.1,1020.32,1020.46,0.5,0],[136266.8,117633.1,136265.6,117631.4,1020.46,1020.6,0.5,0],[136265.6,117631.4,136264.5,117629.8,1020.6,1020.28,0.5,0],[136264.5,117629.8,136263.3,117628.2,1020.28,1020.29,0.5,0],[136263.3,117628.2,136262.2,117626.6,1020.29,1020.22,0.5,0],[136262.2,117626.6,136261.0,117625.0,1020.22,1020.38,0.5,0],[136261.0,117625.0,136259.9,117623.3,1020.38,1020.54,0.5,0],[136259.9,117623.3,136258.7,117621.7,1020.54,1020.57,0.5,0],[136258.7,117621.7,136257.6,117620.1,1020.57,1020.94,0.5,0],[136257.6,117620.1,136256.4,117618.5,1020.94,1020.92,0.5,0],[136256.4,117618.5,136255.3,117616.8,1020.92,1020.89,0.5,0],[136255.3,117616.8,136254.1,117615.2,1020.89,1020.66,0.5,0],[136254.1,117615.2,136253.0,117613.6,1020.66,1020.6,0.5,0],[136253.0,117613.6,136251.8,117612.0,1020.6,1020.74,0.5,0],[136251.8,117612.0,136250.7,117610.4,1020.74,1020.88,0.5,0],[136250.7,117610.4,136249.5,117608.7,1020.88,1020.62,0.5,0],[136249.5,117608.7,136248.4,117607.1,1020.62,1019.98,0.5,0],[136248.4,117607.1,136247.2,117605.5,1019.98,1019.83,0.5,0],[136247.2,117605.5,136246.1,117603.9,1019.83,1019.75,0.5,0],[136246.1,117603.9,136244.9,117602.3,1019.75,1019.91,0.5,0],[136244.9,117602.3,136243.8,117600.6,1019.91,1019.89,0.5,0],[136243.8,117600.6,136242.6,117599.0,1019.89,1019.95,0.5,0],[136242.6,117599.0,136241.5,117597.4,1019.95,1019.82,0.5,0],[136241.5,117597.4,136240.3,117595.8,1019.82,1019.8,0.5,0],[136240.3,117595.8,136239.2,117594.1,1019.8,1019.74,0.5,0],[136239.2,117594.1,136238.0,117592.5,1019.74,1019.48,0.5,0],[136238.0,117592.5,136236.9,117590.9,1019.48,1019.21,0.5,0],[136236.9,117590.9,136235.1,117591.7,1019.21,1018.69,0.5,0],[136235.1,117591.7,136233.3,117592.6,1018.69,1018.17,0.5,0],[136233.3,117592.6,136231.5,117593.4,1018.17,1017.91,0.5,0],[136231.5,117593.4,136229.7,117594.3,1017.91,1017.38,0.5,0],[136229.7,117594.3,136227.9,117595.1,1017.38,1017.23,0.5,0],[136227.9,117595.1,136226.1,117596.0,1017.23,1016.93,0.5,0],[136226.1,117596.0,136224.3,117596.8,1016.93,1016.4,0.5,0],[136224.3,117596.8,136222.5,117597.7,1016.4,1015.76,0.5,0],[136222.5,117597.7,136220.7,117598.5,1015.76,1015.38,0.5,0],[136220.7,117598.5,136218.9,117599.4,1015.38,1015.02,0.5,0],[136218.9,117599.4,136217.1,117600.2,1015.02,1014.68,0.5,0],[136217.1,117600.2,136215.3,117601.0,1014.68,1014.26,0.5,0],[136215.3,117601.0,136213.5,117601.9,1014.26,1013.97,0.5,0],[136213.5,117601.9,136211.7,117602.7,1013.97,1013.58,0.5,0],[136211.7,117602.7,136209.9,117603.6,1013.58,1013.2,0.5,0],[136209.9,117603.6,136208.1,117604.4,1013.2,1012.79,0.5,0],[136208.1,117604.4,136206.3,117605.3,1012.79,1012.2,0.5,0],[136206.3,117605.3,136204.5,117606.1,1012.2,1011.84,0.5,0],[136204.5,117606.1,136202.7,117607.0,1011.84,1011.62,0.5,0],[136202.7,117607.0,136200.9,117607.8,1011.62,1011.13,0.5,0],[136200.9,117607.8,136199.1,117608.7,1011.13,1010.6,0.5,0],[136199.1,117608.7,136197.3,117609.5,1010.6,1010.22,0.5,0],[136197.3,117609.5,136195.5,117610.3,1010.22,1010.11,0.5,0],[136195.5,117610.3,136193.7,117611.2,1010.11,1009.6,0.5,0],[136193.7,117611.2,136191.9,117612.0,1009.6,1008.95,0.5,0],[136191.9,117612.0,136190.1,117612.9,1008.95,1008.35,0.5,0],[136190.1,117612.9,136188.3,117613.7,1008.35,1007.95,0.5,0],[136188.3,117613.7,136186.5,117614.6,1007.95,1007.69,0.5,0],[136186.5,117614.6,136184.7,117615.4,1007.69,1007.62,0.5,0],[136184.7,117615.4,136182.9,117616.3,1007.62,1006.67,0.5,0],[136182.9,117616.3,136181.1,117617.1,1006.67,1005.84,0.5,0],[136181.1,117617.1,136179.3,117618.0,1005.84,1005.35,0.5,0],[136179.3,117618.0,136177.5,117618.8,1005.35,1005.22,0.5,0],[136177.5,117618.8,136175.7,117619.6,1005.22,1005.06,0.5,0],[136175.7,117619.6,136173.9,117620.5,1005.06,1004.74,0.5,0],[136173.9,117620.5,136172.1,117621.3,1004.74,1004.05,0.5,0],[136172.1,117621.3,136170.3,117622.2,1004.05,1003.41,0.5,0],[136170.3,117622.2,136168.5,117623.0,1003.41,1002.92,0.5,0],[136168.5,117623.0,136166.7,117623.9,1002.92,1002.68,0.5,0],[136166.7,117623.9,136164.9,117624.7,1002.68,1002.38,0.5,0],[136164.9,117624.7,136163.1,117625.6,1002.38,1002.16,0.5,0],[136163.1,117625.6,136161.3,117626.4,1002.16,1001.93,0.5,0],[136161.3,117626.4,136159.5,117627.3,1001.93,1001.63,0.5,0],[136159.5,117627.3,136157.7,117628.1,1001.63,1000.99,0.5,0],[136157.7,117628.1,136155.9,117628.9,1000.99,1000.38,0.5,0],[136155.9,117628.9,136154.1,117629.8,1000.38,1000.0,0.5,0],[136154.1,117629.8,136152.3,117630.6,1000.0,1000.0,0.5,0],[136152.3,117630.6,136150.5,117631.5,1000.0,1000.0,0.5,0],[136150.5,117631.5,136148.7,117632.3,1000.0,999.83,0.5,0],[136148.7,117632.3,136146.9,117633.2,999.83,999.49,0.5,0],[136146.9,117633.2,136145.1,117634.0,999.49,999.15,0.5,0],[136145.1,117634.0,136143.3,117634.9,999.15,998.69,0.5,0],[136143.3,117634.9,136141.5,117635.7,998.69,998.43,0.5,0],[136141.5,117635.7,136139.7,117636.6,998.43,997.94,0.5,0],[136139.7,117636.6,136137.9,117637.4,997.94,997.51,0.5,0],[136137.9,117637.4,136138.9,117639.1,997.51,997.63,1.2,0],[136138.9,117639.1,136139.9,117640.8,997.63,997.65,1.2,0],[136139.9,117640.8,136140.9,117642.5,997.65,997.76,1.2,0],[136140.9,117642.5,136142.0,117644.2,997.76,997.83,1.2,0],[136142.0,117644.2,136143.0,117645.9,997.83,998.04,1.2,0],[136143.0,117645.9,136144.0,117647.6,998.04,998.16,1.2,0],[136144.0,117647.6,136145.0,117649.3,998.16,998.32,1.2,0],[136145.0,117649.3,136146.0,117651.0,998.32,998.14,1.2,0],[136146.0,117651.0,136147.0,117652.6,998.14,998.0,1.2,0],[136147.0,117652.6,136148.0,117654.3,998.0,998.08,1.2,0],[136148.0,117654.3,136149.1,117656.0,998.08,998.07,1.2,0],[136149.1,117656.0,136150.1,117657.7,998.07,998.14,1.2,0],[136150.1,117657.7,136151.1,117659.4,998.14,998.22,1.2,0],[136151.1,117659.4,136152.1,117661.1,998.22,998.15,1.2,0],[136152.1,117661.1,136153.1,117662.8,998.15,997.97,1.2,0],[136153.1,117662.8,136154.1,117664.5,997.97,997.78,1.2,0],[136154.1,117664.5,136155.1,117666.2,997.78,997.8,1.2,0],[136155.1,117666.2,136156.1,117667.9,997.8,997.61,1.2,0],[136156.1,117667.9,136157.2,117669.6,997.61,997.43,1.2,0],[136157.2,117669.6,136158.2,117671.3,997.43,997.65,1.2,0],[136158.2,117671.3,136159.2,117673.0,997.65,997.86,1.2,0],[136159.2,117673.0,136160.2,117674.7,997.86,998.08,1.2,0],[136160.2,117674.7,136161.2,117676.4,998.08,998.23,1.2,0],[136161.2,117676.4,136162.2,117678.1,998.23,998.27,1.2,0],[136162.2,117678.1,136163.2,117679.8,998.27,998.23,1.2,0],[136163.2,117679.8,136164.3,117681.5,998.23,998.21,1.2,0],[136164.3,117681.5,136165.3,117683.1,998.21,998.15,1.2,0],[136165.3,117683.1,136166.3,117684.8,998.15,998.14,1.2,0],[136166.3,117684.8,136167.3,117686.5,998.14,998.02,1.2,0],[136167.3,117686.5,136168.3,117688.2,998.02,998.02,1.2,0],[136168.3,117688.2,136169.3,117689.9,998.02,997.88,1.2,0],[136169.3,117689.9,136170.3,117691.6,997.88,998.0,1.2,1],[136170.3,117691.6,136171.4,117693.3,998.0,998.2,1.2,1],[136171.4,117693.3,136172.4,117695.0,998.2,998.4,1.2,0],[136172.4,117695.0,136173.4,117696.7,998.4,998.31,1.2,0],[136173.4,117696.7,136174.4,117698.4,998.31,998.28,1.2,0]] }];
  async function hacerPueblo(P) { if (!G) return; const { matCalle, matBordillo, matT, matV, matP, TONO, ESTILO, matF, matR, matR2, ATL, matToldo, matBar, matLosa } = materialesPueblo(); C.pueblosG = C.pueblosG || new THREE.Group(); C.pueblosG.name = 'pueblos'; if (!C.pueblosG.parent) G.add(C.pueblosG);
    for (const c of (P.casas || [])) { if (!c.p || !c.p.length) continue; let x = 0, y = 0; for (const q of c.p) { x += q[0] / c.p.length; y += q[1] / c.p.length; } const k = Math.floor(x / 60) + '_' + Math.floor(y / 60); C._pcen.set(k, (C._pcen.get(k) || 0) + 1); }
    /* 6-dic (Carlos: «la iglesia de Ventosilla está hundida… en esta parte no hay pavimento en la realidad»): zonas sin pavimento (vuelve a ser suelo de tierra/hierba) */
    if (P.tp && M) { const SINPAV = [[41.183916, -3.689843, 24]]; for (const [la, lo, r] of SINPAV) { const zx = (lo - M.origen[1]) * M.kx, zy = (la - M.origen[0]) * M.ky;
        for (let j = Math.max(0, Math.floor(zy - r - P.y0)); j <= Math.min(P.ny - 1, Math.ceil(zy + r - P.y0)); j++) for (let i = Math.max(0, Math.floor(zx - r - P.x0)); i <= Math.min(P.nx - 1, Math.ceil(zx + r - P.x0)); i++) if (Math.hypot(P.x0 + i - zx, P.y0 + j - zy) <= r) P.tp[j * P.nx + i] = 0; } }
    (C._PDAT = C._PDAT || new Map()).set(P.clave, P); try { if (window.ARBOLES_REPLANTAR) ARBOLES_REPLANTAR(P.x0 - 30, P.y0 - 30, P.x0 + P.nx + 30, P.y0 + P.ny + 30); } catch (e) {}   /* 8-dic: los árboles del campo que ya estuvieran plantados aquí, fuera */   /* el suelo de cada pueblo, para posar los monumentos encima (C.sueloVis) */
    P.grupo = new THREE.Group(); P.grupo.name = 'pueblo ' + P.clave; C.pueblosG.add(P.grupo); const E = ESTILO[P.estilo] || ESTILO.campina;
    /* R73 (dientes de sierra junto a la calle): el último metro del parche baja a juntarse con el terreno general (el mismo cálculo que su malla de 5 m),
       en vez de cortarse en vertical en escalera de 1 m. Sólo baja, nunca sube: no puede tapar ni pared ni calzada */
    const HB = new Float32Array(P.nx * P.ny).fill(NaN);
    try { const gC = await rejilla('c' + P.clave), [cix, ciy] = P.clave.split('_').map(Number);
      if (gC) { const memo = new Map(), nodo = (a, b) => { a = Math.max(0, Math.min(200, a)); b = Math.max(0, Math.min(200, b)); const kk = b * 201 + a; let h = memo.get(kk); if (h === undefined) { h = plegar(cix * 1000 + a * 5, ciy * 1000 + b * 5, gC.z[kk]); memo.set(kk, h); } return h; };
        const base = (x, y) => { const u = (x - cix * 1000) / 5, v = (y - ciy * 1000) / 5, i = Math.floor(u), j = Math.floor(v), fx = u - i, fy = v - j, ha = nodo(i, j), hb = nodo(i + 1, j), hc = nodo(i, j + 1), hd = nodo(i + 1, j + 1);
          return fx + fy <= 1 ? ha + (hb - ha) * fx + (hc - ha) * fy : hd + (hc - hd) * (1 - fx) + (hb - hd) * (1 - fy); };
        const D = new Uint8Array(P.nx * P.ny); let frente = [];   /* distancia (en celdas, hasta 3) al borde del parche */
        for (let j = 0; j < P.ny; j++) for (let i = 0; i < P.nx; i++) { const k = j * P.nx + i; if (P.h[k] < 0) continue; let borde = i === 0 || j === 0 || i === P.nx - 1 || j === P.ny - 1;
          if (!borde) for (let dj = -1; dj <= 1 && !borde; dj++) for (let di = -1; di <= 1; di++) if (P.h[k + dj * P.nx + di] < 0) { borde = true; break; }
          if (borde) { D[k] = 1; frente.push(k); } }
        for (let r = 2; r <= 1; r++) { const sig = []; for (const k of frente) { const i = k % P.nx, j = (k - i) / P.nx; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= P.nx || jj >= P.ny) continue; const q = jj * P.nx + ii; if (P.h[q] >= 0 && !D[q]) { D[q] = r; sig.push(q); } } } frente = sig; }
        for (let k = 0; k < D.length; k++) { if (!D[k] || P.tp[k]) continue; const i = k % P.nx, j = (k - i) / P.nx, hb = base(P.x0 + i, P.y0 + j), hp = P.zbase + P.h[k] / 20, t = (D[k] - 1) / 3, h = hb + (hp - hb) * t; if (h < hp - 0.05) HB[k] = h; } } } catch (e) {}
    /* 7-dic (Carlos: «quitar zona gris de los pueblos»): casi todo el suelo del pueblo venía marcado como acera (en Sigüenza, 61 ha de un cuadro de 1 km²). Fuera de Madrid,
       la acera se queda solo a menos de 4 m de una calle; el resto vuelve a ser suelo (tierra y hierba). Las plazas y las calles no se tocan */
    if (C.ZONA_GRIS_FUERA !== false && !/^mad/.test(P.estilo || '') && !P.grisQuitado) { P.grisQuitado = true; const nx = P.nx, ny = P.ny, Dd = new Uint8Array(P.tp.length); let fr = [];
      for (let k = 0; k < P.tp.length; k++) if (P.tp[k] === 1 || P.tp[k] === 3) { Dd[k] = 1; fr.push(k); }
      for (let r = 2; r <= 5 && fr.length; r++) { const sg = []; for (const k of fr) { const i = k % nx, j = (k - i) / nx; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue; const q = jj * nx + ii; if (!Dd[q]) { Dd[q] = r; sg.push(q); } } } fr = sg; }
      const grande = (P.casas ? P.casas.length : 0) >= 200; P.patio = grande ? new Uint8Array(P.tp.length) : null; P.conv = [];   /* 7-dic (Carlos): en los pueblos grandes, patios de tierra y grava; en los pequeños, tierra con matas y espigas */
      for (let k = 0; k < P.tp.length; k++) if (P.tp[k] === 2 && !Dd[k]) { P.tp[k] = 0; if (grande) P.patio[k] = 1; else P.conv.push(k); } }
    /* 5-dic (Carlos: acera más alta que la calzada): a menos de 3 m del borde de la calzada, el pavimento del pueblo a la altura de la carretera DIBUJADA + 12 cm */
    /* 6-dic (Carlos: «el pavimento ya no cruza la carretera pero no queda recto»): junto a la calzada asfaltada el pavimento llega SIEMPRE hasta la carretera (también donde la rejilla del pueblo
       dejaba hueco) y, bajo el borde de la calzada, 5 cm por debajo de ella: el borde que se ve es el de la carretera, recto. Los caminos de tierra y grava no llevan pavimento encima */
    try { const T0 = P.tp.slice(), pav = (i, j) => { for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < P.nx && jj < P.ny && T0[jj * P.nx + ii]) return true; } return false; };
      for (let k = 0; k < P.h.length; k++) { if (P.h[k] < 0) continue; const i = k % P.nx, j = (k - i) / P.nx, c = carreteraCerca(P.x0 + i, P.y0 + j); if (!c || c.sup === 5 || c.d >= c.w + 3) continue;
        if (c.sup === 2 || c.sup === 4) { if (T0[k] && c.d < c.w + 1.2) { P.tp[k] = 0; HB[k] = c.z - 0.15; } else if (T0[k]) HB[k] = c.z + 0.12; continue; }
        if (c.d < c.w + 2) { if (!T0[k] && !pav(i, j) && (C.ACERA_1M !== false || c.d >= c.w + 1.3)) continue; P.tp[k] = 1;   /* 11-dic: sobre la hierba ya no se fuerzan cuadritos (hacían la escalera); la acera de 1 m la pone la franja continua */   /* 9-dic tarde (Carlos: «en pueblos todo el borde de la carretera, 1 metro real, como acera y continuo siguiendo el contorno»): el primer metro largo junto a la calzada asfaltada, siempre pavimento */ HB[k] = c.d < c.w + 0.5 ? c.z - 0.05 : c.z + 0.12; } else if (T0[k]) HB[k] = c.z + 0.12; } } catch (e) {}
    /* 7-dic tarde (Carlos: «en la zona de la catedral el terreno pavimentado… hay saltos»; «pasada la catedral pasa lo mismo»): pasada la franja de 3 m junto a la calzada, el suelo del pueblo volvía de golpe a su altura
       y quedaba un escalón dentado (rejilla de 1 m). Ahora baja o sube en rampa suave durante 8 m; si la diferencia pasa de 3 m es un talud de verdad y se deja */
    /* 7-dic tarde (Carlos: «sigue igual»): entre la rejilla del pueblo y la calzada quedaban celdas VACÍAS (2.386 en el centro de Sigüenza) por donde asomaba el terreno de debajo, marrón y dentado.
       Se rellenan a la altura de la calzada si tienen suelo del pueblo alrededor (no se alarga el pueblo por las carreteras de fuera) */
    /* 7-dic noche (Carlos: el empedrado de la explanada de la catedral se metía en la fachada del edificio): planta de cada casa con 1,5 m de margen; ni el relleno de huecos ni la rampa tocan esas celdas */
    const CASA = new Uint8Array(P.h.length); try { const MZc = zonasMonumento(), FPZc = P.casas.filter(c => /^FIJA/.test(c.m) && c.p && c.p.length > 2).map(c => { let cx = 0, cy = 0; for (const q of c.p) { cx += q[0] / c.p.length; cy += q[1] / c.p.length; } return { p: c.p, cx, cy }; });
      const dentroFc = (f, x, y) => { const p = f.p; let ins = false, dm = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins; const dx = xj - xi, dy = yj - yi, l2 = dx * dx + dy * dy || 1; let t = ((x - xi) * dx + (y - yi) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; dm = Math.min(dm, Math.hypot(x - xi - dx * t, y - yi - dy * t)); } return ins || dm < 3; };
      for (const cs of (P.casas || [])) { const p = cs.p; if (!p || p.length < 3) continue;
        /* 9-dic (Carlos, cabecera de la catedral): las casas que NO se dibujan porque ahí va el monumento (mismo criterio que al dibujarlas) no protegen su explanada: su hoyo se puede rellenar */
        if (/^FIJA/.test(cs.m || '') && MZc.length) { let mx = 0, my = 0; for (const q of p) { mx += q[0] / p.length; my += q[1] / p.length; } if (MZc.some(z => Math.hypot(z[0] - mx, z[1] - my) < z[2])) continue; }   /* la planta fija de la catedral es mayor que su modelo: su borde se puede suavizar */
        if (!/^FIJA/.test(cs.m) && MZc.length) { let mx = 0, my = 0; for (const q of p) { mx += q[0] / p.length; my += q[1] / p.length; } if (/^FALTA:castillo/.test(cs.m || '') && MZc.some(z => Math.hypot(z[0] - mx, z[1] - my) < z[2] + 60)) continue;   /* «FALTA:castillo genérico» (partes del conjunto de la catedral) no se dibujan: ahí va el modelo */ if (MZc.some(z => Math.hypot(z[0] - mx, z[1] - my) < z[2] && (!FPZc.some(f => Math.hypot(f.cx - z[0], f.cy - z[1]) < z[2]) || FPZc.some(f => dentroFc(f, mx, my))))) continue; } let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of p) { a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); }
        const i0 = Math.max(0, Math.floor(a0 - P.x0) - 2), i1 = Math.min(P.nx - 1, Math.ceil(a1 - P.x0) + 2), j0 = Math.max(0, Math.floor(b0 - P.y0) - 2), j1 = Math.min(P.ny - 1, Math.ceil(b1 - P.y0) + 2);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = P.x0 + i + 0.5, y = P.y0 + j + 0.5; let dentro = false, dm = 1e9; for (let a = 0, bb = p.length - 1; a < p.length; bb = a++) { const [xa, ya] = p[a], [xb, yb] = p[bb]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) dentro = !dentro;
            const dx = xb - xa, dy = yb - ya, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - xa) * dx + (y - ya) * dy) / l2)); dm = Math.min(dm, Math.hypot(x - xa - dx * t, y - ya - dy * t)); }
          if (dentro || dm < 1.5) CASA[j * P.nx + i] = 1; } } } catch (e) {}
    try { const H0 = P.h.slice(); let nH = 0; for (let k = 0; k < P.h.length; k++) { if (H0[k] >= 0 || CASA[k]) continue; const i = k % P.nx, j = (k - i) / P.nx; let vec = 0; for (let b = -6; b <= 6; b += 2) for (let a = -6; a <= 6; a += 2) { const ii = i + a, jj = j + b; if (ii >= 0 && jj >= 0 && ii < P.nx && jj < P.ny && H0[jj * P.nx + ii] >= 0) vec++; } if (vec < 8) continue;
        const c = carreteraCerca(P.x0 + i, P.y0 + j); if (!c || c.sup === 5 || c.sup === 2 || c.sup === 4 || c.d >= c.w + 3 || c.d <= c.w - 0.1) continue; const z = c.d < c.w + 0.5 ? c.z - 0.05 : c.z + 0.12;   /* 14-dic: bajo la calzada no se rellena (ver despejarCalzadas) */ P.h[k] = Math.max(0, Math.round((z - P.zbase) * 20)); HB[k] = z; nH++; } P.huecos = nH; } catch (e) { C.errorHuecos = String(e).slice(0, 200); }
    /* 9-dic, 11:50 (Carlos, fotos alrededor de la catedral: terrazas de pavimento a otra altura con el borde cortado): las piezas del Catastro que no se dibujan porque ahí va un monumento
       dejaban su explanada y su talud (más altos o más bajos que la calle). En su planta y 8 m alrededor (sin tocar calzadas ni casas dibujadas) se borra esa altura y se rellena
       suavemente desde el suelo de alrededor (relajación: cada celda, la media de sus cuatro vecinas, 400 pasadas) */
    try { const MZr = zonasMonumento(); let nR2 = 0; const OCU = [];
      for (const cs of (P.casas || [])) { const p = cs.p; if (!p || p.length < 3) continue; const fija = /^FIJA/.test(cs.m || ''); let mx = 0, my = 0; for (const q of p) { mx += q[0] / p.length; my += q[1] / p.length; }
        if (MZr.some(z => Math.hypot(z[0] - mx, z[1] - my) < z[2]) || (/^FALTA:castillo/.test(cs.m || '') && MZr.some(z => Math.hypot(z[0] - mx, z[1] - my) < z[2] + 60))) { p.__fija = fija; OCU.push(p); } }
      if (OCU.length) { const DES = new Uint8Array(P.h.length); let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
        for (const p of OCU) { let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of p) { a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); }
          const ia = Math.max(1, Math.floor(a0 - P.x0) - 9), ib = Math.min(P.nx - 2, Math.ceil(a1 - P.x0) + 9), ja = Math.max(1, Math.floor(b0 - P.y0) - 9), jb = Math.min(P.ny - 2, Math.ceil(b1 - P.y0) + 9);
          for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) { const k = j * P.nx + i; if (P.h[k] < 0 || CASA[k] || DES[k]) continue; const x = P.x0 + i + 0.5, y = P.y0 + j + 0.5; let dentro = false, dm = 1e9;
            for (let a = 0, bb = p.length - 1; a < p.length; bb = a++) { const [xa, ya] = p[a], [xb, yb] = p[bb]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) dentro = !dentro; const dx = xb - xa, dy = yb - ya, l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - xa) * dx + (y - ya) * dy) / l2)); dm = Math.min(dm, Math.hypot(x - xa - dx * t, y - ya - dy * t)); }
            if (!dentro && dm > 8) continue; if (p.__fija && dentro && dm > 10) continue; const c = carreteraCerca(P.x0 + i, P.y0 + j); if (c && c.sup !== 5 && c.d < c.w + 2) continue; DES[k] = 1; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); } }
        if (i1 >= 0) { const Z = new Float32Array(P.h.length); for (let k = 0; k < P.h.length; k++) Z[k] = P.zbase + P.h[k] / 20;
          for (let it = 0; it < 400; it++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * P.nx + i; if (!DES[k]) continue; let sm = 0, n = 0; for (const kk of [k - 1, k + 1, k - P.nx, k + P.nx]) if (P.h[kk] >= 0) { sm += Z[kk]; n++; } if (n) Z[k] = sm / n; }
          for (let k = 0; k < P.h.length; k++) if (DES[k]) { P.h[k] = Math.max(0, Math.round((Z[k] - P.zbase) * 20)); nR2++; } } }
      P.rellenoMon = nR2; } catch (e) { C.errorRellenoMon = String(e).slice(0, 200); }
    /* 16-dic (Carlos: «pondría una explanada recta donde está la catedral y luego dos planos inclinados desde los márgenes de la carretera hasta los márgenes donde apoya la catedral»):
       EXPLANADA DE LA CATEDRAL DE SIGÜENZA. Un rectángulo llano bajo el modelo (su caja, más 2 m) a la altura media del suelo que tenía; alrededor, hasta 30 m, un plano inclinado que acaba
       justo en el borde de la calzada más cercana y a su altura (antes acababa en el terreno viejo y dejaba escalón contra la calle). Donde no hay calle cerca, vuelve al terreno que había.
       Junto a casas vecinas se apaga (su suelo no se mueve). Se apaga con C5.CATEDRAL_PLANO = false (y la catedral vuelve a su sitio) */
    try { if (C.CATEDRAL_PLANO !== false && C.CATEDRAL_LLANA !== false) { const Sc = (listaMon() || []).find(q => q.id === 'catedralSig');
        if (Sc && Sc.x > P.x0 - 160 && Sc.x < P.x0 + P.nx + 160 && Sc.y > P.y0 - 160 && Sc.y < P.y0 + P.ny + 160) { const nx = P.nx, ny = P.ny, M2 = 2, RR = 30;
          const rx0 = Sc.x - 60 - M2, rx1 = Sc.x + 37 + M2, ry0 = Sc.y - 41 - M2, ry1 = Sc.y + 34 + M2; C._catRect = [rx0, rx1, ry0, ry1];   /* caja del modelo medida (v324): x −60…+37, y −41…+34 */
          const dRect = (x, y) => Math.hypot(Math.max(rx0 - x, 0, x - rx1), Math.max(ry0 - y, 0, y - ry1));
          if (C._catZ0 == null) { const zs = []; for (let y = ry0; y <= ry1; y += 2) for (let x = rx0; x <= rx1; x += 2) { const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i < 0 || j < 0 || i >= nx || j >= ny) continue; const k = j * nx + i; if (P.h[k] >= 0 && HB[k] !== HB[k]) zs.push(P.zbase + P.h[k] / 20); }
            if (zs.length > 200) { zs.sort((p, q) => p - q); C._catZ0 = zs[zs.length >> 1]; C._catZinfo = { n: zs.length, min: zs[0], max: zs[zs.length - 1], z0: C._catZ0 }; } }
          if (C._catZ0 != null) { const Z0 = C._catZ0; let nC = 0, nRamp = 0, empin = 0;
            const Dc = new Uint8Array(P.h.length); { let f3 = []; for (let k = 0; k < CASA.length; k++) { if (!CASA[k]) continue; const x = P.x0 + k % nx, y = P.y0 + ((k - k % nx) / nx); if (dRect(x, y) <= 0.5) continue; Dc[k] = 1; f3.push(k); }
              for (let r = 2; r <= 9 && f3.length; r++) { const sg = []; for (const k of f3) { const i = k % nx, j = (k - i) / nx; if (i > 0 && !Dc[k - 1]) { Dc[k - 1] = r; sg.push(k - 1); } if (i < nx - 1 && !Dc[k + 1]) { Dc[k + 1] = r; sg.push(k + 1); } if (j > 0 && !Dc[k - nx]) { Dc[k - nx] = r; sg.push(k - nx); } if (j < ny - 1 && !Dc[k + nx]) { Dc[k + nx] = r; sg.push(k + nx); } } f3 = sg; } }
            const i0 = Math.max(0, Math.floor(rx0 - RR - P.x0)), i1 = Math.min(nx - 1, Math.ceil(rx1 + RR - P.x0)), j0 = Math.max(0, Math.floor(ry0 - RR - P.y0)), j1 = Math.min(ny - 1, Math.ceil(ry1 + RR - P.y0));
            const NZ = new Float32Array((i1 - i0 + 1) * (j1 - j0 + 1)).fill(NaN);
            for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (P.h[k] < 0 || HB[k] === HB[k]) continue; if (CASA[k] && dRect(P.x0 + i, P.y0 + j) > 0.5) continue;
              const x = P.x0 + i, y = P.y0 + j, d = dRect(x, y); if (d > RR) continue; const z = P.zbase + P.h[k] / 20; let zn;
              if (d <= 0) zn = Z0;
              else { const c = carreteraCerca(x, y); const e = c && c.sup !== 2 && c.sup !== 4 && c.sup !== 5 ? Math.max(0, c.d - c.w - 0.3) : 1e9;
                if (c && c.d - c.w < 2.3) { if (CASA[k]) continue; zn = c.z + 0.12; } else if (e < RR) { const e2 = Math.max(0, e - 2.0), t = d / (d + e2); zn = Z0 * (1 - t) + (c.z + 0.12) * t; nRamp++; }   /* la acera (2 m) a la altura de la calle; la rampa empieza en su borde */ else { let t = Math.min(1, d / RR); t = t * t * (3 - 2 * t); zn = Z0 * (1 - t) + z * t; } }
              if (Dc[k]) { const u = Math.max(0, Math.min(1, (Dc[k] - 2) / 7)), w = u * u * (3 - 2 * u); zn = z * (1 - w) + zn * w; }
              NZ[(j - j0) * (i1 - i0 + 1) + (i - i0)] = zn; }
            const W = i1 - i0 + 1; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const zn = NZ[(j - j0) * W + (i - i0)]; if (zn !== zn) continue; const k = j * nx + i, z = P.zbase + P.h[k] / 20; if (Math.abs(zn - z) < 0.03) continue;
              if (i > i0) { const zv = NZ[(j - j0) * W + (i - 1 - i0)]; if (zv === zv && Math.abs(zv - zn) > 0.45) empin++; } P.h[k] = Math.max(0, Math.round((zn - P.zbase) * 20)); nC++; }
            P.catedralLlana = nC; C._catPlano = { celdas: nC, rampaACalle: nRamp, empinadas: empin, z0: +Z0.toFixed(2), caja: [Math.round(rx0), Math.round(rx1), Math.round(ry0), Math.round(ry1)] }; } } } } catch (e) { C.errorCatedral = String(e).slice(0, 200); }
    /* 9-dic (Carlos, dibujo en rojo junto a la cabecera de la catedral de Sigüenza: «dos trozos de pavimento flotando»): medido, dos canales de ~10 m hundidos 3,4 m (1.005,3 m) entre suelo a la altura de la calle (1.008,7 m): explanadas de edificios del Catastro que no se dibujan porque ahí va el modelo de la catedral. Junto a los monumentos colocados a mano, una celda sin casa más de 1,5 m por debajo de sus dos lados (este y oeste, a menos de 12 m) toma la altura que le toca entre ellos */
    try { const MS = (listaMon() || []).filter(S => S.abs || S.id === 'catedralSig' || S.id === 'castilloSig'); let nP = 0;
      for (const S of MS) { if (S.x < P.x0 - 120 || S.x > P.x0 + P.nx + 120 || S.y < P.y0 - 120 || S.y > P.y0 + P.ny + 120) continue; const i0 = Math.max(1, Math.floor(S.x - P.x0 - 110)), i1 = Math.min(P.nx - 2, Math.ceil(S.x - P.x0 + 110)), j0 = Math.max(1, Math.floor(S.y - P.y0 - 110)), j1 = Math.min(P.ny - 2, Math.ceil(S.y - P.y0 + 110));
        const z = k => P.zbase + P.h[k] / 20, nuevo = [];
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * P.nx + i; if (P.h[k] < 0 || CASA[k]) continue; const zk = z(k); let a = -1, b = -1;
          for (let d = 1; d <= 12; d++) { const kk = k - d; if (i - d < 0 || P.h[kk] < 0) break; if (z(kk) > zk + 1.5) { a = d; break; } }
          if (a < 0) continue; for (let d = 1; d <= 12; d++) { const kk = k + d; if (i + d >= P.nx || P.h[kk] < 0) break; if (z(kk) > zk + 1.5) { b = d; break; } }
          if (b < 0) continue; const za = z(k - a), zb = z(k + b), zi = za + (zb - za) * a / (a + b); nuevo.push([k, zi]); }
        for (const [k, zi] of nuevo) { P.h[k] = Math.max(0, Math.round((zi - P.zbase) * 20)); nP++; } }
      P.pozosMon = nP; } catch (e) { C.errorPozos = String(e).slice(0, 200); }
    try { let nR = 0; for (let k = 0; k < P.h.length; k++) { if (P.h[k] < 0 || HB[k] === HB[k] || CASA[k]) continue; const i = k % P.nx, j = (k - i) / P.nx, c = carreteraCerca(P.x0 + i, P.y0 + j); if (!c || c.sup === 5 || c.sup === 2 || c.sup === 4 || c.d >= c.w + TALUD + 3) continue;
        const zt = P.zbase + P.h[k] / 20, zr = c.d < c.w + 0.5 ? c.z - 0.05 : c.z + 0.12;   /* bajo el borde de la calzada, 5 cm por debajo del asfalto */ let z = zt;
        if (c.d < c.w + 11 && Math.abs(zt - zr) <= 3) { let t = Math.max(0, Math.min(1, (c.d - c.w - 2.5) / 8)); t = t * t * (3 - 2 * t); z = zr * (1 - t) + zt * t; }
        /* 7-dic tarde (Carlos: «sigue sin ajustarse donde quitaste el pavimento»): donde la carretera va en terraplén, el terreno de fuera sube con él en 14 m y asomaba por encima del suelo del pueblo (franja marrón): el suelo del pueblo nunca por debajo de ese terraplén */
        const g = plegarCarretera(P.x0 + i, P.y0 + j, zt); if (g > z) z = Math.min(g + 0.04, c.d < c.w + 0.5 ? c.z - 0.05 : g + 0.04); if (z !== zt) { HB[k] = z; nR++; } } P.rampa = nR; } catch (e) { C.errorRampa = String(e).slice(0, 200); }
    /* 9-dic, 12:05 (Carlos, foto junto al muro sur de la catedral: losa de pavimento a otra altura): medido, junto a la calle el pavimento sube a la calzada (1.008,2 m) y a 1-3 m cae de golpe a la plaza (1.006,3 m).
       Alrededor de los monumentos colocados a mano (radio + 60 m), cada escalón de más de 1 m entre celdas del suelo (sin casas dibujadas) se convierte en rampa: las celdas a menos de 6 m
       del escalón se rellenan desde las de alrededor (cada una, la media de sus cuatro vecinas, 300 pasadas); la calzada y las casas no se tocan */
    try { const MZe = zonasMonumento(); const alt0 = k => HB[k] === HB[k] ? HB[k] : P.zbase + P.h[k] / 20; const cerca = (i, j) => MZe.some(z => Math.hypot(z[0] - (P.x0 + i), z[1] - (P.y0 + j)) < z[2] + 60);
      const ESC = new Uint8Array(P.h.length); let hay = false;
      for (let j = 1; j < P.ny - 1; j++) for (let i = 1; i < P.nx - 1; i++) { const k = j * P.nx + i; if (P.h[k] < 0 || CASA[k]) continue; for (const kk of [k + 1, k + P.nx]) { if (P.h[kk] < 0 || CASA[kk]) continue; if (Math.abs(alt0(k) - alt0(kk)) > 1 && cerca(i, j)) { ESC[k] = 1; ESC[kk] = 1; hay = true; } } }
      if (hay) { const DES = new Uint8Array(P.h.length); let i0 = 1e9, i1 = -1, j0 = 1e9, j1 = -1;
        for (let j = 1; j < P.ny - 1; j++) for (let i = 1; i < P.nx - 1; i++) { if (!ESC[j * P.nx + i]) continue; for (let b = -6; b <= 6; b++) for (let a = -6; a <= 6; a++) { const ii = i + a, jj = j + b; if (ii < 1 || jj < 1 || ii >= P.nx - 1 || jj >= P.ny - 1) continue; const kk = jj * P.nx + ii; if (DES[kk] || P.h[kk] < 0 || CASA[kk] || a * a + b * b > 36) continue;
            const c = carreteraCerca(P.x0 + ii, P.y0 + jj); if (c && c.sup !== 5 && c.d < c.w + 0.5) continue; DES[kk] = 1; i0 = Math.min(i0, ii); i1 = Math.max(i1, ii); j0 = Math.min(j0, jj); j1 = Math.max(j1, jj); } }
        const Z = new Float32Array(P.h.length); for (let k = 0; k < P.h.length; k++) if (P.h[k] >= 0) Z[k] = alt0(k);
        for (let it = 0; it < 300; it++) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * P.nx + i; if (!DES[k]) continue; let sm = 0, n = 0; for (const kk of [k - 1, k + 1, k - P.nx, k + P.nx]) if (P.h[kk] >= 0) { sm += Z[kk]; n++; } if (n) Z[k] = sm / n; }
        let nE = 0; for (let k = 0; k < P.h.length; k++) if (DES[k]) { HB[k] = Z[k]; nE++; } P.escalonesMon = nE; } } catch (e) { C.errorEscalones = String(e).slice(0, 200); }   /* 15-dic noche (Carlos: «el pavimentado no es realista y en algunos sitios no se ha reproducido»; «desde la carretera tirar un plano hasta el edificio»): SUELO URBANO.
     Fuera de Madrid, todo el suelo del pueblo a menos de 14 m de una casa es pavimento (antes: hierba entre la acera y las fachadas). Se apaga con C5.SUELO_URBANO = false */
  try { if (C.SUELO_URBANO !== false && !enMadrid(P.x0 + P.nx / 2, P.y0 + P.ny / 2)) { const nx = P.nx, ny = P.ny, D = new Uint8Array(P.h.length); let fr = [];
      /* 16-dic (Carlos, salida de Sigüenza: pavimento metido en el campo junto a naves y casas sueltas): el suelo urbano nace sólo de casas que tienen al menos otras 3 a menos de 40 m, nunca de naves ni granjas. Se apaga con C5.SUELO_SOLO_GRUPOS = false */
      if (C.SUELO_SOLO_GRUPOS !== false && P.casas && P.casas.length) { const cs2 = []; for (const c of P.casas) { if (!c.p || c.p.length < 3) continue; let mx = 0, my = 0, a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of c.p) { mx += q[0] / c.p.length; my += q[1] / c.p.length; a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); } cs2.push({ c, mx, my, a0, a1, b0, b1, nave: /^(naves|granja)/.test(String(c.m0 || c.m || '')) }); }
        let nSi = 0, nNo = 0; for (const o of cs2) { if (o.nave) { nNo++; continue; } let vec = 0; for (const q of cs2) { if (q === o || q.nave) continue; if (Math.abs(q.mx - o.mx) < 40 && Math.abs(q.my - o.my) < 40 && Math.hypot(q.mx - o.mx, q.my - o.my) < 40 && ++vec >= 3) break; } if (vec < 3) { nNo++; continue; } nSi++;
          const i0 = Math.max(0, Math.floor(o.a0 - 2 - P.x0)), i1 = Math.min(nx - 1, Math.ceil(o.a1 + 2 - P.x0)), j0 = Math.max(0, Math.floor(o.b0 - 2 - P.y0)), j1 = Math.min(ny - 1, Math.ceil(o.b1 + 2 - P.y0)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (CASA[k] && !D[k]) { D[k] = 1; fr.push(k); } } }
        P.sueloGrupos = { si: nSi, no: nNo }; }
      else for (let k = 0; k < CASA.length; k++) if (CASA[k]) { D[k] = 1; fr.push(k); }
      /* 15-dic noche (Carlos: «todo pinta bien menos la catedral»): en los pueblos grandes, la planta de los monumentos también cuenta como casa para el suelo urbano (se apaga con C5.SUELO_MONUMENTO = false) */
      let nMon = 0; if (C.SUELO_MONUMENTO !== false && (P.casas ? P.casas.length : 0) >= 200) { const MZu = zonasMonumento(); for (const cs of (P.casas || [])) { const p = cs.p; if (!p || p.length < 3) continue; let mx = 0, my = 0, a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const q of p) { mx += q[0] / p.length; my += q[1] / p.length; a0 = Math.min(a0, q[0]); a1 = Math.max(a1, q[0]); b0 = Math.min(b0, q[1]); b1 = Math.max(b1, q[1]); }
          if (!MZu.some(z => Math.hypot(z[0] - mx, z[1] - my) < z[2] + 60)) continue; const i0 = Math.max(0, Math.floor(a0 - P.x0)), i1 = Math.min(nx - 1, Math.ceil(a1 - P.x0)), j0 = Math.max(0, Math.floor(b0 - P.y0)), j1 = Math.min(ny - 1, Math.ceil(b1 - P.y0));
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * nx + i; if (D[k]) continue; const x = P.x0 + i + 0.5, y = P.y0 + j + 0.5; let dentro = false; for (let a = 0, bb = p.length - 1; a < p.length; bb = a++) { const [xa, ya] = p[a], [xb, yb] = p[bb]; if ((ya > y) !== (yb > y) && x < (xb - xa) * (y - ya) / (yb - ya) + xa) dentro = !dentro; } if (dentro) { D[k] = 1; fr.push(k); nMon++; } } } }
      const semillas = fr.slice();
      const RU = C.SUELO_URBANO_R || 14; for (let r = 2; r <= RU + 1 && fr.length; r++) { const sg = []; for (const k of fr) { const i = k % nx, j = (k - i) / nx; if (i > 0 && !D[k - 1]) { D[k - 1] = r; sg.push(k - 1); } if (i < nx - 1 && !D[k + 1]) { D[k + 1] = r; sg.push(k + 1); } if (j > 0 && !D[k - nx]) { D[k - nx] = r; sg.push(k - nx); } if (j < ny - 1 && !D[k + nx]) { D[k + nx] = r; sg.push(k + nx); } } fr = sg; }
      let nPav = 0, nSin = 0, nYa = 0; for (let k = 0; k < D.length; k++) { if (!D[k]) continue; if (P.h[k] < 0) { nSin++; continue; } if (P.tp[k]) { nYa++; continue; } const c = carreteraCerca(P.x0 + k % nx, P.y0 + ((k - k % nx) / nx)); if (c && (c.sup === 2 || c.sup === 4 || c.sup === 5 || c.d < c.w)) continue; P.tp[k] = 3; if (P.patio) P.patio[k] = 0; nPav++; }
      /* 15-dic noche (Carlos: «tienes terreno sin allanar, imagino que es porque las casas están lejos»): la franja entre la calzada asfaltada y las casas, pavimento aunque la casa esté hasta a 40 m,
         si la calzada queda a menos de 14 m de su borde (se apaga con C5.SUELO_FRANJA = false) */
      let nFr = 0; if (C.SUELO_FRANJA !== false) { const D2 = new Uint8Array(P.h.length); let f2 = semillas; for (const k of f2) D2[k] = 1; for (let r = 2; r <= 41 && f2.length; r++) { const sg = []; for (const k of f2) { const i = k % nx, j = (k - i) / nx; if (i > 0 && !D2[k - 1]) { D2[k - 1] = r; sg.push(k - 1); } if (i < nx - 1 && !D2[k + 1]) { D2[k + 1] = r; sg.push(k + 1); } if (j > 0 && !D2[k - nx]) { D2[k - nx] = r; sg.push(k - nx); } if (j < ny - 1 && !D2[k + nx]) { D2[k + nx] = r; sg.push(k + nx); } } f2 = sg; }
        for (let k = 0; k < D2.length; k++) { if (!D2[k] || D[k] || P.h[k] < 0 || P.tp[k]) continue; const c = carreteraCerca(P.x0 + k % nx, P.y0 + ((k - k % nx) / nx)); if (!c || c.sup === 2 || c.sup === 4 || c.sup === 5 || c.d < c.w || c.d > c.w + 14) continue; P.tp[k] = 3; if (P.patio) P.patio[k] = 0; D[k] = 15; nFr++; } }
      /* islas de hierba pequeñas (menos de 900 m²) que quedan dentro del pavimento: también pavimento */
      let nIsl = 0, nIslC = 0; { const V = new Uint8Array(P.h.length), libre = k => P.h[k] >= 0 && !P.tp[k] && !V[k];
        for (let k0 = 0; k0 < V.length; k0++) { if (!libre(k0)) continue; const comp = [k0]; V[k0] = 1; let toca = false, cab = 0;
          while (cab < comp.length) { const k = comp[cab++], i = k % nx, j = (k - i) / nx; if (i === 0 || j === 0 || i === nx - 1 || j === ny - 1) toca = true;
            if (i > 0 && libre(k - 1)) { V[k - 1] = 1; comp.push(k - 1); } if (i < nx - 1 && libre(k + 1)) { V[k + 1] = 1; comp.push(k + 1); } if (j > 0 && libre(k - nx)) { V[k - nx] = 1; comp.push(k - nx); } if (j < ny - 1 && libre(k + nx)) { V[k + nx] = 1; comp.push(k + nx); } }
          if (toca || comp.length > (C.SUELO_URBANO_ISLA || 900)) continue; let pegado = 0; for (const k of comp) if (D[k] || P.tp[k - 1] || P.tp[k + 1] || P.tp[k - nx] || P.tp[k + nx]) pegado++; if (!pegado) continue;
          for (const k of comp) { const c = carreteraCerca(P.x0 + k % nx, P.y0 + ((k - k % nx) / nx)); if (c && (c.sup === 2 || c.sup === 4 || c.sup === 5 || c.d < c.w)) continue; P.tp[k] = 3; if (P.patio) P.patio[k] = 0; nIslC++; } nIsl++; } }
      if (P.conv && P.conv.length) P.conv = P.conv.filter(k => !P.tp[k]);
      P.urbano = { nuevo: nPav, sinSuelo: nSin, ya: nYa, islas: nIsl, celdasIsla: nIslC, franja: nFr, monumento: nMon }; P.URB = D; } } catch (e) { C.errorSueloUrbano = String(e).slice(0, 200); }
  /* 16-dic (Carlos: «sale el salto todavía»): ZANJAS DEL BORDE. En el borde del suelo del pueblo (junto a celdas sin suelo) quedaban celdas sueltas hundidas respecto a sus vecinas (medido en Sigüenza: 1.007,7 m
     entre vecinas a 1.009,4) que con el pavimento liso se ven como una ranura. Una celda del borde que queda más de 0,6 m por debajo de la mediana de sus vecinas sube a esa mediana. Se apaga con C5.SIN_ZANJAS = false */
  try { if (C.SIN_ZANJAS === true) {   /* 16-dic 09:20: APAGADO por defecto. Carlos: «ha vuelto a empeorar… mucho pavimento flotando sobre el suelo y a media pared en casas». Subía 10.479 celdas en Sigüenza y muchas no eran zanjas */ const nx = P.nx, ny = P.ny, Z = k => { if (P.h[k] < 0) return NaN; const hb = HB[k]; return hb === hb ? hb : P.zbase + P.h[k] / 20; }; let nZ = 0;
      for (let pasada = 0; pasada < 2; pasada++) for (let j = 2; j < ny - 2; j++) for (let i = 2; i < nx - 2; i++) { const k = j * nx + i; if (P.h[k] < 0) continue; let borde = false; const v = [];
          for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { if (!a && !b) continue; const q = k + b * nx + a; if (P.h[q] < 0) { borde = true; continue; } if (Math.abs(a) <= 1 && Math.abs(b) <= 1) v.push(Z(q)); }
          if (!borde || v.length < 3) continue; v.sort((x, y) => x - y); const med = v[v.length >> 1], z = Z(k); if (med - z > 0.6) { HB[k] = med; P.h[k] = Math.max(0, Math.round((med - P.zbase) * 20)); nZ++; } }
      P.zanjas = nZ; } } catch (e) { C.errorZanjas = String(e).slice(0, 200); }
  P.casa = CASA;   /* 15-dic noche (Carlos: «he visto gente dentro de edificios»): gente-motor preguntaba por P.casa y nunca se le daba; ahora la planta de cada casa con 1,5 m de margen */
  P.HB = HB; try { if (C.repintarZona) C.repintarZona(P.x0 - 5, P.y0 - 5, P.x0 + P.nx + 5, P.y0 + P.ny + 5); } catch (e) {} try { if (window.ARBOLES_REPLANTAR) ARBOLES_REPLANTAR(P.x0 - 30, P.y0 - 30, P.x0 + P.nx + 30, P.y0 + P.ny + 30); } catch (e) {}   /* 9-dic (Carlos, La Isla: «los árboles nacen abajo y salen de la tierra a mitad»): medido, el suelo del pueblo dibujado junto a la carretera sube con el terraplén (HB) 1,5-3,5 m sobre la altura que leían los árboles (P.h); ahora sueloVis lee HB y se replanta después del ajuste */
    const alt = k => HB[k] === HB[k] ? HB[k] : P.zbase + P.h[k] / 20;
    /* 7-dic (Carlos: «decorar huecos en ciudades con parques, plazas… a ver cómo queda Sigüenza»): plazas y parques en los patios libres de los pueblos grandes (decorados.js) */
    if (window.DECORADOS && P.patio && !P.decorado && C.DECORADOS !== false) { try { const D = DECORADOS.pueblo(P, alt); if (D && D.arboles.length && C.PARQUES_MITAD !== false) { const n0 = D.arboles.length; D.arboles = D.arboles.filter((a, n) => n % 2 === 0); C.parquesArb = C.parquesArb || { antes: 0, ahora: 0 }; C.parquesArb.antes += n0; C.parquesArb.ahora += D.arboles.length; }   /* 15-dic noche (Carlos: «quita árboles a los parques también para disminuir carga»): la mitad. Se apaga con C5.PARQUES_MITAD = false */ if (D && D.arboles.length) { if (window.ARBOLES_EXTRA_PONER) ARBOLES_EXTRA_PONER('p' + P.clave, D.arboles); else (window._ARBOLES_EXTRA_PEND = window._ARBOLES_EXTRA_PEND || []).push(['p' + P.clave, D.arboles]); } } catch (e) { C.errorDecor = String(e).slice(0, 200); } }
    /* 7-dic (Carlos: «poner alguna plantita más como espigas»): en la tierra que antes era acera de los pueblos pequeños, matas y espigas (tres planos cruzados de 0,4–0,8 m) */
    /* 7-dic (Carlos: «esas malezas se pueden mejorar»): matas de hierba de verdad (pack «Grass pack lowpoly» de LOLIPOP en Sketchfab, CC BY 4.0), siete variantes:
       hierba baja seca, agostada y fresca, y espigas altas. Una mata por cada ~4-5 m² de la tierra que antes era acera de los pueblos pequeños */
    if (P.conv && P.conv.length && !P.matas && !enMadrid(P.x0 + P.nx / 2, P.y0 + P.ny / 2)) {   /* 14-dic (Carlos: «esta decoración de hierba no tiene sentido en una calle, es mejor pavimentar y decorar»): en Madrid, sin matas */ try { const H = await hierbas(); if (H) { const sel = H.map(() => []);
        for (const k of P.conv) { if (P.tp[k]) continue; const i = k % P.nx, j = (k - i) / P.nx, hh = (((P.x0 + i) * 2654435761 ^ (P.y0 + j) * 40503) >>> 0) % 1000; if (hh >= 220) continue; { let cc = null; try { cc = carreteraCerca(P.x0 + i + 0.5, P.y0 + j + 0.5); } catch (e) {} if (cc && cc.d < cc.w + (C.ACERA_1M !== false && cc.sup !== 2 && cc.sup !== 4 ? 2.0 : 0.6)) continue; }   /* 11-dic (Carlos: «quedan algunas manchas por encima del pavimento»): junto al asfalto, a 2 m (la acera llega a 1 m y la mata mide más de 1 m) */   /* 9-dic (Carlos: «hay hierba en la carretera», camino de su finca): ninguna mata sobre una calzada ni a menos de 0,6 m del borde */ const alta = hh % 10 < 3, cand = H.map((v, n) => n).filter(n => H[n].alta === alta); sel[cand[hh % cand.length]].push([k, hh]); }
        const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), E = new THREE.Vector3(0, 1, 0); P.matas = [];
        const TS = 64, porC = new Map(); sel.forEach((L, n) => { for (const e of L) { const i = e[0] % P.nx, j = (e[0] - i) / P.nx, kc = n + '|' + Math.floor(i / TS) + '_' + Math.floor(j / TS); let A = porC.get(kc); if (!A) porC.set(kc, A = []); A.push(e); } });   /* 7-dic tarde (tirones: 1 millón de triángulos de matas por imagen): en cuadros de 64 m; los de más de 150 m de la cámara no se pintan */
        for (const [kc, L] of porC) { const n = +kc.split('|')[0]; const im = new THREE.InstancedMesh(H[n].g, H[n].m, L.length);
          L.forEach(([k, hh], q) => { const i = k % P.nx, j = (k - i) / P.nx, r = (hh % 97) / 97, sc = H[n].alta ? 1.0 + r * 0.6 : 2.2 + r * 1.6; Q.setFromAxisAngle(E, hh * 0.37); S.set(sc, sc * (0.85 + ((hh * 7) % 10) / 30), sc); V.set(P.x0 + i + 0.2 + r * 0.6, alt(k) - 0.02, -(P.y0 + j + 0.2 + ((hh * 13) % 10) / 16)); M4.compose(V, Q, S); im.setMatrixAt(q, M4); });
          im.computeBoundingSphere(); im.name = 'pueblo-matas'; im.receiveShadow = true; im.visible = false; P.grupo.add(im); P.matas.push(im); (C.matasCuadros || (C.matasCuadros = new Set())).add(im); } } } catch (e) { C.errorMatas = String(e).slice(0, 200); } }

      // 1) terreno fino, a trozos de 120 m
      for (let j0 = 0; j0 < P.ny - 1; j0 += 120) for (let i0 = 0; i0 < P.nx - 1; i0 += 120) { const i1 = Math.min(P.nx - 1, i0 + 120), j1 = Math.min(P.ny - 1, j0 + 120), w = i1 - i0 + 1;
        let algo = false; for (let j = j0; j <= j1 && !algo; j++) for (let i = i0; i <= i1; i++) if (P.h[j * P.nx + i] >= 0) { algo = true; break; } if (!algo) continue;
        const X = P.x0 + i0, Y = P.y0 + j0; await usoPieza(Math.floor(X / 20000) + '_' + Math.floor(Y / 20000));
        const pos = new Float32Array(w * (j1 - j0 + 1) * 3), col = new Float32Array(pos.length), idx = [];
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * P.nx + i, q = ((j - j0) * w + (i - i0)) * 3, x = P.x0 + i, y = P.y0 + j, h = P.h[k] >= 0 ? alt(k) + (P.tp[k] ? 0.12 : 0) : 0;   /* 5-dic: el pavimento 12 cm por encima, para tapar los picos del terreno de 5 m */ pos[q] = x; pos[q + 1] = h; pos[q + 2] = -y; colorSuelo(x, y, h, col, q); if (P.URB && (P.URB[k] || P.tp[k] || (i > 0 && P.tp[k - 1]) || (i < P.nx - 1 && P.tp[k + 1]) || (j > 0 && P.tp[k - P.nx]) || (j < P.ny - 1 && P.tp[k + P.nx]))) { const gq = 0.55 * C.luz; col[q] = gq; col[q + 1] = gq * 0.99; col[q + 2] = gq * 0.96; }   /* 15-dic noche: los picos de terreno que asoman entre losas del suelo urbano, del color de la losa (antes verdes) */ if (P.patio && P.patio[k]) { const r = ((x * 73856093 ^ y * 19349663) >>> 0) % 1000 / 1000, pt = P.patio[k];   /* 1 tierra y grava · 2 empedrado (plaza) · 3 césped (parque) · 4 paseo de grava */
            if (pt === 2) { const lo = ((x & 1) ^ (y & 1)) ? 0.04 : 0; col[q] = 0.58 + r * 0.06 - lo; col[q + 1] = 0.55 + r * 0.06 - lo; col[q + 2] = 0.50 + r * 0.05 - lo; } else if (pt === 3) { col[q] = 0.30 + r * 0.06; col[q + 1] = 0.45 + r * 0.08; col[q + 2] = 0.20 + r * 0.04; } else if (pt === 4) { col[q] = 0.74 + r * 0.05; col[q + 1] = 0.68 + r * 0.05; col[q + 2] = 0.56 + r * 0.04; } else { col[q] = 0.62 + r * 0.08; col[q + 1] = 0.55 + r * 0.07; col[q + 2] = 0.45 + r * 0.06; } } }
        const idxP = [], uv = new Float32Array(w * (j1 - j0 + 1) * 2), colP = new Float32Array(pos.length);
        for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const a = j * P.nx + i, b = a + 1, c = a + P.nx, d = c + 1, va = P.h[a] >= 0, vb = P.h[b] >= 0, vc = P.h[c] >= 0, vd = P.h[d] >= 0, nv = va + vb + vc + vd; if (nv < 3) continue;
          if (nv === 3) { const A = (j - j0) * w + (i - i0), B = A + 1, Cc = A + w, D = Cc + 1;   /* R73: borde del parche en diagonal (antes, escalones de 1 m con el terreno de debajo asomando) */
            const T = !va ? [B, D, Cc, b, d, c] : !vd ? [A, B, Cc, a, b, c] : !vb ? [A, D, Cc, a, d, c] : [A, B, D, a, b, d];
            ((P.tp[T[3]] && P.tp[T[4]] && P.tp[T[5]]) ? idxP : idx).push(T[0], T[1], T[2]); continue; }
          const A = (j - j0) * w + (i - i0), B = A + 1, Cc = A + w, D = Cc + 1, pa = !!P.tp[a], pb = !!P.tp[b], pc = !!P.tp[c], pd = !!P.tp[d], np = pa + pb + pc + pd;
            if (np === 4) idxP.push(A, B, Cc, B, D, Cc); else if (np === 3) {   /* R73 (borde en escalones de 1 m): la celda del borde se parte en diagonal, media pavimento y media tierra */
              if (!pa) { idxP.push(B, D, Cc); idx.push(A, B, Cc); } else if (!pd) { idxP.push(A, B, Cc); idx.push(B, D, Cc); } else if (!pb) { idxP.push(A, D, Cc); idx.push(A, B, D); } else { idxP.push(A, B, D); idx.push(A, D, Cc); } }
            else idx.push(A, B, Cc, B, D, Cc); }
        if (idxP.length) { for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * P.nx + i, v = (j - j0) * w + (i - i0), T = TONO[P.tp[k]] || TONO[1]; uv[v * 2] = (P.x0 + i) / 1.2; uv[v * 2 + 1] = (P.y0 + j) / 1.2;   /* 5-dic (Carlos: «más pequeñas las baldosas»): losas de ~30 × 60 cm */ colP[v * 3] = T[0]; colP[v * 3 + 1] = T[1]; colP[v * 3 + 2] = T[2]; }
          const gp = new THREE.BufferGeometry(); gp.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gp.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); gp.setAttribute('color', new THREE.BufferAttribute(colP, 3)); gp.setIndex(idxP); gp.computeVertexNormals();
          const iC = [], iA = []; for (let t = 0; t < idxP.length; t += 3) { const vv = idxP[t], ii = vv % w, jj = (vv - ii) / w, k = (j0 + jj) * P.nx + (i0 + ii); (P.tp[k] === 1 ? iC : iA).push(idxP[t], idxP[t + 1], idxP[t + 2]); }
          /* 5-dic (Carlos: rampa de losas hasta las casas altas): lo empinado (más de ~35°) se dibuja como muro de mampostería */
          { const mP2 = [], mU2 = [], quita = ix => { const out = []; for (let t = 0; t < ix.length; t += 3) { const A = ix[t] * 3, B = ix[t + 1] * 3, Cc = ix[t + 2] * 3;
                const ux = pos[B] - pos[A], uy = pos[B + 1] - pos[A + 1], uz = pos[B + 2] - pos[A + 2], vx = pos[Cc] - pos[A], vy = pos[Cc + 1] - pos[A + 1], vz = pos[Cc + 2] - pos[A + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, nl = Math.hypot(nx, ny, nz) || 1;
                if (Math.abs(ny / nl) < 0.7 && Math.max(pos[A + 1], pos[B + 1], pos[Cc + 1]) - Math.min(pos[A + 1], pos[B + 1], pos[Cc + 1]) > 0.6) {   /* escalones de menos de 60 cm: pavimento */   /* 5-dic: talud de piedra solo a más de 45° */ const ejeX = C.TALUD_SUAVE === false ? null : Math.abs(nx) > Math.abs(nz); for (const q of [A, B, Cc]) { mP2.push(pos[q], pos[q + 1], pos[q + 2]); mU2.push(ejeX === null ? (pos[q] - pos[q + 2]) / 2.5 : (ejeX ? pos[q + 2] : pos[q]) / 2.5, pos[q + 1] / 2.5); }   /* 16-dic (Carlos: «ese remate… no tan irreal»): la textura se proyecta en el eje que mira la cara; antes salía estirada a franjas en las caras oblicuas */ } else out.push(ix[t], ix[t + 1], ix[t + 2]); } return out; };
            iA.splice(0, iA.length, ...quita(iA)); iC.splice(0, iC.length, ...quita(iC));
            if (mP2.length) { const g3 = new THREE.BufferGeometry(); g3.setAttribute('position', new THREE.Float32BufferAttribute(mP2, 3)); g3.setAttribute('uv', new THREE.Float32BufferAttribute(mU2, 2)); g3.computeVertexNormals();
              const m3 = new THREE.Mesh(g3, matMuroP || (matMuroP = new THREE.MeshLambertMaterial({ map: (() => { const t = new THREE.TextureLoader().load('recursos/texturas/mamposteria-granito.jpg'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t; })(), color: C.TALUD_SUAVE === false ? 0xc8a88a : 0xe6cfb0, emissive: C.TALUD_SUAVE === false ? 0x000000 : 0x3a3024, side: THREE.DoubleSide }))); m3.receiveShadow = true; m3.name = 'pueblo-muros-talud';   /* 16-dic: piedra más clara (arenisca de Sigüenza) y algo de luz propia: menos contraste entre caras vecinas, que daba el «diente de sierra» */ P.grupo.add(m3); } }
          for (const [ix_, mt, nom, esC] of [[iA, matP, 'pueblo-pavimento', false], [iC, matCalle, 'pueblo-calles', true]]) { if (!ix_.length) continue; const g2 = gp.clone(); g2.setIndex(ix_); const mp = new THREE.Mesh(g2, mt); mp.receiveShadow = true; mp.name = nom; P.grupo.add(mp);
            /* 7-dic (Carlos: tirones; el pavimento era 2,4 millones de triángulos, en celdas de 1 m): de lejos, una copia en celdas de 3 m (9 veces menos) */
            const iL = [], ok = k => P.h[k] >= 0 && (esC ? P.tp[k] === 1 : (P.tp[k] && P.tp[k] !== 1)), lleno = new Set();
            /* 14-dic (Carlos: «esos triángulos en el pavimento junto a la carretera se van cerrando»): de lejos, cuadros de 3 m SOLO donde los 16 puntos del cuadro son pavimento;
               en los bordes se copian los mismos triángulos de 1 m que de cerca: los dos dibujos tienen el mismo borde y al cambiar no se cierra nada */
            for (let j = j0; j + 3 <= j1; j += 3) for (let i = i0; i + 3 <= i1; i += 3) { let todo = true; const t0_ = P.tp[j * P.nx + i], q0_ = P.patio ? P.patio[j * P.nx + i] : 0; for (let dj = 0; dj <= 3 && todo; dj++) for (let di = 0; di <= 3; di++) { const kq = (j + dj) * P.nx + i + di; if (!ok(kq) || P.tp[kq] !== t0_ || (P.patio && P.patio[kq] !== q0_)) { todo = false; break; } }   /* 15-dic (Carlos: «el pavimento se sigue cerrando según avanzo»): el cuadro de 3 m pinta con el color de sus 4 esquinas; si dentro hay hierba y losa mezcladas, de lejos la mancha verde salía más grande y se encogía al acercarse. Solo cuadros de un único tipo */
              let pegado = false; if (!todo && P.junto) for (let dj = 0; dj <= 3 && !pegado; dj++) for (let di = 0; di <= 3; di++) if (P.junto[(j + dj) * P.nx + i + di]) { pegado = true; break; }
              if (!todo && pegado) continue;   /* junto a la calzada: triángulos de 1 m (abajo), el mismo borde que de cerca */
              if (todo && C.PAV_PLANO !== false) { const Hq = (di, dj) => { const kq = (j + dj) * P.nx + i + di, hb = P.HB ? P.HB[kq] : NaN; return hb === hb ? hb : P.zbase + P.h[kq] / 20; }, a00 = Hq(0, 0), a30 = Hq(3, 0), a03 = Hq(0, 3), a33 = Hq(3, 3);
                for (let dj = 0; dj <= 3 && todo; dj++) for (let di = 0; di <= 3; di++) { const u = di / 3, v = dj / 3, zb = a00 * (1 - u) * (1 - v) + a30 * u * (1 - v) + a03 * (1 - u) * v + a33 * u * v; if (Math.abs(Hq(di, dj) - zb) > 0.12) { todo = false; break; } } }   /* 16-dic (persona «hundida» junto a la catedral): el cuadro de 3 m sólo se usa si el suelo de dentro es casi plano; en rampas y cambios de pendiente quedaba hasta 0,65 m por encima del suelo real y tapaba las piernas de la gente. Se apaga con C5.PAV_PLANO = false */
              if (!todo) continue;   /* 15-dic: lo que no es todo de un tipo va en triángulos de 1 m, igual que de cerca */   /* 15-dic (Carlos, cámara dron: «se sigue viendo lo negro, cuando te acercas desaparece»): con 2-3 esquinas de pavimento, las otras no tienen color y el cuadro salía negro; ahora triángulos de 1 m */   /* 14-dic noche (manchas negras junto a la iglesia de Vicálvaro): ese cuadro se marcaba «hecho» sin dibujar nada y quedaba un agujero por el que se veía el fondo negro; ahora se copian sus triángulos de 1 m */
              lleno.add(((j - j0) / 3) * 100000 + (i - i0) / 3); const A = (j - j0) * w + (i - i0), B = A + 3, Cc = A + 3 * w, D = Cc + 3; iL.push(A, B, Cc, B, D, Cc); }
            for (let t = 0; t < ix_.length; t += 3) { let mi = 1e9, mj = 1e9; for (let q = 0; q < 3; q++) { const v = ix_[t + q], ii = v % w, jj = (v - ii) / w; if (ii < mi) mi = ii; if (jj < mj) mj = jj; }
              if (!lleno.has(Math.floor(mj / 3) * 100000 + Math.floor(mi / 3))) iL.push(ix_[t], ix_[t + 1], ix_[t + 2]); }
            if (iL.length) { const gL = new THREE.BufferGeometry(); for (const nm of ['position', 'uv', 'color', 'normal']) if (g2.getAttribute(nm)) gL.setAttribute(nm, g2.getAttribute(nm)); gL.setIndex(iL); const mL = new THREE.Mesh(gL, mt); mL.name = nom + '-lejos'; mL.visible = false; P.grupo.add(mL); PAVLOD.push({ cerca: mp, lejos: mL, x: P.x0 + (i0 + i1) / 2, y: P.y0 + (j0 + j1) / 2, x0: P.x0 + i0, x1: P.x0 + i1, y0: P.y0 + j0, y1: P.y0 + j1 }); } } }
        if (!idx.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
        const m = new THREE.Mesh(g, matT); m.receiveShadow = true; m.name = 'pueblo-terreno'; P.grupo.add(m); await fotograma(); }
      // 2) muros de piedra (0,45 m de grueso, con albardilla). R74 (Carlos: «muros como bloques sueltos»): cada muro seguido es UNA pieza, con la coronación en rampa suave
      //    (antes, una caja por metro: escalones arriba, tapas entre cajas y luz a rayas)
      { const pos = [], col = [], idx = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
        const cadenas = []; let cad = null;
        for (const t of P.muros) { if (cad) { const u = cad[cad.length - 1]; if (Math.hypot(t[0] - u[2], t[1] - u[3]) < 0.05) { cad.push(t); continue; } } cad = [t]; cadenas.push(cad); }
        const tira = (V, gr, za, zb, k) => {   /* V: [x,y]; za/zb: alturas abajo/arriba por vértice; un prisma continuo con normales compartidas */
          const n = V.length, N = []; for (let i = 0; i < n; i++) { const a = V[Math.max(0, i - 1)], b = V[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; N.push([-dy / L * gr / 2, dx / L * gr / 2]); }
          const C4 = i => { const [x, y] = V[i], [nx, ny] = N[i]; return [[x + nx, y + ny, za[i]], [x + nx, y + ny, zb[i]], [x - nx, y - ny, zb[i]], [x - nx, y - ny, za[i]]]; }, ES = V.map((_, i) => C4(i));
          const cara = (e0, e1) => { const base = pos.length / 3; for (let i = 0; i < n; i++) for (const e of [e0, e1]) { const [x, y, z] = ES[i][e]; pos.push(x, z, -y); col.push(...k); }
            for (let i = 0; i < n - 1; i++) { const a = base + i * 2, b = a + 2; idx.push(a, b, b + 1, a, b + 1, a + 1); } };
          cara(0, 1); cara(1, 2); cara(2, 3);
          for (const i of [0, n - 1]) { const base = pos.length / 3; for (const e of [0, 1, 2, 3]) { const [x, y, z] = ES[i][e]; pos.push(x, z, -y); col.push(...k); } idx.push(base, base + 1, base + 2, base, base + 2, base + 3); } };
        for (const c of cadenas) { const V = [[c[0][0], c[0][1]]], z0 = [c[0][4]], z1 = [c[0][5]];
          for (let i = 0; i < c.length; i++) { V.push([c[i][2], c[i][3]]); z0.push(Math.min(c[i][4], c[i + 1] ? c[i + 1][4] : c[i][4])); z1.push(c[i][5]); }
          const zs = z1.map((_, i) => { let a = 0, w = 0; for (let d = -2; d <= 2; d++) { const k = i + d; if (k < 0 || k >= z1.length) continue; a += z1[k]; w++; } return a / w; });   /* coronación suavizada (5 m) */
          for (let i = 0; i < zs.length; i++) zs[i] = Math.max(zs[i], z1[i] - 0.15);   /* nunca más de 15 cm por debajo de lo calculado: no deja tierra asomando por encima */
          const f = 0.92 + rnd() * 0.12, kc = E.piedra.map(v => v * f), ka = E.piedra.map(v => Math.min(1, v * 1.18));
          tira(V, 0.45, z0, zs, kc); tira(V, 0.6, zs, zs.map(z => z + 0.12), ka); }
        if (pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
          const mv2 = matV.clone(); mv2.side = THREE.DoubleSide; const m = new THREE.Mesh(g, mv2); m.castShadow = m.receiveShadow = true; m.name = 'pueblo-muros'; P.grupo.add(m); } }
      // 2b) R72: cerca de la finca especial: murete de piedra de 0,7 m que sigue la ladera, valla de madera encima, y la entrada con dos pilares y puerta (fotos de Carlos)
      for (const es of ESPECIALES) { if (es.cuadro !== P.clave || !es.cerca) continue; const pos = [], col = [], q = (x, y, z) => [x, z, -y];
        const quad = (a, b, cc, d, k) => { for (const t of [a, b, cc, a, cc, d]) { pos.push(...t); col.push(...k); } };
        const muro = (ax, ay, bx, by, za0, zb0, za1, zb1, gr, k) => { const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L * gr / 2, ny = dx / L * gr / 2;
          const A = [ax + nx, ay + ny], B = [bx + nx, by + ny], Cc = [bx - nx, by - ny], D = [ax - nx, ay - ny];
          quad(q(...A, za0), q(...B, zb0), q(...B, zb1), q(...A, za1), k); quad(q(...Cc, zb0), q(...D, za0), q(...D, za1), q(...Cc, zb1), k);
          quad(q(...A, za1), q(...B, zb1), q(...Cc, zb1), q(...D, za1), k); quad(q(...B, zb0), q(...Cc, zb0), q(...Cc, zb1), q(...B, zb1), k); quad(q(...D, za0), q(...A, za0), q(...A, za1), q(...D, za1), k); };
        const piedra = [0.68, 0.62, 0.52], madera = [0.42, 0.33, 0.24], hierro = [0.20, 0.22, 0.22]; let antes = 0;
        for (const [ax, ay, bx, by, za0, zb0, hu0, pu] of es.cerca) { const za = plegar(ax, ay, za0), zb = plegar(bx, by, zb0), hu = 0.35;   /* sobre el terreno tal como se pinta (junto a la carretera está plegado) */
          if (pu) { muro(ax, ay, bx, by, za - 0.3, zb - 0.3, za + 1.8, zb + 1.8, 0.08, hierro); }
          else { muro(ax, ay, bx, by, za - hu, zb - hu, za + 0.7, zb + 0.7, 0.4, piedra); muro(ax, ay, bx, by, za + 0.7, zb + 0.7, za + 1.7, zb + 1.7, 0.06, madera); }
          if (pu !== antes) { const z = pu ? za : za; muro(ax - 0.4, ay, ax + 0.4, ay, z - 0.5, z - 0.5, z + 2.2, z + 2.2, 0.8, piedra); } antes = pu; }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
        const matC = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); const m = new THREE.Mesh(g, matC); m.castShadow = m.receiveShadow = true; m.name = 'finca ' + es.nombre; P.grupo.add(m); }
      // 3) casas como volumen (planta real, suelo, zócalo de piedra y tejado plano de color teja). Las piezas fijas (catedral, castillo) no: van con su modelo en la fase de monumentos
      { const pos = [], col = []; let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
        const fP = [], fU = [], fC = [], rP = [], rU = [], rC = []; const aP = [], aU = []; const rP2 = [], rU2 = [], rC2 = [], rK2 = [];   /* 5-dic: fachadas con ventanas y tejados de faldones (planta exacta del Catastro) */
        P.cajas = []; const MZ = zonasMonumento();
        /* 5-dic (Carlos: «hay algunas paredes que no se pintan»): una medianera solo es lisa hasta la altura de la casa vecina; lo que asoma por encima lleva fachada */
        const VEC = new Map(); for (const c of P.casas) { if (/^FIJA/.test(c.m) || !c.p) continue; const tp = c.n + 0.3 + c.f * 2.9; for (let i = 0; i < c.p.length; i++) { const a = c.p[i], b = c.p[(i + 1) % c.p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.ceil(L / 1.5));
          for (let j = 0; j <= k; j++) { const x = a[0] + (b[0] - a[0]) * j / k, y = a[1] + (b[1] - a[1]) * j / k, cl = Math.floor(x / 3) + '_' + Math.floor(y / 3); if (!VEC.has(cl)) VEC.set(cl, []); VEC.get(cl).push(x, y, tp, c); } } }
        const altoVecino = (c, a, b) => { let h = -1e9; for (const t of [0.25, 0.5, 0.75]) { const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const L = VEC.get((Math.floor(x / 3) + dx) + '_' + (Math.floor(y / 3) + dy)); if (!L) continue;
          for (let q = 0; q < L.length; q += 4) if (L[q + 3] !== c && Math.hypot(L[q] - x, L[q + 1] - y) < 1.2) h = Math.max(h, L[q + 2]); } } return h; };
        /* 5-dic (Carlos: «la zona de la catedral tiene muchas parcelas sin edificar»): si el monumento tiene su planta del Catastro (pieza FIJA), solo se quitan las casas que la pisan (o a menos de 3 m), no todo el círculo */
        const FPZ = P.casas.filter(c => /^FIJA/.test(c.m) && c.p && c.p.length > 2).map(c => { let cx = 0, cy = 0; for (const q of c.p) { cx += q[0] / c.p.length; cy += q[1] / c.p.length; } return { p: c.p, cx, cy }; });
        const dentroFija = (f, x, y) => { const p = f.p; let ins = false, dm = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if (((yi > y) !== (yj > y)) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
            const dx = xj - xi, dy = yj - yi, l2 = dx * dx + dy * dy || 1; let t = ((x - xi) * dx + (y - yi) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; dm = Math.min(dm, Math.hypot(x - xi - dx * t, y - yi - dy * t)); } return ins || dm < 3; };
        const PIEL = new Map(), TJS = new Map(), RJG = new Map(), RJ = new Map(), viejo = ATL.viejo != null ? ATL.viejo : ATL.info.length - 1; { let sp = 77; const r2 = () => (sp = (sp * 16807) % 2147483647) / 2147483647;
          /* 16-dic (Carlos: «casas muy grandes para un pueblo como Alcuneza»; «Alboreca igual, son más casas de pueblo que bloques»): en los pueblos de menos de 200 casas (fuera de Madrid), lo que el Catastro marca
             como bloque o equipamiento se viste como casa del pueblo (con el estilo que más se repite allí) y las alturas se limitan: 2 plantas con menos de 80 casas, 3 con más. Se apaga con C5.PUEBLO_PEQ = false */
          if (C.PUEBLO_PEQ !== false && !P._peqHecho) { P._peqHecho = true; const nC = P.casas.length; let cx = 0, cy = 0, nn = 0; for (const c of P.casas) if (c.p && c.p.length) { cx += c.p[0][0]; cy += c.p[0][1]; nn++; }
            if (nC < 200 && nn && !enMadrid(cx / nn, cy / nn)) { const cuenta = {}; for (const c of P.casas) { const m = String(c.m || '').match(/^casas:[a-z]+/); if (m) cuenta[m[0]] = (cuenta[m[0]] || 0) + 1; } const dom = Object.keys(cuenta).sort((a, b) => cuenta[b] - cuenta[a])[0] || 'casas';
              const tope = nC < 80 ? 2 : 3; let nB = 0, nA = 0; for (const c of P.casas) { if (!c.m || /^FIJA/.test(c.m)) continue; if (/^(bloques|equip|v399|FALTA:(volumen|torre))/.test(c.m)) { c.m0 = c.m; c.m = dom; nB++; } if (c.f > tope) { c.f0 = c.f; c.f = tope; nA++; } }
              P.puebloPeq = { casas: nC, estilo: dom, bloquesACasa: nB, rebajadas: nA, tope }; } }
          for (const c of P.casas) { if (!c.p || /^FIJA/.test(c.m)) continue; if (!ATL.nPieles || !(ATL.gen ? /^(casas|bloques|chalets|naves|granja|equip|v399|FALTA:(volumen|torre))/ : /^(casas|bloques)/).test(c.m)) { PIEL.set(c, viejo); continue; }
            let mx = 0, my = 0; for (const q of c.p) { mx += q[0] / c.p.length; my += q[1] / c.p.length; } const gx = Math.floor(mx / 14), gy = Math.floor(my / 14), usa = new Set();
            for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [x, y, pk] of (RJ.get((gx + dx) + '_' + (gy + dy)) || [])) if (Math.hypot(x - mx, y - my) < 14) usa.add(ATL.info[pk].p);
            if (ATL.gen) { let area = 0; for (let q = 0, w = c.p.length - 1; q < c.p.length; w = q++) area += (c.p[w][0] + c.p[q][0]) * (c.p[w][1] - c.p[q][1]); area = Math.abs(area) / 2;
                /* 5-dic: el generador — estilo según el tipo del Catastro, nunca el mismo que una vecina a menos de 14 m si se puede */
                const usaE = new Set(); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [x, y, e] of (RJG.get((gx + dx) + '_' + (gy + dy)) || [])) if (Math.hypot(x - mx, y - my) < 14) usaE.add(e);
                const est = ATL.elige(c, area, r2, usaE), Lc = ATL.celdas(est); if (!Lc) { PIEL.set(c, viejo); continue; } PIEL.set(c, Lc.door[Math.floor(r2() * Lc.door.length)]); TJS.set(c, ATL.tejado(est, r2));
                const kk3 = gx + '_' + gy; if (!RJG.has(kk3)) RJG.set(kk3, []); RJG.get(kk3).push([mx, my, est]); continue; }
            if (ATL.mod) { const dCat = Math.hypot(mx - 134729, my - 116394); let area = 0; for (let q = 0, w = c.p.length - 1; q < c.p.length; w = q++) area += (c.p[w][0] + c.p[q][0]) * (c.p[w][1] - c.p[q][1]); area = Math.abs(area) / 2;
                /* 5-dic (Carlos: «son casi todas las casas iguales»): mezcla de estilos en todas partes (pesos según zona) y nunca el mismo que una vecina a menos de 14 m si se puede */
                const gx2 = Math.floor(mx / 14), gy2 = Math.floor(my / 14), usaE = new Set(); for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (const [x, y, e] of (RJ.get((gx2 + dx) + '_' + (gy2 + dy)) || [])) if (Math.hypot(x - mx, y - my) < 14) usaE.add(e);
                const PES = dCat < 450 ? [0.5, 0.2, 0.3] : [0.4, 0.15, 0.45]; const sortea = () => { let u = r2(), e = 0; while (e < 2 && u > PES[e]) { u -= PES[e]; e++; } return e; };
                let est = (area > 220 && c.f >= 2 && dCat < 500 && !usaE.has(3)) ? 3 : sortea(); for (let t = 0; t < 6 && usaE.has(est); t++) est = sortea();
                const pk = ATL.info.findIndex(f => f.est === est && !f.aux) + (r2() < 0.5 ? 1 : 0); PIEL.set(c, pk); const kk2 = gx2 + '_' + gy2; if (!RJ.has(kk2)) RJ.set(kk2, []); RJ.get(kk2).push([mx, my, est]); continue; }
            const n = ATL.nPieles, o = Math.floor(r2() * n); let pk = o; for (let t = 0; t < n; t++) { const k = (o + t) % n; if (!usa.has(ATL.info[k].p)) { pk = k; break; } }
            PIEL.set(c, pk); const kk = gx + '_' + gy; if (!RJ.has(kk)) RJ.set(kk, []); RJ.get(kk).push([mx, my, pk]); } }
        const BAL = { recta: [[], [], []], forja: [[], [], []], pletina: [[], [], []] }, lP = [], lC = [];
        /* 5-dic (Carlos: «esto está hundido»): el suelo delante de una fachada es el del pueblo ya excavado (si hay parche), no el terreno natural */
        const suPue = (x, y) => { const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i >= 0 && j >= 0 && i < P.nx && j < P.ny) { const v = P.h[j * P.nx + i]; if (v >= 0) return P.zbase + v / 20 + (P.tp[j * P.nx + i] ? 0.12 : 0); } return C.sueloC5 ? C.sueloC5(x, y) : null; };
        const fK = [], tP = [], tU = [], tC = [], COLT = ['#a3262a', '#1f5a3a', '#244a7a', '#b87a1a', '#5a3a6a'].map(h => { const k = new THREE.Color(h); return [k.r, k.g, k.b]; });
        for (const c of P.casas) { if (/^FIJA/.test(c.m)) continue; if (MZ.length) { let mx = 0, my = 0; for (const q of c.p) { mx += q[0] / c.p.length; my += q[1] / c.p.length; } if (MZ.some(z => Math.hypot(z[0] - mx, z[1] - my) < z[2] && (!FPZ.some(f => Math.hypot(f.cx - z[0], f.cy - z[1]) < z[2]) || FPZ.some(f => dentroFija(f, mx, my))))) continue; } P.cajas.push({ c, a: pos.length / 3 }); const pts = c.p, fp = 0.92 + rnd() * 0.12, cz = E.piedra;
          let mx = 0, my = 0; for (const q of pts) { mx += q[0] / pts.length; my += q[1] / pts.length; } const es = null;   /* 5-dic (Carlos: «esa casa no vale, ese tejado… mejor generar una nueva como si fuese una casa nueva de Sigüenza»): el chalet de Nuria se viste como las demás; su finca (murete y valla) sigue */ const esN = ESPECIALES.find(e => Math.hypot(e.x - mx, e.y - my) < 6), top = c.n + 0.3 + (esN && esN.plantas ? esN.plantas : c.f) * 2.9;   // el chalet de Nuria: 1 planta
          const cp = es ? es.pared : E.pared.map(v => Math.min(1, v * fp));
          const tri = (a, b, cc, k) => { pos.push(...a, ...b, ...cc); col.push(...k, ...k, ...k); };
          if (es) { /* tejado a dos aguas sobre el rectángulo orientado de la planta (vuelo de 0,5 m, pendiente 30 %) */
            let sxx = 0, sxy = 0, syy = 0; for (const q of pts) { const dx = q[0] - mx, dy = q[1] - my; sxx += dx * dx; sxy += dx * dy; syy += dy * dy; }
            const an = 0.5 * Math.atan2(2 * sxy, sxx - syy), ux = Math.cos(an), uy = Math.sin(an), vx = -uy, vy = ux; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9;
            for (const q of pts) { const u = (q[0] - mx) * ux + (q[1] - my) * uy, v = (q[0] - mx) * vx + (q[1] - my) * vy; a0 = Math.min(a0, u); a1 = Math.max(a1, u); b0 = Math.min(b0, v); b1 = Math.max(b1, v); }
            a0 -= 0.5; a1 += 0.5; b0 -= 0.5; b1 += 0.5; const bc = (b0 + b1) / 2, cum = top + (b1 - b0) / 2 * 0.4, pt = (u, v, z) => [mx + u * ux + v * vx, z, -(my + u * uy + v * vy)];
            const kt = es.teja, kp = es.pared; const dos = (A, B, Cc, k) => { tri(A, B, Cc, k); tri(A, Cc, B, k); };
            dos(pt(a0, b0, top), pt(a1, b0, top), pt(a1, bc, cum), kt); dos(pt(a0, b0, top), pt(a1, bc, cum), pt(a0, bc, cum), kt);
            dos(pt(a0, b1, top), pt(a1, b1, top), pt(a1, bc, cum), kt); dos(pt(a0, b1, top), pt(a1, bc, cum), pt(a0, bc, cum), kt);
            dos(pt(a0 + 0.5, b0 + 0.5, top), pt(a0 + 0.5, b1 - 0.5, top), pt(a0 + 0.5, bc, cum - 0.15), kp); dos(pt(a1 - 0.5, b0 + 0.5, top), pt(a1 - 0.5, b1 - 0.5, top), pt(a1 - 0.5, bc, cum - 0.15), kp);
            /* techo plano bajo el tejado, por si la planta se sale del rectángulo en algún rincón */ }
          if (c.tj) { const nf =   /* 5-dic (Carlos: «la casa de Nuria no la has vestido?»): las casas especiales también se visten (su tejado propio se conserva) */ Math.max(1, Math.round((top - c.n - 0.3) / 2.9)), hp = (top - c.n - 0.3) / nf;
            let cxC = 0, cyC = 0; for (const q of pts) { cxC += q[0] / pts.length; cyC += q[1] / pts.length; } const esTienda = rnd() < 0.55;
            const pk = es ? (ATL.mod ? 0 : ATL.info.findIndex(f => f.col && window.PIELES && PIELES.CASAS_CALIZA[f.p].color === 6) >= 0 ? ATL.info.findIndex(f => f.col && PIELES.CASAS_CALIZA[f.p].color === 6) : viejo) : PIEL.has(c) ? PIEL.get(c) : viejo, inf = ATL.info[pk], MM = inf.mod, vf = 0.82 + rnd() * 0.26, tc = (rnd() - 0.5) * 0.12, cF = inf.viejo ? cp : [Math.min(1, vf * (1 + tc)), vf, Math.min(1, vf * (1 - tc))],   /* 5-dic: tono propio de cada casa */ cp2 = inf.viejo ? cp : inf.col.map(v => v * vf);
            const Hz = c.n + 0.3 - c.b, nb = Hz > 1.2 ? Math.ceil((Hz - 0.5) / 2.9) : 0;   /* 5-dic (Carlos: «zócalos muy altos a pie de calle»): en cuesta, el desnivel bajo la planta baja son plantas de más (bajos y sótanos con fachada), no un muro de piedra */
            /* 5-dic (Carlos: «con tanta puerta por todos lados parece una nave industrial»): puerta solo en la fachada principal (la más cercana a la calle), una cada 12 m; el resto de la planta baja, ventanas */
            const LL = pts.map((a, i) => { const b = pts[(i + 1) % pts.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); }), NP_ = pts.length;
            /* 5-dic (Carlos: «las dos hileras sin decorar»): un tramo corto entre dos fachadas libres es una esquina, no una medianera: se viste */
            const esq = i => LL[i] < 4 && !(c.md && c.md[(i + NP_ - 1) % NP_]) && !(c.md && c.md[(i + 1) % NP_]) && LL[(i + NP_ - 1) % NP_] >= 1.6 && LL[(i + 1) % NP_] >= 1.6;
            const libreF = i => !(c.md && c.md[i]) && LL[i] >= 3;
            let pMin = 1e9; for (let i = 0; i < pts.length; i++) if (libreF(i)) pMin = Math.min(pMin, c.pd ? c.pd[i] : -LL[i]);
            const conPuerta = i => libreF(i) && ((c.pd ? c.pd[i] <= pMin + 2 : -LL[i] === pMin) || (c.pr && c.pr[i] < 12));   // 5-dic: la fachada que da a la ruta, siempre con puerta
            const quadF = (a, b, L, u0, z0, z1, v0, pkT) => { const q = (s0, s1, vv, kk) => { const pkQ = kk != null ? kk : pkT != null ? pkT : pk; const t0 = s0 / L, t1 = s1 / L, A = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], B = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1], ua = u0 + s0 / MM, ub = u0 + s1 / MM;
                for (const [x, y, z, u, v] of [[A[0], z0, -A[1], ua, vv], [B[0], z0, -B[1], ub, vv], [B[0], z1, -B[1], ub, vv + 0.5], [A[0], z0, -A[1], ua, vv], [B[0], z1, -B[1], ub, vv + 0.5], [A[0], z1, -A[1], ua, vv + 0.5]]) { fP.push(x, y, z); fU.push(u, v); fC.push(...cF); fK.push(pkQ); } };
              if (pkT != null) return q(0, L, 0); if (v0 > 0) return q(0, L, 0.5);
              const nP = Math.max(1, Math.round(L / 12)), cortes = []; for (let j = 0; j < nP; j++) { const k = Math.floor(u0 + L * (j + 0.5) / nP / MM); cortes.push([Math.max(0, (k - u0) * MM), Math.min(L, (k + 1 - u0) * MM)]); }
              const sv = inf.pV != null ? [0, inf.pV] : [0.5, null]; let s = 0; for (const [d0, d1] of cortes) { if (d0 > s) q(s, d0, sv[0], sv[1]); if (d1 > d0) q(d0, d1, 0, pk); s = Math.max(s, d1); } if (s < L) q(s, L, sv[0], sv[1]); };
            for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), med = ((c.md && c.md[i]) || L < 1.6) && !(L >= 1 && esq(i));
              /* 5-dic (Carlos: «edificio muy alto»): el suelo de delante es el más bajo entre el terreno del pueblo y la carretera que pasa por delante; las plantas de bajo llegan hasta él */
              let zSu = c.gz && c.gz[i] != null ? c.gz[i] : c.b + 0.3; { const mx2 = (a[0] + b[0]) / 2, my2 = (a[1] + b[1]) / 2; let nx2 = (b[1] - a[1]) / (L || 1), ny2 = -(b[0] - a[0]) / (L || 1); if ((mx2 - cxC) * nx2 + (my2 - cyC) * ny2 < 0) { nx2 = -nx2; ny2 = -ny2; }
                var zRoad = null; for (const o of [1.5, 4, 8]) { const rc = carreteraCerca(mx2 + nx2 * o, my2 + ny2 * o); if (rc && rc.sup !== 5 && rc.d < rc.w + 1) { zRoad = rc.z + 0.12; zSu = Math.min(zSu, zRoad); break; } }
                /* 5-dic (Carlos, bloque largo en cuesta con muro gris): el suelo más bajo a lo largo de TODA la fachada (cada 3 m, a 1 m) */
                const nS = Math.max(2, Math.ceil(L / 3)); if (zRoad == null) for (let t = 0; t <= nS; t++) {   /* 5-dic (toldos enterrados): con carretera delante manda la acera */ const u = t / nS, h = suPue(a[0] + (b[0] - a[0]) * u + nx2 * 1.5, a[1] + (b[1] - a[1]) * u + ny2 * 1.5); if (h != null) zSu = Math.min(zSu, h); } }
              const HzE = c.n + 0.3 - zSu; let nbE = HzE > 1.2 ? Math.min(8, zRoad != null ? Math.round(HzE / 2.9) : Math.ceil((HzE - 0.3) / 2.9)) : 0;   /* la última planta de bajo puede quedar medio enterrada: la tapa el terreno */   // 5-dic (Carlos, ventanas medio enterradas): solo las plantas de bajo que asoman sobre el suelo de esa fachada
              const zZ = nbE ? c.n + 0.3 - nbE * 2.9 : c.n + 0.3;
              { const zB0 = Math.min(c.b, zSu) - 0.6, A = [a[0], zB0, -a[1]], B = [b[0], zB0, -b[1]], zTop0 = med ? Math.max(c.b, zZ) + (nbE ? 0.45 : 0) : zSu + 0.05, A1 = [a[0], zTop0, -a[1]], B1 = [b[0], zTop0, -b[1]]; const cZ = es ? es.pared.map(v => v * 0.88) : cz; tri(A, B, B1, cZ); tri(A, B1, A1, cZ); tri(A, B1, B, cZ); tri(A, A1, B1, cZ); }   // zócalo (franja baja); en la casa encalada, encalado
              let fDesde = 0;   // primera planta con ventanas (en una medianera, la primera que asoma sobre el vecino)
              if (med) { const hv = L < 1.6 ? top : altoVecino(c, a, b); fDesde = hv < -1e8 ? 0 : Math.min(nf, Math.max(0, Math.ceil((hv - c.n - 0.3) / hp - 0.15)));
                const zl = fDesde >= nf ? top : c.n + 0.3 + fDesde * hp;
                if (fDesde > 0 || L < 1.6) { const A = [a[0], zZ, -a[1]], B = [b[0], zZ, -b[1]], A1 = [a[0], zl, -a[1]], B1 = [b[0], zl, -b[1]]; tri(A, B, B1, cp2); tri(A, B1, A1, cp2); tri(A, B1, B, cp2); tri(A, A1, B1, cp2); }   // medianera lisa, del color de su piel
                if (fDesde >= nf) continue; }
              const u0 = (MM - (L % MM)) / 2 / MM;
              const pu = conPuerta(i), pT = inf.pTs && inf.pTs.length > 1 ? inf.pTs[Math.abs(Math.floor(a[0] * 7.3 + a[1] * 13.1)) % inf.pTs.length] : inf.pT != null && inf.pT !== inf.pV ? inf.pT : ATL.tienda[inf.p], esT = !es && pu && esTienda && pT != null && c.pr && c.pr[i] < 8 && L >= 4;
              if (esT) { /* toldos: uno por escaparate (módulo), inclinado desde 2,75 m hasta 2,2 m y 1,3 m de vuelo */
                const zg = !med ? zSu : nbE ? c.n + 0.3 - nbE * 2.9 : c.n + 0.3, ex = (b[0] - a[0]) / L, ey = (b[1] - a[1]) / L; let nx = ey, ny = -ex; if (((a[0] + b[0]) / 2 - cxC) * nx + ((a[1] + b[1]) / 2 - cyC) * ny < 0) { nx = -nx; ny = -ny; }
                const kc = COLT[Math.floor(rnd() * COLT.length)]; for (let m = Math.ceil(-u0 * MM / MM); ; m++) { const s0 = (m - u0) * MM + 0.35, s1 = (m + 1 - u0) * MM - 0.35; if (s0 >= L) break; if (s0 < 0 || s1 > L) continue;
                  const A = [a[0] + ex * s0 + nx * 0.05, a[1] + ey * s0 + ny * 0.05], B = [a[0] + ex * s1 + nx * 0.05, a[1] + ey * s1 + ny * 0.05], A2 = [A[0] + nx * 1.3, A[1] + ny * 1.3], B2 = [B[0] + nx * 1.3, B[1] + ny * 1.3], z1 = zg + 2.75, z2 = zg + 2.2, w = (s1 - s0) / 0.8;
                  for (const [x, y, z, u, v] of [[A[0], A[1], z1, 0, 1], [B[0], B[1], z1, w, 1], [B2[0], B2[1], z2, w, 0], [A[0], A[1], z1, 0, 1], [B2[0], B2[1], z2, w, 0], [A2[0], A2[1], z2, 0, 0],
                      [A2[0], A2[1], z2, 0, 1], [B2[0], B2[1], z2, w, 1], [B2[0], B2[1], z2 - 0.25, w, 0], [A2[0], A2[1], z2, 0, 1], [B2[0], B2[1], z2 - 0.25, w, 0], [A2[0], A2[1], z2 - 0.25, 0, 0]]) { tP.push(x, z, -y); tU.push(u, v); tC.push(...kc); } } }
              /* 5-dic (Carlos: «¿se pueden comenzar a vestir los bloques desde donde cruzan con el suelo de la carretera?… todo es la casa y se viste desde el nivel del suelo»):
                 cada fachada libre se viste desde el suelo que tiene delante (acera o el punto más bajo del terreno) hasta el tejado, en plantas iguales; la baja, a ras de suelo */
              /* 5-dic (Carlos: «pensaba que estaba resuelto lo de hundirse los edificios»): un bloque largo en una calle en cuesta tenía una sola base (la del punto más bajo) y,
                 cuesta arriba, la acera le tapaba la planta baja. Ahora la fachada libre se viste por tramos de ~12 m (3 módulos), cada uno desde el suelo que tiene delante */
              const exG0 = (b[0] - a[0]) / L, eyG0 = (b[1] - a[1]) / L; let nxT = eyG0, nyT = -exG0; if (((a[0] + b[0]) / 2 - cxC) * nxT + ((a[1] + b[1]) / 2 - cyC) * nyT < 0) { nxT = -nxT; nyT = -nyT; }
              const suT = (s_) => { const x = a[0] + exG0 * s_, y = a[1] + eyG0 * s_; let h = suPue(x + nxT * 0.6, y + nyT * 0.6);   /* pegado a la pared: si hay explanada a la altura de la casa, manda ella */ const rc = carreteraCerca(x + nxT * 4, y + nyT * 4); if (h == null && rc && rc.sup !== 5 && rc.d < rc.w + 1) h = rc.z + 0.12; return h; };   // el suelo pegado a la fachada manda; la carretera, solo si no hay suelo de pueblo
              const TRZ = []; if (med || L < 3) TRZ.push([0, L]); else {   /* tramos de módulos enteros con menos de 0,9 m de cuesta delante */
                const cortes = [0]; for (let k = Math.ceil(u0); (k - u0) * MM < L - 0.5; k++) { const s_ = (k - u0) * MM; if (s_ > 0.5) cortes.push(s_); } cortes.push(L);
                let t0 = 0, lo = 1e9, hi = -1e9; for (let q = 0; q < cortes.length - 1; q++) { let l2 = lo, h2 = hi; for (const f_ of [0, 0.5, 1]) { const h = suT(cortes[q] + (cortes[q + 1] - cortes[q]) * f_); if (h != null) { l2 = Math.min(l2, h); h2 = Math.max(h2, h); } }
                  if (q > 0 && h2 - l2 > 0.9 && cortes[q] - cortes[t0] >= 2) { TRZ.push([cortes[t0], cortes[q]]); t0 = q; lo = 1e9; hi = -1e9; q--; continue; } lo = l2; hi = h2; } TRZ.push([cortes[t0], L]); }
              const aG = a, bG = b, LG = L, u0G = u0, zSuG = zSu, exG = (b[0] - a[0]) / L, eyG = (b[1] - a[1]) / L;
              for (const [ts0, ts1] of TRZ) { const a = [aG[0] + exG * ts0, aG[1] + eyG * ts0], b = [aG[0] + exG * ts1, aG[1] + eyG * ts1], L = ts1 - ts0, u0 = u0G + ts0 / MM;
                let zSu = zSuG; if (!med) { let zl = 1e9; const nn = Math.max(2, Math.ceil(L / 2)); for (let t = 0; t <= nn; t++) { const h = suT(ts0 + L * t / nn); if (h != null) zl = Math.min(zl, h); }
                  if (zl < 1e8) zSu = Math.max(zSuG, Math.min(zl, c.n + 0.3)); }
              const FL = []; if (!med) { const zS2 = Math.max(zSu, c.n + 0.3 - 11.6), Ht = top - zS2, nT = Math.max(1, Math.round(Ht / 2.9)), hT = Ht / nT; for (let k = 0; k < nT; k++) FL.push({ z0: zS2 + k * hT, z1: zS2 + (k + 1) * hT, pb: k === 0, f: k }); }
                else { if (!fDesde) for (let k = nbE - 1; k >= 0; k--) { const z1 = c.n + 0.3 - k * 2.9; FL.push({ z0: z1 - 2.9, z1, pb: k === nbE - 1, f: -1 }); } for (let f = fDesde; f < nf; f++) { const z0 = c.n + 0.3 + f * hp; FL.push({ z0, z1: z0 + hp, pb: f === 0 && !nbE, f }); } }
                for (const FF of FL) { const z0 = FF.z0, f = FF.f, pb = FF.pb; quadF(a, b, L, u0, z0, FF.z1, pb && pu ? 0 : 0.5, pb && esT ? pT : pb && !pu && inf.pV != null ? inf.pV : null);
                  if (f >= 1 && pu && !inf.viejo && inf.balcon && inf.balcon !== 'no') { const ex = (b[0] - a[0]) / L, ey = (b[1] - a[1]) / L; let nx = ey, ny = -ex; if (((a[0] + b[0]) / 2 - cxC) * nx + ((a[1] + b[1]) / 2 - cyC) * ny < 0) { nx = -nx; ny = -ny; }
                    const fondo = inf.balcon === 'corrido' ? 0.45 : 0.55, tramos = [];
                    if (inf.balcon === 'corrido') { if (L > 2) tramos.push([0.25, L - 0.25]); }
                    else { const bw = inf.balcon === 'doble' ? inf.venW + 1.5 : inf.venW + 0.6; for (let m = 0; ; m++) { const sc = (m + 0.5 - u0) * MM; if (sc - bw / 2 > L) break; if (sc - bw / 2 >= 0.2 && sc + bw / 2 <= L - 0.2) tramos.push([sc - bw / 2, sc + bw / 2]); } }
                    const Bt = BAL[inf.baranda] || BAL.forja, kL = cp2.map(v => v * 0.9);
                    for (const [s0, s1] of tramos) { const A = [a[0] + ex * s0, a[1] + ey * s0], B = [a[0] + ex * s1, a[1] + ey * s1], A2 = [A[0] + nx * fondo, A[1] + ny * fondo], B2 = [B[0] + nx * fondo, B[1] + ny * fondo], zl = z0 + 0.02, zb = z0 - 0.12, zt = zl + 1.0;
                      for (const [x, y, z] of [[A[0], A[1], zl], [B[0], B[1], zl], [B2[0], B2[1], zl], [A[0], A[1], zl], [B2[0], B2[1], zl], [A2[0], A2[1], zl], [A2[0], A2[1], zb], [B2[0], B2[1], zb], [B2[0], B2[1], zl], [A2[0], A2[1], zb], [B2[0], B2[1], zl], [A2[0], A2[1], zl]]) { lP.push(x, z, -y); lC.push(...kL); }   // losa y su canto
                      const Lb = s1 - s0, uL = Lb / 0.9, uF = fondo / 0.9;
                      for (const [P1, P2, uu] of [[A2, B2, uL], [A, A2, uF], [B, B2, uF]]) for (const [x, y, z, u, v] of [[P1[0], P1[1], zl, 0, 0], [P2[0], P2[1], zl, uu, 0], [P2[0], P2[1], zt, uu, 1], [P1[0], P1[1], zl, 0, 0], [P2[0], P2[1], zt, uu, 1], [P1[0], P1[1], zt, 0, 1]]) { Bt[0].push(x, z, -y); Bt[1].push(u, v); Bt[2].push(...inf.colB); } } } }
              } }
            const T = c.tj, kt = E.teja.map(v => v * (0.9 + rnd() * 0.2)); if (es) continue;
            const TJ = matR2 && TJS.get(c);
            if (TJ && TJ.az) { /* 5-dic: AZOTEA — suelo plano con su textura, pretil de 1,05 m del color de la fachada y casetón de escalera */
              const kw = 0.9 + rnd() * 0.2, kt2 = [kw, kw, kw]; const v2a = pts.map(p => new THREE.Vector2(p[0], p[1])); let trs = []; try { trs = THREE.ShapeUtils.triangulateShape(v2a, []); } catch (e) {}
              for (const tr3 of trs) for (const q of tr3) { rP2.push(pts[q][0], top + 0.03, -pts[q][1]); rU2.push(pts[q][0] / 3, pts[q][1] / 3); rC2.push(...kt2); rK2.push(TJ.k); }
              const kP = (ATL.info[PIEL.get(c)] && ATL.info[PIEL.get(c)].col) ? ATL.info[PIEL.get(c)].col.map(v => v * 0.92) : E.pared;
              for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; const A = [a[0], top, -a[1]], B = [b[0], top, -b[1]], A1 = [a[0], top + 1.05, -a[1]], B1 = [b[0], top + 1.05, -b[1]]; tri(A, B, B1, kP); tri(A, B1, A1, kP); tri(A, B1, B, kP); tri(A, A1, B1, kP); }
              let ar = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) ar += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]); ar = Math.abs(ar) / 2;
              if (ar > 60) { let cx3 = 0, cy3 = 0; for (const q of pts) { cx3 += q[0] / pts.length; cy3 += q[1] / pts.length; } const L0 = Math.hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) || 1, ux = (pts[1][0] - pts[0][0]) / L0, uy = (pts[1][1] - pts[0][1]) / L0, vx = -uy, vy = ux, hw = 1.2, hc = 2.6;
                const P_ = (s1, s2, z) => [cx3 + ux * s1 + vx * s2, top + z, -(cy3 + uy * s1 + vy * s2)], kC = kP.map(v => v * 0.85), cs = [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]];
                for (let q = 0; q < 4; q++) { const [s1, s2] = cs[q], [t1, t2] = cs[(q + 1) % 4]; const A = P_(s1, s2, 0), B = P_(t1, t2, 0), A1 = P_(s1, s2, hc), B1 = P_(t1, t2, hc); tri(A, B, B1, kC); tri(A, B1, A1, kC); tri(A, B1, B, kC); tri(A, A1, B1, kC); }
                const T1 = P_(-hw, -hw, hc), T2 = P_(hw, -hw, hc), T3 = P_(hw, hw, hc), T4 = P_(-hw, hw, hc), kT = [0.55, 0.53, 0.5]; tri(T1, T2, T3, kT); tri(T1, T3, T4, kT); tri(T1, T3, T2, kT); tri(T1, T4, T3, kT); } }
            if (TJ && TJ.az && ATL.PAZ) { /* piezas sueltas por la azotea: 1 por cada 45 m² (máx. 9), sin pisar el pretil, el casetón ni otra pieza */
              let ar = 0, cx3 = 0, cy3 = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) ar += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]); ar = Math.abs(ar) / 2; for (const q of pts) { cx3 += q[0] / pts.length; cy3 += q[1] / pts.length; }
              const dentro = (x, y) => { let o = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const A = pts[i], B = pts[j]; if ((A[1] > y) !== (B[1] > y) && x < (B[0] - A[0]) * (y - A[1]) / (B[1] - A[1]) + A[0]) o = !o; } return o; };
              const dB = (x, y) => { let d = 1e9; for (let i = 0; i < pts.length; i++) { const A = pts[i], B = pts[(i + 1) % pts.length], dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - A[0]) * dx + (y - A[1]) * dy) / l2)); d = Math.min(d, Math.hypot(x - A[0] - t * dx, y - A[1] - t * dy)); } return d; };
              let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
              const puestos = ar > 60 ? [[cx3, cy3, 3.6]] : [], nPz = Math.min(9, Math.round(ar / 45));
              const quad = (k, x, y, ang, w, h, off) => { const ux = Math.cos(ang), uy = Math.sin(ang), nx = -uy * (off || 0), ny = ux * (off || 0), cu = (k % 4) / 4, cv = 1 - (Math.floor(k / 4) + 1) / 4, d = 1 / 4;
                const A = [x - ux * w / 2 + nx, y - uy * w / 2 + ny], B = [x + ux * w / 2 + nx, y + uy * w / 2 + ny];
                for (const [X, Y, z, u, v] of [[A[0], A[1], 0, 0, 0], [B[0], B[1], 0, 1, 0], [B[0], B[1], h, 1, 1], [A[0], A[1], 0, 0, 0], [B[0], B[1], h, 1, 1], [A[0], A[1], h, 0, 1]]) { aP.push(X, top + 0.03 + z, -Y); aU.push(cu + (0.004 + u * 0.992) * d, cv + (0.004 + v * 0.992) * d); } };
              for (let q = 0; q < nPz; q++) { const k = Math.floor(rnd() * ATL.PAZ.length), [, w, h, modo] = ATL.PAZ[k];
                for (let t = 0; t < 25; t++) { const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0); if (!dentro(x, y) || dB(x, y) < w / 2 + 0.6 || puestos.some(p => Math.hypot(p[0] - x, p[1] - y) < (p[2] + w) / 2 + 0.4)) continue;
                  puestos.push([x, y, w]); const ang = rnd() * Math.PI;
                  if (modo === 'caja') { const fo = w * 0.4; quad(k, x, y, ang, w, h, fo); quad(k, x, y, ang, w, h, -fo); quad(k, x, y, ang + Math.PI / 2, w * 0.8, h, w / 2); quad(k, x, y, ang + Math.PI / 2, w * 0.8, h, -w / 2);
                    const ux = Math.cos(ang), uy = Math.sin(ang), vx = -uy, vy = ux, P_ = (a1, a2) => [x + ux * a1 + vx * a2, top + 0.03 + h, -(y + uy * a1 + vy * a2)], kT = [0.6, 0.6, 0.6];
                    tri(P_(-w / 2, -fo), P_(w / 2, -fo), P_(w / 2, fo), kT); tri(P_(-w / 2, -fo), P_(w / 2, fo), P_(-w / 2, fo), kT); tri(P_(-w / 2, -fo), P_(w / 2, fo), P_(w / 2, -fo), kT); tri(P_(-w / 2, -fo), P_(-w / 2, fo), P_(w / 2, fo), kT); }
                  else { quad(k, x, y, ang, w, h); if (modo === 'cruz') quad(k, x, y, ang + Math.PI / 2, w, h); }
                  break; } } }
            else if (TJ) { const kw = 0.9 + rnd() * 0.2, kt2 = [kw, kw, kw]; for (let i = 0; i < T.t.length; i++) { const v = T.v[T.t[i]]; rP2.push(v[0], top + v[2], -v[1]); rU2.push(v[0] / TJ.esc, v[1] / TJ.esc); rC2.push(...kt2); rK2.push(TJ.k); } }
            else for (let i = 0; i < T.t.length; i++) { const v = T.v[T.t[i]]; rP.push(v[0], top + v[2], -v[1]); rU.push(v[0] / 1.9, v[1] / 1.9); rC.push(...kt); }
            continue; }
          for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length];
            for (const [z0, z1, k] of [[c.b, c.n + 0.3, cz], [c.n + 0.3, top, cp]]) { if (z1 <= z0) continue; const A = [a[0], z0, -a[1]], B = [b[0], z0, -b[1]], A1 = [a[0], z1, -a[1]], B1 = [b[0], z1, -b[1]]; tri(A, B, B1, k); tri(A, B1, A1, k); tri(A, B1, B, k); tri(A, A1, B1, k); } }
          const v2 = pts.map(p => new THREE.Vector2(p[0], p[1])); let tris = []; try { tris = THREE.ShapeUtils.triangulateShape(v2, []); } catch (e) {}
          const kt = es ? es.pared : E.teja.map(v => v * (0.9 + rnd() * 0.2)); for (const [a, b, cc] of tris) { tri([pts[a][0], top, -pts[a][1]], [pts[b][0], top, -pts[b][1]], [pts[cc][0], top, -pts[cc][1]], kt); tri([pts[a][0], top, -pts[a][1]], [pts[cc][0], top, -pts[cc][1]], [pts[b][0], top, -pts[b][1]], kt); } }
        if (pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
          const m = new THREE.Mesh(g, matV); m.castShadow = m.receiveShadow = true; m.name = 'pueblo-casas'; P.grupo.add(m); P.mCasas = m; }
        for (const [Pp, Uu, Cc, mat, nom] of [[fP, fU, fC, matF, 'pueblo-fachadas'], [rP, rU, rC, matR, 'pueblo-tejados'], [rP2, rU2, rC2, matR2, 'pueblo-tejados2'], [tP, tU, tC, matToldo, 'pueblo-toldos'], ...['recta', 'forja', 'pletina'].map(tb => [BAL[tb][0], BAL[tb][1], BAL[tb][2], matBar[tb], 'pueblo-barandillas'])]) { if (!Pp.length) continue; const g = new THREE.BufferGeometry(); if (mat === matF) g.setAttribute('piel', new THREE.Float32BufferAttribute(fK, 1)); if (mat === matR2) g.setAttribute('pielT', new THREE.Float32BufferAttribute(rK2, 1)); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(Uu, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals();
          const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; m.name = nom; P.grupo.add(m); }
        if (aP.length && ATL.matAz) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(aP, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(aU, 2)); g.computeVertexNormals();
          const m = new THREE.Mesh(g, ATL.matAz); m.castShadow = true; m.name = 'pueblo-azoteas'; P.grupo.add(m); }
        if (lP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(lP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(lC, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matLosa); m.castShadow = true; m.name = 'pueblo-balcones'; P.grupo.add(m); }
        /* 5-dic (Carlos: «esos bordes triangulados… una franja de granito que los tape a ambos lados de la carretera»): donde la carretera pasa junto al pavimento del pueblo,
           bordillo y franja de granito de 1,4 m pegados a la calzada; tapan el diente de sierra de la cuadrícula de 1 m */
        try { const gP = [], gC = [], gU = [], x0 = P.x0 - 5, y0 = P.y0 - 5, x1 = P.x0 + P.nx + 5, y1 = P.y0 + P.ny + 5;
          const pav = (x, y) => { const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i < 0 || j < 0 || i >= P.nx || j >= P.ny) return false; return P.tp[j * P.nx + i] > 0 && P.h[j * P.nx + i] >= 0; };
          const kG = [1, 1, 1], kB = [0.8, 0.8, 0.8];
          /* 5-dic (Carlos: «con más pequeño podemos tapar todo»): la acera llega en una pieza desde el bordillo hasta la fachada (rayo contra las paredes, hasta 15 m) */
          const PAR = new Map(), PC = 10; for (const c of P.casas) { const q = c.p; if (!q) continue; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length];
              for (let gx = Math.floor(Math.min(a[0], b[0]) / PC); gx <= Math.floor(Math.max(a[0], b[0]) / PC); gx++) for (let gy = Math.floor(Math.min(a[1], b[1]) / PC); gy <= Math.floor(Math.max(a[1], b[1]) / PC); gy++) { const k = gx + '_' + gy; if (!PAR.has(k)) PAR.set(k, []); PAR.get(k).push(a, Object.assign([b[0], b[1]], { c })); } } }
          /* 11-dic (Carlos: «aparecen zonas de pavimento fuera de los núcleos urbanos al salir de Prádena»): la acera de 1 m sin pavimento al lado solo donde hay alguna casa a menos de ~30 m */
          const cercaCasa = (x, y) => { const gx = Math.floor(x / PC), gy = Math.floor(y / PC); for (let a2 = -3; a2 <= 3; a2++) for (let b2 = -3; b2 <= 3; b2++) if (PAR.has((gx + a2) + '_' + (gy + b2))) return true; return false; };
          const rayo = (x, y, dx, dy, max) => { let best = max; rayo.c = null; const vis = new Set(); for (let t = 0; t <= max; t += PC / 2) { const k = Math.floor((x + dx * t) / PC) + '_' + Math.floor((y + dy * t) / PC); if (vis.has(k)) continue; vis.add(k); const L = PAR.get(k); if (!L) continue;
              for (let i = 0; i < L.length; i += 2) { const a = L[i], b = L[i + 1], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-9) continue; const u = ((a[0] - x) * ey - (a[1] - y) * ex) / den, v = ((a[0] - x) * dy - (a[1] - y) * dx) / den; if (u > 0 && u < best && v >= 0 && v <= 1) { best = u; rayo.c = L[i + 1].c; } } } return best; };
          for (const ar of RED.aristas) { const Q = ar.p; if (!Q || Q.length < 2) continue; let dentro = false; for (const q of Q) if (q[0] > x0 && q[0] < x1 && q[1] > y0 && q[1] < y1) { dentro = true; break; } if (!dentro) continue;
            const D = []; for (let k = 0; k < Q.length - 1; k++) { const p = Q[k], q = Q[k + 1]; if (p[3] === 3 || p[3] === 5 || q[3] === 3 || q[3] === 5) { D.push(null); continue; } const L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / 1.5));
              for (let i = 0; i < n; i++) { const t = i / n; D.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t, ANCHO[p[3]] || 3, p[3]]); } } D.push(null);
            for (const lado of [1, -1]) { let prev = null;
              for (let k = 0; k < D.length; k++) { const d = D[k], dn = D[k + 1] || D[k - 1]; if (!d || !dn || d[0] < x0 || d[0] > x1 || d[1] < y0 || d[1] > y1) { prev = null; continue; }
                let tx = (D[k + 1] ? D[k + 1][0] - d[0] : d[0] - D[k - 1][0]), ty = (D[k + 1] ? D[k + 1][1] - d[1] : d[1] - D[k - 1][1]); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; const nx = -ty * lado, ny = tx * lado, w = d[3];
                const hasta = rayo(d[0] + nx * w, d[1] + ny * w, nx, ny, 15); let ok = false; for (let o = 1; o <= Math.min(hasta, 15); o += 1) if (pav(d[0] + nx * (w + o), d[1] + ny * (w + o))) { ok = true; break; } const cHit = rayo.c; if (!ok && hasta < 12 && cHit && cHit.md && cHit.md.some(v => v)) ok = true; let sinPav = false; if (!ok && C.ACERA_1M !== false && d[4] !== 2 && d[4] !== 4 && cercaCasa(d[0] + nx * (w + 0.5), d[1] + ny * (w + 0.5))) { const i3 = Math.round(d[0] + nx * (w + 0.5) - P.x0), j3 = Math.round(d[1] + ny * (w + 0.5) - P.y0); if (i3 >= 0 && j3 >= 0 && i3 < P.nx && j3 < P.ny && P.h[j3 * P.nx + i3] >= 0) { ok = true; sinPav = true; } }
                /* 11-dic (Carlos: «junto a la carretera tiene que haber una acera de un ancho mínimo si hay sitio, 1 metro, pero si hay una casa no debe pisar la casa»): dentro del pueblo y junto al asfalto, 1 m aunque no haya pavimento al lado; nunca más allá de la pared (antes hasta 0,5 m dentro) */
                let anchoA = hasta < 15 ? Math.min(sinPav ? 1.0 : 15, hasta - 0.05) : (sinPav ? 1.0 : 2.0);
                for (let o = 0.6; o < anchoA; o += 0.6) { const rr = carreteraCerca(d[0] + nx * (w + o), d[1] + ny * (w + o)); if (rr && rr.d < rr.w - 0.2) { anchoA = o - 0.4; break; } }   /* 5-dic: no pisar el asfalto de otra calle (bocas de los cruces) */
                if (C._catRect && C.CATEDRAL_PLANO !== false) { const R_ = C._catRect, ddx = Math.max(R_[0] - 30 - d[0], 0, d[0] - R_[1] - 30), ddy = Math.max(R_[2] - 30 - d[1], 0, d[1] - R_[3] - 30); if (!ddx && !ddy) anchoA = Math.min(anchoA, 2.0); }   /* 16-dic (persona «hundida» junto a la catedral): alrededor de la explanada, acera de 2 m como mucho; más ancha tapaba la rampa */
                if (anchoA < 0.3) ok = false;
                const cur = ok ? { a: [d[0] + nx * (w - 0.05), d[1] + ny * (w - 0.05)], b: [d[0] + nx * (w + anchoA), d[1] + ny * (w + anchoA)], z: (() => { const c = carreteraCerca(d[0], d[1]); return c && c.d < 2 ? c.z : d[2]; })() } : null;
                if (cur) { /* 5-dic (Carlos: «cuando la calle está en rampa no queda muy bien»): el borde de fuera, a la altura del pavimento del pie de la fachada (si está más alto); la acera queda con pendiente de lado */
                  const bx = cur.b[0] - nx * 0.4, by = cur.b[1] - ny * 0.4, i2 = Math.round(bx - P.x0), j2 = Math.round(by - P.y0); let zb = cur.z;
                  if (i2 >= 0 && j2 >= 0 && i2 < P.nx && j2 < P.ny) { const v = P.h[j2 * P.nx + i2]; if (v >= 0 && C.ACERA_RAMPA) zb = Math.max(cur.z, Math.min(cur.z + 2.5, P.zbase + v / 20 + 0.12 - 0.13));   /* 5-dic: apagado */ }
                  cur.zb = zb; }
                if (prev && cur) { const zA = prev.z, zB = cur.z;
                  const quad = (A, B, C2, D2, k3) => { for (const [x, y, z] of [A, B, C2, A, C2, D2]) { gP.push(x, z, -y); gC.push(...k3); gU.push(k3 === kB ? (x + y) / 1.2 : x / 1.2, k3 === kB ? z / 1.2 : y / 1.2); } };
                  quad([prev.a[0], prev.a[1], zA + 0.13], [cur.a[0], cur.a[1], zB + 0.13], [cur.b[0], cur.b[1], cur.zb + 0.13], [prev.b[0], prev.b[1], prev.zb + 0.13], kG);   // franja de granito
                  quad([prev.a[0], prev.a[1], zA - 0.05], [cur.a[0], cur.a[1], zB - 0.05], [cur.a[0], cur.a[1], zB + 0.13], [prev.a[0], prev.a[1], zA + 0.13], kB); }   // cara del bordillo
                prev = cur; } } }
          if (gP.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(gP, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(gC, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(gU, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, matBordillo); m.receiveShadow = true; m.name = 'pueblo-bordillo'; P.grupo.add(m); C.bordillos = (C.bordillos || 0) + gP.length / 18; } } catch (e) { C.errorBordillo = String(e).slice(0, 200); }
        /* 5-dic (Carlos: «las zonas verdes entre casas quedarán mejor con árboles»): árboles de los parques del casco (los pone el generador) */
        if (C.ARBOLES_PUEBLO && P.arboles && P.arboles.length) {   // 5-dic (Carlos: «no hagamos los árboles aún»): apagado; C5.ARBOLES_PUEBLO = true para verlos const n = P.arboles.length, M4 = new THREE.Matrix4(), Qn = new THREE.Quaternion(), Sv = new THREE.Vector3(), Pv = new THREE.Vector3();
          const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.22, 2.6, 6).translate(0, 1.3, 0), new THREE.MeshLambertMaterial({ color: 0x5a4130 }), n);
          const co = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 1).translate(0, 3.9, 0), new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), n);
          const VERDES = [new THREE.Color(0x3f6b2a), new THREE.Color(0x4f7a32), new THREE.Color(0x355e2c)]; let sd = (P.x0 * 31 + P.y0) % 2147483647 || 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
          P.arboles.forEach(([x, y, z, t], i) => { const e = 0.8 + r() * 0.5; Qn.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * 6.28); Sv.set(e, e * (0.9 + r() * 0.3), e); Pv.set(x, z - 0.2, -y); M4.compose(Pv, Qn, Sv); tr.setMatrixAt(i, M4); co.setMatrixAt(i, M4); co.setColorAt(i, VERDES[t % 3]); });
          tr.castShadow = co.castShadow = true; tr.name = 'pueblo-arboles-tronco'; co.name = 'pueblo-arboles'; P.grupo.add(tr, co); C.arbolesPueblo = (C.arbolesPueblo || 0) + n; }
        for (let i = 0; i < P.cajas.length; i++) P.cajas[i].b = i + 1 < P.cajas.length ? P.cajas[i + 1].a : pos.length / 3; prepararVestido(P); }   }

  function plegar(x, y, h) { return topePueblo(x, y, padAltura(x, y, plegar0(x, y, h))); }
  function enPuente(x, y) { const L = C.puCel && C.puCel.get(Math.floor(x / 200) + '_' + Math.floor(y / 200)); if (!L) return false;
    for (const q of L) { const A = q.za0 || q.a, B = q.zb0 || q.b, dx = B[0] - A[0], dy = B[1] - A[1], l2 = dx * dx + dy * dy || 1, t = ((x - A[0]) * dx + (y - A[1]) * dy) / l2; if (t < 0 || t > 1) continue; const px = A[0] + dx * t, py = A[1] + dy * t; if (Math.hypot(x - px, y - py) < q.w + 24) return true; } return false; }
  C.enPuente = enPuente;
  setInterval(() => { try { const S = C.matasCuadros, k = window.v3 && v3.cam; if (!S || !k) return; const p = k.position;   /* 7-dic tarde: matas sólo cerca de la cámara */
      for (const im of S) { if (!im.parent) { S.delete(im); continue; } const b = im.boundingSphere; if (!b) continue; const w = im.parent.matrixWorld.elements, cx = b.center.x + w[12], cz = b.center.z + w[14]; im.visible = Math.hypot(cx - p.x, cz - p.z) < 150 + b.radius; } } catch (e) {} }, 700);
  function plegarVia(x, y, h) { const L = C.viaCel && C.viaCel.get(Math.floor(x / 200) + '_' + Math.floor(y / 200)); if (!L) return h; let best = null, bd = 1e9, bz = 0;
    for (const sg of L) { const dx = sg[3] - sg[0], dy = sg[4] - sg[1], l2 = dx * dx + dy * dy || 1; let t = ((x - sg[0]) * dx + (y - sg[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - sg[0] - dx * t, y - sg[1] - dy * t); if (d < bd) { bd = d; best = sg; bz = sg[2] + (sg[5] - sg[2]) * t; } }
    if (!best || bd > 2.6 + 12) return h; if (best[6]) return Math.min(h, bz - 6);   /* puente del tren: el terreno, por debajo */
    const zb = bz - 0.45; if (bd <= 2.6) return zb; let t = (bd - 2.6) / 12; t = t * t * (3 - 2 * t); return zb * (1 - t) + h * t; }   /* explanada de balasto y talud de 12 m (trinchera o terraplén) */
  function plegarPista(x, y, h) { const L = C.ciCel && C.ciCel.get(Math.floor(x / 100) + '_' + Math.floor(y / 100)); if (!L) return h; let bd = 1e9, bz = 0, bw = 2;
    for (const sg of L) { const dx = sg[3] - sg[0], dy = sg[4] - sg[1], l2 = dx * dx + dy * dy || 1; let t = ((x - sg[0]) * dx + (y - sg[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - sg[0] - dx * t, y - sg[1] - dy * t); if (d < bd) { bd = d; bz = sg[2] + (sg[5] - sg[2]) * t; bw = sg[6]; } }
    const nuc = bw + 0.8; if (bd > nuc + 8) return h; if (bd <= nuc) return bz - 0.06; let t = (bd - nuc) / 8; t = t * t * (3 - 2 * t); return (bz - 0.06) * (1 - t) + h * t; }   /* camino de la pista: llano bajo él y talud de 8 m */
  function plegar0(x, y, h) { const h0 = h, hA = plegarAgua(x, y, h); h = plegarPista(x, y, plegarVia(x, y, hA));
    if (hA < h0 - 0.05) { const c = carreteraCerca(x, y); if (!c || c.sup === 5 || c.d > c.w + 1.2) return Math.min(h, plegarCarretera(x, y, h)); }   /* 5-dic (Carlos: «mira el río», entrada de Prádena): en un cauce, ningún terraplén rellena el agua; sólo la calzada pasa por encima */
    if (enPuente(x, y)) return Math.min(h, plegarCarretera(x, y, h));   /* junto al puente la carretera sólo REBAJA (no tapa la calzada) y nunca rellena (no tapa el río) */ return plegarCarretera(x, y, h); }
  function plegarCarretera(x, y, h) { let c = carreteraCerca(x, y); if (!c || c.sup === 5) return h;
    if (c.sup === 3) { const n = carreteraCerca(x, y, true); if (n && n.d < n.w + 1.2 + TALUD) c = n; else return Math.min(h, c.z - 4 + Math.max(0, c.d - c.w - 6) * 0.7); }
    const nucleo = h > c.z ? c.w + 7.1 : c.w + 1.2; if (c.d <= nucleo) return c.z - 0.12;   /* MOTOR (Carlos: dientes de monte sobre la calzada): en trinchera, llano hasta 7,1 m del borde (la diagonal de la malla de 5 m); en terraplén, como antes */   /* carretera manda sobre el agua */ if (c.d >= nucleo + TALUD) return h; let t = (c.d - nucleo) / TALUD; t = t * t * (3 - 2 * t); return (c.z - 0.12) * (1 - t) + h * t; }
  /* R26 (Carlos: «falta la vía y la catenaria»): las piezas de media distancia (puntos cada 25 m) no recogían la trinchera de 9 m de la vía y la tapaban; ahí el terreno baja a la vía en 12 m más a cada lado */
  function padGrueso(x, y, h) { if (!nPads) return h; const L = PADS.get(Math.floor(x / PADC) * 100003 + Math.floor(y / PADC)); if (!L) return h; let r = h;
    for (const p of L) { if (!p.via) continue; const dx = x - p.x, dy = y - p.y, a = dx * p.ux + dy * p.uy, b = -dx * p.uy + dy * p.ux; if (Math.abs(a) < p.ha + 12 && Math.abs(b) < p.hb + 12) r = Math.min(r, p.h); } return r; }
  function plegarGrueso(x, y, h) { return padGrueso(x, y, plegarGrueso0(x, y, h)); }
  /* la vía en la malla de 25 m: a menos de 25 m de la vía, el terreno nunca por encima de ella (si no, los cuadros de 25 m la tapaban); luego sube a 0,5 m por metro */
  function viaGrueso(x, y, h) { if (!C.viaCel) return h; const cx = Math.floor(x / 200), cy = Math.floor(y / 200); let bd = 1e9, bz = 0;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const sg of (C.viaCel.get((cx + i) + '_' + (cy + j)) || [])) { if (sg[6]) continue; const dx = sg[3] - sg[0], dy = sg[4] - sg[1], l2 = dx * dx + dy * dy || 1; let t = ((x - sg[0]) * dx + (y - sg[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; const d = Math.hypot(x - sg[0] - dx * t, y - sg[1] - dy * t); if (d < bd) { bd = d; bz = sg[2] + (sg[5] - sg[2]) * t; } }
    if (bd > 120) return h; return Math.min(h, bz - 0.6 + Math.max(0, bd - 25) * 0.5); }
  function plegarGrueso0(x, y, h) { h = viaGrueso(x, y, plegarAgua(x, y, h)); { const hp = plegarPista(x, y, h); if (hp < h) h = hp; } let c = carreteraCerca(x, y); if (!c || c.sup === 5) return h;
    if (c.sup === 3) { const n = carreteraCerca(x, y, true); if (n && n.d < n.w + 25) c = n; else return Math.min(h, c.z - 4 + Math.max(0, c.d - c.w - 25) * 0.5); }
    return Math.min(plegar(x, y, h), c.z - 0.6 + Math.max(0, c.d - c.w - 25) * 0.5); }
  // ---- mallas (idénticas a la C5) ----
  const fotograma = () => new Promise(r => requestAnimationFrame(r));
  /* R19 · usos del suelo (CORINE 2018 + OSM + especie por altitud, con correcciones puntuales encima): el color del terreno según lo que hay y la estación */
  const US = { ind: null, p: new Map(), est: null };
  async function usosIndice() { if (US.ind) return US.ind; try { const d = await (await fetch(RAIZ + 'usos/indice.json')).json(); US.ind = new Set(d.piezas); } catch (e) { C.sinRed = Date.now(); return new Set(); } return US.ind; }
  function usoPieza(k) { if (US.p.has(k)) return US.p.get(k); const pr = (async () => { const ind = await usosIndice(); if (!ind.has(k)) return null;
      try { const b = await (await fetch(RAIZ + 'usos/' + k + '.png?v=15dic-c')).blob(), bmp = await createImageBitmap(b), c = document.createElement('canvas'); c.width = bmp.width; c.height = bmp.height;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0); const px = g.getImageData(0, 0, c.width, c.height).data, d = new Uint8Array(c.width * c.height);
        for (let i = 0; i < d.length; i++) d[i] = px[i * 4]; const o = { d, w: c.width }; US.p.set(k, o); return o; } catch (e) { C.errorUsos = String(e).slice(0, 200); return null; } })();
    US.p.set(k, pr); return pr; }
  async function usosZona(x, y) { const a = Math.floor(x / 20000), b = Math.floor(y / 20000), L = []; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) L.push(usoPieza((a + dx) + '_' + (b + dy))); await Promise.all(L); }
  function claseEn(x, y) { const a = Math.floor(x / 20000), b = Math.floor(y / 20000), o = US.p.get(a + '_' + b); if (!o || !o.d) return 0;
    const i = Math.min(800, Math.max(0, Math.round((x - a * 20000) / 25))), j = Math.min(800, Math.max(0, Math.round((y - b * 20000) / 25))); return o.d[j * 801 + i]; }
  C.claseEn = claseEn;
  /* paleta por estación: [primavera, verano, otoño, invierno] */
  /* paleta por estación [primavera, verano, otoño, invierno] (decidido con Carlos, 1-dic):
     pastos verdes en invierno y primavera (en primavera con flores), secos en verano; caducos de colores en otoño y pelados en invierno; pinos y encinas siempre verdes */
  const PAL = { 1: [[.66, .60, .56]], 2: [[.62, .60, .60]],
    3: [[.44, .66, .24], [.90, .76, .40], [.62, .47, .33], [.60, .48, .35]],      // cereal: verde, dorado, arado, arado (7-dic noche, Carlos: «en otoño e invierno surcos en tierra»)
    4: [[.36, .66, .24], [.44, .66, .26], [.56, .58, .30], [.42, .56, .30]],      // huerta / regadío
    5: [[.58, .58, .36], [.68, .60, .40], [.60, .56, .38], [.56, .54, .38]],      // olivar / viña (tierra con matas)
    6: [[.36, .68, .22], [.78, .70, .38], [.44, .64, .26], [.38, .60, .28]],      // pradera
    7: [[.46, .68, .26], [.84, .74, .42], [.56, .64, .32], [.46, .60, .30]],      // pastizal
    8: [[.40, .52, .28], [.56, .54, .34], [.48, .48, .30], [.42, .48, .32]],      // matorral
    9: [[.24, .38, .18]],                                                            // encinar (siempre verde)
    10: [[.42, .64, .24], [.80, .70, .40], [.54, .62, .32], [.44, .60, .30]],     // dehesa (pasto bajo encinas)
    11: [[.36, .60, .20], [.26, .48, .18], [.74, .50, .18], [.48, .40, .32]],     // robledal: verde, verde oscuro, ocre-naranja, pelado
    12: [[.36, .60, .20], [.26, .48, .18], [.74, .50, .18], [.48, .40, .32]],
    13: [[.16, .32, .16], [.16, .31, .16], [.16, .31, .16], [.15, .29, .17]],    // pino silvestre
    14: [[.24, .38, .18], [.26, .38, .18], [.25, .37, .18], [.23, .35, .19]],    // pinar bajo
    15: [[.26, .48, .20], [.22, .42, .18], [.52, .44, .20], [.30, .34, .24]],    // mixto
    16: [[.24, .60, .18], [.24, .56, .18], [.46, .58, .20], [.32, .50, .26]],     // ribera: más verde (Carlos, 5-dic: «más verde las riberas de los ríos»), también en verano
    17: [[.56, .54, .51]], 18: [[.48, .60, .34], [.70, .66, .44], [.58, .58, .40], [.55, .58, .40]],
    19: [[.30, .42, .45]], 20: [[.34, .62, .26], [.40, .58, .28], [.48, .54, .28], [.36, .54, .30]] };
  const FLORES = new Set([6, 7, 10, 18, 20]), FLOR = [[.95, .85, .25], [.95, .95, .92], [.66, .45, .80], [.90, .60, .25]];
  function estacionN() { let m = new Date().getMonth(); try { if (typeof mesDeEstacion === 'function') m = mesDeEstacion(); } catch (e) {} return m >= 2 && m <= 4 ? 0 : m >= 5 && m <= 7 ? 1 : m >= 8 && m <= 10 ? 2 : 3; }
  const ruido = (x, y) => { const s = Math.sin(x * 0.0123 + y * 0.0457) * 43758.5453 + Math.sin(x * 0.031 - y * 0.017) * 12345.67; return s - Math.floor(s); };
  /* 2-dic (Carlos: «vestir nuestros paisajes… suelo con textura»): dentro de los pueblos el suelo no es gris: entre casas hay patios de tierra, hierba, huertos y eras, en manchas */
  const URB = [[[.56, .49, .37], [.62, .54, .40], [.58, .50, .38], [.54, .48, .37]], [[.44, .58, .28], [.70, .63, .40], [.54, .58, .32], [.46, .54, .32]], [[.36, .56, .24], [.40, .56, .26], [.48, .52, .30], [.44, .48, .32]], [[.64, .58, .46], [.70, .63, .48], [.66, .60, .47], [.62, .57, .46]]];
  /* R24 (Carlos: «pavimentado en ciudades - Madrid, Segovia, en núcleo urbano, que no tengan campo en mitad de las calles»): en las 46 ciudades grandes, el suelo urbano es pavimento (asfalto y losa de granito en manchas); parques y descampados siguen con su color */
  let NUC = null; const PAV = [[.44, .45, .47], [.60, .59, .56], [.52, .52, .52]];
  function nucleos() { if (NUC) return NUC; const L = window.RECURSOS_SIM && RECURSOS_SIM.nucleosGrandes; if (!L || !C.aC5s || typeof v3 === 'undefined' || !v3.aXZ) return null;
    try { NUC = L.map(([n, la, lo, pop]) => { const q = v3.aXZ(la, lo), [X, Y] = C.aC5s(q.x, q.z), q2 = v3.aXZ(la + 0.001, lo), [X2, Y2] = C.aC5s(q2.x, q2.z), lu = Math.hypot(X2 - X, Y2 - Y) / 111; return { x: X, y: Y, r2: Math.pow((pop > 1e6 ? 12000 : pop > 1e5 ? 3500 : pop > 4e4 ? 2500 : 1800) * lu, 2) }; }); } catch (e) { NUC = null; } return NUC; }
  const enCiudad = (x, y) => { const N = nucleos(); if (!N) return false; for (const c of N) if ((x - c.x) * (x - c.x) + (y - c.y) * (y - c.y) < c.r2) return true; return false; };
  /* 5-dic (Carlos: «los carteles de las montañas ya debemos quitarlos dentro de los pueblos y ciudades»): rejilla de casas de los pueblos cargados */
  const PCEN = new Map(); C.claseEn = (x, y) => { const a = Math.floor(x / 20000), b = Math.floor(y / 20000), o = US.p && US.p.get(a + '_' + b); if (!o || !o.d) return -1; const i = Math.max(0, Math.min(800, Math.round((x - a * 20000) / 25))), j = Math.max(0, Math.min(800, Math.round((y - b * 20000) / 25))); return o.d[j * 801 + i]; };   /* 7-dic noche: uso del suelo y estación para cultivos.js */ C.estacion = () => (US.est == null ? estacionN() : US.est); C.enPuebloXY = (X, Y) => { let n = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) n += PCEN.get((Math.floor(X / 60) + dx) + '_' + (Math.floor(Y / 60) + dy)) || 0; return n >= 6; };
  C._pcen = PCEN;
  C.enCiudadXZ = (x, z) => { if (!C.aC5s) return false; const [X, Y] = C.aC5s(x, z); return enCiudad(X, Y); };
  /* 14-dic (Carlos: «a la derecha hay mucho verde», «hay que meter más decoración en la ciudad»): la capa «pavimento» estaba apagada desde el 5-dic («cuando tengan edificios»); Madrid ya los tiene: a 12 km de Sol el suelo urbano va pavimentado aunque la capa siga apagada para las demás ciudades */
  const enMadrid = (x, y) => x != null && Math.hypot(x - 44998, y - 44325) < 12000; C.enMadrid = enMadrid;
  function colorDe(cl, est, x, y) { if ((cl === 1 || cl === 2) && x != null && (typeof capaOn !== 'function' || capaOn('pavimento') || enMadrid(x, y)) && enCiudad(x, y)) {   /* 5-dic: sin edificios, en las ciudades tampoco pavimento: solares de tierra y hierba */ const q = ruido(x * 0.02 + 5.3, y * 0.02 - 2.1); return PAV[q < 0.45 ? 0 : q < 0.8 ? 1 : 2]; }
    if ((cl === 1 || cl === 2) && x != null) { const q = ruido(x * 0.013 + 3.1, y * 0.013 - 1.7), q2 = ruido(x * 0.05, y * 0.05), L = cl === 2 ? URB[q < 0.6 ? 3 : 0] : URB[q < 0.38 ? 0 : q < 0.72 ? 1 : q2 < 0.5 ? 2 : 3]; return L[Math.min(est, 3)]; }
    const p = PAL[cl]; if (!p) return null; return p[Math.min(est, p.length - 1)]; }
  /* 5-dic · TEXTURAS DEL SUELO (hojas de Gemini): cada uso lleva su textura; la estación elige cuál (prado/pasto seco, cereal/rastrojo/arado/barbecho) */
  const MATCL = [0, 7, 7, 1, 0, 7, 0, 0, 6, 4, 0, 3, 3, 2, 2, 3, 8, 5, 9, 8, 0];   /* clase de uso → material */
  const SLOT = [[0, 1, 0, 0], [2, 3, 4, 4], [6, 6, 6, 6], [7, 7, 7, 7], [8, 8, 8, 8], [9, 9, 9, 9], [10, 10, 10, 10], [11, 11, 11, 11], [12, 12, 12, 12], [13, 13, 13, 13]];
  const WT = new Float32Array(12); C.WT = WT; C.SU = null;
  const SU = { tex: { value: null }, slot: { value: new Float32Array(10) }, on: { value: 0 } }; C.SU = SU;
  function slotsEstacion() { const e = US.est == null ? estacionN() : US.est; for (let i = 0; i < 10; i++) SU.slot.value[i] = SLOT[i][e]; }
  (function cargarSuelo() { const im = new Image(); im.onload = () => { try { const W = 512, N = im.height / W, cv = document.createElement('canvas'); cv.width = W; cv.height = im.height; const x = cv.getContext('2d'); x.drawImage(im, 0, 0);
      const d = new Uint8Array(x.getImageData(0, 0, W, im.height).data.buffer), t = new THREE.DataArrayTexture(d, W, W, N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType;
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 16; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
      SU.tex.value = t; slotsEstacion(); SU.on.value = 1; C.sueloListo = N; } catch (e) { C.sueloError = String(e); } }; im.onerror = () => { C.sueloError = 'no carga suelo-capas.jpg'; }; im.src = RAIZ + 'suelo-capas.jpg'; })();
  /* 15-dic (Carlos: «la zona gris… debería ser una decoración de arbustos con algún árbol aislado como en la laguna de Ambroz»): en Madrid, el suelo urbano que cae en un HUECO
     de la rejilla de la ciudad (entre bloques, sin suelo de pueblo) no es acera: es solar. Se pinta y se planta como matorral (8). Solo donde ya hay trozo de ciudad cargado */
  function huecoCiudad(x, y) { if (C.HUECOS_MATORRAL === false || !C._PDAT || !enMadrid(x, y)) return false;
    for (const P of C._PDAT.values()) { const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i < 0 || j < 0 || i >= P.nx || j >= P.ny) continue; let n = 0;
      for (const [di, dj] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < P.nx && jj < P.ny && P.h[jj * P.nx + ii] >= 0) n++; }
      return n === 0; }
    return false; }
  C.huecoCiudad = huecoCiudad;
  /* 15-dic noche: fuera de Madrid, el terreno que asoma dentro del suelo urbano de un pueblo (a menos de 14 m de una casa y sin suelo de pueblo) se pinta de losa. Se apaga con C5.SUELO_URBANO = false */
  function terrenoUrbano(x, y) { if (C.SUELO_URBANO === false || !C._PDAT || enMadrid(x, y)) return false;
    for (const P of C._PDAT.values()) { if (!P.URB) continue; const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i < 0 || j < 0 || i >= P.nx || j >= P.ny) continue; const k = j * P.nx + i; if (P.URB[k] && P.h[k] < 0) return true; }
    return false; }
  C.terrenoUrbano = terrenoUrbano; C.zonasMonumento = () => zonasMonumento();
  function colorSuelo(x, y, h, col, k) { const est = US.est == null ? (US.est = estacionN()) : US.est; const hc = huecoCiudad(x, y);
    /* mezcla suave entre las 4 celdas de 25 m que rodean el punto: sin escalones en los bordes de las manchas */
    const a = Math.floor(x / 20000), b = Math.floor(y / 20000), o = US.p.get(a + '_' + b); let r = 0, g = 0, bl = 0, w = 0; WT.fill(0);
    const usosOn = !window.capaOn || !window.LIMPIA || capaOn('usos');   /* R44 (Carlos: «puedes poner los usos de suelo en una capa? para quitarlos»): sin usos, el suelo como la R16 (gris verdoso según la altura) */
    if (usosOn && o && o.d) { const fx = (x - a * 20000) / 25, fy = (y - b * 20000) / 25, i0 = Math.max(0, Math.min(799, Math.floor(fx))), j0 = Math.max(0, Math.min(799, Math.floor(fy))), u = Math.min(1, Math.max(0, fx - i0)), v = Math.min(1, Math.max(0, fy - j0));
      for (const [di, dj, ww] of [[0, 0, (1 - u) * (1 - v)], [1, 0, u * (1 - v)], [0, 1, (1 - u) * v], [1, 1, u * v]]) { let cl0 = o.d[(j0 + dj) * 801 + i0 + di]; if (hc && (cl0 === 1 || cl0 === 2)) cl0 = 8; const c = colorDe(cl0, est, x, y); if (!c || ww <= 0) continue; { const cl = cl0; WT[cl === 2 ? 7 : cl === 1 ? (enMadrid(x, y) || ruido(x * 0.013 + 3.1, y * 0.013 - 1.7) < 0.38 ? 7 : 0) : (MATCL[cl] || 0)] += ww;   /* 14-dic: en Madrid el suelo urbano, siempre con la textura de pavimento (antes 6 de cada 10 manchas con la de prado) */ } r += c[0] * ww; g += c[1] * ww; bl += c[2] * ww; w += ww; } }
    if (w < 0.05) { WT.fill(0); WT[0] = 1; const t = Math.min(1, Math.max(0, (h - 500) / 1800)); r = 0.36 + 0.30 * t; g = 0.45 + 0.20 * t; bl = 0.27 + 0.33 * t; } else { r /= w; g /= w; bl /= w; for (let i = 0; i < 12; i++) WT[i] /= w; }
    if (terrenoUrbano(x, y)) { r = 0.55; g = 0.545; bl = 0.53; WT.fill(0); WT[7] = 1; }
    const n = ruido(x, y), f = 0.93 + 0.14 * n; r *= f; g *= f; bl *= f;     // un poco de variación, como el campo de verdad
    if (false && est === 0 && o && o.d) { const cl = o.d[Math.round((y - b * 20000) / 25) * 801 + Math.round((x - a * 20000) / 25)];   /* flores de primavera: motas de color en prados y pastos */
      if (FLORES.has(cl)) { const q = ruido(x * 3.7 + 11, y * 3.7 - 7); if (q > 0.86) { const fl = FLOR[Math.floor(ruido(x * 0.05, y * 0.05) * 4) % 4], t = (q - 0.86) / 0.14 * 0.75; r += (fl[0] - r) * t; g += (fl[1] - g) * t; bl += (fl[2] - bl) * t; } } }
    /* nieve: en invierno desde 1.600 m (±150 m según la ladera), blanco total hacia 1.750 m; en primavera, restos por encima de 2.000 m */
    const cotaN = false && est === 3 ? 1600 + 300 * (ruido(x * 0.0021, y * 0.0021) - 0.5) : est === 0 ? 2000 + 200 * (ruido(x * 0.004, y * 0.004) - 0.5) : 1e9, sN = Math.min(1, Math.max(0, (h - cotaN) / 150)) * (est === 0 ? Math.min(1, Math.max(0, (ruido(x * 0.05, y * 0.05) - 0.45) * 3)) : 1);
    if (sN > 0) { r += (1.42 - r) * sN; g += (1.46 - g) * sN; bl += (1.56 - bl) * sN; }   /* R19b: la nieve más luminosa que el resto (compensa el atenuador del suelo) y algo azulada en sombra */
    { const S = usosOn ? (C.sat || 1) : 1; if (S !== 1) { const Lm = 0.3 * r + 0.59 * g + 0.11 * bl; r = Math.max(0, Lm + (r - Lm) * S); g = Math.max(0, Lm + (g - Lm) * S); bl = Math.max(0, Lm + (bl - Lm) * S); } }   /* PRUEBA (Carlos, 3-dic: «estos colores eran preciosos, alegres, tan vivos»): intensidad del color del suelo */
    col[k] = r * C.luz; col[k + 1] = g * C.luz; col[k + 2] = bl * C.luz; }
  /* cambiar de estación: se vuelve a pintar el terreno ya cargado (sin rehacer mallas) */
  /* 15-dic: repintar solo el terreno que toca un trozo de ciudad recién cargado (los huecos pasan a matorral); a trozos de 3 ms por imagen, sin tirones */
  const RZ = []; let rzOn = false;
  C.repintarZona = (x0, y0, x1, y1) => { if (C.SUELO_URBANO === false && !enMadrid((x0 + x1) / 2, (y0 + y1) / 2) && !enMadrid(x0, y0) && !enMadrid(x1, y1)) return; const todas = []; for (const m of CER.values()) if (m && m.isMesh) todas.push(m); for (const m of MED.values()) if (m && m.isGroup) m.children.forEach(q => todas.push(q));
    for (const m of todas) { const g = m.geometry; if (!g || !g.getAttribute('color')) continue; if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox; if (bb.max.x < x0 || bb.min.x > x1 || -bb.min.z < y0 || -bb.max.z > y1) continue; RZ.push({ m, q: 0, x0, y0, x1, y1 }); }
    if (!rzOn && RZ.length) { rzOn = true; requestAnimationFrame(pasoRZ); } };
  function pasoRZ() { const t0 = performance.now(); while (RZ.length && performance.now() - t0 < 3) { const T_ = RZ[0], g = T_.m.geometry, P = g.getAttribute('position'), Cc = g.getAttribute('color');
      if (!P || !Cc || !T_.m.parent) { RZ.shift(); continue; } const a = Cc.array, fin = Math.min(P.count, T_.q + 3000);
      for (let q = T_.q; q < fin; q++) { const x = P.getX(q), y = -P.getZ(q); if (x < T_.x0 || x > T_.x1 || y < T_.y0 || y > T_.y1) continue; colorSuelo(x, y, P.getY(q), a, q * 3); }
      T_.q = fin; if (fin >= P.count) { Cc.needsUpdate = true; RZ.shift(); } }
    C.repintadas = (C.repintadas || 0) + 1; if (RZ.length) requestAnimationFrame(pasoRZ); else rzOn = false; }
  C.repintarSuelo = () => { US.est = estacionN(); slotsEstacion(); const todas = []; for (const m of CER.values()) if (m && m.isMesh) todas.push(m);
    for (const m of MED.values()) if (m && m.isGroup) m.children.forEach(x => todas.push(x)); for (const o of LEJ.values()) if (o && o.m) todas.push(o.m);
    for (const m of todas) { const P = m.geometry.getAttribute('position'), Cc = m.geometry.getAttribute('color'); if (!P || !Cc) continue; const a = Cc.array;
      for (let q = 0; q < P.count; q++) colorSuelo(P.getX(q), -P.getZ(q), P.getY(q), a, q * 3); Cc.needsUpdate = true; } };
  setInterval(() => { try { if (US.est != null && estacionN() !== US.est) C.repintarSuelo(); } catch (e) {} }, 1500);
  /* 2-dic (Carlos: «suelo con textura»): grano de detalle sobre el color del terreno (tierra, matas pequeñas, piedrecillas), a dos escalas;
     fuerte de cerca y se apaga a lo lejos. Se calcula con la posición del mundo: no hace falta rehacer las mallas */
  let TEX_DET = null;
  function texDetalle() { if (TEX_DET) return TEX_DET; const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const x = cv.getContext('2d'); let sd = 7;
    const R = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
    x.fillStyle = 'rgb(200,200,200)'; x.fillRect(0, 0, N, N);
    const punto = (px, py, r, v, a) => { for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { x.globalAlpha = a; x.fillStyle = `rgb(${v},${v},${v})`; x.beginPath(); x.ellipse(px + ox, py + oy, r, r * (0.6 + R() * 0.6), R() * 3, 0, Math.PI * 2); x.fill(); } };
    for (let i = 0; i < 90; i++) punto(R() * N, R() * N, 10 + R() * 26, 150 + R() * 100, 0.22);      // manchas
    for (let i = 0; i < 1400; i++) punto(R() * N, R() * N, 0.8 + R() * 2.2, R() < 0.5 ? 110 + R() * 60 : 225 + R() * 30, 0.55);   // grano
    for (let i = 0; i < 160; i++) { const px = R() * N, py = R() * N; x.globalAlpha = 0.5; x.strokeStyle = 'rgb(120,120,120)'; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + (R() - 0.5) * 6, py - 3 - R() * 5); x.stroke(); }   // briznas
    x.globalAlpha = 1; const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; return TEX_DET = t; }
  function conDetalle(m) { m.onBeforeCompile = sh => { sh.uniforms.detMap = { value: texDetalle() }; sh.uniforms.sueloTex = SU.tex; sh.uniforms.sueloSlot = SU.slot; sh.uniforms.sueloOn = SU.on;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPdet;\nattribute vec4 sw0; attribute vec4 sw1; attribute vec4 sw2; varying vec4 vS0; varying vec4 vS1; varying vec4 vS2;').replace('#include <project_vertex>', '#include <project_vertex>\nvWPdet = (modelMatrix * vec4(transformed, 1.0)).xyz; vS0 = sw0; vS1 = sw1; vS2 = sw2;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPdet;\nuniform sampler2D detMap;\nprecision highp sampler2DArray; uniform sampler2DArray sueloTex; uniform float sueloSlot[10]; uniform float sueloOn; varying vec4 vS0; varying vec4 vS1; varying vec4 vS2;').replace('#include <color_fragment>', `#include <color_fragment>
        { float dCam = length(vWPdet - cameraPosition); float k = clamp(1.0 - dCam / 2500.0, 0.0, 1.0) * sueloOn;
          float b = texture2D(detMap, vWPdet.xz * 0.009 + 0.37).r, k2 = clamp(1.0 - dCam / 900.0, 0.0, 1.0);
          vec3 tx = vec3(0.5); if (k > 0.0) { float W[10] = float[](vS0.x, vS0.y, vS0.z, vS0.w, vS1.x, vS1.y, vS1.z, vS1.w, vS2.x, vS2.y); vec3 acc = vec3(0.0); float ws = 0.0;
            vec2 u1 = vWPdet.xz / 3.2, u2 = mat2(0.8, -0.6, 0.6, 0.8) * vWPdet.xz / 13.0 + 0.37, u3 = mat2(0.6, 0.8, -0.8, 0.6) * vWPdet.xz / 51.0 + 0.71;
            float f1 = clamp(1.0 - dCam / 120.0, 0.0, 1.0), f2 = clamp(1.0 - dCam / 700.0, 0.0, 1.0);   /* 5-dic (Carlos: «en Morcuera no hay»): la misma textura a 3, 13 y 51 m, para que también se vea desde lejos y desde el dron */
            for (int i = 0; i < 10; i++) { float w = W[i]; if (w > 0.01) { float sl = sueloSlot[i]; vec3 t1 = texture(sueloTex, vec3(u1, sl)).rgb, t2 = texture(sueloTex, vec3(u2, sl)).rgb, t3 = texture(sueloTex, vec3(u3, sl)).rgb;
              acc += w * (f1 * (0.5 * t1 + 0.3 * t2 + 0.2 * t3) + (1.0 - f1) * (f2 * (0.55 * t2 + 0.45 * t3) + (1.0 - f2) * t3)); ws += w; } }
            if (ws > 0.0) tx = acc / ws; }
          diffuseColor.rgb *= mix(vec3(1.0), tx * 2.0, 0.85 * k) * mix(1.0, 0.82 + 0.22 * b, 0.5 * k2); }`); };
    m.customProgramCacheKey = () => 'sueloTex2'; return m; }
  async function malla(nx, ny, f, offset, falda) { const pos = new Float32Array(nx * ny * 3), col = new Float32Array(nx * ny * 3), wts = new Uint8Array(nx * ny * 12), idx = []; let tt = performance.now();
    for (let j = 0; j < ny; j++) { if (performance.now() - tt > 20) { await fotograma(); tt = performance.now(); } for (let i = 0; i < nx; i++) { const [x, y, h] = f(i, j), k = (j * nx + i) * 3; pos[k] = x; pos[k + 1] = h; pos[k + 2] = -y;
      colorSuelo(x, y, h, col, k); const q = (j * nx + i) * 12; for (let t = 0; t < 12; t++) wts[q + t] = Math.round(WT[t] * 255); } }
    await fotograma();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, b, c, b, d, c); }
    const P2 = Array.from(pos), C2 = Array.from(col), W2 = Array.from(wts), borde = [];
    for (let i = 0; i < nx; i++) borde.push(i); for (let j = 1; j < ny; j++) borde.push(j * nx + nx - 1); for (let i = nx - 2; i >= 0; i--) borde.push((ny - 1) * nx + i); for (let j = ny - 2; j > 0; j--) borde.push(j * nx);
    const base = nx * ny, nb = borde.length;
    borde.forEach(v => { P2.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); C2.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); for (let t = 0; t < 12; t++) W2.push(wts[v * 12 + t]); });
    borde.forEach(v => { P2.push(pos[v * 3], pos[v * 3 + 1] - falda, pos[v * 3 + 2]); C2.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]); for (let t = 0; t < 12; t++) W2.push(wts[v * 12 + t]); });
    for (let k = 0; k < nb; k++) { const a = base + k, b = base + (k + 1) % nb, a2 = base + nb + k, b2 = base + nb + (k + 1) % nb; idx.push(a, a2, b, b, a2, b2, a, b, a2, b, b2, a2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P2), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(C2), 3)); { const W8 = new Uint8Array(W2), n = W8.length / 12, a0 = new Uint8Array(n * 4), a1 = new Uint8Array(n * 4), a2 = new Uint8Array(n * 4); for (let v = 0; v < n; v++) for (let t = 0; t < 4; t++) { a0[v * 4 + t] = W8[v * 12 + t]; a1[v * 4 + t] = W8[v * 12 + 4 + t]; a2[v * 4 + t] = W8[v * 12 + 8 + t]; } g.setAttribute('sw0', new THREE.BufferAttribute(a0, 4, true)); g.setAttribute('sw1', new THREE.BufferAttribute(a1, 4, true)); g.setAttribute('sw2', new THREE.BufferAttribute(a2, 4, true)); } g.setIndex(idx); g.computeVertexNormals();
    { const nr = g.attributes.normal.array; borde.forEach((v, k) => { for (const w of [base + k, base + nb + k]) { nr[w * 3] = nr[v * 3]; nr[w * 3 + 1] = nr[v * 3 + 1]; nr[w * 3 + 2] = nr[v * 3 + 2]; } }); }
    const m = new THREE.Mesh(g, conDetalle(new THREE.MeshLambertMaterial({ vertexColors: true, toneMapped: (() => { try { return localStorage.getItem('sim-c5-aces') === 'si'; } catch (e) { return false; } })(), polygonOffset: !!offset, polygonOffsetFactor: offset || 0, polygonOffsetUnits: (offset || 0) * 4 }))); m.receiveShadow = true; return m; }
  function quitar(m) { if (!m || !m.isObject3D) return; G.remove(m); m.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
  const medCargada = (x, y) => { const m = MED.get(Math.floor(x / PZ) + '_' + Math.floor(y / PZ)); return m && m !== 'cargando'; };
  async function cargarLejos(ix, iy) { const k = ix + '_' + iy; if (LEJ.has(k)) return; LEJ.set(k, 'cargando'); await usoPieza(k); const g = await rejilla('l' + k); if (!g) { if (C.sinRed) LEJ.delete(k); else LEJ.set(k, 'nada'); return; } LEJ.set(k, { g, m: null }); await hacerLejos(k); }
  async function hacerLejos(k) { const o = LEJ.get(k); if (!o || !o.g) return; const [ix, iy] = k.split('_').map(Number);
    const m2 = await malla(101, 101, (i, j) => { const x = ix * 20000 + i * 200, y = iy * 20000 + j * 200; let h = o.g.z[j * 101 + i];
      if (medCargada(x, y)) { let dent = 1e9; const kx = Math.floor(x / PZ), ky = Math.floor(y / PZ), fx = x - kx * PZ, fy = y - ky * PZ;
        if (!MED.get((kx - 1) + '_' + ky) || MED.get((kx - 1) + '_' + ky) === 'cargando') dent = Math.min(dent, fx); if (!MED.get((kx + 1) + '_' + ky) || MED.get((kx + 1) + '_' + ky) === 'cargando') dent = Math.min(dent, PZ - fx);
        if (!MED.get(kx + '_' + (ky - 1)) || MED.get(kx + '_' + (ky - 1)) === 'cargando') dent = Math.min(dent, fy); if (!MED.get(kx + '_' + (ky + 1)) || MED.get(kx + '_' + (ky + 1)) === 'cargando') dent = Math.min(dent, PZ - fy);
        if (dent > 200) h -= 150 * Math.min(1, (dent - 200) / 300); }   /* R70 (Carlos, Sepúlveda: «lámina verde» sobre la carretera): medido, en la hoz del Duratón el terreno de 200 m quedaba hasta 26 m por ENCIMA del asfalto (se hundía 25 m a 528 m del borde); ahora 150 m a partir de 500 m del borde */
      return [x, y, h]; }, 4, 80); if (o.m) quitar(o.m); o.m = m2; G.add(o.m); }
  function marcarLejos(ix, iy) { const x0 = ix * PZ - 1200, x1 = (ix + 1) * PZ + 1200, y0 = iy * PZ - 1200, y1 = (iy + 1) * PZ + 1200;
    for (let a = Math.floor(x0 / 20000); a <= Math.floor(x1 / 20000); a++) for (let b = Math.floor(y0 / 20000); b <= Math.floor(y1 / 20000); b++) REHACER.add(a + '_' + b); }
  async function cargarMedio(ix, iy) { const k = ix + '_' + iy; if (MED.has(k) || !PLAN_MEDIO.has(k)) return; MED.set(k, 'cargando'); await usoPieza(Math.floor(ix * PZ / 20000) + '_' + Math.floor(iy * PZ / 20000)); const g = await rejilla('m' + k); if (!g) { MED.delete(k); return; }
    const grupo = new THREE.Group(); grupo.userData.trozos = new Map();
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) { const i0 = cx * 40, j0 = cy * 40;
      const m = await malla(41, 41, (i, j) => { const x = ix * PZ + (i0 + i) * 25, y = iy * PZ + (j0 + j) * 25; return [x, y, plegarGrueso(x, y, g.z[(j0 + j) * 161 + i0 + i])]; }, 2, 60);
      const ck = (ix * 4 + cx) + '_' + (iy * 4 + cy); grupo.add(m); grupo.userData.trozos.set(ck, m); if (CER.get(ck) && CER.get(ck).isMesh) m.visible = false; }
    grupo.userData.g = g; G.add(grupo); MED.set(k, grupo); await fotograma(); hacerVia(k); marcarLejos(ix, iy); }
  /* 9-dic (Carlos, vista cenital de Puentes Viejas: «el embalse está genial pero salen árboles en la presa»): la planta de cada presa (coronación, pretiles y paramento de aguas abajo,
     como la dibuja la página: de −(ancho+1) a ancho+1+0,75·(alto+16) m a un lado de la carretera, a lo largo de su tramo) más 4 m de margen; ahí no se plantan árboles */
  let PRESAS = null; C.enPresa = (x, y) => { if (PRESAS === null) { PRESAS = []; try { const RA = RED.aristas; for (const q of (C.puentes || [])) { if (q.tipo !== 'presa' || !RA[q.t]) continue; const P = RA[q.t].p, s0 = q.s - q.L / 2, s1 = q.s + q.L / 2, pts = []; let acc = 0;
          for (let k = 1; k < P.length; k++) { const A = P[k - 1], B = P[k], d = Math.hypot(B[0] - A[0], B[1] - A[1]); for (let t = 0; t < d; t += 2) { const ss = acc + t; if (ss >= s0 && ss <= s1) { const u = t / d; pts.push([A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u]); } } acc += d; if (acc > s1) break; }
          if (pts.length < 2) continue; const w = q.w || 3.5, Ld = q.lado || 1, H = (q.alto || 20) + 16, o1 = -Ld * (w + 1), o2 = Ld * (w + 1 + H * 0.75); let bx0 = 1e9, by0 = 1e9, bx1 = -1e9, by1 = -1e9; for (const p of pts) { bx0 = Math.min(bx0, p[0]); by0 = Math.min(by0, p[1]); bx1 = Math.max(bx1, p[0]); by1 = Math.max(by1, p[1]); }
          const m = Math.abs(o2) + 10; PRESAS.push({ pts, lo: Math.min(o1, o2) - 4, hi: Math.max(o1, o2) + 4, bb: [bx0 - m, by0 - m, bx1 + m, by1 + m] }); } } catch (e) { PRESAS = []; } }
    for (const D of PRESAS) { if (x < D.bb[0] || y < D.bb[1] || x > D.bb[2] || y > D.bb[3]) continue; const P = D.pts;
      for (let k = 1; k < P.length; k++) { const a = P[k - 1], b = P[k], dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1, t = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; if (t < -0.5 || t > 1.5) continue; const l = Math.sqrt(l2), o = (-(x - a[0]) * dy + (y - a[1]) * dx) / l;   /* lado izquierdo positivo, como off() de la página */
        if (o >= D.lo && o <= D.hi && (t >= 0 && t <= 1 || k === 1 || k === P.length - 1)) return true; } } return false; };
  async function cargarCerca(ix, iy) { const k = ix + '_' + iy; if (CER.has(k) || !PLAN_CERCA.has(k)) return; CER.set(k, 'cargando'); C._paso = 'pueblo'; await asegurarPueblo(ix, iy); C._paso = 'uso'; await usoPieza(Math.floor(ix * 1000 / 20000) + '_' + Math.floor(iy * 1000 / 20000)); C._paso = 'rejilla'; const g = await rejilla('c' + k); C._paso = 'malla'; if (!g) { CER.delete(k); return; }
    const m = await malla(201, 201, (i, j) => { const x = ix * 1000 + i * 5, y = iy * 1000 + j * 5; return [x, y, plegar(x, y, g.z[j * 201 + i])]; }, 0, 40);
    G.add(m); CER.set(k, m); if (!SUE.get(k)) SUE.set(k, { z: g.z, p: new Map(), deCerca: true });   /* 6-dic (Carlos: «fuera de Sigüenza no hay árboles ni cuando estoy cerca»): la altura fina sólo se preparaba junto a los monumentos; ahora con cada trozo cercano */ const md = MED.get(Math.floor(ix / 4) + '_' + Math.floor(iy / 4)); if (md && md.userData) { const t = md.userData.trozos.get(k); if (t) t.visible = false; } }
  /* texturas del firme: las mismas imágenes y el mismo dibujo que la v399 (asfalto con bordes y raya central, carril bici rojo, tierra, grava) */
  const GRUPO = { 0: 'cb', 1: 'asf', 2: 'tierra', 3: 'asf', 4: 'tierra', 5: 'asf' }   /* R45 (Carlos: plancha gris en la rotonda; «colores distintos de la tierra»): los paseos, con la misma tierra que los caminos */, REP = { asf: 12, asfSin: 12, cb: 12, grava: 6, tierra: 6 };
  let MATF = null, matfProm = null;
  C.SIN_FOTO_ASFALTO = false;   /* 7-dic (Carlos: «falta una textura de asfalto que hicimos… quitamos la grieta longitudinal y añadimos baches, grietas, alcantarillas»): vuelve la foto, limpia (limpiarGrietas) */
  function texturasFirme() { if (matfProm) return matfProm; matfProm = (async () => { const R = window.RECURSOS_SIM && RECURSOS_SIM.texturas, im = {};
      if (R) for (const k of (C.SIN_FOTO_ASFALTO ? ['tierra', 'grava'] : ['asfalto', 'carrilbici', 'tierra', 'grava'])) if (R[k]) { try { const x = new Image(); x.src = R[k]; await x.decode(); im[k] = x;
        if ((k === 'asfalto' || k === 'carrilbici') && typeof limpiarGrietas === 'function') { try { im[k] = limpiarGrietas(x); } catch (e) {} } } catch (e) {} }   /* R10: como la v399, sin las grietas largas de la foto (al repetirla salían como rayas) */
      const lienzo = (img, conLineas, rojo) => { const c = document.createElement('canvas'); c.width = 256; c.height = 1024; const g = c.getContext('2d');
        if (img) { const tw = 256 / 4.6 * 3, th = 1024 / 12 * 3; let fila = 0; for (let y = 0; y < 1024; y += th, fila++) { const ox = (fila * 61) % tw, esp = fila % 2; for (let x = -ox; x < 256; x += tw) { if (esp) { g.save(); g.translate(x + tw, y); g.scale(-1, 1); g.drawImage(img, 0, 0, tw, th); g.restore(); } else g.drawImage(img, x, y, tw, th); } } }   /* 7-dic: cada fila de fotos desplazada y una sí y otra no en espejo: las marcas de la foto ya no forman una línea a lo largo */ else { g.fillStyle = rojo ? '#a8443a' : '#4a5058'; g.fillRect(0, 0, 256, 1024); }
        if (img) { try { const D = g.getImageData(0, 0, 256, 1024), d = D.data, cm = new Float32Array(256), rm = new Float32Array(1024); let tot = 0;   /* 7-dic (Carlos: «la textura inicial tenía una grieta longitudinal»): se iguala el tono columna a columna (quita franjas a lo largo) y fila a fila */
            for (let y = 0; y < 1024; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; cm[x] += l / 1024; tot += l; } tot /= 256 * 1024;
            for (let y = 0; y < 1024; y++) for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4, f = tot / Math.max(1, cm[x]); d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; }
            for (let y = 0; y < 1024; y++) { let s2 = 0; for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; s2 += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; } rm[y] = s2 / 256; }
            for (let y = 0; y < 1024; y++) { const f = tot / Math.max(1, rm[y]); for (let x = 0; x < 256; x++) { const i = (y * 256 + x) * 4; d[i] *= f; d[i + 1] *= f; d[i + 2] *= f; } } g.putImageData(D, 0, 0); } catch (e) {} }
        if (!rojo) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, 0, 256, 1024); }
        if (conLineas) { g.fillStyle = '#ececec'; g.fillRect(7, 0, 7, 1024); g.fillRect(256 - 14, 0, 7, 1024); g.fillStyle = '#f2f2f2'; g.fillRect(128 - 4, 0, 8, 1024 * 0.45); }
        const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
      const suelto = (img, col) => { if (!img) return lienzo(null, false, false); const t = new THREE.Texture(img); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };
      const mat = (map, ofs) => new THREE.MeshLambertMaterial({ map, color: new THREE.Color(1, 1, 1).multiplyScalar(C.luz + 0.12), toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: ofs, polygonOffsetUnits: ofs * 4 });
      const fa = C.SIN_FOTO_ASFALTO ? null : (im.asfalto || im.tierra);   /* N2 (Carlos: «quita la textura de la carretera»): asfalto gris liso con sus rayas, sin foto */
      MATF = { asf: mat(lienzo(fa, true, false), -2), asfSin: mat(lienzo(fa, false, false), -2), cb: mat(lienzo(C.SIN_FOTO_ASFALTO ? null : (im.carrilbici || im.asfalto), true, true), -2),
               grava: mat(suelto(im.grava), -2), tierra: mat(suelto(im.tierra), -2), nudo: mat(lienzo(fa, false, false), -3) };
      C.texturas = Object.keys(im); return MATF; })(); return matfProm; }
  /* 7-dic: piezas sueltas sobre el asfalto (como la v399 R10 / v309): grietas, baches, parches, manchas de desgaste y alcantarillas junto al borde.
     Cada una en su sitio fijo (semilla por metro de carretera), dentro de la calzada, siguiendo la pendiente. Todas las de un trozo de 1 km en una sola malla */
  let ATLAS_DEC = null;
  function atlasDecalcos() { if (ATLAS_DEC) return ATLAS_DEC; const N = 128, c = document.createElement('canvas'); c.width = N * 5; c.height = N; const g = c.getContext('2d'); let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    /* 0 grieta: línea quebrada con ramitas */ g.strokeStyle = 'rgba(18,18,18,0.85)'; g.lineCap = 'round'; for (let r = 0; r < 2; r++) { g.lineWidth = r ? 1.2 : 2.4; g.beginPath(); let x = 6, y = N / 2; g.moveTo(x, y); while (x < N - 6) { x += 6 + rnd() * 8; y = Math.max(10, Math.min(N - 10, y + (rnd() - 0.5) * 18)); g.lineTo(x, y); if (rnd() < 0.25) { g.moveTo(x, y); g.lineTo(x + (rnd() - 0.3) * 14, y + (rnd() - 0.5) * 26); g.moveTo(x, y); } } g.stroke(); }
    /* 1 bache: hueco redondeado e irregular, bordes difuminados, gris pardo (7-dic: antes parecía una estrella negra) */ { const cx = N * 1.5, cy = N / 2, fr = [rnd(), rnd(), rnd()].map(v => v * 6.283); g.save(); g.filter = 'blur(2.5px)'; for (const [rr, col] of [[0.44, 'rgba(92,86,76,0.45)'], [0.34, 'rgba(46,43,39,0.85)'], [0.2, 'rgba(30,28,25,0.9)']]) { g.fillStyle = col; g.beginPath(); for (let a = 0; a <= 48; a++) { const t = a / 48 * Math.PI * 2, r = N * rr * (1 + 0.12 * Math.sin(2 * t + fr[0]) + 0.08 * Math.sin(3 * t + fr[1]) + 0.05 * Math.sin(5 * t + fr[2])); g.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.78); } g.fill(); } g.restore(); }
    /* 2 parche: asfalto nuevo más oscuro, con borde de sellado */ g.fillStyle = 'rgba(22,24,27,0.82)'; g.fillRect(N * 2 + 10, 18, N - 20, N - 36); g.strokeStyle = 'rgba(10,10,10,0.9)'; g.lineWidth = 3; g.strokeRect(N * 2 + 10, 18, N - 20, N - 36);
    /* 3 mancha de desgaste / descolorida */ { const grd = g.createRadialGradient(N * 3.5, N / 2, 4, N * 3.5, N / 2, N * 0.48); grd.addColorStop(0, 'rgba(150,146,138,0.45)'); grd.addColorStop(1, 'rgba(150,146,138,0)'); g.fillStyle = grd; g.fillRect(N * 3, 0, N, N); }
    /* 4 alcantarilla: tapa de fundición redonda con rejilla */ { const cx = N * 4.5, cy = N / 2, r = N * 0.42; g.fillStyle = '#2e3033'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = '#4a4c50'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r - 3, 0, 7); g.stroke(); g.lineWidth = 3; for (let q = -3; q <= 3; q++) { g.beginPath(); g.moveTo(cx - r * 0.75, cy + q * r / 4.2); g.lineTo(cx + r * 0.75, cy + q * r / 4.2); g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return ATLAS_DEC = new THREE.MeshLambertMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, color: new THREE.Color(1, 1, 1).multiplyScalar(C.luz + 0.12), polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 }); }
  function decalcos(dentro) { const pos = [], uv = [], idx = [], h = (a, b) => { let x = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); x = Math.imul(x ^ (x >>> 13), 1274126177); return ((x ^ (x >>> 16)) >>> 0) / 4294967296; };
    const pieza = (cx, cy, z, ux, uy, largo, ancho, celda) => { const vx = -uy, vy = ux, b = pos.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(cx + ux * largo * a + vx * ancho * c, z, -(cy + uy * largo * a + vy * ancho * c)); } uv.push(celda / 5, 0, (celda + 1) / 5, 0, (celda + 1) / 5, 1, celda / 5, 1); idx.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    for (const e of A) { const P = e.P; if (!P || P.length < 2) continue;
      for (let i = 0; i < P.length - 1; i++) { const p = P[i], q = P[i + 1]; if ((GRUPO[p[3]] || 'asf') !== 'asf' || !dentro(p[0], p[1])) continue; const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy); if (L < 0.5) continue; const tx = dx / L, ty = dy / L, w = ANCHO[p[3]] || 3, d0 = e.D[i];
        for (let m = Math.ceil(d0); m < d0 + L; m++) { const r = h(e.i * 7919 + 13, m); if (r > 0.0175) continue; const f = (m - d0) / L, x = p[0] + dx * f, y = p[1] + dy * f, z = p[2] + (q[2] - p[2]) * f + 0.045;   /* ~1 pieza cada 57 m de carretera */
          const r2 = h(m, e.i), tipo = r < 0.0018 ? 4 : r < 0.0075 ? 0 : r < 0.011 ? 1 : r < 0.0145 ? 2 : 3, nx = -ty, ny = tx;
          if (tipo === 4) { const s = r2 < 0.5 ? 1 : -1, o = (w - 0.45) * s; pieza(x + nx * o, y + ny * o, z, tx, ty, 0.33, 0.33, 4); continue; }   /* alcantarilla junto al borde */
          if (tipo === 0) { const larga = 0.8 + r2 * 2.2, ang = h(m * 3, e.i) < 0.5 ? 0 : (h(m * 5, e.i) - 0.5) * 2.2, ca = Math.cos(ang), sa = Math.sin(ang), ux = tx * ca - ty * sa, uy = ty * ca + tx * sa, o = (h(m * 7, e.i) - 0.5) * 2 * Math.max(0.2, w - larga * Math.abs(sa) - 0.3); pieza(x + nx * o, y + ny * o, z, ux, uy, larga, 0.12, 0); continue; }
          const tam = tipo === 1 ? 0.25 + r2 * 0.45 : tipo === 2 ? 0.5 + r2 * 0.9 : 0.6 + r2 * 1.2, o = (h(m * 11, e.i) - 0.5) * 2 * Math.max(0, w - tam - 0.25), ang = tipo === 2 ? 0 : h(m * 13, e.i) * 3.14, ca = Math.cos(ang), sa = Math.sin(ang);
          pieza(x + nx * o, y + ny * o, z, tx * ca - ty * sa, ty * ca + tx * sa, tam * (tipo === 2 ? 1.4 : 1), tam, tipo); } } }
    if (!idx.length) return null; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals();
    const m = new THREE.Mesh(bg, atlasDecalcos()); m.name = 'asfalto-piezas'; m.renderOrder = 2; return m; }
  async function hacerVia(k) { const [ix, iy] = k.split('_').map(Number), x0 = ix * PZ, y0 = iy * PZ, dentro = (x, y) => x >= x0 - 6 && x < x0 + PZ + 6 && y >= y0 - 6 && y < y0 + PZ + 6;
    const MF = await texturasFirme(); if (!MED.has(k)) return; const G2 = {}, grupo = new THREE.Group();
    const geo = gk => G2[gk] || (G2[gk] = { pos: [], uv: [], idx: [] });
    for (const e of A) { const P = e.P, na = NUDOS.get(String(RED.aristas[e.i].a)), nb = NUDOS.get(String(RED.aristas[e.i].b)), cruA = na && na.n >= 3, cruB = nb && nb.n >= 3;
      let tira = [], gkT = null; const cerrar = () => { if (tira.length > 1) { const g = geo(gkT), base = g.pos.length / 3, rep = REP[gkT] || 12;
          /* MOTOR (Carlos: «sale algo verde» en la curva cerrada): en una curva más cerrada que media calzada el borde de dentro retrocedía y la tira se doblaba; ahora ningún borde va hacia atrás */
          const lado = sg => { const B = tira.map(([p, nx, ny]) => [p[0] + sg * nx, p[1] + sg * ny]); for (let i = 1; i < B.length; i++) { const p = tira[i][0], q = tira[Math.min(B.length - 1, i + 1)][0], o = tira[i - 1][0], tx = q[0] - o[0], ty = q[1] - o[1]; if ((B[i][0] - B[i - 1][0]) * tx + (B[i][1] - B[i - 1][1]) * ty <= 0) B[i] = B[i - 1].slice(); } return B; };
          const BI = lado(1), BD = lado(-1);
          tira.forEach(([p, nx, ny, d], i) => { g.pos.push(BI[i][0], p[2] + 0.03, -BI[i][1], BD[i][0], p[2] + 0.03, -BD[i][1]); g.uv.push(0, d / rep, 1, d / rep); if (i < tira.length - 1) { const q = base + i * 2; g.idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); } tira = []; };
      for (let i = 0; i < P.length; i++) { const p = P[i]; if (!dentro(p[0], p[1])) { cerrar(); continue; }
        let gk = GRUPO[p[3]] || 'asf'; if (gk === 'asf' && ((cruA && e.D[i] < 10) || (cruB && e.L - e.D[i] < 10))) gk = 'asfSin';
        const q = P[Math.min(P.length - 1, i + 1)], o = P[Math.max(0, i - 1)]; let dx = q[0] - o[0], dy = q[1] - o[1]; const l = Math.hypot(dx, dy) || 1, w = ANCHO[p[3]] || 3, item = [p, -dy / l * w, dx / l * w, e.D[i]];
        if (gkT !== null && gk !== gkT && tira.length) { tira.push(item); cerrar(); }   /* el cambio de firme comparte el punto: sin huecos */
        gkT = gk; tira.push(item); }
      cerrar(); }
    for (const gk in G2) { const g = G2[gk]; if (!g.idx.length) continue; const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(g.pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(g.uv, 2)); bg.setIndex(g.idx); bg.computeVertexNormals();
      const m = new THREE.Mesh(bg, MF[gk] || MF.asf); m.receiveShadow = true; grupo.add(m); }
    for (const [, o] of NUDOS) if (o.n >= 2 && o.x >= x0 && o.x < x0 + PZ && o.y >= y0 && o.y < y0 + PZ) { const sigue = o.n === 2, cg = new THREE.CircleGeometry(sigue ? o.wmin : o.w + 0.6, 28); cg.rotateX(-Math.PI / 2);   /* R64 (Carlos: «son como puntos considerados cruces, hay muchos»): donde sólo se juntan dos trozos de la misma carretera, el remiendo no sobresale (radio = media calzada más estrecha) y va DEBAJO de la calzada, así no tapa las rayas */
      { const P2 = cg.attributes.position, uv = cg.attributes.uv; for (let q = 0; q < P2.count; q++) uv.setXY(q, P2.getX(q) / (2 * 3.4) + 0.5, P2.getZ(q) / 12); }
      const sinAsf = o.gs && ![...o.gs].some(g => /^asf/.test(g)), gT = sinAsf ? [...o.gs][0] : null; let mt = (gT && MF[gT]) || MF.nudo; if (sigue) { const kk = '_bajo_' + (gT || 'nudo'); if (!MF[kk]) { MF[kk] = mt.clone(); MF[kk].polygonOffsetFactor = -1; MF[kk].polygonOffsetUnits = -4; } mt = MF[kk]; } const m = new THREE.Mesh(cg, mt); m.position.set(o.x, o.z + (sigue ? 0.02 : 0.035), -o.y); grupo.add(m); }   /* R30 (Carlos: «círculos de asfalto en la tierra del Retiro»): si ninguna calle del cruce es de asfalto, el cruce lleva el firme de sus calles */
    try { const dm = decalcos(dentro); if (dm) grupo.add(dm); } catch (e) { C.errorDecal = String(e).slice(0, 200); }
    try { hacerAgua(k, grupo); } catch (e) { C.errorAgua = String(e).slice(0, 200); }
    if (!MED.has(k)) return; G.add(grupo); VIA.set(k, grupo); }
  /* R44: repintar el suelo (al cambiar la capa de usos): se descartan las piezas cargadas y el gestor las vuelve a hacer */
  C.repintar = () => { for (const [, m] of CER) if (m && m.isObject3D) quitar(m); CER.clear();
    for (const [k, m] of MED) { if (m && m.isObject3D) quitar(m); const v = VIA.get(k); if (v) { soltarAgua(v); quitar(v); } } MED.clear(); VIA.clear(); AG.porPieza.clear();
    for (const [, o] of LEJ) if (o && o.m) quitar(o.m); LEJ.clear(); };
  let ocupado = false;
  async function gestionar(x, y) { C._ocup = ocupado; if (ocupado) return; ocupado = true; C._tg = performance.now();
    try { await aguaZona(x, y); await usosZona(x, y); if (typeof capaOn === 'function' && capaOn('pueblos')) await gestionarLigero(x, y); const cx = Math.floor(x / 1000), cy = Math.floor(y / 1000), colc = [];
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) if (Math.hypot(dx, dy) <= 2.3) colc.push([Math.hypot(dx, dy), cx + dx, cy + dy]); colc.sort((a, b) => a[0] - b[0]);   /* 6-dic (Carlos: «cambiar la distancia en que pintan los pueblos»): de 3×3 a 5×5 sin esquinas */
      { const ma = Math.floor(x / PZ) + '_' + Math.floor(y / PZ); if (!MED.has(ma) && PLAN_MEDIO.has(ma)) { C._en = 'medio primero ' + ma; await cargarMedio(Math.floor(x / PZ), Math.floor(y / PZ)); } }   /* R31 (Carlos: no salen los caminos): el bloque grande donde está la bici (trae las calles) antes que los trozos de detalle */
      C._en = 'cerca ' + colc.length; for (const [, a, b] of colc) { C._en = 'cerca ' + a + '_' + b; await cargarCerca(a, b); }
      const mx = Math.floor(x / PZ), my = Math.floor(y / PZ), cola = [];
      for (let dx = -2; dx <= 2; dx++) for (let dy = -2; dy <= 2; dy++) cola.push([Math.hypot(dx, dy), mx + dx, my + dy]); cola.sort((a, b) => a[0] - b[0]);
      let n = 0; for (const [d, a, b] of cola) if (!MED.has(a + '_' + b) && PLAN_MEDIO.has(a + '_' + b)) { C._en = 'medio ' + a + '_' + b; await cargarMedio(a, b); if (++n >= (d < 1.5 ? 2 : 1)) break; }
      const lx = Math.floor(x / 20000), ly = Math.floor(y / 20000), coll = [];
      for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) if (PLAN_LEJOS.has((lx + dx) + '_' + (ly + dy)) && !LEJ.has((lx + dx) + '_' + (ly + dy))) coll.push([Math.hypot(dx, dy), lx + dx, ly + dy]);
      C._en = 'lejos'; coll.sort((a, b) => a[0] - b[0]); for (const [, a, b] of coll.slice(0, 3)) await cargarLejos(a, b); C._en = 'quitar';
      for (const [k, m] of CER) { if (m === 'cargando') continue; const [ix, iy] = k.split('_').map(Number); if (Math.hypot(ix * 1000 + 500 - x, iy * 1000 + 500 - y) > 3600) { quitar(m); CER.delete(k); soltarPueblo(k); { const su = SUE.get(k); if (su && su.deCerca) SUE.delete(k); } const md = MED.get(Math.floor(ix / 4) + '_' + Math.floor(iy / 4)); if (md && md.userData) { const t = md.userData.trozos.get(k); if (t) t.visible = true; } } }
      for (const [k, m] of MED) { if (m === 'cargando') continue; const [ix, iy] = k.split('_').map(Number); if (Math.hypot(ix * PZ + 2000 - x, iy * PZ + 2000 - y) > 14000) { quitar(m); MED.delete(k); soltarAgua(VIA.get(k)); quitar(VIA.get(k)); VIA.delete(k); AG.porPieza.delete(k); HLOC.delete(k); marcarLejos(ix, iy); } }
      for (const [k, o] of LEJ) { if (!o || !o.m) continue; const [ix, iy] = k.split('_').map(Number); if (Math.hypot(ix * 20000 + 10000 - x, iy * 20000 + 10000 - y) > 90000) { quitar(o.m); LEJ.delete(k); } }
      C._en = 'rehacer'; for (const k of [...REHACER]) { REHACER.delete(k); if (LEJ.get(k) && LEJ.get(k).g) await hacerLejos(k); }
      C._vueltas = (C._vueltas || 0) + 1; C._en = 'fin'; C._MED = MED; C._CER = CER; C._PM = PLAN_MEDIO; C._PZ = PZ; C.estado = [...CER.values()].filter(m => m.isMesh).length + ' cerca · ' + [...MED.values()].filter(m => m.isObject3D).length + ' medio · ' + [...LEJ.values()].filter(o => o && o.m).length + ' lejos';
    } finally { ocupado = false; } }
  // ---- enganche a la escena de la v399: mismo sitio, sólo cambia el origen ----
  function colocar() { const esc = v3.escena; if (!esc || !v3.aXZ) return false;
    if (escenaAct !== esc) { if (G.parent) G.parent.remove(G); esc.add(G); escenaAct = esc; }
    const o = v3.aXZ(M.origen[0], M.origen[1]), ex = v3.aXZ(M.origen[0], M.origen[1] + 1 / M.kx), ny = v3.aXZ(M.origen[0] + 1 / M.ky, M.origen[1]);
    G.position.set(o.x, 0, o.z); G.scale.set(ex.x - o.x, 1, -(ny.z - o.z)); return true; }
  C.aC5 = (x, z) => [(x - G.position.x) / G.scale.x, -(z - G.position.z) / G.scale.z];
  /* lo que la v399 dibuja de suelo, agua y carreteras (piezas grandes, de más de 300 m) se oculta: lo dibuja la C5. El cielo, detrás de todo. */
  function ocultarViejo() { const esc = v3.escena; let n = 0;
    esc.traverse(o => { if (o === G || o.userData.c5v !== undefined) return; for (let q = o.parent; q; q = q.parent) if (q === G || q.userData.c5v === 'queda') return;
      if (!(o.isMesh || o.isInstancedMesh)) return; const m = Array.isArray(o.material) ? o.material[0] : o.material, g = o.geometry; if (!g) return;
      if (!g.boundingBox) g.computeBoundingBox(); const bb = g.boundingBox, ancho = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) * Math.max(o.scale.x, o.scale.z);
      if (m && m.type === 'MeshBasicMaterial' && ancho > 3000) { m.depthWrite = false; o.renderOrder = -10; o.userData.c5v = 'cielo'; return; }
      if (ancho > 300) { o.visible = false; o.userData.c5v = 'oculto'; n++; } else o.userData.c5v = 'queda'; });
    const cam = v3.cam; if (cam.far < 90000) { cam.far = 90000; cam.updateProjectionMatrix(); }
    /* R17: la bruma según el tiempo elegido (antes era siempre 9–50 km y la lluvia no quitaba vista) */
    if (esc.fog && esc.fog.isFog) { const t = (document.getElementById('lluvia3d') || {}).value || 'no', B = { no: [9000, 50000], nubes: [3000, 26000], si: [120, 3200], niebla: [8, 260] }[t] || [9000, 50000];
      esc.fog.near = B[0]; esc.fog.far = B[1]; C.vista = B[1];
      if ((t === 'si' || t === 'niebla') && esc.background && esc.background.isColor) esc.fog.color.copy(esc.background);   /* sin raya en el horizonte */
      for (const sl of (v3.siluetas || [])) if (sl && sl.m) sl.m.visible = B[1] > 20000;   /* el horizonte pintado no tiene bruma: con lluvia o niebla, fuera */
      const moja = t === 'si'; if (MATF) for (const k in MATF) { const m = MATF[k]; if (!m || !m.color) continue; if (m.userData.c0 == null) m.userData.c0 = m.color.getHex(); m.color.setHex(m.userData.c0); if (moja) m.color.multiplyScalar(0.62); } }   /* asfalto mojado, como en la v399 */
    if (n) C.ocultos = (C.ocultos || 0) + n; }
  /* R80 (Carlos: «dijimos de no meter nada de lo viejo»): los monumentos hechos a mano de la galería los coloca el modelo nuevo, dentro de su mundo y sobre su terreno.
     Sólo se usan los modelos (fabricarMonumento de recursos/monumentos.js; castillo y catedral de Sigüenza); nada del sistema de colocación viejo. */
  const MONV = new Map(); let MONL = null, MATPL = null;
  function listaMon() { if (MONL) return MONL; if (!M || !window.MONUMENTOS_FIJOS || !window.fabricarMonumento) return null; const L = [], xy = (la, lo) => [(lo - M.origen[1]) * M.kx, (la - M.origen[0]) * M.ky];
    for (const m of MONUMENTOS_FIJOS) { const [x, y] = xy(m.lat, m.lon); L.push({ id: m.k, x, y, giro: (90 - m.az) * Math.PI / 180, escala: 1, desp: 0, sonda: m.sonda || 40, tab: m.tab, gen: () => fabricarMonumento(m.k, !!m.tab) }); }
    const gr = R0 => R0 && (R0.isObject3D ? R0 : (typeof grupoSingular === 'function' ? grupoSingular(R0) : null));
    if (typeof geoCastilloSig === 'function') { const [x, y] = xy(41.063988, -2.64115); L.push({ id: 'castilloSig', x, y, giro: -157 * Math.PI / 180, escala: 1.1, desp: -5.5, sonda: 40, gen: () => gr(geoCastilloSig()) }); }
    if (typeof geoCatedralSig === 'function') { const [x0c, y0c] = xy(41.068738, -2.640969), mv = C.CATEDRAL_PLANO !== false, x = x0c + (mv ? (C.CAT_DX != null ? C.CAT_DX : 6) : 0), y = y0c + (mv ? (C.CAT_DY != null ? C.CAT_DY : 4) : 0);   /* 16-dic (Carlos: «podría mover la catedral hacia el este un poco»): la calzada pasaba a 2 m por el oeste y 2,8 m por el sur; 6 m al este y 4 al norte dejan sitio a las rampas */ L.push({ id: 'catedralSig', x, y, giro: 0, escala: 1, desp: 0, sonda: 40, gen: () => gr(geoCatedralSig()) }); }
    /* 6-dic (Carlos: «en Ventosilla falta mi casa y la iglesia, que están modelizadas»): su finca (modelo con la parcela real, recursos/monumentos.js) y San Bartolomé (recursos/ventosilla.js) */
    if (window.FINCA_REAL && FINCA_REAL.lat && window.fabricarFincaReal) { const [x0f, y0f] = xy(FINCA_REAL.lat, FINCA_REAL.lon), x = x0f - 0.771 * 3, y = y0f - 0.637 * 3;   /* 6-dic (Carlos: «hay que recortar un poco mi finca o moverla a la izquierda»): 3 m apartada del camino asfaltado */ L.push({ id: 'fincaCarlos', x, y, giro: 0, escala: 1, desp: 0, sonda: 20, tab: 0.15,
        gen: () => { const y0 = C.sueloVis(x, y) || 0; return fabricarFincaReal((dx, dz) => ((C.sueloVis(x + dx, y - dz) || y0) - y0)); } }); }
    /* 6-dic (Carlos: «la estatua de plaza de España, el hotel y la torre alta… y en Gran Vía el Capitol y Telefónica»): modelos del simulador viejo (recursos/madrid-singulares.js).
       Se fabrican con alturas absolutas del suelo (abs): van en (x, 0, y) sin girar; el giro va dentro, como en el viejo */
    if (typeof edificioEspana === 'function') { const hA = (x0, y0) => (dx, dz) => C.sueloVis(x0 + dx, y0 - dz) || 0, ang = (p, q) => Math.atan2(-(q[1] - p[1]), q[0] - p[0]);
      const sp = [[ED_ESPANA, 'edEspana', 45, (p, h) => edificioEspana(ang(p, xy(...ED_ESPANA.plaza)), h)], [TORRE_MADRID, 'torreMadrid', 45, (p, h) => torreMadrid(ang(p, xy(...TORRE_MADRID.plaza)), h)],
        [{ lat: 40.423201, lon: -3.712583 }, 'cervantes', 36, (p, h) => monumentoCervantes(Math.PI, h)],
        [LINARES, 'linares', 30, (p, h) => palacioLinares(ang(p, xy(LINARES.lat + 0.0001 * Math.sin(LINARES.giro), LINARES.lon - 0.0001 * Math.cos(LINARES.giro) / Math.cos(LINARES.lat * Math.PI / 180))), h)],
        [CAPITOL, 'capitol', 35, (p, h) => edificioCapitol(-0.9307, 1, h)], [TELEFONICA, 'telefonica', 35, (p, h) => edificioTelefonica(1.7484, h)]];
      for (const [D, id, r, f] of sp) { const p = xy(D.lat, D.lon); L.push({ id, x: p[0], y: p[1], giro: 0, escala: 1, desp: 0, sonda: 20, abs: true, r, gen: () => f(p, hA(p[0], p[1])) }); } }
    if (typeof geoIglesiaSB === 'function') { const [x, y] = xy(41.183916, -3.689843); L.push({ id: 'iglesiaVentosilla', x, y, giro: 0, escala: 1, desp: 0, sonda: 16, cima: true, gen: () => gr(geoIglesiaSB()) }); }
    /* 6-dic (Carlos: «meter los modelos que tengamos modelizados, todos»): los hitos del simulador viejo (recursos/hitos-motor.js con los datos de recursos/hitos.js) */
    if (window.hitosMotor && window.RECURSOS_SIM && RECURSOS_SIM.hitos) try { for (const S of hitosMotor.lista({ xy, suelo: (X, Y) => C.sueloVis(X, Y), cerca: (X, Y) => carreteraCerca(X, Y), soloMadrid: true })) L.push(S); } catch (e) { C.errorHitos = String(e && e.message || e).slice(0, 200); }
    MONL = L; return L; }
  /* 6-dic (Carlos: «árboles en mitad de la vía… y dentro del agua»): ¿cae este punto en el agua (lámina o cauce con 3 m de orilla) o a menos de r m de la vía del tren? */
  C.enAgua = (x, y) => { const W = aguaDe(Math.floor(x / PZ) + '_' + Math.floor(y / PZ)); for (const l of W.lam) if (enLamina(x, y, l)) return true;
    const Lc = W.celdas.get(Math.floor(x / 25) * 100003 + Math.floor(y / 25)); if (!Lc) return false;
    for (const s2 of Lc) { const dx = s2[3] - s2[0], dy = s2[4] - s2[1], l2 = dx * dx + dy * dy || 1; let t = ((x - s2[0]) * dx + (y - s2[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(x - s2[0] - dx * t, y - s2[1] - dy * t) < s2[6] / 2 + 3) return true; } return false; };
  C.cercaVia = (x, y, r) => { if (!C.viaCel) return false; const L = C.viaCel.get(Math.floor(x / 200) + '_' + Math.floor(y / 200)); if (!L) return false;
    for (const sg of L) { const dx = sg[3] - sg[0], dy = sg[4] - sg[1], l2 = dx * dx + dy * dy || 1; let t = ((x - sg[0]) * dx + (y - sg[1]) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t; if (Math.hypot(x - sg[0] - dx * t, y - sg[1] - dy * t) < r) return true; } return false; };
  C.enPavimento = (x, y) => { for (const P of (C._PDAT ? C._PDAT.values() : [])) { const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i >= 0 && j >= 0 && i < P.nx && j < P.ny) { if (P.tp && P.tp[j * P.nx + i]) return true; } } return false; };   /* 6-dic: los animales, nunca sobre pavimento */
  C.sueloVis = (x, y) => { for (const P of (C._PDAT ? C._PDAT.values() : [])) { const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i >= 0 && j >= 0 && i < P.nx && j < P.ny) { const kk = j * P.nx + i, hb = P.HB ? P.HB[kk] : NaN; if (hb === hb) return hb + (P.tp && P.tp[kk] ? 0.12 : 0); const v = P.h[j * P.nx + i]; if (v >= 0) return P.zbase + v / 20 + (P.tp && P.tp[j * P.nx + i] ? 0.12 : 0); } } return C.sueloC5(x, y); };
  function ponerMonumento(S) { if (S.abs) { if (C.sueloVis(S.x, S.y) == null) return 'espera'; const G = S.gen(); if (!G) return null; G.position.set(S.x, 0, -S.y); G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); G.name = 'monumento ' + S.id; G.userData.c5v = 'monumento'; return G; } const a = S.giro, e = S.escala, ks = S.sonda / 40, hs = []; let lo = Infinity, hi = -Infinity;
    for (const [u, w] of [[-40, -30], [40, -30], [-40, 40], [40, 40], [0, 0], [-40, 0], [40, 0], [0, -40], [0, 40], [-20, -15], [20, -15], [-20, 20], [20, 20]]) {
      const X = S.x + (u * Math.cos(a) + w * Math.sin(a)) * e * ks, Y = S.y - (-u * Math.sin(a) + w * Math.cos(a)) * e * ks, h = C.sueloVis(X, Y); if (h == null) return 'espera'; lo = Math.min(lo, h); hi = Math.max(hi, h); }
    const yc = C.sueloVis(S.x, S.y); if (yc == null) return 'espera'; const fuente = S.sonda <= 12; if (fuente) lo = hi - 0.45;
    const G = S.gen(); if (!G) return null; const y = (S.id === 'catedralSig' && C._catZ0 != null && C.CATEDRAL_LLANA !== false) ? C._catZ0 + 0.12 : (S.tab ? yc - S.tab + 0.15 : S.cima ? hi + 0.05 : Math.max(lo + 0.5, yc - 1.2));   /* 6-dic (Carlos: «la iglesia de Ventosilla sigue enterrada»): la iglesia, a la altura del punto más alto de su planta; lo que queda en el aire lo tapa el cimiento */
    G.scale.setScalar(e); G.rotation.y = a; G.position.set(S.x + Math.sin(a) * S.desp * e, y, -(S.y - Math.cos(a) * S.desp * e));
    if (!S.tab && !fuente && y - lo > 0.6) { const p0 = G.position.clone(); G.position.set(0, 0, 0); G.rotation.y = 0; G.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(G); G.position.copy(p0); G.rotation.y = a;
      if (isFinite(bb.min.x)) { /* 5-dic (Carlos: «¿se puede vestir la base del castillo para quitar este efecto tan feo?»): cimiento de mampostería, en talud (un 25 % más ancho abajo) */
        if (!MATPL) MATPL = (() => { const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'); g.fillStyle = '#6f604b'; g.fillRect(0, 0, N, N); let sd = 5; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
            for (let fy = 0; fy < N; ) { const hF = 26 + r() * 22; for (let fx = -r() * 60; fx < N; ) { const wP = 40 + r() * 70, v = 150 + r() * 55; g.fillStyle = `rgb(${v},${v * 0.86},${v * 0.66})`; g.beginPath();
                const x0 = fx + 2 + r() * 3, y0 = fy + 2 + r() * 3, x1 = fx + wP - 2 - r() * 3, y1 = fy + hF - 2 - r() * 3; g.moveTo(x0 + 4, y0); g.lineTo(x1 - 3, y0 + r() * 3); g.lineTo(x1, y1 - 4); g.lineTo(x1 - 5, y1); g.lineTo(x0 + 3, y1 - r() * 3); g.lineTo(x0, y0 + 4); g.closePath(); g.fill();
                g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x0, y1 - 4, x1 - x0, 4); fx += wP; } fy += hF; }
            const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; })();
        const wx = (bb.max.x - bb.min.x) * 0.9 / e, wz = (bb.max.z - bb.min.z) * 0.9 / e, hh = (y - lo + 1.5) / e, geo = new THREE.CylinderGeometry(Math.SQRT1_2, Math.SQRT1_2 * 1.25, 1, 4, 1, true);
        geo.rotateY(Math.PI / 4); const tx = MATPL.clone(); tx.repeat.set(2 * (wx + wz) * e / 4, hh * e / 3); tx.needsUpdate = true;
        const pl = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tx, color: 0xd8c8a8, side: THREE.DoubleSide })); pl.scale.set(wx, hh, wz);
        pl.position.set((bb.min.x + bb.max.x) / 2 / e, -hh / 2 + 0.05, (bb.min.z + bb.max.z) / 2 / e); pl.castShadow = pl.receiveShadow = true; G.add(pl); } }   /* cimiento de piedra donde la ladera cae */
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); G.name = 'monumento ' + S.id; G.userData.c5v = 'monumento'; return G; }
  let MON_T = 0; function gestionarMonumentos(x, y) { const L = listaMon(); if (!L || !G) return; const on = typeof capaOn !== 'function' || capaOn('monumentosR');
    for (const S of L) { const d = Math.hypot(S.x - x, S.y - y), o = MONV.get(S.id);
      if (on && d < 2500 && !o) { const r = (() => { try { return ponerMonumento(S); } catch (e) { C.errorMon = S.id + ': ' + String(e && e.message || e).slice(0, 150); return null; } })(); (C._monEst = C._monEst || {})[S.id] = [r === 'espera' ? 'espera' : r ? 'puesto' : 'nulo', Math.round(d)]; if (r === 'espera') { if (!S.prep && C.prepararSuelo) { S.prep = true; C.prepararSuelo([[S.x, S.y]]).catch(() => { S.prep = false; }); } continue; } MONV.set(S.id, r);   /* 5-dic: en recorrido libre nadie preparaba la altura del suelo: la pide el propio monumento */ if (r) G.add(r); if (performance.now() - MON_T > 40) break; }
      else if (o !== undefined && (!on || d > 3200)) { if (o) { o.parent && o.parent.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); } MONV.delete(S.id); } }
    C.monumentos = [...MONV.values()].filter(Boolean).length; }
  setInterval(() => { if (!C.listo || typeof v3 === 'undefined' || !v3.activo || !C.dondeC5) return; MON_T = performance.now(); try { gestionarMonumentos(C.dondeC5[0], C.dondeC5[1]); } catch (e) { C.errorMon = String(e && e.message || e).slice(0, 200); } }, 1000);
  /* 6-dic (Carlos: «los árboles por tipo y por estación con varios modelos que se alternan… copas redondeadas», galería aprobada a las 11:28): recursos/arboles-motor.js los planta según el uso del suelo, alrededor de la cámara */
  C.enPueblo = (x, y) => { for (const P of (C._PDAT ? C._PDAT.values() : [])) { const i = Math.round(x - P.x0), j = Math.round(y - P.y0); if (i >= 0 && j >= 0 && i < P.nx && j < P.ny && P.h[j * P.nx + i] >= 0) return true; } return false; };
  /* pavimento: cerca, celdas de 1 m; a más de 230 m del centro del trozo, celdas de 3 m */
  setInterval(() => { try { if (!C.dondeC5 || !PAVLOD.length) return; const [x, y] = C.dondeC5; for (let i = PAVLOD.length - 1; i >= 0; i--) { const o = PAVLOD[i]; if (!o.cerca.parent || !o.lejos.parent || !o.cerca.parent.parent) { if (!o.cerca.parent || !o.cerca.parent.parent) { PAVLOD.splice(i, 1); continue; } } const cerca = o.x0 != null ? Math.hypot(Math.max(0, o.x0 - x, x - o.x1), Math.max(0, o.y0 - y, y - o.y1)) < 120 : Math.hypot(o.x - x, o.y - y) < 230;   /* 14-dic: el cambio cuando el trozo entero queda a 120 m, no su centro */ o.cerca.visible = cerca; o.lejos.visible = !cerca; } } catch (e) {} }, 400);
  let PLANT = null; setInterval(() => { if (!C.listo || !G || !M || !window.ARBOLES || typeof v3 === 'undefined' || !v3.activo || !C.dondeC5) return; if (typeof capaOn === 'function' && !capaOn('arboles')) { if (PLANT) PLANT.grupo.visible = false; return; }
    try { const [x, y] = C.dondeC5; usosZona(x, y).catch(() => {}); if (!PLANT) PLANT = ARBOLES.plantador({ G, xy: (la, lo) => [(lo - M.origen[1]) * M.kx, (la - M.origen[0]) * M.ky], agua: () => { const C_ = [], L_ = []; for (const o of AG.lam.values()) (o.bb ? L_ : C_).push(o); return { cauces: C_, laminas: L_ }; }, enLamina: (a, b, l) => enLamina(a, b, l), aguaListo: (a, b) => { const k = Math.floor(a / 20000) + '_' + Math.floor(b / 20000), p = AG.piezas.get(k); return !!p && AG.listas && AG.listas.has(k); }, clase: claseEn, huecoCiudad, usoListo: (a, b) => { const o = US.p.get(Math.floor(a / 20000) + '_' + Math.floor(b / 20000)); return !!(o && o.d); }, suelo: (a, b) => { const z = C.sueloVis(a, b); return z != null ? z : alturaMem(a, b); }   /* 7-dic noche (medido: al avanzar, 5.700 cuadros de árboles esperaban al terreno fino y aparecían luego): lejos, la altura del terreno medio; de cerca se recolocan */, sueloLejos: (a, b) => alturaMem(a, b), noPlantar: (a, b) => C.cercaVia(a, b, 10) || C.enAgua(a, b) || C.enPresa(a, b) || C.enEdificioL(a, b), carretera: carreteraCerca, enPueblo: C.enPueblo, zonas: zonasMonumento, estacion: () => (window.ESTACION_ARBOLES != null ? window.ESTACION_ARBOLES : US.est == null ? estacionN() : US.est), info: o => { C.arboles = o; } });
      PLANT.grupo.visible = true; (C.PLANT = PLANT).actualizar(x, y); } catch (e) { C.errorArboles = String(e && e.stack || e).slice(0, 300); } }, 500);
  /* 6-dic (Carlos: «¿podemos pasar animales?»): recursos/animales-motor.js los pone según el uso del suelo, alrededor de la cámara */
  let FAUN = null; setInterval(() => { if (!C.listo || !G || !window.FAUNA || !window.GLTFLoaderSim || typeof v3 === 'undefined' || !v3.activo || !C.dondeC5) return; if (typeof capaOn === 'function' && !capaOn('arboles')) { if (FAUN) FAUN.grupo.visible = false; return; }
    try { const [x, y] = C.dondeC5; if (!FAUN) FAUN = FAUNA.poblador({ G, noPlantar: (a, b) => C.cercaVia(a, b, 10) || C.enAgua(a, b) || C.enPresa(a, b) || C.enEdificioL(a, b), clase: claseEn, usoListo: (a, b) => { const o = US.p.get(Math.floor(a / 20000) + '_' + Math.floor(b / 20000)); return !!(o && o.d); }, suelo: (a, b) => { const z = C.sueloVis(a, b); return z != null && z >= 5 ? z : alturaMem(a, b); }, carretera: carreteraCerca, enPueblo: (a, b) => C.enPueblo(a, b) || C.enPavimento(a, b), zonas: zonasMonumento,   /* 7-dic (Carlos: «no veo animales de ningún tipo»): la altura fina solo existía junto a los monumentos; fuera de ahí, la del terreno */
        estacion: () => (window.ESTACION_ARBOLES != null ? window.ESTACION_ARBOLES : US.est == null ? estacionN() : US.est), info: o => { C.fauna = o; } });
      FAUN.grupo.visible = true; FAUN.actualizar(x, y); C.FAUN = FAUN; } catch (e) { C.errorFauna = String(e && e.stack || e).slice(0, 300); } }, 600);
  /* 6-dic: tráfico (recursos/vehiculos-motor.js con el generador veh-gen.js): coches y motos por asfalto, tractores por las pistas */
  C.TRAFICO_ON = true;   /* 6-dic (Carlos: «los coches son horribles»): apagados hasta diseñar unos que le gusten. 8-dic: coches rehechos; Carlos: «mete el tráfico con sus normas» */
  /* 8-dic: ¿hay asfalto DIBUJADO en este punto? (rayo hacia abajo contra las piezas de firme ya hechas). Medido: lejos del ciclista ya está; cerca, hasta que carga el terreno fino, no hay nada y los coches salían sobre la hierba */
  let FIRMES = [], tFirmes = 0; const rcF = new THREE.Raycaster(), vF = new THREE.Vector3(), dF = new THREE.Vector3(0, -1, 0);
  C.calzadaDibujada = (x, y) => { if (!G || !MATF) return false; const t = performance.now(); if (t - tFirmes > 2000) { tFirmes = t; const mats = new Set(Object.values(MATF)); FIRMES = []; G.traverse(o => { if (o.isMesh && o.visible && mats.has(o.material)) FIRMES.push(o); }); }
    const c = carreteraCerca(x, y); if (!c) return false; vF.set(x, c.z + 4, -y); G.localToWorld(vF); rcF.set(vF, dF); rcF.far = 9; return rcF.intersectObjects(FIRMES, false).length > 0; };
  let TRAF = null; setInterval(() => { if (!C.TRAFICO_ON || TRAF || !C.listo || !G || !M || !window.TRAFICO || !window.VehGen || typeof v3 === 'undefined' || !v3.activo || !C.red || !C.red()) return;
    try { const sol = [(-3.70357 - M.origen[1]) * M.kx, (40.41669 - M.origen[0]) * M.ky];
      TRAF = TRAFICO.iniciar({ G, red: () => C.red(), dibujado: (x, y) => C.calzadaDibujada(x, y), enPueblo: C.enPueblo, donde: () => C.dondeC5, enMadrid: (x, y) => Math.hypot(x - sol[0], y - sol[1]) < 9000,
        esNoche: () => { if (!window.CIELO) return false; const a = CIELO.ajustes(), d = new Date(), h = a.hora != null ? a.hora : d.getHours() + d.getMinutes() / 60; return CIELO.solEn(h, a.fecha || d).el < -0.02; }, info: o => { C.trafico = o; } }); C.TRAF = TRAF; } catch (e) { C.errorTrafico = String(e && e.stack || e).slice(0, 300); } }, 1000);
  /* R79 (Carlos: «no hay casas»): el vestido de casas va en su propio turno; dentro del gestor del terreno esperaba minutos a que terminase de cargar lo lejano */
  C.VESTIR_ON = false;   /* R80: apagado hasta que pase por todas las calles (Carlos: casas en mitad de la calle y torcidas) */
  let vistiendo = false; setInterval(() => { if (!C.VESTIR_ON || vistiendo || !C.listo || typeof v3 === 'undefined' || !v3.activo || !v3.cam || !v3.c5 || !C.dondeC5) return; if (typeof capaOn === 'function' && !capaOn('pueblos')) return;
    vistiendo = true; gestionarVestido(C.dondeC5[0], C.dondeC5[1]).catch(e => { C.errorVestir = String(e && e.message || e).slice(0, 200); }).finally(() => { vistiendo = false; }); }, 250);
  setInterval(() => { if (!C.listo || typeof v3 === 'undefined' || !v3.activo || !v3.cam || !v3.escena || !v3.c5) return; if (!colocar()) return; ocultarViejo();
    const [X, Y] = C.aC5(v3.cam.position.x, v3.cam.position.z); C.dondeC5 = [Math.round(X), Math.round(Y)]; gestionar(X, Y).catch(e => { C.error = String(e && e.stack || e).slice(0, 300); }); }, 400);

  // ---- carteles de cimas (como la C5: sólo las que se ven de verdad, mirando el relieve en memoria) ----
  let CAPA = null, CART = null, turno = 0;
  C.alturaMem = (x, y) => alturaMem(x, y);
  function alturaMem(x, y) { const mk = Math.floor(x / PZ) + '_' + Math.floor(y / PZ), md = MED.get(mk);
    if (md && md.userData && md.userData.g) { const [ix, iy] = mk.split('_').map(Number), fx = Math.max(0, Math.min(159.999, (x - ix * PZ) / 25)), fy = Math.max(0, Math.min(159.999, (y - iy * PZ) / 25)), g = md.userData.g;
      /* 14-dic (Carlos, km 10,5 junto a la laguna de El Juncal: «los árboles siguen flotando»; medido, 83 de 267 árboles sobre el terreno medio a más de 0,5 m, hasta 8 m): se tomaba el punto de la rejilla de 25 m más cercano, sin la corrección del dibujo.
         Ahora, la altura del mismo triángulo que se dibuja: los cuatro puntos con plegarGrueso y el corte en diagonal de malla() */
      const i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, cache = md.userData.hp || (md.userData.hp = new Map());
      const H = (a, b) => { const kk = b * 161 + a; let h = cache.get(kk); if (h === undefined) { const xx = ix * PZ + a * 25, yy = iy * PZ + b * 25; h = plegarGrueso(xx, yy, g.z[kk]); cache.set(kk, h); } return h; };
      const hb = H(i + 1, j), hc = H(i, j + 1); return u + v <= 1 ? H(i, j) + (hb - H(i, j)) * u + (hc - H(i, j)) * v : H(i + 1, j + 1) + (hc - H(i + 1, j + 1)) * (1 - u) + (hb - H(i + 1, j + 1)) * (1 - v); }
    const lk = Math.floor(x / 20000) + '_' + Math.floor(y / 20000), o = LEJ.get(lk);
    if (o && o.g) { const [ix, iy] = lk.split('_').map(Number), fx = (x - ix * 20000) / 200, fy = (y - iy * 20000) / 200; return o.g.z[Math.min(100, Math.round(fy)) * 101 + Math.min(100, Math.round(fx))]; }
    return null; }
  function seVe(cx, cy, cz, px, py, pz) { const D = Math.hypot(px - cx, py - cy), K = 0.87 / (2 * 6371000), pzEf = pz - D * D * K;
    /* 9-dic (Carlos: «está tapado por el terreno»): antes se miraba el suelo cada 150 m empezando a 300 m, y el talud de al lado de la carretera no contaba nunca.
       Ahora: cada 5 m hasta 300 m (con el suelo fino), cada 25 m hasta 1,5 km y luego cada 150 m */
    for (let d = 5; d < D - 60; d += d < 300 ? 5 : d < 1500 ? 25 : 150) { const s = d / D, x = cx + (px - cx) * s, y = cy + (py - cy) * s;
      let h = null; if (d < 1500) { try { h = C.sueloVis ? C.sueloVis(x, y) : null; } catch (e) {} } if (h == null || h !== h) h = alturaMem(x, y); if (h == null) continue;
      const hEf = h - d * d * K, linea = cz + (pzEf - cz) * s; if (hEf > linea + (d < 300 ? 0.5 : 3)) return false; }
    /* 9-dic (Carlos: «los carteles de montañas en este caso no deberían verse, no se ve la montaña»): el bosque también tapa. Se recorre la visual en los primeros 1,5 km (donde hay árboles pintados)
       cada 10 m; si va por debajo de las copas (16 m sobre el suelo) por un bosque de 40 árboles/ha o más durante más de 50 m, la cima no se ve */
    try { const MZ = window.ARBOLES && ARBOLES.MEZCLA; if (MZ && (typeof capaOn !== 'function' || capaOn('arboles') !== false)) { let bosque = 0; const L = Math.min(1500, D - 50);
      for (let d = 10; d < L; d += 10) { const s = d / D, x = cx + (px - cx) * s, y = cy + (py - cy) * s, m = MZ[claseEn(x, y)]; if (!m || m[0] < 40) { bosque = Math.max(0, bosque - 10); continue; }
        let h = null; try { h = C.sueloVis ? C.sueloVis(x, y) : null; } catch (e) {} if (h == null || h !== h) h = alturaMem(x, y); if (h == null) continue; if (cz + (pzEf - cz) * s - h < 16) { bosque += 10; if (bosque > 50) return false; } } } } catch (e) {}
    return true; }
  function carteles() { if (!CIMAS || !CIMAS.length) return;
    if (!CAPA) { CAPA = document.createElement('div'); CAPA.id = 'c5carteles'; CAPA.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:4;overflow:hidden';
      const st = document.createElement('style'); st.textContent = '#c5carteles .cartel{position:absolute;transform:translate(-50%,-100%);background:#ffffffe8;color:#11161c;font:13px system-ui,sans-serif;padding:2px 7px;border-radius:4px;white-space:nowrap}#c5carteles .cartel:after{content:"";position:absolute;left:50%;top:100%;width:1px;height:14px;background:#fff}#c5carteles .cartel.puerto,#c5carteles .cartel.cuesta{background:#ffd33de8}#c5carteles .cartel.sitio{background:#d6ecffe8}#c5carteles .cartel.pueblo{background:#11161ce6;color:#fff;font:700 14px system-ui,sans-serif;letter-spacing:.3px;border:1px solid #c6f432}#c5carteles .cartel.pueblo:after{background:#c6f432}';
      document.head.appendChild(st); document.body.appendChild(CAPA);
      CART = CIMAS.map(c => { const el = document.createElement('div'); el.className = 'cartel' + (c[4] === 'puerto' ? ' puerto' : c[4] === 'cuesta' ? ' cuesta' : c[4] === 'sitio' ? ' sitio' : c[4] === 'pueblo' ? ' pueblo' : ''); el.textContent = c[4] === 'cuesta' || c[4] === 'sitio' || c[4] === 'pueblo' ? c[0] : c[0] + ', ' + Math.round(c[1]).toLocaleString('es-ES') + ' m'; el.style.display = 'none'; CAPA.appendChild(el); return { c, el, v: new THREE.Vector3() }; }); }
    const cam = v3.cam, lienzo = v3.r && v3.r.domElement; if (lienzo && CAPA.parentElement !== lienzo.parentElement) { CAPA.style.position = 'absolute'; lienzo.insertAdjacentElement('afterend', CAPA); }
    const R0 = lienzo ? lienzo.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight }, PR = CAPA.parentElement && CAPA.parentElement !== document.body ? CAPA.parentElement.getBoundingClientRect() : { left: 0, top: 0 };
    const R = { left: R0.left - PR.left, top: R0.top - PR.top, width: R0.width, height: R0.height };
    const vivo = !!(v3.activo && lienzo && R.width > 0 && (lienzo.offsetParent !== null || getComputedStyle(lienzo).position === 'fixed'));   /* MOTOR: el lienzo a pantalla fija no tiene offsetParent y los carteles se escondían */ CAPA.style.display = vivo ? '' : 'none'; if (!vivo) return;
    const [cx, cy] = C.aC5(cam.position.x, cam.position.z), cz = cam.position.y;
    const enUrbe = (typeof capaOn === 'function' && capaOn('pueblos')) && C.enCiudadXZ && C.enCiudadXZ(cam.position.x, cam.position.z);   /* MOTOR (Carlos, 4-dic: «no lo pongas»): sin pueblos no hay edificios que tapen: sin límite de ciudad */   /* R30d (Carlos: «se ven los carteles de las montañas aunque es imposible verlas desde la ciudad»): los carteles no se tapan con los edificios; dentro de una ciudad sólo los de cimas a menos de 1,5 km */
    const enPue = (() => { try { const [Xc, Yc] = C.aC5s ? C.aC5s(cam.position.x, cam.position.z) : [cx, cy]; return C.enPuebloXY(Xc, Yc); } catch (e) { return false; } })();
    /* 6-dic (Carlos: «en los pueblos… en vista aérea sí se ve, en vista de ciclista no; fuera de pueblos, en vista de ciclista sólo lo cercano, y aumentar en vista aérea con el zoom»):
       con la cámara a menos de 30 m del suelo (vista de ciclista) dentro de un pueblo o ciudad ninguno y fuera los de menos de 5 km; en vista aérea, 5 km + 60 m por metro de altura (hasta 30 km) */
    const altCam = Math.max(0, cz - ((C.sueloC5 && C.sueloC5(cx, cy)) || cz)), aereo = altCam > 30;
    /* 13-dic (Carlos: «haz una excepción con las cimas de más de 1700 metros… quiero ver las montañas de Guadarrama al rodar»): a ras de suelo y fuera de pueblos, las cimas de 1.700 m o más
       se ven hasta 30 km (o lo que deje ver la niebla); como mucho las 6 más altas de las que caen en pantalla. Si el relieve las tapa, no salen (seVe, más abajo) */
    const GR = new Set(); if (!aereo && !enPue && !enUrbe) { const cand = [], tope = Math.min(30000, (C.vista || 50000) * 0.7);
      for (const k of CART) { const t = k.c[4]; if (t === 'puerto' || t === 'cuesta' || t === 'sitio' || t === 'pueblo' || !(k.c[1] >= 1700)) continue; const d = Math.hypot(k.c[2] - cx, k.c[3] - cy); if (d <= 5000 || d > tope) continue;
        k.v.set(k.c[2], k.c[1] + 25, -k.c[3]); G.localToWorld(k.v); const q = k.v.project(cam); if (q.z < 1 && Math.abs(q.x) < 1.05 && Math.abs(q.y) < 1.05) cand.push(k); }
      cand.sort((a, b) => b.c[1] - a.c[1]); for (const k of cand) { if (GR.size >= 6) break; GR.add(k); } }
    for (let n = 0; n < CART.length; n++) { const k = CART[n], X = k.c[2], Y = k.c[3], dist = Math.hypot(X - cx, Y - cy), lim = Math.min(k.c[4] === 'puerto' ? 3000 : k.c[4] === 'cuesta' ? 1200 : k.c[4] === 'sitio' ? 500 : k.c[4] === 'pueblo' ? (aereo ? Math.min(30000, 3000 + altCam * 60) : 3000) : Math.min(30000, 5000 + altCam * 60), (C.vista || 50000) * 0.7);   /* R17: con niebla o lluvia, sólo los nombres de lo que se ve */   /* 6-dic (Carlos: «desde algunas vistas no aparece nunca y en otras aparece información de demasiado lejos»): cimas hasta 15 km (antes 30); dentro de un pueblo, las de menos de 3 km (antes ninguna) */ let ver = GR.has(k) || (dist < (aereo || k.c[4] === 'sitio' || (k.c[4] === 'pueblo' && !enPue) ? lim : enPue || enUrbe ? 0 : Math.min(lim, 5000)) && dist > (k.c[4] === 'sitio' ? (aereo ? 25 : 150) : k.c[4] === 'pueblo' ? (aereo ? 0 : 400) : 150)), p;
      if (ver) { k.v.set(X, k.c[1] + (k.c[4] === 'pueblo' ? 18 : 25), -Y); G.localToWorld(k.v); p = k.v.project(cam); ver = p.z < 1 && Math.abs(p.x) < 1.05 && Math.abs(p.y) < 1.05; }
      if (ver) { if (k.vis === undefined || ((n + turno) % 4 === 0)) k.vis = seVe(cx, cy, cz, X, Y, k.c[1] + 3); ver = k.vis; }
      if (ver) { k.el.style.left = (R.left + (p.x + 1) / 2 * R.width) + 'px'; k.el.style.top = (R.top + (1 - p.y) / 2 * R.height - 14) + 'px'; }
      k.ver = ver; if (ver) { k.sx = (p.x + 1) / 2 * R.width; k.sy = (1 - p.y) / 2 * R.height; } }
    /* 15-dic (Carlos: «sale ese cartel en medio de la vista», Palacio de Deportes): el nombre de un sitio se ve al acercarse (150-500 m) y se quita al pasar junto a él; desde el dron, como antes */
    /* 9-dic noche (Carlos: «que los carteles de las montañas no me tapen»): ningún cartel encima del ciclista (su caja en pantalla, con margen) */
    try { const B = window.BICI_SIM; if (B && B.visible && B.parent) { if (!C._caja) C._caja = new THREE.Box3(); const bx = C._caja.setFromObject(B); if (!bx.isEmpty()) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const q = new THREE.Vector3();
        for (let i = 0; i < 8; i++) { q.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).project(cam); if (q.z > 1) continue; const sx = (q.x + 1) / 2 * R.width, sy = (1 - q.y) / 2 * R.height; x0 = Math.min(x0, sx); x1 = Math.max(x1, sx); y0 = Math.min(y0, sy); y1 = Math.max(y1, sy); }
        if (x1 > x0) for (const k of CART) if (k.ver) { const w = k.w || (k.el.textContent.length * 7.4 + 16); if (k.sx + w / 2 > x0 - 12 && k.sx - w / 2 < x1 + 12 && k.sy > y0 - 20 && k.sy - 42 < y1 + 12) k.ver = false; } } } } catch (e) {}
    /* R14: sin amontonarse: gana la más alta (los puertos y cuestas, siempre); como mucho 12 en pantalla */
    const vis = CART.filter(k => k.ver).sort((a, b) => ((b.c[4] === 'pueblo') - (a.c[4] === 'pueblo')) || ((b.c[4] !== 'pico') - (a.c[4] !== 'pico')) || ((b.c[1] - 0.04 * Math.hypot(b.c[2] - cx, b.c[3] - cy)) - (a.c[1] - 0.04 * Math.hypot(a.c[2] - cx, a.c[3] - cy)))), puestos = [];   /* 6-dic: gana la más alta, pero las cercanas cuentan más (40 m de altura por km de distancia) */
    for (const k of vis) { k.w = k.w || (k.el.textContent.length * 7.4 + 16); const ok = puestos.length < 12 && !puestos.some(q => Math.abs(q.sx - k.sx) < (q.w + k.w) / 2 + 10 && Math.abs(q.sy - k.sy) < 28); if (ok) puestos.push(k); k.ver = ok; }
    for (const k of CART) { const v = !!k.ver; if (k.mostrado !== v) { k.el.style.display = v ? 'block' : 'none'; k.mostrado = v; } }
    turno++; }
  setInterval(() => { try { if (typeof v3 !== 'undefined' && v3.charcos) v3.charcos.visible = !!(typeof llueve === 'function' && llueve()); } catch (e) {} }, 500);   /* R10: charcos sólo cuando llueve */
  setInterval(() => { try { if (C.listo && typeof v3 !== 'undefined' && v3.c5 && v3.cam && G.parent) carteles(); else if (CAPA) CAPA.style.display = 'none'; } catch (e) { C.errorCarteles = String(e).slice(0, 200); } }, 100);
  /* R60 (Carlos: diez minutos rodando sin carretera en Puebla sin saber por qué): aviso grande mientras no llegue el terreno */
  setInterval(() => { try { let a = document.getElementById('avisoSinRed'); const on = !!C.sinRed;   /* se quita sólo cuando vuelve a llegar un trozo */
      if (on && !a) { a = document.createElement('div'); a.id = 'avisoSinRed'; a.style.cssText = 'position:fixed;left:50%;top:38%;transform:translateX(-50%);z-index:99999;background:#b3261e;color:#fff;font:700 26px system-ui,sans-serif;padding:18px 28px;border-radius:12px;box-shadow:0 6px 30px #0008;text-align:center;pointer-events:none';
        a.innerHTML = 'No llega el terreno<br><span style="font-weight:500;font-size:18px">¿Está abierto el .bat del simulador? En cuanto vuelva, se carga solo.</span>'; document.body.appendChild(a); }
      if (a) a.style.display = on ? 'block' : 'none'; } catch (e) {} }, 1000);
  setTimeout(() => { if (typeof THREE !== 'undefined') C.cargar().catch(e => { C.error = 'cargar: ' + e.message; }); }, 1500);
  return C; })();
