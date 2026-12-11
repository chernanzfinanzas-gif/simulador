/* ECG de la banda Polar H10 para el simulador nuevo (9-dic, traído del viejo index.html v258–v261).
   Carlos: «la parte del ECG haría que la recogida de datos se pareciese a los colores de los ECG del médico con el naranja y rayas negras»
   y «elige guardarlos donde guarda la vieja los suyos».
   · Graba 3 min a 130 Hz (y el acelerómetro a 200 Hz), como Polar Sensor Logger: mismos ficheros …_ECG.txt / …_ACC.txt.
   · Los sube comprimidos al repositorio privado de la app (salud/ecg/simulador/), con la misma clave que usa el viejo
     (localStorage 'asistente-alimentacion-v1' → config.github). La recogida de la mañana los analiza como siempre.
   · Si no hay clave o falla la subida: «Mandar por correo» o «Guardar en el ordenador», como en el viejo.
   · El monitor en vivo se dibuja como el papel del médico: fondo claro, cuadrícula naranja (fina 0,04 s, gruesa 0,2 s) y trazo negro.
   Usa la banda que conecta APARATOS (APARATOS.pulsoDev). */
(function () {
  const ECG_SEG = 180, ECG_HZ = 130, ACC_HZ = 200, VIVO_S = 5;
  const PMD = { SVC: 'fb005c80-02e7-f387-1cad-8acd2d8df0c8', CP: 'fb005c81-02e7-f387-1cad-8acd2d8df0c8', DATA: 'fb005c82-02e7-f387-1cad-8acd2d8df0c8' };
  const E = { activo: false, ultimo: null, subida: null, t: '', ok: false, modo: '3min', seg: 0 };
  const VIVO = { buf: new Float32Array(ECG_HZ * VIVO_S), n: 0, raf: 0 };
  const log = t => { try { (window.APARATOS && APARATOS.log) ? APARATOS.log('ECG: ' + t) : console.log('ECG: ' + t); } catch (e) {} };
  const pausa = ms => new Promise(r => setTimeout(r, ms));
  const avisar = () => { try { E.alCambiar && E.alCambiar(); } catch (e) {} };
  function estado(t, ok) { E.t = t; E.ok = !!ok; avisar(); }
  function isoLocal(ms) { const d = new Date(ms), p = (n, k) => String(n).padStart(k || 2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + 'T' + p(d.getHours()) + ':' + p(d.getMinutes()) + ':' + p(d.getSeconds()) + '.' + p(d.getMilliseconds(), 3); }
  function respuesta(e) { const v = e.target.value; if (v.byteLength < 4 || v.getUint8(0) !== 0xF0) return;
    const tipo = v.getUint8(2), st = v.getUint8(3), q = tipo === 0 ? 'ECG' : tipo === 2 ? 'acelerómetro' : 'medida ' + tipo;
    if (v.getUint8(1) === 0x02) { if (st === 0) log('banda: ' + q + ' en marcha'); else { log('banda: no arranca el ' + q + ' (código ' + st + ')'); if (tipo === 0) E.fallo = 'la banda no arranca el ECG (código ' + st + ')'; } } }
  function datos(e) { if (!E.activo) return;
    const v = e.target.value, tipo = v.getUint8(0), ts = v.getBigUint64(1, true), ft = v.getUint8(9), llega = Date.now();
    if (ft & 0x80) { if (!E.avisoComprimido) { E.avisoComprimido = true; log('formato comprimido no previsto; se ignora'); } return; }
    if (tipo === 0) { const n = Math.floor((v.byteLength - 10) / 3), x = new Int32Array(n);
      for (let i = 0; i < n; i++) { const o = 10 + 3 * i; let s = v.getUint8(o) | (v.getUint8(o + 1) << 8) | (v.getUint8(o + 2) << 16); if (s & 0x800000) s -= 0x1000000; x[i] = s; }
      E.ecg.push({ ts, llega, x }); E.nEcg += n; for (let i = 0; i < n; i++) { VIVO.buf[VIVO.n % VIVO.buf.length] = x[i]; VIVO.n++; }
    } else if (tipo === 2 && E.conAcc) { const b = ft === 0 ? 1 : ft === 1 ? 2 : ft === 2 ? 3 : 0; if (!b) return;
      const n = Math.floor((v.byteLength - 10) / (3 * b)), a = new Int32Array(3 * n);
      for (let i = 0; i < 3 * n; i++) { const o = 10 + b * i; a[i] = b === 1 ? v.getInt8(o) : b === 2 ? v.getInt16(o, true) : ((v.getUint8(o) | (v.getUint8(o + 1) << 8) | (v.getUint8(o + 2) << 16)) << 8 >> 8); }
      E.acc.push({ ts, llega, a, n }); E.nAcc += n; } }
  async function empezar(modo) { if (E.activo) return; modo = modo || '3min'; E.ultimo = null; E.subida = null;
    try { const dev = window.APARATOS && APARATOS.pulsoDev;
      if (!dev || !dev.gatt.connected) { estado('primero conecta el pulsómetro'); return; }
      let svc; try { svc = await dev.gatt.getPrimaryService(PMD.SVC); }
      catch (e) { estado('pulsa «Reconectar» en el pulsómetro y elige la banda: Chrome pide permiso para el ECG una sola vez'); log('sin permiso para el servicio del ECG (' + e.message + ')'); return; }
      const cp = await svc.getCharacteristic(PMD.CP), dat = await svc.getCharacteristic(PMD.DATA);
      if (!E._oye) { E._oye = true; await cp.startNotifications(); cp.addEventListener('characteristicvaluechanged', respuesta); await dat.startNotifications(); dat.addEventListener('characteristicvaluechanged', datos); }
      else { try { await cp.startNotifications(); await dat.startNotifications(); } catch (e) {} }
      Object.assign(E, { activo: true, modo, cp, dat, dev, ecg: [], acc: [], nEcg: 0, nAcc: 0, conAcc: modo === '3min', fallo: null, avisoComprimido: false,
        t0: Date.now(), id: ((dev.name || '').trim().split(/\s+/).pop() || 'H10').replace(/[^\w]/g, ''), fin: modo === '3min' ? Date.now() + ECG_SEG * 1000 : null });
      if (!dev._ecgOye) { dev._ecgOye = true; dev.addEventListener('gattserverdisconnected', () => { if (E.activo) parar('se desconectó la banda'); }); }
      await cp.writeValueWithResponse(new Uint8Array([0x02, 0x00, 0x00, 0x01, 0x82, 0x00, 0x01, 0x01, 0x0E, 0x00]));   /* ECG 130 Hz, 14 bits */
      if (E.conAcc) { await pausa(400); try { await cp.writeValueWithResponse(new Uint8Array([0x02, 0x02, 0x00, 0x01, 0xC8, 0x00, 0x01, 0x01, 0x10, 0x00, 0x02, 0x01, 0x08, 0x00])); } catch (e) { log('sin acelerómetro (' + e.message + ')'); E.conAcc = false; } }
      VIVO.n = 0; monitor(); log('grabando ' + (modo === '3min' ? '3 minutos' : 'la sesión'));
      E.reloj = setInterval(tic, 1000); tic();
    } catch (e) { E.activo = false; estado('no se pudo empezar: ' + e.message); log(e.message); } }
  const mm = x => Math.floor(x / 60) + ':' + String(x % 60).padStart(2, '0');
  function tic() { if (!E.activo) return;
    const s = Math.round((Date.now() - E.t0) / 1000), sd = Math.floor(E.nEcg / ECG_HZ); E.seg = sd;
    if (E.fallo) { parar(E.fallo); return; }
    if (s >= 8 && E.nEcg === 0) { parar('la banda no manda el ECG (¿está abierta ECG Analysis u otra app con la banda?)'); return; }
    const pct = s > 5 ? Math.round(100 * E.nEcg / (ECG_HZ * s)) : 100;
    estado((E.modo === '3min' ? 'grabando ' + mm(sd) + ' de ' + mm(ECG_SEG) + ' · quieto, sin hablar' : 'grabando el ECG de la sesión ' + mm(s)) + (pct < 90 ? ' · llegan solo el ' + pct + ' % de los datos' : ''), true);
    if (E.fin && (E.nEcg >= ECG_SEG * ECG_HZ || Date.now() >= E.fin + 30000)) parar(); }
  /* el monitor: dibuja los últimos 5 s en cualquier lienzo con data-ecgvivo que haya en pantalla */
  function monitor() { cancelAnimationFrame(VIVO.raf); const paso = () => { for (const cv of document.querySelectorAll('canvas[data-ecgvivo]')) pintar(cv); if (E.activo) VIVO.raf = requestAnimationFrame(paso); }; VIVO.raf = requestAnimationFrame(paso); }
  /* papel del médico: fondo crema, cuadrícula naranja (fina cada 0,04 s y 0,1 mV; gruesa cada 0,2 s y 0,5 mV), trazo negro */
  const PAPEL = '#fff4ea', FINA = '#f7c9a6', GRUESA = '#e8823e', TRAZO = '#111111';
  function pintar(cv) { const g = cv.getContext('2d'), W = cv.width, H = cv.height, L = VIVO.buf.length, n = Math.min(VIVO.n, L), pxs = W / VIVO_S;
    g.fillStyle = PAPEL; g.fillRect(0, 0, W, H); g.lineWidth = 1;
    const vert = () => { for (let k = 0; k <= VIVO_S * 25; k++) { const x = Math.round(k * pxs / 25) + 0.5; g.strokeStyle = k % 5 ? FINA : GRUESA; g.lineWidth = k % 5 ? 1 : 1.6; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } };
    if (n < ECG_HZ) { const paso = pxs / 25; for (let k = 0; k * paso <= H; k++) { const y = Math.round(k * paso) + 0.5; g.strokeStyle = k % 5 ? FINA : GRUESA; g.lineWidth = k % 5 ? 1 : 1.6; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      vert(); g.fillStyle = '#7a3a12'; g.font = '600 16px Inter, sans-serif'; g.fillText('esperando la señal de la banda…', 16, H / 2); return; }
    const y = new Float32Array(n), ini = VIVO.n - n; for (let i = 0; i < n; i++) y[i] = VIVO.buf[(ini + i) % L];
    const w = Math.round(0.6 * ECG_HZ), z = new Float32Array(n); let s = 0;
    for (let i = 0; i < n; i++) { s += y[i]; if (i >= w) s -= y[i - w]; z[i] = y[i] - s / Math.min(i + 1, w); }
    const ord = Array.from(z).sort((a, b) => a - b), lo = ord[Math.floor(n * 0.01)], hi = ord[Math.floor(n * 0.995)];
    const inv = Math.abs(lo) > Math.abs(hi) * 1.3 ? -1 : 1, top = inv > 0 ? hi : -lo, bot = inv > 0 ? lo : -hi;
    const esc = (H * 0.8) / Math.max(200, top - bot), y0 = H * 0.1 + top * esc;
    for (let k = 0; k <= 60; k++) { const v = k * 100 - 3000, yy = Math.round(y0 - v * esc) + 0.5; if (yy < 0 || yy > H) continue; const gr = !(v % 500); g.strokeStyle = gr ? GRUESA : FINA; g.lineWidth = gr ? 1.6 : 1; g.beginPath(); g.moveTo(0, yy); g.lineTo(W, yy); g.stroke(); }
    vert();
    g.strokeStyle = TRAZO; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); const x0 = W - (n / ECG_HZ) * pxs;
    for (let i = 0; i < n; i++) { const X = x0 + i * pxs / ECG_HZ, Y = y0 - inv * z[i] * esc; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
    const hr = window.APARATOS && APARATOS.vivo && APARATOS.vivo.hr, p = hr ? hr + ' ppm' : '';
    g.fillStyle = '#111'; g.font = '700 20px Inter, sans-serif'; g.fillText(p, W - g.measureText(p).width - 14, 26);
    g.fillStyle = '#7a3a12'; g.font = '600 12px Inter, sans-serif'; g.fillText('25 mm/s · cuadro grande 0,2 s', 12, 16); }
  function ficheros() { const t0 = new Date(E.t0), p = n => String(n).padStart(2, '0');
    const sello = t0.getFullYear() + p(t0.getMonth() + 1) + p(t0.getDate()) + '_' + p(t0.getHours()) + p(t0.getMinutes()) + p(t0.getSeconds());
    const base = 'Polar_H10_' + E.id + '_' + sello, out = [], paso = BigInt(Math.round(1e9 / ECG_HZ));
    const fe = ['Phone timestamp;sensor timestamp [ns];timestamp [ms];ecg [uV]']; let ts0 = null;
    for (const f of E.ecg) { const n = f.x.length; for (let i = 0; i < n; i++) { const ts = f.ts - BigInt(n - 1 - i) * paso; if (ts0 === null) ts0 = ts;
      fe.push(isoLocal(f.llega - (n - 1 - i) * 1000 / ECG_HZ) + ';' + ts + ';' + (Number(ts - ts0) / 1e6) + ';' + f.x[i]); } }
    out.push(new File([fe.join('\n') + '\n'], base + '_ECG.txt', { type: 'text/plain' }));
    if (E.acc.length) { const pa = BigInt(Math.round(1e9 / ACC_HZ)), fa = ['Phone timestamp;sensor timestamp [ns];X [mg];Y [mg];Z [mg]'];
      for (const f of E.acc) for (let i = 0; i < f.n; i++) { const ts = f.ts - BigInt(f.n - 1 - i) * pa; fa.push(isoLocal(f.llega - (f.n - 1 - i) * 1000 / ACC_HZ) + ';' + ts + ';' + f.a[3 * i] + ';' + f.a[3 * i + 1] + ';' + f.a[3 * i + 2]); }
      out.push(new File([fa.join('\n') + '\n'], base + '_ACC.txt', { type: 'text/plain' })); }
    return out; }
  /* la misma subida que el viejo: repositorio privado de la app, salud/ecg/simulador/, comprimido */
  function cfg() { try { const e = JSON.parse(localStorage.getItem('asistente-alimentacion-v1') || 'null'); const c = e && e.config && e.config.github; return c && c.usuario && c.repo && c.token && !c.pausada ? c : null; } catch (e) { return null; } }
  function b64(u8) { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }
  async function gz(f) { return new Uint8Array(await new Response(f.stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); }
  async function subir(fs) { const c = cfg(); if (!c) throw new Error('este aparato no tiene la clave de GitHub de la app');
    for (const f of fs) { const r = await fetch('https://api.github.com/repos/' + encodeURIComponent(c.usuario) + '/' + encodeURIComponent(c.repo) + '/contents/salud/ecg/simulador/' + f.name + '.gz', {
        method: 'PUT', cache: 'no-store', headers: { Authorization: 'Bearer ' + c.token, Accept: 'application/vnd.github+json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: 'ecg: grabación del simulador ' + f.name, content: b64(await gz(f)), branch: c.rama || 'main' }) });
      if (!r.ok && r.status !== 422) throw new Error('GitHub ' + r.status); } }
  function guardar(fs) { fs = fs || E.ultimo; if (!fs) return; for (const f of fs) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); } }
  async function mandar(fs) { fs = fs || E.ultimo; if (!fs) return;
    try { if (navigator.canShare && navigator.canShare({ files: fs })) { await navigator.share({ files: fs, title: 'ECG ' + fs[0].name.slice(19, 34) }); return; } } catch (e) { if (e.name === 'AbortError') return; }
    guardar(fs); estado('este navegador no deja compartir: los ficheros se han descargado; mándalos por Gmail como los de Sensor Logger'); }
  async function parar(motivo) { if (!E.activo) return; E.activo = false; clearInterval(E.reloj);
    try { if (E.dev && E.dev.gatt.connected) { await E.cp.writeValueWithResponse(new Uint8Array([0x03, 0x00])); if (E.conAcc) await E.cp.writeValueWithResponse(new Uint8Array([0x03, 0x02])); } } catch (e) {}
    const seg = Math.round(E.nEcg / ECG_HZ);
    if (!E.nEcg) { estado(motivo || 'no llegó nada'); log('sin datos' + (motivo ? ' · ' + motivo : '')); return; }
    const fs = ficheros(); E.ultimo = fs; const corta = E.modo === '3min' && seg < ECG_SEG - 5;
    estado((corta ? 'cortado a los ' + seg + ' s' : 'hecho: ' + mm(seg) + ' de ECG') + (motivo ? ' · ' + motivo : '') + (E.acc.length ? ' · con acelerómetro' : ''), !corta);
    log(seg + ' s, ' + E.nEcg + ' muestras' + (E.nAcc ? ', acelerómetro ' + E.nAcc : '') + (motivo ? ' · ' + motivo : ''));
    if (E.modo === '3min' && seg >= 30) { E.subida = 'subiendo'; avisar();
      subir(fs).then(() => { E.subida = 'ok'; estado('✔ ' + mm(seg) + ' de ECG subidos a tu app: salen en la siguiente recogida', true); log('subido a la app'); })
        .catch(e => { E.subida = 'fallo'; estado('no se pudo subir (' + e.message + '): usa «Mandar por correo» o «Guardar»'); log('no se pudo subir · ' + e.message); }); }
    if (E.modo !== '3min') guardar(fs); }
  Object.assign(E, { empezar, parar, mandar, guardar, pintar, monitor, alternar: () => E.activo ? parar() : empezar('3min'), _prueba: { VIVO, ECG_HZ } });
  window.ECG = E;
})();
