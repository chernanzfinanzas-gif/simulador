/* diseno-motor.js · DR1 · 13-dic-2026 (Carlos: «quiero diseñar rutas sobre el mapa y que se guarden en el catálogo»).
   Como el «Diseñar en el mapa» del viejo: poner puntos, quitar el último, al revés, volver a la salida, empezar de nuevo; y además GUARDAR EN EL CATÁLOGO.
   - Mapa del IGN (las mismas teselas que el mapa de rodar) con la red de carreteras del simulador encima.
   - Cada punto se pega a la carretera más cercana y el camino desde el anterior lo calcula el simulador (REDSIM.tramoRed, el mismo que monta el catálogo).
   - Una ruta guardada es una ruta más del catálogo (zona «Mis rutas»): lleva sus puntos de paso (wp), se rueda igual y cronometra sus tramos.
     Se guarda en el navegador (simulador-mis-rutas) y viaja al repositorio privado con la sincronización de la ficha (sync-motor.js).
   Ratón: clic pone punto, arrastrar mueve, rueda acerca. Teclado/mando: flechas mueven, B pone punto en la cruz, Y quita el último, A botones, +/− acercan, Z vuelve. */
window.DISENO = (function () {
  const $ = id => document.getElementById(id), AC = '#c6f432', CLAVE = 'simulador-mis-rutas';
  const esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const E = { abierta: false, cx: 0, cy: 0, mpp: 20, pts: [], segs: [], cruz: false, panel: false, foco: 0, guardada: null, nombre: '', drag: null, editando: null };
  const misRutas = () => { try { return JSON.parse(localStorage.getItem(CLAVE) || '[]') || []; } catch (e) { return []; } };
  const guardarMias = L => { try { localStorage.setItem(CLAVE, JSON.stringify(L)); } catch (e) {} try { window.mezclarMisRutas && mezclarMisRutas(); } catch (e) {} };
  const aviso = t => { try { (window.avisoVuelta || window.GRUPO_AVISO || console.log)(t); } catch (e) {} const A = $('dzAviso'); if (A) { A.textContent = t; A.style.opacity = 1; clearTimeout(E.tav); E.tav = setTimeout(() => { A.style.opacity = 0; }, 3500); } };
  const RS = () => window.REDSIM;
  /* ---------- pantalla ---------- */
  const RE = document.createElement('div'); RE.id = 'disenoM'; RE.hidden = true; document.body.appendChild(RE);
  const st = document.createElement('style'); st.textContent = `#disenoM{position:fixed;inset:0;z-index:72;background:#0d1014;color:#e9edf1;font-family:Inter,system-ui,sans-serif}
#disenoM canvas#dzMapa{position:absolute;left:0;top:0;cursor:crosshair}
#disenoM .pan{position:absolute;right:0;top:0;bottom:0;width:380px;background:#11161cf2;border-left:1px solid #222a33;padding:20px 22px;display:flex;flex-direction:column;gap:12px;overflow:auto}
#disenoM .bc{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
#disenoM kbd{font:800 11px Inter,sans-serif;padding:2px 6px;border-radius:5px;background:#2b3540;color:inherit;margin-left:6px}
#disenoM button.dz{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-radius:10px;border:1px solid #2a323c;background:#161b21;color:#e9edf1;font:700 14px Inter,sans-serif;cursor:pointer;text-align:left}
#disenoM button.dz:hover{border-color:#58a6ff}#disenoM button.dz.f{outline:2px solid ${AC}}#disenoM button.dz.pri{background:${AC};color:#0d1014;border-color:${AC}}
#disenoM .cifras{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}#disenoM .cifras div{background:#161b21;border-radius:10px;padding:8px 10px}
#disenoM .cifras small{display:block;font-size:11px;color:#8b96a1;font-weight:700;letter-spacing:.06em}#disenoM .cifras b{font-family:'Barlow Condensed',sans-serif;font-size:26px}
#disenoM input{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:10px;border:1px solid #2a323c;background:#0d1014;color:#fff;font:600 15px Inter,sans-serif}
#disenoM #dzAviso{position:absolute;left:24px;bottom:24px;max-width:600px;background:#161b21ee;border:1px solid #2a323c;border-radius:10px;padding:10px 14px;font-size:14px;opacity:0;transition:opacity .3s;pointer-events:none}`; document.head.appendChild(st);
  RE.innerHTML = `<canvas id="dzMapa"></canvas><div id="dzAviso"></div><div class="pan" id="dzPan"></div>`;
  const CV = RE.querySelector('#dzMapa'), g = CV.getContext('2d');
  /* ---------- coordenadas ---------- */
  const anchoMapa = () => Math.max(200, innerWidth - 380);
  const aPant = (x, y) => [anchoMapa() / 2 + (x - E.cx) / E.mpp, innerHeight / 2 - (y - E.cy) / E.mpp];
  const aMundo = (sx, sy) => [E.cx + (sx - anchoMapa() / 2) * E.mpp, E.cy - (sy - innerHeight / 2) * E.mpp];
  /* ---------- teselas del IGN (como el mapa de rodar) ---------- */
  const TES = new Map();
  function teselas() { try { const Me = C5.meta(), o = Me.origen, lonDe = x => o[1] + x / Me.kx, latDe = y => o[0] + y / Me.ky, xDe = lon => (lon - o[1]) * Me.kx, yDe = lat => (lat - o[0]) * Me.ky;
      const lat0 = latDe(E.cy), z = Math.max(7, Math.min(16, Math.round(Math.log2(156543 * Math.cos(lat0 * Math.PI / 180) / E.mpp)))), n = 2 ** z;
      const [ax, ay] = aMundo(0, 0), [bx, by] = aMundo(anchoMapa(), innerHeight); const tx = lon => Math.floor((lon + 180) / 360 * n), ty = lat => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n); };
      const lonT = i => i / n * 360 - 180, latT = j => Math.atan(Math.sinh(Math.PI * (1 - 2 * j / n))) * 180 / Math.PI;
      const i0 = tx(lonDe(ax)), i1 = tx(lonDe(bx)), j0 = ty(latDe(ay)), j1 = ty(latDe(by)); if ((i1 - i0 + 1) * (j1 - j0 + 1) > 120) return;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = z + '/' + i + '/' + j; let im = TES.get(k);
        if (!im) { im = new Image(); im.crossOrigin = 'anonymous'; im.src = 'https://www.ign.es/wmts/mapa-raster?request=GetTile&service=WMTS&version=1.0.0&layer=MTN&style=default&tilematrixset=GoogleMapsCompatible&format=image/jpeg&tilematrix=' + z + '&tilerow=' + j + '&tilecol=' + i; im.onload = () => pintarMapa(); TES.set(k, im); if (TES.size > 600) TES.delete(TES.keys().next().value); }
        if (im.complete && im.naturalWidth) { const [x0, y0] = aPant(xDe(lonT(i)), yDe(latT(j))), [x1, y1] = aPant(xDe(lonT(i + 1)), yDe(latT(j + 1))); g.drawImage(im, x0, y0, x1 - x0 + 0.5, y1 - y0 + 0.5); } } } catch (e) {} }
  /* ---------- la red de carreteras del simulador ---------- */
  let CAJAS = null;
  function red() { const R = RS(); if (!R) return; const G = R.grafo(); if (!CAJAS) { CAJAS = G.A.map((a, i) => { if (!G.enRed(i)) return null; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of a.p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; }); }
    const [ax, ay] = aMundo(0, 0), [bx, by] = aMundo(anchoMapa(), innerHeight); if (E.mpp > 60) return;
    g.strokeStyle = E.mpp < 8 ? 'rgba(230,70,60,.55)' : 'rgba(230,70,60,.45)'; g.lineWidth = E.mpp < 8 ? 2.2 : 1.4; g.beginPath();
    G.A.forEach((a, i) => { const c = CAJAS[i]; if (!c || c[2] < ax || c[0] > bx || c[3] < by || c[1] > ay) return; const P = a.p, paso = E.mpp > 25 ? 3 : 1; let [sx, sy] = aPant(P[0][0], P[0][1]); g.moveTo(sx, sy); for (let k = paso; k < P.length; k += paso) { [sx, sy] = aPant(P[k][0], P[k][1]); g.lineTo(sx, sy); } const u = P[P.length - 1]; [sx, sy] = aPant(u[0], u[1]); g.lineTo(sx, sy); });
    g.stroke(); }
  /* ---------- la ruta ---------- */
  const camino = () => { let P = []; for (const s of E.segs) if (s) P = P.length ? P.concat(s.slice(1)) : s.slice(); if (!P.length && E.pts.length) P = [E.pts[0].p]; return P; };
  function cifras(P) { let L = 0, up = 0; for (let k = 1; k < P.length; k++) { L += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]); const d = (P[k][2] || 0) - (P[k - 1][2] || 0); if (d > 0) up += d; } return { L, up }; }
  function pintarMapa() { if (!E.abierta) return; const W = anchoMapa(), H = innerHeight, dpr = Math.min(2, devicePixelRatio || 1); if (CV.width !== W * dpr || CV.height !== H * dpr) { CV.width = W * dpr; CV.height = H * dpr; CV.style.width = W + 'px'; CV.style.height = H + 'px'; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#e8e4d8'; g.fillRect(0, 0, W, H); teselas(); red();
    const P = camino(); if (P.length > 1) { g.lineJoin = 'round'; g.lineCap = 'round'; for (const [w, c] of [[8, 'rgba(13,16,20,.75)'], [4.5, '#ff7a1a']]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); P.forEach((q, k) => { const [sx, sy] = aPant(q[0], q[1]); k ? g.lineTo(sx, sy) : g.moveTo(sx, sy); }); g.stroke(); } }
    E.pts.forEach((p, k) => { const [sx, sy] = aPant(p.p[0], p.p[1]); g.fillStyle = k === 0 ? '#2ecc71' : k === E.pts.length - 1 ? '#e74c3c' : '#fff'; g.strokeStyle = '#0d1014'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, k === 0 || k === E.pts.length - 1 ? 8 : 5.5, 0, 7); g.fill(); g.stroke();
      if (k === 0) { g.fillStyle = '#0d1014'; g.font = '800 11px Inter'; g.textAlign = 'center'; g.fillText('S', sx, sy + 4); } });
    if (E.cruz) { const cx = W / 2, cy = H / 2; g.strokeStyle = '#0d1014'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 14, cy); g.lineTo(cx + 14, cy); g.moveTo(cx, cy - 14); g.lineTo(cx, cy + 14); g.stroke(); g.strokeStyle = AC; g.lineWidth = 1.5; g.stroke(); }
    /* escala */ const m = [100, 200, 500, 1000, 2000, 5000, 10000].find(v => v / E.mpp > 70) || 10000; g.fillStyle = '#0d1014cc'; g.fillRect(16, H - 40, m / E.mpp + 70, 26); g.fillStyle = '#fff'; g.fillRect(24, H - 30, m / E.mpp, 4); g.font = '600 12px Inter'; g.textAlign = 'left'; g.fillText(m >= 1000 ? m / 1000 + ' km' : m + ' m', 30 + m / E.mpp, H - 22); }
  function perfil(cv, P) { const W = cv.width = 336 * 2, H = cv.height = 90 * 2, c = cv.getContext('2d'); c.clearRect(0, 0, W, H); if (P.length < 2) return; const D = [0]; for (let k = 1; k < P.length; k++) D.push(D[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
    const z = P.map(q => q[2] || 0), z0 = Math.min(...z), z1 = Math.max(...z, z0 + 30), L = D[D.length - 1] || 1, X = d => d / L * W, Y = v => H - 8 - (v - z0) / (z1 - z0) * (H - 24);
    c.beginPath(); c.moveTo(0, H); P.forEach((q, k) => c.lineTo(X(D[k]), Y(z[k]))); c.lineTo(W, H); c.closePath(); c.fillStyle = 'rgba(255,122,26,.25)'; c.fill(); c.beginPath(); P.forEach((q, k) => k ? c.lineTo(X(D[k]), Y(z[k])) : c.moveTo(X(D[k]), Y(z[k]))); c.strokeStyle = '#ff7a1a'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#9aa6b2'; c.font = '600 20px Inter'; c.fillText(Math.round(z1) + ' m', 6, 22); c.fillText(Math.round(z0) + ' m', 6, H - 12); }
  const BOT = () => [['deshacer', '↶ Quitar el último', 'Y'], ['reves', '⇄ Al revés', ''], ['cerrar', '⟲ Volver a la salida', ''], ['nueva', '✕ Empezar de nuevo', ''], ['acercar', '＋ Acercar', '+'], ['alejar', '－ Alejar', '−'], ['guardar', E.editando ? '💾 Guardar los cambios' : '💾 Guardar en el catálogo', ''], ...(E.guardada ? [['rodar', '▶ Rodarla', '']] : []), ['volver', '‹ Volver', 'Z']];
  function pintarPanel() { const P = camino(), { L, up } = cifras(P), M = misRutas(), B = BOT();
    $('dzPan').innerHTML = `<div class="bc" style="font-size:34px;font-weight:800;text-transform:uppercase;line-height:1">Diseñar una ruta</div>
      <div style="color:#9aa6b2;font-size:13px;line-height:1.45">Clic (o B con el mando, en la cruz) pone un punto: va por carretera desde el anterior. Arrastra o usa las flechas para moverte; rueda o + / − para acercar. A: los botones.</div>
      <div class="cifras"><div><small>KM</small><b>${(L / 1000).toFixed(1).replace('.', ',')}</b></div><div><small>DESNIVEL +</small><b>${Math.round(up)} m</b></div><div><small>PUNTOS</small><b>${E.pts.length}</b></div></div>
      <canvas id="dzPerfil" style="width:336px;height:90px;background:#0d1014;border-radius:10px"></canvas>
      <input id="dzNombre" placeholder="Nombre de la ruta" value="${esc(E.nombre)}">
      ${B.map(([k, t, kb], i) => `<button class="dz ${k === 'guardar' ? 'pri' : ''} ${E.panel && E.foco === i ? 'f' : ''}" data-dz="${k}"><span>${t}</span>${kb ? '<kbd>' + kb + '</kbd>' : ''}</button>`).join('')}
      ${E.guardada ? `<div style="color:${AC};font-size:13px">✔ Guardada en «Mis rutas». Sale en Elige tu salida.</div>` : ''}
      ${M.length ? `<div style="margin-top:6px;font-size:12px;letter-spacing:.1em;color:#8b96a1;font-weight:700">MIS RUTAS (${M.length})</div>` + M.map(r => `<div style="display:flex;align-items:center;gap:8px;font-size:13px"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(r.nombre)} · ${String(r.km).replace('.', ',')} km</span><a data-abrir="${esc(r.id)}" style="color:#58a6ff;cursor:pointer">abrir</a><a data-borrar="${esc(r.id)}" style="color:#ff7b72;cursor:pointer">borrar</a></div>`).join('') : ''}`;
    perfil($('dzPerfil'), P); }
  function pintar() { pintarMapa(); pintarPanel(); }
  /* ---------- poner y quitar puntos ---------- */
  function poner(x, y) { const R = RS(); if (!R) { aviso('El mapa del simulador aún no está cargado'); return; } const s = R.pegar(x, y); if (!s) return; const G = R.grafo(), p = G.A[s.i].p[s.k];
    if (Math.hypot(p[0] - x, p[1] - y) > 400) { aviso('Ahí no hay ninguna carretera del simulador cerca (a más de 400 m)'); return; }
    const nuevo = { s, p: [p[0], p[1], p[2] || 0] }; if (E.pts.length) { const t = R.tramoRed(E.pts[E.pts.length - 1].s, s); if (!t) { aviso('No encuentro un camino por carretera hasta ahí'); return; } E.segs.push(t); }
    E.pts.push(nuevo); E.guardada = null; pintar(); }
  function deshacer() { if (!E.pts.length) return; E.pts.pop(); if (E.segs.length >= E.pts.length && E.segs.length) E.segs.pop(); E.guardada = null; pintar(); }
  function recalcular() { const R = RS(); E.segs = []; for (let i = 1; i < E.pts.length; i++) { const t = R.tramoRed(E.pts[i - 1].s, E.pts[i].s); E.segs.push(t || [E.pts[i - 1].p, E.pts[i].p]); } }
  function accion(k) {
    if (k === 'deshacer') return deshacer();
    if (k === 'reves') { E.pts.reverse(); recalcular(); E.guardada = null; return pintar(); }
    if (k === 'cerrar') { if (E.pts.length < 2) return aviso('Pon al menos dos puntos'); const a = E.pts[0]; poner(a.p[0], a.p[1]); return; }
    if (k === 'nueva') { E.pts = []; E.segs = []; E.guardada = null; E.editando = null; E.nombre = ''; return pintar(); }
    if (k === 'acercar' || k === 'alejar') { E.mpp = Math.max(1.5, Math.min(250, E.mpp * (k === 'acercar' ? 0.6 : 1.6))); return pintar(); }
    if (k === 'guardar') return guardar();
    if (k === 'rodar') return rodar();
    if (k === 'volver') return cerrar(); }
  function guardar() { const P = camino(); if (E.pts.length < 2 || P.length < 10) return aviso('Pon al menos dos puntos para tener una ruta'); const { L, up } = cifras(P); if (L < 1000) return aviso('La ruta tiene menos de 1 km');
    const inp = $('dzNombre'); E.nombre = (inp && inp.value.trim()) || E.nombre; const f = new Date(), nombre = E.nombre || ('Mi ruta ' + f.getDate() + '-' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][f.getMonth()]);
    const ref = (window.RECURSOS_SIM && RECURSOS_SIM.catalogo && RECURSOS_SIM.catalogo.ref) || { w: 124, kg: 109 }, t0 = Math.round(L / 7.2), t1 = Math.round(up * 9.81 * ref.kg / ref.w), min = (t0 + t1) / 60, km = Math.round(L / 100) / 10, porKm = up / Math.max(1, km);
    const cerrada = Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 150;
    const r = { id: E.editando || ('mia-' + Date.now().toString(36)), zona: 'Mis rutas', sale: '', nombre, mia: true, lineal: !cerrada, dur: Math.max(30, Math.round(min / 30) * 30), ter: porKm < 8 ? 'llano' : porKm < 18 ? 'media' : 'alta', min: Math.round(min), t: [t0, t1], km, up: Math.round(up), np: 0, puertos: [], wp: E.pts.map(p => [Math.round(p.p[0] * 10) / 10, Math.round(p.p[1] * 10) / 10]), creada: E.editando ? undefined : f.toISOString(), cambiada: f.toISOString() };
    const M = misRutas(), i = M.findIndex(x => x.id === r.id); if (i >= 0) { r.creada = M[i].creada; M[i] = r; } else M.push(r); guardarMias(M); E.guardada = r.id; E.editando = r.id; E.nombre = nombre;
    aviso('✔ «' + nombre + '» guardada en el catálogo (Mis rutas)'); pintar(); }
  function rodar() { const id = E.guardada; if (!id) return; cerrar(); try { if (window.PTD) { PTD.zona = 'Mis rutas'; PTD.sel = 'k:' + id; } const S = $('salida'); if (S) S.style.display = 'block'; window.pintarPortada && pintarPortada(); } catch (e) {} aviso('Pulsa B (o ▶ IDA) para salir'); }
  function abrirRuta(id) { const r = misRutas().find(x => x.id === id), R = RS(); if (!r || !R) return; E.pts = r.wp.map(([x, y]) => { const s = R.pegar(x, y), p = R.grafo().A[s.i].p[s.k]; return { s, p: [p[0], p[1], p[2] || 0] }; }); recalcular(); E.editando = r.id; E.guardada = r.id; E.nombre = r.nombre;
    const P = camino(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of P) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } E.cx = (x0 + x1) / 2; E.cy = (y0 + y1) / 2; E.mpp = Math.max(3, Math.max((x1 - x0) / (anchoMapa() - 80), (y1 - y0) / (innerHeight - 80))); pintar(); }
  function borrarRuta(id) { const M = misRutas(), r = M.find(x => x.id === id); if (!r) return; if (!confirm('¿Borrar «' + r.nombre + '» de Mis rutas?')) return; guardarMias(M.filter(x => x.id !== id)); if (E.editando === id) { E.editando = null; E.guardada = null; } pintar(); }
  /* ---------- ratón ---------- */
  CV.addEventListener('mousedown', e => { E.drag = { x: e.clientX, y: e.clientY, cx: E.cx, cy: E.cy, movido: false }; E.cruz = false; });
  addEventListener('mousemove', e => { if (!E.drag || !E.abierta) return; const dx = e.clientX - E.drag.x, dy = e.clientY - E.drag.y; if (Math.abs(dx) + Math.abs(dy) > 4) E.drag.movido = true; E.cx = E.drag.cx - dx * E.mpp; E.cy = E.drag.cy + dy * E.mpp; if (E.drag.movido) pintarMapa(); });
  addEventListener('mouseup', e => { if (!E.drag || !E.abierta) return; const d = E.drag; E.drag = null; if (!d.movido && e.target === CV) { const [x, y] = aMundo(e.clientX, e.clientY); poner(x, y); } });
  CV.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = aMundo(e.clientX, e.clientY), f = e.deltaY > 0 ? 1.25 : 0.8; E.mpp = Math.max(1.5, Math.min(250, E.mpp * f)); const [x2, y2] = aMundo(e.clientX, e.clientY); E.cx += x - x2; E.cy += y - y2; pintarMapa(); }, { passive: false });
  RE.addEventListener('click', e => { const b = e.target.closest('[data-dz],[data-abrir],[data-borrar]'); if (!b) return; if (b.dataset.dz) accion(b.dataset.dz); else if (b.dataset.abrir) abrirRuta(b.dataset.abrir); else if (b.dataset.borrar) borrarRuta(b.dataset.borrar); });
  RE.addEventListener('input', e => { if (e.target.id === 'dzNombre') E.nombre = e.target.value; });
  addEventListener('resize', () => { if (E.abierta) pintar(); });
  /* ---------- mando y teclado ---------- */
  function mando(b) { if (!E.abierta) return false; const B = BOT();
    if (E.panel) { if (b === 'arr' || b === 'izq') E.foco = (E.foco - 1 + B.length) % B.length; else if (b === 'ab' || b === 'der') E.foco = (E.foco + 1) % B.length; else if (b === 'B') { const k = B[E.foco][0]; accion(k); if (!E.abierta) return true; } else if (b === 'A' || b === 'Z') E.panel = false; pintarPanel(); return true; }
    const paso = 120 * E.mpp; E.cruz = true;
    if (b === 'izq') E.cx -= paso; else if (b === 'der') E.cx += paso; else if (b === 'arr') E.cy += paso; else if (b === 'ab') E.cy -= paso;
    else if (b === 'B') { poner(E.cx, E.cy); return true; } else if (b === 'Y') { deshacer(); return true; } else if (b === 'A') { E.panel = true; E.foco = 0; pintarPanel(); return true; } else if (b === 'Z') { cerrar(); return true; }
    pintarMapa(); return true; }
  addEventListener('keydown', e => { if (!E.abierta) return; const enInput = /INPUT|TEXTAREA/.test((e.target || {}).tagName || '');
    if (enInput) { if (e.key === 'Enter' || e.key === 'Escape') { e.target.blur(); e.preventDefault(); } e.stopImmediatePropagation(); return; }
    const T = { ArrowLeft: 'izq', ArrowRight: 'der', ArrowUp: 'arr', ArrowDown: 'ab', Enter: 'B', b: 'B', B: 'B', z: 'Z', Z: 'Z', Escape: 'Z', y: 'Y', Y: 'Y', Backspace: 'Y', a: 'A', A: 'A' }[e.key];
    if (e.key === '+' || e.key === '=') { e.preventDefault(); e.stopImmediatePropagation(); return accion('acercar'); } if (e.key === '-') { e.preventDefault(); e.stopImmediatePropagation(); return accion('alejar'); }
    if (T) { e.preventDefault(); e.stopImmediatePropagation(); mando(T); } }, true);
  /* ---------- abrir y cerrar ---------- */
  function centroInicial() { try { if (window.Rodar && Rodar.pos && (Rodar.pos.x || Rodar.pos.y)) return [Rodar.pos.x, Rodar.pos.y]; } catch (e) {}
    try { const C = window.CATN_SIM && CATN_SIM(); const z = window.PTD && PTD.zona, L = C ? C.rutas.filter(r => r.zona === z && r.wp && r.wp.length) : []; const Me = C5.meta(), o = Me.origen;
      const xy = w => Math.abs(w[0]) < 90 ? [(w[1] - o[1]) * Me.kx, (w[0] - o[0]) * Me.ky] : w; if (L.length) { const q = xy(L[0].wp[0]); return q; } } catch (e) {}
    return [30000, 70000]; }
  function abrir() { E.abierta = true; RE.hidden = false; if (!E.pts.length) { const [x, y] = centroInicial(); E.cx = x; E.cy = y; E.mpp = 12; } E.panel = false; pintar(); if (!RS()) aviso('Cargando el mapa del simulador…'); }
  function cerrar() { E.abierta = false; RE.hidden = true; }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-disenar]'); if (!b) return; e.preventDefault(); e.stopPropagation(); b.blur(); abrir(); }, true);
  return { abrir, cerrar, mando, abierta: () => E.abierta, E, misRutas };
})();
