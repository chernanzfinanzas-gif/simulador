/* entrenar-motor.js · 10-dic noche (Carlos: «hay que traer una página nueva, todo nuevo aquí; no quiero conexiones con la vieja»).
   La pantalla de bloques del viejo (#zwoRod, v217–v251), copiada en su dibujo tal cual, dentro del simulador nuevo:
   objetivo, tus vatios, cadencia, pulso, carga, siguiente, la gráfica de la sesión con tu potencia y tu pulso, y los seis botones.
   El reloj como el viejo (paso): corre pedaleando, pausa sola a los 4 s sin pedalear y sigue al volver; ERG con APARATOS.vatiosFijos;
   en pausa, 50 % del FTP (a mano) o 40 W (sola); bloque libre = la bici en llano. Al acabar se guarda como una salida (guardarRegistroSim).
   Teclado: Espacio/P pausa · − + intensidad · S saltar bloque · Fin terminar y guardar · Esc descartar (dos veces) · R pedalear sin bici.
   Bici: arriba izq. pausa (mantener: terminar) · arriba dcha. mantener 2 s: saltar bloque · internos y levas: ∓2 %. Play: B pausa, Z descartar (dos veces). */
(function () {
  const $ = id => document.getElementById(id);
  const css = document.createElement('style');
  css.textContent = `.zwoR { position:fixed; inset:0; z-index:7940; background:#0d1014; overflow:hidden; font-family:Inter, system-ui, sans-serif; color:#e9edf1; }
  .zwoR[hidden] { display:none; }
  .zwoR .lz { position:absolute; left:0; top:0; width:1440px; height:900px; transform-origin:0 0; display:flex; flex-direction:column; box-sizing:border-box; }
  .zwoR .bc { font-family:'Barlow Condensed', 'Arial Narrow', sans-serif; }
  .zwoR kbd { font:800 12px Inter, sans-serif; padding:2px 7px; border-radius:5px; background:#2b3540; color:inherit; }
  .zwoR .tar { padding:20px 24px; border-radius:16px; background:#151a20; border:1px solid #232a33; display:flex; flex-direction:column; gap:6px; }
  .zwoR .tar > span:first-child { font-size:12px; font-weight:700; letter-spacing:.12em; color:#9aa6b2; }
  .zwoR, .zwoR * { -webkit-user-select:none; user-select:none; }
  .zwoR .bot { display:flex; flex-direction:column; align-items:center; gap:3px; padding:12px; border-radius:12px; border:1px solid #2a323c; background:#151a20; font-weight:700; font-size:17px; cursor:pointer; }
  .zwoR .bot span { font-size:12px; font-weight:500; color:#9aa6b2; }`;
  document.head.appendChild(css);
  const RR = document.createElement('div'); RR.id = 'zwoRod'; RR.className = 'zwoR'; RR.hidden = true; RR.innerHTML = '<div class="lz"></div>'; document.body.appendChild(RR);
  const ZR = RR.querySelector('.lz');
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const CLAVE = k => usuario() === 'carlos' ? k : k + '-' + usuario();
  const FTP = () => { try { return Math.max(50, window.FTP_SIM ? FTP_SIM() : +localStorage.getItem(CLAVE('simulador-ftp')) || 180); } catch (e) { return 180; } };
  const S = { abierta: false, nombre: '', cod: '', bloques: [], idx: 0, tBloque: 0, tTotal: 0, duracion: 0, sesgo: 100, pausa: false, pausaAuto: false, quieto: null, corriendo: false,
    reg: [], pot: [], pulso: [], tUlt: -1, G: null, ult: 0, enviado: null, tEnv: 0, auto: false, ini: null, vuelta: null, escDesc: 0, dist: 0 };
  window.ENTRENAR = { abrir, abierta: () => S.abierta, mando, S };
  const fundir = B => window.SEMANA && SEMANA.fundir ? SEMANA.fundir(B) : B.map((b, i) => Object.assign({ i0: i, i1: i, t0: 0, p0: b.p0 }, b));
  const barras = (x, W, H, B, F, opt) => window.SEMANA && SEMANA.barras ? SEMANA.barras(x, W, H, B, F, opt) : B.reduce((a, b) => a + b.dur, 0);
  const mmss2 = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const potenciaBloque = (b, t) => b.p0 + (b.p1 - b.p0) * Math.min(1, Math.max(0, t / Math.max(1, b.dur)));
  const objetivoAhora = () => { const b = S.bloques[S.idx]; if (!b || b.libre) return 0; return potenciaBloque(b, S.tBloque) * FTP() * S.sesgo / 100; };
  const A = () => window.APARATOS || { vivo: {}, biciLista: () => false };
  const bici = () => { try { return !!(A().biciLista && A().biciLista()); } catch (e) { return false; } };
  const vivoW = () => { const v = A().vivo || {}; if (S.auto) return Math.round(objetivoAhora() || FTP() * 0.6); return Date.now() - (v.tW || 0) < 3000 ? v.w : null; };
  const vivoC = () => { const v = A().vivo || {}; if (S.auto) return 85; return Date.now() - (v.tW || 0) < 3000 ? v.c : null; };
  const vivoP = () => { const v = A().vivo || {}; return Date.now() - (v.tP || 0) < 5000 && v.hr ? v.hr : null; };
  function aviso(t, ms) { let a = $('entrenarAviso'); if (!a) { a = document.createElement('div'); a.id = 'entrenarAviso'; a.style.cssText = 'position:fixed;left:50%;top:16%;transform:translateX(-50%);z-index:7950;background:#151a20;border:2px solid #c6f432;border-radius:12px;padding:12px 20px;font:700 20px Inter,sans-serif;color:#e9edf1;pointer-events:none'; document.body.appendChild(a); }
    a.textContent = t; a.style.display = 'block'; clearTimeout(aviso.to); aviso.to = setTimeout(() => { a.style.display = 'none'; }, ms || 2500); }
  function escalar() { const s = Math.min(innerWidth / 1440, innerHeight / 900); ZR.style.transform = 'scale(' + s + ')'; ZR.style.left = Math.max(0, (innerWidth - 1440 * s) / 2) + 'px'; ZR.style.top = Math.max(0, (innerHeight - 900 * s) / 2) + 'px'; }
  addEventListener('resize', () => { if (S.abierta) escalar(); });
  /* velocidad en llano para la distancia del .fit (la vieja no daba km en bloques: así el resumen tiene algo razonable) */
  function velLlano(w) { const m = ((window.Rodar && Rodar.kg) || 80) + 9.8, cda = (window.Rodar && Rodar.cda) || 0.4; let v = 8; for (let i = 0; i < 20; i++) { const f = 0.5 * 1.225 * cda * v * v * v + 0.004 * m * 9.81 * v - (w || 0), d = 1.5 * 1.225 * cda * v * v + 0.004 * m * 9.81; v = Math.max(0, v - f / d); } return w > 0 ? v : 0; }
  window.velLlanoSim = velLlano;   /* 22-dic: la usa también el .fit de las carreras (crearFit) */
  function abrir(ses, vuelta) { const B = (ses.z && ses.z.bloques) || ses.bloques || []; if (!B.length) { aviso('La sesión no tiene bloques'); return; }
    Object.assign(S, { abierta: true, nombre: ses.titulo || ses.nombre || 'Sesión', cod: ses.cod || '', plan: ses.plan || null, bloques: B.map(b => Object.assign({}, b, { msgs: (b.msgs || []).map(m => Object.assign({}, m, { visto: false })) })), idx: 0, tBloque: 0, tTotal: 0,
      duracion: B.reduce((a, b) => a + b.dur, 0), sesgo: 100, pausa: false, pausaAuto: false, quieto: null, corriendo: true, reg: [], pot: [], pulso: [], tUlt: -1, G: null, ult: Date.now(), enviado: null, tEnv: 0, auto: false, ini: new Date(), vuelta: vuelta || null, escDesc: 0, dist: 0 });
    RR.hidden = false; esqueleto(); escalar(); pintar(); enviarObjetivo(true);
    if (!bici()) aviso('Sin la bici: R para pedalear sin bici (no se guarda nada)', 4000); }
  function cerrar() { S.abierta = false; S.corriendo = false; RR.hidden = true; try { if (bici()) A().pendiente(0, true); } catch (e) {} if (S.vuelta) { const v = S.vuelta; S.vuelta = null; try { v(); } catch (e) {} } }
  function esqueleto() {
    ZR.innerHTML = '<header style="display:flex;align-items:center;gap:18px;padding:18px 40px;border-bottom:1px solid #1f252d"><span class="bc" id="zrNom" style="font-weight:800;font-size:30px;text-transform:uppercase"></span><span id="zrSerie" style="font-size:15px;color:#9aa6b2"></span><div style="flex:1"></div>'
      + '<span id="zrT" class="bc" style="font-size:30px;font-weight:700"></span><span id="zrErg" style="font-size:13px;font-weight:700;padding:6px 10px;border-radius:8px;background:#1c2a1a"></span></header>'
      + '<div style="display:grid;grid-template-columns:300px repeat(5,minmax(0,1fr));gap:14px;padding:24px 40px 0">'
      + '<div class="tar" style="background:#1a2412;border-color:#2b3a1c"><span>OBJETIVO</span><div><span id="zrObj" class="bc" style="font-size:92px;font-weight:700;line-height:.9"></span><span style="font-size:30px;color:#c5ccd3;font-weight:700"> W</span></div><span id="zrQueda" style="font-size:15px;color:#c5ccd3"></span></div>'
      + '<div class="tar"><span>TUS VATIOS</span><span id="zrW" class="bc" style="font-size:72px;font-weight:700;line-height:1"></span><span id="zrWx" style="font-size:14px"></span></div>'
      + '<div class="tar"><span>CADENCIA</span><span id="zrC" class="bc" style="font-size:72px;font-weight:700;line-height:1"></span><span id="zrCx" style="font-size:14px;color:#9aa6b2">rpm</span></div>'
      + '<div class="tar"><span>PULSO</span><span id="zrP" class="bc" style="font-size:72px;font-weight:700;line-height:1;color:#ff7b7b"></span><span id="zrPx" style="font-size:14px;color:#9aa6b2">ppm</span></div>'
      + '<div class="tar"><span>CARGA · TSS</span><span id="zrTss" class="bc" style="font-size:72px;font-weight:700;line-height:1"></span><span style="font-size:14px;color:#9aa6b2">puntos gastados</span></div>'
      + '<div class="tar"><span>SIGUIENTE</span><span id="zrSig" style="font-size:28px;font-weight:700;line-height:1.15"></span><span id="zrSigx" style="font-size:14px;color:#9aa6b2"></span></div></div>'
      + '<div style="flex:1;position:relative;margin:20px 40px 0;min-height:0"><canvas id="zrGraf" style="position:absolute;inset:0;width:100%;height:100%"></canvas></div>'
      + '<div style="display:flex;justify-content:space-between;padding:10px 40px;font-size:13px;color:#9aa6b2"><span>Barras: lo que pide la sesión · blanco: dónde vas · <span style="color:#c6f432">lima: tu potencia</span> · <span style="color:#ff7b7b">rojo: tu pulso</span></span><span>Intensidad <b id="zrInt" style="color:#e9edf1"></b></span></div>'
      + '<div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px;padding:0 110px 24px 40px">'
      + [['descartar', '✕ Descartar', 'Esc · no se guarda'], ['pausa', '<b id="zrPausaT" style="font-weight:700">∎ Pausa</b>', 'maneta izq. · corto'], ['menos', '− 2 % intensidad', 'botón interno · leva'], ['mas', '+ 2 % intensidad', 'botón interno · leva'], ['saltar', 'Saltar bloque ⏭', 'maneta dcha. · 2 s'], ['terminar', 'Terminar y guardar', 'maneta izq. · 3 s']]
        .map(([k, t, s]) => '<div class="bot" data-r="' + k + '"' + (k === 'descartar' ? ' style="background:#1b1f25;border-color:#39434e;color:#c5ccd3"' : '') + (k === 'terminar' ? ' style="background:#2a1416;border-color:#4a2026;color:#ff8f8f"' : '') + '>' + t + '<span>' + s + '</span></div>').join('') + '</div>'
      + '<img src="recursos/logo-khb.jpg" alt="" style="position:absolute;right:6px;bottom:6px;height:46px;opacity:.95;border-radius:7px;z-index:2">';
    ZR.querySelectorAll('[data-r]').forEach(n => n.onclick = () => { const k = n.dataset.r;
      if (k === 'pausa') alternarPausa(); else if (k === 'menos') cambiarIntensidad(-2); else if (k === 'mas') cambiarIntensidad(2);
      else if (k === 'saltar') saltarBloque(); else if (k === 'terminar') terminar(); else if (k === 'descartar') { descartar(true); return; } pintar(); }); }
  /* órdenes del viejo */
  function enviarObjetivo(forzar) { if (!bici()) return; const b = S.bloques[S.idx]; if (!b) return; const ahora = Date.now();
    if (S.pausa) { const wp = S.pausaAuto ? 40 : Math.round(FTP() * 0.5); if (forzar || S.enviado !== 'p' + wp) { S.enviado = 'p' + wp; try { A().vatiosFijos(wp); } catch (e) {} } return; }
    if (b.libre) { if (forzar || S.enviado !== 'libre') { S.enviado = 'libre'; try { A().pendiente(0, true); } catch (e) {} } return; }
    const w = Math.round(objetivoAhora()); if (forzar || S.enviado !== w || ahora - S.tEnv > 5000) { S.enviado = w; S.tEnv = ahora; try { A().vatiosFijos(w); } catch (e) {} } }
  function alternarPausa(motivo) { if (!S.corriendo) return; if (S.pausa) { S.pausa = false; S.pausaAuto = false; S.ult = Date.now(); } else { S.pausa = true; S.pausaAuto = motivo === 'auto'; } enviarObjetivo(true); }
  function cambiarIntensidad(d) { if (!S.corriendo) return; const b = S.bloques[S.idx]; if (b && b.libre) { aviso('Bloque libre: cambia de marcha'); return; } S.sesgo = Math.min(130, Math.max(60, S.sesgo + d)); enviarObjetivo(true); aviso('Intensidad ' + S.sesgo + ' %', 1200); }
  function siguienteBloque() { S.idx++; S.tBloque = 0; if (S.idx >= S.bloques.length) { aviso('✓ Sesión terminada', 2500); terminar(); return; } S.enviado = null; enviarObjetivo(true); }
  function saltarBloque() { if (!S.corriendo) return; const b = S.bloques[S.idx]; if (b) S.tTotal += Math.max(0, b.dur - S.tBloque); aviso('⏭ Bloque saltado', 1200); siguienteBloque(); }
  function descartar(confirmado) { if (!confirmado && Date.now() - S.escDesc > 3000) { S.escDesc = Date.now(); aviso('Otra vez para descartar (no se guarda)', 3000); return; } S.corriendo = false; aviso('✕ Descartada: no se guarda', 2000); cerrar(); }
  function terminar() { if (!S.abierta) return; S.corriendo = false; const reg = S.reg.filter(r => !r.pausa), real = reg.filter(r => r.real).length > reg.length / 2;
    if (reg.length < 60) aviso('Menos de 1 minuto: no hay actividad que guardar', 3000);
    else if (!real) aviso('🧪 Prueba sin bici: no se guarda nada', 3000);
    else if (window.guardarRegistroSim) { const nombre = 'KHB ' + (S.cod ? S.cod + ' · ' : '') + S.nombre; try { guardarRegistroSim(reg, { nombre, clave: 'zwo|' + (S.cod || S.nombre), sesion: (S.cod || '') + ' · ' + S.nombre, bloques: S.bloques, ruta: false, completa: S.idx >= S.bloques.length, ini: S.ini }); } catch (e) { aviso('⚠ No se pudo guardar: ' + e.message, 5000); } }
    const v = S.vuelta; S.vuelta = null; cerrar(); if (!(reg.length >= 60 && real) && v) try { v(); } catch (e) {} }
  /* el reloj, cada 250 ms, como el viejo (paso) */
  setInterval(() => { if (!S.abierta || !S.corriendo) return; const ahora = Date.now(), dt = Math.min(2, (ahora - S.ult) / 1000); S.ult = ahora;
    const w = vivoW(), c = vivoC(), pedaleando = S.auto || (w != null && (w > 0 || (c || 0) > 0));
    if (!pedaleando) { S.quieto = S.quieto || ahora; if (!S.pausa && ahora - S.quieto > 4000) alternarPausa('auto'); } else { S.quieto = null; if (S.pausa && S.pausaAuto) alternarPausa(); }
    if (!S.pausa) { S.tBloque += dt; S.tTotal += dt; const b = S.bloques[S.idx];
      if (b) for (const m of b.msgs || []) if (!m.visto && S.tBloque >= m.t) { m.visto = true; if (m.texto) aviso(m.texto, 5000); }
      try { if (window.CAD_SES) CAD_SES.tick('entrenar' + (S.ini || ''), S.bloques, S.bloques.slice(0, S.idx).reduce((q, x) => q + x.dur, 0) + S.tBloque, { msgs: false }); } catch (e) {}   /* 21-dic: avisos de cadencia */
      if (b && S.tBloque >= b.dur) siguienteBloque(); else enviarObjetivo(false); }
    const seg = Math.floor(ahora / 1000); if (S.corriendo && S.tUlt !== seg) { S.tUlt = seg; const p = vivoP(), v = velLlano(w || 0); if (!S.pausa) S.dist += v;
      S.reg.push({ ts: seg, dist: S.dist, lat: null, lon: null, alt: null, w: w != null ? Math.round(w) : null, c: c != null ? Math.round(c) : null, p, v: v * 3.6, obj: Math.round(objetivoAhora()), pausa: S.pausa, real: !S.auto && bici() && w != null && !A().prueba });
      if (!S.pausa) { if (p) S.pulso.push([S.tTotal, p]); S.pot.push([S.tTotal, w]); } }
    pintar(); }, 250);
  function tss() { const R = S.reg.filter(r => !r.pausa); if (R.length < 30) return 0; const W = R.map(r => r.w || 0); let suma = 0, n = 0, acc = 0; for (let i = 0; i < W.length; i++) { acc += W[i]; if (i >= 30) acc -= W[i - 30]; if (i >= 29) { suma += Math.pow(acc / 30, 4); n++; } }
    const np = n ? Math.pow(suma / n, 0.25) : 0, F = FTP(), IF = np / F; return R.length * np * IF / (F * 3600) * 100; }
  function pintar() { if (!S.abierta) return; const B = S.bloques, b = B[S.idx], F = FTP(); if (!b) return;
    $('zrNom').textContent = String(S.nombre).replace(/^KHB\s*/, '').replace(/^S\d+\s*·\s*/, '').replace(/\s*·\s*\d+['′]?\s*$/, '');
    const G = S.G || (S.G = fundir(B)), k = Math.max(0, G.findIndex(g => S.idx >= g.i0 && S.idx <= g.i1)), g = G[k] || {};
    const pos = B.slice(0, S.idx).reduce((a, x) => a + x.dur, 0) + S.tBloque, queda = (g.t0 || 0) + (g.dur || b.dur) - pos;
    const m = g.serie ? [0, g.serie, g.nSer] : null; $('zrSerie').textContent = m ? 'Serie ' + m[1] + ' de ' + m[2] : g.rec ? 'Recuperación' : g.tipo0 === 'Fijo' ? '' : (g.tipo0 || b.tipo || '');
    $('zrT').innerHTML = mmss2(S.tTotal) + ' <span style="color:#8b96a1;font-size:22px">/ ' + mmss2(S.duracion) + '</span>';
    $('zrErg').textContent = bici() ? '● ERG' : S.auto ? '● sin bici (R)' : '● sin bici'; $('zrErg').style.color = bici() ? '#3ddc6b' : '#8b96a1';
    const obj = Math.round(objetivoAhora()); $('zrObj').textContent = b.libre ? 'libre' : obj;
    $('zrQueda').innerHTML = (S.pausa ? '<b style="color:#e3b341">EN PAUSA' + (S.pausaAuto ? ' · pedalea para seguir' : '') + '</b> · ' : '') + 'Quedan <b style="font-size:24px;color:#fff">' + mmss2(queda) + '</b> de ' + (m ? 'serie' : g.rec ? 'recuperación' : 'tramo');
    const w = vivoW(); $('zrW').textContent = w == null ? '—' : Math.round(w);
    const d = w == null || !obj ? null : (w - obj) / obj; $('zrWx').textContent = d == null ? '' : Math.abs(d) <= 0.05 ? 'en objetivo' : d < 0 ? 'por debajo' : 'por encima'; $('zrWx').style.color = d != null && Math.abs(d) <= 0.05 ? '#3ddc6b' : '#e6b450';
    const c = vivoC(), p = vivoP(); $('zrC').textContent = c ? Math.round(c) : '—'; { const oc = b.cad || null; const ok_ = oc && c && Math.abs(c - oc) <= 4; $('zrC').style.color = oc ? (ok_ ? '#3ddc6b' : '#ffd33d') : ''; $('zrCx').innerHTML = oc ? 'rpm · <b style="color:#fff;font-size:20px">objetivo ' + oc + '</b>' : 'rpm'; }   /* 21-dic: la cadencia objetivo del bloque */ $('zrP').textContent = p ? Math.round(p) : '—'; $('zrTss').textContent = Math.round(tss());
    const s2 = G[k + 1]; $('zrSig').innerHTML = s2 ? (s2.serie ? 'Serie ' + s2.serie : s2.rec ? 'Suave' : s2.tipo0 === 'Vuelta a la calma' ? 'Calma' : s2.p0 < g.p0 ? 'Baja' : 'Sube') + ' ' + Math.round(s2.dur / 60) + '′<br>' + (s2.libre ? 'libre' : Math.round(s2.p0 * F * S.sesgo / 100) + ' W') : 'Fin'; $('zrSigx').textContent = s2 ? (s2.rec ? 'recuperación' : s2.serie ? 'de ' + s2.nSer : '') : 'última';
    $('zrInt').textContent = S.sesgo + ' %'; $('zrPausaT').textContent = S.pausa ? '▶ Seguir' : '∎ Pausa';
    const cv = $('zrGraf'); if (!cv.clientWidth) return; const W = cv.width = cv.clientWidth * 2, H = cv.height = cv.clientHeight * 2, x = cv.getContext('2d');
    const dur = barras(x, W, H, B, F, { hasta: S.tTotal }) || S.duracion || 1; x.fillStyle = '#2a323c'; x.fillRect(0, H - 2, W, 2);
    { const pM = Math.max(1.2, ...B.map(b => Math.max(b.p0, b.p1))) * 1.08; let sv = null, i0 = false; x.beginPath(); S.pot.forEach(([t, w]) => { if (w == null) return; sv = sv == null ? w : sv + (w - sv) * 0.35; const X = t / dur * W, Y = H - sv / F / pM * H; i0 ? x.lineTo(X, Y) : (x.moveTo(X, Y), i0 = true); }); x.strokeStyle = '#c6f432'; x.lineWidth = 3.5; x.stroke(); }
    if (S.pulso.length > 1) { x.beginPath(); S.pulso.forEach(([t, p], i) => { const X = t / dur * W, Y = H - (p - 60) / 140 * H; i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.strokeStyle = '#e5534b'; x.lineWidth = 2.5; x.stroke(); }
    const X = S.tTotal / dur * W; x.fillStyle = '#fff'; x.fillRect(X - 2, 0, 4, H); }
  /* teclado (con la pantalla abierta manda ella) */
  addEventListener('keydown', ev => { if (!S.abierta) return; const k = ev.key;
    if (k === ' ' || k === 'p' || k === 'P') alternarPausa();
    else if (k === '-' || k === 'Subtract' || ev.code === 'BracketLeft') cambiarIntensidad(-2);
    else if (k === '+' || k === 'Add' || ev.code === 'BracketRight') cambiarIntensidad(2);
    else if (k === 's' || k === 'S') saltarBloque();
    else if (k === 'End') terminar();
    else if (k === 'Escape') descartar();
    else if (k === 'r' || k === 'R') { S.auto = !S.auto; aviso(S.auto ? '🤖 Pedaleas sin bici al objetivo (no se guarda nada)' : 'Pedaleo sin bici quitado', 2000); }
    else return; pintar(); ev.preventDefault(); ev.stopImmediatePropagation(); }, true);
  /* mandos: lo llama APARATOS.alPulsar del simulador cuando la pantalla está abierta */
  const LARGO = {};
  function mando(acc, pulsado) { if (!S.abierta) return false;
    /* 11-dic (Carlos: «al terminar con el botón izquierdo dejándolo pulsado no sale el circulito… que pone terminar»): el mismo círculo que en ruta, 2 s */
    if (acc === 'pausa') { const T = window.TERMINAR;
      if (pulsado) { clearTimeout(LARGO.p); LARGO.pHecho = false; if (T) { T.z = 8600; T.prueba = !S.reg.some(r => r.real); T.circulo('inicio'); }
        LARGO.p = setTimeout(() => { LARGO.pHecho = true; if (T) T.circulo('fin'); else aviso('✓ Terminando y guardando…', 1500); terminar(); setTimeout(() => { if (T) { T.z = null; T.prueba = null; } }, 1500); }, T ? 2000 : 3000); }
      else { clearTimeout(LARGO.p); if (!LARGO.pHecho) { if (T) { T.circulo('fuera'); T.z = null; T.prueba = null; } alternarPausa(); } LARGO.pHecho = false; } pintar(); return true; }
    if (acc === 'saltar') { const M = window.MANTENER; if (pulsado) { if (M) M.ini('⏭ Saltar bloque · mantén 2 s', 2000, () => { saltarBloque(); pintar(); }, 8700); else { clearTimeout(LARGO.s); LARGO.s = setTimeout(() => { saltarBloque(); pintar(); }, 2000); } } else { if (M) { if (M.soltar() === 'corto') aviso('Mantén 2 s el botón para saltar el bloque', 1500); } else clearTimeout(LARGO.s); } return true; }   /* 12-dic: se ve el círculo mientras lo mantienes */
    if (!pulsado) return true;
    if (acc === 'dif+' || acc === 'mas') cambiarIntensidad(2); else if (acc === 'dif-' || acc === 'menos') cambiarIntensidad(-2);
    else if (acc === 'B') alternarPausa(); else if (acc === 'Z') descartar();
    pintar(); return true; }
})();

/* 21-dic (Carlos: «en modo En ruta (ERG) no me avisa de los cambios de cadencia ni me enseña los mensajes de la sesión… solo cumplí 1 de los 7 minutos a 100 rpm»):
   CAD_SES, compartido por «En ruta» (index) y «Entrenar» (este fichero). Con los bloques de la sesión y el tiempo hecho:
   · 15 s antes de un bloque que cambia de cadencia, cartel grande («En 15 s: 1 minuto a 100 rpm») y lo dice el narrador; al empezarlo, «Ahora: 100 rpm».
   · los mensajes de la sesión (textevent), cuando toca (en Entrenar ya los saca ella: msgs:false).
   · objetivo(): la cadencia que pide el bloque de ahora, para el marcador (verde si vas a ±4 rpm, amarillo si no). */
window.CAD_SES = (function () {
  const st = { visto: new Set(), obj: null, tObj: 0, el: null, tFin: 0 };
  const dura = s => s >= 90 ? Math.round(s / 60) + ' minutos' : s >= 50 ? '1 minuto' : Math.round(s) + ' segundos';
  function cartel(html, ms, color) { let e = st.el; if (!e) { e = st.el = document.createElement('div'); e.id = 'cadSes';
      e.style.cssText = 'position:fixed;left:50%;top:26%;transform:translateX(-50%);z-index:99990;padding:18px 34px;border-radius:18px;font:800 38px "Barlow Condensed",system-ui,sans-serif;letter-spacing:.02em;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.45);pointer-events:none;max-width:80vw'; document.body.appendChild(e); }
    e.style.background = color || 'rgba(255,211,61,.96)'; e.style.color = '#111'; e.innerHTML = html; e.style.display = 'block'; st.tFin = Date.now() + ms; }
  setInterval(() => { if (st.el && st.el.style.display !== 'none' && Date.now() > st.tFin) st.el.style.display = 'none'; }, 300);
  const narra = t => { try { window.NARRADOR && NARRADOR.narrar('alta', t, 'cad:' + t); } catch (e) {} };
  function tick(clave, B, t, op) { op = op || {}; if (!B || !B.length) return; let t0 = 0, i = -1; for (let k = 0; k < B.length; k++) { if (t < t0 + B[k].dur) { i = k; break; } t0 += B[k].dur; }
    if (i < 0) { st.obj = null; return; } const b = B[i], tb = t - t0, queda = b.dur - tb, cb = b.cad || null;
    st.obj = cb; st.tObj = Date.now();
    if (op.msgs !== false) (b.msgs || []).forEach((m, j) => { const k = clave + '|m|' + i + '|' + j; if (!st.visto.has(k) && tb >= m.t && tb < m.t + 20) { st.visto.add(k); if (m.texto) { cartel('💬 ' + m.texto, 6000, 'rgba(198,244,50,.95)'); narra(m.texto); } } });
    const sig = B[i + 1]; if (sig) { const cs = sig.cad || null; if (cs !== cb && queda <= 15.5 && queda > 1) { const k = clave + '|pre|' + (i + 1); if (!st.visto.has(k)) { st.visto.add(k);
        const txt = cs ? 'En 15 s: ' + dura(sig.dur) + ' a ' + cs + ' rpm' : 'En 15 s: cadencia libre'; cartel('⏱ ' + txt, Math.min(15000, queda * 1000), 'rgba(255,211,61,.97)'); narra(txt.replace('En 15 s:', 'En quince segundos,').replace(' rpm', ' pedaladas por minuto')); } } }
    if (cb && tb < 3) { const k = clave + '|ya|' + i; if (!st.visto.has(k)) { st.visto.add(k); cartel('▶ Ahora: ' + cb + ' rpm · ' + dura(b.dur), 4000, 'rgba(61,220,107,.96)'); narra('Ahora, ' + cb + ' pedaladas por minuto'); } } }
  function objetivo() { return Date.now() - st.tObj < 2500 ? st.obj : null; }
  function reiniciar(clave) { for (const k of [...st.visto]) if (k.startsWith(clave + '|')) st.visto.delete(k); }
  return { tick, objetivo, reiniciar, cartel };
})();
