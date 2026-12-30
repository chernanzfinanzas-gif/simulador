/* hud-motor.js · 9-dic noche (Carlos: «has de copiar ventanas del simulador viejo al nuevo y copiar la configuración»).
   Las ventanas de rodar del simulador viejo (v400, «hud3d»), con su mismo aspecto y en su mismo sitio:
   · Información (modo, ruta, km hechos / total, % de pendiente, cima o meta y lo que queda por subir)
   · Datos (vatios y W/kg, pulso y media, cadencia y media, velocidad y media, TSS) y Medias (tiempo, desnivel, W media, NP, energía)
   · Tramo (el sector en marcha: lo pinta sectores-motor.js aquí dentro) · Próximo km (perfil del kilómetro que viene) · Teclas
   Se arrastran con el ratón y se recuerda dónde las dejas con la MISMA clave que el viejo («simulador-hud-pos»): salen donde las tenías.
   «Ventanas clásicas» del viejo («simulador-hud-clasico» = '1'): se queda el marcador pequeño del simulador nuevo. Z (pantalla limpia) las esconde. */
(function () {
  const $ = id => document.getElementById(id), POSK = 'simulador-hud-pos';
  const posH = () => { try { return JSON.parse(localStorage.getItem(POSK) || '{}') || {}; } catch (e) { return {}; } };
  const clasico = () => { try { return localStorage.getItem('simulador-hud-clasico') === '1'; } catch (e) { return false; } };
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const ftp = () => { let f = 0; try { f = +localStorage.getItem(usuario() === 'carlos' ? 'simulador-ftp' : 'simulador-ftp-' + usuario()) || 0; } catch (e) {} return f || 180; };
  const n1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ','), n0 = x => x == null || !isFinite(x) ? '—' : String(Math.round(x));
  const hms = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
  const colPend = p => p < 1 ? '#6e7681' : p < 3 ? '#3fb950' : p < 6 ? '#d29922' : p < 9 ? '#f0883e' : '#f85149';
  /* el aspecto del viejo */
  const st = document.createElement('style'); st.textContent = `
#hud3d{position:fixed;inset:0;z-index:15;pointer-events:none;font-family:Inter,system-ui,sans-serif;color:#e9edf1;display:none}
#hud3d .lz{position:absolute;left:0;top:0;width:1440px;height:900px;transform-origin:0 0}
#hud3d .bc{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
#hud3d .lz>.v[id]{pointer-events:auto;cursor:grab}
#hud3d .v{position:absolute;background:rgba(17,22,29,.82);border:1px solid rgba(255,255,255,.07);border-radius:16px;backdrop-filter:blur(6px);box-sizing:border-box}
#hud3d .et{font-size:11px;font-weight:700;letter-spacing:.12em;color:#9aa6b2}
#hud3d .hd{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:0 14px;border-left:1px solid rgba(255,255,255,.08)}
#hud3d .hd:first-child{border-left:none}
#hud3d .hd b{font:700 40px/1 'Barlow Condensed','Arial Narrow',sans-serif}
#hud3d .hd b small{font:500 17px Inter,sans-serif;color:#9aa6b2;margin-left:3px}
body.hudOn #rotulo{top:auto!important;bottom:76px;max-width:600px!important}   /* el comentarista, abajo en el centro como en el viejo */
#hud3d kbd{font:800 11px Inter,sans-serif;padding:1px 6px;border-radius:5px;background:#2b3540;color:inherit}`;
  document.head.appendChild(st);
  const H = document.createElement('div'); H.id = 'hud3d'; H.innerHTML = '<div class="lz">'
    + '<div class="v" id="hInfo" style="left:20px;top:18px;width:334px;padding:16px 18px"></div>'
    + '<div class="v" id="hDatos" data-al="c" data-x="362" data-fin="1114" style="left:362px;top:18px;width:752px;height:98px;display:flex;align-items:stretch;padding:10px 6px"></div>'
    + '<div class="v" id="hMed" data-al="c" data-x="362" data-fin="1114" style="left:362px;top:124px;width:752px;height:58px;display:flex;align-items:stretch;padding:6px 6px"></div>'
    + '<div class="v" id="hTramo" style="left:20px;top:200px;width:402px;padding:12px 16px;display:none"></div>'
    + '<div class="v" id="hCam" data-al="r" data-x="1124" style="left:1124px;top:72px;width:296px;height:166px;padding:0;overflow:hidden;background:#000;border:2px solid rgba(255,255,255,.75);display:none"><video id="hCamV" autoplay muted playsinline style="width:100%;height:100%;object-fit:cover;transform:scaleX(-1);display:block;pointer-events:none"></video><button id="hCamOtra" title="Cambiar de cámara (se recuerda la elegida)" style="position:absolute;top:6px;right:6px;padding:2px 7px;font-size:14px;border-radius:8px;background:rgba(13,17,23,.75);color:#fff;border:1px solid #30363d;cursor:pointer">🔁</button><div id="hCamNom" style="position:absolute;bottom:5px;left:8px;right:8px;color:#fff;font:600 11px Inter,sans-serif;text-shadow:0 1px 3px #000;opacity:0;transition:opacity .4s;pointer-events:none"></div></div>'   /* 12-dic (Carlos: «hay que poner hueco de webcam»): arriba a la derecha, como el viejo (v217) y el diseño del 22-nov; sale al encender la webcam (W o menú Y) */
    + '<div class="v" id="hGrab" data-al="r" data-x="1124" style="left:1124px;top:18px;width:296px;height:46px;padding:5px;display:flex;gap:5px"><button id="hGrabB" style="flex:1;white-space:nowrap;padding:0 4px;border:0;border-radius:11px;background:#2b3540;color:#fff;font:700 14px Inter,sans-serif;cursor:pointer">⏺ Grabar <kbd>G</kbd></button><button id="hCamB" style="flex:1;white-space:nowrap;padding:0 4px;border:0;border-radius:11px;background:#2b3540;color:#fff;font:700 14px Inter,sans-serif;cursor:pointer">📷 Webcam <kbd>W</kbd></button></div>'   /* 12-dic (Carlos: «el botón de grabar no lo veo»): como el ⏺ Grabar y 📷 Cámara del viejo, debajo del hueco de la webcam */
    + '<div class="v" id="hMapa" data-al="r" data-x="1018" style="left:1018px;top:590px;width:402px;height:300px;padding:12px 14px;overflow:hidden"><canvas id="hMapaC" style="position:absolute;left:0;top:0;width:100%;height:100%;z-index:1;border-radius:16px"></canvas><div class="et" style="position:relative;z-index:2;display:inline-block;background:rgba(17,22,29,.8);padding:2px 6px;border-radius:5px">MAPA</div></div>'
    + '<div class="v" id="hCerca" data-al="r" data-x="1018" style="left:1018px;top:430px;width:402px;height:152px;padding:12px 14px;background:rgba(17,22,29,.45);backdrop-filter:blur(2px)"><div style="display:flex;justify-content:space-between"><span class="et" id="hCercaE">PRÓXIMO KM</span><span id="hCercaT" style="font-size:13px;color:#c5ccd3"></span></div><canvas id="hCercaC" style="position:absolute;left:8px;right:8px;bottom:8px;width:calc(100% - 16px);height:104px"></canvas></div>'
    + '<div class="v" id="hTeclas" data-al="w" data-x="362" data-fin="1008" style="left:362px;top:auto;bottom:10px;width:646px;border-radius:10px;padding:4px 10px;font-size:11px;color:#c5ccd3;line-height:16px">'
    + '<div><b class="et" style="display:inline-block;width:52px">BICI</b>arriba izq.: pausa · 2 s: terminar &nbsp; frenos: frenar &nbsp; abajo dcha.: cámara &nbsp; R: pedalea solo &nbsp; Esc: terminar</div>'
    + '<div><b class="et" style="display:inline-block;width:52px">PLAY</b>← → cámara &nbsp; ↑ ↓ inclinar &nbsp; frenos: zoom &nbsp; B mapa &nbsp; Z limpiar &nbsp; Y menú &nbsp; ← → en los cruces: camino</div></div>'
    + '</div>';
  document.body.appendChild(H); const Z = H.querySelector('.lz'); let extra = 0;
  function escala() { return Math.min(innerWidth / 1440, innerHeight / 900); }
  function aplicarPos() { try { if (!localStorage.getItem('simulador-hud-mapa-abajo')) { const P0 = posH(); delete P0.hMapa; delete P0.hCerca; localStorage.setItem(POSK, JSON.stringify(P0)); localStorage.setItem('simulador-hud-mapa-abajo', '1'); }
      if (!localStorage.getItem('simulador-hud-grab-12dic')) { const P2 = posH(); delete P2.hGrab; delete P2.hCam; localStorage.setItem(POSK, JSON.stringify(P2)); localStorage.setItem('simulador-hud-grab-12dic', '1'); }   /* 12-dic (captura de Carlos): botones arriba y la webcam debajo, de una vez */
      if (!localStorage.getItem('simulador-hud-izq-12dic')) { const P1 = posH(); delete P1.hTramo; delete P1.rivales3d; localStorage.setItem(POSK, JSON.stringify(P1)); localStorage.setItem('simulador-hud-izq-12dic', '1'); } } catch (e) {}   /* 12-dic: el sector pasa a la izquierda y la carrera baja; sus posiciones de antes ya no valen (una vez) */   /* 12-dic: el mapa y el próximo km cambian de sitio; sus posiciones guardadas de antes ya no valen (una vez) */
    const P = posH(), W = 1440 + extra; Z.querySelectorAll('.v[id]').forEach(el => { const q = P[el.id]; if (!q) { el.style.translate = ''; return; }
    const L = el.offsetLeft, T = el.offsetTop, w = el.offsetWidth || 0, h = el.offsetHeight || 0, x = Math.max(-L, Math.min(W - w - L, q[0])), y = Math.max(-T, Math.min(900 - h - T, q[1])); el.style.translate = x + 'px ' + y + 'px'; });
    try { const M = $('hMapa'), K = $('hCerca'); if (M && K && M.offsetHeight && K.offsetHeight) { const r1 = M.getBoundingClientRect(), r2 = K.getBoundingClientRect(), s = escala(); if (r2.left < r1.right && r1.left < r2.right && r2.bottom > r1.top - 6 * s && r2.top < r1.bottom) { const sube = (r2.bottom - r1.top) / s + 8, q = (K.style.translate || '0px 0px').split(' ').map(parseFloat); K.style.translate = (q[0] || 0) + 'px ' + ((q[1] || 0) - sube) + 'px'; }   /* 12-dic (Carlos: «el mapa tapa mucho donde está, lo pondría abajo donde está el perfil del próximo km, y este encima con más transparencia»): ahora el mapa va abajo y, si se pisan, sube el próximo km */ } } catch (e) {} }   /* el mapa nunca tapa el próximo km */   /* 10-dic (captura de Carlos: MAPA y PRÓXIMO KM cortados por la derecha): con la posición guardada del viejo se salían; ninguna ventana queda fuera de la pantalla */
  function anclar() { Z.querySelectorAll('[data-al]').forEach(el => { if (el.dataset.al === 'c' && el.dataset.fin && window.BANNER_ANCHO !== false) { el.style.left = el.dataset.x + 'px'; el.style.width = ((+el.dataset.fin) + extra - (+el.dataset.x)) + 'px'; return; }   /* 16-dic (Carlos: «reserva y glucógeno se salen del banner, hay que darle más ancho»): el banner de datos ocupa todo el hueco entre Información y Grabar (en pantalla 16:9, 160 px más). BANNER_ANCHO=false lo deja como antes */ if (el.dataset.al === 'w') { el.style.width = ((+el.dataset.fin || 1420) + extra - (+el.dataset.x)) + 'px'; return; } el.style.left = (+el.dataset.x + (el.dataset.al === 'c' ? extra / 2 : extra)) + 'px'; }); aplicarPos(); }
  function escalar() { const s = escala(), Wl = Math.max(1440, innerWidth / s), x = Math.max(0, (innerWidth - Wl * s) / 2), y = Math.max(0, (innerHeight - 900 * s) / 2);
    Z.style.transform = 'scale(' + s + ')'; Z.style.left = x + 'px'; Z.style.top = y + 'px'; Z.style.width = Wl + 'px'; extra = Wl - 1440; anclar(); }
  addEventListener('resize', escalar); escalar();
  /* arrastrar, como el viejo */
  { let arr = null;
    document.addEventListener('pointerdown', e => { if (H.style.display !== 'block') return; const el = e.target.closest && e.target.closest('#hud3d .lz > .v[id]'); if (!el) return; const q = posH()[el.id] || [0, 0]; arr = { el, x: e.clientX, y: e.clientY, q0: q.slice(), movido: false }; el.style.cursor = 'grabbing'; }, true);
    document.addEventListener('pointermove', e => { if (!arr) return; const s = escala(), dx = (e.clientX - arr.x) / s, dy = (e.clientY - arr.y) / s; if (!arr.movido && Math.hypot(dx, dy) < 4) return; arr.movido = true;
      const P = posH(); P[arr.el.id] = [Math.round(arr.q0[0] + dx), Math.round(arr.q0[1] + dy)]; try { localStorage.setItem(POSK, JSON.stringify(P)); } catch (e) {} aplicarPos(); });
    document.addEventListener('pointerup', () => { if (arr) { arr.el.style.cursor = ''; arr = null; } }); }
  /* 10-dic (Carlos: «el bloque de pelotón, aire y demás no se puede mover en pantalla»): el panel de carrera (#rivales3d) como en el viejo (v203/v204).
     Con estas ventanas: bajo Información, a su escala, y se arrastra con la misma clave («simulador-hud-pos», entrada rivales3d).
     Con las ventanas clásicas: suelto, se arrastra y se recuerda en «simulador-pos-rivales3d» (la clave del viejo). Los botones de dentro siguen siendo botones. */
  { const RVID = 'rivales3d', PK = 'simulador-pos-' + RVID;
    const posRV = () => { try { return JSON.parse(localStorage.getItem(PK) || 'null'); } catch (e) { return null; } };
    function colocarRV() { const RV = $(RVID); if (!RV) return;
      if ((($('marcador') || {}).dataset || {}).limpia === '1') { RV.style.visibility = 'hidden'; return; }   /* 12-dic (Carlos: «sale incluso cuando quitas las ventanas con Z»): con la pantalla limpia no se vuelve a enseñar */
      if (H.style.display === 'block') { const s = escala(), I = $('hInfo'), T_ = $('hTramo'), bT = T_ && T_.style.display !== 'none' && T_.offsetHeight ? T_.offsetTop + T_.offsetHeight + 12 : 0, base = Math.max(443, bT, I && I.offsetHeight ? I.offsetTop + I.offsetHeight : 200),   /* 12-dic (captura de Carlos, «yo dejaría las ventanas así»): debajo del sector en marcha, más abajo */ x0 = parseFloat(Z.style.left) || 0, y0 = parseFloat(Z.style.top) || 0, q = posH()[RVID];
        RV.dataset.enHud = '1'; RV.style.visibility = 'visible'; Object.assign(RV.style, { position: 'fixed', left: (x0 + 20 * s) + 'px', top: (y0 + (base + 12) * s) + 'px', right: 'auto', bottom: 'auto', width: '334px', zIndex: 1501, transform: 'scale(' + s + ')', transformOrigin: '0 0', translate: q ? (q[0] * s) + 'px ' + (q[1] * s) + 'px' : '' });
        { const O = $('ordenes3d'), SG = $('seguir3d'), sgV = !!(SG && !SG.hidden && SG.offsetHeight && getComputedStyle(SG).display !== 'none'); if (O) { O.style.opacity = sgV ? '0' : ''; O.style.pointerEvents = sgV ? 'none' : ''; }   /* 12-dic (captura de Carlos: «se ve sobre Seguir a…»): con «Seguir a…» abierto, el cuadro del equipo se aparta */
          if (O && !O.hidden && O.offsetHeight) Object.assign(O.style, { left: (x0 + 368 * s) + 'px', top: (y0 + 836 * s - O.offsetHeight * s) + 'px', bottom: 'auto', transform: 'scale(' + s + ')', transformOrigin: '0 0' }); }   /* 12-dic: el cuadro de órdenes al equipo, a la derecha del bloque de carrera y encima de la ayuda de mandos, a escala como las demás */
        return; }
      if (RV.dataset.enHud) { delete RV.dataset.enHud; ['position', 'left', 'top', 'right', 'bottom', 'width', 'zIndex', 'transform', 'transformOrigin', 'translate'].forEach(k => RV.style[k] = ''); }
      RV.style.visibility = 'visible'; const p = posRV(); if (p && !RV.dataset.movido) { const w = RV.offsetWidth || 200; Object.assign(RV.style, { left: Math.max(0, Math.min(innerWidth - Math.min(w, 120), p.x)) + 'px', top: Math.max(0, Math.min(innerHeight - 30, p.y)) + 'px', right: 'auto', bottom: 'auto', transform: 'none' }); } }
    /* 11-dic (Carlos: «esta ventana sale en medio de la pantalla y luego se coloca sola en su lado»): oculta hasta que se coloca, y se mira más a menudo */
    try { const st_ = document.createElement('style'); st_.textContent = '#rivales3d{visibility:hidden}'; document.head.appendChild(st_); } catch (e) {}
    setInterval(colocarRV, 150); addEventListener('resize', () => { const RV = $(RVID); if (RV) delete RV.dataset.movido; colocarRV(); });
    let arr = null;
    document.addEventListener('pointerdown', e => { const RV = e.target.closest && e.target.closest('#' + RVID); if (!RV || e.button > 0) return;
      if (e.target.closest('button, select, input, a, textarea, [data-x], [data-k]')) return;   // solo los botones de dentro, no la ventana
      const r = RV.getBoundingClientRect(); arr = { el: RV, hud: !!RV.dataset.enHud, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, q0: (posH()[RVID] || [0, 0]).slice(), movido: false };
      RV.style.cursor = 'grabbing'; e.stopPropagation(); }, true);
    document.addEventListener('pointermove', e => { if (!arr) return; if (!arr.movido && Math.hypot(e.clientX - arr.x, e.clientY - arr.y) < 4) return; arr.movido = true;
      if (arr.hud) { const s = escala(), P = posH(); P[RVID] = [Math.round(arr.q0[0] + (e.clientX - arr.x) / s), Math.round(arr.q0[1] + (e.clientY - arr.y) / s)]; try { localStorage.setItem(POSK, JSON.stringify(P)); } catch (er) {} colocarRV(); }
      else { Object.assign(arr.el.style, { left: (e.clientX - arr.dx) + 'px', top: (e.clientY - arr.dy) + 'px', right: 'auto', bottom: 'auto', transform: 'none' }); arr.el.dataset.movido = '1'; }
      e.preventDefault(); e.stopPropagation(); }, true);
    document.addEventListener('pointerup', () => { if (!arr) return; arr.el.style.cursor = '';
      if (arr.movido) { if (!arr.hud) { const r = arr.el.getBoundingClientRect(); try { localStorage.setItem(PK, JSON.stringify({ x: Math.round(r.left), y: Math.round(r.top) })); } catch (e) {} }
        arr.el.addEventListener('click', ev => { ev.stopPropagation(); ev.preventDefault(); }, { capture: true, once: true }); }
      arr = null; }, true);
    window.HUD_RV = { colocar: colocarRV }; }
  window.HUD_MOTOR = { recolocar: () => { try { localStorage.removeItem(POSK); localStorage.removeItem('simulador-pos-rivales3d'); localStorage.removeItem('simulador-pos-seguir3d'); } catch (e) {} const RV = $('rivales3d'); if (RV) delete RV.dataset.movido; aplicarPos(); } };
  /* datos del camino */
  const C = () => window.CIRC, enRuta = () => { const c = C(); return !!(c && c.activo && c.fase === 1 && c.P && c.S); };
  function zEn(s) { const c = C(), S = c.S, P = c.P; s = Math.max(0, Math.min(c.L, s)); let lo = 0, hi = S.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } const f = (s - S[lo]) / ((S[hi] - S[lo]) || 1); return P[lo][2] + (P[hi][2] - P[lo][2]) * f; }
  let cacheSube = { t: 0 };
  function subeHasta(s0, s1) { if (Date.now() - cacheSube.t < 3000 && Math.abs(cacheSube.s0 - s0) < 30 && cacheSube.s1 === s1) return cacheSube.v; let v = 0, e0 = zEn(s0); for (let d = s0 + 20; d <= s1; d += 20) { const e = zEn(d); if (e > e0) v += e - e0; e0 = e; } cacheSube = { t: Date.now(), s0, s1, v }; return v; }
  function medias() { const R = (window.GRAB && GRAB.on ? GRAB.reg : []).filter(r => !r.pausa); if (!R.length) return {}; let w = 0, p = 0, np_ = 0, c = 0, nc = 0, acc = 0, s4 = 0, n4 = 0, desn = 0, za = null;
    R.forEach((r, i) => { w += r.w || 0; if (r.p > 40) { p += r.p; np_++; } if (r.c > 0) { c += r.c; nc++; } acc += r.w || 0; if (i >= 30) acc -= R[i - 30].w || 0; if (i >= 29) { s4 += Math.pow(acc / 30, 4); n4++; } if (r.alt != null) { if (za != null && r.alt > za) desn += r.alt - za; za = r.alt; } });
    const t = R.length, wm = w / t, np = n4 ? Math.pow(s4 / n4, 0.25) : wm, F = ftp(), IF = np / F; return { t, w: wm, np, kj: wm * t / 1000, p: np_ ? p / np_ : null, c: nc ? c / nc : null, desn, tss: t * np * IF / (F * 3600) * 100, dist: R[R.length - 1].dist - R[0].dist }; }
  function info() { const c = C(), R = window.Rodar || {}, cat = window.CAT_ACTUAL, modoS = window.MODO_SALIDA ? MODO_SALIDA() : 'libre', ruta = enRuta();
    const modo = (cat ? '🔎 CATÁLOGO · ' : '') + ({ libre: cat || ruta ? 'A TU AIRE' : 'LIBRE', liebres: 'CON LIEBRES', grupeta: 'GRUPETA', carrera: 'CARRERA', ver: 'ESPECTADOR' }[modoS] || 'LIBRE') + (window.AUTO_PEDAL && AUTO_PEDAL.on ? ' · 🤖 ' + AUTO_PEDAL.w + ' W' : '');
    const nombre = ruta ? c.c.nombre : (R.tramo || 'Rodar libre'), pend = (R.pendiente || 0) * 100;
    let km = R.km || 0, tot = null, pie = '';
    if (ruta) { const vueltas = c.n || 1, lin = c.c.lineal; km = lin ? c.s : ((c.vuelta || 1) - 1) * c.L + c.s; tot = lin ? c.L : c.L * vueltas;
      const S_ = window.SECTORES, cima = S_ && S_.lista ? S_.lista.filter(x => x.g.tipo === 'puerto' && x.b > c.s + 50).sort((a, b) => a.b - b.b)[0] : null, fin = cima ? cima.b : c.L;
      pie = (cima ? 'Cima a ' : lin ? 'Meta a ' : 'Fin de vuelta a ') + n1((fin - c.s) / 1000) + ' km · +' + Math.round(subeHasta(c.s, fin)) + ' m por subir' + (!lin ? ' · vuelta ' + Math.min(c.vuelta || 1, vueltas) + ' de ' + vueltas : ''); }
    else pie = 'Rodar libre · en los cruces eliges con ← →';
    $('hInfo').innerHTML = '<div class="et">' + modo + '</div><div class="bc" style="font-weight:800;font-size:30px;line-height:.95;text-transform:uppercase;margin:6px 0 8px">' + esc(String(nombre).replace(/\s*\([^)]*\)/g, '').replace(/\s*·\s*\d.*$/, '')) + '</div>'
      + '<div style="display:flex;justify-content:space-between;align-items:center"><span><b class="bc" style="font-size:32px;font-weight:700">' + n1(km / (ruta ? 1000 : 1)) + '</b> <span style="color:#9aa6b2;font-size:16px">' + (tot ? '/ ' + n1(tot / 1000) + ' km' : 'km · 🧭 libre') + '</span></span>'
      + '<span class="bc" style="font-size:24px;font-weight:700;padding:2px 10px;border-radius:8px;background:' + colPend(pend) + ';color:#11160a">' + n1(pend) + ' %</span></div>'
      + '<div style="font-size:14px;color:#9aa6b2;margin-top:6px">' + pie + '</div>'; }
  /* 10-dic (Carlos: «¿dónde está el desarrollo de la bicicleta en el panel de datos de arriba?»): la casilla MARCHA del viejo (v233/v245/v251), tal cual:
     la bici manda la POSICIÓN de plato y piñón; se traduce con el perfil de marchas (el mismo del viejo: simulador-perfiles-marchas), y sale en amarillo 4 s al cambiar */
  const RUEDA_M = 2.105, PERFIL0 = { nombre: 'Shimano 10-36 · 50/30', platos: [30, 50], pinones: [9, 10, 11, 12, 13, 14, 16, 18, 20, 23, 27, 31, 36] }, MARCHA = { clave: null, tCambio: 0 };
  function perfilMarchas() { try { const u = localStorage.getItem('simulador-usuario') || 'carlos', g = JSON.parse(localStorage.getItem(u === 'carlos' ? 'simulador-perfiles-marchas' : 'simulador-perfiles-marchas-' + u) || 'null'); if (g && g.perfiles && g.perfiles.length) return g.perfiles[Math.min(g.activo || 0, g.perfiles.length - 1)]; } catch (e) {} return PERFIL0; }
  /* 12-dic (Carlos: «haz lo de los platos, piñones, los metros que se avanzan por pedalada»): si la bici no manda la marcha, como el viejo (deducirMarcha):
     de la velocidad y la cadencia (mediana de 6 medidas) se busca el plato y piñón del perfil que más se parecen, y sale «MARCHA ≈» */
  function marchaDeducida() { const A = window.APARATOS, v = A && A.vivo; if (!v || !(v.c > 30) || !(v.v > 0) || Date.now() - (v.tW || 0) > 3000) return null;
    const L = MARCHA.r = MARCHA.r || []; L.push((v.v / 3.6) / (v.c / 60) / RUEDA_M); if (L.length > 6) L.shift(); const r = [...L].sort((a, b) => a - b)[L.length >> 1], P = perfilMarchas();
    let b = null; for (const pl of P.platos) for (const pi of P.pinones) { const e = Math.abs(pl / pi - r) / r; if (!b || e < b.e) b = { pl, pi, e }; } return b && b.e < 0.12 ? b : null; }
  function celdaMarcha() { const A = window.APARATOS, m = A && A.marcha; if (!m) { const d = marchaDeducida(); if (!d) return []; const k = d.pl + 'x' + d.pi; if (MARCHA.clave && MARCHA.clave !== k) MARCHA.tCambio = Date.now(); MARCHA.clave = k;
      return [['MARCHA ≈', d.pl + '×' + d.pi, '', 34, Date.now() - MARCHA.tCambio < 4000 ? '#ffd33d' : null, (d.pl / d.pi * RUEDA_M).toFixed(2).replace('.', ',') + ' m/pedalada']]; } const P = perfilMarchas(), PL = [...P.platos].sort((a, b) => a - b), PI = [...P.pinones].sort((a, b) => a - b);
    const plato = PL[m.plato] != null ? PL[m.plato] : PL[PL.length - 1], pinon = PI[PI.length - 1 - Math.min(m.pinon, PI.length - 1)], k = plato + 'x' + pinon;
    if (MARCHA.clave && MARCHA.clave !== k) MARCHA.tCambio = Date.now(); MARCHA.clave = k; const nuevo = Date.now() - MARCHA.tCambio < 4000;
    return [['MARCHA', plato + '×' + pinon, '', 34, nuevo ? '#ffd33d' : null, (plato / pinon * RUEDA_M).toFixed(2).replace('.', ',') + ' m/pedalada']]; }
  function celdaObjetivo() { const a = window.ergAhoraSim && ergAhoraSim(); return a ? [['OBJETIVO', a.w == null ? 'libre' : a.w, 'W', 52, '#c6f432']] : []; }
  function datos(M) { const A = window.APARATOS, R = window.Rodar || {}, viva = A && A.potenciaViva && A.potenciaViva(), auto = window.AUTO_PEDAL && AUTO_PEDAL.on;
    const w = viva && !auto ? A.vivo.w : (R.pedalea ? R.W : 0), hr = A && Date.now() - (A.vivo.tP || 0) < 5000 ? A.vivo.hr : null, cad = viva ? A.vivo.c : null, v = (R.v || 0) * 3.6, kg = R.kg || null, vMed = M.t > 20 && M.dist ? M.dist / M.t * 3.6 : null;
    const D = [...celdaObjetivo(), ['VATIOS', Math.round(w), 'W', 48, null, kg ? (w / kg).toFixed(1).replace('.', ',') + ' W/kg' : 'W/kg —'], ['PULSO', hr ? Math.round(hr) : '—', 'ppm', null, null, 'media ' + n0(M.p)], (() => { const oc = window.CAD_SES && CAD_SES.objetivo(); return oc ? ['CADENCIA', cad ? Math.round(cad) : '—', 'rpm', null, cad && Math.abs(cad - oc) <= 4 ? '#3ddc6b' : '#ffd33d', '<b style="color:#fff">objetivo ' + oc + '</b>'] : ['CADENCIA', cad ? Math.round(cad) : '—', 'rpm', null, null, 'media ' + n0(M.c)]; })()   /* 21-dic (Carlos): con sesión, la cadencia objetivo del bloque; verde si vas a ±4 rpm, amarillo si no */, ...celdaMarcha(), ['VELOCIDAD', n1(v), 'km/h', null, null, 'media ' + (vMed != null ? n1(vMed) : '—')], ['TSS', M.tss ? Math.round(M.tss) : '—', '']];
    const resC_ = window.GRUPO && GRUPO.celdaReserva ? GRUPO.celdaReserva() : '', apr_ = D.length + (resC_ && window.BANNER_ANCHO !== false ? 1 : 0) >= 7;   /* 16-dic: la casilla RESERVA también cuenta para apretar */   /* 15-dic (Carlos: «el TSS se ve muy a la derecha»): con 7 columnas (OBJETIVO y MARCHA) no cabían en el panel y TSS se salía 104 px; se aprietan márgenes y cifras grandes */
    $('hDatos').innerHTML = D.map(([e, x, u, fs, col, sub]) => '<div class="hd" style="flex:1 1 auto;min-width:0' + (apr_ ? ';padding:0 7px' : '') + '"><span class="et"' + (col ? ' style="color:' + col + '"' : '') + '>' + e + '</span><b style="' + (fs ? 'font-size:' + (apr_ && fs > 40 ? 42 : fs) + 'px;' : apr_ ? 'font-size:36px;' : '') + (col ? 'color:' + col : '') + '">' + x + '<small>' + u + '</small></b>' + (sub != null ? '<span style="display:block;font-size:13px;line-height:1.15;color:#9aa6b2;font-weight:600;white-space:nowrap;margin-top:1px">' + sub + '</span>' : '') + '</div>').join('') + resC_;
    if (window.BANNER_ANCHO !== false) try { const HD = $('hDatos'); [...HD.children].forEach(c => { const e = c.querySelector('.et'); if (e && e.textContent === 'RESERVA') { c.style.flex = '0 0 auto'; c.style.minWidth = 'max-content'; } }); const sale = () => [...HD.children].some(c => c.scrollWidth > c.clientWidth + 1) || HD.scrollWidth > HD.clientWidth + 1; for (let k = 0; k < 4 && sale(); k++) HD.querySelectorAll('b').forEach(b => { const f = parseFloat(getComputedStyle(b).fontSize); if (f > 15) b.style.fontSize = Math.round(f * 0.88) + 'px'; }); } catch (e) {}   /* 16-dic: si aun así algo no cabe en su casilla, se achican las cifras (hasta 4 pasos de 12 %) en vez de salirse */
    /* 18-dic (Carlos: «que venga la altitud en la que estamos rodando… no sé cuánto desnivel me queda»): ALTITUD de la bici ahora, la misma que se graba en el registro */
    let altA = null; try { const q = R.pos; if (q) { altA = q.z != null ? q.z : null; if (altA == null && window.C5 && C5.sueloVis) altA = C5.sueloVis(q.x, q.y); if (altA == null && window.C5 && C5.carreteraCerca) { const c = C5.carreteraCerca(q.x, q.y); altA = c && c.z != null ? c.z : null; } } } catch (e) {}
    const E = [['TIEMPO', hms(M.t || 0), ''], ['DESNIVEL', Math.round(M.desn || 0), 'm'], ['ALTITUD', altA != null ? Math.round(altA).toLocaleString('es-ES') : '—', 'm'], ['W MEDIA', M.w ? Math.round(M.w) : '—', 'W', M.w && kg ? M.w / kg : null], ['NP', M.np ? Math.round(M.np) : '—', 'W', M.np && kg ? M.np / kg : null], ['ENERGÍA', M.kj ? Math.round(M.kj) : '—', 'kJ', null, M.kj ? Math.round(M.kj / 4.184 / 0.24).toLocaleString('es-ES') + ' kcal' : '— kcal'] /* 30-dic P198 (Carlos: «los kilojulios como están y debajo, un poco más pequeño, las calorías»): las que gasta el cuerpo, con un rendimiento del 24 % */];
    $('hMed').innerHTML = E.map(([e, x, u, wkg, bajo]) => '<div class="hd" style="flex:1"><span class="et" style="font-size:10.5px' + (bajo ? ';line-height:11px' : '') + '">' + e + '</span><b style="font-size:' + (bajo ? 21 : 24) + 'px">' + x + '<small>' + u + (wkg != null ? '<span style="font-size:13px;margin-left:5px">' + wkg.toFixed(1).replace('.', ',') + ' W/kg</span>' : '') + '</small></b>' + (bajo ? '<span style="font:600 13px/14px Inter,sans-serif;color:#c5ccd3;white-space:nowrap">' + bajo + '</span>' : '') + '</div>').join(''); }   /* 12-dic (Carlos: «en estos campos tiene que tener el valor en W/kg donde corresponda»): W media y NP también en W/kg */
  /* 10-dic (Carlos: «sin mapa, ni perfil»): rodando libre sin recorrido, el próximo km de la carretera por la que vas (recto en los cruces, o lo que hayas elegido) */
  /* 10-dic (Carlos: «está mal el gráfico del último km»): el «Próximo km» del viejo, tal cual (v217): perfil naranja relleno cada 10 m, marcas a 250/500/750 m,
     «0 · 500 m · 1 km» debajo y arriba «media X % · máx Y %» (la máxima, sobre 20 m). Antes eran unas barras de colores inventadas */
  function perfilViejo(pts, L0 = 1000, tu = null) { const cv = $('hCercaC'); if (!cv) return; const W = cv.width = cv.clientWidth * 2, Hh = cv.height = cv.clientHeight * 2, x = cv.getContext('2d'), OR = '#f0883e';
    const dTxt = d => d < 1000 ? Math.round(d) + ' m' : (Math.round(d / 100) / 10).toString().replace('.', ',') + ' km';
    if (pts.length < 2) { $('hCercaT').textContent = 'meta'; return; }
    const lo = Math.min(...pts.map(q => q[1])), hi = Math.max(...pts.map(q => q[1])), r = Math.max(15, hi - lo), X = d => d / L0 * W, Y = e => Hh - 30 - (e - lo) / r * (Hh - 60);
    x.clearRect(0, 0, W, Hh); x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 2; for (const m of [L0 / 4, L0 / 2, L0 * 3 / 4]) { x.beginPath(); x.moveTo(X(m), 0); x.lineTo(X(m), Hh - 26); x.stroke(); }
    x.beginPath(); x.moveTo(0, Hh - 26); pts.forEach(([d, e]) => x.lineTo(X(d), Y(e))); x.lineTo(X(pts[pts.length - 1][0]), Hh - 26); x.closePath(); x.fillStyle = 'rgba(240,136,62,.3)'; x.fill();
    x.beginPath(); pts.forEach(([d, e], i) => i ? x.lineTo(X(d), Y(e)) : x.moveTo(X(d), Y(e))); x.strokeStyle = OR; x.lineWidth = 4; x.stroke();
    x.fillStyle = '#8b96a1'; x.font = '20px Inter, sans-serif'; x.fillText('0', 6, Hh - 4); x.textAlign = 'center'; x.fillText(dTxt(L0 / 2), X(L0 / 2), Hh - 4); x.textAlign = 'right'; x.fillText(dTxt(L0), W - 4, Hh - 4); x.textAlign = 'left';
    if (tu != null) { let k = 0; while (k < pts.length - 2 && pts[k + 1][0] < tu) k++; const e = pts[k][1]; x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.beginPath(); x.moveTo(X(tu), 0); x.lineTo(X(tu), Hh - 26); x.stroke(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(X(tu), Y(e), 9, 0, 7); x.fill(); }   /* ruta entera: dónde vas */
    let maxP = -99; for (let i = 0; i + 2 < pts.length; i++) { const dd = pts[i + 2][0] - pts[i][0]; if (dd > 0) maxP = Math.max(maxP, (pts[i + 2][1] - pts[i][1]) / dd * 100); }
    const media = (pts[pts.length - 1][1] - pts[0][1]) / Math.max(1, pts[pts.length - 1][0]) * 100;
    $('hCercaT').innerHTML = 'media <b style="color:' + OR + '">' + n1(media) + ' %</b> · máx <b>' + Math.round(Math.max(0, maxP)) + ' %</b>'; }
  /* 12-dic (Carlos: «el próximo km puede progresar con el mapa: el zoom más grande 1 km, el siguiente 3 km… y cuando se borre el mapa se borre el último km»):
     la distancia del perfil es la del zoom del mapa; ruta entera = la ruta con tu punto; mapa oculto = perfil oculto */
  const distPerfil = () => { const v = VISTAS[HUD_MAPA.v][1]; return v < 0 ? -1 : v === 0 ? 0 : v * 2; };
  const tituloPerfil = (D, entera) => { const T = $('hCercaE'); if (T) T.textContent = entera ? 'RUTA ENTERA' : D <= 1000 ? 'PRÓXIMO KM' : 'PRÓXIMOS ' + Math.round(D / 1000) + ' KM'; };
  function cercaLibre(E) { let D = distPerfil(); if (D < 0) { E.style.display = 'none'; return; } D = D || 8000; const R = window.Rodar, A = R && R.adelante && R.adelante(D); if (!A || A.length < 6) { E.style.display = 'none'; return; } E.style.display = 'block'; tituloPerfil(D, false);
    const pts = [], paso = Math.max(10, D / 200); let k = 0; for (let d = 0; d <= Math.min(D, A[A.length - 1].d || 0) + 0.1; d += paso) { while (k < A.length - 2 && A[k + 1].d < d) k++; const a = A[k], b = A[k + 1] || a, f = b.d > a.d ? Math.max(0, Math.min(1, (d - a.d) / (b.d - a.d))) : 0; pts.push([d, a.z + (b.z - a.z) * f]); }
    perfilViejo(pts, D); }
  /* el mapa pequeño, como el del viejo: carreteras de alrededor (2 km), lo que viene por delante, tu recorrido si lo hay y tú en el centro, mirando hacia arriba */
  /* 10-dic (Carlos: «ese mapa debía ser un mapa exclusivo de la ventana del simulador, que si había ruta debería tener el perfil de elevación con la posición del ciclista»):
     el «MAPA · ETAPA» del viejo (mapaEtapa, v190-v245): fondo del IGN en grises (el mismo de la pantalla de elegir salida), la red en azul suave, la ruta en blanco con
     borde oscuro y lo hecho en verde lima, salida (verde) y meta (rojo), «Tú»; y abajo a la derecha el perfil de la ruta en naranja con tu punto. Rodando libre sin ruta:
     lo que tienes por delante en lugar de la ruta. Norte arriba. */
  const TES = new Map(), VISTAS = [['1 km', 500], ['3 km', 1500], ['8 km', 4000], ['entero', 0], ['oculto', -1]];
  /* K (B en el mando): 1 km · 3 km · 8 km · ruta entera · oculto, como el mapa de la tecla B, pero en esta ventana */
  window.HUD_MAPA = { v: 1, siguiente() { this.v = (this.v + 1) % VISTAS.length; try { localStorage.setItem('simulador-hud-mapa', String(this.v)); } catch (e) {} try { mapa(); } catch (e) {} return VISTAS[this.v][0]; } };
  try { const v_ = +localStorage.getItem('simulador-hud-mapa'); if (v_ >= 0 && v_ < VISTAS.length) HUD_MAPA.v = v_; } catch (e) {}
  function mapa() { const E = $('hMapa'), R = window.Rodar, P = R && R.pos; if (!P || !R.carreterasCerca || !window.C5 || VISTAS[HUD_MAPA.v][1] < 0) { E.style.display = 'none'; return; } E.style.display = 'block';
    const cv = $('hMapaC'), W = cv.width = cv.clientWidth * 2, Hh = cv.height = cv.clientHeight * 2, g = cv.getContext('2d'), c = C(), ruta = enRuta() && c.P && c.S;
    let rad = VISTAS[HUD_MAPA.v][1], cx = P.x, cy = P.y; if (!rad) { if (ruta) { let a = 1e9, b = 1e9, A = -1e9, B = -1e9; for (let i = 0; i < c.P.length; i += 5) { a = Math.min(a, c.P[i][0]); A = Math.max(A, c.P[i][0]); b = Math.min(b, c.P[i][1]); B = Math.max(B, c.P[i][1]); } cx = (a + A) / 2; cy = (b + B) / 2; rad = Math.max(300, (A - a) / 2 * Hh / W, (B - b) / 2) * 1.15; } else rad = 4000; }
    const esc = Math.min(W, Hh) / 2 / rad * 1.05, X = x => W / 2 + (x - cx) * esc, Y = y => Hh / 2 - (y - cy) * esc; g.clearRect(0, 0, W, Hh);
    try { const Me = C5.meta(), o = Me.origen, lon = x => o[1] + x / Me.kx, lat = y => o[0] + y / Me.ky, mpp = 2 / esc, z = Math.max(7, Math.min(16, Math.round(Math.log2(156543 * Math.cos(lat(cy) * Math.PI / 180) / mpp))));
      const n2 = 2 ** z, tx = lo => (lo + 180) / 360 * n2, ty = la => { const r = la * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n2; }, txLo = t => t / n2 * 360 - 180, tyLa = t => { const m = Math.PI - 2 * Math.PI * t / n2; return 180 / Math.PI * Math.atan(0.5 * (Math.exp(m) - Math.exp(-m))); };
      const lx = W / 2 / esc + 50, ly = Hh / 2 / esc + 50, x0 = Math.floor(tx(lon(cx - lx))), x1 = Math.floor(tx(lon(cx + lx))), y0 = Math.floor(ty(lat(cy + ly))), y1 = Math.floor(ty(lat(cy - ly)));
      if ((x1 - x0 + 1) * (y1 - y0 + 1) <= 36) for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const k = z + '/' + i + '/' + j; let im = TES.get(k);
        if (!im) { im = new Image(); im.src = 'https://www.ign.es/wmts/mapa-raster?request=GetTile&service=WMTS&version=1.0.0&layer=MTN&style=default&tilematrixset=GoogleMapsCompatible&format=image/jpeg&tilematrix=' + z + '&tilerow=' + j + '&tilecol=' + i; TES.set(k, im); if (TES.size > 200) TES.delete(TES.keys().next().value); }
        if (im.complete && im.naturalWidth) { const xa = X((txLo(i) - o[1]) * Me.kx), xb = X((txLo(i + 1) - o[1]) * Me.kx), ya = Y((tyLa(j) - o[0]) * Me.ky), yb = Y((tyLa(j + 1) - o[0]) * Me.ky); g.globalAlpha = 0.95; g.filter = 'grayscale(1) contrast(0.85) brightness(1.08)'; g.drawImage(im, xa, ya, xb - xa + 0.5, yb - ya + 0.5); g.filter = 'none'; g.globalAlpha = 1; } } } catch (e) {}
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = 'rgba(57,182,255,.75)'; g.lineWidth = 5; for (const t of R.carreterasCerca(cx, cy, Math.min(rad, 4000))) { g.beginPath(); for (let i = 0; i < t.P.length; i += 2) { const a = X(t.P[i][0]), b = Y(t.P[i][1]); i ? g.lineTo(a, b) : g.moveTo(a, b); } g.stroke(); }   /* la red, en azul suave (v245) */
    const linea = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(X(q[0]), Y(q[1])) : g.moveTo(X(q[0]), Y(q[1]))); };
    if (ruta) { const v = [], hecho = []; for (let i = 0; i < c.P.length; i += 2) { v.push(c.P[i]); if (c.S[i] <= c.s) hecho.push(c.P[i]); } hecho.push([P.x, P.y]);
      linea(v); g.lineWidth = 12; g.strokeStyle = 'rgba(13,16,20,.85)'; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#e9edf1'; g.stroke();   /* v197: claro con borde oscuro */
      linea(hecho); g.lineWidth = 6; g.strokeStyle = '#c6f432'; g.stroke();
      const a = c.P[0], b = c.P[c.P.length - 1]; g.fillStyle = '#3ddc6b'; g.beginPath(); g.arc(X(a[0]), Y(a[1]), 10, 0, 7); g.fill(); g.fillStyle = '#e5534b'; g.beginPath(); g.arc(X(b[0]), Y(b[1]), 10, 0, 7); g.fill();
      g.font = 'bold 24px Inter, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'right'; g.fillText('Meta', X(b[0]) - 16, Y(b[1]) - 12); g.textAlign = 'left'; }
    else { const A = R.adelante && R.adelante(1500); if (A && A.length > 1) { linea(A.map(q => [q.x, q.y])); g.lineWidth = 12; g.strokeStyle = 'rgba(13,16,20,.85)'; g.stroke(); g.lineWidth = 6; g.strokeStyle = '#e9edf1'; g.stroke(); } }
    /* 10-dic: los grupos sobre la ruta, como el viejo (v252): cabeza en blanco, los demás en gris, y el tiempo que te sacan; o las liebres y el fantasma */
    let etiquetaYo = 'Tú'; try { const MG = ruta && window.GRUPO && GRUPO.mapaGrupos && GRUPO.mapaGrupos();
      if (MG) { const enS = s => { const S_ = c.S; let lo = 0, hi = S_.length - 1; s = Math.max(0, Math.min(c.L, s)); while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S_[m] <= s) lo = m; else hi = m; } const f = (s - S_[lo]) / ((S_[hi] - S_[lo]) || 1); return [c.P[lo][0] + (c.P[hi][0] - c.P[lo][0]) * f, c.P[lo][1] + (c.P[hi][1] - c.P[lo][1]) * f]; };
        if (MG.grupos) { const G0 = MG.grupos[0]; MG.grupos.forEach((q, i) => { const t = i === 0 ? 'Cabeza' : '+' + hms(Math.max(0, G0.dif - q.dif));
            if (q.yo) { etiquetaYo = MG.quien + (i === 0 ? '' : ' +' + hms(Math.max(0, G0.dif - q.dif))); if (MG.quien === 'Tú') return; }
            const p = enS(c.s + q.rel), x = X(p[0]), y = Y(p[1]); g.fillStyle = q.yo ? '#0d1014' : i === 0 ? '#fff' : '#9aa6b2'; g.strokeStyle = '#0d1014'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, q.yo ? 12 : 11, 0, 7); g.fill(); g.stroke();
            if (i === 0 || q.yo || q.n >= 3) { const tx_ = q.yo ? etiquetaYo : t; g.font = 'bold 24px Inter, sans-serif'; g.lineJoin = 'round'; g.strokeStyle = '#0d1014'; g.lineWidth = 7; g.strokeText(tx_, x + 16, y + 8); g.fillStyle = q.yo ? '#c6f432' : '#fff'; g.fillText(tx_, x + 16, y + 8); } }); }   /* 10-dic noche (Carlos: «sale pero no se distingue apenas»): letra con borde oscuro */
        else (MG.otros || []).forEach(q => { const p = enS(c.s + q.rel), x = X(p[0]), y = Y(p[1]); g.fillStyle = q.color; g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.stroke(); }); } } catch (e) {}
    g.fillStyle = '#c6f432'; g.strokeStyle = '#0d1014'; g.lineWidth = 3; g.beginPath(); g.arc(X(P.x), Y(P.y), 11, 0, 7); g.fill(); g.stroke(); g.font = 'bold 24px Inter, sans-serif'; g.lineJoin = 'round'; g.lineWidth = 7; g.strokeText(etiquetaYo, X(P.x) + 16, Y(P.y) + 8); g.fillStyle = '#c6f432'; g.fillText(etiquetaYo, X(P.x) + 16, Y(P.y) + 8);
    if (ruta) { const pw = 300, ph = 110, px = W - pw - 18, py = Hh - ph - 18, Pf = []; for (let k = 0; k <= 120; k++) { const d = c.L * k / 120; Pf.push([d, zEn(d)]); }   /* perfil de la ruta, pequeño en la esquina, con tu punto (v195) */
      const lo = Math.min(...Pf.map(q => q[1])), hi = Math.max(...Pf.map(q => q[1])), r = Math.max(30, hi - lo), PX = d => px + d / c.L * pw, PY = e => py + ph - 6 - (e - lo) / r * (ph - 16);
      g.beginPath(); Pf.forEach(([d, e], i) => i ? g.lineTo(PX(d), PY(e)) : g.moveTo(PX(d), PY(e))); g.strokeStyle = 'rgba(13,16,20,.8)'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#f0883e'; g.lineWidth = 3.5; g.stroke();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(PX(c.s), PY(zEn(c.s)), 6, 0, 7); g.fill(); } }
  function cerca() { const E = $('hCerca'); if (!enRuta()) { cercaLibre(E); return; } const D = distPerfil(); if (D < 0) { E.style.display = 'none'; return; } E.style.display = 'block'; const c = C();
    if (D === 0) { const paso = Math.max(10, c.L / 400), pts = []; for (let d = 0; d <= c.L + 1; d += paso) pts.push([d, zEn(Math.min(d, c.L))]); tituloPerfil(0, true); perfilViejo(pts, c.L, c.s); return; }
    const s0 = c.s, s1 = Math.min(c.L, s0 + D); if (s1 - s0 < 50) { E.style.display = 'none'; return; }
    const paso = Math.max(10, D / 200), pts = []; for (let d = s0; d <= s1 + 1; d += paso) pts.push([d - s0, zEn(Math.min(d, s1))]); tituloPerfil(D, false); perfilViejo(pts, D); }
  /* 16-dic (Carlos: «haz ver el banner durante el calentamiento también»): en el calentamiento de carrera se ve; BANNER_CALENT=false lo esconde como antes */
  /* cada medio segundo: sólo rodando, sin el marcador pequeño del nuevo (salvo «ventanas clásicas») */
  setInterval(() => { const E = window.SIM_ESTADO && SIM_ESTADO(), mostrar = !!(E && E.rodando && !clasico() && !(window.LISTO_SALIDA && LISTO_SALIDA.on && !(LISTO_SALIDA.calentando && window.BANNER_CALENT !== false))), limpia = ($('marcador') || {}).dataset && $('marcador').dataset.limpia === '1';
    H.style.display = mostrar && !limpia ? 'block' : 'none'; document.body.classList.toggle('hudOn', mostrar && !limpia); for (const id of ['marcador', 'calle', 'ayuda']) { const e = $(id); if (e) e.style.opacity = mostrar ? '0' : ''; }
    if (!mostrar || limpia) return; if (!H._pos) { H._pos = 1; setTimeout(aplicarPos, 100); } try { const M = medias(); info(); datos(M); cerca(); try { mapa(); } catch (e) { $('hMapa').style.display = 'none'; } } catch (e) { window.HUD_ERROR = String(e); } }, 500);
})();
