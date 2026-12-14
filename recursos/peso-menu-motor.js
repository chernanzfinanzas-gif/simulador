/* peso-menu-motor.js · 12-dic (Carlos: «leer el peso de la app… de mis pesadas por la mañana»).
   El peso ya venía de la app, pero por un fichero (peso-app.js) que escribe la tarea de la mañana y que solo llega a la web al publicar:
   iba con días de retraso. Como Menú Semanal y el simulador están en la misma web, aquí se lee la última pesada directamente
   de lo que Menú Semanal guarda en este aparato («asistente-alimentacion-v1» → pesos). Se queda la más reciente de las dos.
   Va después de peso-app.js y antes de que el simulador calcule tu peso. */
(function () {
  try {
    const e = JSON.parse(localStorage.getItem('asistente-alimentacion-v1') || 'null');
    const L = ((e && e.pesos) || []).filter(p => p && +p.kg > 30 && p.f).sort((a, b) => (a.f < b.f ? -1 : a.f > b.f ? 1 : 0));
    if (!L.length) return;
    const u = L[L.length - 1], A = window.PESO_APP = window.PESO_APP || {}, c = A.carlos || {};
    if (!c.fecha || u.f >= c.fecha) A.carlos = { kg: Math.round(+u.kg * 10) / 10, fecha: u.f, altura: c.altura || (e.perfil && +e.perfil.altura) || null, de: 'Menú Semanal' };
  } catch (err) {}
})();

/* 14-dic (Carlos: «los bloques eran de 133, difícil hacer media de 144»). El simulador nuevo no leía el FTP del plan:
   usaba el que hubiera guardado en este aparato y, si no había, 180. Las sesiones KHB van en % del FTP, así que con 180
   pedía un 8 % menos de lo previsto (133 W en vez de 144) y contaba la carga con otro FTP.
   Aquí se lee el FTP del plan (recursos/eftp-app.js, el mismo fichero que usaba el simulador viejo y que se publica solo)
   y se guarda como FTP del simulador de Carlos (el de Susana no se toca). Si el fichero no llega, se queda lo que hubiera. */
(function () {
  try {
    fetch('recursos/eftp-app.js?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : null).then(t => {
      if (!t) return; const m = t.match(/\{[\s\S]*\}/); if (!m) return; const E = JSON.parse(m[0]);
      const pon = (clave, f) => { f = Math.round(+f); if (!(f >= 60 && f <= 450)) return; try { if (localStorage.getItem(clave) !== String(f)) localStorage.setItem(clave, String(f)); } catch (e) {} };
      pon('simulador-ftp', (E.carlos && E.carlos.ftp) || E.ftp);
      window.FTP_PLAN = { carlos: +((E.carlos && E.carlos.ftp) || E.ftp) || null, susana: +(E.susana && E.susana.ftp) || null, fecha: E.fecha || null };
    }).catch(() => {});
  } catch (err) {}
})();
