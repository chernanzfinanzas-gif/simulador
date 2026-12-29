/* ficha-vieja-motor.js · 10-dic (Carlos: «faltan todas las pestañas de la ficha» y «ha de coger todas las actividades antiguas del viejo simulador»).
   «Mi ficha» del simulador viejo (v400), copiada TAL CUAL: Resumen · Actividades · Curva · Reserva · Evolución, el muñeco que gira,
   la ficha guardada de cada salida y la carga de .fit de Zwift. Lee las MISMAS claves que el viejo (simulador-historial, simulador-importadas,
   simulador-wprima, simulador-ficha-hist…) y el mismo IndexedDB «simulador-fichas», así que salen todas tus salidas de siempre. */
(function(){
const $ = id => document.getElementById(id);
const log = t => { try { console.log('[ficha] ' + t); } catch(e) {} };
const avisar = t => { const a = document.createElement('div'); a.textContent = t; a.style.cssText = 'position:fixed;left:50%;top:90px;transform:translateX(-50%);background:#1f4fa8;color:#fff;font:600 15px Inter,sans-serif;padding:10px 18px;border-radius:10px;z-index:9000'; document.body.appendChild(a); setTimeout(() => a.remove(), 3500); };
const cargarScript = src => new Promise((ok, mal) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => mal(new Error('no está ' + src)); document.head.appendChild(s); });
const b64aBuffer = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
/* lo que en el viejo venía de la página: usuario, FTP y peso */
const USUARIOS = {
  carlos: { nombre: 'Carlos', ftp: 182, colores: { biciCanyon: 0x2f6b47 }, op: { firma: 'KhB', dorsal: '22', barba: true } },
  susana: { nombre: 'Susana', ftp: 100,
            colores: { maillot: 0xc8a2e8, franja: 0xd4af37, casco: 0xf4f0fa, detalle: 0xd4af37 },
            op: { dorsal: '21', pelo: 0x5a3a24, coleta: true, gafas: ['#fff1a8', '#e8b93a', '#b07ad8', '#3d1f5c'] } }
};
let USUARIO = 'carlos'; try { const u = localStorage.getItem('simulador-usuario'); if (u && USUARIOS[u]) USUARIO = u; } catch(e) {}
const U = USUARIOS[USUARIO], CLAVE = k => USUARIO === 'carlos' ? k : k + '-' + USUARIO;
const FTP = () => { let v = 0; try { v = +localStorage.getItem(CLAVE('simulador-ftp')); } catch(e) {} return Math.max(50, v || U.ftp); };
const pesoCiclista = () => { let v = 0; try { v = +localStorage.getItem(CLAVE('simulador-peso')); } catch(e) {}
  if (USUARIO === 'carlos' && (() => { try { return localStorage.getItem('simulador-peso-amano') !== '1'; } catch(e) { return true; } })()) { const b = window.PESO_APP && PESO_APP.carlos; if (b && b.kg > 30) return +b.kg; }
  return v > 30 ? v : (window.Rodar && Rodar.kg) || 75; };
const FICHAS = { db: null,
  abrir(){ return this.db || (this.db = new Promise((ok, mal) => { const r = indexedDB.open('simulador-fichas', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => ok(r.result); r.onerror = () => mal(r.error); })); },
  async poner(k, v){ const db = await this.abrir(); return new Promise((ok, mal) => { const t = db.transaction('f', 'readwrite'); t.objectStore('f').put(v, k); t.oncomplete = () => ok(); t.onerror = () => mal(t.error); }); },
  async leer(k){ const db = await this.abrir(); return new Promise((ok, mal) => { const t = db.transaction('f', 'readonly'), r = t.objectStore('f').get(k); r.onsuccess = () => ok(r.result || null); r.onerror = () => mal(r.error); }); },
  clave: (u, fecha) => (u || 'carlos') + '|' + fecha };
function idDe(x){ return x && typeof x === 'object' ? (x.id || x.fecha || JSON.stringify(x)) : JSON.stringify(x); }
const DIVISIONES = window.DIVISIONES = [[3.5, 1, 'Pro'], [3.0, 2, 'Continental'], [2.6, 3, 'Élite'], [2.2, 4, 'Máster'], [1.8, 5, 'Amateur'], [0, 6, 'Cicloturista']];
function divisionDe(wkg){ for (const [m, n, t] of DIVISIONES) if (wkg >= m) return { n, t }; return { n: 6, t: 'Cicloturista' }; }
const PERFILES = {
  todoterreno: { ico: '⚖', nom: 'todoterreno', h: 1.76, kg: 70, fw: 1.00, c: [3.3, 2.6, 2.1, 1.65, 1.22], clase: 'rodador' },
  esprinter:   { ico: '⚡', nom: 'esprínter', h: 1.76, kg: 73, fw: 0.95, c: [4.6, 3.4, 2.4, 1.75, 1.15], clase: 'sprinter' },
  esprinterL:  { ico: '⚡', nom: 'esprínter de fondo', h: 1.76, kg: 73, fw: 0.96, c: [4.0, 3.2, 2.6, 1.95, 1.18], clase: 'sprinter' },
  puncheur:    { ico: '💥', nom: 'puncheur', h: 1.78, kg: 68, fw: 0.98, c: [3.4, 2.8, 2.3, 1.95, 1.32], clase: 'escalador' },
  puncheurL:   { ico: '💥', nom: 'puncheur ligero', h: 1.78, kg: 63, fw: 1.00, c: [3.1, 2.6, 2.2, 1.85, 1.35], clase: 'escalador' },
  escalador:   { ico: '⛰', nom: 'escalador', h: 1.78, kg: 64, fw: 1.04, c: [2.8, 2.3, 1.9, 1.55, 1.25], clase: 'escalador' },
  rodador:     { ico: '🚂', nom: 'contrarrelojista', h: 1.80, kg: 75, fw: 1.00, c: [2.8, 2.3, 1.9, 1.50, 1.15], clase: 'rodador' } };
const DUR_CURVA = [5, 15, 30, 60, 240, 3600];
// lo que aguanta un esfuerzo de t segundos (interpolado en logaritmo del tiempo); de 1 h en adelante, su FTP
function curvaPot(b, t){ const c = [...PERFILES[b.tipoP].c, 1.0], F = b.ftp * b.forma * (b.fStam || 1); if (b.punta) for (let k = 0; k < 3; k++) c[k] *= 1 + b.punta; t = Math.max(5, t); if (t >= 3600) return F;
  let i = 0; while (DUR_CURVA[i + 1] < t) i++; const u = Math.log(t / DUR_CURVA[i]) / Math.log(DUR_CURVA[i + 1] / DUR_CURVA[i]); return F * (c[i] + (c[i + 1] - c[i]) * u); }
// Reserva W′ balance (Skiba): por encima de la FTP se gasta; por debajo se recupera, más rápido cuanto más suave se va
function pasoReserva(o, w, F, dt){ if (w > F) o.wp -= (w - F) * dt; else { const tau = 546 * Math.exp(-0.01 * (F - w)) + 316; o.wp = o.wpMax - (o.wpMax - o.wp) * Math.exp(-dt / tau); }
  if (o.wp <= 0) { if (!o.vacia) o.reviento = true; o.vacia = true; } else if (o.wp >= 0.15 * o.wpMax) o.vacia = false; }
const estadoRes = o => o.vacia ? '💥' : o.wp > 0.6 * o.wpMax ? '🟢' : o.wp > 0.25 * o.wpMax ? '🟡' : '🔴';
const colorRes = o => o.vacia ? '#8b949e' : o.wp > 0.6 * o.wpMax ? '#3fb950' : o.wp > 0.25 * o.wpMax ? '#d29922' : '#f85149';
// Tu reserva: W′ teórico (80 × FTP de partida; Carlos ≈ 14 kJ por sus esfuerzos de 5 y 20 min en Strava) que aprende si lo superas
const miRes = { wp: 0, wpMax: 0, vacia: false };
function wPrimaYo(){ const v = +localStorage.getItem(CLAVE('simulador-wprima')); return v > 3000 ? v : Math.round(80 * FTP()); }
const DUR_FICHA = [5, 15, 30, 60, 300, 1200, 3600], NOM_DUR = ['5 s', '15 s', '30 s', '1 min', '5 min', '20 min', '60 min'];
// a partir de cuánto (× FTP) una marca parece un esfuerzo de verdad y no un trozo de rodaje suave
const UMBRAL_MAX = [2.2, 1.9, 1.6, 1.35, 1.05, 0.95, 0.85];
function mejoresDe(W){ return DUR_FICHA.map(n => { if (W.length < n) return null; let a = 0; for (let i = 0; i < n; i++) a += W[i]; let m = a;
  for (let i = n; i < W.length; i++) { a += W[i] - W[i - n]; if (a > m) m = a; } return Math.round(m / n); }); }
function npDe(W){ if (W.length < 30) return null; let acc = 0, s = 0, n = 0; for (let i = 0; i < W.length; i++) { acc += W[i]; if (i >= 30) acc -= W[i - 30]; if (i >= 29) { s += Math.pow(acc / 30, 4); n++; } } return Math.pow(s / n, 0.25); }
const leerImportadas = () => { try { return JSON.parse(localStorage.getItem(CLAVE('simulador-importadas')) || '[]'); } catch(e) { return []; } };
const leerLogReserva = () => { try { return JSON.parse(localStorage.getItem(CLAVE('simulador-wprima-log')) || '[]'); } catch(e) { return []; } };
function apuntarReserva(de, a, motivo){ const L = leerLogReserva(); L.push({ fecha: new Date().toISOString(), de, a, motivo }); while (L.length > 100) L.shift(); try { localStorage.setItem(CLAVE('simulador-wprima-log'), JSON.stringify(L)); } catch(e) {} }
// todas las actividades: las de la app (historial) y las importadas de Zwift, de la más antigua a la más nueva
function actividadesFicha(){ const A = leerHistorial().filter(h => h.seg >= 300).map(h => Object.assign({ origen: 'app' }, h)).concat(leerImportadas());
  return A.sort((a, b) => a.fecha < b.fecha ? -1 : 1); }

// --- lector mínimo de .fit (registros de potencia, pulso, cadencia, distancia; resumen de la sesión) ---
function leerFit(buf){
  const dv = new DataView(buf), u8 = new Uint8Array(buf), hs = u8[0], fin = Math.min(buf.byteLength, hs + dv.getUint32(4, true));
  if (String.fromCharCode(u8[8], u8[9], u8[10], u8[11]) !== '.FIT') throw new Error('no es un .fit');
  const defs = {}, R = [], S = {}; let p = hs, ultTs = 0;
  const campo = (le, size, base) => { let v; if (size === 1) { v = u8[p]; if (v === 0xFF) v = null; } else if (size === 2) { v = dv.getUint16(p, le); if (v === 0xFFFF) v = null; }
    else if (size === 4) { v = (base === 0x85) ? dv.getInt32(p, le) : dv.getUint32(p, le); if (v === 0xFFFFFFFF || v === 0x7FFFFFFF) v = null; } else v = null; p += size; return v; };
  const leer = d => { const v = {}; for (const [n, size, base] of d.f) v[n] = campo(d.le, size, base); p += d.dev; return v; };
  const usar = (d, v) => { if (d.gm === 20 && v[253] != null) R.push({ t: v[253], w: v[7], hr: v[3], c: v[4], d: v[5] != null ? v[5] / 100 : null });
    else if (d.gm === 18) Object.assign(S, { asc: v[22], dist: v[9] != null ? v[9] / 100 : null, t0: v[2] }); };
  while (p < fin) { const h = u8[p++];
    if (h & 0x80) { const d = defs[(h >> 5) & 3]; if (!d) break; const off = h & 0x1F; let ts = (ultTs & ~0x1F) + off; if (off < (ultTs & 0x1F)) ts += 0x20; ultTs = ts; const v = leer(d); v[253] = ts; usar(d, v); continue; }
    const lt = h & 0x0F;
    if (h & 0x40) { p++; const le = u8[p++] === 0, gm = dv.getUint16(p, le); p += 2; const n = u8[p++], f = []; for (let i = 0; i < n; i++, p += 3) f.push([u8[p], u8[p + 1], u8[p + 2]]);
      let dev = 0; if (h & 0x20) { const nd = u8[p++]; for (let i = 0; i < nd; i++, p += 3) dev += u8[p + 1]; } defs[lt] = { gm, le, f, dev }; }
    else { const d = defs[lt]; if (!d) break; const v = leer(d); if (v[253] != null) ultTs = v[253]; usar(d, v); } }
  return { R, S };
}
function actividadDeFit(nombre, buf){
  const { R, S } = leerFit(buf); if (R.length < 300) return null;
  const t0 = R[0].t, tn = R[R.length - 1].t, W = new Array(tn - t0 + 1).fill(0);
  for (const r of R) if (r.w != null && r.w < 2500) W[r.t - t0] = r.w;
  const seg = R.length, ftp = FTP(), np = npDe(W) || 0, IF = np / ftp, wMed = R.reduce((s, r) => s + (r.w || 0), 0) / seg;
  const P = R.map(r => r.hr).filter(x => x > 40), fc = P.length ? P.reduce((a, b) => a + b, 0) / P.length : null, C = R.map(r => r.c).filter(x => x > 0);
  const dM = S.dist != null ? S.dist : (R[R.length - 1].d || 0);   // metros, como el historial de la app
  return { id: 'zw' + t0, origen: 'zwift', fecha: new Date((t0 + 631065600) * 1000).toISOString(), nombre: 'Zwift · ' + nombre.replace(/\.fit$/i, ''), seg, dist: dM,
    desn: S.asc, wMed: Math.round(wMed), np: Math.round(np), IF: +IF.toFixed(2), tss: Math.round(seg * np * IF / (ftp * 3600) * 100), kj: Math.round(wMed * seg / 1000),
    fcMed: fc ? Math.round(fc) : null, fcMax: P.length ? Math.max(...P) : null, cad: C.length ? Math.round(C.reduce((a, b) => a + b, 0) / C.length) : null,
    efic: fc ? +(wMed / fc).toFixed(2) : null, ftp, b: mejoresDe(W), completa: true };
}
async function importarFits(files){
  const I = leerImportadas(), ya = new Set(I.map(x => x.id)); let nuevas = 0, repes = 0, malas = 0;
  for (const f of files) { try { const a = actividadDeFit(f.name, await f.arrayBuffer()); if (!a) { malas++; continue; } if (ya.has(a.id)) { repes++; continue; } I.push(a); ya.add(a.id); nuevas++; } catch(e) { malas++; } }
  I.sort((a, b) => a.fecha < b.fecha ? -1 : 1); try { localStorage.setItem(CLAVE('simulador-importadas'), JSON.stringify(I)); } catch(e) { avisar('No se han podido guardar: ' + e.message); }
  avisar(nuevas + ' salidas nuevas' + (repes ? ', ' + repes + ' ya estaban' : '') + (malas ? ', ' + malas + ' sin datos o muy cortas' : '') + '.'); pintarFicha();
}

// --- qué corredor eres: tu curva (÷ FTP) frente a los 7 perfiles de los bots ---
function tipoCorredor(b, ftp){
  const idx = [0, 1, 2, 3, 4], durs = [5, 15, 30, 60, 300], tuyo = idx.map(i => b[i] / ftp); let mejor = null;
  for (const k of Object.keys(PERFILES)) { const pf = PERFILES[k], val = durs.map(t => curvaPot({ tipoP: k, ftp: 1, forma: 1 }, t));
    const dif = val.map((v, i) => Math.log(tuyo[i] / v)), d = dif.reduce((s, x) => s + x * x, 0); if (!mejor || d < mejor.d) mejor = { k, pf, d, dif }; }
  const imax = mejor.dif.reduce((m, x, i, a) => Math.abs(x) > Math.abs(a[m]) ? i : m, 0); return Object.assign(mejor, { imax });
}

// ---- v219 (Carlos: «en la ficha deberíamos poder llevar un histórico de cambios: el tipo de corredor, la reserva, el FTP y las curvas cada cierto tiempo») ----
// Mes a mes, rehecho hacia atrás con tus salidas (mejores marcas del mes) y, desde ahora, con una foto mensual de lo fijado (FTP y reserva aprendida).
const leerFotosFicha = () => { try { return JSON.parse(localStorage.getItem(CLAVE('simulador-ficha-hist')) || '{}'); } catch(e) { return {}; } };
function fotoFicha(){ try { const F = leerFotosFicha(), mes = new Date().toISOString().slice(0, 7); F[mes] = { ftp: FTP(), wp: wPrimaYo(), kg: pesoCiclista(), fecha: new Date().toISOString() }; localStorage.setItem(CLAVE('simulador-ficha-hist'), JSON.stringify(F)); } catch(e) {} }
function historialFicha(){ const A = actividadesFicha(), F = leerFotosFicha(), L = leerLogReserva(), M = {};
  for (const a of A) { const m = String(a.fecha).slice(0, 7); const x = M[m] || (M[m] = { mes: m, n: 0, seg: 0, b: DUR_FICHA.map(() => null) }); x.n++; x.seg += a.seg || 0; if (a.b) a.b.forEach((w, i) => { if (w && (!x.b[i] || w > x.b[i])) x.b[i] = w; }); }
  for (const m of Object.keys(F)) if (!M[m]) M[m] = { mes: m, n: 0, seg: 0, b: DUR_FICHA.map(() => null) };
  const filas = Object.values(M).sort((a, b) => a.mes < b.mes ? -1 : 1);
  for (const x of filas) { const b = x.b, fin = new Date(+x.mes.slice(0, 4), +x.mes.slice(5, 7), 1).toISOString();
    x.eftp = Math.max(b[5] ? Math.round(b[5] * 0.95) : 0, b[6] || 0) || null;   // FTP estimado: 95 % de tus 20 min o tus 60 min
    if (b[4] && b[5] && b[4] > b[5]) { const cp = (b[5] * 1200 - b[4] * 300) / 900; x.ewp = cp > 0 ? Math.round((b[4] - cp) * 300) : null; }   // reserva estimada (modelo CP con 5 y 20 min)
    const fo = F[x.mes]; x.ftp = fo ? fo.ftp : null; const ant = L.filter(e => e.fecha < fin); x.wp = fo ? fo.wp : ant.length ? ant[ant.length - 1].a : null;
    const ref = x.ftp || x.eftp || FTP(), fiab = [0, 1, 2, 3, 4].filter(i => b[i] && b[i] >= UMBRAL_MAX[i] * ref).length;
    x.tipo = b.slice(0, 5).every(v => v) && fiab >= 3 ? tipoCorredor(b, ref).pf.nom : null; x.fiab = fiab;
    /* 26-dic P129 (Carlos: «el FTP no está actualizado en la gráfica, ¿no?»): el FTP del mes es el de la app, el que regía al acabar el mes; el tipo de corredor se sigue sacando como antes */
    const fa = window.ESTADO_APP && window.ESTADO_APP.ftpMes ? window.ESTADO_APP.ftpMes(x.mes) : null; if (fa) { x.ftp = fa; x.deApp = true; } }
  let prev = null; for (const x of filas) { if (x.tipo && prev && x.tipo !== prev) x.cambio = prev; if (x.tipo) prev = x.tipo; }
  return filas; }
/* VO2 DE CARRERA  ·  16-dic-2026. Carlos: «me da igual que sea preciso o no, que lo llamemos VO2max o de otra forma, pero que use la carrera y los cinco minutos
   mejores de la carrera… con la potencia y el peso de la carrera», «contando sólo las carreras», «puede haber más de una carrera a la semana» y «este gráfico lo metes
   en el simulador y en la app en Cómo voy». La misma cuenta que en la app: 10,8 × (mejores 5 min ÷ peso) + 7. Aquí una CARRERA es una salida que no es una sesión KHB
   ni un .zwo ni de Zwift y cuyos mejores 5 minutos pasan del 105 % del FTP (un rodar libre suave no llega). El peso es el que tenía el simulador ese día (a.kg);
   en las salidas antiguas que no lo guardaron, el de hoy, y se dice. Dos carreras el mismo día: al gráfico va la mejor; en la lista están todas. */
function vo2CarreraDatos(A, ftp, kgHoy){ const C = [];
  for (const a of (A || [])) { const w = a && a.b && a.b[4]; if (!w || !a.fecha) continue; if (a.origen === 'zwift' || a.sesion || /^zwo\|/.test(a.clave || '')) continue; if (w < 1.05 * ftp) continue;
    const kg = +a.kg > 30 ? +a.kg : (+kgHoy > 30 ? +kgHoy : null); if (!kg) continue; const d = new Date(a.fecha); if (isNaN(d)) continue;
    C.push({ t: d.getTime(), dia: d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(), fecha: a.fecha, nombre: String(a.nombre || 'Carrera').replace(/^Simulador\s*·\s*/, ''), w, kg, kgHoy: !(+a.kg > 30), wkg: w / kg, v: 10.8 * w / kg + 7 }); }
  C.sort((p, q) => p.t - q.t); const M = {}; for (const c of C) if (!M[c.dia] || c.v > M[c.dia].v) M[c.dia] = c; for (const c of C) c.fuera = M[c.dia] !== c; return C; }
function vo2CarreraHtml(A, ftp, kgHoy, color){ const C = vo2CarreraDatos(A, ftp, kgHoy), G = C.filter(c => !c.fuera), AC_ = color || '#c6f432', MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const e = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]), n1 = v => (Math.round(v * 10) / 10).toFixed(1).replace('.', ','), n2 = v => v.toFixed(2).replace('.', ','), fc = t => { const d = new Date(t); return d.getDate() + ' ' + MES[d.getMonth()]; };
  let h = '<div class="caja" style="left:40px;top:108px;width:1360px;height:726px"><span class="bc" style="font-weight:800;font-size:34px">VO2 DE CARRERA</span><span style="font-size:15px;color:#9aa6b2;margin-left:14px">tus mejores 5 minutos de cada carrera y tu peso de ese día, en un solo número · sube con más vatios o con menos peso</span>';
  if (!G.length) return h + '<div style="color:#9aa6b2;font-size:17px;margin-top:40px">Todavía no hay ninguna carrera: aparece la primera vez que tus mejores 5 minutos de una salida pasen del 105 % de tu FTP (' + Math.round(1.05 * ftp) + ' W).</div></div>';
  const W = 1320, H = 300, L = 60, R = 70, T = 34, B = 40, vs = G.map(c => c.v), lo = Math.floor(Math.min(...vs) - 1.5), hi = Math.ceil(Math.max(...vs) + 1.5), t0 = G[0].t, t1 = Math.max(G[G.length - 1].t, t0 + 14 * 864e5);
  const X = t => L + (t - t0) / (t1 - t0) * (W - L - R), Y = v => T + (hi - v) / (hi - lo) * (H - T - B); let s = '';
  for (let v = lo; v <= hi; v += Math.max(1, Math.round((hi - lo) / 4))) s += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(v).toFixed(1) + '" y2="' + Y(v).toFixed(1) + '" stroke="#262e38" stroke-width="1"/><text x="' + (L - 10) + '" y="' + (Y(v) + 5).toFixed(1) + '" text-anchor="end" fill="#8b96a1" font-size="15">' + v + '</text>';
  if (G.length > 1) s += '<polyline fill="none" stroke="' + AC_ + '" stroke-width="3.5" stroke-linejoin="round" points="' + G.map(c => X(c.t).toFixed(1) + ',' + Y(c.v).toFixed(1)).join(' ') + '"/>';
  G.forEach((c, i) => { const x = X(c.t), y = Y(c.v), ult = i === G.length - 1; s += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="7" fill="' + AC_ + '" stroke="#12161b" stroke-width="3"/>'
    + '<text x="' + x.toFixed(1) + '" y="' + (y - 14).toFixed(1) + '" text-anchor="middle" fill="#e9edf1" font-size="' + (ult ? 22 : 16) + '" font-weight="' + (ult ? 800 : 600) + '">' + n1(c.v) + '</text>'
    + '<text x="' + x.toFixed(1) + '" y="' + (H - 12) + '" text-anchor="middle" fill="#9aa6b2" font-size="14">' + fc(c.t) + '</text>'; });
  h += '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:300px;display:block;margin:12px 0 10px">' + s + '</svg>';
  const V = C.slice(-7).reverse(), pri = G[0], ult = G[G.length - 1];
  h += '<div style="display:grid;grid-template-columns:90px 1fr 110px 150px 90px 130px;gap:6px 14px;font-size:16px;align-items:center">'
    + ['DÍA', 'CARRERA', '5 MIN', 'PESO', 'W/KG', 'VO2 DE CARRERA'].map((c, i) => '<span class="et"' + (i >= 2 ? ' style="text-align:right"' : '') + '>' + c + '</span>').join('')
    + V.map(c => '<b>' + fc(c.t) + '</b><span style="color:#c5ccd3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + e(c.nombre) + (c.fuera ? ' <span style="color:#8b96a1;font-size:13px">· otra del mismo día, no va al gráfico</span>' : '') + '</span>'
      + '<span style="text-align:right">' + Math.round(c.w) + ' W</span><span style="text-align:right">' + n1(c.kg) + ' kg' + (c.kgHoy ? ' <span style="color:#8b96a1;font-size:13px">(hoy)</span>' : '') + '</span>'
      + '<span style="text-align:right">' + n2(c.wkg) + '</span><b style="text-align:right;color:' + (c.fuera ? '#8b96a1' : AC_) + '">' + n1(c.v) + '</b>').join('') + '</div>'
    + '<div style="font-size:14px;color:#9aa6b2;margin-top:14px">' + (G.length > 1 ? 'Del ' + fc(pri.t) + ' al ' + fc(ult.t) + ': de <b style="color:#e9edf1">' + n1(pri.v) + '</b> a <b style="color:#e9edf1">' + n1(ult.v) + '</b> (' + Math.round(pri.w) + ' → ' + Math.round(ult.w) + ' W, ' + n1(pri.kg) + ' → ' + n1(ult.kg) + ' kg). ' : 'Con una sola carrera todavía no hay tendencia. ')
    + 'No es un VO2máx de laboratorio: es siempre la misma cuenta (10,8 × W/kg + 7), para seguirla carrera a carrera.</div></div>';
  return h; }
function evolucionHtml(iEvo){ const H = historialFicha(), f1 = v => v == null ? '—' : (Math.round(v / 100) / 10).toString().replace('.', ','), mesN = m => ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'][+m.slice(5, 7) - 1] + ' ' + m.slice(2, 4);
  const filas = H.slice().reverse(), ver = 9, ini = Math.max(0, Math.min(iEvo || 0, filas.length - ver)), V = filas.slice(ini, ini + ver), w = v => v ? v + '' : '—';
  const anos = {}; H.forEach(x => { const y = x.mes.slice(0, 4), a = anos[y] || (anos[y] = { y, n: 0, seg: 0, b: DUR_FICHA.map(() => null), tipos: {} }); a.n += x.n; a.seg += x.seg; x.b.forEach((v, i) => { if (v && (!a.b[i] || v > a.b[i])) a.b[i] = v; }); if (x.tipo) a.tipos[x.tipo] = (a.tipos[x.tipo] || 0) + 1; });
  let h = '<div class="caja" style="left:40px;top:108px;width:1360px;height:726px"><span class="bc" style="font-weight:800;font-size:34px">EVOLUCIÓN</span><span style="font-size:15px;color:#9aa6b2;margin-left:14px">mes a mes, con tus salidas · FTP <b style="color:#e9edf1">' + (H.some(x => x.deApp) ? 'de la app, el que regía al acabar el mes' : 'fijado') + '</b> / <span style="color:#58a6ff">estimado</span> (95 % de tus 20 min)</span>'
    + '<canvas id="fiEvo" style="width:100%;height:150px;display:block;margin:12px 0 10px"></canvas>'
    + '<div style="display:grid;grid-template-columns:90px 110px 150px 130px 1fr 70px 70px 70px 70px;gap:4px 10px;font-size:15px;align-items:center">'
    + ['MES', 'SALIDAS', 'FTP', 'RESERVA', 'TIPO', '5 s', '1 min', '5 min', '20 min'].map((c, i) => '<span class="et"' + (i >= 5 ? ' style="text-align:right"' : '') + '>' + c + '</span>').join('')
    + V.map(x => '<b>' + mesN(x.mes) + '</b><span style="color:#c5ccd3">' + x.n + ' · ' + Math.round(x.seg / 3600) + ' h</span><span><b>' + (x.ftp ? x.ftp + ' W' : '') + '</b>' + (x.eftp ? ' <span style="color:' + (x.tipo ? '#58a6ff' : '#6e7781') + '" title="' + (x.tipo ? 'estimado de tus 20 min' : 'ese mes no hubo esfuerzos a tope: no indica tu forma') + '">' + (x.ftp ? '(' + x.eftp + (x.tipo ? '' : '?') + ')' : x.eftp + ' W' + (x.tipo ? '' : ' ?')) + '</span>' : x.ftp ? '' : '—') + '</span>'
      + '<span>' + (x.wp ? '<b>' + f1(x.wp) + '</b> kJ' : x.ewp ? '<span style="color:#58a6ff">' + f1(x.ewp) + ' kJ</span>' : '—') + '</span>'
      + '<span>' + (x.tipo ? '<b>' + x.tipo + '</b>' + (x.cambio ? ' <span style="color:#f0883e;font-size:13px">← antes ' + x.cambio + '</span>' : '') : '<span style="color:#8b96a1;font-size:13px">sin esfuerzos a tope (' + x.fiab + ' de 5)</span>') + '</span>'
      + [0, 3, 4, 5].map(i => '<span style="text-align:right">' + w(x.b[i]) + '</span>').join('')).join('') + '</div>'
    + (filas.length > ver ? '<div style="font-size:13px;color:#8b96a1;margin-top:6px">↑ ↓ para ver más meses · ' + (ini + 1) + '–' + Math.min(filas.length, ini + ver) + ' de ' + filas.length + '</div>' : '')
    + '<div class="et" style="margin:14px 0 6px">POR TEMPORADAS</div><div style="display:flex;gap:12px;flex-wrap:wrap">' + Object.values(anos).reverse().map(a => { const tp = Object.entries(a.tipos).sort((p, q) => q[1] - p[1])[0];
      return '<div class="tl" style="min-width:250px;display:block"><span style="font-size:18px;font-weight:700">' + a.y + '</span> · ' + a.n + ' salidas · ' + Math.round(a.seg / 3600) + ' h<br><span style="color:#c5ccd3;font-size:14px">mejores: 5 s ' + w(a.b[0]) + ' · 1 min ' + w(a.b[3]) + ' · 5 min ' + w(a.b[4]) + ' · 20 min ' + w(a.b[5]) + (tp ? '<br>casi siempre <span style="font-weight:700;color:#e9edf1">' + tp[0] + '</span>' : '') + '</span></div>'; }).join('') + '</div></div>';
  return h; }
function dibujarEvo(cv){ const H = historialFicha().filter(x => x.ftp || x.eftp || x.wp || x.ewp); if (!cv || H.length < 1) return; const W = cv.width = cv.clientWidth * 2, Hh = cv.height = cv.clientHeight * 2, g = cv.getContext('2d'), n = Math.max(2, H.length);
  const X = i => 40 + i / (n - 1) * (W - 80), serie = (vals, lo, hi, col, ancho, punt) => { g.strokeStyle = col; g.lineWidth = ancho; g.setLineDash(punt ? [10, 8] : []); g.beginPath(); let ok = false; vals.forEach((v, i) => { if (v == null) { ok = false; return; } const y = Hh - 24 - (v - lo) / Math.max(1, hi - lo) * (Hh - 50); ok ? g.lineTo(X(i), y) : g.moveTo(X(i), y); ok = true; g.fillStyle = col; g.fillRect(X(i) - 4, y - 4, 8, 8); }); g.stroke(); g.setLineDash([]); };
  const F = H.map(x => x.ftp || (x.tipo ? x.eftp : null)), E = H.map(x => x.tipo ? x.eftp : null), P = H.map(x => x.wp || x.ewp), fl = Math.min(...F.concat(E).filter(Boolean)) * 0.9, fh = Math.max(...F.concat(E).filter(Boolean)) * 1.05, pl = Math.min(...P.filter(Boolean)) * 0.8, ph = Math.max(...P.filter(Boolean)) * 1.1;
  if (P.some(Boolean)) serie(P, pl, ph, '#3ddc6b', 4); serie(E, fl, fh, '#58a6ff', 3, true); serie(F, fl, fh, '#e9edf1', 5);   /* P129: el FTP encima, que la reserva tapaba su último punto */
  g.font = 'bold 22px Inter, sans-serif'; g.fillStyle = '#e9edf1'; g.fillText('FTP', 46, 28); g.fillStyle = '#58a6ff'; g.fillText('FTP estimado', 110, 28); g.fillStyle = '#3ddc6b'; g.fillText('reserva', 290, 28);
  g.fillStyle = '#8b96a1'; g.font = '20px Inter, sans-serif'; H.forEach((x, i) => { if (H.length <= 14 || i % 2 === 0) g.fillText(x.mes.slice(5, 7) + '/' + x.mes.slice(2, 4), X(i) - 26, Hh - 2); }); }
const fichaUI = { pest: 'resumen' };
const visor = { u: null, r: null, esc: null, cam: null, mod: null, mez: null, rotY: 0.6, arr: null, t: 0, tPrev: 0 };
// v217 (Carlos: «el muñeco 3D que gira se veía peor, luego dejó de aparecer»): si el navegador le quita el contexto 3D (memoria de vídeo con el mundo 3D u OBS),
// se rehace solo con un lienzo nuevo y se vuelve a cargar
function reiniciarVisor(){ try { if (visor.r) visor.r.dispose(); } catch(e) {} const old = $('fiLienzo'); if (old) { const n = old.cloneNode(false); old.replaceWith(n); }
  Object.assign(visor, { r: null, u: null, mod: null, mez: null, esc: null, cam: null, perdido: false, gen: (visor.gen || 0) + 1 }); log('Ficha: el muñeco 3D perdió su contexto; se rehace'); }
// v234 (Carlos: «el muñeco de la ficha deja de salir en algún momento y ya no vuelve, igual hay que cargarlo cada vez que entre a la página»):
// al salir de la ficha se suelta su contexto 3D (el navegador tiene pocos y el mundo 3D los necesita) y al entrar se monta de cero
// el lienzo del muñeco vive en #fiVisor; la ficha nueva lo toma prestado y, al redibujarse entera, lo borraba para siempre: aquí se pone a salvo o se crea de nuevo
function guardarLienzoVisor(){ const L = $('fiLienzo'), V = $('fiVisor'); if (L && V && L.parentElement !== V) { L.style.cssText = ''; V.insertBefore(L, V.firstChild); } }
function soltarVisor(){ const r = visor.r; Object.assign(visor, { gen: (visor.gen || 0) + 1, r: null, u: null, mod: null, mez: null, esc: null, cam: null, perdido: false });
  if (r) { try { r.dispose(); r.forceContextLoss(); } catch(e) {} } const old = $('fiLienzo'); if (old) old.remove(); const n = document.createElement('canvas'); n.id = 'fiLienzo'; n.width = 300; n.height = 360; const V = $('fiVisor'); if (V) V.insertBefore(n, V.firstChild); }
async function montarVisor(){ const V = $('fiVisor');
  if (visor.r && (visor.perdido || visor.r.getContext().isContextLost())) reiniciarVisor();
  if (!window.THREE || typeof GLTFLoaderSim === 'undefined') { V.hidden = true; return; }
  V.hidden = fichaUI.pest !== 'resumen';
  try { if (!(window.RECURSOS_SIM && RECURSOS_SIM.munecosPie)) { $('fiCredito').textContent = 'Cargando tu muñeco…'; await cargarScript('recursos/munecos-pie.js'); } }
  catch(e) { $('fiCredito').textContent = 'No se ha podido cargar el muñeco.'; return; }
  const R = RECURSOS_SIM.munecosPie, d = R[USUARIO] || R.carlos; if (!d) return;
  if (!visor.r) { if (!$('fiLienzo')) { soltarVisor(); }
    visor.r = new THREE.WebGLRenderer({ canvas: $('fiLienzo'), antialias: true, alpha: true }); visor.r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); visor.r.setSize(300, 360, false);
    visor.esc = new THREE.Scene(); visor.cam = new THREE.PerspectiveCamera(30, 300 / 360, 0.1, 50); visor.cam.position.set(0, 0.95, 4.4); visor.cam.lookAt(0, 0.85, 0);
    visor.esc.add(new THREE.HemisphereLight(0xffffff, 0x445566, 1.8)); const sol = new THREE.DirectionalLight(0xffffff, 1.6); sol.position.set(2, 4, 3); visor.esc.add(sol); const contra = new THREE.DirectionalLight(0xbfd4ff, 0.8); contra.position.set(-3, 2, -3); visor.esc.add(contra);
    const L = $('fiLienzo'), gen = visor.gen || 0;
    L.addEventListener('webglcontextlost', e => { e.preventDefault(); if ((visor.gen || 0) !== gen) return; visor.perdido = true; setTimeout(() => { if (visor.perdido && window.montarVisor) montarVisor().then(() => { if (window.fiNueva && fiNueva.abierta) { const FF = $('fiFoto'), L2 = $('fiLienzo'); if (FF && L2 && L2.parentNode !== FF) { L2.style.cssText = 'width:236px;height:283px;cursor:grab;display:block;margin-top:auto'; FF.insertBefore(L2, $('fiFotoT')); } } }).catch(() => {}); }, 300); });
    L.addEventListener('pointerdown', e => { visor.arr = { x: e.clientX, r: visor.rotY }; L.setPointerCapture(e.pointerId); L.style.cursor = 'grabbing'; });
    L.addEventListener('pointermove', e => { if (visor.arr) visor.rotY = visor.arr.r + (e.clientX - visor.arr.x) * 0.012; });
    L.addEventListener('pointerup', () => { visor.arr = null; L.style.cursor = 'grab'; visor.tSuelto = performance.now(); });
    const bucle = now => { if ((visor.gen || 0) !== gen) return; requestAnimationFrame(bucle); const enNueva = !!(window.fiNueva && fiNueva.abierta && document.getElementById('fiFoto')); if ((!enNueva && ($('pantallaFicha').hidden || $('fiVisor').hidden)) || !visor.mod) return;
      const dt = Math.min(0.05, (now - (visor.tPrev || now)) / 1000); visor.tPrev = now;
      if (!visor.arr && now - (visor.tSuelto || 0) > 2500) visor.rotY += dt * 0.35;   // gira solo si no lo tocas
      visor.mod.rotation.y = visor.rotY; if (visor.mez) visor.mez.update(dt); visor.r.render(visor.esc, visor.cam); };
    requestAnimationFrame(bucle); }
  if (visor.u === USUARIO) return; visor.u = USUARIO;
  if (visor.mod) { visor.esc.remove(visor.mod); visor.mod = null; }
  const gl = await new Promise((ok, mal) => new GLTFLoaderSim().parse(b64aBuffer(d.glb), '', ok, mal));
  const m = gl.scene, g = new THREE.Group(); g.add(m);
  m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; } });
  visor.mez = new THREE.AnimationMixer(m); if (gl.animations[0]) visor.mez.clipAction(gl.animations[0]).play(); visor.mez.update(0.01); m.updateMatrixWorld(true);
  const caja = new THREE.Box3().setFromObject(m), tam = caja.getSize(new THREE.Vector3()), cen = caja.getCenter(new THREE.Vector3());
  const k = 1.7 / Math.max(tam.y, 0.01); m.scale.setScalar(k); m.position.set(-cen.x * k, -caja.min.y * k, -cen.z * k);
  visor.esc.add(g); visor.mod = g; $('fiCredito').textContent = U.nombre + ' · arrastra para girarlo'; $('fiCredito').title = d.credito || ''; }
const leerHistorial = () => { try { return JSON.parse(localStorage.getItem(CLAVE('simulador-historial')) || '[]'); } catch(e) { return []; } };
const fechaCorta = iso => { const d = new Date(iso); return d.getDate() + '-' + ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'][d.getMonth()] + (d.getFullYear() !== new Date().getFullYear() ? '-' + d.getFullYear() : ''); };
/* ---- la ficha guardada de una salida (la del viejo, v233) ---- */
const RS = $('resumenR'), ZR = RS.querySelector('.lz');
const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
function escalarR(Z){ const s = Math.min(innerWidth / 1440, innerHeight / 900); Z.style.transform = 'scale(' + s + ')'; Z.style.left = Math.max(0, (innerWidth - 1440 * s) / 2) + 'px'; Z.style.top = Math.max(0, (innerHeight - 900 * s) / 2) + 'px'; }
  let fichaG = null;
  function vistaFichaG(v){ const F = fichaG; if (!F) return; if (v === 'detalle' && !F.detalle) v = 'ficha'; if (v === 'cronica' && !F.cronica) v = 'ficha'; fichaG.vista = v;
    const caja = h => '<div style="position:absolute;left:40px;right:40px;top:18px;bottom:96px;overflow:auto;border-radius:14px;background:#12161b;border:1px solid #1f252d;padding:16px 20px;color:#e9edf1">' + h + '</div>';
    const bt = (k, t, kb) => '<div class="bt" data-fg="' + k + '" style="flex-direction:row;gap:10px;cursor:pointer;' + (fichaG.vista === k ? 'outline:2px solid #c6f432' : '') + '">' + t + (kb ? ' <kbd>' + kb + '</kbd>' : '') + '</div>';
    ZR.innerHTML = (v === 'ficha' ? F.html : v === 'detalle' ? caja('<div class="et" style="margin-bottom:8px">' + (/CLASIFICACI/.test(F.detalle) ? '🏁 RESULTADOS DE LA CARRERA' : 'TODO EL DETALLE') + ' · ' + esc(F.nombre || '') + '</div>' + F.detalle) : caja('<div class="et" style="margin-bottom:8px">📜 CRÓNICA · ' + esc(F.nombre || '') + '</div>' + F.cronica))
      + '<div style="position:absolute;left:40px;top:832px;display:flex;gap:14px;align-items:center"><div class="bt" id="cerrarFichaG" style="flex-direction:row;gap:10px;cursor:pointer">‹ Cerrar <kbd>B</kbd></div>'
      + (F.detalle || F.cronica ? bt('ficha', 'Ficha', '') + (F.detalle ? bt('detalle', /CLASIFICACI/.test(F.detalle) ? '🏁 Resultados' : 'Todo el detalle', 'A') : '') + (F.cronica ? bt('cronica', '📜 Crónica', 'Y') : '') : '')
      + '<span style="font-size:13px;color:#9aa6b2">ficha guardada · ' + new Date(F.fecha).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) + '</span></div>';
    $('cerrarFichaG').onclick = () => cerrarFichaGuardada(); ZR.querySelectorAll('[data-fg]').forEach(n => n.onclick = () => vistaFichaG(n.dataset.fg)); escalarR(ZR); }
  window.vistaFichaG = vistaFichaG;
  window.fichaGTecla = k => { if (!window.fichaVisor || !fichaG) return false; const v = k === 'A' ? 'detalle' : k === 'Y' ? 'cronica' : null; if (!v) return false; vistaFichaG(fichaG.vista === v ? 'ficha' : v); return true; };
  window.verFichaGuardada = async function(fecha){ let F = null; try { F = await FICHAS.leer(FICHAS.clave(USUARIO, fecha)); } catch(e) {}
    if (!F) { avisar('Esta salida no tiene ficha guardada (las fichas se guardan desde el 24-nov).'); return false; }
    window.fichaVisor = true; fichaG = Object.assign({ fecha }, F); RS.hidden = false; vistaFichaG('ficha'); return true; };
  window.cerrarFichaGuardada = function(){ if (!window.fichaVisor) return false; window.fichaVisor = false; RS.hidden = true; ZR.innerHTML = ''; return true; };
  document.addEventListener('keydown', e => { if (!window.fichaVisor) return; if (['a', 'A', 'y', 'Y'].includes(e.key) && window.fichaGTecla(e.key.toUpperCase())) { e.preventDefault(); e.stopImmediatePropagation(); return; } if (['b', 'B', 'z', 'Z', 'Escape', 'Enter'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); cerrarFichaGuardada(); } }, true);
{
  const R = $('fichaR'), Z = R.querySelector('.lz'), AC = '#c6f432';
  const fi = { abierta: false, tab: 0, per: 0, iAct: 0, filtro: 0, cur: 1, vuelta: null, iEvo: 0, hace: 30 };
  /* v400k (Carlos: «además de 360, dos años, tres años… que crezca con mis datos»): 30–180 días siempre; luego años mientras haya salidas así de antiguas */
  const opcionesHace = A => { const hoy = Date.now(), prim = A.length ? Math.min(...A.map(a => new Date(a.fecha).getTime())) : hoy, O = [30, 60, 120, 180];
    for (let k = 1; k <= 30 && prim <= hoy - 365 * k * 864e5; k++) O.push(365 * k); return O; };
  const nomHace = d => d >= 365 ? (d / 365) + (d === 365 ? ' año' : ' años') : d + ' d';
  window.pFicha = fi;
  /* 29-dic P180 (Carlos: «que por defecto se vea la de 30 días y luego un selector permita poner encima 90 días, 365 días y para ver curvas de años anteriores… la fecha cuando se hizo esa potencia… al pasar el ratón por la curva se vea el valor»):
     la de 30 días sale siempre; las demás se encienden y apagan por separado y se recuerdan en este aparato. Lo de antes del simulador viene de actividades/curva-antigua-<quien>.json */
  const CL_CAPAS = CLAVE('simulador-curva-capas'); try { fi.capas = JSON.parse(localStorage.getItem(CL_CAPAS) || '[]'); } catch(e) {} if (!Array.isArray(fi.capas)) fi.capas = []; fi.capaI = 0; let ANTIGUA = [];
  fetch('actividades/curva-antigua-' + USUARIO + '.json?v=1').then(x => x.ok ? x.json() : null).then(j => { if (j && Array.isArray(j.marcas)) { ANTIGUA = j.marcas; if (fi.abierta && fi.tab === 2) pintar(); } }).catch(() => {});
  const COL_CAPA = { d90: '#58a6ff', d365: '#ff9f43', todo: '#9aa6b2' }, COL_ANO = ['#a371f7', '#2dd4a7', '#ff6b9d', '#f2d13c', '#56ccf2', '#ff7f6b'];
  const dISO = (y, m, d) => y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'), diaDe = f => { const d = new Date(f); return isNaN(d) ? String(f).slice(0, 10) : dISO(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const MESC = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
  const fechaMarca = m => { if (!m) return ''; const p = f => f.split('-').map(Number), hoyA = new Date().getFullYear(); if (m.dia) { const [y, me, d] = p(m.dia); return d + ' ' + MESC[me - 1] + (y !== hoyA ? ' ' + y : ''); } if (m.desde) { const a = p(m.desde), b = p(m.hasta); return a[1] === 1 && b[1] === 12 ? 'en ' + a[0] : MESC[a[1] - 1] + '–' + MESC[b[1] - 1] + ' ' + a[0]; } return ''; };
  /* lo mejor entre dos días (incluidos): tus salidas y lo de antes; si de una marca sólo se sabe el semestre, cuenta cuando el periodo lo coge entero */
  function mejoresEntre(A, d0, d1){ return DUR_FICHA.map((_, i) => { let m = null; for (const a of A) { const w = a.b && a.b[i]; if (!w || (m && w <= m.w)) continue; const d = diaDe(a.fecha); if (d >= d0 && d <= d1) m = { w, dia: d }; }
    for (const [j, w, f, de, a] of ANTIGUA) if (j === i && (!m || w > m.w) && (f ? f >= d0 && f <= d1 : de >= d0 && a <= d1)) m = f ? { w, dia: f } : { w, desde: de, hasta: a }; return m; }); }
  function capasCurva(A){ const h = new Date(), hoy = dISO(h.getFullYear(), h.getMonth() + 1, h.getDate()), hace = n => { const d = new Date(h.getFullYear(), h.getMonth(), h.getDate() - n); return dISO(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
    const L = [{ k: 'd90', nom: '90 días', de: hace(90), a: hoy }, { k: 'd365', nom: '365 días', de: hace(365), a: hoy }], An = new Set(); for (const a of A) An.add(+diaDe(a.fecha).slice(0, 4)); for (const m of ANTIGUA) An.add(+(m[2] || m[3]).slice(0, 4));
    [...An].filter(y => y < h.getFullYear()).sort((a, b) => b - a).forEach(y => L.push({ k: 'a' + y, nom: String(y), de: y + '-01-01', a: y + '-12-31', col: COL_ANO[(y * 5 + 3) % COL_ANO.length] })); L.push({ k: 'todo', nom: 'Siempre', de: '0000', a: '9999', raya: [12, 9] });
    for (const c of L) { c.col = c.col || COL_CAPA[c.k]; c.on = fi.capas.includes(c.k); if (c.on) c.m = mejoresEntre(A, c.de, c.a); } return { base: { k: 'd30', nom: '30 días', col: AC, m: mejoresEntre(A, hace(30), hoy) }, capas: L }; }
  function ponCapa(k){ fi.capas = fi.capas.includes(k) ? fi.capas.filter(x => x !== k) : fi.capas.concat(k); try { localStorage.setItem(CL_CAPAS, JSON.stringify(fi.capas)); } catch(e) {} }
  let RATON = -1;
  function curvaCapas(cv, D, K){ const W = cv.width = cv.clientWidth * 2, H = cv.height = cv.clientHeight * 2, x = cv.getContext('2d'), L = [...K.capas.filter(c => c.on), K.base], MI = 84, MA = 40, ab = 44;
    const top = Math.max(D.ftp * 1.6, ...L.flatMap(c => c.m.filter(Boolean).map(m => m.w))) * 1.06, X = i => MI + Math.log(DUR_FICHA[i] / 5) / Math.log(3600 / 5) * (W - MI - MA), Y = w => H - ab - Math.sqrt(w / top) * (H - ab - 16);
    x.font = '600 22px Inter, sans-serif'; x.textBaseline = 'middle'; x.lineWidth = 1.5; for (const w of [50, 100, 200, 300, 400, 600, 800, 1000, 1200]) { if (w > top) break; x.strokeStyle = '#1f262e'; x.beginPath(); x.moveTo(MI, Y(w)); x.lineTo(W - 8, Y(w)); x.stroke(); x.fillStyle = '#7d8792'; x.textAlign = 'right'; x.fillText(w, MI - 12, Y(w)); }
    x.textAlign = 'center'; NOM_DUR.forEach((n, i) => { x.fillStyle = i === RATON ? '#fff' : '#9aa6b2'; x.fillText(n, X(i), H - 18); });
    x.strokeStyle = 'rgba(210,153,34,.6)'; x.setLineDash([10, 8]); x.lineWidth = 2; x.beginPath(); x.moveTo(MI, Y(D.ftp)); x.lineTo(W - 8, Y(D.ftp)); x.stroke(); x.setLineDash([]); x.fillStyle = '#d29922'; x.textAlign = 'left'; x.fillText('FTP ' + D.ftp, MI + 8, Y(D.ftp) + 18);
    if (RATON >= 0) { x.strokeStyle = 'rgba(233,237,241,.45)'; x.lineWidth = 2; x.beginPath(); x.moveTo(X(RATON), 8); x.lineTo(X(RATON), H - ab); x.stroke(); }
    for (const c of L) { const P = c.m.map((m, i) => m ? [X(i), Y(m.w), i] : null).filter(Boolean); if (!P.length) continue; x.strokeStyle = x.fillStyle = c.col; x.lineWidth = c.k === 'd30' ? 6 : 4; x.setLineDash(c.raya || []); x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.setLineDash([]); for (const [a, b, i] of P) { x.beginPath(); x.arc(a, b, i === RATON ? 10 : 5, 0, 7); x.fill(); } }
    return { X, W }; }
  function ratonCurva(cv, D, K){ const T = $('fiCurvaT'); if (!T) return; let G = curvaCapas(cv, D, K); const kg = pesoCiclista();
    const mover = e => { const q = cv.getBoundingClientRect(), px = (e.clientX - q.left) / q.width * G.W; let b = 0; for (let i = 1; i < DUR_FICHA.length; i++) if (Math.abs(G.X(i) - px) < Math.abs(G.X(b) - px)) b = i; if (b !== RATON) { RATON = b; G = curvaCapas(cv, D, K); }
      T.innerHTML = '<div style="font-weight:800;font-size:15px;margin-bottom:5px">' + NOM_DUR[b] + '</div>' + [K.base, ...K.capas.filter(c => c.on)].map(c => ({ c, m: c.m[b] })).sort((u, v) => (v.m ? v.m.w : 0) - (u.m ? u.m.w : 0)).map(({ c, m }) => '<div style="display:grid;grid-template-columns:12px 70px 62px 74px auto;gap:8px;align-items:center;line-height:1.65"><i style="width:10px;height:10px;border-radius:5px;background:' + c.col + '"></i><span>' + c.nom + '</span><b style="text-align:right">' + (m ? m.w + ' W' : '—') + '</b><span style="text-align:right;color:#c5ccd3">' + (m && kg ? (m.w / kg).toFixed(2).replace('.', ',') + ' W/kg' : '') + '</span><span style="color:#9aa6b2">' + fechaMarca(m) + '</span></div>').join('');
      const izq = G.X(b) / G.W * cv.clientWidth; T.style.display = 'block'; T.style.left = (izq < cv.clientWidth * .6 ? izq + 34 : izq - 14 - T.offsetWidth) + 'px'; T.style.top = '118px'; };
    cv.onpointermove = cv.onpointerdown = mover; cv.onpointerleave = () => { if (RATON < 0) return; RATON = -1; T.style.display = 'none'; G = curvaCapas(cv, D, K); }; }
  /* 29-dic P180 (Carlos: «un botón ? con todas las categorías y sus W/kg»): sale de DIVISIONES, la misma tabla con la que se calcula tu categoría; los vatios, con tu peso de hoy */
  function ayudaCat(ftp, kg){ if (!fi.ayuda || !kg) return ''; const T = DIVISIONES.slice().sort((a, b) => a[0] - b[0]), w = ftp / kg, yo = divisionDe(w).n, c2 = v => v.toFixed(1).replace('.', ','), col = 'display:grid;grid-template-columns:230px 150px 150px 1fr;gap:10px;align-items:center;';
    return '<div data-x="ayudaCat" style="position:absolute;inset:0;z-index:5;background:rgba(5,8,12,.55)"></div><div style="position:absolute;z-index:6;left:300px;top:100px;width:840px;box-sizing:border-box;padding:24px 28px;border-radius:18px;background:#12161b;border:1px solid #39434e;box-shadow:0 18px 60px rgba(0,0,0,.6)"><div style="display:flex;justify-content:space-between;align-items:center"><span class="bc" style="font-weight:800;font-size:32px">CATEGORÍAS</span><span data-x="ayudaCat" style="cursor:pointer;font-size:14px;color:#c5ccd3"><kbd>Y</kbd> o <kbd>Z</kbd> cerrar</span></div>'
      + '<div style="font-size:15px;color:#c5ccd3;margin:4px 0 14px">Hoy: <b>' + w.toFixed(2).replace('.', ',') + ' W/kg</b> (FTP ' + ftp + ' W · ' + f1(kg) + ' kg)</div><div style="' + col + 'padding:0 14px 6px;font-size:12px;color:#9aa6b2"><span>CATEGORÍA</span><span>W/KG</span><span>CON TU PESO</span><span>TE FALTA</span></div>'
      + T.map(([m, n, t], i) => { const s = T[i + 1], v = Math.ceil(m * kg - 1e-9), es = n === yo; return '<div style="' + col + 'padding:11px 14px;border-radius:10px;font-size:17px;margin-bottom:4px;' + (es ? 'background:#c6f432;color:#11160a;font-weight:700' : 'background:#1a2128') + '"><span><b>Categoría ' + n + '</b> · ' + t + '</span><span>' + (!i ? 'menos de ' + c2(s[0]) : s ? c2(m) + ' – ' + c2(s[0]) : c2(m) + ' o más') + '</span><span>' + (i ? 'desde ' + v + ' W' : 'hasta ' + (Math.ceil(s[0] * kg - 1e-9) - 1) + ' W') + '</span><span>' + (es ? 'estás aquí · ' + w.toFixed(2).replace('.', ',') + ' W/kg' : v > ftp ? '+' + (v - ftp) + ' W de FTP' : 'superada') + '</span></div>'; }).join('') + '</div>'; }
  const TABS = ['Resumen', 'Actividades', 'Curva', 'Reserva', 'Evolución', 'VO2', 'Estado', 'Rendimiento', 'Tramos'],   /* 26-dic P131: novena pestaña, la evolución de tus tiempos en tramos y puertos */   /* 26-dic P128: octava pestaña, las gráficas de Mis Avances que da la app */   /* 26-dic P126: séptima pestaña, el estado físico que da la app (estado-motor.js) */   /* 16-dic: sexta pestaña, el VO2 de carrera (nombre corto: la cabecera va justa) */  PERS = ['Semana', 'Mes', 'Trimestre', 'Año'], FILTROS = ['todas', 'Zwift', '.zwo', 'rutas'], CURS = [30, 90, 365];
  const MARCAS = [0, 3, 4, 5, 6];
  const esc = s => String(s == null ? '' : s).replace(/[<>&]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]);
  const f1 = x => x == null ? '—' : (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
  const tipoDe = a => a.origen === 'zwift' ? 'Zwift' : /^zwo\|/.test(a.clave || '') ? '.zwo' : a.ruta ? 'ruta' : 'app';
  function escalar(){ const s = Math.min(innerWidth / 1440, innerHeight / 900); Z.style.transform = 'scale(' + s + ')'; Z.style.left = Math.max(0, (innerWidth - 1440 * s) / 2) + 'px'; Z.style.top = Math.max(0, (innerHeight - 900 * s) / 2) + 'px'; }
  addEventListener('resize', () => { if (fi.abierta) escalar(); });
  function datos(){ const A = actividadesFicha(), ftp = FTP(), hoy = Date.now();
    const mejores = desde => DUR_FICHA.map((_, i) => { let m = null; for (const a of A) if (a.b && a.b[i] && new Date(a.fecha) >= desde && (!m || a.b[i] > m.w)) m = { w: a.b[i], fecha: a.fecha }; return m; });
    const entre = (a, b) => DUR_FICHA.map((_, i) => { let m = null; for (const x of A) { const t = new Date(x.fecha); if (x.b && x.b[i] && t >= a && t < b && (!m || x.b[i] > m.w)) m = { w: x.b[i], fecha: x.fecha }; } return m; });
    /* v400j (Carlos: «en la curva de potencia, ¿cómo podemos ver la evolución?… que la tercera línea sea de hace X días, con selector 30, 60, 120, 180, 360»): la curva de 90 días tal como era hace X días */
    const BH = entre(new Date(hoy - (fi.hace + 90) * 864e5), new Date(hoy - fi.hace * 864e5));
    const BP = mejores(new Date(hoy - CURS[fi.cur] * 864e5)), B90 = mejores(new Date(hoy - 90 * 864e5)), BS = mejores(new Date(0)), fiable = B90.map((m, i) => !!m && m.w >= UMBRAL_MAX[i] * ftp);
    const faltan = [0, 3, 4, 5].filter(i => !fiable[i]); let tipo = null;
    try { if (B90.slice(0, 5).every(Boolean)) tipo = tipoCorredor(B90.map(m => m && m.w), ftp); } catch(e) {}
    return { A, ftp, BP, B90, BS, BH, faltan, tipo }; }
  window.FICHA_DATOS = () => datos();   /* 11-dic: la ficha pequeña del menú usa las mismas marcas de 90 días y el mismo tipo que la completa */
  function curva(cv, D, B, BH){ const W = cv.width = cv.clientWidth * 2, H = cv.height = cv.clientHeight * 2, x = cv.getContext('2d');
    const X = t => 10 + Math.log(t / 5) / Math.log(3600 / 5) * (W - 20), top = Math.max(D.ftp * 1.6, ...D.BS.filter(Boolean).map(m => m.w)) * 1.05, Y = w => H - 10 - Math.sqrt(w / top) * (H - 30);
    const linea = (L, dash, col, w) => { const P = L.map((m, i) => m ? [X(DUR_FICHA[i]), Y(m.w)] : null).filter(Boolean); if (P.length < 2) return; x.setLineDash(dash); x.strokeStyle = col; x.lineWidth = w; x.beginPath(); P.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.stroke(); x.setLineDash([]); };
    x.strokeStyle = 'rgba(210,153,34,.5)'; x.setLineDash([10, 8]); x.lineWidth = 2; x.beginPath(); x.moveTo(0, Y(D.ftp)); x.lineTo(W, Y(D.ftp)); x.stroke(); x.setLineDash([]);
    linea(D.BS, [12, 10], '#6e7681', 4); if (BH) linea(BH, [], '#a371f7', 3.5); linea(B, [], AC, 5); }
  function resumenPer(A){ const lunes = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return x; };
    const ini = k => { const d = new Date(); if (fi.per === 0) return lunes(d).getTime() - k * 7 * 864e5; if (fi.per === 1) return new Date(d.getFullYear(), d.getMonth() - k, 1).getTime(); if (fi.per === 2) { const q = Math.floor(d.getMonth() / 3) * 3; return new Date(d.getFullYear(), q - 3 * k, 1).getTime(); } return new Date(d.getFullYear() - k, 0, 1).getTime(); };
    const de = k => { const a = ini(k), b = k ? ini(k - 1) : Infinity; return A.filter(x => { const t = new Date(x.fecha).getTime(); return t >= a && t < b; }); };
    const med = (L, f) => { const v = L.map(f).filter(x => x != null && x > 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null; };
    const res = L => ({ n: L.length, h: L.reduce((s, a) => s + (a.seg || 0), 0) / 3600, tss: L.reduce((s, a) => s + (a.tss || 0), 0), w: L.length ? L.reduce((s, a) => s + (a.wMed || 0), 0) / L.length : null,
      km: L.reduce((s, a) => s + (a.dist != null ? a.dist / 1000 : 0), 0), desn: L.reduce((s, a) => s + (a.desn || 0), 0), ef: med(L, a => a.efic), b20: Math.max(0, ...L.map(a => (a.b && a.b[5]) || 0)) || null });
    /* v400i (Carlos: «no has puesto aquí los km, el desnivel y dos valores más»; «se podría pasar a las pasadas y volver»): fi.off = cuántos periodos atrás */
    const o = fi.off || 0, d0 = new Date(ini(o)), nom = fi.per === 0 ? (o === 0 ? 'Esta semana' : o === 1 ? 'La semana pasada' : 'Semana del ' + d0.getDate() + ' ' + d0.toLocaleDateString('es-ES', { month: 'short' }) + ' ' + d0.getFullYear())
      : fi.per === 1 ? d0.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }) : fi.per === 2 ? (Math.floor(d0.getMonth() / 3) + 1) + 'º trimestre ' + d0.getFullYear() : String(d0.getFullYear());
    return [res(de(o)), res(de(o + 1)), { nom, antes: A.some(x => new Date(x.fecha).getTime() < ini(o)) }]; }
  const flecha = (a, b) => a == null || b == null || Math.abs(a - b) < 0.05 ? '' : a > b ? ' <span style="color:#3ddc6b;font-size:20px">▲</span>' : ' <span style="color:#ff6b6b;font-size:20px">▼</span>';
  function pintar(){ const D = datos(), A = D.A, ftp = D.ftp, kg = pesoCiclista();
    const nomTipo = D.tipo ? D.tipo.pf.nom : '—', col = USUARIO === 'susana' ? '#b07ad8' : '#3b82f6';
    let h = '<header style="display:flex;align-items:center;gap:14px;padding:10px 40px;border-bottom:1px solid #1f252d;height:82px;box-sizing:border-box"><span data-x="volver" style="color:#c5ccd3;font-size:15px;font-weight:600;cursor:pointer;white-space:nowrap">‹ Volver <kbd>Z</kbd></span>'
      + '<span style="flex:none;width:46px;height:46px;border-radius:50%;border:3px solid ' + col + ';display:flex;align-items:center;justify-content:center;font:800 24px Barlow Condensed, sans-serif;background:#1d2a44">' + esc(U.nombre[0]) + '</span>'
      + '<div><div class="bc" style="font-weight:800;font-size:25px;line-height:1;text-transform:uppercase">' + esc(U.nombre) + '</div><div style="font-size:12.5px;line-height:1.35;white-space:nowrap;color:#9aa6b2">' + esc(nomTipo === '—' ? 'Tipo por afinar' : nomTipo[0].toUpperCase() + nomTipo.slice(1)) + ' · FTP ' + ftp + ' W · ' + (kg ? f1(kg) + ' kg<br>' + (ftp / kg).toFixed(2).replace('.', ',') + ' W/kg · categoría ' + (d => d.n + ' ' + d.t)(divisionDe(ftp / kg))
        + (s => s ? ' · <b style="color:#c5ccd3">a ' + s[2] + ' (' + f1(s[0]) + '): +' + Math.ceil(s[0] * kg - ftp) + ' W o −' + f1(kg - ftp / s[0]) + ' kg</b>' : '')(DIVISIONES.slice().reverse().find(([m]) => m > ftp / kg + 1e-9)) + ' <span data-x="ayudaCat" title="Todas las categorías (Y)" style="display:inline-block;width:20px;height:20px;line-height:20px;margin-left:4px;border-radius:10px;text-align:center;cursor:pointer;font-weight:800;background:' + (fi.ayuda ? AC + ';color:#11160a' : '#2b3540;color:#e9edf1') + '">?</span>' : '— kg')   /* v400i (Carlos: «la categoría y lo que falta para pasar a la siguiente») */ + '</div></div><div style="flex:1"></div>'
      + '<div style="display:flex;gap:4px;padding:5px;border-radius:12px;background:#151a20">' + TABS.map((t, i) => '<span class="tab' + (i === fi.tab ? ' on' : '') + '" style="padding:8px 10px;font-size:14.5px" data-t="' + i + '">' + t + '</span>').join('') + '</div>'
      + '</header>';
    if (fi.tab === 0) {
      const [p0, p1, pq] = resumenPer(A), ult = A.slice().reverse().slice(0, 6), R0 = leerLogReserva(), uR = R0[R0.length - 1];
      h += '<div class="caja" style="left:40px;top:108px;width:786px;height:298px"><div style="display:flex;justify-content:space-between"><span class="et">CURVA DE POTENCIA</span><span style="font-size:13px;color:#9aa6b2"><b style="color:' + AC + '">━</b> 90 días · <b>╌</b> desde sept 2026 · <b style="color:#a371f7">━</b> hace ' + opcionesHace(A).map(d => '<span data-hace="' + d + '" style="cursor:pointer;padding:1px 6px;border-radius:6px;white-space:nowrap;' + (d === fi.hace ? 'background:#a371f7;color:#11160a;font-weight:800' : 'background:#1a2128') + '">' + nomHace(d) + '</span>').join(' ') + '</span></div>'
        + '<canvas id="fiCurva" style="width:100%;height:140px;display:block;margin-top:10px"></canvas><div style="border-top:1px solid #2a323c;margin-top:8px;padding-top:10px;display:grid;grid-template-columns:repeat(5,1fr)">'
        + MARCAS.map(i => '<div><div style="font-size:12px;color:#9aa6b2">' + NOM_DUR[i] + '</div><div class="bc" style="font-size:30px;font-weight:700">' + (D.B90[i] ? D.B90[i].w : '—') + '</div><div style="font-size:11px;color:#8b96a1">' + (D.B90[i] && D.BH[i] ? (d => '<b style="color:' + (d > 0 ? '#3ddc6b' : d < 0 ? '#ff6b6b' : '#8b96a1') + '">' + (d > 0 ? '▲ +' + d : d < 0 ? '▼ ' + d : '=') + '</b> vs ' + nomHace(fi.hace) + ' · ')(D.B90[i].w - D.BH[i].w) : '') + 'máx. ' + (D.BS[i] ? D.BS[i].w : '—') + '</div></div>').join('') + '</div></div>'
        + '<div class="caja" style="left:845px;top:108px;width:300px;height:140px"><div class="et">TIPO DE CORREDOR</div><div class="bc" style="font-weight:800;font-size:34px;line-height:1.1;text-transform:uppercase">' + esc(nomTipo === '—' ? 'Por afinar' : nomTipo) + '</div>'
        + '<div style="font-size:12.5px;color:#c5ccd3">' + (D.faltan.length ? 'Faltan esfuerzos a tope de ' + D.faltan.map(i => NOM_DUR[i]).join(', ').replace(/, ([^,]*)$/, ' y $1') + ' para afinarlo.' : 'Sacado de tus marcas de los últimos 90 días.') + '</div></div>'
        + '<div class="caja" id="fiFoto" style="left:1164px;top:108px;width:236px;height:299px;padding:0;overflow:hidden;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;background:radial-gradient(ellipse at 50% 70%,#1d2a44,#12161b 70%)"><span style="position:absolute;left:14px;top:12px" class="et">TU CICLISTA</span><span id="fiFotoT" style="font-size:11px;color:#8b96a1;padding:0 0 8px">arrastra para girarlo</span></div>'
        + '<div class="caja" style="left:845px;top:267px;width:300px;height:140px"><div style="display:flex;justify-content:space-between"><span class="et">RESERVA (W′)</span><span style="font-size:13px;color:#9aa6b2">' + (uR ? 'último cambio ' + fechaCorta(uR.fecha) : 'aún sin cambios') + '</span></div>'
        + '<div><b class="bc" style="font-size:50px;font-weight:700">' + f1(wPrimaYo() / 1000) + '</b> <span style="font-size:20px;color:#9aa6b2;font-weight:700">kJ</span></div><div style="height:10px;border-radius:5px;background:#3ddc6b"></div></div>'
        + '<div class="caja" style="left:40px;top:426px;width:556px;height:408px"><div style="display:flex;justify-content:space-between;align-items:center"><span class="et">RESÚMENES</span><div style="display:flex;gap:4px">' + PERS.map((t, i) => '<span class="st' + (i === fi.per ? ' on' : '') + '" data-per="' + i + '">' + t + '</span>').join('') + '</div></div>'
        + '<div style="display:flex;align-items:center;justify-content:center;gap:14px;margin-top:10px">'
          + '<span data-off="1" style="padding:2px 12px;border-radius:8px;background:#1a2128;cursor:pointer;font-weight:800;' + (pq.antes ? '' : 'opacity:.25;pointer-events:none') + '">‹ <kbd>A</kbd></span>'
          + '<b style="font-size:16px;min-width:190px;text-align:center;text-transform:capitalize">' + esc(pq.nom) + '</b>'
          + '<span data-off="-1" style="padding:2px 12px;border-radius:8px;background:#1a2128;cursor:pointer;font-weight:800;' + ((fi.off || 0) > 0 ? '' : 'opacity:.25;pointer-events:none') + '"><kbd>B</kbd> ›</span></div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px">' + [['Salidas', p0.n, '', p0.n, p1.n], ['Tiempo', f1(p0.h), 'h', p0.h, p1.h], ['Kilómetros', f1(p0.km), 'km', p0.km, p1.km], ['Desnivel', Math.round(p0.desn), 'm', p0.desn, p1.desn],
            ['Carga', Math.round(p0.tss), '', p0.tss, p1.tss], ['Potencia media', p0.w ? Math.round(p0.w) : '—', 'W', p0.w, p1.w], ['Vatios por pulsación', p0.ef ? p0.ef.toFixed(2).replace('.', ',') : '—', 'W/ppm', p0.ef, p1.ef], ['Mejor 20 min', p0.b20 || '—', p0.b20 ? 'W' : '', p0.b20, p1.b20]]
          .map(([e, v, u, a, b]) => '<div class="tl" style="height:62px;box-sizing:border-box;padding:7px 14px"><span style="font-size:12.5px;color:#c5ccd3">' + e + '</span><b style="font-size:26px;margin-top:1px">' + v + (u ? ' <span style="font-size:15px;color:#9aa6b2">' + u + '</span>' : '') + flecha(a, b) + '</b></div>').join('') + '</div>'
        + '<div style="font-size:12.5px;color:#9aa6b2;margin-top:8px">Flechas: frente a ' + ['la semana', 'el mes', 'el trimestre', 'el año'][fi.per] + ' anterior · ↑ ↓ semana, mes… · A anterior · B siguiente</div></div>'
        + '<div class="caja" style="left:614px;top:426px;width:786px;height:408px"><div style="display:flex;justify-content:space-between;align-items:center"><span class="et">ACTIVIDADES</span><span data-x="fit" style="border:1px solid #39434e;border-radius:9px;padding:7px 12px;font-size:14px;font-weight:600;cursor:pointer">Importar .fit de Zwift <span style="font-size:12px;color:#9aa6b2">(con ratón)</span></span></div>'
        + '<table style="margin-top:10px"><tr><th>FECHA</th><th>SALIDA</th><th class="n">MIN</th><th class="n">W MEDIA</th><th class="n">PULSO</th></tr>'
        + (ult.length ? ult.map((a, i) => '<tr><td>' + fechaCorta(a.fecha) + '</td><td' + (i ? '' : ' style="font-weight:700"') + '>' + esc(a.origen === 'zwift' ? 'Zwift' : (a.nombre || '').replace(/^KHB\s*/, '').slice(0, 34)) + (a.carrera && a.carrera.puesto ? ' <span style="color:#c6f432;font-weight:700;white-space:nowrap">🏁 ' + a.carrera.puesto + 'º de ' + a.carrera.de + '</span>' : '') + '</td><td class="n">' + Math.round((a.seg || 0) / 60) + '</td><td class="n" style="font-weight:700">' + (a.wMed || '—') + '</td><td class="n">' + (a.fcMed || '—') + '</td></tr>').join('')
          : '<tr><td colspan="5" style="color:#9aa6b2">Aún no hay salidas.</td></tr>') + '</table></div>';
    } else if (fi.tab === 1) {
      const F = A.slice().reverse().filter(a => fi.filtro === 0 || tipoDe(a) === ['', 'Zwift', '.zwo', 'ruta'][fi.filtro]); fi.iAct = Math.max(0, Math.min(F.length - 1, fi.iAct)); const ini = Math.max(0, Math.min(F.length - 14, fi.iAct - 6)); fi.listaAct = F; fi.iniAct = ini;
      h += '<div class="caja" style="left:40px;top:108px;width:1360px;height:726px"><div style="display:flex;justify-content:space-between;align-items:center"><span class="bc" style="font-weight:800;font-size:34px">ACTIVIDADES</span><span style="font-size:14px">Filtro <b>‹ ' + FILTROS.map((f, i) => i === fi.filtro ? '<span style="color:' + AC + '">' + f + '</span>' : f).join(' · ') + ' ›</b> <span style="color:#9aa6b2">(B)</span></span></div>'
        + '<table style="margin-top:12px"><tr><th>FECHA</th><th>SALIDA</th><th>TIPO</th><th class="n">MIN</th><th class="n">KM</th><th class="n">DESNIVEL</th><th class="n">W MED.</th><th class="n">NP</th><th class="n">FC</th><th class="n">W/PPM</th><th class="n">TSS</th></tr>'
        + F.slice(ini, ini + 14).map((a, k) => '<tr data-act="' + (ini + k) + '" style="cursor:pointer"' + (ini + k === fi.iAct ? ' class="foco"' : '') + '><td>' + fechaCorta(a.fecha) + '</td><td style="font-weight:600">' + esc(a.origen === 'zwift' ? 'Zwift' : (a.nombre || '').replace(/^KHB\s*/, '').slice(0, 40)) + (a.carrera && a.carrera.puesto ? ' <span style="color:#c6f432;font-weight:700;white-space:nowrap">🏁 ' + a.carrera.puesto + 'º de ' + a.carrera.de + '</span>' : '')   /* 11-dic: el puesto en las carreras */ + '</td><td style="color:#9aa6b2">' + tipoDe(a) + '</td><td class="n">' + Math.round((a.seg || 0) / 60) + '</td><td class="n">' + (a.dist != null ? f1(a.dist / 1000) : '—') + '</td><td class="n">' + (a.desn != null ? Math.round(a.desn) : '—') + '</td><td class="n" style="font-weight:700">' + (a.wMed || '—') + '</td><td class="n">' + (a.np || '—') + '</td><td class="n">' + (a.fcMed || '—') + '</td><td class="n">' + (a.efic != null ? a.efic.toFixed(2).replace('.', ',') : '—') + '</td><td class="n">' + (a.tss != null ? a.tss : '—') + '</td></tr>').join('')
        + '</table><div style="font-size:13px;color:#9aa6b2;margin-top:10px">' + F.length + ' salidas · ↑ ↓ recorrer · B (o clic) ver la ficha de la salida · A cambia el filtro · solo las de quien tiene la ficha abierta</div></div>';
    } else if (fi.tab === 2) {
      const K = fi.K = capasCurva(A); fi.capaI = Math.max(0, Math.min(K.capas.length - 1, fi.capaI)); const on = K.capas.filter(c => c.on);
      h += '<div class="caja" style="left:40px;top:108px;width:1360px;height:726px"><div style="display:flex;justify-content:space-between;align-items:center"><span class="bc" style="font-weight:800;font-size:34px">CURVA</span><div style="display:flex;gap:7px;align-items:center;font-size:14px"><span style="padding:6px 12px;border-radius:9px;background:' + AC + ';color:#11160a;font-weight:800">30 días</span><span style="color:#9aa6b2;margin:0 4px">+ poner encima</span>'
        + K.capas.map((c, i) => '<span data-capa="' + c.k + '" style="cursor:pointer;padding:5px 11px;border-radius:9px;font-weight:700;border:2px solid ' + (i === fi.capaI ? '#e9edf1' : c.on ? c.col : '#2a323c') + ';' + (c.on ? 'background:' + c.col + ';color:#11160a' : 'background:#1a2128;color:#c5ccd3') + '">' + c.nom + '</span>').join('') + '</div></div>'
        + '<canvas id="fiCurva" style="width:100%;height:330px;display:block;margin:14px 0;cursor:crosshair;touch-action:none"></canvas><div id="fiCurvaT" style="display:none;position:absolute;z-index:3;pointer-events:none;padding:10px 14px;border-radius:12px;background:rgba(10,13,17,.95);border:1px solid #39434e;font-size:13.5px;white-space:nowrap"></div>'
        + '<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:10px">' + DUR_FICHA.map((_, i) => { const m = K.base.m[i]; return '<div class="tl" style="padding:10px 12px"><span style="font-size:13px;color:#9aa6b2">' + NOM_DUR[i] + '</span><b style="font-size:32px">' + (m ? m.w + ' W' : '—') + '</b><span style="display:block;font-size:12.5px;color:#c5ccd3">' + (m ? fechaMarca(m) + (kg ? ' · ' + f1(m.w / kg) + ' W/kg' : '') : 'sin marca en 30 días') + '</span>'
          + (on.length ? '<div style="margin-top:7px;padding-top:6px;border-top:1px solid #2a323c;line-height:1.5">' + on.map(c => '<div style="font-size:' + (on.length > 4 ? 11 : 12) + 'px;white-space:nowrap;overflow:hidden;color:#aeb7c0"><i style="display:inline-block;width:8px;height:8px;border-radius:4px;margin-right:5px;background:' + c.col + '"></i><b style="display:inline;font:700 ' + (on.length > 4 ? 12 : 13) + 'px Inter,sans-serif;color:#e9edf1">' + (c.m[i] ? c.m[i].w : '—') + '</b> ' + fechaMarca(c.m[i]) + '</div>').join('') + '</div>' : '') + '</div>'; }).join('') + '</div>'
        + '<div style="font-size:14px;color:#c5ccd3;margin-top:12px">Tipo: <b>' + esc(nomTipo === '—' ? 'por afinar' : nomTipo.toLowerCase()) + '</b>' + (D.faltan.length ? ' · faltan esfuerzos a tope de ' + D.faltan.map(i => NOM_DUR[i]).join(', ').replace(/, ([^,]*)$/, ' y $1') : '') + (USUARIO === 'carlos' && on.some(c => c.k === 'todo' || (/^a/.test(c.k) && +c.k.slice(1) < 2026)) ? '<span style="color:#9aa6b2"> · hasta 2025, con los pedales Assioma (calculaste que marcaban un 10 % de más)</span>' : '') + '</div></div>';
    } else if (fi.tab === 4) { h += evolucionHtml(fi.iEvo);
    } else if (fi.tab === 8) { h += window.TRAMOS_FICHA ? window.TRAMOS_FICHA.html(USUARIO, AC) : '<div class="caja" style="left:40px;top:108px;width:1360px;height:726px"><span class="bc" style="font-weight:800;font-size:34px">TRAMOS</span><div style="margin-top:14px;color:#9aa6b2">Falta cargar tramos-ficha-motor.js.</div></div>';
    } else if (fi.tab === 7) { h += window.ESTADO_APP && window.ESTADO_APP.htmlR ? window.ESTADO_APP.htmlR(USUARIO, AC) : '<div class="caja" style="left:40px;top:108px;width:1360px;height:726px"><span class="bc" style="font-weight:800;font-size:34px">RENDIMIENTO</span><div style="margin-top:14px;color:#9aa6b2">Falta cargar estado-motor.js.</div></div>';
    } else if (fi.tab === 6) { h += window.ESTADO_APP ? window.ESTADO_APP.html(USUARIO, AC) : '<div class="caja" style="left:40px;top:108px;width:1360px;height:726px"><span class="bc" style="font-weight:800;font-size:34px">ESTADO</span><div style="margin-top:14px;color:#9aa6b2">Falta cargar estado-motor.js.</div></div>';
    } else if (fi.tab === 5) { h += vo2CarreraHtml(A, ftp, kg, AC);   /* 16-dic: VO2 de carrera (mejores 5 min de cada carrera ÷ peso) */
    } else {
      const L = leerLogReserva(), aprendida = +localStorage.getItem(CLAVE('simulador-wprima')) > 3000;
      h += '<div class="caja" style="left:40px;top:108px;width:1360px;height:726px"><span class="bc" style="font-weight:800;font-size:34px">RESERVA</span>'
        + '<div style="margin-top:10px"><b class="bc" style="font-size:72px;font-weight:700">' + f1(wPrimaYo() / 1000) + '</b> <span style="font-size:22px;color:#9aa6b2">kJ · tu reserva (W′) · ' + (aprendida ? 'aprendida de tus salidas' : 'teórica (80 × FTP), aún sin probar') + '</span></div>'
        + '<div style="font-size:16px;color:#c5ccd3;max-width:800px;line-height:1.5">Lo que puedes gastar por encima de tu FTP antes de quedarte vacío. Se recupera rodando por debajo. Si en una salida llega a cero y sigues apretando, sube y queda apuntado aquí.</div>'
        + '<canvas id="fiRes" style="width:100%;height:220px;display:block;margin:20px 0"></canvas><div class="et" style="margin-bottom:8px">CAMBIOS DE TU RESERVA, SALIDA A SALIDA</div>'
        + (L.length ? L.slice(-6).reverse().map(x => '<div class="tl" style="display:flex;justify-content:space-between;margin-bottom:6px"><span>' + fechaCorta(x.fecha) + ' · ' + esc(x.motivo) + '</span><span style="font-weight:700">' + f1(x.de / 1000) + ' → ' + f1(x.a / 1000) + ' kJ</span></div>').join('') : '<div style="color:#9aa6b2">Todavía no ha cambiado.</div>') + '</div>'; }
    h += '<footer style="position:absolute;left:0;right:0;top:852px;display:flex;justify-content:center;gap:28px;font-size:14px;color:#c5ccd3">' + [['← →', 'pestañas'], ['↑ ↓', fi.tab === 1 || fi.tab === 4 ? 'recorrer' : fi.tab === 6 ? 'medida' : fi.tab === 7 ? 'gráfica' : fi.tab === 8 ? 'tramo' : fi.tab === 3 || fi.tab === 5 ? '—' : fi.tab === 2 ? 'elegir curva' : 'periodo'], ['B', fi.tab === 1 ? 'ver la ficha' : fi.tab === 2 ? 'poner o quitar' : fi.tab === 6 || fi.tab === 7 ? 'periodo' : fi.tab === 8 ? 'tipo' : '—'], ['A', fi.tab === 1 ? 'filtro' : fi.tab === 2 ? 'solo 30 días' : '—'], ['Y', 'categorías'], ['Z', fi.ayuda ? 'cerrar la ayuda' : 'volver']].filter(x => x[1] !== '—').map(([k, t]) => '<span><kbd style="margin-right:8px">' + k + '</kbd>' + t + '</span>').join('') + '</footer>'
      + '<img src="recursos/logo-khb.jpg" alt="" style="position:absolute;right:6px;bottom:6px;height:46px;opacity:.95;border-radius:7px;z-index:2">';
    h += ayudaCat(ftp, kg);
    if (typeof guardarLienzoVisor === 'function') guardarLienzoVisor();   /* v234: que el redibujado no se lleve el lienzo del muñeco */
    Z.innerHTML = h; escalar(); if (fi.tab === 6 && window.ESTADO_APP) { try { window.ESTADO_APP.despues(Z, pintar); } catch (e) {} }
    if (fi.tab === 7 && window.ESTADO_APP && window.ESTADO_APP.despuesR) { try { window.ESTADO_APP.despuesR(Z, pintar); } catch (e) {} }
    if (fi.tab === 8 && window.TRAMOS_FICHA) { try { window.TRAMOS_FICHA.despues(Z, pintar); } catch (e) {} }
    if (fi.tab === 4 && window.ESTADO_APP && window.ESTADO_APP.avisaR) { try { window.ESTADO_APP.avisaR(() => { if (fi.abierta && fi.tab === 4) pintar(); }); } catch (e) {} }   /* P129: «Evolución» usa el FTP de la app */
    Z.querySelectorAll('[data-t]').forEach(n => n.onclick = () => { fi.tab = +n.dataset.t; pintar(); });
    Z.querySelectorAll('[data-act]').forEach(n => n.onclick = () => { fi.iAct = +n.dataset.act; pintar(); const a = (fi.listaAct || [])[fi.iAct]; if (a && a.fecha) verFichaGuardada(a.fecha); });
    Z.querySelectorAll('[data-capa]').forEach(n => n.onclick = () => { fi.capaI = Math.max(0, fi.K.capas.findIndex(c => c.k === n.dataset.capa)); ponCapa(n.dataset.capa); pintar(); });
    Z.querySelectorAll('[data-per]').forEach(n => n.onclick = () => { fi.per = +n.dataset.per; fi.off = 0; pintar(); });
    Z.querySelectorAll('[data-hace]').forEach(n => n.onclick = () => { fi.hace = +n.dataset.hace; pintar(); });   /* v400j */
    Z.querySelectorAll('[data-off]').forEach(n => n.onclick = () => { fi.off = Math.max(0, (fi.off || 0) + (+n.dataset.off)); pintar(); });   /* v400i */
    Z.querySelectorAll('[data-x]').forEach(n => n.onclick = () => accion(n.dataset.x));
    const cv = $('fiCurva'); if (cv && fi.tab === 2) ratonCurva(cv, D, fi.K); else if (cv) curva(cv, D, D.B90, D.BH); if ($('fiEvo')) dibujarEvo($('fiEvo')); fotoFicha();   // v219
    const FF = $('fiFoto'), L = $('fiLienzo'); if (FF && L) { L.style.cssText = 'width:236px;height:283px;cursor:grab;display:block;margin-top:auto'; FF.insertBefore(L, $('fiFotoT')); if (typeof montarVisor === 'function') montarVisor().catch(() => {}); }   // v195: tu muñeco, como en la ficha antigua
    const cr = $('fiRes'); if (cr) { const L = leerLogReserva(), W = cr.width = cr.clientWidth * 2, H = cr.height = cr.clientHeight * 2, x = cr.getContext('2d'), P = [L.length ? L[0].de : wPrimaYo()].concat(L.map(e => e.a)); if (P.length < 2) P.push(P[0]);
      const lo = Math.min(...P) * 0.9, hi = Math.max(...P) * 1.1; x.strokeStyle = '#3ddc6b'; x.lineWidth = 5; x.beginPath(); P.forEach((v, i) => { const X = i / (P.length - 1) * W, Y = H - 10 - (v - lo) / (hi - lo) * (H - 20); i ? x.lineTo(X, Y) : x.moveTo(X, Y); }); x.stroke(); } }
  function accion(k){ if (k === 'ayudaCat') { fi.ayuda = !fi.ayuda; pintar(); return; } if (k === 'volver' && fi.ayuda) { fi.ayuda = false; pintar(); return; }
    if (k === 'volver') { cerrar(); if (fi.vuelta) fi.vuelta(); return; }
    if (k === 'fit') { $('ficheroFit').click(); setTimeout(() => { if (fi.abierta) pintar(); }, 3000); } }
  function cerrar(){ R.hidden = true; fi.abierta = false; if (typeof soltarVisor === 'function') soltarVisor(); }
  window.fiNueva = fi; window.fichaPintar = pintar;
  window.abrirFichaNueva = function(vuelta){ if (typeof soltarVisor === 'function') soltarVisor(); fi.vuelta = vuelta || null; fi.abierta = true; fi.ayuda = false; fi.tab = 0; R.hidden = false; pintar(); };
  window.fichaMando = function(b){ if (window.fichaVisor) { if (b === 'B' || b === 'Z') cerrarFichaGuardada(); else if (window.fichaGTecla) window.fichaGTecla(b); return true; } if (!fi.abierta) return false;
    if (b === 'Y') { accion('ayudaCat'); return true; } if (fi.ayuda) { if (b === 'Z' || b === 'B') accion('ayudaCat'); return true; }   /* P180: Y abre y cierra las categorías */
    if (fi.tab === 2 && (b === 'arr' || b === 'ab' || b === 'A' || b === 'B')) { const C = (fi.K && fi.K.capas) || []; if (b === 'arr' || b === 'ab') fi.capaI = (fi.capaI + (b === 'ab' ? 1 : -1) + C.length) % Math.max(1, C.length); else if (b === 'B') { if (C[fi.capaI]) ponCapa(C[fi.capaI].k); } else { fi.capas.slice().forEach(ponCapa); } pintar(); return true; }
    if (fi.tab === 8 && window.TRAMOS_FICHA && (b === 'arr' || b === 'ab' || b === 'A' || b === 'B')) { window.TRAMOS_FICHA.tecla(b); pintar(); return true; }   /* 26-dic P131: en «Tramos», ↑ ↓ eligen el tramo y A / B el tipo */
    if (fi.tab === 7 && window.ESTADO_APP && window.ESTADO_APP.teclaR && (b === 'arr' || b === 'ab' || b === 'A' || b === 'B')) { window.ESTADO_APP.teclaR(b); pintar(); return true; }   /* 26-dic P128: en «Rendimiento», ↑ ↓ eligen la gráfica */
    if (fi.tab === 6 && window.ESTADO_APP && window.ESTADO_APP.tecla && (b === 'arr' || b === 'ab' || b === 'A' || b === 'B')) { window.ESTADO_APP.tecla(b); pintar(); return true; }   /* 26-dic P127: en «Estado», ↑ ↓ eligen la medida y A / B el periodo */
    if (b === 'izq') fi.tab = (fi.tab + TABS.length - 1) % TABS.length; else if (b === 'der') fi.tab = (fi.tab + 1) % TABS.length;
    else if (b === 'arr' || b === 'ab') { const d = b === 'ab' ? 1 : -1; if (fi.tab === 0) { fi.per = (fi.per + d + 4) % 4; fi.off = 0; } else if (fi.tab === 1) fi.iAct += d; else if (fi.tab === 4) fi.iEvo = Math.max(0, fi.iEvo + d); }
    else if (b === 'B' && fi.tab === 0) fi.off = Math.max(0, (fi.off || 0) - 1);   /* v400i: B vuelve hacia el periodo actual */
    else if (b === 'B') { if (fi.tab === 1) { const a = (fi.listaAct || [])[fi.iAct]; if (a && a.fecha) verFichaGuardada(a.fecha); return true; } }   /* v233: B abre la ficha de la salida */
    else if (b === 'A' && fi.tab === 0) { const [, , q] = resumenPer(datos().A); if (q.antes) fi.off = (fi.off || 0) + 1; }   /* v400i: A va al periodo anterior */
    else if (b === 'A') { if (fi.tab === 1) { fi.filtro = (fi.filtro + 1) % 4; fi.iAct = 0; } }
    else if (b === 'Z') { accion('volver'); return true; } else return true;
    pintar(); return true; };
  document.addEventListener('keydown', e => { if (!fi.abierta || window.fichaVisor || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return;
    const T = { ArrowLeft:'izq', ArrowRight:'der', ArrowUp:'arr', ArrowDown:'ab', Enter:'B', b:'B', B:'B', a:'A', A:'A', z:'Z', Z:'Z', Escape:'Z', y:'Y', Y:'Y', '?':'Y' }[e.key];
    if (T) { e.preventDefault(); e.stopImmediatePropagation(); fichaMando(T); } }, true);
}
$('ficheroFit').onchange = e => { const F = [...e.target.files]; e.target.value = ''; if (F.length) importarFits(F); };
function pintarFicha(){ if (window.fiNueva && fiNueva.abierta && window.fichaPintar) fichaPintar(); }
/* 10-dic (Carlos: «copiar los ficheros que tengamos de actividades de las fichas de Susana y mías para que aparezcan»): al cargar, se juntan las actividades de
   actividades/actividades-<quien>.json (los .fit del simulador viejo, Zwift… sacados con este mismo lector) con las importadas; no se repite ninguna:
   misma id, o empieza a menos de 2 min de una que ya está (importada o guardada por la app) */
(async () => { try { const r = await fetch('actividades/actividades-' + USUARIO + '.json?v=' + Date.now()); if (!r.ok) return; const J = await r.json(); if (!J || !Array.isArray(J.actividades)) return;
  const I = leerImportadas(), ya = new Set(I.map(x => x.id)), t = a => Date.parse(a.fecha) || 0, d = a => (+a.seg || 0) * 1000;
  /* tramo de cada una: las importadas (.fit) llevan la hora de empezar; las guardadas por la app, la de acabar */
  const T = I.map(a => [t(a), t(a) + d(a)]).concat(leerHistorial().map(h => [t(h) - d(h), t(h)])), pisa = (x, y) => x[0] < y[1] - 60000 && y[0] < x[1] - 60000; let n = 0;
  for (const a of J.actividades) { if (ya.has(a.id)) continue; const ta = [t(a), t(a) + d(a)]; if (T.some(x => pisa(x, ta))) continue; I.push(a); ya.add(a.id); T.push(ta); n++; }
  if (!n) return; I.sort((a, b) => a.fecha < b.fecha ? -1 : 1); localStorage.setItem(CLAVE('simulador-importadas'), JSON.stringify(I)); pintarFicha(); } catch (e) {} })();
window.FICHA_VIEJA = { abrir: v => abrirFichaNueva(v), abierta: () => !!((window.fiNueva && fiNueva.abierta) || window.fichaVisor), mando: b => window.fichaMando(b) };
})();