/* ficha-ajustes-motor.js · 9-dic noche (Carlos: «copiar ventanas del simulador viejo al nuevo y copiar la configuración»).
   «Mi ficha» y «Ajustes» con el diseño de los menús nuevos, leyendo y guardando en las MISMAS claves que el simulador viejo
   (simulador-ftp, simulador-peso, simulador-techo-pulso, simulador-historial, simulador-intervals, simulador-icu-subir, simulador-hud-clasico…;
   para Susana, con «-susana» al final), así sale todo lo que ya tenías. Las fichas guardadas de cada salida, del IndexedDB «simulador-fichas».
   Se manejan con el mando o el teclado: ↑ ↓ elegir · ← → cambiar · B entrar · Z volver. */
(function () {
  const $ = id => document.getElementById(id);
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const K = k => usuario() === 'carlos' ? k : k + '-' + usuario();
  const leer = (k, d) => { try { const v = localStorage.getItem(K(k)); return v == null ? d : v; } catch (e) { return d; } };
  const poner = (k, v) => { try { if (v == null) localStorage.removeItem(K(k)); else localStorage.setItem(K(k), String(v)); } catch (e) {} };
  const leerG = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };   /* sin usuario: la narración es de la máquina, como en el viejo */
  const leerJ = (k, d) => { try { return JSON.parse(localStorage.getItem(K(k)) || 'null') || d; } catch (e) { return d; } };
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
  const hms = t => { t = Math.round(t || 0); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
  const ftp = () => +leer('simulador-ftp', 0) || (usuario() === 'susana' ? 100 : 182);
  const peso = () => +leer('simulador-peso', 0) || (window.Rodar && Rodar.kg) || null;
  const techo = () => +leer('simulador-techo-pulso', 0) || null;
  const DUR = [5, 15, 30, 60, 300, 1200, 3600], NDUR = ['5 s', '15 s', '30 s', '1 min', '5 min', '20 min', '60 min'];
  const AC = '#c6f432';
  /* la capa, con el mismo lienzo de 1440×900 de los menús */
  const st = document.createElement('style'); st.textContent = `
#pantallaM{position:fixed;inset:0;z-index:96;background:#0d1014;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#e9edf1}#pantallaM[hidden]{display:none}
#pantallaM .lz{position:absolute;left:0;top:0;width:1440px;height:900px;transform-origin:0 0;box-sizing:border-box}
#pantallaM .bc{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
#pantallaM kbd{font:800 12px Inter,sans-serif;padding:2px 7px;border-radius:5px;background:#2b3540;color:inherit;margin-left:6px}
#pantallaM .et{font-size:11px;font-weight:700;letter-spacing:.12em;color:#9aa6b2}
#pantallaM .cjm{background:#151a20;border:2px solid #232a33;border-radius:18px;padding:18px 22px;box-sizing:border-box}
#pantallaM .fila{display:flex;justify-content:space-between;align-items:center;gap:14px;padding:11px 14px;border-radius:10px;border:2px solid transparent;cursor:pointer}
#pantallaM .fila.foco{border-color:${AC};background:#1b2026}
#pantallaM .fila b{font-size:16px}#pantallaM .fila span{color:#c5ccd3;font-weight:600;font-size:15px;text-align:right}
#pantallaM .dato{background:#1b2026;border-radius:12px;padding:10px 14px}#pantallaM .dato small{display:block;font:600 12px Inter,sans-serif;color:#8b96a1}#pantallaM .dato b{font:800 30px 'Barlow Condensed',Inter,sans-serif}
#pantallaM .sal{display:grid;grid-template-columns:90px minmax(0,1fr) 70px 70px 60px 50px;gap:10px;align-items:center;padding:8px 12px;border-radius:10px;border:2px solid transparent;font-size:14px;cursor:pointer}
#pantallaM .sal.foco{border-color:${AC};background:#1b2026}#pantallaM .sal span:not(:nth-child(2)){text-align:right;color:#c5ccd3}`;
  document.head.appendChild(st);
  const P = document.createElement('div'); P.id = 'pantallaM'; P.hidden = true; P.innerHTML = '<div class="lz"></div>'; document.body.appendChild(P); const Z = P.querySelector('.lz');
  function escalar() { const s = Math.min(innerWidth / 1440, innerHeight / 900); Z.style.transform = 'scale(' + s + ')'; Z.style.left = Math.max(0, (innerWidth - 1440 * s) / 2) + 'px'; Z.style.top = Math.max(0, (innerHeight - 900 * s) / 2) + 'px'; }
  addEventListener('resize', () => { if (!P.hidden) escalar(); });
  const E = { modo: null, i: 0, volver: null, visor: null, form: null };
  const cab = t => `<header style="display:flex;align-items:center;gap:22px;height:72px;padding:0 40px;border-bottom:1px solid #1b2128"><span class="bc" data-volver style="font-size:26px;font-weight:800;cursor:pointer">‹ Volver<kbd>Z</kbd></span><span class="bc" style="font-size:26px;font-weight:800"><b style="color:${AC}">KHB</b> SIMULADOR</span><span style="margin-left:auto;color:#9aa6b2;font-weight:600">${esc(({ carlos: 'Carlos', susana: 'Susana' })[usuario()] || usuario())}</span></header>`
    + `<h1 class="bc" style="font-size:48px;font-weight:800;text-transform:uppercase;margin:16px 40px 12px">${t}</h1>`;
  const pie = t => `<div style="position:absolute;left:0;right:0;bottom:18px;display:flex;justify-content:center;gap:26px;color:#c5ccd3;font-weight:600;font-size:14px">${t}</div>`;
  /* ---------- MI FICHA ---------- */
  function historial() { const H = leerJ('simulador-historial', []); return Array.isArray(H) ? H.slice().sort((a, b) => a.fecha < b.fecha ? 1 : -1) : []; }
  function mejores90(H) { const d90 = Date.now() - 90 * 864e5, m = DUR.map(() => null); for (const a of H) if (a.b && new Date(a.fecha) >= d90) a.b.forEach((w, i) => { if (w && (!m[i] || w > m[i])) m[i] = w; }); return m; }
  function pintarFicha() { const H = historial(), M = mejores90(H), F = ftp(), kg = peso(), tp = techo(), eftp = Math.max(M[5] ? Math.round(M[5] * 0.95) : 0, M[6] || 0) || null;
    const datos = [['ftp', 'FTP', F + ' W', true], ['peso', 'Peso', kg ? String(Math.round(kg * 10) / 10).replace('.', ',') + ' kg' : '—', true], ['techo', 'Techo de pulso', tp ? tp + ' ppm' : '—', true]];
    E.filas = datos.map(d => d[0]).concat(H.slice(0, 40).map((_, i) => 'h' + i));
    const foco = E.filas[E.i];
    let h = cab('Mi ficha') + '<div style="display:grid;grid-template-columns:520px minmax(0,1fr);gap:22px;padding:0 40px">';
    h += '<div style="display:flex;flex-direction:column;gap:16px"><div class="cjm"><div class="et" style="margin-bottom:10px">TUS DATOS · ← → para cambiarlos</div>'
      + datos.map(([k, n, v]) => `<div class="fila${foco === k ? ' foco' : ''}" data-f="${k}"><b>${n}</b><span>‹ ${v} ›</span></div>`).join('')
      + `<div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:12px"><div class="dato"><small>W/kg al FTP</small><b>${kg ? (F / kg).toFixed(2).replace('.', ',') : '—'}</b></div><div class="dato"><small>FTP estimado (20 y 60 min, 90 días)</small><b>${eftp ? eftp + ' W' : '—'}</b></div></div></div>`
      + '<div class="cjm"><div class="et" style="margin-bottom:10px">MEJORES MARCAS · 90 DÍAS</div><canvas id="fmCurva" style="width:100%;height:150px"></canvas>'
      + '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;margin-top:8px;text-align:center">' + M.map((w, i) => `<div><div style="font-size:11px;color:#8b96a1">${NDUR[i]}</div><b style="font:800 20px 'Barlow Condensed',Inter,sans-serif">${w || '—'}</b></div>`).join('') + '</div></div></div>';
    h += '<div class="cjm" style="height:640px;display:flex;flex-direction:column"><div class="et" style="margin-bottom:8px">TUS SALIDAS · ' + H.length + ' · B ver su ficha</div><div style="display:grid;grid-template-columns:90px minmax(0,1fr) 70px 70px 60px 50px;gap:10px;padding:0 14px 6px;font-size:11px;color:#8b96a1;font-weight:700"><span>FECHA</span><span>SALIDA</span><span style="text-align:right">TIEMPO</span><span style="text-align:right">KM</span><span style="text-align:right">W</span><span style="text-align:right">TSS</span></div><div id="fmLista" style="overflow:auto;flex:1">'
      + (H.length ? H.slice(0, 40).map((a, i) => `<div class="sal${foco === 'h' + i ? ' foco' : ''}" data-f="h${i}"><span style="text-align:left!important">${new Date(a.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: '2-digit' })}</span><span>${esc(a.nombre || '—')}${a.simulador === 'nuevo' ? ' <small style="color:' + AC + '">· nuevo</small>' : ''}</span><span>${hms(a.seg)}</span><span>${a.dist ? (a.dist / 1000).toFixed(1).replace('.', ',') : '—'}</span><span>${a.wMed || '—'}</span><span>${a.tss || '—'}</span></div>`).join('') : '<div style="color:#9aa6b2;padding:14px">Aún no hay salidas guardadas.</div>')
      + '</div></div></div>' + pie('<span><kbd>↑ ↓</kbd> elegir</span><span><kbd>← →</kbd> cambiar</span><span><kbd>B</kbd> ver la ficha de la salida</span><span><kbd>Z</kbd> volver</span>');
    Z.innerHTML = h; curva(M); const f = Z.querySelector('.foco'); if (f) f.scrollIntoView({ block: 'nearest' });
    Z.querySelectorAll('[data-f]').forEach(n => n.onclick = ev => { E.i = E.filas.indexOf(n.dataset.f); const r_ = n.getBoundingClientRect(), k_ = n.dataset.f; if (/^(ftp|peso|techo|narra|calidad)$/.test(k_)) { const fl = ev.target.closest('[data-d]'); if (fl) { cambiar(k_, +fl.dataset.d); pintar(); } return; } accion('B'); });   /* 11-dic (Carlos: «muevo el peso y pulse donde pulse solo sube»): mitad izquierda ‹ baja, mitad derecha › sube */ }
  function curva(M) { const cv = $('fmCurva'); if (!cv) return; const W = cv.width = cv.clientWidth * 2, Hh = cv.height = cv.clientHeight * 2, g = cv.getContext('2d'), V = M.filter(Boolean); if (!V.length) { g.fillStyle = '#6e7681'; g.font = '600 24px Inter'; g.fillText('Sin salidas en los últimos 90 días', 20, 60); return; }
    const mx = Math.max(...V) * 1.1, X = i => i / (M.length - 1) * (W - 40) + 20, Y = w => Hh - 16 - w / mx * (Hh - 30); g.strokeStyle = '#232a33'; g.lineWidth = 1; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(0, Hh * k / 4); g.lineTo(W, Hh * k / 4); g.stroke(); }
    const F = ftp(); g.strokeStyle = '#6e7681'; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(0, Y(F)); g.lineTo(W, Y(F)); g.stroke(); g.setLineDash([]); g.fillStyle = '#9aa6b2'; g.font = '600 20px Inter'; g.fillText('FTP ' + F + ' W', W - 150, Y(F) - 8);
    g.strokeStyle = AC; g.lineWidth = 5; g.beginPath(); let p = false; M.forEach((w, i) => { if (!w) return; p ? g.lineTo(X(i), Y(w)) : (g.moveTo(X(i), Y(w)), p = true); }); g.stroke(); }
  async function verFicha(a) { try { const db = await new Promise((ok, mal) => { const r = indexedDB.open('simulador-fichas', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); });
      const F = await new Promise((ok, mal) => { const t = db.transaction('f', 'readonly'), q = t.objectStore('f').get(usuario() + '|' + a.fecha); q.onsuccess = () => ok(q.result || null); q.onerror = () => mal(q.error); });
      if (!F || !F.html) { aviso('Esta salida no tiene ficha guardada (se guardan desde el 24-nov)'); return; }
      E.visor = F; Z.innerHTML = '<div style="position:absolute;inset:0">' + F.html + '</div>' + pie('<span style="background:#0d1014;padding:6px 12px;border-radius:8px"><kbd>Z</kbd> o <kbd>B</kbd> volver a Mi ficha</span>'); } catch (e) { aviso('No se pudo abrir la ficha: ' + e.message); } }
  /* 12-dic (Carlos: «haz lo de los platos, piñones, los metros que se avanzan por pedalada»): el perfil de marchas del viejo (simulador-perfiles-marchas,
     el mismo que lee la casilla MARCHA de hud-motor.js): nombre, platos y piñones; con él se traduce la posición que manda la bici a dientes y metros por pedalada */
  const RUEDA_M = 2.105, PERFIL0 = { nombre: 'Shimano 10-36 · 50/30', platos: [30, 50], pinones: [9, 10, 11, 12, 13, 14, 16, 18, 20, 23, 27, 31, 36] };
  function marchas() { const g = leerJ('simulador-perfiles-marchas', null); return g && g.perfiles && g.perfiles.length ? { perfiles: g.perfiles, activo: Math.min(g.activo || 0, g.perfiles.length - 1) } : { perfiles: [PERFIL0], activo: 0 }; }
  const perfilM = () => { const g = marchas(); return g.perfiles[g.activo]; };
  const mTxt = m => m.toFixed(2).replace('.', ',') + ' m';
  function resumenM(P) { const pl = [...P.platos].sort((a, b) => b - a), pi = [...P.pinones].sort((a, b) => a - b); return pl.join('/') + ' · ' + pi.length + ' piñones ' + pi[0] + '-' + pi[pi.length - 1]; }
  /* ---------- AJUSTES ---------- */
  /* 11-dic (Carlos: «trae el selector de calidad»): el <select id="calidad3d"> del viejo, guardado en simulador-calidad como allí.
     En el nuevo lo leen los corredores (con detalle hasta 60 m en alta, 40 en media, 25 en baja; más lejos, silueta de una pieza) y las piezas de los edificios. */
  function selCalidad() { let s_ = document.getElementById('calidad3d'); if (!s_) { s_ = document.createElement('select'); s_.id = 'calidad3d'; s_.style.display = 'none';
      for (const v of ['alta', 'media', 'baja']) { const o = document.createElement('option'); o.value = v; o.textContent = 'Calidad: ' + v; s_.appendChild(o); }
      let c = 'media'; try { c = localStorage.getItem('simulador-calidad') || 'media'; } catch (e) {} s_.value = ['alta', 'media', 'baja'].includes(c) ? c : 'media'; document.body.appendChild(s_); } return s_; }
  function calidadTexto() { const v = selCalidad().value; return v + ' · corredores con detalle hasta ' + ({ alta: 60, media: 40, baja: 25 })[v] + ' m'; }
  try { if (document.body) selCalidad(); else addEventListener('DOMContentLoaded', selCalidad); } catch (e) {}
  function filasAjustes() { let ic = null; try { ic = JSON.parse(localStorage.getItem(K('simulador-intervals')) || 'null'); } catch (e) {} const A = window.APARATOS && APARATOS.estado || {};
    const est = k => { const t = A[k] || 'sin conectar', b = window.APARATOS && APARATOS.bateria && APARATOS.bateria[k]; return esc(t) + (b != null ? ' · 🔋 ' + b + ' %' : ''); };
    return [['Intervals', 'La clave solo se guarda en este navegador. Solo sube Carlos.', [
        ['icu', 'Clave de la API', ic ? '✅ conectado' + (ic.nombre ? ' · ' + esc(ic.nombre) : '') + ' · B para cambiarla' : 'sin conectar · B para ponerla'],
        ['subir', 'Subir al terminar', '‹ ' + (leer('simulador-icu-subir', 'si') === 'no' ? 'no' : 'sí') + ' ›']]],
      ['Tus salidas', 'Se guardan también en tu repositorio privado, como en la versión vieja', (() => { const SM = window.SYNC_MOTOR; return [
        ['sync', 'Guardar en tu repositorio', SM ? esc(SM.estado()) + (SM.hayClave() ? ' · B sincronizar ahora' : '') : 'no cargado'],
        ['exportar', 'Exportar mis salidas', 'B · descarga un fichero con todas'],
        ['importar', 'Importar salidas', 'B · elige el fichero exportado en otro aparato']]; })()],
      ['Ventanas al rodar', '', [
        ['hud', 'Ventanas', '‹ ' + (localStorage.getItem('simulador-hud-clasico') === '1' ? 'clásicas (marcador pequeño)' : 'grandes') + ' ›'],
        ['recolocar', 'Recolocar ventanas', 'B · vuelven a su sitio'],
        ['calidad', 'Calidad gráfica', '‹ ' + calidadTexto() + ' ›'],
        ['mancha', 'Mancha bajo las bicis', '‹ ' + (window.MEJORA_GRAF && MEJORA_GRAF.mancha ? 'sí' : 'no') + ' ›'],   /* 29-dic P185 */
        ['narra', 'Narradores', '‹ ' + (() => { const N_ = window.NARRADOR; const n = (N_ && N_.NARR.nivel) || leerG('simulador-narracion', 'normal'); return (N_ && N_.NOMBRE[n]) || n; })() + ' ›']]],
      ['Tu ficha', 'También se cambia en Mi ficha', [
        ['ftp', 'FTP', '‹ ' + ftp() + ' W ›'], ['peso', 'Peso', '‹ ' + (peso() ? String(Math.round(peso() * 10) / 10).replace('.', ',') + ' kg' : '—') + ' ›'], ...(leer('simulador-peso-amano', '') === '1' ? [['pesoapp', 'Peso puesto a mano', 'usar el de la báscula ›']] : []), ['techo', 'Techo de pulso', '‹ ' + (techo() ? techo() + ' ppm' : '—') + ' ›'], ['marchas', 'Platos y piñones', esc(resumenM(perfilM())) + ' · B cambiar']]],
      ['Mandos', 'Los conocidos se conectan solos al abrir · OBS tiene que estar abierto', [
        ['bici', 'Bici KICKR', est('bici') + ' · B conectar'], ['playI', 'Play izquierdo', est('playI') + ' · B'], ['playD', 'Play derecho', est('playD') + ' · B'], ['pulso', 'Pulsómetro', est('pulso') + ' · B'],
        ['obs', 'Grabar con OBS', (() => { const o = obsC(), G_ = window.GRABAR_SIM; return o && o.host ? esc(o.host) + (G_ && G_.OBS.estado ? ' · ' + (G_.OBS.estado === 'ok' ? 'conectado' : G_.OBS.estado) : ' · sin probar') : 'no · graba Chrome'; })() + ' · B']]]]; }   /* 12-dic: OBS en Mandos (como el viejo, v177; misma clave simulador-obs). Un bloque aparte no cabía en la pantalla (captura de Carlos, 20:47); probar va en «Guardar y probar» */
  function obsC() { try { return JSON.parse(localStorage.getItem('simulador-obs') || 'null'); } catch (e) { return null; } }
  function pintarAjustes() { const G = filasAjustes(); E.filas = []; G.forEach(g => g[2].forEach(x => E.filas.push(x[0]))); E.i = Math.max(0, Math.min(E.filas.length - 1, E.i)); const foco = E.filas[E.i];
    const col = gs => gs.map(([t, sub, F]) => `<div class="cjm"><div class="bc" style="font-size:24px;font-weight:800;text-transform:uppercase">${t}</div>${sub ? `<div style="color:#8b96a1;font-size:13px;margin:2px 0 8px">${sub}</div>` : '<div style="height:8px"></div>'}` + F.map(([k, n, v]) => `<div class="fila${foco === k ? ' foco' : ''}" style="padding:7px 14px" data-f="${k}"><b>${n}</b><span>${/^(ftp|peso|techo|narra|calidad)$/.test(k) ? v.replace(/^‹ (.*) ›$/, '<i data-d="-1" style="font-style:normal;padding:0 18px;cursor:pointer">‹</i>$1<i data-d="1" style="font-style:normal;padding:0 18px;cursor:pointer">›</i>') : v}</span></div>`).join('') + '</div>').join('');
    let h = cab('Ajustes') + '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px;padding:0 40px"><div style="display:flex;flex-direction:column;gap:16px">' + col(G.slice(0, 3)) + '</div><div style="display:flex;flex-direction:column;gap:16px">' + col(G.slice(3)) + '</div></div>';
    const inp = 'display:block;width:100%;margin-top:4px;padding:10px;border-radius:8px;border:1px solid #39434e;background:#0d1014;color:#fff;font-size:16px;box-sizing:border-box';
    if (E.form === 'obs') { const o = obsC() || {}; h += `<div style="position:absolute;inset:0;background:#000a;display:flex;align-items:center;justify-content:center"><div class="cjm" style="width:620px;display:flex;flex-direction:column;gap:12px"><div class="bc" style="font-size:28px;font-weight:800">GRABAR CON OBS</div>
      <div style="color:#9aa6b2;font-size:13px">En OBS: Herramientas → Ajustes del servidor WebSocket → activar. La contraseña se queda solo en este navegador.</div>
      <label style="color:#9aa6b2;font-size:13px">Servidor<input id="foH" style="${inp}" value="${esc(o.host || 'localhost:4455')}"></label>
      <label style="color:#9aa6b2;font-size:13px">Contraseña<input id="foC" type="password" autocomplete="off" style="${inp}" value="${esc(o.clave || '')}"></label>
      <div style="display:flex;gap:10px"><button id="foOk" style="flex:1;padding:12px;border-radius:10px;border:0;background:${AC};color:#0d1014;font-weight:800">Guardar y probar</button><button id="foQuitar" style="padding:12px;border-radius:10px;border:1px solid #39434e;background:none;color:#fff">Sin OBS (graba Chrome)</button><button id="foNo" style="padding:12px;border-radius:10px;border:1px solid #39434e;background:none;color:#fff">Cancelar</button></div></div></div>`; }
    else if (E.form === 'marchas') { const P = perfilM(); h += `<div style="position:absolute;inset:0;background:#000a;display:flex;align-items:center;justify-content:center"><div class="cjm" style="width:620px;display:flex;flex-direction:column;gap:12px"><div class="bc" style="font-size:28px;font-weight:800">PLATOS Y PIÑONES</div>
      <div style="color:#9aa6b2;font-size:13px">Los de tu bici en la app de Wahoo. Con ellos la casilla MARCHA dice qué llevas y cuántos metros avanzas en cada pedalada (rueda de 2,105 m).</div>
      <label style="color:#9aa6b2;font-size:13px">Nombre<input id="fmMn" style="${inp}" value="${esc(P.nombre)}"></label>
      <label style="color:#9aa6b2;font-size:13px">Platos (dientes)<input id="fmMp" style="${inp}" value="${[...P.platos].sort((a, b) => b - a).join(', ')}"></label>
      <label style="color:#9aa6b2;font-size:13px">Piñones, del menor al mayor<input id="fmMi" style="${inp}" value="${[...P.pinones].sort((a, b) => a - b).join(', ')}"></label>
      <div id="fmMr" style="font-size:15px;color:#e9edf1"></div>
      <div style="display:flex;gap:10px"><button id="fmMok" style="flex:1;padding:12px;border-radius:10px;border:0;background:${AC};color:#0d1014;font-weight:800">Guardar</button><button id="fmMdef" style="padding:12px;border-radius:10px;border:1px solid #39434e;background:none;color:#fff">Los de fábrica</button><button id="fmMno" style="padding:12px;border-radius:10px;border:1px solid #39434e;background:none;color:#fff">Cancelar</button></div></div></div>`; }
    else if (E.form) h += `<div style="position:absolute;inset:0;background:#000a;display:flex;align-items:center;justify-content:center"><div class="cjm" style="width:560px;display:flex;flex-direction:column;gap:12px"><div class="bc" style="font-size:28px;font-weight:800">INTERVALS</div>
      <label style="color:#9aa6b2;font-size:13px">Número de atleta (i123456)<input id="fmA" style="display:block;width:100%;margin-top:4px;padding:10px;border-radius:8px;border:1px solid #39434e;background:#0d1014;color:#fff;font-size:16px"></label>
      <label style="color:#9aa6b2;font-size:13px">Clave de la API<input id="fmB" type="password" style="display:block;width:100%;margin-top:4px;padding:10px;border-radius:8px;border:1px solid #39434e;background:#0d1014;color:#fff;font-size:16px"></label>
      <div style="display:flex;gap:10px"><button id="fmOk" style="flex:1;padding:12px;border-radius:10px;border:0;background:${AC};color:#0d1014;font-weight:800">Guardar</button><button id="fmQuitar" style="padding:12px;border-radius:10px;border:1px solid #39434e;background:none;color:#fff">Quitar la clave</button><button id="fmNo" style="padding:12px;border-radius:10px;border:1px solid #39434e;background:none;color:#fff">Cancelar</button></div></div></div>`;
    h += pie('<span><kbd>↑ ↓</kbd> elegir</span><span><kbd>← →</kbd> cambiar</span><span><kbd>B</kbd> entrar</span><span><kbd>Z</kbd> volver</span>');
    Z.innerHTML = h; Z.querySelectorAll('[data-f]').forEach(n => n.onclick = ev => { E.i = E.filas.indexOf(n.dataset.f); const r_ = n.getBoundingClientRect(), k_ = n.dataset.f; if (/^(ftp|peso|techo|narra|calidad)$/.test(k_)) { const fl = ev.target.closest('[data-d]'); if (fl) { cambiar(k_, +fl.dataset.d); pintar(); } return; } accion('B'); });   /* 11-dic (Carlos: «muevo el peso y pulse donde pulse solo sube»): mitad izquierda ‹ baja, mitad derecha › sube */
    if (E.form === 'obs') { $('foH').focus(); $('foNo').onclick = () => { E.form = false; pintarAjustes(); };
      $('foQuitar').onclick = () => { try { localStorage.removeItem('simulador-obs'); } catch (e) {} if (window.GRABAR_SIM) GRABAR_SIM.OBS.estado = ''; E.form = false; aviso('Sin OBS: la G graba con Chrome'); pintarAjustes(); };
      $('foOk').onclick = () => { const o = { host: $('foH').value.trim().replace(/^wss?:\/\//, '') || 'localhost:4455', clave: $('foC').value }; try { localStorage.setItem('simulador-obs', JSON.stringify(o)); } catch (e) {} E.form = false; pintarAjustes(); if (window.GRABAR_SIM) GRABAR_SIM.obsProbar().then(() => pintarAjustes()); }; }
    else if (E.form === 'marchas') { const nums = t => t.split(/[^0-9]+/).map(Number).filter(n => n >= 5 && n <= 80), leerF = () => ({ nombre: $('fmMn').value.trim() || 'Mi bici', platos: nums($('fmMp').value), pinones: nums($('fmMi').value).sort((a, b) => a - b) });
      const resumen = () => { const P = leerF(); if (!P.platos.length || P.pinones.length < 2) { $('fmMr').textContent = 'Faltan platos o piñones.'; return; } const pl = [...P.platos].sort((a, b) => b - a);
        $('fmMr').innerHTML = 'Más dura <b>' + pl[0] + '×' + P.pinones[0] + '</b> = ' + mTxt(pl[0] / P.pinones[0] * RUEDA_M) + ' por pedalada · más blanda <b>' + pl[pl.length - 1] + '×' + P.pinones[P.pinones.length - 1] + '</b> = ' + mTxt(pl[pl.length - 1] / P.pinones[P.pinones.length - 1] * RUEDA_M); };
      ['fmMn', 'fmMp', 'fmMi'].forEach(i => $(i).oninput = resumen); resumen(); $('fmMp').focus();
      const guardarM = P => { const g = marchas(); g.perfiles[g.activo] = P; try { localStorage.setItem(K('simulador-perfiles-marchas'), JSON.stringify({ perfiles: g.perfiles, activo: g.activo })); } catch (e) {} E.form = false; aviso('Marchas: ' + resumenM(P)); pintarAjustes(); };
      $('fmMno').onclick = () => { E.form = false; pintarAjustes(); }; $('fmMdef').onclick = () => guardarM(JSON.parse(JSON.stringify(PERFIL0)));
      $('fmMok').onclick = () => { const P = leerF(); if (!P.platos.length || P.pinones.length < 2) { aviso('Faltan platos o piñones'); return; } guardarM(P); }; }
    else if (E.form) { let ic = null; try { ic = JSON.parse(localStorage.getItem(K('simulador-intervals')) || 'null'); } catch (e) {} $('fmA').value = ic ? ic.atleta : ''; $('fmA').focus();
      $('fmNo').onclick = () => { E.form = false; pintarAjustes(); }; $('fmQuitar').onclick = () => { try { localStorage.removeItem(K('simulador-intervals')); } catch (e) {} E.form = false; aviso('Intervals desconectado en este navegador'); pintarAjustes(); };
      $('fmOk').onclick = async () => { const atleta = $('fmA').value.trim(), clave = $('fmB').value.trim(); if (!atleta || !clave) { aviso('Faltan el número de atleta o la clave'); return; } const c = { atleta, clave };
        try { const r = await fetch('https://intervals.icu/api/v1/athlete/' + encodeURIComponent(atleta), { headers: { Authorization: 'Basic ' + btoa('API_KEY:' + clave) } }); if (!r.ok) { aviso('Intervals no acepta esos datos (' + r.status + ')'); return; } const j = await r.json(); c.nombre = j.name || j.firstname || atleta; }
        catch (e) { aviso('No he podido hablar con Intervals; se guarda igual y lo intento al terminar'); }
        try { localStorage.setItem(K('simulador-intervals'), JSON.stringify(c)); } catch (e) {} E.form = false; pintarAjustes(); }; } }
  /* ---------- común ---------- */
  function aviso(t) { const a = document.createElement('div'); a.textContent = t; a.style.cssText = 'position:absolute;left:50%;top:90px;transform:translateX(-50%);background:#1f4fa8;color:#fff;font:600 15px Inter,sans-serif;padding:10px 18px;border-radius:10px;z-index:5'; Z.appendChild(a); setTimeout(() => a.remove(), 2800); }
  function cambiar(k, d) {
    if (k === 'ftp') poner('simulador-ftp', Math.max(50, ftp() + 5 * d));
    else if (k === 'peso') { poner('simulador-peso', Math.max(30, Math.round(((peso() || 70) + 0.5 * d) * 10) / 10)); poner('simulador-peso-amano', '1'); if (window.Rodar && Rodar.cuerpo) Rodar.cuerpo(); }
    else if (k === 'pesoapp') { try { localStorage.removeItem(K('simulador-peso-amano')); localStorage.removeItem(K('simulador-peso')); } catch (e) {} if (window.Rodar && Rodar.cuerpo) Rodar.cuerpo(); }   /* 11-dic: volver a la báscula de la app, como el viejo */
    else if (k === 'techo') poner('simulador-techo-pulso', Math.max(100, (techo() || 160) + d));
    else if (k === 'subir') poner('simulador-icu-subir', leer('simulador-icu-subir', 'si') === 'no' ? 'si' : 'no');
    else if (k === 'narra') { const N_ = window.NARRADOR, L_ = (N_ && N_.NIVELES) || ['normal', 'poca', 'nada', 'mucha'], n = (N_ && N_.NARR.nivel) || leerG('simulador-narracion', 'normal'), nx = L_[(L_.indexOf(n) + (d < 0 ? L_.length - 1 : 1)) % L_.length];
      if (N_ && N_.ponerNivel) N_.ponerNivel(nx); else try { localStorage.setItem('simulador-narracion', nx); } catch (e) {} }   /* 11-dic: cuánto hablan los narradores (antes con la M) */
    else if (k === 'calidad') { const s_ = selCalidad(), L_ = ['alta', 'media', 'baja'], nx = L_[(L_.indexOf(s_.value) + (d < 0 ? L_.length - 1 : 1)) % L_.length]; s_.value = nx;
      try { localStorage.setItem('simulador-calidad', nx); } catch (e) {} aviso('Calidad ' + calidadTexto()); }   /* 11-dic: el selector de calidad del viejo (misma clave simulador-calidad) */
    else if (k === 'mancha') { if (window.MEJORA_GRAF && MEJORA_GRAF.ponMancha) MEJORA_GRAF.ponMancha(!MEJORA_GRAF.mancha); }
    else if (k === 'hud') { try { localStorage.setItem('simulador-hud-clasico', localStorage.getItem('simulador-hud-clasico') === '1' ? '0' : '1'); } catch (e) {} }
    else return false; return true; }
  function pintar() { if (E.modo === 'ficha') pintarFicha(); else pintarAjustes(); escalar(); const v = Z.querySelector('[data-volver]'); if (v) v.onclick = () => cerrar(); }
  function accion(b) { if (E.visor) { if (b === 'Z' || b === 'B') { E.visor = null; pintar(); } return; } if (E.form) { if (b === 'Z') { E.form = false; pintar(); } return; }
    const k = E.filas[E.i];
    if (b === 'arr' || b === 'ab') { E.i = (E.i + (b === 'ab' ? 1 : E.filas.length - 1)) % E.filas.length; pintar(); }
    else if (b === 'izq' || b === 'der') { if (cambiar(k, b === 'der' ? 1 : -1)) pintar(); }
    else if (b === 'Z') cerrar();
    else if (b === 'B') { if (/^h\d+$/.test(k)) { verFicha(historial()[+k.slice(1)]); return; } if (cambiar(k, 1)) { pintar(); return; }
      if (k === 'sync' && window.SYNC_MOTOR) { aviso('Sincronizando…'); SYNC_MOTOR.sincronizar(false).then(ok => { aviso(ok ? 'Salidas guardadas en tu repositorio' : SYNC_MOTOR.estado()); pintar(); }); return; }   /* 11-dic: sincronización del viejo */
      if (k === 'exportar' && window.SYNC_MOTOR) { SYNC_MOTOR.exportar().then(r => aviso('Exportadas ' + r.salidas + ' salidas y ' + r.fichas + ' fichas: mira en Descargas')).catch(e => aviso('No se ha podido exportar: ' + e.message)); return; }
      if (k === 'importar' && window.SYNC_MOTOR) { SYNC_MOTOR.importar().then(r => { if (r) aviso('Importadas: ' + r.nuevas + ' salidas nuevas y ' + r.fichas + ' fichas'); pintar(); }).catch(e => aviso('No se ha podido importar: ' + e.message)); return; }
      if (k === 'icu') { E.form = true; pintar(); } else if (k === 'marchas') { E.form = 'marchas'; pintar(); } else if (k === 'obs') { E.form = 'obs'; pintar(); } else if (k === 'obsProbar') { if (window.GRABAR_SIM) GRABAR_SIM.obsProbar().then(() => pintar()); } else if (k === 'recolocar') { if (window.HUD_MOTOR) HUD_MOTOR.recolocar(); aviso('Ventanas en su sitio'); }
      else if (k === 'bici' && window.APARATOS) APARATOS.conectarBici(); else if (k === 'pulso' && window.APARATOS) APARATOS.conectarPulso(); else if ((k === 'playI' || k === 'playD') && window.APARATOS) APARATOS.conectarPlay(k === 'playI' ? 'I' : 'D'); } }
  function abrir(modo, volver) { if (modo === 'ficha' && window.FICHA_VIEJA) { FICHA_VIEJA.abrir(volver); return; }   /* 10-dic: la ficha completa del viejo */
 E.modo = modo; E.i = 0; E.volver = volver; E.visor = null; E.form = false; P.hidden = false; S.abierta = true; pintar(); if (modo === 'ajustes') E.reloj = setInterval(() => { if (!P.hidden && E.modo === 'ajustes' && !E.form) pintar(); }, 1500); }
  function cerrar() { P.hidden = true; S.abierta = false; clearInterval(E.reloj); const v = E.volver; E.volver = null; if (v) v(); }
  addEventListener('keydown', e => { if (P.hidden) return; if (E.form && e.key !== 'Escape') return; const T = { ArrowUp: 'arr', ArrowDown: 'ab', ArrowLeft: 'izq', ArrowRight: 'der', Enter: 'B', b: 'B', B: 'B', z: 'Z', Z: 'Z', Escape: 'Z' }[e.key]; if (!T) return; e.preventDefault(); e.stopImmediatePropagation(); accion(T); }, true);
  const S = window.PANTALLA_MOTOR = { abierta: false, abrir, cerrar, mando: acc => { const b = { izq: 'izq', der: 'der', arr: 'arr', ab: 'ab', B: 'B', Z: 'Z', A: 'B' }[acc]; if (b) accion(b); } };
})();
