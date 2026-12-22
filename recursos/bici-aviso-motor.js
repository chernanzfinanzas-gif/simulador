/* 22-dic (Carlos, en el calentamiento de una carrera: «no sale ni la cadencia ni los vatios»): no llegaba la bici (vatios 0 con pulso) y rodando no había forma de reconectarla.
   Si estás en ruta, no has elegido ir sin bici y llevas 5 s sin datos de la Kickr, sale este aviso con un botón (tecla J) para conectarla sin salir. BICI_AVISO_OFF = true lo quita */
(function () {
  if (window.BICI_AVISO_OFF) return; let d = null, t0 = 0, pidiendo = false;
  const conocida = () => { try { return !!localStorage.getItem('simulador-aparato-bici'); } catch (e) { return false; } };
  const falta = window.faltaBici = () => { const A = window.APARATOS, E = window.SIM_ESTADO && SIM_ESTADO(); return !!(A && E && E.rodando && !E.carga && !window.SIN_BICI && !A.prueba && conocida() && !(window.AUTO_PEDAL && AUTO_PEDAL.on) && !(window.PTD && PTD.modo === 'ver') && !A.potenciaViva()); };
  async function conectar() { if (pidiendo) return; pidiendo = true; try { await APARATOS.conectarBici(); } catch (e) {} pidiendo = false; }
  function pintar() { if (!falta()) { t0 = 0; if (d) d.style.display = 'none'; return; } if (!t0) t0 = Date.now(); if (Date.now() - t0 < 5000) return;
    if (!d) { d = document.createElement('div'); d.id = 'biciAviso'; d.style.cssText = 'position:fixed;left:50%;top:30%;transform:translateX(-50%);z-index:75;background:#3a0f12f2;border:3px solid #ff5a5f;border-radius:16px;padding:14px 24px;color:#fff;font:600 16px Inter,system-ui,sans-serif;text-align:center;box-shadow:0 14px 40px #000a';
      d.innerHTML = '<div style="font-size:24px;font-weight:800">⚠️ No llegan datos de la bici</div><div id="biciAvisoE" style="margin:6px 0 10px;color:#ffd0d2"></div><button style="cursor:pointer;border:0;border-radius:10px;padding:10px 20px;background:#c6f432;color:#11160a;font:800 18px Inter,system-ui,sans-serif">Conectar la bici · J</button>';
      d.querySelector('button').onclick = conectar; document.body.appendChild(d); }
    d.style.display = 'block'; const e = d.querySelector('#biciAvisoE'), x = 'Da unas pedaladas para despertarla · estado: ' + (APARATOS.estado.bici || '—'); if (e.textContent !== x) e.textContent = x; }
  /* 22-dic (Carlos: «que indique si la bici está conectada o no»): letrero fijo bajo Grabar/Webcam: verde si llegan datos, rojo si no (pulsándolo, conecta) */
  function letrero() { const g = document.getElementById('hGrab'); if (!g || !g.parentNode) return; let c = document.getElementById('hBici');
    if (!c) { c = document.createElement('div'); c.id = 'hBici'; c.style.cssText = 'position:absolute;width:296px;box-sizing:border-box;padding:5px 12px;border-radius:11px;background:rgba(17,22,29,.88);font:700 14px Inter,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;pointer-events:auto'; c.onclick = () => { if (!APARATOS.potenciaViva()) conectar(); }; g.parentNode.appendChild(c); }
    const A = APARATOS, viva = A.potenciaViva(), sin = window.SIN_BICI || (window.AUTO_PEDAL && AUTO_PEDAL.on), cam = document.getElementById('hCam'), x = A.prueba ? '🧪 Bici de prueba' : viva ? '🟢 Bici conectada' : sin ? '⚪ Rodando sin bici' : '🔴 Bici sin conectar · J para conectar';
    c.style.left = g.style.left; c.style.top = (cam && cam.style.display !== 'none' ? 244 : 70) + 'px'; c.style.cursor = viva || sin ? 'default' : 'pointer'; c.style.color = viva || sin || A.prueba ? '#c5ccd3' : '#ff8a8d'; if (c.textContent !== x) c.textContent = x; }
  setInterval(() => { try { pintar(); } catch (e) {} try { letrero(); } catch (e) {} }, 500);
  addEventListener('keydown', ev => { if ((ev.key === 'j' || ev.key === 'J') && falta() && !ev.ctrlKey && !ev.metaKey) { ev.preventDefault(); ev.stopImmediatePropagation(); conectar(); } }, true);
})();
