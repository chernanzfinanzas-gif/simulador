/* aparato-prueba-motor.js · 11-dic noche (Carlos: «un simulador de dispositivos para pruebas... un quinto dispositivo prueba, que dé datos de pulso,
   potencia que suba y baje (+ y −) y los botones de manetas y mandos Zwift bien dibujados»).
   Se enciende en la portada (paso de los aparatos). Hace de Kickr Bike, pulsómetro y los dos Zwift Play a la vez:
   · potencia: la pones con + y − (10 W); en ERG manda la sesión, como la Kickr; «parar pedales» la deja a 0;
   · pulso: sigue a la potencia poco a poco (unos 20 s), y + y − lo mueven 5 pulsaciones;
   · botones: los de la bici y los dos Play, dibujados; se pulsan con el ratón y se mantienen como los de verdad.
   NUNCA cuenta como salida de verdad: APARATOS.prueba = true hace que el registro marque real:false (ni .fit, ni Intervals, ni historial). */
(function () {
  const A = window.APARATOS; if (!A) return;
  const P = window.APARATO_PRUEBA = { on: false, w: 120, pedal: true, hrOff: 0, hr: 70, plegado: false };
  const orig = { biciLista: A.biciLista, potenciaViva: A.potenciaViva, vatiosFijos: A.vatiosFijos, pendiente: A.pendiente, estado: null };
  const PAPELES = ['bici', 'pulso', 'playI', 'playD'];
  const ponEstado = (k, t) => { A.estado[k] = t; try { A.alEstado(k, t); } catch (e) {} };
  A.vatiosFijos = w => { if (P.on) { A.ergW = w; return; } return orig.vatiosFijos(w); };
  A.pendiente = (g, f, v, cw) => { if (P.on) { A.ergW = null; A.pendPrueba = g; return; } return orig.pendiente(g, f, v, cw); };
  A.biciLista = () => P.on || orig.biciLista();
  A.potenciaViva = () => P.on || orig.potenciaViva();
  const st = document.createElement('style'); st.textContent = `
#aparatoPrueba{position:fixed;left:16px;bottom:64px;z-index:9500;width:410px;background:rgba(17,22,29,.96);border:1px solid #3a2f12;border-radius:14px;font:600 13px Inter,system-ui,sans-serif;color:#e9edf1;box-shadow:0 8px 30px rgba(0,0,0,.45);user-select:none}
#aparatoPrueba[hidden]{display:none}
#aparatoPrueba .cab{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid #2a2310;cursor:move;color:#f1d36b;letter-spacing:.08em;font-size:12px}
#aparatoPrueba .cab span{flex:1}
#aparatoPrueba .x{cursor:pointer;padding:2px 8px;border-radius:6px;background:#2b3540;color:#c5ccd3;letter-spacing:0}
#aparatoPrueba .cuerpo{padding:10px 12px 12px;display:flex;flex-direction:column;gap:10px}
#aparatoPrueba.plegado .cuerpo{display:none}
#aparatoPrueba .fila{display:flex;align-items:center;gap:8px}
#aparatoPrueba .fila .et{width:74px;font-size:11px;letter-spacing:.1em;color:#9aa6b2}
#aparatoPrueba .val{min-width:84px;text-align:center;font:700 22px 'Barlow Condensed','Arial Narrow',sans-serif}
#aparatoPrueba .bt{white-space:nowrap;cursor:pointer;padding:5px 10px;border-radius:8px;border:1px solid #39434e;background:#1a2128;font-weight:700}
#aparatoPrueba .bt:active,#aparatoPrueba .bt.on{background:#c6f432;color:#0d1014;border-color:#c6f432}
#aparatoPrueba .nota{font-size:11px;color:#9aa6b2}
#aparatoPrueba .mandos{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#aparatoPrueba .mando{border:1px solid #232a33;border-radius:10px;padding:6px;background:#12161b}
#aparatoPrueba .mando .tt{font-size:10px;letter-spacing:.12em;color:#9aa6b2;margin-bottom:4px;text-align:center}
#aparatoPrueba .bo{cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;border-radius:8px;border:1px solid #39434e;background:#1a2128;padding:3px 2px;min-height:30px;line-height:1.1}
#aparatoPrueba .bo b{font-size:12px}#aparatoPrueba .bo i{font-style:normal;font-size:9.5px;color:#9aa6b2;font-weight:500}
#aparatoPrueba .bo.on{background:#c6f432;border-color:#c6f432;color:#0d1014}#aparatoPrueba .bo.on i{color:#0d1014}
#aparatoPrueba .g3{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
#aparatoPrueba .g2{display:grid;grid-template-columns:repeat(2,1fr);gap:3px;margin-top:3px}
#aparatoPrueba kbd{font:800 9.5px Inter,sans-serif;padding:0 4px;border-radius:4px;background:#2b3540;color:#e9edf1;margin-left:3px;vertical-align:1px}#aparatoPrueba .bo.on kbd{background:#0d1014;color:#c6f432}#aparatoPrueba .x.on{background:#c6f432;color:#0d1014}
#aparatoPrueba .redondo{border-radius:50%;min-height:34px}
#aparatoPrueba .cY{border-color:#5ab4e6}#aparatoPrueba .cY b{color:#5ab4e6}#aparatoPrueba .cA{border-color:#5cc95c}#aparatoPrueba .cA b{color:#5cc95c}#aparatoPrueba .cB{border-color:#d9479a}#aparatoPrueba .cB b{color:#d9479a}#aparatoPrueba .cZ{border-color:#f0883e}#aparatoPrueba .cZ b{color:#f0883e}#aparatoPrueba .bo.on b{color:#0d1014}`;
  document.head.appendChild(st);
  /* cada botón: [acción, origen, nombre del botón, para qué sirve en ruta] */
  /* 11-dic noche (Carlos: «identificar cada punto con una tecla del teclado para la evaluación»): cada mando, su tecla (por posición, vale con cualquier teclado).
     Mano izquierda = maneta y Play izquierdos; mano derecha = los derechos; flechas = cruceta; Y G H B = el rombo Y Z A B. F8 lo activa y lo quita. */
  const TECLAS = { KeyQ: ['pausa', 'bici'], KeyW: ['abajoI', 'bici'], KeyE: ['dif-', 'bici'], KeyS: ['mas', 'bici'], KeyD: ['menos', 'bici'], KeyX: ['frenoI', 'bici'],
    KeyP: ['saltar', 'bici'], KeyO: ['abajoD', 'bici'], KeyI: ['dif+', 'bici'], KeyK: ['mas', 'bici'], KeyL: ['menos', 'bici'], KeyM: ['frenoD', 'bici'],
    ArrowUp: ['arr', 'play'], ArrowDown: ['ab', 'play'], ArrowLeft: ['izq', 'play'], ArrowRight: ['der', 'play'], KeyC: ['encI', 'play'], KeyV: ['palaI', 'play'], KeyF: ['latI', 'play'],
    KeyY: ['Y', 'play'], KeyA: ['A', 'play'], KeyB: ['B', 'play'], KeyZ: ['Z', 'play'], KeyN: ['encD', 'play'], KeyH: ['palaD', 'play'], KeyU: ['latD', 'play'] };   /* 11-dic noche (Carlos: «me va a costar YZAB y YHBG»): el Play derecho con sus propias letras */
  const NOMBRE_T = k => ({ Semicolon: 'Ñ', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→' })[k] || k.replace('Key', '');
  const b = (acc, org, n, f, cl, k) => '<div class="bo' + (cl ? ' ' + cl : '') + '" data-acc="' + acc + '" data-org="' + org + '"' + (k ? ' data-k="' + k + '"' : '') + '><b>' + n + (k ? ' <kbd>' + NOMBRE_T(k) + '</kbd>' : '') + '</b>' + (f ? '<i>' + f + '</i>' : '') + '</div>';
  const vacio = '<div></div>';
  const html = '<div class="cab"><span>🧪 APARATO DE PRUEBA</span><div class="x" data-x="teclado" id="apTec">⌨ F8</div><div class="x" data-x="fuera" id="apFuera" title="Abrir el panel en otra ventana (para llevarlo a otro monitor)">⧉</div><div class="x" data-x="plegar">▾</div><div class="x" data-x="apagar">✕ Apagar</div></div><div class="cuerpo">'
    + '<div class="fila"><span class="et">POTENCIA</span><div class="bt" data-x="w-">− 10</div><div class="val" id="apW">120 W</div><div class="bt" data-x="w+">+ 10</div><div class="bt" data-x="pedal" id="apPedal">⏸ Parar</div></div>'
    + '<div class="nota" id="apModo">Libre: pedaleas a los vatios que pongas</div>'
    + '<div class="fila"><span class="et">PULSO</span><div class="bt" data-x="p-">− 5</div><div class="val" id="apP">70 ppm</div><div class="bt" data-x="p+">+ 5</div></div>'
    + '<div class="mandos">'
    + '<div class="mando"><div class="tt">KICKR · MANETA IZQ.</div><div class="g2" style="margin-top:0">' + b('pausa', 'bici', '1A', 'pausa · 2 s fin', '', 'KeyQ') + b('abajoI', 'bici', '1B', 'pasar · 2 s relevos', '', 'KeyW') + '</div><div class="g2">' + b('dif-', 'bici', '3 pulgar', 'carril · 2 s vuelta', '', 'KeyE') + b('frenoI', 'bici', '4 freno', 'frenar', '', 'KeyX') + '</div><div class="g2">' + b('mas', 'bici', '2 leva ▲', 'plato + · Entr. +2 %', '', 'KeyS') + b('menos', 'bici', '2 leva ▼', 'plato − · Entr. −2 %', '', 'KeyD') + '</div></div>'
    + '<div class="mando"><div class="tt">KICKR · MANETA DCHA.</div><div class="g2" style="margin-top:0">' + b('saltar', 'bici', '1A', 'grabar · 2 s saltar', '', 'KeyP') + b('abajoD', 'bici', '1B', 'cámara', '', 'KeyO') + '</div><div class="g2">' + b('dif+', 'bici', '3 pulgar', 'carril · 2 s vuelta', '', 'KeyI') + b('frenoD', 'bici', '4 freno', 'frenar', '', 'KeyM') + '</div><div class="g2">' + b('mas', 'bici', '2 leva ▲', 'piñón + · Entr. +2 %', '', 'KeyK') + b('menos', 'bici', '2 leva ▼', 'piñón − · Entr. −2 %', '', 'KeyL') + '</div></div>'
    + '<div class="mando"><div class="tt">ZWIFT PLAY IZQ.</div><div class="g3">' + vacio + b('arr', 'play', '▲', '', '', 'ArrowUp') + vacio + b('izq', 'play', '◀', '', '', 'ArrowLeft') + vacio + b('der', 'play', '▶', '', '', 'ArrowRight') + vacio + b('ab', 'play', '▼', '', '', 'ArrowDown') + vacio + '</div>'
    + '<div class="g2">' + b('latI', 'play', 'Lateral', 'seguir a…', '', 'KeyF') + b('encI', 'play', 'Encendido', 'beber', '', 'KeyC') + b('palaI', 'play', 'Paleta', 'zoom', '', 'KeyV') + '</div></div>'
    + '<div class="mando"><div class="tt">ZWIFT PLAY DCHO.</div><div class="g3">' + vacio + b('Y', 'play', 'Y', 'menú · 2 s ayuda', 'redondo cY', 'KeyY') + vacio + b('Z', 'play', 'Z', 'limpiar · cerrar', 'redondo cZ', 'KeyZ') + vacio + b('A', 'play', 'A', 'órdenes · elegir', 'redondo cA', 'KeyA') + vacio + b('B', 'play', 'B', 'mapa · elegir', 'redondo cB', 'KeyB') + vacio + '</div>'
    + '<div class="g2">' + b('latD', 'play', 'Lateral', 'clasificación', '', 'KeyU') + b('encD', 'play', 'Encendido', 'barrita', '', 'KeyN') + b('palaD', 'play', 'Paleta', 'zoom', '', 'KeyH') + '</div></div>'
    + '</div><div class="nota" id="apTecN"></div><div class="nota">Nada de lo que hagas con este aparato se guarda como entreno.</div></div>';
  const D = document.createElement('div'); D.id = 'aparatoPrueba'; D.hidden = true; D.innerHTML = html;
  const montar = () => { if (!D.isConnected) document.body.appendChild(D); }; if (document.body) montar(); else addEventListener('DOMContentLoaded', montar);   /* se carga en la cabecera: el panel entra cuando hay página */
  const $ = id => D.querySelector('#' + id);
  /* botones de mando: se pulsan al bajar el ratón y se sueltan al subirlo (así se pueden mantener 2 s) */
  let apretado = null;
  /* 12-dic: el aparato también hace de cambio, como la Kickr: leva izquierda = plato, leva derecha = piñón (▲ más duro, ▼ más blando);
     deja la posición en APARATOS.marcha igual que la bici (plato 0 = pequeño, piñón 0 = el más blando) y la casilla MARCHA la traduce */
  const LEVA_P = { KeyS: ['plato', 1], KeyD: ['plato', -1], KeyK: ['pinon', 1], KeyL: ['pinon', -1] };
  function cambiarMarcha(code) { const l = LEVA_P[code], m = A.marcha; if (!l || !m || !P.on) return; const n = m.n || 13;
    if (l[0] === 'plato') m.plato = Math.max(0, Math.min(1, m.plato + l[1])); else m.pinon = Math.max(0, Math.min(n - 1, m.pinon + l[1])); m.t = Date.now(); }
  const mandar = (acc, org, si) => { if (acc === 'palaI' || acc === 'palaD') A.pala[acc === 'palaI' ? 'I' : 'D'] = si ? 1 : 0; else try { A.alPulsar(acc, si, org); } catch (e) {} };
  const soltar = () => { if (!apretado) return; const { acc, org, el } = apretado; apretado = null; el.classList.remove('on'); mandar(acc, org, false); };
  D.addEventListener('pointerdown', ev => { const el = ev.target.closest('.bo'); if (!el) return; ev.preventDefault(); ev.stopPropagation(); soltar();
    const acc = el.dataset.acc, org = el.dataset.org; apretado = { acc, org, el }; el.classList.add('on'); cambiarMarcha(el.dataset.k); mandar(acc, org, true); });
  /* el teclado de mandos: mantener la tecla = mantener el botón; con F8 vuelven las teclas normales de la app */
  P.teclado = true; const TEC_ABAJO = new Set();
  const OTRAS = { '+': () => { P.w = Math.min(1500, P.w + 10); }, '-': () => { P.w = Math.max(0, P.w - 10); }, PageUp: () => { P.hrOff += 5; }, PageDown: () => { P.hrOff -= 5; }, '0': () => { P.pedal = !P.pedal; } };
  const tecAbajo = ev => { if (!P.on) return;
    if (ev.key === 'F8') { ev.preventDefault(); ev.stopImmediatePropagation(); if (!ev.repeat) { P.teclado = !P.teclado; pintar(); } return; }
    if (!P.teclado || ev.ctrlKey || ev.altKey || ev.metaKey) return;
    const t = TECLAS[ev.code], o = !t && (OTRAS[ev.key] || OTRAS[ev.code]); if (!t && !o) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); if (ev.repeat) return;
    if (o) { o(); pintar(); return; }
    TEC_ABAJO.add(ev.code); const el = D.querySelector('[data-k="' + ev.code + '"]'); if (el) el.classList.add('on'); cambiarMarcha(ev.code); mandar(t[0], t[1], true); };
  const tecArriba = ev => { if (!TEC_ABAJO.has(ev.code)) return; ev.preventDefault(); ev.stopImmediatePropagation(); TEC_ABAJO.delete(ev.code);
    const t = TECLAS[ev.code], el = D.querySelector('[data-k="' + ev.code + '"]'); if (el) el.classList.remove('on'); if (t) mandar(t[0], t[1], false); };
  addEventListener('keydown', tecAbajo, true); addEventListener('keyup', tecArriba, true);
  const soltarTeclas = () => { for (const c of TEC_ABAJO) { const t = TECLAS[c]; if (t) mandar(t[0], t[1], false); const el = D.querySelector('[data-k="' + c + '"]'); if (el) el.classList.remove('on'); } TEC_ABAJO.clear(); };
  addEventListener('blur', soltarTeclas);
  addEventListener('pointerup', soltar); addEventListener('blur', soltar);
  D.addEventListener('click', ev => { const x = ev.target.closest('[data-x]'); if (!x) return; ev.stopPropagation(); const k = x.dataset.x;
    if (k === 'w+') P.w = Math.min(1500, P.w + 10); else if (k === 'w-') P.w = Math.max(0, P.w - 10);
    else if (k === 'p+') P.hrOff += 5; else if (k === 'p-') P.hrOff -= 5;
    else if (k === 'pedal') P.pedal = !P.pedal;
    else if (k === 'plegar') { P.plegado = !P.plegado; D.classList.toggle('plegado', P.plegado); x.textContent = P.plegado ? '▸' : '▾'; }
    else if (k === 'apagar') { apagar(); return; }
    else if (k === 'teclado') P.teclado = !P.teclado;
    else if (k === 'fuera') { P.vent ? devolver() : sacar(); return; }
    pintar(); });
  /* arrastrar por la cabecera */
  D.querySelector('.cab').addEventListener('pointerdown', ev => { if (ev.target.closest('[data-x]') || P.vent) return; const r = D.getBoundingClientRect(), dx = ev.clientX - r.left, dy = ev.clientY - r.top;
    const mv = e => { D.style.left = Math.max(0, Math.min(innerWidth - r.width, e.clientX - dx)) + 'px'; D.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - dy)) + 'px'; D.style.bottom = 'auto'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
  /* 12-dic (Carlos: «la ventana con los botones no sale de la ventana, ¿se podría llevar a otro monitor?»): el panel se muda a una ventana propia
     que se arrastra al otro monitor; los botones y el teclado siguen mandando al simulador. Al cerrarla, el panel vuelve a la app. */
  function sacar() { const w = open('', 'aparatoPruebaVentana', 'popup=yes,width=440,height=660'); if (!w) { try { aviso('El navegador no deja abrir la ventana: permite las ventanas emergentes de esta web'); } catch (e) {} return; }
    w.document.title = '🧪 Aparato de prueba · simulador'; w.document.body.innerHTML = ''; w.document.body.style.cssText = 'margin:0;background:#0d1014';
    const st2 = w.document.createElement('style'); st2.textContent = st.textContent + '#aparatoPrueba{position:static!important;width:auto!important;border-radius:0!important;box-shadow:none!important;min-height:100vh}#aparatoPrueba .cab{cursor:default}'; w.document.head.appendChild(st2);
    w.document.body.appendChild(w.document.adoptNode(D)); D.classList.remove('plegado'); P.plegado = false;
    w.addEventListener('keydown', tecAbajo, true); w.addEventListener('keyup', tecArriba, true); w.addEventListener('pointerup', soltar); w.addEventListener('blur', () => { soltar(); soltarTeclas(); });
    w.addEventListener('pagehide', () => setTimeout(devolver, 0)); P.vent = w; pintar(); }
  function devolver() { const w = P.vent; P.vent = null; soltar(); soltarTeclas(); if (D.ownerDocument !== document) document.body.appendChild(document.adoptNode(D));
    D.style.left = '16px'; D.style.top = ''; D.style.bottom = '64px'; D.hidden = !P.on; try { if (w && !w.closed) w.close(); } catch (e) {} pintar(); }
  addEventListener('pagehide', () => { try { if (P.vent && !P.vent.closed) P.vent.close(); } catch (e) {} });
  function pintar() { $('apFuera').textContent = P.vent ? '⧉ Volver' : '⧉'; $('apFuera').title = P.vent ? 'Devolver el panel a la app' : 'Abrir el panel en otra ventana (para llevarlo a otro monitor)'; const erg = A.ergW != null; $('apTec').classList.toggle('on', P.teclado); $('apTec').textContent = '⌨ ' + (P.teclado ? 'Teclas: mandos' : 'Teclas: app') + ' · F8';
    $('apTecN').textContent = P.teclado ? 'Teclado = mandos · potencia + y − · pulso Fn + ↑ / ↓ (RePág / AvPág) · 0 parar o pedalear · con «Teclas: mandos», W y H son botones del mando (F8 las devuelve: W webcam, H ayuda) · G graba' : 'Teclado normal de la app (F8 para usarlo como mandos)'; $('apW').textContent = (P.pedal ? (erg ? A.ergW : P.w) : 0) + ' W'; $('apP').textContent = Math.round(P.hr) + ' ppm';
    $('apPedal').textContent = P.pedal ? '⏸ Parar' : '▶ Pedalear'; $('apPedal').classList.toggle('on', !P.pedal);
    $('apModo').textContent = !P.pedal ? 'Parado: no pedaleas' : erg ? 'ERG: la sesión pone ' + A.ergW + ' W (como la Kickr; + y − no cuentan)' : 'Libre: pedaleas a los vatios que pongas'; }
  /* los datos, 4 veces por segundo, por el mismo sitio que los de la bici y el pulsómetro */
  let reloj = null;
  function paso() { const v = A.vivo, erg = A.ergW != null, base = P.pedal ? (erg ? A.ergW : P.w) : 0, ahora = Date.now();
    v.w = base > 0 ? Math.max(0, Math.round(base + (Math.random() * 6 - 3))) : 0; v.c = base > 0 ? 84 + Math.round(Math.random() * 4) : 0; v.tW = ahora;
    const obj = 62 + base * 0.5 + P.hrOff; P.hr += (obj - P.hr) * 0.0125; v.hr = Math.max(40, Math.round(P.hr)); v.tP = ahora; v.p = v.hr; pintar(); }
  function encender() { if (P.on) return; P.on = true; A.prueba = true; window.SIN_BICI = false; orig.estado = Object.assign({}, A.estado); P.hr = 62 + P.hrOff;
    PAPELES.forEach(k => ponEstado(k, '🧪 Prueba')); A.marcha = { plato: 1, pinon: 6, n: 13, t: Date.now(), prueba: true }; D.hidden = false; clearInterval(reloj); reloj = setInterval(paso, 250); paso();
    try { sessionStorage.setItem('simulador-aparato-prueba', '1'); } catch (e) {} A.log('Aparato de prueba encendido'); }
  function apagar() { if (!P.on) return; if (P.vent) devolver(); soltar(); P.on = false; A.prueba = false; A.ergW = null; clearInterval(reloj); reloj = null; D.hidden = true;
    const v = A.vivo; v.w = 0; v.c = 0; v.tW = 0; v.hr = 0; v.tP = 0; if (A.marcha && A.marcha.prueba) A.marcha = null; PAPELES.forEach(k => ponEstado(k, orig.estado && orig.estado[k] && orig.estado[k] !== '🧪 Prueba' ? orig.estado[k] : 'sin conectar'));
    try { sessionStorage.removeItem('simulador-aparato-prueba'); } catch (e) {} A.log('Aparato de prueba apagado'); }
  Object.assign(P, { encender, apagar, alternar: () => P.on ? apagar() : encender() });
  try { if (sessionStorage.getItem('simulador-aparato-prueba') === '1') setTimeout(encender, 500); } catch (e) {}   /* sigue encendido si recargas la página */
})();
