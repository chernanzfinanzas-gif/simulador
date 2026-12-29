/* estado-motor.js · 26-dic-2026 (Carlos: «quiero que esté en el simulador el hub de entrenamiento, que llegue al simulador información de la app a mi ficha...
   como Mi estado físico» · «copia los datos que ya estén» · «sólo se calculan los datos necesarios que no estén ya en la app»).
   Pestaña «Estado» de Mi ficha: semáforo, la semana, Mi estado y forma y fatiga. AQUÍ NO SE CALCULA NADA: la ficha carga la app Menú Semanal por detrás
   (un marco que no se ve, mismo sitio web) y le pide KHB_API.hoy(); la app contesta con las mismas funciones que pintan Mi estado y El Plan.
   Lo último contestado se guarda en este aparato (simulador-estado-app) para pintar al instante; se vuelve a pedir si tiene más de 20 min o es de otro día.
   Donde no está la app (la copia de pruebas de localhost) se lee, si existe, estado-local.json: una copia fija de los datos, sólo para ver la pestaña.
   Los datos de salud salen sólo con el usuario «carlos». ESTADO_APP_OFF = true antes de cargar quita la petición a la app.
   ES2 (26-dic, Carlos: «¿estas gráficas de estado guardan histórico? ¿se puede ver la evolución?» → «sí»): cada medida trae de la app la serie de su ventana
   de historia (hasta 800 días). Al lado de cada medida, su línea de los últimos 90 días; con ↑ ↓ se elige una y su gráfica grande ocupa el sitio de la de
   forma y fatiga, con periodo de 30 días, 90, un año o todo (A / B). Lo único que se calcula aquí es la media, el mínimo y el máximo del periodo que se ve.
   ES3 (26-dic, «sigue con el siguiente paso»): pestaña «Rendimiento». Son las gráficas de Mis Avances de la app: la app las arma (KHB_API.rendimiento
   graba lo que pinta su `grafico`: puntos, umbral, referencia, escalones y semanas de descarga) y aquí sólo se dibujan, con la misma escala.
   ES5 (26-dic, Carlos: «Forma y fatiga no están los dos valores y faltaría balance»): la fila «Forma y fatiga» enseña forma, fatiga y balance con periodo.
   «Rendimiento» pide todas las sesiones (no sólo las del plan en curso) y tiene periodo (90 días · 1 año · todo, A / B). ftpMes(): el FTP de la app
   que regía al acabar cada mes, para la pestaña «Evolución». La VFC se pinta como en la app: franja de lo normal en él, noches en guiones y la media
   de 7 noches en puntos verde / naranja / rojo (Carlos: «sale en una banda de valores normales y se ve si el valor medio está dentro»).
   ES6 (26-dic, Carlos: «¿el balance puede pintarse con color para advertir de cuando esté próximo al valor malo?»): cada barra del balance lleva el color
   que le da la regla del semáforo de la app (lo manda la app, día a día, con su normal de 28 días) y dos rayas marcan dónde empiezan el ámbar y el rojo.
   ES4 (26-dic, Carlos: «¿pero saldrán los valores?»): no salían en lo publicado. La app se buscaba en ../index.html y publicada está en ../menu-semanal/. */
(function () {
  const CL = 'simulador-estado-app', E = { r: null, cuando: 0, origen: '', fase: 'nada', aviso: '', intento: 0, sel: -1, per: 1 };
  const PERS = [30, 90, 365, 0], PNOM = ['30 días', '90 días', '1 año', 'todo'];
  try { const j = JSON.parse(localStorage.getItem(CL) || 'null'); if (j && j.r && j.r.estado) { E.r = j.r; E.cuando = j.cuando || 0; E.origen = j.origen || 'app'; } } catch (e) {}
  const hoyISO = () => { const d = new Date(), p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const urlDe = n => new URL(n, document.baseURI).href;
  /* ES3: la petición a la app es la misma para «Estado» (KHB_API.hoy) y para «Rendimiento» (KHB_API.rendimiento); cada una con su estado S */
  const APPS = ['../menu-semanal/index.html', '../index.html'];
  const fin = (S, fase, aviso) => { S.fase = fase; S.aviso = aviso || ''; S.intento = Date.now(); if (S.marco) { try { S.marco.remove(); } catch (e) {} S.marco = null; } const L = S.avisar || []; S.avisar = []; L.forEach(f => { try { f(); } catch (e) {} }); };
  const conSeries = () => !!(E.r && (E.r.estado || []).some(x => x.s && x.s.length));
  const frescoDe = S => !!(S.r && S.origen === 'app' && S.r.dia === hoyISO() && Date.now() - S.cuando < 20 * 60000 && (S !== E || conSeries()));
  const fresco = () => frescoDe(E);
  function copiaLocal(S, motivo) {
    fetch(urlDe('estado-local.json'), { cache: 'no-store' }).then(r => r.ok ? r.json() : Promise.reject()).then(j => { const c = j && j[S.local]; if (c && S.vale(c)) { S.r = c; S.cuando = j.cuando || 0; S.origen = 'copia'; fin(S, 'ok', ''); } else fin(S, S.r ? 'ok' : 'sin', motivo); }).catch(() => fin(S, S.r ? 'ok' : 'sin', motivo));
  }
  function pedirA(S, f, forzar) { if (!S.avisar) S.avisar = []; if (f) S.avisar.push(f); if (S.fase === 'pidiendo') return; if (!forzar && frescoDe(S)) { fin(S, 'ok', ''); return; }
    if (window.ESTADO_APP_OFF) { fin(S, S.r ? 'ok' : 'sin', 'La petición a la app está apagada.'); return; }
    S.fase = 'pidiendo';
    /* ES4: publicada, la app NO está encima del simulador sino al lado (…github.io/menu-semanal/ y …github.io/simulador/). Se prueban los dos sitios. */
    const busca = i => i >= APPS.length ? Promise.reject() : fetch(urlDe(APPS[i]), { cache: 'no-store' }).then(r => r.ok ? r.text() : Promise.reject()).then(t => /js\/entrenamiento\.js/.test(t) ? urlDe(APPS[i]) : Promise.reject()).catch(() => busca(i + 1));
    busca(0).then(u => {
      const marco = S.marco = document.createElement('iframe'); marco.setAttribute('aria-hidden', 'true'); marco.tabIndex = -1; marco.style.cssText = 'position:fixed;left:-4000px;top:0;width:1100px;height:800px;border:0;visibility:hidden;pointer-events:none'; marco.src = u; document.body.appendChild(marco);
      let n = 0; const t0 = setInterval(() => { let w = null; try { w = marco.contentWindow; } catch (e) {}
        if (w && w.KHB_API && w.KHB_API.hoy) { clearInterval(t0);
          if (!w.KHB_API[S.metodo]) { fin(S, S.r ? 'ok' : 'sin', 'La app publicada es anterior a esta pestaña: hay que publicar también la app.'); return; }
          let dado = false; const tope = setTimeout(() => { if (!dado) { dado = true; fin(S, S.r ? 'ok' : 'sin', 'La app no ha contestado a tiempo.'); } }, 25000);
          try { w.KHB_API[S.metodo](r => { if (dado) return; dado = true; clearTimeout(tope); let c = null; try { c = JSON.parse(JSON.stringify(r)); } catch (e) {}
            if (c && S.vale(c)) { S.r = c; S.cuando = Date.now(); S.origen = 'app'; try { localStorage.setItem(S.cl, JSON.stringify({ r: S.r, cuando: S.cuando, origen: S.origen })); } catch (e) {} fin(S, 'ok', ''); } else fin(S, S.r ? 'ok' : 'sin', S.vacio); }); }
          catch (e) { clearTimeout(tope); if (!dado) { dado = true; fin(S, S.r ? 'ok' : 'sin', 'La app ha fallado al contestar.'); } } }
        else if (++n > 120) { clearInterval(t0); fin(S, S.r ? 'ok' : 'sin', 'La app publicada es anterior a esta pestaña: hay que publicar también la app.'); } }, 250); })
      .catch(() => copiaLocal(S, 'No encuentro la app Menú Semanal desde aquí.'));
  }
  Object.assign(E, { cl: CL, metodo: 'hoy', local: 'r', vale: c => !!(c.estado && c.estado.length), vacio: 'La app todavía no tiene tus datos de salud en este aparato: ábrela una vez y sincroniza.' });
  const pedir = (f, forzar) => pedirA(E, f, forzar);
  const RN = { r: null, cuando: 0, origen: '', fase: 'nada', aviso: '', intento: 0, sel: 0, per: 2, cl: 'simulador-rendimiento-app', metodo: 'rendimiento', local: 'rend', vale: c => !!(c.tarjetas && c.tarjetas.some(t => t.g && t.g.length)), vacio: 'La app todavía no tiene tus sesiones de rodillo en este aparato: ábrela una vez y entra en Mis Avances.' };
  try { const j = JSON.parse(localStorage.getItem(RN.cl) || 'null'); if (j && j.r && RN.vale(j.r)) { RN.r = j.r; RN.cuando = j.cuando || 0; RN.origen = j.origen || 'app'; } } catch (e) {}
  try { const st = document.createElement('style'); st.textContent = '#fichaR .tab{padding:9px 11px;font-size:15px}'; document.head.appendChild(st); } catch (e) {}   /* ocho pestañas: algo más juntas */
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
  const num = (x, d) => x == null || x !== x ? '—' : (Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0)).toFixed(d || 0).replace('.', ',').replace('-', '−');
  const sig = (x, d) => x == null ? '—' : (x > 0 ? '+' : '') + num(x, d);
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], fcorta = iso => iso ? (+iso.slice(8, 10)) + ' ' + MES[+iso.slice(5, 7) - 1] : '';
  const COL = { bien: '#3ddc6b', mal: '#ff7a66', plano: '#9aa6b2', nada: '#9aa6b2' }, colDe = e => COL[e] || '#ffb020';
  const SEM = { verde: '#3ddc6b', ambar: '#ffb020', rojo: '#ff5a4d', azul: '#4da3ff' };
  const haceDe = S => { if (!S.cuando) return ''; const m = Math.round((Date.now() - S.cuando) / 60000); return m < 1 ? 'ahora mismo' : m < 60 ? 'hace ' + m + ' min' : m < 1440 ? 'hace ' + Math.round(m / 60) + ' h' : 'el ' + fcorta(new Date(S.cuando).toISOString().slice(0, 10)); }, hace = () => haceDe(E);
  const hhmm = h => h == null ? '—' : Math.floor(h) + ' h ' + String(Math.round((h - Math.floor(h)) * 60)).padStart(2, '0');
  const filasDe = r => ((r && r.estado) || []).filter(x => x.v != null && x.k !== 'carga');
  const corta = (S, dias) => { if (!S || !S.length || !dias) return S || []; const d = new Date(); d.setDate(d.getDate() - dias); const p = n => String(n).padStart(2, '0'), c = d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); return S.filter(q => q[0] >= c); };
  function chispa(x) { const S = corta(x.s, 90), W = String(x.v || '').length > 8 ? 58 : 96; if (!S || S.length < 2) return '<span style="width:' + W + 'px;flex:none"></span>';
    const H = 26, t0 = Date.parse(S[0][0]), t1 = Math.max(t0 + 864e5, Date.parse(S[S.length - 1][0])); let mi = Infinity, ma = -Infinity; for (const q of S) { if (q[1] < mi) mi = q[1]; if (q[1] > ma) ma = q[1]; } if (ma - mi < 1e-9) { ma += 0.5; mi -= 0.5; }
    const P = S.map(q => (2 + (W - 4) * (Date.parse(q[0]) - t0) / (t1 - t0)).toFixed(1) + ',' + (2 + (H - 4) * (1 - (q[1] - mi) / (ma - mi))).toFixed(1)), u = P[P.length - 1].split(',');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="flex:none" aria-hidden="true"><polyline points="' + P.join(' ') + '" fill="none" stroke="#8a96a3" stroke-width="1.4" stroke-linejoin="round"/><circle cx="' + u[0] + '" cy="' + u[1] + '" r="2.6" fill="' + colDe(x.e) + '"/></svg>'; }
  const COLB = { verde: '#3ddc6b', ambar: '#ffb020', rojo: '#ff5a4d', azul: '#4da3ff' }, colB = e => COLB[e] || '#e9edf1';
  const umbB = () => { const B = E.r && E.r.balance, U = {}; if (!B || B.modo !== 'relativo') return null; (B.umbrales || []).forEach(u => { U[u.estado] = u.hasta; }); return U.rojo != null && U.ambar != null ? { rojo: U.rojo, ambar: U.ambar, verde: U.verde, nom: B.nombres || {}, ventana: B.ventana || 28 } : null; };
  function balanceLey(u) { const U = umbB(); if (!U || !u || u[4] == null) return ''; const b = u[1] - u[2], la = u[4] + U.ambar, lr = u[4] + U.rojo, e = u[3];
    const queda = e === 'rojo' ? 'estás <b style="color:' + COLB.rojo + '">' + num(lr - b, 0) + ' por debajo</b> del rojo' : e === 'ambar' ? 'estás en ámbar, a <b style="color:' + COLB.rojo + '">' + num(b - lr, 0) + '</b> del rojo' : 'te quedan <b style="color:' + colB(e) + '">' + num(b - la, 0) + '</b> hasta el ámbar';
    return '<div style="margin-top:6px;font-size:13px;color:#c5ccd3;line-height:1.45">Tu normal de ' + U.ventana + ' días: <b>' + sig(u[4], 0) + '</b> · <b style="color:' + COLB.ambar + '">' + esc(U.nom.ambar || 'ámbar') + '</b> por debajo de <b>' + sig(la, 0) + '</b> · <b style="color:' + COLB.rojo + '">' + esc(U.nom.rojo || 'rojo') + '</b> por debajo de <b>' + sig(lr, 0) + '</b> · ' + queda + '</div>'; }
  const formaDe = () => corta(((E.r && E.r.forma) || []).filter(p => p[1] != null && p[2] != null), PERS[E.per]);
  function formaHtml(AC) { const F = formaDe(), u = F[F.length - 1]; let mi = Infinity, ma = -Infinity, su = 0; for (const p of F) { const b = p[1] - p[2]; if (b < mi) mi = b; if (b > ma) ma = b; su += b; }
    return '<span class="bc" style="font-weight:800;font-size:34px">FORMA Y FATIGA</span>'
      + (u ? '<div style="display:flex;gap:22px;margin-top:8px;align-items:baseline"><div><div class="et">FORMA</div><b class="bc" style="font-size:42px;color:' + AC + '">' + num(u[1], 1) + '</b></div><div><div class="et">FATIGA</div><b class="bc" style="font-size:42px;color:#ff9a4d">' + num(u[2], 1) + '</b></div><div><div class="et">BALANCE</div><b class="bc" style="font-size:42px;color:' + colB(u[3]) + '">' + sig(u[1] - u[2], 1) + '</b></div></div>' + balanceLey(u) : '')
      + '<div style="margin-top:8px;font-size:14px;color:#c5ccd3">Periodo <b>‹ ' + PNOM.map((t, i) => '<span data-estado-per="' + i + '" style="cursor:pointer' + (i === E.per ? ';color:' + AC : '') + '">' + t + '</span>').join(' · ') + ' ›</b></div>'
      + '<canvas id="esForma" style="width:100%;height:348px;display:block;margin-top:10px"></canvas>'
      + (F.length ? '<div style="margin-top:8px;display:flex;gap:18px"><div><div class="et">BALANCE MEDIO</div><b class="bc" style="font-size:28px">' + sig(su / F.length, 1) + '</b></div><div><div class="et">MÁS BAJO</div><b class="bc" style="font-size:28px">' + sig(mi, 1) + '</b></div><div><div class="et">MÁS ALTO</div><b class="bc" style="font-size:28px">' + sig(ma, 1) + '</b></div></div>' : '<div style="margin-top:10px;color:#9aa6b2">Sin datos en este periodo.</div>')
      + '<div style="margin-top:8px;font-size:12.5px;color:#9aa6b2;line-height:1.5"><b style="color:' + AC + '">━</b> forma · <b style="color:#ff9a4d">━</b> fatiga · ' + (umbB() ? 'barras: balance con el color del semáforo (<b style="color:' + COLB.verde + '">normal</b> · <b style="color:' + COLB.ambar + '">suave</b> · <b style="color:' + COLB.rojo + '">descansa</b> · <b style="color:' + COLB.azul + '">puedes subir</b>) · rayas: dónde empiezan ámbar y rojo' : 'barras: balance, forma menos fatiga') + ' · ' + F.length + ' días</div>'; }
  const COLF = { verde: '#3ddc6b', naranja: '#ffb020', rojo: '#ff5a4d', gris: '#8a96a3' }, conFranja = x => !!(x && x.fr && x.fr.pts && x.fr.pts.length && x.fr.sup && x.fr.sup.length > 1);
  function frLey(x) { const L = x.fr.ley || {}, u = x.fr.pts[x.fr.pts.length - 1], s = x.fr.sup[x.fr.sup.length - 1], i = x.fr.inf[x.fr.inf.length - 1], un = x.u ? ' ' + x.u : '';
    return '<span style="font-size:13.5px;color:#c5ccd3">Media de 7 noches: <b>' + num(u[1], 0) + un + '</b> · lo normal en ti: <b>' + num(i[1], 0) + '–' + num(s[1], 0) + un + '</b> · <b style="color:' + (COLF[u[2]] || COLF.gris) + '">' + esc(L[u[2]] || '') + '</b></span><br>'
      + '<b style="color:#5b6672">▮</b> lo normal en ti · ' + ['verde', 'naranja', 'rojo'].map(e => '<b style="color:' + COLF[e] + '">●</b> ' + esc(L[e] || e)).join(' · ') + ' · <b style="color:#6b7682">╌</b> cada noche'; }
  function medidaHtml(x, AC) { const S = corta(x.s, PERS[E.per]), R = x.r ? corta(x.r, PERS[E.per]) : null, B = (R && R.length ? R : S);
    let mi = Infinity, ma = -Infinity, su = 0; for (const q of B) { if (q[1] < mi) mi = q[1]; if (q[1] > ma) ma = q[1]; su += q[1]; }
    const dec = (ma - mi) < 20 && x.k !== 'pt_sueno' ? 1 : 0, u = x.u && x.u !== 'de 100' ? ' ' + x.u : '';
    return '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="bc" style="font-weight:800;font-size:32px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.n) + '</span><b class="bc" style="font-size:34px;white-space:nowrap;color:' + AC + '">' + esc(x.v) + '</b></div>'
      + '<div style="margin-top:8px;font-size:14px;color:#c5ccd3">Periodo <b>‹ ' + PNOM.map((t, i) => '<span data-estado-per="' + i + '" style="cursor:pointer' + (i === E.per ? ';color:' + AC : '') + '">' + t + '</span>').join(' · ') + ' ›</b></div>'
      + '<canvas id="esMedida" style="width:100%;height:430px;display:block;margin-top:12px"></canvas>'
      + (B.length ? '<div style="margin-top:10px;display:flex;gap:20px"><div><div class="et">MEDIA</div><b class="bc" style="font-size:30px">' + num(su / B.length, dec) + '</b></div><div><div class="et">MÍNIMO</div><b class="bc" style="font-size:30px">' + num(mi, dec) + '</b></div><div><div class="et">MÁXIMO</div><b class="bc" style="font-size:30px">' + num(ma, dec) + '</b></div><div><div class="et">MEDIDAS</div><b class="bc" style="font-size:30px">' + B.length + '</b></div></div>' : '<div style="margin-top:10px;color:#9aa6b2">Sin medidas en este periodo.</div>')
      + '<div style="margin-top:8px;font-size:12.5px;color:#9aa6b2;line-height:1.5">' + (conFranja(x) ? frLey(x) : x.med ? '<b style="color:#6b7682">━</b> el dato de cada día · <b style="color:' + AC + '">━</b> ' + (x.med > 0 ? 'media de ' + x.med + ' días' : 'media de 7 noches') : '<b style="color:' + AC + '">━</b> ' + esc(x.n.toLowerCase())) + (x.obj != null && !conFranja(x) ? ' · <b style="color:#4da3ff">╌</b> ' + esc(x.etq || 'objetivo') + (/\d/.test(x.etq || '') ? '' : ': ' + num(x.obj, 1) + u) : '') + '</div>'; }
  function dibujarMedida(cv, x, AC) { if (!cv || !x) return; const per = PERS[E.per], S0 = corta(x.s, per), R0 = x.r ? corta(x.r, per) : null;
    let fino = null, grueso = S0;
    if (x.med === -1 && R0) fino = R0; else if (x.med > 0 && S0.length > x.med) { fino = S0; const A = x.s || [], n = x.med, i0 = A.length - S0.length; grueso = S0.map((q, i) => { const t = Date.parse(q[0]), desde = t - (n - 1) * 864e5 - 36e5; let su = 0, c = 0; for (let j = i0 + i; j >= 0 && Date.parse(A[j][0]) >= desde; j--) { su += A[j][1]; c++; } return [q[0], su / c]; }); }   /* media de los N DÍAS anteriores (por fecha, no por número de medidas: con pesadas sueltas no inventa una media) */
    const FR = conFranja(x) ? { sup: corta(x.fr.sup, per), inf: corta(x.fr.inf, per), pts: corta(x.fr.pts, per) } : null, conFr = !!(FR && FR.sup.length > 1 && FR.pts.length);
    const T = (fino || []).concat(grueso, conFr ? FR.sup : [], conFr ? FR.inf : []); if (T.length < 2) return;
    const W = cv.clientWidth || 376, H = cv.clientHeight || 430, k = 2; cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k);
    let mi = Infinity, ma = -Infinity, t0 = Infinity, t1 = -Infinity; for (const q of T) { if (q[1] < mi) mi = q[1]; if (q[1] > ma) ma = q[1]; const t = Date.parse(q[0]); if (t < t0) t0 = t; if (t > t1) t1 = t; }
    const conObj = !conFr && x.obj != null && x.obj > mi - (ma - mi) * 0.6 && x.obj < ma + (ma - mi) * 0.6; if (conObj) { mi = Math.min(mi, x.obj); ma = Math.max(ma, x.obj); }
    if (ma - mi < 1e-9) { ma += 1; mi -= 1; } const pad = (ma - mi) * 0.08; mi -= pad; ma += pad; if (t1 <= t0) t1 = t0 + 864e5;
    const ml = 42, mr = 8, mt = 8, mb = 26, X = t => ml + (W - ml - mr) * (t - t0) / (t1 - t0), Y = v => mt + (H - mt - mb) * (1 - (v - mi) / (ma - mi));
    g.font = '11px Inter, sans-serif'; g.textBaseline = 'middle';
    const paso = (() => { const r = (ma - mi) / 5, p = Math.pow(10, Math.floor(Math.log10(r))), f = r / p; return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * p; })();
    for (let v = Math.ceil(mi / paso) * paso; v <= ma; v += paso) { g.strokeStyle = '#1f252d'; g.lineWidth = 1; g.beginPath(); g.moveTo(ml, Y(v)); g.lineTo(W - mr, Y(v)); g.stroke(); g.fillStyle = '#6b7682'; g.textAlign = 'right'; g.fillText(num(v, paso < 1 ? 1 : 0), ml - 6, Y(v)); }
    if (conObj) { g.strokeStyle = '#4da3ff'; g.lineWidth = 1.2; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(ml, Y(x.obj)); g.lineTo(W - mr, Y(x.obj)); g.stroke(); g.setLineDash([]); }
    const linea = (S, col, gr) => { if (!S || S.length < 2) return; g.strokeStyle = col; g.lineWidth = gr; g.lineJoin = 'round'; g.beginPath(); S.forEach((q, i) => { const px = X(Date.parse(q[0])), py = Y(q[1]); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); };
    if (conFr) {   /* como en la app: franja gris de lo normal en él, cada noche en guiones y la media de 7 noches en puntos de color */
      g.fillStyle = 'rgba(190,202,214,0.17)'; g.beginPath(); FR.sup.forEach((q, i) => { const px = X(Date.parse(q[0])), py = Y(q[1]); i ? g.lineTo(px, py) : g.moveTo(px, py); }); for (let i = FR.inf.length - 1; i >= 0; i--) g.lineTo(X(Date.parse(FR.inf[i][0])), Y(FR.inf[i][1])); g.closePath(); g.fill();
      if (fino && FR.pts.length <= 200) { g.setLineDash([4, 3]); linea(fino, '#6b7682', 1); g.setLineDash([]); }
      const rr = FR.pts.length > 200 ? 1.5 : FR.pts.length > 60 ? 2.2 : 3.2; FR.pts.forEach((q, i) => { g.fillStyle = COLF[q[2]] || COLF.gris; g.beginPath(); g.arc(X(Date.parse(q[0])), Y(q[1]), i === FR.pts.length - 1 ? rr + 1.8 : rr, 0, 6.3); g.fill(); });
    } else {
    if (fino) linea(fino, '#56616d', 1); linea(grueso, AC, 2.4);
    const u = grueso[grueso.length - 1]; g.fillStyle = AC; g.beginPath(); g.arc(X(Date.parse(u[0])), Y(u[1]), 3.6, 0, 6.3); g.fill();
    }
    g.fillStyle = '#6b7682'; g.textAlign = 'center'; const dias = (t1 - t0) / 864e5, d0 = new Date(t0), d = new Date(d0.getFullYear(), d0.getMonth(), 1);
    if (dias > 45) { const cada = dias > 500 ? 3 : dias > 250 ? 2 : 1; for (let i = 0; i < 40; i++) { d.setMonth(d.getMonth() + 1); const t = d.getTime(); if (t > t1) break; if (d.getMonth() % cada === 0 && X(t) > ml + 14 && X(t) < W - mr - 12) g.fillText(MES[d.getMonth()] + (d.getMonth() === 0 ? ' ' + String(d.getFullYear()).slice(2) : ''), X(t), H - 10); } }
    else { for (let t = t0; t <= t1; t += 7 * 864e5) { const q = new Date(t); if (X(t) > ml + 10 && X(t) < W - mr - 12) g.fillText(q.getDate() + ' ' + MES[q.getMonth()], X(t), H - 10); } }
  }
  function tecla(b) { const n = filasDe(E.r).length; if (b === 'ab') E.sel = Math.min(n - 1, E.sel + 1); else if (b === 'arr') E.sel = Math.max(-1, E.sel - 1); else if (b === 'B') E.per = (E.per + 1) % PERS.length; else if (b === 'A') E.per = (E.per + PERS.length - 1) % PERS.length; }
  function html(usuario, AC) {
    const caja = (x, y, w, h, c) => '<div class="caja" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;overflow:hidden">' + c + '</div>';
    if (usuario && usuario !== 'carlos') return caja(40, 108, 1360, 726, '<span class="bc" style="font-weight:800;font-size:34px">ESTADO</span><div style="margin-top:14px;color:#9aa6b2;font-size:16px">El estado físico sale de la app de Carlos y sólo se enseña en su ficha.</div>');
    const r = E.r;
    if (!r) return caja(40, 108, 1360, 726, '<span class="bc" style="font-weight:800;font-size:34px">ESTADO</span><div style="margin-top:14px;color:#c5ccd3;font-size:17px">' + (E.fase === 'sin' ? esc(E.aviso || 'No hay datos.') : 'Preguntando a la app…') + '</div>');
    const s = r.semaforo, se = r.semana, pie = '<div style="position:absolute;left:24px;right:24px;bottom:14px;font-size:12.5px;color:#9aa6b2">' + (E.origen === 'copia' ? 'Copia fija de los datos del ' + fcorta(r.dia) + ' · sólo para ver la pestaña en pruebas' : 'De la app · datos al ' + fcorta(r.dia) + ' · traídos ' + hace()) + (E.fase === 'pidiendo' ? ' · actualizando…' : '') + (E.aviso && E.origen !== 'copia' ? ' · ' + esc(E.aviso) : '') + '</div>';
    let a = '<span class="et">SEMÁFORO DE HOY</span>';
    if (s) a += '<div style="display:flex;align-items:center;gap:20px;margin-top:14px"><div style="width:84px;height:84px;border-radius:50%;background:' + (SEM[s.id] || '#9aa6b2') + ';box-shadow:0 0 28px ' + (SEM[s.id] || '#9aa6b2') + '66;flex:none"></div><div><div class="bc" style="font-size:50px;font-weight:800;line-height:1">' + esc(s.nombre) + '</div><div style="font-size:17px;color:#c5ccd3;margin-top:4px">' + esc(s.dice) + '</div></div></div>'
      + '<div style="margin-top:16px;font-size:14.5px;color:#c5ccd3;line-height:1.55">Balance al empezar el día <b>' + sig(s.balance) + '</b><br>Tu normal <b>' + sig(s.base) + '</b> · desvío <b>' + sig(s.desvio, 1) + '</b><br>Dos últimas noches: <b>' + hhmm(s.noches) + '</b> de media</div>' + (s.nota ? '<div style="margin-top:8px;font-size:13px;color:#9aa6b2">' + esc(s.nota) + '</div>' : '');
    else a += '<div style="margin-top:14px;font-size:16px;color:#9aa6b2">La app no da color hoy (sin datos suficientes o sin calibrar).</div>';
    let b = '<span class="et">LA SEMANA</span>';
    if (se) { const hecho = r.hecho, pc = se.carga ? Math.max(0, Math.min(1.25, (hecho || 0) / se.carga)) : 0, fila = (r.estado || []).find(x => x.k === 'carga');
      b += '<div style="display:flex;align-items:baseline;gap:12px;margin-top:10px"><span class="bc" style="font-size:54px;font-weight:800;line-height:1">S' + esc(se.n) + '</span><span style="font-size:15px;color:#9aa6b2">' + fcorta(se.desde) + ' – ' + fcorta(se.hasta) + '</span></div>'
        + '<div style="margin-top:18px;display:flex;align-items:baseline;gap:10px"><b class="bc" style="font-size:64px;font-weight:700;line-height:1;color:' + AC + '">' + num(hecho) + '</b><span style="font-size:20px;color:#9aa6b2;font-weight:700">de ' + num(se.carga) + ' de carga</span></div>'
        + '<div style="margin-top:12px;height:14px;border-radius:7px;background:#232a33;position:relative"><div style="position:absolute;left:0;top:0;bottom:0;width:' + Math.min(100, pc * 100).toFixed(1) + '%;border-radius:7px;background:' + AC + '"></div></div>'
        + '<div style="margin-top:8px;font-size:14px;color:#c5ccd3">' + (se.carga ? Math.round(100 * (hecho || 0) / se.carga) + ' % del objetivo de la semana' : '') + '</div>'
        + (fila && fila.t ? '<div style="margin-top:12px;font-size:14px;color:' + colDe(fila.e) + '">● <span style="color:#c5ccd3">' + esc(fila.t) + '</span></div>' : '')
        + (se.nota ? '<div style="margin-top:16px;font-size:13.5px;color:#9aa6b2;line-height:1.5">' + esc(se.nota) + '</div>' : ''); }
    else b += '<div style="margin-top:14px;font-size:16px;color:#9aa6b2">La app no tiene semana del plan para hoy.</div>';
    const filas = filasDe(r); if (E.sel >= filas.length) E.sel = filas.length - 1;
    let c = '<div style="display:flex;justify-content:space-between;align-items:center"><span class="bc" style="font-weight:800;font-size:34px">MI ESTADO</span><span data-estado-act="1" style="border:1px solid #39434e;border-radius:9px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;color:#c5ccd3">actualizar</span></div>'
      + filas.map((x, i) => '<div data-estado-fila="' + i + '" style="margin-top:9px;padding:9px 10px 8px;border-radius:10px;cursor:pointer;border:1px solid ' + (i === E.sel ? AC : '#1f252d') + ';background:' + (i === E.sel ? '#1a2029' : 'transparent') + '"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div style="min-width:0;flex:1"><div style="font-size:16.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.n) + '</div><div style="font-size:12.5px;color:#9aa6b2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(x.c) + '</div></div>' + chispa(x) + '<b class="bc" style="font-size:32px;font-weight:700;white-space:nowrap">' + esc(x.v) + '</b></div>'
        + (x.t ? '<div style="margin-top:3px;font-size:12.5px;color:' + colDe(x.e) + '">● <span style="color:#c5ccd3">' + esc(x.t) + '</span></div>' : '') + '</div>').join('');
    const F = (r.forma || []).filter(p => p[1] != null && p[2] != null), u = F[F.length - 1];
    const m = E.sel >= 0 ? filas[E.sel] : null;
    const d = (m && m.k !== 'ctl' ? medidaHtml(m, AC) : formaHtml(AC)) + pie;   /* ES5: la fila «Forma y fatiga» enseña forma, fatiga y balance, no sólo la línea de forma */
    return caja(40, 108, 430, 262, a) + caja(40, 388, 430, 446, b) + caja(488, 108, 470, 726, c) + caja(976, 108, 424, 726, d);
  }
  function dibujar(cv, AC) { const F = E.r ? formaDe() : null; if (!cv || !F || F.length < 2) return;
    const W = cv.clientWidth || 376, H = cv.clientHeight || 420, k = 2; cv.width = W * k; cv.height = H * k; const g = cv.getContext('2d'); g.scale(k, k);
    const mi = 34, md = 8, ms = 8, hB = 124, hL = H - ms - hB - 34, n = F.length, X = i => mi + (W - mi - md) * i / (n - 1);
    let mx = 10; for (const p of F) mx = Math.max(mx, p[1], p[2]); mx = Math.ceil(mx / 10) * 10; const Y = v => ms + hL * (1 - v / mx);
    g.font = '11px Inter, sans-serif'; g.textBaseline = 'middle';
    for (let v = 0; v <= mx; v += mx > 60 ? 20 : 10) { g.strokeStyle = '#1f252d'; g.lineWidth = 1; g.beginPath(); g.moveTo(mi, Y(v)); g.lineTo(W - md, Y(v)); g.stroke(); g.fillStyle = '#6b7682'; g.textAlign = 'right'; g.fillText(String(v), mi - 6, Y(v)); }
    const linea = (j, col, gr) => { g.strokeStyle = col; g.lineWidth = gr; g.lineJoin = 'round'; g.beginPath(); F.forEach((p, i) => { i ? g.lineTo(X(i), Y(p[j])) : g.moveTo(X(i), Y(p[j])); }); g.stroke(); };
    linea(2, '#ff9a4d', 1.6); linea(1, AC || '#c6f432', 2.4);
    const y0 = ms + hL + 22 + hB / 2; let mb = 5; for (const p of F) mb = Math.max(mb, Math.abs(p[1] - p[2])); const UB = umbB(); if (UB) for (const p of F) if (p[4] != null) mb = Math.max(mb, Math.abs(p[4] + UB.rojo)); const bw = Math.max(1, (W - mi - md) / n - 0.6);
    g.strokeStyle = '#39434e'; g.beginPath(); g.moveTo(mi, y0); g.lineTo(W - md, y0); g.stroke(); g.fillStyle = '#6b7682'; g.textAlign = 'right'; g.fillText('0', mi - 6, y0); g.fillText('+' + Math.round(mb), mi - 6, y0 - hB / 2 + 5); g.fillText('−' + Math.round(mb), mi - 6, y0 + hB / 2 - 5);
    F.forEach((p, i) => { const b = p[1] - p[2], h = (hB / 2 - 4) * Math.abs(b) / mb; g.fillStyle = p.length > 3 ? (p[3] ? colB(p[3]) : '#7f8a96') : (b >= 0 ? '#3ddc6b' : (b < -25 ? '#ff5a4d' : '#7f8a96')); g.fillRect(X(i) - bw / 2, b >= 0 ? y0 - h : y0, bw, h); });
    if (UB) { const yB = v => y0 - (hB / 2 - 4) * v / mb, raya = (d, col) => { g.strokeStyle = col; g.lineWidth = 1.2; g.setLineDash([4, 3]); g.beginPath(); let ok = false; F.forEach((p, i) => { if (p[4] == null) { ok = false; return; } ok ? g.lineTo(X(i), yB(p[4] + d)) : g.moveTo(X(i), yB(p[4] + d)); ok = true; }); g.stroke(); g.setLineDash([]); }; raya(UB.ambar, COLB.ambar); raya(UB.rojo, COLB.rojo); }   /* ES6: dónde empiezan el ámbar y el rojo cada día (su normal de 28 días menos 7 y menos 13) */
    g.fillStyle = '#6b7682'; g.textAlign = 'center';
    if (n <= 45) { for (let i = n - 1 - 3; i > 2; i -= 7) g.fillText((+F[i][0].slice(8, 10)) + ' ' + MES[+F[i][0].slice(5, 7) - 1], X(i), H - 8); }
    else { const cada = n > 500 ? 3 : n > 250 ? 2 : 1; let um = '', c = 0; F.forEach((p, i) => { const m = p[0].slice(5, 7); if (m !== um && um !== '') { if (c++ % cada === 0 && i > 3 && i < n - 4) g.fillText(MES[+m - 1], X(i), H - 8); } um = m; }); }
  }
  function despues(Z, pintar) { const AC = '#c6f432'; try { dibujar(Z.querySelector('#esForma'), AC); } catch (e) {}
    try { const fl = filasDe(E.r); if (E.sel >= 0 && fl[E.sel]) dibujarMedida(Z.querySelector('#esMedida'), fl[E.sel], AC); } catch (e) {}
    Z.querySelectorAll('[data-estado-fila]').forEach(n => n.onclick = () => { const i = +n.dataset.estadoFila; E.sel = E.sel === i ? -1 : i; pintar(); });
    Z.querySelectorAll('[data-estado-per]').forEach(n => n.onclick = () => { E.per = +n.dataset.estadoPer; pintar(); });
    const repinta = () => { if (window.pFicha && window.pFicha.abierta && window.pFicha.tab === 6) pintar(); };
    const b = Z.querySelector('[data-estado-act]'); if (b) b.onclick = () => { pedir(repinta, true); pintar(); };
    let usuario = 'carlos'; try { usuario = localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) {}
    if (usuario !== 'carlos') return;
    if (E.fase !== 'pidiendo' && !fresco() && Date.now() - E.intento > 60000) { pedir(repinta, false); if (!E.r) setTimeout(repinta, 0); }
  }
  /* ---------- «Rendimiento»: las gráficas de Mis Avances, tal como las arma la app ---------- */
  const listaR = () => { const L = []; ((RN.r && RN.r.tarjetas) || []).forEach(c => (c.g || []).forEach(g => { if (g.p && g.p.length && g.dom) L.push({ c, g }); })); return L; };
  const finR = g => Math.max(g.dom[1], g.p[g.p.length - 1][0] + 2 * 864e5);   /* la ventana de la app acaba con la rampa del plan: aquí se alarga hasta la última sesión, para que no se salga del cuadro */
  const PERR = [90, 365, 0], PNR = ['90 días', '1 año', 'todo'];
  const vistaR = g => { const d = PERR[RN.per], x1 = finR(g), x0 = d ? Math.max(g.dom[0], Date.now() - d * 864e5) : g.dom[0]; return { x0, x1, P: g.p.filter(p => p[0] >= x0) }; };
  const valR = (g, v) => num(v, g.dec) + (g.suf || '');
  function chispaR(g, col) { const P = g.p; if (P.length < 2) return '<span style="width:96px;flex:none"></span>'; const W = 96, H = 26, x0 = g.dom[0], x1 = finR(g); let mi = Infinity, ma = -Infinity; for (const p of P) { if (p[1] < mi) mi = p[1]; if (p[1] > ma) ma = p[1]; } if (ma - mi < 1e-9) { ma += 0.5; mi -= 0.5; }
    const Q = P.map(p => (2 + (W - 4) * (p[0] - x0) / (x1 - x0)).toFixed(1) + ',' + (2 + (H - 4) * (1 - (p[1] - mi) / (ma - mi))).toFixed(1)), u = Q[Q.length - 1].split(',');
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" style="flex:none" aria-hidden="true"><polyline points="' + Q.join(' ') + '" fill="none" stroke="#8a96a3" stroke-width="1.4" stroke-linejoin="round"/><circle cx="' + u[0] + '" cy="' + u[1] + '" r="2.6" fill="' + col + '"/></svg>'; }
  /* 29-dic P183 (Carlos: «quiero en la Ficha completa, pestaña Rendimiento, una tarjeta Tiempo en zonas de pulso, como la que ya tiene la app»): r.zonas trae los minutos por zona de cada
     actividad (los cuenta Intervals, sin la fuerza); aquí sólo se suman los del periodo. Mismas cuentas, periodos y colores que la app. Si la app no manda r.zonas, la tarjeta no sale */
  const ZP = { per: 2, tipo: 0, desde: '', hasta: '' }, ZPER = [['sem', 'Esta semana'], ['4s', '4 semanas'], ['plan', 'Este plan'], ['anio', 'Este año'], ['todo', 'Todo'], ['fechas', 'Fechas']], ZTIP = ['Todo', 'Bici', 'A pie'];
  const ZCOL = ['#3fb3a0', '#3fae49', '#e9c93c', '#f0983a', '#e0457b', '#8a52c9', '#7b8794'];
  const zonasR = () => { const z = RN.r && RN.r.zonas; return z && z.acts && z.acts.length ? z : null; };
  const zhm = m => { m = Math.round(m || 0); const h = Math.floor(m / 60); return h ? h + ' h ' + String(m % 60).padStart(2, '0') + ' min' : m + ' min'; };
  const isoDe = d => { const p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  const menos = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return isoDe(d); };
  function rangoZ(z) { const hoy = hoyISO(), pri = z.acts.reduce((m, a) => a.f && a.f < m ? a.f : m, hoy), k = ZPER[ZP.per][0];
    if (k === 'fechas') { const d = ZP.desde || pri, h = ZP.hasta || hoy; return d <= h ? [d, h] : [h, d]; }
    return [k === 'sem' ? menos((new Date().getDay() + 6) % 7) : k === '4s' ? menos(27) : k === 'anio' ? hoy.slice(0, 4) + '-01-01' : k === 'plan' ? z.plan || pri : pri, hoy]; }
  function sumaZ(z) { const [d0, d1] = rangoZ(z), A = z.acts.filter(a => a.f >= d0 && a.f <= d1 && (ZP.tipo === 0 || (ZP.tipo === 1) === !!a.bici)), S = [0, 0, 0, 0, 0, 0, 0]; A.forEach(a => { for (let i = 0; i < 7; i++) S[i] += +(a.z || [])[i] || 0; }); return { d0, d1, n: A.length, S, tot: S.reduce((q, v) => q + v, 0) }; }
  function zonasHtml(z, AC) { const R = sumaZ(z), pc = v => R.tot ? num(v / R.tot * 100, 1) + ' %' : '—', mx = Math.max(...R.S) || 1, f2 = R.d0.slice(0, 4) !== R.d1.slice(0, 4), fl = d => fcorta(d) + (f2 ? ' ' + d.slice(0, 4) : ''), nom = z.nombres || [];
    const bot = (t, on, at) => '<span ' + at + ' style="cursor:pointer;padding:5px 11px;border-radius:8px;border:1px solid ' + (on ? AC : '#39434e') + ';color:' + (on ? AC : '#c5ccd3') + ';font-size:14px;font-weight:600;white-space:nowrap">' + t + '</span>';
    const inp = (k, v) => '<input type="date" data-zp-f="' + k + '" value="' + v + '" max="' + hoyISO() + '" style="background:#1a2029;color:#e9edf1;border:1px solid #39434e;border-radius:8px;padding:4px 8px;font:600 13.5px Inter,sans-serif;color-scheme:dark">';
    const fila = (id, t, v, w, c, al) => '<div style="display:flex;align-items:center;gap:12px;height:' + al + 'px">' + (id ? '<b class="bc" style="width:30px;font-size:22px;color:' + c + '">' + id + '</b>' : '') + '<span style="width:' + (id ? 158 : 200) + 'px;font-size:15px;white-space:nowrap">' + t + '</span><span style="flex:1;height:16px;border-radius:5px;background:#1a2029;overflow:hidden"><i style="display:block;height:100%;width:' + w.toFixed(1) + '%;background:' + c + '"></i></span><b style="width:112px;text-align:right;font-size:15.5px;white-space:nowrap">' + (v ? zhm(v) : '—') + '</b><span style="width:62px;text-align:right;font-size:15px;color:#c5ccd3">' + (v ? pc(v) : '') + '</span></div>';
    return '<div style="display:flex;justify-content:space-between;align-items:baseline"><span class="bc" style="font-weight:800;font-size:34px">TIEMPO EN ZONAS DE PULSO</span></div>'
      + '<div style="display:flex;gap:7px;margin-top:10px;align-items:center;flex-wrap:wrap">' + ZPER.map((p, i) => i === 5 ? '' : bot(p[1], i === ZP.per, 'data-zp-per="' + i + '"')).join('') + '</div>'
      + '<div style="display:flex;gap:7px;margin-top:9px;align-items:center;font-size:14px;color:' + (ZP.per === 5 ? AC : '#9aa6b2') + '">Del ' + inp('desde', R.d0) + ' al ' + inp('hasta', R.d1) + '<span style="width:14px"></span>' + ZTIP.map((t, i) => bot(t, i === ZP.tipo, 'data-zp-tipo="' + i + '"')).join('') + '</div>'
      + '<div style="margin-top:14px;font-size:15.5px;color:#c5ccd3">' + (R.n ? '<b style="color:#e9edf1;font-size:18px">' + zhm(R.tot) + '</b> con pulso en ' + R.n + (R.n === 1 ? ' actividad' : ' actividades') : 'No hay actividades con pulso') + ' · del ' + fl(R.d0) + ' al ' + fl(R.d1) + '</div>'
      + '<div style="margin-top:10px">' + R.S.map((v, i) => fila('Z' + (i + 1), esc(nom[i] || ''), v, v / mx * 100, ZCOL[i], 37)).join('') + '</div>'
      + '<div style="margin-top:12px;padding-top:10px;border-top:1px solid #262d35">' + [['Suave · Z1 y Z2', R.S[0] + R.S[1], ZCOL[1]], ['Medio · Z3 y Z4', R.S[2] + R.S[3], ZCOL[3]], ['Fuerte · Z5 o más', R.S[4] + R.S[5] + R.S[6], ZCOL[4]]].map(x => fila('', x[0], x[1], R.tot ? x[1] / R.tot * 100 : 0, x[2], 34)).join('') + '</div>'
      + '<div style="margin-top:12px;font-size:12.5px;color:#9aa6b2;line-height:1.5">Las zonas las cuenta Intervals con el umbral de pulso que tuviera puesto cada día. La fuerza no entra. Con el mando: B cambia el periodo y A, lo que se cuenta.</div>'; }
  function htmlR(usuario, AC) {
    const caja = (x, y, w, h, c) => '<div class="caja" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;overflow:hidden">' + c + '</div>';
    if (usuario && usuario !== 'carlos') return caja(40, 108, 1360, 726, '<span class="bc" style="font-weight:800;font-size:34px">RENDIMIENTO</span><div style="margin-top:14px;color:#9aa6b2;font-size:16px">Estas gráficas salen de la app de Carlos y sólo se enseñan en su ficha.</div>');
    const L = listaR();
    if (!L.length) return caja(40, 108, 1360, 726, '<span class="bc" style="font-weight:800;font-size:34px">RENDIMIENTO</span><div style="margin-top:14px;color:#c5ccd3;font-size:17px">' + (RN.fase === 'sin' ? esc(RN.aviso || 'No hay datos.') : 'Preguntando a la app…') + '</div>');
    const zo = zonasR(); RN.sel = Math.max(0, Math.min(L.length - 1 + (zo ? 1 : 0), RN.sel)); const enZ = zo && RN.sel === L.length, pq = L.length + (zo ? 1 : 0) > 10; const r = RN.r, S = L[enZ ? 0 : RN.sel], g = S.g, u = g.p[g.p.length - 1], V = vistaR(g), p0 = V.P[0] || u;
    const pie = '<div style="position:absolute;left:24px;right:24px;bottom:14px;font-size:12.5px;color:#9aa6b2">' + (RN.origen === 'copia' ? 'Copia fija de los datos del ' + fcorta(r.dia) + ' · sólo para ver la pestaña en pruebas' : 'De Mis Avances de la app · ' + r.sesiones + ' sesiones de rodillo · traído ' + haceDe(RN)) + (RN.fase === 'pidiendo' ? ' · actualizando…' : '') + '</div>';
    const a = '<div style="display:flex;justify-content:space-between;align-items:center"><span class="bc" style="font-weight:800;font-size:34px">RENDIMIENTO</span><span data-rend-act="1" style="border:1px solid #39434e;border-radius:9px;padding:6px 12px;font-size:13px;font-weight:600;cursor:pointer;color:#c5ccd3">actualizar</span></div>'
      + L.map((o, i) => { const q = o.g.p[o.g.p.length - 1]; return '<div data-rend-fila="' + i + '" style="margin-top:' + (pq ? 5 : 8) + 'px;padding:' + (pq ? 5 : 8) + 'px 10px;border-radius:10px;cursor:pointer;border:1px solid ' + (i === RN.sel ? AC : '#1f252d') + ';background:' + (i === RN.sel ? '#1a2029' : 'transparent') + '"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div style="min-width:0;flex:1"><div style="font-size:16px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(o.g.t) + '</div><div style="font-size:12px;color:#9aa6b2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + (o.c.t !== o.g.t ? esc(o.c.t) + ' · ' : '') + o.g.p.length + (o.g.p.length === 1 ? ' punto' : ' puntos') + '</div></div>' + chispaR(o.g, AC) + '<b class="bc" style="font-size:28px;font-weight:700;white-space:nowrap">' + valR(o.g, q[1]) + '</b></div></div>'; }).join('')
      + (zo ? '<div data-rend-fila="' + L.length + '" style="margin-top:' + (pq ? 5 : 8) + 'px;padding:' + (pq ? 5 : 8) + 'px 10px;border-radius:10px;cursor:pointer;border:1px solid ' + (enZ ? AC : '#1f252d') + ';background:' + (enZ ? '#1a2029' : 'transparent') + '"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px"><div style="min-width:0;flex:1"><div style="font-size:16px;font-weight:700">Tiempo en zonas de pulso</div><div style="font-size:12px;color:#9aa6b2;white-space:nowrap">' + ZPER[ZP.per][1] + ' · ' + ZTIP[ZP.tipo] + '</div></div>' + (q => '<span style="width:96px;height:14px;border-radius:4px;overflow:hidden;display:flex;flex:none">' + q.S.map((v, i) => '<i style="height:100%;width:' + (q.tot ? v / q.tot * 100 : 0).toFixed(1) + '%;background:' + ZCOL[i] + '"></i>').join('') + '</span><b class="bc" style="font-size:28px;font-weight:700;white-space:nowrap">' + Math.round(q.tot / 60) + ' h</b>')(sumaZ(zo)) + '</div></div>' : '');
    if (enZ) return caja(40, 108, 470, 726, a) + caja(528, 108, 872, 726, zonasHtml(zo, AC) + pie);
    const dif = u[1] - p0[1];
    const b = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><span class="bc" style="font-weight:800;font-size:34px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(g.t) + '</span><b class="bc" style="font-size:38px;white-space:nowrap;color:' + AC + '">' + valR(g, u[1]) + '</b></div>'
      + '<div style="margin-top:4px;font-size:14px;color:#c5ccd3">Último: <b>' + fcorta(u[2]) + '</b>' + (u[3] ? ' · ' + esc(u[3]) : '') + (V.P.length > 1 ? ' · primero del periodo (' + fcorta(p0[2]) + '): <b>' + valR(g, p0[1]) + '</b> · cambio <b>' + sig(dif, g.dec) + (g.suf || '') + '</b>' : '') + '</div>'
      + '<div style="margin-top:8px;font-size:14px;color:#c5ccd3">Periodo <b>‹ ' + PNR.map((t, i) => '<span data-rend-per="' + i + '" style="cursor:pointer' + (i === RN.per ? ';color:' + AC : '') + '">' + t + '</span>').join(' · ') + ' ›</b> · ' + V.P.length + (V.P.length === 1 ? ' punto' : ' puntos') + '</div>'
      + '<canvas id="rnGraf" style="width:100%;height:390px;display:block;margin-top:10px"></canvas>'
      + '<div style="margin-top:10px;font-size:13.5px;color:#c5ccd3;line-height:1.5;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden">' + esc(S.c.sub) + '</div>'
      + '<div style="margin-top:8px;font-size:12.5px;color:#9aa6b2">' + [g.esc && g.esc.length ? '<b style="color:' + AC + '">━</b> el valor que rige · ● cada estimación' : '● cada sesión', g.um ? '<b style="color:#ffb020">╌</b> ' + esc(g.um.et) : '', g.ref ? '<b style="color:#8a96a3">╌</b> ' + esc(g.ref.et) : '', g.meta && g.meta.length ? '<b style="color:#4da3ff">╌</b> ' + esc(g.metaEt || 'objetivo') : '', g.p.some(p => p[4]) ? '<b style="color:#ff7a66">●</b> fuera de objetivo' : '', g.sem && g.sem.length ? '▮ semanas de descarga o test' : ''].filter(Boolean).join(' · ') + '</div>' + pie;
    return caja(40, 108, 470, 726, a) + caja(528, 108, 872, 726, b);
  }
  function dibujarR(cv, g, AC) { if (!cv || !g) return; const W = cv.clientWidth || 820, H = cv.clientHeight || 400, k = 2; cv.width = W * k; cv.height = H * k; const c = cv.getContext('2d'); c.scale(k, k);
    const V = vistaR(g), P = V.P, x0 = V.x0, x1 = V.x1, tramos = A => (A || []).map((e, i) => [Math.max(e[0], x0), i + 1 < A.length ? A[i + 1][0] : x1, e[1]]).filter(t => t[1] > x0 && t[0] < x1), ESC = tramos(g.esc), META = tramos(g.meta);
    const ys = P.map(p => p[1]); if (g.um) ys.push(g.um.y); if (g.ref) ys.push(g.ref.y); ESC.forEach(t => ys.push(t[2])); META.forEach(t => ys.push(t[2])); if (!ys.length) return; if (g.banda) ys.push(g.banda[0], g.banda[1]);
    let y0 = g.minY != null ? g.minY : Math.min(...ys), y1 = g.maxY != null ? g.maxY : Math.max(...ys); const rm = g.rangoMin || 1; if (y1 - y0 < rm) { const m = (y0 + y1) / 2; y0 = m - rm / 2; y1 = m + rm / 2; } const pad = (y1 - y0) * 0.12; y0 -= pad; y1 += pad;   /* la misma escala que la app */
    const ml = 46, mr = 70, mt = 12, mb = 26, X = v => ml + (W - ml - mr) * (v - x0) / (x1 - x0), Y = v => H - mb - (H - mt - mb) * (v - y0) / (y1 - y0);
    c.font = '11.5px Inter, sans-serif'; c.textBaseline = 'middle';
    (g.sem || []).forEach(w => { const a = Math.max(w[0], x0), b = Math.min(w[1], x1); if (b <= a) return; c.fillStyle = 'rgba(255,255,255,0.045)'; c.fillRect(X(a), mt, X(b) - X(a), H - mt - mb); c.fillStyle = '#56616d'; c.textAlign = 'left'; c.fillText(w[2], X(a) + 4, mt + 8); });
    for (let i = 0; i <= 2; i++) { const v = y0 + pad + (y1 - y0 - 2 * pad) * i / 2; c.strokeStyle = '#1f252d'; c.lineWidth = 1; c.beginPath(); c.moveTo(ml, Y(v)); c.lineTo(W - mr, Y(v)); c.stroke(); c.fillStyle = '#6b7682'; c.textAlign = 'right'; c.fillText(num(v, g.dec), ml - 6, Y(v)); }
    const raya = (y, col, et) => { c.strokeStyle = col; c.lineWidth = 1.3; c.setLineDash([6, 4]); c.beginPath(); c.moveTo(ml, Y(y)); c.lineTo(W - mr, Y(y)); c.stroke(); c.setLineDash([]); if (et) { c.fillStyle = col; c.textAlign = 'left'; c.fillText(String(et).slice(0, 11), W - mr + 5, Y(y)); } };
    if (g.um) raya(g.um.y, '#ffb020', g.um.et); if (g.ref) raya(g.ref.y, '#8a96a3', g.ref.et); if (g.banda) { c.fillStyle = 'rgba(198,244,50,0.07)'; c.fillRect(ml, Y(g.banda[1]), W - ml - mr, Y(g.banda[0]) - Y(g.banda[1])); c.fillStyle = '#8a96a3'; c.textAlign = 'left'; c.fillText(String(g.banda[2] || '').slice(0, 11), W - mr + 5, Y((g.banda[0] + g.banda[1]) / 2)); }
    if (META.length) { c.strokeStyle = '#4da3ff'; c.lineWidth = 1.4; c.setLineDash([6, 4]); c.beginPath(); META.forEach((t, i) => { i ? c.lineTo(X(t[0]), Y(t[2])) : c.moveTo(X(t[0]), Y(t[2])); c.lineTo(X(t[1]), Y(t[2])); }); c.stroke(); c.setLineDash([]); c.fillStyle = '#4da3ff'; c.textAlign = 'left'; c.fillText(String(g.metaEt || '').slice(0, 11), W - mr + 5, Y(META[META.length - 1][2]) - 9); }
    const conEsc = ESC.length > 0;
    if (conEsc) { c.strokeStyle = AC; c.lineWidth = 2.6; c.lineJoin = 'round'; c.beginPath(); ESC.forEach((t, i) => { i ? c.lineTo(X(t[0]), Y(t[2])) : c.moveTo(X(t[0]), Y(t[2])); c.lineTo(X(t[1]), Y(t[2])); }); c.stroke(); const ue = ESC[ESC.length - 1]; c.fillStyle = AC; c.textAlign = 'left'; c.font = 'bold 13px Inter, sans-serif'; c.fillText(valR(g, ue[2]), W - mr + 5, Y(ue[2]) - 12); c.font = '11.5px Inter, sans-serif'; }
    else if (P.length > 1) { c.strokeStyle = '#5b6672'; c.lineWidth = 1.2; c.lineJoin = 'round'; c.beginPath(); P.forEach((p, i) => { i ? c.lineTo(X(p[0]), Y(p[1])) : c.moveTo(X(p[0]), Y(p[1])); }); c.stroke(); }
    P.forEach((p, i) => { const ult = i === P.length - 1; c.fillStyle = p[4] ? '#ff7a66' : (conEsc ? '#9aa6b2' : AC); c.beginPath(); c.arc(X(p[0]), Y(p[1]), ult && !conEsc ? 5 : 3.4, 0, 6.3); c.fill(); });
    if (!conEsc && P.length) { const u = P[P.length - 1]; c.fillStyle = AC; c.textAlign = 'left'; c.font = 'bold 13px Inter, sans-serif'; const der = X(u[0]) + 9 < W - mr - 2; c.textAlign = der ? 'left' : 'right'; c.fillText(valR(g, u[1]), der ? X(u[0]) + 9 : X(u[0]) - 9, Y(u[1]) + (der ? 0 : (Y(u[1]) < mt + 30 ? 16 : -14))); c.font = '11.5px Inter, sans-serif'; }
    c.fillStyle = '#6b7682'; c.textAlign = 'center'; const d0 = new Date(x0), d = new Date(d0.getFullYear(), d0.getMonth(), 1); for (let i = 0; i < 40; i++) { d.setMonth(d.getMonth() + 1); const t = d.getTime(); if (t > x1) break; if (X(t) > ml + 14 && X(t) < W - mr - 12) { c.strokeStyle = '#1a2027'; c.beginPath(); c.moveTo(X(t), mt); c.lineTo(X(t), H - mb); c.stroke(); c.fillText(MES[d.getMonth()], X(t), H - 10); } }
  }
  function teclaR(b) { const nL = listaR().length, n = nL + (zonasR() ? 1 : 0); if (zonasR() && RN.sel === nL && (b === 'A' || b === 'B')) { if (b === 'B') ZP.per = (ZP.per + 1) % (ZP.desde || ZP.hasta ? 6 : 5); else ZP.tipo = (ZP.tipo + 1) % 3; return; } if (b === 'ab') RN.sel = Math.min(n - 1, RN.sel + 1); else if (b === 'arr') RN.sel = Math.max(0, RN.sel - 1); else if (b === 'B') RN.per = (RN.per + 1) % PERR.length; else if (b === 'A') RN.per = (RN.per + PERR.length - 1) % PERR.length; }
  /* el FTP de la app que regía al acabar un mes ('2026-11'): para la pestaña «Evolución», que antes calculaba otro por su cuenta */
  function ftpMes(mes) { let usuario = 'carlos'; try { usuario = localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) {} if (usuario !== 'carlos') return null;
    const o = listaR().filter(x => x.g.t === 'FTP' && x.g.esc && x.g.esc.length)[0]; if (!o) return null; const fin = new Date(+mes.slice(0, 4), +mes.slice(5, 7), 1).getTime(); let v = null; for (const e of o.g.esc) if (e[0] < fin) v = e[1]; return v; }
  function avisaR(f) { let usuario = 'carlos'; try { usuario = localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) {} if (usuario !== 'carlos') return; if (RN.fase !== 'pidiendo' && !frescoDe(RN) && Date.now() - RN.intento > 60000) pedirA(RN, f, false); }
  function despuesR(Z, pintar) { const AC = '#c6f432', L = listaR(); try { if (L[RN.sel]) dibujarR(Z.querySelector('#rnGraf'), L[RN.sel].g, AC); } catch (e) {}
    const repinta = () => { if (window.pFicha && window.pFicha.abierta && window.pFicha.tab === 7) pintar(); };
    Z.querySelectorAll('[data-rend-fila]').forEach(n => n.onclick = () => { RN.sel = +n.dataset.rendFila; pintar(); });
    Z.querySelectorAll('[data-rend-per]').forEach(n => n.onclick = () => { RN.per = +n.dataset.rendPer; pintar(); });
    Z.querySelectorAll('[data-zp-per]').forEach(n => n.onclick = () => { ZP.per = +n.dataset.zpPer; pintar(); });
    Z.querySelectorAll('[data-zp-tipo]').forEach(n => n.onclick = () => { ZP.tipo = +n.dataset.zpTipo; pintar(); });
    Z.querySelectorAll('[data-zp-f]').forEach(n => { n.onkeydown = n.onkeyup = e => e.stopPropagation(); n.onchange = () => { if (!/^20[2-9]\d-\d\d-\d\d$/.test(n.value || '')) return; const z = zonasR(); if (!z) return; const R = rangoZ(z); ZP.desde = R[0]; ZP.hasta = R[1]; ZP[n.dataset.zpF] = n.value; ZP.per = 5; pintar(); }; });
    const b = Z.querySelector('[data-rend-act]'); if (b) b.onclick = () => { pedirA(RN, repinta, true); pintar(); };
    let usuario = 'carlos'; try { usuario = localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) {}
    if (usuario !== 'carlos') return;
    if (RN.fase !== 'pidiendo' && !frescoDe(RN) && Date.now() - RN.intento > 60000) { pedirA(RN, repinta, false); if (!RN.r) setTimeout(repinta, 0); }
  }
  window.ESTADO_APP = { html, despues, pedir, tecla, estado: E, htmlR, despuesR, teclaR, rendimiento: RN, ftpMes, avisaR };
})();
