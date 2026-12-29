/* 29-dic-2026 (Carlos: «se puede poner un panel en las carreras con la potencia de los mejores 1, 5, 8, 10, 12, 15 y 20 minutos y qué FTP supone en ese momento. Eso me motivaría para apretar si estoy cerca de mejorar el récord»).
   Ventana «Mejores potencias», con el aspecto de las demás (se arrastra y se recuerda): para cada tiempo, lo que llevas ahora, lo mejor de hoy, el récord y el FTP que saldría.
   FTP: la misma regla que eftp.py — el mejor tramo de cada duración entera de 10 a 20 minutos por su factor (10' 90 % … 20' 95 %) y gana el más alto; antes de 10 minutos, los 5' al 85 %, como orientación.
   Récords: recursos/records-potencia.json (sacado de los .fit) y, desde ahí, los de este navegador («simulador-records-pot»), sólo con la bici de verdad.
   Se elige en el menú (Actividad · Mejores potencias): en carreras, siempre o nunca («simulador-potencias»). */
(function () {
  const $ = id => document.getElementById(id), FILAS = [60, 300, 600, 900, 1200], TODAS = [60, 300, 480, 600, 720, 900, 1200], factor = m => 0.90 + 0.005 * (m - 10);
  const usu = () => { try { return localStorage.getItem('simulador-usuario') || 'carlos'; } catch (e) { return 'carlos'; } }, clave = k => usu() === 'carlos' ? k : k + '-' + usu();
  const ftpPlan = () => { try { return +localStorage.getItem(clave('simulador-ftp')) || 0; } catch (e) { return 0; } };
  let BASE = {}; fetch('recursos/records-potencia.json?v=1').then(r => r.json()).then(j => { BASE = j.r || {}; }).catch(() => {});
  function records() { const R = {}, mete = (n, w) => { if (w && (!R[n] || w > R[n])) R[n] = w; }; const b = BASE[usu()] || {}; for (const n in b) mete(n, b[n][0]);
    try { const L = JSON.parse(localStorage.getItem(clave('simulador-records-pot')) || '{}'); for (const n in L) mete(n, L[n][0]); } catch (e) {} return R; }
  function guarda(H) { try { const k = clave('simulador-records-pot'), L = JSON.parse(localStorage.getItem(k) || '{}'), R = records(), hoy = new Date().toISOString().slice(0, 10); let c = false; for (const n of TODAS) { const w = Math.round(H[n] || 0); if (w && w > (R[n] || 0)) { L[n] = [w, hoy]; c = true; } } if (c) localStorage.setItem(k, JSON.stringify(L)); } catch (e) {} }
  /* estado de la salida: sumas acumuladas y mejor tramo de cada duración, segundo a segundo */
  let S = null; const nueva = reg => ({ reg, i: 0, ac: [0], best: {}, real: 0, ini: records(), dicho: {} });
  const DUR = [...new Set([60, 300, 480, ...Array.from({ length: 11 }, (_, i) => (10 + i) * 60)])];
  function avanza() { const G = window.GRAB; if (!G || !G.on || !G.reg.length) { if (S) { if (S.real > S.ac.length / 2) guarda(S.best); S = null; } return null; }
    if (!S || S.reg !== G.reg || G.reg.length < S.i) { if (S && S.real > S.ac.length / 2) guarda(S.best); S = nueva(G.reg); }
    for (; S.i < G.reg.length; S.i++) { const r = G.reg[S.i]; if (r.pausa) continue; if (r.real) S.real++; S.ac.push(S.ac[S.ac.length - 1] + (r.w || 0)); const t = S.ac.length - 1; for (const n of DUR) if (t >= n) { const w = (S.ac[t] - S.ac[t - n]) / n; if (!(S.best[n] >= w)) S.best[n] = w; } } return S; }
  const ultimos = n => { const t = S.ac.length - 1, k = Math.min(n, t); return k ? (S.ac[t] - S.ac[t - k]) / k : 0; };
  function ftpHoy() { let m = null; for (let q = 10; q <= 20; q++) { const w = S.best[q * 60]; if (w) { const f = w * factor(q); if (!m || f >= m.f) m = { f, q }; } } if (!m && S.best[300]) m = { f: S.best[300] * 0.85, q: 5 }; return m; }
  /* lo que falta para un récord: con lo que ya llevas en las piernas, cuántos segundos más y a cuántos vatios. Sólo si ya vas cerca y lo que falta es asumible */
  function cerca(R) { const t = S.ac.length - 1, v60 = ultimos(60); let m = null; for (const n of FILAS) { const rec = Math.max(R[n] || 0, S.best[n] || 0); if (!rec || n < 300) continue; for (let k = 30; k <= n * 0.4; k += 10) { const h = n - k; if (t < h) continue; const need = ((rec + 0.6) * n - (S.ac[t] - S.ac[t - h])) / k; if (need <= rec * 1.05 && v60 >= need * 0.9) { const nota = need / rec + k / n * 0.1; if (!m || nota < m.nota) m = { n, k, need, nota }; break; } } } return m; }
  const st = document.createElement('style'); st.textContent = `
#hPot{padding:8px 14px 9px}#hPot table{width:100%;border-collapse:collapse;font:600 17px 'Barlow Condensed','Arial Narrow',sans-serif;margin-top:3px;font-variant-numeric:tabular-nums}
#hPot th{font:700 10px Inter,sans-serif;letter-spacing:.06em;color:#9aa6b2;text-align:right;padding:0 0 2px}#hPot td{text-align:right;padding:0;line-height:18px}#hPot th:first-child,#hPot td:first-child{text-align:left;color:#c5ccd3}
#hPot .falta{color:#77828e}#hPot .cerca{color:#ffd33d}#hPot .rec{color:#c6f432;font-weight:800}#hPot .pie{display:flex;justify-content:space-between;align-items:baseline;margin-top:4px;padding-top:4px;border-top:1px solid rgba(255,255,255,.1);font:600 13px Inter,sans-serif;color:#c5ccd3}
#hPot .pie b{font:800 23px/1 'Barlow Condensed','Arial Narrow',sans-serif;color:#e9edf1}#hPot .pie b.rec{color:#c6f432}#hPot .ya{margin-top:5px;border-radius:7px;padding:3px 6px;white-space:nowrap;background:#ffd33d;color:#11160a;font:800 14px Inter,sans-serif;text-align:center}`; document.head.appendChild(st);
  const lz = document.querySelector('#hud3d .lz'); if (!lz) return; const E = document.createElement('div'); E.className = 'v'; E.id = 'hPot'; E.dataset.al = 'r'; E.dataset.x = '1124'; E.style.cssText = 'left:1124px;top:246px;width:296px;display:none'; lz.appendChild(E); dispatchEvent(new Event('resize'));
  const modo = () => { try { return localStorage.getItem('simulador-potencias') || 'carrera'; } catch (e) { return 'carrera'; } };
  const enCarrera = () => { try { return window.MODO_SALIDA && MODO_SALIDA() === 'carrera'; } catch (e) { return false; } };
  const mmss = s => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
  function pinta() { const s = avanza(), m = modo(); if (!s || m === 'no' || (m === 'carrera' && !enCarrera())) { E.style.display = 'none'; return; }
    const R = s.ini, t = s.ac.length - 1; let h = '<div class="et">MEJORES POTENCIAS</div><table><tr><th></th><th>AHORA</th><th>HOY</th><th>RÉCORD</th><th>FTP</th></tr>';
    for (const n of FILAS) { const a = ultimos(n), ok = t >= n, b = s.best[n], rec = R[n], q = n / 60, f = b ? (q >= 10 ? b * factor(q) : q === 5 ? b * 0.85 : null) : null, ca = !ok ? 'falta' : rec && a > rec ? 'rec' : rec && a >= rec * 0.97 ? 'cerca' : '', cb = rec && b > rec ? 'rec' : rec && b >= rec * 0.97 ? 'cerca' : '';
      h += '<tr><td>' + q + ' min</td><td class="' + ca + '">' + (t ? Math.round(a) : '—') + '</td><td class="' + cb + '">' + (b ? Math.round(b) : '—') + '</td><td>' + (rec || '—') + '</td><td class="' + (q === 5 ? 'falta' : '') + '">' + (f ? Math.round(f) : q === 1 ? '' : '—') + '</td></tr>';
      if (b && rec && Math.round(b) > rec && t > n + 5 && !s.dicho[n] && s.real > t / 2) { s.dicho[n] = 1; try { (window.avisoVuelta || window.aviso || (() => {}))('🔥 ¡Récord de ' + q + (q === 1 ? ' minuto: ' : ' minutos: ') + Math.round(b) + ' W!'); } catch (e) {} } }
    const F = ftpHoy(), P = ftpPlan(); h += '</table><div class="pie"><span>FTP de hoy' + (F ? ' · con ' + F.q + '′' : '') + '</span><span><b class="' + (F && P && Math.round(F.f) > P ? 'rec' : '') + '">' + (F ? Math.round(F.f) : '—') + '</b>' + (P ? ' <span style="color:#9aa6b2">/ ' + P + '</span>' : '') + '</span></div>';
    const C = cerca(R); if (C) h += '<div class="ya">🔥 ' + C.n / 60 + '′: ' + mmss(C.k) + ' a ' + Math.ceil(C.need) + ' W → ' + ((S.best[C.n] || 0) > (R[C.n] || 0) ? 'otro récord' : 'récord') + '</div>';
    E.innerHTML = h; E.style.display = 'block'; const c = $('hCam'), v = c && c.style.display !== 'none' && c.offsetHeight, y = v ? 246 : 104; if (E._y !== y) { E._y = y; E.style.top = y + 'px'; } }
  setInterval(() => { try { pinta(); } catch (e) { window.POT_ERROR = String(e).slice(0, 200); } }, 1000);
  addEventListener('pagehide', () => { try { if (S && S.real > S.ac.length / 2) guarda(S.best); } catch (e) {} });
  window.POTENCIAS_SIM = { modo, poner: v => { try { localStorage.setItem('simulador-potencias', v); } catch (e) {} pinta(); }, records, estado: () => S };
})();
