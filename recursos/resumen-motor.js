/* resumen-motor.js · 9-dic noche (Carlos: «copiar ventanas del simulador viejo al nuevo»): el resumen al terminar, con el diseño del viejo (v182/v371):
   20 cifras (frente a la última vez en la misma ruta), tiempo en zonas, tramos de hoy frente a tu récord y la gráfica de potencia, pulso y perfil.
   La ficha se guarda como en el viejo (IndexedDB «simulador-fichas», clave «usuario|fecha»), así «Mi ficha» la enseña igual. */
(function () {
  const $ = id => document.getElementById(id);
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const NOMBRES = { carlos: 'Carlos', susana: 'Susana' };
  const hms = t => { t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
  const f = (x, d = 0) => x == null || !isFinite(x) ? '—' : (+x).toFixed(d).replace('.', ',');
  const fechaCorta = s => new Date(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  const COL_ZONAS = ['#8b949e', '#3fb950', '#d29922', '#f0883e', '#f85149', '#db61a2', '#a371f7'];
  const FICHAS = { db: null, abrir() { return this.db || (this.db = new Promise((ok, mal) => { const r = indexedDB.open('simulador-fichas', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); })); },
    async poner(k, v) { const db = await this.abrir(); return new Promise((ok, mal) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(v, k); t.oncomplete = () => ok(); t.onerror = () => mal(t.error); }); } };
  const st = document.createElement('style'); st.textContent = `
#resumenM{position:fixed;inset:0;z-index:95;background:#0d1014;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#e9edf1}
#resumenM[hidden]{display:none}
#resumenM .lz{position:absolute;left:0;top:0;width:1440px;height:900px;transform-origin:0 0;box-sizing:border-box}
#resumenM .bc{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
#resumenM kbd{font:800 12px Inter,sans-serif;padding:2px 7px;border-radius:5px;background:#2b3540;color:inherit}
#resumenM .et{font-size:11px;font-weight:700;letter-spacing:.12em;color:#9aa6b2}
#resumenM .bt{display:flex;align-items:center;gap:10px;padding:12px 18px;border-radius:12px;border:1px solid #39434e;background:#1a2128;font-weight:700;font-size:17px;cursor:pointer}
#resumenM .tile .et{font-size:10px;letter-spacing:.06em;white-space:nowrap}
#resumenM .tile{padding:10px 12px;border-radius:10px;background:#151a20;border:1px solid #232a33}
#resumenM .tile b{display:block;font:700 30px/1.05 'Barlow Condensed','Arial Narrow',sans-serif;margin-top:4px}#resumenM .tile b small{font:500 15px Inter,sans-serif;color:#9aa6b2}
#resumenM .tile i{display:block;font-style:normal;font-size:12px;margin-top:2px}`;
  document.head.appendChild(st);
  const RS = document.createElement('div'); RS.id = 'resumenM'; RS.hidden = true; RS.innerHTML = '<div class="lz"></div>'; document.body.appendChild(RS); const ZR = RS.querySelector('.lz');
  function escalar() { const s = Math.min(innerWidth / 1440, innerHeight / 900); ZR.style.transform = 'scale(' + s + ')'; ZR.style.left = Math.max(0, (innerWidth - 1440 * s) / 2) + 'px'; ZR.style.top = Math.max(0, (innerHeight - 900 * s) / 2) + 'px'; }
  addEventListener('resize', () => { if (!RS.hidden) escalar(); });
  const barraZonas = z => { const T = z.reduce((a, b) => a + b, 0) || 1; return '<div style="display:flex;height:16px;border-radius:4px;overflow:hidden;margin:4px 0">' + z.map((s, i) => s ? '<div style="width:' + (100 * s / T) + '%;background:' + COL_ZONAS[i] + '"></div>' : '').join('') + '</div>'; };
  function grafico(reg, R) { const cv = $('rsGrafM'); if (!cv || reg.length < 2) return; const W = cv.width = cv.clientWidth * 2, Hh = cv.height = cv.clientHeight * 2, x = cv.getContext('2d'), N = reg.length;
    const suav = (k, a) => { const o = []; let s = null; reg.forEach(r => { const v = r[k]; if (v != null) s = s == null ? v : s + (v - s) * a; o.push(s); }); return o; };
    /* 11-dic (Carlos: «en las fichas de entrenamientos de bloque con erg deben salir los bloques… no tienen perfil»): con sesión, los bloques en lugar del perfil */
    const B = R && R.bloques && R.bloques.length && window.SEMANA && SEMANA.barras ? R.bloques : null, durB = B ? B.reduce((a, b) => a + (b.dur || 0), 0) : 0, Tt = Math.max(N - 1, durB, 1);
        if (!B) { const A = reg.map(r => r.alt).filter(v => v != null); if (A.length > 1) { const lo = Math.min(...A), hi = Math.max(...A), rr = Math.max(20, hi - lo);
      x.beginPath(); x.moveTo(0, Hh); reg.forEach((r, i) => { if (r.alt != null) x.lineTo(i / Tt * W, Hh - (r.alt - lo) / rr * (Hh * 0.8)); }); x.lineTo(W, Hh); x.closePath(); x.fillStyle = 'rgba(240,136,62,.22)'; x.fill(); } }
    const linea = (S, max, col, w) => { x.beginPath(); let p = false; S.forEach((v, i) => { if (v == null) return; const X = i / Tt * W, Y = Hh - v / max * Hh * 0.92; p ? x.lineTo(X, Y) : (x.moveTo(X, Y), p = true); }); x.strokeStyle = col; x.lineWidth = w; x.stroke(); };
    const Wd = suav('w', 0.08), Pd = suav('p', 0.2), mW = Math.max(100, ...Wd.filter(v => v != null)) * 1.1;
    if (B) { const F = R.ftp || 180, pM = Math.max(1.2, ...B.map(b => b.libre ? 0 : Math.max(b.p0 || 0, b.p1 || 0))) * 1.08, Hb = Math.min(Hh * 1.5, pM * F / mW * 0.92 * Hh), Wb = W * durB / Tt;   /* misma escala que la raya de potencia */
      x.save(); x.translate(0, Hh - Hb); x.globalAlpha = 0.6; try { SEMANA.barras(x, Wb, Hb, B, F, {}); } catch (e) {} x.restore(); } linea(Wd, mW, '#e9edf1', 2.5); linea(Pd, 200, '#ff7b7b', 3); }
  let ultimo = null;
  function abrir({ R, reg, prueba, bytes, nombreFit, historial }) { const H = historial || [], previas = H.filter(x => x.clave === R.clave && x.fecha !== R.fecha), ant = previas[previas.length - 1];
    const dl = (k, d, sube, u) => { if (!ant || ant[k] == null || R[k] == null) return ''; const x = R[k] - ant[k]; if (Math.abs(x) < Math.pow(10, -d) / 2) return '<i style="color:#9aa6b2">= ' + fechaCorta(ant.fecha) + '</i>';
      const bien = sube == null ? null : (x > 0) === sube; return '<i style="color:' + (bien == null ? '#9aa6b2' : bien ? '#3ddc6b' : '#e6b450') + '">' + (x > 0 ? '+' : '−') + (k === 'seg' ? hms(Math.abs(x)) : Math.abs(x).toFixed(d).replace('.', ',')) + (u || '') + ' vs ' + fechaCorta(ant.fecha) + '</i>'; };
    let techo = null; try { techo = +localStorage.getItem(usuario() === 'carlos' ? 'simulador-techo-pulso' : 'simulador-techo-pulso-' + usuario()) || null; } catch (e) {}
    const sobre = techo ? Math.round(reg.filter(r => r.p && r.p > techo).length / 60) : null;
    const T = [['TIEMPO', hms(R.seg), '', dl('seg', 0, false)], ['DISTANCIA', f(R.dist / 1000, 1), 'km'], ['DESNIVEL', R.desn != null ? '+' + f(R.desn) : '—', 'm'], ['VEL. MEDIA', f(R.vel, 1), 'km/h', dl('vel', 1, true, '')],
      ['POTENCIA MEDIA', f(R.wMed), 'W', dl('wMed', 0, true, '')], ['NORMALIZADA', f(R.np), 'W'], ['W/KG', f(R.wkg, 2), 'w/kg'], ['TRABAJO', f(R.kj), 'kJ'],
      ['FC MEDIA', f(R.fcMed), 'ppm', dl('fcMed', 0, false, '')], ['FC MÁX.', f(R.fcMax), 'ppm'], ['CADENCIA', f(R.cad), 'rpm'], ['W POR PULSACIÓN', f(R.efic, 2), '', dl('efic', 2, true, '')],
      ['CARGA (TSS)', f(R.tss), ''], ['INTENSIDAD', f(R.IF, 2), 'IF'], ['FTP USADO', f(R.ftp), 'W'], ['SOBRE EL TECHO', sobre == null ? '—' : sobre, sobre == null ? '' : 'min'],
      ['PESO', f(R.kg, 1), 'kg'], ['DERIVA DEL PULSO', R.deriva == null ? '—' : f(R.deriva, 1) + (R.deriva < 5 ? ' ✅' : ' ⚠️'), R.deriva == null ? '≥ 40 min' : '%', dl('deriva', 1, false, '')], ['REGULARIDAD (VI)', f(R.vi, 2), ''], ['VATIOS POR PULS. (NP)', f(R.ef, 2), '']];
    const TH = (window.SECTORES && SECTORES.hechosHoy) || [];
    const tram = TH.length ? '<div style="padding:16px 18px;border-radius:14px;background:#12161b;border:1px solid #1f252d"><div class="et" style="margin-bottom:8px">⏱ TRAMOS DE HOY · frente a tu récord</div>'
      + TH.slice(0, window.RESULTADO_CARRERA ? 3 : 8).map(x => '<div style="display:grid;grid-template-columns:minmax(0,1fr) 90px 110px;gap:8px;font-size:15px;padding:3px 0"><span>' + esc(x.nombre) + '</span><span style="text-align:right;font-weight:700">' + hms(x.t) + '</span><span style="text-align:right">'
        + (x.mejorAnt == null ? '<span style="color:#9aa6b2">primera vez</span>' : x.t < x.mejorAnt ? '<span style="color:#3ddc6b">🏆 −' + hms(x.mejorAnt - x.t) + '</span>' : '<span style="color:#ff7b7b">+' + hms(x.t - x.mejorAnt) + '</span>') + '</span></div>').join('')
      + '<div style="font-size:12px;color:#8b96a1;margin-top:6px">' + TH.filter(x => x.mejorAnt != null && x.t < x.mejorAnt).length + ' récords nuevos · ' + TH.filter(x => x.mejorAnt == null).length + ' por primera vez' + (TH.length > 8 ? ' · y ' + (TH.length - 8) + ' más' : '') + '</div></div>'
      : '<div style="padding:16px 18px;border-radius:14px;background:#12161b;border:1px solid #1f252d;color:#9aa6b2;font-size:15px"><div class="et" style="margin-bottom:8px">⏱ TRAMOS DE HOY</div>Hoy no has completado ningún sector con récord.</div>';
    /* 11-dic (Carlos: «he perdido los resultados de la carrera»): la clasificación final (los 5 primeros y tú) y los puntos de montaña y metas volantes */
    let carr = ''; try { const RC = window.RESULTADO_CARRERA; if (RC && RC.tablas && RC.tablas[0]) { const d_ = document.createElement('div'); d_.innerHTML = RC.tablas[0]; const filas = [...d_.querySelectorAll('tr')].slice(1), yo = filas.findIndex(r => r.classList.contains('yo'));
        const celdas = r => [...r.querySelectorAll('td')].map(t => t.innerText.trim()), pts = (k) => { if (!RC.tablas[k]) return null; const e_ = document.createElement('div'); e_.innerHTML = RC.tablas[k]; const r = [...e_.querySelectorAll('tr.yo')][0]; if (!r) return null; const c = celdas(r); return c[c.length - 1]; };
        const lin = (r, i) => { const c = celdas(r); return '<div style="display:grid;grid-template-columns:34px minmax(0,1fr) 90px;gap:8px;font-size:15px;padding:2px 0' + (r.classList.contains('yo') ? ';color:#c6f432;font-weight:700' : '') + '"><span>' + (i + 1) + 'º</span><span>' + esc(c[1] || '') + '</span><span style="text-align:right">' + esc(c[2] || '') + '</span></div>'; };
        const pm = pts(1), pv = pts(2);
        carr = '<div style="padding:14px 18px;border-radius:14px;background:#12161b;border:1px solid #1f252d"><div class="et" style="margin-bottom:6px">🏁 ' + (RC.modo === 'grupeta' ? 'GRUPETA' : 'CARRERA') + (yo >= 0 ? ' · llegas ' + (yo + 1) + 'º de ' + filas.length : '') + (pm && pm !== '—' ? ' · ⛰ ' + esc(pm) + ' pts' : '') + (pv && pv !== '—' ? ' · ⚡ ' + esc(pv) + ' pts' : '') + '</div>'
          + filas.slice(0, 5).map(lin).join('') + (yo >= 5 ? '<div style="color:#8b96a1">…</div>' + lin(filas[yo], yo) : '') + '</div>'; } } catch (e) {}
    const tit = R.completa ? '¡RUTA COMPLETADA!' : 'RESUMEN DE LA SALIDA';
    ZR.innerHTML = '<header style="display:flex;align-items:flex-start;gap:20px;padding:18px 40px 14px;border-bottom:1px solid #1f252d"><div><div class="bc" style="font-weight:800;font-size:40px;line-height:1">' + tit + '</div>'
      + '<div style="font-size:15px;color:#9aa6b2;margin-top:4px">' + esc(R.nombre) + ' · ' + new Date(R.fecha).toLocaleString('es-ES', { weekday: 'long', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' · ' + esc(NOMBRES[usuario()] || usuario()) + '</div></div><div style="flex:1"></div>'
      + (prueba ? '<span style="font-size:14px;color:#e3b341;margin-top:10px">⌨ Prueba sin la bici · no se ha guardado nada</span>' : '<span style="font-size:14px;color:#3ddc6b;margin-top:10px">✓ Guardada en tu ficha · .fit en Descargas</span>') + '</header>'
      + '<div style="display:grid;grid-template-columns:560px minmax(0,1fr);gap:22px;padding:18px 40px 0">'
      + '<div><div class="et" style="margin-bottom:10px">TU SALIDA' + (ant ? ' · frente a la última vez en esta ruta' : '') + '</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px">'
      + T.map(([e, v, u, d]) => '<div class="tile"><span class="et">' + e + '</span><b>' + v + (u ? ' <small>' + u + '</small>' : '') + '</b>' + (d || '') + '</div>').join('') + '</div>'
      + (R.zonas ? '<div style="margin-top:8px"><span class="et">TIEMPO EN ZONAS · ' + (() => { const S = R.zonas.reduce((x, y) => x + y, 0) || 1; return R.zonas.map((s, i) => s / S >= 0.03 ? '<span style="color:' + COL_ZONAS[i] + '">Z' + (i + 1) + '</span> ' + Math.round(100 * s / S) + '%' : '').filter(Boolean).join(' · '); })() + '</span>' + barraZonas(R.zonas) + '</div>' : '') + '</div>'
      + '<div style="display:flex;flex-direction:column;gap:14px">' + carr + tram + '</div></div>'
      + '<div style="position:absolute;left:40px;right:40px;top:640px;height:176px;box-sizing:border-box;border-radius:14px;background:#12161b;border:1px solid #1f252d;padding:12px 16px"><div style="font-size:12px"><span class="et">LA SALIDA</span> &nbsp; <b>— potencia</b> &nbsp; <b style="color:#ff7b7b">— pulso</b> &nbsp; ' + (R.bloques && R.bloques.length ? '<b style="color:#3d8ef0">▮ bloques</b>' : '<b style="color:#f0883e">— perfil</b>') + '</div><canvas id="rsGrafM" style="position:absolute;left:16px;right:16px;bottom:12px;width:calc(100% - 32px);height:120px"></canvas></div>'
      + '<div style="position:absolute;left:40px;top:832px;display:flex;gap:14px;align-items:center"><div class="bt" data-r="fit">Descargar .fit <kbd>A</kbd></div><div class="bt" data-r="inicio">‹ Volver al inicio <kbd>Z</kbd></div></div>';
    ZR.querySelectorAll('[data-r]').forEach(n => n.onclick = () => accion(n.dataset.r));
    RS.hidden = false; S.abierto = true; ultimo = { bytes, nombreFit }; escalar(); grafico(reg, R);
    if (!prueba) try { const C = ZR.cloneNode(true), cv = $('rsGrafM'), cc = C.querySelector('#rsGrafM');   /* como el viejo: la ficha guardada, con la gráfica como imagen y sin botones */
      if (cv && cc) { const im = document.createElement('img'); im.setAttribute('style', cc.getAttribute('style')); try { im.src = cv.toDataURL('image/jpeg', 0.82); } catch (e) {} cc.replaceWith(im); }
      C.querySelectorAll('[data-r]').forEach(n => n.remove());
      const RC = window.RESULTADO_CARRERA; let det = null, cro = null;   /* 11-dic: los resultados completos y la crónica, para consultarlos luego en Mi ficha («Todo el detalle» y «📜 Crónica») */
      if (RC && RC.tablas) { const NOM = ['⏱ CLASIFICACIÓN · TIEMPO', '⛰ MONTAÑA', '⚡ METAS VOLANTES']; det = RC.tablas.map((t, i) => t ? '<div class="et" style="margin:14px 0 6px">' + NOM[i] + '</div><div style="font-size:15px">' + t.replace(/<button[^>]*>.*?<\/button>/g, '') + '</div>' : '').join(''); }
      if (RC && RC.cron && RC.cron.length) cro = RC.cron.map(x => '<div style="display:grid;grid-template-columns:70px 80px minmax(0,1fr);gap:8px;font-size:15px;padding:3px 0;border-bottom:1px solid #1f252d"><span style="color:#9aa6b2">' + hms(x.t || 0) + '</span><span style="color:#9aa6b2">km ' + (+x.km || 0).toFixed(1).replace('.', ',') + '</span><span>' + esc(x.texto) + '</span></div>').join('');
      FICHAS.poner(usuario() + '|' + R.fecha, { html: C.innerHTML, fecha: R.fecha, nombre: R.nombre, detalle: det, cronica: cro }).catch(() => {}); } catch (e) {} }
  function accion(k) { if (k === 'fit' && ultimo && ultimo.bytes) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ultimo.bytes], { type: 'application/octet-stream' })); a.download = ultimo.nombreFit; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); return; }
    if (k === 'inicio') { RS.hidden = true; S.abierto = false; if (window.SECTORES) SECTORES.hechosHoy = []; } }
  addEventListener('keydown', e => { if (RS.hidden) return; const k = e.key; if (k === 'a' || k === 'A') { e.preventDefault(); e.stopImmediatePropagation(); accion('fit'); } else if (['z', 'Z', 'b', 'B', 'Enter', 'Escape'].includes(k)) { e.preventDefault(); e.stopImmediatePropagation(); accion('inicio'); } }, true);
  const S = window.RESUMEN_MOTOR = { abierto: false, abrir, mando: acc => { if (acc === 'A') accion('fit'); else if (acc === 'Z' || acc === 'B') accion('inicio'); } };
})();
