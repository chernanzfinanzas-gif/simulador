/* tramos-ficha-motor.js · TF1 · 26-dic-2026 (Carlos: «un auténtico hub de entrenamiento» · paso 3: lo que sólo sabe el simulador · «sigue con ello»).
   Pestaña «Tramos» de Mi ficha: la EVOLUCIÓN de tus tiempos en cada tramo y puerto que has hecho. No guarda nada nuevo: lee las mismas marcas que
   escribe sectores-motor.js al rodar (localStorage «simulador-segmentos», por corredor) y los nombres de SECTORES.todos, igual que la hoja de tramos.
   Sólo cuentan los intentos a dificultad 100 y los que no están marcados «no cuenta», como en la hoja. Aquí no se calcula nada más que diferencias de tiempo.
   A la izquierda, los tramos hechos (primero los repetidos, por fecha del último intento); a la derecha, el elegido: mejor, último, primero, la gráfica de
   tiempos intento a intento y la tabla con vatios, pulso y vatios por pulsación. ↑ ↓ eligen el tramo; A / B filtran por tipo. */
(function () {
  const esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const mmss = t => { if (t == null || t !== t) return '—'; t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const dif = d => (d > 0 ? '+' : d < 0 ? '−' : '') + mmss(Math.abs(d));
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fc = f => { const d = new Date(f); return isNaN(d) ? '' : d.getDate() + ' ' + MES[d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? ' ' + String(d.getFullYear()).slice(2) : ''); };
  const km = m => m >= 1000 ? (Math.round(m / 100) / 10).toString().replace('.', ',') + ' km' : Math.round(m) + ' m';
  const ICONO = { puerto: '⛰', subida: '↗', repecho: '💥', llano: '➖', rodador: '➖', sprint: '⚡', esfuerzo: '⏱', final: '🏁' };
  const FIL = [['todos', null], ['puertos y subidas', ['puerto', 'subida', 'repecho']], ['a tope', ['esfuerzo']], ['llano y sprints', ['llano', 'rodador', 'sprint', 'final']]];
  const T = { sel: 0, fil: 0 };
  /* un pulso que no puede ser de una persona pedaleando: el intento es del aparato de pruebas (hasta el 26-dic sus tiempos se guardaban; ver sectores-motor.js SM5) */
  const dePrueba = r => !!(r && r.p && (r.p > 215 || (r.p < 70 && r.w > 100)));
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const marcas = () => { try { return JSON.parse(localStorage.getItem(usuario() === 'carlos' ? 'simulador-segmentos' : 'simulador-segmentos-' + usuario()) || '{}') || {}; } catch (e) { return {}; } };
  function todos() { const S = (window.SECTORES && SECTORES.todos) || [], G = marcas(), porId = {}; for (const g of S) porId[g.id] = g; const L = [];
    for (const k in G) { if (k.indexOf('seg-') !== 0 || k.indexOf('#') >= 0 || !Array.isArray(G[k])) continue;
      const H = G[k].filter(x => x && x.t > 0 && x.fecha && !x.noCuenta && (x.dif == null || x.dif === 100)).slice().sort((a, b) => a.fecha < b.fecha ? -1 : 1); if (!H.length) continue;
      const id = k.slice(4), g = porId[id] || { id, nombre: 'Tramo ' + id, tipo: '' }; L.push({ g, H, mejor: H.reduce((a, x) => x.t < a.t ? x : a), ult: H[H.length - 1] }); }
    return L; }
  function lista() { const f = FIL[T.fil][1]; return todos().filter(x => !f || f.indexOf(x.g.tipo) >= 0).sort((a, b) => (b.H.length > 1) - (a.H.length > 1) || (a.ult.fecha < b.ult.fecha ? 1 : -1)); }
  function chispa(H, col) { if (H.length < 2) return '<span style="width:84px;flex:none"></span>'; const W = 84, Hh = 24; let mi = Infinity, ma = -Infinity; for (const x of H) { if (x.t < mi) mi = x.t; if (x.t > ma) ma = x.t; } if (ma - mi < 1e-9) { ma += 1; mi -= 1; }
    const Q = H.map((x, i) => (2 + (W - 4) * i / (H.length - 1)).toFixed(1) + ',' + (2 + (Hh - 4) * (x.t - mi) / (ma - mi)).toFixed(1)), u = Q[Q.length - 1].split(',');   /* arriba = más rápido */
    return '<svg viewBox="0 0 ' + W + ' ' + Hh + '" width="' + W + '" height="' + Hh + '" style="flex:none" aria-hidden="true"><polyline points="' + Q.join(' ') + '" fill="none" stroke="#8a96a3" stroke-width="1.4" stroke-linejoin="round"/><circle cx="' + u[0] + '" cy="' + u[1] + '" r="2.6" fill="' + col + '"/></svg>'; }
  function html(usu, AC) {
    const caja = (x, y, w, h, c) => '<div class="caja" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;overflow:hidden">' + c + '</div>';
    const L = lista(), N = todos(), rep = N.filter(x => x.H.length > 1).length;
    const filtro = '<div style="margin-top:6px;font-size:13.5px;color:#c5ccd3">Tipo <b>‹ ' + FIL.map((f, i) => '<span data-tramo-fil="' + i + '" style="cursor:pointer' + (i === T.fil ? ';color:' + AC : '') + '">' + f[0] + '</span>').join(' · ') + ' ›</b></div>';
    if (!N.length) return caja(40, 108, 1360, 726, '<span class="bc" style="font-weight:800;font-size:34px">TRAMOS</span><div style="margin-top:14px;color:#c5ccd3;font-size:17px">Todavía no hay tiempos guardados en este aparato. Los tramos se cronometran solos al rodar con la bici; si has rodado en otro aparato, llegan al sincronizar.</div>');
    T.sel = Math.max(0, Math.min(L.length - 1, T.sel));
    const VIS = 8, ini = Math.max(0, Math.min(T.sel - 3, L.length - VIS));
    const a = '<span class="bc" style="font-weight:800;font-size:34px">TRAMOS</span><span style="font-size:13.5px;color:#9aa6b2;margin-left:12px">' + N.length + ' hechos · ' + rep + ' repetidos</span>' + filtro
      + (L.length ? L.slice(ini, ini + VIS).map((x, k) => { const i = ini + k; return '<div data-tramo-fila="' + i + '" style="margin-top:8px;padding:7px 10px;border-radius:10px;cursor:pointer;border:1px solid ' + (i === T.sel ? AC : '#1f252d') + ';background:' + (i === T.sel ? '#1a2029' : 'transparent') + '"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div style="min-width:0;flex:1"><div style="font-size:15px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (ICONO[x.g.tipo] || '') + ' ' + esc(x.g.nombre || '') + '</div><div style="font-size:12px;color:#9aa6b2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (x.g.dist ? km(x.g.dist) + ' · ' : '') + x.H.length + (x.H.length === 1 ? ' vez' : ' veces') + ' · último ' + fc(x.ult.fecha) + '</div></div>' + chispa(x.H, AC) + '<b class="bc" style="font-size:26px;font-weight:700;white-space:nowrap">' + mmss(x.mejor.t) + '</b></div></div>'; }).join('')
        + (L.length > VIS ? '<div style="margin-top:8px;font-size:12.5px;color:#9aa6b2">' + (ini + 1) + '–' + Math.min(L.length, ini + VIS) + ' de ' + L.length + ' · ↑ ↓ para ver más</div>' : '')
        : '<div style="margin-top:16px;color:#9aa6b2;font-size:15px">Ningún tramo de este tipo con tiempo guardado.</div>');
    const x = L[T.sel]; if (!x) return caja(40, 108, 470, 726, a) + caja(528, 108, 872, 726, '');
    const g = x.g, H = x.H, pri = H[0], ult = x.ult, mej = x.mejor, cifra = (et, v, sub, col) => '<div><div class="et">' + et + '</div><b class="bc" style="font-size:36px' + (col ? ';color:' + col : '') + '">' + v + '</b><div style="font-size:12.5px;color:#9aa6b2">' + sub + '</div></div>';
    const filas = H.slice(-7).reverse();
    const b = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="bc" style="font-weight:800;font-size:30px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (ICONO[g.tipo] || '') + ' ' + esc(g.nombre || '') + '</span></div>'
      + '<div style="margin-top:2px;font-size:13.5px;color:#9aa6b2">' + [g.tipo, g.dist ? km(g.dist) : '', g.desn ? Math.round(g.desn) + ' m de desnivel' : '', g.pend ? String(g.pend).replace('.', ',') + ' %' : '', g.cat ? 'categoría ' + g.cat : ''].filter(Boolean).join(' · ') + '</div>'
      + '<div style="display:flex;gap:34px;margin-top:10px">' + cifra('MEJOR', mmss(mej.t), fc(mej.fecha) + (mej.w ? ' · ' + mej.w + ' W' : ''), AC) + cifra('ÚLTIMO', mmss(ult.t), fc(ult.fecha) + (H.length > 1 ? ' · ' + (ult === mej ? 'es tu mejor' : dif(ult.t - mej.t) + ' del mejor') : ''))
        + (H.length > 1 ? cifra('PRIMERO', mmss(pri.t), fc(pri.fecha)) + cifra('DEL PRIMERO AL ÚLTIMO', dif(ult.t - pri.t), ult.t < pri.t ? 'más rápido' : ult.t > pri.t ? 'más lento' : 'igual', ult.t < pri.t ? '#3ddc6b' : ult.t > pri.t ? '#ff9a4d' : null) : '') + '</div>'
      + '<canvas id="tfGraf" style="width:100%;height:250px;display:block;margin-top:10px"></canvas>'
      + '<table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:14px"><tr>' + ['FECHA', 'TIEMPO', 'DEL MEJOR', 'VATIOS', 'PULSO', 'W POR PULSACIÓN'].map((c, i) => '<th class="et" style="text-align:' + (i ? 'right' : 'left') + ';padding:4px 8px;font-weight:700">' + c + '</th>').join('') + '</tr>'
      + filas.map(r => '<tr><td style="padding:4px 8px">' + fc(r.fecha) + '</td><td style="padding:4px 8px;text-align:right;font-weight:700' + (r === mej ? ';color:' + AC : '') + '">' + mmss(r.t) + '</td><td style="padding:4px 8px;text-align:right;color:#c5ccd3">' + (r === mej ? 'mejor' : dif(r.t - mej.t)) + '</td><td style="padding:4px 8px;text-align:right">' + (r.w ? r.w + ' W' : '—') + '</td><td style="padding:4px 8px;text-align:right' + (dePrueba(r) ? ';color:#ff9a4d' : '') + '">' + (r.p ? (dePrueba(r) ? '⚠ ' : '') + r.p + ' ppm' : '—') + '</td><td style="padding:4px 8px;text-align:right">' + (r.efic ? String(r.efic).replace('.', ',') : r.w && r.p ? (r.w / r.p).toFixed(2).replace('.', ',') : '—') + '</td></tr>').join('') + '</table>'
      + (H.length > filas.length ? '<div style="margin-top:4px;font-size:12.5px;color:#9aa6b2">Los últimos ' + filas.length + ' de ' + H.length + ' intentos.</div>' : '')
      + '<div style="position:absolute;left:24px;right:24px;bottom:14px;font-size:12.5px;color:#9aa6b2">● cada intento · <b style="color:' + AC + '">●</b> el mejor · bajar es mejorar · a dificultad 100, como en la hoja de tramos' + (H.some(dePrueba) ? ' · <b style="color:#ff9a4d">⚠</b> pulso imposible: ese intento es del aparato de pruebas' : '') + '</div>';
    return caja(40, 108, 470, 726, a) + caja(528, 108, 872, 726, b);
  }
  function dibujar(cv, x, AC) { if (!cv || !x) return; const H = x.H, W = cv.clientWidth || 820, Hh = cv.clientHeight || 250, k = 2; cv.width = W * k; cv.height = Hh * k; const c = cv.getContext('2d'); c.scale(k, k);
    let mi = Infinity, ma = -Infinity; for (const r of H) { if (r.t < mi) mi = r.t; if (r.t > ma) ma = r.t; } const rango = Math.max(ma - mi, mi * 0.04, 4), med = (mi + ma) / 2; mi = med - rango * 0.62; ma = med + rango * 0.62;
    const t0 = Date.parse(H[0].fecha), t1 = Math.max(t0 + 864e5, Date.parse(H[H.length - 1].fecha)), ml = 52, mr = 60, mt = 12, mb = 24, X = t => H.length === 1 ? (ml + W - mr) / 2 : ml + (W - ml - mr) * (t - t0) / (t1 - t0), Y = v => mt + (Hh - mt - mb) * (v - mi) / (ma - mi) * -1 + (Hh - mt - mb);
    c.font = '11.5px Inter, sans-serif'; c.textBaseline = 'middle';
    for (let i = 0; i <= 2; i++) { const v = mi + (ma - mi) * (0.1 + 0.4 * i); c.strokeStyle = '#1f252d'; c.lineWidth = 1; c.beginPath(); c.moveTo(ml, Y(v)); c.lineTo(W - mr, Y(v)); c.stroke(); c.fillStyle = '#6b7682'; c.textAlign = 'right'; c.fillText(mmss(v), ml - 6, Y(v)); }
    if (H.length > 1) { c.strokeStyle = '#5b6672'; c.lineWidth = 1.2; c.lineJoin = 'round'; c.beginPath(); H.forEach((r, i) => { const px = X(Date.parse(r.fecha)), py = Y(r.t); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke(); }
    H.forEach((r, i) => { const es = r === x.mejor; c.fillStyle = es ? AC : dePrueba(r) ? '#ff9a4d' : '#c5ccd3'; c.beginPath(); c.arc(X(Date.parse(r.fecha)), Y(r.t), es ? 5 : 3.6, 0, 6.3); c.fill(); });
    const u = H[H.length - 1]; c.fillStyle = '#e9edf1'; c.textAlign = 'left'; c.font = 'bold 13px Inter, sans-serif'; c.fillText(mmss(u.t), X(Date.parse(u.fecha)) + 9, Y(u.t)); c.font = '11.5px Inter, sans-serif';
    c.fillStyle = '#6b7682'; c.textAlign = 'center'; c.fillText(fc(H[0].fecha), X(t0), Hh - 9); if (H.length > 1) c.fillText(fc(u.fecha), X(t1), Hh - 9);
  }
  function tecla(b) { const n = lista().length; if (b === 'ab') T.sel = Math.min(n - 1, T.sel + 1); else if (b === 'arr') T.sel = Math.max(0, T.sel - 1); else if (b === 'B') { T.fil = (T.fil + 1) % FIL.length; T.sel = 0; } else if (b === 'A') { T.fil = (T.fil + FIL.length - 1) % FIL.length; T.sel = 0; } }
  function despues(Z, pintar) { try { dibujar(Z.querySelector('#tfGraf'), lista()[T.sel], '#c6f432'); } catch (e) {}
    Z.querySelectorAll('[data-tramo-fila]').forEach(n => n.onclick = () => { T.sel = +n.dataset.tramoFila; pintar(); });
    Z.querySelectorAll('[data-tramo-fil]').forEach(n => n.onclick = () => { T.fil = +n.dataset.tramoFil; T.sel = 0; pintar(); });
    if (!(window.SECTORES && SECTORES.todos)) setTimeout(() => { if (window.pFicha && window.pFicha.abierta && window.pFicha.tab === 8) pintar(); }, 1500);   /* los nombres llegan con terreno/sectores-motor.json */
  }
  try { const st = document.createElement('style'); st.textContent = '#fichaR .tab{padding:9px 10px !important;font-size:14.5px !important}'; document.head.appendChild(st); } catch (e) {}   /* nueve pestañas */
  window.TRAMOS_FICHA = { html, despues, tecla, estado: T, lista, todos };
})();
