/* a-salvo-motor.js · 31-dic-2026 P216 (encargo de Carlos: «proteger, aligerar…», paso 1): la salida en curso se guarda sola cada 5 s en este ordenador (IndexedDB «simulador-a-salvo»), por trozos: sólo se escribe lo nuevo.
   Si Chrome se cierra, se cuelga o se recarga, al volver a abrir pregunta: guardar, seguir o descartar. La copia se borra cuando la salida ha quedado en el historial, o si se descarta.
   Rodar libre, rutas y carreras (window.GRAB) y sesiones por bloques (ENTRENAR.S). Cada usuario ve sólo las suyas. Lo de sin bici no se guarda, como siempre. Dos pestañas: cada una sujeta la suya (navigator.locks) y no se ofrece la que está viva.
   También: FTP_SIM(), un solo sitio para el FTP. A_SALVO_OFF = true antes de cargar lo quita. */
(function () {
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } }, clave = k => usuario() === 'carlos' ? k : k + '-' + usuario();
  const avisa = t => { try { if (window.avisoVuelta) avisoVuelta(t); else setTimeout(() => window.avisoVuelta && avisoVuelta(t), 4000); } catch (e) {} };
  /* ---- FTP: el que está puesto; si falta, el de la última salida; y si no hay ninguno, 180 diciéndolo ---- */
  let dichoF = '';
  window.FTP_SIM = () => { let v = 0, de = ''; try { v = +localStorage.getItem(clave('simulador-ftp')) || 0; } catch (e) {} if (v > 0) return v;
    try { const H = JSON.parse(localStorage.getItem(clave('simulador-historial')) || '[]'); for (let i = H.length - 1; i >= 0 && !v; i--) if (H[i] && H[i].ftp > 0) { v = H[i].ftp; de = 'el de tu última salida'; } } catch (e) {}
    if (!v) { v = 180; de = 'uno provisional'; } if (dichoF !== usuario()) { dichoF = usuario(); avisa('⚠ No encuentro tu FTP: uso ' + v + ' W (' + de + '). Ponlo en Ajustes'); } return v; };
  if (window.A_SALVO_OFF || !window.indexedDB) return;
  const CADA = 5000, MIN = 60, est = { t: 0, max: 0, n: 0, error: null };
  let bd = null; const abre = () => bd || (bd = new Promise((ok, mal) => { const r = indexedDB.open('simulador-a-salvo', 1); r.onupgradeneeded = () => { r.result.createObjectStore('s'); r.result.createObjectStore('b'); }; r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; mal(r.error); }; }));
  const tx = async (modo, f) => { const d = await abre(); return new Promise((ok, mal) => { const t = d.transaction(['s', 'b'], modo); let r; try { r = f(t.objectStore('s'), t.objectStore('b')); } catch (e) { mal(e); return; } t.oncomplete = () => ok(r && 'result' in r ? r.result : r); t.onerror = t.onabort = () => mal(t.error); }); };
  const tramo = id => IDBKeyRange.bound([id, 0], [id, 1e9]);
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}   /* que Chrome no lo tire si anda justo de disco */
  /* ---- la salida viva ---- */
  let V = null, suelta = null, ocupado = false, ultimoErg = null;
  const nuevoId = () => usuario() + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const sujeta = id => { if (!navigator.locks) return; const p = new Promise(ok => { suelta = ok; }); navigator.locks.request('a-salvo-' + id, () => p).catch(() => {}); }, soltar = () => { if (suelta) { suelta(); suelta = null; } };
  const S_ = () => { const e = window.ENTRENAR && ENTRENAR.S; return e && e.abierta && e.corriendo ? e : null; };
  function viva() { const e = S_(); if (e) return { tipo: 'erg', reg: e.reg, ini: e.ini }; const G = window.GRAB; return G && G.on && G.reg ? { tipo: 'libre', reg: G.reg, ini: G.ini } : null; }
  function datos(x) { const d = { tipo: x.tipo, modo: null, nombre: 'Rodar libre', clave: 'motor|libre', sesion: null, bloques: null, ruta: true, completa: false };
    try { if (x.tipo === 'erg') { const e = ENTRENAR.S; Object.assign(d, { nombre: 'KHB ' + (e.cod ? e.cod + ' · ' : '') + e.nombre, clave: 'zwo|' + (e.cod || e.nombre), sesion: (e.cod || '') + ' · ' + e.nombre, bloques: e.bloques, ruta: false }); }
      else { const G = window.GRAB, c = G.ruta; d.modo = window.MODO_SALIDA ? MODO_SALIDA() : null; if (c) { d.nombre = c.nombre; d.clave = 'motor|' + c.id; } if (window.SESION_ERG) { d.sesion = (SESION_ERG.cod || '') + ' · ' + SESION_ERG.nombre; d.bloques = SESION_ERG.bloques || null; } d.unida = !!G.unida; } } catch (e) {}
    try { d.bloques = d.bloques ? JSON.parse(JSON.stringify(d.bloques)) : null; } catch (e) { d.bloques = null; } return d; }
  async function paso(final) { if (ocupado) return; const x = viva(); if (!x || !x.ini) return; if (V && V.reg !== x.reg) { soltar(); V = null; }   /* otra salida */
    if (!V) { if (!x.reg.some(r => r.real)) return; V = { id: nuevoId(), u: usuario(), reg: x.reg, ini: +x.ini, hecho: 0, bl: 0, tipo: x.tipo }; sujeta(V.id); }
    const v = V, n = v.reg.length; if (n <= v.hecho && !final) return; const t0 = performance.now(), trozo = v.reg.slice(v.hecho, n), meta = Object.assign({ id: v.id, u: v.u, ini: v.ini, n, latido: Date.now() }, datos(x));
    ocupado = true; try { await tx('readwrite', (s, b) => { if (trozo.length) b.put(trozo, [v.id, v.bl]); s.put(meta, v.id); }); v.hecho = n; if (trozo.length) v.bl++; est.error = null; }
    catch (e) { est.error = String(e && e.message || e); if (!est.dicho) { est.dicho = true; avisa('⚠ No puedo ir guardando la salida (' + est.error + '). Al terminar, guárdala como siempre'); } }
    ocupado = false; est.t = performance.now() - t0; est.max = Math.max(est.max, est.t); est.n++; }
  async function borra(id) { await tx('readwrite', (s, b) => { s.delete(id); b.delete(tramo(id)); }); }
  /* al terminar: ok = false → no quedó guardada y la copia se queda */
  function cerrar(ok) { const v = V; V = null; if (!v) return; const f = async () => { for (let i = 0; i < 40 && ocupado; i++) await new Promise(r => setTimeout(r, 50)); try { if (ok !== false) await borra(v.id); } catch (e) {} soltar(); }; f(); if (ok === false) avisa('⚠ La salida no se ha podido guardar. Tienes una copia a salvo: al volver al inicio te la ofrezco'); }
  setInterval(() => { paso(); const v = V; if (v && v.tipo === 'erg' && !S_()) { const o = ultimoErg; ultimoErg = null; cerrar(o === false ? false : true); } }, CADA);
  addEventListener('pagehide', () => paso(true)); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') paso(true); });
  /* si cierras la pestaña con la grabación en marcha, el navegador pregunta */
  addEventListener('beforeunload', ev => { const x = viva(); if (!x || !x.reg.some(r => r.real) || x.reg.length < MIN) return; paso(true); ev.preventDefault(); ev.returnValue = ''; });
  addEventListener('load', () => { const g = window.guardarRegistroSim; if (g) window.guardarRegistroSim = (reg, extra) => { let r; try { r = g(reg, extra); } catch (e) { ultimoErg = false; throw e; } if (extra && /^zwo\|/.test(extra.clave || '')) ultimoErg = r; return r; }; });
  /* ---- recuperar ---- */
  async function pendientes() { const L = await tx('readonly', s => s.getAll()); if (!L.length) return []; let vivas = new Set(); if (navigator.locks && navigator.locks.query) { try { vivas = new Set((await navigator.locks.query()).held.map(x => x.name)); } catch (e) {} }
    return L.filter(m => m.u === usuario() && !vivas.has('a-salvo-' + m.id) && (navigator.locks || Date.now() - m.latido > 30000) && !(V && V.id === m.id)).sort((a, b) => a.ini - b.ini); }
  async function lee(id) { const B = await tx('readonly', (s, b) => b.getAll(tramo(id))); return [].concat(...B); }
  /* ¿ya estaba en el historial? (se cerró justo al guardar) */
  const yaEsta = (m, reg) => { try { const a = m.ini, b = reg[reg.length - 1].ts * 1000 + 180000; return JSON.parse(localStorage.getItem(clave('simulador-historial')) || '[]').some(h => h && h.clave === m.clave && +new Date(h.fecha) >= a && +new Date(h.fecha) <= b); } catch (e) { return false; } };
  let D = null, mirando = false; const mm = s => s < 60 ? s + ' s' : s < 3600 ? Math.round(s / 60) + ' min' : Math.floor(s / 3600) + ' h ' + String(Math.round(s % 3600 / 60)).padStart(2, '0') + ' min';
  function pinta() { let d = document.getElementById('dlgASalvo'); if (!D) { if (d) d.remove(); return; } if (!d) { d = document.createElement('div'); d.id = 'dlgASalvo'; document.body.appendChild(d); }
    d.style.cssText = 'position:fixed;inset:0;z-index:8500;background:#000b;display:flex;align-items:center;justify-content:center;font-family:Inter,system-ui,sans-serif';
    const kb = (t, v) => `<kbd style="font:800 13px Inter,sans-serif;padding:3px 8px;border-radius:5px;background:${v ? '#11160a' : '#2b3540'};color:${v ? '#c6f432' : 'inherit'};margin-left:8px">${t}</kbd>`, bot = (k, t, e) => `<button data-s="${k}" style="display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:16px 20px;border-radius:12px;font:800 20px 'Barlow Condensed',Inter,sans-serif;text-transform:uppercase;cursor:pointer;${e}">${t}</button>`, sec = 'background:transparent;color:#e9edf1;border:2px solid #39434e';
    const f = new Date(D.m.ini), hoy = f.toDateString() === new Date().toDateString(), cu = (hoy ? 'hoy' : f.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })) + ' a las ' + f.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }), nom = document.createElement('i'); nom.textContent = D.m.nombre;
    d.innerHTML = `<div style="background:#151a20;border:2px solid #232a33;border-radius:18px;padding:26px 30px;width:min(560px,92vw);color:#e9edf1;display:flex;flex-direction:column;gap:12px"><div style="font:700 12px Inter,sans-serif;letter-spacing:2px;color:#c6f432">A SALVO</div><div style="font:800 38px/1 'Barlow Condensed',Inter,sans-serif;text-transform:uppercase">Tienes una salida a medias</div>`
      + `<div style="color:#9aa6b2;font-size:15px;margin-bottom:6px">${nom.innerHTML} · ${cu}<br><b style="color:#e9edf1">${mm(D.seg)} · ${(D.km).toFixed(1).replace('.', ',')} km · ${D.w} W de media</b></div>`
      + bot('guardar', '💾 Guardarla' + kb('B', true), 'background:#c6f432;color:#11160a;border:0') + (D.sigue ? bot('seguir', '🚴 Seguir desde donde estaba' + kb('Z'), sec) : '') + bot('descartar', D.seguro ? '⚠ Pulsa otra vez: se borra para siempre' + kb('Y') : '🗑 Descartarla' + kb('Y'), D.seguro ? 'background:#7c2a23;color:#fff;border:0' : sec) + '</div>';
    d.onclick = ev => { const b = ev.target.closest('button[data-s]'); if (b) elige(b.dataset.s); }; }
  async function elige(q) { const d = D; if (!d || d.ya) return; if (q === 'descartar' && !d.seguro) { d.seguro = true; pinta(); return; } if (q === 'seguir' && !d.sigue) return; d.ya = true;
    if (q === 'descartar') { try { await borra(d.m.id); } catch (e) {} D = null; pinta(); avisa('🗑 Salida descartada'); return; }
    if (q === 'guardar') { let ok = false; try { const f = d.reg[d.reg.length - 1].ts * 1000; ok = window.guardarRegistroSim(d.reg.filter(r => !r.pausa), { nombre: d.m.nombre, clave: d.m.clave, sesion: d.m.sesion, bloques: d.m.bloques, ruta: d.m.ruta, completa: false, fecha: new Date(f).toISOString(), ini: new Date(d.m.ini) }); } catch (e) { avisa('⚠ No se pudo guardar: ' + e.message); }
      if (ok === false) { d.ya = false; return; } try { await borra(d.m.id); } catch (e) {} D = null; pinta(); return; }
    /* seguir: la grabación nueva continúa la vieja, con el mismo nombre de copia */ const u = d.reg.slice().reverse().find(r => r.lat != null); U = d; D = null; pinta(); if (!(window.continuarSalidaSim && u && continuarSalidaSim(u.lat, u.lon))) { U = null; D = d; d.ya = false; d.sigue = false; pinta(); avisa('No he podido llevarte a ese punto: guárdala'); } }
  let U = null;   /* la que hay que unir cuando empiece a grabar */
  function alEmpezar(G) { G.base = 0; G.unida = false; if (!U) return; const d = U; U = null; const f = d.reg[d.reg.length - 1]; G.reg = d.reg; G.ini = new Date(d.m.ini); G.base = f.dist || 0; G.unida = true; V = { id: d.m.id, u: d.m.u, reg: G.reg, ini: d.m.ini, hecho: d.reg.length, bl: d.bl, tipo: 'libre' }; sujeta(V.id); avisa('🚴 Sigues tu salida: llevas ' + mm(d.seg) + ' y ' + d.km.toFixed(1).replace('.', ',') + ' km'); }
  /* la pregunta sale en el menú (portada, paso 3) o en la lista de rutas: con el corredor ya elegido y los aparatos conectados */ const tapa = k => { try { return !!(window[k] && window[k].abierta && window[k].abierta()); } catch (e) { return false; } };
  const quieto = () => { const s = document.getElementById('salida'), p = window.portada; if (p && p.abierta && p.paso !== 3) return false; return !!s && s.style.display !== 'none' && !['SEMANA', 'TRAMOS_HOJA', 'DISENO', 'ENTRENAR', 'FICHA_VIEJA'].some(tapa) && !(window.GRAB && GRAB.on) && !(window.RESUMEN_MOTOR && RESUMEN_MOTOR.abierto) && !(window.PANTALLA_MOTOR && PANTALLA_MOTOR.abierta) && window.parent === window; };
  async function mira() { if (D && D.m.u !== usuario()) { D = null; pinta(); } if (U && quieto()) U = null; if (D || U || mirando || V || !window.guardarRegistroSim || !quieto()) return; mirando = true;
    try { for (const m of await pendientes()) { const reg = await lee(m.id), act = reg.filter(r => !r.pausa), real = act.filter(r => r.real).length; if (act.length < MIN || real <= act.length / 2 || yaEsta(m, reg)) { await borra(m.id); continue; }
        const bl = await tx('readonly', (s, b) => b.count(tramo(m.id))); D = { m, reg, bl, seg: act.length, km: ((reg[reg.length - 1].dist || 0) - (reg[0].dist || 0)) / 1000, w: Math.round(act.reduce((a, r) => a + (r.w || 0), 0) / act.length), sigue: m.tipo === 'libre' && !['carrera', 'grupeta', 'liebres', 'ver'].includes(m.modo) && !m.sesion && reg.some(r => r.lat != null) && !!window.continuarSalidaSim };
        pinta(); break; } } catch (e) { est.error = String(e && e.message || e); } mirando = false; }
  setInterval(mira, 2500);
  addEventListener('keydown', ev => { if (!D) return; const q = { b: 'guardar', enter: 'guardar', y: 'descartar', z: 'seguir' }[ev.key.toLowerCase()]; ev.preventDefault(); ev.stopImmediatePropagation(); if (q) elige(q); }, true);
  window.A_SALVO = { alEmpezar, cerrar, abierta: () => !!D, mando: a => { const q = { B: 'guardar', Y: 'descartar', Z: 'seguir' }[a]; if (q) elige(q); }, est, _paso: paso, _pend: pendientes, _lee: lee, _V: () => V };
})();
