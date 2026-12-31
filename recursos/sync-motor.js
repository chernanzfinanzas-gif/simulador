/* sync-motor.js · 11-dic (Carlos: «no están las actividades de estos días»).
   La sincronización de la ficha del simulador VIEJO (v157…v400), copiada tal cual: las mismas claves del navegador
   (simulador-historial, -importadas, -ftp, -peso, tramos, fantasmas…) se guardan también en el repositorio PRIVADO de la app
   (datos/simulador.json.gz) con la clave de GitHub que la app Menú Semanal tiene en este aparato. La clave de Intervals NO viaja.
   Listas (historial, importadas…): se juntan. Lo demás: gana el último cambio. Mismo fichero y mismo formato que el viejo,
   así lo que subió el viejo lo lee el nuevo y al revés.
   Añadido del nuevo: Exportar / Importar mis salidas (para pasar las de un aparato sin clave de GitHub, p. ej. localhost),
   que lleva también las fichas guardadas de cada salida (IndexedDB «simulador-fichas»). */
(function () {
  const SYNC_SIM = { ruta: 'datos/simulador.json.gz', sha: null, horas: {}, aplicando: false, tSubir: null, ocupado: false, estado: '', recargar: true };
  const SYNC_RE = /^simulador-(borrado-records|historial|ftp|peso|peso-amano|wprima|wprima-log|techo-pulso|importadas|segmentos|bots-tramos|tramos\|.+|fantasma-.+|liebres|liebres-serie|perfiles-marchas|carrera|dificultad|altura|mis-rutas)(-[a-z]+)?$/;   /* 13-dic: también las rutas diseñadas en el mapa (gana el último cambio) */
  const SYNC_LISTA = /^simulador-(historial|importadas|wprima-log)(-[a-z]+)?$/, SYNC_DICC = /^simulador-(segmentos|tramos\|)/;
  const log = t => { try { console.log('[sync] ' + t); } catch (e) {} };
  try { SYNC_SIM.horas = JSON.parse(localStorage.getItem('simulador-sync-horas') || '{}') || {}; } catch (e) {}
  (function () { const S = Storage.prototype, set = S.setItem, del = S.removeItem;
    const marca = (st, k, antes, ahora) => { if (st !== window.localStorage || SYNC_SIM.aplicando || !SYNC_RE.test(k) || k.startsWith('simulador-intervals') || antes === ahora) return;
      SYNC_SIM.horas[k] = antes == null && !SYNC_SIM.yaSincronizado ? 1 : Date.now();   // un valor por defecto al arrancar no pisa lo de otro aparato
      try { set.call(localStorage, 'simulador-sync-horas', JSON.stringify(SYNC_SIM.horas)); } catch (e) {} programarSubida(); };
    S.setItem = function (k, v) { const a = this === window.localStorage ? this.getItem(k) : null; set.call(this, k, v); marca(this, k, a, String(v)); };
    S.removeItem = function (k) { const a = this === window.localStorage ? this.getItem(k) : null; del.call(this, k); marca(this, k, a, null); }; })();
  function syncCfg() { try { const e = JSON.parse(localStorage.getItem('asistente-alimentacion-v1') || 'null'); const c = e && e.config && e.config.github; return c && c.usuario && c.repo && c.token && !c.pausada ? c : null; } catch (e) { return null; } }
  function syncEstado(t) { SYNC_SIM.estado = t; }
  function programarSubida() { clearTimeout(SYNC_SIM.tSubir); SYNC_SIM.tSubir = setTimeout(() => sincronizarSim(true), 12000); }
  async function gz(txt) { const s = new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip')); return new Uint8Array(await new Response(s).arrayBuffer()); }
  async function ungz(buf) { const s = new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(s).text(); }
  function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  function datosLocales() { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (SYNC_RE.test(k) && !k.startsWith('simulador-intervals')) o[k] = { v: localStorage.getItem(k), t: SYNC_SIM.horas[k] || 0 }; }
    for (const k in SYNC_SIM.horas) if (!(k in o)) o[k] = { v: null, t: SYNC_SIM.horas[k] }; return o; }
  const REC_RE = /^simulador-(tramos\||bots-tramos|fantasma-)/;
  function marcaBorradoDe(k, get) { let u = 'carlos'; for (const x of ['susana']) if (k.endsWith('-' + x)) u = x; return get('simulador-borrado-records' + (u === 'carlos' ? '' : '-' + u)); }
  function purgarRecord(k, v, marca) { if (!marca || v == null || !REC_RE.test(k)) return v; let o; try { o = JSON.parse(v); } catch (e) { return v; }
    if (/^simulador-fantasma-/.test(k)) return o && o.ts && o.ts >= marca ? v : null;
    if (/^simulador-bots-tramos/.test(k)) { const dia = marca.slice(0, 10); for (const c in o) { const M = o[c]; if (M && typeof M === 'object') for (const d in M) if (!Array.isArray(M[d]) || !M[d][1] || M[d][1] < dia) delete M[d]; if (!Object.keys(M || {}).length) delete o[c]; } return JSON.stringify(o); }
    for (const id in o) { const x = o[id]; if (Array.isArray(x)) { o[id] = x.filter(e => e && e.fecha && e.fecha >= marca); if (!o[id].length) delete o[id]; } else if (x && typeof x === 'object' && x.fecha && x.fecha < marca) delete o[id]; }
    return JSON.stringify(o); }
  /* 29-dic P181 (Carlos: «que se borren esos tres apuntes y la reserva vuelva a 34,2 kJ»): los tres subieron 34,2 → 38,7 kJ el 29-dic a las 14:59, 15:01 y 15:04, con vatios de prueba.
     Se quitan aquí y en la copia de la nube: borrándolos sólo aquí, la sincronización (que une las dos listas) los devolvería */
  const RES_MAL = ['2026-12-29T13:59:07.650Z', '2026-12-29T14:01:53.896Z', '2026-12-29T14:04:41.229Z',
    /* P186 (Carlos, con el listado delante: «borra todos»): ocho del 10 y 11-dic, de pruebas, sin salida guardada a esas horas */ '2026-12-10T20:06:31.854Z', '2026-12-11T08:16:02.317Z', '2026-12-11T08:16:44.118Z', '2026-12-11T08:33:22.239Z', '2026-12-11T08:33:43.884Z', '2026-12-11T08:34:05.461Z', '2026-12-11T08:34:27.194Z', '2026-12-11T08:34:48.791Z'], RES_VAL = ['35665', '37165', '38668'];
  /* 29-dic P185 (Carlos: «creo que la reserva es mayor de 17,7 pero déjala ahí, ya la subiré en próximos entrenamientos»): de 34,2 pasa a 17,7 kJ, aquí y en la nube, y queda apuntado. Desde ahí vuelve a aprender sola con la bici de verdad */
  const RES_AJ = { fecha: '2026-12-29T18:26:00.000Z', de: 34163, a: 17700, motivo: 'ajustada a mano a 17,7 kJ: la irás subiendo en tus entrenamientos' }, RES_SENAL = '2026-12-02T08:35:37.718Z';
  function limpiaReserva(k, v) { if (v == null) return v; if (k === 'simulador-wprima') return String(v) === '34163' || RES_VAL.includes(String(v)) ? '17700' : v;
    if (k === 'simulador-wprima-log' && v.includes(RES_SENAL) && !v.includes(RES_AJ.fecha)) { try { const L = JSON.parse(v); if (Array.isArray(L)) { L.push(RES_AJ); L.sort((p, q) => p.fecha < q.fecha ? -1 : 1); v = JSON.stringify(L); } } catch (e) {} }
    if (k === 'simulador-wprima-log' && RES_MAL.some(f => v.includes(f))) { try { return JSON.stringify(JSON.parse(v).filter(e => !(e && RES_MAL.includes(e.fecha)))); } catch (e) {} } return v; }
  function limpiaReservaAqui() { for (const k of ['simulador-wprima', 'simulador-wprima-log']) try { const v = localStorage.getItem(k), n = limpiaReserva(k, v); if (n !== v) localStorage.setItem(k, n); } catch (e) {} }
  limpiaReservaAqui();
  function idDe(x) { return x && typeof x === 'object' ? (x.id || x.fecha || JSON.stringify(x)) : JSON.stringify(x); }
  function unirListas(a, b, bGana) { const m = new Map(); for (const x of a) m.set(idDe(x), x); for (const x of b) { const k = idDe(x); if (!m.has(k) || bGana) m.set(k, x); }
    const r = [...m.values()]; if (r.every(x => x && x.fecha)) r.sort((p, q) => p.fecha < q.fecha ? -1 : p.fecha > q.fecha ? 1 : 0); return r; }
  function fusionarClave(k, L, R) { if (!L) return R; if (!R) return L; if (L.v === R.v) return L.t >= R.t ? L : R;
    const rGana = R.t >= L.t, t = Math.max(L.t, R.t);
    if ((SYNC_LISTA.test(k) || SYNC_DICC.test(k)) && L.v != null && R.v != null) { try { const a = JSON.parse(L.v), b = JSON.parse(R.v);
      if (Array.isArray(a) && Array.isArray(b)) { const u = unirListas(a, b, rGana);   /* 31-dic P216: sin tope de 300 */ return { v: JSON.stringify(u), t }; }
      if (a && b && typeof a === 'object' && typeof b === 'object') { const o = Object.assign({}, a); for (const id in b) o[id] = Array.isArray(o[id]) && Array.isArray(b[id]) ? unirListas(o[id], b[id], rGana) : (o[id] === undefined || rGana ? b[id] : o[id]); return { v: JSON.stringify(o), t }; }
    } catch (e) {} }
    return rGana ? R : L; }
  async function apiSim(c, metodo, url, cuerpo, acepta) { return fetch('https://api.github.com/repos/' + encodeURIComponent(c.usuario) + '/' + encodeURIComponent(c.repo) + '/contents/' + url, {
    method: metodo, cache: 'no-store', headers: { 'Authorization': 'Bearer ' + c.token, 'Accept': acepta || 'application/vnd.github+json', 'Content-Type': 'application/json' }, body: cuerpo ? JSON.stringify(cuerpo) : undefined }); }
  async function bajarSim(c) { const rama = encodeURIComponent(c.rama || 'main'), dir = SYNC_SIM.ruta.split('/').slice(0, -1).join('/'), nom = SYNC_SIM.ruta.split('/').pop();
    const r = await apiSim(c, 'GET', dir + '?ref=' + rama); if (r.status === 404) return { sha: null, claves: {} };
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const f = (await r.json()).find(x => x.name === nom); if (!f) return { sha: null, claves: {} };
    const r2 = await apiSim(c, 'GET', SYNC_SIM.ruta + '?ref=' + rama, null, 'application/vnd.github.raw'); if (!r2.ok) throw new Error('GitHub ' + r2.status);
    const j = JSON.parse(await ungz(await r2.arrayBuffer())); return { sha: f.sha, claves: (j && j.claves) || {} }; }
  const rodandoAhora = () => { try { return !!((window.CIRC && CIRC.activo) || (window.GRAB && GRAB.on) || (window.ENTRENAR && ENTRENAR.abierta && ENTRENAR.abierta())); } catch (e) { return false; } };
  async function sincronizarSim(soloSiCambios) { const c = syncCfg(); if (!c) { syncEstado('sin sincronizar: en este aparato falta la clave de GitHub de la app'); return false; }
    if (!window.CompressionStream) { syncEstado('este navegador no puede comprimir: sin sincronizar'); return false; }
    if (SYNC_SIM.ocupado) { programarSubida(); return false; } SYNC_SIM.ocupado = true;
    try { for (let intento = 0; intento < 3; intento++) {
        syncEstado('sincronizando…'); const R = await bajarSim(c), L = datosLocales(), J = {}; let cambiaLocal = false, cambiaRemoto = !R.sha;
        const marcaDe = k => { const a = (L[k] || {}).v, b = (R.claves[k] || {}).v; return a && b ? (a > b ? a : b) : (a || b || null); };
        for (const k of new Set([...Object.keys(L), ...Object.keys(R.claves)])) { const x = Object.assign({}, fusionarClave(k, L[k], R.claves[k])); { const m = marcaBorradoDe(k, marcaDe); if (m) x.v = purgarRecord(k, x.v, m); } x.v = limpiaReserva(k, x.v); J[k] = x;
          if (!L[k] || L[k].v !== x.v) cambiaLocal = true; if (!R.claves[k] || R.claves[k].v !== x.v || R.claves[k].t !== x.t) cambiaRemoto = true; }
        if (cambiaLocal) { SYNC_SIM.aplicando = true; try { for (const k in J) { if (J[k].v == null) localStorage.removeItem(k); else if (localStorage.getItem(k) !== J[k].v) localStorage.setItem(k, J[k].v); SYNC_SIM.horas[k] = J[k].t; }
          localStorage.setItem('simulador-sync-horas', JSON.stringify(SYNC_SIM.horas)); } finally { SYNC_SIM.aplicando = false; } }
        if (cambiaRemoto) { const u8 = await gz(JSON.stringify({ v: 1, guardado: new Date().toISOString(), claves: J }));
          const r = await apiSim(c, 'PUT', SYNC_SIM.ruta, { message: 'simulador: ficha sincronizada', content: b64(u8), branch: c.rama || 'main', sha: R.sha || undefined });
          if (r.status === 409 || r.status === 422) continue; if (!r.ok) throw new Error('GitHub ' + r.status); }
        SYNC_SIM.yaSincronizado = true; SYNC_SIM.ultima = new Date(); syncEstado('sincronizado a las ' + SYNC_SIM.ultima.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
        if (cambiaLocal && SYNC_SIM.recargar && !soloSiCambios && !rodandoAhora()) { try { if (!sessionStorage.getItem('simRecargado')) { sessionStorage.setItem('simRecargado', '1'); log('datos traídos de otro aparato: recargo para verlos'); setTimeout(() => location.reload(), 400); } } catch (e) {} }
        else if (cambiaLocal) log('datos de otro aparato juntados con los de aquí');
        return true; }
      throw new Error('el repositorio cambió mientras subía');
    } catch (e) { syncEstado('no se ha podido sincronizar: ' + e.message); log(e.message); programarSubida(); return false; }
    finally { SYNC_SIM.ocupado = false; } }
  window.addEventListener('load', () => setTimeout(() => { sincronizarSim(false); }, 1500));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') sincronizarSim(true); });

  /* ---------- Exportar / Importar (nuevo, 11-dic) ---------- */
  function abrirFichas() { return new Promise((ok, mal) => { const r = indexedDB.open('simulador-fichas', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); }); }
  async function todasLasFichas() { const db = await abrirFichas(); return new Promise((ok, mal) => { const t = db.transaction('f', 'readonly'), st = t.objectStore('f'), out = {}; const rq = st.openCursor();
    rq.onsuccess = () => { const c = rq.result; if (c) { out[c.key] = c.value; c.continue(); } else ok(out); }; rq.onerror = () => mal(rq.error); }); }
  async function ponerFichaSiFalta(k, v) { const db = await abrirFichas(); return new Promise((ok, mal) => { const t = db.transaction('f', 'readwrite'), st = t.objectStore('f'), g = st.get(k);
    g.onsuccess = () => { if (g.result) { ok(false); return; } st.put(v, k); t.oncomplete = () => ok(true); }; t.onerror = () => mal(t.error); }); }
  async function exportar() { const L = datosLocales(), claves = {}; for (const k in L) if (L[k].v != null) claves[k] = L[k];
    let fichas = {}; try { fichas = await todasLasFichas(); } catch (e) {}
    const H = (() => { try { return JSON.parse(localStorage.getItem('simulador-historial') || '[]'); } catch (e) { return []; } })();
    const txt = JSON.stringify({ v: 1, tipo: 'salidas-simulador', exportado: new Date().toISOString(), origen: location.origin, claves, fichas });
    const a = document.createElement('a'), d = new Date(), dd = n => String(n).padStart(2, '0');
    a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
    a.download = 'simulador-salidas ' + d.getFullYear() + dd(d.getMonth() + 1) + dd(d.getDate()) + ' ' + dd(d.getHours()) + dd(d.getMinutes()) + '.json';
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    return { salidas: H.length, fichas: Object.keys(fichas).length }; }
  async function importarTexto(txt) { const J = JSON.parse(txt); if (!J || J.tipo !== 'salidas-simulador' || !J.claves) throw new Error('no es un fichero de salidas del simulador');
    const antes = (() => { try { return JSON.parse(localStorage.getItem('simulador-historial') || '[]').length; } catch (e) { return 0; } })();
    const L = datosLocales(); for (const k in J.claves) { if (!SYNC_RE.test(k) || k.startsWith('simulador-intervals')) continue;
      const x = Object.assign({}, fusionarClave(k, L[k], J.claves[k])); if (x.v == null) continue; x.v = limpiaReserva(k, x.v);
      if (localStorage.getItem(k) !== x.v) localStorage.setItem(k, x.v); }
    let nf = 0; for (const k in (J.fichas || {})) { try { if (await ponerFichaSiFalta(k, J.fichas[k])) nf++; } catch (e) {} }
    const despues = (() => { try { return JSON.parse(localStorage.getItem('simulador-historial') || '[]').length; } catch (e) { return 0; } })();
    sincronizarSim(true); return { nuevas: Math.max(0, despues - antes), fichas: nf }; }
  function importar() { return new Promise((ok, mal) => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.style.display = 'none';
    i.onchange = async () => { const f = i.files && i.files[0]; i.remove(); if (!f) { ok(null); return; } try { ok(await importarTexto(await f.text())); } catch (e) { mal(e); } };
    document.body.appendChild(i); i.click(); }); }
  window.SYNC_MOTOR = { sincronizar: sincronizarSim, estado: () => SYNC_SIM.estado || (syncCfg() ? 'pendiente' : 'sin clave de GitHub en este aparato'), hayClave: () => !!syncCfg(), exportar, importar, importarTexto, _S: SYNC_SIM };
})();
