/* sectores-motor.js · 9-dic noche (Carlos: «de la ruta en general hacer sectores, subidas a los puertos, tramos de puertos, sprints entre pueblos…
   tramos de todo tipo (sprint, rodador, escalada, esfuerzo de 1, 5, 10, 20 min…) que sirvan para probar un FTP o un reto… y eso son los tramos que se contabilizan»).
   · terreno/sectores-motor.json: 685 segmentos del simulador viejo que caen en el mapa nuevo (mismo id, mismos récords) y los nuevos sacados de todas las rutas.
   · Al empezar una ruta se buscan los que tiene (13-dic: rodando libre, se vigila la entrada de los cercanos) (empiezan y acaban en ella, en orden y por el mismo camino) y se cronometran.
   · Los tiempos van a las mismas marcas que el viejo (localStorage «simulador-segmentos», por corredor): historial y mejor tiempo por segmento.
   · Sin la bici (teclado o pedaleo automático) se cronometra pero no se guarda, como el viejo. */
(function () {
  const S = { lista: [], todos: null, t: 0, activos: [], ultimo: null, hechosHoy: [] };
  const ICONO = { puerto: '⛰', subida: '↗', repecho: '💥', llano: '➖', rodador: '➖', sprint: '⚡', esfuerzo: '⏱', final: '🏁' };
  fetch('terreno/sectores-motor.json?v=S1').then(r => r.json()).then(d => { S.todos = d.seg || d; }).catch(() => { S.todos = []; });
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const clave = () => usuario() === 'carlos' ? 'simulador-segmentos' : 'simulador-segmentos-' + usuario();
  const leer = () => { try { return JSON.parse(localStorage.getItem(clave()) || '{}'); } catch (e) { return {}; } };
  const mmss = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  function mejorDe(G, id) { const k = 'seg-' + id, b = G[k + '#mejor@100']; if (b && b.t) return b.t; const H = (G[k] || []).filter(x => !x.noCuenta && (x.dif ?? 100) === 100); return H.length ? Math.min(...H.map(x => x.t)) : null; }
  /* los sectores de un camino (P: [x,y,…], recorrido de ida): empiezan cerca de un punto, acaban más adelante a la distancia que toca y pasan por el mismo sitio */
  function buscar(P) { if (!S.todos || !P || P.length < 3) return [];
    const R = [], RS = []; let acc = 0, ult = null; for (let i = 0; i < P.length; i++) { if (ult) acc += Math.hypot(P[i][0] - ult[0], P[i][1] - ult[1]); if (!ult || acc - RS[RS.length - 1] >= 10 || i === P.length - 1) { R.push(P[i]); RS.push(acc); } ult = P[i]; }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of R) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
    const out = [];
    for (const g of S.todos) { const Q = g.Q, a = Q[0], b = Q[Q.length - 1]; if (a[0] < x0 - 60 || a[0] > x1 + 60 || a[1] < y0 - 60 || a[1] > y1 + 60 || b[0] < x0 - 60 || b[0] > x1 + 60 || b[1] < y0 - 60 || b[1] > y1 + 60) continue;
      for (let i = 0; i < R.length; i++) { if (Math.hypot(R[i][0] - a[0], R[i][1] - a[1]) > 40) continue;
        let ii = i; while (ii + 1 < R.length && Math.hypot(R[ii + 1][0] - a[0], R[ii + 1][1] - a[1]) < Math.hypot(R[ii][0] - a[0], R[ii][1] - a[1])) ii++;
        let jb = -1, db = 45; for (let j = ii + 1; j < R.length && RS[j] - RS[ii] <= g.dist * 1.25 + 60; j++) { const d = Math.hypot(R[j][0] - b[0], R[j][1] - b[1]); if (d < db && RS[j] - RS[ii] >= g.dist * 0.8 - 60) { db = d; jb = j; } }
        i = ii + 2; if (jb < 0) continue;
        let bien = true, jq = ii; const paso = Math.max(1, Math.floor(Q.length / 12)); for (let q = 0; q < Q.length && bien; q += paso) { while (jq <= jb && Math.hypot(R[jq][0] - Q[q][0], R[jq][1] - Q[q][1]) >= 35) jq++; if (jq > jb) bien = false; }
        if (!bien) continue; out.push({ g, a: RS[ii], b: RS[jb] }); break; } }
    return out.sort((p, q) => p.a - q.a); }
  S.buscar = buscar;
  /* 15-dic (Carlos, Manzanares el Real: dos «Rodador 5 km · Manzanares el Real – San Muriel» en marcha a la vez): la lista tiene sectores casi iguales que empiezan a 150-500 m
     unos de otros por la misma carretera. En la ruta se queda el primero de cada grupo: mismo tipo (y misma duración, en los «a tope») y solapados en más de la mitad */
  const claveTipo = g => g.tipo + '|' + (g.esf || '');
  function sinRepes(L) { const out = []; for (const x of L.slice().sort((p, q) => p.a - q.a)) { const lx = Math.max(1, x.b - x.a);
      if (out.some(y => claveTipo(y.g) === claveTipo(x.g) && Math.min(x.b, y.b) - Math.max(x.a, y.a) > 0.5 * Math.min(lx, Math.max(1, y.b - y.a)))) continue; out.push(x); } S.quitadosRepes = L.length - out.length; return out; }
  /* al empezar una ruta (iniciarCircuito) */
  S.preparar = (P) => { S.lista = []; S.activos = []; S.listo = false; const go = () => { if (!S.todos) { setTimeout(go, 500); return; } const G = leer(); S.lista = sinRepes(buscar(P)).map(x => Object.assign(x, { mejor: mejorDe(G, x.g.id), hecho: false, t0: null })); S.listo = true; S.sUlt = 0; }; go(); };
  S.quitar = () => { S.lista = []; S.activos = []; pintar(null); };
  function guardar(x, t, w, p) { const real = !!(window.APARATOS && APARATOS.potenciaViva && APARATOS.potenciaViva() && !APARATOS.prueba && !(window.AUTO_PEDAL && AUTO_PEDAL.on)); if (!real) return { guardado: false };   /* SM5 26-dic: con el aparato de pruebas se cronometra pero no se guarda, igual que la salida */
    const G = leer(), k = 'seg-' + x.g.id, H = G[k] || [], ant = mejorDe(G, x.g.id), r = { fecha: new Date().toISOString(), t: Math.round(t), w: w ? Math.round(w) : null, p: p ? Math.round(p) : null, efic: w && p ? +(w / p).toFixed(2) : null, dif: 100, simulador: 'nuevo' };
    H.push(r); while (H.length > 40) H.shift(); G[k] = H; if (ant == null || t < ant) G[k + '#mejor@100'] = { t: +t.toFixed(1), w: r.w, p: r.p, fecha: r.fecha };
    try { localStorage.setItem(clave(), JSON.stringify(G)); } catch (e) {} return { guardado: true, ant }; }
  /* cada cuarto de segundo: el reloj del sector (sólo corre rodando y sin pausa) */
  let tUlt = performance.now();
  setInterval(() => { const ahora = performance.now(), dt = Math.min(1, (ahora - tUlt) / 1000); tUlt = ahora; const C = window.CIRC, E = window.SIM_ESTADO && SIM_ESTADO();
    if ((!C || !C.activo) && E && E.rodando && !E.pausa && !(window.LISTO_SALIDA && LISTO_SALIDA.on)) { try { libre(dt); } catch (e) { S.errorLibre = String(e).slice(0, 200); } return; }   /* 13-dic: rodando libre también */
    if (!C || !C.activo || !S.listo || !E || !E.rodando || C.fase !== 1) { if (!C || !C.activo) pintar(null); return; } if (E.pausa || (window.LISTO_SALIDA && LISTO_SALIDA.on)) return;
    S.t += dt; const s = C.s;
    if (s + 30 < S.sUlt) for (const x of S.lista) { x.hecho = false; x.t0 = null; }   /* nueva vuelta: se pueden volver a hacer */ S.sUlt = s;
    const A = window.APARATOS, w = A && A.potenciaViva && A.potenciaViva() ? A.vivo.w : (window.Rodar && Rodar.pedalea ? Rodar.W : 0), p = A && Date.now() - (A.vivo.tP || 0) < 5000 ? A.vivo.hr : null;
    for (const x of S.lista) { if (x.hecho) continue;
      if (x.t0 == null && s >= x.a && s < x.a + 40) { x.t0 = S.t; x.w = 0; x.p = 0; x.n = 0; x.pn = 0; }
      if (x.t0 != null) { x.w += w * dt; x.n += dt; if (p > 40) { x.p += p * dt; x.pn += dt; }
        if (s >= x.b) { x.hecho = true; const t = S.t - x.t0, wm = x.n ? x.w / x.n : null, pm = x.pn ? x.p / x.pn : null, g = guardar(x, t, wm, pm), rec = x.mejor != null && t < x.mejor;
          S.ultimo = { x, t, rec, hasta: Date.now() + 9000, guardado: g.guardado }; S.hechosHoy.push({ id: x.g.id, nombre: x.g.nombre, tipo: x.g.tipo, t, w: wm, mejorAnt: x.mejor });
          if (g.guardado && (x.mejor == null || t < x.mejor)) x.mejor = t; x.t0 = null; }
        else if (s < x.a - 50) x.t0 = null; } }
    pintar(s); }, 250);
  /* 13-dic (Carlos: «hay que cronometrar también rodando en libre, si se completa un tramo pues se anota»): sin ruta no se sabe qué viene, así que se vigila
     la ENTRADA de los sectores cercanos: al pasar a menos de 25 m de su inicio y en su sentido, arranca el reloj; se sigue su trazado punto a punto y, si llegas
     a su final, el tiempo se guarda igual que en ruta (mismas marcas, mismo récord). Si te sales de su camino más de 80 m, se cancela sin avisar */
  const LB = { celdas: null, act: [], vistos: new Map(), prev: [] };
  function indiceInicios() { const M = new Map(); for (const g of S.todos) { const Q = g.Q; if (!Q || Q.length < 3) continue; let j = 1, acc = 0; while (j < Q.length - 1 && acc < 25) { acc += Math.hypot(Q[j][0] - Q[j - 1][0], Q[j][1] - Q[j - 1][1]); j++; }
      const dx = Q[j][0] - Q[0][0], dy = Q[j][1] - Q[0][1], l = Math.hypot(dx, dy) || 1; g._ux = dx / l; g._uy = dy / l; const k = Math.floor(Q[0][0] / 200) + '_' + Math.floor(Q[0][1] / 200); if (!M.has(k)) M.set(k, []); M.get(k).push(g); } return M; }
  function libre(dt) { if (!S.todos || !S.todos.length || !window.Rodar || !Rodar.pos) { pintar(null); return; } if (!LB.celdas) LB.celdas = indiceInicios();
    S.t += dt; const P = Rodar.pos, D = (Rodar.km || 0) * 1000; LB.prev.push([P.x, P.y, D]); while (LB.prev.length > 2 && D - LB.prev[1][2] > 15) LB.prev.shift();
    const q0 = LB.prev[0], hx = P.x - q0[0], hy = P.y - q0[1], hl = Math.hypot(hx, hy);
    const A = window.APARATOS, w = A && A.potenciaViva && A.potenciaViva() ? A.vivo.w : (Rodar.pedalea ? Rodar.W : 0), pr = A && Date.now() - (A.vivo.tP || 0) < 5000 ? A.vivo.hr : null;
    /* entradas */
    if (hl > 3) { const cx = Math.floor(P.x / 200), cy = Math.floor(P.y / 200); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const g of (LB.celdas.get((cx + i) + '_' + (cy + j)) || [])) {
      if (LB.act.some(x => x.g === g || claveTipo(x.g) === claveTipo(g)) || (LB.vistos.get(g.id) || 0) > S.t) continue;   /* 15-dic: rodando libre, un sector de cada tipo a la vez */ const Q = g.Q; if (Math.hypot(P.x - Q[0][0], P.y - Q[0][1]) > 25) continue; if ((hx * g._ux + hy * g._uy) / hl < 0.5) continue;
      LB.act.push({ g, a: D, b: D + (g.dist || 0), t0: S.t, k: 0, okD: D, w: 0, n: 0, p: 0, pn: 0, hecho: false, mejor: mejorDe(leer(), g.id) }); LB.vistos.set(g.id, S.t + 30); } }
    /* seguimiento */
    for (const x of LB.act) { const Q = x.g.Q; let bj = -1, bd = 35; for (let j = x.k; j < Math.min(Q.length, x.k + 40); j++) { const d = Math.hypot(P.x - Q[j][0], P.y - Q[j][1]); if (d < bd) { bd = d; bj = j; } }
      if (bj >= 0) { x.k = bj; x.okD = D; } x.w += w * dt; x.n += dt; if (pr > 40) { x.p += pr * dt; x.pn += dt; }
      if (D - x.okD > 80 || D - x.a > (x.g.dist || 0) * 1.5 + 150) { x.fuera = true; continue; }
      if (x.k >= Q.length - 2 || (x.k >= Q.length * 0.85 && Math.hypot(P.x - Q[Q.length - 1][0], P.y - Q[Q.length - 1][1]) < 25)) { x.hecho = true; const t = S.t - x.t0, wm = x.n ? x.w / x.n : null, pm = x.pn ? x.p / x.pn : null, gu = guardar(x, t, wm, pm), rec = x.mejor != null && t < x.mejor;
        S.ultimo = { x, t, rec, hasta: Date.now() + 9000, guardado: gu.guardado }; S.hechosHoy.push({ id: x.g.id, nombre: x.g.nombre, tipo: x.g.tipo, t, w: wm, mejorAnt: x.mejor, libre: true }); LB.vistos.set(x.g.id, S.t + 120); } }
    LB.act = LB.act.filter(x => !x.hecho && !x.fuera); S.lista = LB.act.map(x => Object.assign(x, { b: x.a + Math.max(1, (x.g.dist || 0)) })); pintar(D); }
  S.libreActivos = () => LB.act.map(x => ({ id: x.g.id, nombre: x.g.nombre, k: x.k, n: x.g.Q.length }));
  /* el cuadro de arriba a la derecha: el sector en marcha, el siguiente y el último acabado */
  function pintar(s) { const hud = document.getElementById('hTramo'), enHud = !!(hud && document.getElementById('hud3d') && document.getElementById('hud3d').style.display === 'block');   /* con las ventanas del viejo, va en su ventana «Tramo» */
    let d = enHud ? hud : document.getElementById('sectorHud'); { const o = enHud ? document.getElementById('sectorHud') : hud; if (o) o.style.display = 'none'; } if (s == null) { if (d) d.style.display = 'none'; return; }
    if (!d) { d = document.createElement('div'); d.id = 'sectorHud'; d.style.cssText = 'position:fixed;right:16px;top:96px;z-index:12;min-width:280px;max-width:380px;background:#0d1014e6;border:1px solid #232a33;border-radius:12px;padding:10px 14px;color:#e9edf1;font:600 13px Inter,system-ui,sans-serif;pointer-events:none'; document.body.appendChild(d); }
    const act = S.lista.filter(x => x.t0 != null), sig = S.lista.find(x => !x.hecho && x.t0 == null && x.a > s && x.a - s < 1500), U = S.ultimo && Date.now() < S.ultimo.hasta ? S.ultimo : null; let h = '';
    for (const x of act.slice(0, 2)) { const t = S.t - x.t0, falta = Math.max(0, x.b - s), dif = x.mejor != null ? t - x.mejor * Math.min(1, (s - x.a) / Math.max(1, x.b - x.a)) : null;
      h += `<div style="margin-bottom:6px"><div style="color:#c6f432;font-size:11px;letter-spacing:1.5px">SECTOR EN MARCHA</div><div style="font:800 18px 'Barlow Condensed',Inter,sans-serif;text-transform:uppercase">${ICONO[x.g.tipo] || ''} ${x.g.nombre}</div>`
        + `<div style="display:flex;gap:14px;font-size:15px"><b style="font-size:22px">${mmss(t)}</b><span>faltan ${falta >= 1000 ? (falta / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(falta) + ' m'}</span>${x.mejor != null ? `<span>récord ${mmss(x.mejor)}${dif != null ? ` <b style="color:${dif <= 0 ? '#3ddc6b' : '#e5484d'}">${dif <= 0 ? '−' : '+'}${mmss(Math.abs(dif))}</b>` : ''}</span>` : '<span style="color:#8b96a1">sin récord</span>'}</div></div>`; }
    if (!act.length && sig) h += `<div style="color:#9aa6b2">En ${Math.round(sig.a - s)} m: <b style="color:#e9edf1">${ICONO[sig.g.tipo] || ''} ${sig.g.nombre}</b> · ${(sig.g.dist / 1000).toFixed(1).replace('.', ',')} km${sig.g.pend ? ' al ' + String(sig.g.pend).replace('.', ',') + ' %' : ''}${sig.mejor != null ? ' · récord ' + mmss(sig.mejor) : ''}</div>`;
    if (U) h += `<div style="margin-top:6px;padding-top:6px;border-top:1px solid #232a33">${ICONO[U.x.g.tipo] || ''} ${U.x.g.nombre}: <b style="font-size:16px">${mmss(U.t)}</b>${U.rec ? ' <b style="color:#c6f432">¡récord!</b>' : U.x.mejor != null ? ' · récord ' + mmss(U.x.mejor) : ''}${U.guardado ? '' : ' <span style="color:#8b96a1">(sin la bici no se guarda)</span>'}</div>`;
    d.innerHTML = h; d.style.display = h ? 'block' : 'none'; }
  /* SM6 · 26-dic-2026 (Carlos: «hay que quitar los tramos del prueba»). Hasta SM5 los tiempos hechos con el aparato de pruebas se guardaban como si fueran
     suyos. Se reconocen cruzando cada intento con las salidas de verdad (simulador-historial y los .fit): 66 intentos de Carlos y 1 de Susana, del 12 al 25-dic,
     no caen dentro de ninguna; entre ellos están los 15 de pulso imposible. Van aquí con su fecha exacta. NO se borran: se marcan `noCuenta` (y `prueba`),
     que es lo que ya respetan el cronómetro, la hoja de tramos y la ficha, y se rehace el mejor tiempo del tramo. Marcar en vez de borrar es además lo único
     que aguanta la sincronización, que une las listas de los dos lados y devolvería lo borrado. Se repite unas cuantas veces tras arrancar porque la
     sincronización puede traer después intentos sin marcar; si no hay nada que marcar no escribe. Para deshacerlo basta quitar esas dos marcas. */
  const PRUEBA_26DIC = {"":{"seg-s0191":["2026-12-12T09:01:32.152Z"],"seg-n-s55888-107571":["2026-12-12T18:24:20.851Z"],"seg-n-e60-56066-107737":["2026-12-12T18:25:11.082Z"],"seg-n-e300-56066-107737":["2026-12-12T18:29:53.747Z"],"seg-s0189":["2026-12-12T18:31:20.244Z"],"seg-s0068":["2026-12-12T18:31:30.973Z"],"seg-n-s56066-107737":["2026-12-12T18:31:33.988Z"],"seg-n-e60-56714-109731":["2026-12-12T18:33:20.293Z"],"seg-n-e60-61236-115693":["2026-12-12T18:46:09.369Z"],"seg-n-s137834-120033":["2026-12-12T18:59:35.388Z","2026-12-12T20:00:58.211Z","2026-12-16T13:53:01.618Z","2026-12-16T16:51:38.245Z"],"seg-n-r5-135390-116795":["2026-12-12T19:01:08.404Z","2026-12-16T13:54:00.622Z"],"seg-s0473":["2026-12-12T20:27:57.209Z"],"seg-s0932":["2026-12-13T13:20:48.603Z","2026-12-13T13:24:05.545Z","2026-12-13T13:41:44.438Z"],"seg-n-r5-67552-23665":["2026-12-13T13:50:14.239Z"],"seg-n-r5-67448-23459":["2026-12-13T13:50:39.269Z"],"seg-s0815":["2026-12-13T13:50:48.217Z"],"seg-n-r5-67419-22994":["2026-12-13T13:51:31.501Z"],"seg-n-r5-67443-22603":["2026-12-13T13:52:19.751Z"],"seg-s0736":["2026-12-13T13:58:13.235Z"],"seg-n-e300-64582-17128":["2026-12-13T14:06:55.273Z"],"seg-n-e600-64582-17128":["2026-12-13T14:13:40.255Z"],"seg-s0714":["2026-12-14T13:18:30.072Z","2026-12-14T13:29:04.323Z","2026-12-14T17:33:38.481Z","2026-12-14T18:09:30.946Z","2026-12-14T18:54:23.055Z","2026-12-14T19:49:50.740Z","2026-12-14T20:18:48.069Z","2026-12-15T07:52:05.270Z"],"seg-s0731":["2026-12-14T13:18:49.828Z","2026-12-14T13:29:18.067Z","2026-12-14T17:33:57.785Z","2026-12-14T18:09:50.942Z","2026-12-14T18:54:46.069Z","2026-12-14T19:50:06.275Z","2026-12-14T20:19:12.569Z","2026-12-15T07:52:27.093Z","2026-12-15T17:53:49.760Z","2026-12-16T19:09:13.412Z"],"seg-s0400":["2026-12-14T13:48:05.307Z","2026-12-14T20:39:17.024Z","2026-12-15T08:13:20.030Z","2026-12-15T18:12:07.744Z"],"seg-s0748":["2026-12-14T13:52:29.306Z","2026-12-14T20:43:51.793Z","2026-12-15T08:18:01.282Z","2026-12-15T18:16:14.246Z"],"seg-s0947":["2026-12-14T13:58:31.092Z"],"seg-n-s137802-123288":["2026-12-16T14:00:07.624Z","2026-12-16T17:00:01.996Z"],"seg-n-s37616-81572":["2026-12-22T16:16:47.541Z"],"seg-n-e60-9992-102999":["2026-12-22T20:52:43.771Z"],"seg-n-e300-9992-102999":["2026-12-22T21:02:42.765Z"],"seg-n-s9992-102999":["2026-12-22T21:15:12.264Z"],"seg-n-e600-9992-102999":["2026-12-22T21:15:12.265Z"],"seg-n-e60-13973-101051":["2026-12-22T21:22:12.505Z"],"seg-n-e300-13973-101051":["2026-12-22T21:32:07.758Z"],"seg-n-e60-7256-95691":["2026-12-25T19:52:19.337Z"],"seg-n-e300-7256-95691":["2026-12-25T19:56:09.587Z"],"seg-n-e600-7256-95691":["2026-12-25T19:59:25.591Z"]},"-susana":{"seg-n-s135164-116551":["2026-12-16T08:20:27.120Z"]}};
  function limpiarPrueba() { let tocados = 0;
    for (const suf in PRUEBA_26DIC) { const cl = 'simulador-segmentos' + suf, L = PRUEBA_26DIC[suf]; let G = null; try { G = JSON.parse(localStorage.getItem(cl) || 'null'); } catch (e) {} if (!G || typeof G !== 'object') continue; const toc = new Set();
      for (const k in G) { if (k.indexOf('seg-') !== 0 || k.indexOf('#') >= 0 || !Array.isArray(G[k])) continue; const F = L[k];
        for (const x of G[k]) { if (!x || x.noCuenta || !x.fecha) continue; const imposible = x.fecha < '2026-12-27' && x.p && (x.p > 215 || (x.p < 70 && x.w > 100));
          if ((F && F.indexOf(x.fecha) >= 0) || imposible) { x.noCuenta = true; x.prueba = true; toc.add(k); } } }
      for (const k of toc) { const H = G[k].filter(x => x && !x.noCuenta && (x.dif ?? 100) === 100); let b = null; for (const x of H) if (!b || x.t < b.t) b = x; G[k + '#mejor@100'] = b ? { t: b.t, w: b.w, p: b.p, fecha: b.fecha } : null; }
      if (toc.size) { try { localStorage.setItem(cl, JSON.stringify(G)); tocados += toc.size; } catch (e) {} } }
    if (tocados) S.limpiezaPrueba = (S.limpiezaPrueba || 0) + tocados; return tocados; }
  S.limpiarPrueba = limpiarPrueba;
  for (const ms of [1500, 20000, 60000, 180000, 600000]) setTimeout(() => { try { limpiarPrueba(); } catch (e) {} }, ms);
  window.SECTORES = S;
})();
