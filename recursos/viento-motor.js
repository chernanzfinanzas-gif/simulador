/* viento-motor.js (9-dic-2026) — Carlos: «el viento copiando lo de las dinámicas de la app antigua».
   Como en el simulador viejo (index-mundo.html: viento, vientoEn, pintarViento, enviarPendiente): fuerza (no / suave 10 / moderado 20 / fuerte 30 km/h) y de dónde sopla
   (al azar o N, NE…), elegidos en la portada (PTD.viento, PTD.vdir). Con el rumbo de la bici se parte en «de cara» (+) / «de espalda» (−) y «de lado».
   Rachas de ±15 % lentas. Lo de cara entra en la física (rodar-motor.js: aire con la velocidad relativa) y se manda a la KICKR (aparatos-motor.js, FTMS 0x11, mm/s, + de cara).
   Recuadro arriba a la izquierda con la flecha y el texto, como el viejo. */
window.VIENTO = (function () {
  const RUMBOS = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'], nombre = g => RUMBOS[Math.round(((g % 360) + 360) % 360 / 45) % 8];
  const V = { kmh: 0, desde: 0, cara: 0, lado: 0, azar: null, el: null };
  function config() { const P = window.PTD || {}, kmh = +(P.viento || 0), dir = P.vdir == null ? 'azar' : P.vdir;
    if (dir === 'azar') { if (V.azar == null) V.azar = Math.random() * 360; V.desde = V.azar; } else { V.azar = null; V.desde = +dir; } V.kmh = kmh; }
  function caja() { if (V.el) return V.el; const d = document.createElement('div'); d.id = 'viento3d';
    d.style.cssText = 'position:fixed;top:64px;left:12px;z-index:6;background:rgba(13,17,23,.85);color:#e8eaed;border:1px solid #30363d;border-radius:10px;padding:5px 10px;font:14px system-ui,sans-serif;display:none';
    document.body.appendChild(d); return V.el = d; }
  function paso() { try { config(); const R = window.Rodar, rodando = !!(window.SIM_ESTADO && SIM_ESTADO().rodando);
      if (!V.kmh || !R || !R.pos) { V.cara = V.lado = 0; if (R) R.vientoCara = 0; caja().style.display = 'none'; return; }
      const t = performance.now() / 1000, racha = 1 + 0.12 * Math.sin(t / 7.3) + 0.06 * Math.sin(t / 2.1 + 1.3), W = V.kmh / 3.6 * racha;
      const rumbo = ((90 - (R.rumbo || 0) * 180 / Math.PI) % 360 + 360) % 360, rel = (V.desde - rumbo) * Math.PI / 180;   /* rumbo de la bici en grados de brújula (0 = norte) */
      V.cara = W * Math.cos(rel); V.lado = -W * Math.sin(rel); R.vientoCara = V.cara;
      const el = caja(); el.style.display = rodando ? 'block' : 'none'; if (!rodando) return;
      const kmh = x => Math.round(Math.abs(x) * 3.6), ang = Math.atan2(-V.lado, V.cara) * 180 / Math.PI;
      const txt = Math.abs(V.cara) > Math.abs(V.lado) * 1.5 ? (V.cara > 0 ? 'de cara ' : 'de espalda ') + kmh(V.cara) + ' km/h' : Math.abs(V.lado) > Math.abs(V.cara) * 1.5 ? 'de lado ' + kmh(V.lado) + ' km/h' : (V.cara > 0 ? 'de cara' : 'de espalda') + ' y de lado';
      el.innerHTML = '<span style="display:inline-block;font-size:18px;color:#79c0ff;transform:rotate(' + Math.round(ang + 180) + 'deg)">↑</span> <b>' + txt + '</b> <small style="color:#9aa6b2">' + V.kmh + ' km/h del ' + nombre(V.desde) + '</small>';
    } catch (e) { VIENTO.error = String(e).slice(0, 200); } }
  setInterval(paso, 250);
  return { get cara() { return V.cara; }, get lado() { return V.lado; }, get kmh() { return V.kmh; }, get desde() { return V.desde; }, nombre, error: null, nuevoAzar() { V.azar = null; } };
})();
