/* grabar-motor.js · GB1 · 12-dic-2026 (Carlos: «hay que poner hueco de webcam y ver cómo gestionar lo de la grabación»)
   Copiado del simulador viejo (v120 webcam, v108–v120 grabar la pestaña con micrófono, v177 OBS por WebSocket, v202 webcam apagada al abrir).
   - Webcam: ventana #hCam del panel (arriba a la derecha, 16:9), W o menú Y. 🔁 cambia de cámara y la recuerda (simulador-camara-id, la misma clave del viejo).
   - Grabar: G (o menú Y, o toque corto del botón de arriba de la maneta derecha).
       · Con OBS configurado en Ajustes → graba OBS (ToggleRecord).
       · Si no → Chrome graba la pestaña entera con tu micrófono (.webm a Descargas). El permiso se pide UNA vez por sesión.
       · Desde el mando, si Chrome aún no tiene la pestaña compartida, solo puede grabar el 3D (Chrome exige una tecla o un clic). Mayús+G: solo el 3D.
   - Al terminar la salida: se para la grabación (también la de OBS si la empezó la app) y se apaga la webcam (diseño del 22-nov). */
(() => {
  const $ = id => document.getElementById(id);
  const aviso = t => { try { window.GRUPO_AVISO ? GRUPO_AVISO(t) : console.log(t); } catch (e) { console.log(t); } };   /* GRUPO_AVISO = el aviso de pantalla (avisoVuelta) */
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };

  /* ---------- OBS (v177 del viejo, igual) ---------- */
  const OBS = { conf() { try { return JSON.parse(localStorage.getItem('simulador-obs') || 'null'); } catch (e) { return null; } }, estado: '', nuestra: false };
  async function obsPedir(tipo, datos) { const c = OBS.conf(); if (!c || !c.host) throw new Error('sin configurar');
    const sha = async s => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))));
    return new Promise((ok, mal) => { let ws; const fin = (f, x) => { clearTimeout(tm); try { ws.close(); } catch (e) {} f(x); };
      const tm = setTimeout(() => fin(mal, new Error('OBS no contesta (¿está abierto?)')), 5000);
      try { ws = new WebSocket('ws://' + c.host.replace(/^wss?:\/\//, '')); } catch (e) { fin(mal, e); return; }
      ws.onerror = () => fin(mal, new Error('no conecta con ' + c.host + ' (¿OBS abierto y WebSocket activado?)'));
      ws.onmessage = async ev => { const m = JSON.parse(ev.data);
        if (m.op === 0) { const id = { rpcVersion: 1 }; if (m.d.authentication) { if (!c.clave) { fin(mal, new Error('OBS pide contraseña')); return; } id.authentication = await sha(await sha(c.clave + m.d.authentication.salt) + m.d.authentication.challenge); } ws.send(JSON.stringify({ op: 1, d: id })); }
        else if (m.op === 2) ws.send(JSON.stringify({ op: 6, d: { requestType: tipo, requestId: 'k' + Date.now(), requestData: datos || {} } }));
        else if (m.op === 7) { if (m.d.requestStatus && m.d.requestStatus.result) fin(ok, m.d.responseData || {}); else fin(mal, new Error((m.d.requestStatus && m.d.requestStatus.comment) || 'OBS dijo que no')); } };
      ws.onclose = e => { if (e.code === 4009) fin(mal, new Error('contraseña de OBS incorrecta')); }; }); }
  async function obsGrabar() { try { const r = await obsPedir('ToggleRecord'); OBS.nuestra = !!r.outputActive; OBS.t0 = r.outputActive ? performance.now() : 0; aviso(r.outputActive ? '⏺ OBS grabando' : '⏹ OBS: grabación parada y guardada'); }
    catch (e) { aviso('⚠ OBS: ' + e.message); } }
  async function obsProbar() { try { const r = await obsPedir('GetRecordStatus'); OBS.estado = 'ok'; aviso('OBS conectado' + (r.outputActive ? ' · está grabando' : ' · listo para grabar')); return true; }
    catch (e) { OBS.estado = /contraseña/.test(e.message) ? 'contraseña mal' : /contesta/.test(e.message) ? 'no contesta' : 'no conecta'; aviso('⚠ OBS: ' + e.message); return false; } }

  /* ---------- señal ● REC (se ve aunque la webcam esté apagada) ---------- */
  function rec() { let R = $('recSim'); if (!R) { R = document.createElement('div'); R.id = 'recSim'; R.style.cssText = 'position:fixed;top:6px;right:10px;z-index:1700;color:#ff5555;font:700 13px Inter,system-ui,sans-serif;text-shadow:0 1px 3px #000;pointer-events:none;display:none'; document.body.appendChild(R); } return R; }
  setInterval(() => { const R = rec(), t0 = grab.rec ? grab.t0 : OBS.nuestra ? OBS.t0 : 0, B = $('hGrabB'), C = $('hCamB'), conB = B && B.offsetParent !== null;   /* 12-dic: con el botón ⏺ en pantalla, el tiempo va en el botón */
    if (B) { B.innerHTML = t0 ? '⏹ Parar ' + mmss((performance.now() - t0) / 1000) + (grab.rec ? (grab.pestana ? '' : ' · 3D') : ' · OBS') : '⏺ Grabar <kbd>G</kbd>'; B.style.background = t0 ? '#c62828' : '#2b3540'; }
    if (C) { C.innerHTML = cam.flujo ? '📷 Apagar <kbd>W</kbd>' : '📷 Webcam <kbd>W</kbd>'; C.style.background = cam.flujo ? '#3d4a24' : '#2b3540'; }
    if (!t0 || conB) { R.style.display = 'none'; return; }
    R.style.display = 'block'; R.textContent = '● REC ' + (grab.rec ? (grab.pestana ? '' : '3D ') : 'OBS ') + mmss((performance.now() - t0) / 1000); }, 500);

  /* ---------- grabar con Chrome (v108–v120 del viejo) ---------- */
  const grab = { rec: null, trozos: [], t0: 0 };
  function guardarGrabacion() { const mp4 = /mp4/.test(grab.tipo || ''), blob = new Blob(grab.trozos, { type: mp4 ? 'video/mp4' : 'video/webm' }), a = document.createElement('a'), f = new Date(), d2 = n => String(n).padStart(2, '0');
    if (!blob.size) { if (grab.flujo) grab.flujo.getTracks().forEach(t => { if (!(grab.pantalla && grab.pantalla.getTracks().includes(t))) t.stop(); }); grab.flujo = null; if (grab.audio) { grab.audio.mic.getTracks().forEach(t => t.stop()); try { grab.audio.ac.close(); } catch (e) {} grab.audio = null; } grab.rec = null; aviso('Grabación demasiado corta: no se guarda'); return; }   /* 12-dic: parada al instante = vídeo vacío */
    a.href = URL.createObjectURL(blob); a.download = 'simulador ' + (usuario() === 'carlos' ? '' : usuario() + ' ') + f.getFullYear() + '-' + d2(f.getMonth() + 1) + '-' + d2(f.getDate()) + ' ' + d2(f.getHours()) + '-' + d2(f.getMinutes()) + (mp4 ? '.mp4' : '.webm');
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    if (grab.flujo) grab.flujo.getTracks().forEach(t => { if (!(grab.pantalla && grab.pantalla.getTracks().includes(t))) t.stop(); }); grab.flujo = null;
    if (grab.audio) { grab.audio.mic.getTracks().forEach(t => t.stop()); try { grab.audio.ac.close(); } catch (e) {} grab.audio = null; }
    grab.rec = null; aviso('🎬 Vídeo guardado en Descargas (' + (blob.size / 1e6).toFixed(1).replace('.', ',') + ' MB)'); }
  /* tu micrófono se graba con el vídeo para ir comentando */
  async function conMicro(flujo) { try {
      const mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      const ac = new AudioContext(), dest = ac.createMediaStreamDestination(); try { await ac.resume(); } catch (e) {}
      if (ac.state !== 'running') { mic.getTracks().forEach(t => t.stop()); throw new Error('el mezclador de audio no arranca'); }
      if (flujo.getAudioTracks().length) ac.createMediaStreamSource(new MediaStream(flujo.getAudioTracks())).connect(dest);
      ac.createMediaStreamSource(mic).connect(dest); grab.audio = { mic, ac };
      return new MediaStream([...flujo.getVideoTracks(), ...dest.stream.getAudioTracks()]); }
    catch (e) { aviso('Sin micrófono: el vídeo va sin tu voz'); return flujo; } }
  function empezarGrabacion(flujo, pestana) {
    /* 20-nov (viejo): la pantalla entera en .mp4 salía con franjas de colores (fallo de Chrome); en .webm sale bien */
    grab.tipo = (pestana ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm;codecs=vp9', 'video/webm'] : ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm']).find(t => MediaRecorder.isTypeSupported(t));
    grab.trozos = []; grab.pestana = pestana; grab.flujo = flujo;
    grab.rec = new MediaRecorder(flujo, { mimeType: grab.tipo, videoBitsPerSecond: pestana ? 10000000 : 6000000 });
    grab.rec.ondataavailable = e => { if (e.data && e.data.size) grab.trozos.push(e.data); };
    grab.rec.onstop = guardarGrabacion;
    if (grab.fuente) grab.fuente.getVideoTracks()[0].onended = () => { if (grab.rec && grab.rec.state !== 'inactive') grab.rec.stop(); if (grab.pantalla === grab.fuente) grab.pantalla = null; };   /* si paras desde la barra de Chrome */
    grab.rec.start(1000); grab.t0 = performance.now(); aviso(pestana ? '⏺ Grabando la pantalla entera' : '⏺ Grabando solo el 3D'); }
  function lienzo3d() { let m = null, a = 0; for (const c of document.querySelectorAll('canvas')) { if (c.closest('#hud3d')) continue; const s = c.width * c.height; if (s > a && c.offsetParent !== null) { a = s; m = c; } } return m; }
  async function grabarLienzo3d() { if (grab.rec) { grab.rec.stop(); return; } const c = lienzo3d(); if (!c) { aviso('No encuentro el 3D para grabarlo'); return; }
    const fl = c.captureStream(30); grab.fuente = fl; empezarGrabacion(await conMicro(fl), false); }
  async function grabarChrome(soloTres) {
    if (grab.rec) { grab.rec.stop(); return; }
    if (typeof MediaRecorder === 'undefined') { aviso('La grabación necesita Chrome o Edge'); return; }
    if (soloTres) { grabarLienzo3d(); return; }
    /* 20-nov (viejo, Carlos: «molesta mucho el permiso»): la pestaña se pide UNA vez por sesión; las siguientes veces se reutiliza, también desde el mando */
    const viva = grab.pantalla && grab.pantalla.getVideoTracks()[0] && grab.pantalla.getVideoTracks()[0].readyState === 'live';
    if (viva) { grab.fuente = grab.pantalla; empezarGrabacion(await conMicro(new MediaStream(grab.pantalla.getVideoTracks())), true); return; }
    const pulsado = !navigator.userActivation || navigator.userActivation.isActive;
    if (pulsado && navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
      try { const flujo = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30, displaySurface: 'browser' }, audio: false, preferCurrentTab: true, selfBrowserSurface: 'include', surfaceSwitching: 'exclude' });
        grab.pantalla = flujo; grab.fuente = flujo; empezarGrabacion(await conMicro(new MediaStream(flujo.getVideoTracks())), true); return; }
      catch (e) { if (e && e.name === 'NotAllowedError') { aviso('Grabación cancelada'); return; } console.log('Grabar pestaña: ' + e.message + ' · grabo solo el 3D'); } }
    else aviso('Desde el mando solo se graba el 3D la primera vez; pulsa G en el teclado para grabarlo todo');
    grabarLienzo3d(); }
  /* cierra la captura de la pestaña para que Chrome quite su aviso «Compartiendo esta pestaña» */
  function cerrarCaptura() { if (grab.rec && grab.pestana) return; if (grab.pantalla) { grab.pantalla.getTracks().forEach(t => t.stop()); grab.pantalla = null; } }
  addEventListener('pagehide', () => { if (grab.pantalla) grab.pantalla.getTracks().forEach(t => t.stop()); });

  /* 12-dic: mientras Chrome está pidiendo la pantalla, la cámara u OBS, otra pulsación no hace nada (antes abría dos peticiones y el vídeo salía vacío) */
  let ocupado = false; const unaVez = f => async (...a) => { if (ocupado) { aviso('Un momento…'); return; } ocupado = true; try { await f(...a); } finally { ocupado = false; } };
  const grabar = unaVez(async soloTres => { const c = OBS.conf(); if (c && c.host && !soloTres) { await obsGrabar(); return; } await grabarChrome(soloTres); });
  const grabando = () => !!grab.rec || OBS.nuestra;

  /* ---------- webcam (v120/v122/v202 del viejo) ---------- */
  const cam = { flujo: null };
  async function encenderCamara() { const W = $('hCam'), V = $('hCamV'); if (!W || !V) { aviso('La webcam sale al rodar'); return; }
    try { let id = null; try { id = localStorage.getItem('simulador-camara-id'); } catch (e) {}
      const v = { width: { ideal: 1280 }, height: { ideal: 720 } }; if (id) v.deviceId = { exact: id }; else v.facingMode = 'user';
      try { cam.flujo = await navigator.mediaDevices.getUserMedia({ video: v, audio: false }); }
      catch (e) { if (!id) throw e; delete v.deviceId; cam.flujo = await navigator.mediaDevices.getUserMedia({ video: v, audio: false }); }   /* la elegida no está enchufada: la que haya */
      const tr = cam.flujo.getVideoTracks()[0], N = $('hCamNom'); if (N) { N.textContent = tr ? tr.label : ''; N.style.opacity = 1; setTimeout(() => { N.style.opacity = 0; }, 3000); }
      V.srcObject = cam.flujo; W.style.display = 'block'; aviso('📷 Webcam encendida'); }
    catch (e) { cam.flujo = null; aviso('⚠ No he podido encender la webcam (' + e.message + '). Revisa el permiso de cámara de Chrome; si OBS la está usando, Chrome no puede abrirla a la vez'); } }
  function apagarCamara() { if (cam.flujo) cam.flujo.getTracks().forEach(t => t.stop()); cam.flujo = null; const V = $('hCamV'), W = $('hCam'); if (V) V.srcObject = null; if (W) W.style.display = 'none'; }
  const alternarCamara = unaVez(async () => { if (cam.flujo) { apagarCamara(); aviso('📷 Webcam apagada'); } else await encenderCamara(); });
  /* 🔁 pasa a la siguiente cámara (portátil, Trust USB…) y la recuerda */
  const otraCamara = unaVez(async () => { const lista = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    if (lista.length < 2) { aviso('Solo veo una cámara. ¿Está enchufada la otra?'); return; }
    const actual = cam.flujo && cam.flujo.getVideoTracks()[0] ? cam.flujo.getVideoTracks()[0].getSettings().deviceId : null, i = lista.findIndex(d => d.deviceId === actual), sig = lista[(i + 1) % lista.length];
    try { localStorage.setItem('simulador-camara-id', sig.deviceId); } catch (e) {} if (cam.flujo) cam.flujo.getTracks().forEach(t => t.stop()); cam.flujo = null; await encenderCamara(); });
  document.addEventListener('click', e => { const t = e.target && e.target.closest && e.target.closest('#hCamOtra,#hGrabB,#hCamB'); if (!t) return; e.stopPropagation(); t.blur();
    if (t.id === 'hCamOtra') otraCamara(); else if (t.id === 'hGrabB') grabar(false); else alternarCamara(); }, true);   /* 12-dic: los botones de pantalla (el clic deja a Chrome grabar la pantalla entera) */

  /* ---------- al terminar la salida ---------- */
  function alTerminar() { setTimeout(() => { if (grab.rec && grab.rec.state !== 'inactive') grab.rec.stop(); setTimeout(cerrarCaptura, 1500); }, 300);
    if (OBS.nuestra) { OBS.nuestra = false; obsPedir('StopRecord').then(() => aviso('⏹ OBS: grabación parada y guardada')).catch(e => aviso('⚠ OBS: ' + e.message)); }
    apagarCamara(); }

  window.GRABAR_SIM = { grabar, grabando, alternarCamara, camaraOn: () => !!cam.flujo, otraCamara, alTerminar, obsPedir, obsProbar, OBS, conf: () => OBS.conf() };
})();
