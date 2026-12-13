/* sitios-cartel-motor.js · SC1 · 13-dic-2026 (Carlos: «los sitios singulares que son ermitas o iglesias… deben llevar un cartel en la carretera para indicar la localización
   y el narrador debe hablar de ellos 30 metros antes del cartel»).
   Rodando una ruta (CIRC con sus puntos): para cada ermita, santuario, iglesia, convento, monasterio o parroquia de la guía a menos de 250 m de la ruta que tienes delante
   (1,5 km), un cartel de turismo marrón en la cuneta, en el punto de la ruta más cercano al sitio, con flecha hacia su lado y los metros si está a más de 40 m.
   El narrador lo dice 30 m antes del cartel («A la derecha, la Ermita de…») y Marga añade el dato de la guía; la regla de siempre del narrador se calla para esos sitios.
   Sin ruta (rodando libre) no se sabe por dónde vas: ni cartel ni cambio, el narrador sigue como antes. */
window.SITIOS_CARTEL = (function () {
  const RE = /ermita|santuario|iglesia|convento|monasterio|parroquia/i, ADELANTE = 1500, CERCA = 250, ANTES = 30;
  const PUESTOS = new Map();   /* clave sitio|vuelta → { o, s, g, dicho } */
  let G = null, rutaId = null; const DICHOS = new Set();   /* en un circuito, una vez por salida, como el narrador */
  const conArt = n => /^(Ermita|Iglesia|Parroquia)/.test(n) ? 'la ' + n : /^(Convento|Monasterio|Santuario)/.test(n) ? 'el ' + n : n;
  const T = () => window.THREE;
  function textura(txt, flecha, metros) { const c = document.createElement('canvas'); c.width = 512; c.height = 160; const g = c.getContext('2d');
    g.fillStyle = '#6b3f1d'; g.fillRect(0, 0, 512, 160); g.strokeStyle = '#ffffff'; g.lineWidth = 7; g.strokeRect(8, 8, 496, 144);
    g.fillStyle = '#ffffff'; g.textBaseline = 'middle'; g.font = '700 54px Inter, Arial, sans-serif'; g.fillText('⛪', 22, 80);
    let f = 44; g.font = '700 ' + f + 'px Inter, Arial, sans-serif'; const ancho = 512 - 100 - 90; while (g.measureText(txt).width > ancho && f > 22) { f -= 2; g.font = '700 ' + f + 'px Inter, Arial, sans-serif'; }
    if (g.measureText(txt).width > ancho) { const p = txt.split(' '), m = Math.ceil(p.length / 2); g.font = '700 ' + Math.max(22, f) + 'px Inter, Arial, sans-serif'; g.fillText(p.slice(0, m).join(' '), 96, metros ? 50 : 58); g.fillText(p.slice(m).join(' '), 96, metros ? 96 : 104); }
    else g.fillText(txt, 96, metros ? 66 : 80);
    if (metros) { g.font = '600 26px Inter, Arial, sans-serif'; g.fillText(metros + ' m', 96, 130); }
    g.font = '800 70px Inter, Arial, sans-serif'; g.textAlign = 'center'; g.fillText(flecha < 0 ? '←' : '→', 462, 82);
    const t = new (T().CanvasTexture)(c); t.colorSpace = T().SRGBColorSpace; t.anisotropy = 8; return t; }
  function suelo(x, y, z0) { try { const z = window.C5 && C5.sueloVis ? C5.sueloVis(x, y) : null; return z == null || z !== z ? z0 : z; } catch (e) { return z0; } }
  function hacerCartel(o, p, tx, ty, lado, metros) { const g = new (T().Group)();
    let w = 4; try { const c = C5.carreteraCerca(p[0], p[1]); if (c && c.d < 15 && c.w) w = c.w / 2; } catch (e) {}
    const off = w + 1.6, x = p[0] - ty * off * lado, y = p[1] + tx * off * lado, z = suelo(x, y, p[2] || 0);   /* lado +1 = izquierda de la marcha */
    const gris = new (T().MeshLambertMaterial)({ color: 0x8b9096 });
    for (const k of [-0.75, 0.75]) { const po = new (T().Mesh)(new (T().CylinderGeometry)(0.05, 0.05, 2.9, 6), gris); po.position.set(0, 1.45, k); g.add(po); }
    const pl = new (T().Mesh)(new (T().PlaneGeometry)(2.2, 0.7), new (T().MeshLambertMaterial)({ map: textura(o.n, lado > 0 ? -1 : 1, metros), side: T().FrontSide }));
    pl.position.set(-0.04, 2.45, 0); pl.rotation.y = -Math.PI / 2; g.add(pl);   /* la cara mira a quien llega */
    const tr = new (T().Mesh)(new (T().PlaneGeometry)(2.2, 0.7), new (T().MeshLambertMaterial)({ color: 0x5a6066 })); tr.position.set(0.01, 2.45, 0); tr.rotation.y = Math.PI / 2; g.add(tr);
    g.position.set(x, z, -y); g.rotation.y = Math.atan2(ty, tx); g.name = 'cartel sitio ' + o.n; return g; }
  function cercano(P, S, s0, s1, x, y) { let mejor = null; for (let k = 0; k < P.length; k++) { if (S[k] < s0) continue; if (S[k] > s1) break; const d = Math.hypot(P[k][0] - x, P[k][1] - y); if (!mejor || d < mejor.d) mejor = { k, d }; } return mejor; }
  function quitarTodo() { for (const c of PUESTOS.values()) if (c.g && c.g.parent) c.g.parent.remove(c.g); PUESTOS.clear(); }
  setInterval(() => { try {
      const C = window.CIRC; if (!C || !C.activo || !C.P || !C.S || !window.C5 || !C5.guiaCerca || !window.v3 || !v3.escena || !T()) { if (PUESTOS.size) quitarTodo(); return; }
      const id = C.P.length + '|' + (C.L || 0) + '|' + (C.P[0] ? C.P[0][0].toFixed(0) : ''); if (id !== rutaId) { quitarTodo(); rutaId = id; DICHOS.clear(); }
      if (!G || !G.parent) { G = new (T().Group)(); G.name = 'carteles de sitios'; v3.escena.add(G); }
      const s = C.s || 0, vu = C.vuelta || 0, P = C.P, S = C.S;
      let k0 = 0; while (k0 < S.length - 1 && S[k0] < s) k0++; const aqui = P[k0] || P[0];
      for (const [d, o] of C5.guiaCerca(aqui[0], aqui[1], ADELANTE + CERCA)) {
        if (o.t !== 'singular' || !RE.test(o.n || '') || !o.xy) continue; const clave = o.id + '|' + vu; if (PUESTOS.has(clave)) continue;
        const m = cercano(P, S, s + ANTES + 5, s + ADELANTE, o.xy[0], o.xy[1]); if (!m || m.d > CERCA) continue;
        const k = m.k, a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tx = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L;
        const lado = (tx * (o.xy[1] - P[k][1]) - ty * (o.xy[0] - P[k][0])) >= 0 ? 1 : -1, metros = m.d > 40 ? Math.round(m.d / 10) * 10 : 0;
        const g = hacerCartel(o, P[k], tx, ty, lado, metros); G.add(g); PUESTOS.set(clave, { o, s: S[k], g, lado, dicho: false });
        try { if (window.NARRADOR && NARRADOR.N && NARRADOR.N.guia) NARRADOR.N.guia[o.id] = Date.now(); } catch (e) {} }   /* la regla de siempre se calla: lo dice el cartel */
      for (const [clave, c] of PUESTOS) {
        if (!c.dicho && s >= c.s - ANTES && s < c.s + 20) { c.dicho = true; const N = window.NARRADOR; if (N && !DICHOS.has(c.o.id)) { DICHOS.add(c.o.id);
            N.narrar('media', (c.lado > 0 ? 'A la izquierda, ' : 'A la derecha, ') + conArt(c.o.n), 'cartel:' + c.o.id);
            if (c.o.dato) setTimeout(() => { try { N.comentar('media', c.o.dato, 'cartelD:' + c.o.id); } catch (e) {} }, 3500); } }
        if (s > c.s + 300 || (c.s - s) > ADELANTE + 200) { if (c.g && c.g.parent) c.g.parent.remove(c.g); if (s > c.s + 300) c.g = null; if ((c.s - s) > ADELANTE + 200) PUESTOS.delete(clave); }
      }
    } catch (e) { SITIOS_CARTEL.error = String(e).slice(0, 200); } }, 1000);
  return { PUESTOS, error: null };
})();
