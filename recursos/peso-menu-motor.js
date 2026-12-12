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
