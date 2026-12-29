/* «Mi semana» en el simulador nuevo (10-dic, Carlos: «vamos a hacer Mi semana; los entrenamientos se pueden hacer con una pantalla de entrenamiento normal
   recorriendo la pantalla de bloques o ir con ERG a un recorrido»; «reutilizarla tal cual y si el entrenamiento es una carrera que vaya a la carrera»).
   Copia de la pantalla «Mi semana» del viejo (v347-v400: cargarPlan, resumen, fundir, barras, cabSemana, hechaDe, avisosSemana, pintarE, tramosTexto, leerZwo):
   - lee sesiones/plan.json y sus .zwo; días SUGERIDOS, lo hecho sale del historial (el mismo que el viejo: simulador-historial);
   - EMPEZAR una sesión .zwo: la pantalla de bloques, dentro del simulador nuevo (10-dic: sin saltos al viejo);
   - una CARRERA del plan se corre en el simulador nuevo (ruta del catálogo, categoría y corredores del plan);
   - EN RUTA (ERG): eliges la ruta y la bici pone los vatios de cada bloque (window.SESION_ERG, lo lleva simulador-motor.html). */
(function () {
  const $ = id => document.getElementById(id), AC = '#c6f432';
  const esc = s => String(s == null ? '' : s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);
  const usuario = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } };
  const CLAVE = k => usuario() === 'carlos' ? k : k + '-' + usuario();
  const NOMBRE = { carlos: 'Carlos', susana: 'Susana' };
  const FTP = () => { try { return Math.max(50, +localStorage.getItem(CLAVE('simulador-ftp')) || 200); } catch (e) { return 200; } };
  const min = s => Math.round(s / 60) + '′';
  const leerHistorial = () => { try { return JSON.parse(localStorage.getItem(CLAVE('simulador-historial')) || '[]'); } catch (e) { return []; } };
  const miCat = () => { try { const m = window.GRUPO && GRUPO.miCategoria && GRUPO.miCategoria(); return m ? m.n : null; } catch (e) { return null; } };   /* 29-dic: tu categoría de hoy */
  let CAT = null; const catDatos = () => CAT || { rutas: [] };
  fetch('terreno/catalogo-motor.json?v=' + Date.now()).then(r => r.json()).then(c => { CAT = c; if (ze.abierta) pintarE(); }).catch(() => {});

  /* ---- el .zwo (leerZwo del viejo) ---- */
  function leerZwo(texto) { const doc = new DOMParser().parseFromString(texto, 'application/xml'); if (doc.querySelector('parsererror')) throw new Error('el fichero no es un .zwo válido');
    const num = (el, a, d) => el.hasAttribute(a) ? parseFloat(el.getAttribute(a)) : d, bloques = [];
    const mensajesDe = (el, o) => Array.from(el.querySelectorAll(':scope > textevent')).map(t => ({ t: o + num(t, 'timeoffset', 0), texto: t.getAttribute('message') || '' }));
    for (const el of Array.from(doc.querySelector('workout').children)) { const tipo = el.tagName, dur = num(el, 'Duration', 0), cad = el.hasAttribute('Cadence') ? num(el, 'Cadence') : null;
      if (tipo === 'SteadyState') bloques.push({ tipo: 'Fijo', dur, p0: num(el, 'Power', num(el, 'PowerLow', 0.5)), p1: num(el, 'Power', num(el, 'PowerHigh', 0.5)), cad, msgs: mensajesDe(el, 0) });
      else if (tipo === 'Warmup' || tipo === 'Cooldown' || tipo === 'Ramp') bloques.push({ tipo: tipo === 'Warmup' ? 'Calentamiento' : tipo === 'Cooldown' ? 'Vuelta a la calma' : 'Rampa', dur, p0: num(el, 'PowerLow', 0.5), p1: num(el, 'PowerHigh', 0.5), cad, msgs: mensajesDe(el, 0) });
      else if (tipo === 'IntervalsT') { const rep = num(el, 'Repeat', 1), on = num(el, 'OnDuration', 60), off = num(el, 'OffDuration', 60), pOn = num(el, 'OnPower', num(el, 'PowerOnHigh', 1)), pOff = num(el, 'OffPower', num(el, 'PowerOffLow', 0.5)), msgs = mensajesDe(el, 0);
        for (let r = 0; r < rep; r++) { const base = r * (on + off);
          bloques.push({ tipo: 'Serie ' + (r + 1) + '/' + rep, dur: on, p0: pOn, p1: pOn, cad, msgs: msgs.filter(m => m.t >= base && m.t < base + on).map(m => ({ t: m.t - base, texto: m.texto })) });
          bloques.push({ tipo: 'Recuperación', dur: off, p0: pOff, p1: pOff, cad: el.hasAttribute('CadenceResting') ? num(el, 'CadenceResting') : null, msgs: msgs.filter(m => m.t >= base + on && m.t < base + on + off).map(m => ({ t: m.t - base - on, texto: m.texto })) }); } }
      else if (tipo === 'FreeRide' || tipo === 'MaxEffort') bloques.push({ tipo: 'Libre', dur, p0: 0, p1: 0, libre: true, cad: null, msgs: mensajesDe(el, 0) }); }
    return { nombre: (doc.querySelector('name') || {}).textContent || 'Sesión', desc: (doc.querySelector('description') || {}).textContent || '', bloques }; }
  window.leerZwoSim = leerZwo;

  /* ---- resumen, series y barras (como el viejo) ---- */
  function fundir(B) { const G = []; let t = 0;
    B.forEach((b, i) => { const g = G[G.length - 1], llano = Math.abs(b.p0 - b.p1) < 0.006;
      if (g && llano && g.llano && !b.libre && !g.libre && Math.abs(g.p0 - b.p0) < 0.006 && !(/^Serie|^Recuperación/.test(b.tipo) && b.tipo !== g.tipo0)) { g.dur += b.dur; g.i1 = i; }
      else G.push({ tipo0: b.tipo, tipo: b.tipo, dur: b.dur, p0: b.p0, p1: b.p1, llano, libre: b.libre, i0: i, i1: i, t0: t }); t += b.dur; });
    const pM = Math.max(0, ...G.filter(g => !g.libre).map(g => Math.max(g.p0, g.p1)));
    const altas = G.filter((g, k) => g.llano && !g.libre && g.p0 >= 0.98 * pM && g.p0 >= 0.9 && !(G[k - 1] && G[k - 1].p0 >= 0.9 && G[k - 1].p0 < g.p0));
    if (altas.length >= 2) altas.forEach((g, k) => { g.serie = k + 1; g.nSer = altas.length; });
    G.forEach((g, k) => { if (!g.serie && g.llano && G[k - 1] && G[k - 1].serie && G[k + 1] && G[k + 1].serie) g.rec = true; });
    return G; }
  function resumen(z, fich, n) { const F = FTP(), dur = z.bloques.reduce((a, b) => a + b.dur, 0), G = fundir(z.bloques), series = G.filter(g => g.serie), pMax = Math.round(Math.max(...z.bloques.map(b => Math.max(b.p0, b.p1))) * F);
    const media = Math.round(z.bloques.reduce((a, b) => a + (b.p0 + b.p1) / 2 * b.dur, 0) / Math.max(1, dur) * F), carga = (z.desc.match(/[Cc]arga prevista (\d+)/) || [])[1] || '';
    const persigue = ((z.desc.match(/QU[EÉ] PERSIGUE:\s*([\s\S]*?)(?:\s+C[OÓ]MO:|$)/) || [])[1] || z.desc.split('.').slice(0, 2).join('.') || '').trim(), sem = (z.nombre.match(/\bS(\d+)\b/) || [])[1];
    return { z, G, fich, dur, pMax, media, carga, persigue, series: series.length, titulo: z.nombre.replace(/^KHB\s*/, '').replace(/^S\d+\s*·\s*/, '').replace(/\s*·\s*\d+['′]?\s*$/, ''),
      cod: sem ? 'S' + sem.padStart(2, '0') + '-' + n : (fich || '').replace(/\.zwo$/i, ''), sub: (series.length ? 'series a ' + pMax + ' W' : media + ' W') + (carga ? ' · carga ' + carga : '') }; }
  function barras(x, W, H, bloques, F, opt) { bloques = fundir(bloques); const dur = bloques.reduce((a, b) => a + b.dur, 0) || 1, pM = Math.max(1.2, ...bloques.map(b => Math.max(b.p0, b.p1))) * 1.08; let t = 0;
    bloques.forEach(b => { const x0 = t / dur * W, w = b.dur / dur * W, h0 = (b.libre ? 0.5 : b.p0) / pM * H, h1 = (b.libre ? 0.5 : b.p1) / pM * H, hecho = opt && opt.hasta != null && t + b.dur <= opt.hasta, pz = b.libre ? 0.5 : (b.p0 + b.p1) / 2;
      const zc = pz < 0.60 ? '#7d8590' : pz < 0.76 ? '#3d8ef0' : pz < 0.91 ? '#3fb950' : pz < 1.06 ? '#e3b341' : pz < 1.19 ? '#f0883e' : '#f85149';
      x.fillStyle = zc; x.globalAlpha = hecho ? 0.3 : opt && opt.hasta != null ? 0.85 : 0.9; x.beginPath(); x.moveTo(x0 + 1.5, H); x.lineTo(x0 + 1.5, H - h0); x.lineTo(x0 + w - 1.5, H - h1); x.lineTo(x0 + w - 1.5, H); x.closePath(); x.fill(); x.globalAlpha = 1; t += b.dur; });
    if (!(opt && opt.vatios === false) && F) { const fs = Math.round(Math.max(18, Math.min(26, H * 0.06))); x.font = '700 ' + fs + 'px Inter, system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'bottom'; let t2 = 0, finAnt = -1e9;
      bloques.forEach(b => { const x0 = t2 / dur * W, w = b.dur / dur * W; t2 += b.dur; if (b.libre) return;
        const w0 = Math.round(b.p0 * F), w1 = Math.round(b.p1 * F), txt = Math.abs(w1 - w0) >= 3 ? w0 + '→' + w1 : String(Math.round((w0 + w1) / 2)), tw = x.measureText(txt).width, cx = x0 + w / 2, topV = H - Math.max(b.p0, b.p1) / pM * H;
        if (cx - tw / 2 < finAnt + 6 || cx - tw / 2 < 0 || cx + tw / 2 > W) { if (w >= fs * 0.95 && H - topV >= tw + 12) { x.save(); x.translate(cx, topV + 6); x.rotate(-Math.PI / 2); x.textAlign = 'right'; x.textBaseline = 'middle'; x.fillStyle = '#0d1014'; x.fillText(txt, 0, 0); x.restore(); finAnt = Math.max(finAnt, x0 + w); } return; }
        finAnt = cx + tw / 2; const top = topV, dentro = top - fs - 4 < 0, y = dentro ? top + fs + 6 : top - 5; x.fillStyle = dentro ? '#0d1014' : '#e9edf1'; x.fillText(txt, cx, y); });
      x.textAlign = 'start'; x.textBaseline = 'alphabetic'; }
    return dur; }
  window.barrasZwoSim = barras; window.fundirZwoSim = fundir;
  function tramosTexto(s) { const B = s.z.bloques, G = s.G, F = FTP(), T = [], ser = G.filter(g => g.serie);
    const cal = B.filter(b => b.tipo === 'Calentamiento').reduce((a, b) => a + b.dur, 0); if (cal) T.push('Calentamiento ' + min(cal));
    if (ser.length) { const k = G.indexOf(ser[0]), pre = G.slice(0, k).filter(g => g.llano && g.tipo0 !== 'Calentamiento' && g.dur >= 300); if (pre.length) T.push(pre.map(g => min(g.dur) + ' a ' + Math.round(g.p0 * F) + ' W').join(' + '));
      const rec = G.find(g => g.rec); T.push(ser.length + ' × (' + min(ser[0].dur) + ' a ' + Math.round(ser[0].p0 * F) + ' W' + (rec ? ' + ' + min(rec.dur) + ' a ' + Math.round(rec.p0 * F) + ' W' : '') + ')'); }
    else { const f = G.filter(g => g.llano && g.tipo0 !== 'Calentamiento' && g.tipo0 !== 'Vuelta a la calma'); if (f.length) T.push(f.length + (f.length === 1 ? ' tramo' : ' tramos') + ' · ' + s.media + ' W de media'); }
    const vc = B.filter(b => b.tipo === 'Vuelta a la calma').reduce((a, b) => a + b.dur, 0); if (vc) T.push('Vuelta a la calma ' + min(vc)); return T; }

  /* ---- el plan (cargarPlan del viejo) ---- */
  const ze = { abierta: false, lista: [], i: 0, semana: '', meta: null, cargando: false, error: '' };
  const leerTexto = u => fetch(u + '?' + Date.now()).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
  async function cargarPlan() { ze.cargando = true; const L = []; ze.lista = L; ze.semana = ''; ze.error = ''; if (ze.abierta) pintarE();
    try { const P = JSON.parse(await leerTexto('sesiones/plan.json')); ze.semana = P.semana || ''; ze.meta = P;
      if (P.plan && P.plan.length) { for (const e of P.plan) { if (e.tipo === 'carrera') { L.push({ carrera: e.carrera || {}, titulo: e.t, dur: (e.min || 0) * 60, sub: 'Carrera con bots · ' + (miCat() ? 'categoría ' + miCat() + ' · ' : '') + ((e.carrera || {}).n || 60) + ' corredores', cod: '🏁', persigue: e.nota || '', plan: e }); continue; }
          try { const t = await leerTexto('sesiones/' + e.fichero); L.push(Object.assign(resumen(leerZwo(t), e.fichero, e.hueco), { texto: t, plan: e })); } catch (err) {} } }
      else for (let k = 0; k < (P.sesiones || []).length; k++) { try { const t = await leerTexto('sesiones/' + P.sesiones[k]); L.push(Object.assign(resumen(leerZwo(t), P.sesiones[k], k + 1), { texto: t })); } catch (e) {} }
      const j = L.findIndex(x => !hechaDe(x)); ze.i = j >= 0 ? j : 0; }
    catch (e) { ze.error = 'No encuentro el plan de la semana (sesiones/plan.json).'; }
    ze.cargando = false; if (ze.abierta) pintarE(); }
  function cabSemana() { const M = ze.meta; if (!M || !M.plan) return ''; const hecha = Math.round(semanaH().reduce((a, b) => a + (b.tss || 0), 0)), obj = M.objetivo || M.plan.reduce((a, b) => a + (b.pts || 0), 0), pc = Math.min(100, Math.round(hecha / Math.max(1, obj) * 100));
    return '<div style="font-size:13px;color:#c5ccd3">' + esc(M.bloque || '') + '</div><div style="display:flex;align-items:center;gap:10px"><div style="flex:1;height:10px;border-radius:5px;background:#222a33;overflow:hidden"><div style="width:' + pc + '%;height:100%;background:' + AC + '"></div></div><span style="font-size:13px;font-weight:700">' + hecha + ' de ' + obj + ' pts · ' + pc + ' %</span></div>'; }
  const DIAS_C = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'], hoyISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const diaCorto = iso => { if (!iso) return ''; const d = new Date(iso + 'T12:00:00'); return DIAS_C[d.getDay()] + ' ' + d.getDate(); };
  function semanaH() { const M = ze.meta || {}; if (!M.desde) return []; const fin = M.hasta || M.desde; return leerHistorial().filter(x => { const f = String(x.fecha).slice(0, 10); return f >= M.desde && f <= fin; }); }
  function hechaDe(x) { if (!x || !x.plan || !ze.meta) return null; const H = semanaH(), n = 'S' + String(ze.meta.n || '').padStart(2, '0');
    if (x.carrera) { let nom = ''; try { const r = catDatos().rutas.find(q => q.id === x.carrera.ruta); nom = r ? r.nombre : ''; } catch (e) {} return H.find(h => h.ruta && nom && String(h.nombre || '').startsWith(nom)) || null; }
    const txt = h => String(h.nombre || '') + ' ' + String(h.sesion || '');
    return H.find(h => txt(h).includes(x.plan.t) && txt(h).includes(n)) || H.find(h => !h.sesion && h.ruta && String(h.fecha).slice(0, 10) === x.plan.dia && (h.seg || 0) >= 0.7 * 60 * (x.plan.min || 0)) || null; }
  function avisosSemana() { const M = ze.meta; if (!M || !M.plan) return []; const hoy = hoyISO(), fin = M.hasta || hoy, out = [], pend = ze.lista.filter(x => x.plan && !hechaDe(x)); if (!pend.length) return ['✅ Semana completa.'];
    let dias = 0; for (let d = new Date(Math.max(new Date(hoy + 'T12:00:00'), new Date(M.desde + 'T12:00:00'))); d.toISOString().slice(0, 10) <= fin; d = new Date(d.getTime() + 864e5)) dias++;
    const hecha = semanaH().reduce((a, b) => a + (b.tss || 0), 0), quedan = pend.reduce((a, b) => a + (b.plan.pts || 0), 0), obj = M.objetivo || (hecha + quedan), atras = pend.filter(x => x.plan.dia < hoy);
    if (atras.length) out.push('↺ Pendiente' + (atras.length > 1 ? 's' : '') + ' de días pasados: ' + atras.map(x => x.titulo).join(', ') + '. Puedes hacerla' + (atras.length > 1 ? 's' : '') + ' cualquier día que quede.');
    if (pend.length > dias) { const ord = pend.slice().sort((a, b) => (b.plan.pts || 0) - (a.plan.pts || 0)), caben = ord.slice(0, dias), pts = hecha + caben.reduce((a, b) => a + (b.plan.pts || 0), 0);
      out.push('📅 Quedan ' + dias + ' día' + (dias === 1 ? '' : 's') + ' y ' + pend.length + ' sesiones: no caben todas. Si haces ' + caben.map(x => x.titulo).join(', ') + ' llegas a ' + Math.round(pts) + ' de ' + obj + ' (' + Math.round(pts / obj * 100) + ' %).' + (pts / obj < 0.9 ? ' Por debajo del 90 %: dímelo en la revisión.' : '')); }
    const car = pend.find(x => x.carrera), lar = pend.find(x => x.plan.largo); if (car && lar && dias <= 3) out.push('⚖ La carrera y el largo, mejor con un día entre medias.');
    return out; }

  /* ---- la pantalla (pintarE del viejo) ---- */
  const css = document.createElement('style'); css.textContent = `
#semanaM{position:fixed;inset:0;z-index:70;background:#0d1014;color:#e9edf1;font-family:Inter,system-ui,sans-serif}
#semanaM .lz{position:absolute;width:1440px;height:900px;transform-origin:0 0;display:flex;flex-direction:column}
#semanaM .bc{font-family:'Barlow Condensed','Arial Narrow',sans-serif}
#semanaM kbd{font:800 12px Inter,sans-serif;padding:2px 7px;border-radius:5px;background:#2b3540;color:inherit}
#semanaM .ses{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;padding:14px 20px;border-radius:12px;border:2px solid #232a33;background:#151a20;cursor:pointer}
#semanaM .ses.foco{border-color:${AC};background:#1c2416}
#semanaM .bot{padding:15px 30px;border-radius:12px;font:800 20px Inter,sans-serif;cursor:pointer}
#semanaM .bot.foco{box-shadow:0 0 0 4px rgba(198,244,50,.45)}`; document.head.appendChild(css);
  const RE = document.createElement('div'); RE.id = 'semanaM'; RE.hidden = true; document.body.appendChild(RE);
  function escalar() { const Z = RE.querySelector('.lz'); if (!Z) return; const s = Math.min(innerWidth / 1440, innerHeight / 900); Z.style.transform = 'scale(' + s + ')'; Z.style.left = Math.max(0, (innerWidth - 1440 * s) / 2) + 'px'; Z.style.top = Math.max(0, (innerHeight - 900 * s) / 2) + 'px'; }
  addEventListener('resize', () => { if (ze.abierta) escalar(); });
  ze.boton = 0;   /* 0 empezar / entrenar · 1 en ruta (ERG) */
  function pintarE() { const s = ze.lista[ze.i], U = NOMBRE[usuario()] || 'Carlos';
    let h = '<div class="lz"><header style="display:flex;align-items:center;gap:20px;padding:18px 40px;border-bottom:1px solid #1f252d"><span data-z="volver" style="color:#c5ccd3;font-size:15px;font-weight:600;cursor:pointer">‹ Volver <kbd>Z</kbd></span>'
      + '<span class="bc" style="font-weight:800;font-size:30px;text-transform:uppercase">' + (ze.meta && ze.meta.plan ? 'Mi semana' : 'Sesión .zwo') + '</span><div style="flex:1"></div><span style="font-size:15px;font-weight:600">' + esc(U) + ' · FTP ' + FTP() + ' W</span></header>'
      + '<div style="flex:1;display:grid;grid-template-columns:440px minmax(0,1fr);gap:26px;padding:24px 40px 14px;min-height:0">'
      + '<section style="display:flex;flex-direction:column;gap:12px;min-height:0;overflow:auto"><span style="font-size:13px;font-weight:700;letter-spacing:.12em;color:#9aa6b2">PLAN DE LA SEMANA' + (ze.semana ? ' ' + esc(ze.semana) : '') + (ze.meta && ze.meta.nombre ? ' · ' + esc(String(ze.meta.nombre).toUpperCase()) : ' · DE LA REVISIÓN DEL DOMINGO') + '</span>' + cabSemana()
      + (ze.cargando ? '<div style="color:#9aa6b2;padding:12px">Cargando el plan…</div>' : '')
      + (!ze.cargando && !ze.lista.length ? '<div style="color:#9aa6b2;padding:12px;font-size:14px">' + esc(ze.error || 'No hay sesiones en el plan.') + '</div>' : '')
      + ze.lista.map((x, i) => { const hd = hechaDe(x), hoy = x.plan && x.plan.dia === hoyISO();
        return '<div class="ses' + (i === ze.i ? ' foco' : '') + '" data-i="' + i + '"' + (hd ? ' style="opacity:.55"' : '') + '><div>' + (x.plan ? '<div style="font-size:11px;font-weight:800;letter-spacing:.12em;color:' + (hoy ? AC : '#6f7b88') + ';margin-bottom:4px">' + (hoy ? 'HOY · ' : '') + diaCorto(x.plan.dia) + (hd ? ' · ✓ HECHA' + (hd.tss ? ' · ' + hd.tss + ' pts' : '') : '') + '</div>' : '')
          + '<b>' + (x.carrera ? '🏁 ' : '') + esc(x.titulo) + ' · ' + min(x.dur) + '</b><div style="font-size:13px;color:#9aa6b2;margin-top:6px">' + esc(x.sub) + (x.plan && x.plan.pts ? ' · ' + x.plan.pts + ' pts' : '') + '</div></div><span style="font-size:13px;font-weight:700;color:#9aa6b2">' + esc(x.cod || '') + '</span></div>'; }).join('')
      + avisosSemana().map(t => '<div style="font-size:13px;color:#d8c27a;line-height:1.45;padding:2px 4px">' + esc(t) + '</div>').join('') + '</section>'
      + '<section style="padding:28px 30px;border-radius:18px;background:#12161b;border:1px solid #1f252d;display:flex;flex-direction:column;gap:12px;min-height:0">';
    if (s && s.carrera) { let r = null; try { r = catDatos().rutas.find(q => q.id === s.carrera.ruta); } catch (e) {} const hd = hechaDe(s);
      h += '<div class="bc" style="font-weight:800;font-size:56px;line-height:.95;text-transform:uppercase">🏁 ' + esc(s.titulo) + '</div>'
        + '<div style="font-size:18px;font-weight:600;margin-top:4px">' + esc(r ? r.nombre : (s.carrera.ruta || 'ruta del catálogo')) + (r ? ' · ' + String(r.km).replace('.', ',') + ' km · ' + r.up + ' m' : ' · no está en el catálogo nuevo') + '</div>'
        + '<div style="display:flex;gap:28px;margin-top:8px">' + [['CATEGORÍA', miCat() || '—'], ['CORREDORES', s.carrera.n || 60], ['DURACIÓN', min(s.dur)], ['CARGA', (s.plan && s.plan.pts) || '—']].map(([a, b]) => '<div><div style="font-size:12px;font-weight:700;letter-spacing:.1em;color:#9aa6b2">' + a + '</div><div class="bc" style="font-size:34px;font-weight:700">' + esc(b) + '</div></div>').join('') + '</div>'
        + (s.plan && s.plan.pulso ? '<div style="font-size:15px;color:#c5ccd3;margin-top:6px"><b>El pulso:</b> ' + esc(s.plan.pulso) + '</div>' : '')
        + '<div style="flex:1;font-size:15px;color:#9aa6b2;line-height:1.6;overflow:hidden">' + esc(s.persigue) + '</div>'
        + (hd ? '<div style="font-size:15px;color:#3fb950;font-weight:700">✓ Ya corrida esta semana' + (hd.tss ? ' · ' + hd.tss + ' pts' : '') + '</div>' : '')
        + '<div style="display:flex;align-items:center;gap:26px;margin-top:6px"><div data-z="empezar" class="bot foco" style="background:' + AC + ';color:#11160a">▶ CORRER <kbd style="background:rgba(0,0,0,.22);margin-left:8px">B</kbd></div>'
        + '<span style="font-size:14px;color:#9aa6b2">El simulador monta la ruta, los bots y la categoría · en la salida solo pulsas B</span></div>'; }
    else if (s) h += '<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:30px"><div><div class="bc" style="font-weight:800;font-size:56px;line-height:.95;text-transform:uppercase">' + esc(s.titulo) + '</div><div style="font-size:15px;color:#9aa6b2;line-height:1.55;margin-top:12px;max-height:120px;overflow:hidden">' + esc(s.plan && s.plan.nota ? s.plan.nota : s.persigue) + '</div>'
        + (s.plan ? '<div style="font-size:13px;color:#6f7b88;margin-top:6px">Sugerida para el ' + diaCorto(s.plan.dia).toLowerCase() + (hechaDe(s) ? ' · ✓ hecha' : '') + ' · puedes hacerla cualquier día de la semana' + (s.plan.pulso ? ' · pulso ' + esc(s.plan.pulso) : '') + '</div>' : '') + '</div>'
        + '<div style="display:flex;gap:28px">' + [['DURACIÓN', min(s.dur)], [s.series ? 'SERIES' : 'MEDIA', (s.series ? s.pMax : s.media) + ' W'], ['CARGA', s.carga || (s.plan && s.plan.pts) || '—']].map(([a, b]) => '<div><div style="font-size:12px;font-weight:700;letter-spacing:.1em;color:#9aa6b2">' + a + '</div><div class="bc" style="font-size:38px;font-weight:700">' + b + '</div></div>').join('') + '</div></div>'
      + '<div style="flex:1;position:relative;min-height:0"><canvas id="semBarras" style="position:absolute;inset:0;width:100%;height:100%"></canvas></div>'
      + '<div style="display:flex;justify-content:space-between;font-size:13px;color:#9aa6b2">' + tramosTexto(s).map(t => '<span>' + esc(t) + '</span>').join('') + '</div>'
      + '<div style="display:flex;align-items:center;gap:18px;margin-top:6px"><div data-z="empezar" class="bot' + (ze.boton === 0 ? ' foco' : '') + '" style="background:' + AC + ';color:#11160a">▶ ENTRENAR <kbd style="background:rgba(0,0,0,.22);margin-left:8px">B</kbd></div>'
      + '<div data-z="ruta" class="bot' + (ze.boton === 1 ? ' foco' : '') + '" style="background:#151a20;color:#e9edf1;border:2px solid #39434e">🚴 EN RUTA (ERG) <kbd style="margin-left:8px">Y</kbd></div>'
      + '<span style="font-size:13px;color:#9aa6b2;line-height:1.4">Entrenar: la pantalla de bloques de siempre<br>En ruta: eliges ruta y la bici pone los vatios (ERG)</span></div>';
    h += '</section></div><footer style="display:flex;justify-content:center;gap:28px;padding:0 40px 20px;font-size:14px;color:#c5ccd3">' + [['↑ ↓', 'elegir sesión'], ['← →', 'entrenar / en ruta'], ['B', 'empezar'], ['Z', 'volver']].map(([k, t]) => '<span><kbd style="margin-right:8px">' + k + '</kbd>' + t + '</span>').join('') + '</footer></div>';
    RE.innerHTML = h; escalar();
    RE.querySelectorAll('[data-i]').forEach(n => n.onclick = () => { ze.i = +n.dataset.i; pintarE(); });
    RE.querySelectorAll('[data-z]').forEach(n => n.onclick = () => accion(n.dataset.z));
    const cv = $('semBarras'); if (cv && s && s.z) { const W = cv.width = cv.clientWidth * 2, H = cv.height = cv.clientHeight * 2, x = cv.getContext('2d'); barras(x, W, H, s.z.bloques, FTP()); x.fillStyle = '#2a323c'; x.fillRect(0, H - 2, W, 2); } }

  /* ---- acciones ---- */
  function aviso(t) { const a = document.createElement('div'); a.textContent = t; a.style.cssText = 'position:fixed;left:50%;top:40%;transform:translateX(-50%);z-index:80;background:#151a20;border:1px solid #39434e;padding:14px 22px;border-radius:12px;font:600 16px Inter,sans-serif;color:#e9edf1'; document.body.appendChild(a); setTimeout(() => a.remove(), 3500); }
  function correrCarrera(x) { const C = x.carrera || {}, r = catDatos().rutas.find(q => q.id === C.ruta); if (!r) { aviso('No encuentro la ruta de la carrera en el catálogo nuevo (' + (C.ruta || '¿?') + ').'); return; }
    try { const k = CLAVE('simulador-carrera'); let c = {}; try { c = JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) {} c.activa = true; c.tipo = 'carrera'; c.espectador = false; c.cat = null; /* 29-dic (Carlos: «el plan de la semana no debería fijarla»): la categoría sale del FTP y el peso del día */ c.nivelManual = false; c.n = C.n || 60; localStorage.setItem(k, JSON.stringify(c)); } catch (e) {}   /* 16-dic (Carlos: «debe tener 10 minutos de calentamiento, 60 corredores y 10 minutos parado en meta»): 60 por defecto */
    window.CARRERA_PLAN = { calent: C.calent != null ? +C.calent : 10, enfria: C.enfria != null ? +C.enfria : 10 };
    try { if (window.PTD) { PTD.modo = 'carrera'; localStorage.setItem('motor-portada', JSON.stringify(PTD)); } } catch (e) {}
    cerrar(); try { window.SESION_ERG = null; salirCatSim(r.id, false); } catch (e) { aviso('No he podido montar la carrera: ' + e.message); } }
  function enRuta(s) { window.SESION_ERG = { nombre: s.titulo, cod: s.cod, plan: s.plan || null, bloques: s.z.bloques, ftp: FTP(), dur: s.dur };
    try { if (window.PTD) { PTD.modo = 'libre'; localStorage.setItem('motor-portada', JSON.stringify(PTD)); } } catch (e) {}
    cerrar(); try { const S = $('salida'); if (S) S.style.display = 'block'; if (window.pintarPortadaSim) pintarPortadaSim(); } catch (e) {}
    aviso('Elige la ruta: la sesión «' + s.titulo + '» irá en ERG'); }
  function accion(a) { const s = ze.lista[ze.i];
    if (a === 'volver') { cerrar(); if (ze.vuelta) ze.vuelta(); return; }
    if (!s) return;
    if (s.carrera) { if (a === 'empezar') correrCarrera(s); return; }
    if (a === 'empezar') { if (!window.ENTRENAR) { aviso('No se ha cargado la pantalla de entrenar'); return; } const v = ze.vuelta; cerrar(); ENTRENAR.abrir(s, () => abrir(v)); return; }   /* 10-dic noche: la pantalla de bloques, dentro del simulador nuevo (entrenar-motor.js) */
    if (a === 'ruta') enRuta(s); }
  function cerrar() { RE.hidden = true; ze.abierta = false; }
  function abrir(vuelta) { ze.vuelta = vuelta || null; ze.abierta = true; ze.boton = 0; RE.hidden = false; pintarE(); cargarPlan(); }
  function mando(b) { if (!ze.abierta) return false; const n = ze.lista.length || 1;
    if (b === 'arr') { ze.i = (ze.i - 1 + n) % n; pintarE(); } else if (b === 'ab') { ze.i = (ze.i + 1) % n; pintarE(); }
    else if (b === 'izq' || b === 'der') { ze.boton = ze.boton ? 0 : 1; pintarE(); }
    else if (b === 'B') accion(ze.boton === 1 && !(ze.lista[ze.i] || {}).carrera ? 'ruta' : 'empezar'); else if (b === 'Y') accion('ruta'); else if (b === 'Z') accion('volver');
    return true; }
  window.addEventListener('keydown', e => { if (!ze.abierta) return; const T = { ArrowLeft: 'izq', ArrowRight: 'der', ArrowUp: 'arr', ArrowDown: 'ab', Enter: 'B', b: 'B', B: 'B', z: 'Z', Z: 'Z', y: 'Y', Y: 'Y', Escape: 'Z' }[e.key]; if (T) { e.preventDefault(); e.stopImmediatePropagation(); mando(T); } }, true);
  window.SEMANA = { abrir, cerrar, mando, abierta: () => ze.abierta, leerZwo, barras, fundir, recargar: cargarPlan };
})();
