/* tramos-hoja-motor.js · TH1 · 13-dic-2026 (Carlos: «en el catálogo actual hay que hacer tramos cronometrados y una hoja de tramos por zona y sus tiempos»).
   Los tramos ya se cronometran al rodar (sectores-motor.js: 1.489, con los récords del viejo). Esta es la hoja:
   - zonas del catálogo a la izquierda (terreno/tramos-zonas.json: en qué rutas del catálogo está cada tramo, sacado con la misma búsqueda que al rodar, en los dos sentidos si la ruta es lineal);
   - los tramos de la zona, por tipo: distancia, desnivel, tu mejor tiempo, el último y cuántas veces; con B, su historia y las rutas donde está;
   - Y cambia de corredor (Carlos / Susana); los tiempos son los mismos que guarda el simulador (simulador-segmentos y simulador-segmentos-susana).
   Mandos: ↑↓ eligen, ← → pasan de zonas a tramos, B abre el tramo, Z vuelve. Ratón también. */
window.TRAMOS_HOJA = (function () {
  const $ = id => document.getElementById(id), AC = '#c6f432';
  const esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const mmss = t => { if (t == null) return '—'; t = Math.round(t); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const fechaC = f => { try { const d = new Date(f); return d.getDate() + '-' + ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][d.getMonth()] + '-' + String(d.getFullYear()).slice(2); } catch (e) { return ''; } };
  const ICONO = { puerto: '⛰', subida: '↗', repecho: '💥', esfuerzo: '⏱', rodador: '➖', llano: '➖', sprint: '⚡', final: '🏁' };
  const NOMT = { puerto: 'Puertos', subida: 'Subidas', repecho: 'Repechos', esfuerzo: 'Esfuerzos', rodador: 'Rodador', llano: 'Llanos', sprint: 'Sprints', final: 'Finales' };
  const ORDEN = ['puerto', 'subida', 'repecho', 'esfuerzo', 'rodador', 'llano', 'sprint', 'final'];
  const FUERA = 'Fuera del catálogo';
  const E = { abierta: false, col: 0, iz: 0, it: 0, det: false, quien: null, vuelta: null };
  let ZD = null, CAT = null;
  fetch('terreno/tramos-zonas.json?v=TZ1').then(r => r.json()).then(d => { ZD = d; if (E.abierta) pintar(); }).catch(() => { ZD = {}; });
  fetch('terreno/catalogo-motor.json?v=K10').then(r => r.json()).then(c => { CAT = {}; for (const r of c.rutas) CAT[r.id] = r; if (E.abierta) pintar(); }).catch(() => { CAT = {}; });
  const yo = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const marcas = q => { try { return JSON.parse(localStorage.getItem(q === 'carlos' ? 'simulador-segmentos' : 'simulador-segmentos-' + q) || '{}'); } catch (e) { return {}; } };
  function mejor(G, id) { const k = 'seg-' + id, b = G[k + '#mejor@100']; if (b && b.t) return b; const H = (G[k] || []).filter(x => !x.noCuenta && (x.dif ?? 100) === 100); if (!H.length) return null; return H.reduce((a, x) => x.t < a.t ? x : a); }
  function datos() { const T = (window.SECTORES && SECTORES.todos) || [], G = marcas(E.quien), Z = new Map();
    for (const g of T) { const z = (ZD && ZD[g.id] && ZD[g.id].z) || FUERA; if (!Z.has(z)) Z.set(z, []); const H = (G['seg-' + g.id] || []).filter(x => !x.noCuenta), m = mejor(G, g.id);
      Z.get(z).push({ g, H, m, ult: H.length ? H[H.length - 1] : null, rutas: (ZD && ZD[g.id] && ZD[g.id].r) || [] }); }
    const zonas = [...Z.keys()].sort((a, b) => (a === FUERA) - (b === FUERA) || a.localeCompare(b, 'es'));
    for (const z of zonas) Z.get(z).sort((a, b) => ORDEN.indexOf(a.g.tipo) - ORDEN.indexOf(b.g.tipo) || (b.H.length > 0) - (a.H.length > 0) || (a.g.nombre || '').localeCompare(b.g.nombre || '', 'es'));
    return { zonas, Z }; }
  const RE = document.createElement('div'); RE.id = 'tramosM'; RE.hidden = true; document.body.appendChild(RE);
  const st = document.createElement('style'); st.textContent = `#tramosM{position:fixed;inset:0;z-index:70;background:#0d1014;color:#e9edf1;font-family:Inter,system-ui,sans-serif}
#tramosM .lz{position:absolute;width:1440px;height:900px;transform-origin:0 0;display:flex;flex-direction:column}
#tramosM .bc{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
#tramosM kbd{font:800 12px Inter,sans-serif;padding:2px 7px;border-radius:5px;background:#2b3540;color:inherit;margin-left:8px}
#tramosM .z{padding:10px 14px;border-radius:10px;cursor:pointer;display:flex;justify-content:space-between;gap:10px;font-size:15px}
#tramosM .z.f{background:#1c242c}#tramosM .z.f.on{outline:2px solid ${AC}}
#tramosM table{border-collapse:collapse;width:100%}#tramosM td,#tramosM th{padding:7px 10px;text-align:left;white-space:nowrap}
#tramosM th{font-size:11.5px;letter-spacing:.08em;color:#8b96a1;font-weight:700;position:sticky;top:0;background:#11161c}
#tramosM tr.t{cursor:pointer}#tramosM tr.t:hover td{background:#151b22}#tramosM tr.t.f td{background:#1c242c}#tramosM tr.t.f.on td:first-child{box-shadow:inset 3px 0 0 ${AC}}
#tramosM tr.g td{font-size:12px;letter-spacing:.1em;color:${AC};font-weight:800;padding-top:14px}
#tramosM .num{text-align:right;font-variant-numeric:tabular-nums}`; document.head.appendChild(st);
  function escalar() { const L = RE.querySelector('.lz'); if (!L) return; const s = Math.min(innerWidth / 1440, innerHeight / 900); L.style.transform = 'scale(' + s + ')'; L.style.left = Math.max(0, (innerWidth - 1440 * s) / 2) + 'px'; L.style.top = Math.max(0, (innerHeight - 900 * s) / 2) + 'px'; }
  addEventListener('resize', () => { if (E.abierta) escalar(); });
  function pintar() { if (!E.abierta) return; const cargando = !ZD || !(window.SECTORES && SECTORES.todos);
    const D = cargando ? { zonas: [], Z: new Map() } : datos(); E.iz = Math.max(0, Math.min(D.zonas.length - 1, E.iz)); const zona = D.zonas[E.iz], L = zona ? D.Z.get(zona) : []; E.it = Math.max(0, Math.min(L.length - 1, E.it));
    const quien = E.quien === 'carlos' ? 'Carlos' : E.quien === 'susana' ? 'Susana' : E.quien;
    let h = `<div class="lz"><header style="display:flex;align-items:center;gap:18px;padding:22px 40px 10px">
      <a data-t="volver" style="color:#c5ccd3;font-size:15px;font-weight:600;cursor:pointer">‹ Volver<kbd>Z</kbd></a>
      <span class="bc" style="font-size:30px;font-weight:800;letter-spacing:.02em"><span style="color:${AC}">KHB</span> SIMULADOR</span><div style="flex:1"></div>
      <a data-t="quien" style="cursor:pointer;font-size:15px;color:#c5ccd3">Tiempos de <b style="color:#fff">${esc(quien)}</b><kbd>Y</kbd></a></header>
      <div style="padding:0 40px 8px;display:flex;align-items:baseline;gap:18px"><span class="bc" style="font-size:52px;font-weight:800;text-transform:uppercase">Tramos</span>
      <span style="color:#9aa6b2;font-size:15px">Se cronometran solos al rodar una ruta del catálogo que los tiene. Sin la bici (teclado o pedaleo automático) no se guardan.</span></div>`;
    if (cargando) h += `<div style="padding:40px;color:#9aa6b2;font-size:18px">Cargando los tramos…</div>`;
    else {
      h += `<div style="flex:1;min-height:0;display:grid;grid-template-columns:300px minmax(0,1fr);gap:18px;padding:0 40px 24px">
        <div style="overflow:auto;background:#11161c;border-radius:16px;padding:10px">`;
      D.zonas.forEach((z, i) => { const T = D.Z.get(z), n = T.filter(x => x.H.length).length;
        h += `<div class="z ${i === E.iz ? 'f' : ''} ${i === E.iz && E.col === 0 ? 'on' : ''}" data-z="${i}"><span>${esc(z)}</span><span style="color:#9aa6b2">${n ? '<b style="color:' + AC + '">' + n + '</b> / ' : ''}${T.length}</span></div>`; });
      h += `</div><div style="display:flex;flex-direction:column;min-height:0;background:#11161c;border-radius:16px;overflow:hidden">`;
      const sel = L[E.it];
      h += `<div id="thTabla" style="flex:1;min-height:0;overflow:auto"><table><tr><th></th><th>TRAMO</th><th class="num">KM</th><th class="num">DESNIVEL</th><th class="num">MEJOR</th><th class="num">ÚLTIMO</th><th class="num">VECES</th></tr>`;
      let tipo = null; L.forEach((x, i) => { const g = x.g; if (g.tipo !== tipo) { tipo = g.tipo; h += `<tr class="g"><td colspan="7">${ICONO[tipo] || ''} ${(NOMT[tipo] || tipo || '').toUpperCase()} · ${L.filter(y => y.g.tipo === tipo).length}</td></tr>`; }
        const des = g.desn != null ? Math.round(g.desn) + ' m' + (g.pend != null && g.desn > 20 ? ' · ' + String(g.pend).replace('.', ',') + ' %' : '') : '—';
        h += `<tr class="t ${i === E.it ? 'f' : ''} ${i === E.it && E.col === 1 ? 'on' : ''}" data-i="${i}"><td>${ICONO[g.tipo] || ''}</td><td style="max-width:430px;overflow:hidden;text-overflow:ellipsis">${esc(g.nombre || g.id)}${g.cat ? ' <span style="color:#9aa6b2">· cat. ' + esc(g.cat) + '</span>' : ''}</td>
          <td class="num">${(g.dist / 1000).toFixed(g.dist < 10000 ? 1 : 0).replace('.', ',')}</td><td class="num">${des}</td>
          <td class="num" style="color:${x.m ? AC : '#5c6670'};font-weight:700">${x.m ? mmss(x.m.t) : '—'}</td><td class="num">${x.ult ? mmss(x.ult.t) + ' <span style="color:#8b96a1">' + fechaC(x.ult.fecha) + '</span>' : '—'}</td><td class="num">${x.H.length || '—'}</td></tr>`; });
      h += `</table></div>`;
      if (E.det && sel) { const g = sel.g, H = sel.H.slice().reverse().slice(0, 12), rutas = sel.rutas.map(id => (CAT && CAT[id] && CAT[id].nombre) || id);
        h += `<div style="border-top:1px solid #222a33;padding:14px 18px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:22px;max-height:300px">
          <div style="min-height:0;overflow:auto"><div class="bc" style="font-size:24px;font-weight:800">${ICONO[g.tipo] || ''} ${esc(g.nombre || g.id)}</div>
            <div style="color:#9aa6b2;font-size:13px;margin:4px 0 10px">${(g.dist / 1000).toFixed(1).replace('.', ',')} km${g.desn ? ' · ' + Math.round(g.desn) + ' m de desnivel' : ''}${g.pend ? ' · ' + String(g.pend).replace('.', ',') + ' % de media' : ''}${g.viejo ? ' · viene del simulador viejo' : ''}</div>
            ${H.length ? `<table><tr><th>FECHA</th><th class="num">TIEMPO</th><th class="num">VATIOS</th><th class="num">PULSO</th></tr>${H.map(r => `<tr><td>${fechaC(r.fecha)}</td><td class="num" style="${sel.m && r.t === Math.round(sel.m.t) ? 'color:' + AC + ';font-weight:800' : ''}">${mmss(r.t)}</td><td class="num">${r.w ? r.w + ' W' : '—'}</td><td class="num">${r.p ? r.p + ' ppm' : '—'}</td></tr>`).join('')}</table>` : '<div style="color:#9aa6b2">Todavía no lo has hecho.</div>'}</div>
          <div style="min-height:0;overflow:auto"><div style="font-size:12px;letter-spacing:.1em;color:#8b96a1;font-weight:700;margin-bottom:6px">EN ESTAS RUTAS DEL CATÁLOGO</div>${rutas.length ? rutas.map(n => `<div style="padding:4px 0;font-size:14px">• ${esc(n)}</div>`).join('') : '<div style="color:#9aa6b2;font-size:14px">En ninguna ruta del catálogo: se cronometra si pasas por él.</div>'}</div></div>`; }
      h += `<div style="padding:8px 18px;border-top:1px solid #222a33;color:#8b96a1;font-size:13px">↑↓ elegir · ← → zonas / tramos · B ${E.det ? 'cerrar el tramo' : 'ver el tramo'} · Y otro corredor · Z volver</div></div></div>`;
    }
    h += `</div>`; RE.innerHTML = h; escalar();
    const F = RE.querySelector('tr.t.f'); if (F && E.col === 1) F.scrollIntoView({ block: 'nearest' }); const FZ = RE.querySelector('.z.f'); if (FZ) FZ.scrollIntoView({ block: 'nearest' });
    if (cargando) setTimeout(pintar, 700); }
  RE.addEventListener('click', e => { const t = e.target.closest('[data-t],[data-z],tr.t'); if (!t) return;
    if (t.dataset.t === 'volver') return cerrar(true); if (t.dataset.t === 'quien') return mando('Y');
    if (t.dataset.z != null) { E.iz = +t.dataset.z; E.it = 0; E.col = 0; E.det = false; return pintar(); }
    if (t.dataset.i != null) { const i = +t.dataset.i; if (E.col === 1 && E.it === i) E.det = !E.det; else E.det = true; E.it = i; E.col = 1; pintar(); } });
  function cerrar(volver) { RE.hidden = true; E.abierta = false; const v = E.vuelta; E.vuelta = null; if (volver && v) v(); }
  function abrir(vuelta) { E.vuelta = vuelta || null; E.abierta = true; E.quien = E.quien || yo(); E.det = false; RE.hidden = false; pintar(); }
  function mando(b) { if (!E.abierta) return false; const D = datos(), nZ = D.zonas.length || 1, nT = (D.Z.get(D.zonas[E.iz]) || []).length || 1;
    if (b === 'arr' || b === 'ab') { const d = b === 'arr' ? -1 : 1; if (E.col === 0) { E.iz = (E.iz + d + nZ) % nZ; E.it = 0; E.det = false; } else E.it = (E.it + d + nT) % nT; }
    else if (b === 'der') E.col = 1; else if (b === 'izq') { E.col = 0; E.det = false; }
    else if (b === 'B') { if (E.col === 0) E.col = 1; else E.det = !E.det; }
    else if (b === 'Y') E.quien = E.quien === 'carlos' ? 'susana' : 'carlos';
    else if (b === 'Z') { if (E.det) E.det = false; else if (E.col === 1) E.col = 0; else { cerrar(true); return true; } }
    pintar(); return true; }
  window.addEventListener('keydown', e => { if (!E.abierta) return; const T = { ArrowLeft: 'izq', ArrowRight: 'der', ArrowUp: 'arr', ArrowDown: 'ab', Enter: 'B', b: 'B', B: 'B', z: 'Z', Z: 'Z', y: 'Y', Y: 'Y', Escape: 'Z' }[e.key]; if (T) { e.preventDefault(); e.stopImmediatePropagation(); mando(T); } }, true);
  return { abrir, cerrar, mando, abierta: () => E.abierta };
})();
